import tailwindcssAnimate from "tailwindcss-animate";

/** CSS 変数 --<name> を、不透明度の指定が効く色にする。 */
const token = (name) => `hsl(var(--${name}) / <alpha-value>)`;
/** <name> と <name>-foreground の組(shadcn/ui の命名)。 */
const pair = (name) => ({ DEFAULT: token(name), foreground: token(`${name}-foreground`) });
/** 状態の群: DEFAULT ・foreground ・subtle ・subtle-foreground ・border(src/index.css の注記)。 */
const stateFamily = (name) => ({
  DEFAULT: token(name),
  foreground: token(`${name}-foreground`),
  subtle: token(`${name}-subtle`),
  "subtle-foreground": token(`${name}-subtle-foreground`),
  border: token(`${name}-border`),
});
/** 強度色: DEFAULT(地)・foreground ・border ・hover。 */
const strengthFamily = (name) => ({
  DEFAULT: token(`strength-${name}`),
  foreground: token(`strength-${name}-foreground`),
  border: token(`strength-${name}-border`),
  hover: token(`strength-${name}-hover`),
});

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx,html}"],
  theme: {
    extend: {
      // M50-01: 色はすべて `hsl(var(--x) / <alpha-value>)`。`bg-muted/40` のような不透明度の指定が効く。
      // 値は src/index.css(明るい＝:root ／ 暗い＝.dark)。生の色 → 意味の色の対応表は src/lib/theme-color-map.ts。
      colors: {
        border: token("border"),
        input: token("input"),
        ring: token("ring"),
        background: token("background"),
        foreground: token("foreground"),
        overlay: token("overlay"),
        primary: pair("primary"),
        secondary: pair("secondary"),
        muted: pair("muted"),
        accent: pair("accent"),
        popover: pair("popover"),
        card: pair("card"),
        // M50-03: 濃い地(明るい＝slate-700 ／ 暗い＝slate-200)。旧 bg-slate-700 ・bg-gray-600 と 600〜700 の枠の行き先。
        "surface-strong": pair("surface-strong"),
        destructive: stateFamily("destructive"),
        info: stateFamily("info"),
        success: stateFamily("success"),
        warning: stateFamily("warning"),
        highlight: stateFamily("highlight"),
        // 仮登録の印。値は warning と同じ(別名。意味で書き分けるための名前)。
        // ★本登録の印の別名 final(＝highlight)は使い道が無く M50-06 で消した(本登録の印は success のまま＝D-1263)。
        provisional: stateFamily("warning"),
        "strength-light": strengthFamily("light"),
        "strength-medium": strengthFamily("medium"),
        "strength-heavy": strengthFamily("heavy"),
        "strength-od": strengthFamily("od"),
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [tailwindcssAnimate],
};
