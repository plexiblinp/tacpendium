// 合流層。2 つの供給元の押下集合を 1 本にまとめ、点灯 → モーダルの抑止 → 前置き ／ モード ／
// 判定層 へ振り分ける。操作（キーボードの操作キー ・前置きの後続）を受け手の 1 面へ配送する入口も持つ。
//
// ★合流層の入口は 2 つ（押下集合の `handleSources` ／ 操作の `dispatchAction`）であり、
//   モーダルの軸はこの 2 つが同じものを読む（入口のファイルの冒頭の注記）。

import { useCallback, useRef, useState } from "react";
import type { MutableRefObject } from "react";

import type { PhysicalInputActionKind } from "@/features/gamepad/shortcut";
import type { GamepadSample } from "@/features/gamepad/stepDetection";
import type { NormalizeResult } from "@/features/gamepad/types";
import { mergeNormalized } from "@/features/keyboard/mergeNormalized";
import { isAnyModalOpen } from "@/lib/modal-presence";

import { heldChanged, heldFromResult } from "./heldInput";
import { EMPTY_HELD } from "./physicalInputTypes";
import type {
  HeldInput,
  PhysicalInputActionHandler,
  StepCandidateHandler,
} from "./physicalInputTypes";
import { useCommandMode } from "./useCommandMode";
import { useShortcutPrefix } from "./useShortcutPrefix";

interface UseMergedInputParams {
  // ★ref は呼び手が `useRef` で作った同じ物を渡し続けること。本フックの `useCallback` ・効果は
  //   ref を依存配列に入れていない（ref の中身だけを読む）。描画ごとに別の物を渡すと古い方を掴む。
  /** 判定層へ 1 サンプルを渡す。 */
  detectionPushResult: (result: NormalizeResult, at: number) => void;
  /** 判定層の押下状態をその場で取り込み直す。 */
  seedNow: (sample: GamepadSample) => void;
  /** いまの受け手の id（描画を待たずに読む）。 */
  ownerIdRef: MutableRefObject<string | null>;
  /** 面ごとの候補の受け取り口。 */
  handlersRef: MutableRefObject<Map<string, StepCandidateHandler>>;
  /** 面ごとの操作の受け取り口。 */
  actionHandlersRef: MutableRefObject<Map<string, PhysicalInputActionHandler>>;
}

/** 合流層（点灯 ・前置き ・モード ・判定層への振り分けと、操作の配送）を持つ。 */
export function useMergedInput({
  detectionPushResult,
  seedNow,
  ownerIdRef,
  handlersRef,
  actionHandlersRef,
}: UseMergedInputParams) {
  const [held, setHeld] = useState<HeldInput>(EMPTY_HELD);
  const heldRef = useRef<HeldInput>(EMPTY_HELD);

  // --- 2 つの供給元の最新の正規化結果（M21-05 §4.6-3） -------------------------
  // ★どちらか一方が変化したら、両者を合流させた 1 本の押下集合を判定へ渡す。各源が
  //   独立に push すると、片方の push がもう片方を「離した」と見せる。
  const padResultRef = useRef<NormalizeResult | null>(null);
  const keyboardResultRef = useRef<NormalizeResult | null>(null);

  // 最後に観測したサンプル。★前置きから抜けた「その場」で判定側の押下状態を同期するために持つ
  //   （タイムアウトで抜けるときは手元にサンプルが無いため）。
  const lastSampleRef = useRef<GamepadSample | null>(null);

  /**
   * 操作を受け手の 1 面へ配送する（指示書 §4.1）。
   *
   * ★受け手が居なければ**何も起こさない**（§4.1-3）。どこかの面へ勝手に配送しない。
   * ★**provider は判定層へ一切効かせない。** 操作の中身は受け手の面が持つ既存の導線が実行する。
   *
   * ★**モーダルが開いている間は 1 つも起こさない**（M21-07 §4.4-4。`DES-005` §6.4.3 項目 4″）。
   *   **操作 4 種（削除・保存・修飾トグル・モードの出入り）はすべて本関数を通る**ため、
   *   ここ 1 か所で 4 種すべてが止まる。**「モードの出入り」も操作の 1 つである**——
   *   モーダルが開いている間にモードへ入る／出ることも起きない。
   * ★**本関数は合流層のもう 1 つの入口である**（もう一方は `handleSources`）。キーボードの
   *   操作キーは押下集合へ混ざらないため `handleSources` を通らず、ここへ直接来る。
   */
  const dispatchAction = useCallback((action: PhysicalInputActionKind) => {
    if (isAnyModalOpen()) return;
    // ★`owner` と名付ける（同名の state `ownerId` をシャドーイングしないため）。
    //   ref を読むのは rAF ループの内側から呼ばれ、1 レンダリング古い state を見ては困るから。
    const owner = ownerIdRef.current;
    if (owner === null) return;
    const handler = actionHandlersRef.current.get(owner);
    if (handler === undefined) return;
    handler({ action });
  }, []);

  const prefix = useShortcutPrefix({ seedNow, lastSampleRef, dispatchAction });
  const {
    observePrefix,
    handleFollowUp,
    syncPrefixWhileSuppressed,
    shortcutActiveRef,
  } = prefix;

  const mode = useCommandMode({ seedNow, lastSampleRef, ownerIdRef, handlersRef });
  const { handleModeSample, syncModeWhileSuppressed, commandModeActiveRef } = mode;

  /**
   * 2 つの供給元を合流させて、点灯 → モーダルの抑止 → 前置き ／ モード ／ 判定層 へ流す（M21-05 §4.6-3）。
   *
   * ★**どちらの供給元から呼ばれても同じ経路を通る。** 供給元ごとに分岐を作らないこと——
   *   分岐を作った時点で、判定・前置き・点灯がそれぞれ 2 通りになる。
   * ★重い処理を書かない（約 238 Hz で呼ばれる環境がある）。集合が変わったときだけ setState する。
   */
  const handleSources = useCallback(
    (at: number) => {
      // ★合流後の押下集合が「いまの入力」の唯一の表現である。
      const result = mergeNormalized(
        padResultRef.current,
        keyboardResultRef.current,
      );
      lastSampleRef.current = { result, at };

      // --- 点灯（★観測であり、抑止中も更新する＝M21-07 §4.2） --------------------
      // ★**作用の分岐より前に置いてある**（M21-07 で末尾から移した）。位置を変えたのは
      //   「抑止中に早期 return しても点灯だけは動く」ことをコードの形で示すためであり、
      //   計算内容は 1 行も変えていない（`result` しか読まない純粋な写しである）。
      const next = heldFromResult(result);
      if (heldChanged(heldRef.current, next)) {
        heldRef.current = next;
        setHeld(next);
      }

      // --- モーダル表示中の抑止（M21-07 §4.1・§4.2。`DES-005` §6.4.3 項目 4″） ----
      //
      // ★**観測は上で済ませた。ここから下の「作用」だけを止める。**
      // ★止めるのは——前置きの成立 ／ モードの方向蓄積と確定 ／ 判定層への投入。
      //   **操作の配送は `dispatchAction` の同じ軸が止める**（本関数を通らないため）。
      // ★**立ち上がり検出用の直前状態は同期し続ける。** しないと、モーダルを閉じた瞬間に
      //   「押されたままのボタン」が立ち上がりとして観測され、押していない技が入る。
      // ★`seedNow` は判定層の押下状態を取り込み直し、**張ってある窓のタイマーも落とす**。
      //   ⇒ 開く前から進行中だった判定窓の保留ステップはここで破棄される。
      //   **溜めて閉じた瞬間に流す形は採らない**（§4.3）。
      if (isAnyModalOpen()) {
        syncPrefixWhileSuppressed(result);
        syncModeWhileSuppressed(result);
        seedNow({ result, at });
        return;
      }

      observePrefix(result);

      if (shortcutActiveRef.current) {
        // ★前置き中はサンプルを判定へ渡さない。これが「前置き中に押した後続ボタンを
        //   ステップとして確定させない」（§4.2′-3）の実体である。
        handleFollowUp(result);
      } else if (commandModeActiveRef.current) {
        // ★コマンド技入力モード（M21-06 §4.1-4）。
        //
        // ★**前置きと同じ seam で、サンプルを判定へ渡さない。** これが「モード中に方向を
        //   ステップにしない」の実体である。**判定層に「モードのときは」という分岐を
        //   入れていない**（§4.4-1／チェックリスト重大 1）——分岐を入れても動いてしまい、
        //   露見するのは次に判定を直す担当が片方だけ直したときである。
        handleModeSample(result, at);
      } else {
        // ★正規化済みの結果をそのまま渡す。判定層は供給元を知らない（§4.5-4）。
        detectionPushResult(result, at);
      }
    },
    // ★下の依存を落とさないこと。`pnpm lint` の実体は `tsc --noEmit` であり `react-hooks/exhaustive-deps`
    //   は動いていない。⇒ 落としても赤にならず、古いクロージャを掴む形で静かに壊れる
    //   （`useCommandModeSample.ts` の `handleModeSample` の依存の注記と同じ型）。
    [
      detectionPushResult,
      handleFollowUp,
      handleModeSample,
      observePrefix,
      seedNow,
      syncModeWhileSuppressed,
      syncPrefixWhileSuppressed,
    ],
  );

  return {
    held,
    heldRef,
    setHeld,
    padResultRef,
    keyboardResultRef,
    lastSampleRef,
    dispatchAction,
    handleSources,
    shortcutActive: prefix.shortcutActive,
    prefixDownRef: prefix.prefixDownRef,
    clearShortcutTimer: prefix.clearShortcutTimer,
    leaveShortcut: prefix.leaveShortcut,
    commandMode: mode.commandMode,
    setCommandModeActive: mode.setCommandModeActive,
  };
}
