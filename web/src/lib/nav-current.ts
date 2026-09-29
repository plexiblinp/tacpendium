// M44-05(CHANGE-244 b): ナビの現在地の判定。
//
// ★画面名の見出しを外し(問 12 案 B)、現在の画面はナビの現在地で示す。
//   ⇒ 下位ルート(/combos/:id ・ /presets/:id/edit ・ /trash/combos/:id)でも親のリンクを光らせる。
//   旧判定は `pathname === link.to` の完全一致で、下位ルートではどのリンクも光らなかった。
// ★前方一致は「セグメント境界」で見る(`/combosX` を `/combos` に当てない)。
// ★一致が複数あれば最も長いリンクを採る——`/import/combo/helper` では「他から引っ越し」だけを
//   光らせ、「取込」(`/import/combo`)は光らせない。

/** ナビの現在地の種類。`page` は完全一致、`ancestor` は下位ルートにいるときの親のリンク。 */
export type NavMatchKind = "page" | "ancestor";

export interface NavMatch {
  to: string;
  kind: NavMatchKind;
}

/**
 * findCurrentNavLink は pathname に当たるナビのリンクを 1 つ返す。当たらなければ null。
 * 完全一致を優先し、無ければセグメント境界の前方一致のうち最も長いものを採る。
 */
export function findCurrentNavLink(
  pathname: string,
  links: readonly string[]
): NavMatch | null {
  // ★末尾のスラッシュは外して比べる(`/combos/` を `/combos` の完全一致として扱う)。
  const path = pathname.replace(/\/+$/, "") || "/";
  if (links.includes(path)) return { to: path, kind: "page" };
  let best: string | null = null;
  for (const to of links) {
    if (!path.startsWith(`${to}/`)) continue;
    if (best == null || to.length > best.length) best = to;
  }
  return best == null ? null : { to: best, kind: "ancestor" };
}
