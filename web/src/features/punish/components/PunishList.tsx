import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Trans, useTranslation } from "react-i18next";
import { toast } from "sonner";

import { HIT_TYPE_LABEL_KEYS } from "@/constants/combo-list";
import {
  materializeButtonLabel,
  materializeButtonTitle,
  materializeDamageDescription,
  materializeExistingDescription,
  materializeReplaceButtonLabel,
  materializeResultToastBehavior,
  MATERIALIZED_BADGE_LABEL_KEY,
  PUNISH_COUNTER_HIT_TYPES,
} from "@/constants/punish";
import { useCharacters } from "@/features/character/hooks/useCharacters";
import { labelFor } from "@/features/combo/utils";
import { apiErrorReason } from "@/lib/api-error-message";
import { characterDisplayName } from "@/lib/character-sort";

import { useAddCuration, useMaterialize, useRemovePunish } from "../api";
import type { PunishList as PunishListData, PunishListMoveNode } from "../types";
import { materializeErrorMessage } from "../materializeError";
import PunishAttributionBadge from "./PunishAttributionBadge";
import { PunishMovePresetAlias } from "./PunishMovePresetAlias";

function moveLabel(nameJa: string | undefined, code: string): string {
  return nameJa && nameJa.length > 0 ? nameJa : code;
}

// キーボード(Enter/Space)で発火する行ヘッダー用ハンドラ(PunishTree と同じ流儀)。
function onActivateKey(handler: () => void) {
  return (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handler();
    }
  };
}

function countCombos(nodes: PunishListMoveNode[]): number {
  return nodes.reduce((n, node) => n + node.combos.length, 0);
}

// ★★M31-01(P4M-014): 「区分を判定できない反撃」の内側を 2 つに割る。
//   ★M48-03(#10): その後 ① から外したぶんに ③ の見出しを付け、①②③ の 3 つを同じ段にそろえた。
//   ★M43-15: ② は消した(開発者の決定)。M43-12 から PC 系の 4 値はすべてどちらかのタブに入り、
//     ② はサーバが返す限り空だった。配布物はサーバと画面が 1 つのバイナリであり、版はずれない。
//     ⇒ 残るのは ① と、旧 ③ を詰めた ②(番号を詰めたのは開発者の決定＝M43-15 レビュー 中)。
//     PC 系の値がどちらかのタブに入っていることは
//     constants/punish.test.ts の集合の関係のテストが固定する(入れ忘れた値が ① へ紛れ込まないため)。
//
// 開発者の逐語(phase4-memo.txt:41-48)＝
//   「以下のラベル名は微妙だが、2セクションに分ける。
//     ①反撃に転用可能なコンボの一覧（パニッシュカウンター、パニッシュカウンター
//       （ジャストパリィ）以外
//     ②再利用可能なコンボの一覧（パニッシュカウンター、パニッシュカウンター
//       （ジャストパリィ）だけ
//     ①はパニッシュカウンター版を作りつつ登録する。②はそのまま登録。
//     ①はすでにパニッシュカウンター版が作られているコンボはそのそも出さない。」
//
// ★★DES-005 §5.21 の骨格は一つも壊していない——両タブ共通・画面下部・折りたたみで
//   あることも、「3 つ目のタブにしない」ことも維持している。割ったのは中身だけである。
// ★★PC 系の判定は既存の PUNISH_COUNTER_HIT_TYPES を使う。**新しい集合を書き起こさない**——
//   同じ問いに 2 つの答えが在ると、片方だけ直って静かにずれる。
//   ⇒ 変換ボタンの出し分けが見る 1 本である。★M43-15 で ② を消したため、振り分け(splitUnclassified)は
//   この集合を見なくなった(① ・② は hasMaterializedVersion だけで分ける)。
export type SectionKey = "tab" | "convertible" | "materialized";

interface UnclassifiedSplit {
  /** ①反撃に転用可能(PC 版が未生成)。 */
  convertible: PunishListMoveNode[];
  /**
   * ② ①から外した「PC 版が既にある」コンボ(M48-03 #10 で ③ として見出しを付けた。M43-15 で ② に詰めた)。
   *
   * ★★**捨てない**。⇒ 捨てると、その行の「確定反撃の採用を解除」まで
   *   押せなくなる —— 本セクションは「そこにしか現れないコンボの解除手段を残す」ために
   *   在るのであり(下の renderCombos の注記)、除外は解除手段の剥奪を意味してはならない
   *   (M31-01 レビュー 中)。
   * ★M48-03(#10 追加・開発者決定＝案 1): 「PC 版に置き換える」を出す。同じ materialize を呼び、
   *   FR301 の分岐(Q6)で既存の PC 版がその相手技に採用され、元コンボの採用が外れる。
   *   ★FR301 に当たらない(既存の PC 版が仮登録・ゴミ箱・キーやレシピを後から変えた)ときは、
   *     新しい PC 版が作られる(M48-03 レビュー 中-1)。⇒ 画面の説明文もその両方を述べる。
   */
  alreadyMaterialized: PunishListMoveNode[];
}

export function splitUnclassified(nodes: PunishListMoveNode[]): UnclassifiedSplit {
  const convertible: PunishListMoveNode[] = [];
  const alreadyMaterialized: PunishListMoveNode[] = [];

  for (const node of nodes) {
    const conv: typeof node.combos = [];
    const done: typeof node.combos = [];
    for (const combo of node.combos) {
      if (combo.hasMaterializedVersion) {
        // ★黙って消さない。②(PC 版を作成済みの元コンボ)へ回す(M18 の「silent に消さない」思想)。
        //   ★M48-03(#10): ② は ① と同じ段の見出しを持つ兄弟であり、単独では折りたためない。
        done.push(combo);
      } else {
        conv.push(combo);
      }
    }
    // ★同じ相手技が複数の枠に現れうる。⇒ 空でない側だけをそれぞれへ足す。
    if (conv.length > 0) convertible.push({ ...node, combos: conv });
    if (done.length > 0) alreadyMaterialized.push({ ...node, combos: done });
  }
  return { convertible, alreadyMaterialized };
}

function noteOrNull(raw: string): string | null {
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

// PunishList は確定反撃マイリスト(使う画面・画面21)の 2 階層ツリー。
//
// 第1階層＝相手技 / 第2階層＝コンボ。始動技はコンボ行の属性表示にとどめ階層を切らない
// (探す画面の 3 階層と意図的に非対称。使う場面では「どの相手技にどのコンボを出すか」だけが要る)。
export function PunishList({ list }: { list: PunishListData }) {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { data: characters } = useCharacters();
  // キャラ名は画面の言語で(M51-02b)。キャラ一覧が無い ・見つからないときはサーバが返した日本語名。
  const characterName = (id: number, nameJa: string) => {
    const c = characters?.find((ch) => ch.id === id);
    return c ? characterDisplayName(c, i18n.language) : nameJa;
  };
  // 展開状態のキーはセクション接頭辞付き。同一 moveId が通常セクションと区分不明セクションの
  // 両方に現れる(同じ相手技に PC 系と normal のコンボが両方採用されている)場合に、
  // 片方を開くともう片方も連動して開くのを防ぐ。
  const [expandedMoves, setExpandedMoves] = useState<Set<string>>(new Set());
  const [expandedUnclassified, setExpandedUnclassified] = useState(false);
  const [curationNotes, setCurationNotes] = useState<Record<string, string>>({});

  const removePunish = useRemovePunish();
  const materialize = useMaterialize();
  const addCuration = useAddCuration();

  // materialize(パニッシュカウンター版の生成)。FR301 既存一致時は生成されず既存へ導く
  // (エラー扱いにしない)。加算しなかった理由は文言で伝える(silent に 0 加算しない)。
  // ★M43-09: いま表示しているタブ(list.guardType)の種別で生成する。
  //   ⇒ 区分を判定できない反撃は両タブに出るため、押したタブで生成物の区分が決まる。
  const doMaterialize = (comboId: number, opponentMoveId: number) => {
    materialize.mutate(
      { baseComboId: comboId, opponentMoveId, guardType: list.guardType },
      {
        onSuccess: (data) => {
          if (data.alreadyExisted) {
            toast.info(t("punish.toast.alreadyRegistered"), {
              description: materializeExistingDescription(data.adoptedExisting, t),
              action: {
                label: t("punish.toast.open"),
                onClick: () => navigate(`/combos/${data.comboId}`),
              },
            });
            return;
          }
          toast.success(t("punish.toast.materialized"), {
            ...materializeResultToastBehavior(data.damageSkipReason),
            description: materializeDamageDescription(
              data.damageAdded,
              data.damageSkipReason,
              t,
            ),
            action: {
              label: t("punish.toast.open"),
              onClick: () => navigate(`/combos/${data.comboId}`),
            },
          });
        },
        // ★★M31-01 レビュー(高-1): 理由を捨てない。materialize は VAL-C15 を通る
        //   ようになったため、400 は稀な異常系ではない(D-724 の実測＝既存の本登録
        //   83 件のうち 68 件が必須 4 欄のいずれか空)。
        //   ★★M38-01(射程 3 / 追補2): **当時の必須 4 欄に対する数である。**
        //     ⇒ `VAL-C15` は damage / knockdownAdvantage の **2 欄**になり、
        //       サーバが咎めるのもその 2 列だけである。⇒ 母数は減る方向。
        //     ★現在の件数は測っていない(実 DB が作業ツリーに無い)。
        onError: (e) => toast.error(materializeErrorMessage(e, t)),
      },
    );
  };

  const toggleMove = (key: string) =>
    setExpandedMoves((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });

  const unclassifiedCount = countCombos(list.unclassifiedNodes);
  // ★★M31-01(P4M-014): 内側を ①反撃に転用可能 / ②再利用可能 へ割った(② は M43-15 で消した)。
  //   ★M48-03(#10): ① から外した「PC 版が既にある」ぶんは同じ段の見出しで末尾に置く(M43-15 から ②)。
  const split = splitUnclassified(list.unclassifiedNodes);

  // 採用解除は両セクションに出す。curation 登録は入力キューである区分不明セクションだけに置き、
  // PC 系のマイリスト本体には置かない(03a の開発者裁定を維持)。
  const renderCombos = (
    node: PunishListMoveNode,
    section: SectionKey,
  ) => (
    <ul className="mt-1">
      {node.combos.map((combo) => {
        const key = `${combo.comboId}:${node.moveId}`;
        const curationNote = curationNotes[key] ?? "";
        return (
          <li
            key={key}
            className="ml-6 flex flex-wrap items-center gap-2 border-l border-border pl-3 py-0.5 text-sm"
          >
            <button
              type="button"
              onClick={() => navigate(`/combos/${combo.comboId}`)}
              className="text-info hover:underline"
            >
              {t("punish.row.comboNumber", { id: combo.comboId })}
            </button>
            {/* 始動技は行の属性表示。階層を切らない。
                ★★M24-07 レビュー(中-6): 相手側だけがバッジで、自分側はプレーンテキスト
                  だった。⇒ 同じ形へ揃える(片側だけバッジだと「バッジ＝相手」という
                  第 2 の規則が生まれる)。 */}
            <PunishAttributionBadge side="own" />
            <span className="text-xs text-muted-foreground">
              {moveLabel(combo.starterMoveNameJa, combo.starterMoveCode ?? "-")}
              <PunishMovePresetAlias characterId={list.selfCharacterId} code={combo.starterMoveCode} />
            </span>
            {combo.damage != null && (
              <span className="text-xs text-muted-foreground">
                {t("punish.row.damage", { n: combo.damage })}
              </span>
            )}
            <span className="text-xs text-muted-foreground">
              {t("punish.row.steps", { n: combo.stepCount })}
            </span>
            {/* レシピ(既定プリセット)。始動技だけでは内容が分からないため添える。
                ★★M24-07 レビュー(中-6)の取り込みで testid を足した —— 帰属ラベルを
                  バッジへ揃えた結果、始動技名が単独の span になり、1 手コンボでは
                  レシピ文字列と**完全一致で衝突する**ようになった(e2e が strict mode
                  違反で赤くなって判明)。★spec 側のセレクタを緩めるのではなく、
                  「これがレシピの span である」ことを実装側で名乗る。 */}
            {combo.recipe != null && combo.recipe.length > 0 && (
              <span
                data-testid="punish-mylist-recipe"
                // ★レシピの文字列はサーバが組んだデータ(訳さない)。英語の見張り E2E が名指しで除く(M51-02b)。
                data-i18n-data="recipe"
                className="w-full break-words text-xs text-muted-foreground"
              >
                {combo.recipe}
              </span>
            )}
            {/* hit_type バッジ。4 値のリテラルは定義せず既存ラベル定義を参照する。 */}
            <span className="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">
              {labelFor(HIT_TYPE_LABEL_KEYS, combo.hitType, t)}
            </span>
            {/* 生成元バッジ(§4.8-2)。materialize 生成物(出自あり)であることを示す。
                内部値(materializedFromComboId)と表示ラベルを分離(L-7)。 */}
            {combo.materializedFromComboId != null && (
              <span className="rounded bg-highlight-subtle px-1.5 py-0.5 text-xs text-highlight">
                {t(MATERIALIZED_BADGE_LABEL_KEY)}
              </span>
            )}
            {combo.note != null && combo.note.length > 0 && (
              <span className="text-xs text-muted-foreground">
                {t("punish.list.memo", { note: combo.note })}
              </span>
            )}
            {/* 変換ボタンは「区分を判定できない反撃」セクションにのみ出す(§4.8)。
                当該セクションのコンボは定義上 punish_counter 系ではないが、念のため §4.1 で二重に弾く。 */}
            {section === "convertible" &&
              !PUNISH_COUNTER_HIT_TYPES.has(combo.hitType ?? "") && (
                <>
                  <button
                    type="button"
                    onClick={() => doMaterialize(combo.comboId, node.moveId)}
                    disabled={materialize.isPending}
                    title={materializeButtonTitle(list.guardType, t)}
                    className="rounded border border-highlight-border px-2 py-0.5 text-xs text-highlight hover:bg-highlight-subtle disabled:opacity-50"
                  >
                    {materializeButtonLabel(list.guardType, t)}
                  </button>
                  <input
                    type="text"
                    aria-label={t("punish.list.hideNote")}
                    placeholder={t("punish.list.hideNote")}
                    value={curationNote}
                    onChange={(e) =>
                      setCurationNotes((prev) => ({
                        ...prev,
                        [key]: e.target.value,
                      }))
                    }
                    className="w-40 rounded border border-input px-1.5 py-0.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addCuration.mutate(
                        {
                          comboId: combo.comboId,
                          opponentMoveId: node.moveId,
                          note: noteOrNull(curationNote),
                        },
                        {
                          onSuccess: () => {
                            setCurationNotes((prev) => {
                              const next = { ...prev };
                              delete next[key];
                              return next;
                            });
                            toast.success(t("punish.toast.curated"), {
                              description: t("punish.toast.curatedDesc"),
                            });
                          },
                          onError: (e) =>
                            toast.error(
                              t("punish.toast.hideFailed", { reason: apiErrorReason(e, t) }),
                            ),
                        },
                      )
                    }
                    disabled={addCuration.isPending}
                    className="rounded border border-input px-2 py-0.5 text-xs text-muted-foreground hover:bg-muted/40 disabled:opacity-50"
                  >
                    {t("punish.list.unused")}
                  </button>
                </>
              )}
            {/* ②(PC 版を作成済みの元コンボ)の置き換え(M48-03 #10 追加・開発者決定＝案 1)。
                同じ materialize を呼び、FR301 の分岐で既存の PC 版が採用される(Q6)。
                FR301 に当たらなければ新しい PC 版が作られる(どちらでも元コンボの採用は外れる)。 */}
            {section === "materialized" &&
              !PUNISH_COUNTER_HIT_TYPES.has(combo.hitType ?? "") && (
                <button
                  type="button"
                  onClick={() => doMaterialize(combo.comboId, node.moveId)}
                  disabled={materialize.isPending}
                  title={materializeButtonTitle(list.guardType, t)}
                  className="rounded border border-highlight-border px-2 py-0.5 text-xs text-highlight hover:bg-highlight-subtle disabled:opacity-50"
                >
                  {materializeReplaceButtonLabel(list.guardType, t)}
                </button>
              )}
            {/* 探す画面の「確定反撃に採用済み(解除)」と同じ結果。同じ DELETE を使う。
                区分不明セクションにも出す(そこにしか現れないコンボの解除手段を残すため)。 */}
            <button
              type="button"
              onClick={() =>
                removePunish.mutate(
                  { comboId: combo.comboId, opponentMoveId: node.moveId },
                  {
                    onSuccess: () =>
                      toast.success(t("punish.toast.unadopted")),
                    onError: (e) =>
                      toast.error(
                        t("punish.toast.removeFailed", { reason: apiErrorReason(e, t) }),
                      ),
                  },
                )
              }
              className="ml-auto rounded border border-input px-2 py-0.5 text-xs text-muted-foreground hover:bg-muted/40"
            >
              {t("punish.list.unadopt")}
            </button>
          </li>
        );
      })}
    </ul>
  );

  const renderMoveNode = (
    node: PunishListMoveNode,
    section: SectionKey,
  ) => {
    // section は展開状態のキー接頭辞として使う(同一 moveId の連動展開を防ぐ)。
    const key = `${section}:${node.moveId}`;
    const expanded = expandedMoves.has(key);
    return (
      <li key={key} className="rounded border border-border p-2">
        {/* クリック領域は行ヘッダー全体(DES-005 §5.4・M18-02 と同じ形)。 */}
        <div
          role="button"
          tabIndex={0}
          aria-label={expanded ? "collapse" : "expand"}
          onClick={() => toggleMove(key)}
          onKeyDown={onActivateKey(() => toggleMove(key))}
          className="flex flex-wrap items-center gap-2 cursor-pointer"
        >
          {expanded ? (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          )}
          {/* ★★M24-07(SM-133): 帰属ラベル。この階層は相手の技である。 */}
          <PunishAttributionBadge side="opponent" />
          <span className="font-semibold">
            {moveLabel(node.nameJa, node.code)}
            <PunishMovePresetAlias characterId={node.opponentCharacterId} code={node.code} />
          </span>
          <span className="text-xs text-muted-foreground">
            {characterName(node.opponentCharacterId, node.opponentCharacterNameJa)}
          </span>
          <span className="rounded border border-highlight-border bg-highlight-subtle px-1.5 py-0.5 text-xs font-medium text-highlight">
            {t("punish.row.comboCount", { n: node.combos.length })}
          </span>
        </div>
        {expanded && renderCombos(node, section)}
      </li>
    );
  };

  return (
    <div className="space-y-6">
      <section>
        {list.nodes.length > 0 ? (
          <ul className="space-y-1">
            {list.nodes.map((node) => renderMoveNode(node, "tab"))}
          </ul>
        ) : unclassifiedCount > 0 ? (
          // 採用自体はあるが全て区分不明のとき。「まだ登録されていません」は事実と食い違うため
          // タブ内が空であることだけを述べ、案内は下の区分不明セクションに任せる。
          <p className="text-sm text-muted-foreground">{t("punish.list.emptyTab")}</p>
        ) : (
          <div className="rounded border border-dashed border-input p-4 text-sm text-muted-foreground">
            <p>{t("punish.list.emptyAll")}</p>
            <p className="mt-1">
              <Trans
                // ★タグ名は <a>。<link> は HTML の空要素として読まれ、子(リンクの文字)が外へ出る。
                i18nKey="punish.list.emptyHint"
                components={{
                  a: <Link to="/punish/search" className="text-info hover:underline" />,
                }}
              />
            </p>
          </div>
        )}
      </section>

      {/* 区分を判定できない反撃。
          hit_type がガード/ジャストパリィのどちらでもない(通常・カウンター・未設定)採用は
          タブと同じ軸に並ばないため、3 つ目のタブにはせず両タブ共通で画面下部に置く
          (開発者確定 2026-07-26)。件数だけでなく展開して中身が見えるようにする。 */}
      {unclassifiedCount > 0 && (
        <section className="rounded border border-warning-border bg-warning-subtle p-3">
          <div
            role="button"
            tabIndex={0}
            aria-label={expandedUnclassified ? "collapse" : "expand"}
            onClick={() => setExpandedUnclassified((v) => !v)}
            onKeyDown={onActivateKey(() => setExpandedUnclassified((v) => !v))}
            className="flex flex-wrap items-center gap-2 cursor-pointer"
          >
            {expandedUnclassified ? (
              <ChevronDown className="h-4 w-4 text-warning" />
            ) : (
              <ChevronRight className="h-4 w-4 text-warning" />
            )}
            <h2 className="text-sm font-semibold text-warning-subtle-foreground">
              {t("punish.list.unclassifiedHeading", { n: unclassifiedCount })}
            </h2>
          </div>
          {expandedUnclassified && (
            <>
              <p className="mt-2 text-xs text-warning-subtle-foreground">{t("punish.list.unclassifiedDesc")}</p>

              {/* ★★① 反撃に転用可能なコンボ＝パニッシュカウンター版がまだ作られていないもの。
                  逐語＝「①はパニッシュカウンター版を作りつつ登録する」。
                  ★M43-15: ② 再利用可能 を消したため、PC 系の行が来ればここに入る(変換ボタンは出さない)。
                    サーバは PC 系をすべてタブへ入れるため実際には来ない(constants/punish.test.ts が固定)。
                  ★M48-03(#10): 0 件でも見出しを残す。⇒ ①・② を同じ段の見出しにそろえ、
                    ① が消えて「① に出していません」が宙に浮く形をなくした。 */}
              <div className="mt-3" data-testid="punish-unclassified-convertible">
                <h3 className="text-xs font-semibold text-warning-subtle-foreground">
                  {t("punish.list.convertibleHeading", { n: countCombos(split.convertible) })}
                </h3>
                {split.convertible.length > 0 ? (
                  <>
                    <p className="mt-1 text-xs text-warning-subtle-foreground">
                      <Trans
                        i18nKey="punish.list.convertibleDesc"
                        components={{ b: <span className="font-medium" /> }}
                      />
                    </p>
                    <ul className="mt-2 space-y-1">
                      {split.convertible.map((node) =>
                        renderMoveNode(node, "convertible"),
                      )}
                    </ul>
                  </>
                ) : (
                  <p className="mt-1 text-xs text-warning-subtle-foreground">{t("punish.list.noneInSection")}</p>
                )}
              </div>

              {/* ★★② PC 版を作成済みの元コンボ＝① から外した「PC 版が既にある」ぶん。
                  ★★黙って消さない——M18 の「silent に消さない」思想(解除の手段を残す)。
                  ★1 本の元コンボを 2 つ以上の相手技に採用していると、1 回の変換で必ず 1 件以上になる
                    (materialize は変換した相手技の採用だけを外す)。
                  ★M48-03(#10・順＝①②③・開発者選択): ① と同じ段の見出しを持つ兄弟として末尾に置く
                    (M48-03 では ③。M43-15 で旧 ② 再利用可能 を消し、番号を ② に詰めた)。
                  ★M48-03(#10 追加・開発者決定＝案 1): 「PC 版に置き換える」で、既存の PC 版を
                    その相手技に採用し、元コンボの採用を外す(元コンボ自体は残る)。 */}
              {split.alreadyMaterialized.length > 0 && (
                <div
                  className="mt-3"
                  data-testid="punish-unclassified-already-materialized"
                >
                  <h3 className="text-xs font-semibold text-warning-subtle-foreground">
                    {t("punish.list.materializedHeading", {
                      n: countCombos(split.alreadyMaterialized),
                    })}
                  </h3>
                  <p className="mt-1 text-xs text-warning-subtle-foreground">
                    <Trans
                      i18nKey="punish.list.materializedDesc"
                      components={{ b: <span className="font-medium" /> }}
                    />
                  </p>
                  <ul className="mt-2 space-y-1">
                    {split.alreadyMaterialized.map((node) =>
                      renderMoveNode(node, "materialized"),
                    )}
                  </ul>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
