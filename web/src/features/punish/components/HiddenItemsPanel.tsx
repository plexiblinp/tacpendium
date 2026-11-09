import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { useCharacters } from "@/features/character/hooks/useCharacters";
import { apiErrorReason } from "@/lib/api-error-message";
import { characterDisplayName } from "@/lib/character-sort";

import { useRemoveCuration, useRemovePruning } from "../api";
import type { PunishList as PunishListData } from "../types";
import PunishAttributionBadge from "./PunishAttributionBadge";
import { PunishMovePresetAlias } from "./PunishMovePresetAlias";

function moveLabel(nameJa: string | undefined, code: string): string {
  return nameJa && nameJa.length > 0 ? nameJa : code;
}

// HiddenItemsPanel は「隠したもの管理」タブ。
//
// pruning と curation は粒度が違う(自キャラ × 相手技 / コンボ × 相手技)ため、
// セクションを分けて粒度を文言で明示する。同じ「隠す」でも意味が違うことを誤解させない。
// 解除すると探す画面／マイリストに再び現れる(片道操作を残さない)。
export function HiddenItemsPanel({
  list,
  selfCharacterId,
}: {
  list: PunishListData;
  selfCharacterId: number;
}) {
  const { t, i18n } = useTranslation();
  const { data: characters } = useCharacters();
  const removePruning = useRemovePruning();
  const removeCuration = useRemoveCuration();
  // キャラ名は画面の言語で(M51-02b)。キャラ一覧が無い ・見つからないときはサーバが返した日本語名。
  const characterName = (id: number, nameJa: string) => {
    const c = characters?.find((ch) => ch.id === id);
    return c ? characterDisplayName(c, i18n.language) : nameJa;
  };

  return (
    <div className="space-y-6">
      <section>
        <h2 className="text-sm font-semibold text-foreground">{t("punish.hidden.pruningHeading")}</h2>
        <p className="mb-2 text-xs text-muted-foreground">
          {t("punish.hidden.pruningDesc")}
        </p>
        {list.hiddenPrunings.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("punish.hidden.pruningEmpty")}</p>
        ) : (
          <ul className="space-y-1">
            {list.hiddenPrunings.map((p) => (
              <li
                key={p.opponentMoveId}
                className="flex flex-wrap items-center gap-2 rounded border border-border p-2 text-sm"
              >
                <span className="font-medium">
                  {moveLabel(p.nameJa, p.code)}
                  <PunishMovePresetAlias characterId={p.opponentCharacterId} code={p.code} />
                </span>
                <span className="text-xs text-muted-foreground">
                  {characterName(p.opponentCharacterId, p.opponentCharacterNameJa)}
                </span>
                {p.note != null && p.note.length > 0 && (
                  <span className="text-xs text-muted-foreground">
                    {t("punish.hidden.reason", { note: p.note })}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() =>
                    removePruning.mutate(
                      { selfCharacterId, opponentMoveId: p.opponentMoveId },
                      {
                        onSuccess: () => toast.success(t("punish.toast.restored")),
                        // 失敗を黙って握らない(解除できたように見えて隠れたままになるのを防ぐ)。
                        onError: (e) =>
                          toast.error(t("punish.toast.removeFailed", { reason: apiErrorReason(e, t) })),
                      },
                    )
                  }
                  className="ml-auto rounded border border-input px-2 py-0.5 text-xs text-muted-foreground hover:bg-muted/40"
                >
                  {t("punish.hidden.restore")}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-sm font-semibold text-foreground">{t("punish.hidden.curationHeading")}</h2>
        <p className="mb-2 text-xs text-muted-foreground">
          {t("punish.hidden.curationDesc")}
        </p>
        {list.hiddenCurations.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("punish.hidden.curationEmpty")}</p>
        ) : (
          <ul className="space-y-1">
            {list.hiddenCurations.map((c) => (
              <li
                key={`${c.comboId}:${c.opponentMoveId}`}
                className="flex flex-wrap items-center gap-2 rounded border border-border p-2 text-sm"
              >
                {/* ★M24-07(SM-133): 帰属ラベル。1 行に相手の技と自分の始動技が並ぶ。 */}
                <PunishAttributionBadge side="opponent" />
                <span className="font-medium">
                  {moveLabel(c.nameJa, c.code)}
                  <PunishMovePresetAlias characterId={c.opponentCharacterId} code={c.code} />
                </span>
                <span className="text-xs text-muted-foreground">
                  {characterName(c.opponentCharacterId, c.opponentCharacterNameJa)}
                </span>
                <span className="text-xs text-muted-foreground">
                  {t("punish.row.comboNumber", { id: c.comboId })}
                </span>
                <PunishAttributionBadge side="own" />
                <span className="text-xs text-muted-foreground">
                  {moveLabel(c.starterMoveNameJa, c.starterMoveCode ?? "-")}
                  <PunishMovePresetAlias characterId={selfCharacterId} code={c.starterMoveCode} />
                </span>
                {c.note != null && c.note.length > 0 && (
                  <span className="text-xs text-muted-foreground">
                    {t("punish.hidden.reason", { note: c.note })}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() =>
                    removeCuration.mutate(
                      { comboId: c.comboId, opponentMoveId: c.opponentMoveId },
                      {
                        onSuccess: () => toast.success(t("punish.toast.restored")),
                        onError: (e) =>
                          toast.error(t("punish.toast.removeFailed", { reason: apiErrorReason(e, t) })),
                      },
                    )
                  }
                  className="ml-auto rounded border border-input px-2 py-0.5 text-xs text-muted-foreground hover:bg-muted/40"
                >
                  {t("punish.hidden.restore")}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
