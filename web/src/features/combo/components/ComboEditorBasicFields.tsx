import {
  FIELD_OPTIONAL,
  requirementOf,
  type FieldRequirement,
} from "@/constants/field-requirement";

import { BasicInfoSection } from "./BasicInfoSection";
import { ComboDraftToggleField } from "./ComboDraftToggleField";
import { CustomStatesSection } from "./CustomStatesSection";
import { LinksSection, MemoSection } from "./MemoAndLinksSections";
import { OkiSection, OkiVerifiedConfirmDialog } from "./OkiSection";
import {
  ALL_BASIC_FIELDS_SECTIONS,
  type BasicFieldsSection,
  type BasicFieldsValue,
} from "../basicFieldsValue";
import { createCustomStateHandlers } from "../customStateHandlers";
import { isSupportedState, type CustomStateDef } from "../customStates";
import { useBasicFieldsSections } from "../hooks/useBasicFieldsSections";
import { useMyComboStatusField } from "../hooks/useMyComboStatusField";
import { useOkiFieldHandlers } from "../hooks/useOkiFieldHandlers";
import { useStartPositionInput } from "../hooks/useStartPositionInput";
import {
  blockNonNumericKeys,
  clampNumericString,
} from "../numericInput";

// 値の型 ・節の型 ・節の並びは basicFieldsValue.ts に在る。import 元を動かさないため、本ファイルからも export する。
export { ALL_BASIC_FIELDS_SECTIONS };
export type { BasicFieldsSection, BasicFieldsValue };

interface Props {
  value: BasicFieldsValue;
  /**
   * ★M44-03: 描く節。省略すると全部を描く。
   *   ★値はすべて親(value)に在るため、描かない節の値も失われない。
   */
  sections?: readonly BasicFieldsSection[];
  // 選択中キャラのキャラ固有状態定義(custom_states の states[])。データ駆動描画に用いる(M11-01)。
  customStateDefs: CustomStateDef[];
  onChange: (next: BasicFieldsValue) => void;
  onCreateTag?: (name: string) => Promise<number | null>;
  tagCreating?: boolean;
  // 確定反撃サーチ等、遷移元の文脈でヒット種別が一意に決まる場合の説明。
  hitTypeLockedReason?: string;
  // 仮登録トグルをこのフィールド群の末尾に描画するか(M12-02 / C-15)。
  // ComboEditor は保存ボタンの行に描画するため false を渡す(M48-02 まで最上部)。
  showDraftToggle?: boolean;
  /**
   * ★M48-02 追補②: キーボードの順送りで、最後の欄より先へ ↓ ／ Enter で進んだときに呼ぶ。
   *   ComboEditor はタブの移動の群(1 前 ／ 2 次 ／ 3 レシピ)へフォーカスを渡す。
   *   ★メモ欄(基本情報タブの末尾)は順送りを無効にしてあるため、そこからは呼ばれない。
   */
  onSequenceEnd?: () => void;
  /**
   * ★★M56-05(決定 A): `inline` ＝コンボ一覧のその場の編集。基本情報は結果と開始残量 ・始動位置 ・ヒット種別だけ、
   *   メモの節はメモだけを描く(節の枠なし)。省略時は `full`(今の形)。
   *   ★M56-06: キャラ固有状態も枠 ・見出し ・「隠す」なしの 1 行(CustomStatesSection の `variant`)。
   *     始動位置 ・ヒット種別はプルダウン(BasicInfoSection の inline の枝)。
   *   ★描く節そのものは `sections` で絞る(呼び手が basic ・customStates ・memo を渡す)。
   */
  variant?: "full" | "inline";
}

export function ComboEditorBasicFields({
  value,
  customStateDefs,
  onChange,
  onCreateTag,
  tagCreating,
  hitTypeLockedReason,
  // ★★M24-12(§4.10・レビュー 低-10): 既定を false にした。
  //   ★末尾配置は本サブで廃止しており、本番から到達する経路は無い。
  //     既定を true のままにすると、**M24-05 が本部品を /setups/:setupId へ流用したとき
  //     撤回したはずの末尾配置が黙って復活する。**
  //   ★prop 自体の要否（＝非 inline 分岐を残すか）は削除を伴うため開発者の手番である
  //     (CLAUDE.md §10.Y)。⇒ 設計伝達レポート §4 へ候補として回した。
  showDraftToggle = false,
  sections,
  onSequenceEnd,
  variant = "full",
}: Props) {
  const set = <K extends keyof BasicFieldsValue>(key: K, v: BasicFieldsValue[K]) =>
    onChange({ ...value, [key]: v });
  const startPosition = useStartPositionInput(value, onChange);
  const oki = useOkiFieldHandlers(value, onChange, set);

  // ★★M27-02b(`P4M-009` / `P4M-010`): 欄の 3 状態を 1 か所で決める。
  //
  // ★★仮登録(is_draft=true)では必須にならない——仮登録は「未確定でも保存できる」
  //   入口として設計されている(SUPP-001 §2.1)。⇒ そのときは印を出さない。
  //   **印は「今のこの保存に要るか」を表す。** 常時「必須」と出すと、仮登録では
  //   保存できるのに必須と見える形になる。
  // ★必須の欄そのものの正典は constants/field-requirement.ts。ここでは持たない。
  const requirementFor = (field: string): FieldRequirement =>
    value.isDraft ? FIELD_OPTIONAL : requirementOf(field);

  const customStateHandlers = createCustomStateHandlers(value, set);

  // 描画対象(flag/level/stock)の状態のみ。未対応 type(composite 等)はスキップ。
  const supportedStateDefs = customStateDefs.filter(isSupportedState);

  const { openSections, setOpenSections, shows, rootRef, onKeyDown } =
    useBasicFieldsSections(sections, onSequenceEnd);

  const myComboStatus = useMyComboStatusField(value, set);

  return (
    <div className="space-y-4" ref={rootRef} onKeyDown={onKeyDown}>
      {shows("basic") && (
        <BasicInfoSection
          value={value}
          set={set}
          requirementFor={requirementFor}
          startPosition={startPosition}
          hitTypeLockedReason={hitTypeLockedReason}
          open={openSections.basic}
          onOpenChange={(o) => setOpenSections((p) => ({ ...p, basic: o }))}
          variant={variant}
        />
      )}

      {/* キャラ固有状態(custom_states)。選択キャラの定義からデータ駆動で描画する(M11-01)。
          独立カラム「状況」(POSITION 等)とは別セクション。状態を持たないキャラでは非表示。
          ★M44-03: 独立のタブになった。状態を持たないキャラではタブごと出さない(ComboEditor)。 */}
      {shows("customStates") && supportedStateDefs.length > 0 && (
        <CustomStatesSection
          supportedStateDefs={supportedStateDefs}
          value={value}
          handlers={customStateHandlers}
          open={openSections.customStates}
          onOpenChange={(o) => setOpenSections((p) => ({ ...p, customStates: o }))}
          variant={variant}
        />
      )}

      {shows("oki") && (
        <OkiSection
          value={value}
          oki={oki}
          open={openSections.oki}
          onOpenChange={(o) => setOpenSections((p) => ({ ...p, oki: o }))}
        />
      )}

      {/* ★★M27-02b: 「調べた」を外す操作の確認。**チェックが付いている状態で外すのは
          操作ミスと考えられる**ため一度止める(開発者確定 2026-09-03)。
          ★外した結果どうなるかを文面で言う——「未検証」に戻ると、詳細では
            「まだ調べていません」と出るようになる。 */}
      {/* ★M44-03(レビュー 低-2): 起き攻めの節を描くインスタンス(起き攻めタブ)だけが持つ。 */}
      {shows("oki") && (
        <OkiVerifiedConfirmDialog
          open={oki.okiVerifiedConfirmOpen}
          onOpenChange={oki.setOkiVerifiedConfirmOpen}
          set={set}
        />
      )}

      {/* M15-05 追補: メモ・マイコンボ・タグを 1 つの節に統合(開発者要望)。
          ★★M44-03(CHANGE-240): 旧「その他情報」節を 2 つに割った。
            マイコンボ・タグ・メモ＝基本情報タブ(この節) ／ リンク・動画パス・画像パス＝
            リンク・メディアタブ(下の節)。各中身は内部不変。 */}
      {shows("memo") && (
        <MemoSection
          value={value}
          set={set}
          myComboStatus={myComboStatus}
          onCreateTag={onCreateTag}
          tagCreating={tagCreating}
          open={openSections.memo}
          onOpenChange={(o) => setOpenSections((p) => ({ ...p, memo: o }))}
          variant={variant}
        />
      )}

      {/* ★M44-03(CHANGE-240): リンク・メディアタブの中身(旧「その他情報」の残り)。 */}
      {shows("links") && (
        <LinksSection
          value={value}
          set={set}
          open={openSections.links}
          onOpenChange={(o) => setOpenSections((p) => ({ ...p, links: o }))}
        />
      )}

      {showDraftToggle && (
        <ComboDraftToggleField
          checked={value.isDraft}
          onChange={(checked) => set("isDraft", checked)}
        />
      )}
    </div>
  );
}

// ★★M37-01: blockNonNumericKeys の定義も ../numericInput へ移した。
//   ★import 元を動かさないため、従来どおり本ファイルからも re-export する。
export { blockNonNumericKeys };

// ★★M37-01: clampNumericString の定義も ../numericInput へ移した(MassPercentInput と
//   共有するため)。★import 元を動かさないため、従来どおり本ファイルからも re-export する。
export { clampNumericString };
