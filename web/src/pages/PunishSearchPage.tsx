import { useEffect, useState } from "react";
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
import { usePunishTree } from "@/features/punish/api";
import { PunishTree } from "@/features/punish/components/PunishTree";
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
// 選択状態は URL クエリ(self/opp/guard)に保持する(ブラウザストレージは使わない=§10.X)。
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

  const setParam = (key: string, value: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set(key, value);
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
    setSearchParams((prev) => stripPunishReturnParams(prev), { replace: true });
  }, [searchParams, setSearchParams]);
  useEffect(() => {
    if (returnTarget != null && returnTarget.contextKey !== contextKey) setReturnTarget(null);
  }, [returnTarget, contextKey]);

  const treeQ = usePunishTree(self, opp, guard);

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
      ) : treeQ.data ? (
        <PunishTree
          tree={treeQ.data}
          guardType={guard}
          returnTarget={
            returnTarget?.contextKey === contextKey ? returnTarget.target : null
          }
          refreshing={treeQ.isFetching}
        />
      ) : null}
      </div>
    </main>
  );
}
