import { expect, test, type Page } from "@playwright/test";
import { addRecipeStep, openRecipeTab } from "./support/editor-input";

// M43-14: 確定反撃サーチの成立ツリーから新規登録して戻ったら、出発した相手技 ・始動技のノード
//   (レーンまで一致)が開いたままになる。保存なら保存したコンボの行にフォーカスと「今登録しました」の札
//   (× で消せる)、キャンセルなら「このコンボを新規登録する」のボタンにフォーカス。
// ★旧来は戻るとツリーがすべて閉じ、比べるには一から開き直す必要があった(M43-13 の spec は
//   保存の後に goto で開き直していた)。⇒ 本 spec は戻った画面を開き直さずに主張する。
// ★候補は read-only の走査(ryu × ken ・ジャストパリィ)から選ぶ。moves への書込みはしない。

type Req = import("@playwright/test").APIRequestContext;
type Starter = { moveId: number; code: string; nameJa?: string; lane: string };
type ScanTree = {
  nodes: Array<{ moveId: number; code: string; nameJa?: string; starters: Starter[] }>;
};
type Move = { id: number; code: string };

// ★表示ラベルは web/src/locales/ja.json の punish.lane.*(キーの表は web/src/constants/punish.ts の
//   PUNISH_LANE_LABEL_KEYS。M51-02b で日本語の写しの表 PUNISH_LANE_LABELS をやめた)と同じ(e2e は src を import しない)。
const LANE_LABEL: Record<string, string> = {
  ground: "その場",
  dash: "前方ステップ",
  jump: "ジャンプ経由",
};
// ★dash レーンの始動技を選ぶ(同じ始動技が別のレーンにも出る組を優先する)。
//   ★「レーンまで一致したノードだけが開く」は本 spec では主張しない ——
//     部品テスト(PunishTree.returnTarget.test.tsx)が持つ。
const LANE = "dash";

async function initialize(request: Req) {
  const cfg = await (await request.get("/api/config")).json();
  if (!cfg.isInitialized) {
    await request.put("/api/config", {
      data: {
        server: { mode: cfg.server?.mode ?? "local" },
        defaults: {
          characterId: cfg.defaults?.characterId ?? 1,
          presetId: cfg.defaults?.presetId ?? 1,
        },
      },
    });
  }
}

async function charId(request: Req, code: string): Promise<number> {
  const res = await request.get("/api/games/1/characters");
  expect(res.ok(), await res.text()).toBeTruthy();
  return ((await res.json()).items as Array<{ id: number; code: string }>).find(
    (c) => c.code === code,
  )!.id;
}

async function moves(request: Req, characterId: number): Promise<Move[]> {
  const res = await request.get(`/api/moves?character_id=${characterId}`);
  expect(res.ok(), await res.text()).toBeTruthy();
  return (await res.json()).items as Move[];
}

async function scan(request: Req, self: number, opp: number): Promise<ScanTree> {
  const res = await request.get(
    `/api/punish-finder?self_character_id=${self}&opponent_character_id=${opp}&guard_type=just_parry`,
  );
  expect(res.ok(), await res.text()).toBeTruthy();
  return (await res.json()) as ScanTree;
}

const label = (m: { code: string; nameJa?: string }) => m.nameJa || m.code;

/** dash の始動技を持つ相手技を選ぶ(同じ始動技が ground にも出るものを優先)。 */
function pick(tree: ScanTree): { opponent: ScanTree["nodes"][number]; starter: Starter } {
  let fallback: { opponent: ScanTree["nodes"][number]; starter: Starter } | undefined;
  for (const node of tree.nodes) {
    for (const st of node.starters.filter((s) => s.lane === LANE)) {
      fallback ??= { opponent: node, starter: st };
      if (node.starters.some((s) => s.moveId === st.moveId && s.lane !== LANE)) {
        return { opponent: node, starter: st };
      }
    }
  }
  expect(fallback, `read-only 走査に ${LANE} の始動技が無い`).toBeTruthy();
  return fallback!;
}

function topList(page: Page) {
  return page.getByRole("heading", { name: "反撃候補" }).locator("xpath=following-sibling::ul[1]");
}

function opponentRow(page: Page, opponentLabel: string) {
  return topList(page).locator(":scope > li").filter({ hasText: opponentLabel }).first();
}

function starterRow(page: Page, opponentLabel: string, starterLabel: string, lane: string) {
  return opponentRow(page, opponentLabel)
    .locator(":scope > ul > li")
    .filter({ hasText: starterLabel })
    .filter({ hasText: LANE_LABEL[lane] })
    .first();
}

/** 相手技の行と始動技 ・レーンの行を開き、「このコンボを新規登録する」を押す。 */
async function startRegistration(page: Page, opponentLabel: string, starterLabel: string) {
  const opp = opponentRow(page, opponentLabel);
  await expect(opp).toBeVisible({ timeout: 15_000 });
  await opp.getByLabel("expand").first().click();
  const st = starterRow(page, opponentLabel, starterLabel, LANE);
  await expect(st).toBeVisible();
  await st.getByLabel("expand").click();
  await st.getByRole("button", { name: "このコンボを新規登録する" }).click();
  await expect(page).toHaveURL(/\/combos\/new\?character=\d+/);
}

test.describe("M43-14 確定反撃サーチから新規登録した後、登録した場所へ戻る", () => {
  const created: number[] = [];

  test.beforeEach(async ({ page }) => {
    await initialize(page.request);
  });

  test.afterAll(async ({ request }) => {
    for (const id of created.splice(0)) {
      await request.delete(`/api/combos/${id}`);
    }
  });

  test("保存 → 同じ相手技 ・始動技(レーンまで一致)が開き、保存した行にフォーカスと札がある", async ({
    page,
  }) => {
    const request = page.request;
    const ryu = await charId(request, "ryu");
    const ken = await charId(request, "ken");
    const { opponent, starter } = pick(await scan(request, ryu, ken));
    const follow = (await moves(request, ryu)).find((m) => m.code === "standing_light_punch")!;

    await page.goto(`/punish/search?self=${ryu}&opp=${ken}&guard=just_parry&moves=all`);
    await startRegistration(page, label(opponent), label(starter));

    await page.getByTestId("combo-editor-draft-checkbox").click();
    await openRecipeTab(page);
    await addRecipeStep(page, follow.id);
    const createResponse = page.waitForResponse(
      (res) => res.url().endsWith("/api/combos") && res.request().method() === "POST",
    );
    await page.getByRole("button", { name: "保存" }).click();
    const createdRes = await createResponse;
    expect(createdRes.ok(), await createdRes.text()).toBeTruthy();
    const comboId = ((await createdRes.json()) as { id: number }).id;
    created.push(comboId);

    // ★戻った URL は検索の条件だけ(目印は読んだ後に消える＝再読込で札が再び出ない)。
    await expect(page).toHaveURL(
      new RegExp(`/punish/search\\?self=${ryu}&opp=${ken}&guard=just_parry&moves=all$`),
    );

    // ★開き直さずに、保存した行が見え、フォーカスと札がある。
    const row = page.locator(`[data-punish-combo-id="${comboId}"]`);
    await expect(row).toBeVisible({ timeout: 15_000 });
    await expect(row).toBeFocused();
    await expect(row).toBeInViewport();
    await expect(row.getByText("今登録しました")).toBeVisible();
    // ★出発したノード(この相手技 ・この始動技 ・このレーン)の下である。
    await expect(
      starterRow(page, label(opponent), label(starter), LANE).locator(
        `[data-punish-combo-id="${comboId}"]`,
      ),
    ).toHaveCount(1);
    // ★隣の候補と比べられる＝新規登録のボタン(同じノードの中身)も開いている。
    await expect(
      starterRow(page, label(opponent), label(starter), LANE).getByRole("button", {
        name: "このコンボを新規登録する",
      }),
    ).toBeVisible();

    // ★札は × で消せる。行は残る。
    await row.getByRole("button", { name: "今登録しましたの印を消す" }).click();
    await expect(row.getByText("今登録しました")).toHaveCount(0);
    await expect(row).toBeVisible();
  });

  test("キャンセル → 同じノードが開き、「このコンボを新規登録する」にフォーカスがある", async ({
    page,
  }) => {
    const request = page.request;
    const ryu = await charId(request, "ryu");
    const ken = await charId(request, "ken");
    const { opponent, starter } = pick(await scan(request, ryu, ken));

    await page.goto(`/punish/search?self=${ryu}&opp=${ken}&guard=just_parry&moves=all`);
    await startRegistration(page, label(opponent), label(starter));
    await page.getByRole("button", { name: "キャンセル" }).click();

    await expect(page).toHaveURL(
      new RegExp(`/punish/search\\?self=${ryu}&opp=${ken}&guard=just_parry&moves=all$`),
    );
    const button = starterRow(page, label(opponent), label(starter), LANE).getByRole("button", {
      name: "このコンボを新規登録する",
    });
    await expect(button).toBeVisible({ timeout: 15_000 });
    await expect(button).toBeFocused();
    await expect(page.getByText("今登録しました")).toHaveCount(0);
  });
});
