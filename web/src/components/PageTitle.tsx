import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface PageTitleProps {
  children: ReactNode;
  className?: string;
}

/**
 * PageTitle は共通ヘッダを持つページの画面名の見出し(`h1`)である。
 *
 * ★M44-05(CHANGE-244 b・問 12 案 B): 画面名は見た目の上では外し、現在の画面はナビの現在地で示す。
 *   - ★要素は消さず `sr-only` で残す——支援技術の利用者が画面を見分ける手段を残し、
 *     見出しの段の飛び(`h1` 無しでいきなり `h2`)を作らないため。
 *   - ★隠すのは `sm` 以上だけ——幅 639px 以下ではナビがメニュー(Sheet)の中に隠れ、
 *     フッタにも無いページ(ゴミ箱・比較 等)では画面名が唯一の手がかりになる(Plan 承認 2026-09-25)。
 *   - ★ナビのどのリンクにも当たらないページ(`/moves/edit`・`/game-update/combos`)には使わない。
 *     見出しを見せたまま残す(手がかりが他に無い)。
 */
export default function PageTitle({ children, className }: PageTitleProps) {
  return <h1 className={cn(className, "sm:sr-only")}>{children}</h1>;
}
