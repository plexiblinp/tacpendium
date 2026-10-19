# 設計伝達レポート（例外レポート） — `M52-05`（取込の確定で、setup CSV のファイル拒否をコンボの作成より先に判定する）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-13。`/ipf M52-05` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M52-05-import-commit-order.md` v1.0.0 |
| 実装コミット | ブランチ **`claude/m52-05-import-commit-order`**（push 済み。**ローカル `main` に積んで `git branch` でラベルした**＝§4-1）。着手基点 `a2848c6`。実装 `f860306` ＋ docs |
| 関連 | 完了報告 `docs/progress/M52-05-completion-report.md` ／ レビュー `docs/progress/m52-05-review.md` |
| レビュー集計 | 高 0 / 中 0 / 低 3 ＝ 全 3 件。採用 3（低-3 は申し送りとして §4-2 へ）/ 不採用 0。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE 0 ／ マイグレ 0 本 ／ 新規依存 0 ／ prod の差分は `internal/service/comboio/import.go` だけ ／ `docs/design/` ・`followup-backlog.md` の差分 0 |
| API・画面 | 応答の形は変わらない。**setup CSV がファイルごと拒否されたときだけ、`Commit` が何も書かずにエラーを返す**（従来はコンボを書いた後にエラー） |
| Plan の承認 | 2026-10-13。§9.4 は「該当なし」（判定と解決を分けられた）として承認 |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §4-1（セッションが `main` のまま始まり、`claude/` ブランチが無かった。`M52-04` と同型）。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 変えた後の確定の順（`internal/service/comboio/import.go` の `Commit`）

| 順 | 行 | 内容 |
|---|---|---|
| 1 | 131–135 | resolver ・tagResolver |
| 2 | 137–145 | combo CSV の解析 ・ファイル拒否（`import: combo csv rejected: …`） |
| **3** | **147–160** | **setup CSV の解析 ・ファイル拒否（`import: setup csv rejected: …`）／ 解析エラー（`import: setup csv: …`）＝新しい位置** |
| 4 | 171–180 | 選んだコンボを 1 行ずつ作成（DB 書込） |
| 5 | 182–190 | setup の行の作成（親解決はここ） |

変更前は 3 が 4 の後にあった。エラーの文言 ・行ごとの ERROR ・行ごとの失敗の扱いは不変。

### §1-2 判定と解決を分けた（§3.3-2）

`csvcore.ParseSetupsCSV(setupCSV, csvcore.Options{})` は DB にも作成済みのコンボにも依らない純関数。親の解決（`resolveSetupParent` ・`createdByLocal`）は `commitOneSetup` の中だけで行う。⇒ **解析 ・ファイル判定だけを前へ出し、行の解決は今の位置に残した。** 解析の結果は使い回す（2 回解析しない）。

### §1-3 設計書の記述の有無（§3.3-3）

- `DES-006` §7.5（476 行）「コンボを先にインポートして本IDを発行、その後セットプレイをインポートして紐付けを確立する」＝**行の作成順**の記述。本変更は行の作成順を変えていない ⇒ 矛盾しない。
- `DES-002` 1286 行「取込は行単位とし、全体ロールバックは行わない」は FR704（**技データの取込**）の節であり、コンボ取込の記述ではない。
- `DES-005` に確定の順 ・拒否のときの書き込みの記述は無い。
- ⇒ **CHANGE の原稿は無い。** 設計書へ足すかは設計卓の判断（足すなら `DES-006` §7.5 に「ファイル単位の拒否はコンボを書く前に判定し、何も書かない」の 1 行）。

### §1-4 行ごとの失敗の今の扱い（§3.3-4。報告のみ・変えていない）

`commitOneCombo` は重複判定の失敗 ・入力変換（タグ解決）の失敗 ・`Create` のエラー ・検証エラーをすべて `failed` として行レポートに積み、**次の行へ続ける**。**それまでに作成した行は残る**（取込全体はトランザクションではない）。setup の行も同じ（親の取得失敗 ・`CreateSetup` のエラー ・検証エラーは `failed`、VAL-S04 だけなら `skipped`）。⇒ 指示書 §10「§3.3-4 を直すか」は設計卓の判断。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 確定 |
|---|---|
| §9.4（判定と解決を分けられないときの形） | 分けられたため「該当なし」。Plan の承認で確定 |
| ブランチ | 開発者の指示で「ローカル `main` にコミット → `git branch claude/…` → 単一形で push → 追加は `git branch -f` で進めて再 push」の形を取った（§4-1） |

### 3-2 推測で進めた点（指示書 §9.2）

- 解析の結果を使い回す（2 回解析しない）。
- `FileError` を伴わない解析エラー（`setupErr`）も一緒に前へ出した。現行の `ParseSetupsCSV` は `setupErr` を返すとき必ず `FileError` も立てるため、実際には到達しない分岐である。
- テスト名 `TestImportBranches_SetupFileRejected_CommitWritesNothing`。

## §4 設計担当が未把握の残課題・申し送り

### §4-1 （新規の候補）`cloud-session-starts-on-main-without-claude-branch`

- **何が起きたか**: 本セッションはクローン直後に `main` のまま始まり、`claude/` ブランチが作られていなかった。`git reflog` の逐語：

```
a2848c6 HEAD@{2026-10-13 01:12:40 +0000}: checkout: moving from a2848c6efb7f8df466a1b29377d242c0dfe5127e to main
a2848c6 HEAD@{2026-10-13 01:12:39 +0000}:
```

  `git branch -a` は `main` ・`remotes/origin/main` だけ（浅いクローン）。セッション起動時の指示に作業ブランチ名の指定が無く、`.claude/hooks/session-start.sh` もブランチを作らない。
- **崩れた理由＝3 つの重なり**:

| # | 要因 | 本セッションでの効き方 |
|---|---|---|
| 1 | 起動時に `claude/` ブランチが無い（`main` で開始） | `docs/process/remote-ops.md` §6.1 の前提「web はセッション開始時に作った 1 ブランチ上で作業」が成り立たなかった |
| 2 | `.claude/settings.json` の deny `Bash(git checkout:*)` ・`Bash(git switch:*)` | 自力で回復できない。`git switch -c claude/m52-05-import-commit-order` は拒否された |
| 3 | `pre-push-guard.sh` は `git push origin claude/<branch>` の単一形だけを通す | `HEAD:claude/x` の refspec 形で `main` から押せない。**さらに `cd …;` を前置きしたり `| tail` へ通したりした push も複合コマンドとして止まった**（実測）。メモを heredoc で書くだけでも、本文に push の文字列があると止まった（`remote-ops.md` §6.3 の申し送りと同じ） |

  加えて `git-integrate-guard.sh` は `main` 上で fetch ・pull ・merge を止めるため、取り込み系も回復の手段にならない。
- **気づいた経路**: Plan の承認の直前に開発者が「いまのブランチはどこか」と問うた。**`/ipf`（`implement_plan_full`）の手順にブランチの確認は無く、問われなければ `main` のまま進んでいた。**
- **回避（開発者の指示・実測で機能した）**: ローカル `main` にコミット → `git branch claude/m52-05-import-commit-order` → 単一形の push（`[new branch]` で成功）→ 追加は `git branch -f` で進めて再 push。**副作用＝ローカル `main` が `origin/main` より進む**（リモートの `main` には届かない）。
- **別ブランチ（`M52-04`）と同型か**: **同型**。(1) クローン直後に `main` ・`claude/` 未作成 ／ (2) checkout ・switch の deny ／ (3) `pre-push-guard` の refspec 制限 の 3 点がすべて一致する。
- **割付の候補（設計卓 ・開発者の判断）**: (a) 製造 CLI（`implement_plan_full` ・`implement_plan` 等）の引数バリデーションの冒頭に「現在のブランチが `main` ・detached HEAD なら停止して報告」を置く ／ (b) `session-start.sh` が `main` 上での起動を検出して警告を出す（ブランチを作るかは別判断。フックは git 書込をしない方針＝`settings.json` の注記）／ (c) 上の回避手順を `remote-ops.md` §6 に「`main` で始まったときの手順」として載せる。**`.claude/settings.json` を触る案は開発者が当てる**（`remote-ops.md` §6.3 冒頭）。
- **新規登録**。

### §4-2 （既存の followup を閉じる）`import-commit-writes-combos-before-setup-csv-check`

本サブで直した（`M52-02` 設計伝達レポート §4-2 で起票の候補）。指示書 §10 のとおり閉じる。

- **★閉じるときに根拠欄を畳むこと（レビュー 低-3）**: `followup-backlog.md` の当該行（3302 行付近）の根拠欄は、旧の `internal/service/comboio/import.go:156-175` と旧テスト名 `TestImportBranches_SetupFileRejected` を指したままである。新しい判定の位置は `import.go:147-160`、テストは `TestImportBranches_SetupFileRejected_CommitWritesNothing`。製造は同ファイルを編集しない（`D-838`）。

### §4-3 レビュー低指摘の繰越

なし（低 3 件はすべて採用。低-3 は §4-2 の申し送りとして記載）。

### §4-4 停止時記録の原稿

なし（往復 1 回で未解消の指摘なし）。

## §5 参考（触れていない＝不変の証跡）

- 段 (ii)：Go `make test-go-debug` EXIT=0（ok 71 ・`--- FAIL` 0）・Vitest 255 files / 3349 passed ・E2E 463 passed。いずれも着手前の基準値と一致（完了報告 §3-5 ・§5）。
- `M52-02` の既存のテストの期待値は 1 文字も変えていない（差分は反転したテスト 1 本と、`import.go:NNN` 注記の行番号）。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

なし（§1-3。設計書は確定の順 ・拒否のときの書き込みを書いていない）。

## §7 教訓（retrospective 行き）

※ 親は本節を読まなくてよい（設計担当が `retrospective-log` へバッチ反映する）。

- **テストのコメントに `file.go:NNN` の行番号を書くと、prod の数行の移動で以降の参照がすべてずれる。** 本サブは 8 行の純増で 16 行の注記を直した。テストも lint も型検査も緑のままであり、`check-code-doc-refs.sh` も行番号の中身までは見ない。⇒ 直すときは「旧ファイルの行 == 新ファイルの行」を機械照合すること（本サブは `git show <基点>:import.go` と新ファイルを 38 行ぶん突き合わせた）。
- **製造 CLI の入口に「いまどのブランチか」の確認が無い。** 起動の前提（`claude/` ブランチ上）が崩れたとき、検出できるのは人だけだった（§4-1）。
