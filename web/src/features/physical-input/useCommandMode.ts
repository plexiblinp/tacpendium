// コマンド技入力モードの状態機械。モード中は方向の立ち上がりを列へ溜め、攻撃ボタンの立ち上がりで
// 1 件を確定させて受け手の 1 面へ配送する。
//
// ★呼び手（合流層）がモード中のサンプルを `handleModeSample`（本体は `useCommandModeSample`）へ渡す。モード中のサンプルは判定へ
//   渡さない（呼び手の分岐が担う）。

import { useCallback, useRef, useState } from "react";
import type { MutableRefObject } from "react";

import type { NumpadDirection } from "@/features/combo/inputResolutionStage2";
import { numpadFromDirection } from "@/features/gamepad/recipeInputResolution";
import { resolveDirection } from "@/features/gamepad/stepDetection";
import type { GamepadSample } from "@/features/gamepad/stepDetection";
import type { LogicalButton } from "@/features/gamepad/types";

import { ATTACK_BUTTON_SET, IDLE_COMMAND_MODE } from "./physicalInputTypes";
import type {
  CommandModeState,
  StepCandidateHandler,
} from "./physicalInputTypes";
import { useCommandModeSample } from "./useCommandModeSample";

interface UseCommandModeParams {
  // ★ref は呼び手が `useRef` で作った同じ物を渡し続けること。本フックの `useCallback` ・効果は
  //   ref を依存配列に入れていない（ref の中身だけを読む）。描画ごとに別の物を渡すと古い方を掴む。
  /** 判定層の押下状態をその場で取り込み直す。 */
  seedNow: (sample: GamepadSample) => void;
  /** 合流層が最後に観測したサンプル。 */
  lastSampleRef: MutableRefObject<GamepadSample | null>;
  /** いまの受け手の id（描画を待たずに読む）。 */
  ownerIdRef: MutableRefObject<string | null>;
  /** 面ごとの候補の受け取り口。 */
  handlersRef: MutableRefObject<Map<string, StepCandidateHandler>>;
}

/** コマンド技入力モードの状態と、入切 ・モード中のサンプルの処理を持つ。 */
export function useCommandMode({
  seedNow,
  lastSampleRef,
  ownerIdRef,
  handlersRef,
}: UseCommandModeParams) {
  // --- コマンド技入力モードの状態機械（M21-06 §4.1） -------------------------
  // ★**タイマーを 1 つも持たない。** 前置き（`shortcutTimerRef`）と対称に見えるが、あちらは
  //   2 秒で自動解除されるのに対し、こちらは**時間で切れてはならない**（§4.1-3）。
  //   ⇒ 本ブロックへ `setTimeout` を足さないこと。足した時点で要件が壊れる。
  const [commandMode, setCommandMode] =
    useState<CommandModeState>(IDLE_COMMAND_MODE);
  // ★state ではなく ref を一次にする（前置きと同じ理由＝rAF ループの内側で読むため）。
  const commandModeActiveRef = useRef(false);
  const commandDirectionsRef = useRef<NumpadDirection[]>([]);
  // 直前に観測した方向（立ち上がりの検出用）。★ニュートラルは 5。
  const commandLastDirectionRef = useRef<NumpadDirection>(5);
  // モード中に観測した攻撃ボタンの押下状態（立ち上がりの検出用）。
  const attackDownRef = useRef<Set<LogicalButton>>(new Set());

  /**
   * コマンド技入力モードで確定した 1 件を、受け手の 1 面へ配送する（M21-06 §4.1-5）。
   *
   * ★**既存のステップ候補と同じ `handlersRef` を使う。** 新しい配送チャネルも新しい調停も
   *   作らない（§4.4-2／チェックリスト重大 3）。運ぶものが 2 形あるだけで、
   *   「登録・解除・owner 1 面への配送」という仕組みは 1 つのままである。
   */
  const deliverMotion = useCallback(
    (
      directions: readonly NumpadDirection[],
      button: LogicalButton | null,
      at: number,
    ) => {
      const owner = ownerIdRef.current;
      if (owner === null) return;
      const handler = handlersRef.current.get(owner);
      if (handler === undefined) return;
      handler({ kind: "motion", directions, button, at });
    },
    [],
  );

  /**
   * コマンド技入力モードの入切（M21-06 §4.1-1・§4.1-7）。
   *
   * ★**抜けるときに溜めた列を黙って消さない**（`E-84`）。受け手へ `button: null` で渡し、
   *   読取表示に「解決されなかった入力」として出してから捨てる。
   *
   * ★**抜けた「その場」で判定側の押下状態を同期する**（`seedNow`）。前置きから抜けるときと
   *   まったく同じ理由である——同期しないと、モード中に押していたボタンを離すだけで
   *   ステップが 1 つ入る。
   *
   * ★**タイマーを張らない。** モードは時間で切れない（§4.1-3）。
   */
  const setCommandModeActive = useCallback(
    (active: boolean) => {
      if (commandModeActiveRef.current === active) return;
      commandModeActiveRef.current = active;
      attackDownRef.current.clear();

      if (active) {
        // ★**入るときに「すでに押されている攻撃ボタン」を先に取り込む**
        //   （レビュー指摘 中-2。前置き側が `prefixRose` で行っている処置と対称にする）。
        //
        //   ★これが無いと、モードへ入る後続ボタン（弱K）自身が確定の契機として
        //     誤検出される——**前置きを押したまま弱K を押し、前置きを先に離す**と、
        //     次のサンプルでモードの分岐に入った時点で弱K が「立ち上がり」に見え、
        //     方向を 1 つも入れていない確定が 1 件走る。
        //   ★方向も同様に、いま入っている方向を「直前の方向」として取り込む。
        //     取り込まないと、押しっぱなしの方向が入った瞬間に 1 つ溜まる。
        const last = lastSampleRef.current;
        if (last !== null) {
          for (const state of last.result.states) {
            if (state.pressed && ATTACK_BUTTON_SET.has(state.button)) {
              attackDownRef.current.add(state.button);
            }
          }
          commandLastDirectionRef.current = numpadFromDirection(
            resolveDirection(last.result.cardinals),
          );
        } else {
          commandLastDirectionRef.current = 5;
        }
      } else {
        commandLastDirectionRef.current = 5;
      }

      if (!active) {
        const leftover = commandDirectionsRef.current;
        if (leftover.length > 0) {
          deliverMotion(leftover, null, lastSampleRef.current?.at ?? 0);
        }
      }
      commandDirectionsRef.current = [];
      setCommandMode({ active, directions: [] });

      // ★判定側の押下状態を同期してから通常経路へ戻す（前置きと同じ）。
      const last = lastSampleRef.current;
      if (last !== null) seedNow(last);
    },
    [deliverMotion, seedNow],
  );

  const { syncModeWhileSuppressed, handleModeSample } = useCommandModeSample({
    commandDirectionsRef,
    commandLastDirectionRef,
    attackDownRef,
    setCommandMode,
    deliverMotion,
  });

  return {
    commandMode,
    commandModeActiveRef,
    setCommandModeActive,
    syncModeWhileSuppressed,
    handleModeSample,
  };
}
