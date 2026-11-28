import { expect, type APIRequestContext, type Page } from "@playwright/test";

import { minimalDraftSteps } from "./draft-combo";

// コンボ作成まわりの API の下ごしらえ（改善レーン 束 11・followup `ryu-character-id-other-specs`）。
//
// ★各 spec に同じ本体の写しが在ったものだけを寄せた（本体を空白を畳んだハッシュで組に分け、
//   同一のものだけ。本体 ・エラー文 ・expect は写しのまま＝振る舞いは変えていない）。
//   本体が 1 本しか無い createCombo（9 本）は寄せていない（理由は束 11 の完了報告 §6）。
// ★`setup-link.ts` の `ryuCharacterId` ・`createCombo` とは別物である（エラー文 ・引数 ・送る項目が違う）。
//   取り違えないよう名前を変えてある。
// ★spec ではないので *.spec.ts / *.test.ts 以外の名前にしてある。

/**
 * seed の ryu の character_id を引く（m12-06 ・m23-01〜07 ・m23-09 の写し）。
 * `setup-link.ts` の `ryuCharacterId` とはエラー文だけが違う。
 */
export async function seedRyuCharacterId(page: Page): Promise<number> {
  const res = await page.request.get("/api/games/1/characters");
  expect(res.ok()).toBeTruthy();
  const chars = (await res.json()).items as Array<{ id: number; code: string }>;
  const ryu = chars.find((c) => c.code === "ryu");
  if (!ryu) throw new Error("seed に ryu が見つからない(配布クリーン状態の前提崩れ)");
  return ryu.id;
}

/**
 * 画面中央の仮登録コンボを 1 本作り、作った id を `created` へ積む（m23-02/03/04/06/07 の写し）。
 * ★写しは spec の `createdComboIDs`（afterEach の後片付けが読む）へ直に積んでいた。⇒ 積み先を引数で受ける。
 */
export async function createMidScreenDraftCombo(
  page: Page,
  characterId: number,
  memo: string,
  created: number[],
): Promise<number> {
  const res = await page.request.post("/api/combos", {
    // ★M24-13: 仮登録でもレシピのステップ 1 本以上が要る(VAL-C09)。
    data: {
      characterId,
      isDraft: true,
      position: "mid_screen",
      memo,
      steps: minimalDraftSteps(),
    },
  });
  expect(res.ok(), `コンボ作成失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
  const id = (await res.json()).id as number;
  created.push(id);
  return id;
}

/** 渡した body のままコンボを 1 本作る（m27-03 ・m31-03 の写し）。 */
export async function postCombo(
  request: APIRequestContext,
  data: Record<string, unknown>,
): Promise<number> {
  const res = await request.post("/api/combos", { data });
  expect(res.ok(), `コンボ作成に失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
  return ((await res.json()) as { id: number }).id;
}
