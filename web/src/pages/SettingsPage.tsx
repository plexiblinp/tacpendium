import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import { useConfig } from "@/features/config/useConfig";
import SettingsHeaderInfo from "@/features/config/SettingsHeaderInfo";
import SettingsSectionBasic from "@/features/config/SettingsSectionBasic";
import SettingsSectionUser from "@/features/config/SettingsSectionUser";
import SettingsSectionNetwork from "@/features/config/SettingsSectionNetwork";
import SettingsSectionData from "@/features/config/SettingsSectionData";
import { apiErrorReason } from "@/lib/api-error-message";

export default function SettingsPage() {
  const { t } = useTranslation();
  const { data: config, isLoading, error } = useConfig();
  // ★★?qr=1 は常駐アイコンの「設定画面をブラウザで開く」から来る(M34-02 段 3)。
  // トレイ側で QR を描くと Go の QR ライブラリと Win32 の描画ウィンドウが増えるため、
  // 既存の QR モーダル(QRCodeModal・FR407)を開くところまでにしている。
  //
  // ★★クエリは URL から落とさない(意図的。レビュー指摘 低-5) —— これはディープ
  // リンクであり、リロードすると同じ画面(QR が開いた設定画面)へ戻るのが素直である。
  // ★落とすと履歴を書き換えることになり、戻る操作の挙動が変わる。⇒ トレイから
  // 何度でも同じ URL を開ける方を採る。
  const [searchParams] = useSearchParams();
  const openQr = searchParams.get("qr") === "1";

  return (
    <main className="min-h-screen bg-muted/40 text-foreground">
      <Header />

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6" data-page-width="fixed">
        {isLoading && <p className="text-muted-foreground">{t("common.loading")}</p>}
        {error && (
          <p className="text-destructive">
            {t("common.error", { message: apiErrorReason(error, t) })}
          </p>
        )}
        {config && (
          <>
            {/* M48-04: バージョンとログのパスは先頭に小さく(旧「詳細情報」の節は消した)。 */}
            <SettingsHeaderInfo config={config} />
            <SettingsSectionBasic config={config} />
            <SettingsSectionUser />
            <SettingsSectionNetwork config={config} openQr={openQr} />
            <SettingsSectionData config={config} />
          </>
        )}
      </div>
    </main>
  );
}
