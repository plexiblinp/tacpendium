import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { reloadPage } from "@/lib/page-reload";

interface Props {
  /** 出す文(App が apiErrorReason で作る。各画面の「届かない」の文と同じキーを通る)。 */
  message: string;
}

/**
 * ConfigUnreachableScreen は、入口の設定の取得(GET /api/config)が失敗したときにアプリ全体の代わりに出す(M60-01)。
 *
 * ★★この画面の間は、中の部品(設定を読む部品)をマウントしない。着手前は失敗の後に中の部品が
 *   `useConfig()` をマウントし、失敗した query の取り直し(retryOnMount)で query が `pending` へ戻り、
 *   App が「読み込み中」へ戻って中の部品を外す、を約 7 秒ごとに無限に繰り返した(M60-01 の実査)。
 * ★［再読み込み］はページの再読込である(開発者の決定＝M60-01 Plan §9.4-1)。自動では取り直さない
 *   (§1.1 の決定 3＝繰り返しを止める)。再読込は認証 → 利用者 → 設定の順にすべて取り直す。
 * ★置き場 ・見た目は「読み込み中」の表示と同じ(全画面の中央)。
 */
export default function ConfigUnreachableScreen({ message }: Props) {
  const { t } = useTranslation();
  // 二度押しを防ぐ(再読込が始まるまでの間)。
  const [pressed, setPressed] = useState(false);

  return (
    <div className="flex items-center justify-center min-h-screen p-4">
      <div role="alert" className="flex flex-col items-center gap-4 text-center max-w-md">
        <p className="text-destructive font-medium" data-testid="config-unreachable-message">
          {message}
        </p>
        <Button
          type="button"
          disabled={pressed}
          onClick={() => {
            setPressed(true);
            reloadPage();
          }}
        >
          {t("app.entry.reload")}
        </Button>
      </div>
    </div>
  );
}
