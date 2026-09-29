import { readFileSync, statSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";
import { minimalDraftSteps } from "./support/draft-combo";

// M47-03: セットプレイ自動提案の計算の中断(A2)と、押す前の警告(A3)の E2E。
// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される。
//       DB は毎回作り直す seed 済みの使い捨て DB であり、dev DB・dev サーバには影響しない。
// ★画面の振る舞い(中断のボタン・止めた後の状態・もう一度押せる)に加え、中断した要求がサーバで
//   499 として終わったこと(＝ブラウザの取り消しがプロキシを越えてバックエンドへ届き、計算が止まった)を
//   バックエンドのアクセスログで確かめる。
//   ★追補(開発者の手動確認)で、Vite のプロキシが取り消しを上流へ伝えていなかったことが分かった
//   (vite.config.ts の abortUpstreamOnClientClose)。画面だけを見ていた初版の spec は、それを検出できなかった。

async function ryuCharacterId(page: Page): Promise<number> {
  const res = await page.request.get("/api/games/1/characters");
  expect(res.ok()).toBeTruthy();
  const chars = (await res.json()).items as Array<{ id: number; code: string }>;
  const ryu = chars.find((c) => c.code === "ryu");
  if (!ryu) throw new Error("seed に ryu が見つからない(配布クリーン前提崩れ)");
  return ryu.id;
}

async function createCombo(page: Page, characterId: number, ka: number, memo: string): Promise<number> {
  const res = await page.request.post("/api/combos", {
    data: { characterId, isDraft: true, memo, steps: minimalDraftSteps(), knockdownAdvantage: ka },
  });
  expect(res.ok(), `combo 作成失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
  return (await res.json()).id as number;
}

// バックエンドが書いているアクセスログの絶対パス(M48-04 の logging.resolvedFile)。
async function backendLogPath(page: Page): Promise<string> {
  const res = await page.request.get("/api/config");
  expect(res.ok()).toBeTruthy();
  const resolved = ((await res.json()).logging?.resolvedFile ?? "") as string;
  expect(resolved, "logging.resolvedFile が無い").not.toBe("");
  return resolved;
}

interface AccessLogLine {
  msg?: string;
  path?: string;
  status?: number;
  latency_ms?: number;
}

// ログの今の大きさ(バイト)。これより後ろに書かれた行だけを見るために使う。
function logSize(logPath: string): number {
  try {
    return statSync(logPath).size;
  } catch {
    return 0;
  }
}

// comboId の提案の要求について、fromByte より後ろに書かれたアクセスログの行を返す(新しいものが後ろ)。
// ★fromByte で切るのは、ログが実行をまたいで残る一方で、使い捨て DB の comboId は毎回同じ値から
//   振り直されるためである(切らないと前回の実行の行を拾い、取り消しが届かなくても緑になった)。
function suggestionLogLines(logPath: string, comboId: number, fromByte: number): AccessLogLine[] {
  const wantPath = `/api/combos/${comboId}/setplay-suggestions`;
  let text = "";
  try {
    text = readFileSync(logPath).subarray(fromByte).toString("utf8");
  } catch {
    return [];
  }
  return text
    .split("\n")
    .filter((l) => l.includes(wantPath))
    .map((l) => {
      try {
        return JSON.parse(l) as AccessLogLine;
      } catch {
        return {};
      }
    })
    .filter((o) => o.msg === "http.request" && o.path === wantPath);
}

test.describe("M47-03 計算の中断と警告", () => {
  test.beforeEach(async ({ page }) => {
    const res = await page.request.put("/api/config", { data: {} });
    expect(res.ok(), `config 初期化失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
  });

  test("A3: 有利フレーム 79 では警告を出さず、80 では出す(押せなくはしない)", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    const below = await createCombo(page, characterId, 79, `e2e-m47-03-ka79-${Date.now()}`);
    await page.goto(`/combos/${below}`);
    await expect(page.getByTestId("setplay-generate")).toBeVisible();
    await expect(page.getByTestId("setplay-slow-warning")).toHaveCount(0);

    const at = await createCombo(page, characterId, 80, `e2e-m47-03-ka80-${Date.now()}`);
    await page.goto(`/combos/${at}`);
    await expect(page.getByTestId("setplay-slow-warning")).toBeVisible();
    await expect(page.getByTestId("setplay-slow-warning")).toContainText("時間がかかることがあります");
    await expect(page.getByTestId("setplay-generate")).toBeEnabled();
    // 3 モード共通(有利調整でも出る)。
    await page.getByTestId("setplay-mode-filler").click();
    await expect(page.getByTestId("setplay-slow-warning")).toBeVisible();
  });

  test("A2: 計算中に中断を押すと、結果欄を空にして「中断しました」を出し、もう一度押せる", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    // M47-RESEARCH-01 B-3: リュウ KA 150・全種別は単独で約 4.6 秒かかる条件。
    const comboId = await createCombo(page, characterId, 150, `e2e-m47-03-cancel-${Date.now()}`);
    await page.goto(`/combos/${comboId}`);
    for (const type of ["special", "throw", "normal_rush", "unique_rush"]) {
      await page.getByTestId(`setplay-type-${type}`).check();
    }

    const logPath = await backendLogPath(page);
    const logFrom = logSize(logPath);

    await page.getByTestId("setplay-generate").click();
    await expect(page.getByTestId("setplay-loading")).toBeVisible();
    await page.getByTestId("setplay-cancel").click();

    await expect(page.getByTestId("setplay-canceled")).toBeVisible();
    // サーバの計算も止まった: この要求はアクセスログに 499(取り消し)で残り、最後まで計算した 200 にはならない。
    // 取り消さなければ約 3〜6 秒かかる条件のため、所要時間が短いことも見る。
    await expect
      .poll(() => suggestionLogLines(logPath, comboId, logFrom).map((o) => o.status), { timeout: 10_000 })
      .toContain(499);
    const canceledLine = suggestionLogLines(logPath, comboId, logFrom).find((o) => o.status === 499);
    expect(canceledLine?.latency_ms ?? Infinity).toBeLessThan(2_000);
    expect(suggestionLogLines(logPath, comboId, logFrom).map((o) => o.status)).not.toContain(200);
    await expect(page.getByTestId("setplay-loading")).toHaveCount(0);
    await expect(page.getByTestId("setplay-row")).toHaveCount(0);
    await expect(page.getByTestId("setplay-generate")).toBeEnabled();

    // 同じ条件でもう一度押せる(計算が始まり、また中断できる)。
    await page.getByTestId("setplay-generate").click();
    await expect(page.getByTestId("setplay-canceled")).toHaveCount(0);
    await expect(page.getByTestId("setplay-loading")).toBeVisible();
    await page.getByTestId("setplay-cancel").click();
    await expect(page.getByTestId("setplay-canceled")).toBeVisible();
  });
});
