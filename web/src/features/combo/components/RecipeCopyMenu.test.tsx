import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";

import "@/lib/i18n";
import { copyPlainText } from "@/features/combo-io/clipboard";

import { resetRecipeCopyOptions } from "../hooks/useRecipeCopyOptions";
import type { RecipeCopyOptions } from "../recipeCopyText";
import RecipeCopyMenu from "./RecipeCopyMenu";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/features/combo-io/clipboard", () => ({ copyPlainText: vi.fn() }));

const copyMock = vi.mocked(copyPlainText);

// ★読み上げ名は「見える文言: 何をコピーするか」(見える文言を含める＝WCAG 2.5.3。レビュー 低-1)。
const BUTTON = "文字コピー: コンボ #1 のレシピ";
const MENU = "コピーする中身を選ぶ: コンボ #1 のレシピ";

/** 中身を見分けられる文字を返す(レシピ ＋ チェックした項目の名前)。 */
function getText(o: RecipeCopyOptions): string {
  return ["RECIPE", o.situation && "SITUATION", o.numbers && "NUMBERS", o.memo && "MEMO"]
    .filter(Boolean)
    .join("\n");
}

function renderMenu(props: Partial<Parameters<typeof RecipeCopyMenu>[0]> = {}) {
  return render(
    <RecipeCopyMenu getText={getText} target="コンボ #1 のレシピ" variant="compact" {...props} />,
  );
}

describe("RecipeCopyMenu", () => {
  beforeEach(() => {
    resetRecipeCopyOptions();
    copyMock.mockReset();
    copyMock.mockResolvedValue(undefined);
    vi.mocked(toast.success).mockReset();
    vi.mocked(toast.error).mockReset();
  });
  afterEach(() => resetRecipeCopyOptions());

  it("文字の部分を押すとメニューを出さずに、既定(レシピだけ)ですぐコピーし、成功を知らせる", async () => {
    const user = userEvent.setup();
    renderMenu();
    await user.click(screen.getByRole("button", { name: BUTTON }));
    expect(copyMock).toHaveBeenCalledWith("RECIPE");
    expect(screen.queryByRole("menu")).toBeNull();
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("レシピをコピーしました"));
  });

  it("▾ でチェックを切り替えると、次の 1 回の操作がその中身でコピーする(メニューは開いたまま)", async () => {
    const user = userEvent.setup();
    renderMenu();
    await user.click(screen.getByRole("button", { name: MENU }));
    await user.click(screen.getByRole("menuitemcheckbox", { name: "キャラ・状況" }));
    await user.click(screen.getByRole("menuitemcheckbox", { name: "備考" }));
    expect(screen.queryByRole("menu")).not.toBeNull();
    await user.click(screen.getByRole("menuitem", { name: "この中身でコピー" }));
    expect(copyMock).toHaveBeenLastCalledWith("RECIPE\nSITUATION\nMEMO");
    await user.click(screen.getByRole("button", { name: BUTTON }));
    expect(copyMock).toHaveBeenLastCalledWith("RECIPE\nSITUATION\nMEMO");
  });

  it("選んだ中身は別の口とも共有する(覚えるのはアプリを開いている間だけ＝ストレージに書かない)", async () => {
    const user = userEvent.setup();
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    render(
      <>
        <RecipeCopyMenu getText={getText} target="A" variant="compact" testId="a" />
        <RecipeCopyMenu getText={getText} target="B" variant="compact" testId="b" />
      </>,
    );
    await user.click(screen.getByRole("button", { name: "コピーする中身を選ぶ: A" }));
    await user.click(screen.getByRole("menuitemcheckbox", { name: "数値(ダメージ・ゲージ等)" }));
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "文字コピー: B" }));
    expect(copyMock).toHaveBeenLastCalledWith("RECIPE\nNUMBERS");
    expect(setItem).not.toHaveBeenCalled();
    setItem.mockRestore();
  });

  it("書き込めなければ理由のわかる失敗を知らせる", async () => {
    copyMock.mockRejectedValue(new Error("denied"));
    const user = userEvent.setup();
    renderMenu();
    await user.click(screen.getByRole("button", { name: BUTTON }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "クリップボードへ書き込めませんでした(ブラウザが許可していません)",
      ),
    );
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("レシピが無ければ押せない", () => {
    renderMenu({ getText: () => null });
    const disabled = (name: string) =>
      (screen.getByRole("button", { name }) as HTMLButtonElement).disabled;
    expect(disabled(BUTTON)).toBe(true);
    expect(disabled(MENU)).toBe(true);
  });

  it("押しても親(行 ・項目)の既定の動きを起こさない(クリック ・Enter ・メニューの操作)", async () => {
    const user = userEvent.setup();
    const onParentClick = vi.fn();
    const onParentKeyDown = vi.fn();
    render(
      <div onClick={onParentClick} onKeyDown={onParentKeyDown}>
        <RecipeCopyMenu getText={getText} target="親の中" variant="compact" />
      </div>,
    );
    await user.click(screen.getByRole("button", { name: "文字コピー: 親の中" }));
    screen.getByRole("button", { name: "文字コピー: 親の中" }).focus();
    await user.keyboard("{Enter}");
    await user.click(screen.getByRole("button", { name: "コピーする中身を選ぶ: 親の中" }));
    await user.click(screen.getByRole("menuitemcheckbox", { name: "備考" }));
    expect(onParentClick).not.toHaveBeenCalled();
    expect(onParentKeyDown).not.toHaveBeenCalled();
  });

  it("口はアイコンだけ(見える文字は無い)。読み上げ名は口の語で始まり、行を見分ける語が続く(一覧＝短い語 ・詳細＝長い語)", () => {
    // ★M69-01(手動確認を受けた開発者の決定): 全面でアイコンだけにした。旧は見える文字「文字コピー」を持っていた。
    const { unmount } = renderMenu();
    const button = screen.getByRole("button", { name: BUTTON });
    expect(button.textContent).toBe("");
    expect(button.querySelector("svg")).not.toBeNull();
    unmount();
    renderMenu({ variant: "detail" });
    expect(screen.getByRole("button", { name: "文字でコピー: コンボ #1 のレシピ" }).textContent).toBe("");
  });
});
