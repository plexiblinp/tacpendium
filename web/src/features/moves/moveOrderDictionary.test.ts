import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { deriveSpecialFamilies } from "@/features/combo/inputResolution";

import { applyMoveOrder, MOVE_ORDER_DICTIONARY } from "./moveOrderDictionary";
import type { Move } from "./types";

// ★★M48-02(CHANGE-247 h・P-55 の案 iii): 技の並び順の辞書。
//   ★最重要ゲート＝辞書の無いキャラの並びが変わらないこと(レビューチェックリスト §0.2 (3))。

function mv(id: number, code: string, extra: Partial<Move> = {}): Move {
  return {
    id,
    characterId: 1,
    code,
    category: "special",
    isAerial: false,
    setupOnly: false,
    isDerived: false,
    ...extra,
  };
}

const codes = (ms: readonly Move[]) => ms.map((m) => m.code);

describe("applyMoveOrder", () => {
  const moves = [mv(1, "a"), mv(2, "x"), mv(3, "b"), mv(4, "y"), mv(5, "c"), mv(6, "z")];
  const dict = { chara: ["z", "x", "y"] };

  it("★辞書の無いキャラは入力の並びのまま", () => {
    expect(codes(applyMoveOrder("ryu", moves, dict))).toEqual(codes(moves));
    expect(codes(applyMoveOrder(undefined, moves, dict))).toEqual(codes(moves));
    expect(codes(applyMoveOrder(null, moves, dict))).toEqual(codes(moves));
  });

  it("載った技は辞書の順で、最初に現れた位置へ塊で置く。載っていない技の前後は変えない", () => {
    expect(codes(applyMoveOrder("chara", moves, dict))).toEqual(["a", "z", "x", "y", "b", "c"]);
  });

  it("辞書に在ってもキャラの技に無い code は無視する", () => {
    const d = { chara: ["gone", "y", "x"] };
    expect(codes(applyMoveOrder("chara", moves, d))).toEqual(["a", "y", "x", "b", "c", "z"]);
  });

  it("載った技が 1 つも無ければ入力のまま", () => {
    expect(codes(applyMoveOrder("chara", [mv(1, "a"), mv(2, "b")], dict))).toEqual(["a", "b"]);
  });

  it("★入力の配列を書き換えない(クエリのキャッシュを共有しているため)", () => {
    const input = [...moves];
    applyMoveOrder("chara", input, dict);
    expect(codes(input)).toEqual(codes(moves));
  });

  it("★全キャラ分は作らない(開発者)——辞書を持つのは jamie だけ", () => {
    expect(Object.keys(MOVE_ORDER_DICTIONARY)).toEqual(["jamie"]);
  });
});

// ★★実データ(seed の CSV の行の順＝moves.id の順)で、必殺技タブの派生の並びを確かめる。
//   ★CSV を読むのは、辞書の code が seed の改名で空振りしたら赤くするためでもある。
function loadCsvMoves(code: string): Move[] {
  const lines = readFileSync(join(process.cwd(), "..", "character_data", `${code}.csv`), "utf-8")
    .trim()
    .split("\n");
  const header = lines[0].split(",");
  const col = (name: string) => header.indexOf(name);
  return lines.slice(1).map((line, i) => {
    const c = line.split(",");
    return mv(i + 1, c[col("move_code")], {
      category: c[col("category")],
      isDerived: c[col("is_derived")] === "true",
      nameJa: c[col("name_ja")],
    });
  });
}

describe("P-55 jamie(実データ)", () => {
  const moves = loadCsvMoves("jamie");

  it("辞書の code はすべて jamie の技に在る(改名で空振りしていない)", () => {
    const all = new Set(moves.map((m) => m.code));
    expect(MOVE_ORDER_DICTIONARY.jamie.filter((c) => !all.has(c))).toEqual([]);
  });

  it("必殺技タブの派生が 流酔拳(単発→2発止め→通常)→流酔脚(2発止め→通常)→疾歩仙掌→魔身→[酔いLv4]流酔拳 の順", () => {
    const families = deriveSpecialFamilies(applyMoveOrder("jamie", moves)).map((f) => f.family);
    expect(families).toEqual([
      // 非派生(順は変わらない)
      "the_devil_inside",
      "swagger_step",
      "arrow_kick",
      "luminous_dive_kick",
      "bakkai",
      "tenshin",
      // 派生(辞書の順)
      "freeflow_strikes_1hit",
      "freeflow_strikes_2hits",
      "freeflow_strikes",
      "freeflow_kicks_2hit",
      "freeflow_kicks",
      "swagger_hermit_punch",
      "the_devil_inside_up2",
      "the_devil_inside_up3",
      "the_devil_inside_up4",
      "the_devil_inside_reach_drink_lv4",
      "the_devil_inside_up2_reach_drink_lv4",
      "the_devil_inside_up3_reach_drink_lv4",
      "drink_level_4_freeflow_strikes_1hit",
      "drink_level_4_freeflow_strikes_2hits",
      "drink_level_4_freeflow_strikes",
    ]);
  });

  it("★着手前(辞書なし)は魔身の派生が流酔拳・流酔脚より上だった(対照)", () => {
    const families = deriveSpecialFamilies(moves).map((f) => f.family);
    expect(families.indexOf("the_devil_inside_up2")).toBeLessThan(
      families.indexOf("freeflow_strikes"),
    );
  });

  it("★辞書の無いキャラ(ryu)は必殺技タブの並びも全技の並びも変わらない", () => {
    const ryu = loadCsvMoves("ryu");
    expect(codes(applyMoveOrder("ryu", ryu))).toEqual(codes(ryu));
    expect(deriveSpecialFamilies(applyMoveOrder("ryu", ryu))).toEqual(deriveSpecialFamilies(ryu));
  });
});
