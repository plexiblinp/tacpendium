// コンボ詳細の左の段(M58-01・案 D-2)。
//
// ★★まとまりの順＝基本情報 → キャラ固有状態 → 起き攻め → タグ ・メモ → リンク ・メディア → 記録
//   (指示書 §4.2。専用の編集画面のタブの並びに揃える。レシピは右の段の頭)。
// ★★基本情報の欄の順は basicInfoFields.ts の定数が正本(編集画面のタブ 1 の順)。
//   帯に出す 4 欄はここには出さない(開発者の決定 2026-11-16)。
// ★★各まとまりの見出しの右に「直す」——専用の編集画面の、そのまとまりのタブを開く
//   (COMBO_DETAIL_GROUP_EDIT_TAB)。記録には置かない(直す欄が無い)。
// ★★スマホ(lg 未満)は見出しで畳む。初めから開くのは基本情報だけ(開発者の決定 §9.4-1)。
//   lg 以上は CSS で常に開き、開閉のボタンを出さない。★開いた状態は保存しない(新しいキーを作らない)。

import { useId, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { InfoMark } from "@/components/InfoMark";
import { TagBadgeList } from "@/features/tag/components/TagBadgeList";
import { useCharacters } from "@/features/character/hooks/useCharacters";
import { formatDateTime } from "@/lib/format-datetime";
import { cn } from "@/lib/utils";
import type { GameUpdateReturnState } from "@/features/game-update/return-to";
import type { ComboDetail } from "../types";
import {
  BASIC_INFO_DETAIL_LABEL_KEYS,
  DETAIL_BASIC_INFO_FIELDS,
  type BasicInfoFieldId,
} from "../basicInfoFields";
import { comboEditTabHref, type ComboEditorTab } from "../editorTabs";
import {
  HIT_TYPE_LABEL_KEYS,
  OPPONENT_SIZE_LABEL_KEYS,
  OPPONENT_STANCE_LABEL_KEYS,
  POSITION_LABEL_KEYS,
  STARTER_MEATY_LABEL_KEYS,
  driveDamageDirectionLabel,
  formatDriveDamage,
  formatDriveGauge,
  formatPositionMass,
  formatSAGauge,
  labelFor,
} from "../utils";
import {
  customStateValueText,
  parseCustomStateDefs,
  resolveCustomStatesForDisplay,
  toCustomStateLocale,
} from "../customStates";
import {
  GameUpdateValue,
  MediaList,
  OkiOptionList,
  OkiVerifiedBadge,
  hasMedia,
} from "./ComboDetailParts";

/** 左の段のまとまり。★並びはこの順。 */
export type ComboDetailGroupId =
  | "basic"
  | "customStates"
  | "oki"
  | "tagsMemo"
  | "links"
  | "record";

export const COMBO_DETAIL_GROUP_ORDER: readonly ComboDetailGroupId[] = [
  "basic",
  "customStates",
  "oki",
  "tagsMemo",
  "links",
  "record",
];

/**
 * まとまり → 「直す」で開く編集画面のタブ(M58-01 §4.4)。null は「直す」を置かない。
 * ★タグ ・メモは編集画面ではタブ 1(基本情報)の節「マイコンボ ・タグ ・メモ」に在る(CHANGE-240)。
 */
export const COMBO_DETAIL_GROUP_EDIT_TAB: Record<ComboDetailGroupId, ComboEditorTab | null> = {
  basic: "basic",
  customStates: "customStates",
  oki: "oki",
  tagsMemo: "basic",
  links: "links",
  record: null,
};

const GROUP_TITLE_KEYS: Record<ComboDetailGroupId, string> = {
  basic: "comboDetail.group.basic",
  customStates: "comboDetail.customStates.heading",
  oki: "comboDetail.oki.heading",
  tagsMemo: "comboDetail.group.tagsMemo",
  links: "comboDetail.group.links",
  record: "comboDetail.group.record",
};

/** スマホで初めから開くまとまり(§9.4-1＝基本情報だけ)。 */
const OPEN_ON_MOBILE: ReadonlySet<ComboDetailGroupId> = new Set(["basic"]);

interface DetailGroupProps {
  group: ComboDetailGroupId;
  comboId: number;
  editReturnState?: GameUpdateReturnState;
  /** 見出しの右(「直す」の左)に添えるもの(起き攻めの印など)。 */
  headingExtra?: ReactNode;
  children: ReactNode;
}

function DetailGroup({ group, comboId, editReturnState, headingExtra, children }: DetailGroupProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(OPEN_ON_MOBILE.has(group));
  const bodyId = useId();
  const title = t(GROUP_TITLE_KEYS[group]);
  const editTab = COMBO_DETAIL_GROUP_EDIT_TAB[group];
  return (
    <section
      className="rounded-lg border border-border bg-card p-4"
      data-testid={`combo-detail-group-${group}`}
      data-open={open ? "true" : "false"}
    >
      <div className="flex items-center gap-2">
        {/* ★開閉はスマホだけ。lg 以上はボタンを出さず、中身を常に出す。 */}
        <button
          type="button"
          className="-ml-1 rounded px-1 text-muted-foreground hover:bg-muted lg:hidden"
          aria-expanded={open}
          aria-controls={bodyId}
          aria-label={t(open ? "comboDetail.group.collapse" : "comboDetail.group.expand", { name: title })}
          onClick={() => setOpen((v) => !v)}
          data-testid={`combo-detail-group-toggle-${group}`}
        >
          {open ? "▾" : "▸"}
        </button>
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        {headingExtra}
        {editTab && (
          <Link
            to={comboEditTabHref(comboId, editTab)}
            state={editReturnState}
            className="ml-auto text-xs text-info hover:underline"
            data-testid={`combo-detail-edit-${group}`}
            aria-label={t("comboDetail.group.editAria", { name: title })}
          >
            {t("comboDetail.group.edit")}
          </Link>
        )}
      </div>
      <div id={bodyId} className={cn("mt-2", open ? "block" : "hidden", "lg:block")}>
        {children}
      </div>
    </section>
  );
}

/** 1 行 1 項目(左にラベル〔固定幅〕・その右に値〔左寄せ〕)。 */
/** 1 行 1 項目のラベルの列の幅(追補 4)。記録の前提バージョンの行も同じ幅にそろえる。 */
const ROW_LABEL_COLUMNS = "grid-cols-[8rem_minmax(0,1fr)]";

function Row({
  field,
  label,
  children,
}: {
  field: string;
  label: ReactNode;
  children: ReactNode;
}) {
  return (
    // ★2026-11-17(開発者の要望・追補 4): ラベルと値の間を詰める。両端揃えをやめ、ラベルを固定幅の列
    //   (ROW_LABEL_COLUMNS)にして値を左寄せにした。長いラベル(キャラ固有状態の「…：始動時に必要な最低の
    //   ストック数」等)は列の中で折り返す。
    <div className={`grid ${ROW_LABEL_COLUMNS} items-baseline gap-x-2 py-1`} data-field={field}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm">{children}</dd>
    </div>
  );
}

function BasicInfoValue({ field, combo }: { field: BasicInfoFieldId; combo: ComboDetail }) {
  const { t } = useTranslation();
  switch (field) {
    case "position":
      return (
        <>
          {labelFor(POSITION_LABEL_KEYS, combo.position, t)}
          {/* ★M37-01: マス数とパーセントを後置する。★未入力なら何も足さない。 */}
          {combo.startPositionMass != null && (
            <span
              className="ml-1 text-xs text-muted-foreground not-italic"
              data-testid="combo-detail-start-position-mass"
            >
              {formatPositionMass(combo.startPositionMass, t)}
            </span>
          )}
        </>
      );
    case "opponentStance":
      return <>{labelFor(OPPONENT_STANCE_LABEL_KEYS, combo.opponentStance, t)}</>;
    case "hitType":
      return <>{labelFor(HIT_TYPE_LABEL_KEYS, combo.hitType, t)}</>;
    case "starterMeaty":
      // ★列は NOT NULL であり「不問」が無いため、常に はい / いいえ のどちらかが出る(M37-07)。
      return (
        <span data-testid="combo-detail-starter-meaty">
          {labelFor(STARTER_MEATY_LABEL_KEYS, combo.starterMeaty ? "yes" : "no", t)}
        </span>
      );
    case "opponentSize":
      return <>{labelFor(OPPONENT_SIZE_LABEL_KEYS, combo.opponentSize, t)}</>;
    case "carryDistance":
      // ★★M37-01: 運び量は重複判定のキーではなく計測値である(区分は出さない＝不変条件 2)。
      // ★★M58-01: 置き場は編集画面のタブ 1 の順に従い「相手の大きさ」の次(状況の欄と同じまとまり)。
      //   ⇒ M37-01(D-731)の「状況ブロックには置かない(キーの一部と読まれる)」と食い違う。
      //   設計伝達レポート §1 ・§6 で設計卓へ回した(ゴミ箱の詳細は今のまま「メタデータ」の側)。
      return (
        <span className="tabular-nums" data-testid="combo-detail-carry-distance-mass">
          {formatPositionMass(combo.carryDistanceMass, t)}
        </span>
      );
    case "driveDamage": {
      // ★★M27-03(SD-009): 符号がどちらを表すかを画面から読めるようにする。★0 と未入力には語を付けない。
      const direction = driveDamageDirectionLabel(combo.driveDamage, t);
      return (
        <span className="tabular-nums">
          {formatDriveDamage(combo.driveDamage)}
          {direction && (
            <span className="ml-1 text-xs text-muted-foreground not-italic">{direction}</span>
          )}
        </span>
      );
    }
    case "saGaugeConsumed":
      return <span className="tabular-nums">{formatSAGauge(combo.saGaugeConsumed)}</span>;
    case "driveGaugeConsumed":
      return <span className="tabular-nums">{formatDriveGauge(combo.driveGaugeConsumed)}</span>;
    default:
      // 帯に出す 4 欄はここへ来ない(DETAIL_BASIC_INFO_FIELDS が除いている)。
      return null;
  }
}

interface ComboDetailInfoColumnProps {
  combo: ComboDetail;
  /** ★M48-03 #7: 編集のリンクへ引き継ぐ戻り先(上の「編集」と同じもの)。 */
  editReturnState?: GameUpdateReturnState;
}

export default function ComboDetailInfoColumn({ combo, editReturnState }: ComboDetailInfoColumnProps) {
  const { t, i18n } = useTranslation();
  const { data: characters } = useCharacters();
  // キャラ固有状態(M11-01・M16-07)。名前は画面の言語。
  const resolvedCustomStates = resolveCustomStatesForDisplay(
    combo.situation,
    parseCustomStateDefs(characters?.find((c) => c.id === combo.characterId)?.customStates),
    toCustomStateLocale(i18n.language),
  );
  const groupProps = { comboId: combo.id, editReturnState };

  return (
    // ★★2026-11-17(開発者の要望・追補 3): PC(lg 以上)は左の段の中を 2 列にする(縦のスクロールを減らす)。
    //   1 列目＝基本情報 ・キャラ固有状態 ／ 2 列目＝起き攻め ・タグ ・メモ ・リンク ・メディア ・記録。
    //   ★DOM の順はまとまりの順のまま(COMBO_DETAIL_GROUP_ORDER)。⇒ スマホ(1 列)の順は変わらない。
    <div
      className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-4 lg:space-y-0"
      data-testid="combo-detail-info-column"
    >
      <div className="min-w-0 space-y-4" data-testid="combo-detail-info-column-1">
        <DetailGroup group="basic" {...groupProps}>
          <dl className="divide-y divide-border" data-testid="combo-detail-basic-info">
            {DETAIL_BASIC_INFO_FIELDS.map((field) => (
              <Row
                key={field}
                field={field}
                label={
                  field === "driveDamage" ? (
                    <>
                      {t(BASIC_INFO_DETAIL_LABEL_KEYS[field])}
                      <InfoMark
                        topic="drive-damage"
                        text={t("help.driveDamage")}
                        ariaLabel={t("comboDetail.metadata.driveDamage")}
                        className="ml-1 align-middle"
                      />
                    </>
                  ) : (
                    t(BASIC_INFO_DETAIL_LABEL_KEYS[field])
                  )
                }
              >
                <BasicInfoValue field={field} combo={combo} />
              </Row>
            ))}
          </dl>
        </DetailGroup>

        {/* ★状態を持たないキャラ ・コンボでは出さない(DES-005 §5.6 項目 5)。 */}
        {resolvedCustomStates.length > 0 && (
          <DetailGroup group="customStates" {...groupProps}>
            <dl className="divide-y divide-border">
              {resolvedCustomStates.map((s) => (
                <Row key={`${s.code}-${s.kind}`} field={`customState-${s.code}-${s.kind}`} label={s.label}>
                  {typeof s.value === "number"
                    ? customStateValueText(s)
                    : t("comboDetail.customStates.on")}
                </Row>
              ))}
            </dl>
          </DetailGroup>
        )}
      </div>

      <div className="min-w-0 space-y-4" data-testid="combo-detail-info-column-2">
        <DetailGroup group="oki" {...groupProps} headingExtra={<OkiVerifiedBadge combo={combo} />}>
          <OkiOptionList combo={combo} listClassName="space-y-1 text-sm" />
        </DetailGroup>

        <DetailGroup group="tagsMemo" {...groupProps}>
          <div className="space-y-3">
            {combo.tags.length > 0 && (
              <div>
                <h3 className="mb-1 text-xs text-muted-foreground">
                  {t("comboDetail.metadata.tagsHeading")}
                </h3>
                <TagBadgeList tags={combo.tags} size="md" />
              </div>
            )}
            <div>
              <h3 className="mb-1 text-xs text-muted-foreground">{t("comboDetail.metadata.memo")}</h3>
              {combo.memo ? (
                <p className="text-sm whitespace-pre-wrap break-words" data-testid="combo-detail-memo">
                  {combo.memo}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">{t("comboDetail.metadata.noMemo")}</p>
              )}
            </div>
          </div>
        </DetailGroup>

        {/* M17-01: 値がある項目のみ表示。3 つとも空ならまとまりごと出さない。 */}
        {hasMedia(combo) && (
          <DetailGroup group="links" {...groupProps}>
            <MediaList combo={combo} />
          </DetailGroup>
        )}

        <DetailGroup group="record" {...groupProps}>
          <dl className="divide-y divide-border">
            {/* ★<dd> は 1〜3 個(印 ・影響する技 ・「問題なし」)。2 列目へ縦に積む。 */}
            <div
              className={`grid ${ROW_LABEL_COLUMNS} items-baseline gap-x-2 py-1 [&>dd]:col-start-2`}
              data-field="baselineVersion"
            >
              <dt className="text-xs text-muted-foreground">{t("gameUpdate.detailLabel")}</dt>
              <GameUpdateValue combo={combo} ddClassName="tabular-nums text-sm" />
            </div>
            <Row field="createdAt" label={t("comboDetail.metadata.createdAt")}>
              <span className="tabular-nums text-muted-foreground" data-testid="combo-detail-created-at">
                {formatDateTime(combo.createdAt, i18n.language)}
              </span>
            </Row>
            <Row field="updatedAt" label={t("comboDetail.metadata.updatedAt")}>
              <span className="tabular-nums text-muted-foreground" data-testid="combo-detail-updated-at">
                {formatDateTime(combo.updatedAt, i18n.language)}
              </span>
            </Row>
          </dl>
        </DetailGroup>
      </div>
    </div>
  );
}
