import { useSyncExternalStore } from "react";
import {
  getThemeSnapshot,
  oppositeTheme,
  setThemePreference,
  subscribeTheme,
  type ThemePreference,
  type ThemeSnapshot,
} from "@/lib/theme";

export interface UseThemeResult extends ThemeSnapshot {
  /** 選択を変えて保存する(設定画面の 3 択)。 */
  setPreference: (pref: ThemePreference) => void;
  /** 今の配色を反対にして保存する(共通ヘッダの反転＝light か dark が明示で入る)。 */
  toggle: () => void;
}

const SERVER_SNAPSHOT: ThemeSnapshot = { preference: "light", resolved: "light" };

/** useTheme は画面の配色の選択と解決後の値を返す(M50-01。状態の正本は lib/theme.ts)。 */
export function useTheme(): UseThemeResult {
  const snapshot = useSyncExternalStore(subscribeTheme, getThemeSnapshot, () => SERVER_SNAPSHOT);
  return {
    ...snapshot,
    setPreference: setThemePreference,
    toggle: () => setThemePreference(oppositeTheme(snapshot.resolved)),
  };
}
