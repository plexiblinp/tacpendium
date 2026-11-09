import { useTranslation } from "react-i18next";

interface Props {
  onFinish: () => void;
  isPending: boolean;
}

export default function Step07Complete({ onFinish, isPending }: Props) {
  const { t } = useTranslation();

  return (
    <div className="text-center">
      <h2 className="text-2xl font-bold mb-4">{t("wizard.step7.title")}</h2>
      <p className="text-muted-foreground mb-8">{t("wizard.step7.description")}</p>
      <button
        type="button"
        onClick={onFinish}
        disabled={isPending}
        className="px-8 py-3 bg-info text-info-foreground rounded hover:bg-info/90 disabled:opacity-50"
      >
        {isPending ? t("common.loading") : t("wizard.step7.finish")}
      </button>
    </div>
  );
}
