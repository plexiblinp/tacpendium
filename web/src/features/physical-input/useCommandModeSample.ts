// コマンド技入力モード中の 1 サンプルの処理（方向を溜める ・攻撃ボタンで確定する）と、抑止中の同期。
//
// ★状態と ref は `useCommandMode` が持ち、本フックへ渡す。

import { useCallback } from "react";
import type { Dispatch, MutableRefObject, SetStateAction } from "react";

import type { NumpadDirection } from "@/features/combo/inputResolutionStage2";
import { numpadFromDirection } from "@/features/gamepad/recipeInputResolution";
import { resolveDirection } from "@/features/gamepad/stepDetection";
import type { LogicalButton, NormalizeResult } from "@/features/gamepad/types";

import { ATTACK_BUTTON_SET } from "./physicalInputTypes";
import type { CommandModeState } from "./physicalInputTypes";

interface UseCommandModeSampleParams {
  // ★ref は呼び手が `useRef` で作った同じ物を渡し続けること。本フックの `useCallback` ・効果は
  //   ref を依存配列に入れていない（ref の中身だけを読む）。描画ごとに別の物を渡すと古い方を掴む。
  commandDirectionsRef: MutableRefObject<NumpadDirection[]>;
  commandLastDirectionRef: MutableRefObject<NumpadDirection>;
  attackDownRef: MutableRefObject<Set<LogicalButton>>;
  setCommandMode: Dispatch<SetStateAction<CommandModeState>>;
  deliverMotion: (
    directions: readonly NumpadDirection[],
    button: LogicalButton | null,
    at: number,
  ) => void;
}

/** モード中のサンプルの処理と、抑止中の直前状態の同期を返す。 */
export function useCommandModeSample({
  commandDirectionsRef,
  commandLastDirectionRef,
  attackDownRef,
  setCommandMode,
  deliverMotion,
}: UseCommandModeSampleParams) {
  /** 抑止中（モーダル表示中）も方向 ・攻撃ボタンの直前状態だけは同期し続ける。 */
  const syncModeWhileSuppressed = useCallback((result: NormalizeResult) => {
    commandLastDirectionRef.current = numpadFromDirection(
      resolveDirection(result.cardinals),
    );
    attackDownRef.current.clear();
    for (const state of result.states) {
      if (state.pressed && ATTACK_BUTTON_SET.has(state.button)) {
        attackDownRef.current.add(state.button);
      }
    }
  }, []);

  /** モード中の 1 サンプルを処理する（方向を溜める ・攻撃ボタンで確定する）。 */
  const handleModeSample = useCallback(
    (result: NormalizeResult, at: number) => {
      // ★**判定窓を通さない。** 方向もボタンも立ち上がりだけを見る。時間は一切見ない
      //   （§4.1-3。ここに経過時間の比較を書かないこと）。

      // 方向の立ち上がりを列へ溜める。★ニュートラルは溜めない（方向は「状態」であり、
      //   未入力でも値が入っているため。`DES-005` §6.4.2 の項目 8 と同じ理由）。
      const numpad = numpadFromDirection(resolveDirection(result.cardinals));
      if (numpad !== commandLastDirectionRef.current) {
        commandLastDirectionRef.current = numpad;
        if (numpad !== 5) {
          commandDirectionsRef.current = [
            ...commandDirectionsRef.current,
            numpad,
          ];
          setCommandMode({
            active: true,
            directions: commandDirectionsRef.current,
          });
        }
      }

      // 確定の契機は攻撃ボタンである（§4.1-5）。★立ち上がりを 1 つだけ採る。
      let confirmed: LogicalButton | null = null;
      for (const state of result.states) {
        if (!ATTACK_BUTTON_SET.has(state.button)) continue;
        if (state.pressed) {
          if (!attackDownRef.current.has(state.button)) {
            attackDownRef.current.add(state.button);
            confirmed ??= state.button;
          }
        } else {
          attackDownRef.current.delete(state.button);
        }
      }
      // ★`states` に現れないボタン（＝離された）も押下記録から落とす（前置きと同じ）。
      const stillPressed = new Set(
        result.states.filter((s) => s.pressed).map((s) => s.button),
      );
      for (const button of [...attackDownRef.current]) {
        if (!stillPressed.has(button)) attackDownRef.current.delete(button);
      }

      if (confirmed !== null) {
        deliverMotion(commandDirectionsRef.current, confirmed, at);
        // ★1 技ごとに列を空にする。モードからは抜けない（続けて入力できる）。
        commandDirectionsRef.current = [];
        commandLastDirectionRef.current = numpad;
        setCommandMode({ active: true, directions: [] });
      }
    },
    // ★`deliverMotion` を落とさないこと（レビュー指摘 低-1）。いまは `[]` 依存で安定して
    //   いるため無害だが、`pnpm lint` の実体は `tsc --noEmit` であり
    //   `react-hooks/exhaustive-deps` は動いていない。⇒ 依存が付いた時点で、
    //   モードの配送だけが古いクロージャを掴む形で静かに壊れる。
    [deliverMotion],
  );

  return { syncModeWhileSuppressed, handleModeSample };
}
