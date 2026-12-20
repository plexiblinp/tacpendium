import { expect, type APIRequestContext, type Page } from "@playwright/test";

import { minimalDraftSteps } from "./draft-combo";

// コンボ作成まわりの API の下ごしらえ（改善レーン 束 11・followup `ryu-character-id-other-specs`）。
//
// ★各 spec に同じ本体の写しが在ったものだけを寄せた（本体を空白を畳んだハッシュで組に分け、
//   同一のものだけ。本体 ・エラー文 ・expect は写しのまま＝振る舞いは変えていない）。
//   本体が 1 本しか無い createCombo（9 本）は寄せていない（理由は束 11 の完了報告 §6）。
// ★`setup-link.ts` の `createCombo` とは別物である（引数 ・送る項目が違う）。取り違えないよう名前を変えてある。
// ★seed の ryu を引くヘルパは `character.ts` の `ryuCharacterId` 1 つにした（束 14）。
// ★spec ではないので *.spec.ts / *.test.ts 以外の名前にしてある。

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

/**
 * 作ったコンボを後片付けする＝ゴミ箱へ送ったうえで完全に削除する（m23-05 の afterEach の形）。
 *
 * ★改善レーン 束 14（followup `e2e-m18-03b-uniqueness-key-mismatch` の洗い出し）。画面から本登録する spec は
 *   一意の値を memo にしか入れられず（画面の操作を変えずにレシピへ差を足せない）、判定キー（`VAL-C02`）が
 *   既定の状況で重なる。⇒ テストが途中で落ちても残骸を残さないよう、afterEach から本関数を呼ぶ。
 * ★ゴミ箱に残すと次の同じ登録で `VAL-C14`（警告）の案内が出て画面の流れが変わるため、完全に削除まで行う。
 * ★既に消えた id（テスト本体が後始末を済ませた等＝論理削除の 404）は黙って飛ばす。積み先 `ids` は空にして返す。
 * ★後片付けの失敗でテストを落とさない（本来の失敗を上書きしない）。ただし完全削除が 2xx でない
 *   ときは警告を出す（残骸が残ったことを黙らせない。束 14 レビュー 低-4）。
 */
export async function purgeCombos(request: APIRequestContext, ids: number[]): Promise<void> {
  for (const id of [...ids].reverse()) {
    await request.delete(`/api/combos/${id}`).catch(() => undefined);
  }
  for (const id of ids) {
    const res = await request.delete(`/api/combos/${id}/permanent`).catch(() => undefined);
    if (!res?.ok()) {
      console.warn(`purgeCombos: コンボ ${id} を完全に削除できなかった(${res ? res.status() : "通信の失敗"})`);
    }
  }
  ids.length = 0;
}
