import { useTranslation } from "react-i18next";

import { scopeDomId, useDomIdScope } from "@/lib/dom-id-scope";
import { cn } from "@/lib/utils";

import { comboEditorPanelIdBase, comboEditorTabIdBase } from "../comboEditorConstants";
import {
  COMBO_EDITOR_TAB_LABEL_KEYS,
  type ComboEditorTab,
} from "../editorTabs";

interface Props {
  visibleTabs: readonly ComboEditorTab[];
  activeTab: ComboEditorTab;
  tabErrorCounts: Record<ComboEditorTab, number>;
  setActiveTab: (tab: ComboEditorTab) => void;
}

/** 入力のタブの見出しの列(保存に失敗したときは、エラーのあるタブに件数を出す)。 */
export function ComboEditorTabList({
  visibleTabs,
  activeTab,
  tabErrorCounts,
  setActiveTab,
}: Props) {
  const { t } = useTranslation();
  const idScope = useDomIdScope();
  return (
    <>
      {/* ★★M44-03(CHANGE-240・2026-09-23 開発者選択): 5 タブにした。
          - 基本情報 …… 基本情報 / マイコンボ・タグ・メモ
          - キャラ固有状態 …… (状態を持たないキャラではタブごと出さない)
          - レシピ …… レシピ / セットプレイ
          - 起き攻め
          - リンク・メディア …… リンク / 動画パス / 画像パス
          ★M24-12(CHANGE-138) で幅による分岐を消し、どの幅でも同じタブにした。
          ★M24-04 は「lg 未満だけタブ / lg 以上は 2 カラム ＋ メタデータを隠す」で
            着地していた。理由は E2E の被害範囲だったが、本サブはその被害を承知の
            うえで踏み込む(D-580)。「メタデータを隠す」は役割が消えたので撤去した
            ——タブに分けた時点でレシピタブは全幅であり、SM-118 の要求
            「隠したぶん、もう一方が広がってほしい」は満たされる。
          ★★DOM は 1 つで、出し分けは CSS で行う——タブを切り替えても入力は
            アンマウントされないため、原理的に消えない(M24-04 の機構のまま)。 */}
      <div
        role="tablist"
        aria-label={t("comboEditor.inputTabsAria")}
        // ★M44-03(レビュー 中-1): 5 タブは幅 390 で 1 行に収まらない(約 510px 要る)。
        //   ⇒ 見出しは折り返さず、タブ列を横スクロールさせる(開発者が選んだモックと同じ形)。
        // ★★M48-02(CHANGE-247 g・(b)): overflow-y-hidden を足した。タブの -mb-0.5 が
        //   2px ぶん縦にはみ出し(実測 31/33px)、overflow-x-auto に引きずられて縦も auto に
        //   なるため、全タブ・全幅でタブ列の右端に縦スクロールのボタンが出ていた。
        //   ★はみ出しは overflow の境界(padding box)で既に切れていたので、見た目は変わらない。
        className="flex gap-1 overflow-x-auto overflow-y-hidden border-b-2 border-border"
      >
        {visibleTabs.map((tab) => {
          const active = activeTab === tab;
          const errorCount = tabErrorCounts[tab];
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              id={scopeDomId(idScope, comboEditorTabIdBase(tab))}
              aria-selected={active}
              aria-controls={scopeDomId(idScope, comboEditorPanelIdBase(tab))}
              data-testid={`combo-editor-tab-${tab}`}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "-mb-0.5 shrink-0 whitespace-nowrap rounded-t-md border border-b-0 px-3 py-1.5 text-sm font-medium",
                active
                  ? "border-info-border bg-info-subtle text-info"
                  : "border-transparent text-muted-foreground",
              )}
            >
              {t(COMBO_EDITOR_TAB_LABEL_KEYS[tab])}
              {errorCount > 0 && (
                <span
                  data-testid={`combo-editor-tab-errors-${tab}`}
                  className="ml-1.5 inline-block rounded-full bg-destructive px-1.5 text-xs font-bold text-destructive-foreground"
                >
                  {errorCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}
