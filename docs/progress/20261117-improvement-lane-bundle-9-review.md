# 20261117-improvement-lane-bundle-9 レビュー報告書

> 独立したレビュー（エージェント `tacpendium-reviewer`。読み取りだけ・メイン会話の文脈を持たない新しい文脈）の返答を、呼び手が逐語で保存した。対象＝`git diff 53171a0..282d83b`。取り込みの結果は完了報告 §10。

## 総評

要求の 3 項目（#1 knip の決着 ・#2 CI の 1 段 ・#3 小物 5 件）は、どれも投入プロンプトの範囲どおりに実装されています。触ってはいけない場所（`parallel-board.md` ・`followup-backlog.md` ・`docs/design/` ・`internal/` ・`cmd/` ・`migrations/` ・`go.mod`）の変更は 0 行です。消した 12 件をリポジトリ全体で grep しましたが、歴史記録以外からの参照は 0 件でした。lockfile の差分は削除だけです。`stop-test.sh` の `--self-test` は、直す前の形をメモリ上で再現すると 5 回とも `go=0` に倒れ、直した形では `go=1` になりました。この差を正しく捉えています。

修正を勧める点が 4 つあります（いずれも中）。
- 中-1: 期限の列の読み方に、空の列が詰まる bash の癖が残っています。中間の列が 1 つ空だと期限が黙って読まれず、期限切れの除外が効いたまま緑になります。
- 中-2: CI の新しい step と go build ・Windows ビルドが、step の単位で互いの結果を隠します。
- 中-3: `rules-dependency-policy.md` の「開発の道具」の導入文が、knip を CI に入れた結果、事実と合わなくなりました。
- 中-4: 監視の小表のライセンスの件数が実物と違います。

「高」は該当なしです。

## 設計準拠性レビュー結果（項目別に ◎/○/△/×）

| 項目 | 判定 | 根拠 |
|---|---|---|
| #1 knip の決着（設定 ・当たり 12 件 ・CI に情報提供で入れる） | ◎ | 手元で `pnpm dlx knip@6.44.0 --no-progress --reporter compact` を回し、EXIT=1。残りは報告 §2-3 の 12 件と完全に一致。消した 12 件の参照は `web/src` ・`web/e2e` ・`scripts` ・`internal` ・`cmd` ・`docs/design` ・`.github` で 0 件 |
| #1 依存の除去（`AGENTS.md` §6） | ◎ | `D-1370` の承認を記録。lockfile は 62 行の削除だけ（accordion と collapsible の 2 パッケージ × 2 節）。`NOTICE` の 20 は `ls web/src/components/ui \| wc -l` = 20 と一致 |
| #2 CI の 1 段（赤で止める ・EXIT=2 も赤 ・docs だけの PR でも走る） | ○ | step の中の判定は正しい。ただし step の外で他の step と互いを隠す（中-2） |
| #3-1 stop-test.sh の SIGPIPE | ◎ | 直す前の形で赤になることを再現で確認。通常経路の差分は判定を関数に移しただけ |
| #3-2 調査プロンプトの latest の注記 | ○ | 実物を回して `@openai/codex@0.164.0 (版固定)` ・`@anthropic-ai/claude-code (…latest…)` が出ることを確認。境界の扱いは低-5 |
| #3-3 check-md-emphasis.sh の減少時の出力 | ◎ | `check-import-order.sh:316-320` と同じ 4 行 |
| #3-4 除外の一覧の期限 | △ | 当日 ・翌日 ・形の誤り ・出ていない ID の扱いは正しい。ただし TSV の読み方の穴（中-1） |
| #3-5 小さな部品 5 件の監視表 | ○ | 版は `node_modules` の実物と一致。ライセンスの件数が誤り（中-4） |
| 文書の版 ・閉じない強調 | ◎ | 版は 1.11.0 → 1.12.0、1.5.0 → 1.6.0。`check-md-emphasis.sh` は全体 49 行でベースラインと同じ。ファイル指定の検出は既存の行（`rules-dependency-policy.md:122` は blame で 2026-11-17 由来、`progress-log.md:2522,2615`）だけ |

## 設計準拠性以外の指摘事項

推奨修正の節にまとめます（重さごとに番号を付けています）。

## 推奨修正（優先度別）

- 高: なし

- 中:
  - **中-1 期限の列が、手前の列が空だと黙って読まれない（期限切れの除外が効いたまま緑になる）**
    - 場所: `scripts/app-build-supplychain-check.sh:239`（`while IFS=$'\t' read -r ex_id ex_eco _rest`）と `:242`（`IFS=$'\t' read -r _dep _sev ex_reason ex_revisit _checked ex_expires <<<"${_rest}"`）。
    - 何が起きるか: bash はタブを空白の区切りとして扱うため、連続するタブは 1 つに詰められます。例えば 7 列目 `checked` が空で 8 列目に期限がある行 `GHSA-x⇥npm⇥dep⇥high⇥reason⇥revisit⇥⇥2026-01-01` を読むと、結果は `_checked=2026-01-01` ・`ex_expires=` になります（同じ 2 段の read を bash で再現して確認）。期限は「無し」と扱われ、期限を過ぎても除外が効いたまま SAFE になります。reason が空の行でも 1 列ずつずれて期限が消えます（このとき reason が空であることの検出もすり抜けますが、これは既存の穴）。期限の列が目指した「期限が来ても黙って緑のまま残らない」の逆です。
    - 直し方の案: 列の数を確かめる（`awk -F'\t' '{print NF}'` が 7 か 8 でなければ書式の誤りにする）。または、タブを空白ではない区切り（例 `$'\x1f'`）に置き換えてから `IFS=$'\x1f' read` で読む。あわせて `--self-test` に「7 列目が空で期限が過去 → WAIT」のケースを足す。

  - **中-2 新しい step と go build ・Windows ビルドが、互いの結果を隠す**
    - 場所: `.github/workflows/pr-checks.yml:229`（前提）・`:237`（8 本）・`:275`（go build）・`:296`（`make check-windows`）。どれにも `if:` が無い。
    - 何が起きるか: 文書の参照を 1 本壊した PR では、8 本の step が exit 1 になり、後ろの `go build` と `make check-windows` が skipped になります。Windows のコンパイル誤りが同じ PR に在っても見えません。逆に、go vet ・gofmt ・`check-go-test-count1` が赤だと 8 本の step 自体が回らず、文書の参照の赤が隠れます。報告 §1 ・§3 の「1 本の赤が他を隠さない」は step の中だけで成り立っています。
    - 直し方の案: 2 つの step を `make check-windows` の後ろ（Job summary の前）へ移し、`if: ${{ !cancelled() }}` を付ける。8 本の step は `if: ${{ !cancelled() && steps.<前提の id>.outcome == 'success' }}` にする。または `go build` ・`make check-windows` にも `!cancelled()` を付ける。

  - **中-3 「開発の道具」の導入文が knip について事実と合わなくなった**
    - 場所: `docs/process/rules-dependency-policy.md:98`「CI の job が版 ・チェックサムを固定して取得する（正本は各ワークフローの `env`）」。
    - 何が起きるか: 束 9 で knip は CI に入りました。しかし版は `pr-checks.yml` の `run:` に直書きされており（`env` ではない）、チェックサムの照合もありません（推移依存は lockfile の外）。knip の行（:105）に「残余」として推移依存のことは書かれていますが、節の頭の一般則は knip にも当たるように読めます。束 8a の時点では knip は「CI に入れない」と書かれていたので、この文と矛盾しませんでした。今回の変更で事実と合わなくなった記述です。
    - 直し方の案: 導入文に「knip は例外＝`pnpm dlx` で版だけを固定（`run:` に直書き）・チェックサムなし」と 1 句足す。または knip の版を web-test の job の `env` へ移し、文に合わせる。

  - **中-4 監視の小表のライセンスの件数が誤り**
    - 場所: `docs/process/rules-dependency-policy.md` の「2 年に近づいている依存（監視）」の表の直後「ライセンスは MIT（4 件）・ISC（`qrcode.react`）・Apache-2.0（`class-variance-authority`）」。
    - 何が起きるか: 5 件なのに 4 + 1 + 1 = 6 件になっています。`web/node_modules/*/package.json` の実物は、MIT が `@dnd-kit/sortable` ・`@dnd-kit/core` ・`html-to-image` の 3 件、ISC が 1 件、Apache-2.0 が 1 件です。規約の正本に置かれたライセンスの記述です。
    - 直し方の案: 「MIT（3 件）」へ直す。

- 低:
  - **低-1** `pr-checks.yml` の knip の step（`grep -v -E '^(Progress|Packages|\+)' knip.log`）。既定のシェルは `-e` で動くため、この grep が 1 行も出さない（exit 1）と step が赤になり、「赤にしない」に反します。今の compact の出力では起きませんが（手元の出力で確認）、knip の出力の形が変わると起きえます。直し方: `|| true` を付ける。
  - **低-2** `scripts/app-build-supplychain-check.sh:463`。一覧の全行が期限切れになると `EXCLUDED` が空になり、「一覧が空か、ファイルがありません。」と出ます（実際はファイルも行も在る）。直し方: 期限切れが 1 件以上あるときは、この文言を出さないか別の文言にする。
  - **低-3** `.claude/commands/app_build_check.md:17-19` が要約に含める節は「除外した」「一覧に在るが出ていない」の 2 つだけで、新しい「期限切れの除外」がありません。WAIT の理由が要約から落ちうるので、1 行足すとよいです。
  - **低-4** `web/knip.json` の `src/constants/**` の `exports` ・`types` ・`duplicates`。ディレクトリ全体を将来にわたって黙らせるため、UI からも Go の同期テストからも使われなくなった定数（本物の当たり）も出なくなります。直し方: Go の同期テストが読むファイルだけに絞るか、半年後の赤にする判断（`knip-ci-red-decision`）の論点に加える。
  - **低-5** `scripts/devcontainer-supplychain-prompt.sh:47-59`。`npm install -g pkg@latest` は `@` を含むため「版固定」と出ます。1 行に複数のパッケージがある場合は、1 つの項目としてまとめて判定されます。今の Dockerfile（:225 ・:232）には当たらないので、注記で足ります。whitelist の安全設計は崩れていません（読む ARG は `[A-Za-z_]+_VERSION` に限られ、その値は既に出力している `versions` と同じもの）。
  - **低-6** 完了報告の内部で数字が揃っていません。§1 の #3-3 は「同じ 3 行」、§4-3 は「同じ形の 4 行」で、実物は 4 行です。§9 の `baseline-update-message-same-type` も「同じ 3 行」と書いています。
  - **低-7** 完了報告 §2-2 ・§6-1 の型検査（`tsc --noEmit` ・`typecheck:e2e` ・`pnpm lint`）は「とも緑」とだけあり、`EXIT=` がありません（`rules-work-map.md` §2.4）。段 (ii) で必須の行ではありませんが、書くなら `EXIT=` を付けてください。§6-2 の「27 本のうち 24 本 EXIT=0」も 1 本ごとの EXIT がありません。
  - **低-8** `scripts/vuln-exclusions.tsv` の 3 行は行末がタブで終わっています。`.editorconfig` の `trim_trailing_whitespace = true` で消されても判定は変わりません（空＝期限なし）が、差分が出ます。気になるなら、期限なしの行は 7 列のままでよいとコメントに書く。

### 問題が無かった観点（見た／問題なし）

- 8 本の step のシェル: 見た／問題なし。`set -uo pipefail` でも `-e` は残りますが、`rc=0; bash … || rc=$?` で受けているので、1 本目の赤で止まりません。EXIT=2 も `-ne 0` で赤になります。`date +%s%N` の計算 ・`GITHUB_STEP_SUMMARY` も問題なし。
- 前提の step: 見た／問題なし。`command -v` が先にあり、3.11 未満なら `::error::` を出して exit 1 になります。8 本のうち python3 を使うのが 5 本というのは、各スクリプトの冒頭と一致します。
- 8 本が CI（shallow clone ・Go ・web なし）で動くか: 見た／問題なし。git は `ls-files` と `rev-parse` しか使わず、node_modules も要りません。
- docs だけの PR: 見た／問題なし。go-vet-build は `docs_only` で飛ばないので 8 本は回り、web-test は job ごと飛ぶので knip も回りません。どちらも報告どおりです。
- knip の step の `if:`: 見た／問題なし。`steps.pnpminstall` は `pr-checks.yml:514` に在ります。exit 0 ・1 ・それ以外のどれでも最後は `exit 0` です（低-1 を除く）。`knip.log` は `.gitignore` の `*.log` に当たり、後ろの step の `vitest.log` とも衝突しません。
- 期限の境界: 見た／問題なし。`[[ TODAY > expires ]]` なので当日は有効、翌日に期限切れになります。比べる両方が `YYYY-MM-DD` なら、ロケールの照合順序でも前後は正しく出ます。空は期限なしです。形の誤りは書式の誤りになり、CI では ERROR です。期限切れの ID は `EXCLUDED` に入らないため、「除外した」にも「一覧に在るが出ていない」にも並びません。
- 既存の振る舞い ・CI のモード: 見た／問題なし。expires が空の今の 3 行では判定は変わりません。ヘッダの note の文言は変わりましたが、`security-vuln.yml` ・`release.yml` はこの行を解析していません。
- `--self-test` が新しい分岐を踏むか: 見た／問題なし。8c は除外が外れたこと（`- GHSA-aaaa… [high]` が出る）まで見ています。15 passed / 0 failed。
- stop-test.sh の通常経路: 見た／問題なし。stdin ・`stop_hook_active` ・終了コード 0 ・systemMessage は変わっていません。`--self-test` は stdin を読む前に分岐します。`settings.json:62` と `.codex/hooks.json:57` は引数を渡しません。残っている `printf | jq` と `printf | tail` は、読み手が全部を読むので SIGPIPE の型ではありません。
- `check-go-test-count1.sh` の [H]（stop-test.sh が `make test-go` を呼ぶか）: 見た／問題なし（EXIT=0）。
- 規約の文書の 8 本の行 ・各スクリプトの冒頭に「CI に無い」という古い記述が残っていないか: 見た／問題なし。
- Stop フックとの重なりの記述（常に回す 3 ・web 3 ・migrations 2）: 見た／問題なし。`.claude/hooks/stop-checks.sh:33-36` の配列と一致します。
- 新規ファイルの deletions（教訓 `E-225`）: 見た／問題なし。`web/knip.json` と完了報告は追加だけです。
- 報告 §7 の stat: 見た／問題なし。全体の 608 + / 190 − から報告（343 行）と progress-log（5 行）を引くと 260 + / 190 − になり、一致します。
- `tmp/stop-checks-result.md`: 見た／問題なし。HEAD `282d83b` と一致し、緑・13 本・未実行なしです（完了報告には貼られていません）。

## 良かった点

- `ignore` ではなく `ignoreIssues` で export と型だけを抑え、使われないファイルと依存は引き続き出る形にしました。抑えすぎを実測（`accordion.tsx` が消えた）で見つけて避けています。
- 8 本の step を「EXIT=2 も赤」「1 本の赤で止めずに最後にまとめて落とす」にし、破壊確認（`NOTICE` と参照を同時に壊す ・PATH から python3 を外す）で実際に確かめています。前提の step が説明なしに落ちていた点も自分で見つけて直しています（`5b289d3`）。
- `stop-test.sh` の自己検査に約 300KB の長い入力を入れ、直す前の形で赤になることを示しています。
- 期限の当日と翌日の境界を自己検査に明示し、出ていない ID の期限切れも WAIT にしています（容認の見直しの合図を黙らせない）。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認 ・パフォーマンス ・実機テストは別途実施が必要。
- GitHub Actions の実際の run（knip の取得、python3 の版、picocolors の色付け）は見ていません。手元で `CI=true` を付けて knip を回したところ、ANSI のエスケープは出ませんでした。
- テスト全数（go test ・pnpm test ・make e2e）は指示どおり回していません。報告の `{{…}}` は対象外としました。
- 自分で回したもの（コマンドと EXIT=）。作業ツリーは前後で HEAD `282d83b` ・`git status --porcelain` 0 行のままです。
  - `bash scripts/check-code-doc-refs.sh` EXIT=0 ／ `check-doc-refs.sh` EXIT=0 ／ `check-public-snapshot.sh` EXIT=0 ／ `check-import-order.sh` EXIT=0 ／ `check-browser-storage-keys.sh` EXIT=0 ／ `check-ui-japanese-literals.sh` EXIT=0 ／ `check-migration-license.sh` EXIT=0 ／ `check-third-party-attribution.sh` EXIT=0
  - `bash scripts/check-artifact-integrity.sh` EXIT=0 ／ `check-progress-log-index.sh` EXIT=0 ／ `check-actions-sha-pin.sh` EXIT=0 ／ `check-go-test-count1.sh` EXIT=0
  - `bash scripts/check-md-emphasis.sh`（全体）: 49 行、ベースラインどおり。ファイル指定 4 本の検出 0 ・0 ・1 ・2 行は、いずれも既存の行。`check-doc-inventory.sh`: 型に無いファイルなし
  - `bash .claude/hooks/stop-test.sh --self-test` EXIT=0（7 件合格）
  - `bash scripts/app-build-supplychain-check.sh --self-test` EXIT=0（15 passed / 0 failed）
  - `bash scripts/devcontainer-supplychain-prompt.sh`（標準出力だけ）: 正常に出力
  - `cd web && pnpm dlx knip@6.44.0 --no-progress --reporter compact` EXIT=1（指摘 12 件。報告と一致）。`CI=true` を付けても同じで、ANSI なし
  - 旧形 ・新形の判定の再現（`bash -c` でメモリ上のみ）: 旧形 `go=0` ×5、新形 `go=1`
  - TSV の 2 段の read の再現（`bash -c` でメモリ上のみ）: 7 列目が空 → `expires=[]`（中-1 の根拠）
