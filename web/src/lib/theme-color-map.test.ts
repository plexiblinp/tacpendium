import path from "node:path";

import { describe, expect, it } from "vitest";

import { productionFiles, RAW_COLOR_RE, scanFile } from "@/test/raw-color-scan";

import { THEME_COLOR_MAP } from "./theme-color-map";

// M50-01 §4.3: 生の色のクラスの行き先が、対応表に 1 件残らず決まっていること(行き先の無いクラス 0 件)。
// ★走査の範囲は web/src のテスト以外の *.ts / *.tsx(check-ui-japanese-literals.sh と同じ)。
// ★走査の正規表現と補助は src/test/raw-color-scan.ts(M50-02 で切り出した。web/src 全体の見張りと共有)。

/** 生の色のクラスの出現(クラス → ファイルの一覧)。 */
function scanRawColors(): Map<string, string[]> {
  const hits = new Map<string, string[]>();
  for (const file of productionFiles()) {
    if (file.endsWith(`${path.sep}theme-color-map.ts`)) continue; // 表そのもの
    for (const h of scanFile(file)) {
      const list = hits.get(h.cls) ?? [];
      list.push(h.file);
      hits.set(h.cls, list);
    }
  }
  return hits;
}

describe("生の色 → 意味の色の対応表", () => {
  const hits = scanRawColors();

  // ★件数の下限のテスト(M50-01 の着手時点で 1,800 件超 → M50-03〜05 で 500 ・400 ・> 0)は M50-06 で外した。
  //   残る生の色は QR の白い地の 1 件だけになり、件数は意味を持たない。走査の空振りは theme-recolored-scope.test.ts の
  //   陽性対照(正規表現)・「走査が空振りしていない」(ファイル)・ALLOWED_RAW の「対応表そのものに出現がある」が見る。

  it("行き先の無い生の色のクラスが 0 件", () => {
    const missing = [...hits.keys()]
      .filter((cls) => !(cls in THEME_COLOR_MAP))
      .map((cls) => `${cls}(${[...new Set(hits.get(cls))].join(", ")})`);
    expect(missing, `対応表に無い: ${missing.join(" / ")}`).toEqual([]);
  });

  it("行き先は意味の色のトークン(生の色を行き先にしない)", () => {
    for (const [cls, entry] of Object.entries(THEME_COLOR_MAP)) {
      const targets = [entry.token, ...(entry.overrides ?? []).map((o) => o.token)];
      for (const t of targets) {
        expect(t, `${cls} → ${t}`).not.toMatch(RAW_COLOR_RE);
      }
    }
  });
});
