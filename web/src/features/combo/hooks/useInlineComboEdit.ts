import { useCallback, useEffect, useRef, useState } from "react";

import { isOnNavigationGuardSentinel } from "@/features/navigation-guard/NavigationGuardProvider";

import type { ComboEditorSaved, ComboEditorSavedOptions } from "../comboEditorExit";

/**
 * 保存の後の札(M56-02・決定 C)。
 * - `pending`  ＝一覧の取り直しを待っている
 * - `onPage`   ＝取り直した今のページに保存した行が在る(行に札 ・口へフォーカス)
 * - `offPage`  ＝並びが変わって今のページに無い(一覧の上に札＝§9.4-2 の決定)
 */
export interface InlineSavedNotice {
  comboId: number;
  status: "pending" | "onPage" | "offPage";
  /** 保存した時点の一覧の取得時刻。これより新しい取得が済んだら判定する。 */
  since: number;
  /** ［留まる］の後(フォームを開いたまま)。今のページに在れば札は出さず、無ければフォームを閉じて上の札。 */
  keepOpen?: boolean;
  /** ★M56-03: 簡易登録(登録の面)で作った行。ページの外なら札の文が変わる(§9.4-4 の決定)。 */
  created?: boolean;
}

/** ★M56-03: 簡易登録で作った行を目立たせておく時間(ms)。推測: 見た目の仮置き(指示書 §9.2)。 */
export const QUICK_CREATE_HIGHLIGHT_MS = 3000;

/** 番人を下ろす popstate が届かなかったときに、待つのをやめるまでの時間(ms)。推測: 実測では即時に届く。 */
const SENTINEL_POP_FALLBACK_MS = 500;

/**
 * コンボ一覧のその場の編集の状態(M56-02)。
 *
 * ★★開いているフォームは 1 つ(決定 B)。直しかけ(dirty)のまま、別の行を開く ・行を閉じる ・
 *   絞り込み ・並べ替え ・キャラ ・クリア ・ページ ・1 ページの件数 ・削除を始めると、
 *   「とどまる ／ 破棄して移る」を確かめる(`request` を通す)。未編集なら確かめずに移る。
 * ★★離脱ガードとの組み合わせ(§9.4-1 の決定): 確かめは一覧の状態(開いている行 ・dirty)だけで判定し、
 *   番人の履歴は積まない ・下ろさない。画面を離れる操作(リンク ・戻る ・再読込)は今の離脱ガードが止める。
 *   ★保存で dirty が落ちたとき、ガードが番人を `history.go(-1)` で下ろす。一覧は popstate を見ず、
 *     一覧の状態の「値」(絞り込み ・ページ)の変化だけでフォームを閉じる(`listKey`)——go(-1) は同じ URL へ
 *     戻るだけで値は変わらないため、取り違えない。
 *   ★「破棄して移る」だけは順序が要る: フォームを閉じる → ガードが番人を下ろす(非同期)→ 移る。
 *     番人の上に居るあいだに URL を積むと、番人が履歴の途中に取り残される。⇒ 下ろし終わるのを待つ。
 * ★★M56-03(簡易登録): 開ける面は「行の編集の面」か「表の先頭の登録の面」のどちらか 1 つ(#9)。
 *   ⇒ 確かめの判定(`request`)は「どちらかの面が開いていて dirty」で見る。登録の面の保存の後は面を閉じ、
 *   新しい行の札(行の編集と同じ仕組み)と、先頭の［続けて登録］(`continueOffer`)を出す。
 *   ★警告の確認の［留まる］(keepOpen)で届いたら、作った行を編集の面で開き直す(登録の面のまま 2 回目を保存すると 2 件目になる)。
 */
export function useInlineComboEdit({
  listKey,
  dataUpdatedAt,
  isFetching,
  isError,
  pageIds,
  refetchList,
}: {
  /** 一覧の状態の値(絞り込み ・ページ ・件数)。変わったら開いているフォームを閉じる。 */
  listKey: string;
  dataUpdatedAt: number;
  isFetching: boolean;
  isError: boolean;
  /** 今のページの行の id。 */
  pageIds: readonly number[] | undefined;
  /**
   * 一覧を取り直す(保存の後に呼ぶ)。★レビュー 高-2: 警告の確認を経た保存では、`onSaved` が届く前に
   *   保存の無効化による取り直しが済んでいる。⇒ 届いた時点で改めて取り直し、その結果で札の形を決める。
   */
  refetchList: () => unknown;
}) {
  const [editingId, setEditingId] = useState<number | null>(null);
  // ★M56-03: 表の先頭の登録の面が開いているか。保存の後の［続けて登録］を出すか。
  const [creating, setCreatingState] = useState(false);
  const creatingRef = useRef(false);
  const [continueOffer, setContinueOffer] = useState(false);
  // ★dirty はフォームが onDirtyChange で知らせる。確かめの判定は同期で読むため ref にも持つ。
  const [dirty, setDirtyState] = useState(false);
  const dirtyRef = useRef(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [savedNotice, setSavedNotice] = useState<InlineSavedNotice | null>(null);

  const setDirty = useCallback((next: boolean) => {
    dirtyRef.current = next;
    setDirtyState(next);
  }, []);

  const setCreating = useCallback((next: boolean) => {
    creatingRef.current = next;
    setCreatingState(next);
  }, []);

  const closeEditor = useCallback(() => {
    setEditingId(null);
    setCreating(false);
    setDirty(false);
  }, [setDirty, setCreating]);

  /** 一覧を変える操作を通す。直しかけなら確かめ、そうでなければすぐ行う。 */
  const request = useCallback(
    (action: () => void) => {
      if ((editingId != null || creatingRef.current) && dirtyRef.current) {
        // ★state に関数を入れるため、更新関数の形で包む。
        setPendingAction(() => action);
        return;
      }
      action();
    },
    [editingId],
  );

  /** 確かめの［とどまる］。入力はそのまま。 */
  const stay = useCallback(() => setPendingAction(null), []);

  /**
   * フォームを閉じ、番人が下りてから操作を行う(確かめは出さない)。
   * ★M59-01: ［破棄して移る］と、簡易登録の［詳細登録］(入力を引き継ぐので確かめない)の 2 つが使う。
   *   ★順序の理由は本ファイル冒頭の「破棄して移る」の注記と同じ(番人の上で URL を積むと、番人が履歴の途中に残る)。
   */
  const closeThenRun = useCallback(
    (action: () => void) => {
      const waitForPop = isOnNavigationGuardSentinel();
      closeEditor();
      if (!waitForPop) {
        action();
        return;
      }
      let done = false;
      const run = () => {
        if (done) return;
        done = true;
        window.removeEventListener("popstate", onPop);
        window.clearTimeout(timer);
        action();
      };
      // ★ルータが popstate を読み終えてから移る(同じタスクで積むと、ルータの位置の勘定と食い違う)。
      const onPop = () => window.setTimeout(run, 0);
      window.addEventListener("popstate", onPop);
      const timer = window.setTimeout(run, SENTINEL_POP_FALLBACK_MS);
    },
    [closeEditor],
  );

  /** 確かめの［破棄して移る］。フォームを閉じ、番人が下りてから操作を行う。 */
  const discardAndProceed = useCallback(() => {
    const action = pendingAction;
    setPendingAction(null);
    if (!action) return;
    closeThenRun(action);
  }, [pendingAction, closeThenRun]);

  /** 行の口(開く ・閉じる)。 */
  const toggleRow = useCallback(
    (id: number) => {
      if (editingId === id) {
        request(closeEditor);
        return;
      }
      request(() => {
        setDirty(false);
        setCreating(false);
        setContinueOffer(false);
        setEditingId(id);
      });
    },
    [editingId, request, closeEditor, setDirty, setCreating],
  );

  /**
   * ★M56-03: ［＋ 簡易登録］・［続けて登録］。表の先頭に登録の面を開く(開いている編集の面は閉じる＝面は 1 つ)。
   *   ★直しかけの編集の面があれば確かめる(`request`)。★登録の面が既に開いていれば何もしない(入力を消さない)。
   */
  const openCreate = useCallback(() => {
    if (creatingRef.current) return;
    request(() => {
      setDirty(false);
      setEditingId(null);
      setContinueOffer(false);
      setCreating(true);
    });
  }, [request, setDirty, setCreating]);

  /** フォームのキャンセル ・競合(404)の［一覧へ］。★行を閉じる操作も確かめの対象(§4.2)。 */
  const cancelEditor = useCallback(() => request(closeEditor), [request, closeEditor]);

  /**
   * 保存の後(決定 C)。★［留まる］(keepOpen)なら、行を開いたまま保存の後の行で開き直す。
   * ★★判定の起点(`since`)は届いた時点の時刻で、ここで一覧を取り直す(レビュー 高-2)。
   *   旧は「届いた時点の取得時刻」を起点にしていたため、警告の確認を経て届いたとき(取り直しが既に済んでいる)は、
   *   それより新しい取得が来ず、札もフォーカスも出なかった。
   */
  const handleSaved = useCallback(
    (saved: ComboEditorSaved, options?: ComboEditorSavedOptions) => {
      const since = Date.now();
      const created = creatingRef.current;
      setDirty(false);
      setCreating(false);
      if (options?.keepOpen) {
        // ★識別キーを変えた保存なら id が変わる ⇒ 新しい id でフォームを開き直す(呼び手が key で張り替える)。
        //   ★並びが変わって今のページから外れたら、フォームを閉じて一覧の上に札を出す(下の effect)。
        setEditingId(saved.comboId);
        setSavedNotice({
          comboId: saved.comboId,
          status: "pending",
          since,
          keepOpen: true,
          ...(created ? { created: true } : {}),
        });
        void refetchList();
        return;
      }
      setEditingId(null);
      // ★M56-03(§1.1 の決定 4): 登録の面の保存の後は、面のあった場所に［続けて登録］。
      setContinueOffer(created);
      setSavedNotice({
        comboId: saved.comboId,
        status: "pending",
        since,
        ...(created ? { created: true } : {}),
      });
      void refetchList();
    },
    [refetchList, setDirty, setCreating],
  );

  const dismissSaved = useCallback(() => setSavedNotice(null), []);

  // ★一覧の状態の値が変わったら(ブラウザの戻る ・進むで別の絞り込み ・ページへ移った等)、
  //   開いているフォームを閉じ、前のページの札も消す。
  //   ★確かめを通した操作はここへ来る前にフォームを閉じている。直しかけのまま戻るを押した場合は
  //     離脱ガードが先に確かめる(画面の外へ出る操作と同じ扱い)。
  const listKeyRef = useRef(listKey);
  useEffect(() => {
    if (listKeyRef.current === listKey) return;
    listKeyRef.current = listKey;
    closeEditor();
    setSavedNotice(null);
    setContinueOffer(false);
  }, [listKey, closeEditor]);

  // ★保存の後、一覧の取り直しが済んだら、保存した行が今のページに在るかで札の形を決める。
  useEffect(() => {
    if (!savedNotice || savedNotice.status !== "pending") return;
    if (isFetching) return;
    // ★レビュー 低-3: 取り直しが失敗したら、並びのことは分からない ⇒ 札は出さない
    //   (保存できたことはフォームのトーストが既に伝えている)。［留まる］ならフォームは開いたまま。
    if (isError) {
      setSavedNotice(null);
      return;
    }
    if (dataUpdatedAt < savedNotice.since) return;
    const onPage = !!pageIds?.includes(savedNotice.comboId);
    if (savedNotice.keepOpen) {
      // ★［留まる］: フォームは開いたまま(トーストは出ている)。今のページから外れたときだけ閉じて札。
      if (onPage) {
        setSavedNotice(null);
      } else {
        closeEditor();
        setSavedNotice({ ...savedNotice, status: "offPage" });
        // ★M56-03(レビュー 低-2): 簡易登録で作った行なら、通常の保存の後と同じく［続けて登録］を出す。
        if (savedNotice.created) setContinueOffer(true);
      }
      return;
    }
    setSavedNotice({ ...savedNotice, status: onPage ? "onPage" : "offPage" });
  }, [savedNotice, isFetching, isError, dataUpdatedAt, pageIds, closeEditor]);

  return {
    editingId,
    creating,
    continueOffer,
    openCreate,
    dirty,
    setDirty,
    request,
    pendingConfirm: pendingAction != null,
    stay,
    discardAndProceed,
    closeThenRun,
    toggleRow,
    cancelEditor,
    handleSaved,
    savedNotice,
    dismissSaved,
  };
}
