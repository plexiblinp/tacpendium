import { Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useTheme } from "@/hooks/useTheme";

/**
 * ThemeToggle は共通ヘッダの配色の切り替え(M50-01)。押すたびに今の配色を明るい ⇄ 暗いへ反転し、保存する。
 *
 * ★形は開発者の決定(指示書 §9.4-2 (a))。「OS に従う」へ戻すのは設定画面の 3 択だけ。
 * ★★仮置きである(`D-1247` B)。開発者が実物を見て残すか決める。外すときは Header.tsx の配置の 1 行
 *   (と import の 1 行)を消すだけで済む(本部品とテストは残ってよい)。
 * ★アイコンは押した後の配色を示す(暗いときは太陽＝明るくする、明るいときは月＝暗くする)。
 */
export function ThemeToggle() {
  const { t } = useTranslation();
  const { resolved, toggle } = useTheme();
  const label = resolved === "dark" ? t("header.theme.toLight") : t("header.theme.toDark");
  const Icon = resolved === "dark" ? Sun : Moon;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="flex items-center shrink-0 p-1 rounded text-muted-foreground hover:text-info hover:bg-muted/40"
      data-testid="header-theme-toggle"
      data-theme-resolved={resolved}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
