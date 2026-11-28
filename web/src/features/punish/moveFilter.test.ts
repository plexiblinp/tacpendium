import { describe, expect, it } from "vitest";

import {
  buildPunishMovePickEntries,
  filterPunishTree,
  normalizePunishCategories,
  parsePunishMoveSelection,
  punishMovesToDropOnTabChange,
  punishPickCategory,
  resolvePunishMoveSelection,
  serializePunishMoveSelection,
  toggleCategorySelected,
  toggleMoveSelected,
  visiblePunishMovePickEntries,
  withMoveSelected,
  withoutMoves,
  type PunishMovePickEntry,
} from "./moveFilter";
import { buildPunishReturnUrl } from "./returnTarget";
import type { PunishTree as PunishTreeData } from "./types";

// ★M55-01: 相手の技の選択(query `moves`)と、選択でツリーを絞る純粋関数。

const tree: PunishTreeData = {
  selfCharacterId: 1,
  opponentCharacterId: 2,
  guardType: "block",
  nodes: [
    { moveId: 10, code: "a", advantage: 5, starters: [] },
    { moveId: 11, code: "b", advantage: 5, starters: [] },
  ],
  manualReviewNodes: [
    { moveId: 20, code: "c", reasonCode: "data_missing", registeredCombos: [] },
    { moveId: 21, code: "d", reasonCode: "data_missing", registeredCombos: [] },
  ],
};

describe("parsePunishMoveSelection", () => {
  it("無し ・空は none、all は all", () => {
    expect(parsePunishMoveSelection(null)).toEqual({ kind: "none" });
    expect(parsePunishMoveSelection("")).toEqual({ kind: "none" });
    expect(parsePunishMoveSelection("all")).toEqual({ kind: "all" });
  });
  it("id の列は重複を除いて昇順にする", () => {
    expect(parsePunishMoveSelection("20,10,20")).toEqual({ kind: "some", ids: [10, 20] });
  });
  it("壊れた値は捨てる ・全部捨てたら none", () => {
    expect(parsePunishMoveSelection("10,abc,-1,0,1.5, 11 ")).toEqual({ kind: "some", ids: [10, 11] });
    expect(parsePunishMoveSelection("abc,0")).toEqual({ kind: "none" });
  });
  it("validIds を渡すと、そこに無い id(選び場に並ばない技＝その相手キャラに無い技 ・候補なしの技など)を捨てる", () => {
    expect(parsePunishMoveSelection("10,99", new Set([10]))).toEqual({ kind: "some", ids: [10] });
    expect(parsePunishMoveSelection("99", new Set([10]))).toEqual({ kind: "none" });
    expect(parsePunishMoveSelection("all", new Set([10]))).toEqual({ kind: "all" });
  });
});

describe("serialize ・選択の操作", () => {
  it("serialize と parse は往復する", () => {
    expect(serializePunishMoveSelection({ kind: "none" })).toBeNull();
    expect(serializePunishMoveSelection({ kind: "all" })).toBe("all");
    expect(serializePunishMoveSelection({ kind: "some", ids: [20, 10] })).toBe("10,20");
  });
  it("withMoveSelected: 足す ・既に在れば同じ ・all はそのまま ・none からは 1 件", () => {
    expect(withMoveSelected({ kind: "some", ids: [10] }, 20)).toEqual({ kind: "some", ids: [10, 20] });
    expect(withMoveSelected({ kind: "some", ids: [10] }, 10)).toEqual({ kind: "some", ids: [10] });
    expect(withMoveSelected({ kind: "all" }, 20)).toEqual({ kind: "all" });
    expect(withMoveSelected({ kind: "none" }, 20)).toEqual({ kind: "some", ids: [20] });
  });
  it("toggleMoveSelected: 外して空になったら none", () => {
    expect(toggleMoveSelected({ kind: "none" }, 10)).toEqual({ kind: "some", ids: [10] });
    expect(toggleMoveSelected({ kind: "some", ids: [10, 11] }, 10)).toEqual({ kind: "some", ids: [11] });
    expect(toggleMoveSelected({ kind: "some", ids: [10] }, 10)).toEqual({ kind: "none" });
  });
});

describe("filterPunishTree", () => {
  it("成立ツリーと手動確認を同じ選択で絞る", () => {
    const f = filterPunishTree(tree, { kind: "some", ids: [11, 20] });
    expect(f.nodes.map((n) => n.moveId)).toEqual([11]);
    expect(f.manualReviewNodes.map((n) => n.moveId)).toEqual([20]);
  });
  it("all はそのまま(同じ参照)・none は空", () => {
    expect(filterPunishTree(tree, { kind: "all" })).toBe(tree);
    const f = filterPunishTree(tree, { kind: "none" });
    expect(f.nodes).toEqual([]);
    expect(f.manualReviewNodes).toEqual([]);
  });
});

describe("buildPunishMovePickEntries", () => {
  const m = (id: number, category: string, isAerial = false) => ({ id, code: `m${id}`, category, isAerial });
  it("応答の技 ・隠した技 ・空中でない system 以外の技を並べ、状態を付ける", () => {
    const entries = buildPunishMovePickEntries({
      moves: [m(10, "normal"), m(12, "normal"), m(13, "normal", true), m(14, "system"), m(15, "system"), m(20, "special"), m(22, "special")],
      tree: {
        ...tree,
        nodes: [...tree.nodes, { moveId: 15, code: "m15", advantage: 3, starters: [] }],
      },
      prunedIds: new Set([22]),
    });
    expect(entries.map((e) => [e.moveId, e.status])).toEqual([
      [10, "candidate"],
      [12, "none"],
      [15, "candidate"], // system でも応答に出たら並べる
      [20, "manual"],
      [22, "pruned"],
      [11, "candidate"], // 一覧に無いが応答に在る技は末尾
      [21, "manual"],
    ]);
    expect(entries.find((e) => e.moveId === 11)?.category).toBe("");
  });
  it("隠した技の一覧がまだ無い(null)なら、結果に無い技は unknown(none と判定しない＝選び場から外さない)", () => {
    const entries = buildPunishMovePickEntries({
      moves: [m(10, "normal"), m(12, "normal")],
      tree,
      prunedIds: null,
    });
    expect(entries.find((e) => e.moveId === 10)?.status).toBe("candidate");
    expect(entries.find((e) => e.moveId === 12)?.status).toBe("unknown");
  });
});

describe("buildPunishReturnUrl の選択(M55-01)", () => {
  it("選択を渡したときだけ moves を載せる", () => {
    expect(buildPunishReturnUrl(1, 2, "block")).toBe("/punish/search?self=1&opp=2&guard=block");
    expect(buildPunishReturnUrl(1, 2, "block", undefined, null)).toBe("/punish/search?self=1&opp=2&guard=block");
    expect(buildPunishReturnUrl(1, 2, "block", undefined, "10,20")).toBe(
      "/punish/search?self=1&opp=2&guard=block&moves=10%2C20",
    );
  });
});

// ★M55-04: 種類で選ぶ(`types:…`)・候補なしを出さない ・タブを替えたときに外す技。
describe("M55-04: query `moves` の種別の形", () => {
  it("types: を読む ・順は MOVE_CATEGORY_ORDER ・重複を除く ・その他は末尾", () => {
    expect(parsePunishMoveSelection("types:special,normal,special")).toEqual({
      kind: "types",
      categories: ["normal", "special"],
    });
    expect(parsePunishMoveSelection("types:other,unique")).toEqual({
      kind: "types",
      categories: ["unique", "other"],
    });
  });
  it("知らない分類は捨てる ・全部捨てたら / 空なら none", () => {
    expect(parsePunishMoveSelection("types:foo,throw")).toEqual({ kind: "types", categories: ["throw"] });
    expect(parsePunishMoveSelection("types:")).toEqual({ kind: "none" });
    expect(parsePunishMoveSelection("types:foo,")).toEqual({ kind: "none" });
  });
  it("validIds は types に効かない(技の id を持たないため)", () => {
    expect(parsePunishMoveSelection("types:normal", new Set([1]))).toEqual({
      kind: "types",
      categories: ["normal"],
    });
  });
  it("serialize と parse は往復する ・空の types は null", () => {
    expect(serializePunishMoveSelection({ kind: "types", categories: ["special", "normal"] })).toBe(
      "types:normal,special",
    );
    expect(serializePunishMoveSelection({ kind: "types", categories: [] })).toBeNull();
    expect(parsePunishMoveSelection(serializePunishMoveSelection({ kind: "types", categories: ["unique"] }))).toEqual({
      kind: "types",
      categories: ["unique"],
    });
  });
  it("今の形(無し ・all ・12,34)は変わらない", () => {
    expect(parsePunishMoveSelection("12,34")).toEqual({ kind: "some", ids: [12, 34] });
    expect(parsePunishMoveSelection("all")).toEqual({ kind: "all" });
    expect(parsePunishMoveSelection(null)).toEqual({ kind: "none" });
  });
  it("punishPickCategory: 一覧に無い分類 ・空は other", () => {
    expect(punishPickCategory("special")).toBe("special");
    expect(punishPickCategory("")).toBe("other");
    expect(punishPickCategory("mystery")).toBe("other");
    expect(normalizePunishCategories(["other", "system", "normal", "x"])).toEqual(["normal", "system", "other"]);
  });
});

describe("M55-04: 種類の選択の操作 ・解き方", () => {
  const entries: PunishMovePickEntry[] = [
    { moveId: 10, code: "a", category: "normal", status: "candidate" },
    { moveId: 11, code: "b", category: "normal", status: "none" },
    { moveId: 20, code: "c", category: "special", status: "manual" },
    { moveId: 22, code: "d", category: "special", status: "pruned" },
    { moveId: 30, code: "e", category: "", status: "candidate" },
    { moveId: 40, code: "f", category: "unique", status: "unknown" },
  ];
  it("toggleCategorySelected: 足す ・外す ・空なら none ・none / some からは types を始める", () => {
    expect(toggleCategorySelected({ kind: "none" }, "special")).toEqual({ kind: "types", categories: ["special"] });
    expect(toggleCategorySelected({ kind: "types", categories: ["special"] }, "normal")).toEqual({
      kind: "types",
      categories: ["normal", "special"],
    });
    expect(toggleCategorySelected({ kind: "types", categories: ["special"] }, "special")).toEqual({ kind: "none" });
  });
  it("visiblePunishMovePickEntries: none だけを外す(pruned ・manual ・unknown は残る)", () => {
    expect(visiblePunishMovePickEntries(entries).map((e) => e.moveId)).toEqual([10, 20, 22, 30, 40]);
  });
  it("resolvePunishMoveSelection: 選んだ分類の、並ぶ技すべて ・0 件は空の some ・types 以外はそのまま", () => {
    const visible = visiblePunishMovePickEntries(entries);
    expect(resolvePunishMoveSelection({ kind: "types", categories: ["normal", "special"] }, visible)).toEqual({
      kind: "some",
      ids: [10, 20, 22],
    });
    expect(resolvePunishMoveSelection({ kind: "types", categories: ["other"] }, visible)).toEqual({
      kind: "some",
      ids: [30],
    });
    expect(resolvePunishMoveSelection({ kind: "types", categories: ["throw"] }, visible)).toEqual({
      kind: "some",
      ids: [],
    });
    const some = { kind: "some" as const, ids: [10] };
    expect(resolvePunishMoveSelection(some, visible)).toBe(some);
  });
  it("withMoveSelected: types のときは変えない(戻り先)", () => {
    const sel = { kind: "types" as const, categories: ["normal"] };
    expect(withMoveSelected(sel, 99)).toBe(sel);
  });
  it("punishMovesToDropOnTabChange: 技を指定の選択のうち none の技だけ(並ばない id は外さない)", () => {
    expect(
      punishMovesToDropOnTabChange({ kind: "some", ids: [10, 11, 99] }, entries).map((e) => e.moveId),
    ).toEqual([11]);
    expect(punishMovesToDropOnTabChange({ kind: "types", categories: ["normal"] }, entries)).toEqual([]);
    expect(punishMovesToDropOnTabChange({ kind: "all" }, entries)).toEqual([]);
  });
  it("withoutMoves: 外す ・空なら none ・some 以外はそのまま", () => {
    expect(withoutMoves({ kind: "some", ids: [10, 11] }, [11])).toEqual({ kind: "some", ids: [10] });
    expect(withoutMoves({ kind: "some", ids: [11] }, [11])).toEqual({ kind: "none" });
    expect(withoutMoves({ kind: "all" }, [11])).toEqual({ kind: "all" });
  });
});
