import type { KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";
import {
  adjacentTabs,
  COMBO_EDITOR_TAB_LABEL_KEYS,
  type ComboEditorTab,
} from "../editorTabs";
import { indexForShortcutKey, shortcutKeyForIndex } from "../optionButtons";

// ★★M48-02(CHANGE-247 g・#19 の残課題・開発者の選択 2026-09-26): タブの切り替えの導線。
//   開発者の逐語＝「下部のボタン(今は基本情報にある『レシピ』のみ)に、1 前、2 次、3 レシピ
//   を用意して、そこにフォーカスが当たっている(青色の帯が出ている)時に数字入力で遷移」
//   「タブの場合、フォーカスを一々戻さないといけないので面倒」
//   「自然にそのタブの最後の項目の次にタブ遷移できるボタンがあるとありがたい」。
//
// ★★置き場: 入力タブのパネル群の直後に 1 つだけ描く。隠れたパネル(CSS の hidden)は
//   Tab の順送りから外れるため、**いま見ているタブの最後の項目の次**に届く。
//   ★パネルごとに描かないのは、同じ testid が隠れたパネルに複数残るからである。
//
// ★★数字キーは**この群にフォーカスがあるときだけ**効く(OptionButtonGroup と同じ形)。
//   document 全体では奪わない——数値欄への入力と、仮想コントローラのキー割り当て
//   (keyboard-bindings-v1・window の capture 段)を守るため。
//   ★番号は固定(1＝前・2＝次・3＝レシピ)。押せないものは disabled にして番号をずらさない
//     ——タブによって同じ数字が別の行き先になると、指が覚えられない。

interface Props {
  visibleTabs: readonly ComboEditorTab[];
  activeTab: ComboEditorTab;
  onSelect: (tab: ComboEditorTab) => void;
  /** ★M48-02 追補②: 群で ↑ を押したとき(呼び出し側がいまのタブの最後の欄へ戻す)。 */
  onBackToFields?: () => void;
}

interface NavItem {
  key: "prev" | "next" | "recipe";
  label: string;
  target: ComboEditorTab | null;
  testId: string;
}

export function EditorTabNav({
  visibleTabs,
  activeTab,
  onSelect,
  onBackToFields,
}: Props) {
  const { t } = useTranslation();
  const { prev, next } = adjacentTabs(visibleTabs, activeTab);

  const items: NavItem[] = [
    {
      key: "prev",
      label: prev
        ? t("comboEditor.tabNav.prevTo", { tab: t(COMBO_EDITOR_TAB_LABEL_KEYS[prev]) })
        : t("comboEditor.tabNav.prev"),
      target: prev,
      testId: "combo-editor-tab-nav-prev",
    },
    {
      key: "next",
      label: next
        ? t("comboEditor.tabNav.nextTo", { tab: t(COMBO_EDITOR_TAB_LABEL_KEYS[next]) })
        : t("comboEditor.tabNav.next"),
      target: next,
      testId: "combo-editor-tab-nav-next",
    },
    {
      key: "recipe",
      label: t(COMBO_EDITOR_TAB_LABEL_KEYS.recipe),
      target: activeTab === "recipe" ? null : "recipe",
      // ★M24-12 の「レシピへ」ボタンの testid を引き継ぐ(E2E が指している)。
      testId: "combo-editor-go-to-recipe",
    },
  ];

  // roving tabindex の受け手: 押せる「次」→ 押せる「レシピ」→ 押せる「前」の順。
  //   ★群全体を順送りの 1 停止にする(OptionButtonGroup と同じ)。
  const rovingKey =
    (["next", "recipe", "prev"] as const).find(
      (k) => items.find((it) => it.key === k)?.target !== null,
    ) ?? "next";

  // ★★M48-02 追補(開発者の手動確認 2026-09-26): 移った後のフォーカスと画面の位置は
  //   呼び出し側(ComboEditor)が決める——「画面を先頭へ、移った先のタブの一番上の項目へ
  //   フォーカス」。⇒ 本部品は群へフォーカスを戻さない(旧: 押したボタンに残していた)。
  const go = (target: ComboEditorTab | null) => {
    if (target === null) return;
    onSelect(target);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // ★他のハンドラが自分のキーとして扱ったなら触らない(OptionButtonGroup と同じ)。
    if (event.defaultPrevented) return;
    // ★修飾キー付きはブラウザ/OS の割当なので奪わない。
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    // ★M48-02 追補②: 最後の欄から ↓ ／ Enter で来た群から、↑ で欄へ戻る(対の操作)。
    if (event.key === "ArrowUp" && onBackToFields) {
      event.preventDefault();
      onBackToFields();
      return;
    }
    const index = indexForShortcutKey(event.key);
    if (index === null || index >= items.length) return;
    event.preventDefault();
    go(items[index].target);
  };

  return (
    <div
      role="group"
      aria-label={t("comboEditor.tabNav.groupAria")}
      data-testid="combo-editor-tab-nav"
      onKeyDown={handleKeyDown}
      // ★M48-02 追補: フォーカスがあるときは他の欄と同じ青い帯(focus-within:bg-info-subtle)を出す。
      className="flex flex-wrap justify-end gap-2 rounded-md px-2 py-1.5 focus-within:bg-info-subtle"
    >
      {items.map((item, index) => {
        const shortcut = shortcutKeyForIndex(index);
        return (
          <button
            key={item.key}
            type="button"
            data-nav-index={index}
            data-testid={item.testId}
            tabIndex={item.key === rovingKey ? 0 : -1}
            // ★数字の手掛かり(下の span)は aria-hidden なので、キーの存在は属性で伝える。
            aria-keyshortcuts={shortcut ?? undefined}
            disabled={item.target === null}
            onClick={() => go(item.target)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded border px-3 py-1.5 text-sm font-semibold",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              "disabled:cursor-not-allowed disabled:opacity-40",
              "border-info-border bg-info-subtle text-info hover:bg-info/15",
            )}
          >
            {shortcut && (
              <span
                aria-hidden="true"
                className="rounded border border-info-border px-1 font-mono text-[10px] leading-tight text-info"
              >
                {shortcut}
              </span>
            )}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
