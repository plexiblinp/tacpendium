import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { punishReasonLabel } from "@/constants/punish";

import type { ManualReviewNode, PunishTree as PunishTreeData } from "../types";
import { PUNISH_RETURN_LANE_MANUAL } from "../returnTarget";
import { JustRegisteredBadge } from "./JustRegisteredBadge";
import { PunishMovePresetAlias } from "./PunishMovePresetAlias";
import { moveLabel } from "./punishTreeHelpers";
import type { PunishTreeView } from "./punishTreeView";

/**
 * 自動判定できない相手技のセクション。相手技ごとに理由 ・「登録して採用」と、登録済みの確定反撃を出す。
 * 呼び手は相手技が 1 件以上あるときだけ描く。
 */
export function PunishManualSection({
  tree,
  view,
}: {
  tree: PunishTreeData;
  view: PunishTreeView;
}) {
  const { t } = useTranslation();
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold text-foreground">
        {t("punish.tree.manualHeading")}
      </h2>
      <ul className="space-y-1">
        {tree.manualReviewNodes.map((mn) => (
          <PunishManualRow key={mn.moveId} view={view} mn={mn} />
        ))}
      </ul>
    </section>
  );
}

// 自動判定できない相手技の 1 行。
function PunishManualRow({ view, mn }: { view: PunishTreeView; mn: ManualReviewNode }) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { self, opp, justRegisteredComboId, setJustRegisteredComboId } = view;
  const { goNewCombo } = view.actions;
  return (
    <li
      // ★M43-15: 戻ったときにフォーカスを探す範囲(同じコンボが複数の相手技に出うる)。
      data-punish-manual-for={mn.moveId}
      className="rounded border border-dashed border-input p-2"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span>
          {moveLabel(mn.nameJa, mn.code)}
          <PunishMovePresetAlias characterId={opp} code={mn.code} />
        </span>
        <span className="rounded bg-warning-subtle px-1.5 py-0.5 text-xs text-warning-subtle-foreground">
          {punishReasonLabel(mn.reasonCode, t)}
        </span>
        <button
          type="button"
          // ★M43-15: キャンセルで戻ったときのフォーカス先。
          data-punish-manual-register-for={mn.moveId}
          onClick={() =>
            goNewCombo(
              { opponentLabel: moveLabel(mn.nameJa, mn.code) },
              { opponentMoveId: mn.moveId },
              false,
              undefined,
              // ★M43-15: 戻ったときの的＝この手動確認ノード(開発者の決定＝§9.4-2 (a))。
              { opponentMoveId: mn.moveId, lane: PUNISH_RETURN_LANE_MANUAL },
            )
          }
          className="ml-auto rounded border border-input px-2 py-0.5 text-xs text-muted-foreground hover:bg-muted/40"
        >
          {/* ★M48-03(#9): この導線だけ保存後に自動で採用される(CHANGE-090・非対称は保つ)。
              ⇒ ツリーの「このコンボを新規登録する」と見分けられるよう語に出す。 */}
          {t("punish.tree.registerAndAdopt")}
        </button>
      </div>
      {/* 既登録の確定反撃(§4.5)。フレーム判定の結果ではないことが分かるよう見出しを置き、
          成立ツリーの候補とは混ぜない。この相手技は始動技→コンボのツリーが出ないため、
          ここに出さないと登録済みでも画面に現れない(DES-005 §5.20 既知の限界2)。 */}
      {mn.registeredCombos.length > 0 && (
        <div className="mt-2 border-t border-border pt-2">
          <h3 className="text-xs font-semibold text-muted-foreground">
            {t("punish.tree.registeredHeading")}
          </h3>
          <ul className="mt-1">
            {mn.registeredCombos.map((rc) => (
              <li
                key={rc.comboId}
                // ★M43-15: 保存して戻ったときにフォーカスを置く先(tabIndex=-1＝Tab 順には入れない)。
                data-punish-registered-combo-id={rc.comboId}
                tabIndex={-1}
                className="ml-2 flex flex-wrap items-center gap-2 border-l border-border pl-3 py-0.5 text-sm"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/combos/${rc.comboId}`)}
                  className="text-info hover:underline"
                >
                  {t("punish.row.comboNumber", { id: rc.comboId })}
                </button>
                {rc.comboId === justRegisteredComboId && (
                  <JustRegisteredBadge onDismiss={() => setJustRegisteredComboId(null)} />
                )}
                <span className="text-xs text-muted-foreground">
                  {t("punish.tree.starterPrefix")}{" "}
                  {moveLabel(rc.starterMoveNameJa, rc.starterMoveCode ?? "-")}
                  <PunishMovePresetAlias characterId={self} code={rc.starterMoveCode} />
                </span>
                {rc.damage != null && (
                  <span className="text-xs text-muted-foreground">
                    {t("punish.row.damage", { n: rc.damage })}
                  </span>
                )}
                <span className="text-xs text-muted-foreground">
                  {t("punish.row.steps", { n: rc.stepCount })}
                </span>
                {rc.recipe != null && rc.recipe.length > 0 && (
                  <span data-i18n-data="recipe" className="w-full break-words text-xs text-muted-foreground">
                    {rc.recipe}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}
