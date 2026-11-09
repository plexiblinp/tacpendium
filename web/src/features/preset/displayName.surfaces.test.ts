import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// 組み込みプリセットの名前を出す面の全数が presetDisplayName を通ることの見張り(M51-02c ・指示書 §4.3 ・§4.9-4)。
//
// ★拾い方: web/src のテスト以外で、プリセットの型(Preset)か usePresets を使うファイルを全数で拾う。
//   ⇒ 各ファイルは (a) presetDisplayName を使う か (b) 名前を出さない理由を下の表に書く、のどちらか。
//   ★新しい面が増えると (a) (b) のどちらにも無いため赤になる。
// ★あわせて、拾ったファイルでプリセットの `.name` を直に描く形(`{p.name}` 等)が無いことを見る。
//   ★表示ではない行(編集の状態 ・照合)は、行のコメントに `preset-name-raw:<理由>` を書いて除ける(レビュー 中-3 の直しで要った)。

const SRC = join(__dirname, "..", "..");

/** 名前を出さないファイルと、その理由。 */
const NO_NAME_SURFACES: Readonly<Record<string, string>> = {
  "features/preset/api.ts": "API の呼び出しだけ",
  "features/preset/displayName.ts": "本関数そのもの",
  "features/combo/hooks/useMoveAliasLookup.ts": "別名を引くだけで名前を出さない",
  "features/combo/components/ComboDetailRecipe.tsx": "名前は PresetSwitcher が出す",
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

const PRESET_USE = /\busePresets\b|import[^;]*\bPreset\b[^;]*from\s+"(?:@\/features\/preset\/types|\.\.?\/types)"/;
const RAW_NAME = /\{\s*(?:p|preset|base|created|deleting)\??\.name\s*[}?]|\(\s*(?:p|preset|base)\.name\s*\)|name: (?:p|preset|base|created|deleting)\.name\b|= (?:p|preset)\.name;/;

describe("組み込みプリセットの名前を出す面(M51-02c)", () => {
  const files = walk(SRC)
    .map((p) => ({ rel: relative(SRC, p).split("\\").join("/"), text: readFileSync(p, "utf-8") }))
    .filter((f) => f.rel.startsWith("features/") || f.rel.startsWith("pages/") || f.rel.startsWith("components/"))
    .filter((f) => PRESET_USE.test(f.text));

  it("拾えている(拾い方が壊れていない)", () => {
    expect(files.length).toBeGreaterThanOrEqual(10);
  });

  it.each(files.map((f) => [f.rel, f.text] as const))("%s は presetDisplayName を通すか、名前を出さない理由を持つ", (rel, text) => {
    if (rel in NO_NAME_SURFACES) return;
    expect(text, `${rel} が presetDisplayName を使っていない`).toMatch(/\bpresetDisplayName\(/);
  });

  it.each(files.map((f) => [f.rel, f.text] as const))("%s はプリセットの .name を直に描かない", (rel, text) => {
    const hits = text.split("\n").filter((l) => RAW_NAME.test(l) && !l.includes("preset-name-raw:"));
    expect(hits, `${rel}`).toEqual([]);
  });

  it("理由の表に、もう無いファイルが残っていない", () => {
    const rels = new Set(files.map((f) => f.rel));
    expect(Object.keys(NO_NAME_SURFACES).filter((r) => !rels.has(r))).toEqual([]);
  });
});
