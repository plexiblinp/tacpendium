import type { ReactNode } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";

import { Checkbox } from "@/components/ui/checkbox";
import {
  COLUMN_TEST_IDS,
  HIT_TYPE_LABEL_KEYS,
  OPPONENT_STANCE_LABEL_KEYS,
  POSITION_LABEL_KEYS,
  type ColumnVisibility,
} from "@/constants/combo-list";
import { TAG_CATEGORY_MYCOMBO_STATUS } from "@/constants/mycombo";
import { TagBadgeList } from "@/features/tag/components/TagBadgeList";
import { gameUpdateReturnState } from "@/features/game-update/return-to";
import type { ComboSummary } from "../types";
import { useRecipeFullView } from "../hooks/useRecipeFullView";
import { formatDamage, formatMemo, labelFor } from "../utils";
import {
  AcknowledgeControl,
  ComboRowActions,
  INLINE_HIGHLIGHT_ATTR,
  INLINE_HIGHLIGHT_CLASS,
  type RowInlineEdit,
  MyComboStatusCell,
  RowLeadControls,
} from "./ComboTableRow";
import { ComboRecipeCopy } from "./RecipeCopyButtons";
import RecipeText, { MemoFirstLine } from "./RecipeText";
import { SetupTreeItems } from "./SetupTreeRow";

interface ComboCardProps {
  combo: ComboSummary;
  expanded: boolean;
  canExpand: boolean;
  onToggleExpand: (id: number) => void;
  onDelete?: (id: number) => void;
  visibility: ColumnVisibility;
  onStatusChange?: (comboId: number, combo: ComboSummary, newStatus: string) => void;
  statusChanging?: boolean;
  isSelectMode?: boolean;
  selected?: boolean;
  onToggleSelect?: (id: number) => void;
  selectionDisabled?: boolean;
  showCopy?: boolean;
  showGameUpdateColumns?: boolean;
  onAcknowledge?: (comboId: number) => void;
  acknowledging?: boolean;
  acknowledgeFailed?: boolean;
  recipeSurfaceDefault?: boolean;
  /** ★M56-02: その場で直す口(コンボ一覧だけが渡す)。フォームそのものは表(ComboTable)がカードの次に描く。 */
  inlineEdit?: RowInlineEdit;
  /** ★M56-02: セットプレイのツリーの項目を押したとき(省略時は `/setups/:id` へ移る)。 */
  onSetupClick?: (setupId: number) => void;
  /** ★M68-01: レシピを文字でコピーする口を出すか(一覧 ・マイコンボだけ。表の行と同じ)。 */
  showRecipeCopy?: boolean;
}

const CHIP_CLASS =
  "inline-block rounded border border-border bg-muted/40 px-1.5 py-0.5 text-[11px] text-muted-foreground";

/**
 * 幅 639px 以下で表の 1 行の代わりに出すカード(M44-02・CHANGE-239 d・開発者選択 10 一覧 案A)。
 *
 * ★★本部品は表(ComboTable)と同じ 3 面で使われる —— 一覧 ／ マイコンボ ／ 影響コンボの専用画面。
 *   ★開発者が選んだのは一覧とマイコンボ(「マイコンボは一覧と同じ形式」)であり、
 *     専用画面は同じ部品を使うため一緒にカードになる(指示書 §4.4。事実として報告する)。
 * ★★出す項目は**表示列の設定(`combo-list-columns-v1`)に従う**。表で隠した列はカードでも出さない
 *   (設定の意味を表とカードで分けない。推測で進めてよい項目＝指示書 §9.2)。
 * ★並び(モック `mobile.html` 一覧 案A): レシピとダメージ(右寄せ・太字)→ 状況のチップ → 操作。
 *   ★チップには項目名を前置する(★M44-02 追補で変更。旧は値だけ＋ title だったが、
 *     スマホではツールチップが出ず「-」「不問」が読めなかった)。ダメージにも項目名を添える。
 *   ★備考は 1 か所だけ(備考列 ON なら備考の行、OFF ならメモの 1 行目)。
 * ★testid は表のセルと同じもの(COLUMN_TEST_IDS)を付ける —— 表とカードは同時に描かないため衝突しない。
 */
export default function ComboCard({
  combo,
  expanded,
  canExpand,
  onToggleExpand,
  onDelete,
  visibility,
  onStatusChange,
  statusChanging,
  isSelectMode,
  selected,
  onToggleSelect,
  selectionDisabled,
  showCopy = true,
  showGameUpdateColumns,
  onAcknowledge,
  acknowledging,
  acknowledgeFailed,
  recipeSurfaceDefault = false,
  inlineEdit,
  onSetupClick,
  showRecipeCopy = false,
}: ComboCardProps) {
  const { t } = useTranslation();
  const { fullView } = useRecipeFullView(recipeSurfaceDefault);

  // ★★M44-02 追補(開発者回答 2026-09-23): チップには項目名を前置する(「相手の状態 不問」)。
  //   ★旧は値だけを出し列名を title に入れていたが、スマホではツールチップが出ないため、
  //     「-」「不問」が何の値か読めなかった(開発者の指摘)。
  //   ★セットプレイ数は値に項目名を含む。登録状態のバッジとタグは値そのものが種類を表す。
  const chips: {
    key: string;
    label: string;
    value: ReactNode;
    testId?: string;
    showLabel: boolean;
  }[] = [];
  if (visibility.hitType) {
    chips.push({
      key: "hitType",
      label: t("comboList.column.hitType"),
      value: labelFor(HIT_TYPE_LABEL_KEYS, combo.hitType, t),
      testId: COLUMN_TEST_IDS.hitType,
      showLabel: true,
    });
  }
  if (visibility.position) {
    chips.push({
      key: "position",
      label: t("comboList.column.position"),
      value: labelFor(POSITION_LABEL_KEYS, combo.position, t),
      testId: COLUMN_TEST_IDS.position,
      showLabel: true,
    });
  }
  if (visibility.opponentStance) {
    chips.push({
      key: "opponentStance",
      label: t("comboList.column.opponentStance"),
      value: labelFor(OPPONENT_STANCE_LABEL_KEYS, combo.opponentStance, t),
      testId: COLUMN_TEST_IDS.opponentStance,
      showLabel: true,
    });
  }
  if (visibility.setupCount) {
    chips.push({
      key: "setupCount",
      label: t("comboList.column.setupCount"),
      value: `${t("comboList.column.setupCount")} ${combo.setups?.length ?? 0}`,
      testId: COLUMN_TEST_IDS.setupCount,
      showLabel: false,
    });
  }

  return (
    <li
      className={`${inlineEdit?.highlight ? INLINE_HIGHLIGHT_CLASS : "bg-card"} border border-border rounded-lg px-3 py-2.5`}
      data-testid="combo-card"
      {...(inlineEdit?.highlight ? { [INLINE_HIGHLIGHT_ATTR]: "true" } : {})}
    >
      <div className="flex items-start gap-2">
        {isSelectMode && (
          <Checkbox
            checked={!!selected}
            disabled={!!selectionDisabled}
            onCheckedChange={() => onToggleSelect?.(combo.id)}
            aria-label={t("comboList.selectComboAria", { id: combo.id })}
            className="mt-0.5"
          />
        )}
        {/* ★★M56-05: 表の行と同じ先頭の口(セットプレイの展開 ＋ その下にその場で直す)。 */}
        {(canExpand || inlineEdit || showRecipeCopy) && (
          <RowLeadControls
            comboId={combo.id}
            canExpand={canExpand}
            expanded={expanded}
            onToggleExpand={onToggleExpand}
            inlineEdit={inlineEdit}
            recipeCopy={
              showRecipeCopy ? (
                <ComboRecipeCopy combo={combo} recipe={combo.defaultRecipe} variant="compact" />
              ) : undefined
            }
          />
        )}
        <div className="min-w-0 flex-1">
          {visibility.recipe && (
            // ★詳細へのリンクはレシピが持つ(DETAIL_LINK_COLUMN と同じ)。
            //   ★MemoFirstLine はリンクの外(role="note" の別情報。ComboTableRow と同じ理由)。
            <div className="text-sm text-muted-foreground" data-testid={COLUMN_TEST_IDS.recipe}>
              {/* ★M44-02 追補: 備考は 1 か所だけに出す。備考列 ON なら下の備考の行、
                  OFF ならここ(メモの 1 行目)。旧は両方出て上下 2 か所に並んでいた(開発者の指摘)。 */}
              {!visibility.memo && <MemoFirstLine memo={combo.memo} />}
              {/* ★M48-03 #7: 専用画面からの詳細は出発点を渡す(ComboTableRow と同じ)。 */}
              <Link
                to={`/combos/${combo.id}`}
                state={gameUpdateReturnState(!!showGameUpdateColumns)}
                className="text-info hover:underline"
              >
                <RecipeText recipe={combo.defaultRecipe} fullView={fullView} />
              </Link>
            </div>
          )}
        </div>
        {visibility.damage && (
          // ★M44-02 追補(開発者の指摘「右上の数字が何か分からない」): 項目名を上に添える。
          <span
            className="shrink-0 flex flex-col items-end leading-tight"
            title={t("comboList.column.damage")}
            data-testid="combo-card-damage"
          >
            <span className="text-[10px] text-muted-foreground">{t("comboList.column.damage")}</span>
            <span className="font-bold tabular-nums text-foreground">
              {formatDamage(combo.damage)}
            </span>
          </span>
        )}
      </div>

      {(chips.length > 0 || visibility.draftStatus || visibility.tags) && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          {chips.map((c) => (
            // ★title は項目名を出さないチップ(セットプレイ数)の補助として残す(害は無い)。
            <span key={c.key} className={CHIP_CLASS} title={c.label}>
              {c.showLabel && (
                <span className="mr-1 text-muted-foreground" data-testid="combo-card-chip-label">
                  {c.label}
                </span>
              )}
              <span data-testid={c.testId}>{c.value}</span>
            </span>
          ))}
          {visibility.draftStatus &&
            (combo.isDraft ? (
              <span className="bg-provisional-subtle text-provisional-subtle-foreground px-1.5 py-0.5 rounded text-[11px]">
                {t("comboList.draftBadge")}
              </span>
            ) : (
              <span className="bg-success-subtle text-success-subtle-foreground px-1.5 py-0.5 rounded text-[11px]">
                {t("comboList.officialBadge")}
              </span>
            ))}
          {visibility.tags && (
            <TagBadgeList
              tags={combo.tags}
              excludeCategories={[TAG_CATEGORY_MYCOMBO_STATUS]}
              maxVisible={3}
            />
          )}
        </div>
      )}

      {visibility.memo && combo.memo && (
        // ★M44-02 追補: 項目名「備考」を前置し、最大 2 行で折り返す(表の備考セルと同じ規則)。
        <p
          className="mt-1 text-xs text-muted-foreground line-clamp-2 break-words"
          title={combo.memo}
          data-testid="combo-card-memo"
        >
          <span className="mr-1 text-muted-foreground">{t("comboList.column.memo")}</span>
          {formatMemo(combo.memo)}
        </p>
      )}

      {showGameUpdateColumns && (
        <dl className="mt-1.5 grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          <dt className="text-muted-foreground">{t("gameUpdate.columnAffectedMoves")}</dt>
          <dd data-testid="combo-affected-moves">
            {combo.affectedMoves.length > 0
              ? combo.affectedMoves.map((m) => m.nameJa?.trim() || m.code).join(" / ")
              : "-"}
          </dd>
          <dt className="text-muted-foreground">{t("gameUpdate.columnBaselineVersion")}</dt>
          <dd className="tabular-nums" data-testid="combo-baseline-version">
            {combo.baselineVersion ?? t("gameUpdate.baselineUnknown")}
          </dd>
        </dl>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-x-1 gap-y-2 text-sm">
        {onStatusChange && (
          <div className="mr-auto">
            <MyComboStatusCell
              combo={combo}
              onStatusChange={onStatusChange}
              disabled={!!statusChanging}
              lockedByInlineEdit={!!inlineEdit?.open}
            />
          </div>
        )}
        {showGameUpdateColumns && (
          <span className="mr-3">
            <AcknowledgeControl
              comboId={combo.id}
              onAcknowledge={onAcknowledge}
              acknowledging={acknowledging}
              acknowledgeFailed={acknowledgeFailed}
            />
          </span>
        )}
        <span className="whitespace-nowrap">
          <ComboRowActions
            comboId={combo.id}
            onDelete={onDelete}
            showCopy={showCopy}
            fromGameUpdate={!!showGameUpdateColumns}
            inlineEdit={inlineEdit}
          />
        </span>
      </div>

      {canExpand && expanded && combo.setups && (
        <div className="mt-2 border-t border-border pt-1 pl-4 text-sm">
          <SetupTreeItems
            setups={combo.setups}
            onSetupClick={onSetupClick}
            parentCombo={showRecipeCopy ? combo : undefined}
          />
        </div>
      )}
    </li>
  );
}
