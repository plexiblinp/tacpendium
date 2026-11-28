import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import { beforeAll, describe, expect, it } from "vitest";

// 組み込みプリセットの名前を出す面の全数が presetDisplayName を通ることの見張り(M51-02c ・指示書 §4.3 ・§4.9-4)。
//
// ★拾い方: web/src のテスト以外で、プリセットの型(Preset)か usePresets を使うファイルを全数で拾う。
//   ⇒ 各ファイルは (a) presetDisplayName を使う か (b) 名前を出さない理由を下の表に書く、のどちらか。
//   ★新しい面が増えると (a) (b) のどちらにも無いため赤になる。
// ★あわせて、プリセットの `name` を直に読む箇所が無いことを見る。
//   ★2026-11-10 改善レーン 束 7(followup preset-surfaces-watch-variable-names): 変数名(p ・preset ・base …)の
//     正規表現をやめ、**TypeScript の型検査器**で拾う形にした。web/src のテスト以外の全ファイルで、
//     `x.name` ・`x?.name` ・`x["name"]` ・分割代入の `{ name }` のうち、**プロパティの宣言が
//     features/preset/types.ts の `interface Preset` の `name` であるもの**を拾う(別名 ・Pick<Preset, …> でも同じ宣言に辿れる)。
//   ★除くもの: presetDisplayName( の引数の中 ・displayName.ts(本関数そのもの)・行のコメントに
//     `preset-name-raw:<理由>` を書いた行(表示ではない行＝編集の状態 ・照合。レビュー 中-3 の直しで要った)。
//   ★限界: 値を一度 string に取り出してから別の関数へ渡す形(`const s: string = …` の先)は、取り出す 1 か所で拾う。
//     それより先の流れは追わない。

const SRC = join(__dirname, "..", "..");
const WEB = join(SRC, "..");
const PRESET_TYPES = join(SRC, "features", "preset", "types.ts");
const DISPLAY_NAME = "features/preset/displayName.ts";
const RAW_MARK = "preset-name-raw:";

/** 名前を出さないファイルと、その理由。 */
const NO_NAME_SURFACES: Readonly<Record<string, string>> = {
  "features/preset/api.ts": "API の呼び出しだけ",
  "features/preset/displayName.ts": "本関数そのもの",
  "features/combo/hooks/useMoveAliasLookup.ts": "別名を引くだけで名前を出さない",
  "features/combo/components/ComboDetailRecipe.tsx": "名前は PresetSwitcher が出す",
  "features/combo/hooks/useDetailRecipePreset.ts": "初期選択の id を決めるだけ(M58-01。名前は ComboDetailRecipe → PresetSwitcher)",
  "features/config/SettingsSectionBasic.tsx": "名前は PresetSwitcher が出す",
  "features/wizard/Step04Preset.tsx": "名前は PresetSwitcher が出す",
  "features/wizard/initialPreset.ts": "初期選択の id を決めるだけ",
  "pages/WizardPage.tsx": "初期選択の id を決めるだけ(名前は Step04 → PresetSwitcher)",
};

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(name) && !/\.(test|spec)\./.test(name)) out.push(p);
  }
  return out;
}

const relOf = (p: string) => relative(SRC, p).split("\\").join("/");

const PRESET_USE = /\busePresets\b|import[^;]*\bPreset\b[^;]*from\s+"(?:@\/features\/preset\/types|\.\.?\/types)"/;

/** 宣言が interface Preset の name か。 */
function isPresetNameDecl(sym: ts.Symbol | undefined): boolean {
  const decls = sym?.declarations ?? [];
  return decls.some(
    (d) =>
      ts.isPropertySignature(d) &&
      d.getSourceFile().fileName === PRESET_TYPES.split("\\").join("/") &&
      ts.isInterfaceDeclaration(d.parent) &&
      d.parent.name.text === "Preset",
  );
}

/** presetDisplayName( の引数の中か。 */
function insidePresetDisplayName(node: ts.Node): boolean {
  for (let n: ts.Node | undefined = node.parent; n; n = n.parent) {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === "presetDisplayName") {
      return n.arguments.some((a) => a.pos <= node.pos && node.end <= a.end);
    }
  }
  return false;
}

/** プログラムの全ファイルから、プリセットの name を直に読む箇所(ファイル:行 本文)を拾う。 */
function findRawPresetNameReads(program: ts.Program, roots: ReadonlySet<string>, honorMark = true): string[] {
  const checker = program.getTypeChecker();
  const hits: string[] = [];
  for (const sf of program.getSourceFiles()) {
    if (!roots.has(sf.fileName)) continue;
    const rel = relOf(sf.fileName);
    if (rel === DISPLAY_NAME) continue;
    const lines = sf.text.split("\n");
    const record = (n: ts.Node) => {
      if (insidePresetDisplayName(n)) return;
      const line = sf.getLineAndCharacterOfPosition(n.getStart(sf)).line;
      if (honorMark && lines[line]?.includes(RAW_MARK)) return;
      hits.push(`${rel}:${line + 1} ${n.getText(sf)}`);
    };
    const visit = (n: ts.Node) => {
      if (ts.isPropertyAccessExpression(n) && n.name.text === "name") {
        if (isPresetNameDecl(checker.getSymbolAtLocation(n.name))) record(n);
      } else if (
        ts.isElementAccessExpression(n) &&
        ts.isStringLiteralLike(n.argumentExpression) &&
        n.argumentExpression.text === "name"
      ) {
        if (isPresetNameDecl(checker.getSymbolAtLocation(n.argumentExpression))) record(n);
      } else if (ts.isBindingElement(n) && ts.isObjectBindingPattern(n.parent)) {
        const key = n.propertyName ?? n.name;
        if (ts.isIdentifier(key) && key.text === "name") {
          const prop = checker.getTypeAtLocation(n.parent).getProperty("name");
          if (isPresetNameDecl(prop)) record(n);
        }
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  return hits;
}

function createProgram(): { program: ts.Program; roots: Set<string> } {
  const cfgPath = join(WEB, "tsconfig.json");
  const cfg = ts.readConfigFile(cfgPath, (p) => ts.sys.readFile(p));
  const parsed = ts.parseJsonConfigFileContent(cfg.config, ts.sys, WEB);
  const roots = new Set(parsed.fileNames.filter((f) => f.startsWith(SRC.split("\\").join("/") + "/") && !/\.(test|spec)\./.test(f)));
  return { program: ts.createProgram([...roots], parsed.options), roots };
}

describe("組み込みプリセットの名前を出す面(M51-02c)", () => {
  const files = walk(SRC)
    .map((p) => ({ rel: relOf(p), text: readFileSync(p, "utf-8") }))
    .filter((f) => f.rel.startsWith("features/") || f.rel.startsWith("pages/") || f.rel.startsWith("components/"))
    .filter((f) => PRESET_USE.test(f.text));

  let built: { program: ts.Program; roots: Set<string> };
  beforeAll(() => {
    built = createProgram();
  }, 120_000);

  it("拾えている(拾い方が壊れていない)", () => {
    expect(files.length).toBeGreaterThanOrEqual(10);
  });

  it.each(files.map((f) => [f.rel, f.text] as const))("%s は presetDisplayName を通すか、名前を出さない理由を持つ", (rel, text) => {
    if (rel in NO_NAME_SURFACES) return;
    expect(text, `${rel} が presetDisplayName を使っていない`).toMatch(/\bpresetDisplayName\(/);
  });

  it("型の検査器が web/src を読めている(拾い方が壊れていない)", () => {
    expect(built.roots.size).toBeGreaterThanOrEqual(100);
    // ★印の付いた既知の行(PresetEditPage の編集の状態 ・照合)を、印を無視すれば実際に拾うこと＝実物の陽性対照
    const unmarked = findRawPresetNameReads(built.program, built.roots, false);
    expect(unmarked.filter((h) => h.startsWith("pages/PresetEditPage.tsx:")).length).toBeGreaterThanOrEqual(2);
  });

  it("web/src のどこでもプリセットの name を直に読まない(presetDisplayName を通す)", () => {
    expect(findRawPresetNameReads(built.program, built.roots)).toEqual([]);
  });

  it("陽性対照: 変数名に依らず、別名 ・Pick ・分割代入 ・添字で読んでも拾う", () => {
    const fake = join(SRC, "features", "preset", "__surfaces_probe__.tsx");
    const code = [
      'import type { Preset } from "@/features/preset/types";',
      "export function Probe({ item, picked }: { item: Preset; picked: Pick<Preset, \"name\"> }) {",
      "  const { name } = item;",
      '  return <p>{item.name}{picked.name}{item?.["name"]}{name}</p>;',
      "}",
    ].join("\n");
    const opts = built.program.getCompilerOptions();
    const host = ts.createCompilerHost(opts);
    const orig = host.readFile.bind(host);
    const origExists = host.fileExists.bind(host);
    const probe = fake.split("\\").join("/");
    host.readFile = (f) => (f === probe ? code : orig(f));
    host.fileExists = (f) => f === probe || origExists(f);
    const program = ts.createProgram([probe], opts, host, built.program);
    const hits = findRawPresetNameReads(program, new Set([probe]));
    expect(hits).toHaveLength(4);
  });

  it("理由の表に、もう無いファイルが残っていない", () => {
    const rels = new Set(files.map((f) => f.rel));
    expect(Object.keys(NO_NAME_SURFACES).filter((r) => !rels.has(r))).toEqual([]);
  });
});
