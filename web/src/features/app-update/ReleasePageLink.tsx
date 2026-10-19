import { ExternalLink } from "lucide-react";

import { APP_RELEASES_PAGE_URL } from "@/constants/app-update";
import { isSafeHttpUrl } from "@/lib/safe-url";

interface Props {
  /** サーバが返した案内先。無い・http(s) でないときは公式の固定の URL へ倒す。 */
  href?: string;
  label: string;
  testId?: string;
}

/**
 * 公式のリリースのページへのリンク(M49-02)。
 *
 * ★別のタブで開く(アプリの画面を離れない)。★noopener noreferrer —— 開いた先へ
 *   このアプリの URL(LAN の IP を含みうる)を渡さない。
 * ★案内先はサーバが公式のリリースのページに限って返す(appupdate.releasePage)。
 *   画面でも http(s) 以外は描かない(safe-url と同じ方針)。
 */
export default function ReleasePageLink({ href, label, testId }: Props) {
  const url = href && isSafeHttpUrl(href) ? href : APP_RELEASES_PAGE_URL;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
      data-testid={testId}
    >
      {label}
      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
    </a>
  );
}
