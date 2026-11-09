// テスト専用: seed CSV(`character_data/*.csv`)を `Move[]` へ写す最小ローダ。
//
// ★★本ファイルは実行時コードから import されない(テストだけが読む)。
//   vitest の include は `src/**/*.test.{ts,tsx}` であり、`.fixture.ts` はテストとして走らない。
//
// ★★★読み手は roster テスト 3 本(`moveSurfacing.roster.test.ts` ・`specialFamilyLabel.roster.test.ts` ・
//   `specialFamilyRepresentativeName.roster.test.ts`)。**ローダは本ファイルの 1 本だけである。**
//   旧版は `moveSurfacing.roster.test.ts` が同型のローダをモジュール内に持っていた(M30-05 が並列作業の
//   都合で分けた＝同ファイルは `M31-06` が触っていた)。2026-10-21 に統合した(followup
//   `seed-roster-loader-duplicated`)。⇒ 片方だけ直すと静かにずれる形はもう無い。
// ★★置き場はここ(`web/src/features/combo/`)に据え置いた。理由:
//   (1) 読み手の 3 本がすべて同じディレクトリに在り、隣に置くのが最も見つけやすい。
//   (2) `web/src/` に「テスト専用の共有部品」の置き場は無く、新設すると型に無いディレクトリが増える。
//   (3) `.fixture.ts` は vitest の include(`src/**/*.test.{ts,tsx}`)に拾われず、実行時コードからも
//       import されないため `vite build` の bundle に入らない(`node:fs` を読むが本番へ出ない)。
//       `web/tsconfig.json` の include(`src`)に入るので型検査は受ける。
//   ★実行時コードから import しないこと(`node:fs` がブラウザ向けの bundle へ入る)。

// ★★母集団の限界。ここが読むのは CSV であり、実 DB の `moves` と一致しない
//   —— **CSV 2827 行 / 実 DB 3151 行・差 324 行**(2026-10-21 実測・main `9fa3186`。
//   旧記述は 2026-09-12 の CSV 2743 行 / 実 DB 3057 行・差 314 行)。**件数は時点ごと写すこと。**
//   差はいずれもマイグレーションが直接投入する行(大半は移動系 system 技)である。
//   ⇒ `category='special'` は CSV 側に全数在り(DB 1024 行 = CSV 1024 行・2026-09-12 実測)、
//     ファミリー行の総数も実 DB と一致する(372。同日)。

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import type { Move } from "@/features/moves/types";

// vitest の cwd は web/(vitest.config の root)。seed CSV はリポジトリルート直下。
export const SEED_DIR = join(process.cwd(), "..", "character_data");

/** RFC4180 の最小サブセット(引用符内のカンマ・改行・"" を扱う)。 */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else quoted = false;
      } else field += c;
      continue;
    }
    if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (c !== "\r") field += c;
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/** 1 キャラ分の seed CSV を Move[] へ写す(id は行順＝moves.id の昇順に相当)。 */
export function loadCharacter(file: string): Move[] {
  const rows = parseCsv(readFileSync(join(SEED_DIR, file), "utf8"));
  const header = rows[0];
  const col = (name: string) => header.indexOf(name);
  const iCode = col("move_code");
  const iCat = col("category");
  const iAerial = col("is_aerial");
  const iDerived = col("is_derived");
  const iName = col("name_ja");
  return rows.slice(1).map((r, idx) => ({
    id: idx + 1,
    characterId: 1,
    code: r[iCode],
    category: r[iCat],
    isAerial: r[iAerial] === "true",
    setupOnly: false,
    isDerived: r[iDerived] === "true",
    nameJa: r[iName] || null,
  }));
}

/** seed CSV のファイル名一覧(キャラコードの昇順)。 */
export const CHARACTER_FILES = readdirSync(SEED_DIR)
  .filter((f) => f.endsWith(".csv"))
  .sort();

/** ファイル名からキャラコードを得る(`ryu.csv` → `ryu`)。 */
export function characterCode(file: string): string {
  return file.replace(/\.csv$/u, "");
}
