import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { fetchJSON } from "@/lib/api-client";
import type { HealthResponse } from "@/types/api";
import type { ConfigResponse } from "./types";

interface Props {
  config: ConfigResponse;
}

// SettingsHeaderInfo は設定画面の先頭に、バージョンとログファイルのパスを小さく 2 行で出す
// (M48-04・CHANGE-251。旧「詳細情報」の節から移した。置き方は Plan で開発者が 2 行を選んだ)。
//
// ★ログのパスは、サーバが書き込み側と同じ規則で解決した絶対パス(logging.resolvedFile)を出す
// (ログの設定を変えた直後の再起動待ちの間だけは、実際の書き込み先と一致しない)。
// 解決できなかったとき(空)だけ、設定の値(logging.file)へ戻す。
// ★長い絶対パスで画面の幅を壊さないよう break-all で折り返す。選択してコピーできる通常の文字である。
export default function SettingsHeaderInfo({ config }: Props) {
  const { t } = useTranslation();
  const [version, setVersion] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    fetchJSON<HealthResponse>("/api/health")
      .then((res) => {
        if (!cancelled) setVersion(res.version);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const logFile = config.logging.resolvedFile || config.logging.file;

  return (
    <div className="text-xs text-gray-500 space-y-0.5" data-testid="settings-info">
      <p data-testid="settings-info-version">
        {t("settings.info.version")}: <span className="font-mono">{version || "..."}</span>
      </p>
      <p data-testid="settings-info-log-file">
        {t("settings.info.logFile")}: <span className="font-mono break-all">{logFile}</span>
      </p>
    </div>
  );
}
