import { useMemo, useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import Header from "@/components/Header";

import { LIST_RECIPE_FULL_VIEW_DEFAULT } from "@/constants/combo-list";
import { MAX_COMPARE_COMBOS } from "@/constants/compare";
import { MAX_EXPORT_SELECTION } from "@/constants/export";
import { useSelectMode } from "@/features/combo/hooks/useSelectMode";
import ExportDialog from "@/features/combo-io/components/ExportDialog";

import { useCharacterName } from "@/features/character/hooks/useCharacters";
import { TAG_CATEGORY_MYCOMBO_STATUS, type MyComboStatus } from "@/constants/mycombo";
import { useCombos, useDeleteCombo, type ComboListFilter } from "@/features/combo/api";
import AppUpdateBanner from "@/features/app-update/AppUpdateBanner";
import DataMigrationBanner from "@/features/data-migration/DataMigrationBanner";
import AffectedCombosButton from "@/features/game-update/AffectedCombosButton";
import GameUpdateBanner from "@/features/game-update/GameUpdateBanner";
import { useComboListFilters } from "@/features/combo/hooks/useComboListFilters";
import { useResolvedCharacterId } from "@/features/combo/hooks/useResolvedCharacterId";
import { useColumnVisibility } from "@/features/combo/hooks/useColumnVisibility";
import { useTagsForSelector } from "@/features/tag/hooks/useTagsForSelector";
import { Label } from "@/components/ui/label";
import ComboListFilters from "@/features/combo/components/ComboListFilters";
import CharacterSelector from "@/features/mycombo/components/CharacterSelector";
import type { ComboSummary } from "@/features/combo/types";
import ComboTable from "@/features/combo/components/ComboTable";
import { ComboEditor } from "@/features/combo/components/ComboEditor";
import { ComboEditorLoader } from "@/features/combo/components/ComboEditorLoader";
import { INLINE_EDIT_TOGGLE_ATTR } from "@/features/combo/components/ComboTableRow";
import { InlineEditDiscardDialog } from "@/features/combo/components/InlineEditDiscardDialog";
import {
  QUICK_CREATE_HIGHLIGHT_MS,
  useInlineComboEdit,
} from "@/features/combo/hooks/useInlineComboEdit";
import ComboListPagination from "@/features/combo/components/ComboListPagination";
import { clampPage, countOffPage, pageOffset } from "@/features/combo/pagination";
import { DeleteComboConfirm } from "@/features/combo/components/DeleteComboConfirm";
import { useUpdateMyComboStatus } from "@/features/mycombo/hooks/useUpdateMyComboStatus";
import { apiErrorReason } from "@/lib/api-error-message";

/** 簡易登録の面を包む領域の印(E2E ・テストが引く)。★行の編集の面(`combo-inline-editor`)とは分ける。 */
const QUICK_CREATE_TEST_ID = "combo-inline-create";

export default function ComboListPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    isSelectMode,
    selectedIds,
    isAtMax,
    enterSelectMode,
    exitSelectMode,
    toggle,
  } = useSelectMode(MAX_EXPORT_SELECTION);
  const [selectModeMessage, setSelectModeMessage] = useState<{
    kind: "info" | "error";
    text: string;
  } | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const {
    filters,
    updateFilters,
    hasActiveFilters,
    clearFilters,
    page,
    pageSize,
    setPage,
    setPageSize,
  } = useComboListFilters();
  const { visibility, updateVisibility, resetVisibility } =
    useColumnVisibility();
  const { filteredTags } = useTagsForSelector({
    excludeCategories: [TAG_CATEGORY_MYCOMBO_STATUS],
  });

  // 現在選択中キャラ(M24-01 §4.1)。段 1 = URL クエリ(= フィルタの character_id)。
  // 情報バーの動的表示・一覧の取得・新規登録への文脈伝播のすべてがこの 1 値を通る。
  const selectedCharacterId = useResolvedCharacterId({
    urlCharacterId: filters.characterId,
  });

  // ★M56-04: 絞り込みだけの要求(ページを含まない)。一覧の取得と、選択ゼロの書き出しの
  //   全件取得の両方がここから作る ——片方だけ軸を足して食い違うのを防ぐ。
  const baseFilter = useMemo<ComboListFilter>(() => {
    const f: ComboListFilter = {
      characterId: selectedCharacterId,
      sort: filters.sort,
      order: filters.order,
    };
    if (filters.isDraft !== null) f.isDraft = filters.isDraft;
    if (filters.tagIds.length > 0) f.tagIds = filters.tagIds;
    if (filters.position !== null) f.position = filters.position;
    if (filters.hitType !== null) f.hitType = filters.hitType;
    if (filters.starterMoveId !== null) f.starterMoveId = filters.starterMoveId;
    if (filters.opponentStance !== null)
      f.opponentStance = filters.opponentStance;
    if (filters.starterMeaty !== null) f.starterMeaty = filters.starterMeaty;
    // 成立条件(M19-06)。軸は成立状態があるときだけ送る(BE も成立状態が無ければ
    // 軸を読まないが、意味の無いクエリを投げない＝キャッシュキーも汚さない)。
    if (filters.setupResult !== null) {
      f.setupResult = filters.setupResult;
      if (filters.setupTechType !== null)
        f.setupTechType = filters.setupTechType;
      if (filters.setupInCorner !== null)
        f.setupInCorner = filters.setupInCorner;
    }
    return f;
  }, [filters, selectedCharacterId]);

  // ★M56-04: ページごとに取る(limit ・offset)。BE は並びに id を第 2 キーとして持つため、
  //   ページの境で行が重ならず抜けない。
  const apiFilter = useMemo<ComboListFilter>(
    () => ({ ...baseFilter, limit: pageSize, offset: pageOffset(page, pageSize) }),
    [baseFilter, page, pageSize],
  );

  // アバターの頭文字にだけ使う。キャラ一覧そのものは CharacterSelector が自分で引く
  // (M24-02 §4.3.2 でヘッダ帯を共有部品へ寄せたため、本画面は一覧を持たなくなった)。
  const selectedCharacterName = useCharacterName(selectedCharacterId);
  const newComboHref = `/combos/new?character=${selectedCharacterId}`;

  // ★★M56-02(§4.4 ・§9.4-3 の決定): ページを移る間は前のページを出したまま取る(ちらつき ・
  //   スクロールの跳びを防ぐ)。★この呼び出しだけに当てる(書き出し ・ほかの画面は今のまま)。
  const combosQuery = useCombos(apiFilter, { keepPreviousPage: true });
  const listTotal = combosQuery.data?.total;
  const isPlaceholder = combosQuery.isPlaceholderData;

  // ★M56-04 §4.2: 全ページ数より大きいページ(手で書いた URL ・別のタブで消した後)は
  //   1 ページ目として扱う。履歴を増やさないよう replace で寄せる。
  // ★M56-02: 前のページを出したまま取っている間(placeholder)は判定しない——件数が前の要求のものである。
  useEffect(() => {
    if (listTotal === undefined || isPlaceholder) return;
    if (clampPage(page, listTotal, pageSize) !== page) setPage(1, { replace: true });
  }, [listTotal, isPlaceholder, page, pageSize, setPage]);
  const deleteMutation = useDeleteCombo();
  const { mutate: changeStatus, changingComboId } = useUpdateMyComboStatus();

  // ★★M56-02: その場の編集(コンボ一覧だけ＝決定 A。1 行だけ ・確かめ＝決定 B ・保存の後＝決定 C)。
  //   ★一覧の状態の値(絞り込み ・ページ ・件数)が変わったら、開いているフォームを閉じる。
  const pageIds = useMemo(
    () => combosQuery.data?.items.map((c) => c.id),
    [combosQuery.data],
  );
  const inline = useInlineComboEdit({
    listKey: JSON.stringify(apiFilter),
    dataUpdatedAt: combosQuery.dataUpdatedAt,
    isFetching: combosQuery.isFetching,
    isError: combosQuery.isError,
    pageIds,
    refetchList: combosQuery.refetch,
  });
  const { request: requestListChange } = inline;

  // ★保存した行が今のページに在れば、その行の口へフォーカスを置く(札は行に出る)。
  const savedOnPageId =
    inline.savedNotice?.status === "onPage" ? inline.savedNotice.comboId : null;
  useEffect(() => {
    if (savedOnPageId == null) return;
    document
      .querySelector<HTMLElement>(`[${INLINE_EDIT_TOGGLE_ATTR}="${savedOnPageId}"]`)
      ?.focus();
  }, [savedOnPageId]);

  // ★★M56-03(§1.1 の決定 4): 簡易登録で作った行は、札 ・フォーカスに加えて数秒だけ目立たせる。
  //   推測: 見た目と時間(QUICK_CREATE_HIGHLIGHT_MS)は仮置き(指示書 §9.2)。
  const createdOnPageId =
    inline.savedNotice?.status === "onPage" && inline.savedNotice.created
      ? inline.savedNotice.comboId
      : null;
  const [highlightId, setHighlightId] = useState<number | null>(null);
  useEffect(() => {
    // ★レビュー 中-1: 札が消えた(× ・一覧の状態の値が変わった ・別の保存で pending に戻った)ら強調も消す
    //   (旧＝早く return して時計だけ止まり、強調がページに居る間ずっと残った)。
    if (createdOnPageId == null) {
      setHighlightId(null);
      return;
    }
    setHighlightId(createdOnPageId);
    const timer = window.setTimeout(() => setHighlightId(null), QUICK_CREATE_HIGHLIGHT_MS);
    return () => window.clearTimeout(timer);
  }, [createdOnPageId]);

  // ★M56-02: 一覧を変える操作はすべて確かめを通す(直しかけなら「とどまる ／ 破棄して移る」)。
  const changeFilters = useCallback(
    (next: Parameters<typeof updateFilters>[0]) => requestListChange(() => updateFilters(next)),
    [requestListChange, updateFilters],
  );
  const changeClearFilters = useCallback(
    () => requestListChange(clearFilters),
    [requestListChange, clearFilters],
  );
  const changePage = useCallback(
    (next: number) => requestListChange(() => setPage(next)),
    [requestListChange, setPage],
  );
  const changePageSize = useCallback(
    (next: number) => requestListChange(() => setPageSize(next)),
    [requestListChange, setPageSize],
  );

  const handleDelete = (id: number) => {
    requestListChange(() => setPendingDeleteId(id));
  };

  const confirmDelete = () => {
    if (pendingDeleteId != null) {
      const deletedId = pendingDeleteId;
      // ★★M56-02(決定 D): 最後のページの最後の 1 件を消したら、1 つ前のページへ移る
      //   (旧＝取り直した件数が範囲の外になり、上の判定で 1 ページ目へ飛んでいた)。
      //   ★範囲の外のページを URL で開いたときの扱い(1 ページ目)は変えない——削除の後だけである。
      // ★前のページを出したまま取っている間(placeholder)は、items が今のページのものではない(レビュー 低-4)。
      const lastOneOnPage =
        page > 1 && !isPlaceholder && combosQuery.data?.items.length === 1;
      deleteMutation.mutate(deletedId, {
        onSuccess: () => {
          if (inline.editingId === deletedId) inline.cancelEditor();
          if (lastOneOnPage) setPage(page - 1, { replace: true });
        },
      });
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

  // ★★M56-02(レビュー 高-1): ［比較］はリンクではなくボタンの navigate であり、離脱ガードの経路を通らない
  //   ——直しかけのまま押すと確かめなしにフォームが消え、番人も履歴に残る。⇒ 一覧の確かめを通す
  //   (破棄して移るなら、番人が下りてから移る)。
  const handleCompare = useCallback(() => {
    if (selectedIds.length > 0 && selectedIds.length <= MAX_COMPARE_COMBOS) {
      const to = `/compare?ids=${selectedIds.join(",")}`;
      requestListChange(() => navigate(to));
    }
  }, [selectedIds, navigate, requestListChange]);
  // ★同じ理由で、セットプレイのツリーの項目(ボタンの navigate)も一覧の確かめを通す(レビュー 高-1)。
  const handleSetupClick = useCallback(
    (setupId: number) => requestListChange(() => navigate(`/setups/${setupId}`)),
    [navigate, requestListChange],
  );

  const compareDisabled =
    selectedIds.length === 0 || selectedIds.length > MAX_COMPARE_COMBOS;

  // M17-05b: 選択ゼロは「現フィルタ結果の全件」を対象にする。
  // ★★M56-04(開発者決定 2026-11-11): ページ送りの後も「今のページ」ではなく
  //   絞り込み全体を書き出す。⇒ ダイアログを開いたときだけ、同じ絞り込みで
  //   書き出しの上限(MAX_EXPORT_SELECTION)まで別に取る。上限を超える分は
  //   ExportDialog の既存の切り捨て確認(included < total)が知らせる。
  const exportAllQuery = useCombos(
    { ...baseFilter, limit: MAX_EXPORT_SELECTION, offset: 0 },
    { enabled: exportDialogOpen && selectedIds.length === 0 },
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
        {/* ★★M28-01 / M28-02c / M49-02: 告知バナー 3 本のマウント先である。
            App.tsx のデスクトップ・リダイレクトにより 640px 以上では HomePage が
            一度も描画されない。⇒ ホームだけに置くと PC の利用者へ一度も届かない
            (移行告知が実際にそうなっていた = migration-banner-never-shown-on-desktop)。
            ★PC の実質的な入口は /combos である(上記リダイレクトの行き先そのもの)。 */}
        <div className="mb-4 space-y-3">
          <DataMigrationBanner />
          <GameUpdateBanner />
          {/* ★M49-02: 更新通知。HomePage と同じく 2 か所に置く(開発者の決定 §9.4-1)。 */}
          <AppUpdateBanner />
        </div>

        <div className="bg-card border border-border rounded-lg px-4 py-3 mb-4 flex flex-wrap items-center justify-between gap-3">
          {/* M24-01 §4.1-4(SM-119): 対象キャラの選択。
              ★フィルタ欄からヘッダのキャラクター欄へ移した(2026-08-25 開発者判断)。
                「一覧のフィルタのプルダウンが新規登録の対象キャラ選択も兼ねている」のが
                不自然、という要求に対する形である。兼ねている事実は消さず——消すと
                「一覧でキャラを選んでから新規登録」の流れが壊れ、SM-044(戻ったときに
                キャラを維持したい)と正面衝突する——見える場所へ出して役割を書いた。
              ★キャラが増えたときにプルダウン以外の選択方法へ差し替える余地を残すため、
                余白のあるこの位置に置いてある(同判断)。
              ★キャラ名の大見出しは置かない(2026-08-25 開発者判断)——プルダウン自身が
                同じ名前を出しており、同じ情報が 2 か所に並ぶだけになる。
                アイコン → 対象キャラ の順に並べる。
              ★M56-04: 登録件数(旧 comboList.registeredCount＝応答に載った件数 count)は
                ページ送りの「全 N 件中 a〜b 件を表示」(全件数 total)へ置き換え、表の上へ移した。 */}
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-secondary rounded-full flex items-center justify-center text-lg font-bold text-muted-foreground">
              {selectedCharacterName.charAt(0) || "?"}
            </div>
            <div>
              {/* ★M24-02 §4.3.2: 独自の native select をやめ、共有部品へ寄せた。
                    ここは M24-01 が「キャラが増えたら別方式へ替えられる余白」として
                    移した張本人の面であり、その差し替えを実際に行ったのが本サブである。
                  ★共有部品にしたことで、検索・ロケール依存の昇順が他の 11 コントロールと
                    同時に揃う(§3.3-12 の実測 = 14 コントロール / 13 ファイル)。
                  ★キャラ一覧が未取得のときの受け皿(「---」)は共有部品側が持つ。 */}
              <Label className="block text-xs text-muted-foreground mb-1">
                {t("comboList.characterScope.label")}
              </Label>
              <CharacterSelector
                selectedCharacterId={selectedCharacterId}
                // ★★M27-03(P4M-022): キャラを変えたら始動技フィルタを解除する。
                //   始動技はキャラに属するため、残すと別キャラの技 id で絞ったまま
                //   0 件の一覧が出て、利用者は原因を見つけられない
                //   (要約ピルには出るが、技名が引けず id のままになる)。
                onChange={(characterId) =>
                  changeFilters({ characterId, starterMoveId: null })
                }
                ariaLabel={t("comboList.characterScope.label")}
                data-testid="combo-list-character-scope"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                {t("comboList.characterScope.note")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* ★★M28-02c: 一覧に増えるのはこのボタン 1 個だけである(フィルタ軸は足さない)。
                ★バナーと同時に出す ——「バナーが出ている間はボタンを隠す」は採らない。
                  延期した瞬間にボタンが現れる形になり「消したのに別のものが出てきた」と読まれる。
                ★延期してもこのボタンは消えない(抑止するのはバナーだけである)。 */}
            <AffectedCombosButton />
            {/* ★M44-02: レシピの見せ方のトグル(要約表示)はフィルタ欄の 2 段目
                (並び替え・表示の段)へ移した(ComboSortDisplayRow・開発者回答 2026-09-23)。 */}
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
              <>
                <button
                  type="button"
                  onClick={enterSelectMode}
                  className="text-sm text-muted-foreground hover:text-info px-3 py-1.5 border border-input rounded"
                >
                  {t("selectMode.enter")}
                </button>
                {/* ★★M56-03(§1.1 の決定 1 ・§9.4-3 の決定): ［新規登録］(専用画面)の隣に［＋ 簡易登録］。
                    押すと表の先頭に簡易登録の面が開く(直しかけの編集の面があれば確かめる)。
                    ★スマホ幅でも同じ行(折り返す)。フッター中央の［新規］とは重ならない。
                    ★ボタン(リンクではない)＝［新規登録］のリンクを名前で引く既存の E2E と取り違えない。 */}
                <button
                  type="button"
                  onClick={inline.openCreate}
                  aria-label={t("comboList.quickCreate.openAria")}
                  data-testid="combo-quick-create-open"
                  className="text-sm font-medium text-info border border-info/60 hover:bg-info/10 px-3 py-1.5 rounded"
                >
                  {t("comboList.quickCreate.open")}
                </button>
                <Link
                  to={newComboHref}
                  className="bg-info hover:bg-info/90 text-info-foreground text-sm font-medium px-4 py-2 rounded shadow-sm"
                >
                  {t("common.new")}
                </Link>
              </>
            )}
          </div>
        </div>

        <ComboListFilters
          filters={filters}
          onFilterChange={changeFilters}
          // ★M27-03(P4M-022): 始動技の選択肢は「いま対象にしているキャラ」の技である。
          //   ★一覧のキャラは useResolvedCharacterId が必ず 1 体へ解決する
          //     (number を返す)。⇒ 「キャラ未選択」という状態はこの画面に存在しない。
          characterId={selectedCharacterId}
          availableTags={filteredTags}
          visibility={visibility}
          onVisibilityChange={updateVisibility}
          onVisibilityReset={resetVisibility}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={changeClearFilters}
        />

        {combosQuery.isLoading && (
          <div className="bg-card border border-border rounded-lg px-6 py-12 text-center text-muted-foreground">
            {t("common.loading")}
          </div>
        )}
        {combosQuery.isError && (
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
        {combosQuery.data && (
          <ComboListPagination
            page={page}
            pageSize={pageSize}
            total={combosQuery.data.total}
            onPageChange={changePage}
            onPageSizeChange={changePageSize}
            selectedOffPageCount={
              isSelectMode ? countOffPage(selectedIds, combosQuery.data.items.map((c) => c.id)) : 0
            }
          />
        )}
        {/* ★M56-02(§9.4-2 の決定): 保存した行が並びの変化で今のページから外れたら、ページは移らず一覧の上に札。 */}
        {inline.savedNotice?.status === "offPage" && (
          <div
            role="status"
            data-testid="combo-inline-saved-off-page"
            className="mb-4 flex items-center justify-between gap-2 rounded border border-success-border bg-success-subtle p-3 text-sm text-success-subtle-foreground"
          >
            {/* ★M56-03(§9.4-4 の決定): 簡易登録で作った行がいまのページに無いときは、番号つきの文。ページは移らない。 */}
            <span>
              {inline.savedNotice.created
                ? t("comboList.quickCreate.savedOffPage", { id: inline.savedNotice.comboId })
                : t("comboList.inlineEdit.savedOffPage")}
            </span>
            <button
              type="button"
              onClick={inline.dismissSaved}
              aria-label={t("comboList.inlineEdit.dismissSaved")}
              className="hover:opacity-70"
            >
              ×
            </button>
          </div>
        )}
        {combosQuery.data && (
          <ComboTable
            combos={combosQuery.data.items}
            onDelete={handleDelete}
            visibility={visibility}
            onStatusChange={handleStatusChange}
            statusChangingId={changingComboId}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={changeClearFilters}
            newComboHref={newComboHref}
            isSelectMode={isSelectMode}
            selectedIds={selectedIds}
            onToggleSelect={handleToggleSelect}
            isSelectionAtMax={isAtMax}
            recipeSurfaceDefault={LIST_RECIPE_FULL_VIEW_DEFAULT}
            // ★M68-01: レシピを文字でコピーする口(一覧 ・マイコンボだけ)。
            showRecipeCopy
            busy={isPlaceholder}
            onSetupClick={handleSetupClick}
            inlineEdit={{
              editingId: inline.editingId,
              onToggle: inline.toggleRow,
              savedId: savedOnPageId,
              onDismissSaved: inline.dismissSaved,
              highlightId,
              // ★★M56-03: 表の先頭＝簡易登録の面(キャラは一覧の対象キャラに固定＝§9.4-1 の決定)、
              //   保存の後は面のあった場所に［続けて登録］(押すと同じキャラで新しい面)。
              top: inline.creating ? (
                <section
                  aria-label={t("comboList.quickCreate.regionLabel")}
                  data-testid={QUICK_CREATE_TEST_ID}
                >
                  <ComboEditor
                    key={selectedCharacterId}
                    mode="new"
                    initialCharacterId={selectedCharacterId}
                    exit={{
                      kind: "inline",
                      onSaved: inline.handleSaved,
                      onCancel: inline.cancelEditor,
                      onDirtyChange: inline.setDirty,
                      // ★★M59-01(§4.1): ［詳細登録］。直しかけ(フォームが値を渡す)なら確かめずに面を閉じ、
                      //   番人が下りてから、面の値を遷移の state に入れて専用の新規登録画面へ移る(入力は失われない)。
                      //   面は閉じたまま(§9.4-1 の決定)。未編集なら今と同じ(キャラだけ。未編集なので確かめも出ない)。
                      onOpenFullEditor: (carry) =>
                        carry
                          ? inline.closeThenRun(() => navigate(newComboHref, { state: carry }))
                          : requestListChange(() => navigate(newComboHref)),
                    }}
                  />
                </section>
              ) : inline.continueOffer ? (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={inline.openCreate}
                    data-testid="combo-quick-create-continue"
                    className="text-sm font-medium text-info border border-info/60 hover:bg-info/10 px-4 py-2 rounded"
                  >
                    {t("comboList.quickCreate.continue")}
                  </button>
                </div>
              ) : null,
              // ★編集の行は 1 件ずつ取る(一覧の応答はステップを持たない)。
              //   ★key は id ——［留まる］で識別キーを変えた保存なら新しい id で開き直す(送る版 ・id が応答のものになる)。
              renderEditor: (combo) => (
                <ComboEditorLoader key={combo.id} comboId={combo.id}>
                  {(initial) =>
                    initial && (
                      <ComboEditor
                        mode="edit"
                        initial={initial}
                        exit={{
                          kind: "inline",
                          onSaved: inline.handleSaved,
                          onCancel: inline.cancelEditor,
                          onDirtyChange: inline.setDirty,
                          // ★M56-05: ［全部の項目を編集］。直しかけなら一覧の確かめを通してから専用画面へ。
                          onOpenFullEditor: () =>
                            requestListChange(() => navigate(`/combos/${combo.id}/edit`)),
                        }}
                      />
                    )
                  }
                </ComboEditorLoader>
              ),
            }}
          />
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

      <InlineEditDiscardDialog
        open={inline.pendingConfirm}
        onStay={inline.stay}
        onDiscard={inline.discardAndProceed}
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
