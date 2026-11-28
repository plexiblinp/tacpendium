import { useTranslation } from "react-i18next";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MAX_COMBO_MEDIA_LENGTH, MAX_COMBO_MEMO_LENGTH } from "@/constants/input-limits";
import { TAG_CATEGORY_MYCOMBO_STATUS, type MyComboStatus } from "@/constants/mycombo";
import { TagSelector } from "@/features/tag/components/TagSelector";

import { Field } from "./BasicFieldsField";
import { CollapsibleFieldset } from "./CollapsibleFieldset";
import { OptionButtonGroup } from "./OptionButtonGroup";
import { mycomboStatusButtonOptions } from "../basicFieldsOptions";
import type { BasicFieldsValue, SetBasicField } from "../basicFieldsValue";
import type { MyComboStatusField } from "../hooks/useMyComboStatusField";

/** マイコンボ ・タグ ・メモの節。値は親が持つ。 */
export function MemoSection({
  value,
  set,
  myComboStatus,
  onCreateTag,
  tagCreating,
  open,
  onOpenChange,
  variant = "full",
}: {
  value: BasicFieldsValue;
  set: SetBasicField;
  myComboStatus: MyComboStatusField;
  onCreateTag?: (name: string) => Promise<number | null>;
  tagCreating?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * ★★M56-05(決定 A): `inline` ＝コンボ一覧のその場の編集。メモだけを、節の枠なしで描く
   *   (マイコンボ ・タグは出さない＝専用画面で直す)。省略時は `full`(今の形)。
   */
  variant?: "full" | "inline";
}) {
  const { t } = useTranslation();
  const { currentMyComboStatus, handleMyComboStatusChange, statusTagsLoading } = myComboStatus;
  if (variant === "inline") {
    return (
      <div data-seq-section="memo" data-testid="combo-editor-memo-section">
        <Field stacked label={t("comboEditor.field.memo")}>
          <Textarea
            rows={2}
            maxLength={MAX_COMBO_MEMO_LENGTH}
            data-testid="combo-editor-memo"
            value={value.memo}
            onChange={(e) => set("memo", e.target.value)}
            placeholder={t("comboEditor.placeholder.memo")}
          />
        </Field>
      </div>
    );
  }
  return (
    <div data-seq-section="memo">
    <CollapsibleFieldset
      legend={t("comboEditor.section.memo")}
      contentClassName="space-y-4"
      data-testid="combo-editor-memo-section"
      open={open}
      onOpenChange={onOpenChange}
    >
      {/* ★★M24-12: エディタではボタン群にする(選択肢 4 個＝10 以下)。
          ★共有部品 `MyComboStatusSelect` はそのまま残す——コンボ一覧の行
            (ComboTableRow)が同じ部品を使っており、一覧は本サブの対象外である。
          ★並び順は現状のまま(使用中 / 練習中 / 頻度低下 / 外す)。開発者の
            「中立を一番左・既定に」の指示は状況の 4 欄が対象であり、この欄の
            「マイコンボから外す」は中立ではなく意味のある操作である。 */}
      <Field label={t("comboEditor.field.myCombo")}>
        <OptionButtonGroup
          mode="single"
          ariaLabel={t("comboEditor.field.myCombo")}
          testIdPrefix="combo-editor-mycombo-status"
          options={mycomboStatusButtonOptions(t)}
          narrowColumns={2}
          value={currentMyComboStatus}
          disabled={statusTagsLoading}
          onChange={(v) => handleMyComboStatusChange(v as MyComboStatus | "")}
        />
      </Field>

      {/* ★★M24-12(§4.11): 順送りで到達したら候補を開く。Tab の素通りでは開かない。 */}
      <Field label={t("comboEditor.field.tags")} openOnArrival>
        <TagSelector
          selectedTagIds={value.tagIds}
          onChange={(ids) => set("tagIds", ids)}
          excludeCategories={[TAG_CATEGORY_MYCOMBO_STATUS]}
          onCreateTag={onCreateTag}
          creating={tagCreating}
        />
      </Field>

      {/* ★★M24-12: メモを節の末尾(タグの下)へ移した(2026-08-28 開発者指示)。
          ★メモは基本情報タブの最後の項目になる(M44-03 でも変わらない)。第 3 段で入れるキーボードの順送りは
            メモ欄で無効化する(Enter は改行・↓ はカーソル移動)ため、
            「順送りが効かない唯一の欄」が末尾に来る形になり、そこからの出口
            (★M48-02 からはタブの移動の群「1 前 ／ 2 次 ／ 3 レシピ」)がそのままタブの導線になる。 */}
      <Field label={t("comboEditor.field.memo")}>
        <Textarea
          rows={3}
          maxLength={MAX_COMBO_MEMO_LENGTH}
          data-testid="combo-editor-memo"
          value={value.memo}
          onChange={(e) => set("memo", e.target.value)}
          placeholder={t("comboEditor.placeholder.memo")}
        />
      </Field>

      {/* ★★M48-02(CHANGE-247 g): メモ欄の直後の「レシピへ」ボタンは、全タブ共通の
          「1 前 ／ 2 次 ／ 3 レシピ」(ComboEditor の EditorTabNav)へ置き換えた。
          ★メモ欄は順送りを無効にしてある唯一の欄であり、そこからの出口(Tab で届く次の
            停止点)はその群である。 */}
    </CollapsibleFieldset>
    </div>
  );
}

/** リンク ・動画パス ・画像パスの節。値は親が持つ。 */
export function LinksSection({
  value,
  set,
  open,
  onOpenChange,
}: {
  value: BasicFieldsValue;
  set: SetBasicField;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  return (
    <div data-seq-section="links">
    <CollapsibleFieldset
      legend={t("comboEditor.section.links")}
      contentClassName="space-y-4"
      data-testid="combo-editor-links-section"
      open={open}
      onOpenChange={onOpenChange}
    >
      {/* M17-01: メディア 3 フィールド(文字列参照まで・形式強制なし)。空入力での保存=クリア。 */}
      <Field label={t("comboEditor.field.link")}>
        <Input
          type="text"
          maxLength={MAX_COMBO_MEDIA_LENGTH}
          data-testid="combo-editor-link"
          value={value.link}
          onChange={(e) => set("link", e.target.value)}
          placeholder={t("comboEditor.placeholder.link")}
        />
      </Field>

      <Field label={t("comboEditor.field.videoPath")}>
        <Input
          type="text"
          maxLength={MAX_COMBO_MEDIA_LENGTH}
          data-testid="combo-editor-video-path"
          value={value.videoPath}
          onChange={(e) => set("videoPath", e.target.value)}
          placeholder={t("comboEditor.placeholder.videoPath")}
        />
      </Field>

      <Field label={t("comboEditor.field.imagePath")}>
        <Input
          type="text"
          maxLength={MAX_COMBO_MEDIA_LENGTH}
          data-testid="combo-editor-image-path"
          value={value.imagePath}
          onChange={(e) => set("imagePath", e.target.value)}
          placeholder={t("comboEditor.placeholder.imagePath")}
        />
      </Field>

    </CollapsibleFieldset>
    </div>
  );
}
