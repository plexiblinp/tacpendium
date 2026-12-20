import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import "@/lib/i18n";
import Footer from "./Footer";

function renderFooter(initialEntries: string[] = ["/"]) {
  return render(
    <MemoryRouter useTransitions={false} initialEntries={initialEntries}>
      <Footer />
    </MemoryRouter>,
  );
}

describe("Footer", () => {
  it("renders 4 navigation buttons", () => {
    renderFooter();

    expect(screen.getByText("コンボ")).toBeTruthy();
    expect(screen.getByText("マイコンボ")).toBeTruthy();
    expect(screen.getByText("新規")).toBeTruthy();
    expect(screen.getByText("設定")).toBeTruthy();
  });

  it("has correct link targets", () => {
    renderFooter();

    const links = screen.getAllByRole("link");
    const hrefs = links.map((link) => link.getAttribute("href"));
    expect(hrefs).toContain("/combos");
    expect(hrefs).toContain("/mycombo");
    expect(hrefs).toContain("/combos/new");
    expect(hrefs).toContain("/settings");
  });

  it("highlights the center new combo button", () => {
    renderFooter();

    const newComboLink = screen.getByText("新規").closest("a");
    // M50-01: 色は意味の色(bg-info＝明るい配色では旧 bg-blue-600 と同じ値)。
    expect(newComboLink?.className.split(/\s+/)).toContain("bg-info");
    expect(newComboLink?.className).toContain("rounded-full");
  });

  it("shows active state for current route", () => {
    renderFooter(["/combos"]);

    const combosLink = screen.getByText("コンボ").closest("a");
    expect(combosLink?.className.split(/\s+/)).toContain("text-info");
  });

  // ★M44-05(CHANGE-244 b): 下位ルートでも親のボタンが光る。登録画面では［コンボ］は光らない。
  it.each([
    ["/combos/12", "/combos"],
    ["/combos/12/edit", "/combos"],
    ["/settings", "/settings"],
    ["/mycombo", "/mycombo"],
  ])("%s では %s のボタンが光る", (path, to) => {
    renderFooter([path]);
    const link = screen.getAllByRole("link").find((a) => a.getAttribute("href") === to);
    expect(link?.className.split(/\s+/)).toContain("text-info");
  });

  it("/combos/new では［コンボ］は光らない", () => {
    renderFooter(["/combos/new"]);
    const link = screen.getAllByRole("link").find((a) => a.getAttribute("href") === "/combos");
    expect(link?.className.split(/\s+/)).not.toContain("text-info");
  });

  it("has sm:hidden class for mobile-only visibility", () => {
    renderFooter();

    const nav = screen.getByRole("navigation");
    expect(nav.className).toContain("sm:hidden");
  });

  it("has aria-label for accessibility", () => {
    renderFooter();

    const nav = screen.getByRole("navigation");
    expect(nav.getAttribute("aria-label")).toBe("ナビゲーション");
  });
});
