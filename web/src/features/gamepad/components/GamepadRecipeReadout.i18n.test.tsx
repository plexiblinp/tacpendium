// M51-02a: 物理入力の読取表示の言語（ja は移す前の文言 ・en は英語）。
//
// ★ja の期待は i18n へ移す前の直書きの文言を書き写したものである。移した後に ja の 1 字でも
//   変わったら赤になる。

import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import type { PhysicalInputActionKind } from "@/features/gamepad/shortcut";
import type {
  MotionReadoutEntry,
  PhysicalInputActionOutcome,
  ReadoutEntry,
} from "@/features/physical-input/usePhysicalRecipeInput";
import i18n from "@/lib/i18n";

import GamepadRecipeReadout from "./GamepadRecipeReadout";

type ReadoutProps = Parameters<typeof GamepadRecipeReadout>[0];

function renderReadout(overrides: Partial<ReadoutProps> = {}) {
  return render(
    <GamepadRecipeReadout
      held={{ direction: "direction_neutral", buttons: [] }}
      resolved={[]}
      unresolved={[]}
      moves={[]}
      active={true}
      shortcut={{ active: false, available: false }}
      lastAction={null}
      commandMode={{ active: false, directions: [] }}
      commandModeAvailable={false}
      motionReadout={[]}
      {...overrides}
    />,
  );
}

const UNRESOLVED: ReadoutEntry = {
  key: "u1",
  candidate: {
    direction: "direction_neutral",
    buttons: ["light_punch", "heavy_kick"],
    startedAt: 0,
    closedAt: 0,
    mergedCount: 1,
  },
  resolution: {
    status: "unresolved",
    reason: "mixed_strength",
    buttons: ["light_punch", "heavy_kick"],
    direction: 5,
  },
};

const MOTION: MotionReadoutEntry[] = [
  {
    key: "m1",
    directions: "236",
    button: "light_punch",
    resolution: { status: "unresolved", reason: "no_match", candidates: [] },
    moveLabel: null,
  },
  {
    key: "m2",
    directions: "",
    button: null,
    resolution: { status: "unresolved", reason: "abandoned", candidates: [] },
    moveLabel: null,
  },
];

function text(testId: string): string {
  return screen.getByTestId(testId).textContent ?? "";
}

describe("M51-02a GamepadRecipeReadout の言語", () => {
  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  it("ja: 区画の見出し ・空の表示 ・未登録 ・コマンド表なしが今の文言で出る", async () => {
    await i18n.changeLanguage("ja");
    renderReadout({ active: false });
    expect(screen.getByText("押している入力")).toBeTruthy();
    expect(text("recipe-gamepad-readout-inactive")).toBe(
      "（この面は受付中ではありません）",
    );
    expect(text("recipe-gamepad-readout-resolved")).toBe("確定したステップまだありません");
    expect(text("recipe-gamepad-readout-shortcut")).toBe("ショートカット未登録");
    expect(
      screen.getByTitle("コントローラ設定で「ショートカット前置き」を登録すると使えます"),
    ).toBeTruthy();
    expect(text("recipe-gamepad-readout-command")).toBe(
      "コマンド技入力コマンド表を取得できていないため使えません",
    );
    expect(
      screen.getByTitle("このキャラクターのコマンド表を取得できていないため使えません"),
    ).toBeTruthy();
    expect(text("recipe-gamepad-readout-unresolved")).toBe("解決できなかった入力ありません");
  });

  it("ja: 押している入力 ・解決できなかった入力のボタンは「 ＋ 」でつながる", async () => {
    await i18n.changeLanguage("ja");
    renderReadout({
      held: { direction: "direction_neutral", buttons: ["light_punch", "drive_parry"] },
      unresolved: [UNRESOLVED],
    });
    expect(text("recipe-gamepad-readout-held")).toBe("5 ＋ 弱パンチ ＋ ドライブパリィ");
    expect(text("recipe-gamepad-readout-unresolved")).toBe(
      "解決できなかった入力5 ＋ 弱パンチ ＋ 強キック— 強度の違うボタンの同時押しは技を特定できません",
    );
  });

  it("ja: 前置きの案内とコマンド技入力のモード表示", async () => {
    await i18n.changeLanguage("ja");
    const { unmount } = renderReadout({
      shortcut: { active: true, available: true },
      commandModeAvailable: true,
      commandMode: { active: true, directions: [] },
      motionReadout: MOTION,
    });
    expect(text("recipe-gamepad-readout-shortcut")).toBe(
      "ショートカット前置き中 — 続けて 中パンチ=修飾 / 強パンチ=保存 / 強キック=削除 / 弱キック=コマンド技入力",
    );
    expect(text("recipe-gamepad-readout-command")).toBe(
      "コマンド技入力入力中 — （方向を入力してください） ＋ 攻撃ボタンで確定" +
        "236 ＋ 弱パンチ— この方向の並びに一致するコマンドがありません" +
        "（方向なし）— モードを抜けたため確定していません",
    );
    unmount();

    renderReadout({
      shortcut: { active: false, available: true },
      commandModeAvailable: true,
    });
    expect(text("recipe-gamepad-readout-shortcut")).toBe(
      "ショートカット前置きボタンを押すと 中パンチ=修飾 / 強パンチ=保存 / 強キック=削除 / 弱キック=コマンド技入力",
    );
    expect(text("recipe-gamepad-readout-command")).toBe(
      "コマンド技入力コマンド技入力の操作で切り替えます",
    );
  });

  // ★操作 × 結果の 16 通り。移す前は「操作名 ＋ 助詞」の連結だった。
  const JA_ACTION_RESULT: Record<
    PhysicalInputActionKind,
    Record<PhysicalInputActionOutcome, string>
  > = {
    delete: {
      done: "削除しました",
      no_target: "削除する対象がありません",
      unavailable: "削除はこの面では行えません",
      blocked: "削除できる状態ではありません",
    },
    save: {
      done: "保存しました",
      no_target: "保存する対象がありません",
      unavailable: "保存はこの面では行えません",
      blocked: "保存できる状態ではありません",
    },
    modifier: {
      done: "修飾の編集を開きました",
      no_target: "修飾する対象がありません",
      unavailable: "修飾はこの面では行えません",
      blocked: "修飾できる状態ではありません",
    },
    command_mode: {
      done: "コマンド技入力しました",
      no_target: "コマンド技入力する対象がありません",
      unavailable: "コマンド技入力はこの面では行えません",
      blocked: "コマンド技入力できる状態ではありません",
    },
  };

  it("ja: 直前の操作の結果（操作 × 結果の 16 通り）が今の文言で出る", async () => {
    await i18n.changeLanguage("ja");
    for (const [action, outcomes] of Object.entries(JA_ACTION_RESULT)) {
      for (const [outcome, expected] of Object.entries(outcomes)) {
        const { unmount } = renderReadout({
          lastAction: {
            key: "a",
            action: action as PhysicalInputActionKind,
            outcome: outcome as PhysicalInputActionOutcome,
          },
        });
        expect(text("recipe-gamepad-readout-action")).toBe(`— ${expected}`);
        unmount();
      }
    }
  });

  it("en: 見出し ・案内 ・理由 ・操作の結果が英語で出る", async () => {
    await i18n.changeLanguage("en");
    const { unmount } = renderReadout({
      active: false,
      held: { direction: "direction_neutral", buttons: ["light_punch"] },
      unresolved: [UNRESOLVED],
      lastAction: { key: "a", action: "delete", outcome: "no_target" },
    });
    expect(screen.getByText("Held input")).toBeTruthy();
    expect(text("recipe-gamepad-readout-held")).toBe("5 + Light Punch");
    expect(text("recipe-gamepad-readout-inactive")).toBe(
      "(This area is not receiving input)",
    );
    expect(text("recipe-gamepad-readout-resolved")).toBe("Confirmed stepsNone yet");
    expect(text("recipe-gamepad-readout-unresolved")).toBe(
      "Unresolved input5 + Light Punch + Heavy Kick— Buttons of different strengths pressed together cannot identify a move",
    );
    expect(text("recipe-gamepad-readout-action")).toBe("— Nothing to delete");
    expect(text("recipe-gamepad-readout-shortcut")).toContain("Not registered");
    unmount();

    renderReadout({
      shortcut: { active: true, available: true },
      commandModeAvailable: true,
      commandMode: { active: true, directions: [] },
    });
    expect(text("recipe-gamepad-readout-shortcut")).toBe(
      "ShortcutPrefix held — next press Medium Punch=Modifier / Heavy Punch=Save / Heavy Kick=Delete / Light Kick=Command input",
    );
    expect(text("recipe-gamepad-readout-command")).toBe(
      "Command inputEntering — (enter directions) + attack button to confirm",
    );
  });
});
