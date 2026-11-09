import { createLocalStorageHelper } from "@/lib/browser-storage";

// 画面の言語の決め方(M51-01・DES-002 §5.4)。
//
// 決まる順:
//   1. 保存した言語(利用者が設定画面 / 初回ウィザード / 共通ヘッダ〔M51-02c〕で選んだもの)
//   2. ブラウザの言語(navigator.languages を先頭から見て、対応する言語の最初のもの)
//   3. どれにも当たらなければ英語(未対応の言語は英語へ)
//
// ★保存の置き場はブラウザストレージである(M51-01 の Plan で開発者が選んだ＝端末 ・ブラウザごと)。
//   サーバは言語を知らない。⇒ 起動時の案内(Go)は日英併記にしてある。
// ★M51-03: 中国語(簡体 ・繁体)・韓国語を足した(開発者の決定＝指示書 §9.4-1 (a)＝文字体系で分ける)。
//   コードは保存値(台帳 #14)と <html lang> にそのまま使う。
// ★言語を足すときに触る箇所(同時に足すこと。ロケールが無い言語を選べてしまうため。レビュー 低-3):
//   - 本ファイルの SUPPORTED_LANGUAGES ・LANGUAGE_META ・normalizeLanguage の主タグの分岐
//   - web/src/locales/<lang>.json(scripts/locale-merge.mjs を通す＝E-850)・ja.json ／ en.json の言語名のキー
//   - lib/i18n.ts の resources ・features/combo/customStates.ts の LOCALE_DICTS
//   - features/combo-io/export-layout/fontFamily.ts ・index.css の html:lang(...)(CJK など字形の要る言語)
//   - features/wizard/initialPreset.ts の LANGUAGE_DEFAULT_PRESET_CODE(既定のプリセットを替える言語)
//   - 見張り: locales/locales.test.ts ・referenced-keys.test.ts の LOCALES(型で漏れを捕まえる)・
//     no-kana-in-cjk.test.ts ・web/e2e/m51-03-cjk-languages.spec.ts の対象 ・lib/language.test.ts の推定の表
//   ★Record<AppLanguage, …> の表(LANGUAGE_META ・LOCALE_DICTS ・fontFamily ・見張りの LOCALES)は型検査が漏れを捕まえる。

export const SUPPORTED_LANGUAGES = ["ja", "en", "zh-Hans", "zh-Hant", "ko"] as const;

export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number];

/** 未対応の言語 ・訳の欠けの行き先(i18n の fallbackLng と同じ値)。 */
export const DEFAULT_LANGUAGE: AppLanguage = "en";

/** 選んだ言語の保存キー(web/CLAUDE.md §1 の台帳 #14)。 */
export const UI_LANGUAGE_STORAGE_KEY = "ui-language-v1";

const languageStorage = createLocalStorageHelper<string>(UI_LANGUAGE_STORAGE_KEY);

/**
 * 言語ごとの表(M51-03)。ヘッダ ・設定画面 ・ウィザードの選択肢はここから作る(直書きで並べない)。
 *
 * - `labelKey`: 言語名のキー(値は全ロケールで各言語の自称)
 * - `badge`: 共通ヘッダのボタンに添える短い名前(推測: ASCII の略号。コードを大文字にすると `ZH-HANS` と長くなるため。簡体 ・繁体は SC ・TC＝Simplified ／ Traditional Chinese の慣用の略。★CJK の字にするとコードに日本語の文字の直書きが増え、check-ui-japanese-literals.sh の床に当たる)
 * - `dataNamesInEnglish`: キャラ名 ・キャラ固有状態 ・アプリ更新の一言を英語の値で出すか
 *   (★中国語 ・韓国語は英語＝開発者の決定・指示書 §9.4-2 (a)。DB の名前は日本語と英語しか無く、日本語のかなを出さないため)
 */
export const LANGUAGE_META: Readonly<
  Record<AppLanguage, { labelKey: string; badge: string; dataNamesInEnglish: boolean }>
> = {
  ja: { labelKey: "settings.basic.languageJa", badge: "JA", dataNamesInEnglish: false },
  en: { labelKey: "settings.basic.languageEn", badge: "EN", dataNamesInEnglish: true },
  "zh-Hans": { labelKey: "settings.basic.languageZhHans", badge: "SC", dataNamesInEnglish: true },
  "zh-Hant": { labelKey: "settings.basic.languageZhHant", badge: "TC", dataNamesInEnglish: true },
  ko: { labelKey: "settings.basic.languageKo", badge: "KO", dataNamesInEnglish: true },
};

// 中国語の地域 → 文字体系(M51-03・指示書 §3.3-3)。ここに無い地域 ・地域なしの `zh` は簡体へ寄せる
// (推測: 話者の多い側。Plan の未決事項 1 の推奨案)。
const ZH_HANT_REGIONS: ReadonlySet<string> = new Set(["tw", "hk", "mo"]);

/**
 * normalizeLanguage は言語のタグ(`ja` ・`ja-JP` ・`en-US` ・`zh-TW` ・`zh-Hans-CN` 等)を対応する言語へ寄せる。
 * 対応しない値 ・文字列でない値は null(壊れた保存値もここで落とす)。大小 ・`_` 区切りは問わない。
 *
 * - `zh-Hans*` → zh-Hans ／ `zh-Hant*` → zh-Hant(文字体系の指定が地域より優先)
 * - `zh-TW` ・`zh-HK` ・`zh-MO` → zh-Hant ／ それ以外の `zh*`(`zh-CN` ・`zh-SG` ・`zh`)→ zh-Hans
 * - `ko*` → ko ／ `ja*` → ja ／ `en*` → en
 */
export function normalizeLanguage(value: unknown): AppLanguage | null {
  if (typeof value !== "string") return null;
  const parts = value.trim().toLowerCase().split(/[-_]/);
  const primary = parts[0];
  if (primary === "zh") {
    if (parts.includes("hant")) return "zh-Hant";
    if (parts.includes("hans")) return "zh-Hans";
    return parts.slice(1).some((p) => ZH_HANT_REGIONS.has(p)) ? "zh-Hant" : "zh-Hans";
  }
  if (primary === "ja" || primary === "en" || primary === "ko") return primary;
  return null;
}

/**
 * usesEnglishDataNames は DB の名前(キャラ名 ・キャラ固有状態 ・アプリ更新の一言)を英語の値で出す言語か(M51-03・§9.4-2 (a))。
 * ★言語が無い ・対応しない値は偽(日本語の値)——M51-03 より前の各関数の「`en` で始まらなければ日本語」と同じ行き先にした
 *   (呼び手の既定〔言語を渡さない呼び出し・テスト〕の振る舞いを変えないため)。
 */
export function usesEnglishDataNames(language: string | undefined): boolean {
  const lang = normalizeLanguage(language);
  return lang !== null && LANGUAGE_META[lang].dataNamesInEnglish;
}

/**
 * detectLanguage はブラウザの言語の並びから、対応する言語の最初のものを返す。
 * どれにも当たらなければ英語。
 */
export function detectLanguage(languages: readonly string[] | undefined): AppLanguage {
  for (const lang of languages ?? []) {
    const hit = normalizeLanguage(lang);
    if (hit) return hit;
  }
  return DEFAULT_LANGUAGE;
}

function browserLanguages(): readonly string[] {
  if (typeof navigator === "undefined") return [];
  if (navigator.languages && navigator.languages.length > 0) return navigator.languages;
  return navigator.language ? [navigator.language] : [];
}

/** loadStoredLanguage は保存した言語を返す。無い ・読めない ・壊れた値は null。 */
export function loadStoredLanguage(): AppLanguage | null {
  return normalizeLanguage(languageStorage.load());
}

/** resolveInitialLanguage は起動時の言語を決める(保存 → ブラウザの言語 → 英語)。 */
export function resolveInitialLanguage(): AppLanguage {
  return loadStoredLanguage() ?? detectLanguage(browserLanguages());
}

/** saveLanguage は選んだ言語を保存する(書けなくても画面は落とさない＝browser-storage の約束)。 */
export function saveLanguage(lang: AppLanguage): void {
  languageStorage.save(lang);
}

/**
 * applyHtmlLang は `<html lang>` を言語に合わせる。
 * ★ブラウザは lang を見て漢字の字形 ・既定のフォントを選ぶ(M51-RESEARCH-01 §6.1)。
 */
export function applyHtmlLang(lang: string): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = normalizeLanguage(lang) ?? DEFAULT_LANGUAGE;
}

/** 言語を切り替えられる i18n の最小の形(react-i18next の i18n インスタンスが満たす)。 */
interface LanguageSwitcher {
  changeLanguage(lng: string): unknown;
}

/**
 * selectLanguage は利用者が選んだ言語へ切り替え、保存する。
 * ★言語を選ぶ箇所(設定画面 ・初回ウィザード ・共通ヘッダ〔M51-02c〕)はすべてここを通す。⇒ 片方だけ保存しない、を防ぐ。
 */
export function selectLanguage(i18n: LanguageSwitcher, lang: AppLanguage): void {
  saveLanguage(lang);
  void i18n.changeLanguage(lang);
}
