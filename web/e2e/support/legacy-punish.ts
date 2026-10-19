import { expect, type APIRequestContext } from "@playwright/test";

// M43-10: 「既存の通常版の採用」を E2E から作るためのヘルパ。
//
// ★★POST /api/combo-punishes はパニッシュカウンター版(punish_counter /
//   just_parry_punish_counter)のコンボしか採用しなくなった(VAL-C17)。一方で M43-10 より前に
//   作られた通常版 ・カウンターヒット等の採用の行は DB に残り、マイリストの第 3 セクション
//   (区分を判定できない反撃・変換の入力キュー)として今も扱う。
//   ⇒ その状態はバックエンド(debug ビルド)の POST /api/debug/combo-punishes/legacy で作る
//   (hit_type を見ずに 1 行入れる。本番ビルドには存在しない)。
// ★本ファイルは spec ではない。

/** 既存の(区分を判定できない)採用の行を 1 行入れる。204 でなければ失敗にする。 */
export async function seedLegacyPunish(
  request: APIRequestContext,
  data: { comboId: number; opponentMoveId: number; note?: string },
): Promise<void> {
  const res = await request.post("/api/debug/combo-punishes/legacy", { data });
  expect(res.status(), `既存の採用の準備に失敗: ${await res.text()}`).toBe(204);
}
