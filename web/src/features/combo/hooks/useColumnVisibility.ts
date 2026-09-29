import { useState, useCallback } from "react";
import { createLocalStorageHelper } from "@/lib/browser-storage";
import {
  COLUMN_DEFINITIONS,
  DEFAULT_COLUMN_VISIBILITY,
  type ColumnVisibility,
} from "@/constants/combo-list";

const STORAGE_KEY = "combo-list-columns-v1";
const storage = createLocalStorageHelper<ColumnVisibility>(STORAGE_KEY);

/**
 * 既定(DEFAULT_COLUMN_VISIBILITY)と表示/非表示が違う列を、メニューの並び
 * (COLUMN_DEFINITIONS)の順で返す。
 *
 * ★★M48-02(CHANGE-247 a・開発者の Q7＝`M48-01` 報告 §4.1 の案 A): 保存値は 9 列の
 *   全体であり、一度でも列を触った利用者には以後の既定の変更が届かない(既定は初回のみ効く)。
 *   それが画面のどこにも出ていなかった。⇒ 表示列メニューに「既定から変更しています(列名)」を出す。
 * ★比較は「今の既定」と「今の表示」で行う。保存値の形・キーは変えない(版を上げない)。
 * ★保存値に残る旧い列(例: `starterSituation`)は COLUMN_DEFINITIONS に無いので数えない。
 */
export function columnsChangedFromDefault(
  visibility: ColumnVisibility,
): (keyof ColumnVisibility)[] {
  return COLUMN_DEFINITIONS.filter(
    (col) => visibility[col.key] !== DEFAULT_COLUMN_VISIBILITY[col.key],
  ).map((col) => col.key);
}

export function useColumnVisibility() {
  const [visibility, setVisibility] = useState<ColumnVisibility>(() => {
    const loaded = storage.load();
    return loaded
      ? { ...DEFAULT_COLUMN_VISIBILITY, ...loaded }
      : DEFAULT_COLUMN_VISIBILITY;
  });

  const updateVisibility = useCallback((next: ColumnVisibility) => {
    setVisibility(next);
    storage.save(next);
  }, []);

  const resetVisibility = useCallback(() => {
    setVisibility(DEFAULT_COLUMN_VISIBILITY);
    storage.remove();
  }, []);

  return { visibility, updateVisibility, resetVisibility };
}
