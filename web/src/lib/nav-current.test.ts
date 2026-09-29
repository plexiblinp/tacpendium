import { describe, expect, it } from "vitest";

import { findCurrentNavLink } from "./nav-current";

// Header.tsx の NAV_LINKS と同じ並び(M44-05 時点)。
const LINKS = [
  "/combos",
  "/mycombo",
  "/compare",
  "/punish/search",
  "/punish/list",
  "/tags/manage",
  "/import/combo",
  "/import/combo/helper",
  "/presets",
  "/trash",
  "/settings",
];

describe("findCurrentNavLink", () => {
  it("完全一致は page", () => {
    expect(findCurrentNavLink("/combos", LINKS)).toEqual({ to: "/combos", kind: "page" });
    expect(findCurrentNavLink("/settings", LINKS)).toEqual({ to: "/settings", kind: "page" });
  });

  it("下位ルートは親のリンクが ancestor で当たる", () => {
    expect(findCurrentNavLink("/combos/12", LINKS)).toEqual({ to: "/combos", kind: "ancestor" });
    expect(findCurrentNavLink("/presets/3/edit", LINKS)).toEqual({
      to: "/presets",
      kind: "ancestor",
    });
    expect(findCurrentNavLink("/trash/combos/7", LINKS)).toEqual({
      to: "/trash",
      kind: "ancestor",
    });
  });

  it("入れ子のリンクは最も長いものを採る(取込は光らない)", () => {
    expect(findCurrentNavLink("/import/combo/helper", LINKS)).toEqual({
      to: "/import/combo/helper",
      kind: "page",
    });
    expect(findCurrentNavLink("/import/combo/helper/x", LINKS)).toEqual({
      to: "/import/combo/helper",
      kind: "ancestor",
    });
  });

  it("末尾のスラッシュは外して比べる", () => {
    expect(findCurrentNavLink("/combos/", LINKS)).toEqual({ to: "/combos", kind: "page" });
    expect(findCurrentNavLink("/combos/12/", LINKS)).toEqual({ to: "/combos", kind: "ancestor" });
    expect(findCurrentNavLink("/", LINKS)).toBeNull();
  });

  it("セグメント境界でない前方一致は当てない", () => {
    expect(findCurrentNavLink("/combosX", LINKS)).toBeNull();
    expect(findCurrentNavLink("/trashcan", LINKS)).toBeNull();
  });

  it("ナビに無いページは当たらない", () => {
    expect(findCurrentNavLink("/moves/edit", LINKS)).toBeNull();
    expect(findCurrentNavLink("/game-update/combos", LINKS)).toBeNull();
    expect(findCurrentNavLink("/setups/1", LINKS)).toBeNull();
    expect(findCurrentNavLink("/", LINKS)).toBeNull();
  });
});
