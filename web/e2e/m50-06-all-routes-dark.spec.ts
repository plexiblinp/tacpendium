import { expect, test, type Page, type TestInfo } from "@playwright/test";

import { characterIdOf } from "./support/character";
import { minimalDraftSteps } from "./support/draft-combo";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273)。dev DB・dev サーバには影響しない。
//
// M50-06 §5: 全画面の暗い配色の見回り(ゲートを開けた後)。
//   router.tsx の全ルート ・入場の画面(ログイン ・ユーザー選択)・ポップオーバー 1 か所を colorScheme: "dark" で開き、
//   (1) ページの地(body ・main)が暗い(相対輝度 < 0.1。m50-02 の値を写した)
//   (2) 白く大きな領域が残っていない(下の LARGE_AREA_MIN 以上の面積で、自分の地を持ち、その実効の地が
//       WHITE_LUMINANCE_MIN を超える要素が 0 件)
//   を計算後の色で確かめる。明るい配色でも同じルートを開き、地が明るいままであることを確かめる。
//
// ★例外(DES-005 §8.1 ・D-1247 E/F): QR の白い地(qr-code-surface の中)は印で除く。書き出しの文書は画面の外
//   (left:-100000px)に置かれ、見える範囲との重なりが 0 で除かれる。タグの色の見本は面積 1 万 px² 未満で網に掛からない。
//   ★インラインの style を一律に除く形は採らない(M50-06 レビュー 低-2＝将来インラインで白い地を持つ部品を見落とす)。
// ★各画面の写真を test-results へ撮る(開発者の手動確認の前に渡す。リポジトリにはコミットしない＝.gitignore)。
// ★閾値は推測(M50-06 §9.2): 面積 1 万 px²(1280×720 の約 1%)・白の輝度 0.6(m50-02 の「塗りのボタン」の上限と同じ)。
// ★各画面の個々の文字のコントラストは m50-02〜05 の spec が見る。本 spec は「取りこぼした白い面」の網である。

/** 暗い地とみなす相対輝度の上限(m50-02 と同じ)。 */
const DARK_LUMINANCE_MAX = 0.1;
/** 明るい配色の地とみなす相対輝度の下限(推測)。 */
const LIGHT_LUMINANCE_MIN = 0.8;
/** 白く光っているとみなす相対輝度の下限(m50-02 の FILLED_LUMINANCE_MAX と同じ値)。 */
const WHITE_LUMINANCE_MIN = 0.6;
/** 「大きな領域」とみなす面積の下限(px²。推測)。 */
const LARGE_AREA_MIN = 10_000;
/** ポップオーバーを開いてから撮るまでの待ち(ms。開く動きが終わるのを待つ＝M50-05 の申し送り)。 */
const POPOVER_SETTLE_MS = 500;

const STAMP = `e2e-m50-06-${Date.now()}`;

interface Seed {
  ryu: number;
  ken: number;
  comboId: number;
  setupId: number;
  trashedId: number;
  presetId: number;
}

/** 使い捨ての DB を初期化し、id の要る画面のデータを API で作る(テストごとに作る＝順に依らない)。 */
async function seed(page: Page, cleanup: Array<() => Promise<unknown>>): Promise<Seed> {
  const init = await page.request.put("/api/config", { data: {} });
  expect(init.ok(), `config 初期化失敗: ${init.status()}`).toBeTruthy();
  const ryu = await characterIdOf(page.request, "ryu");
  const ken = await characterIdOf(page.request, "ken");
  const createCombo = async (memo: string) => {
    const res = await page.request.post("/api/combos", {
      data: { characterId: ryu, isDraft: true, memo, steps: minimalDraftSteps() },
    });
    expect(res.ok(), `コンボ作成失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
    const id = (await res.json()).id as number;
    cleanup.push(() => page.request.delete(`/api/combos/${id}?permanent=true`).catch(() => undefined));
    return id;
  };
  const comboId = await createCombo(`${STAMP}-combo`);
  const moves = (await (await page.request.get(`/api/moves?character_id=${ryu}`)).json()).items as Array<{
    id: number;
    code: string;
  }>;
  const moveId = (moves.find((m) => m.code === "standing_light_punch") ?? moves[0]).id;
  const setupRes = await page.request.post(`/api/combos/${comboId}/setups`, {
    data: { characterId: ryu, name: `${STAMP}-setup`, steps: [{ moveId }] },
  });
  expect(setupRes.ok(), `セットプレイ作成失敗: ${setupRes.status()}`).toBeTruthy();
  const setupId = (await setupRes.json()).id as number;
  const trashedId = await createCombo(`${STAMP}-trash`);
  const del = await page.request.delete(`/api/combos/${trashedId}`);
  expect(del.ok(), `ゴミ箱へ移せない: ${del.status()}`).toBeTruthy();
  const preset = await page.request.post("/api/presets", { data: { basePresetCode: "srk", name: `${STAMP}-p` } });
  expect(preset.ok(), `プリセット作成失敗: ${preset.status()}`).toBeTruthy();
  const presetId = (await preset.json()).id as number;
  cleanup.push(() => page.request.delete(`/api/presets/${presetId}`).catch(() => undefined));
  return { ryu, ken, comboId, setupId, trashedId, presetId };
}

/** ログインが要るサーバを、このコンテキストにだけ再現する(m22-02 と同じ形。入場の画面を出すだけ)。 */
async function simulateLoginRequired(page: Page) {
  await page.route(/^https?:\/\/[^/]+\/api\/auth\/status$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ passwordRequired: true, passwordSet: true, authenticated: false }),
    }),
  );
}

/** 利用者が 2 人居るサーバを、このコンテキストにだけ再現する(m50-05 と同じ形)。 */
async function simulateTwoUsers(page: Page) {
  await page.route(/^https?:\/\/[^/]+\/api\/users$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([
        { id: 1, name: "default" },
        { id: 2, name: "ふたりめ" },
      ]),
    }),
  );
  await page.route(/^https?:\/\/[^/]+\/api\/session\/user$/, (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ userId: null }) }),
  );
}

interface Screen {
  /** 写真の名前 ・テストの名前。 */
  name: string;
  /** 開く(id は seed から)。 */
  open: (page: Page, s: Seed) => Promise<void>;
}

const goto = (url: (s: Seed) => string) => async (page: Page, s: Seed) => {
  await page.goto(url(s));
};

/** 見回る画面(router.tsx の全ルート ＋ 入場の画面 ＋ ポップオーバー)。 */
const SCREENS: readonly Screen[] = [
  // ★"/" はデスクトップの幅では /combos へ移る(App.tsx)。HomePage はスマホの幅でだけ描かれるため、幅を狭めて開く
  //   (useIsMobile の max-width: 639px。M50-06 レビュー 中-1)。
  {
    name: "home-mobile",
    open: async (page) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto("/");
      await expect(page).toHaveURL(/\/$/);
    },
  },
  { name: "combos", open: goto((s) => `/combos?character_id=${s.ryu}`) },
  { name: "combos-new", open: goto((s) => `/combos/new?character=${s.ryu}`) },
  { name: "combos-edit", open: goto((s) => `/combos/${s.comboId}/edit`) },
  { name: "combos-setups-new", open: goto((s) => `/combos/${s.comboId}/setups/new`) },
  { name: "combos-detail", open: goto((s) => `/combos/${s.comboId}`) },
  { name: "setups-edit", open: goto((s) => `/setups/${s.setupId}`) },
  { name: "trash", open: goto(() => "/trash") },
  { name: "trash-combo-detail", open: goto((s) => `/trash/combos/${s.trashedId}`) },
  { name: "tags-manage", open: goto(() => "/tags/manage") },
  { name: "mycombo", open: goto((s) => `/mycombo?character_id=${s.ryu}`) },
  { name: "compare", open: goto((s) => `/compare?ids=${s.comboId}`) },
  { name: "health", open: goto(() => "/health") },
  { name: "wizard", open: goto(() => "/wizard") },
  { name: "settings", open: goto(() => "/settings") },
  { name: "moves-edit", open: goto(() => "/moves/edit") },
  { name: "import-combo", open: goto(() => "/import/combo") },
  { name: "import-combo-helper", open: goto(() => "/import/combo/helper") },
  { name: "punish-search", open: goto((s) => `/punish/search?self=${s.ryu}&opp=${s.ken}&guard=block&moves=all`) },
  { name: "punish-list", open: goto((s) => `/punish/list?self=${s.ryu}&opp=${s.ken}`) },
  { name: "presets", open: goto(() => "/presets") },
  { name: "presets-edit", open: goto((s) => `/presets/${s.presetId}/edit`) },
  { name: "game-update-combos", open: goto(() => "/game-update/combos") },
  {
    name: "login",
    open: async (page) => {
      await simulateLoginRequired(page);
      await page.goto("/combos");
      await expect(page.getByTestId("auth-login-title")).toBeVisible();
    },
  },
  {
    name: "user-select",
    open: async (page) => {
      await simulateTwoUsers(page);
      await page.goto("/combos");
      await expect(page.getByTestId("user-select-title")).toBeVisible();
    },
  },
  {
    name: "info-popover",
    open: async (page, s) => {
      await page.goto(`/combos/new?character=${s.ryu}`);
      await page.getByTestId("info-mark-opponent-size").click();
      await expect(page.getByTestId("info-mark-opponent-size-content")).toBeVisible();
      await page.waitForTimeout(POPOVER_SETTLE_MS);
    },
  },
];

interface Probe {
  /** body の実効の地の相対輝度。 */
  body: number;
  /** main の実効の地の相対輝度(main が無い画面は null)。 */
  main: number | null;
  /** 白く大きな領域(要素の要約)。 */
  whites: string[];
}

/** 画面の地と、白く大きな領域を計算後の色で調べる(合成の仕方は m50-02 の measure と同じ)。 */
async function probe(page: Page, largeAreaMin: number, whiteMin: number): Promise<Probe> {
  return page.evaluate(
    ({ largeAreaMin, whiteMin }) => {
      type Rgba = [number, number, number, number];
      const parse = (s: string): Rgba => {
        const m = s.match(/rgba?\(([^)]+)\)/);
        if (!m) return [0, 0, 0, 0];
        const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
        return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
      };
      const over = (top: Rgba, under: Rgba): Rgba => {
        const a = top[3] + under[3] * (1 - top[3]);
        if (a === 0) return [0, 0, 0, 0];
        const ch = (i: number) => (top[i] * top[3] + under[i] * under[3] * (1 - top[3])) / a;
        return [ch(0), ch(1), ch(2), a];
      };
      const effective = (el: Element): Rgba => {
        const layers: Rgba[] = [];
        for (let n: Element | null = el; n; n = n.parentElement) {
          const c = parse(getComputedStyle(n).backgroundColor);
          if (c[3] > 0) layers.push(c);
          if (c[3] >= 1) break;
        }
        let bg: Rgba = [255, 255, 255, 1]; // ★何も無ければブラウザの既定の白(暗い配色では赤になる＝見落とさない)
        for (const l of layers.reverse()) bg = over(l, bg);
        return bg;
      };
      const lum = ([r, g, b]: Rgba) => {
        const f = (v: number) => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      // QR の白い地(D-1247 F)。
      const excluded = (el: Element): boolean => el.closest('[data-testid="qr-code-surface"]') !== null;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const whites: string[] = [];
      for (const el of document.querySelectorAll("body *")) {
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) continue;
        if (parse(cs.backgroundColor)[3] === 0) continue; // 自分の地を持たない要素は祖先の地で見られる
        const r = el.getBoundingClientRect();
        const w = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
        const h = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
        if (w * h < largeAreaMin) continue;
        if (excluded(el)) continue;
        const l = lum(effective(el));
        if (l > whiteMin) {
          const id = el.getAttribute("data-testid");
          const cls = (el.getAttribute("class") ?? "").slice(0, 80);
          whites.push(`<${el.tagName.toLowerCase()}${id ? ` data-testid=${id}` : ""} class="${cls}"> ${Math.round(w)}x${Math.round(h)} 輝度 ${l.toFixed(2)}`);
        }
      }
      const main = document.querySelector("main");
      return { body: lum(effective(document.body)), main: main ? lum(effective(main)) : null, whites };
    },
    { largeAreaMin, whiteMin },
  );
}

async function shoot(page: Page, testInfo: TestInfo, name: string) {
  await page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true });
}

for (const scheme of ["dark", "light"] as const) {
  test.describe(`M50-06 全画面の見回り(${scheme})`, () => {
    test.use({ colorScheme: scheme });

    const cleanup: Array<() => Promise<unknown>> = [];
    test.afterEach(async () => {
      while (cleanup.length) await cleanup.pop()!();
    });

    for (const screen of SCREENS) {
      test(`${screen.name}`, async ({ page }, testInfo) => {
        const s = await seed(page, cleanup);
        await screen.open(page, s);
        await page.waitForLoadState("networkidle");
        const html = page.locator("html");
        if (scheme === "dark") await expect(html).toHaveClass(/(^|\s)dark(\s|$)/);
        else await expect(html).not.toHaveClass(/(^|\s)dark(\s|$)/);
        await shoot(page, testInfo, `${scheme}-${screen.name}`);

        const p = await probe(page, LARGE_AREA_MIN, WHITE_LUMINANCE_MIN);
        if (scheme === "dark") {
          expect(p.body, `${screen.name}: body の地が暗い`).toBeLessThan(DARK_LUMINANCE_MAX);
          if (p.main !== null) expect(p.main, `${screen.name}: main の地が暗い`).toBeLessThan(DARK_LUMINANCE_MAX);
          expect(p.whites, `${screen.name}: 白く大きな領域が残っている`).toEqual([]);
        } else {
          // ★明るい配色の見え方は変えない(M50 の原則)。地が明るいままであること。
          expect(p.body, `${screen.name}: body の地が明るい`).toBeGreaterThan(LIGHT_LUMINANCE_MIN);
        }
      });
    }
  });
}
