# 改善レーン 束 14 レビュー報告書

> 独立したレビュー 1 回（`tacpendium-reviewer`。メイン会話の文脈を持たない新しい文脈で、コード ・文書を変更せずに指摘だけを返した）。本文は返ってきた報告をそのまま写した。取り込みの判断は末尾の「取り込み」の節（呼び手が書いた）。

対象: `claude/youthful-darwin-abn8ur` の `git diff 2cd1a80..2eb470b`（16a0b52 ・7c3f6aa ・2eb470b）。
レビュー中に HEAD が `ef221db`（完了報告の下書きと progress-log の索引。呼び手のコミット）へ進んだ。コードの差分は 2eb470b と同じで、`ef221db` で増えたのは `docs/progress/` の 2 ファイルだけである。

## 総評

4 項目とも、指示の範囲（prod 不変 ・expect 不変 ・判定と終了コード不変）を守って入っている。

- `git diff --stat 2cd1a80..HEAD -- internal/ migrations/ .github/ .claude/settings.json .claude/hooks/ go.mod go.sum web/package.json` は 0 行だった。`web/src` で変わったのはテスト 2 本と足場 1 本（新規ファイル、deletions 0）だけ。
- 新規追加のファイル（`SettingsSectionNetwork.fixture.tsx`）に deletions は付いていない（E-225 該当なし）。
- #3 の自己検査は自分で回して 21 passed ／ 0 failed。

ただ、**一意化の理由を書いたコメントのうち、今回の直しと食い違ったまま残っているものがある**（高-1）。もう一つ、画面から本登録する spec の後片付けには、**保存は済んだのに id を積む前に落ちる経路**が残る。この束が塞ぎたかった「retry が VAL-C02 で落ちる」が、この経路では起きる（中-1）。完了報告は下書きの段階で、§6.2 に `EXIT=` が無い（中-2）。

## 設計準拠性レビュー結果（項目別に ◎/○/△/×）

| 項目 | 評価 | 根拠 |
|---|---|---|
| #1 一意の値を判定キーへ（API の 5 か所） | ◎ | `modifiers.notes` は `recipehash.canonicalModifiersJSON` を通って `recipe_hash` の材料に入る（`internal/recipehash/recipehash.go:111,122`）。字数の上限 `VAL-C25`（2000 字）の内側にある。materialize は `CalcRecipeHash(base.Steps)` で基底のステップを写す（`internal/service/combo/materialize.go:113`）ので、m18-03b B の「2 回目は既存を返す」は保たれる。notes の文字列を拾う text locator も無い（m18-03b ・m28-02c を grep で確認） |
| #1 画面から本登録（4 か所） | ○ | キーへ入れずに `purgeCombos` で後片付けする形にした。指示の字面（キーへ入れる）からは外れるが、Plan で承認済みで、理由（画面の操作を変えるとテストの意図が変わる）も書いてある。後片付けに穴が残る＝中-1 |
| #1 洗い出しの網羅 | ○ | 自分でも `isDraft: false` の作り手を全部引いた（m27-03 ・m31-03 ・m44-02 ・m56-03 ・interference-probe）。どれも afterAll ／ afterEach ／ finally で論理削除しており、論理削除した行は VAL-C02 の母集団から外れる（`06-validation.md:149`）。報告の「安全」の判定と一致する。VAL-S04 は親コンボ単位で判定するので 0 件という結論も妥当。画面から保存する spec 47 本のうち抜き取りで見たもの（combo-crud ・combo-custom-states ・m17-01 ・m14-03b ・m37-01）は仮登録で、判定の外だった |
| #2 ryu のヘルパを 1 つに | ◎ | `characterOf` が送る要求は同じ `GET /api/games/1/characters` の 1 本。旧ヘルパを参照する箇所の残り（コード ・`.claude/commands` ・`docs/process`）は 0 件。setup-link から character への import に循環は無い |
| #3 失敗の書き分け | ○ | 文を変えたのは `run_govuln` の失敗の分岐の中だけで、どちらの分岐も `cannot_run` を通る（判定 ・exit は不変）。`set -e` は使っていない（スクリプト冒頭）。`grep -qE` は `if` の条件の中にあり、`grep -m3 … \| sed` は一致を確かめた後でしか走らない。`${err}` は `mktemp` で必ず在る。自己検査で偽の `go` を PATH の先頭に置くケース 9d も、`FIXTURE_PNPM` が入っているので `go mod verify` は SKIP になり、他の段を汚さない（`:326`）。版ずれの形で拾えないものがある＝低-1 |
| #4 足場の切り出し | ◎ | `vi.mock` は各テストファイルに残してあり、巻き上げで足場の import（`./useUpdateConfig` ・`@/features/auth/useAuthStatus`）もモックを受け取る。同じモジュール ID に解決されることも確かめた。`makeConfig` の値は 2 本とも旧と同値。差し替えは `beforeEach` で毎回 `mockReturnValue` するので、Vitest 4 で実装が次のテストへ持ち越される問題（web/CLAUDE.md §4）は起きない。`vite.config.ts:110` の include は `*.test.*` だけなので、足場はテストとして数えられない |
| 禁止の面に触れていない | ◎ | 上記の通り 0 行 |

## 設計準拠性以外の指摘事項

1. **（高）一意化の理由を述べるコメントが失効している**（下の 高-1）。
2. **（中）画面から本登録する spec で、id を積む位置が保存の確認より後にある**（中-1）。
3. **（中）完了報告の段 (ii) の書き方**（中-2）。
4. （**低**）版ずれの別の形 ・CI の経路での対処の文 ・日本語リテラル検査の除外の型 ・後片付けの失敗が見えないこと（低-1〜低-4）。

## 推奨修正（優先度別）

- 高:
  - **高-1 一意化の理由を述べるコメントが、直した後の実態と食い違っている**（テストも型検査も緑のまま通り、読む以外に見つける手段が無い型）。
    - `web/e2e/m28-02c-game-update.spec.ts:101` は「★3 本とも別の始動技にする(重複判定キーを test ごとに分ける)」のまま。実際には本登録を 6 本作り、(b) `:207` と「幅 390」`:397` は**同じ始動技 moves[1] ・同じ corner_self ・同じキー**である（完了報告 §2.1 自身がこう書いている）。この束で 2 本は `modifiers.notes`（`STAMP-b` ／ `-d`）で分けるようになったので、「始動技でキーを分ける」という説明は失効した。
    - `web/e2e/m18-03b-materialize.spec.ts:191-192` は「他テスト(draft)・seed と衝突しない一意な position を使う」のまま。`corner_opponent` は一意でなく、B は自身の retry で VAL-C02 に当たった（報告 §6.3 で再現している）。同じファイルの `:74-76` の「published + 一意な position を渡す」も同じ。`:77` に補正の 1 行を足してあるが、元の文が消えていないので、読み手は position だけで足りると読む。
    - **起きること**: 次に spec を足す人がこのコメントを信じて「始動技 ／ position を変えれば重複しない」と書き、同じ穴を作り直す（この束が閉じた followup と同じ型）。
    - **直し方**: `:101` を「始動技 ・位置 ・ヒット種別で分け、分け切れない組（(b) と幅 390）はステップの notes で分ける」へ書き換える。m18-03b の `:74-76` ・`:191-192` から「一意な position」を落とし、一意化はステップの notes が担うと書く。
- 中:
  - **中-1 画面から本登録する spec で、保存が成功しても id を積む前に落ちる経路が残る。**
    - 該当箇所: `web/e2e/m24-12-editor-rebuild.spec.ts:66` ・`:217`、`web/e2e/m44-03-editor-tabs.spec.ts:124`。どれも `completeNewComboSave` の戻り値を積んでいる。この関数（`web/e2e/support/new-combo.ts:32-36`）は POST の応答から id を読んだ後、`await expect(page).toHaveURL(/\/combos\?character_id=\d+/)` を通ってから id を返す。
    - **起きること**: 保存（201）は済んだのに一覧への遷移の確かめで落ちると（遅延 ・遷移の回帰）、id が積まれず afterEach の `purgeCombos` が空のまま回る。行は本登録のまま DB に残り、retry の同じ保存が VAL-C02 で止まる。本来の失敗（遷移）が「重複」に化けて読めなくなる。この束の目的そのものの経路である。
    - なお m24-04 `:114-125` は `waitForResponse` の直後に積んでいるので、この穴は無い。
    - **直し方**（expect は変えない）: spec の側で `page.waitForResponse` を自分で張って応答から id を先に積み、その後で `completeNewComboSave` に渡す。または `completeNewComboSave` に `onCreated?: (id) => void` を足し、URL を確かめる前に呼ぶ（既定は何もしないので、他の呼び手の振る舞いは変わらない）。
  - **中-2 完了報告（`docs/progress/20261129-improvement-lane-bundle-14-completion-report.md`）の段 (ii) に `EXIT=` が無く、全数の欄が未記入。**
    - §6.1 ・§6.2 は「緑（ok 73）」「緑 ／ 緑」（`pnpm lint` ・`pnpm typecheck:e2e`）の形で、コマンドごとの `EXIT=` と失敗件数が無い（`rules-work-map.md` §2.4 によれば「緑」だけのものは確かめていない扱いになる）。
    - §6.5（全数 E2E）・§7（diff --stat）・§9（レビュー）は「（記入）」のまま。
    - `tmp/stop-checks-result.md` の HEAD は `ef221db` で、今の HEAD と合っている。ただしこれは `make e2e` を含まない。
    - **直し方**: 各行に `EXIT=<n>` ／ passed ／ failed を足す。走っている `make e2e` の結果を §6.5 に、m56-05 の 1 件が着手前からの赤（§6.4）と同じ箇所 ・同じ 45px であることも並べて貼る。
- 低:
  - **低-1 版ずれの別の形が「ネットワーク/FW」側へ落ちる**（`scripts/app-build-supplychain-check.sh:407`）。
    - `GOVULN_TOOLCHAIN_MISMATCH_RE='requires newer Go version|application built with go'` は実測した形（読み込みの失敗）だけを拾う。go コマンド自身が出す `go: go.mod requires go >= 1.26.4 (running go 1.25.x; GOTOOLCHAIN=local)` の形（投入プロンプトが例に挙げた `go.mod requires`）は拾わず、従来どおり「ネットワーク/FW」と出る。
    - 判定は不変なので害は文だけ。**直し方**: 正規表現に `go\.mod requires go >=` を足し、自己検査に 9e を 1 件足す。
  - **低-2 CI の経路では対処の文が当てはまらない**（`:420-424`）。
    - CI は `go run …@固定の版` でその場でビルドする。「govulncheck をビルドした Go が本体コードより古い」「入れ直す」は、手元へ入れてある govulncheck の場合の文である。
    - **直し方**: `CI_MODE=1` のときは「runner の Go の版（setup-go）を go.mod に合わせる」へ文を分ける。
  - **低-3 日本語リテラル検査が足場を prod として走査する**（`scripts/check-ui-japanese-literals.sh:347`）。
    - 除外は `\.fixture\.ts$` だけで、新しく作った `SettingsSectionNetwork.fixture.tsx` は対象に入る。今は文字列に日本語が無く、検査は EXIT=0 で違反なし（自分で回した）。この足場に日本語の文字列を足した時点で赤になる。
    - **直し方**: `\.fixture\.tsx?$` へ広げる（scripts の変更なので、別の手番でよい）。
  - **低-4 `purgeCombos` は失敗を黙って捨てる**（`web/e2e/support/combo-api.ts:59-66`）。
    - `request.delete` は HTTP のエラーでは reject しないので、`.catch` が拾うのは通信断だけである。それでも、完全削除が 409（`combo_not_in_trash`。論理削除が先に失敗したとき）でも誰も気づかない。
    - 「既に消えた id は飛ばす」という意図は分かるので、404 以外の状態を `console.warn` に出す程度でよい。

## 良かった点

- `recipe_hash` の材料を実装（`canonicalModifiersJSON`）まで読んで、「キーに入る自由文字列」として `modifiers.notes` を選んだ。上限 `VAL-C25` の内側にあり、materialize がステップを写すことまで確かめてから B の不変を主張している。
- 破壊確認（notes を外すと 2 回目が VAL-C02 になる ・正規表現を外すと 9a ・9d が赤になる）で、直しが効いていることを示した。repeat-each=2 で、計画で漏れていた m24-12 (6) を自分で見つけた。
- #3 の自己検査は「出てはいけない文字列」の引数を足し、取り違え（版ずれなのにネットワークの文が出る）を否定形で押さえた。既存の 17 件には渡していないので不変である。
- #4 は `vi.mock` を共有しない理由（巻き上げとモックの対象がファイルごとに違うこと）を足場の冒頭に書いた。旧 `setPasswordSet` の名前は import の別名で保ち、テスト本文の差分を出していない。
- 射程の外（後片付けが finally の外にある本登録 ・spec の中で自前に ryu を引く 18 本 ・m56-05 の 45px）は直さず、原稿として切り出している。

## 制約事項

- 本レビューはコード上で判定できる範囲だけが対象。実際の動作確認 ・パフォーマンス ・実機テストは別途要る。
- 呼び手の指示で `make e2e` ・playwright ・`go test` ・`pnpm test` は回していない（全数の E2E が並行して走っているため）。#1 ・#2 ・#4 の実行時の正しさは完了報告の記載（`make e2e-only` 135 passed ／ 1 failed〔着手前からの m56-05〕・Vitest 4938 passed）に頼っており、自分では確かめていない。
- 不明: 画面から保存する spec 47 本のうち、抜き取りで見た分を除いて、仮登録か ・後片付けがあるかを全部は読んでいない（完了報告の「安全」の判定を抜き取りで突き合わせただけ）。
- レビュー中に HEAD が `2eb470b` から `ef221db` に進んだ（呼び手のコミット。中身は docs/progress の 2 ファイルだけ）。本レビューは作業ツリーを変えていない。
- 自分で回したもの（コマンドと EXIT=）:
  - `bash scripts/app-build-supplychain-check.sh --self-test` → EXIT=0（21 passed ／ 0 failed。9a〜9d を含む）
  - `bash scripts/check-import-order.sh` → EXIT=0（違反なし）
  - `bash scripts/check-artifact-integrity.sh` → EXIT=0（違反なし）
  - `bash scripts/check-ui-japanese-literals.sh` → EXIT=0（違反なし）
  - ほかは読み取りだけ（`git log` ・`git diff` ・`git show` ・`git status --porcelain` ・grep ・sed -n ・cat）。

---

## 取り込み（呼び手が記入）

取り込みは `db065c4`。「高」の不採用は無い（開発者の確認は要らない）。

| 指摘 | 判断 | 内容 |
|---|---|---|
| 高-1 一意化の理由のコメントが失効 | **採用** | `m28-02c:101` を「始動技 ・位置 ・ヒット種別で分け、分け切れない組（(b) と幅 390）はステップの注記で分ける」へ。`m18-03b` の `createNormalCombo` の注記 ・B ・E のコメントから「一意な position ／ 重ならない組」を落とし、一意化はステップの注記が担うと書いた |
| 中-1 id を積む前に落ちる経路 | **採用** | `support/new-combo.ts` の `completeNewComboSave` に任意の `onCreated(id)` を足し、一覧への遷移を確かめる**前**に呼ぶ（既定は何もしない＝他の 15 か所の呼び手は不変）。`m24-12` (3)(6) ・`m44-03` はそれで積む |
| 中-2 完了報告の `EXIT=` ・未記入 | **採用** | 完了報告 §6 を `EXIT=` ／ 件数の形へ。全数 ・diff ・レビューを記入 |
| 低-1 `go.mod requires go >=` の形 | **採用** | 実際の文を確かめた（go1.25.0 ・`GOTOOLCHAIN=local` で `go list ./...` → `go: go.mod requires go >= 1.26.4 (running go 1.25.0; GOTOOLCHAIN=local)`）うえで印に足し、自己検査 9e を足した（21 → 22 件） |
| 低-2 CI の経路の対処の文 | **採用** | `CI_MODE=1` のときは「runner の Go の版(setup-go)を go.mod の go ／ toolchain 行に合わせる」。9a は「入れ直す」があり「setup-go」が無いこと、9d はその逆を見る |
| 低-3 日本語リテラル検査の除外が `.fixture.ts` だけ | **不採用（原稿）** | `scripts/check-ui-japanese-literals.sh` は本束で触ってよい範囲の外（scripts は `app-build-supplychain-check.sh` だけ）。今は足場に日本語の文字列が無く違反なし ⇒ 完了報告の原稿 4 |
| 低-4 `purgeCombos` の失敗が見えない | **採用** | 完全削除が 2xx でないときに `console.warn`（テストは落とさない＝本来の失敗を上書きしない）。repeat-each=2 の実行で警告 0 件 |

**取り込みの後の確かめ**＝`make e2e-only P='m18-03b m44-03 m24-04 m24-12 --repeat-each=2 --retries=0'` EXIT=0 ・56 passed ／ `make e2e-only P=m28-02c` EXIT=0 ・6 passed ／ `--self-test` EXIT=0 ・22 passed ／ 版ずれの条件を外すと 9a ・9d ・9e が赤（19 passed ／ 3 failed）→ 戻して 22 passed ／ `pnpm typecheck:e2e` ・`check-import-order.sh` EXIT=0。

**本文の写しで直した所**＝1 か所。「指摘事項」の 4 の `**（低）**版ずれ…` を `（**低**）版ずれ…` にした（閉じの `**` の直前が約物で `check-md-emphasis.sh` が閉じない強調と判定するため。意味は同じ）。
