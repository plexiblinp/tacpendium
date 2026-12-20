import { expect, type APIRequestContext, type Page } from "@playwright/test";

// セットプレイの E2E が共有する API ヘルパ(改善レーン 束 10 #2・followup `setplay-e2e-helpers-duplicated`)。
//
// ★以前は各 spec が同じ本体を複製して持っていた(m19-01/02/03/07 ・m47-03/04/05 ・m54-01/02 の 9 本・定義 24 個)。
//   エラー文 ・expect ・送る中身を変えていない。⇒ 値を変えると 9 本すべてに効く。変えるときは 9 本を回すこと。
// ★createCombo は ./setup-link.ts(M24-05 からある)と本体が同じだったので、そちらを再 export する
//   (置き場を 2 つにしない。束 10 レビュー 中-1)。createCombo は m19-01 の形(ka が null なら
//   knockdownAdvantage を送らない)。m47 / m54 系の写しは ka を常に送る形だったが、呼び出しは全部数値なので
//   送る中身は同じ。m19-07 の写しは KA 40 を固定していた ⇒ 呼び出し側で 40 を渡す。
// ★seed の ryu を引く ryuCharacterId は ./character.ts の 1 つにした(束 14 ・followup `e2e-seed-ryu-helpers-three`)。
//   以前はここから ./setup-link.ts の写しを再 export していた。キャラを code から引く汎用の道具も同じ ./character.ts。
//
// ★本ファイルは spec ではない(playwright の既定 testMatch は *.spec.ts / *.test.ts のみ)。

export { createCombo } from "./setup-link";

/** moveIdByCode はキャラの技を code から引く。見つからなければ例外。 */
export async function moveIdByCode(page: Page, characterId: number, code: string): Promise<number> {
  const res = await page.request.get(`/api/moves?character_id=${characterId}`);
  expect(res.ok()).toBeTruthy();
  const moves = (await res.json()).items as Array<{ id: number; code: string }>;
  const m = moves.find((x) => x.code === code);
  if (!m) throw new Error(`seed に ${code} が見つからない`);
  return m.id;
}

/** starterMoveId は立ち弱P(無ければ先頭の技)の id を引く。 */
export async function starterMoveId(request: APIRequestContext, characterId: number): Promise<number> {
  const res = await request.get(`/api/moves?character_id=${characterId}`);
  expect(res.ok()).toBeTruthy();
  const moves = (await res.json()).items as Array<{ id: number; code: string }>;
  const m = moves.find((x) => x.code === "standing_light_punch") ?? moves[0];
  return m.id;
}

/** savedStepMoveIds はコンボに 1 件だけあるセットプレイの技の id を、ステップの順に返す。 */
export async function savedStepMoveIds(page: Page, comboId: number): Promise<number[]> {
  const comboRes = await page.request.get(`/api/combos/${comboId}`);
  const setups = ((await comboRes.json()).setups ?? []) as Array<{ id: number }>;
  expect(setups.length).toBe(1);
  const setupRes = await page.request.get(`/api/setups/${setups[0].id}`);
  expect(setupRes.ok()).toBeTruthy();
  const steps = (await setupRes.json()).steps as Array<{ stepOrder: number; moveId: number }>;
  return [...steps].sort((a, b) => a.stepOrder - b.stepOrder).map((s) => s.moveId);
}
