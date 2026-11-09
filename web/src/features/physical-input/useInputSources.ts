// 2 つの供給元（Gamepad の rAF ポーリング ／ キーボードの KeyboardEvent）を合流層へつなぐ。

import { useCallback } from "react";
import type { MutableRefObject } from "react";

import { normalizeSnapshot } from "@/features/gamepad/normalize";
import type { PhysicalInputActionKind } from "@/features/gamepad/shortcut";
import type { GamepadProfile, NormalizeResult } from "@/features/gamepad/types";
import { useGamepadPolling } from "@/features/gamepad/useGamepadPolling";
import type { GamepadSampleListener } from "@/features/gamepad/useGamepadPolling";
import { useGamepadProfiles } from "@/features/gamepad/useGamepadProfiles";
import type { KeyboardBindings } from "@/features/keyboard/types";
import { normalizeKeyboard } from "@/features/keyboard/normalizeKeyboard";
import { useKeyboardInput } from "@/features/keyboard/useKeyboardInput";

interface UseInputSourcesParams {
  // ★ref は呼び手が `useRef` で作った同じ物を渡し続けること。本フックの `useCallback` ・効果は
  //   ref を依存配列に入れていない（ref の中身だけを読む）。描画ごとに別の物を渡すと古い方を掴む。
  /** 入力面が 1 つでもあるか（無い間はどちらの供給元も止める）。 */
  enabled: boolean;
  /** キーボードの登録中か（登録中は通常のキーボード入力を止める）。 */
  keyboardCapturing: boolean;
  /** いまのキーボードの割当。 */
  keyboardBindings: { bindings: KeyboardBindings };
  /** いまの Gamepad のプロファイル（ポーリングの内側から読む）。 */
  profileRef: MutableRefObject<GamepadProfile | null>;
  /** 供給元ごとの最新の正規化結果。 */
  padResultRef: MutableRefObject<NormalizeResult | null>;
  keyboardResultRef: MutableRefObject<NormalizeResult | null>;
  /** 合流層の押下集合の入口。 */
  handleSources: (at: number) => void;
  /** 合流層の操作の入口。 */
  dispatchAction: (action: PhysicalInputActionKind) => void;
}

/** 供給元 2 つを合流層へつなぎ、Gamepad の接続状態とプロファイルを返す。 */
export function useInputSources({
  enabled,
  keyboardCapturing,
  keyboardBindings,
  profileRef,
  padResultRef,
  keyboardResultRef,
  handleSources,
  dispatchAction,
}: UseInputSourcesParams) {
  // --- 供給元 1: Gamepad（rAF ポーリング） ------------------------------------
  const handleSample = useCallback<GamepadSampleListener>(
    (snapshot, at) => {
      padResultRef.current = normalizeSnapshot(snapshot, profileRef.current);
      handleSources(at);
    },
    [handleSources],
  );

  // --- 供給元 2: キーボード（KeyboardEvent） ----------------------------------
  // ★ポーリングではなくイベント駆動だが、**判定層はその差を知らない**。押下集合の形を
  //   供給側で合わせているためである（§4.5-4）。窓を閉じるのは既存のタイマーであり、
  //   「押しっぱなしでサンプルが来ない」性質は Gamepad 側で既に吸収済みである。
  const handleKeyboardHeld = useCallback(
    (heldCodes: ReadonlySet<string>, at: number) => {
      keyboardResultRef.current = normalizeKeyboard(
        keyboardBindings.bindings,
        heldCodes,
      );
      handleSources(at);
    },
    [handleSources, keyboardBindings.bindings],
  );

  useKeyboardInput({
    // ★登録中は購読しない。登録は「キーを技へ写す」作業そのものであり、その最中に写しが
    //   動いていると、キーを押すたびに登録と入力が同時に起きる。
    enabled: enabled && !keyboardCapturing,
    bindings: keyboardBindings.bindings,
    onHeldChange: handleKeyboardHeld,
    // ★操作は `M21-04` の配送チャネルへそのまま乗る。新しい調停も新しいチャネルも作らない
    //   （§4.6-1・§4.6-2）。前置きを挟まない点だけが Gamepad と違う。
    onAction: dispatchAction,
  });

  const { status, snapshot, axesBaseline } = useGamepadPolling(
    enabled,
    handleSample,
  );

  const padId = snapshot?.id ?? null;
  const { browserKey, profile, source, saveProfile, removeProfile } =
    useGamepadProfiles(padId, snapshot?.mapping ?? null);

  return {
    status,
    snapshot,
    axesBaseline,
    padId,
    browserKey,
    profile,
    source,
    saveProfile,
    removeProfile,
  };
}
