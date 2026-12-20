import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import Header from "@/components/Header";
import PageTitle from "@/components/PageTitle";
import CharacterSelector from "@/features/mycombo/components/CharacterSelector";
import { useResolvedCharacterId } from "@/features/combo/hooks/useResolvedCharacterId";
import { useTrashCombos } from "@/features/combo/hooks/useTrashCombos";
import { useTrashComboPage } from "@/features/combo/hooks/useTrashComboPage";
import ComboListPagination from "@/features/combo/components/ComboListPagination";
import { clampPage, pageOffset, totalPages } from "@/features/combo/pagination";
import { TrashList } from "@/features/combo/components/TrashList";
import { TrashBulkActions } from "@/features/combo/components/TrashBulkActions";
import { useTrashSetups } from "@/features/setup/hooks/useTrashSetups";
import { TrashSetupList } from "@/features/setup/components/TrashSetupList";

export function TrashPage() {
  const { t } = useTranslation();

  // ★★M24-08 第 2 部 A: キャラを選べるようにした(D-611 / D-617)。
  //
  // 着手前はキャラ ID が 1 に固定され、「複数キャラ対応時に CharacterSelector へ
  // 差し替える」旨の申し送りが付いていた(M23-RESEARCH-01 が発見・計測点 M-102)。
  // サーバは着手前から character_id を変数として扱っており、BE は変えていない。
  //
  // ★既定値は useResolvedCharacterId に合流させた(本画面が 6 番目の呼び手)。
  //   画面ごとに既定を決めると「いま対象にしているキャラ」の規則がその画面の分だけ
  //   増えるため、lib/constants.ts:19-21 がそれを明示的に禁じている。
  //   固定値 1 はまさにその残骸だった。
  // ★選択後は選択値が勝つ。未選択の間は解決値が効く(config の取得完了で解決値が
  //   動きうるため、null を「まだ選んでいない」の意味で保持する)。
  const resolvedCharacterId = useResolvedCharacterId();
  const [pickedCharacterId, setPickedCharacterId] = useState<number | null>(null);
  const characterId = pickedCharacterId ?? resolvedCharacterId;

  // ★★選択状態はコンボ用とセットプレイ用の 2 本に分ける(M23-06 §4.4 案 b)。
  //   1 本の id 配列に混ぜない——id が衝突し、コンボの id でセットプレイの API を
  //   叩く経路が構造的に作れてしまう。★取り違えると別のデータが消える。
  // ★2 本に分けたことで「全選択」の対象が自然に「表示中のテーブルの中だけ」になる
  //   (§4.4-2)。各テーブルは自分のぶんの配列しか受け取らない。
  // ★ブラウザストレージへは保存しない。画面内の一時状態である(CLAUDE.md §10.X)。
  const [selectedComboIds, setSelectedComboIds] = useState<number[]>([]);
  const [selectedSetupIds, setSelectedSetupIds] = useState<number[]>([]);

  // ★★M64-01 §4.1: コンボの表はページごとに取る(着手前は limit なしで BE の既定 100 件に黙って切れていた)。
  //   ページと件数の持ち場は URL(開発者の決定 §9.4-1)。セットプレイの表はページ送りを持たない(上限で切らない)。
  const { page, pageSize, setPage, setPageSize } = useTrashComboPage();
  const {
    data,
    isLoading,
    error,
    refetch,
    isPlaceholderData,
    dataUpdatedAt,
  } = useTrashCombos(characterId, { limit: pageSize, offset: pageOffset(page, pageSize) });
  const total = data?.total;

  // ★★範囲の外のページの寄せ方は 2 通りある(M64-01 §4.1 ・§9.4 の決定)。
  //   - 戻す ・完全削除(行ごと ・一括)で今のページが範囲の外になった ⇒ 残った最後のページへ。
  //     1 件なら一覧(M56-02)の「1 つ前」と同じになり、一括で何ページ分も減っても 1 ページ目へ飛ばない。
  //   - それ以外(手で書いた URL ・別のタブで消した後 ・キャラを戻した後の古い page)⇒ 1 ページ目(M56-04 §4.2)。
  // ★見分けは「操作の後に取り直した応答か」で行う。操作の時点の dataUpdatedAt を覚え、それより新しい
  //   応答を 1 回だけ「操作の後」として扱う(操作の直後の描画はまだ古い応答であり、そこで消費しない)。
  const changedAtRef = useRef<number | null>(null);
  useEffect(() => {
    // ★前のページを出したまま取っている間(placeholder)は判定しない——件数が前の要求のものである。
    if (total === undefined || isPlaceholderData) return;
    const afterChange = changedAtRef.current !== null && dataUpdatedAt > changedAtRef.current;
    if (afterChange) changedAtRef.current = null;
    if (clampPage(page, total, pageSize) === page) return;
    setPage(afterChange ? totalPages(total, pageSize) : 1, { replace: true });
  }, [total, isPlaceholderData, dataUpdatedAt, page, pageSize, setPage]);
  const markComboChanged = () => {
    changedAtRef.current = dataUpdatedAt;
  };
  // ★操作の後の取り直しが失敗したら、印を捨てる(レビュー 低-2)。残すと、後で手で範囲の外の URL を
  //   開いたときに「操作の後」と取り違え、1 ページ目ではなく最後のページへ寄せてしまう。
  useEffect(() => {
    if (error) changedAtRef.current = null;
  }, [error]);

  // ★★ページ ・件数を移ったら、コンボの選択を捨てる(開発者の決定 §9.4-2)。
  //   一括の操作バーは今のページの行から選択を作る(下の selectedCombos)。残すと、ほかのページで選んだ行が
  //   バーから黙って外れる。⇒ 選択は常に「今のページに見えている行」だけにする。
  //   ★セットプレイの選択は残す(セットプレイの表はページ送りを持たない)。
  useEffect(() => {
    setSelectedComboIds([]);
  }, [page, pageSize]);

  // M23-02: セットプレイのゴミ箱。★コンボ側とは別のクエリ・別のテーブルである。
  const {
    data: trashSetups,
    isLoading: setupsLoading,
    error: setupsError,
    refetch: refetchSetups,
  } = useTrashSetups(characterId);

  const combos = data?.items ?? [];
  const setups = trashSetups ?? [];

  const selectedCombos = combos.filter((c) => selectedComboIds.includes(c.id));
  const selectedSetups = setups.filter((s) => selectedSetupIds.includes(s.id));

  // ★キャラを切り替えたら選択を捨てる。残すと、画面に出ていない行を
  //   一括操作バーが掴んだままになる(id はグローバルに一意なので実害は出ないが、
  //   キャラを戻したときに選択が甦って利用者を驚かせる)。
  const handleCharacterChange = (nextCharacterId: number) => {
    setPickedCharacterId(nextCharacterId);
    // ★M64-01: キャラを変えたら 1 ページ目へ(件数は保つ。一覧と同じ規則)。
    setPage(1);
    setSelectedComboIds([]);
    setSelectedSetupIds([]);
  };

  const handleComplete = () => {
    markComboChanged();
    setSelectedComboIds([]);
    setSelectedSetupIds([]);
    void refetch();
    void refetchSetups();
  };

  return (
    <div className="min-h-screen bg-muted/40">
      <Header sticky />

      {/* ★M44-05(CHANGE-244 a): 表のページ。デスクトップの幅では画面いっぱい(旧 max-w-5xl)。px-4 は残す */}
      <main className="mx-auto max-w-none px-4 py-6" data-page-width="table">
        {/* ★★キャラ選択は見出しと同じ帯へ置く。コンボ表とセットプレイ表の
            「両方」を 1 つのセレクタが支配することが視覚的に読めるようにするため。
            ★セットプレイ節(下の <section>)の中へ置いてはいけない——
              セットプレイ側だけに効くように見え、まさに「片方だけ直した」と
              誤読される形になる。 */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <PageTitle className="text-xl font-bold text-foreground">{t("trash.heading")}</PageTitle>
          {/* ★M44-05(開発者の手動確認 2026-09-26): PC 幅では見出しが sr-only になり、キャラ選択が
              帯の先頭(左端)に来る。★右寄せ(ml-auto)にしない——外枠が画面いっぱいになったため、
              右寄せだと画面の右端まで離れる(開発者「左端から右端へ移動したように見える。戻して」)。
              スマホ幅は見出しが見えるので、従来どおり見出しの右に並ぶ(justify-between)。 */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              {t("trash.characterLabel")}
            </span>
            <CharacterSelector
              selectedCharacterId={characterId}
              onChange={handleCharacterChange}
              ariaLabel={t("trash.characterLabel")}
              data-testid="trash-character-selector"
            />
          </div>
        </div>
        <p className="mb-4 text-xs text-muted-foreground">{t("trash.characterNote")}</p>

        {isLoading && (
          <p className="py-8 text-center text-muted-foreground">{t("trash.loading")}</p>
        )}

        {error && (
          <p className="py-8 text-center text-destructive">
            {t("trash.combo.loadError")}
          </p>
        )}

        {!isLoading && !error && (
          <>
            {/* ★M64-01: 置き場は一覧と同じ表の上。0 件のときは部品が何も描かない(空の表示は TrashList)。 */}
            {total !== undefined && (
              <ComboListPagination
                page={page}
                pageSize={pageSize}
                total={total}
                onPageChange={(next) => setPage(next)}
                onPageSizeChange={setPageSize}
              />
            )}
            <TrashList
              combos={combos}
              selectedIds={selectedComboIds}
              onSelectionChange={setSelectedComboIds}
              onComboChanged={() => {
                markComboChanged();
                void refetch();
              }}
            />
          </>
        )}

        <section className="mt-10">
          <h2 className="mb-3 text-lg font-bold text-foreground">
            {t("trash.setup.heading")}
          </h2>

          {setupsLoading && (
            <p className="py-6 text-center text-muted-foreground">{t("trash.loading")}</p>
          )}

          {setupsError && (
            <p className="py-6 text-center text-destructive">
              {t("trash.setup.loadError")}
            </p>
          )}

          {!setupsLoading && !setupsError && (
            <TrashSetupList
              setups={setups}
              selectedIds={selectedSetupIds}
              onSelectionChange={setSelectedSetupIds}
              onSetupChanged={() => void refetchSetups()}
            />
          )}
        </section>

        {/* ★★M23-07 §4.4-2: 一括操作バーの置き場。★コンボ表の上ではなく、両方の表の
            下へ置いて画面下部へ sticky で貼り付ける。
            理由——バーはコンボ表とセットプレイ表の両方を受け持つ(§4.4)のに、
            コンボ表の上に固定されていたため、セットプレイだけを選んだ利用者は
            操作するために画面上部まで戻る必要があった。
            ★M23-06 により結果が残る間はバーが表示され続けるようになったため、
            上に居座る時間も長くなっている(CHANGE-127)。
            ★表ごとに 2 本置かない——混在した選択を 1 回の操作で処理できないと、
            利用者は表を往復することになる。
            ★sticky の指定はバー自身が持つ。ここでラッパ div を被せると、バーが
            null を返している間も枠線だけが残る。 */}
        <TrashBulkActions
          selectedCombos={selectedCombos}
          selectedSetups={selectedSetups}
          onComplete={handleComplete}
        />
      </main>
    </div>
  );
}
