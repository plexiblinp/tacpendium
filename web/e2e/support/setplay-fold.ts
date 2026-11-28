import { expect, type Page } from "@playwright/test";

// M58-01 §4.3: コンボ詳細の自動提案には開閉の口がある。★2026-11-17(開発者の要望)から開いて始まる
//   (それまでは閉じて始まっていた)。⇒ 本関数は「閉じていれば開く」ので、どちらの既定でも通る。
// ⇒ 提案を使う spec は、詳細を開く(goto ・reload)たびに本関数を通す(既定を戻しても spec を直さずに済む)。
// ★開いた後の中身 ・動きは変えていない(SetplaySuggestionSection は不変)。
// ★testid の正本は web/src/features/combo/components/SetplaySuggestionFold.tsx。
export async function openSetplaySuggestion(page: Page): Promise<void> {
  const toggle = page.getByTestId("setplay-section-toggle");
  await expect(toggle).toBeVisible();
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByTestId("setplay-section")).toBeVisible();
}
