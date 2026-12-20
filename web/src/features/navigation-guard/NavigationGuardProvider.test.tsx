import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";

import i18n from "@/lib/i18n";

import {
  NavigationGuardProvider,
  useNavigationGuardContext,
} from "./NavigationGuardProvider";

// M51-02a: 未保存の確認ダイアログの文言(ja は移す前の文言そのまま・en は英語)。

function Trigger() {
  const ctx = useNavigationGuardContext();
  return (
    <button
      type="button"
      onClick={() => {
        ctx.setBlocked("t", true);
        ctx.requestLeaveTo("/elsewhere");
      }}
    >
      go
    </button>
  );
}

async function openDialog() {
  render(
    <MemoryRouter useTransitions={false}>
      <NavigationGuardProvider>
        <Trigger />
      </NavigationGuardProvider>
    </MemoryRouter>,
  );
  // setBlocked の反映後に requestLeaveTo が確認を出す(同じクリックでは blockedRef が古い)。
  await act(async () => {
    screen.getByText("go").click();
  });
  await act(async () => {
    screen.getByText("go").click();
  });
  return screen.getByTestId("unsaved-changes-dialog");
}

afterEach(async () => {
  await i18n.changeLanguage("ja");
});

describe("NavigationGuardProvider の確認ダイアログ(M51-02a)", () => {
  it("ja: 今の文言のまま出る", async () => {
    await i18n.changeLanguage("ja");
    const dialog = await openDialog();
    expect(dialog.textContent).toContain("保存していない変更があります");
    expect(dialog.textContent).toContain(
      "このページを離れると、入力した内容は保存されません。 入力内容はどこにも保存されないため、戻ってきても復元されません。",
    );
    expect(screen.getByRole("button", { name: "このページに留まる" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "保存せずに離れる" })).toBeTruthy();
  });

  it("en: 英語で出る(日本語が残らない)", async () => {
    await i18n.changeLanguage("en");
    const dialog = await openDialog();
    expect(dialog.textContent).toContain("You have unsaved changes");
    expect(screen.getByRole("button", { name: "Stay on this page" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Leave without saving" })).toBeTruthy();
    expect(dialog.textContent).not.toMatch(/[ぁ-んァ-ヶ一-龠]/);
  });
});
