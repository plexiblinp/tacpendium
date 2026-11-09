// 検索語による絞り込みの単一正典(M24-02 §4.1 / §4.3 / §4.4)。
//
// タグフィルタ(一覧)・タグ管理画面ほかの部分一致が filterByText を通る。
// ★★M48-07(CHANGE-255): キャラ選択は filterByText ではなく filterByWordPrefix
//   (語の先頭一致)を通る。「ry」で ryu だけを出し、terry を出さないため(D-1031)。
//   ⇒ 規則は 2 本あるが、正規化(normalizeForSearch)は 1 本のままである。
// ★同じ絞り込みを呼び元へ書き写さない(教訓 E-76 = 同じ規則が 2 か所にあると
//   片方だけ追随して他方が古い規則で動き続け、エラーにならない)。
//
// 正規化の順序: NFKC → trim → toLowerCase。
// ★NFKC を入れる理由: 本アプリのタグ名・キャラ名には全角英数と半角が混在しうる
//   (M20-07 の実測で preset_aliases に全角/半角の混在が 36 件あった)。
//   正規化しないと「ＳＡ３」と入力した利用者が「SA3」を引けない。
// ★trim を入れる理由: TagSelector(付与側)の既存実装は検索語を trim しておらず、
//   "foo " が 0 件になるのに「foo を新規作成」だけが出る不整合があった。
//   本関数へ寄せる側ではこれを解消する(付与側の振る舞いは変えない = 指示書 §2.2)。

/** 検索語・被検索文字列に共通で掛ける正規化。 */
export function normalizeForSearch(value: string): string {
  return value.normalize("NFKC").trim().toLowerCase();
}

/**
 * items を検索語で絞り込む。
 *
 * - 判定は部分一致(前方一致でも曖昧一致でもない)。
 * - 検索語が空(空白のみを含む)なら全件を返す。
 * - getSearchTexts は 1 要素につき複数の検索対象を返してよい
 *   (例: タグは name、始動技は name_ja / code を対象にする。キャラは filterByWordPrefix)。
 *   いずれか 1 つでも一致すればその要素は残る。
 */
export function filterByText<T>(
  items: readonly T[],
  query: string,
  getSearchTexts: (item: T) => readonly string[],
): T[] {
  const q = normalizeForSearch(query);
  if (q === "") return [...items];
  return items.filter((item) =>
    getSearchTexts(item).some((text) => normalizeForSearch(text).includes(q)),
  );
}

/**
 * 語の区切り(M48-07)。空白・ピリオド・下線・ハイフン・中黒。
 * ★例: "c_viper" → ["c", "viper"] ／ "C.ヴァイパー" → ["c", "ヴァイパー"] ／
 *   "M. Bison" → ["m", "bison"] ／ "E.本田" → ["e", "本田"]。
 */
const WORD_SEPARATOR = /[\s._\-・]+/u; // i18n-allow: 照合用(キャラ名の区切りの中黒)

/**
 * text が query の「語の先頭一致」か(M48-07・CHANGE-255)。
 *
 * - 正規化は filterByText と同じ(NFKC → trim → toLowerCase)。
 * - text 全体の先頭、または区切り(WORD_SEPARATOR)で分けた各語の先頭が一致すれば真。
 *   ⇒ 「ry」は ryu に当たり terry に当たらない。「viper」「ヴァイパー」は C.ヴァイパー に当たる。
 * - 途中一致(例「リ」→ テリー)は偽。
 */
export function matchesWordPrefix(text: string, query: string): boolean {
  const q = normalizeForSearch(query);
  if (q === "") return true;
  const t = normalizeForSearch(text);
  if (t.startsWith(q)) return true;
  return t.split(WORD_SEPARATOR).some((word) => word.startsWith(q));
}

/**
 * items を検索語の「語の先頭一致」で絞り込む(M48-07・CHANGE-255。キャラ選択が使う)。
 *
 * - 検索語が空(空白のみを含む)なら全件を返す。
 * - getSearchTexts のいずれか 1 つでも matchesWordPrefix なら残す。
 * - 並び順は items のまま(並べ替えない)。
 */
export function filterByWordPrefix<T>(
  items: readonly T[],
  query: string,
  getSearchTexts: (item: T) => readonly string[],
): T[] {
  if (normalizeForSearch(query) === "") return [...items];
  return items.filter((item) =>
    getSearchTexts(item).some((text) => matchesWordPrefix(text, query)),
  );
}
