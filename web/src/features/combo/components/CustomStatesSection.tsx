import { useTranslation } from "react-i18next";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { CollapsibleFieldset } from "./CollapsibleFieldset";
import { OptionButtonGroup } from "./OptionButtonGroup";
import { FLAG_NO, FLAG_STATE_OPTIONS, FLAG_YES } from "../basicFieldsOptions";
import type { BasicFieldsValue } from "../basicFieldsValue";
import type { CustomStateHandlers } from "../customStateHandlers";
import {
  isFlagState,
  isSingleValueState,
  normalizeIntValue,
  optionLabelFor,
  intStateDelta,
  customStateIntLabel,
  customStateName,
  formatIntStateValue,
  toCustomStateLocale,
  stateOptions,
  type CustomStateDef,
  type CustomStateLocale,
} from "../customStates";
import { translateOptions } from "../labels";
import { NO_SPINNER, blockNonNumericKeys } from "../numericInput";

/** キャラ固有状態の節(選択キャラの定義からデータ駆動で描く)。値は親が持つ。 */
export function CustomStatesSection({
  supportedStateDefs,
  value,
  handlers,
  open,
  onOpenChange,
  variant = "full",
}: {
  supportedStateDefs: CustomStateDef[];
  value: BasicFieldsValue;
  handlers: CustomStateHandlers;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * ★★M56-06(決定 A ・§4.5): `inline` ＝コンボ一覧のその場の編集。節の枠 ・見出し ・「隠す」を外し、
   *   状態の名前とボタン群を 1 行に並べる。省略時は `full`(今の形。専用画面)。
   */
  variant?: "full" | "inline";
}) {
  const { t, i18n } = useTranslation();
  // ★M51-02a: キャラ固有状態の欄名(固定句)は画面の言語に従う(詳細 / 比較と同じ)。
  const customStateLocale = toCustomStateLocale(i18n.language);
  const fields = supportedStateDefs.map((def) => {
    if (isFlagState(def)) {
      return (
        <CustomStateFlagField
          key={def.code}
          def={def}
          value={value}
          handlers={handlers}
          customStateLocale={customStateLocale}
          inline={variant === "inline"}
        />
      );
    }
    return (
      <CustomStateIntField
        key={def.code}
        def={def}
        value={value}
        handlers={handlers}
        customStateLocale={customStateLocale}
      />
    );
  });
  if (variant === "inline") {
    // ★M56-06: 順送りの節の目印(data-seq-section)は残す。開閉は持たない(枠が無い)。
    //   ★キャラが状態を持つときだけ出るのは今のまま(呼び手の ComboEditorBasicFields が決める)。
    return (
      <div
        data-seq-section="customStates"
        data-testid="combo-editor-custom-states-section"
        className="flex flex-wrap items-center gap-x-3"
      >
        {fields}
      </div>
    );
  }
  return (
    <div data-seq-section="customStates">
    <CollapsibleFieldset
      legend={t("comboEditor.section.customStates")}
      open={open}
      onOpenChange={onOpenChange}
      contentClassName="space-y-3"
      data-testid="combo-editor-custom-states-section"
    >
      {/* M15-05: 固有状態が複数ある場合は横並び(auto-fit)。初期展開・折りたたみ可。 */}
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(160px,1fr))]">
        {fields}
      </div>
    </CollapsibleFieldset>
    </div>
  );
}

type FieldProps = {
  def: CustomStateDef;
  value: BasicFieldsValue;
  handlers: CustomStateHandlers;
  customStateLocale: CustomStateLocale;
};

/** type=flag の状態(はい ／ いいえ のボタン群)。 */
function CustomStateFlagField({
  def,
  value,
  handlers,
  customStateLocale,
  inline = false,
}: FieldProps & {
  /** ★M56-06: 名前とボタン群を 1 行に並べる(その場の編集)。 */
  inline?: boolean;
}) {
  const { t } = useTranslation();
  const { setCustomState } = handlers;
  // ★★M24-12(§4.12・D-583): Switch からボタン群へ。
  //
  //   ★`DES-005` §5.7 項目6 の「type=flag はトグル＝Switch 表記」を撤回した。
  //     ★撤回の機序は §4.10.1 と同じ——**元の規則は「表記整合」を目的に
  //       書かれたものであり、Switch が本質的に正しいから書かれたのではない。**
  //       本サブが単一選択 5 欄をボタン群にした結果、ここだけ作法から外れた。
  //       ⇒ 整合の相手が変わった ⇒ 根拠が消えた。
  //   ★★仮登録トグルは Switch のまま残す(§4.12.4)——**あちらの整合の相手は
  //     仮想コントローラのラッシュ版であり、本サブで変わっていない。**
  //
  //   ★★保存値の意味論は変えない。**「いいえ」は `undefined` であって
  //     `false` ではない**(`CHANGE-040` 以来の消去意味論)。
  //     ★`custom_states` は VAL 非連動で BE が止めないため、`false` を
  //       書くと**黙って壊れる**(指示書 §4.12.2)。
  //   ★初期(`undefined`)は「いいえ」を選択済みとして見せる。
  //     **「未選択」という第 3 の見た目を作らない**——Switch 時代に無かった
  //     概念であり、`undefined` と「いいえ」の違いを見せる意味が無い。
  //   ★ラベルが「はい / いいえ」なのは、状態名がキャラごとにデータ駆動で
  //     決まるためである(実査 §3.3-17＝5 件)。「あり / なし」は名詞にしか
  //     付かないが、「はい / いいえ」は品詞に依存しない。
  const on = value.customStates[def.code] === true;
  return (
    <div
      // ★M24-12: キャラ固有状態も順送りの停止点にする。
      data-seq-stop=""
      className={
        inline
          ? "flex flex-wrap items-center gap-2 rounded-md px-2 py-1 text-sm focus-within:bg-info-subtle"
          : "rounded-md px-2 py-1.5 text-sm focus-within:bg-info-subtle"
      }
    >
      <div className={inline ? "text-xs font-medium text-muted-foreground" : "mb-1 text-xs font-medium text-muted-foreground"}>
        {customStateName(def, customStateLocale)}
      </div>
      <OptionButtonGroup
        mode="single"
        ariaLabel={customStateName(def, customStateLocale)}
        testIdPrefix={`combo-editor-custom-state-${def.code}`}
        narrowColumns={2}
        options={translateOptions(FLAG_STATE_OPTIONS, t)}
        value={on ? FLAG_YES : FLAG_NO}
        onChange={(v) =>
          setCustomState(def.code, v === FLAG_YES ? true : undefined)
        }
      />
    </div>
  );
}

/** int の状態(ストック ・レベル)。値の読み出しを済ませ、1 欄か ①② の 2 欄へ振り分ける。 */
function CustomStateIntField({ def, value, handlers, customStateLocale }: FieldProps) {
  const { t } = useTranslation();
  const { readIntPair, setIntField, setSingleIntField } = handlers;
  // isIntState(def) === true(supportedStateDefs でフィルタ済み)
  // M16-07: ①始動最低 / ②終了 の 2 欄。show_delta 時は ③増減(②−①)を calc 表示(入力不可)。
  const min = def.value_definition?.min ?? 0;
  const max = def.value_definition?.max;
  // ★★M31-05: 選択肢を持つ int state(設置系の変種)は値域の数字に意味が無い。
  //   ⇒ 「(0〜4)」を出すと利用者が数字を覚える形へ戻る。選択のときは出さない。
  const opts = stateOptions(def);
  const optionItems = opts.map((o) => ({
    value: String(o.value),
    label: optionLabelFor(def, o.value, customStateLocale) ?? String(o.value),
  }));
  // ★M51-02a: 値域の添え方(括弧・記号)は言語ごとに locale が決める。
  const withRange = (label: string): string =>
    opts.length === 0 && max != null
      ? t("comboEditor.customStateField.withRange", { label, min, max })
      : label;
  const pair = readIntPair(value.customStates[def.code]);
  const startVal = pair.start_min != null ? String(pair.start_min) : "";
  const endVal = pair.end != null ? String(pair.end) : "";
  // ★選択のときは「未選択」という第 3 の見た目を作らない(flag 分岐と同じ流儀)。
  //   ⇒ 未付与は既定値(min = 「なし」)を選択済みとして見せる。
  const startSel = pair.start_min != null ? String(pair.start_min) : String(min);
  const endSel = pair.end != null ? String(pair.end) : String(min);
  const norm = normalizeIntValue(value.customStates[def.code], def);
  const delta = intStateDelta(norm);
  const view = { min, max, opts, optionItems, withRange, pair, startVal, endVal, startSel, endSel, delta };

  // ★★M31-05 追補: single_value は 1 欄だけ出す(2026-09-10 開発者の実機確認)。
  //   ★ラベルは state 名だけである —— ①②が無いのだから「始動時 / 終了時」を
  //     言う相手が居ない(customStateIntLabel が固定句を落とす)。
  //   ★数値入力のときだけ値域 (0〜3) を添える。選択のときは添えない
  //     ——数字を覚える形へ戻るためである。
  if (isSingleValueState(def)) {
    return (
      <CustomStateSingleIntField
        def={def}
        view={view}
        setSingleIntField={setSingleIntField}
        customStateLocale={customStateLocale}
      />
    );
  }
  return (
    <CustomStateIntPairField
      def={def}
      view={view}
      setIntField={setIntField}
      customStateLocale={customStateLocale}
    />
  );
}

type IntView = {
  min: number;
  max: number | undefined;
  opts: ReturnType<typeof stateOptions>;
  optionItems: { value: string; label: string }[];
  withRange: (label: string) => string;
  pair: ReturnType<CustomStateHandlers["readIntPair"]>;
  startVal: string;
  endVal: string;
  startSel: string;
  endSel: string;
  delta: ReturnType<typeof intStateDelta>;
};

/** 1 つの値として扱う int の状態(1 欄)。 */
function CustomStateSingleIntField({
  def,
  view,
  setSingleIntField,
  customStateLocale,
}: {
  def: CustomStateDef;
  view: IntView;
  setSingleIntField: CustomStateHandlers["setSingleIntField"];
  customStateLocale: CustomStateLocale;
}) {
  const { min, max, opts, optionItems, withRange, pair } = view;
  const singleVal = pair.end != null ? String(pair.end) : "";
  const singleSel = pair.end != null ? String(pair.end) : String(min);
  const label = customStateIntLabel(def, "end", customStateLocale);
  return (
    <div
      className={opts.length > 0 ? "col-span-full space-y-2" : "space-y-2"}
      data-testid={`combo-editor-custom-state-${def.code}-group`}
    >
      <div
        className="flex flex-col gap-1 rounded-md focus-within:bg-info-subtle"
        data-seq-stop=""
      >
        <Label className="text-xs text-muted-foreground">
          {withRange(label)}
        </Label>
        {opts.length > 0 ? (
          <OptionButtonGroup
            mode="single"
            ariaLabel={label}
            testIdPrefix={`combo-editor-custom-state-${def.code}-value`}
            narrowColumns={2}
            options={optionItems}
            value={singleSel}
            onChange={(v) => setSingleIntField(def, v)}
          />
        ) : (
          <Input
            type="number"
            className={`max-w-[11rem] ${NO_SPINNER}`}
            min={min}
            max={max}
            value={singleVal}
            data-testid={`combo-editor-custom-state-${def.code}-value`}
            onChange={(e) => setSingleIntField(def, e.target.value)}
            onKeyDown={blockNonNumericKeys(false)}
          />
        )}
      </div>
    </div>
  );
}

/** ①始動最低 ・②終了 の 2 欄を持つ int の状態(増減の表示つき)。 */
function CustomStateIntPairField({
  def,
  view,
  setIntField,
  customStateLocale,
}: {
  def: CustomStateDef;
  view: IntView;
  setIntField: CustomStateHandlers["setIntField"];
  customStateLocale: CustomStateLocale;
}) {
  const { t } = useTranslation();
  const { min, max, opts, optionItems, withRange, startVal, endVal, startSel, endSel, delta } = view;
  // M16-07: int は ①② の 2 欄を縦積みする。1 グリッドセル内に複数欄を置くため、
  // グリッド行高へ伸ばす Field(h-full/mt-auto)ではなく自然高のブロックで積む
  // (Field を使うと両欄が h-full で行高を奪い合い重なる/貫通する)。
  return (
    <div
      className="col-span-full space-y-2"
      data-testid={`combo-editor-custom-state-${def.code}-group`}
    >
      {/* ★M24-12: ①② はそれぞれ順送りの停止点にする(1 停止にまとめると
          ② へキーボードで入れない)。 */}
      <div className="flex flex-col gap-1 rounded-md focus-within:bg-info-subtle" data-seq-stop="">
        <Label className="text-xs text-muted-foreground">
          {withRange(customStateIntLabel(def, "startMin", customStateLocale))}
        </Label>
        {opts.length > 0 ? (
          <OptionButtonGroup
            mode="single"
            ariaLabel={customStateIntLabel(def, "startMin", customStateLocale)}
            testIdPrefix={`combo-editor-custom-state-${def.code}-start`}
            narrowColumns={2}
            options={optionItems}
            value={startSel}
            onChange={(v) => setIntField(def, "start_min", v)}
          />
        ) : (
          <Input
            type="number"
            className={`max-w-[11rem] ${NO_SPINNER}`}
            min={min}
            max={max}
            value={startVal}
            data-testid={`combo-editor-custom-state-${def.code}-start`}
            onChange={(e) => setIntField(def, "start_min", e.target.value)}
            onKeyDown={blockNonNumericKeys(false)}
          />
        )}
      </div>
      <div className="flex flex-col gap-1 rounded-md focus-within:bg-info-subtle" data-seq-stop="">
        <Label className="text-xs text-muted-foreground">
          {withRange(customStateIntLabel(def, "end", customStateLocale))}
        </Label>
        {opts.length > 0 ? (
          <OptionButtonGroup
            mode="single"
            ariaLabel={customStateIntLabel(def, "end", customStateLocale)}
            testIdPrefix={`combo-editor-custom-state-${def.code}-end`}
            narrowColumns={2}
            options={optionItems}
            value={endSel}
            onChange={(v) => setIntField(def, "end", v)}
          />
        ) : (
          <Input
            type="number"
            className={`max-w-[11rem] ${NO_SPINNER}`}
            min={min}
            max={max}
            value={endVal}
            data-testid={`combo-editor-custom-state-${def.code}-end`}
            onChange={(e) => setIntField(def, "end", e.target.value)}
            onKeyDown={blockNonNumericKeys(false)}
          />
        )}
      </div>
      {def.show_delta && (
        <div
          className="text-sm text-muted-foreground"
          data-testid={`combo-editor-custom-state-${def.code}-delta`}
        >
          {t("comboEditor.customStateField.delta", {
            label: customStateIntLabel(def, "delta", customStateLocale),
            value: formatIntStateValue("delta", delta),
          })}
        </div>
      )}
    </div>
  );
}
