import {
  MYCOMBO_STATUS_LABEL_KEYS,
  MYCOMBO_STATUS_TAG_NAMES,
  TAG_CATEGORY_MYCOMBO_STATUS,
  type MyComboStatus,
} from "@/constants/mycombo";
import type { Translate } from "@/lib/translate";

// システムタグ(マイコンボの状態)の名前を画面の言語で出す(M51-02c)。
//
// ★アプリが利用者ごとに作る固定の 3 件(category=mycombo_status ・名前＝MYCOMBO_STATUS_TAG_NAMES)だけ、
//   表示を状態の語(MYCOMBO_STATUS_LABEL_KEYS。マイコンボの画面と同じキー)で引く。
//   ★ja の語は DB の名前と同じ ⇒ 日本語の見え方は変わらない。
//   ★DB の tags.name は変えない(照合は MYCOMBO_STATUS_TAG_NAMES のまま＝constants/mycombo.ts の注記)。
// ★利用者が作ったタグの名前はデータであり訳さない(D-1208 #8)。
// ★組み込みプリセットの名前(features/preset/displayName.ts・D-1240)と同じ型の扱いである。
//   ★「推測: 開発者の決定 D-1240 の趣旨(アプリが作った名前は言語で切り替える)をシステムタグへ広げた」。

const STATUS_BY_TAG_NAME: ReadonlyMap<string, MyComboStatus> = new Map(
  (Object.entries(MYCOMBO_STATUS_TAG_NAMES) as [MyComboStatus, string][]).map(([s, name]) => [name, s]),
);

/** tagDisplayName は画面に出すタグの名前を返す。システムタグは状態の語、それ以外は DB の名前。 */
export function tagDisplayName(tag: { name: string; category?: string | null }, t: Translate): string {
  if (tag.category !== TAG_CATEGORY_MYCOMBO_STATUS) return tag.name;
  const status = STATUS_BY_TAG_NAME.get(tag.name);
  return status ? t(MYCOMBO_STATUS_LABEL_KEYS[status]) : tag.name;
}
