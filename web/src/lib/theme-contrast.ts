// M50-01: 意味の色(トークン)のコントラスト比を計算する純関数(`D-1247` D＝AA を明るい ・暗いの両方の基準に)。
//
// 値の出所は src/index.css の CSS 変数(`--x: H S% L%;`)。WCAG 2.x の相対輝度で比を出す。
// 組み合わせの一覧(CONTRAST_PAIRS)は「文字として使う組」。足したら検査(theme-contrast.test.ts)も同時に効く。

/** AA の本文の基準(大きい文字は 3:1 だが、本アプリは小さい文字が多いので本文の基準で揃える)。 */
export const AA_NORMAL_TEXT = 4.5;

export type HslTriple = [h: number, s: number, l: number];
export type ThemeVariables = Record<string, HslTriple>;

/** parseHslTriple は `222.2 84% 4.9%` を [222.2, 84, 4.9] にする。読めなければ null。 */
export function parseHslTriple(value: string): HslTriple | null {
  const m = value.trim().match(/^(-?[\d.]+)\s+([\d.]+)%\s+([\d.]+)%$/);
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

/** hslToRgb は HSL(度 ・% ・%)を 0〜1 の RGB にする。 */
export function hslToRgb([h, s, l]: HslTriple): [number, number, number] {
  const sat = s / 100;
  const lig = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n: number) => lig - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}

/** relativeLuminance は WCAG 2.x の相対輝度。 */
export function relativeLuminance(rgb: [number, number, number]): number {
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = rgb.map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** contrastRatio は 2 色のコントラスト比(1〜21)。順は問わない。 */
export function contrastRatio(a: HslTriple, b: HslTriple): number {
  const la = relativeLuminance(hslToRgb(a));
  const lb = relativeLuminance(hslToRgb(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * parseThemeBlocks は index.css の本文から、`:root { … }` と `.dark { … }` の変数を取り出す。
 * 暗い配色は明るいの値を土台に `.dark` で上書きしたもの(CSS のカスケードと同じ)。
 */
export function parseThemeBlocks(css: string): { light: ThemeVariables; dark: ThemeVariables } {
  const block = (selector: string): ThemeVariables => {
    const re = new RegExp(`(^|\\n)${selector.replace(".", "\\.")}\\s*\\{([^}]*)\\}`);
    const body = css.match(re)?.[2] ?? "";
    const vars: ThemeVariables = {};
    for (const m of body.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)) {
      const triple = parseHslTriple(m[2]);
      if (triple) vars[m[1]] = triple;
    }
    return vars;
  };
  const light = block(":root");
  return { light, dark: { ...light, ...block(".dark") } };
}

/** 文字として使う組み合わせ(文字 ／ 地)。名前は CSS 変数の名前(`--` を除く)。 */
export interface ContrastPair {
  fg: string;
  bg: string;
}

const STATE_FAMILIES = ["info", "success", "warning", "destructive", "highlight"] as const;
const STRENGTHS = ["light", "medium", "heavy", "od"] as const;
const SURFACES = ["background", "card", "muted"] as const;

export const CONTRAST_PAIRS: readonly ContrastPair[] = [
  // 土台の文字
  ...SURFACES.map((bg) => ({ fg: "foreground", bg })),
  ...SURFACES.map((bg) => ({ fg: "muted-foreground", bg })),
  { fg: "card-foreground", bg: "card" },
  { fg: "popover-foreground", bg: "popover" },
  { fg: "primary-foreground", bg: "primary" },
  { fg: "secondary-foreground", bg: "secondary" },
  { fg: "accent-foreground", bg: "accent" },
  // M50-03: 濃い地(選ばれたピル等)の上の文字。
  { fg: "surface-strong-foreground", bg: "surface-strong" },
  // ★M50-01 レビュー 高-1: 対応表(theme-color-map.ts)が実際に作る組も持つ。
  //   灰色の文字は bg-secondary(旧 灰色の 200 ・300 の地)・accent ・popover の上にも載る。
  ...(["secondary", "accent", "popover"] as const).flatMap((bg) => [
    { fg: "foreground", bg },
    { fg: "muted-foreground", bg },
  ]),
  // 状態の群: 塗りの上の文字 ／ 薄い地の上の文字 ／ 地の上の文字としての DEFAULT
  //   ★DEFAULT は同じ群の -subtle の上にも載る(対応表＝文字 700 以下 → DEFAULT、地 50〜200 → -subtle。
  //   例 赤の 50 の地に赤の 700 の文字 → bg-destructive-subtle text-destructive)。
  //   ★M50-06: 例示は生の色のクラス名で書かない(見張り theme-recolored-scope.test.ts が web/src 全体を見るため)。
  ...STATE_FAMILIES.flatMap((f) => [
    { fg: `${f}-foreground`, bg: f },
    { fg: `${f}-subtle-foreground`, bg: `${f}-subtle` },
    { fg: f, bg: `${f}-subtle` },
    ...SURFACES.map((bg) => ({ fg: f, bg })),
  ]),
  // 強度色: 地の上の文字(押す前 ・押している間)
  ...STRENGTHS.flatMap((s) => [
    { fg: `strength-${s}-foreground`, bg: `strength-${s}` },
    { fg: `strength-${s}-foreground`, bg: `strength-${s}-hover` },
  ]),
];
