import { expect, test, type Page } from "@playwright/test";

import { gotoComboListFor, gotoNewComboFor } from "./support/character";

// M48-02(CHANGE-247): コンボの画面の文言と配置。
//   #1 表示列の「既定から変更しています(列名)」／ #2 マイコンボの並びの保持 ／
//   (b) タブ列の縦スクロール ／ #19 タブの移動の群(数字キー)。
//   ★#4 ・#16 のラベルは既存 spec の追随で踏む(combo-crud ・m17-05b 等)。
//   ★P-55(技の並び順の辞書)の実サーバ越しの並びは m30-04 が固定している。
//
// 前提: E2E 使い捨て DB。サーバの状態は書き換えない(ブラウザの保存値だけを使う)。

async function openColumnMenu(page: Page) {
  await page.getByRole("button", { name: "表示列" }).click();
  await expect(page.getByRole("menuitemcheckbox").first()).toBeVisible();
}

test.describe("M48-02 #1 表示列の既定", () => {
  for (const surface of ["一覧", "マイコンボ"] as const) {
    test(`${surface}: 既定と同じなら出ず、変えると列名つきで出て、既定に戻すで消える`, async ({
      page,
    }) => {
      // ★一覧とマイコンボは同じ部品・同じ保存値(combo-list-columns-v1)を共有する。
      if (surface === "一覧") await gotoComboListFor(page, "ryu");
      else await page.goto("/mycombo");

      await openColumnMenu(page);
      const note = page.getByTestId("column-visibility-changed");
      // ★出ない側(playbook §4.75)。
      await expect(note).toHaveCount(0);
      await expect(page.getByRole("button", { name: "既定に戻す" })).toBeVisible();

      await page.getByRole("menuitemcheckbox", { name: "備考" }).click();
      await expect(note).toHaveText("既定から変更しています（備考）");
      await page.getByRole("menuitemcheckbox", { name: "ダメージ" }).click();
      await expect(note).toHaveText("既定から変更しています（ダメージ・備考）");

      // ★「既定に戻す」は素のボタンでありメニューを閉じない(開いたまま結果が見える)。
      await page.getByRole("button", { name: "既定に戻す" }).click();
      await expect(note).toHaveCount(0);
      await expect(page.getByRole("menuitemcheckbox", { name: "備考" })).toHaveAttribute(
        "aria-checked",
        "false",
      );
    });
  }
});

test.describe("M48-02 #2 マイコンボの並びの保持", () => {
  test("寄り道して戻ると並び・ステータスが残り、一覧の並びとは混ざらない", async ({ page }) => {
    // マイコンボで並びとステータスを変える(URL が状態の正本)。
    await page.goto("/mycombo?status=practicing&sort=damage&order=asc");
    await expect(page.getByTestId("mycombo-sort-panel")).toBeVisible();

    // 一覧へ寄り道する。★マイコンボの並びが一覧へ入らない。
    await page.goto("/combos");
    await expect(page).not.toHaveURL(/sort=damage/);
    await expect(page).not.toHaveURL(/status=/);

    // ★クエリの無い URL で戻る(ナビのリンクと同じ)。⇒ 保存値から復元される。
    await page.goto("/mycombo");
    await expect(page).toHaveURL(/status=practicing/);
    await expect(page).toHaveURL(/sort=damage/);
    await expect(page).toHaveURL(/order=asc/);

    // ★URL に指定があれば保存値で上書きしない(一覧と同じ条件)。
    await page.goto("/mycombo?status=reduced");
    await expect(page).toHaveURL(/\/mycombo\?status=reduced$/);
  });

  test("一覧の並びもマイコンボへ入らない(逆向き)", async ({ page }) => {
    await page.goto("/combos?sort=damage&order=asc");
    await expect(page).toHaveURL(/sort=damage/);
    await page.goto("/mycombo");
    await expect(page).not.toHaveURL(/sort=damage/);
  });
});

test.describe("M48-02 (b) タブ列の縦スクロール", () => {
  for (const vp of [
    { width: 1280, height: 720 },
    { width: 1920, height: 1080 },
  ]) {
    test(`幅 ${vp.width}: どのタブでもタブ列は縦にはみ出さない`, async ({ page }) => {
      await page.setViewportSize(vp);
      await gotoNewComboFor(page, "jamie");
      const tablist = page.getByRole("tablist", { name: "コンボ入力の切り替え" });
      const tabs = await tablist.getByRole("tab").all();
      expect(tabs.length).toBeGreaterThanOrEqual(4);
      for (const tab of tabs) {
        await tab.click();
        const m = await tablist.evaluate((el) => ({
          scroll: el.scrollHeight,
          client: el.clientHeight,
          overflowY: getComputedStyle(el).overflowY,
        }));
        // ★着手前は 33 > 31 で、overflow-y が auto(縦スクロールのボタンが出ていた)。
        //   ★見るのは「縦にスクロールできる状態か」である(レビュー 低-5)——はみ出していても
        //     overflow-y が hidden ならスクロールできない。別の CSS で auto/scroll に戻れば赤くなる。
        const label = (await tab.textContent()) ?? "";
        const scrollable =
          (m.overflowY === "auto" || m.overflowY === "scroll") && m.scroll > m.client;
        expect(scrollable, `${label}: タブ列が縦にスクロールできる(${m.client}/${m.scroll}・${m.overflowY})`).toBe(false);
        expect(m.overflowY === "scroll", `${label}: 縦スクロールバーが常時出る指定`).toBe(false);
      }
    });
  }

  test("★はみ出すタブ(幅 1280・高さ 720 の基本情報)では縦に進め、保存ボタンまで届く", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await gotoNewComboFor(page, "ryu");
    const tall = await page.evaluate(
      () => document.documentElement.scrollHeight > window.innerHeight,
    );
    expect(tall).toBe(true);
    const save = page.getByRole("button", { name: "保存" });
    await save.scrollIntoViewIfNeeded();
    await expect(save).toBeInViewport();
  });
});

test.describe("M48-02 #19 タブの移動の群", () => {
  test("群にフォーカスがあるとき数字キーで移り、入力欄の数字では移らない", async ({ page }) => {
    await gotoNewComboFor(page, "ryu");
    const selected = () =>
      page
        .getByRole("tablist", { name: "コンボ入力の切り替え" })
        .locator('[role="tab"][aria-selected="true"]');
    await expect(selected()).toHaveText(/基本情報/);

    // ★入力欄で数字を打ってもタブは変わらない(document 全体では奪わない)。
    await page.getByPlaceholder("このコンボに関するメモ(任意)").fill("");
    await page.getByPlaceholder("このコンボに関するメモ(任意)").press("2");
    await expect(selected()).toHaveText(/基本情報/);

    // ★メモ欄(基本情報の最後の項目)の次の停止点が群である。
    await page.getByPlaceholder("このコンボに関するメモ(任意)").press("Tab");
    const next = page.getByTestId("combo-editor-tab-nav-next");
    await expect(next).toBeFocused();

    // ★★M48-02 追補(開発者の手動確認): 移ったら画面を先頭へ戻し、移った先のタブの
    //   一番上の項目へフォーカスする。⇒ 下の方までスクロールした状態から押して確かめる。
    const focusIsInActivePanel = () =>
      page.evaluate(() => {
        const tab = document.querySelector('[role="tablist"][aria-label="コンボ入力の切り替え"] [aria-selected="true"]');
        const panel = tab && document.getElementById(tab.getAttribute("aria-controls") ?? "");
        return !!panel && panel.contains(document.activeElement) && document.activeElement !== document.body;
      });
    const nextLabel = ((await next.textContent()) ?? "").replace(/^2次: /, "");
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await page.keyboard.press("2");
    await expect(selected()).toHaveText(nextLabel);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect.poll(focusIsInActivePanel).toBe(true);

    // ★群へ戻って「3」でレシピへ。レシピでも一番上の項目へフォーカスが行く。
    await next.focus();
    await page.keyboard.press("3");
    await expect(selected()).toHaveText("レシピ");
    await expect.poll(focusIsInActivePanel).toBe(true);

    // ★群にフォーカスがあるときは青い帯が出る(他の欄と同じ focus-within:bg-info-subtle)。
    await page.getByTestId("combo-editor-tab-nav-prev").focus();
    const bg = await page
      .getByTestId("combo-editor-tab-nav")
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(bg).not.toBe("rgba(0, 0, 0, 0)");
    await page.keyboard.press("1");
    await expect(selected()).not.toHaveText("レシピ");
  });

  // ★★M48-02 追補②(開発者の依頼): 最後の欄から ↓ ／ Enter で群へ進み、群の ↑ で戻る。
  //   ★基本情報のメモ欄は対応しない(開発者の裁定＝↓ はメモの入力に使うことがある)。
  test("最後の欄から Enter ／ ↓ で群へ進み、↑ で戻る。メモ欄からは進まない", async ({ page }) => {
    await gotoNewComboFor(page, "ryu");
    const nav = page.getByTestId("combo-editor-tab-nav");

    // ★メモ欄: ↓ ／ Enter とも群へ進まない(Enter は改行)。
    const memo = page.getByPlaceholder("このコンボに関するメモ(任意)");
    await memo.fill("1行目");
    await memo.press("Enter");
    await memo.press("ArrowDown");
    await expect(memo).toBeFocused();
    await expect(memo).toHaveValue("1行目\n");

    // ★リンク・メディアの最後の欄(画像パス)から Enter で群へ。
    await page.getByTestId("combo-editor-tab-links").click();
    const imagePath = page.getByTestId("combo-editor-image-path");
    await imagePath.focus();
    await imagePath.press("Enter");
    // 末尾のタブなので受け手は「3 レシピ」(次が押せないため)。
    await expect(page.getByTestId("combo-editor-go-to-recipe")).toBeFocused();
    const bg = await nav.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(bg, "群に青い帯が出ていない").not.toBe("rgba(0, 0, 0, 0)");

    // ★↑ で最後の欄へ戻り、↓ でもう一度群へ。
    await page.keyboard.press("ArrowUp");
    await expect(imagePath).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByTestId("combo-editor-go-to-recipe")).toBeFocused();
  });
});
