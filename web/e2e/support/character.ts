import { expect, type APIRequestContext, type Page } from "@playwright/test";

// M24-09c 追補 段 2: 画面が出す既定キャラを仮定せず、spec が自分で明示的に選ぶための共通ヘルパ。
//
// ★★なぜ要るのか————————————————————————————————————————————
// 新規登録・一覧の初期キャラは解決順で決まる(web/src/features/combo/defaultCharacter.ts):
//   段 1 URL(?character=) → 段 2 sessionStorage → 段 3b config の defaults.characterId → 段 4 定数
// E2E は test ごとに新規ブラウザコンテキストを使うため段 1・段 2 が空になり、
// **素の goto では段 3b(設定ファイル)が単独で既定キャラを決める**。
// ⇒ 「初期表示は ryu である」と仮定した spec は、設定を変えた環境でだけ落ちる。
//
// ★これは 2 度起きている:
//   - 2026-08-13 開発者機(character_id = 5)。m20-04-preset-management.spec.ts:52-66 が
//     再発防止のヘルパと注記を置いたが、その 1 ファイルに閉じたまま横へ広がらなかった。
//   - 2026-08-26 開発者機(既定キャラ juri)。53 spec 中 15 本・180 テスト中 35 件が落ちた。
//
// ★M24-09c 追補 段 1 で E2E は専用 config を読むようになり、段 3b は空になった。
//   本ヘルパはそのうえで「暗黙の既定に依存しない」ことを構造で担保する(段 2)。
//   ⇒ 段 1 だけだと、専用 config に誰かが [defaults] を書いた瞬間に脆さが戻る。
//
// ★本ファイルは spec ではない(playwright の既定 testMatch は *.spec.ts / *.test.ts のみ)。

interface Character {
  id: number;
  code: string;
  nameJa: string;
}

/** charactersOf は seed のキャラクター一覧を取り、code ごとに行を引く(`GET /api/games/1/characters` を 1 回だけ送る)。 */
async function charactersOf(request: APIRequestContext, codes: string[]): Promise<Character[]> {
  const res = await request.get("/api/games/1/characters");
  expect(res.ok(), await res.text()).toBeTruthy();
  const chars = (await res.json()).items as Character[];
  return codes.map((code) => {
    const c = chars.find((x) => x.code === code);
    expect(c, `character ${code} not seeded`).toBeTruthy();
    return c!;
  });
}

/** characterOf は seed のキャラクター code から行を引く。★id を直書きしないこと。 */
export async function characterOf(request: APIRequestContext, code: string): Promise<Character> {
  return (await charactersOf(request, [code]))[0];
}

/** characterIdOf は code から id だけを引く。 */
export async function characterIdOf(request: APIRequestContext, code: string): Promise<number> {
  return (await characterOf(request, code)).id;
}

/**
 * characterIdsOf は複数の code の id を、渡した順に引く。
 *
 * ★改善レーン 束 15(followup `e2e-spec-local-ryu-lookup`)で足した。spec の中で一覧を 1 回取って
 *   ryu ・ken 等を引いていた箇所を、**要求を 1 本のまま**置き換えるため(`characterIdOf` を 2 回呼ぶと 2 本になる)。
 *   エラー文は `characterOf` と同じ。
 */
export async function characterIdsOf(
  request: APIRequestContext,
  ...codes: string[]
): Promise<number[]> {
  return (await charactersOf(request, codes)).map((c) => c.id);
}

/**
 * ryuCharacterId は seed の ryu の id を引く(下ごしらえの既定のキャラ)。
 *
 * ★改善レーン 束 14(followup `e2e-seed-ryu-helpers-three`)で 1 つにした。それまでは
 *   `setup-link.ts` の `ryuCharacterId` ・`combo-api.ts` の `seedRyuCharacterId` ・本ファイルの
 *   `characterIdOf(request, "ryu")` の 3 つに分かれていた(エラー文の違いを保つための分割)。
 *   ⇒ 送る要求(`GET /api/games/1/characters` の 1 本)は同じまま、エラー文は `characterOf` の文へ揃えた
 *   (設計卓の決定 `D-1410`＝テストの中の文で利用者に見えない)。
 */
export async function ryuCharacterId(page: Page): Promise<number> {
  return characterIdOf(page.request, "ryu");
}

/**
 * gotoNewComboFor は「このキャラで新規登録画面を開く」。
 *
 * ★解決順の段 1(URL)を使うので、設定ファイルの既定キャラに依らない。
 * ★★画面が出来たことの待ちは従来どおり「キャラ名が見えること」で取る。ただし待つ相手は
 *   ハードコードの "リュウ" ではなく、いま要求したキャラの名前である。
 *   ⇒ 待ちの意味は変えずに、既定キャラへの依存だけを外す。
 */
export async function gotoNewComboFor(page: Page, code: string): Promise<number> {
  const c = await characterOf(page.request, code);
  await page.goto(`/combos/new?character=${c.id}`);
  await expect(page.getByText(c.nameJa).first()).toBeVisible();
  return c.id;
}

/**
 * gotoComboListFor は「このキャラの一覧を開く」。
 * ★一覧も既定キャラで絞られるため、作ったデータを掴む spec は同じ id で開く必要がある。
 */
export async function gotoComboListFor(page: Page, code: string): Promise<number> {
  const id = await characterIdOf(page.request, code);
  await page.goto(`/combos?character_id=${id}`);
  return id;
}
