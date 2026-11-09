import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { List, Bookmark, Plus, Settings } from "lucide-react";
import { findCurrentNavLink } from "@/lib/nav-current";

const HOME_PATH = "/";
const COMBOS_PATH = "/combos";

export default function Footer() {
  const { t } = useTranslation();
  const location = useLocation();

  const buttons = [
    { label: t("footer.combos"), icon: <List size={20} />, to: "/combos" },
    { label: t("footer.myCombos"), icon: <Bookmark size={20} />, to: "/mycombo" },
    { label: t("footer.newCombo"), icon: <Plus size={24} />, to: "/combos/new", highlighted: true },
    { label: t("footer.settings"), icon: <Settings size={20} />, to: "/settings" },
  ];

  // ★M44-05(CHANGE-244 b): ヘッダのナビと同じ判定(lib/nav-current.ts)へ寄せた。画面名の見出しを
  //   外したため、下位ルート(/combos/:id 等)でも親のボタンを光らせる。
  //   ★旧判定は「/combos は完全一致、他は区切り無しの前方一致」で、/combos/:id では光らなかった。
  //   ★中央の［新規］(/combos/new)も判定の候補に入れる——最長一致で /combos/new を採らせ、
  //     登録画面で［コンボ］が光らないようにするため(［新規］は常に強調色で、光らせる対象ではない)。
  //   ★`/`(スマホ幅のホーム)は従来どおり［コンボ］を光らせる——`/` を `/combos` の別名として判定へ渡す。
  const match = findCurrentNavLink(
    location.pathname === HOME_PATH ? COMBOS_PATH : location.pathname,
    buttons.map((b) => b.to)
  );
  const isActive = (to: string): boolean => match?.to === to;

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border sm:hidden"
      aria-label={t("footer.nav")}
    >
      <div className="flex items-end justify-around px-2 py-1">
        {buttons.map((btn) => {
          const active = !btn.highlighted && isActive(btn.to);
          return (
            <Link
              key={btn.to}
              to={btn.to}
              className={
                btn.highlighted
                  ? "flex flex-col items-center justify-center w-14 h-14 -mt-4 rounded-full bg-info text-info-foreground shadow-lg"
                  : `flex flex-col items-center justify-center px-2 py-1.5 ${active ? "text-info" : "text-muted-foreground"}`
              }
            >
              {btn.icon}
              <span className={btn.highlighted ? "text-[10px] mt-0.5" : "text-xs mt-0.5"}>
                {btn.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
