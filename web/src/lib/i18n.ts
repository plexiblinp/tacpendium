import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { applyHtmlLang, DEFAULT_LANGUAGE, resolveInitialLanguage } from "@/lib/language";
import ja from "@/locales/ja.json";
import en from "@/locales/en.json";
import zhHans from "@/locales/zh-Hans.json";
import zhHant from "@/locales/zh-Hant.json";
import ko from "@/locales/ko.json";

void i18n.use(initReactI18next).init({
  resources: {
    ja: { translation: ja },
    en: { translation: en },
    // M51-03: 中国語(簡体 ・繁体)・韓国語。キーは lib/language.ts の SUPPORTED_LANGUAGES と同じ綴り。
    //   ★3 言語は全キーに訳文を持つ(ja の空文字＝「サーバの文面 ／ DB の名前を出す」を写さない)。
    "zh-Hans": { translation: zhHans },
    "zh-Hant": { translation: zhHant },
    ko: { translation: ko },
  },
  // M51-01: 保存した言語 → ブラウザの言語 → 英語(DES-002 §5.4)。訳の欠けも英語で出る。
  lng: resolveInitialLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  // M51-02a: 値が空文字のキーは空文字を返す(i18next の既定)。**既定に頼らず明記する**——
  //   `lib/api-error-message.ts` は ja の値を "" にして「サーバの文面を出す」の印に使っている。
  //   false にすると空文字が「訳の欠け」と読まれ、ja でも fallbackLng(en)の英語が出てしまう。
  returnEmptyString: true,
  interpolation: {
    escapeValue: false,
  },
});

// M51-01: <html lang> を言語に合わせる(初期値と、切り替えのたび)。
applyHtmlLang(i18n.language);
i18n.on("languageChanged", applyHtmlLang);

export default i18n;
