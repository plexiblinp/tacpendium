// 物理入力の context と、その読み口。
//
// ★入口のファイル（`PhysicalInputProvider.tsx`）から export し直している。外のファイルは入口から
//   import すること。

import { createContext, useContext, useId } from "react";

import { createEmptyBindings } from "@/features/keyboard/types";

import { EMPTY_HELD, IDLE_COMMAND_MODE, IDLE_SHORTCUT } from "./physicalInputTypes";
import type {
  KeyboardInputState,
  PhysicalInputContextValue,
} from "./physicalInputTypes";

// ★provider の外でも壊れない既定値。テストや provider を張らない画面では
//   「物理入力は効かないが描画は従来どおり」になる。
const FALLBACK: PhysicalInputContextValue = {
  status: "idle",
  snapshot: null,
  axesBaseline: null,
  padId: null,
  browserKey: "",
  profile: null,
  source: "none",
  saveProfile: () => false,
  removeProfile: () => false,
  held: EMPTY_HELD,
  ownerId: null,
  registerSurface: () => {},
  unregisterSurface: () => {},
  claimSurface: () => {},
  setStepHandler: () => {},
  setActionHandler: () => {},
  shortcut: IDLE_SHORTCUT,
  commandMode: IDLE_COMMAND_MODE,
  setCommandModeActive: () => {},
  keyboard: {
    bindings: createEmptyBindings(),
    registered: false,
    saveBindings: () => false,
    clearBindings: () => {},
    capturing: false,
    setCapturing: () => {},
  } satisfies KeyboardInputState,
  available: false,
};

export const PhysicalInputContext = createContext<PhysicalInputContextValue>(FALLBACK);

export function usePhysicalInputContext(): PhysicalInputContextValue {
  return useContext(PhysicalInputContext);
}

/** 入力面ごとに安定した id を得る。 */
export function usePhysicalInputSurfaceId(): string {
  return useId();
}
