import { useTranslation } from "react-i18next";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  OKI_ATTACK_TYPES,
  OKI_ATTACK_TYPE_LABEL_KEYS,
  OKI_OPTION_SPECS,
  okiOptionKey,
  okiOptionTestValue,
  okiTechAndGaugeLabel,
  OKI_VERIFIED_LABEL_KEY,
  type OkiAttackType,
} from "@/constants/oki";

import { CollapsibleFieldset } from "./CollapsibleFieldset";
import { OptionButtonGroup } from "./OptionButtonGroup";
import {
  OKI_VERIFIED_UNSET_DESCRIPTION_KEY,
  OKI_VERIFIED_UNSET_TITLE_KEY,
} from "../basicFieldsOptions";
import type { BasicFieldsValue, SetBasicField } from "../basicFieldsValue";
import type { OkiFieldHandlers } from "../hooks/useOkiFieldHandlers";

/** 起き攻めの節(見出しの「調べた」トグル ＋ 攻撃種別ごとの 3 群)。値は親が持つ。 */
export function OkiSection({
  value,
  oki,
  open,
  onOpenChange,
}: {
  value: BasicFieldsValue;
  oki: OkiFieldHandlers;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const { requestOkiVerifiedChange, toggleOki } = oki;
  return (
    <div data-seq-section="oki">
    <CollapsibleFieldset
      legend={t("comboEditor.section.oki")}
      data-testid="combo-editor-oki-section"
      open={open}
      onOpenChange={onOpenChange}
      // ★★M24-12(②): 複数選べることを小さく端的に示す(2026-08-28 開発者指示)。
      //   ★節に 1 回だけ出す。攻撃種別ごとに繰り返すと 3 回出て煩い。
      summary={
        <span className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
          <span>{t("comboEditor.okiField.multiSelect")}</span>
          {/* ★★M27-02b(P4M-011): 「一度でも調べたか」のトグル。
              ★★これが本サブの中心である——チェックが 1 つも無いとき、
                「まだ調べていない」のか「調べたが成立するものが無かった」のかを
                決めるのはこの 1 個だけである。
              ★節見出しの隣に置く(常時見える)。畳んでいても状態が読める。 */}
          <label
            className="flex items-center gap-1"
            // ★節見出しのクリック(開閉)を巻き込まない。
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="checkbox"
              data-testid="combo-editor-oki-verified"
              checked={value.okiVerified}
              onChange={(e) => requestOkiVerifiedChange(e.target.checked)}
            />
            <span>{t(OKI_VERIFIED_LABEL_KEY)}</span>
          </label>
        </span>
      }
      summaryPlacement="inline"
    >
      {/* M16-03: 正規化オプション UI(attack_type × tech_type × uses_dr)。
          attack_type ごとにグルーピングし、シミー/打撃重ねにも ドライブラッシュ 切替を持つ。
          画面ラベルは「ドライブラッシュ」正式名称(DES-005 §5.6・「DR」略記不可)。

          ★★M24-12: チェックボックスをボタン群(OptionButtonGroup の複数選択)へ替えた。
            ★見た目の狙いは 2 つある。
              ① 受け身種別ごとに行を分ける(2026-08-28 開発者指示)。columns={2} で
                 1 行目＝その場受け身の 2 つ、2 行目＝後ろ受け身の 2 つになる。
                 ★OKI_OPTION_SPECS の生成順が
                   (その場・ノーゲージ)(その場・DR)(後ろ・ノーゲージ)(後ろ・DR)
                   なので、2 列に並べるだけでこの行分けになる。並べ替えは要らない。
              ② マウスに持ち替えずキーボードだけで入力できるようにする
                 (2026-08-28 開発者要望)。**攻撃種別ごとに 1 群＝3 群**に割り、
                 各群で 1〜4 がトグルになる。
            ★★12 個を平らに並べると数字キー(10 個)に収まらないが、
              「4 個 × 3 群」に割れば収まる。これが起き攻めを「ボタン化の対象外」
              としつつキーボードで届かせられる理由である
              ——**対象外なのはプルダウンでないからであって、届かない理由ではない。**
          ★data-testid は M16-03 の形のまま(`combo-editor-oki-<attack>-<tech>-<dr|nogauge>`)。
            ★変えると既存の E2E / ユニットテストが空振りする。 */}
      <div className="space-y-3">
            {OKI_ATTACK_TYPES.map((attackType) => (
              <OkiAttackTypeGroup
                key={attackType}
                attackType={attackType}
                value={value}
                toggleOki={toggleOki}
              />
            ))}
      </div>
    </CollapsibleFieldset>
    </div>
  );
}

/** 1 つの攻撃種別の群(受け身種別 × ゲージ区分の 4 つを複数選択)。 */
function OkiAttackTypeGroup({
  attackType,
  value,
  toggleOki,
}: {
  attackType: OkiAttackType;
  value: BasicFieldsValue;
  toggleOki: OkiFieldHandlers["toggleOki"];
}) {
  const { t } = useTranslation();
  const specs = OKI_OPTION_SPECS.filter(
    (s) => s.attackType === attackType,
  );
  return (
    // ★★M24-12: 攻撃種別ごとに 1 停止。⇒ 順送りは 3 回で起き攻めを通り抜け、
    //   各停止で 1〜4 が効く(12 個を平らに並べず数字キー 10 個に収める)。
    // ★★M24-12(開発者確認 d・2026-08-29): 停止点にハイライトが付いて
    //   いなかった。他の停止点は Field / キャラ固有状態が持っていたが、
    //   起き攻めだけ素の div だったため付け忘れていた。
    <div
      data-seq-stop=""
      className="rounded-md px-2 py-1.5 focus-within:bg-info-subtle"
    >
      <div className="mb-1 text-xs font-medium text-muted-foreground">
        {t(OKI_ATTACK_TYPE_LABEL_KEYS[attackType])}
      </div>
      <OptionButtonGroup
        mode="multiple"
        ariaLabel={t("comboEditor.aria.okiAttack", {
          attack: t(OKI_ATTACK_TYPE_LABEL_KEYS[attackType]),
        })}
        testIdPrefix="combo-editor-oki"
        columns={2}
        options={specs.map((spec) => ({
          value: okiOptionTestValue(spec),
          // ★M24-03 レビュー 高-2: ラベルの組み立ては constants/oki.ts の
          //   単一の正典を通す。ここでインラインに組み立てると、入力面と
          //   読む面(詳細・比較・出力)で表記が割れる。
          label: okiTechAndGaugeLabel(spec, t),
        }))}
        values={specs
          .filter((spec) =>
            value.okiOptions.some(
              (o) => okiOptionKey(o) === okiOptionKey(spec),
            ),
          )
          .map(okiOptionTestValue)}
        onToggle={(v) => {
          const spec = specs.find((s) => okiOptionTestValue(s) === v);
          if (!spec) return;
          const on = value.okiOptions.some(
            (o) => okiOptionKey(o) === okiOptionKey(spec),
          );
          toggleOki(spec, !on);
        }}
      />
    </div>
  );
}

/** 「調べた」を外す操作の確認ダイアログ。 */
export function OkiVerifiedConfirmDialog({
  open,
  onOpenChange,
  set,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  set: SetBasicField;
}) {
  const { t } = useTranslation();
  return (
    <AlertDialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <AlertDialogContent data-testid="combo-editor-oki-verified-confirm">
        <AlertDialogHeader>
          <AlertDialogTitle>{t(OKI_VERIFIED_UNSET_TITLE_KEY)}</AlertDialogTitle>
          <AlertDialogDescription>
            {t(OKI_VERIFIED_UNSET_DESCRIPTION_KEY)}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
          <AlertDialogAction
            data-testid="combo-editor-oki-verified-confirm-ok"
            onClick={() => set("okiVerified", false)}
          >
            {t("comboEditor.okiField.unsetConfirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
