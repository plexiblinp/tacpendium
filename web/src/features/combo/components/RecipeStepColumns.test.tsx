// M58-01 §4.5: レシピの列(番号 ／ 技名 ／ 修飾の印 ／ 補足)。
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import "@/lib/i18n";
import RecipeStepColumns from "./RecipeStepColumns";

describe("M58-01 RecipeStepColumns", () => {
  it("★1 手 1 行で、列は 番号 → 技名 → 印 → 補足(編集画面のステップの行と同じ順)", () => {
    render(
      <RecipeStepColumns
        columns={[
          { flags: [], move: "ジャンプ強K", note: "深めに当てる" },
          { flags: ["目押し"], move: "しゃがみ強P", note: null },
        ]}
      />,
    );
    const root = screen.getByTestId("recipe-text");
    expect(root.dataset.recipeView).toBe("full");
    // ★m24-03 の E2E が数える「1 手 1 子」。
    expect(root.childElementCount).toBe(2);
    const row = root.children[1] as HTMLElement;
    const cells = [...row.children].map((c) => (c as HTMLElement).dataset.col ?? "num");
    expect(cells).toEqual(["num", "move", "flags", "note"]);
    expect(row.textContent).toContain("2.");
    expect(screen.getAllByTestId("recipe-modifier-badge")).toHaveLength(1);
    expect((root.children[0] as HTMLElement).querySelector("[data-col='note']")?.textContent).toBe("深めに当てる");
  });
});
