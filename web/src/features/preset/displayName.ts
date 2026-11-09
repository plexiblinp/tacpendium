import type { Translate } from "@/lib/translate";

import { BUILTIN_PRESET_CODES, type Preset } from "./types";

// 組み込みプリセットの名前を言語で切り替える(M51-02c ・D-1240 ・followup `builtin-preset-name-bilingual`)。
//
// ★組み込み(is_builtin かつ code が BUILTIN_PRESET_CODES の 3 つ)だけ、名前をロケールの
//   `preset.builtin.<code>.name` で引く。**利用者が作ったプリセットは presets.name をそのまま出す。**
// ★`ja` の値は空文字にしてある ⇒ 日本語では DB の presets.name(今の日本語名)をそのまま出す
//   (lib/api-error-message.ts の `errors.api` と同じ流儀)。⇒ 日本語の見え方は変わらない。
//   ★DB の presets.name は変えない(データの名前は訳さない＝D-1208 #8)。
// ★★名前を出す面はすべて本関数を通す(指示書 §4.3)。面の全数は displayName.surfaces.test.ts が見る。
//   〔PresetSwitcher(詳細のレシピ ・設定の既定 ・ウィザードの Step 4)・一覧の表 ・コピー ／ 削除の
//     ダイアログ ・編集画面の名前の欄 ・一覧のトースト ・キャッシュ再構築の失敗の表示〕

const BUILTIN_CODES: ReadonlySet<string> = new Set(Object.values(BUILTIN_PRESET_CODES));

/** presetNameKey は組み込みプリセットの名前の訳のキー(参照キーの検査が全ロケール〔5 言語＝M51-03〕に在るかを見る)。 */
export function presetNameKey(code: string): string {
  return `preset.builtin.${code}.name`;
}

/** PRESET_NAME_KEYS は組み込みプリセットの名前のキーの全数。 */
export const PRESET_NAME_KEYS: readonly string[] = Object.values(BUILTIN_PRESET_CODES).map(presetNameKey);

/**
 * presetDisplayName は画面に出すプリセットの名前を返す。
 * 組み込みは訳文(無い ・空なら DB の名前)、利用者のプリセットは DB の名前。
 */
export function presetDisplayName(
  preset: Pick<Preset, "code" | "name" | "isBuiltin">,
  t: Translate,
): string {
  if (!preset.isBuiltin || !BUILTIN_CODES.has(preset.code)) return preset.name;
  const key = presetNameKey(preset.code);
  const text = t(key);
  // ★キーそのものが返ったとき(未初期化 ・キーを返すモックの t)も DB の名前へ落とす。
  return typeof text === "string" && text !== "" && text !== key ? text : preset.name;
}
