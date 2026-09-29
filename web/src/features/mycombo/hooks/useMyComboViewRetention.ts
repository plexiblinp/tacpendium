import { useEffect, useRef } from "react";
import type { SetURLSearchParams } from "react-router-dom";

import { createSessionStorageHelper } from "@/lib/browser-storage";

// ★★M48-02(CHANGE-247 b・開発者の選択 2026-09-26＝「揃える＋新キー」):
//   詳細等へ寄り道して戻ったときの絞り込み・並びの保持を、マイコンボでもコンボ一覧と
//   同じ条件にする。旧は「戻り時のフィルタ/ソート保持はコンボ一覧のみ」(DES-005 §5.5)で、
//   同じ表の部品なのにマイコンボだけ消えていた(followup `combo-list-filter-retention-scope-unreadable`)。
//
// ★仕組みは一覧(useComboListFilters)と同じ——初回マウント時に URL のクエリが空なら
//   セッションの保存値から復元し、URL が変わるたびに保存する。
//
// ★★キーは一覧(`combo-list-filters-v1`)と分ける。⇒ 2 画面の絞り込みは混ざらない。
//   両画面は `sort` / `order` という同じ名前のパラメータを持つため、キーを共有すると
//   一覧の並びがマイコンボへ(逆も)入る。台帳＝`web/CLAUDE.md` §1 #13。
//
// ★★保存・復元するのは status / sort / order だけである。
//   ★`character_id` は URL には載る(履歴の「戻る」で戻ったときに残るように)が、
//     保存値からは復元しない——キャラは「同一セッションで最後に選択したキャラ」
//     (DES-005 §4.3.1 段 2＝一覧のキー)に従う。保存値から戻すと、その後に一覧で
//     選び直したキャラより古い選択が勝ってしまう。
export const MYCOMBO_FILTERS_STORAGE_KEY = "mycombo-filters-v1";
const storage = createSessionStorageHelper<string>(MYCOMBO_FILTERS_STORAGE_KEY);

/** 保存・復元するパラメータ(★character_id は含めない＝上の注記)。 */
export const MYCOMBO_RETAINED_PARAMS = ["status", "sort", "order"] as const;

/** URL クエリから保存対象だけを取り出した文字列を返す。 */
export function pickRetainedParams(params: URLSearchParams): string {
  const out = new URLSearchParams();
  for (const name of MYCOMBO_RETAINED_PARAMS) {
    const v = params.get(name);
    if (v !== null) out.set(name, v);
  }
  return out.toString();
}

export function useMyComboViewRetention(
  searchParams: URLSearchParams,
  setSearchParams: SetURLSearchParams,
): void {
  const restoredRef = useRef(false);

  // 初回マウント時、URL にパラメータが無ければ前回のセッション保存値から復元する。
  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    if (searchParams.toString() === "") {
      const saved = storage.load();
      if (saved) {
        const restored = pickRetainedParams(new URLSearchParams(saved));
        if (restored !== "") {
          setSearchParams(new URLSearchParams(restored), { replace: true });
        }
      }
    }
  }, [searchParams, setSearchParams]);

  // 並び・ステータス(=URL クエリ)が変わるたびにセッションへ保存する。
  useEffect(() => {
    storage.save(pickRetainedParams(searchParams));
  }, [searchParams]);
}
