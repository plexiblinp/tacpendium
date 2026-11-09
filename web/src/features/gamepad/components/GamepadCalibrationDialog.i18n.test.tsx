// M51-02a: コントローラ設定ダイアログ ・接続状態バッジ ・告知の言語（ja は移す前の文言 ・en は英語）。

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";

import { CALIBRATION_ORDER } from "../logicalButtons";
import { createEmptyProfile, withBinding } from "../profile";
import type { GamepadProfile, GamepadSnapshot } from "../types";
import GamepadCalibrationDialog from "./GamepadCalibrationDialog";
import GamepadInputNotice, { GamepadNoticeOpenButton } from "./GamepadInputNotice";
import GamepadStatusBadge from "./GamepadStatusBadge";

type DialogProps = Parameters<typeof GamepadCalibrationDialog>[0];

const PAD = "pad-x";

function snapshotWith(pressedIndex: number | null): GamepadSnapshot {
  return {
    id: PAD,
    index: 0,
    mapping: "",
    buttons: Array.from({ length: 4 }, (_, i) => ({
      pressed: i === pressedIndex,
      value: i === pressedIndex ? 1 : 0,
    })),
    axes: [0, 0],
    timestamp: 0,
  };
}

function profileWithUp(): GamepadProfile {
  return withBinding(createEmptyProfile("b", PAD), "up", { kind: "button", index: 0 });
}

function dialogProps(overrides: Partial<DialogProps> = {}): DialogProps {
  return {
    open: true,
    onOpenChange: vi.fn(),
    status: "connected",
    snapshot: null,
    axesBaseline: null,
    padId: PAD,
    browserKey: "b",
    profile: profileWithUp(),
    source: "saved",
    onSave: vi.fn(() => true),
    onRemove: vi.fn(() => true),
    ...overrides,
  };
}

function dialogText(): string {
  return screen.getByTestId("recipe-gamepad-dialog").textContent ?? "";
}

describe("M51-02a GamepadCalibrationDialog の言語", () => {
  afterEach(async () => {
    await i18n.changeLanguage("ja");
    vi.restoreAllMocks();
  });

  it("ja: 未接続 ・未入力の案内が今の文言で出る", async () => {
    await i18n.changeLanguage("ja");
    const { unmount } = render(
      <GamepadCalibrationDialog {...dialogProps({ padId: null, status: "disconnected" })} />,
    );
    expect(dialogText()).toContain("コントローラ設定");
    expect(dialogText()).toContain("コントローラを認識していません。接続を確認してください。");
    unmount();
    render(<GamepadCalibrationDialog {...dialogProps({ padId: null, status: "idle" })} />);
    expect(dialogText()).toContain(
      "まだコントローラの入力を受け取っていません。コントローラのボタンをどれか 1 度押してください。",
    );
  });

  it("ja: 案内 ・登録済み ・二重割当 ・ボタン類が今の文言で出る", async () => {
    await i18n.changeLanguage("ja");
    const props = dialogProps({ snapshot: snapshotWith(null) });
    const { rerender } = render(<GamepadCalibrationDialog {...props} />);

    expect(dialogText()).toContain(
      "案内された入力を 1 度ずつ押してください。途中でやめても、ここまでの内容は保存できます。",
    );
    expect(dialogText()).toContain("必須の残り 9 件");
    expect(screen.getByTestId("recipe-gamepad-step-down").textContent).toBe(
      "必須下に対応する入力を 1 度押してくださいこの入力を飛ばす",
    );
    expect(dialogText()).toContain("登録済み上ボタン 0取り直す");
    for (const label of ["初期化", "保存せずに閉じる", "ここまでを保存"]) {
      expect(screen.getByRole("button", { name: label })).toBeTruthy();
    }
    // 「すべて登録し直す」は sequential では出ない。
    expect(screen.queryByTestId("recipe-gamepad-recalibrate-all")).toBeNull();

    // 二重割当: 下の案内中に、上へ割り当てたボタン 0 を押す。
    rerender(<GamepadCalibrationDialog {...props} snapshot={snapshotWith(0)} />);
    expect(screen.getByTestId("recipe-gamepad-conflict").textContent).toBe(
      "その入力は「上」に割り当て済みです上書きすると「上」の割当は外れます。上書きするやめる",
    );
  });

  it("ja: 取り直しの通知 ・取り直しの終了 ・初期化の確認 ・保存失敗", async () => {
    await i18n.changeLanguage("ja");
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    // 未割当が残っている間の取り直し → 通知を出して案内へ戻る。
    const props = dialogProps({ snapshot: snapshotWith(null) });
    const { rerender, unmount } = render(<GamepadCalibrationDialog {...props} />);
    fireEvent.click(screen.getByTestId("recipe-gamepad-retake-up"));
    rerender(<GamepadCalibrationDialog {...props} snapshot={snapshotWith(null)} />);
    rerender(<GamepadCalibrationDialog {...props} snapshot={snapshotWith(0)} />);
    expect(screen.getByTestId("recipe-gamepad-retaken-notice").textContent).toBe(
      "「上」を取り直しました。",
    );
    unmount();

    // 全部埋まっている機体の取り直し → 取り直しだけで終わる。
    let full = createEmptyProfile("b", PAD);
    CALIBRATION_ORDER.forEach((target, index) => {
      full = withBinding(full, target, { kind: "button", index });
    });
    render(<GamepadCalibrationDialog {...dialogProps({ profile: full, onSave: vi.fn(() => false) })} />);
    expect(screen.getByTestId("recipe-gamepad-finished").textContent).toBe(
      "すべての案内が終わりました。保存してください。",
    );
    fireEvent.click(screen.getByTestId("recipe-gamepad-retake-up"));
    fireEvent.click(screen.getByTestId("recipe-gamepad-skip"));
    expect(screen.getByTestId("recipe-gamepad-finished").textContent).toBe(
      "「上」を取り直しました。保存してください。",
    );
    expect(screen.getByTestId("recipe-gamepad-recalibrate-all").textContent).toBe(
      "すべて登録し直す",
    );

    fireEvent.click(screen.getByTestId("recipe-gamepad-reset"));
    expect(confirm).toHaveBeenCalledWith("この機体の設定を初期化しますか？");

    fireEvent.click(screen.getByTestId("recipe-gamepad-save"));
    expect(screen.getByTestId("recipe-gamepad-save-failed").textContent).toBe(
      "保存できませんでした。ブラウザの設定で保存が制限されている可能性があります（この画面を開いている間は使えます）。",
    );
  });

  it("ja: 部分登録 ・全件の終了文と任意の目印", async () => {
    await i18n.changeLanguage("ja");
    const { unmount } = render(
      <GamepadCalibrationDialog {...dialogProps({ source: "default" })} />,
    );
    expect(screen.getByTestId("recipe-gamepad-step-drive-impact").textContent).toBe(
      "任意（無い機体は飛ばしてください）ドライブインパクトに対応する入力を 1 度押してくださいこの入力を飛ばす",
    );
    for (let i = 0; i < 4; i += 1) fireEvent.click(screen.getByTestId("recipe-gamepad-skip"));
    expect(screen.getByTestId("recipe-gamepad-finished").textContent).toBe(
      "マクロボタンの登録が終わりました。保存してください。",
    );
    fireEvent.click(screen.getByTestId("recipe-gamepad-recalibrate-all"));
    for (let i = 0; i < 14; i += 1) fireEvent.click(screen.getByTestId("recipe-gamepad-skip"));
    expect(screen.getByTestId("recipe-gamepad-finished").textContent).toBe(
      "すべての案内が終わりました。保存してください。",
    );
    unmount();
  });

  it("en: 案内 ・二重割当 ・確認が英語で出る", async () => {
    await i18n.changeLanguage("en");
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const props = dialogProps({ snapshot: snapshotWith(null) });
    const { rerender } = render(<GamepadCalibrationDialog {...props} />);

    expect(dialogText()).toContain("Controller settings");
    expect(dialogText()).toContain("Required remaining: 9");
    expect(screen.getByTestId("recipe-gamepad-step-down").textContent).toBe(
      "RequiredDownPress the matching input onceSkip this input",
    );
    expect(dialogText()).toContain("RegisteredUpButton 0Retake");
    fireEvent.click(screen.getByTestId("recipe-gamepad-reset"));
    expect(confirm).toHaveBeenCalledWith("Reset the settings for this controller?");

    rerender(<GamepadCalibrationDialog {...props} snapshot={snapshotWith(0)} />);
    expect(screen.getByTestId("recipe-gamepad-conflict").textContent).toBe(
      "That input is already assigned to \"Up\"Overwriting will remove the assignment from \"Up\".OverwriteCancel",
    );
  });
});

describe("M51-02a GamepadStatusBadge ・GamepadInputNotice の言語", () => {
  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  it("ja: 接続状態 ・出どころ ・設定ボタンが今の文言で出る", async () => {
    await i18n.changeLanguage("ja");
    const { unmount } = render(
      <GamepadStatusBadge status="connected" padId={null} source="default" onOpenCalibration={() => {}} />,
    );
    expect(screen.getByTestId("recipe-gamepad-status").textContent).toBe(
      "✓認識中: コントローラ（標準配置）コントローラ設定",
    );
    unmount();
    const r2 = render(
      <GamepadStatusBadge status="connected" padId="X" source="none" onOpenCalibration={() => {}} />,
    );
    expect(screen.getByTestId("recipe-gamepad-status").textContent).toBe(
      "✓認識中: X（未設定）コントローラ設定",
    );
    r2.unmount();
    const r3 = render(
      <GamepadStatusBadge status="disconnected" padId={null} source="none" onOpenCalibration={() => {}} />,
    );
    expect(screen.getByTestId("recipe-gamepad-status").textContent).toBe(
      "⚠コントローラを認識していませんコントローラ設定",
    );
    r3.unmount();
    render(
      <GamepadStatusBadge status="idle" padId={null} source="none" onOpenCalibration={() => {}} />,
    );
    expect(screen.getByTestId("recipe-gamepad-status").textContent).toBe(
      "•コントローラのボタンを 1 度押してくださいコントローラ設定",
    );
  });

  it("en: 接続状態が英語で出る", async () => {
    await i18n.changeLanguage("en");
    render(
      <GamepadStatusBadge status="connected" padId="X" source="default" onOpenCalibration={() => {}} />,
    );
    expect(screen.getByTestId("recipe-gamepad-status").textContent).toBe(
      "✓Connected: X(standard layout)Controller settings",
    );
  });

  it("ja: 告知の 3 点 ・閉じる ・開くボタンが今の文言で出る", async () => {
    await i18n.changeLanguage("ja");
    localStorage.clear();
    const { unmount } = render(<GamepadInputNotice />);
    expect(screen.getByTestId("recipe-gamepad-notice").textContent).toBe(
      "素早く入力すると、別々のつもりの入力が 1 ステップにまとまることがあります。" +
        "ゆっくり正確に入力してください。" +
        "これは不具合ではなく、入力を取りこぼさないための意図的な設定です。",
    );
    fireEvent.click(screen.getByLabelText("物理入力の注意を閉じる"));
    expect(screen.getByTestId("recipe-gamepad-notice-toggle").textContent).toBe("物理入力の注意");
    unmount();
    render(<GamepadNoticeOpenButton collapsedForm="hidden" />);
    expect(screen.getByTestId("recipe-gamepad-notice-open").textContent).toBe("注意");
  });

  it("en: 告知が英語で出る", async () => {
    await i18n.changeLanguage("en");
    render(<GamepadInputNotice />);
    fireEvent.click(screen.getByTestId("recipe-gamepad-notice-toggle"));
    expect(screen.getByTestId("recipe-gamepad-notice-point-2").textContent).toBe(
      "Please input slowly and accurately.",
    );
    expect(screen.getByLabelText("Close the physical input notice")).toBeTruthy();
  });
});
