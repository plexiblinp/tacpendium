// コンボ詳細の見出しの数値の帯(M58-01 §4.1・案 D-2)。
//
// ★キャラ名 ・#ID ・本登録の印 ・始動技 ・数値(ダメージ〔大きく〕・有利フレーム ・開始時のドライブ ・SA)。
// ★★値が無いものは出さない(「-」も出さない)。
// ★★帯の中の語は短い語(comboDetail.band.*)。正典ラベル(CHANGE-066)は title に出す
//   (開発者の決定 §9.4-2「短い語＋title」)。短い語は設計卓が DES-005 に足す。
// ★`<header>` のまま(既存の E2E が `main header` を本登録の印で掴む＝m50-02)。

import { useTranslation } from "react-i18next";

import { useCharacterName } from "@/features/character/hooks/useCharacters";
import type { ComboDetail } from "../types";
import {
  BASIC_INFO_DETAIL_LABEL_KEYS,
  COMBO_BASIC_INFO_FIELD_ORDER,
  SUMMARY_BAND_FIELDS,
  SUMMARY_BAND_SHORT_LABEL_KEYS,
  type BasicInfoFieldId,
} from "../basicInfoFields";
import {
  formatDamage,
  formatDriveGauge,
  formatKnockdownAdvantage,
  formatSAGauge,
} from "../utils";

/** 帯の欄の並び(定数の順のまま)。 */
const BAND_FIELDS: readonly BasicInfoFieldId[] = COMBO_BASIC_INFO_FIELD_ORDER.filter((f) =>
  SUMMARY_BAND_FIELDS.has(f),
);

function bandValue(field: BasicInfoFieldId, combo: ComboDetail): string | null {
  switch (field) {
    case "damage":
      return combo.damage == null ? null : formatDamage(combo.damage);
    case "knockdownAdvantage":
      return combo.knockdownAdvantage == null
        ? null
        : formatKnockdownAdvantage(combo.knockdownAdvantage);
    case "driveAvailableAtStart":
      return combo.driveAvailableAtStart == null
        ? null
        : formatDriveGauge(combo.driveAvailableAtStart);
    case "saAvailableAtStart":
      return combo.saAvailableAtStart == null ? null : formatSAGauge(combo.saAvailableAtStart);
    default:
      return null;
  }
}

interface ComboDetailSummaryBandProps {
  combo: ComboDetail;
  /**
   * 始動技の名前(レシピと同じ表記。呼び手が detailRecipeSteps.starterMoveLabel で求める)。
   * ★undefined＝レシピの取得前(まだ出さない) ／ null＝取得したがレシピから引けない(詳細の名前へ落とす)。
   */
  starterLabel?: string | null;
}

export default function ComboDetailSummaryBand({ combo, starterLabel }: ComboDetailSummaryBandProps) {
  const { t } = useTranslation();
  // C-1: キャラ名が未取得(ロード中等)の場合のフォールバックは汎用文言を使う。
  const displayName = useCharacterName(combo.characterId) || t("common.unknown");
  // ★レシピの取得前(undefined)は出さない——落とし先の starterMoveNameJa は日本語の公式名であり、
  //   英語の画面で一瞬日本語が出てからプリセットの表記へ替わるため(M58-01 レビュー 低-1)。
  // ★取得したがレシピから引けない(null＝手数の不一致等)ときだけ、詳細の取得結果の名前へ落とす。
  const starter =
    starterLabel === undefined
      ? null
      : (starterLabel ?? combo.starterMoveNameJa ?? (combo.starterMoveCode || null));
  const values = BAND_FIELDS.map((field) => ({ field, value: bandValue(field, combo) })).filter(
    (v): v is { field: BasicInfoFieldId; value: string } => v.value !== null,
  );

  return (
    // ★2026-11-17(開発者の要望・追補 2): 数値をキャラ名の行へまとめ、縦を詰めた。
    //   ラベルは値の左に小さく並べる(上下に積まない)。
    // ★2026-11-17(開発者の要望・追補 5): 始動技を「印」と「ダメージ」の間へ移し、字を数値(有利 等)と同じ大きさにした。
    //   ⇒ 1 行だけ＝キャラ名 ・#ID ・印 ・始動技 ・数値 4 つ(狭い幅では折り返す)。旧＝始動技は 2 行目に小さく。
    <header className="rounded-lg border border-border bg-card px-4 py-3" data-testid="combo-detail-band">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <div className="text-lg font-bold">{displayName}</div>
        <div className="text-xs text-muted-foreground">
          {t("comboDetail.idLabel")}: #{combo.id}
        </div>
        {combo.isDraft ? (
          <span className="rounded bg-provisional-subtle px-2 py-0.5 text-xs text-provisional-subtle-foreground">
            {t("comboList.draftBadge")}
          </span>
        ) : (
          <span className="rounded bg-success-subtle px-2 py-0.5 text-xs text-success-subtle-foreground">
            {t("comboList.officialBadge")}
          </span>
        )}
        {(starter || values.length > 0) && (
          <dl className="flex flex-wrap items-baseline gap-x-5 gap-y-1 sm:ml-4">
            {starter && (
              <div className="flex items-baseline gap-1.5" data-testid="combo-detail-starter">
                <dt className="text-xs text-muted-foreground">{t("comboDetail.band.starter")}</dt>
                <dd className="text-lg font-semibold leading-none" data-i18n-data="recipe">
                  {starter}
                </dd>
              </div>
            )}
            {values.map(({ field, value }) => (
              <div
                key={field}
                className="flex items-baseline gap-1.5"
                title={t(BASIC_INFO_DETAIL_LABEL_KEYS[field])}
                data-testid={`combo-detail-band-${field}`}
              >
                <dt className="text-xs text-muted-foreground">
                  {t(SUMMARY_BAND_SHORT_LABEL_KEYS[field] ?? BASIC_INFO_DETAIL_LABEL_KEYS[field])}
                </dt>
                <dd
                  className={
                    field === "damage"
                      ? "text-2xl font-bold tabular-nums leading-none"
                      : "text-lg font-semibold tabular-nums leading-none"
                  }
                >
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </header>
  );
}
