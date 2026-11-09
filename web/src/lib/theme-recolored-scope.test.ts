import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { productionFiles, RAW_COLOR_RE, SRC_DIR, scanFile, type RawColorHit } from "@/test/raw-color-scan";

// M50-02 §4.3 ・M50-06: web/src 全体の見張り。ALLOWED_RAW に載せた出現を除き、生の色のクラスが 1 件でも在ると
// 赤になる(theme-color-map.test.ts の「表に無いクラス 0 件」とは別の検査)。
//
// ★M50-06 で RECOLORED_SCOPE を ["./"](web/src 全体)へ反転した。M50-02〜05 は群ごとに項目を足して広げてきた
//   (最後は 29 項目)。今は新しく書く生の色のクラスが、どのファイルでも赤になる(DES-005 §8.1「生の色のクラスを新しく書かない」)。
// ★残してよい出現は ALLOWED_RAW に場所と理由つきで載せる。単位は 2 形(下の AllowedRaw)。

/** 見張りの範囲(web/src からの相対パス。末尾 "/" はディレクトリ。"./" は web/src 全体)。 */
const RECOLORED_SCOPE: readonly string[] = ["./"];

/**
 * 残してよい生の色。
 * - ファイル全体(cls を持たない): 1 ファイルに多数のクラスを持つもの(対応表そのもの)。
 * - クラス × 印(cls と marker): 同じ行に marker の文字列がある出現だけを許す。
 *   ★「ファイル × クラス」だと、同じファイルの他の要素に同じクラスを戻しても見逃す(M50-02 レビュー 中-3 ・M50-05)。
 *   ⇒ 印(data-testid 等)の付いた 1 要素に絞る。
 */
type AllowedRaw =
  | { file: string; reason: string }
  | { file: string; cls: string; marker: string; reason: string };

const ALLOWED_RAW: readonly AllowedRaw[] = [
  // 生の色 → 意味の色の対応表そのもの(鍵が生の色のクラス。M50-01)。
  { file: "lib/theme-color-map.ts", reason: "color-map-itself" },
  // QR の白い地。暗い配色でも読み取れる白地(対応表の注記 qr-exception ・D-1247 F)。
  {
    file: "features/config/QRCodeModal.tsx",
    cls: "bg-white",
    marker: 'data-testid="qr-code-surface"',
    reason: "qr-exception",
  },
];

/** 出現が ALLOWED_RAW のどれに当たるか(当たらなければ undefined)。 */
function allowedBy(h: RawColorHit, lineText: string): AllowedRaw | undefined {
  return ALLOWED_RAW.find((a) =>
    "cls" in a ? a.file === h.file && a.cls === h.cls && lineText.includes(a.marker) : a.file === h.file,
  );
}

function lineOf(h: RawColorHit): string {
  return fs.readFileSync(path.join(SRC_DIR, h.file), "utf8").split("\n")[h.line - 1] ?? "";
}

function inScope(rel: string): boolean {
  return RECOLORED_SCOPE.some((s) => (s === "./" ? true : s.endsWith("/") ? rel.startsWith(s) : rel === s));
}

function scopeHits(): RawColorHit[] {
  return productionFiles()
    .map((abs) => ({ abs, rel: path.relative(SRC_DIR, abs).split(path.sep).join("/") }))
    .filter(({ rel }) => inScope(rel))
    .flatMap(({ abs }) => scanFile(abs))
    .filter((h) => !allowedBy(h, lineOf(h)));
}

describe("生の色のクラスの見張り(web/src 全体。M50-02 ・M50-06)", () => {
  it("走査の正規表現の陽性対照(生の色を拾い、意味の色は拾わない)", () => {
    // ★出現が 0 件になると「0 件」は正規表現が壊れていても緑になる。⇒ 正規表現そのものを固定の文字列で確かめる。
    // ★theme-color-map.test.ts の件数の下限(M50-01〜05 で 1,000 → 500 → 400 → > 0)は M50-06 で外した。空振りの検出はこの対照と、
    //   下の「走査が空振りしていない」・ALLOWED_RAW の「対応表そのものに出現がある」が持つ。
    const sample =
      'className="bg-white hover:bg-gray-100 text-slate-500 data-[state=active]:border-blue-600 bg-black/50 ring-emerald-500 ' +
      'bg-card text-muted-foreground border-input bg-info/15 text-info-foreground"';
    const found = [...sample.matchAll(RAW_COLOR_RE)].map((m) => m[1]);
    expect(found).toEqual(["bg-white", "bg-gray-100", "text-slate-500", "border-blue-600", "bg-black/50", "ring-emerald-500"]);
  });

  it("一覧の各項目が実在する(書き違えで見張りが空振りしない)", () => {
    for (const s of RECOLORED_SCOPE) {
      const abs = path.join(SRC_DIR, s);
      expect(fs.existsSync(abs), `在らない: ${s}`).toBe(true);
      expect(fs.statSync(abs).isDirectory(), `末尾の "/" とディレクトリか否かが合わない: ${s}`).toBe(s.endsWith("/"));
    }
  });

  it("走査が空振りしていない(一覧の範囲に *.ts(x) が在る)", () => {
    const files = productionFiles().filter((abs) =>
      inScope(path.relative(SRC_DIR, abs).split(path.sep).join("/")),
    );
    expect(files.length).toBeGreaterThan(RECOLORED_SCOPE.length);
  });

  it("web/src に生の色のクラスが 0 件(ALLOWED_RAW を除く)", () => {
    const hits = scopeHits().map((h) => `${h.file}:${h.line} ${h.raw}`);
    expect(hits, `生の色が残っている:\n${hits.join("\n")}`).toEqual([]);
  });

  it("ALLOWED_RAW の各項目は、実際に出現する(余りを残さない)・印つきの例外はちょうど 1 か所", () => {
    for (const a of ALLOWED_RAW) {
      const hits = scanFile(path.join(SRC_DIR, a.file)).filter((h) => allowedBy(h, lineOf(h)) === a);
      if ("cls" in a) {
        expect(hits.length, `印つきの例外は 1 か所に絞る: ${a.file} ${a.cls} ${a.marker}`).toBe(1);
      } else {
        expect(hits.length, `出現しない例外: ${a.file}`).toBeGreaterThan(0);
      }
    }
  });
});
