import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi, beforeAll } from "vitest";

import i18n from "@/lib/i18n";

beforeAll(() => {
  // Radix Select requires APIs not available in jsdom
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false;
  }
  if (!Element.prototype.setPointerCapture) {
    Element.prototype.setPointerCapture = () => {};
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {};
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
});

import MyComboStatusSelect from "./MyComboStatusSelect";

describe("MyComboStatusSelect", () => {
  it("renders the trigger with current status label", () => {
    render(
      <MyComboStatusSelect currentStatus="in_use" onChange={() => {}} />,
    );
    expect(screen.getByRole("combobox")).toBeTruthy();
    expect(screen.getByText("使用中")).toBeTruthy();
  });

  it("displays correct label for practicing status", () => {
    render(
      <MyComboStatusSelect currentStatus="practicing" onChange={() => {}} />,
    );
    expect(screen.getByText("練習中")).toBeTruthy();
  });

  it("displays 'マイコンボから外す' for empty status", () => {
    render(
      <MyComboStatusSelect currentStatus="" onChange={() => {}} />,
    );
    expect(screen.getByText("マイコンボから外す")).toBeTruthy();
  });

  it("fires onChange with new status value", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(
      <MyComboStatusSelect currentStatus="in_use" onChange={handleChange} />,
    );
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: "頻度低下" }));
    expect(handleChange).toHaveBeenCalledWith("reduced");
  });

  it("fires onChange with empty string when removing", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(
      <MyComboStatusSelect currentStatus="in_use" onChange={handleChange} />,
    );
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: "マイコンボから外す" }));
    expect(handleChange).toHaveBeenCalledWith("");
  });

  it("is disabled when disabled prop is true", () => {
    render(
      <MyComboStatusSelect currentStatus="in_use" onChange={() => {}} disabled />,
    );
    const trigger = screen.getByRole("combobox");
    expect(trigger.getAttribute("disabled")).not.toBeNull();
  });

  it("is disabled when isLoading prop is true", () => {
    render(
      <MyComboStatusSelect currentStatus="in_use" onChange={() => {}} isLoading />,
    );
    const trigger = screen.getByRole("combobox");
    expect(trigger.getAttribute("disabled")).not.toBeNull();
  });
});

// M51-02a: 状態の呼び名は言語に従う(ja は移す前の文言のまま)。
describe("MyComboStatusSelect の言語(M51-02a)", () => {
  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  it("en: 状態と「外す」が英語で出る", async () => {
    await i18n.changeLanguage("en");
    const user = userEvent.setup();
    render(<MyComboStatusSelect currentStatus="in_use" onChange={() => {}} />);
    expect(screen.getByText("In use")).toBeTruthy();
    await user.click(screen.getByRole("combobox"));
    expect(screen.getByRole("option", { name: "Practicing" })).toBeTruthy();
    expect(screen.getByRole("option", { name: "Used less" })).toBeTruthy();
    expect(screen.getByRole("option", { name: "Remove from My Combos" })).toBeTruthy();
  });
});
