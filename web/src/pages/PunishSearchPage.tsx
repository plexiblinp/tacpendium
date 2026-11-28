import { useEffect, useMemo, useRef, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

import Header from "@/components/Header";
import PageTitle from "@/components/PageTitle";
import CharacterSelector from "@/features/mycombo/components/CharacterSelector";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  PUNISH_GUARD_TYPE_BLOCK,
  PUNISH_GUARD_TYPE_JUST_PARRY,
  punishGuardTypeLabel,
} from "@/constants/punish";
import { useResolvedCharacterId } from "@/features/combo/hooks/useResolvedCharacterId";
import { useMovesByCharacter } from "@/features/moves/api";
import { usePunishList, usePunishTree } from "@/features/punish/api";
import { PunishMoveFilter } from "@/features/punish/components/PunishMoveFilter";
import { PunishTree } from "@/features/punish/components/PunishTree";
import {
  buildPunishMovePickEntries,
  filterPunishTree,
  initialPunishPickUiState,
  parsePunishMoveSelection,
  PUNISH_MOVES_PARAM,
  punishMovesToDropOnTabChange,
  resolvePunishMoveSelection,
  serializePunishMoveSelection,
  visiblePunishMovePickEntries,
  withMoveSelected,
  withoutMoves,
  type PunishMoveSelection,
  type PunishPickUiState,
} from "@/features/punish/moveFilter";
import { moveLabel } from "@/features/punish/components/punishTreeHelpers";
import { apiErrorReason } from "@/lib/api-error-message";
import {
  hasPunishReturnParams,
  parsePunishReturnTarget,
  stripPunishReturnParams,
} from "@/features/punish/returnTarget";

function parseIdParam(raw: string | null): number | null {
  if (raw == null) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

// PunishSearchPage は確定反撃サーチ(探す画面・M18-02)。
// 自キャラ×相手キャラ×タブ(ガード/ジャストパリィ)で走査し 3 階層ツリーを表示する。
// 選択状態は URL クエリ(self/opp/guard ＋ M55-01 から相手の技の選択 moves)に保持する(ブラウザストレージは使わない=§10.X)。
// これにより新規登録から戻った際に同じ文脈が復元される。
export default function PunishSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useTranslation();

  // ★★M31-01(P4M-015): 自キャラの既定値。
  //   逐語＝「確定反撃の自キャラはデフォルト、または、前回選択キャラを自動で出したい。
  //   今は空。**相手は空のままでいい**」(phase4-memo.txt:54)。
  //
  //   ★★解決規則は書き起こさない。DES-005 §4.3.1 の解決順(段 1 URL → 段 2 同一
  //     セッションで最後に選んだキャラ → 段 3 config の既定 → 実在するキャラ)を
  //     実装した共通フック useResolvedCharacterId を通す。
  //   ★★相手キャラには適用しない。逐語が「相手は空のままでいい」と言っている——
  //     相手を勝手に埋めると、絞り込みが掛かった状態が既定になってしまう。
  //   ★本フックは読むだけであり、セッションへ書き戻さない
  //     (`combo-list-filters-v1` はコンボ一覧の生クエリ文字列を持つ値であり、
  //      ここから書くと一覧の絞り込みが変わる)。
  const self = useResolvedCharacterId({
    urlCharacterId: parseIdParam(searchParams.get("self")),
  });
  const opp = parseIdParam(searchParams.get("opp"));
  const guard = searchParams.get("guard") ?? PUNISH_GUARD_TYPE_JUST_PARRY;

  // ★M55-04(決定 C ・§9.4-4): タブを替えて「技を指定」の選択から外した技の名前。次の操作で消す。
  //   画面に居るあいだだけ持つ(ブラウザストレージは使わない＝§10.X)。
  const [droppedNames, setDroppedNames] = useState<string[]>([]);
  // ★M55-04(レビュー 低-1): 選び場の UI 状態(選び方 ・直前の分類のチェック)は画面が持つ。
  //   選び場の部品は走査の取り直し(キャッシュの無いタブ)のたびに作り直されるため、部品の中に持つと消える。
  //   相手キャラを替えたら初期値へ戻す(選択も消えるため。M55-01 で部品に key={opp} を付けたのと同じ考え方)。
  const [pickUi, setPickUi] = useState<{ opp: number | null; state: PunishPickUiState }>(() => ({
    opp,
    state: initialPunishPickUiState(parsePunishMoveSelection(searchParams.get(PUNISH_MOVES_PARAM))),
  }));
  const pickUiState =
    pickUi.opp === opp ? pickUi.state : initialPunishPickUiState(parsePunishMoveSelection(null));
  const setPickUiState = (state: PunishPickUiState) => setPickUi({ opp, state });

  const setParam = (key: string, value: string) => {
    setDroppedNames([]);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set(key, value);
      // ★M55-01: 相手キャラを替えたら相手の技の選択を捨てる(技が別物になるため)。
      //   ★「すべて」も捨てる＝相手キャラを選んだ次の手は絞ること(開発者の決定＝指示書 §9.4-3 (a))。
      //   ★タブ(guard)・自キャラの切り替えでは保つ。★M55-04: タブを替えたら、技を指定の選択のうち
      //     今のタブで「候補なし」の技を外す(決定 C)。外すのは新しいタブの結果が届いてから(下の effect)。
      if (key === "opp" && prev.get("opp") !== value) next.delete(PUNISH_MOVES_PARAM);
      return next;
    });
  };

  // ★M43-14: 成立ツリーから新規登録して戻ったときの目印(開くノード ・保存したコンボ)。
  //   ★M43-15: 手動確認レーンの「登録して採用」から戻ったときも同じ目印を読む(focusLane=manual)。
  //   最初の描画で 1 回だけ読み、URL からは消す(再読込 ・URL の共有で印が再び出ないため)。
  //   ★読み終えた値はこの画面に居るあいだだけ持つ(ブラウザストレージは使わない＝§10.X)。
  //   ★目印は戻った文脈(自キャラ ・相手キャラ ・タブ)にだけ効く。文脈を変えたら捨てる
  //     ⇒ タブを行き来してツリーが描き直されても、目印を当て直さない。
  //   ★鍵は URL の生の値で作る(自キャラの解決値はキャラ一覧の取得で動きうるため)。
  const contextKey = `${searchParams.get("self") ?? ""}|${searchParams.get("opp") ?? ""}|${guard}`;
  const [returnTarget, setReturnTarget] = useState(() => {
    const target = parsePunishReturnTarget(searchParams);
    return target ? { target, contextKey } : null;
  });
  useEffect(() => {
    if (!hasPunishReturnParams(searchParams)) return;
    setSearchParams(
      (prev) => {
        const next = stripPunishReturnParams(prev);
        // ★M55-01: 戻り先の相手技が今の選択に入っていなければ、選択に足して URL にも残す(指示書 §4.3)。
        //   「すべて」のときは何もしない。目印を消すのと同じ 1 回の置き換えで書く。
        const target = parsePunishReturnTarget(prev);
        if (target != null) {
          const sel = withMoveSelected(
            parsePunishMoveSelection(prev.get(PUNISH_MOVES_PARAM)),
            target.opponentMoveId,
          );
          const v = serializePunishMoveSelection(sel);
          if (v != null) next.set(PUNISH_MOVES_PARAM, v);
        }
        return next;
      },
      { replace: true },
    );
  }, [searchParams, setSearchParams]);
  useEffect(() => {
    if (returnTarget != null && returnTarget.contextKey !== contextKey) setReturnTarget(null);
  }, [returnTarget, contextKey]);

  const treeQ = usePunishTree(self, opp, guard);

  // ★M55-01: 相手の技の選び場の材料(既存の API だけ＝開発者の決定)。
  //   技の一覧と分類＝`GET /api/moves`(キャッシュは表記の添え書き〔PunishMovePresetAlias〕と共有)。
  //   隠した技＝`GET /api/punish-list` の hiddenPrunings(このマッチアップの分)。
  const oppMovesQ = useMovesByCharacter(opp);
  //   ★相手キャラが未選択のあいだは取らない(全相手キャラの一覧を取りに行かない)。usePunishList は guard が空なら無効。
  const punishListQ = usePunishList(self, opp, opp != null ? guard : "");
  //   ★一覧がまだ無い(取得中 ・取得の失敗)ときは null ⇒ 結果に無い技を「候補なし」(none)と判定しない(状態 unknown)。
  //     ★M55-04: none の技は選び場から外す(印は無くなった)ため、null の間は外さない＝隠した技を誤って消さない。
  const prunedIds = useMemo(
    () =>
      punishListQ.data
        ? new Set(
            punishListQ.data.hiddenPrunings
              .filter((p) => p.opponentCharacterId === opp)
              .map((p) => p.opponentMoveId),
          )
        : null,
    [punishListQ.data, opp],
  );
  const pickEntries = useMemo(
    () =>
      buildPunishMovePickEntries({
        moves: Array.isArray(oppMovesQ.data) ? oppMovesQ.data : [],
        tree: treeQ.data,
        prunedIds,
      }),
    [oppMovesQ.data, treeQ.data, prunedIds],
  );
  // ★M55-04(決定 A): 選び場に出す行＝今のタブで「候補なし」の技を外したもの。
  //   隠した技の一覧が届く前(印 unknown)は外さない(候補の有無が言えないため)。
  const visibleEntries = useMemo(() => visiblePunishMovePickEntries(pickEntries), [pickEntries]);
  // 壊れた値を捨てるための id の集合＝選び場に並ぶ技(その相手キャラに無い技 ・選び場に並ばない空中技
  //   ・★M55-04 から今のタブで「候補なし」の技も捨てる)。
  //   ★技の一覧が届くまでは捨てない(届く前に捨てると、共有した URL の選択が消える)。
  const validMoveIds = useMemo(
    () => (Array.isArray(oppMovesQ.data) ? new Set(visibleEntries.map((e) => e.moveId)) : null),
    [oppMovesQ.data, visibleEntries],
  );

  // ★M55-04(決定 C): タブを替えたら、技を指定で選んでいた技のうち、今のタブで「候補なし」の技を選択から外す。
  //   ★新しいタブの走査 ・隠した技の一覧 ・技の一覧がそろってから 1 回だけ見る(届く前は候補の有無が言えない)。
  //   ★開いた最初のタブでは外さない(壊れた値と同じく表示の上で捨てるだけ＝URL は書き直さない今の規則のまま)。
  //   ★URL から消すので、タブを戻しても戻らない。書き込みは replace。
  const evaluatedGuardRef = useRef(guard);
  useEffect(() => {
    if (evaluatedGuardRef.current === guard) return;
    if (treeQ.data == null || treeQ.data.guardType !== guard) return;
    if (prunedIds == null || !Array.isArray(oppMovesQ.data)) return;
    evaluatedGuardRef.current = guard;
    const drop = punishMovesToDropOnTabChange(
      parsePunishMoveSelection(searchParams.get(PUNISH_MOVES_PARAM)),
      pickEntries,
    );
    if (drop.length === 0) return;
    const dropIds = drop.map((e) => e.moveId);
    setSearchParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        const v = serializePunishMoveSelection(
          withoutMoves(parsePunishMoveSelection(prev.get(PUNISH_MOVES_PARAM)), dropIds),
        );
        if (v == null) p.delete(PUNISH_MOVES_PARAM);
        else p.set(PUNISH_MOVES_PARAM, v);
        return p;
      },
      { replace: true },
    );
    setDroppedNames(drop.map((e) => moveLabel(e.nameJa, e.code)));
  }, [guard, treeQ.data, prunedIds, oppMovesQ.data, pickEntries, searchParams, setSearchParams]);
  const parsedSelection = parsePunishMoveSelection(
    searchParams.get(PUNISH_MOVES_PARAM),
    validMoveIds,
  );
  // ★戻り先の目印がまだ URL に在る最初の描画では、戻り先の相手技を足した選択で描く
  //   (URL への書き込みは上の effect。ツリーの lazy な初期化〔開く ・札 ・フォーカス〕が最初の描画で目印のノードを見られるように)。
  const selection: PunishMoveSelection =
    returnTarget != null &&
    returnTarget.contextKey === contextKey &&
    hasPunishReturnParams(searchParams)
      ? withMoveSelected(parsedSelection, returnTarget.target.opponentMoveId)
      : parsedSelection;
  const setSelection = (next: PunishMoveSelection) => {
    setDroppedNames([]);
    // ★チェックのたびに履歴を積まない(置き換え)。self ・opp ・guard ・戻り先の query は壊さない。
    setSearchParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        const v = serializePunishMoveSelection(next);
        if (v == null) p.delete(PUNISH_MOVES_PARAM);
        else p.set(PUNISH_MOVES_PARAM, v);
        return p;
      },
      { replace: true },
    );
  };
  // ★選択は毎描画で作り直すため、値(query の文字列)で memo する。絞った tree の参照を描画ごとに変えない
  //   (ツリーの戻り先のフォーカスの effect は tree を見ている)。
  //   ★selectionKey は URL の形(「種類で選ぶ」なら `types:…`)のまま、新規登録の戻り先 URL へも運ぶ。
  const selectionKey = serializePunishMoveSelection(selection);
  // ★M55-04(決定 D): 「種類で選ぶ」は、開くたびに今のタブの選び場の技から対象の技を求め直す。
  //   ★技の一覧が届くまでは解かない(レビュー 中-1)——届く前は応答の技の分類が分からず、全部が「その他」に入る
  //     (types:special で 0 件の案内 ・types:other で全件が一瞬出る)。技を指定の「届くまでは捨てない」と同じ考え方。
  const resolvedSelection = useMemo(
    () => resolvePunishMoveSelection(parsePunishMoveSelection(selectionKey), visibleEntries),
    [selectionKey, visibleEntries],
  );
  const filteredTree = useMemo(
    () => (treeQ.data ? filterPunishTree(treeQ.data, resolvedSelection) : undefined),
    [treeQ.data, resolvedSelection],
  );
  const typesPending = selection.kind === "types" && !Array.isArray(oppMovesQ.data);
  // 種類で選んだが、今のタブで選んだ分類に技が無い(タブの切り替えで 0 件になった等)。
  const typesEmpty =
    selection.kind === "types" && resolvedSelection.kind === "some" && resolvedSelection.ids.length === 0;

  return (
    <main className="min-h-screen bg-muted/40 text-foreground">
      <Header />
      {/* ★M48-07(CHANGE-255 a): 広めのページ(wide)。長い技名が改行しにくいよう、旧 max-w-4xl から広げた。画面いっぱい(表のページ)ではない */}
      <div className="mx-auto max-w-7xl px-4 py-6" data-page-width="wide">
      <PageTitle className="mb-4 text-xl font-semibold">{t("punish.search.title")}</PageTitle>

      {/* 本機能の前提と限界。キャラ選択前のみ表示し、両キャラ選択で項目ごと消える
          (走査結果の邪魔にならないよう折り畳みではなく条件表示)。注意を読んでから走査する導線。 */}
      {/* ★M31-01(P4M-015): 自キャラは既定で埋まるようになった。⇒ 判定は相手だけを見る。
          ★★`self == null` を残すと死んだ条件になる——常に false であり、
            次の担当が「自キャラ未選択の分岐が在る」と読み違える。 */}
      {opp == null && (
        <div className="mb-4 rounded border border-border bg-card p-3 text-sm">
          <p className="font-medium text-foreground">{t("punish.search.introHeading")}</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
            <li>
              <Trans
                i18nKey="punish.search.introDistance"
                components={{ b: <span className="font-medium" /> }}
              />
            </li>
            <li>
              <Trans
                i18nKey="punish.search.introData"
                components={{ b: <span className="font-medium" /> }}
              />
            </li>
          </ul>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">{t("punish.page.self")}</span>
          <CharacterSelector
            selectedCharacterId={self}
            onChange={(id) => setParam("self", String(id))}
            /* ★★M31-01(P4M-015): placeholder は表示されなくなったが**残す**。
                 CharacterSelector は `placeholder !== undefined` を pick モードの判定に
                 使っており、外すとキャラが 1 体しか無い DB で自キャラ欄が無効化される。
                 ⇒ 表示文言としてではなく、モード指定として効いている。 */
            placeholder={t("punish.page.selfPlaceholder")}
            ariaLabel={t("punish.page.self")}
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">{t("punish.page.opponent")}</span>
          <CharacterSelector
            selectedCharacterId={opp}
            onChange={(id) => setParam("opp", String(id))}
            placeholder={t("punish.search.opponentPlaceholder")}
            ariaLabel={t("punish.page.opponent")}
          />
        </label>
      </div>

      <Tabs
        value={guard}
        onValueChange={(v) => setParam("guard", v)}
        className="mb-4"
      >
        <TabsList>
          <TabsTrigger value={PUNISH_GUARD_TYPE_BLOCK}>
            {punishGuardTypeLabel(PUNISH_GUARD_TYPE_BLOCK, t)}
          </TabsTrigger>
          <TabsTrigger value={PUNISH_GUARD_TYPE_JUST_PARRY}>
            {punishGuardTypeLabel(PUNISH_GUARD_TYPE_JUST_PARRY, t)}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {opp == null ? (
        <p className="text-sm text-muted-foreground">{t("punish.search.selectOpponent")}</p>
      ) : treeQ.isLoading ? (
        <p className="text-sm text-muted-foreground">{t("punish.search.scanning")}</p>
      ) : treeQ.isError ? (
        <p className="text-sm text-destructive">
          {t("punish.search.scanFailed", { reason: apiErrorReason(treeQ.error, t) })}
        </p>
      ) : treeQ.data && filteredTree ? (
        <>
          {/* ★M55-01: 相手の技を選ぶ場。相手キャラを替えたら開いた状態から始める(key)。 */}
          <PunishMoveFilter
            key={opp}
            entries={visibleEntries}
            loading={oppMovesQ.isLoading}
            selection={selection}
            onChange={setSelection}
            droppedNames={droppedNames}
            uiState={pickUiState}
            onUiStateChange={setPickUiState}
          />
          {selection.kind === "none" ? (
            <p className="text-sm text-muted-foreground">{t("punish.filter.hint")}</p>
          ) : typesPending ? (
            <p className="text-sm text-muted-foreground" data-punish-move-types-pending="">
              {t("punish.filter.loading")}
            </p>
          ) : typesEmpty ? (
            <p className="text-sm text-muted-foreground" data-punish-move-types-empty="">
              {t("punish.filter.typesEmpty")}
            </p>
          ) : (
            <PunishTree
              tree={filteredTree}
              guardType={guard}
              returnTarget={
                returnTarget?.contextKey === contextKey ? returnTarget.target : null
              }
              refreshing={treeQ.isFetching}
              moveSelection={selectionKey}
            />
          )}
        </>
      ) : null}
      </div>
    </main>
  );
}
