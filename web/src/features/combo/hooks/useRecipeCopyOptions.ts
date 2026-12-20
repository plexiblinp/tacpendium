import { useCallback, useSyncExternalStore } from "react";

import { RECIPE_COPY_DEFAULT_OPTIONS, type RecipeCopyOptions } from "../recipeCopyText";

// コピーの中身のチェック(M68-01)。
//
// ★★覚えない(開発者の決定＝指示書 §9.4-1 の答え「覚えない」)。⇒ ブラウザストレージは使わない
//   (台帳 `web/CLAUDE.md` §1 にキーは無い)。アプリを開いている間だけメモリに持ち、再読み込みで既定
//   (レシピだけ)に戻る。
// ★全部の口(一覧の行 ・カード ・詳細 ・セットプレイ)で 1 つの値を共有する——「1 回の操作で、前に選んだ
//   中身でコピー」(§4.2)を、別の行の口でも満たすため。推測: 共有の範囲は「アプリを開いている間」とした。
// ★読み手が同時に多数マウントされる(行ごとの口)ため useSyncExternalStore にした(#11 と同じ理由)。

let current: RecipeCopyOptions = { ...RECIPE_COPY_DEFAULT_OPTIONS };
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return current;
}

/** テスト用: 既定へ戻す。 */
export function resetRecipeCopyOptions() {
  current = { ...RECIPE_COPY_DEFAULT_OPTIONS };
  listeners.forEach((l) => l());
}

export function useRecipeCopyOptions() {
  const options = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const setOption = useCallback((key: keyof RecipeCopyOptions, value: boolean) => {
    current = { ...current, [key]: value };
    listeners.forEach((l) => l());
  }, []);
  return { options, setOption };
}
