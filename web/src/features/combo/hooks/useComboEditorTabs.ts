import { useEffect, useMemo, useState } from "react";

import { firstItemInPanel, lastItemInPanel } from "../comboEditorPanelFocus";
import { isSupportedState, type CustomStateDef } from "../customStates";
import { COMBO_EDITOR_TABS, type ComboEditorTab } from "../editorTabs";

/**
 * 入力のタブ(開いているタブ ・見せるタブ ・下の群での移動とフォーカス)。
 * 出し分けは呼び手が CSS で行う(パネルはアンマウントしない)。
 */
export function useComboEditorTabs(customStateDefs: CustomStateDef[]) {
  // ★★M24-12: どの幅でも出すタブ。M24-04 は lg 未満だけに出していたが、幅による
  //   分岐は本サブで消えた(CHANGE-138 §2「lg 以上の枝をタブへ寄せる」)。
  //   ★機構そのものは M24-04 のまま——出し分けは CSS で行い、アンマウントしない。
  //   ★状態は保存しない(ブラウザストレージの新キーを作っていない)。
  const [activeTab, setActiveTab] = useState<ComboEditorTab>("basic");

  // ★★M48-02 追補(開発者の手動確認 2026-09-26): 下のタブの移動の群(1 前 ／ 2 次 ／ 3 レシピ)で
  //   移ったら、画面を先頭へ戻し、移った先のタブの一番上の項目へフォーカスする。
  //   ★上のタブ見出しのクリックは今のまま(setActiveTab だけ。開発者の回答＝「下の群だけ」)。
  //   ★パネルは CSS の hidden で出し分けているため、描画の後(次のフレーム)に探す。
  // ★★M48-02 追補②: 最後の欄から ↓ ／ Enter で群へ進む(群の受け手＝押せる「次」→「レシピ」→「前」)。
  //   群で ↑ を押すと、いまのタブの最後の欄へ戻る(対の操作)。
  const focusTabNav = () => {
    document
      .querySelector<HTMLElement>('[data-testid="combo-editor-tab-nav"] [tabindex="0"]')
      ?.focus();
  };
  const handleNavBack = () => {
    const panel = document.getElementById(`combo-editor-panel-${activeTab}`);
    if (panel) lastItemInPanel(panel)?.focus();
  };

  const handleNavSelect = (tab: ComboEditorTab) => {
    setActiveTab(tab);
    requestAnimationFrame(() => {
      const panel = document.getElementById(`combo-editor-panel-${tab}`);
      if (panel) firstItemInPanel(panel)?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    });
  };

  // ★★M44-03(CHANGE-240): キャラ固有状態を持たないキャラでは、そのタブを出さない
  //   (空のタブを見せない。指示書 §4.1 の推し)。
  //   ★判定は節の描画(ComboEditorBasicFields)と同じ isSupportedState を使う
  //     ——判定を 2 つ作ると「タブはあるのに中身が空」が起きうる。
  const hasCustomStatesTab = customStateDefs.some(isSupportedState);
  const visibleTabs = useMemo(
    () =>
      COMBO_EDITOR_TABS.filter(
        (tab) => tab !== "customStates" || hasCustomStatesTab,
      ),
    [hasCustomStatesTab],
  );
  // ★開いているタブが消えたら(状態を持たないキャラへ切り替えた等)基本情報へ戻す。
  //   値は親の basic に在るため、タブが消えても入力は失われない。
  useEffect(() => {
    if (!visibleTabs.includes(activeTab)) setActiveTab("basic");
  }, [visibleTabs, activeTab]);

  return {
    activeTab,
    setActiveTab,
    focusTabNav,
    handleNavBack,
    handleNavSelect,
    hasCustomStatesTab,
    visibleTabs,
  };
}
