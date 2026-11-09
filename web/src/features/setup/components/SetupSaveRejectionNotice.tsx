import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

interface Props {
  duplicateSetup: boolean;
  duplicateSetupId: number | null;
  fatalError: string | null;
}

/**
 * セットプレイの保存が拒否されたときの、画面の上のほうに出す表示。
 * 同じレシピの重複(既存のセットプレイへのリンクつき)と、そのほかの誤りのメッセージ。
 */
export function SetupSaveRejectionNotice({ duplicateSetup, duplicateSetupId, fatalError }: Props) {
  const { t } = useTranslation();

  return (
    <>
      {/* ★同一レシピ重複(duplicate_setup)。版不一致とは別物であり、別の文言で出す。
          M22-04 以前は status === 409 だけで判定していたため、ここが「他のタブで
          更新されています」と表示されていた(§4.2-5・最重要ゲート 2)。 */}
      {duplicateSetup && (
        <div
          className="rounded border border-destructive-border bg-destructive-subtle px-4 py-3 text-sm text-destructive"
          data-testid="setup-editor-duplicate-setup"
        >
          {t("conflict.duplicateSetup")}
          {/* ★M45-03 §4.4: 既存のセットプレイへのリンク。id が応答に無ければ出さない。 */}
          {duplicateSetupId != null && (
            <Link
              to={`/setups/${duplicateSetupId}`}
              className="ml-2 text-info underline hover:text-info-subtle-foreground"
              data-testid="setup-editor-duplicate-setup-link"
            >
              {t("conflict.duplicateSetupLink")}
            </Link>
          )}
        </div>
      )}

      {fatalError && (
        <div className="rounded border border-destructive-border bg-destructive-subtle px-4 py-3 text-sm text-destructive">
          {fatalError}
        </div>
      )}
    </>
  );
}
