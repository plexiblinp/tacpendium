import { Fragment, type ReactNode } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useIsMobile } from "@/hooks/useIsMobile";
import { useSessionStorage } from "@/hooks/useSessionStorage";
import { COLUMN_DEFINITIONS, type ColumnVisibility } from "@/constants/combo-list";
import type { ComboSummary } from "../types";
import ComboCard from "./ComboCard";
import ComboTableRow, { NARROW_CELL_PX, type RowInlineEdit } from "./ComboTableRow";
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

/**
 * 横の余白が既定(16px＝`TableHead` の `px-4`)の列の見出し。★M63-01: 幅 1400px 未満では横の余白を詰める(`NARROW_CELL_PX` の注記)。
 *   ★先頭 ・ステータス ・選択の列は `HEAD_CLASS` のまま(余白を詰めない)。
 */
const DATA_HEAD_CLASS = `${HEAD_CLASS} ${NARROW_CELL_PX}`;

/**
 * その場で直す(M56-02)の切り替え。★既定は切(渡さない)——コンボ一覧だけが渡す(開発者の決定 A)。
 *   マイコンボ ・影響コンボは渡さないため、口もフォームも描かれない。
 * ★開いている行は 1 つ(決定 B)。どの行を開くか ・確かめるかは一覧(呼び手)が決め、表は描くだけである。
 * ★セットプレイのツリーの展開(`combo-list-expanded-ids-v1`)とは別の仕組みとして並べる
 *   (ツリーは今のまま複数開ける。フォームはツリーの下に描く)。
 */
export interface ComboTableInlineEdit {
  /** フォームを開いている行の id。null＝どれも開いていない。 */
  editingId: number | null;
  /** 行の口を押した(開く ・閉じる)。 */
  onToggle: (id: number) => void;
  /** 開いた行の下に描くフォーム。 */
  renderEditor: (combo: ComboSummary) => ReactNode;
  /** 札「保存しました」を出す行の id。 */
  savedId?: number | null;
  /** 札の × を押した。 */
  onDismissSaved?: () => void;
  /**
   * ★M56-03: 表の先頭(1 行目の上)に描くもの＝簡易登録の面、または保存の後の［続けて登録］。
   *   ★一覧が 0 件のとき(空の案内)にも、その上に描く(初めてのキャラで 0 件はよくある)。
   *   ★2 ページ目以降でも先頭に描く(どのページの表でも 1 行目の上)。
   */
  top?: ReactNode;
  /** ★M56-03: 一時的に目立たせる行の id(簡易登録で作った行)。 */
  highlightId?: number | null;
}

/** その場のフォームを包む領域の印(E2E ・テストが引く)。 */
export const INLINE_EDITOR_TEST_ID = "combo-inline-editor";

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
  /** ［コピー］(M68-01 で「複製」へ改名 → M69-01 で戻した)を描くか(既定 true)。★専用画面では出さない(ComboTableRow の注記を参照)。 */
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
  /** ★M56-02: その場で直す(既定は切。コンボ一覧だけが渡す＝決定 A)。 */
  inlineEdit?: ComboTableInlineEdit;
  /** ★M56-02: 一覧を取り直している間(前のページを出したまま取る)。表に aria-busy を付ける。 */
  busy?: boolean;
  /**
   * ★M56-02(レビュー 高-1): セットプレイのツリーの項目を押したとき。省略時は今のまま `/setups/:id` へ移る。
   *   コンボ一覧は、その場の編集の確かめを通すために渡す。
   */
  onSetupClick?: (setupId: number) => void;
  /**
   * ★M68-01: レシピを文字でコピーする口を出すか(既定 false)。行 ・カードの先頭の口と、セットプレイのツリーの項目に出る。
   *   一覧 ・マイコンボだけが渡す(影響コンボの専用画面は渡さない＝指示書の置き場の外)。
   */
  showRecipeCopy?: boolean;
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
  inlineEdit,
  busy = false,
  onSetupClick,
  showRecipeCopy = false,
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

  // ★M56-03: 表の先頭に描くもの(簡易登録の面 ・［続けて登録］)。
  const top = inlineEdit?.top ?? null;

  // 0 件のときの案内(今のまま)。
  const renderEmpty = () => {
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
  };

  if (combos.length === 0) {
    // ★M56-03: 0 件でも簡易登録の面 ・［続けて登録］を出す(空の案内の上)。
    if (top != null) {
      return (
        <div className="space-y-3">
          <div className="bg-card border border-border rounded-lg px-3 py-3">{top}</div>
          {renderEmpty()}
        </div>
      );
    }
    return renderEmpty();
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

  // ★M56-02: 行ごとの口の値(開いているか ・札)。
  const rowInlineEdit = (combo: ComboSummary): RowInlineEdit | undefined =>
    inlineEdit && {
      open: inlineEdit.editingId === combo.id,
      onToggle: () => inlineEdit.onToggle(combo.id),
      saved: inlineEdit.savedId === combo.id,
      onDismissSaved: inlineEdit.onDismissSaved,
      highlight: inlineEdit.highlightId === combo.id,
    };
  const isEditing = (combo: ComboSummary) => !!inlineEdit && inlineEdit.editingId === combo.id;
  // ★フォームの領域。名前は「コンボ N の編集」(支援技術が、どの行のフォームかを読める)。
  const editorRegion = (combo: ComboSummary) => (
    <section
      aria-label={t("comboList.inlineEdit.regionLabel", { id: combo.id })}
      data-testid={INLINE_EDITOR_TEST_ID}
      data-combo-id={combo.id}
    >
      {inlineEdit?.renderEditor(combo)}
    </section>
  );

  if (isMobile) {
    return (
      <ul className="space-y-2" data-testid="combo-card-list" aria-busy={busy || undefined}>
        {/* ★M56-03: 簡易登録の面 ・［続けて登録］はカードの先頭。 */}
        {top != null && (
          <li className="bg-card border border-border rounded-lg px-3 py-3">{top}</li>
        )}
        {combos.map((combo) => {
          const canExpand = (combo.setups?.length ?? 0) > 0;
          return (
            <Fragment key={combo.id}>
              <ComboCard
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
                inlineEdit={rowInlineEdit(combo)}
                onSetupClick={onSetupClick}
                showRecipeCopy={showRecipeCopy}
              />
              {/* ★M56-02: スマホ幅ではフォームをカードの下に出す(開発者の決定 2026-11-14)。 */}
              {isEditing(combo) && (
                <li className="bg-card border border-border rounded-lg px-3 py-3">
                  {editorRegion(combo)}
                </li>
              )}
            </Fragment>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="bg-card border border-border rounded-lg overflow-x-auto" aria-busy={busy || undefined}>
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
            {isSelectMode && <TableHead className={`w-10 ${HEAD_CLASS}`}></TableHead>}
            {/* ★M56-05: 先頭の列(セットプレイ ・直す の口)は横の余白を詰める(幅 1280 で表を枠に収めるため)。 */}
            <TableHead className={`w-10 ${HEAD_CLASS} px-2`}></TableHead>
            {/* ★★M31-03(開発者確定 2026-09-09・案C): 列の並びは
                  ルート / ダメージ / ヒット種別 / 始動位置 / 相手の状態 /
                  タグ / 登録状態 / 備考 / セットプレイ数
                ★★並びの正本は 3 か所に分かれている —— 本ヘッダ ／ ComboTableRow の
                  セル ／ constants の COLUMN_DEFINITIONS(表示列メニューの並び)。
                  ⇒ 1 つだけ直すと見出しとセルがずれるが、tsc もテストも検出しない。
                  ★ComboTable.test.tsx の「3 か所の並びが一致する」検査が固定している。 */}
            {visibility.recipe && (
              <TableHead className={DATA_HEAD_CLASS}>{t("comboList.column.recipe")}</TableHead>
            )}
            {visibility.damage && (
              <TableHead className={DATA_HEAD_CLASS}>{t("comboList.column.damage")}</TableHead>
            )}
            {visibility.hitType && (
              <TableHead className={DATA_HEAD_CLASS}>{t("comboList.column.hitType")}</TableHead>
            )}
            {visibility.position && (
              <TableHead className={DATA_HEAD_CLASS}>{t("comboList.column.position")}</TableHead>
            )}
            {visibility.opponentStance && (
              <TableHead className={DATA_HEAD_CLASS}>{t("comboList.column.opponentStance")}</TableHead>
            )}
            {visibility.tags && (
              <TableHead className={DATA_HEAD_CLASS}>{t("comboList.column.tags")}</TableHead>
            )}
            {visibility.draftStatus && (
              <TableHead className={DATA_HEAD_CLASS}>{t("comboList.column.draftState")}</TableHead>
            )}
            {visibility.memo && (
              <TableHead className={DATA_HEAD_CLASS}>{t("comboList.column.memo")}</TableHead>
            )}
            {visibility.setupCount && (
              <TableHead className={`text-right ${DATA_HEAD_CLASS}`}>
                {t("comboList.column.setupCount")}
              </TableHead>
            )}
            {showGameUpdateColumns && (
              <>
                <TableHead className={DATA_HEAD_CLASS}>{t("gameUpdate.columnAffectedMoves")}</TableHead>
                <TableHead className={DATA_HEAD_CLASS}>{t("gameUpdate.columnBaselineVersion")}</TableHead>
                <TableHead className={DATA_HEAD_CLASS}>{t("gameUpdate.columnAcknowledge")}</TableHead>
              </>
            )}
            {onStatusChange && (
              // ★M56-05: ステータスの列も横の余白を詰める(先頭の列が文言つきの口で広がったぶんを戻す)。
              <TableHead className={`${HEAD_CLASS} px-2`}>{t("myCombo.statusColumn")}</TableHead>
            )}
            <TableHead className={DATA_HEAD_CLASS}>{t("comboList.column.actions")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {/* ★M56-03: 簡易登録の面 ・［続けて登録］は表の先頭(1 行目の上)の全幅の 1 セル。 */}
          {top != null && (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={colSpan} className="bg-muted/20 p-4">
                {top}
              </TableCell>
            </TableRow>
          )}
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
                  inlineEdit={rowInlineEdit(combo)}
                  showRecipeCopy={showRecipeCopy}
                />
                {canExpand && isExpanded && (
                  <SetupTreeRow
                    setups={combo.setups!}
                    colSpan={colSpan}
                    onSetupClick={onSetupClick}
                    parentCombo={showRecipeCopy ? combo : undefined}
                  />
                )}
                {/* ★M56-02: その行の下にフォームを出す(全幅の 1 セル)。ツリーを開いていればその下。
                    ★★M56-05: 中身は最小の項目の形(9 項目 ・PC は 2 段組)。全項目は［全部の項目を編集］(専用画面)で直す。 */}
                {isEditing(combo) && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={colSpan} className="bg-muted/20 p-4">
                      {editorRegion(combo)}
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
