# 20261118-improvement-lane-bundle-10 レビュー報告書

> 独立したレビュー（エージェント `tacpendium-reviewer`。読み取りだけ・メイン会話の文脈を持たない新しい文脈）の返答を、呼び手が逐語で保存した。対象＝`git diff bb1ccd2..bc6fbf9`。取り込みの結果は完了報告 §9。

対象: `/home/user/combomgr` ブランチ `claude/modest-goodall-yugt1f`、`git diff bb1ccd2..HEAD`（3 コミット＝628d3fa ・5b9d2c8 ・bc6fbf9）。19 ファイル、+489 / -266。

## 総評

条件付きで合格です。直してから取り込むことを勧めます。

- **#2（セットプレイの E2E のヘルパ）**: 振る舞いは変わっていません。移した定義は 9 spec で 24 個、元の数（2+2+3+3+2+4+2+4+2）と一致しました。消し漏れも、他の関数やコメントの巻き込みもありません。送る JSON の中身、エラー文、`expect`、待ちはすべて元と同じです。違いは JSON のキーの順だけで、意味は変わりません。
  - ただし、既存の `web/e2e/support/setup-link.ts` が、同じシグネチャ・同じ本体・同じエラー文の `ryuCharacterId` と `createCombo` を既に export しています。共通化の束で、同じ中身の 2 つ目の置き場が増えた形です（中-1）。
- **#1（表の幅の検査を段 (i) へ）**: 検査の作りは筋が良いです。spec の側の目印、起点から import をたどる計算、床（floor）、[R][F][U][M][C] の 5 種、陰性 6 ・陽性 6 の self-test がそろっています。ただし黙って外れる経路が 2 つ残っています。
  - 目印の綴りの揺れを拾えません（中-2）。
  - E-957 の起因そのもの（操作の列の文言＝ロケールの JSON）と、レシピの表示に効く `.ts` が監視の外にあります（中-3）。
- **文書**: `rules-work-map.md` §3.2 の「中身は …」が、新しいレシピに追従していません（中-4）。
- **m48-07 を外した判断**: 妥当です。本文に幅の実測がありません（`scrollWidth` ・`boundingBox` ・`pageOverflowsHorizontally` のどれも無い）。冒頭のコメントにも「(a) 確定反撃の画面の幅は m44-05 が数える」とあります。投入プロンプトの名指しと食い違うので、完了報告にその旨を書く必要があります（計画にもそう書かれています）。

## 設計準拠性レビュー結果

| 項目 | 判定 | 根拠 |
|---|---|---|
| #1-1 部品が変わったら幅の spec が段 (i) の一覧に出る | ○ | `ComboTableRow.tsx` ・`constants/combo-list.ts` ・`src/…` 形式のどれでも 4 本と `make e2e-only P="…"` 行が出ることを実測しました。ロケールと `.ts` の穴は中-3 |
| #1-2 対応表を名前でなく正本から引き、改名で黙って外れたら落ちる | ○ | 目印は spec と一緒に動きます。部品の改名は [R]、目印の消失は [F] で落ちます。self-test の N1（目印を外す）・N2/N3（部品を消す）が陰性を捕まえています。綴りの揺れは中-2 |
| #1-3 rules-work-map に 1 行・rules-machine-checks に行 | ○ | §2.1 の表と §3.3 に追加、machine-checks に行を追加。版は 1.4.0 / 1.13.0。§3.2 の追従漏れは中-4 |
| #2-1 1 か所へ移し、振る舞いを変えない | ○ | 振る舞いは不変（下の個別確認）。置き場の重複は中-1 |
| #2-2 複製の全数を数えて一致させる | ◎ | `git grep` で bb1ccd2 を数えて 24 本、HEAD でセットプレイの 9 spec から 0 本 |
| 触ってよい範囲（`web/src` ・`internal/` 等に 0 行） | ◎ | diff stat で確認 |
| 新規ファイルに deletions が無い（E-225） | ◎ | `setplay-api.ts` ・`e2e-specs-for-files.sh` ・`check-e2e-watch.sh` はどれも挿入だけ |
| Makefile の終了コードと F の扱い | ◎ | `rc=0; (…vitest…) \|\| rc=$$?; …; exit $$rc` で vitest の終了コードだけを返します。スクリプトの失敗は `\|\| echo …` で吸収しています。F の先頭の `web/` はスクリプト側の `normalize_input` が吸収します |
| 段 (ii) の記録（コマンドごとの EXIT と失敗件数） | 不明 | 完了報告（`docs/progress/20261118-improvement-lane-bundle-10-completion-report.md`）と progress-log の索引行が、まだ diff にありません。段 (ii)（`make e2e` 全数）・置き換えた spec の `make e2e-only`・破壊確認の EXIT は確かめていません |

### #2 の個別確認（元は `git show bb1ccd2:web/e2e/<spec>`）

- **m19-01 / m19-02 / m19-03**: `createCombo(page,cid,ka:number|null,memo)` の本体は、新しいヘルパと 1 文字単位で同じです。
- **m47-03 / m47-04 / m47-05 / m54-01 / m54-02**: 元は `ka: number`（必須）で、`knockdownAdvantage` を常に送っていました。新しいヘルパは `ka != null` のときだけ送りますが、呼び出し側は全部 `number` なので、送る中身は同じです。
- **m19-07**: 元は `(page,cid,memo)` で KA 40 を固定していました。3 か所の呼び出しを `(page,cid,40,memo)` に置き換えています。漏れは無く、`typecheck:e2e` も通りました。
- **`ryuCharacterId` ・`moveIdByCode` ・`savedStepMoveIds` ・`starterMoveId`**: 本体とエラー文は元と同じです。
- **import**: `minimalDraftSteps` の import はすべて消えています。残した `type Page` ・`type APIRequestContext` は、すべて本文でまだ使われています。e2e の tsconfig は `noUnusedLocals: false` なので grep で数えました。

## 設計準拠性以外の指摘事項

### 中-1 同じ中身のヘルパの置き場が 2 つになった
- **場所**: `web/e2e/support/setplay-api.ts`、`web/e2e/support/setup-link.ts`（13〜41 行）
- **根拠**: `setup-link.ts` の `ryuCharacterId` と `createCombo(page, characterId, ka: number|null, memo)` は、シグネチャ・本体・エラー文（`seed に ryu が見つからない(配布クリーン前提崩れ)`・`combo 作成失敗: …`）が新しいファイルと同じです。こちらは既に 9 spec（m24-05 ・m56-02〜06 ほか）が import しています。計画でもこのファイルに触れていません。新しいファイルの冒頭のコメントは「m12-06 ・m23-0x は本体が違う」と書きますが、同じ本体の `setup-link.ts` には触れていません。このままだと、片方だけ直されて分かれていく下地になります。
- **提案**: `setplay-api.ts` で `export { ryuCharacterId, createCombo } from "./setup-link";` として再 export する（または各 spec が `setup-link` から引く）。振る舞いは変わりません。直さないなら、冒頭のコメントに「`setup-link.ts` にも同じものがある。どちらに寄せるかは別の手番」と書き、followup の原稿に入れてください。

### 中-2 目印の綴りが揺れると、黙って目印なしの扱いになる
- **場所**: `scripts/e2e-specs-for-files.sh` 86 行の `MARK`
- **根拠**: メモリ上で正規表現だけを試しました。次の 5 形はどれも 0 件で、[U] にもなりません。
  - `// @e2e-watch: combo-table-width 表の幅`（後ろに語が続く）
  - `// @e2e-watch combo-table-width`（コロンが無い）
  - `/* @e2e-watch: … */`
  - ` * @e2e-watch: …`（JSDoc 内）
  - 行末が CRLF のもの

  [U] が捕まえるのは、厳密な形で書いたうえでグループ名を誤ったときだけです。新しい幅の spec にこういう揺れた目印を付けても、床は下がらないので [F] は鳴りません。[C] も `locator("table")` ＋ `scrollWidth` の形を持たない限り鳴りません（m24-03 型の `pageOverflowsHorizontally` だけの spec は対象外）。結果として、付けたつもりで外れます。
- **提案**: `@e2e-watch` を含むのに `MARK` にも `EXEMPT` にも当たらない行を [U]（または新しい [S]）で赤にし、self-test に陰性を 1 本足す。

### 中-3 E-957 の起因の型（列の文言）と、レシピの表示に効く `.ts` が監視の外にある
- **場所**: `GROUPS["combo-table-width"]` の `extra` と、`.tsx` に絞る方針（同スクリプト 15〜17 行）
- **根拠**:
  - E-957（`docs/handover/retrospective-log.md` 2901 行）の文面は「操作の列は折り返さないため文言 1 つで列が広がる」です。ところが `web/src/locales/*.json` だけを変えた場合、該当は 0 本でした（実測）。
  - レシピの見せ方の純粋関数 `web/src/features/combo/recipeDisplay.ts`（M24-03 の幅に直結）と `features/combo/utils.ts`（`formatMemo` ・`labelFor`）は、`ComboTableRow` から届く `.ts` です。それでも `.tsx` 限定の方針で外れており、0 本になりました（実測）。
  - スクリプト冒頭の「限界」には ComboEditor とページしか書かれておらず、この 2 種が外れていることは読み手から見えません。
- **提案**: 少なくとも冒頭の「限界」と `rules-work-map.md` §3.3 の行に、「ロケールの文言だけの変更と、レシピの見せ方の `.ts` は出ない」と書いてください。あわせて `recipeDisplay.ts` を `extra` に足すかを判断し、ロケールは followup の原稿に入れてください。

### 中-4 `rules-work-map.md` §3.2 の「中身は …」が古いまま
- **場所**: `docs/process/rules-work-map.md` 135 行あたり（§3.2 の 2 つ目の箇条）
- **根拠**: 「中身は `cd web && pnpm exec vitest related --run --passWithNoTests=false $(patsubst web/%,%,$(F))`」と書いたままです。Makefile のレシピは、vitest の後に `e2e-specs-for-files.sh` を呼ぶ形に変わりました。§2.1 の新しい行には書いてありますが、§3.2 は vitest しか走らないと読めます。人が読むほかに見つける経路の無い型です。コード上のコメントではないので、較正の「高」ではなく中に置きました。
- **提案**: §3.2 に「vitest の後に `scripts/e2e-specs-for-files.sh $(F)` を呼び、該当があれば `make e2e-only` 行を出す。終了コードは vitest のもの」と 1 行足す。

### 低-1 「再 export の先の * は追わない」が実装と食い違う
- **場所**: 同スクリプト 35 行
- **根拠**: `IMPORT` の正規表現は `export * from "./c"` も `export { D } from` も `export type { E } from` も拾います（メモリ上で確認）。限界の書き方が実装より狭く、読み手を誤らせます。
- **提案**: 「動的 import（`import("…")`）・`require` は追わない」へ直す。

### 低-2 `IMPORT` の `[^;]*?` が後ろの本物の import を飲み込みうる
- **根拠**: `export default function G() { const s = " from "; }` の後にある `import H from "./h"` が捕まらず、文字列が誤って 1 件になりました（メモリ上で確認）。今の監視ファイルはどれも import が先頭にまとまっていて、`--list` の 12 本は手で数えた import の木と一致したので、実害はありません。ただし落ち方が黙って起きる型です。
- **提案**: 行頭アンカー（`^\s*(?:import|export)\b`、re.M）を付ける。

### 低-3 同じ spec に目印が 2 行あると、床の本数を 2 と数える
- **場所**: `analyze` の `members[g].append(name)`（162 行）
- **根拠**: 1 本を消しても、別の spec に目印を 2 行書けば [F] が鳴りません。
- **提案**: `members` を set にするか、重複の目印を赤にする。

### 低-4 古い exempt を見ない
- **根拠**: `@e2e-watch-exempt` が付いているのに、候補の形を持たない spec や表に無いグループ名の exempt は黙って通ります。
- **提案**: 情報行で件数を出す程度でよいです。

### 低-5 `setplay-api.ts` 冒頭の「その写しをそのまま移した」は厳密には違う
- **根拠**: m47 / m54 系の `createCombo` は本体の書き方が違いました（data をその場で書く、KA は必須）。それを m19 系の形に統一しています。送る中身は同じです。
- **提案**: 「本体は m19-01 の形に統一した。m47 / m54 系は KA を常に渡すので送る中身は同じ」と書く。

## 推奨修正（優先度別）

- **高**: なし。撤回済み・失効した記述がコード上に残る型は、見つかりませんでした。
- **中**: 中-1（`setup-link.ts` との重複）／ 中-2（揺れた目印を赤に ＋ 陰性 1 本）／ 中-3（ロケールと `recipeDisplay.ts` ほかの穴を限界に明記し `extra` を判断）／ 中-4（`rules-work-map.md` §3.2）
- **低**: 低-1 〜 低-5（上記）

## 良かった点

- 対応表を「spec の側の目印 ＋ 起点から計算する監視ファイル」に分けたので、spec の改名・部品の追加では手を入れる場所がありません。
- self-test が陽性・陰性の両方を持っています。`check-artifact-integrity.sh` の合格の印にも合わせました（bc6fbf9）。
- 検査の本体を 1 か所に置き、`check-e2e-watch.sh` は `exec` で委ねるだけです（E-76）。
- Makefile は vitest の終了コードを保ち、引けなかったときは標準エラーに案内を出します。
- #2 は全数を数えて一致させました。m19-07 の KA 固定も、呼び出し側で明示する形に正しく畳んでいます。
- m48-07 を外した理由を、本文の実測で裏付けています。

## 制約事項

- 本レビューはコード上で判定できる範囲だけが対象です。実際の動作確認・パフォーマンス・実機テストは別に実施が必要です。
- 指示どおり `make e2e` ・`make e2e-only` ・playwright は回していません。#2 の振る舞いが同じという判定は、コードの読み比べと型検査だけによるものです。
- 完了報告・progress-log の索引行はまだ diff に無いため、段 (ii) の記録（EXIT と失敗件数）は確かめていません。不明として扱います。
- 自分で回したもの: `check-e2e-watch.sh` EXIT=0（135 本 ・目印 4 ・床 4 ・監視 12 ・違反なし）／ 同 `--self-test` EXIT=0（陽性 6 ・陰性 6）／ `e2e-specs-for-files.sh --list` EXIT=0（12 本）／ `… src/features/combo/components/ComboTableRow.tsx` EXIT=0（4 本）／ `… ./web/src/constants/combo-list.ts` EXIT=0（4 本）／ `… ComboEditor.tsx locales/ja.json recipeDisplay.ts` EXIT=0（0 本。中-3 の根拠）／ `check-artifact-integrity.sh` EXIT=0 ／ `scripts/check-*.sh` 全数 28 本 EXIT=0 ／ `cd web && pnpm typecheck:e2e` EXIT=0 ／ レビュー後の `git status --porcelain` は空。
