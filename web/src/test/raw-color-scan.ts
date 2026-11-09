import fs from "node:fs";
import path from "node:path";

// M50-02: 生の色のクラスの走査(テスト専用の補助)。
// ★使う側は 2 本＝theme-color-map.test.ts(表に無いクラス 0 件)と theme-recolored-scope.test.ts(web/src 全体で 0 件。ALLOWED_RAW を除く)。
//   同じ正規表現を 2 か所に持つと片方だけ直して見張りが空振りするため、ここに 1 つだけ置く。
// ★走査の範囲は web/src のテスト以外の *.ts / *.tsx(check-ui-japanese-literals.sh と同じ)。

/** web/src の絶対パス。 */
export const SRC_DIR = path.resolve(__dirname, "..");

/**
 * 生の色のクラス。修飾(hover: ・sm: ・group-[.x]: 等)を外す前の形も拾う。色相 ・段 ・不透明度まで。
 * m[1] は修飾を外したクラス(対応表の鍵の形)。
 */
export const RAW_COLOR_RE =
  /\b(?:[a-z0-9[\].-]+:)*((?:bg|text|border|ring|divide|outline|from|to|via|fill|stroke|placeholder|ring-offset|accent|caret|decoration|shadow)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black)(?:-\d{2,3})?(?:\/\d+)?)\b/g;

/** dir 以下のテスト以外の *.ts / *.tsx(絶対パス)。 */
export function productionFiles(dir: string = SRC_DIR): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...productionFiles(full));
    else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

export interface RawColorHit {
  /** web/src からの相対パス(区切りは "/")。 */
  file: string;
  line: number;
  /** 修飾を外したクラス。 */
  cls: string;
  /** 修飾を含めた出現そのもの。 */
  raw: string;
}

/** 1 ファイルの生の色のクラスの出現。 */
export function scanFile(absPath: string): RawColorHit[] {
  const rel = path.relative(SRC_DIR, absPath).split(path.sep).join("/");
  const hits: RawColorHit[] = [];
  const lines = fs.readFileSync(absPath, "utf8").split("\n");
  lines.forEach((text, i) => {
    for (const m of text.matchAll(RAW_COLOR_RE)) {
      hits.push({ file: rel, line: i + 1, cls: m[1], raw: m[0] });
    }
  });
  return hits;
}
