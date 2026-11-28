import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useIsMobile } from "@/hooks/useIsMobile";
import { cn } from "@/lib/utils";

import { useDraggableDialogOffset } from "../hooks/useDraggableDialogOffset";

interface Props {
  open: boolean;
  /** ［閉じる］・Esc ・後ろの暗い所。★閉じたときの後始末(技変更の取り消し)は呼び手が持つ。 */
  onOpenChange: (open: boolean) => void;
  /** 置き換える手(0 始まり)。null なら末尾へ足す。 */
  replacingIndex: number | null;
  /** 今のレシピの 1 手ずつの語(`formatRecipeWords`)。 */
  recipeWords: string[];
  /** 盤(仮想コントローラ ・全技一覧)。 */
  children: ReactNode;
}

/**
 * ★★M56-06(決定 C ・D ・§4.2): コンボ一覧のその場の編集で、技を足す盤を出す中央のダイアログ。
 *
 * - 中身は共有の `DialogContent` を通す(規則 9)。⇒ 開いている間は物理入力の効果が止まり(`ModalPresenceMarker`)、
 *   Esc ・後ろの暗い所 ・フォーカスの閉じ込めは今の仕組みのまま効く。
 * - 盤のボタンは専用画面と同じ大きさにする(幅を `max-w-3xl` まで広げる)。スマホ幅はほぼ全画面。
 * - PC では見出しの部分をつかんで動かせる(`useDraggableDialogOffset`)。位置は覚えない。
 * - 閉じる時期(技を 1 つ選んだら閉じる)は呼び手(`RecipeBuilder`)が決める。
 */
export function RecipeBoardDialog({
  open,
  onOpenChange,
  replacingIndex,
  recipeWords,
  children,
}: Props) {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const drag = useDraggableDialogOffset({ open, enabled: !isMobile });
  const replacing = replacingIndex !== null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        ref={drag.contentRef}
        style={drag.style}
        data-testid="recipe-board-dialog"
        data-replacing={replacing ? "true" : undefined}
        // ★M56-06(レビュー 低-3): 共有の DialogContent は中身ごとスクロールする(max-h-[85vh] overflow-y-auto)。
        //   ⇒ 中身が長いと、つかむ見出しがスクロールで隠れる。ここでは外枠をスクロールさせず(flex の縦並び ・overflow-hidden)、
        //   盤の部分だけをスクロールさせる。見出し ・［閉じる］はいつも見えている。
        className="flex w-[calc(100vw-1rem)] max-w-3xl flex-col gap-3 overflow-hidden p-4 max-sm:max-h-[calc(100dvh-1rem)] sm:w-full sm:p-6"
      >
        <DialogHeader
          {...drag.handleProps}
          data-testid="recipe-board-dialog-handle"
          className={cn("pr-8 text-left", !isMobile && "cursor-move select-none touch-none")}
        >
          <DialogTitle className="text-base">
            {replacing
              ? t("comboEditor.boardDialog.replaceTitle", { n: replacingIndex + 1 })
              : t("comboEditor.boardDialog.addTitle")}
          </DialogTitle>
          <DialogDescription
            data-testid="recipe-board-dialog-recipe"
            className="break-words font-mono text-xs"
          >
            {recipeWords.map((word, i) => (
              <span key={i}>
                {i > 0 && " > "}
                {i === replacingIndex ? (
                  <mark
                    data-testid="recipe-board-dialog-replacing-step"
                    className="rounded bg-warning-subtle px-0.5 text-warning-subtle-foreground ring-1 ring-warning"
                  >
                    {word}
                  </mark>
                ) : (
                  word
                )}
              </span>
            ))}
            {!replacing && (
              <span className="text-info" data-testid="recipe-board-dialog-append-here">
                {recipeWords.length > 0 && " > "}
                {t("comboEditor.boardDialog.appendHere")}
              </span>
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1" data-testid="recipe-board-dialog-body">
          {children}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" data-testid="recipe-board-dialog-close">
              {t("common.close")}
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
