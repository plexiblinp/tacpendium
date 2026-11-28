import { ChevronDown, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { pruneErrorMessage } from "../materializeError";
import type { OpponentMoveNode, PunishTree as PunishTreeData } from "../types";
import PunishAttributionBadge from "./PunishAttributionBadge";
import { PunishMovePresetAlias } from "./PunishMovePresetAlias";
import { PunishStarterRow } from "./PunishStarterRow";
import { moveLabel, noteOrNull, onActivateKey, starterKey } from "./punishTreeHelpers";
import type { PunishTreeView } from "./punishTreeView";

/**
 * 反撃候補のセクション。今だけ隠したものの件数と再表示、相手技 → 始動技 → コンボの木を出す。
 */
export function PunishCandidatesSection({
  tree,
  view,
}: {
  tree: PunishTreeData;
  view: PunishTreeView;
}) {
  const { t } = useTranslation();
  const { hiddenCount, hiddenStarters, hiddenCombos, restoreAll } = view;
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold text-foreground">
        {t("punish.tree.candidates")}
      </h2>
      {/* 今だけ隠したものがある時だけ再表示コントロールを出す(永続 pruning とは別軸)。 */}
      {hiddenCount > 0 && (
        <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
          <span>
            {t("punish.tree.hiddenSummary", {
              starters: hiddenStarters.size,
              combos: hiddenCombos.size,
            })}
          </span>
          <button
            type="button"
            onClick={restoreAll}
            className="rounded border border-input px-2 py-0.5 text-muted-foreground hover:bg-muted/40"
          >
            {t("punish.tree.restoreAll")}
          </button>
        </div>
      )}
      {tree.nodes.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("punish.tree.noCandidates")}</p>
      ) : (
        <ul className="space-y-1">
          {tree.nodes.map((om) => (
            <PunishOpponentRow key={om.moveId} view={view} om={om} />
          ))}
        </ul>
      )}
    </section>
  );
}

// 反撃候補の 1 行(相手の技)。見出し(開閉 ・隠す理由 ・確定反撃のない技として隠す)と、開いたときの始動技。
function PunishOpponentRow({ view, om }: { view: PunishTreeView; om: OpponentMoveNode }) {
  const { t } = useTranslation();
  const { self, opp, expandedOpp, hiddenStarters, pruneNotes, setPruneNotes, toggleOpp } = view;
  const { addPruning } = view.actions;
  const expanded = expandedOpp.has(om.moveId);
  const visibleStarters = om.starters.filter(
    (st) => !hiddenStarters.has(starterKey(om.moveId, st)),
  );
  return (
    <li className="rounded border border-border p-2">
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
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          )}
          {/* ★★M24-07(SM-133): 帰属ラベル。相手の技と自分の始動技が同じ形で
              並んでおり、太さの差(font-semibold / font-medium)しか手掛かりが
              無かった。★ラベルを足すだけ。並び・階層は変えない。 */}
          <PunishAttributionBadge side="opponent" />
          <span className="font-semibold">
            {moveLabel(om.nameJa, om.code)}
            <PunishMovePresetAlias characterId={opp} code={om.code} />
          </span>
          <span className="text-xs text-muted-foreground">
            {t("punish.tree.advantage", { n: om.advantage })}
          </span>
        </div>
        {/* 隠す理由(任意)。 */}
        <input
          type="text"
          aria-label={t("punish.tree.pruneNote")}
          placeholder={t("punish.tree.pruneNote")}
          value={pruneNotes[om.moveId] ?? ""}
          onChange={(e) =>
            setPruneNotes((prev) => ({
              ...prev,
              [om.moveId]: e.target.value,
            }))
          }
          className="ml-auto w-40 rounded border border-input px-1.5 py-0.5 text-xs"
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
                  toast.success(t("punish.toast.pruned"), {
                    description: t("punish.toast.prunedDesc"),
                  }),
                // ★M55-01: 失敗を理由つきのトーストで出す(以前は黙っていた＝golden が凍結していた)。
                onError: (e) => toast.error(pruneErrorMessage(e, t)),
              },
            )
          }
          className="rounded border border-input px-2 py-0.5 text-xs text-muted-foreground hover:bg-muted/40"
        >
          {t("punish.tree.pruneButton")}
        </button>
      </div>
      {expanded && (
        <ul className="mt-1">
          {visibleStarters.map((st) => (
            <PunishStarterRow key={starterKey(om.moveId, st)} view={view} om={om} st={st} />
          ))}
        </ul>
      )}
    </li>
  );
}
