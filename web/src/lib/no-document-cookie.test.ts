import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// M48-05: ★画面(web/src)は Cookie を読み書きしない。
//
// 選んだ利用者はサーバのセッション(Cookie tacpendium_user・HttpOnly)に持つ。Cookie は
// サーバが付け、ブラウザが送るだけである(D-401 の前提・CHANGE-249 §2-e)。
// ★これまで固定は E2E の「再読み込みでログインを求めない」だけであり、`document.cookie`
// の不使用は人のレビューで確かめていた(m22-02-review)。書いた時点で赤くなるようにここで固定する。

const SRC = join(__dirname, "..");
const SELF = relative(SRC, __filename);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

describe("web/src は Cookie を触らない", () => {
  const files = sourceFiles(SRC).filter((p) => relative(SRC, p) !== SELF);

  it("★走査対象が空でない(陽性対照)", () => {
    expect(files.length).toBeGreaterThan(100);
    expect(files.some((p) => p.endsWith("CurrentUserProvider.tsx"))).toBe(true);
  });

  it("document.cookie を書いていない", () => {
    const hits = files.filter((p) => readFileSync(p, "utf8").includes("document.cookie"));
    expect(hits.map((p) => relative(SRC, p))).toEqual([]);
  });
});
