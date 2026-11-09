import { Fragment } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useIsMobile } from "@/hooks/useIsMobile";
import { useSessionStorage } from "@/hooks/useSessionStorage";
import { COLUMN_DEFINITIONS, type ColumnVisibility } from "@/constants/combo-list";
import type { ComboSummary } from "../types";
import ComboCard from "./ComboCard";
import ComboTableRow from "./ComboTableRow";
import SetupTreeRow from "./SetupTreeRow";

/**
 * 見出しセルの共通クラス。
 *
 * ★M44-02(CHANGE-239 a・開発者選択 04 案A): 見出しを語の途中で折らない
 * (「備(改行)考」「ダメー(改行)ジ」等)。★基底 `ui/table.tsx` の `TableHead` は
 * 全表(ゴミ箱・タグ管理・取込 等)で共有するため変えず、本表の中で掛ける(指示書 §1.3)。
 * ★セル側は nowrap にしない(M44-01 実測＝幅 1280 で表内の横スクロールが出る)。
 */
const HEAD_CLASS = "whitespace-nowrap";

interface ComboTableProps {
  combos: ComboSummary[];
  /** 削除の通知。★渡さない面では［削除］を描かない(no-op を渡さないこと)。 */
  onDelete?: (id: number) => void;
  visibility: ColumnVisibility;
  onStatusChange?: (comboId: number, combo: ComboSummary, newStatus: string) => void;
  statusChangingId?: number | null;
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
  emptyMessage?: string;
  newComboHref?: string;
  isSelectMode?: boolean;
  selectedIds?: number[];
  onToggleSelect?: (id: number) => void;
  isSelectionAtMax?: boolean;
  /**
   * ゲーム更新の影響コンボ専用画面のときだけ 3 列を足す(M28-02c / DES-005 §5.19b-4)。
   *
   * ★★列設定の共有物には一切触れない —— COLUMN_DEFINITIONS / ColumnVisibility /
   *   保存キー combo-list-columns-v1 に足すと、コンボ一覧とマイコンボの列設定にまで
   *   影響が出る(表示列カスタマイズのメニューにも自動で出てしまう)。
   * ★★足し方は既存の「optional prop があると 1 列生える」型に揃えてある
   *   (先例 = onStatusChange のステータス列 / isSelectMode のチェックボックス列)。
   */
  /** ［コピー］を描くか(既定 true)。★専用画面では出さない(ComboTableRow の注記を参照)。 */
  showCopy?: boolean;
  showGameUpdateColumns?: boolean;
  /** 「問題なし」を押したときの通知。★1 件ずつだけである(一括は作らない)。 */
  onAcknowledge?: (comboId: number) => void;
  /** 「問題なし」を送信中のコンボ id。 */
  acknowledgingId?: number | null;
  /** ★★「問題なし」に失敗したコンボ id。失敗を黙って消さないために要る。 */
  acknowledgeFailedId?: number | null;
  /**
   * レシピの見せ方の「面の既定」(保存値が null のときだけ効く)。既定 false。
   * ★M44-02: 一覧・マイコンボは `LIST_RECIPE_FULL_VIEW_DEFAULT`(縦)を渡す。
   *   影響コンボの専用画面は渡さない(面の既定を変えない)。
   */
  recipeSurfaceDefault?: boolean;
}

export default function ComboTable({
  combos,
  onDelete,
  visibility,
  onStatusChange,
  statusChangingId,
  hasActiveFilters,
  onClearFilters,
  emptyMessage,
  newComboHref,
  isSelectMode,
  selectedIds,
  onToggleSelect,
  isSelectionAtMax,
  showCopy,
  showGameUpdateColumns,
  onAcknowledge,
  acknowledgingId,
  acknowledgeFailedId,
  recipeSurfaceDefault = false,
}: ComboTableProps) {
  const { t } = useTranslation();
  // ★M44-02(CHANGE-239 d): 幅 639px 以下は表の代わりにカードを出す(useIsMobile の境界)。
  //   ★CSS で両方を描いて隠す形は採らない —— 同じ行が DOM に 2 つ在ると、E2E の
  //     `getByText` / `tr` 系のロケータがあいまいになり、支援技術も隠れた側を拾いうる。
  const isMobile = useIsMobile();
  const [expandedIds, setExpandedIds] = useSessionStorage<number[]>(
    "combo-list-expanded-ids-v1",
    [],
  );

  const toggleExpand = (id: number) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  if (combos.length === 0) {
    if (emptyMessage) {
      return (
        <div className="bg-card border border-border rounded-lg px-6 py-12 text-center text-muted-foreground">
          {emptyMessage}
        </div>
      );
    }
    if (hasActiveFilters) {
      return (
        <div className="bg-card border border-border rounded-lg px-6 py-12 text-center text-muted-foreground">
          <p>{t("comboList.emptyFiltered")}</p>
          {onClearFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="mt-3 text-sm text-info hover:underline"
            >
              {t("comboList.clearFilters")}
            </button>
          )}
        </div>
      );
    }
    return (
      <div className="bg-card border border-border rounded-lg px-6 py-12 text-center text-muted-foreground">
        <p>{t("comboList.empty")}</p>
        {newComboHref && (
          <Link
            to={newComboHref}
            className="inline-block mt-4 bg-info hover:bg-info/90 text-info-foreground text-sm font-medium px-4 py-2 rounded shadow-sm"
          >
            {t("comboList.emptyCta")}
          </Link>
        )}
      </div>
    );
  }

  // ★★M27-03 追補: 表示中の列数は **COLUMN_DEFINITIONS の並びから数える**。
  //
  //   ★`Object.values(visibility)` で数えてはいけない——`useColumnVisibility` は
  //     `{ ...DEFAULT, ...loaded }` でマージするため、**保存済みの古いキー
  //     (`starterSituation` 等)が余分なプロパティとして残り、1 列ぶん水増しする**。
  //     ⇒ 型に在る列だけを数える形にすると、この種の事故が構造的に起きなくなる。
  //   ★キーのバージョンは上げていない(上げると利用者の列設定が失われる)。
  const colSpan =
    2 +
    COLUMN_DEFINITIONS.filter((c) => visibility[c.key]).length +
    (onStatusChange ? 1 : 0) +
    (isSelectMode ? 1 : 0) +
    // ★専用画面の 3 列(変わった技 / 前提バージョン / 問題なし)。
    (showGameUpdateColumns ? 3 : 0);

  if (isMobile) {
    return (
      <ul className="space-y-2" data-testid="combo-card-list">
        {combos.map((combo) => {
          const canExpand = (combo.setups?.length ?? 0) > 0;
          return (
            <ComboCard
              key={combo.id}
              combo={combo}
              expanded={canExpand && expandedIds.includes(combo.id)}
              canExpand={canExpand}
              onToggleExpand={toggleExpand}
              onDelete={onDelete}
              visibility={visibility}
              onStatusChange={onStatusChange}
              statusChanging={statusChangingId === combo.id}
              showCopy={showCopy}
              showGameUpdateColumns={showGameUpdateColumns}
              onAcknowledge={onAcknowledge}
              acknowledging={acknowledgingId === combo.id}
              acknowledgeFailed={acknowledgeFailedId === combo.id}
              isSelectMode={isSelectMode}
              selected={selectedIds?.includes(combo.id)}
              onToggleSelect={onToggleSelect}
              selectionDisabled={!!isSelectionAtMax && !selectedIds?.includes(combo.id)}
              recipeSurfaceDefault={recipeSurfaceDefault}
            />
          );
        })}
      </ul>
    );
  }

  return (
    <div className="bg-card border border-border rounded-lg overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
            {isSelectMode && <TableHead className={`w-10 ${HEAD_CLASS}`}></TableHead>}
            <TableHead className={`w-10 ${HEAD_CLASS}`}></TableHead>
            {/* ★★M31-03(開発者確定 2026-09-09・案C): 列の並びは
                  ルート / ダメージ / ヒット種別 / 始動位置 / 相手の状態 /
                  タグ / 登録状態 / 備考 / セットプレイ数
                ★★並びの正本は 3 か所に分かれている —— 本ヘッダ ／ ComboTableRow の
                  セル ／ constants の COLUMN_DEFINITIONS(表示列メニューの並び)。
                  ⇒ 1 つだけ直すと見出しとセルがずれるが、tsc もテストも検出しない。
                  ★ComboTable.test.tsx の「3 か所の並びが一致する」検査が固定している。 */}
            {visibility.recipe && (
              <TableHead className={HEAD_CLASS}>{t("comboList.column.recipe")}</TableHead>
            )}
            {visibility.damage && (
              <TableHead className={HEAD_CLASS}>{t("comboList.column.damage")}</TableHead>
            )}
            {visibility.hitType && (
              <TableHead className={HEAD_CLASS}>{t("comboList.column.hitType")}</TableHead>
            )}
            {visibility.position && (
              <TableHead className={HEAD_CLASS}>{t("comboList.column.position")}</TableHead>
            )}
            {visibility.opponentStance && (
              <TableHead className={HEAD_CLASS}>{t("comboList.column.opponentStance")}</TableHead>
            )}
            {visibility.tags && (
              <TableHead className={HEAD_CLASS}>{t("comboList.column.tags")}</TableHead>
            )}
            {visibility.draftStatus && (
              <TableHead className={HEAD_CLASS}>{t("comboList.column.draftState")}</TableHead>
            )}
            {visibility.memo && (
              <TableHead className={HEAD_CLASS}>{t("comboList.column.memo")}</TableHead>
            )}
            {visibility.setupCount && (
              <TableHead className={`text-right ${HEAD_CLASS}`}>
                {t("comboList.column.setupCount")}
              </TableHead>
            )}
            {showGameUpdateColumns && (
              <>
                <TableHead className={HEAD_CLASS}>{t("gameUpdate.columnAffectedMoves")}</TableHead>
                <TableHead className={HEAD_CLASS}>{t("gameUpdate.columnBaselineVersion")}</TableHead>
                <TableHead className={HEAD_CLASS}>{t("gameUpdate.columnAcknowledge")}</TableHead>
              </>
            )}
            {onStatusChange && (
              <TableHead className={HEAD_CLASS}>{t("myCombo.statusColumn")}</TableHead>
            )}
            <TableHead className={HEAD_CLASS}>{t("comboList.column.actions")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {combos.map((combo) => {
            const canExpand = (combo.setups?.length ?? 0) > 0;
            const isExpanded = expandedIds.includes(combo.id);
            return (
              <Fragment key={combo.id}>
                <ComboTableRow
                  combo={combo}
                  expanded={canExpand && isExpanded}
                  canExpand={canExpand}
                  onToggleExpand={toggleExpand}
                  onDelete={onDelete}
                  visibility={visibility}
                  onStatusChange={onStatusChange}
                  statusChanging={statusChangingId === combo.id}
                  showCopy={showCopy}
                  showGameUpdateColumns={showGameUpdateColumns}
                  onAcknowledge={onAcknowledge}
                  acknowledging={acknowledgingId === combo.id}
                  acknowledgeFailed={acknowledgeFailedId === combo.id}
                  isSelectMode={isSelectMode}
                  selected={selectedIds?.includes(combo.id)}
                  onToggleSelect={onToggleSelect}
                  selectionDisabled={!!isSelectionAtMax && !selectedIds?.includes(combo.id)}
                  recipeSurfaceDefault={recipeSurfaceDefault}
                />
                {canExpand && isExpanded && (
                  <SetupTreeRow
                    setups={combo.setups!}
                    colSpan={colSpan}
                  />
                )}
              </Fragment>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
