# M46-02 レビュー報告書

| 項目 | 内容 |
|------|------|
| 対象指示書 | `docs/instructions/M46-02-work-map-and-test-stages.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M46-02-review-checklist.md` v1.0.0 |
| 着手基点 | `67fcf0c` |
| レビュー対象 HEAD | `032814d` |
| レビュー日 | 2026-09-23 |
| 実施 | `/ipf M46-02` の Phase B（fresh subagent・コードは変更していない） |

## 総評

最重要ゲートの「表に書かれたコマンドがそのとおりに回ること」は満たしている。HEAD で `make test-web-related F=src/lib/browser-storage.ts`（54 ファイル・775 テスト・EXIT=0）、`scripts/e2e-specs-for-route.sh`（単一・複数・未定義・`--list-routes`）、引いた spec の `make e2e-only`（3 passed・EXIT=0）、work-map §3.1 の `go list`（44 件）、`make test-go` と `make test-go-debug`（60 と 61 パッケージ・どちらも EXIT=0）を回し、すべて完了報告の値と一致した。テストの 3 段は開発者の決定（`D-966`）どおりである。`AGENTS.md` の追加は 2 行で節も足していない。ソース・設計書・playbook・`followup-backlog.md` の差分は 0、新規依存も 0 である。
ただし、失効した規模の数値が 1 件残っている。今回の変更で `review_plan` に「規模の数値はここに書かない」と書いたが、その 2 行上に失効した `213KB` がそのまま残っている（高-1）。このほか、`test-web-related` はパスを誤ると 0 本のまま EXIT=0 になる（偽の緑）。完了報告は Phase D で埋める箇所があり、HEAD では `check-progress-log-index.sh` と `check-md-emphasis.sh` の 2 本が赤である。

## 設計準拠性レビュー結果

### レビュー担当が HEAD で回した記録（出力は `/tmp/m4602rv/` に全量）

| # | コマンド | 結果 |
|---|---|---|
| 1 | `bash scripts/check-artifact-integrity.sh` | **EXIT=0**（「結果: 違反なし」） |
| 2 | `make test-web-related F=src/lib/browser-storage.ts` | **EXIT=0** ／ Test Files **54 passed (54)** ／ Tests **775 passed (775)** ／ Duration 34.94s |
| 3 | `make test-web-related`（F なし） | **EXIT=2**（usage を出して落ちる。完了報告 §5-2 と一致） |
| 4 | `make test-web-related F=web/src/lib/browser-storage.ts`（リポジトリのルートからのパス） | **EXIT=0** ／ `No test files found, exiting with code 0`（**0 本のまま緑**。中-1 を参照） |
| 5 | `bash scripts/e2e-specs-for-route.sh --list-routes` | **EXIT=0** ／ 23 ルート（`web/src/router.tsx` の `path=` 23 行と一致。`*` は除外） |
| 6 | `bash scripts/e2e-specs-for-route.sh /trash` | **EXIT=0** ／ 81 本中 9 本（完了報告 §5-3 と逐語で一致） |
| 7 | `bash scripts/e2e-specs-for-route.sh /combos/:id /compare` | **EXIT=0** ／ 29 本（和集合） |
| 8 | `/nope` ／ 引数なし ／ `/trash/`（末尾スラッシュ） ／ `--list-routes /trash` | すべて **EXIT=2** |
| 9 | 全 23 ルートの該当本数 | 完了報告 §4-2 の 23 ルートの値と**すべて一致** |
| 10 | `make e2e-only P="m23-06-trash-columns.spec.ts"` | **EXIT=0** ／ 3 passed (26.0s) |
| 11 | #6 が出した 9 本の `make e2e-only P="…"` 行に `--list` を足して回した | **EXIT=0** ／ `Total: 23 tests in 9 files`（**複数 spec の形も 9 本すべてに当たる**ことを確かめた） |
| 12 | work-map §3.1 の `go list … internal/model …` | **EXIT=0** ／ **44 件**（完了報告 §5-6 と一致） |
| 13 | `make test-go` ／ `make test-go-debug` | ともに **EXIT=0** ／ `^--- FAIL\|^FAIL` は **0 / 0** ／ `^ok` は **60 / 61** ／ 差は `internal/api/debug` だけ |
| 14 | `scripts/check-*.sh` の全数（`check-release-archive`・`check-release-extraneous` を除く 18 本） | 17 本が EXIT=0。**`check-progress-log-index.sh` だけが EXIT=1**（`m46-02` の索引行が無い。Phase D の手番。中-3） |
| 15 | `bash scripts/check-md-emphasis.sh docs/progress/M46-02-completion-report.md docs/process/rules-work-map.md` | **EXIT=1**（完了報告の 99 行目。中-3） |
| 16 | §4.5 否定形確認の 3 行（`.claude/commands/` は `old/` を除く） | **0 / 0 / 0** |
| 17 | `git diff --stat 67fcf0c -- internal cmd web migrations character_data docs/design .github go.mod go.sum web/package.json docs/handover/design-instruction-playbook.md docs/handover/followup-backlog.md 'docs/handover/retrospective-*'` | **出力なし** |

`git diff --stat 67fcf0c` では、新規の 3 ファイル（`rules-work-map.md` 144 行 ／ `e2e-specs-for-route.sh` 174 行 ／ 完了報告 221 行）の変更はすべて `+` で、deletions は無い（`E-225` の観点で問題なし）。

### §1 設計・パターンとの照合 — ○（OK。中-2・質問-1 あり）

- 製造（触る面の 9 行）・RESEARCH・レビュー・取り込み・リリース・改善レーン・Git の取り込み・資料の保守の各行に、「読むルール」と「回すテスト」がある。設計卓の 4 行は空の行である（N-1 のとおりで、重大ではない）。
- テストの 3 段は `D-966` どおりである。(ii) の E2E 全数は `web/` か `internal/api/`・`internal/service/` に触れたときだけ回す。debug タグは `make test-go-debug` に置き換えた。§3.3-2 の実査（パッケージの包含関係）は、レビュー担当も HEAD で再現した（#13）。
- **表に書かれたコマンドはすべて回った**（#2〜#12）。
- 所要時間の表（§2.5）には出典・計測日・環境が併記されている。値は `M46-RESEARCH-01` の L19・L2502〜2503・L2593 と一致する。
- 表の冒頭に「`AGENTS.md` は全作業で全文が読まれている。表は追加で読むものを示す」旨の記述がある（L12〜13）。
- 軽微でない指摘が 1 つある（中-2）。表の「段 (i)／(ii)」列は「§2 の共通の中身に足すもの・外すものだけ」を書くと宣言している（L20）。しかし「Go のサービス層」の行は共通の中身の「Go 全数」を書き直しており、「画面」の行には書いていない。どの行も「外す」ことを明示していないため、画面だけを触るときに Go 全数を回すのかが、表だけでは決まらない。また、`cmd/`・`internal/config/`・`web/src/` 以外の `web/` 配下（`vite.config.ts`・`playwright.config.ts`・`index.html` 等）・`internal/api/debug`（debug タグ）に当たる行が無い。

### §2 `AGENTS.md` と製造 CLI — △（高-1）

- `AGENTS.md` は 3 insertions / 1 deletion である。§5 にポインタ 1 行と空行 1 行を足し、§8 は本数を外しただけで、節は足していない（OK）。ポインタの型は既存の分冊（§8・§11）とそろっている。
- 製造 CLI 3 本と `review_plan` に `<!-- WORK-MAP -->` の節がある。`review_plan` には「段 (ii) を満たしているか」を確かめる手順がある。`implement_plan_full` の Phase B のレビュアー用プロンプトにも同じ手順が入っている。`_wt` 版 4 本は基底を Read して従う 15〜16 行の委譲だけで、該当する記述を持たない（grep で確かめた）。基底を直せば効くため、変更不要という判断は妥当である。
- §4.5 否定形確認の 3 行はすべて 0 件である（#16）。
- **高-1**: `review_plan.md` L161 と `implement_plan_full.md` L241 に「`change-number-registry.md`……**213KB あるため**全文は開かない」が残っている。**HEAD の実測は 566,813 バイト（約 554KB）** である。しかも `review_plan.md` は、同じ段落（L164）に今回「**★規模の数値はここに書かない**——書いた数値は資料が増えるたびに古くなる（`M46-02`）」と書き足した。今回の変更で、同じ段落の中に自己矛盾ができている。

### §3 検査表 — ◎（OK）

- `check-migration-license.sh`・`check-public-snapshot.sh` の行が足された。記述の中身（`D-705`／`D-637`・`--self-test`・`--verify-output`・凍結表・`_data_`）はスクリプトの冒頭と整合している。
- 本数は書かない形に変わった（`AGENTS.md` §8・`rules-machine-checks.md` の両方）。表は 21 行ある（`check-*.sh` 20 本 ＋ 生成器 `generate-release-notes.sh` 1 本）。`scripts/check-*.sh` の 20 本はすべて表に載っており、漏れは無い。

### §4 テストの妥当性 — ○（OK。中-1 あり）

- 入口の実行は完了報告 §5 に逐語で貼られている（`test-web-related`・ルート → spec・`e2e-only` 1 本・否定形確認・`go list`）。
- 足したのは検査ではなく道具である。したがって「事故で赤くなる」ことの実証は不要と判断した（work-map §2.3 の区分と整合）。
- `playwright` を直接叩く入口は無い（`make e2e-only` 経由で出力し、実行も `make` 経由。`D-599`）。
- **中-1**: `make test-web-related` は、パスをリポジトリのルートから書く（`web/src/...`＝`git diff --name-only` がそのまま出す形）と `No test files found, exiting with code 0` を出して **EXIT=0** で終わる（#4）。存在しないパスや、関係するテストを持たないファイルも同じになる見込みである（**推測**。`vitest related` の同じ分岐を通るため）。work-map は「パスは `web/` からの相対」と書いているが、**取り違えたときに偽の緑になる**。これは本プロジェクトが最も警戒している型の不具合である。

### §5 設計意図との整合 — ○

- 製造は、表と §2 と §3 を見れば、「何を読み、何を回すか」を 1 つのファイルの中で決められる。ただし中-2 の曖昧さ（Go を回すかどうか・行の無い面）が残るため、完全に 1 か所で決まるとは言えない。

### §6 コード品質・規約遵守 — ○

- 「N 件」「N 本」を実数と突き合わせた結果は次のとおり。81 本・23 ルート・9 本・各ルートの本数 23 行・54 ファイル・775 テスト・60/61 パッケージ・44 件・234 ファイル・2,974 テスト・`AGENTS.md` の 3/1・`_wt` 版 4 本・触る面 9 行は、**すべて一致**した。
- 完了報告 §6 の `git diff --stat`（11 files・426 insertions・16 deletions）と「`docs/handover` の出力なし」は、Phase A（`b6d8dcb`）時点の値である。HEAD では、`docs/handover/docs-map.md` の再生成と完了報告を含めて 13 files である。本文は「Phase C で置き換える」と明記しているため、現時点で誤りとはしない（中-3 で追跡）。

### §7 既存挙動の温存 — ◎（OK）

- ソース・マイグレ・seed・`docs/design/`・`SUPP-001`・playbook・retrospective・`followup-backlog.md`・`.github/`・`go.mod`・`go.sum`・`web/package.json` の差分は 0 である（#17）。
- `Makefile` の変更は、`.PHONY` に `test-web-related` を 1 語足したことと、ターゲットを 1 つ足したことだけである。既存のターゲットの差分は 0 である。

### §8 ドキュメント・進捗ログ — 質問（Phase D の手番）

- 完了報告はある。`progress-log.md` の索引行と設計伝達レポート（`/design_handover_report M46-02`）は**まだ無い**。`implement_plan_full` の手順ではどちらも Phase D（レビューの後）の手番なので、現時点では重大としない。
- 「■ 併せて更新が要るもの」（§7）には、Codex の派生物 3 か所（`.agents/skills/tacpendium-manufacturing-workflow/SKILL.md`・`docs/human-notes/codex/README.md`・`.codex/rules/default.rules`）が挙がっている。3 か所とも実在することを確かめた。
- `check-md-emphasis.sh` はまだファイル引数で回されておらず、回すと **EXIT=1** になる（#15。中-3）。

## 設計準拠性以外の指摘事項

1. **`make test-go-debug` を「上位集合」と言い切っている範囲**（中-4）。パッケージの集合としては上位集合である（#13）。ただし `-tags=debug` を付けると `internal/api/debug/routes_noop.go`（`//go:build !debug`）は**コンパイルされない**。そのため、本番ビルド側のコード（no-op の `NewHandler`／`RegisterRoutes` のシグネチャのずれ等）は段 (ii) では検出されない。work-map L75 の「**⇒ `make test-go` を別に回す必要は無い**」は、コンパイルされるコードの範囲まで含めると言い過ぎである。実害は、段 (i) の `make test-go`・Stop フック・CI の `go test ./...` がタグなしで回るため小さい。
2. **段 (ii) の「常設の検査の全数」の除外基準が、完了報告の運用と合っていない**（低-1）。work-map L78 は「`make release-archives` の後に回す」と書かれたものを除く、と定めている。表の中でこの文言を持つのは `check-release-archive.sh`・`check-release-extraneous.sh` の 2 本だけである。一方、完了報告 §8 は `check-manual-images`・`check-dist-readme` も除いており、work-map §1.2 の「リリース」の行も 4 本をまとめて扱っている。なお、この 2 本は HEAD で単独で回して EXIT=0 だった。
3. **`e2e-specs-for-route.sh` の過剰検出の性質**（低-2）。`/trash/combos/:id` に当たった 9 本は、どれも `a[href="/trash/combos/${…}"]` というセレクタの中の文字列で当たっている。その画面を URL で開く spec は無い。work-map L138 の「拾うのは『その画面を URL で開く spec』である」は、実態（URL の文字列を含む spec）より狭く書かれている。スクリプトの冒頭には「多めに出る向き」とあり、方向は安全である。
4. **`--list-routes` を他の引数と組み合わせたときのエラー文**（低-3）。`--list-routes /trash` は「未定義のルート: --list-routes」と出る。EXIT=2 で止まるので害は無い。
5. **`bash scripts/e2e-specs-for-route.sh` は `.claude/settings.json` の allow に無い**（低-4）。`make:*` は許可されているため `test-web-related` は通るが、ルート → spec の引き方は承認プロンプトが出る見込みである（**推測**）。
6. **スコープ外の報告のみ**（低-5）。`.claude/commands/memo_someday_cleanup.md` L206 に「commit / push / merge / … は原則開発者が行う」がある。これは製造 CLI ではなく、§4.5 の走査語（`コミット系のみ`）にも当たらない。`D-929` の後の現行と一致しているかは、別の手番で確かめる候補である。

## 推奨修正（優先度別）

- 高（M46完了前に修正必須）:
  - **高-1** `review_plan.md` L161 と `implement_plan_full.md` L241 の「`change-number-registry.md`……213KB あるため」は、失効した規模の数値である（実測は約 554KB）。`review_plan` は同じ段落で「規模の数値はここに書かない」と宣言しており、自己矛盾でもある。数値を外して「数百 KB 規模あるため」などの形へ直すこと。`followup` の `handover-size-figures-stale-in-review-commands` の是正の範囲に、同じ型の隣の行として含めるのが自然である。
- 中（M47着手と並行可）:
  - **中-1** `make test-web-related` で、パスの取り違えや関係するテストが 0 本の場合に EXIT=0 になる（偽の緑）。例えば、(a) `F` の各語について `web/` の接頭辞を剥がすか、`web/` を付けて存在を確かめ、無ければ落とす。(b) 出力に `No test files found` があれば非 0 で落とす。(c) 少なくとも work-map §3.2 と Makefile の注記に「0 本でも EXIT=0 になる。`Test Files N passed` の N を見る」と書く。
  - **中-2** work-map §1.1 の「段 (i)／(ii)」列の意味を一意にすること（「足すもの・外すもの」なのに Go 全数を書く行と書かない行がある）。あわせて `cmd/`・`internal/config/`・`web/src/` 以外の `web/`・`internal/api/debug` の行を足すか、「どれにも当たらない面は Go／web の側の全数と E2E 全数」という受け皿の 1 行を置くこと。
  - **中-3** Phase C/D で次を済ませること。完了報告 §6 の `git diff --stat` を HEAD の値へ差し替える（`docs/handover/docs-map.md` が非破壊確認の走査対象の `docs/handover` に入った）。§8 の常設の検査を**コマンドごとの EXIT=** で貼る（現状は「すべて EXIT=0」とだけあり、本サブが足した work-map §2.4「『緑』とだけ書いて出力が無いものは確かめていないものとして扱う」に自ら当たる）。`progress-log.md` に索引行を足す（HEAD では `check-progress-log-index.sh` が EXIT=1）。完了報告 L99（コードブロック内の `make: *** [...]`）で `check-md-emphasis.sh` が EXIT=1 になる件を直す。設計伝達レポートを作る。
  - **中-4** work-map L75 の「`make test-go` を別に回す必要は無い」に、「パッケージの集合としては上位集合。`//go:build !debug` のファイル（`internal/api/debug/routes_noop.go`）は段 (i) の `make test-go` でだけコンパイルされる」という限定を付けること。
- 低（将来対応）:
  - **低-1** 段 (ii) の常設の検査の除外基準を、work-map §1.2「リリース」の行と完了報告の運用（4 本を除外）のどちらかへそろえること。
  - **低-2** work-map §3.3 L138 の「拾うのは『その画面を URL で開く spec』」を、「その画面の URL の文字列を含む spec」（セレクタ・`toHaveURL` を含む・多めに出る）へ直すこと。
  - **低-3** `--list-routes` を他の引数と組み合わせたときのエラー文を、「`--list-routes` は単独で渡す」へ直すこと。
  - **低-4** `bash scripts/e2e-specs-for-route.sh` の事前許可を、`docs/process/rules-commands-and-env.md` の「参照系コマンドの事前許可」に照らして検討すること（read-only の道具である）。
  - **低-5** `memo_someday_cleanup.md` L206 の Git の記述が `D-929` 後の現行と合うかを、別の手番で確かめること（本サブのスコープ外。報告のみ）。

## 質問

- **質問-1**（指示書 §4.2 ／ `D-966` に対して）work-map §1.1 の「Go のリポジトリ・モデル・infra」の行は、E2E 全数を不要としている。しかし `internal/repository/` の SQL や `internal/model/` の JSON タグの変更は、`internal/api/` を 1 行も触らずに API の応答を変えうる。「API に触れたとき」を `internal/api/`・`internal/service/` のパスで判定してよいかは、製造も「設計卓の確認対象」と明記している（完了報告 §4-6）。レビューとしても設計卓の確認を求める。
- **不明**: 完了報告 §8 の「Phase A 時点の常設の検査はすべて EXIT=0」は、完了報告を書く前に回した結果か、書いた後に回した結果かが判断できない。書いた後なら、HEAD と同じく `check-progress-log-index.sh` は赤だったはずである。

## 良かった点

- **表をスクリプトで引く形を選んだうえで、取りこぼしを実測してから方式を決めている。** `goto(` だけでは 81 本中 22 本を落とすことを確かめて、リテラルと遷移ヘルパの方式にした。`/combos/new` の重複計上（33 → 28）も直している。`M46-RESEARCH-01` D-3 との全ルートの突き合わせでは、「少なく出たルートは 0」を示している。いずれもレビュー担当が再現できた。
- **ヘルパが消えたら exit 2 で止まる**、未定義ルートは落とす、`F` が空なら落とす、という形で、黙って 0 本になる経路を先に塞いでいる（ただし中-1 の経路が 1 つ残っている）。
- **`make test-go-debug` の置き換えを実測で決めている**（`comm -3` でパッケージの差分を 1 つに特定した）。指示書 §9.1 の「推測で進めてはいけない事項」を守っている。
- **数を文書に書かない形へ倒している**（`AGENTS.md` §8・`rules-machine-checks.md`・handover の規模）。そのうえで、数が要るときの数え方を 1 行で示している。高-1 はこの方針の取りこぼしである。
- `_wt` 版を直さない判断に、委譲の構造と grep の根拠が付いている。
- `AGENTS.md` の追加をポインタ 1 行に抑え、節を足していない。開発者の条件を正しく守っている。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- レビュー担当が回した E2E は `m23-06-trash-columns.spec.ts` の 1 本と、9 本の `--list`（実行はしていない）だけである。E2E 全数と Vitest 全数は回していない（N-6。本サブは段 (iii)）。
- `M46-RESEARCH-01` は該当する行（L19・L20・L2494〜2509・L2593・L3406）だけを読んだ。

---

## 取り込み結果（自動トリアージ）

製造側（`/implement_plan_full` Phase C）が 2026-09-23 に記した。取り込みのコミットは `a3f1b53`。

| ID | 採否 | 理由・対応 |
|---|---|---|
| 高-1 | **採用** | `review_plan.md`・`implement_plan_full.md` の「change-number-registry.md……213KB」を「大きいため」へ直した（実測は 566,813 バイト）。数値を書かない形にそろえた。`grep -rn "213KB" .claude/commands` で 0 件（`old/` を除く） |
| 中-1 | **採用** | `make test-web-related` に `--passWithNoTests=false` を足し、先頭の `web/` を `$(patsubst web/%,%,$(F))` で外すようにした。`F=web/src/lib/browser-storage.ts` → 54 ファイル・775 テスト・EXIT=0。`F=src/lib/does-not-exist.ts` → `make` は EXIT=2（偽の緑は出ない） |
| 中-2 | **採用** | work-map §1.1 の列を「段 (i) に足すもの」と「段 (ii) の E2E 全数」に分け、Go 全数は §2 の共通の中身だと明記した。行を足した: `internal/api/debug/`（API 行に含め、`make test-go-debug` を段 (i) に足す）／ Go のその他（`cmd/`・`internal/config/`）／ `web/` のその他（`package.json`・各 config）。どの行にも当たらないときの規則も書いた |
| 中-3 | **採用**（Phase C/D の手順として） | 完了報告の §6・§8・§9 を取り込み後の値に差し替えた。`progress-log.md` に索引行を足した。設計伝達レポートを作った。完了報告 L99 の検出は、フェンス内の `make: ***` の逐語引用による偽陽性であり、直さず完了報告に 1 行残した |
| 中-4 | **採用** | work-map §2.2 に次を書いた。テストの集合は上位集合である。ただし `//go:build !debug` の `routes_noop.go` は debug ビルドでコンパイルされない。非 debug ビルドは段 (i) の `make test-go`・Stop フック・PR の CI が見る。`!debug` のファイルを触ったら `make test-go` も回す |
| 低-1 | **採用** | 段 (ii) の常設検査から除く対象を、リリース系の 4 本（`check-release-archive`・`check-release-extraneous`・`check-manual-images`・`check-dist-readme`）と名指しした。§1.2 のリリースの行と一致させた |
| 低-2 | **採用** | work-map §3.3 とスクリプト冒頭の説明を「その画面の URL を本文に書いている spec を拾う」へ直した。拾うものには `toHaveURL`・`href` のセレクタ・定数を含む |
| 低-3 | **採用** | `--list-routes` をルートと組み合わせたとき、「単独で使う」と出して exit 2 で止まるようにした |
| 低-4 | **不採用** | `.claude/settings.json` の allow の変更は、権限の機械強制に触る（`AGENTS.md` §10）。指示書 §2.1 の成果物にも無い。**⇒ 完了報告 §10（報告のみ）に候補として書いた。** 承認プロンプトは出るが、動作は妨げない |
| 低-5 | **不採用**（スコープ外） | `memo_someday_cleanup.md` は指示書 §4.5 の走査語（「コミット系のみ」）に当たらず、本サブの成果物でもない。完了報告 §10 に報告として残した **【2026-09-23 追記】開発者回答で意図的な制限と確認した（Memo_Someday は開発者の持ち物であり、許可なしに AI に触らせない）。⇒ 直さない。** |
| 質問-1 | **設計卓へ回す** | 「Go のリポジトリ・モデル・infra」を E2E 全数不要とするか。work-map には `D-966` の文言どおり「段の定めでは不要」と置いた。そのうえで「SQL・JSON タグ等で API の応答が変わるなら回す」を**推測の推奨**として明記した。設計伝達レポートに載せた |
| 不明 | 解消 | 完了報告 §8 の常設検査は、完了報告と `progress-log` の索引行を書き終えた**後**に回し直し、コマンドごとの `EXIT=` で貼った |

- **「高」の不採用: 0 件。**
- 再レビューは行っていない（往復は初回の 1 回だけ。上限 2 回の内側）。
