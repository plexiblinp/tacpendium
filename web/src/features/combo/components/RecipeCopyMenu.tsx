import { useRef, type SyntheticEvent } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, Copy } from "lucide-react";
import { toast } from "sonner";

import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { copyPlainText } from "@/features/combo-io/clipboard";
import { cn } from "@/lib/utils";

import { useRecipeCopyOptions } from "../hooks/useRecipeCopyOptions";
import type { RecipeCopyOptions } from "../recipeCopyText";

/**
 * レシピを文字でクリップボードへコピーする口(M68-01)。
 *
 * ★形はモックで開発者が決めた(2026-12-04)——左の文字の部分を押すと、メニューを出さずに
 *   前に選んだ中身(既定はレシピだけ)ですぐコピーする ／ 右の ▾ を押したときだけ、中身のチェックの
 *   メニューが開く。
 * ★★押しても行の既定の動き(セットプレイの項目の遷移 等)を起こさない。⇒ 口の外側で click ・keydown ・
 *   pointerdown の伝わりを止める(メニューはポータルに描かれるが、React の合成イベントは React の木を
 *   伝わるため、メニューの中の操作もここで止まる)。
 * ★文字は呼び手が組む(getText)。レシピが空なら null が返り、口は押せない。
 */

/** 見た目。compact＝一覧の先頭の列 ・ツリー(11px) ／ card＝詳細のセットプレイのカード ／ detail＝詳細の上の操作の行。 */
export type RecipeCopyVariant = "compact" | "card" | "detail";

const OPTION_KEYS: { key: keyof RecipeCopyOptions; labelKey: string }[] = [
  { key: "situation", labelKey: "recipeCopy.option.situation" },
  { key: "numbers", labelKey: "recipeCopy.option.numbers" },
  { key: "memo", labelKey: "recipeCopy.option.memo" },
];

// ★compact は先頭の列の既存の口(LEAD_CONTROL_CLASS＝文字 11px ・横の余白 4px)と同じ大きさにそろえる。
// ★M69-01 でアイコンだけにしたため、card ・detail の横の余白は px-3 → px-2 へ詰めた(文字の無い口が横に間延びしないように)。
const PART_CLASS: Record<RecipeCopyVariant, string> = {
  compact:
    "inline-flex items-center gap-0.5 whitespace-nowrap border border-border bg-card px-1 py-0.5 text-[11px] leading-tight text-foreground hover:bg-secondary disabled:opacity-40",
  card: "inline-flex items-center gap-1 whitespace-nowrap border border-input bg-card px-2 py-1 text-sm text-foreground hover:bg-muted/40 disabled:opacity-40",
  detail:
    "inline-flex items-center gap-1 whitespace-nowrap border border-border bg-muted px-2 py-1.5 text-sm font-medium text-foreground hover:bg-secondary disabled:opacity-40",
};

const TRIGGER_PAD: Record<RecipeCopyVariant, string> = {
  compact: "px-0.5",
  card: "px-1.5",
  detail: "px-1.5",
};

const ICON_SIZE: Record<RecipeCopyVariant, number> = { compact: 12, card: 14, detail: 14 };

export const RECIPE_COPY_TESTID = "recipe-copy";

export default function RecipeCopyMenu({
  getText,
  target,
  variant,
  testId = RECIPE_COPY_TESTID,
}: {
  /** 選んだ中身から文字を組む。null ならレシピが無い(口は押せない)。 */
  getText: (options: RecipeCopyOptions) => string | null;
  /**
   * 何をコピーするか(「コンボ #N のレシピ」等)。読み上げ名は「見える文言: target」の形に組む——
   * 見える文言を読み上げ名に含め(音声操作で当たるように＝WCAG 2.5.3)、行ごとに見分けられるようにする。
   */
  target: string;
  variant: RecipeCopyVariant;
  testId?: string;
}) {
  const { t } = useTranslation();
  const { options, setOption } = useRecipeCopyOptions();
  const available = getText(options) !== null;

  const copy = async () => {
    const text = getText(options);
    if (text === null) return;
    try {
      await copyPlainText(text);
      toast.success(t("recipeCopy.done"));
    } catch {
      toast.error(t("recipeCopy.failed"));
    }
  };

  // ★メニューの項目から押したコピーは、メニューが閉じてフォーカスが戻った後に打つ(onCloseAutoFocus)。
  //   安全でない文脈(LAN の http://)では copyPlainText が一時 textarea ＋ execCommand('copy') に落ちるが、
  //   開いたメニューはフォーカスを閉じ込めるため、その場で打つと textarea の選択が奪われて何も写らなかった
  //   (E2E (7) で再現。レビュー 中-2)。
  const pendingCopy = useRef(false);

  const stop = (e: SyntheticEvent) => e.stopPropagation();
  // ★★M69-01(手動確認を受けた開発者の決定 2026-12-19): 口は全面でアイコンだけにする(見える文字は出さない)。
  //   「文字コピー」と複製の操作の「コピー」が並んで紛らわしかったため。★label は読み上げ名(aria-label)と
  //   title にだけ使う——見える文言が無いので、読み上げ名の先頭は title と同じ語で始める(WCAG 2.5.3 は
  //   見える文言がある部品の決まりであり、アイコンだけの口は読み上げ名がそのまま名前になる)。
  const label = t(variant === "detail" ? "recipeCopy.labelDetail" : "recipeCopy.label");
  const buttonName = t("recipeCopy.nameFormat", { label, target });
  const menuName = t("recipeCopy.nameFormat", { label: t("recipeCopy.menuAria"), target });
  const iconSize = ICON_SIZE[variant];

  return (
    <span
      className="inline-flex"
      data-testid={testId}
      onClick={stop}
      onKeyDown={stop}
      onPointerDown={stop}
    >
      <button
        type="button"
        onClick={() => void copy()}
        disabled={!available}
        aria-label={buttonName}
        title={t("recipeCopy.title")}
        data-testid={`${testId}-button`}
        className={cn(PART_CLASS[variant], "rounded-l")}
      >
        <Copy size={iconSize} aria-hidden />
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            disabled={!available}
            aria-label={menuName}
            title={t("recipeCopy.menuAria")}
            data-testid={`${testId}-menu`}
            className={cn(PART_CLASS[variant], TRIGGER_PAD[variant], "-ml-px rounded-r")}
          >
            <ChevronDown size={iconSize} aria-hidden />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          className="min-w-[200px]"
          onCloseAutoFocus={() => {
            if (!pendingCopy.current) return;
            pendingCopy.current = false;
            void copy();
          }}
        >
          <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
            {t("recipeCopy.menuHeading")}
          </DropdownMenuLabel>
          {OPTION_KEYS.map(({ key, labelKey }) => (
            <DropdownMenuCheckboxItem
              key={key}
              checked={options[key]}
              onCheckedChange={(checked) => setOption(key, checked === true)}
              // チェックを切り替えてもメニューを閉じない(続けて選べるように。ColumnVisibilityMenu と同じ)。
              onSelect={(e) => e.preventDefault()}
            >
              {t(labelKey)}
            </DropdownMenuCheckboxItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => {
              pendingCopy.current = true;
            }}
            className="gap-2 font-medium"
          >
            <Copy size={14} aria-hidden />
            {t("recipeCopy.copyWithSelection")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  );
}
