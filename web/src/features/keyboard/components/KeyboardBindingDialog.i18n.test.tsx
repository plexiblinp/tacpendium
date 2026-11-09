// M51-02a: キー登録ダイアログ ・キーボードの状態表示の言語（ja は移す前の文言 ・en は英語）。

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";

import { createEmptyBindings, withBinding } from "../types";
import type { KeyboardBindings } from "../types";
import KeyboardBindingDialog from "./KeyboardBindingDialog";
import KeyboardStatusControl from "./KeyboardStatusControl";

const mockKeyboard = vi.hoisted(() => ({ registered: false }));

vi.mock("@/features/physical-input/PhysicalInputProvider", () => ({
  usePhysicalInputContext: () => ({
    available: true,
    keyboard: {
      registered: mockKeyboard.registered,
      bindings: { version: 1, moves: {}, actions: {} },
      saveBindings: () => true,
      clearBindings: () => {},
      setCapturing: () => {},
    },
  }),
}));

function renderDialog(
  bindings: KeyboardBindings = createEmptyBindings(),
  onSave: (b: KeyboardBindings) => boolean = () => true,
) {
  return render(
    <KeyboardBindingDialog
      open
      onOpenChange={() => {}}
      bindings={bindings}
      onSave={onSave}
      onClear={() => {}}
      onCapturingChange={() => {}}
    />,
  );
}

function press(code: string, key = code, modifiers: Record<string, boolean> = {}) {
  fireEvent.keyDown(window, { code, key, ...modifiers });
}

function text(testId: string): string {
  return screen.getByTestId(testId).textContent ?? "";
}

const JA_EXCLUSION: Array<[string, string, Record<string, boolean>, string]> = [
  ["F5", "F5", {}, "ファンクションキーは、ブラウザや OS が先に使うため登録できません（別のキーを押してください）"],
  ["MetaLeft", "Meta", {}, "Windows キー / Command キーは、OS が先に使うため登録できません（別のキーを押してください）"],
  ["ShiftLeft", "Shift", {}, "Ctrl / Alt / Shift などの修飾キー単体は登録できません（別のキーを押してください）"],
  ["Tab", "Tab", {}, "Tab / Esc は画面の操作（フォーカス移動・ダイアログを閉じる）に使うため登録できません"],
  ["Enter", "Enter", {}, "Enter は画面上のボタンの実行に使うため登録できません（別のキーを押してください）"],
  ["PrintScreen", "PrintScreen", {}, "このキーは OS やブラウザの専用キーのため登録できません（別のキーを押してください）"],
  ["KeyJ", "j", { ctrlKey: true }, "Ctrl / Alt / Command を押しながらのキーは、ブラウザの操作と重なるため登録できません"],
];

describe("M51-02a KeyboardBindingDialog の言語", () => {
  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  it("ja: 見出し ・説明 ・案内 ・ボタンが今の文言で出る", async () => {
    await i18n.changeLanguage("ja");
    renderDialog();
    const dialog = screen.getByTestId("recipe-keyboard-dialog");
    expect(dialog.textContent).toContain("キーボード設定");
    expect(dialog.textContent).toContain(
      "案内されたキーを 1 つずつ押してください。キーボードは既定の割当を持たないため、 ここで登録したキーだけが使えます。途中でやめても、ここまでの内容は保存できます。",
    );
    expect(text("recipe-keyboard-step-up")).toBe(
      "必須 ／ 技上に割り当てるキーを 1 度押してくださいこのキーは飛ばす",
    );
    expect(dialog.textContent).toContain("登録した内容");
    expect(text("recipe-keyboard-assigned-up")).toBe("未登録");
    for (const label of ["保存する", "やめる", "すべて消す"]) {
      expect(screen.getByRole("button", { name: label })).toBeTruthy();
    }
    expect(screen.getAllByRole("button", { name: "取り直す" }).length).toBe(17);
  });

  it("ja: 除外の理由 7 通りが今の文言で出る", async () => {
    await i18n.changeLanguage("ja");
    renderDialog();
    for (const [code, key, mods, message] of JA_EXCLUSION) {
      press(code, key, mods);
      const label = code === "KeyJ" ? "J" : key === "Meta" ? "MetaLeft" : key === "Shift" ? "ShiftLeft" : code;
      expect(text("recipe-keyboard-excluded")).toBe(`「${label}」は登録できません${message}閉じる`);
      fireEvent.click(screen.getByTestId("recipe-keyboard-excluded-dismiss"));
    }
  });

  it("ja: 二重割当 ・取り直し ・操作の対象 ・保存失敗 ・終了", async () => {
    await i18n.changeLanguage("ja");
    renderDialog(createEmptyBindings(), () => false);
    press("KeyW", "w");
    press("KeyW", "w");
    expect(text("recipe-keyboard-conflict")).toBe(
      "「W」は「上」に割り当て済みです上書きすると「上」の割当は外れます。上書きするやめる",
    );
    fireEvent.click(screen.getByTestId("recipe-keyboard-conflict-cancel"));

    fireEvent.click(screen.getByTestId("recipe-keyboard-retake-delete"));
    expect(text("recipe-keyboard-step-delete")).toBe(
      "任意（使わないなら飛ばせます） ／ 操作（技は出ません）削除に割り当てるキーを 1 度押してくださいこのキーは飛ばす",
    );
    press("Numpad4", "Unidentified");
    expect(text("recipe-keyboard-assigned-delete")).toBe("テンキー4");
    expect(text("recipe-keyboard-retaken-notice")).toBe("「削除」を取り直しました。");
    expect(text("recipe-keyboard-finished")).toBe(
      "案内は以上です。「保存する」で確定してください。",
    );
    expect(text("recipe-keyboard-retake-command-mode")).toBe("取り直す");

    fireEvent.click(screen.getByTestId("recipe-keyboard-save"));
    expect(text("recipe-keyboard-save-failed")).toBe(
      "保存できませんでした（ブラウザの保存領域が使えない可能性があります）。 この画面を閉じるまでは、いまの設定のまま入力できます。",
    );
  });

  it("en: 案内 ・除外 ・二重割当 ・キー名が英語で出る", async () => {
    await i18n.changeLanguage("en");
    renderDialog(withBinding(createEmptyBindings(), "save", { code: "Numpad5", label: "テンキー5" }));
    expect(screen.getByTestId("recipe-keyboard-dialog").textContent).toContain("Keyboard settings");
    expect(text("recipe-keyboard-step-up")).toBe(
      "Required / MoveUpPress the key to assign onceSkip this key",
    );
    expect(text("recipe-keyboard-assigned-up")).toBe("Not registered");
    // ★旧版が保存したテンキーのラベルも、表示の言語で出し直す。
    expect(text("recipe-keyboard-assigned-save")).toBe("Numpad 5");

    press("F5");
    expect(text("recipe-keyboard-excluded")).toBe(
      "\"F5\" cannot be registeredFunction keys are used by the browser or OS first, so they cannot be registered (press another key)Close",
    );
    fireEvent.click(screen.getByTestId("recipe-keyboard-excluded-dismiss"));
    press("KeyW", "w");
    press("KeyW", "w");
    expect(text("recipe-keyboard-conflict")).toBe(
      "\"W\" is already assigned to \"Up\"Overwriting will remove the assignment from \"Up\".OverwriteCancel",
    );
  });
});

describe("M51-02a KeyboardStatusControl の言語", () => {
  afterEach(async () => {
    await i18n.changeLanguage("ja");
    mockKeyboard.registered = false;
  });

  it("ja: 状態と導線が今の文言で出る", async () => {
    await i18n.changeLanguage("ja");
    const { unmount } = render(<KeyboardStatusControl />);
    expect(text("recipe-keyboard-status")).toBe("キーボード入力: 登録すると使えます");
    expect(text("recipe-keyboard-configure")).toBe("キーを登録する");
    unmount();
    mockKeyboard.registered = true;
    render(<KeyboardStatusControl />);
    expect(text("recipe-keyboard-status")).toBe("キーボード入力: 使えます");
    expect(text("recipe-keyboard-configure")).toBe("キーボード設定");
  });

  it("en: 状態と導線が英語で出る", async () => {
    await i18n.changeLanguage("en");
    render(<KeyboardStatusControl />);
    expect(text("recipe-keyboard-status")).toBe("Keyboard input: register keys to use it");
    expect(text("recipe-keyboard-configure")).toBe("Register keys");
  });
});
