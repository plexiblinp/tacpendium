import { useEffect } from "react";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";

import { PunishTree } from "./PunishTree";
import type { PunishReturnTarget } from "../returnTarget";
import type { PunishTree as PunishTreeData } from "../types";

// 出力全体を凍結する golden(段 0)。シナリオ(操作の列)ごとに、各手番の後の
//   (a) 描画の結果(要素の木。タグ ・状態の属性 ・入力の値 ・disabled ・focus ・自身の文言。className は持たない)
//   (b) 外へ出したもの(API へ送った要求 ・キャッシュの無効化 ・トースト ・遷移と渡した state ・
//       フォーカスとスクロールの対象)を 1 本の列に呼ぶ順で
// を JSON の期待値と丸ごと比べる。言語は本物の i18n(ja を既定に、一部を en でも)。
// API のフックは差し替えない(既存の PunishTree.test.tsx と同じく fetch を差し替える)。
//
// 期待値の更新: TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run <本ファイル>
//   (意図して振る舞いを変えたときだけ。差分を読み、変えたい所だけが変わったことを確かめる)
// vitest は web/ を root に走る(referenced-keys.test.ts と同じ解決)。
const GOLDEN_PATH = join(
  process.cwd(),
  "src/features/punish/components/testdata/punish-tree.golden.json",
);
const UPDATE = process.env.TACPENDIUM_UPDATE_GOLDEN === "1";

// ---- 外へ出したものの記録(呼ぶ順を 1 本の列で持つ) ----
type Effect = Record<string, unknown>;
let effects: Effect[] = [];

// キーの並びは外から観測できない(state ・本文のオブジェクトは並べ替えて比べる)。関数は印だけ残す。
function canonical(v: unknown): unknown {
  return JSON.parse(
    JSON.stringify(v, (_k, x: unknown) => {
      if (typeof x === "function") return "[fn]";
      return x && typeof x === "object" && !Array.isArray(x)
        ? Object.fromEntries(
            Object.entries(x as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : 1)),
          )
        : x;
    }),
  );
}

// ---- トースト(sonner)の記録。「開く」の action は手番から押せるよう最後のものを持つ ----
let lastToastAction: (() => void) | null = null;
function recordToast(kind: string) {
  return (message: unknown, opts?: { action?: { onClick?: () => void } }) => {
    effects.push({ ev: `toast.${kind}`, message, opts: canonical(opts ?? null) });
    if (opts?.action?.onClick) lastToastAction = opts.action.onClick;
  };
}
vi.mock("sonner", () => ({
  toast: {
    success: (m: unknown, o?: never) => recordToast("success")(m, o),
    info: (m: unknown, o?: never) => recordToast("info")(m, o),
    error: (m: unknown, o?: never) => recordToast("error")(m, o),
  },
}));

// ---- fetch の差し替え ----
// GET は子の部品(技の別名の表示)が引くもの。記録しない(本部品が外へ出すものではない)。
// GET 以外(採否 ・pruning ・採用 ・変換)は method ・URL ・本文を記録する。
type Mut = (method: string, url: string) => Response | Promise<Response>;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const noContent = () => new Response(null, { status: 204 });
const MATERIALIZE_NEW = { comboId: 300, alreadyExisted: false, adoptedExisting: false, damageAdded: true };
const defaultMut: Mut = (_m, url) => (url.includes("/materialize") ? json(MATERIALIZE_NEW) : noContent());
let mut: Mut = defaultMut;

// 技の別名(既定のプリセット＝srk)。自キャラ 1 の hadoken ・相手 2 の fireball にだけ別名がある。
//   ⇒ 自キャラ ／ 相手キャラのどちらの id で引いたかが DOM に出る。
const MOVES: Record<string, unknown[]> = {
  "1": [{ id: 900, code: "hadoken", category: "special", nameJa: "波動拳" }],
  "2": [{ id: 950, code: "fireball", category: "special", nameJa: "飛び道具" }],
};
const ALIASES: Record<string, unknown[]> = {
  "1": [{ moveId: 900, moveCode: "hadoken", moveCategory: "special", characterId: 1, aliasText: "236P" }],
  "2": [{ moveId: 950, moveCode: "fireball", moveCategory: "special", characterId: 2, aliasText: "214P" }],
};
function getResponse(url: string): Response {
  if (url === "/api/config") return json({ defaults: { presetId: 5 } });
  if (url === "/api/presets") return json([{ id: 5, code: "srk", name: "SRK", isBuiltin: true }]);
  const mv = /^\/api\/moves\?character_id=(\d+)$/.exec(url);
  if (mv) return json({ items: MOVES[mv[1]] ?? [] });
  const al = /^\/api\/presets\/5\/aliases\?character_id=(\d+)$/.exec(url);
  if (al) return json(ALIASES[al[1]] ?? []);
  return json({ error: { code: "NOT_FOUND", message: "not found" } }, 404);
}

// ---- 描画の結果の直列化 ----
const ATTRS = [
  "data-testid",
  "type",
  "role",
  "tabindex",
  "aria-label",
  "aria-pressed",
  "aria-expanded",
  "title",
  "placeholder",
  "data-punish-combo-id",
  "data-punish-register-for",
  "data-punish-manual-for",
  "data-punish-manual-register-for",
  "data-punish-registered-combo-id",
  "data-i18n-data",
];
function ownText(el: Element): string {
  let s = "";
  for (const n of Array.from(el.childNodes)) {
    if (n.nodeType === Node.TEXT_NODE) s += n.textContent ?? "";
  }
  return s.replace(/\s+/g, " ").trim();
}
function serialize(root: Element): string[] {
  const out: string[] = [];
  const walk = (el: Element, depth: number) => {
    const parts = [el.tagName.toLowerCase()];
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (v != null) parts.push(`${a}=${JSON.stringify(v)}`);
    }
    if (el instanceof HTMLInputElement) parts.push(`value=${JSON.stringify(el.value)}`);
    if ((el instanceof HTMLButtonElement || el instanceof HTMLInputElement) && el.disabled) {
      parts.push("disabled");
    }
    if (el === document.activeElement) parts.push("focused");
    const text = ownText(el);
    out.push(`${"  ".repeat(depth)}<${parts.join(" ")}>${text ? " " + text : ""}`);
    for (const c of Array.from(el.children)) walk(c, depth + 1);
  };
  walk(root, 0);
  return out;
}
// フォーカス ・スクロールの対象の名前(タグ ・目印の属性 ・自身の文言)。
function describeEl(el: Element): string {
  const parts = [el.tagName.toLowerCase()];
  for (const a of Array.from(el.attributes)) {
    if (a.name.startsWith("data-punish-") || a.name === "role" || a.name === "aria-label") {
      parts.push(`${a.name}=${JSON.stringify(a.value)}`);
    }
  }
  const text = ownText(el);
  return `<${parts.join(" ")}>${text ? " " + text : ""}`;
}

// ---- 遷移の観測(新規登録 ・コンボ詳細)。マウントした時点の場所と state を積む ----
function NavProbe() {
  const loc = useLocation();
  useEffect(() => {
    effects.push({
      ev: "navigate",
      pathname: loc.pathname,
      search: loc.search,
      state: canonical(loc.state ?? null),
    });
    // 初回のマウントだけ(遷移 1 回につき 1 行)。
  }, []);
  return <div data-probe="navigated" />;
}

// ---- fixture ----
type Combo = PunishTreeData["nodes"][number]["starters"][number]["combos"][number];
type Starter = PunishTreeData["nodes"][number]["starters"][number];
type Registered = PunishTreeData["manualReviewNodes"][number]["registeredCombos"][number];
const combo = (comboId: number, extra: Partial<Combo> = {}): Combo => ({
  comboId,
  stepCount: 3,
  adopted: false,
  hasMaterializedVersion: false,
  ...extra,
});

// 相手技 10 の始動技 100(ground)。採用のボタンの 4 通り ・変換のボタンの有無 ・変換済みの畳みを持つ。
const ST_GROUND: Starter = {
  moveId: 100,
  code: "standing_light_punch",
  nameJa: "立ち弱P",
  lane: "ground",
  category: "normal",
  startup: 4,
  verdict: "adopted",
  note: "既存のメモ",
  combos: [
    combo(201, { damage: 1200, hitType: "normal", recipe: "立ち弱P > 波動拳" }),
    combo(202, { hitType: "just_parry_punish_counter", adopted: true, recipe: "" }),
    combo(203, { damage: 2100, stepCount: 4, hitType: "drive_impact_just_parry_punish_counter" }),
    combo(204, { hitType: "punish_counter", adopted: true }),
    combo(205, { damage: 1500, hitType: "normal", hasMaterializedVersion: true, recipe: "畳まれる側" }),
    combo(206, {}),
    combo(207, { hitType: "counter", adopted: true }),
  ],
};
// 同じ始動技の別のレーン(キーは moveId とレーンで分かれる)。名前が無い ・未検証 ・コンボ 0 件。
const ST_DASH: Starter = {
  moveId: 100,
  code: "standing_light_punch",
  lane: "dash",
  startup: 4,
  slack: 2,
  combos: [],
};
// ドライブインパクトの始動技(jump)。発生が無い ・不採用で記録済み。
const ST_JUMP_DI: Starter = {
  moveId: 102,
  code: "hadoken",
  nameJa: "インパクト",
  lane: "jump",
  category: "drive_impact",
  verdict: "unreachable",
  combos: [combo(208, { damage: 3000, hitType: "normal" })],
};
const REG = (comboId: number, extra: Partial<Registered> = {}): Registered => ({
  comboId,
  stepCount: 2,
  ...extra,
});

const TREE_MAIN: PunishTreeData = {
  selfCharacterId: 1,
  opponentCharacterId: 2,
  guardType: "just_parry",
  nodes: [
    { moveId: 10, code: "fireball", nameJa: "強P", advantage: 40, starters: [ST_GROUND, ST_DASH, ST_JUMP_DI] },
    { moveId: 11, code: "heavy_kick", advantage: 8, starters: [] },
  ],
  manualReviewNodes: [
    {
      moveId: 20,
      code: "fireball",
      nameJa: "飛び道具",
      reasonCode: "distance_dependent",
      registeredCombos: [
        REG(301, { damage: 900, starterMoveCode: "hadoken", starterMoveNameJa: "波動拳", recipe: "波動拳 > SA1" }),
        REG(302, { recipe: "" }),
      ],
    },
    { moveId: 21, code: "heavy_punch", reasonCode: "data_missing", registeredCombos: [] },
    { moveId: 22, code: "drive_rush", nameJa: "ラッシュ", reasonCode: "unknown_damage", registeredCombos: [REG(303, { starterMoveCode: "lp" })] },
    { moveId: 23, code: "throw", nameJa: "投げ", reasonCode: "zero_recovery", registeredCombos: [] },
    { moveId: 24, code: "taunt", nameJa: "挑発", reasonCode: "something_else", registeredCombos: [] },
  ],
};
const TREE_EMPTY: PunishTreeData = {
  selfCharacterId: 1,
  opponentCharacterId: 2,
  guardType: "just_parry",
  nodes: [],
  manualReviewNodes: [],
};
// 取り直したツリー(保存した行 209 ・手動確認の 304 が現れる)。
const TREE_REFETCHED: PunishTreeData = {
  ...TREE_MAIN,
  nodes: [
    {
      ...TREE_MAIN.nodes[0],
      starters: [{ ...ST_GROUND, combos: [...ST_GROUND.combos, combo(209, { hitType: "normal" })] }, ST_DASH, ST_JUMP_DI],
    },
    TREE_MAIN.nodes[1],
  ],
  manualReviewNodes: [
    { ...TREE_MAIN.manualReviewNodes[0], registeredCombos: [...TREE_MAIN.manualReviewNodes[0].registeredCombos, REG(304)] },
    ...TREE_MAIN.manualReviewNodes.slice(1),
  ],
};

// ---- シナリオ ----
type Props = {
  tree: PunishTreeData;
  guardType: string;
  returnTarget?: PunishReturnTarget | null;
  refreshing?: boolean;
};
type Ctx = {
  root: () => HTMLElement;
  user: ReturnType<typeof userEvent.setup>;
  setProps: (p: Partial<Props>) => void;
};
type Step = { label: string; run: (c: Ctx) => unknown };
type Scenario = {
  name: string;
  lang?: "ja" | "en";
  props?: Partial<Props>;
  // true = scrollIntoView を持つ環境(実ブラウザ)。既定は jsdom の素の状態(持たない)。
  scroll?: boolean;
  mut?: Mut;
  steps: Step[];
};

const tk = (key: string, opts?: Record<string, unknown>) => i18n.t(key, opts) as string;
const sections = (c: Ctx) => Array.from(c.root().querySelectorAll(":scope > section")) as HTMLElement[];
const childLis = (el: Element) => Array.from(el.querySelectorAll(":scope > ul > li")) as HTMLElement[];
const oppRow = (c: Ctx, i: number) => childLis(sections(c)[0])[i];
const oppToggle = (c: Ctx, i: number) => oppRow(c, i).querySelector<HTMLElement>(":scope > div > [role=button]")!;
const starterRow = (c: Ctx, o: number, s: number) => childLis(oppRow(c, o))[s];
const starterToggle = (c: Ctx, o: number, s: number) =>
  starterRow(c, o, s).querySelector<HTMLElement>(":scope > div > [role=button]")!;
const comboRow = (c: Ctx, id: number) => c.root().querySelector<HTMLElement>(`[data-punish-combo-id="${id}"]`)!;
const byLabel = (el: Element, key: string) => el.querySelector<HTMLElement>(`[aria-label="${tk(key)}"]`)!;
const click = (el: Element) => fireEvent.click(el);
const change = (el: Element, value: string) => fireEvent.change(el, { target: { value } });

// 3 階層を開く(相手技 10 → 始動技 100 ground)。
const openGround: Step[] = [
  { label: "相手技 10 を開く", run: (c) => click(oppToggle(c, 0)) },
  { label: "始動技 100(ground)を開く", run: (c) => click(starterToggle(c, 0, 0)) },
];
const openJumpDI: Step[] = [
  { label: "相手技 10 を開く", run: (c) => click(oppToggle(c, 0)) },
  { label: "始動技 102(jump ・DI)を開く", run: (c) => click(starterToggle(c, 0, 2)) },
];
const adoptButtonOf = (c: Ctx, id: number) => comboRow(c, id).querySelector<HTMLElement>("button[aria-pressed]")!;
// 変換のボタン＝行の直下のボタンのうち、番号(先頭)・採用(aria-pressed)・隠す(aria-label)でないもの。
const materializeButtonOf = (c: Ctx, id: number) =>
  Array.from(comboRow(c, id).querySelectorAll<HTMLElement>(":scope > button"))
    .slice(1)
    .find((b) => !b.hasAttribute("aria-pressed") && !b.hasAttribute("aria-label"))!;
const verdictButtons = (c: Ctx, o: number, s: number) =>
  Array.from(starterRow(c, o, s).querySelectorAll<HTMLElement>(":scope > div > button[aria-pressed]"));
const pruneButton = (c: Ctx, o: number) => {
  const bs = oppRow(c, o).querySelectorAll<HTMLElement>(":scope > div > button");
  return bs[bs.length - 1];
};
const failing = (status: number, body: unknown): Mut => (m, url) =>
  m === "GET" ? getResponse(url) : json(body, status);

const RT_TREE_SAVED: PunishReturnTarget = { opponentMoveId: 10, starterMoveId: 100, lane: "ground", registeredComboId: 201 };
const RT_MANUAL = (registeredComboId: number | null, opponentMoveId = 20): PunishReturnTarget => ({
  opponentMoveId,
  lane: "manual",
  registeredComboId,
});

const SCENARIOS: Scenario[] = [
  // ===== 描画 =====
  { name: "空のツリー(候補 0 ・手動確認 0)", props: { tree: TREE_EMPTY }, steps: [] },
  {
    name: "3 階層の展開と畳み(相手技 → 始動技 → 孫 ・変換済みの畳み)",
    steps: [
      ...openGround,
      { label: "変換済みの畳みを開く", run: (c) => click(starterRow(c, 0, 0).querySelector("button[aria-expanded]")!) },
      { label: "変換済みの畳みを閉じる", run: (c) => click(starterRow(c, 0, 0).querySelector("button[aria-expanded]")!) },
      { label: "始動技 100(dash)を開く", run: (c) => click(starterToggle(c, 0, 1)) },
      { label: "始動技 102(jump)を開く", run: (c) => click(starterToggle(c, 0, 2)) },
      { label: "始動技 100(ground)を閉じる", run: (c) => click(starterToggle(c, 0, 0)) },
      { label: "相手技 11(始動技 0 件)を開く", run: (c) => click(oppToggle(c, 1)) },
      { label: "相手技 10 を閉じる", run: (c) => click(oppToggle(c, 0)) },
      { label: "相手技 10 を開き直す(始動技の開閉は残る)", run: (c) => click(oppToggle(c, 0)) },
    ],
  },
  {
    name: "ガードのタブ(block)では採用のボタンの出し分けが変わる",
    props: { guardType: "block" },
    steps: [
      ...openGround,
      { label: "変換済みの畳みを開く", run: (c) => click(starterRow(c, 0, 0).querySelector("button[aria-expanded]")!) },
    ],
  },
  { name: "未知のタブ(採用のボタンは出ない)", props: { guardType: "unknown_guard" }, steps: [...openGround] },

  // ===== 採否(verdict)=====
  {
    name: "採否: 押下中の採用を押すと解除 ・不採用を押すと note を添えて記録",
    steps: [
      ...openGround,
      { label: "押下中の「採用」を押す(解除＝DELETE)", run: (c) => click(verdictButtons(c, 0, 0)[0]) },
      { label: "不採用の理由を入力", run: (c) => change(byLabel(starterRow(c, 0, 0), "punish.tree.rejectNote"), "  遠い  ") },
      { label: "「不採用」を押す(POST ・note は trim)", run: (c) => click(verdictButtons(c, 0, 0)[1]) },
    ],
  },
  {
    name: "採否: 未検証の始動技を採用(note は既存が無いので null)・空白の note は null",
    steps: [
      { label: "相手技 10 を開く", run: (c) => click(oppToggle(c, 0)) },
      { label: "dash の「採用」を押す", run: (c) => click(verdictButtons(c, 0, 1)[0]) },
      { label: "dash の理由に空白だけを入力", run: (c) => change(byLabel(starterRow(c, 0, 1), "punish.tree.rejectNote"), "   ") },
      { label: "dash の「不採用」を押す", run: (c) => click(verdictButtons(c, 0, 1)[1]) },
      { label: "jump の押下中の「不採用」を押す(解除)", run: (c) => click(verdictButtons(c, 0, 2)[1]) },
      { label: "jump の「採用」を押す(既存の note 無し)", run: (c) => click(verdictButtons(c, 0, 2)[0]) },
    ],
  },
  {
    name: "採否: ground の「採用」以外を押すと既存の note を送る",
    steps: [...openGround, { label: "ground の「不採用」を押す(入力なし＝既存の note)", run: (c) => click(verdictButtons(c, 0, 0)[1]) }],
  },

  // ===== pruning =====
  {
    name: "pruning: note あり ・なし",
    steps: [
      { label: "相手技 10 の理由を入力", run: (c) => change(byLabel(oppRow(c, 0), "punish.tree.pruneNote"), " 届かない ") },
      { label: "相手技 10 を隠す", run: (c) => click(pruneButton(c, 0)) },
      { label: "相手技 11 を隠す(理由なし)", run: (c) => click(pruneButton(c, 1)) },
    ],
  },
  {
    name: "pruning: 失敗は理由つきのトーストで出す(M55-01)",
    mut: failing(500, { error: { code: "INTERNAL", message: "boom" } }),
    steps: [{ label: "相手技 10 を隠す", run: (c) => click(pruneButton(c, 0)) }],
  },

  // ===== 採用 =====
  {
    name: "採用: 採用 ・採用の解除 ・もう一方のタブの採用済みを押す",
    steps: [
      ...openGround,
      { label: "203 を採用", run: (c) => click(adoptButtonOf(c, 203)) },
      { label: "202 の採用を解除", run: (c) => click(adoptButtonOf(c, 202)) },
      { label: "204(もう一方のタブの採用済み)を押す(解除)", run: (c) => click(adoptButtonOf(c, 204)) },
      { label: "207(通常版の採用済み)を押す(解除)", run: (c) => click(adoptButtonOf(c, 207)) },
    ],
  },
  {
    name: "採用: サーバの拒否(VAL-C17)の理由をトーストへ出す",
    mut: failing(400, {
      error: {
        code: "VALIDATION_FAILED",
        message: "validation failed",
        details: {
          validations: {
            issues: [
              { code: "VAL-C17", severity: "error", message: "パニッシュカウンター版ではありません" },
              { code: "VAL-X", severity: "warning", message: "warning は出さない" },
            ],
          },
        },
      },
    }),
    steps: [...openGround, { label: "203 を採用", run: (c) => click(adoptButtonOf(c, 203)) }],
  },
  {
    name: "採用: 理由の無い失敗",
    mut: failing(500, { error: { code: "INTERNAL", message: "" } }),
    steps: [...openGround, { label: "203 を採用", run: (c) => click(adoptButtonOf(c, 203)) }],
  },

  // ===== 変換(materialize)=====
  {
    name: "変換: 新規に作る(ダメージを加算)→ トーストの「開く」で詳細へ",
    steps: [
      ...openGround,
      { label: "201 を変換", run: (c) => click(materializeButtonOf(c, 201)) },
      { label: "トーストの「開く」を押す", run: () => act(() => lastToastAction?.()) },
    ],
  },
  {
    name: "変換: 加算しなかった理由(基のダメージ無し)",
    mut: (m, url) => (m === "GET" ? getResponse(url) : json({ ...MATERIALIZE_NEW, damageAdded: false, damageSkipReason: "base_damage_null" })),
    steps: [...openGround, { label: "206 を変換", run: (c) => click(materializeButtonOf(c, 206)) }],
  },
  {
    name: "変換: ジャストパリィは計算しない",
    mut: (m, url) => (m === "GET" ? getResponse(url) : json({ ...MATERIALIZE_NEW, damageAdded: false, damageSkipReason: "just_parry_manual" })),
    steps: [...openGround, { label: "201 を変換", run: (c) => click(materializeButtonOf(c, 201)) }],
  },
  {
    name: "変換: インパクト始動(ボタンの title が変わる ・計算しない)",
    mut: (m, url) => (m === "GET" ? getResponse(url) : json({ ...MATERIALIZE_NEW, damageAdded: false, damageSkipReason: "drive_impact_manual" })),
    steps: [...openJumpDI, { label: "208 を変換", run: (c) => click(materializeButtonOf(c, 208)) }],
  },
  {
    name: "変換: 既存と一致(採用した ・開くだけ)",
    mut: (() => {
      let n = 0;
      return (m: string, url: string) => {
        if (m === "GET") return getResponse(url);
        n += 1;
        return json({ comboId: 400 + n, alreadyExisted: true, adoptedExisting: n === 1, damageAdded: false });
      };
    })(),
    steps: [
      ...openGround,
      { label: "201 を変換(既存を採用)", run: (c) => click(materializeButtonOf(c, 201)) },
      { label: "206 を変換(既存を開くだけ)", run: (c) => click(materializeButtonOf(c, 206)) },
      { label: "トーストの「開く」を押す", run: () => act(() => lastToastAction?.()) },
    ],
  },
  {
    name: "変換: 失敗(検証エラーの理由 ・JSON でない本文)",
    mut: (() => {
      let n = 0;
      return (m: string, url: string) => {
        if (m === "GET") return getResponse(url);
        n += 1;
        return n === 1
          ? json(
              {
                error: {
                  code: "VALIDATION_FAILED",
                  message: "validation failed",
                  details: { validations: { issues: [{ code: "VAL-C15", severity: "error", message: "ダメージが空です" }] } },
                },
              },
              400,
            )
          : new Response("gateway down", { status: 502 });
      };
    })(),
    steps: [
      ...openGround,
      { label: "201 を変換(検証エラー)", run: (c) => click(materializeButtonOf(c, 201)) },
      { label: "206 を変換(JSON でない本文)", run: (c) => click(materializeButtonOf(c, 206)) },
    ],
  },
  {
    name: "変換: 要求中は変換のボタンがすべて押せない",
    mut: (m, url) => (m === "GET" ? getResponse(url) : new Promise<Response>(() => {})),
    steps: [...openGround, { label: "201 を変換(応答が返らない)", run: (c) => click(materializeButtonOf(c, 201)) }],
  },

  // ===== 今だけ隠す =====
  {
    name: "今だけ隠す: 始動技とコンボを隠し、件数を出し、元に戻す",
    steps: [
      ...openGround,
      { label: "コンボ 201 を隠す", run: (c) => click(byLabel(comboRow(c, 201), "punish.tree.hideCombo")) },
      { label: "変換済みの畳みを開く", run: (c) => click(starterRow(c, 0, 0).querySelector("button[aria-expanded]")!) },
      { label: "コンボ 205(変換済み)を隠す", run: (c) => click(byLabel(comboRow(c, 205), "punish.tree.hideCombo")) },
      { label: "始動技 dash を隠す", run: (c) => click(byLabel(starterRow(c, 0, 1), "punish.tree.hideStarter")) },
      { label: "元に戻す", run: (c) => click(sections(c)[0].querySelector(":scope > div > button")!) },
    ],
  },

  // ===== 新規登録へ渡す state =====
  {
    name: "新規登録: 成立ツリー(ground)",
    steps: [...openGround, { label: "「このコンボを新規登録する」", run: (c) => click(c.root().querySelector('[data-punish-register-for="10:100:ground"]')!) }],
  },
  {
    name: "新規登録: 成立ツリー(dash ・名前の無い始動技)",
    steps: [
      { label: "相手技 10 を開く", run: (c) => click(oppToggle(c, 0)) },
      { label: "始動技 dash を開く", run: (c) => click(starterToggle(c, 0, 1)) },
      { label: "「このコンボを新規登録する」", run: (c) => click(c.root().querySelector('[data-punish-register-for="10:100:dash"]')!) },
    ],
  },
  {
    name: "新規登録: 成立ツリー(jump ・DI 始動 ・ガードのタブ)",
    props: { guardType: "block" },
    steps: [...openJumpDI, { label: "「このコンボを新規登録する」", run: (c) => click(c.root().querySelector('[data-punish-register-for="10:102:jump"]')!) }],
  },
  {
    name: "新規登録: 手動確認の「登録して採用」",
    steps: [{ label: "相手技 22 の「登録して採用」", run: (c) => click(c.root().querySelector('[data-punish-manual-register-for="22"]')!) }],
  },
  {
    name: "遷移: コンボ番号を押すと詳細へ(成立ツリー)",
    steps: [...openGround, { label: "コンボ 201 の番号", run: (c) => click(comboRow(c, 201).querySelector("button")!) }],
  },
  {
    name: "遷移: コンボ番号を押すと詳細へ(手動確認の登録済み)",
    steps: [{ label: "コンボ 301 の番号", run: (c) => click(c.root().querySelector('[data-punish-registered-combo-id="301"] button')!) }],
  },

  // ===== 戻り先のフォーカス =====
  {
    name: "戻り先: 保存して戻る(ノードが開き、行にフォーカスと札。スクロールあり)",
    scroll: true,
    props: { returnTarget: RT_TREE_SAVED },
    steps: [{ label: "札を × で消す", run: (c) => click(byLabel(comboRow(c, 201), "punish.tree.dismissJustRegistered")) }],
  },
  {
    name: "戻り先: 保存して戻る(scrollIntoView の無い環境ではフォーカスだけ)",
    props: { returnTarget: RT_TREE_SAVED },
    steps: [],
  },
  {
    name: "戻り先: 取り直し中は待ち、取り直したツリーに現れたらフォーカス",
    scroll: true,
    props: { returnTarget: { ...RT_TREE_SAVED, registeredComboId: 209 }, refreshing: true },
    steps: [
      { label: "取り直しが済む(まだ無い ・refreshing のまま)", run: (c) => c.setProps({ refreshing: true }) },
      { label: "取り直したツリーが届く", run: (c) => c.setProps({ tree: TREE_REFETCHED, refreshing: false }) },
    ],
  },
  {
    name: "戻り先: 取り直しが済んでも無ければ開くだけで終える",
    props: { returnTarget: { ...RT_TREE_SAVED, registeredComboId: 209 }, refreshing: true },
    steps: [
      { label: "取り直しが済む(行は無い)", run: (c) => c.setProps({ refreshing: false }) },
      { label: "後から行が現れてもフォーカスしない", run: (c) => c.setProps({ tree: TREE_REFETCHED }) },
    ],
  },
  {
    name: "戻り先: 取り直したツリーから目印のノードが消えたら、取り直しの間は待ち、済んだら諦める",
    scroll: true,
    props: { returnTarget: { ...RT_TREE_SAVED, registeredComboId: 209 }, refreshing: true },
    steps: [
      { label: "ノードの無いツリーが届く(取り直し中)", run: (c) => c.setProps({ tree: TREE_EMPTY }) },
      { label: "取り直しが済む(ノードは無い)", run: (c) => c.setProps({ refreshing: false }) },
      { label: "後から行のあるツリーが現れてもフォーカスしない", run: (c) => c.setProps({ tree: TREE_REFETCHED }) },
    ],
  },
  {
    // ★M66-01 §4.3(§9.4-2): 待っている間に閉じたら待ちを捨てる。旧の名前は「開き直しただけでは探し直さず、
    //   次の取り直しでフォーカス」で、閉じた先へ後から勝手に開いて飛ぶ振る舞いを固定していた。
    name: "戻り先: 待っている間に相手技を閉じたら待ちを捨て、開き直しても次の取り直しでもフォーカスしない",
    scroll: true,
    props: { returnTarget: { ...RT_TREE_SAVED, registeredComboId: 209 }, refreshing: true },
    steps: [
      { label: "相手技 10 を閉じる", run: (c) => click(oppToggle(c, 0)) },
      { label: "取り直したツリーが届く(行はまだ描かれていない)", run: (c) => c.setProps({ tree: TREE_REFETCHED, refreshing: false }) },
      { label: "相手技 10 を開き直す(探し直さない)", run: (c) => click(oppToggle(c, 0)) },
      { label: "次の取り直しが始まる(置かない)", run: (c) => c.setProps({ refreshing: true }) },
    ],
  },
  {
    name: "戻り先: 目印が捨てられたら、後から行が現れてもフォーカスしない",
    props: { returnTarget: { ...RT_TREE_SAVED, registeredComboId: 209 }, refreshing: true },
    steps: [
      { label: "目印が捨てられる(タブの変更)", run: (c) => c.setProps({ returnTarget: null }) },
      { label: "取り直したツリーが届く", run: (c) => c.setProps({ tree: TREE_REFETCHED, refreshing: false }) },
    ],
  },
  {
    name: "戻り先: 変換済みに畳まれた行なら、その畳みも開いてフォーカス",
    scroll: true,
    props: { returnTarget: { ...RT_TREE_SAVED, registeredComboId: 205 } },
    steps: [],
  },
  {
    name: "戻り先: キャンセルで戻ると新規登録のボタンへフォーカス(札は無い)",
    props: { returnTarget: { opponentMoveId: 10, starterMoveId: 102, lane: "jump", registeredComboId: null } },
    steps: [],
  },
  {
    name: "戻り先: 目印のレーンが無ければ何もしない",
    props: { returnTarget: { opponentMoveId: 10, starterMoveId: 102, lane: "ground", registeredComboId: 208 } },
    steps: [],
  },
  {
    name: "戻り先: 手動確認で保存して戻る(行にフォーカスと札)",
    scroll: true,
    props: { returnTarget: RT_MANUAL(301) },
    steps: [{ label: "札を × で消す", run: (c) => click(byLabel(c.root().querySelector('[data-punish-registered-combo-id="301"]')!, "punish.tree.dismissJustRegistered")) }],
  },
  {
    name: "戻り先: 手動確認で保存した行がまだ無いときは取り直しを待つ",
    props: { returnTarget: RT_MANUAL(304), refreshing: true },
    steps: [{ label: "取り直したツリーが届く", run: (c) => c.setProps({ tree: TREE_REFETCHED, refreshing: false }) }],
  },
  {
    name: "戻り先: 手動確認で取り直しが済んでも無ければ諦める",
    props: { returnTarget: RT_MANUAL(304), refreshing: true },
    steps: [
      { label: "取り直しが済む(行は無い)", run: (c) => c.setProps({ refreshing: false }) },
      { label: "後から行が現れてもフォーカスしない", run: (c) => c.setProps({ tree: TREE_REFETCHED }) },
    ],
  },
  {
    name: "戻り先: 手動確認でキャンセルして戻ると「登録して採用」へフォーカス",
    props: { returnTarget: RT_MANUAL(null, 22) },
    steps: [],
  },
  {
    name: "戻り先: 目印の相手技が手動確認に無いときは何もしない",
    props: { returnTarget: RT_MANUAL(301, 99) },
    steps: [],
  },
  {
    name: "戻り先: 手動確認の目印は保存した行が別の相手技にあっても拾わない",
    props: { returnTarget: RT_MANUAL(303, 20) },
    steps: [{ label: "取り直しが済む", run: (c) => c.setProps({ refreshing: false }) }],
  },

  // ===== キーボード =====
  {
    name: "キーボード: 行の見出しは Enter ・Space で開閉し、ほかのキーでは動かない",
    steps: [
      { label: "相手技 10 の見出しで a(動かない)", run: (c) => fireEvent.keyDown(oppToggle(c, 0), { key: "a" }) },
      { label: "相手技 10 の見出しで Enter", run: (c) => fireEvent.keyDown(oppToggle(c, 0), { key: "Enter" }) },
      { label: "始動技 ground の見出しで Space", run: (c) => fireEvent.keyDown(starterToggle(c, 0, 0), { key: " " }) },
      { label: "始動技 ground の見出しで Space(閉じる)", run: (c) => fireEvent.keyDown(starterToggle(c, 0, 0), { key: " " }) },
      { label: "相手技 10 の見出しで Escape(動かない)", run: (c) => fireEvent.keyDown(oppToggle(c, 0), { key: "Escape" }) },
    ],
  },
  {
    name: "キーボード: user-event で見出しとネイティブのボタンを操作する",
    steps: [
      {
        label: "相手技 10 の見出しに focus して Enter",
        run: async (c) => {
          oppToggle(c, 0).focus();
          await c.user.keyboard("{Enter}");
        },
      },
      {
        label: "始動技 ground の見出しに focus して Space",
        run: async (c) => {
          starterToggle(c, 0, 0).focus();
          await c.user.keyboard(" ");
        },
      },
      {
        label: "203 の採用に focus して Enter",
        run: async (c) => {
          adoptButtonOf(c, 203).focus();
          await c.user.keyboard("{Enter}");
        },
      },
      {
        label: "不採用の理由に入力して、不採用に focus して Space",
        run: async (c) => {
          await c.user.click(byLabel(starterRow(c, 0, 0), "punish.tree.rejectNote"));
          await c.user.keyboard("{End}!");
          verdictButtons(c, 0, 0)[1].focus();
          await c.user.keyboard(" ");
        },
      },
    ],
  },

  // ===== 言語(en)=====
  {
    name: "en: 3 階層 ・手動確認 ・変換済みの畳み",
    lang: "en",
    steps: [
      ...openGround,
      { label: "変換済みの畳みを開く", run: (c) => click(starterRow(c, 0, 0).querySelector("button[aria-expanded]")!) },
      { label: "始動技 dash を開く", run: (c) => click(starterToggle(c, 0, 1)) },
      { label: "コンボ 201 を隠す", run: (c) => click(byLabel(comboRow(c, 201), "punish.tree.hideCombo")) },
    ],
  },
  {
    name: "en: ガードのタブの採用 ・変換のトースト",
    lang: "en",
    props: { guardType: "block" },
    steps: [
      ...openGround,
      { label: "201 を変換", run: (c) => click(materializeButtonOf(c, 201)) },
      { label: "204 の採用を解除", run: (c) => click(adoptButtonOf(c, 204)) },
    ],
  },
  {
    name: "en: 戻り先(保存)の札",
    lang: "en",
    props: { returnTarget: RT_MANUAL(301) },
    steps: [],
  },
  {
    name: "en: 空のツリー",
    lang: "en",
    props: { tree: TREE_EMPTY },
    steps: [],
  },
];

// ---- 実行 ----
async function flush() {
  // TanStack の通知は setTimeout(0) で配られる。数回回して落ち着かせる。
  for (let i = 0; i < 5; i++) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
  }
}

type Frame = { step: string; dom: string[]; effects: Effect[] };

const origFocus = HTMLElement.prototype.focus;
beforeAll(() => {
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = String(input);
    const method = (init?.method ?? "GET").toUpperCase();
    if (method === "GET") return getResponse(url);
    const body = init?.body == null ? null : JSON.parse(String(init.body));
    effects.push({ ev: "fetch", method, url, body: canonical(body) });
    return mut(method, url);
  });
  HTMLElement.prototype.focus = function (this: HTMLElement, opts?: FocusOptions) {
    effects.push({ ev: "focus", target: describeEl(this), opts: canonical(opts ?? null) });
    return origFocus.call(this, opts);
  };
});

async function runScenario(s: Scenario): Promise<Frame[]> {
  effects = [];
  lastToastAction = null;
  mut = s.mut ?? defaultMut;
  await i18n.changeLanguage(s.lang ?? "ja");
  if (s.scroll) {
    HTMLElement.prototype.scrollIntoView = function (this: HTMLElement, opts?: boolean | ScrollIntoViewOptions) {
      effects.push({ ev: "scrollIntoView", target: describeEl(this), opts: canonical(opts ?? null) });
    };
  }

  // ★後片付けは finally で行う(1 本が落ちても、記録用の scrollIntoView を後のシナリオへ持ち越さない)。
  try {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const origInvalidate = qc.invalidateQueries.bind(qc);
    qc.invalidateQueries = ((filters?: { queryKey?: unknown }) => {
      effects.push({ ev: "invalidateQueries", queryKey: filters?.queryKey });
      return origInvalidate(filters as never);
    }) as typeof qc.invalidateQueries;

    let props: Props = { tree: TREE_MAIN, guardType: "just_parry", returnTarget: null, refreshing: false, ...s.props };
    const ui = (p: Props) => (
      <QueryClientProvider client={qc}>
        <MemoryRouter useTransitions={false} initialEntries={["/punish/search"]}>
          <Routes>
            <Route path="/punish/search" element={<PunishTree {...p} />} />
            <Route path="/combos/new" element={<NavProbe />} />
            <Route path="/combos/:id" element={<NavProbe />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );
    const user = userEvent.setup();
    const { container, rerender, unmount } = render(ui(props));
    const ctx: Ctx = {
      root: () => container.firstElementChild as HTMLElement,
      user,
      setProps: (p) => {
        props = { ...props, ...p };
        rerender(ui(props));
      },
    };
    const frames: Frame[] = [];
    const capture = (step: string) => {
      frames.push({ step, dom: serialize(container), effects });
      effects = [];
    };
    await flush();
    capture("初期表示");
    for (const st of s.steps) {
      await st.run(ctx);
      await flush();
      capture(st.label);
    }
    unmount();
    qc.clear();
    return frames;
  } finally {
    if (s.scroll) {
      delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView;
    }
  }
}

const actual: Record<string, Frame[]> = {};
const expected: Record<string, Frame[]> | null = UPDATE
  ? null
  : (JSON.parse(readFileSync(GOLDEN_PATH, "utf8")) as Record<string, Frame[]>);

afterAll(async () => {
  HTMLElement.prototype.focus = origFocus;
  vi.restoreAllMocks();
  await i18n.changeLanguage("ja");
  if (UPDATE) {
    mkdirSync(dirname(GOLDEN_PATH), { recursive: true });
    writeFileSync(GOLDEN_PATH, JSON.stringify(actual, null, 1) + "\n");
  }
});

describe("PunishTree golden(描画と外へ出したものの全体)", () => {
  it("期待値のシナリオの集合が同じ", () => {
    if (UPDATE) return;
    expect(Object.keys(expected!).sort()).toEqual(SCENARIOS.map((s) => s.name).sort());
  });

  for (const s of SCENARIOS) {
    it(s.name, async () => {
      const frames = await runScenario(s);
      actual[s.name] = frames;
      if (!UPDATE) expect(frames).toEqual(expected![s.name]);
    });
  }
});
