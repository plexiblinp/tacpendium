import { useMemo, useCallback, useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import Header from "@/components/Header";
import { useQuery } from "@tanstack/react-query";

import { MAX_COMPARE_COMBOS } from "@/constants/compare";
import { MAX_EXPORT_SELECTION } from "@/constants/export";
import { useSelectMode } from "@/features/combo/hooks/useSelectMode";
import ExportDialog from "@/features/combo-io/components/ExportDialog";

import {
  TAG_CATEGORY_MYCOMBO_STATUS,
  MYCOMBO_STATUS_VALUES,
  MYCOMBO_STATUS_TAG_NAMES,
  DEFAULT_MYCOMBO_STATUS,
  type MyComboStatus,
} from "@/constants/mycombo";
import {
  SORT_FIELD_VALUES,
  DEFAULT_SORT_FIELD,
  DEFAULT_SORT_ORDER,
  LIST_RECIPE_FULL_VIEW_DEFAULT,
  type SortField,
  type SortOrder,
} from "@/constants/combo-list";
import { useCombos, useDeleteCombo, type ComboListFilter } from "@/features/combo/api";
import type { ComboSummary } from "@/features/combo/types";
import { useColumnVisibility } from "@/features/combo/hooks/useColumnVisibility";
import { useResolvedCharacterId } from "@/features/combo/hooks/useResolvedCharacterId";
import { tagApi } from "@/features/tag/api/tagApi";
import { queryKeys } from "@/lib/query-keys";

import { useMyComboStatusCounts } from "../hooks/useMyComboStatusCounts";
import { useMyComboViewRetention } from "../hooks/useMyComboViewRetention";
import { useUpdateMyComboStatus } from "../hooks/useUpdateMyComboStatus";
import ComboTable from "@/features/combo/components/ComboTable";
import ComboListPagination from "@/features/combo/components/ComboListPagination";
import {
  DEFAULT_PAGE_SIZE,
  PAGE_QUERY_KEY,
  PAGE_SIZE_QUERY_KEY,
  clampPage,
  countOffPage,
  pageOffset,
  parsePage,
  parsePageSize,
} from "@/features/combo/pagination";
import ComboSortDisplayRow from "@/features/combo/components/ComboSortDisplayRow";
import { DeleteComboConfirm } from "@/features/combo/components/DeleteComboConfirm";
import { apiErrorReason } from "@/lib/api-error-message";
import CharacterSelector from "./CharacterSelector";
import MyComboStatusTabs from "./MyComboStatusTabs";

function isMyComboStatus(v: string | null): v is MyComboStatus {
  return MYCOMBO_STATUS_VALUES.includes(v as MyComboStatus);
}

function isSortField(v: string | null): v is SortField {
  return SORT_FIELD_VALUES.includes(v as SortField);
}

export default function MyComboPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  // ★M48-02(CHANGE-247 b): 寄り道して戻ったときの保持を一覧とそろえる(専用キー)。
  useMyComboViewRetention(searchParams, setSearchParams);
  const {
    isSelectMode,
    selectedIds,
    isAtMax,
    enterSelectMode,
    exitSelectMode,
    toggle,
    clear: clearSelection,
  } = useSelectMode(MAX_EXPORT_SELECTION);
  const [selectModeMessage, setSelectModeMessage] = useState<{
    kind: "info" | "error";
    text: string;
  } | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);

  const statusParam = searchParams.get("status");
  const status: MyComboStatus = isMyComboStatus(statusParam) ? statusParam : DEFAULT_MYCOMBO_STATUS;

  const sortParam = searchParams.get("sort");
  const sort: SortField = isSortField(sortParam) ? sortParam : DEFAULT_SORT_FIELD;

  const orderParam = searchParams.get("order");
  const order: SortOrder = orderParam === "asc" ? "asc" : "desc";

  // ★M56-04: ページ送り(一覧と同じ query 名・同じ値域)。
  //   ★キャラ ・ステータス ・並べ替え ・件数を変えたら page を消す(⇒ 1 ページ目・§4.2)。
  //   ★本画面の setSearchParams は「変えた点だけ足し引きする」形のため、page を明示して消す
  //     (一覧の useComboListFilters は query を作り直すので自動で消える)。
  const page = parsePage(searchParams.get(PAGE_QUERY_KEY));
  const pageSize = parsePageSize(searchParams.get(PAGE_SIZE_QUERY_KEY));

  // M7-04-2: 複数キャラ対応。CharacterSelector の onChange を実配線する。
  //
  // M24-01 §4.1-7(SM-058 / D-545): コンボ一覧での選択キャラを引き継ぐ。
  // ★引き継ぐのは対象キャラだけである。タグ・状況・仮登録トグル・ソートは一覧のキーから
  //   持ち込まない——持ち込むと DES-005 §5.5 のステータス切替タブ(使用中/練習中/頻度低下)と
  //   衝突し、2 画面の絞り込み・並びが混ざる。
  //   ★M48-02 でマイコンボ自身の並び・ステータスは専用キーで保持するようになった
  //     (旧「戻り時のフィルタ/ソート保持は一覧のみ」は失効)。一覧のキーからは今もキャラだけを読む。
  // ★画面内で切り替えたら、その手動選択(override)が解決順より優先される。
  // ★useState の初期化子で 1 回だけ読む形は採らない——config(GET /api/config)の到着が
  //   初回描画より後になるため、初期化子で読むと設定の既定キャラが永久に効かない。
  // ★★M48-02(CHANGE-247 b): 画面内の手動選択は URL(`character_id`)に載せる(旧は state)。
  //   ⇒ 詳細から履歴の「戻る」で戻ったときに、選んだキャラが消えない(一覧と同じ)。
  //   ★セッションの保存値からは復元しない(useMyComboViewRetention の注記)。
  const resolvedCharacterId = useResolvedCharacterId();
  const characterOverrideRaw = Number(searchParams.get("character_id"));
  const characterOverride =
    Number.isInteger(characterOverrideRaw) && characterOverrideRaw > 0
      ? characterOverrideRaw
      : null;
  const characterId = characterOverride ?? resolvedCharacterId;

  const handleCharacterChange = useCallback(
    (next: number) => {
      clearSelection();
      setSelectModeMessage(null);
      setSearchParams((prev) => {
        const p = new URLSearchParams(prev);
        p.set("character_id", String(next));
        p.delete(PAGE_QUERY_KEY);
        return p;
      });
    },
    [clearSelection, setSearchParams],
  );

  const setStatus = useCallback(
    (next: MyComboStatus) => {
      clearSelection();
      setSelectModeMessage(null);
      setSearchParams((prev) => {
        const p = new URLSearchParams(prev);
        p.set("status", next);
        p.delete(PAGE_QUERY_KEY);
        return p;
      });
    },
    [setSearchParams, clearSelection],
  );

  const setSort = useCallback(
    (field: SortField) => {
      setSearchParams((prev) => {
        const p = new URLSearchParams(prev);
        // 既定(更新日時)へ戻すときは URL から省く。方向を持たない default(始動状況順)選択時は order も除く。
        if (field === DEFAULT_SORT_FIELD) {
          p.delete("sort");
          p.delete("order");
        } else {
          p.set("sort", field);
          if (field === "default") p.delete("order");
        }
        p.delete(PAGE_QUERY_KEY);
        return p;
      });
    },
    [setSearchParams],
  );

  const setOrder = useCallback(
    (next: SortOrder) => {
      setSearchParams((prev) => {
        const p = new URLSearchParams(prev);
        if (next === DEFAULT_SORT_ORDER) p.delete("order");
        else p.set("order", next);
        p.delete(PAGE_QUERY_KEY);
        return p;
      });
    },
    [setSearchParams],
  );

  const setPage = useCallback(
    (next: number, options?: { replace?: boolean }) => {
      setSearchParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          if (next <= 1) p.delete(PAGE_QUERY_KEY);
          else p.set(PAGE_QUERY_KEY, String(next));
          return p;
        },
        { replace: options?.replace ?? false },
      );
    },
    [setSearchParams],
  );

  const setPageSize = useCallback(
    (next: number) => {
      setSearchParams((prev) => {
        const p = new URLSearchParams(prev);
        p.delete(PAGE_QUERY_KEY);
        if (next === DEFAULT_PAGE_SIZE) p.delete(PAGE_SIZE_QUERY_KEY);
        else p.set(PAGE_SIZE_QUERY_KEY, String(next));
        return p;
      });
    },
    [setSearchParams],
  );

  const { data: statusCounts, isLoading: countsLoading } = useMyComboStatusCounts(characterId);

  const { visibility, updateVisibility, resetVisibility } = useColumnVisibility();

  const mycomboTagsQuery = useQuery({
    queryKey: queryKeys.tags.byCategory(false, TAG_CATEGORY_MYCOMBO_STATUS),
    queryFn: () => tagApi.list({ category: TAG_CATEGORY_MYCOMBO_STATUS }),
  });

  const tagId = useMemo<number | undefined>(() => {
    if (!mycomboTagsQuery.data) return undefined;
    const targetName = MYCOMBO_STATUS_TAG_NAMES[status];
    return mycomboTagsQuery.data.find((t) => t.name === targetName)?.id;
  }, [mycomboTagsQuery.data, status]);

  const baseFilter = useMemo<ComboListFilter>(() => {
    const f: ComboListFilter = {
      characterId,
      sort: sort === "default" ? undefined : sort,
      order,
    };
    if (tagId !== undefined) {
      f.tagIds = [tagId];
    }
    return f;
  }, [characterId, sort, order, tagId]);

  // ★M56-04: ページごとに取る。書き出しの全件取得は baseFilter から作る(一覧と同じ)。
  const apiFilter = useMemo<ComboListFilter>(
    () => ({ ...baseFilter, limit: pageSize, offset: pageOffset(page, pageSize) }),
    [baseFilter, page, pageSize],
  );

  const { mutate: changeStatus, changingComboId } = useUpdateMyComboStatus();

  const combosQuery = useCombos(apiFilter);
  const deleteMutation = useDeleteCombo();
  const listTotal = combosQuery.data?.total;

  // ★M56-04 §4.2: 全ページ数より大きいページは 1 ページ目として扱う。
  useEffect(() => {
    if (listTotal === undefined) return;
    if (clampPage(page, listTotal, pageSize) !== page) setPage(1, { replace: true });
  }, [listTotal, page, pageSize, setPage]);

  const handleDelete = (id: number) => {
    setPendingDeleteId(id);
  };

  const confirmDelete = () => {
    if (pendingDeleteId != null) {
      deleteMutation.mutate(pendingDeleteId);
    }
    setPendingDeleteId(null);
  };

  const handleStatusChange = useCallback(
    (_comboId: number, combo: ComboSummary, newStatus: string) => {
      changeStatus({ combo, newStatus: newStatus as MyComboStatus | "" });
    },
    [changeStatus],
  );

  const handleToggleSelect = useCallback(
    (id: number) => {
      // M17-05b: エクスポート選択と共有するため toggle() 自体の上限は MAX_EXPORT_SELECTION。
      // 比較(M15-02)向けの「5件超」フィードバックは toggle の戻り値に頼らず、ここで直接判定する。
      const wasSelected = selectedIds.includes(id);
      const ok = toggle(id);
      if (!ok) {
        setSelectModeMessage({
          kind: "info",
          text: t("export.maxReached", { max: MAX_EXPORT_SELECTION }),
        });
        return;
      }
      const nextCount = wasSelected ? selectedIds.length - 1 : selectedIds.length + 1;
      if (nextCount > MAX_COMPARE_COMBOS) {
        setSelectModeMessage({
          kind: "info",
          text: t("compare.maxReached", { max: MAX_COMPARE_COMBOS }),
        });
      } else {
        setSelectModeMessage(null);
      }
    },
    [toggle, t, selectedIds],
  );

  const handleCompare = useCallback(() => {
    if (selectedIds.length > 0 && selectedIds.length <= MAX_COMPARE_COMBOS) {
      navigate(`/compare?ids=${selectedIds.join(",")}`);
    }
  }, [selectedIds, navigate]);

  const compareDisabled =
    selectedIds.length === 0 || selectedIds.length > MAX_COMPARE_COMBOS;

  // M17-05b: 選択ゼロは「現フィルタ結果の全件」を対象にする。
  // ★★M56-04(開発者決定 2026-11-11): 今のページではなく絞り込み全体を書き出す
  //   (一覧の ComboListPage と同じ形。ダイアログを開いたときだけ上限まで別に取る)。
  const exportAllQuery = useCombos(
    { ...baseFilter, limit: MAX_EXPORT_SELECTION, offset: 0 },
    { enabled: exportDialogOpen && selectedIds.length === 0 && tagId !== undefined },
  );
  const exportComboIds =
    selectedIds.length > 0
      ? selectedIds
      : (exportAllQuery.data?.items.map((c) => c.id) ?? []);
  // ★★総数は count(= 応答に載った件数)ではなく total(絞り込みに一致する総数)を使う
  //   (M29-02 §2.1)。count を使うと、一覧が BE の上限で切れているときに
  //   「全 100 件をエクスポート」と表示して 100 件だけ出し、利用者は
  //   それが全件だと信じてしまう —— 着手前がその状態だった。
  const exportTotalCount =
    selectedIds.length > 0 ? selectedIds.length : (combosQuery.data?.total ?? 0);
  const exportButtonDisabled = !combosQuery.data || exportTotalCount === 0;
  const exportButtonLabel =
    selectedIds.length > 0
      ? t("export.buttonSelected", { count: exportTotalCount })
      : t("export.buttonAll", { count: exportTotalCount });

  return (
    <main className="min-h-screen bg-muted/40 text-foreground">
      <Header />

      {/* ★M44-05(CHANGE-244 a): 表のページ。デスクトップの幅では画面いっぱい(旧 max-w-7xl)。px-4 は残す */}
      <div className="max-w-none mx-auto px-4 py-6" data-page-width="table">
        <div className="flex items-center justify-between mb-4">
          <CharacterSelector
            selectedCharacterId={characterId}
            onChange={handleCharacterChange}
          />
          <div className="flex items-center gap-2">
            {/* ★M44-02: レシピの見せ方のトグル(要約表示)は並びのパネル
                (並び替え・表示の段)へ移した(ComboSortDisplayRow・一覧とそろえる)。 */}
            <button
              type="button"
              onClick={() => setExportDialogOpen(true)}
              disabled={exportButtonDisabled}
              data-testid="export-open-button"
              className={`text-sm font-medium px-3 py-1.5 rounded shadow-sm border ${
                exportButtonDisabled
                  ? "bg-muted text-muted-foreground border-border cursor-not-allowed"
                  : "bg-card text-foreground border-input hover:bg-muted/40"
              }`}
            >
              {exportButtonLabel}
            </button>
            {isSelectMode ? (
              <>
                <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
                  {t("selectMode.countPlain", { current: selectedIds.length })}
                </span>
                <button
                  type="button"
                  onClick={handleCompare}
                  disabled={compareDisabled}
                  title={
                    selectedIds.length > MAX_COMPARE_COMBOS
                      ? t("compare.maxReached", { max: MAX_COMPARE_COMBOS })
                      : undefined
                  }
                  className={`text-sm font-medium px-3 py-1.5 rounded shadow-sm ${
                    compareDisabled
                      ? "bg-secondary text-muted-foreground cursor-not-allowed"
                      : "bg-highlight hover:bg-highlight/90 text-highlight-foreground"
                  }`}
                >
                  {t("selectMode.compare")}
                </button>
                <button
                  type="button"
                  onClick={exitSelectMode}
                  className="text-sm text-muted-foreground hover:text-foreground px-3 py-1.5 border border-input rounded"
                >
                  {t("selectMode.exit")}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={enterSelectMode}
                className="text-sm text-muted-foreground hover:text-info px-3 py-1.5 border border-input rounded"
              >
                {t("selectMode.enter")}
              </button>
            )}
          </div>
        </div>

        {countsLoading || !statusCounts ? (
          <div className="bg-card border border-border rounded-lg px-6 py-12 text-center text-muted-foreground">
            {t("common.loading")}
          </div>
        ) : (
          <>
            {/* ★M44-05(CHANGE-244 d): ヘッダ 3 行(キャラ名 — マイコンボ ／ 説明文 ／ 登録コンボの
                合計)を置かない(開発者「過剰で縦スクロールを使う」)。合計の件数も要らない——
                ステータスのタブの横にそれぞれの件数が出ている(D-971 の追記)。
                ★ヘッダにしか無い操作は無かった(表示だけの部品 CharacterInfoBar であった)。
                件数 0 のときは下の表の空表示(myCombo.emptyStatus)が出る。 */}
            <MyComboStatusTabs
              selected={status}
              onSelect={setStatus}
              counts={statusCounts}
            />

            {/* ★★M44-02(CHANGE-239 b・開発者「マイコンボもそろえる」): 一覧の 2 段目
                (並び替え・表示の段)と同じ部品を置く。
                ★本画面には絞り込みの項目が無い(ステータスはタブで選ぶ)ため、1 段目は置かない。
                ★★本画面は ComboTable / ComboTableRow を一覧と共有しているため、レシピの見せ方も
                  一覧と同じ規則で描かれる ⇒ 要約表示のトグルもここに在る(M24-03 レビュー 中-1)。 */}
            <div
              className="bg-card border border-border rounded-lg px-4 py-3 mb-4"
              data-testid="mycombo-sort-panel"
            >
              <ComboSortDisplayRow
                sort={sort}
                order={order}
                onSortChange={setSort}
                onOrderChange={setOrder}
                visibility={visibility}
                onVisibilityChange={updateVisibility}
                onVisibilityReset={resetVisibility}
              />
            </div>

            {(combosQuery.isLoading || tagId === undefined) && (
              <div className="bg-card border border-border rounded-lg px-6 py-12 text-center text-muted-foreground">
                {t("common.loading")}
              </div>
            )}
            {combosQuery.isError && tagId !== undefined && (
              <div className="bg-destructive-subtle border border-destructive-border rounded-lg px-6 py-4 text-destructive">
                {t("common.error", {
                  message: apiErrorReason(combosQuery.error, t),
                })}
              </div>
            )}
            {selectModeMessage && (
              <div
                role="status"
                className={`rounded p-3 text-sm mb-4 ${
                  selectModeMessage.kind === "error"
                    ? "border border-destructive-border bg-destructive-subtle text-destructive-subtle-foreground"
                    : "border border-success-border bg-success-subtle text-success-subtle-foreground"
                }`}
              >
                {selectModeMessage.text}
              </div>
            )}
            {combosQuery.data && tagId !== undefined && (
              // ★M56-04: 「全 N 件中」は出さない(合計の行は M44-05 で削った。件数はタブが持つ)。
              <ComboListPagination
                page={page}
                pageSize={pageSize}
                total={combosQuery.data.total}
                onPageChange={(next) => setPage(next)}
                onPageSizeChange={setPageSize}
                showSummary={false}
                selectedOffPageCount={
                  isSelectMode
                    ? countOffPage(selectedIds, combosQuery.data.items.map((c) => c.id))
                    : 0
                }
              />
            )}
            {combosQuery.data && tagId !== undefined && (
              <ComboTable
                combos={combosQuery.data.items}
                onDelete={handleDelete}
                visibility={visibility}
                onStatusChange={handleStatusChange}
                statusChangingId={changingComboId}
                emptyMessage={t("myCombo.emptyStatus")}
                isSelectMode={isSelectMode}
                selectedIds={selectedIds}
                onToggleSelect={handleToggleSelect}
                isSelectionAtMax={isAtMax}
                recipeSurfaceDefault={LIST_RECIPE_FULL_VIEW_DEFAULT}
                // ★M68-01: レシピを文字でコピーする口(一覧 ・マイコンボだけ)。
                showRecipeCopy
              />
            )}
          </>
        )}
      </div>

      <DeleteComboConfirm
        open={pendingDeleteId != null}
        message={t("comboList.deleteConfirm")}
        onOpenChange={(o) => {
          if (!o) setPendingDeleteId(null);
        }}
        onConfirm={confirmDelete}
      />

      <ExportDialog
        open={exportDialogOpen}
        onOpenChange={setExportDialogOpen}
        comboIds={exportComboIds}
        comboTotalCount={exportTotalCount}
        isSelectionActive={selectedIds.length > 0}
        // ★M59-02 §4.2: 選択ゼロの全件の取得の状態を渡す(取得中 ・失敗を対象の行に出す)。
        //   ★isLoading は「まだ手元に無い」(isPending)ではなく「取っている」で見る——
        //     取得は開いたときだけ有効になるため、閉じている間の isPending を数えない。
        allFetch={
          selectedIds.length > 0
            ? undefined
            : {
                isLoading: exportAllQuery.isFetching && !exportAllQuery.data,
                error: exportAllQuery.error,
                onRetry: () => void exportAllQuery.refetch(),
              }
        }
      />
    </main>
  );
}
