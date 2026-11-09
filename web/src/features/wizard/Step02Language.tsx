import { useTranslation } from "react-i18next";
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_META,
  normalizeLanguage,
  selectLanguage,
  SUPPORTED_LANGUAGES,
} from "@/lib/language";

interface Props {
  onNext: () => void;
  onPrev: () => void;
}

export default function Step02Language({ onNext, onPrev }: Props) {
  const { t, i18n } = useTranslation();
  // M51-01: 初期の選択はブラウザの言語から推定した値(i18n の初期化で決まる)。選んだら保存する。
  const current = normalizeLanguage(i18n.resolvedLanguage ?? i18n.language) ?? DEFAULT_LANGUAGE;

  return (
    <div>
      <h2 className="text-xl font-bold mb-4">{t("wizard.step2.title")}</h2>
      <p className="text-muted-foreground mb-6">{t("wizard.step2.description")}</p>
      <div className="flex flex-col gap-3 mb-8">
        {/* ★M51-02c: 言語名は各言語の自称で出す(ja の選択肢は英語の画面でも「日本語」＝no-japanese-in-en の例外)。lang を付け、英語の見張りからは data-i18n-data で外す。
            ★M51-03: 選択肢は言語の一覧から作る(ヘッダ ・設定画面と同じ表＝LANGUAGE_META)。data-testid は wizard-language-<コード>。 */}
        {SUPPORTED_LANGUAGES.map((lang) => (
          <button
            key={lang}
            type="button"
            data-testid={`wizard-language-${lang}`}
            aria-pressed={current === lang}
            onClick={() => selectLanguage(i18n, lang)}
            className={`px-4 py-3 border rounded text-left ${current === lang ? "border-info bg-info-subtle" : "border-input"}`}
          >
            <span lang={lang} data-i18n-data="language-name">{t(LANGUAGE_META[lang].labelKey)}</span>
          </button>
        ))}
      </div>
      <div className="flex justify-between">
        <button type="button" onClick={onPrev} className="px-4 py-2 text-muted-foreground hover:text-foreground">
          {t("wizard.prev")}
        </button>
        <button type="button" onClick={onNext} className="px-6 py-2 bg-info text-info-foreground rounded hover:bg-info/90">
          {t("wizard.next")}
        </button>
      </div>
    </div>
  );
}
