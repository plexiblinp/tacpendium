import type { AppLanguage } from "@/lib/language";
import { BUILTIN_PRESET_CODES, type Preset } from "@/features/preset/types";

// 初回ウィザードの Step 4(既定のプリセット)の初期選択(M51-02c ・D-1240 ・指示書 §4.4)。
//
// ★英語 ・中国語 ・韓国語なら SRK(M51-03)、日本語なら今のまま(config の既定＝新しい置き場では official_ja_move)。
//   言語は Step 2 で替わりうるため、**描画のたびにその時点の言語で決める**(state に固めない)。
//   利用者が Step 4 で選び直したら、呼び手はその値を優先する(本関数は呼ばれない)。
// ★★言語に合わせるのは未初期化(config.toml が無い)のときだけ。初期化済みの利用者が /wizard を
//   URL で開き直したときに、選んである既定を言語で書き換えないため(指示書 §9.3 撤退条件 2 の経路を塞ぐ)。
// ★ウィザードの外(使い始めた後に言語を替える)では既定を変えない(開発者の決定＝§9.4-1 (a))。
//   既定はサーバの設定 1 つであり、LAN の端末ごとの言語と結び付けると同じ設定が端末ごとに違って見えるため。
export interface InitialPresetInput {
  language: AppLanguage;
  isInitialized: boolean;
  configPresetId: number;
  presets: readonly Pick<Preset, "id" | "code" | "isBuiltin">[] | undefined;
}

/**
 * 言語ごとの初期の既定のプリセット(組み込みの code)。日本語は config の既定のまま。
 * ★M51-03: 中国語(簡体 ・繁体)・韓国語も SRK(開発者の決定＝指示書 §9.4-3 (a)。技の名前はデータで日本語のまま
 *   のため、公式の日本語の表記を既定にすると画面に日本語が多く出る)。
 */
const LANGUAGE_DEFAULT_PRESET_CODE: Readonly<Partial<Record<AppLanguage, string>>> = {
  en: BUILTIN_PRESET_CODES.srk,
  "zh-Hans": BUILTIN_PRESET_CODES.srk,
  "zh-Hant": BUILTIN_PRESET_CODES.srk,
  ko: BUILTIN_PRESET_CODES.srk,
};

export function initialWizardPresetId({
  language,
  isInitialized,
  configPresetId,
  presets,
}: InitialPresetInput): number {
  if (isInitialized) return configPresetId;
  const code = LANGUAGE_DEFAULT_PRESET_CODE[language];
  if (!code) return configPresetId;
  const hit = presets?.find((p) => p.isBuiltin && p.code === code);
  return hit?.id ?? configPresetId;
}
