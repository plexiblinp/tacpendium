// 点灯（いま押されているもの）を合流後の押下集合から作る純粋な関数。

import { isDirectionButton, resolveDirection } from "@/features/gamepad/stepDetection";
import type { LogicalButton, NormalizeResult } from "@/features/gamepad/types";

import type { HeldInput } from "./physicalInputTypes";

/** 合流後の押下集合から点灯の値を作る（方向は SOCD 解決済み）。 */
export function heldFromResult(result: NormalizeResult): HeldInput {
  const buttons: LogicalButton[] = [];
  for (const state of result.states) {
    if (isDirectionButton(state.button)) continue;
    if (state.pressed) buttons.push(state.button);
  }
  const next: HeldInput = {
    buttons,
    direction: resolveDirection(result.cardinals),
  };
  return next;
}

/** 押されているボタン集合が変わったかを値で比較する（順序は正規化側で決定的）。 */
export function heldChanged(previous: HeldInput, next: HeldInput): boolean {
  if (previous.direction !== next.direction) return true;
  if (previous.buttons.length !== next.buttons.length) return true;
  for (let i = 0; i < next.buttons.length; i += 1) {
    if (previous.buttons[i] !== next.buttons[i]) return true;
  }
  return false;
}
