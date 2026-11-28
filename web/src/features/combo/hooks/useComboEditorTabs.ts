import { useEffect, useMemo, useRef, useState, type RefObject } from "react";

import { scopeDomId } from "@/lib/dom-id-scope";

import { comboEditorPanelIdBase } from "../comboEditorConstants";
import { firstItemInPanel, lastItemInPanel } from "../comboEditorPanelFocus";
import { isSupportedState, type CustomStateDef } from "../customStates";
import { COMBO_EDITOR_TABS, type ComboEditorTab } from "../editorTabs";

/**
 * 入力のタブ(開いているタブ ・見せるタブ ・下の群での移動とフォーカス)。
 * 出し分けは呼び手が CSS で行う(パネルはアンマウントしない)。
 */
export function useComboEditorTabs(
  customStateDefs: CustomStateDef[],
  rootRef: RefObject<HTMLElement | null>,
  idPrefix: string | null,
  isInline = false,
  initialTab: ComboEditorTab | null = null,
  tabsReady = true,
) {
  // ★★M56-01: 探すのは自分のフォーム(rootRef)の中だけである。document 全体を探すと、
  //   1 画面にフォームが 2 つあるとき先に見つかった方(他のフォーム)へフォーカスが移る。
  //   ★id は範囲の接頭辞を付けて作る(専用画面では接頭辞が無く、今の id のまま)。
  //   ★接頭辞は引数で受ける——本フックを呼ぶ ComboEditor は、範囲の Provider を自分で張る側であり
  //     (Provider の外に居る)、context では読めない。
  const findPanel = (tab: ComboEditorTab) =>
    rootRef.current?.querySelector<HTMLElement>(
      `[id="${scopeDomId(idPrefix, comboEditorPanelIdBase(tab))}"]`,
    ) ?? null;
  // ★★M24-12: どの幅でも出すタブ。M24-04 は lg 未満だけに出していたが、幅による
  //   分岐は本サブで消えた(CHANGE-138 §2「lg 以上の枝をタブへ寄せる」)。
  //   ★機構そのものは M24-04 のまま——出し分けは CSS で行い、アンマウントしない。
  //   ★状態は保存しない(ブラウザストレージの新キーを作っていない)。
  // ★★M58-01(§4.4): コンボ詳細の「直す」から、指したタブで開く(`?tab=`)。
  //   ★指さないとき(initialTab=null)は今のまま "basic" で始まる。
  //   ★キャラ固有状態のタブは、キャラの定義が届くまで出ているか分からない(customStateDefs が空)。
  //     ⇒ 定義が届く(tabsReady)まで待ち、届いた時点でタブが在れば開く。無ければ基本情報のまま。
  //     ★利用者がその前にタブを動かしたら、待っていた指定は捨てる。
  const [activeTab, setActiveTabState] = useState<ComboEditorTab>(
    initialTab && initialTab !== "customStates" ? initialTab : "basic",
  );
  const pendingInitialTab = useRef<ComboEditorTab | null>(
    initialTab === "customStates" ? initialTab : null,
  );
  const setActiveTab = (tab: ComboEditorTab) => {
    pendingInitialTab.current = null;
    setActiveTabState(tab);
  };

  // ★★M48-02 追補(開発者の手動確認 2026-09-26): 下のタブの移動の群(1 前 ／ 2 次 ／ 3 レシピ)で
  //   移ったら、画面を先頭へ戻し(★M56-02: inline はフォームの先頭へ)、移った先のタブの一番上の項目へフォーカスする。
  //   ★上のタブ見出しのクリックは今のまま(setActiveTab だけ。開発者の回答＝「下の群だけ」)。
  //   ★パネルは CSS の hidden で出し分けているため、描画の後(次のフレーム)に探す。
  // ★★M48-02 追補②: 最後の欄から ↓ ／ Enter で群へ進む(群の受け手＝押せる「次」→「レシピ」→「前」)。
  //   群で ↑ を押すと、いまのタブの最後の欄へ戻る(対の操作)。
  const focusTabNav = () => {
    rootRef.current
      ?.querySelector<HTMLElement>('[data-testid="combo-editor-tab-nav"] [tabindex="0"]')
      ?.focus();
  };
  const handleNavBack = () => {
    const panel = findPanel(activeTab);
    if (panel) lastItemInPanel(panel)?.focus();
  };

  const handleNavSelect = (tab: ComboEditorTab) => {
    setActiveTab(tab);
    requestAnimationFrame(() => {
      const panel = findPanel(tab);
      if (panel) firstItemInPanel(panel)?.focus({ preventScroll: true });
      // ★★M56-02(§4.3-4): inline(一覧の中のフォーム)では画面の先頭へ飛ばさず、フォームの先頭へ寄せる
      //   ——一覧の上の方の行を直しているのでなければ、画面の先頭は別の行と絞り込みの欄である。
      if (isInline) rootRef.current?.scrollIntoView?.({ block: "start" });
      else window.scrollTo({ top: 0 });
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
    const pending = pendingInitialTab.current;
    if (pending && tabsReady) {
      pendingInitialTab.current = null;
      if (visibleTabs.includes(pending)) {
        setActiveTabState(pending);
        return;
      }
    }
    if (!visibleTabs.includes(activeTab)) setActiveTabState("basic");
  }, [visibleTabs, activeTab, tabsReady]);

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
