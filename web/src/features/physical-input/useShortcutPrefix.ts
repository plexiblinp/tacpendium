// 前置き（ショートカット）の状態機械。前置きボタンの立ち上がりで入り、後続ボタン 1 つで操作を起こす。
//
// ★呼び手（合流層）がサンプルごとに `observePrefix` → 前置き中なら `handleFollowUp` の順で呼ぶ。
//   前置き中のサンプルは判定へ渡さない（呼び手の分岐が担う）。

import { useCallback, useRef, useState } from "react";
import type { MutableRefObject } from "react";

import {
  SHORTCUT_PREFIX_BUTTON,
  SHORTCUT_PREFIX_TIMEOUT_MS,
  actionForFollowUp,
} from "@/features/gamepad/shortcut";
import type { PhysicalInputActionKind } from "@/features/gamepad/shortcut";
import type { GamepadSample } from "@/features/gamepad/stepDetection";
import type { LogicalButton, NormalizeResult } from "@/features/gamepad/types";

interface UseShortcutPrefixParams {
  // ★ref は呼び手が `useRef` で作った同じ物を渡し続けること。本フックの `useCallback` ・効果は
  //   ref を依存配列に入れていない（ref の中身だけを読む）。描画ごとに別の物を渡すと古い方を掴む。
  /** 判定層の押下状態をその場で取り込み直す。 */
  seedNow: (sample: GamepadSample) => void;
  /** 合流層が最後に観測したサンプル。 */
  lastSampleRef: MutableRefObject<GamepadSample | null>;
  /** 操作を受け手の 1 面へ配送する。 */
  dispatchAction: (action: PhysicalInputActionKind) => void;
}

/** 前置きの状態と、前置きの判定 ・後続の判定を持つ。 */
export function useShortcutPrefix({
  seedNow,
  lastSampleRef,
  dispatchAction,
}: UseShortcutPrefixParams) {
  const [shortcutActive, setShortcutActive] = useState(false);

  // --- 前置き（ショートカット）の状態機械（M21-04 §4.2′） ---------------------
  // ★state ではなく ref を一次にする。rAF ループ（約 238 Hz）の内側で読むため。
  const shortcutActiveRef = useRef(false);
  // 前置きボタンの直前の押下状態（立ち上がりの検出用）。
  const prefixDownRef = useRef(false);
  // 前置き中に観測した後続ボタンの押下状態（立ち上がりの検出用）。
  const followUpDownRef = useRef<Set<LogicalButton>>(new Set());
  const shortcutTimerRef = useRef<number | null>(null);

  const clearShortcutTimer = useCallback(() => {
    if (shortcutTimerRef.current !== null) {
      window.clearTimeout(shortcutTimerRef.current);
      shortcutTimerRef.current = null;
    }
  }, []);

  /**
   * 前置き状態から抜ける（指示書 §4.2′-4）。抜ける契機は 操作の実行 ／ 前置きの再押下 ／ タイムアウト。
   *
   * ★抜けた直後に「押されたままの後続ボタン」が立ち上がりとして観測されないよう、判定側の押下状態を
   *   同期する。これをしないと、前置き ＋ 強P のあと指を離すだけで強P のステップが入る。
   *
   * ★**同期は「抜けたその場」で行う**（`seedNow`）。**「次の 1 サンプルを種付け扱いにする」形は
   *   採らない**——それだと、抜けた直後に利用者が押した最初のボタンが種として食われて入力が
   *   1 つ落ちる（タイムアウトで抜けた直後に顕著。2026-08-14 にテストで検出して是正した）。
   */
  const leaveShortcut = useCallback(() => {
    if (!shortcutActiveRef.current) return;
    shortcutActiveRef.current = false;
    followUpDownRef.current.clear();
    clearShortcutTimer();
    // ★抜けた「その場」で判定側の押下状態を同期する。次のサンプルを種にすると、抜けた直後に
    //   利用者が押した最初のボタンが食われて入力が 1 つ落ちる（タイムアウトで抜けた直後に顕著）。
    const last = lastSampleRef.current;
    if (last !== null) seedNow(last);
    setShortcutActive(false);
  }, [clearShortcutTimer, seedNow]);

  /** 前置きボタンの立ち上がりを見て、前置きへ入る ／ 取消で抜ける。 */
  const observePrefix = useCallback(
    (result: NormalizeResult) => {
      // --- 前置きの判定（★判定窓を通さない。M21-02 の同時押し判定に乗せない） ------
      // ★前置きそのものは Gamepad にしか無い（キーボードは操作キーを直接割り当てる）。
      //   ただし後続ボタンは合流後の押下集合から採る——論理ボタン層は 1 つであり、
      //   「どちらのデバイスが押したか」で操作の成否を変える理由が無いため。
      const prefixDown = (result.actions ?? []).some(
        (state) => state.button === SHORTCUT_PREFIX_BUTTON && state.pressed,
      );
      const prefixRose = prefixDown && !prefixDownRef.current;
      prefixDownRef.current = prefixDown;

      if (prefixRose) {
        if (shortcutActiveRef.current) {
          // 前置き中にもう一度押したら取消（§4.2′-4 の抜け道その 2）。
          leaveShortcut();
        } else {
          shortcutActiveRef.current = true;
          followUpDownRef.current.clear();
          // 押されたままの後続ボタンを「立ち上がり」と誤認しないよう、現在の押下を先に取り込む。
          for (const state of result.states) {
            if (state.pressed && actionForFollowUp(state.button) !== null) {
              followUpDownRef.current.add(state.button);
            }
          }
          clearShortcutTimer();
          shortcutTimerRef.current = window.setTimeout(
            () => leaveShortcut(),
            SHORTCUT_PREFIX_TIMEOUT_MS,
          );
          setShortcutActive(true);
        }
      }
    },
    [clearShortcutTimer, leaveShortcut],
  );

  /** 前置き中のサンプルから後続ボタンの立ち上がりを 1 つ採り、操作を起こして前置きを抜ける。 */
  const handleFollowUp = useCallback(
    (result: NormalizeResult) => {
      let fired: PhysicalInputActionKind | null = null;
      for (const state of result.states) {
        const action = actionForFollowUp(state.button);
        if (action === null) continue;
        if (state.pressed) {
          if (!followUpDownRef.current.has(state.button)) {
            followUpDownRef.current.add(state.button);
            fired ??= action;
          }
        } else {
          followUpDownRef.current.delete(state.button);
        }
      }
      // ★`states` に現れないボタン（＝離された）も押下記録から落とす。
      const stillPressed = new Set(
        result.states.filter((s) => s.pressed).map((s) => s.button),
      );
      for (const button of [...followUpDownRef.current]) {
        if (!stillPressed.has(button)) followUpDownRef.current.delete(button);
      }
      if (fired !== null) {
        dispatchAction(fired);
        leaveShortcut();
      }
    },
    [dispatchAction, leaveShortcut],
  );

  /** 抑止中（モーダル表示中）も前置きボタンの直前状態だけは同期し続ける。 */
  const syncPrefixWhileSuppressed = useCallback((result: NormalizeResult) => {
    prefixDownRef.current = (result.actions ?? []).some(
      (state) => state.button === SHORTCUT_PREFIX_BUTTON && state.pressed,
    );
  }, []);

  return {
    shortcutActive,
    shortcutActiveRef,
    prefixDownRef,
    clearShortcutTimer,
    leaveShortcut,
    observePrefix,
    handleFollowUp,
    syncPrefixWhileSuppressed,
  };
}
