import { ChevronDown, ChevronRight, EyeOff, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";

import {
  MOVE_CATEGORY_DRIVE_IMPACT,
  PUNISH_VERDICT_ADOPTED,
  PUNISH_VERDICT_UNREACHABLE,
  punishLaneLabel,
} from "@/constants/punish";

import type { OpponentMoveNode, StarterNode } from "../types";
import PunishAttributionBadge from "./PunishAttributionBadge";
import { PunishComboRow } from "./PunishComboRow";
import { PunishMovePresetAlias } from "./PunishMovePresetAlias";
import { moveLabel, onActivateKey, starterKey, toggleClass } from "./punishTreeHelpers";
import type { PunishTreeView } from "./punishTreeView";

/**
 * 相手技の下の 1 行(自分の始動技)。見出し(開閉 ・採否 ・理由 ・今だけ隠す)と、
 * 開いたときの孫のコンボ ・「変換済み」の畳み ・新規登録のボタンを出す。
 */
export function PunishStarterRow({
  view,
  om,
  st,
}: {
  view: PunishTreeView;
  om: OpponentMoveNode;
  st: StarterNode;
}) {
  const { t } = useTranslation();
  const { expandedStarter, expandedMaterialized, setExpandedMaterialized, hiddenCombos } = view;
  const { goNewCombo } = view.actions;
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
  return (
    <li className="ml-6 border-l border-border pl-3 py-1">
      <PunishStarterHeader view={view} om={om} st={st} rowKey={key} expanded={expanded} />

      {expanded && (
        <ul className="mt-1">
          {activeCombos.map((combo) => (
            <PunishComboRow
              key={combo.comboId}
              view={view}
              om={om}
              combo={combo}
              materialized={false}
              driveImpactStarter={driveImpactStarter}
            />
          ))}
          {materializedCombos.length > 0 && (
            <li className="ml-6 border-l border-border pl-3 py-0.5">
              <button
                type="button"
                aria-expanded={materializedExpanded}
                onClick={toggleMaterialized}
                className="flex items-center gap-1 text-xs text-highlight hover:underline"
              >
                {materializedExpanded ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
                {t("punish.tree.materializedGroup", { n: materializedCombos.length })}
              </button>
              {materializedExpanded && (
                <ul className="mt-1">
                  {materializedCombos.map((combo) => (
                    <PunishComboRow
                      key={combo.comboId}
                      view={view}
                      om={om}
                      combo={combo}
                      materialized={true}
                      driveImpactStarter={driveImpactStarter}
                    />
                  ))}
                </ul>
              )}
            </li>
          )}
          {/* 孫 0 件でも常時表示(未登録ケースがまさに主目的・§4.5)。 */}
          <li className="ml-6 border-l border-border pl-3 py-0.5">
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
              className="flex items-center gap-1 text-sm text-info hover:underline"
            >
              <Plus className="h-3.5 w-3.5" />
              {t("punish.tree.registerNew")}
            </button>
          </li>
        </ul>
      )}
    </li>
  );
}

// 始動技の行の見出し。開閉のクリック領域と、その外に置く採否 ・理由 ・今だけ隠す。
function PunishStarterHeader({
  view,
  om,
  st,
  rowKey: key,
  expanded,
}: {
  view: PunishTreeView;
  om: OpponentMoveNode;
  st: StarterNode;
  rowKey: string;
  expanded: boolean;
}) {
  const { t } = useTranslation();
  const { self, starterNotes, setStarterNotes, toggleStarter, hideStarter } = view;
  const { toggleVerdict } = view.actions;
  // 注: 採否は現状 (自キャラ×相手技×始動技) 粒度でレーン非依存。同一始動技を別レーンで
  // 個別採否にする(lane 粒度)は本マイルストーンでは見送り(完了レポート参照)。
  return (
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
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        ) : (
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        )}
        {/* ★M24-07(SM-133): 帰属ラベル。上の階層(相手の技)と読み分けられるようにする。 */}
        <PunishAttributionBadge side="own" />
        <span className="font-medium">
          {moveLabel(st.nameJa, st.code)}
          <PunishMovePresetAlias characterId={self} code={st.code} />
        </span>
        <span className="rounded bg-info-subtle px-1.5 py-0.5 text-xs text-info-subtle-foreground">
          {punishLaneLabel(st.lane, t)}
        </span>
        {st.startup != null && (
          <span className="text-xs text-muted-foreground">
            {t("punish.tree.startup", { n: st.startup })}
          </span>
        )}
        {st.slack != null && (
          <span className="text-xs text-muted-foreground">
            {t("punish.tree.slack", { n: st.slack })}
          </span>
        )}
        {/* 展開前でも既存コンボ件数が分かるよう、行を増やさずインライン表示(1 件以上のみ)。 */}
        {st.combos.length > 0 && (
          <span className="rounded border border-highlight-border bg-highlight-subtle px-1.5 py-0.5 text-xs font-medium text-highlight">
            {t("punish.row.comboCount", { n: st.combos.length })}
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
        {t("punish.tree.verdictAdopt")}
      </button>
      <button
        type="button"
        aria-pressed={st.verdict === PUNISH_VERDICT_UNREACHABLE}
        onClick={() => toggleVerdict(om, st, key, PUNISH_VERDICT_UNREACHABLE)}
        className={toggleClass(st.verdict === PUNISH_VERDICT_UNREACHABLE, "gray")}
      >
        {/* ★M48-03(#20): 保存されることを語に出す(再クリックで解除。挙動は変えていない)。 */}
        {t("punish.tree.verdictReject")}
      </button>
      {/* 不採用の理由(任意)。空で送ると note はクリアされる。 */}
      <input
        type="text"
        aria-label={t("punish.tree.rejectNote")}
        placeholder={t("punish.tree.rejectNote")}
        value={starterNotes[key] ?? st.note ?? ""}
        onChange={(e) =>
          setStarterNotes((prev) => ({ ...prev, [key]: e.target.value }))
        }
        className="w-40 rounded border border-input px-1.5 py-0.5 text-xs"
      />
      {/* DB に残る pruning / curation と紛れないよう、アイコンだけでなく
          文字を添える(2026-07-26 開発者フィードバック 3)。
          ★M48-03(#20): 語を「今だけ隠す」とし、保存する「不採用として記録」と書き分けた
            (挙動は変えていない＝保存しない・画面更新で戻る)。 */}
      <button
        type="button"
        aria-label={t("punish.tree.hideStarter")}
        title={t("punish.tree.hideTitle")}
        onClick={() => hideStarter(key)}
        className="flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-xs text-muted-foreground hover:bg-muted/40"
      >
        <EyeOff className="h-3.5 w-3.5" />
        {t("punish.tree.hideNow")}
      </button>
    </div>
  );
}
