import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import PageTitle from "./PageTitle";

// M44-05(CHANGE-244 b): 画面名は見た目の上では外すが、読み上げ用に h1 として残す。
describe("PageTitle", () => {
  it("h1 として役割で引ける", () => {
    render(<PageTitle>ゴミ箱</PageTitle>);
    expect(screen.getByRole("heading", { level: 1, name: "ゴミ箱" })).toBeDefined();
  });

  it("sm 以上でだけ sr-only(スマホ幅ではナビが隠れるため見せる)", () => {
    render(<PageTitle className="text-xl font-bold">ゴミ箱</PageTitle>);
    const h1 = screen.getByRole("heading", { level: 1 });
    const classes = h1.className.split(" ");
    expect(classes).toContain("sm:sr-only");
    expect(classes).not.toContain("sr-only");
    // 呼び出し側の見た目のクラスは残す(スマホ幅で使う)。
    expect(classes).toContain("text-xl");
  });
});
