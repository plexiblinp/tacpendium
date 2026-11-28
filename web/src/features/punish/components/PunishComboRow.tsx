import { useNavigate } from "react-router-dom";
import { EyeOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import {
  materializeButtonLabel,
  materializeButtonTitle,
  PUNISH_COUNTER_HIT_TYPES,
  punishAdoptButton,
  punishAdoptedOtherLabel,
} from "@/constants/punish";

import type { OpponentMoveNode, StarterNode } from "../types";
import { adoptErrorMessage, unadoptErrorMessage } from "../materializeError";
import { JustRegisteredBadge } from "./JustRegisteredBadge";
import { toggleClass } from "./punishTreeHelpers";
import type { PunishTreeView } from "./punishTreeView";

/**
 * 始動技の下の 1 行(孫のコンボ)。番号 ・ダメージ ・レシピと、採用 ・変換 ・今だけ隠すのボタンを出す。
 * materialized は「変換済み」の畳みの中の行か。
 */
export function PunishComboRow({
  view,
  om,
  combo,
  materialized,
  driveImpactStarter,
}: {
  view: PunishTreeView;
  om: OpponentMoveNode;
  combo: StarterNode["combos"][number];
  materialized: boolean;
  driveImpactStarter: boolean;
}) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { guardType, justRegisteredComboId, setJustRegisteredComboId, hideCombo } = view;
  const { addPunish, removePunish, materialize, doMaterialize } = view.actions;
  // ★M43-10: 採用できるのはタブと一致するパニッシュカウンター版だけ(§4.1)。
  //   ボタンの種類は punishAdoptButton(@/constants/punish)が決める。
  const adoptButton = punishAdoptButton(combo.hitType, guardType, combo.adopted);
  return (
    <li
      // ★M43-14: 戻ったときにフォーカスを置く先(tabIndex=-1＝Tab 順には入れない)。
      data-punish-combo-id={combo.comboId}
      tabIndex={-1}
      className="ml-6 flex flex-wrap items-center gap-2 border-l border-border pl-3 py-0.5 text-sm"
    >
      <button
        type="button"
        onClick={() => navigate(`/combos/${combo.comboId}`)}
        className="text-info hover:underline"
      >
        {t("punish.row.comboNumber", { id: combo.comboId })}
      </button>
      {combo.comboId === justRegisteredComboId && (
        <JustRegisteredBadge onDismiss={() => setJustRegisteredComboId(null)} />
      )}
      {combo.damage != null && (
        <span className="text-xs text-muted-foreground">
          {t("punish.row.damage", { n: combo.damage })}
        </span>
      )}
      <span className="text-xs text-muted-foreground">
        {t("punish.row.steps", { n: combo.stepCount })}
      </span>
      {combo.recipe != null && combo.recipe.length > 0 && (
        // ★レシピの文字列はサーバが技の表記から組んだデータ(訳さない)。英語の画面の見張り E2E が名指しで除く(M51-02b)。
        <span data-i18n-data="recipe" className="w-full break-words text-xs text-muted-foreground">
          {combo.recipe}
        </span>
      )}
      {materialized && (
        <span className="rounded bg-highlight-subtle px-1.5 py-0.5 text-xs text-highlight">
          {t("punish.tree.pcCreated")}
        </span>
      )}
      {adoptButton !== "none" && (
        <button
          type="button"
          aria-pressed={combo.adopted}
          onClick={() =>
            combo.adopted
              ? removePunish.mutate(
                  { comboId: combo.comboId, opponentMoveId: om.moveId },
                  // ★M55-01: 採用の解除の失敗も理由つきのトーストで出す(以前は黙っていた)。
                  { onError: (e) => toast.error(unadoptErrorMessage(e, t)) },
                )
              : addPunish.mutate(
                  { comboId: combo.comboId, opponentMoveId: om.moveId },
                  {
                    onSuccess: () => toast.success(t("punish.toast.adopted")),
                    // ★M43-10: サーバの拒否(VAL-C17)の理由を捨てない。
                    onError: (e) => toast.error(adoptErrorMessage(e, t)),
                  },
                )
          }
          className={toggleClass(combo.adopted, "green")}
        >
          {adoptButton === "adopt"
            ? t("punish.tree.adopt")
            : adoptButton === "adopted"
              ? t("punish.tree.adopted")
              : punishAdoptedOtherLabel(combo.hitType, t)}
        </button>
      )}
      {!materialized &&
        !PUNISH_COUNTER_HIT_TYPES.has(combo.hitType ?? "") && (
          <button
            type="button"
            onClick={() => doMaterialize(combo.comboId, om.moveId)}
            disabled={materialize.isPending}
            title={materializeButtonTitle(guardType, t, driveImpactStarter)}
            className="rounded border border-highlight-border px-2 py-0.5 text-xs text-highlight hover:bg-highlight-subtle disabled:opacity-50"
          >
            {materializeButtonLabel(guardType, t)}
          </button>
        )}
      <button
        type="button"
        aria-label={t("punish.tree.hideCombo")}
        title={t("punish.tree.hideTitle")}
        onClick={() => hideCombo(combo.comboId)}
        className="flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-xs text-muted-foreground hover:bg-muted/40"
      >
        <EyeOff className="h-3.5 w-3.5" />
        {t("punish.tree.hideNow")}
      </button>
    </li>
  );
}
