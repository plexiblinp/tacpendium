// M50-01: 生の色のクラス → 意味の色(トークン)の対応表(指示書 §4.3 ・§9.4-3 (b)＝開発者決定 2026-11-04)。
//
// ★M50-02〜05 が画面の群ごとの置き換えに使った表である(置き換えは M50-05 で終わった)。今の役割は、
//   生の色のクラスの行き先の記録と、残してよい例外(qr-exception 等)の注記の置き場。
//   新しく書く生の色のクラスは theme-recolored-scope.test.ts(web/src 全体の見張り)が赤にする。意味の色の定義(値)は
//   src/index.css、Tailwind の名前は tailwind.config.js。コントラストの検査は theme-contrast.test.ts。
// ★「行き先の無いクラス 0 件」は theme-color-map.test.ts が web/src を走査して機械で保つ。
//   ⇒ 生の色のクラスを新しく書くと(または表から消すと)赤になる。置き換えが済んで消えたクラスは
//   表から外してよい(テストは「表に余りがある」は咎めない)。
//
// 振り分けの規則(表はこの規則から作った。slate と gray は同じ行き先へ寄せる＝`D-1247` C):
//   - 灰色の文字: 300〜600 → text-muted-foreground ／ 700〜900 → text-foreground
//   - 灰色の地: 50 → bg-muted/40 ／ 100 → bg-muted ／ 200〜300 → bg-secondary ／ 600〜700 → bg-surface-strong
//   - 灰色の枠: 100〜200 → border-border ／ 300〜400 ・900 → border-input ／ 600〜700 → border-surface-strong
//     ★M50-03(D-1267): 600〜700 の段(地 ・枠)は濃い地 surface-strong へ(旧 bg-primary ／ border-input)。
//     primary(明るい＝slate-900)だと旧 slate-700 より一段濃くなり、枠の border-input は薄すぎるため。
//   - bg-white → bg-card ／ text-white → 組になる地の -foreground ／ bg-black → bg-overlay
//   - 色相の群: blue ・sky ・cyan → info ／ green ・emerald → success ／ amber ・yellow ・orange → warning ／
//     red ・rose → destructive ／ purple ・violet ・indigo → highlight
//   - 群の中の段: 地 50〜200 → -subtle ／ 地 500 以上 → DEFAULT(700 の hover は /90) ／
//     文字 800 以上 → -subtle-foreground ／ 文字 700 以下 → DEFAULT ／ 枠 400 以下 → -border ／ 枠 500 以上 → DEFAULT
//   - 仮登録の印は provisional(値は warning と同じ)へ寄せてよい。
//     ★M50-02 の実際＝仮登録の印(琥珀)は provisional へ(DRAFT_BADGE の overrides)。本登録の印は緑(emerald)
//     であり、紫へ寄せると明るい配色の見え方が変わるため、既定の success のまま(D-1263)。
//     ★本登録の別名 final(＝highlight)は使い道が無く M50-06 で消した。
//   - 強度色(VirtualController/ControllerButton.tsx の TONE_STYLES の 4 色)は strength-* へ(overrides)。
//     ★同じクラスが同じファイルの危険ボタン(variant="danger")にも出る。⇒ TONE_STYLES の中だけが strength-*。
//
// ★鍵は修飾(hover: ・sm: 等)を外したクラス。修飾はそのまま付け替える(hover:bg-gray-100 → hover:bg-muted)。
//
// ★★置き換えるときは、地と文字を同じ要素で同時に替えること(M50-01 レビュー 低-7)。
//   body が text-foreground を持つので、生の bg-white の上で文字色を指定せず継いでいる要素は、
//   暗い配色で白地に白になる(明るい部品が混ざるより強く、読めなくなる)。地だけ替えて文字を残す、
//   文字だけ替えて地を残す、のどちらも暗い配色で崩れる。

/**
 * 同じクラスを特定の場所でだけ別の行き先へ寄せるときの場所(web/src からの相対パス#定数名または箇所の名前)。
 * ★#の後ろは定数名(TONE_STYLES 等)か、その場所を指す短い名前(#hover ・#delete 等。コード中の名前とは限らない)。
 * TONE_STYLES ＝ features/combo/components/VirtualController/ControllerButton.tsx の TONE_STYLES(強度色の 4 色)。
 */
const TONE_STYLES = "features/combo/components/VirtualController/ControllerButton.tsx#TONE_STYLES";

/**
 * 仮登録の印(comboList.draftBadge の 3 か所)。値は warning と同じ別名 provisional へ寄せる(M50-02)。
 * ★本登録の印は success(緑)のまま＝highlight(紫)へは寄せない(明るい配色で緑が紫に変わるため。D-1263)。
 */
const DRAFT_BADGE = [
  "features/combo/components/ComboCard.tsx#draftBadge",
  "features/combo/components/ComboTableRow.tsx#draftBadge",
  "features/combo/components/ComboDetailHeader.tsx#draftBadge",
] as const;

/**
 * 注記の鍵(同じ注記を複数の行が使う。値は画面に出ないが、ロケールの外の日本語の検査に掛からないよう鍵にしてある)。
 * - hover-strong      地の 700 段は hover の濃い段。行き先の群の DEFAULT に /90 を付ける(hover:bg-blue-700 → hover:bg-info/90)
 * - qr-exception      ★例外＝QRCodeModal の QR の白い地(data-testid=qr-code-surface)は置き換えない
 *                     (暗い配色でも読み取れる白地。`D-1247` F)
 * - overlay           モーダルの背後の暗幕
 * - dark-surface      濃い地(文字は text-surface-strong-foreground。枠も同じ段なら border-surface-strong)
 * - paired-border     組になる地のトークンの -foreground の枠(OptionButtonGroup の選ばれた状態)
 * - paired-text       組になる地のトークンの -foreground(bg-info → text-info-foreground ／
 *                     bg-surface-strong → text-surface-strong-foreground 等)。全件が色の付いた地の上にある(M50-01 の実査)
 * - hover-same-step   地と hover が既定では同じトークンへ寄る(50 → 100 ／ 200 → 300 ／ 500 → 600)ため、
 *                     hover の差が消える所(M50-02)。hover だけを別の行き先へ寄せる:
 *                     薄い地(-subtle)の hover → 群の DEFAULT の /15 ／ secondary の hover → secondary/80 ／
 *                     塗り(DEFAULT)の hover → DEFAULT の /90
 *                     ★M50-03: 地が親の要素(薄い地の箱)にあり、中のボタンの hover が同じ -subtle へ寄る形もある
 *                     (JustRegisteredBadge ・SetplayLimitationNotice ・TrashSetupListRow)。同じ文字列の走査では拾えないため目で見る。
 *                     ★M50-04: 文字 ・枠の hover も同じ(文字 800 → 900 は同じ -subtle-foreground へ寄る ／ 枠 300 → 400 は
 *                     同じ border-input へ寄る)。文字は群の DEFAULT、灰色の枠は border-muted-foreground へ寄せる。
 *                     ★M50-05: 文字の hover の段(text-slate-400 hover:text-slate-600 等)も同じ muted-foreground へ寄って
 *                     差が消える。地 ・下線で見分けられない所(閉じる × ・スキップ)は hover を text-foreground へ寄せる。
 * - disabled-same-step 無効の文字(disabled:)が通常の文字と同じトークンへ寄って無効の見分けが消える所(M50-05)。
 *                     text-slate-600 disabled:text-slate-400 → muted ／ muted。無効の側を text-muted-foreground/50 へ寄せる
 * - popover-text      ポップオーバーの中の文字。地は components/ui の popover なので、組の text-popover-foreground へ寄せる
 *                     (M50-05。InfoMark の説明文＝旧の生の text-slate-700 は暗い配色で暗い地に暗い文字だった)
 */
export type ColorMapNote =
  | "hover-strong"
  | "qr-exception"
  | "overlay"
  | "dark-surface"
  | "paired-border"
  | "paired-text"
  | "hover-same-step"
  | "popover-text"
  | "disabled-same-step";

export interface ColorMapEntry {
  /** 行き先(修飾を外した形)。`<surface>` は組になる地のトークン名に読み替える。 */
  token: string;
  note?: ColorMapNote;
  overrides?: readonly { where: string; token: string; note?: ColorMapNote }[];
}

export const THEME_COLOR_MAP: Readonly<Record<string, ColorMapEntry>> = {
  "bg-amber-100": {
    token: "bg-warning-subtle",
    overrides: [
      ...DRAFT_BADGE.map((where) => ({ where, token: "bg-provisional-subtle" })),
      // M50-03: 薄い琥珀の地(bg-amber-50)の箱の中のボタンの hover。箱と hover が同じ -subtle へ寄り差が消える。
      ...[
        "features/punish/components/JustRegisteredBadge.tsx#dismissJustRegistered",
        "features/setplay/components/SetplayLimitationNotice.tsx#hover",
        "features/setup/components/TrashSetupListRow.tsx#hover",
      ].map((where) => ({ where, token: "bg-warning/15", note: "hover-same-step" as const })),
      // M50-04: 告知の箱(bg-amber-50)の中の閉じるボタンの hover(地が親の要素にある形)。
      { where: "features/gamepad/components/GamepadInputNotice.tsx#dismiss", token: "bg-warning/15", note: "hover-same-step" },
      // M50-05: 薄い琥珀の地(bg-amber-50)のリンクの hover(同じ要素)。ゲーム更新の影響コンボへのボタン。
      { where: "features/game-update/AffectedCombosButton.tsx#hover", token: "bg-warning/15", note: "hover-same-step" },
    ],
  },
  "bg-amber-50": { token: "bg-warning-subtle" },
  "bg-amber-500": { token: "bg-warning" },
  "bg-amber-600": {
    token: "bg-warning",
    overrides: [{ where: "features/combo/components/StepRow.tsx#replacing", token: "bg-warning/90", note: "hover-same-step" }],
  },
  "bg-amber-700": { token: "bg-warning", note: "hover-strong" },
  "bg-black/40": { token: "bg-overlay/40", note: "overlay" },
  "bg-black/50": { token: "bg-overlay/50", note: "overlay" },
  "bg-blue-100": {
    token: "bg-info-subtle",
    overrides: [
      ...["features/combo/components/EditorTabNav.tsx#hover", "features/setup/components/SetupCandidateList.tsx#hover"].map((where) => ({
        where,
        token: "bg-info/15",
        note: "hover-same-step" as const,
      })),
    ],
  },
  "bg-blue-50": { token: "bg-info-subtle" },
  "bg-blue-600": { token: "bg-info" },
  "bg-blue-700": { token: "bg-info", note: "hover-strong" },
  "bg-cyan-100": { token: "bg-info-subtle", overrides: [{ where: TONE_STYLES, token: "bg-strength-light" }] },
  "bg-cyan-200": { token: "bg-info-subtle", overrides: [{ where: TONE_STYLES, token: "bg-strength-light-hover" }] },
  "bg-emerald-100": {
    token: "bg-success-subtle",
    overrides: [{ where: "features/combo/components/PromoteToFinalButton.tsx#hover", token: "bg-success/15", note: "hover-same-step" }],
  },
  "bg-emerald-50": { token: "bg-success-subtle" },
  "bg-emerald-600": { token: "bg-success" },
  "bg-emerald-700": { token: "bg-success", note: "hover-strong" },
  "bg-gray-100": { token: "bg-muted" },
  "bg-gray-200": { token: "bg-secondary", overrides: [{ where: TONE_STYLES, token: "bg-strength-od" }] },
  "bg-gray-300": {
    token: "bg-secondary",
    overrides: [
      { where: TONE_STYLES, token: "bg-strength-od-hover" },
      ...["features/combo/components/SaveWarningConfirmDialog.tsx#hover", "features/combo/components/ModifiersEditor.tsx#hover"].map((where) => ({
        where,
        token: "bg-secondary/80",
        note: "hover-same-step" as const,
      })),
      // M50-05: QR のモーダルの「閉じる」(bg-gray-200 hover:bg-gray-300)。
      { where: "features/config/QRCodeModal.tsx#close", token: "bg-secondary/80", note: "hover-same-step" },
    ],
  },
  "bg-gray-50": { token: "bg-muted/40" },
  "bg-gray-600": { token: "bg-surface-strong", note: "dark-surface" },
  "bg-green-50": { token: "bg-success-subtle" },
  "bg-green-600": { token: "bg-success" },
  "bg-indigo-50": { token: "bg-highlight-subtle" },
  "bg-purple-100": { token: "bg-highlight-subtle" },
  "bg-purple-50": { token: "bg-highlight-subtle" },
  "bg-purple-600": { token: "bg-highlight" },
  "bg-purple-700": { token: "bg-highlight", note: "hover-strong" },
  "bg-red-100": {
    token: "bg-destructive-subtle",
    overrides: [
      { where: TONE_STYLES, token: "bg-strength-heavy" },
      ...[
        "features/combo/components/VirtualController/ControllerButton.tsx#danger",
        "pages/ComboDetailPage.tsx#delete",
        "pages/TrashComboDetailPage.tsx#permanentDelete",
      ].map((where) => ({ where, token: "bg-destructive/15", note: "hover-same-step" as const })),
    ],
  },
  "bg-red-200": { token: "bg-destructive-subtle", overrides: [{ where: TONE_STYLES, token: "bg-strength-heavy-hover" }] },
  "bg-red-50": { token: "bg-destructive-subtle" },
  "bg-red-600": { token: "bg-destructive" },
  "bg-red-700": { token: "bg-destructive", note: "hover-strong" },
  "bg-rose-100": { token: "bg-destructive-subtle" },
  "bg-rose-50": { token: "bg-destructive-subtle" },
  "bg-sky-100": { token: "bg-info-subtle" },
  "bg-sky-50": { token: "bg-info-subtle" },
  "bg-slate-100": { token: "bg-muted" },
  "bg-slate-200": { token: "bg-secondary" },
  "bg-slate-300": { token: "bg-secondary" },
  "bg-slate-50": { token: "bg-muted/40" },
  "bg-slate-50/50": { token: "bg-muted/20" },
  "bg-slate-700": { token: "bg-surface-strong", note: "dark-surface" },
  "bg-violet-50": { token: "bg-highlight-subtle" },
  "bg-white": { token: "bg-card", note: "qr-exception" },
  "bg-white/95": { token: "bg-card/95" },
  "bg-yellow-100": { token: "bg-warning-subtle", overrides: [{ where: TONE_STYLES, token: "bg-strength-medium" }] },
  "bg-yellow-200": { token: "bg-warning-subtle", overrides: [{ where: TONE_STYLES, token: "bg-strength-medium-hover" }] },
  "bg-yellow-50": { token: "bg-warning-subtle" },
  "border-amber-200": { token: "border-warning-border" },
  "border-amber-300": { token: "border-warning-border" },
  "border-amber-400": { token: "border-warning-border" },
  "border-amber-500": { token: "border-warning" },
  "border-black/10": { token: "border-foreground/10" },
  "border-blue-200": { token: "border-info-border" },
  "border-blue-300": { token: "border-info-border" },
  "border-blue-400": { token: "border-info-border" },
  "border-blue-500": { token: "border-info" },
  "border-blue-600": { token: "border-info" },
  "border-cyan-300": { token: "border-info-border", overrides: [{ where: TONE_STYLES, token: "border-strength-light-border" }] },
  "border-emerald-200": { token: "border-success-border" },
  "border-emerald-300": { token: "border-success-border" },
  "border-emerald-600": { token: "border-success" },
  "border-gray-100": { token: "border-border" },
  "border-gray-200": { token: "border-border" },
  "border-gray-300": { token: "border-input" },
  "border-gray-400": {
    token: "border-input",
    overrides: [
      { where: TONE_STYLES, token: "border-strength-od-border" },
      // M50-04: タグの欄の hover(地の枠 border-gray-300 と同じ border-input へ寄り、差が消える)。
      { where: "features/tag/components/TagSelector.tsx#hover", token: "border-muted-foreground", note: "hover-same-step" },
    ],
  },
  "border-gray-600": { token: "border-surface-strong", note: "dark-surface" },
  "border-green-300": { token: "border-success-border" },
  "border-green-600": { token: "border-success" },
  "border-indigo-400": { token: "border-highlight-border" },
  "border-purple-300": { token: "border-highlight-border" },
  "border-red-200": { token: "border-destructive-border" },
  "border-red-300": { token: "border-destructive-border", overrides: [{ where: TONE_STYLES, token: "border-strength-heavy-border" }] },
  "border-red-400": { token: "border-destructive-border" },
  "border-red-600": { token: "border-destructive" },
  "border-rose-300": { token: "border-destructive-border" },
  "border-sky-200": { token: "border-info-border" },
  "border-slate-100": { token: "border-border" },
  "border-slate-200": { token: "border-border" },
  "border-slate-300": { token: "border-input" },
  "border-slate-400": { token: "border-input" },
  "border-slate-600": { token: "border-surface-strong", note: "dark-surface" },
  // ★M50-03: 旧 overrides(OptionButtonGroup.tsx#pillOn → border-primary)は既定の行き先が濃い地になったため外した。
  "border-slate-700": { token: "border-surface-strong", note: "dark-surface" },
  "border-slate-900": {
    token: "border-input",
    // M50-04: 色の見本の選ばれた枠。既定の border-input は hover(slate-400 → border-input)と同じ段になり、
    //   選ばれた見本が見分けにくい。⇒ 濃い枠のまま(暗い配色では明るい枠)にする。
    overrides: [{ where: "features/tag/components/TagColorPalette.tsx#checked", token: "border-foreground" }],
  },
  "border-violet-200": { token: "border-highlight-border" },
  "border-white/60": { token: "border-<surface>-foreground/60", note: "paired-border" },
  "border-yellow-300": { token: "border-warning-border", overrides: [{ where: TONE_STYLES, token: "border-strength-medium-border" }] },
  "border-yellow-400": { token: "border-warning-border" },
  "divide-slate-100": { token: "divide-border" },
  "divide-slate-200": { token: "divide-border" },
  "ring-amber-300": { token: "ring-warning" },
  "ring-blue-300": { token: "ring-info" },
  "ring-blue-400": { token: "ring-info" },
  "ring-blue-500": { token: "ring-info" },
  "ring-emerald-500": { token: "ring-success" },
  "ring-slate-900/20": { token: "ring-ring/20" },
  "text-amber-600": { token: "text-warning" },
  "text-amber-700": { token: "text-warning" },
  "text-amber-800": {
    token: "text-warning-subtle-foreground",
    overrides: DRAFT_BADGE.map((where) => ({ where, token: "text-provisional-subtle-foreground" })),
  },
  "text-amber-900": {
    token: "text-warning-subtle-foreground",
    // M50-04: 告知を開くリンクの文字の hover(text-amber-800 と同じ -subtle-foreground へ寄り、差が消える)。
    overrides: [{ where: "features/gamepad/components/GamepadInputNotice.tsx#toggle", token: "text-warning", note: "hover-same-step" }],
  },
  "text-blue-500": { token: "text-info" },
  "text-blue-600": { token: "text-info" },
  "text-blue-700": { token: "text-info" },
  "text-blue-800": { token: "text-info-subtle-foreground" },
  "text-blue-900": { token: "text-info-subtle-foreground" },
  "text-cyan-800": { token: "text-info-subtle-foreground", overrides: [{ where: TONE_STYLES, token: "text-strength-light-foreground" }] },
  "text-emerald-500": { token: "text-success" },
  "text-emerald-600": { token: "text-success" },
  "text-emerald-700": { token: "text-success" },
  "text-emerald-800": { token: "text-success-subtle-foreground" },
  "text-emerald-900": { token: "text-success-subtle-foreground" },
  "text-gray-400": {
    token: "text-muted-foreground",
    // M50-05: 無効の文字(text-gray-600 disabled:text-gray-400)。更新のお知らせの設定の畳むボタン(送信中は無効)。
    overrides: [{ where: "features/app-update/AppUpdateSettingsInfo.tsx#collapse", token: "text-muted-foreground/50", note: "disabled-same-step" }],
  },
  "text-gray-500": { token: "text-muted-foreground" },
  "text-gray-600": {
    token: "text-muted-foreground",
    // M50-05: 文字の hover の段(text-gray-400 hover:text-gray-600)。ウィザードのスキップ。
    overrides: [{ where: "features/wizard/Step03Character.tsx#skip", token: "text-foreground", note: "hover-same-step" }],
  },
  "text-gray-700": { token: "text-foreground" },
  "text-gray-800": { token: "text-foreground", overrides: [{ where: TONE_STYLES, token: "text-strength-od-foreground" }] },
  "text-gray-900": { token: "text-foreground" },
  "text-green-700": { token: "text-success" },
  "text-green-800": { token: "text-success-subtle-foreground" },
  "text-indigo-700": { token: "text-highlight" },
  "text-purple-700": { token: "text-highlight" },
  "text-red-500": { token: "text-destructive" },
  "text-red-600": { token: "text-destructive" },
  "text-red-700": { token: "text-destructive" },
  "text-red-800": { token: "text-destructive-subtle-foreground", overrides: [{ where: TONE_STYLES, token: "text-strength-heavy-foreground" }] },
  "text-red-900": { token: "text-destructive-subtle-foreground" },
  "text-rose-700": { token: "text-destructive" },
  "text-rose-800": { token: "text-destructive-subtle-foreground" },
  "text-rose-900": { token: "text-destructive-subtle-foreground" },
  "text-sky-700": { token: "text-info" },
  "text-sky-800": { token: "text-info-subtle-foreground" },
  "text-slate-300": { token: "text-muted-foreground" },
  "text-slate-400": {
    token: "text-muted-foreground",
    // M50-05: 無効の文字(text-slate-600 disabled:text-slate-400)。更新のお知らせの畳む ・ゲーム更新の後回し(送信中は無効)。
    overrides: [
      ...["features/app-update/AppUpdateBanner.tsx#collapse", "features/game-update/GameUpdateBanner.tsx#postpone"].map((where) => ({
        where,
        token: "text-muted-foreground/50",
        note: "disabled-same-step" as const,
      })),
    ],
  },
  "text-slate-500": { token: "text-muted-foreground" },
  "text-slate-600": {
    token: "text-muted-foreground",
    // M50-05: 文字の hover の段(text-slate-400 hover:text-slate-600)。バナーの閉じる ×。
    overrides: [
      ...["features/data-migration/DataMigrationBanner.tsx#dismiss", "features/onboarding/OnboardingBanner.tsx#dismiss"].map((where) => ({
        where,
        token: "text-foreground",
        note: "hover-same-step" as const,
      })),
    ],
  },
  "text-slate-700": {
    token: "text-foreground",
    // M50-05: InfoMark のポップオーバーの説明文。
    overrides: [{ where: "components/InfoMark.tsx#popover", token: "text-popover-foreground", note: "popover-text" }],
  },
  "text-slate-800": { token: "text-foreground" },
  "text-slate-900": { token: "text-foreground" },
  "text-violet-700": { token: "text-highlight" },
  "text-white": { token: "text-<surface>-foreground", note: "paired-text" },
  "text-white/80": { token: "text-<surface>-foreground/80", note: "paired-text" },
  "text-yellow-600": { token: "text-warning" },
  "text-yellow-700": { token: "text-warning" },
  "text-yellow-800": { token: "text-warning-subtle-foreground", overrides: [{ where: TONE_STYLES, token: "text-strength-medium-foreground" }] },
  "text-yellow-900": { token: "text-warning-subtle-foreground" },
};
