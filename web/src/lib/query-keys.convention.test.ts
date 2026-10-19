import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

// ★★M24-08 / CO-009 で足したガード。
//
// 本サブは queryKey の定義を web/src/lib/query-keys.ts の 1 本へ寄せた。
// ⇒ **次の担当が画面側で配列リテラルを直書きしても、何も赤くならない**状態だった。
//   統一は「一度きれいにする」ことではなく「戻らないようにする」ことなので、
//   機械の網を残す(先例＝web/src/locales/retired-words.test.ts)。
//
// ★★なぜ直書きが危険か —— queryKey を書く側と invalidateQueries を書く側が
//   別ファイルに分かれるため、**片方だけ直すと静かにキャッシュが効かなくなる**。
//   TanStack の既定は前方一致であり、当たらなくなっても例外は出ない。
//   実測では本番 58 件の invalidate のうち 39 件が前方一致に依存していた。
//
// ★走査対象は本番コードだけである。テストは除く ——
//   既存テストのうち 3 本は spy に渡ったキーのリテラルを直接アサートしており
//   (useUpdateSetup / useDeleteSetup / useUpdateMyComboStatus)、
//   **あれは「値が変わっていないこと」を守る観測として有用なので残す**。
//   本サブ(第 1 部)は挙動を変えないため、その値は 1 つも動いていない。

const SRC_ROOT = join(process.cwd(), "src");
/** 正本。ここだけが配列リテラルを書いてよい。 */
const CANONICAL = join(SRC_ROOT, "lib", "query-keys.ts");

/** 走査対象: web/src 配下の .ts / .tsx(テスト・本ファイル自身・正本は除く)。 */
function collectSources(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      collectSources(p, out);
    } else if (
      /\.tsx?$/.test(e.name) &&
      !/\.test\.tsx?$/.test(e.name) &&
      p !== CANONICAL
    ) {
      out.push(p);
    }
  }
  return out;
}

/** 行コメント・ブロックコメントを落とす。★退けた経緯はコメントに残してよい。 */
function stripComments(source: string): string {
  return source
    // ★改行は残す(M45-04: 違反の行番号を元のソースと揃えるため)。
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ""))
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

// ★★M45-04: 定数・変数へ逃がした形も見る。
//   旧版の 2 本は「配列リテラルを直接書いた形」(`queryKey: [` / `setQueryData([`)だけを
//   見ており、`const fooKey = ["foo"]; useQuery({ queryKey: fooKey })` のように
//   **いったん定数へ置いてから渡す形は素通りした**(followup
//   `query-keys-convention-test-blind-to-constant`)。直書きの危険(invalidate 側との
//   ドリフト)は定数へ置いても変わらない。⇒ 「渡す値が queryKeys.* でない」ことを見る。
//
// ★規則(本番コードの現状は 0 件。queryKey: queryKeys.* が 112 件・
//   クエリ操作の第 1 引数が queryKeys.* か { ... } の呼び出しが 85 件＝2026-10-04 実測):
//   - queryKey プロパティの値が queryKeys. で始まらない
//   - queryKey の省略記法({ queryKey } / { queryKey, ... })
//   - QueryClient のクエリ操作の第 1 引数が queryKeys. でも { ... }(フィルタ)でもない
//
// ★既知の誤検出(本番コードの現状は 0 件。当たったら規則を見直すこと):
//   - queryFn: ({ queryKey }) => … の分割代入(省略記法の規則に当たる)
//   - 型注記 queryKey: QueryKey(値の規則に当たる)
//   - queryKey: cond ? queryKeys.a() : queryKeys.b() の三項演算子(値の規則に当たる)
//   ⇒ いずれも queryKeys の呼び出しを 1 か所にまとめれば避けられる。それでも要るときは、
//     規則を緩める前にその形を下の自己検査へ「違反でない」として足すこと。

/** QueryClient のメソッドのうち、第 1 引数にキー(またはフィルタ)を取るもの。 */
const KEYED_QUERY_METHODS = [
  "setQueryData",
  "getQueryData",
  "getQueryState",
  "ensureQueryData",
  "fetchQuery",
  "prefetchQuery",
  "removeQueries",
  "invalidateQueries",
  "refetchQueries",
  "cancelQueries",
  "resetQueries",
  "getQueriesData",
  "setQueriesData",
] as const;

const QUERY_KEY_RULES: ReadonlyArray<{ name: string; pattern: RegExp }> = [
  { name: "queryKey の値が queryKeys.* でない", pattern: /queryKey\s*:\s*(?!queryKeys\.)\S/ },
  { name: "queryKey の省略記法", pattern: /[{,]\s*queryKey\s*[,}]/ },
  {
    name: "クエリ操作の第 1 引数が queryKeys.* でもフィルタでもない",
    pattern: new RegExp(
      `\\.(${KEYED_QUERY_METHODS.join("|")})\\s*(<[^()]*?>)?\\s*\\(\\s*(?!queryKeys\\.|\\{|\\))\\S`,
    ),
  },
];

/** コメントを落としたソースが破る規則を「規則名(行 N)」で返す(破らなければ空)。 */
function findQueryKeyViolations(source: string): string[] {
  const src = stripComments(source);
  const hits: string[] = [];
  for (const r of QUERY_KEY_RULES) {
    const m = r.pattern.exec(src);
    if (m !== null) {
      const line = src.slice(0, m.index).split("\n").length;
      hits.push(`${r.name}(行 ${line})`);
    }
  }
  return hits;
}

describe("queryKey の作法(M24-08 / CO-009)", () => {
  const files = collectSources(SRC_ROOT);

  it("走査対象が空でない(検査そのものが壊れていないこと)", () => {
    expect(files.length).toBeGreaterThan(100);
  });

  it("queryKey の配列リテラルを lib/query-keys.ts の外に書かない", () => {
    const offenders: string[] = [];
    for (const f of files) {
      const src = stripComments(readFileSync(f, "utf-8"));
      // queryKey: [ ... / queryKey: [\n ... の両方を拾う
      if (/queryKey:\s*\[/.test(src)) {
        offenders.push(relative(SRC_ROOT, f));
      }
    }
    expect(
      offenders,
      `queryKey の配列リテラルは web/src/lib/query-keys.ts の queryKeys ファクトリへ置くこと。` +
        `直書きすると invalidateQueries 側とドリフトし、静かにキャッシュが効かなくなる。`,
    ).toEqual([]);
  });

  it("setQueryData / removeQueries へ配列リテラルを直接渡さない", () => {
    const offenders: string[] = [];
    for (const f of files) {
      const src = stripComments(readFileSync(f, "utf-8"));
      if (/(setQueryData|removeQueries)\s*\(\s*\[/.test(src)) {
        offenders.push(relative(SRC_ROOT, f));
      }
    }
    expect(offenders).toEqual([]);
  });

  it("★M45-04: queryKey ・クエリ操作へ queryKeys.* 以外(定数・変数・省略記法)を渡さない", () => {
    const offenders: string[] = [];
    for (const f of files) {
      const hits = findQueryKeyViolations(readFileSync(f, "utf-8"));
      if (hits.length > 0) offenders.push(`${relative(SRC_ROOT, f)}: ${hits.join(" / ")}`);
    }
    expect(
      offenders,
      `queryKey は web/src/lib/query-keys.ts の queryKeys ファクトリから直接渡すこと。` +
        `定数・変数へ置いてから渡すと、直書きと同じく invalidateQueries 側とドリフトする。`,
    ).toEqual([]);
  });
});

// ★検査そのものが違反を拾うことの固定(破壊確認を常設の形で残す)。
//   規則を緩めたときに、ここが赤くなって気づける。
describe("findQueryKeyViolations(M45-04 の規則の自己検査)", () => {
  it.each([
    ["定数へ置いてから渡す", `const fooKey = ["foo"] as const;\nuseQuery({ queryKey: fooKey, queryFn });`],
    ["関数の戻り値を渡す", `useQuery({ queryKey: makeKey(id), queryFn });`],
    ["省略記法", `const queryKey = ["foo"];\nuseQuery({ queryKey, queryFn });`],
    ["invalidateQueries に変数", `qc.invalidateQueries(fooKey);`],
    ["setQueryData に変数(型引数つき)", `qc.setQueryData<Foo>(fooKey, next);`],
    ["getQueryData に配列リテラル", `qc.getQueryData(["foo"]);`],
  ])("%s は違反", (_name, src) => {
    expect(findQueryKeyViolations(src)).not.toEqual([]);
  });

  it.each([
    ["ファクトリ", `useQuery({ queryKey: queryKeys.combos.all(), queryFn });`],
    ["フィルタ", `qc.invalidateQueries({ queryKey: queryKeys.tags.all() });`],
    ["ファクトリを直接", `qc.setQueryData(queryKeys.auth.me(), user);`],
    ["コメント内の例", `// useQuery({ queryKey: fooKey })\nuseQuery({ queryKey: queryKeys.combos.all() });`],
  ])("%s は違反でない", (_name, src) => {
    expect(findQueryKeyViolations(src)).toEqual([]);
  });

  it("違反の行番号を返す(ブロックコメントの改行を数えに入れる)", () => {
    const src = `/*\n * 説明\n */\nconst a = 1;\nuseQuery({ queryKey: fooKey });`;
    expect(findQueryKeyViolations(src)).toEqual(["queryKey の値が queryKeys.* でない(行 5)"]);
  });
});
