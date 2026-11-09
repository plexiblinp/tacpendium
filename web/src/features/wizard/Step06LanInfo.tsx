import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { NetworkInfo } from "@/features/config/types";
import QRCodeModal from "@/features/config/QRCodeModal";

interface Props {
  network: NetworkInfo;
  onNext: () => void;
  onPrev: () => void;
}

export default function Step06LanInfo({ network, onNext, onPrev }: Props) {
  const { t } = useTranslation();
  const [showQr, setShowQr] = useState(false);

  return (
    <div>
      <h2 className="text-xl font-bold mb-4">{t("wizard.step6.title")}</h2>
      <p className="text-muted-foreground mb-6">{t("wizard.step6.description")}</p>
      {network.lanUrl ? (
        <div className="mb-6">
          <p className="text-sm text-muted-foreground mb-1">{t("settings.network.lanUrl")}</p>
          <p className="font-mono text-info break-all">{network.lanUrl}</p>
          <button
            type="button"
            onClick={() => setShowQr(true)}
            className="mt-3 px-4 py-2 border border-input rounded hover:bg-muted/40 text-sm"
          >
            {t("wizard.step6.showQr")}
          </button>
        </div>
      ) : (
        <p className="text-muted-foreground mb-6">{t("settings.network.noLanIp")}</p>
      )}
      <div className="flex justify-between">
        <button type="button" onClick={onPrev} className="px-4 py-2 text-muted-foreground hover:text-foreground">
          {t("wizard.prev")}
        </button>
        <button type="button" onClick={onNext} className="px-6 py-2 bg-info text-info-foreground rounded hover:bg-info/90">
          {t("wizard.next")}
        </button>
      </div>
      {showQr && network.lanUrl && (
        <QRCodeModal url={network.lanUrl} onClose={() => setShowQr(false)} />
      )}
    </div>
  );
}
