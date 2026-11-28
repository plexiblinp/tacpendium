import { useTranslation } from "react-i18next";

import { PUNISH_SEARCH_LOCK_REASON_KEY } from "@/constants/punish";
import { useScopedDomId } from "@/lib/dom-id-scope";

import type { BasicFieldsSection, BasicFieldsValue } from "../basicFieldsValue";
import { comboEditorPanelIdBase } from "../comboEditorConstants";
import type { CustomStateDef } from "../customStates";
import { COMBO_EDITOR_TAB_LABEL_KEYS, type ComboEditorTab } from "../editorTabs";
import { ComboEditorBasicFields } from "./ComboEditorBasicFields";

interface Props {
  tab: Exclude<ComboEditorTab, "recipe">;
  sections: readonly BasicFieldsSection[];
  activeTab: ComboEditorTab;
  basic: BasicFieldsValue;
  customStateDefs: CustomStateDef[];
  setBasic: (value: BasicFieldsValue) => void;
  handleCreateTag: (name: string) => Promise<number | null>;
  tagCreating: boolean;
  isPunishSearchContext: boolean;
  focusTabNav: () => void;
}

// ★★M44-03(CHANGE-240): 入力タブ(レシピ以外)のパネル。同じ部品を、描く節を絞って描く。
//   ★★出し分けは CSS(hidden)で行い、アンマウントしない(M24-04 の機構のまま)
//     ——5 タブにしても、タブを切り替えて入力が消える経路は増えない。
//   ★値(basic)は親に在り、各インスタンスは同じ value / onChange を共有する。
/** 入力タブ(レシピ以外)の 1 枚のパネル。描く節を sections で絞る。 */
export function ComboEditorFieldsPanel({
  tab,
  sections,
  activeTab,
  basic,
  customStateDefs,
  setBasic,
  handleCreateTag,
  tagCreating,
  isPunishSearchContext,
  focusTabNav,
}: Props) {
  const { t } = useTranslation();
  const panelId = useScopedDomId(comboEditorPanelIdBase(tab));
  return (
    <div
      role="tabpanel"
      id={panelId}
      // ★aria-labelledby ではなく aria-label である——タブ見出しは M24-04 当時
      //   lg 以上で隠れており、隠れた要素を参照するラベルは読み上げに乗らなかった。
      //   ★M24-12 で見出しは常に出るようになったが、aria-label のままにしてある
      //     ——読み上げ結果は変わらず、変える理由が無い。
      aria-label={t(COMBO_EDITOR_TAB_LABEL_KEYS[tab])}
      data-testid={`combo-editor-panel-${tab}`}
      className={activeTab === tab ? "" : "hidden"}
    >
      <ComboEditorBasicFields
        value={basic}
        customStateDefs={customStateDefs}
        onChange={setBasic}
        onCreateTag={handleCreateTag}
        tagCreating={tagCreating}
        hitTypeLockedReason={
          isPunishSearchContext ? t(PUNISH_SEARCH_LOCK_REASON_KEY) : undefined
        }
        // ★★M24-12(§4.10): 末尾配置は廃止。★M48-02 で置き場は保存ボタンの行へ移した。
        showDraftToggle={false}
        sections={sections}
        onSequenceEnd={focusTabNav}
        // ★M48-02(CHANGE-247 g): 基本情報タブの「レシピへ」ボタンは、全タブ共通の
        //   「1 前 ／ 2 次 ／ 3 レシピ」(EditorTabNav)へ置き換えた。
      />
    </div>
  );
}
