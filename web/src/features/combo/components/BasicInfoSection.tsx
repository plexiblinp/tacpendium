import { useTranslation } from "react-i18next";

import { InfoMark } from "@/components/InfoMark";
import { Input } from "@/components/ui/input";
import { STARTER_MEATY_LABEL_KEY } from "@/constants/combo-list";
import { representativeMassOf } from "@/constants/position";
import {
  FIELD_REQUIREMENT_LEGEND_KEY,
  type FieldRequirement,
} from "@/constants/field-requirement";

import { Field } from "./BasicFieldsField";
import { CollapsibleFieldset } from "./CollapsibleFieldset";
import { MassPercentInput } from "./MassPercentInput";
import { OptionButtonGroup } from "./OptionButtonGroup";
import {
  BASIC_SECTION_START_STATE_NOTE_KEY,
  CARRY_INPUT_MODE_OPTIONS,
  FLAG_NO,
  FLAG_YES,
  POSITION_INPUT_MODE_OPTIONS,
  STARTER_MEATY_OPTIONS,
  withUnspecifiedFirst,
  type MassInputMode,
  type PositionInputMode,
} from "../basicFieldsOptions";
import type { BasicFieldsValue, SetBasicField } from "../basicFieldsValue";
import type { StartPositionInput } from "../hooks/useStartPositionInput";
import { useUnreadableNumberField } from "../unreadableNumber";
import {
  gaugeFieldLabel,
  stanceOptionsFor,
  HIT_TYPE_FULL_ROW_VALUES,
  hitTypeOptionsFor,
  OPPONENT_SIZE_OPTIONS,
  POSITION_OPTIONS,
  translateOptions,
  UNSPECIFIED_LABEL_KEY,
} from "../labels";
import {
  NO_SPINNER,
  blockNonNumericKeys,
  clampNumericString,
} from "../numericInput";
import { formatPositionMass } from "../utils";

// ★★M37-01: NO_SPINNER の定義は、分割の前の ComboEditorBasicFields.tsx から ../numericInput へ
//   移した(MassPercentInput と共有するため。MassPercentInput が ComboEditorBasicFields.tsx から
//   import すると循環参照になる)。★中身は 1 文字も変えていない。
//   ★あわせて適用欄が 9 → 13 になった(始動位置マス数/％・運び量マス数/％)。★その 13 欄は
//     分割の後は本ファイル ・CustomStatesSection.tsx ・MassPercentInput.tsx に分かれている。

type GroupProps = { value: BasicFieldsValue; set: SetBasicField };

/** ★M65-01(VAL-C27): MassPercentInput を包む枠を、読めない中身があるときだけ誤りの色にする。 */
const UNREADABLE_WRAP_CLASS = "rounded-md ring-2 ring-destructive";

interface BasicInfoSectionProps extends GroupProps {
  requirementFor: (field: string) => FieldRequirement;
  startPosition: StartPositionInput;
  hitTypeLockedReason?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * ★★M56-05(決定 A): `inline` ＝コンボ一覧のその場の編集。結果と開始残量の 4 欄 ・始動位置 ・ヒット種別だけを、
   *   節の枠(折りたたみ ・見出し ・注記)なしで描く。省略時は `full`(今の形。専用画面)。
   */
  variant?: "full" | "inline";
}

/** 基本情報の節(結果と開始残量 ・始動位置 ・状況 ・運び量 ・ゲージ)。値は親が持つ。 */
export function BasicInfoSection({
  value,
  set,
  requirementFor,
  startPosition,
  hitTypeLockedReason,
  open,
  onOpenChange,
  variant = "full",
}: BasicInfoSectionProps) {
  const { t } = useTranslation();
  if (variant === "inline") {
    // ★M56-05: 順送りの節の目印(data-seq-section)は残す。節の開閉は持たない(枠が無い)。
    return (
      <div data-seq-section="basic" data-testid="combo-editor-basic-section">
        <div className="space-y-0.5">
          <div className="grid grid-cols-2 items-end sm:grid-cols-4">
            <BasicResultAndStartGaugeFields
              value={value}
              set={set}
              requirementFor={requirementFor}
              stacked
            />
          </div>
          {/* ★★M56-06(決定 A ・B ・§4.1): 区分の 2 つはプルダウンにして 1 行に並べる(スマホ幅は 2 行)。
              ★入力方式の切り替えは出さない(マス ・％の入力は専用画面で直す)。 */}
          <div className="grid grid-cols-1 sm:grid-cols-2">
            <InlineStartPositionSelect value={value} startPosition={startPosition} />
            <InlineHitTypeSelect
              value={value}
              set={set}
              hitTypeLockedReason={hitTypeLockedReason}
            />
          </div>
        </div>
      </div>
    );
  }
  return (
    <div data-seq-section="basic">
    <CollapsibleFieldset
      legend={t("comboEditor.section.basic")}
      contentClassName="space-y-3"
      data-testid="combo-editor-basic-section"
      open={open}
      onOpenChange={onOpenChange}
      // ★★M27-02b: 節の注記を 2 つ、既存の summary 機構で出す。
      //   ★新しい仕組みを作らない——起き攻め節が既に同じ形で「複数選択可」を
      //     出している(OkiSection)。同じ役割には同じ機構を使う。
      summary={
        <span className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
          {/* ★★P4M-024: 基本情報が始動時の状態であることを画面に出す。
              逐語＝「基本情報が始動時の状態を表す事を画面に表示」。

              ★★語は「コンボ開始時」を使う。**逐語の「始動時」ではない。**
                画面の既存語がこちらだからである——始動ゲージ 2 欄の正典ラベルが
                `gaugeFieldLabel("start", ...)` ＝「コンボ開始時の◯◯ゲージ残量」
                (DES-005)。⇒ 本サブで語を作らない(用語統一は M29 の手番・指示書 §2.4-3)。 */}
          <span data-testid="combo-editor-basic-start-state-note">
            {t(BASIC_SECTION_START_STATE_NOTE_KEY)}
          </span>
          {/* ★★P4M-010: 「印の無い欄は任意」の凡例。必須の欄にだけ印を付ける規則を
              ここで 1 回だけ示す。★仮登録では必須の欄が無いので出さない。 */}
          {value.isDraft ? null : (
            <span data-testid="combo-editor-requirement-legend">
              {t(FIELD_REQUIREMENT_LEGEND_KEY)}
            </span>
          )}
        </span>
      }
    >
      {/* ★★M24-12: 2 カラムグリッド(grid-cols-2)をやめ、1 カラム縦積みにした。
          各項目は Field が「ラベル左・入力右」の横長の行として描く。
          ★縦は伸びる。それは想定内であり(M15-05 の「縦圧縮は 2 カラムで担保」は
            本サブで前提が変わった)、そのぶん折りたたみの役割が増える。 */}
      <div className="space-y-0.5">
          <BasicResultAndStartGaugeFields
            value={value}
            set={set}
            requirementFor={requirementFor}
          />

          {/* ★★M38-01(射程 2): ここから下も**任意の欄**である(印が出ない)。
              ★★★追補2 で必須は先頭 2 欄(ダメージ / 有利フレーム)だけになった。
                ⇒ 「上にあるものが必須」という手掛かりは**成立しない**。
                  手掛かりは節の凡例「この節では、印の無い欄は任意です。」だけが担う
                  (開発者裁定＝欄の位置は動かさない)。 */}
          <BasicStartPositionField value={value} startPosition={startPosition} />

          <BasicSituationFields
            value={value}
            set={set}
            hitTypeLockedReason={hitTypeLockedReason}
          />

          <BasicCarryDistanceField
            value={value}
            set={set}
            startPosition={startPosition}
          />

          <BasicDriveDamageAndConsumedFields
            value={value}
            set={set}
            requirementFor={requirementFor}
          />
      </div>
    </CollapsibleFieldset>
    </div>
  );
}

/** 結果 2 欄(ダメージ ・有利フレーム)と開始残量 2 欄。 */
function BasicResultAndStartGaugeFields({
  value,
  set,
  requirementFor,
  stacked,
}: GroupProps & {
  requirementFor: (field: string) => FieldRequirement;
  /** ★M56-05: ラベルを入力の上に置く(その場の編集で 4 欄を 1 行に並べる)。 */
  stacked?: boolean;
}) {
  const { t } = useTranslation();
  // ★M65-01(VAL-C27): 数として読めない中身を拾う(unreadableNumber.tsx)。
  const damageU = useUnreadableNumberField("damage", value.damage);
  const kdU = useUnreadableNumberField("knockdownAdvantage", value.knockdownAdvantage);
  const driveStartU = useUnreadableNumberField("driveAvailableAtStart", value.driveAvailableAtStart);
  const saStartU = useUnreadableNumberField("saAvailableAtStart", value.saAvailableAtStart);
  return (
    <>
      {/* キャラクター選択は ComboEditorCharacterField(画面上部)に移設(M10-01)。
          characterId は BasicFieldsValue に保持され、上部の選択で更新される。 */}
      {/* ★★★M38-01(射程 2): **数値 4 欄をここへまとめた。**
          ⇒ 開発者の要望は「必須項目を基本情報の上の方へまとめる」であり、
            上に在ることが「必須である」の手掛かりになる。
          ★並びは ダメージ → 有利フレーム → 開始ドライブ → 開始SA。
            結果 2 欄(ダメージ・有利フレーム)を先、コンボ開始時の前提 2 欄を後ろに
            置き、種類ごとに固めてある。★drive → sa の順は消費 2 欄と揃えた。
          ★★★【追補2・2026-09-18】**必須は先頭 2 欄だけになった**(開始残量 2 欄が
            任意へ)。★開発者裁定＝「位置は維持する」。⇒ 並びは 1 つも動かしていない。
            ★★★**その結果「上にあるものが必須」という手掛かりは成立しない。**
              ⇒ 以下は失効した条件:「必須でないものを 1 つもこの塊へ混ぜないこと」
                (指示書 §2.3-3)。手掛かりは節の凡例だけが担う。
          ★★★下の任意欄の**相対順は 1 つも変えていない**。⇒ 状況 4 軸と
            持続当ての塊(重複判定キーの並び・M37-07)も、数字キーの割当も不変である。
            ★追補2 で運び量を相手の大きさの直下へ移し、始動技の表示を消したが、
              どちらも状況の塊より後ろであり、上記はいずれも動いていない。 */}
      <Field
        fieldKey="damage"
        stacked={stacked}
        label={t("comboEditor.field.damage")}
        requirement={requirementFor("damage")}
        topic="damage"
        error={damageU.error}
      >
        <Input
          type="number"
          className={`max-w-[11rem] ${NO_SPINNER}${damageU.invalid ? " border-destructive" : ""}`}
          min={0}
          data-testid="combo-editor-damage"
          aria-invalid={damageU.invalid || undefined}
          value={value.damage}
          onInput={damageU.onInput}
          onChange={(e) => set("damage", e.target.value)}
          onKeyDown={blockNonNumericKeys(false)}
        />
      </Field>

      <Field
        fieldKey="knockdownAdvantage"
        stacked={stacked}
        label={t("comboEditor.field.knockdownAdvantage")}
        requirement={requirementFor("knockdownAdvantage")}
        topic="knockdownAdvantage"
        error={kdU.error}
      >
        <Input
          type="number"
          className={`w-24 ${NO_SPINNER}${kdU.invalid ? " border-destructive" : ""}`}
          data-testid="combo-editor-knockdown-advantage"
          aria-invalid={kdU.invalid || undefined}
          value={value.knockdownAdvantage}
          onInput={kdU.onInput}
          onChange={(e) => set("knockdownAdvantage", e.target.value)}
          onKeyDown={blockNonNumericKeys(true)}
        />
      </Field>

      {/* M16-01: drive_available_at_start は 0〜6・0.5 刻み(sequence 側と粒度統一)。 */}
      {/* M16-06(A-3): ラベルを始動残量の正典へ統一。F-1(a): 消費欄と対称に UI クランプ(0〜6)。 */}
      {/* ★★★M38-01 追補2(2026-09-18): 本欄は**任意**である。**空欄＝「不問」**であり、
          placeholder に薄く「不問」と出る。⇒ 必須の印も、不問のトグルも持たない。
          ★追補1 までは VAL-C15 の必須欄であり、Space で切り替える「不問」トグルを
            持っていたが、**開発者裁定で必須ごと外れた**(空欄と NULL が見分けにくいため)。 */}
      <Field
        fieldKey="driveAvailableAtStart"
        stacked={stacked}
        label={gaugeFieldLabel("start", "drive", t)}
        error={driveStartU.error}
      >
        <Input
          type="number"
          className={`w-24 ${NO_SPINNER}${driveStartU.invalid ? " border-destructive" : ""}`}
          data-testid="combo-editor-drive-available"
          aria-invalid={driveStartU.invalid || undefined}
          onInput={driveStartU.onInput}
          min={0}
          max={6}
          // ★M24-12: `step` を消すと既定 1 になり、承認済みの `1.3` が
          //   `stepMismatch`(=不正な値)になる。⇒ `any` で「刻みなし」を明示する。
          step="any"
          // ★★空のときだけ「不問」を薄く出す。⇒ 空欄の意味が常に画面に在る。
          placeholder={
            value.driveAvailableAtStart === "" ? t(UNSPECIFIED_LABEL_KEY) : undefined
          }
          value={value.driveAvailableAtStart}
          onChange={(e) =>
            set(
              "driveAvailableAtStart",
              clampNumericString(e.target.value, 0, 6),
            )
          }
          onKeyDown={blockNonNumericKeys(false, true)}
        />
      </Field>

      {/* M16-06(A-3/F-1(a)): 正典ラベル＋消費欄と対称の UI クランプ(0〜3)。 */}
      {/* ★上の開始ドライブと同じく**任意・空欄＝不問**である(M38-01 追補2)。 */}
      <Field
        fieldKey="saAvailableAtStart"
        stacked={stacked}
        label={gaugeFieldLabel("start", "sa", t)}
        error={saStartU.error}
      >
        <Input
          type="number"
          className={`w-24 ${NO_SPINNER}${saStartU.invalid ? " border-destructive" : ""}`}
          data-testid="combo-editor-sa-available"
          aria-invalid={saStartU.invalid || undefined}
          onInput={saStartU.onInput}
          min={0}
          max={3}
          placeholder={
            value.saAvailableAtStart === "" ? t(UNSPECIFIED_LABEL_KEY) : undefined
          }
          value={value.saAvailableAtStart}
          onChange={(e) =>
            set("saAvailableAtStart", clampNumericString(e.target.value, 0, 3))
          }
          onKeyDown={blockNonNumericKeys(false)}
        />
      </Field>
    </>
  );
}

/** 始動位置(入力方式の群 ＋ 区分のボタン群 ／ マス数 ・パーセントの欄)。 */
function BasicStartPositionField({
  value,
  startPosition,
}: {
  value: BasicFieldsValue;
  startPosition: StartPositionInput;
}) {
  const { t } = useTranslation();
  const {
    positionInputMode,
    setPositionInputMode,
    displayedPositionBand,
    setPositionBand,
    setStartPositionMass,
    fillStartPositionMassOnBlur,
  } = startPosition;
  // ★M65-01(VAL-C27): 区分のボタンのときは欄が無い(後始末で覚えが消える)。
  const massU = useUnreadableNumberField(
    positionInputMode === "band" ? undefined : "startPositionMass",
    value.startPositionMass,
  );
  return (
    <>
      {/* ★★★M37-01(2026-09-13 開発者裁定): 入力方式を選ばせ、選んだ 1 項目だけを出す。
          ★着手当初は 3 方式を並べて連動させていた(D-730 / 指示書 §2.2-1)。
            ⇒ 設計変更であり CHANGE 起票が要る。
          ★★保存される値は方式に依らずマス数 1 本である(D-731)。⇒ 方式を切り替えても
            値は保たれ、単位が変わって見えるだけである。
          ★ⓘ は OptionButtonGroup の hint へ渡す —— Field(=data-seq-stop)の中で
            ボタン群より前に置くと、useFieldSequence の focusableIn が最初の
            focusable を拾って ⓘ にフォーカスが載り、群の数字キーが効かなくなる。 */}
      <Field fieldKey="position" label={t("comboEditor.field.position")} error={massU.error}>
        <div className="space-y-1.5">
          {/* ★見出し語は span であり focusable ではない。⇒ 群より前に置いても
              useFieldSequence の focusableIn を奪わない(ⓘ は button なので
              hint へ回している)。 */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-xs text-muted-foreground">
              {t("comboEditor.inputMode.label")}
            </span>
            <OptionButtonGroup
              mode="single"
              variant="pill"
              ariaLabel={t("comboEditor.aria.positionMode")}
              testIdPrefix="combo-editor-position-mode"
              options={translateOptions(POSITION_INPUT_MODE_OPTIONS, t)}
              value={positionInputMode}
              onChange={(v) => setPositionInputMode(v as PositionInputMode)}
              hint={
                <InfoMark
                  topic="position-mass"
                  text={t("help.positionMass")}
                  ariaLabel={t("comboEditor.aria.positionMassHelp")}
                />
              }
            />
          </div>
          {/* ★★M24-12: プルダウンをボタン群へ替えた(指示書 §4.3)。
              ★中立の選択肢「不問」を一番左・かつ既定にする(2026-08-28 開発者指示)。
                保存値は変わらない——4 欄とも中立の値は元から既定だったため、
                変えたのは並び順とラベルだけである。 */}
          {/* ★★★値の入力欄は独立した停止点にする。
              ★Field(=data-seq-stop)の中で useFieldSequence の focusableIn は
                「その停止点の最初の focusable」しか拾わない。⇒ 入れ子の
                data-seq-stop を置かないと、順送りは方式ボタンだけを踏んで
                **値の入力欄を飛ばして次の欄へ行く**。
              ★型検査もテストも E2E も緑のまま、キーボード経路だけが落ちる型である。 */}
          {/* ★M65-01: 入力の input イベントはここまで泡立つ(MassPercentInput に口を足さずに拾う)。 */}
          <div
            data-seq-stop=""
            onInput={massU.onInput}
            className={massU.invalid ? UNREADABLE_WRAP_CLASS : undefined}
          >
            {positionInputMode === "band" ? (
              <OptionButtonGroup
                mode="single"
                ariaLabel={t("comboEditor.aria.position")}
                testIdPrefix="combo-editor-position"
                options={withUnspecifiedFirst(translateOptions(POSITION_OPTIONS, t), t)}
                // ★M44-03(CHANGE-240): 4 列の格子(不問 ＋ 7 帯＝2 行)。狭い幅では 2 列。
                columns={4}
                narrowColumns={2}
                value={displayedPositionBand}
                onChange={(v) => setPositionBand(v)}
              />
            ) : (
              <MassPercentInput
                mode={positionInputMode}
                testIdPrefix="combo-editor-start-position-mass"
                value={value.startPositionMass}
                onChange={setStartPositionMass}
                onBlur={fillStartPositionMassOnBlur}
                ariaLabel={
                  positionInputMode === "mass"
                    ? t("comboEditor.aria.positionMass")
                    : t("comboEditor.aria.positionPercent")
                }
              />
            )}
          </div>
        </div>
      </Field>
    </>
  );
}

/** ★M56-06: その場の編集のプルダウン(ネイティブの select。全技一覧の区分の絞り込みと同じ部品の型)。 */
const INLINE_SELECT_CLASS =
  "h-9 w-full min-w-0 truncate rounded-md border border-input bg-background px-2 text-sm disabled:cursor-not-allowed disabled:opacity-50";

/**
 * ★★M56-06(決定 B ・§9.4-2 の決定): その場の編集の始動位置＝8 択のプルダウン(不問 ＋ 7 区分)。
 *
 * - 選んだときの処理は専用画面の区分のボタンと同じ `setPositionBand`(開発者の決定＝専用画面と同じ規則)。
 *   ⇒ 区分を変えなければマス数は保つ(ほかの欄を直して保存しても、マス ・％で入れた値はそのまま)。
 *     別の区分を選ぶと代表値、不問を選ぶと空(不変条件 `start_position_mass IS NULL` ⇔ 不問＝D-864)。
 *   ★別の区分を選んでもマス数を残す形は採らない——サーバは区分とマス数が食い違うとマス数を勝たせるため、
 *     選んだ区分が保存で消える。
 * - マス数が区分の代表値と違うとき(＝マス ・％で入れた行)だけ、横に「85 マス (53.1%)」を読むだけで出す
 *   (§9.4-2 の決定)。代表値どおり ・不問のときは出さない(通常入力で選んだ行と見分けがつかないため)。
 */
function InlineStartPositionSelect({
  value,
  startPosition,
}: {
  value: BasicFieldsValue;
  startPosition: StartPositionInput;
}) {
  const { t } = useTranslation();
  const { displayedPositionBand, setPositionBand } = startPosition;
  const label = t("comboEditor.field.position");
  const options = withUnspecifiedFirst(translateOptions(POSITION_OPTIONS, t), t);
  const massText = value.startPositionMass.trim();
  const mass = massText === "" ? null : Number(massText);
  const showMass =
    mass !== null &&
    Number.isFinite(mass) &&
    displayedPositionBand !== "" &&
    mass !== representativeMassOf(displayedPositionBand);
  const massLabel = showMass ? formatPositionMass(mass, t) : null;
  return (
    <Field stacked label={label}>
      <div className="flex min-w-0 items-center gap-2">
        <select
          className={INLINE_SELECT_CLASS}
          aria-label={massLabel ? `${label} ${massLabel}` : label}
          data-testid="combo-editor-position-select"
          value={displayedPositionBand}
          onChange={(e) => setPositionBand(e.target.value)}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        {massLabel && (
          <span
            className="shrink-0 whitespace-nowrap text-xs text-muted-foreground"
            data-testid="combo-editor-position-mass-readout"
          >
            {massLabel}
          </span>
        )}
      </div>
    </Field>
  );
}

/**
 * ★★M56-06(決定 A ・§4.1): その場の編集のヒット種別＝9 択のプルダウン。
 *   ★閉じた欄では長い語(パニッシュカウンター(インパクト、ジャストパリィ反撃))を省略し、`title` に全文を入れる。
 *     開いた一覧では全文が出る。★選択肢 ・古い「(未指定)」・ロックは専用画面のボタン群と同じ(`hitTypeOptionsFor`)。
 */
function InlineHitTypeSelect({
  value,
  set,
  hitTypeLockedReason,
}: GroupProps & { hitTypeLockedReason?: string }) {
  const { t } = useTranslation();
  const label = t("comboEditor.field.hitType");
  const options = hitTypeOptionsFor(value.hitType, t);
  const current = options.find((o) => o.value === value.hitType)?.label;
  return (
    <Field stacked label={label}>
      <select
        className={INLINE_SELECT_CLASS}
        aria-label={label}
        title={hitTypeLockedReason ? `(${hitTypeLockedReason})` : current}
        data-testid="combo-editor-hit-type-select"
        value={value.hitType}
        disabled={hitTypeLockedReason != null}
        onChange={(e) => set("hitType", e.target.value)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {hitTypeLockedReason && (
        <span className="text-xs text-muted-foreground">{`(${hitTypeLockedReason})`}</span>
      )}
    </Field>
  );
}

/** 状況の欄(相手の状態 ・ヒット種別 ・持続当て ・相手の大きさ)。 */
function BasicSituationFields({
  value,
  set,
  hitTypeLockedReason,
}: GroupProps & { hitTypeLockedReason?: string }) {
  const { t } = useTranslation();
  return (
    <>
      {/* ★★「相手の状態」だけ中立の値が 2 つある(空文字と "any")。
          既定は M24-04(SM-093)以来 "any"(不問)であり、本サブでも変えない
          ——空文字へ戻すと保存値が変わる(DES-006 §2.4)。
          ⇒ 中立を兼ねるのは "any" であり、空の選択肢は旧データを読み込んだ
            ときだけ出す(stanceOptionsFor)。 */}
      <Field fieldKey="opponentStance" label={t("comboEditor.field.opponentStance")}>
        <OptionButtonGroup
          mode="single"
          ariaLabel={t("comboEditor.field.opponentStance")}
          testIdPrefix="combo-editor-opponent-stance"
          options={stanceOptionsFor(value.opponentStance, t)}
          narrowColumns={2}
          value={value.opponentStance}
          onChange={(v) => set("opponentStance", v)}
        />
      </Field>

      <BasicHitTypeField
        value={value}
        set={set}
        hitTypeLockedReason={hitTypeLockedReason}
      />

      {/* ★M37-07: 始動技の持続当て。ヒット種別の隣が素直である(指示書 §2.4-4)。
          ★★「不問」を置かない —— 列が NOT NULL DEFAULT 0 の 2 値であり、
            3 値にすると重複判定キーへ意味の無い分岐が入る(§0.5)。
          ★欄の語に「（始動技）」が付くのは、step の modifier「持続当て」と
            画面上で紛れるためである(開発者裁定の逐語)。modifier 側は変えていない。 */}
      <Field fieldKey="starterMeaty" label={t(STARTER_MEATY_LABEL_KEY)}>
        <OptionButtonGroup
          mode="single"
          ariaLabel={t(STARTER_MEATY_LABEL_KEY)}
          testIdPrefix="combo-editor-starter-meaty"
          options={translateOptions(STARTER_MEATY_OPTIONS, t)}
          narrowColumns={2}
          value={value.starterMeaty ? FLAG_YES : FLAG_NO}
          onChange={(v) => set("starterMeaty", v === FLAG_YES)}
        />
      </Field>

      {/* M27-01: 4 区分では表せない体格差の逃がし先を、その場で案内する。
          ★内容は新方針ではない —— DES-003 の「コード値の採用方針」が
            「代表的な数種類のみアプリ管理対象とし、細かいニュアンスは
             ユーザーが memo 欄で補足する運用とする」と既に定めている。
            本表示はそれを画面へ出したものである。
          ★★hint に渡すのが要（かなめ）である —— InfoMark は button であり、
            Field(=[data-seq-stop]) の中で選択肢ボタンより **前** に置くと、
            useFieldSequence の focusableIn が querySelector(単数)で
            最初の focusable を拾うため ⓘ にフォーカスが載る。
            すると群にフォーカスが無くなり **数字キー 1〜5 が効かなくなる**。
            OptionButtonGroup は hint をボタン群の後ろへ描くので DOM 順が安全。 */}
      <Field fieldKey="opponentSize" label={t("comboEditor.field.opponentSize")}>
        <OptionButtonGroup
          mode="single"
          ariaLabel={t("comboEditor.field.opponentSize")}
          testIdPrefix="combo-editor-opponent-size"
          options={withUnspecifiedFirst(translateOptions(OPPONENT_SIZE_OPTIONS, t), t)}
          narrowColumns={2}
          value={value.opponentSize}
          onChange={(v) => set("opponentSize", v)}
          hint={
            // ★文言の源泉は locale の help.*(M51-02a からエディタも i18n を通るため t で引く)。
            <InfoMark
              topic="opponent-size"
              text={t("help.opponentSize")}
              ariaLabel={t("comboEditor.aria.opponentSizeHelp")}
            />
          }
        />
      </Field>
    </>
  );
}

/**
 * ヒット種別の欄。★M56-05: 状況の欄(BasicSituationFields)から切り出した。その場の編集は状況のうち本欄だけを描く。
 *   専用画面の描画(DOM の順 ・中身)は切り出す前と同じ。
 */
function BasicHitTypeField({
  value,
  set,
  hitTypeLockedReason,
}: GroupProps & {
  hitTypeLockedReason?: string;
}) {
  const { t } = useTranslation();
  return (
    <>
      {/* ★★★M38-01(射程 5): 「不問」を選択肢から外した ——
          `SUPP-001` §3.2 の値域は「不問」を含まない。
          ★外したのは選択肢からであって値域からではない(値は 1 つも動かしていない)。
          ★★`hitTypeOptionsFor` は `stanceOptionsFor` と同型で、**読み込んだ値が
            空のときだけ**末尾へ「(未指定)」を足す。⇒ 既存の NULL 行を開いても
            「何も選ばれていない」状態にならず、開いて保存しただけで `normal` へ
            化けることもない(`hit_type` は重複判定キーの 1 つである)。 */}
      <Field fieldKey="hitType" label={t("comboEditor.field.hitType")}>
        <OptionButtonGroup
          mode="single"
          ariaLabel={t("comboEditor.field.hitType")}
          testIdPrefix="combo-editor-hit-type"
          options={hitTypeOptionsFor(value.hitType, t)}
          // ★M44-03(CHANGE-240): 4 列の格子。狭い幅では 2 列。
          // ★M43-12(§9.4-2 (a)): 9 値目「パニッシュカウンター(インパクト、ジャストパリィ反撃)」は
          //   ラベルが長いため 3 行目を丸ごと使い、他の 8 個の大きさ ・並び(数字キー 1〜8)を変えない。
          //   ★編集で「(未指定)」が末尾に足されると、それが 4 行目に 1 つ残る(数字キー 0)。
          //     並べ替えると数字キーの割当が狂うため、工夫を足さない(M44-03 と同じ判断)。
          columns={4}
          narrowColumns={2}
          fullRowValues={HIT_TYPE_FULL_ROW_VALUES}
          value={value.hitType}
          disabled={hitTypeLockedReason != null}
          disabledReason={
            hitTypeLockedReason ? `(${hitTypeLockedReason})` : undefined
          }
          onChange={(v) => set("hitType", v)}
        />
      </Field>
    </>
  );
}

/** 運び量(入力方式の群 ＋ マス数 ・パーセントの欄。区分は持たない)。 */
function BasicCarryDistanceField({
  value,
  set,
  startPosition,
}: GroupProps & { startPosition: StartPositionInput }) {
  const { t } = useTranslation();
  const { carryInputMode, setCarryInputMode } = startPosition;
  const carryU = useUnreadableNumberField("carryDistanceMass", value.carryDistanceMass);
  return (
    <>
      {/* ★★★M37-01: 運び量(D-731 の不変条件)。
          ★★区分の入力は付けない。⇒ 「必ずしも画面端にぴったり送るコンボとは
            限らない」(開発者の逐語)ため、運び量を区分へ丸めてはならない。
          ★★★「付けなかった」ではなく「付けられない」形にしてある ——
            MassPercentInput は区分に関する prop を 1 つも持たず、
            その不在を 3 層のテストが固定している(同ファイルの注記を参照)。
          ★★★【M38-01 追補2・2026-09-18 開発者指示】**「相手の大きさ」の直下へ移した。**
            ★以下は失効した記述:「置き場も状況(＝重複判定キー)から離してある。
              ⇒ 運び量はキーではなく計測値である」——**理屈は今も正しいが、
              離して置く手掛かりとしては働いていなかった**(開発者が画面を見て違和感を
              申告した)。⇒ 状況の塊の末尾へ寄せ、読む順を優先した。
            ★★**運び量が重複判定キーでないことは 1 ビットも変わらない。**
              キーの正典は SUPP-001 §3.2 であり、画面の並びはそれを表さない。 */}
      <Field fieldKey="carryDistance" label={t("comboEditor.field.carryDistance")} error={carryU.error}>
        <div className="space-y-1.5">
          {/* ★★★選択肢は 2 つである。⇒ 「通常入力（区分）」を*持たない*のは
              D-731 の不変条件 2 そのものである。★CARRY_INPUT_MODE_OPTIONS は
              始動位置の表から band を除いて導出しており、区分を足すと
              始動位置側にも同時に現れるため、こっそり足せない形にしてある。 */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-xs text-muted-foreground">
              {t("comboEditor.inputMode.label")}
            </span>
            <OptionButtonGroup
              mode="single"
              variant="pill"
              ariaLabel={t("comboEditor.aria.carryMode")}
              testIdPrefix="combo-editor-carry-mode"
              options={translateOptions(CARRY_INPUT_MODE_OPTIONS, t)}
              value={carryInputMode}
              onChange={(v) => setCarryInputMode(v as MassInputMode)}
            />
          </div>
          {/* ★入力欄を独立した停止点にする理由は始動位置と同じ。 */}
          <div
            data-seq-stop=""
            onInput={carryU.onInput}
            className={carryU.invalid ? UNREADABLE_WRAP_CLASS : undefined}
          >
            <MassPercentInput
              mode={carryInputMode}
              testIdPrefix="combo-editor-carry-distance-mass"
              value={value.carryDistanceMass}
              onChange={(v) => set("carryDistanceMass", v)}
              ariaLabel={
                carryInputMode === "mass"
                  ? t("comboEditor.aria.carryMass")
                  : t("comboEditor.aria.carryPercent")
              }
            />
          </div>
        </div>
      </Field>
    </>
  );
}

/** ドライブダメージと消費ゲージ 2 欄。 */
function BasicDriveDamageAndConsumedFields({ value, set, requirementFor }: GroupProps & { requirementFor: (field: string) => FieldRequirement }) {
  const { t } = useTranslation();
  const driveDamageU = useUnreadableNumberField("driveDamage", value.driveDamage);
  const saConsumedU = useUnreadableNumberField("saGaugeConsumed", value.saGaugeConsumed);
  const driveConsumedU = useUnreadableNumberField("driveGaugeConsumed", value.driveGaugeConsumed);
  return (
    <>
      {/* C-11: drive_damage は -6〜6・小数許容(回復で負値、1 本未満の増減で小数)。 */}
      <Field fieldKey="driveDamage" label={t("comboEditor.field.driveDamage")} error={driveDamageU.error}>
        {/* ★★M27-03(SD-009): 「マイナスを許容している理由」を画面に出す。
            ★★これまで、その理由はソースのコメントと DES-003 / DES-005 にしか
              書かれておらず、画面には 1 文字も出ていなかった。
            ★InfoMark は入力欄の**後ろ**へ置く(DOM 順。相手の大きさの先例と同じ)。 */}
        <div className="flex items-center gap-1">
          <Input
            type="number"
            className={`max-w-[11rem] ${NO_SPINNER}${driveDamageU.invalid ? " border-destructive" : ""}`}
            min={-6}
            max={6}
            // ★★M24-12(2026-08-29 開発者裁定・(b)): `0.5` 刻みを外す。
            //   ★`VAL-C13` は「-6〜6・小数許容」で刻みを見ていない
            //     ——**UI だけが 0.5 刻みを主張している状態**だった。
            //   ★ラベルも `(-6.0〜6.0)` と小数を示しており、属性と食い違っていた。
            //   ★ゲージ欄と同じ理由で `any` にする(消すと既定 1 になり、
            //     `0.5` すらブラウザ的に不正な値になる)。
            step="any"
            data-testid="combo-editor-drive-damage"
            aria-invalid={driveDamageU.invalid || undefined}
            value={value.driveDamage}
            onInput={driveDamageU.onInput}
            onChange={(e) => set("driveDamage", e.target.value)}
            onKeyDown={blockNonNumericKeys(true, true)}
          />
          {/* ★文言の源泉は locale の help.*(相手の大きさと同じ流儀)。 */}
          <InfoMark
            topic="drive-damage"
            text={t("help.driveDamage")}
            ariaLabel={t("comboEditor.aria.driveDamageHelp")}
          />
        </div>
      </Field>

      {/* M16-02: 消費ゲージ。始動残量(同じ節の上の欄)と区別できるようラベルに「消費」を明示。VAL 非連動。 */}
      <Field
        fieldKey="saGaugeConsumed"
        label={gaugeFieldLabel("consumed", "sa", t)}
        requirement={requirementFor("saGaugeConsumed")}
        topic="saGaugeConsumed"
        error={saConsumedU.error}
      >
        <Input
          type="number"
          className={`max-w-[11rem] ${NO_SPINNER}${saConsumedU.invalid ? " border-destructive" : ""}`}
          aria-invalid={saConsumedU.invalid || undefined}
          onInput={saConsumedU.onInput}
          min={0}
          max={6}
          data-testid="combo-editor-sa-consumed"
          value={value.saGaugeConsumed}
          onChange={(e) =>
            set("saGaugeConsumed", clampNumericString(e.target.value, 0, 6))
          }
          onKeyDown={blockNonNumericKeys(false)}
        />
      </Field>

      <Field
        fieldKey="driveGaugeConsumed"
        label={gaugeFieldLabel("consumed", "drive", t)}
        requirement={requirementFor("driveGaugeConsumed")}
        topic="driveGaugeConsumed"
        error={driveConsumedU.error}
      >
        <Input
          type="number"
          className={`max-w-[11rem] ${NO_SPINNER}${driveConsumedU.invalid ? " border-destructive" : ""}`}
          aria-invalid={driveConsumedU.invalid || undefined}
          onInput={driveConsumedU.onInput}
          min={0}
          max={20}
          // ★M24-12: `step` を消すと既定 1 になり、承認済みの `1.3` が
          //   `stepMismatch`(=不正な値)になる。⇒ `any` で「刻みなし」を明示する。
          step="any"
          data-testid="combo-editor-drive-consumed"
          value={value.driveGaugeConsumed}
          onChange={(e) =>
            set(
              "driveGaugeConsumed",
              clampNumericString(e.target.value, 0, 20),
            )
          }
          onKeyDown={blockNonNumericKeys(false, true)}
        />
      </Field>
    </>
  );
}
