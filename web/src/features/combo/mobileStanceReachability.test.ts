import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { STANCES } from "./components/VirtualController/HitBoxLayout";

// ★★M48-07(CHANGE-255 c・レビュー 中-2): スマホの通常技タブ(3 択＝5 ・2 ・8)で
//   「入れられなくなる技は無い」を seed のデータで固定する回帰テスト。
//
// ★結論はデータに依存する——通常技タブが組める token(方向 ＋ 単ボタン)のうち、
//   3 択に無い方向(1 ・3 ・4 ・6 ・7 ・9)を含むものが、すべて他のタブ
//   (特殊技 ・必殺技 ・SA ・ターゲットコンボ)にも載る category であること。
//   ⇒ seed の差し替えで category=normal の方向つき token が入ると、スマホでだけ
//     入れられない技が黙って生まれる。本テストがそれを赤で止める。
// ★母集団は migrations の seed(実 DB と同じ投入元)である。character_data/*.csv ではない
//   (CSV は実 DB と一致しない＝moveSurfacing.roster.test.ts の冒頭)。
// ★7 ・9 は段階1 の縮約で 8 と同じ jumping_* に落ちるため、token が無ければ 3 択の 8 で届く。

// vitest の cwd は web/。migrations はリポジトリルート直下。
const MIGRATIONS_DIR = join(process.cwd(), "..", "migrations");

/** 3 択の姿勢以外の方向を含んでも届く category(= 他のタブに載る)。 */
const OTHER_TAB_CATEGORIES: ReadonlySet<string> = new Set([
  "unique",
  "special",
  "super_art",
  "critical_art",
  "target_combo",
]);

/** 通常技タブが組める token(方向 ＋ 単ボタン。`4/6MP` のような `/` 表記を含む)。 */
const NORMAL_TAB_TOKEN = /^((?:[1-9])(?:\/[1-9])*)?(LP|MP|HP|LK|MK|HK)$/;

function loadMoveCategories(): Map<number, { code: string; category: string }> {
  const sql = readFileSync(join(MIGRATIONS_DIR, "000004_data_seed_moves.up.sql"), "utf8");
  const out = new Map<number, { code: string; category: string }>();
  for (const m of sql.matchAll(/^\s*\((\d+), \d+, '([^']*)', '([^']*)'/gm)) {
    out.set(Number(m[1]), { code: m[2], category: m[3] });
  }
  return out;
}

function loadTokens(): Array<{ moveId: number; token: string }> {
  const sql = readFileSync(
    join(MIGRATIONS_DIR, "000005_data_seed_move_commands.up.sql"),
    "utf8",
  );
  return Array.from(sql.matchAll(/\((\d+), \d+, '([^']*)'\)/g), (m) => ({
    moveId: Number(m[1]),
    token: m[2],
  }));
}

describe("M48-07 スマホの 3 択で入れられなくなる技は無い(seed)", () => {
  const stanceDirs = new Set(STANCES.map((s) => String(s.dir)));

  it("3 択の姿勢は 5 ・2 ・8 である", () => {
    expect([...stanceDirs].sort()).toEqual(["2", "5", "8"]);
  });

  it("★3 択に無い方向を含む token の技は、すべて他のタブにも載る category である", () => {
    const moves = loadMoveCategories();
    const tokens = loadTokens();
    // ★パーサが空振りすると空集合で緑になる。⇒ 母集団が読めていることを先に主張する。
    expect(moves.size).toBeGreaterThan(1000);
    expect(tokens.length).toBeGreaterThan(1000);

    const offStance = tokens.filter(({ token }) => {
      const m = NORMAL_TAB_TOKEN.exec(token);
      if (!m || m[1] === undefined) return false;
      return m[1].split("/").some((d) => !stanceDirs.has(d));
    });
    // ★2026-09-27 の実測は 108 件(完了報告 §3-4)。空振りしていないことだけを見る。
    expect(offStance.length).toBeGreaterThan(100);

    const unreachable = offStance
      .map(({ moveId, token }) => ({ token, ...moves.get(moveId) }))
      .filter((r) => r.category === undefined || !OTHER_TAB_CATEGORIES.has(r.category));
    expect(unreachable).toEqual([]);
  });
});
