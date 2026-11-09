import { useTranslation } from "react-i18next";

interface Props {
  onNext: () => void;
}

export default function Step01Welcome({ onNext }: Props) {
  const { t } = useTranslation();

  return (
    <div className="text-center">
      <h2 className="text-2xl font-bold mb-4">{t("wizard.step1.title")}</h2>
      <p className="text-muted-foreground mb-8">{t("wizard.step1.description")}</p>
      <button
        type="button"
        onClick={onNext}
        className="px-6 py-2 bg-info text-info-foreground rounded hover:bg-info/90"
      >
        {t("wizard.next")}
      </button>
    </div>
  );
}
