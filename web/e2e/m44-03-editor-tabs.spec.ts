import { purgeCombos } from "./support/combo-api";
import { expect, test, type Locator, type Page } from "@playwright/test";

import {
  addRecipeStep,
  fillRequiredComboFields,
  firstMoveIdOf,
  switchEditorTab,
} from "./support/editor-input";
import { gotoNewComboFor } from "./support/character";
import { completeNewComboSave } from "./support/new-combo";

// M44-03(CHANGE-240・2026-09-23 開発者選択): コンボ登録・編集のタブ構成と選択肢の並び。
//   - 5 タブ＝基本情報 → キャラ固有状態 → レシピ → 起き攻め → リンク・メディア
//   - 始動位置・ヒット種別は 4 列の格子
//   - 狭い幅(スマホ)では値の選択肢を 2 列の格子に。起き攻めは 2 列のまま
//
// ★本 spec は共有 DB にコンボを 1 件作る。件数に依存しない形にし、作ったものは削除する。

const STAMP = `m4403-${Date.now()}`;

// ★画面から本登録するテストは、作った id を積んで afterEach で後片付けする(改善レーン 束 14)。
//   STAMP は memo にしか入らず、重複の判定キー(VAL-C02)に入らない。⇒ 途中で落ちた回の残骸が
//   retry ・後に走る spec の同じ登録を VAL-C02 で落とす。後片付けはテストの成否に依らず走る。
const createdComboIds: number[] = [];
test.afterEach(async ({ request }) => {
  await purgeCombos(request, createdComboIds);
});

/** 群の中のボタンが何行に並んでいるか(ボタンの上端の値の種類数)。 */
async function rowsOf(group: Locator): Promise<number> {
  const tops = await group
    .locator(":scope > button")
    .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
  return new Set(tops).size;
}

/** 群の中のボタンの 1 行目に何個並んでいるか。 */
async function firstRowCountOf(group: Locator): Promise<number> {
  const tops = await group
    .locator(":scope > button")
    .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
  return tops.filter((t) => t === tops[0]).length;
}

async function tabLabels(page: Page): Promise<string[]> {
  return page.getByRole("tab").allTextContents();
}

test.describe("M44-03 コンボ登録・編集の 5 タブ", () => {
  test("5 タブの並びと名前", async ({ page }) => {
    await gotoNewComboFor(page, "ryu");
    expect(await tabLabels(page)).toEqual([
      "基本情報",
      "キャラ固有状態",
      "レシピ",
      "起き攻め",
      "リンク・メディア",
    ]);
  });

  // ★★§5「入力の保持」: 5 タブすべてに入力し、行き来した後も残っている。そのうえで保存が通る。
  test("★★5 タブを行き来しても入力が消えず、保存できる", async ({ page }) => {
    const memo = `${STAMP}-keep`;
    const link = `https://example.com/${STAMP}`;
    const characterId = await gotoNewComboFor(page, "ryu");

    // レシピ → 基本情報(必須 ＋ メモ)
    // ★★重複判定キー(VAL-C02)を他の spec と被らせない——共有 DB には他の spec が作った
    //   「リュウ ＋ 最小ステップ ＋ 既定の状況」のコンボが残っており、全数実行で 400 になった
    //   (単独実行では通る)。⇒ 技のステップを 3 本にし、始動位置と相手の大きさも既定から外す。
    //   ★メモは判定キーに入らない(DES-006 §2.3)ため、STAMP では区別できない。
    //   ★非技ステップ(addMinimalRecipeStep)と技を混ぜると VAL-C03 の警告ダイアログが出て
    //     保存後の遷移が止まる。⇒ 技だけで組む。
    const moveId = await firstMoveIdOf(page, characterId);
    await switchEditorTab(page, "recipe");
    await addRecipeStep(page, moveId);
    await addRecipeStep(page, moveId);
    await addRecipeStep(page, moveId);
    await switchEditorTab(page, "basic");
    await page.getByTestId("combo-editor-position").getByRole("radio").nth(3).click();
    await page
      .getByTestId("combo-editor-opponent-size")
      .getByRole("radio")
      .nth(2)
      .click();
    await fillRequiredComboFields(page);
    await page.getByTestId("combo-editor-memo").fill(memo);
    // キャラ固有状態
    await switchEditorTab(page, "customStates");
    await page.getByTestId("combo-editor-custom-state-denjin_charge-yes").click();
    // 起き攻め
    await switchEditorTab(page, "oki");
    await page
      .getByTestId("combo-editor-oki-throw_meaty-neutral_tech-nogauge")
      .click();
    // リンク・メディア
    await switchEditorTab(page, "links");
    await page.getByTestId("combo-editor-link").fill(link);

    // ★行き来する(逆順・飛び飛び)。
    for (const tab of ["oki", "basic", "links", "recipe", "customStates", "basic"] as const) {
      await switchEditorTab(page, tab);
    }

    // ★どのタブの入力も残っている。
    await expect(page.getByTestId("combo-editor-memo")).toHaveValue(memo);
    await expect(page.getByTestId("combo-editor-damage")).toHaveValue("1500");
    await switchEditorTab(page, "customStates");
    await expect(
      page.getByTestId("combo-editor-custom-state-denjin_charge-yes"),
    ).toHaveAttribute("aria-checked", "true");
    await switchEditorTab(page, "oki");
    await expect(
      page.getByTestId("combo-editor-oki-throw_meaty-neutral_tech-nogauge"),
    ).toHaveAttribute("aria-checked", "true");
    await switchEditorTab(page, "links");
    await expect(page.getByTestId("combo-editor-link")).toHaveValue(link);
    await switchEditorTab(page, "recipe");
    await expect(page.locator("ol > li")).toHaveCount(3);

    // ★リンク・メディアタブに居たまま保存できる(保存ボタンはタブの外)。
    await switchEditorTab(page, "links");
    const id = await completeNewComboSave(
      page,
      () => page.getByRole("button", { name: "保存" }).click(),
      (created) => createdComboIds.push(created),
    );
    const saved = await (await page.request.get(`/api/combos/${id}`)).json();
    expect(saved.memo).toBe(memo);
    expect(saved.link).toBe(link);
    expect(saved.okiVerified).toBe(true);
    // situation は custom_states を再構築するため、文字列一致ではなく値で確認する(m12-06 と同じ)。
    const cs = JSON.parse(String(saved.situation)).custom_states as Record<string, unknown>;
    expect(cs.denjin_charge).toBe(true);

    await page.request.delete(`/api/combos/${id}`);
  });

  test("始動位置・ヒット種別は 4 列(幅 1280)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await gotoNewComboFor(page, "ryu");
    // 始動位置＝不問 ＋ 7 帯の 8 ボタン → 4 ＋ 4 の 2 行。
    const position = page.getByTestId("combo-editor-position");
    expect(await firstRowCountOf(position)).toBe(4);
    expect(await rowsOf(position)).toBe(2);
    // ヒット種別＝新規は 9 ボタン → 4 ＋ 4 ＋ 行の幅いっぱいの 1 つ(M43-12)の 3 行。
    const hitType = page.getByTestId("combo-editor-hit-type");
    expect(await firstRowCountOf(hitType)).toBe(4);
    expect(await rowsOf(hitType)).toBe(3);
  });

  // ★狭い幅(390)では値の選択肢が 2 列。起き攻めは 2 列のまま。
  test("狭い幅(390)では値の選択肢が 2 列・起き攻めは 2 列のまま", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoNewComboFor(page, "ryu");
    for (const testId of [
      "combo-editor-position",
      "combo-editor-hit-type",
      "combo-editor-opponent-stance",
      "combo-editor-opponent-size",
    ]) {
      const group = page.getByTestId(testId);
      const count = await group.locator(":scope > button").count();
      expect(await firstRowCountOf(group), testId).toBe(2);
      expect(await rowsOf(group), testId).toBe(Math.ceil(count / 2));
    }
    await switchEditorTab(page, "oki");
    const okiGroups = page.getByTestId("combo-editor-oki");
    await expect(okiGroups).toHaveCount(3);
    for (let i = 0; i < 3; i += 1) {
      const group = okiGroups.nth(i);
      expect(await firstRowCountOf(group)).toBe(2);
      expect(await rowsOf(group)).toBe(2);
    }
  });
});
