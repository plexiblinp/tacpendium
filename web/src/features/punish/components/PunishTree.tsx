import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronRight, EyeOff, Plus, X } from "lucide-react";
import { toast } from "sonner";

import {
  materializeButtonLabel,
  materializeButtonTitle,
  materializeDamageDescription,
  materializeExistingDescription,
  materializeResultToastBehavior,
  MOVE_CATEGORY_DRIVE_IMPACT,
  PUNISH_COUNTER_HIT_TYPES,
  PUNISH_LANE_LABELS,
  PUNISH_REASON_LABELS,
  PUNISH_VERDICT_ADOPTED,
  PUNISH_VERDICT_UNREACHABLE,
  punishAdoptButton,
  punishAdoptedOtherLabel,
  punishHitTypeForGuard,
} from "@/constants/punish";
import type { PunishLockedLeadState } from "@/features/combo/lockedLead";

import {
  useAddPruning,
  useAddPunish,
  useDeleteStarterVerdict,
  useMaterialize,
  useRemovePunish,
  useSetStarterVerdict,
} from "../api";
import type {
  OpponentMoveNode,
  PunishTree as PunishTreeData,
  StarterNode,
} from "../types";
import { adoptErrorMessage, materializeErrorMessage } from "../materializeError";
import { buildPunishReturnUrl, type PunishReturnTarget } from "../returnTarget";
import PunishAttributionBadge from "./PunishAttributionBadge";
import { PunishMovePresetAlias } from "./PunishMovePresetAlias";

function moveLabel(nameJa: string | undefined, code: string): string {
  return nameJa && nameJa.length > 0 ? nameJa : code;
}

function starterKey(oppMoveId: number, st: StarterNode): string {
  return `${oppMoveId}:${st.moveId}:${st.lane}`;
}

// ★M43-14: 戻り先の目印が指すノード(相手技 ・始動技 ・レーン)がツリーに在るか。
//   無ければ何も開かない(今までどおりの表示＝エラーにしない)。
function findReturnNode(
  tree: PunishTreeData,
  target: PunishReturnTarget | null,
): { om: OpponentMoveNode; st: StarterNode } | null {
  if (target == null) return null;
  const om = tree.nodes.find((n) => n.moveId === target.opponentMoveId);
  const st = om?.starters.find(
    (s) => s.moveId === target.starterMoveId && s.lane === target.lane,
  );
  return om && st ? { om, st } : null;
}

// トリムして空なら null(note クリア)、非空ならその値を返す。
function noteOrNull(raw: string): string | null {
  const t = raw.trim();
  return t.length > 0 ? t : null;
}

// キーボード(Enter/Space)で発火する行ヘッダー用ハンドラ。
function onActivateKey(handler: () => void) {
  return (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handler();
    }
  };
}

// トグルボタンの className。押下中は色付きで塗り、非押下は枠線のみ。
function toggleClass(active: boolean, tone: "green" | "gray"): string {
  const base = "rounded border px-2 py-0.5 text-xs";
  if (active) {
    return tone === "green"
      ? `${base} border-green-600 bg-green-600 text-white`
      : `${base} border-gray-600 bg-gray-600 text-white`;
  }
  return tone === "green"
    ? `${base} border-green-300 text-green-700 hover:bg-green-50`
    : `${base} border-gray-300 text-gray-600 hover:bg-gray-50`;
}

export function PunishTree({
  tree,
  guardType,
  returnTarget = null,
  refreshing = false,
}: {
  tree: PunishTreeData;
  guardType: string;
  /**
   * ★M43-14: 成立ツリーから新規登録して戻ったときの目印(戻り先 URL から読んだもの)。
   *   出発したノードを開き、保存なら保存した行へ、キャンセルなら新規登録のボタンへフォーカスを置く。
   */
  returnTarget?: PunishReturnTarget | null;
  /** ★M43-14: ツリーを取り直している最中か。保存した行がまだ無いとき、取り直しを待つかの判定に使う。 */
  refreshing?: boolean;
}) {
  const navigate = useNavigate();
  // ★M43-14: 戻り先のノードは最初の描画から開いておく(ツリーは一括取得であり、展開はクライアントだけで決まる)。
  const [expandedOpp, setExpandedOpp] = useState<Set<number>>(() => {
    const found = findReturnNode(tree, returnTarget);
    return new Set(found ? [found.om.moveId] : []);
  });
  const [expandedStarter, setExpandedStarter] = useState<Set<string>>(() => {
    const found = findReturnNode(tree, returnTarget);
    return new Set(found ? [starterKey(found.om.moveId, found.st)] : []);
  });
  const [expandedMaterialized, setExpandedMaterialized] = useState<Set<string>>(
    new Set(),
  );
  // 採否・pruning の理由(note)入力。始動技は starterKey、pruning は相手技 moveId をキーにする。
  const [starterNotes, setStarterNotes] = useState<Record<string, string>>({});
  const [pruneNotes, setPruneNotes] = useState<Record<number, string>>({});
  // ブラウザ内の「今だけ隠す」(DB 非保存・再読込/再走査でリセット)。永続 pruning とは別軸。
  const [hiddenStarters, setHiddenStarters] = useState<Set<string>>(new Set());
  const [hiddenCombos, setHiddenCombos] = useState<Set<number>>(new Set());
  // ★M43-14: 「今登録しました」の札(開発者の選択 (b)＝画面を離れるまで出す ・× で消せる)。
  //   ★DB にもブラウザストレージにも残さない。画面を離れれば消える。
  const [justRegisteredComboId, setJustRegisteredComboId] = useState<number | null>(
    () => (findReturnNode(tree, returnTarget) ? returnTarget?.registeredComboId ?? null : null),
  );
  // ★M43-14: まだフォーカスを置いていない目印。置いた ・諦めたら null。
  const [pendingFocus, setPendingFocus] = useState<PunishReturnTarget | null>(() =>
    findReturnNode(tree, returnTarget) ? returnTarget : null,
  );
  const rootRef = useRef<HTMLDivElement>(null);

  // ★M43-14: 目印が捨てられたら(画面がタブ ・キャラの変更で捨てる)、まだ置いていないフォーカスも捨てる
  //   ⇒ 別のタブのツリーへ当て直さない(レビュー 低-2)。
  useEffect(() => {
    if (returnTarget == null) setPendingFocus(null);
  }, [returnTarget]);

  // ★M43-14: 戻った後のフォーカス。保存した行は、取り直したツリーに現れてから探す
  //   (戻った直後に見えるのは保存前のキャッシュである)。取り直しが済んでも無ければ、開くだけで終える。
  useEffect(() => {
    if (pendingFocus == null) return;
    const found = findReturnNode(tree, pendingFocus);
    if (found == null) {
      if (!refreshing) setPendingFocus(null);
      return;
    }
    const key = starterKey(found.om.moveId, found.st);
    const comboId = pendingFocus.registeredComboId;
    if (comboId == null) {
      const button = rootRef.current?.querySelector<HTMLElement>(
        `[data-punish-register-for="${key}"]`,
      );
      button?.focus();
      setPendingFocus(null);
      return;
    }
    const combo = found.st.combos.find((c) => c.comboId === comboId);
    if (combo == null) {
      if (!refreshing) setPendingFocus(null);
      return;
    }
    // 「変換済み」に畳まれた側に居るなら、その畳みも開く(次の描画で探し直す)。
    if (combo.hasMaterializedVersion && !expandedMaterialized.has(key)) {
      setExpandedMaterialized((prev) => new Set(prev).add(key));
      return;
    }
    const row = rootRef.current?.querySelector<HTMLElement>(
      `[data-punish-combo-id="${comboId}"]`,
    );
    if (row == null) return;
    // ★scrollIntoView は jsdom に無い。無い環境ではフォーカスだけ置く。
    row.scrollIntoView?.({ block: "center" });
    row.focus({ preventScroll: true });
    setPendingFocus(null);
  }, [tree, pendingFocus, refreshing, expandedMaterialized]);

  const setVerdict = useSetStarterVerdict();
  const deleteVerdict = useDeleteStarterVerdict();
  const addPruning = useAddPruning();
  const addPunish = useAddPunish();
  const removePunish = useRemovePunish();
  const materialize = useMaterialize();

  const self = tree.selfCharacterId;
  const opp = tree.opponentCharacterId;
  // 戻り先(URL)。登録後・キャンセル時にこの位置へ復帰する(§4.5)。
  // ★M43-14: 成立ツリーからの新規登録では、出発したノードの目印も載せる(buildPunishReturnUrl)。

  const goNewCombo = (
    context: {
      opponentLabel: string;
      starterLabel?: string;
    },
    registration?: { opponentMoveId: number },
    // ★M43-12: 始動技がドライブインパクトなら、タブのインパクトの値を事前入力する(変換と同じ対応)。
    //   ★事前入力はレシピを入れるまでの初期値であり、エディタはレシピの始動技で決め直す(punishGuardType を渡す)。
    driveImpactStarter = false,
    // ★M43-13: 成立ツリーで選んだ始動技とレーン。エディタはレシピの先頭へ固定の手
    //   (ground＝[始動技] ／ dash ・jump＝[移動, 始動技])を入れてロックし、保存する始動技をその始動技にする。
    //   ★手動確認レーンの「登録して採用」は渡さない(始動技を持たない＝今までどおり固定しない)。
    lockedLead?: PunishLockedLeadState,
    // ★M43-14: 戻ったときに開くノード。成立ツリーだけが渡す(手動確認レーンの戻り方は今のまま)。
    returnNode?: { opponentMoveId: number; starterMoveId: number; lane: string },
  ) => {
    // 遷移先は既存の /combos/new(新 route を作らない)。キャラのみ文脈追従(CHANGE-039)。
    // punishContext は保存後のメッセージで「どの相手技/始動技向けか」を示すために渡す。
    navigate(`/combos/new?character=${self}`, {
      state: {
        punishReturn: buildPunishReturnUrl(self, opp, guardType, returnNode),
        punishContext: context,
        // 検索文脈から一意に決まる入力値は成立/手動レーンの両方で固定する。
        // opponentMoveId だけを手動レーンに限定し、自動採用の範囲は広げない。
        punishSelfCharacterId: self,
        hitType: punishHitTypeForGuard(guardType, driveImpactStarter),
        // ★M43-12(開発者の選択 (b)): タブも渡す。⇒ エディタはレシピの始動技(保存される始動技。
        //   ★M43-13 から dash ・jump では先頭の移動ではなく 2 手目)が
        //   ドライブインパクトかで、タブの通常 ／ インパクトの値へヒット種別を合わせ続ける。
        //   手動レーン(始動技が未定のまま移る)でも、インパクト始動ならインパクトの値で採用される。
        punishGuardType: guardType,
        ...(lockedLead ? { punishLockedLead: lockedLead } : {}),
        ...(registration
          ? {
              opponentMoveId: registration.opponentMoveId,
            }
          : {}),
      },
    });
  };

  const toggleOpp = (id: number) =>
    setExpandedOpp((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const toggleStarter = (key: string) =>
    setExpandedStarter((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });

  const hideStarter = (key: string) =>
    setHiddenStarters((prev) => new Set(prev).add(key));
  const hideCombo = (id: number) =>
    setHiddenCombos((prev) => new Set(prev).add(id));
  const restoreAll = () => {
    setHiddenStarters(new Set());
    setHiddenCombos(new Set());
  };
  const hiddenCount = hiddenStarters.size + hiddenCombos.size;

  // 始動技の採否トグル。押下中の verdict を再クリックすると未検証へ戻す(解除)。
  const toggleVerdict = (
    om: OpponentMoveNode,
    st: StarterNode,
    key: string,
    verdict: string,
  ) => {
    if (st.verdict === verdict) {
      deleteVerdict.mutate({
        selfCharacterId: self,
        opponentMoveId: om.moveId,
        starterMoveId: st.moveId,
      });
      return;
    }
    const raw = starterNotes[key] ?? st.note ?? "";
    setVerdict.mutate({
      selfCharacterId: self,
      opponentMoveId: om.moveId,
      starterMoveId: st.moveId,
      verdict,
      note: noteOrNull(raw),
    });
  };

  // materialize(パニッシュカウンター版の生成)。FR301 既存一致時は生成されず既存へ導く
  // (エラー扱いにしない)。加算しなかった理由は文言で伝える(silent に 0 加算しない)。
  // ★M43-09: いま表示しているタブ(guardType)の種別で生成する。
  const doMaterialize = (comboId: number, opponentMoveId: number) => {
    materialize.mutate(
      { baseComboId: comboId, opponentMoveId, guardType },
      {
        onSuccess: (data) => {
          if (data.alreadyExisted) {
            toast.info("この確定反撃は既に登録されています", {
              description: materializeExistingDescription(data.adoptedExisting),
              action: {
                label: "開く",
                onClick: () => navigate(`/combos/${data.comboId}`),
              },
            });
            return;
          }
          toast.success("パニッシュカウンター版を作成しました", {
            ...materializeResultToastBehavior(data.damageSkipReason),
            description: materializeDamageDescription(
              data.damageAdded,
              data.damageSkipReason,
            ),
            action: {
              label: "開く",
              onClick: () => navigate(`/combos/${data.comboId}`),
            },
          });
        },
        // ★★M31-01 レビュー(高-1): 理由を捨てない(PunishList と同じ 1 本を通す)。
        onError: (e) => toast.error(materializeErrorMessage(e)),
      },
    );
  };

  const renderStarter = (om: OpponentMoveNode, st: StarterNode) => {
    const key = starterKey(om.moveId, st);
    const expanded = expandedStarter.has(key);
    const visibleCombos = st.combos.filter((c) => !hiddenCombos.has(c.comboId));
    const activeCombos = visibleCombos.filter(
      (c) => !c.hasMaterializedVersion,
    );
    const materializedCombos = visibleCombos.filter(
      (c) => c.hasMaterializedVersion,
    );
    const materializedExpanded = expandedMaterialized.has(key);
    // ★M43-12: この始動技の下で作る PC 版は、始動技がドライブインパクトならインパクトの値になる。
    const driveImpactStarter = st.category === MOVE_CATEGORY_DRIVE_IMPACT;
    const toggleMaterialized = () =>
      setExpandedMaterialized((prev) => {
        const next = new Set(prev);
        next.has(key) ? next.delete(key) : next.add(key);
        return next;
      });
    // ★M43-10: 採用できるのはタブと一致するパニッシュカウンター版だけ(§4.1)。
    //   ボタンの種類は punishAdoptButton(@/constants/punish)が決める。
    const renderCombo = (
      combo: StarterNode["combos"][number],
      materialized: boolean,
      adoptButton = punishAdoptButton(combo.hitType, guardType, combo.adopted),
    ) => (
      <li
        key={combo.comboId}
        // ★M43-14: 戻ったときにフォーカスを置く先(tabIndex=-1＝Tab 順には入れない)。
        data-punish-combo-id={combo.comboId}
        tabIndex={-1}
        className="ml-6 flex flex-wrap items-center gap-2 border-l border-gray-100 pl-3 py-0.5 text-sm"
      >
        <button
          type="button"
          onClick={() => navigate(`/combos/${combo.comboId}`)}
          className="text-blue-600 hover:underline"
        >
          コンボ #{combo.comboId}
        </button>
        {combo.comboId === justRegisteredComboId && (
          // ★M43-14: 新しく登録した行の札。比べている間も残し、× で消せる(開発者の選択)。
          <span className="flex items-center gap-1 rounded border border-amber-400 bg-amber-50 px-1.5 py-0.5 text-xs font-medium text-amber-800">
            今登録しました
            <button
              type="button"
              aria-label="今登録しましたの印を消す"
              onClick={() => setJustRegisteredComboId(null)}
              className="rounded text-amber-700 hover:bg-amber-100"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        )}
        {combo.damage != null && (
          <span className="text-xs text-gray-500">ダメージ {combo.damage}</span>
        )}
        <span className="text-xs text-gray-400">
          {combo.stepCount} ステップ
        </span>
        {combo.recipe != null && combo.recipe.length > 0 && (
          <span className="w-full break-words text-xs text-gray-600">
            {combo.recipe}
          </span>
        )}
        {materialized && (
          <span className="rounded bg-purple-100 px-1.5 py-0.5 text-xs text-purple-700">
            PC 版を作成済み
          </span>
        )}
        {adoptButton !== "none" && (
          <button
            type="button"
            aria-pressed={combo.adopted}
            onClick={() =>
              combo.adopted
                ? removePunish.mutate({
                    comboId: combo.comboId,
                    opponentMoveId: om.moveId,
                  })
                : addPunish.mutate(
                    { comboId: combo.comboId, opponentMoveId: om.moveId },
                    {
                      onSuccess: () => toast.success("確定反撃に採用しました"),
                      // ★M43-10: サーバの拒否(VAL-C17)の理由を捨てない。
                      onError: (e) => toast.error(adoptErrorMessage(e)),
                    },
                  )
            }
            className={toggleClass(combo.adopted, "green")}
          >
            {adoptButton === "adopt"
              ? "確定反撃に採用"
              : adoptButton === "adopted"
                ? "確定反撃に採用済み"
                : punishAdoptedOtherLabel(combo.hitType)}
          </button>
        )}
        {!materialized &&
          !PUNISH_COUNTER_HIT_TYPES.has(combo.hitType ?? "") && (
            <button
              type="button"
              onClick={() => doMaterialize(combo.comboId, om.moveId)}
              disabled={materialize.isPending}
              title={materializeButtonTitle(guardType, driveImpactStarter)}
              className="rounded border border-purple-300 px-2 py-0.5 text-xs text-purple-700 hover:bg-purple-50 disabled:opacity-50"
            >
              {materializeButtonLabel(guardType)}
            </button>
          )}
        <button
          type="button"
          aria-label="このコンボを今だけ隠す"
          title="この端末のみ・画面更新で戻ります"
          onClick={() => hideCombo(combo.comboId)}
          className="flex items-center gap-1 rounded border border-gray-200 px-1.5 py-0.5 text-xs text-gray-500 hover:bg-gray-50"
        >
          <EyeOff className="h-3.5 w-3.5" />
          今だけ隠す
        </button>
      </li>
    );
    // 注: 採否は現状 (自キャラ×相手技×始動技) 粒度でレーン非依存。同一始動技を別レーンで
    // 個別採否にする(lane 粒度)は本マイルストーンでは見送り(完了レポート参照)。
    return (
      <li key={key} className="ml-6 border-l border-gray-200 pl-3 py-1">
        <div className="flex flex-wrap items-center gap-2">
          {/* クリック領域: シェブロン + 技名 + レーン/発生/残り猶予。展開トグルはここ全体で反応。 */}
          <div
            role="button"
            tabIndex={0}
            aria-label={expanded ? "collapse" : "expand"}
            onClick={() => toggleStarter(key)}
            onKeyDown={onActivateKey(() => toggleStarter(key))}
            className="flex flex-wrap items-center gap-2 cursor-pointer"
          >
            {expanded ? (
              <ChevronDown className="h-4 w-4 text-gray-500" />
            ) : (
              <ChevronRight className="h-4 w-4 text-gray-500" />
            )}
            {/* ★M24-07(SM-133): 帰属ラベル。上の階層(相手の技)と読み分けられるようにする。 */}
            <PunishAttributionBadge side="own" />
            <span className="font-medium">
              {moveLabel(st.nameJa, st.code)}
              <PunishMovePresetAlias characterId={self} code={st.code} />
            </span>
            <span className="rounded bg-blue-100 px-1.5 py-0.5 text-xs text-blue-800">
              {PUNISH_LANE_LABELS[st.lane] ?? st.lane}
            </span>
            {st.startup != null && (
              <span className="text-xs text-gray-500">発生 {st.startup}F</span>
            )}
            {st.slack != null && (
              <span className="text-xs text-gray-500">残り猶予 {st.slack}F</span>
            )}
            {/* 展開前でも既存コンボ件数が分かるよう、行を増やさずインライン表示(1 件以上のみ)。 */}
            {st.combos.length > 0 && (
              <span className="rounded border border-indigo-400 bg-indigo-50 px-1.5 py-0.5 text-xs font-medium text-indigo-700">
                コンボ {st.combos.length}件
              </span>
            )}
          </div>
          {/* アクション: クリック領域の外に置き、展開トグルと干渉させない。 */}
          <button
            type="button"
            aria-pressed={st.verdict === PUNISH_VERDICT_ADOPTED}
            onClick={() => toggleVerdict(om, st, key, PUNISH_VERDICT_ADOPTED)}
            className={toggleClass(st.verdict === PUNISH_VERDICT_ADOPTED, "green")}
          >
            採用
          </button>
          <button
            type="button"
            aria-pressed={st.verdict === PUNISH_VERDICT_UNREACHABLE}
            onClick={() => toggleVerdict(om, st, key, PUNISH_VERDICT_UNREACHABLE)}
            className={toggleClass(st.verdict === PUNISH_VERDICT_UNREACHABLE, "gray")}
          >
            {/* ★M48-03(#20): 保存されることを語に出す(再クリックで解除。挙動は変えていない)。 */}
            不採用として記録
          </button>
          {/* 不採用の理由(任意)。空で送ると note はクリアされる。 */}
          <input
            type="text"
            aria-label="不採用理由(任意)"
            placeholder="不採用理由(任意)"
            value={starterNotes[key] ?? st.note ?? ""}
            onChange={(e) =>
              setStarterNotes((prev) => ({ ...prev, [key]: e.target.value }))
            }
            className="w-40 rounded border border-gray-300 px-1.5 py-0.5 text-xs"
          />
          {/* DB に残る pruning / curation と紛れないよう、アイコンだけでなく
              文字を添える(2026-07-26 開発者フィードバック 3)。
              ★M48-03(#20): 語を「今だけ隠す」とし、保存する「不採用として記録」と書き分けた
                (挙動は変えていない＝保存しない・画面更新で戻る)。 */}
          <button
            type="button"
            aria-label="この始動技を今だけ隠す"
            title="この端末のみ・画面更新で戻ります"
            onClick={() => hideStarter(key)}
            className="flex items-center gap-1 rounded border border-gray-200 px-1.5 py-0.5 text-xs text-gray-500 hover:bg-gray-50"
          >
            <EyeOff className="h-3.5 w-3.5" />
            今だけ隠す
          </button>
        </div>

        {expanded && (
          <ul className="mt-1">
            {activeCombos.map((combo) => renderCombo(combo, false))}
            {materializedCombos.length > 0 && (
              <li className="ml-6 border-l border-gray-100 pl-3 py-0.5">
                <button
                  type="button"
                  aria-expanded={materializedExpanded}
                  onClick={toggleMaterialized}
                  className="flex items-center gap-1 text-xs text-purple-700 hover:underline"
                >
                  {materializedExpanded ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" />
                  )}
                  変換済み ({materializedCombos.length} 件)
                </button>
                {materializedExpanded && (
                  <ul className="mt-1">
                    {materializedCombos.map((combo) =>
                      renderCombo(combo, true),
                    )}
                  </ul>
                )}
              </li>
            )}
            {/* 孫 0 件でも常時表示(未登録ケースがまさに主目的・§4.5)。 */}
            <li className="ml-6 border-l border-gray-100 pl-3 py-0.5">
              <button
                type="button"
                // ★M43-14: キャンセルで戻ったときにフォーカスを置く先。
                data-punish-register-for={key}
                onClick={() =>
                  goNewCombo(
                    {
                      opponentLabel: moveLabel(om.nameJa, om.code),
                      starterLabel: moveLabel(st.nameJa, st.code),
                    },
                    undefined,
                    driveImpactStarter,
                    { lane: st.lane, starterMoveId: st.moveId, starterCode: st.code },
                    { opponentMoveId: om.moveId, starterMoveId: st.moveId, lane: st.lane },
                  )
                }
                className="flex items-center gap-1 text-sm text-blue-600 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" />
                このコンボを新規登録する
              </button>
            </li>
          </ul>
        )}
      </li>
    );
  };

  return (
    <div ref={rootRef} className="space-y-6">
      {/* 反撃候補(旧「成立レーン」) */}
      <section>
        <h2 className="mb-2 text-sm font-semibold text-gray-700">反撃候補</h2>
        {/* 今だけ隠したものがある時だけ再表示コントロールを出す(永続 pruning とは別軸)。 */}
        {hiddenCount > 0 && (
          <div className="mb-2 flex items-center gap-2 text-xs text-gray-500">
            <span>
              今だけ隠しているもの: 始動技 {hiddenStarters.size} 件・コンボ{" "}
              {hiddenCombos.size} 件
            </span>
            <button
              type="button"
              onClick={restoreAll}
              className="rounded border border-gray-300 px-2 py-0.5 text-gray-600 hover:bg-gray-50"
            >
              すべて再表示
            </button>
          </div>
        )}
        {tree.nodes.length === 0 ? (
          <p className="text-sm text-gray-500">
            候補が見つかりませんでした。タブや相手キャラを変えてお試しください。
          </p>
        ) : (
          <ul className="space-y-1">
            {tree.nodes.map((om) => {
              const expanded = expandedOpp.has(om.moveId);
              const visibleStarters = om.starters.filter(
                (st) => !hiddenStarters.has(starterKey(om.moveId, st)),
              );
              return (
                <li key={om.moveId} className="rounded border border-gray-200 p-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* クリック領域: シェブロン + 技名 + 有利フレーム。 */}
                    <div
                      role="button"
                      tabIndex={0}
                      aria-label={expanded ? "collapse" : "expand"}
                      onClick={() => toggleOpp(om.moveId)}
                      onKeyDown={onActivateKey(() => toggleOpp(om.moveId))}
                      className="flex flex-wrap items-center gap-2 cursor-pointer"
                    >
                      {expanded ? (
                        <ChevronDown className="h-4 w-4 text-gray-500" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-gray-500" />
                      )}
                      {/* ★★M24-07(SM-133): 帰属ラベル。相手の技と自分の始動技が同じ形で
                          並んでおり、太さの差(font-semibold / font-medium)しか手掛かりが
                          無かった。★ラベルを足すだけ。並び・階層は変えない。 */}
                      <PunishAttributionBadge side="opponent" />
                      <span className="font-semibold">
                        {moveLabel(om.nameJa, om.code)}
                        <PunishMovePresetAlias characterId={opp} code={om.code} />
                      </span>
                      <span className="text-xs text-gray-500">
                        有利 +{om.advantage}F
                      </span>
                    </div>
                    {/* 隠す理由(任意)。 */}
                    <input
                      type="text"
                      aria-label="隠す理由(任意)"
                      placeholder="隠す理由(任意)"
                      value={pruneNotes[om.moveId] ?? ""}
                      onChange={(e) =>
                        setPruneNotes((prev) => ({
                          ...prev,
                          [om.moveId]: e.target.value,
                        }))
                      }
                      className="ml-auto w-40 rounded border border-gray-300 px-1.5 py-0.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        addPruning.mutate(
                          {
                            selfCharacterId: self,
                            opponentMoveId: om.moveId,
                            note: noteOrNull(pruneNotes[om.moveId] ?? ""),
                          },
                          {
                            // 隠した先(戻し方)を必ず示す。ここを書かないと
                            // どこで復活できるか分からない(2026-07-26 開発者フィードバック 1)。
                            onSuccess: () =>
                              toast.success("確定反撃のない技として隠しました", {
                                description:
                                  "確定反撃マイリストの「隠したもの管理」から再表示できます",
                              }),
                          },
                        )
                      }
                      className="rounded border border-gray-300 px-2 py-0.5 text-xs text-gray-600 hover:bg-gray-50"
                    >
                      確定反撃のない技なので隠す
                    </button>
                  </div>
                  {expanded && (
                    <ul className="mt-1">
                      {visibleStarters.map((st) => renderStarter(om, st))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* 自動判定できない相手技(旧「手動確認レーン」) */}
      {tree.manualReviewNodes.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold text-gray-700">
            自動判定できない相手技
          </h2>
          <ul className="space-y-1">
            {tree.manualReviewNodes.map((mn) => (
              <li
                key={mn.moveId}
                className="rounded border border-dashed border-gray-300 p-2"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span>
                    {moveLabel(mn.nameJa, mn.code)}
                    <PunishMovePresetAlias characterId={opp} code={mn.code} />
                  </span>
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">
                    {PUNISH_REASON_LABELS[mn.reasonCode] ?? mn.reasonCode}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      goNewCombo(
                        { opponentLabel: moveLabel(mn.nameJa, mn.code) },
                        { opponentMoveId: mn.moveId },
                      )
                    }
                    className="ml-auto rounded border border-gray-300 px-2 py-0.5 text-xs text-gray-600 hover:bg-gray-50"
                  >
                    {/* ★M48-03(#9): この導線だけ保存後に自動で採用される(CHANGE-090・非対称は保つ)。
                        ⇒ ツリーの「このコンボを新規登録する」と見分けられるよう語に出す。 */}
                    登録して採用
                  </button>
                </div>
                {/* 既登録の確定反撃(§4.5)。フレーム判定の結果ではないことが分かるよう見出しを置き、
                    成立ツリーの候補とは混ぜない。この相手技は始動技→コンボのツリーが出ないため、
                    ここに出さないと登録済みでも画面に現れない(DES-005 §5.20 既知の限界2)。 */}
                {mn.registeredCombos.length > 0 && (
                  <div className="mt-2 border-t border-gray-200 pt-2">
                    <h3 className="text-xs font-semibold text-gray-600">
                      登録済みの確定反撃
                    </h3>
                    <ul className="mt-1">
                      {mn.registeredCombos.map((rc) => (
                        <li
                          key={rc.comboId}
                          className="ml-2 flex flex-wrap items-center gap-2 border-l border-gray-100 pl-3 py-0.5 text-sm"
                        >
                          <button
                            type="button"
                            onClick={() => navigate(`/combos/${rc.comboId}`)}
                            className="text-blue-600 hover:underline"
                          >
                            コンボ #{rc.comboId}
                          </button>
                          <span className="text-xs text-gray-500">
                            始動{" "}
                            {moveLabel(rc.starterMoveNameJa, rc.starterMoveCode ?? "-")}
                            <PunishMovePresetAlias characterId={self} code={rc.starterMoveCode} />
                          </span>
                          {rc.damage != null && (
                            <span className="text-xs text-gray-500">
                              ダメージ {rc.damage}
                            </span>
                          )}
                          <span className="text-xs text-gray-400">
                            {rc.stepCount} ステップ
                          </span>
                          {rc.recipe != null && rc.recipe.length > 0 && (
                            <span className="w-full break-words text-xs text-gray-600">
                              {rc.recipe}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
