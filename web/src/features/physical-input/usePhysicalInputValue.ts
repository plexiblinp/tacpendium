// context が配る値を組み立てる。

import { useMemo } from "react";

import { SHORTCUT_PREFIX_BUTTON } from "@/features/gamepad/shortcut";
import type { GamepadProfile, GamepadSnapshot } from "@/features/gamepad/types";
import type { GamepadConnectionStatus } from "@/features/gamepad/useGamepadPolling";
import type { ProfileSource } from "@/features/gamepad/useGamepadProfiles";
import type { KeyboardBindings } from "@/features/keyboard/types";

import { EMPTY_HELD } from "./physicalInputTypes";
import type {
  CommandModeState,
  HeldInput,
  KeyboardInputState,
  PhysicalInputActionHandler,
  PhysicalInputContextValue,
  ShortcutState,
  StepCandidateHandler,
} from "./physicalInputTypes";

interface UsePhysicalInputValueParams {
  status: GamepadConnectionStatus;
  snapshot: GamepadSnapshot | null;
  axesBaseline: readonly number[] | null;
  padId: string | null;
  browserKey: string;
  profile: GamepadProfile | null;
  source: ProfileSource;
  saveProfile: (profile: GamepadProfile) => boolean;
  removeProfile: () => boolean;
  held: HeldInput;
  modalOpen: boolean;
  ownerId: string | null;
  registerSurface: (id: string) => void;
  unregisterSurface: (id: string) => void;
  claimSurface: (id: string) => void;
  setStepHandler: (id: string, handler: StepCandidateHandler | null) => void;
  setActionHandler: (id: string, handler: PhysicalInputActionHandler | null) => void;
  shortcutActive: boolean;
  commandMode: CommandModeState;
  setCommandModeActive: (active: boolean) => void;
  keyboardBindings: {
    bindings: KeyboardBindings;
    registered: boolean;
    save: (bindings: KeyboardBindings) => boolean;
    clear: () => void;
  };
  keyboardCapturing: boolean;
  setCapturing: (id: string, capturing: boolean) => void;
}

/** context が配る値（前置き ・キーボード ・全体）を、依存が変わったときだけ作り直す。 */
export function usePhysicalInputValue({
  status,
  snapshot,
  axesBaseline,
  padId,
  browserKey,
  profile,
  source,
  saveProfile,
  removeProfile,
  held,
  modalOpen,
  ownerId,
  registerSurface,
  unregisterSurface,
  claimSurface,
  setStepHandler,
  setActionHandler,
  shortcutActive,
  commandMode,
  setCommandModeActive,
  keyboardBindings,
  keyboardCapturing,
  setCapturing,
}: UsePhysicalInputValueParams): PhysicalInputContextValue {
  // ★前置きボタンが登録されているか。未登録なら「割り当てられるボタンが無い」状態として
  //   利用者へ伝える（§4.4-3）。失敗ではなく状態である。
  const shortcut = useMemo<ShortcutState>(
    () => ({
      active: shortcutActive,
      available: profile?.buttons?.[SHORTCUT_PREFIX_BUTTON] !== undefined,
    }),
    [shortcutActive, profile],
  );

  const keyboard = useMemo<KeyboardInputState>(
    () => ({
      bindings: keyboardBindings.bindings,
      registered: keyboardBindings.registered,
      saveBindings: keyboardBindings.save,
      clearBindings: keyboardBindings.clear,
      capturing: keyboardCapturing,
      setCapturing,
    }),
    [keyboardBindings, keyboardCapturing, setCapturing],
  );

  const value = useMemo<PhysicalInputContextValue>(
    () => ({
      status,
      snapshot,
      axesBaseline,
      padId,
      browserKey,
      profile,
      source,
      saveProfile,
      removeProfile,
      // ★モーダルが開いている間は点灯も出さない（M21-07。**開発者の実機確認で判明**＝2026-08-15）。
      //
      // ★**観測は止めていない。** `heldRef` / `setHeld` / `seedNow` は抑止中も動き続けており、
      //   ここで伏せているのは**出口の見せ方だけ**である。⇒ 閉じた瞬間に、そのとき押されている
      //   ものが正しく点灯する（`held` は最新のまま保たれているため）。
      // ★**なぜ要るか**——点灯は「受け手の面の状態」である。抑止していても裏の仮想コントローラが
      //   入力に連動して光ると、利用者からは「モーダルの裏で入力が通っている」ように見える。
      //   **実機では実際にそう見えた**（`D-383` の非対称が点灯にだけ残っていた形——キーボードは
      //   メモ欄にフォーカスがあると光らないが、Gamepad は DOM のフォーカスを経由しないため光る）。
      // ★**ここで伏せる**（受け手側ではなく合流層の出口）。軸は 1 本のままである。
      held: modalOpen ? EMPTY_HELD : held,
      ownerId,
      registerSurface,
      unregisterSurface,
      claimSurface,
      setStepHandler,
      setActionHandler,
      shortcut,
      commandMode,
      setCommandModeActive,
      keyboard,
      available: true,
    }),
    [
      status,
      snapshot,
      axesBaseline,
      padId,
      browserKey,
      profile,
      source,
      saveProfile,
      removeProfile,
      held,
      modalOpen,
      ownerId,
      registerSurface,
      unregisterSurface,
      claimSurface,
      setStepHandler,
      setActionHandler,
      shortcut,
      commandMode,
      setCommandModeActive,
      keyboard,
    ],
  );

  return value;
}
