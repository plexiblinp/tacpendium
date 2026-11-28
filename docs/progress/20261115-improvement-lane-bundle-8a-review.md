# 改善レーン 束 8a レビュー報告

| 項目 | 内容 |
|------|------|
| 文書種別 | レビュー報告 |
| 対象 commit | `db0115e`（`chore(improvement/8a): shellcheck ・actionlint ・zizmor を CI に入れ、指摘を 0 件へ`）。親 `3decd02` |
| 投入プロンプト | `docs/handover/session-prompts/20261115-improvement-lane-bundle-8a.md`（`---- ここから ----` 以降） |
| 日付 | 2026-11-16 |
| レビュアー | 独立のサブエージェント（コードは変更していない。本ファイルだけを作った） |

---

## §1 総評

**マージを止める「高」の指摘は無い。** 挙動の面では、shellcheck の直しは `cd` が失敗したときの経路を除いて挙動を変えていない。`persist-credentials: false` で壊れる step も見つからなかった。design-desk-guard のヒアストリング化も判定を変えていない（既存 29 件の `OK` の行は前後で一字一句同じ。新しい 2 件は旧実装で `NG`＝素通しになった）。lint job の取得の順（取得 → sha256 照合 → 展開）、pathspec、0 本で赤、`if:` 条件はいずれも正しい。

**直してほしいのは「中」の 2 件。**

- **M-1**: `.github/zizmor.yml` の除外が行番号（`release.yml:111`）で書かれている。⇒ `release.yml` の 111 行より上に 1 行足すだけで lint job が赤になる（手元で再現した）。
- **M-2**: zizmor 1.32.0 は、同じコミットで書いた「公開から 2 週間以上たった最新の安定版」という規則を満たしていない。

残りは低 ／ 情報（注記の正確さ、取りこぼしの候補）。

---

## §2 指摘

### M-1（中）zizmor の除外が行番号で書かれており、無関係な編集で CI が赤になる

- **ファイル:行**: `.github/zizmor.yml:12`（`- release.yml:111`）
- **事実**: zizmor の ignore は `ファイル名:行` の形で、111 行目のちょうどその位置にだけ効く。`release.yml` の写しの 10 行目にコメントを 1 行足して zizmor 1.32.0 を回すと、`help[self-repository]` が戻って **exit 12（赤）** になった（§3-6）。
- **なぜ問題か**: `release.yml` は長いコメントの注記が多く、よく直されるファイルである。111 行より上でコメントを 1 行直すだけで、PR の lint job が `self-repository` で赤になる。直した人は無関係な指摘に見えて原因を追うことになる。行が逆向きにずれて別の行に当たる場合も、規則名が `self-repository` に限られるため危険の見逃しにはならない。ただし偽の赤を生む作りになっている。
- **直し方の案**: (a) `- release.yml`（行を書かず、この規則をファイル全体で除外する）。`release.yml` の中で自リポジトリの再利用ワークフローを呼ぶのは vuln-gate の 1 か所だけであり、除外の範囲は実質同じになる。(b) 行で書き続けるなら、`release.yml` の 111 行目の手前に「この行の位置は `.github/zizmor.yml` が持つ」と注記する。**推し＝(a)**。

### M-2（中）zizmor 1.32.0 が、同じコミットで書いた「2 週間」の規則を満たしていない

- **ファイル:行**: `docs/process/rules-dependency-policy.md`「開発の道具」節の表の zizmor の行と、その下の注記（「★版の選び方＝公開から 2 週間以上たった最新の安定版」）／ `.github/workflows/pr-checks.yml` の job `lint` の `env`（`ZIZMOR_VERSION: "1.32.0"`）
- **事実**: PyPI の記録では、zizmor 1.32.0 の upload は **2026-11-02T23:30Z**。採用日（2026-11-15）の時点で約 12 日、本レビューの日（2026-11-16）でも約 13 日であり、2 週間に届いていない。PyPI 上の 1 つ前の安定版は **1.31.1（2026-10-15）**。knip のほうは同じ規則で 6.45.1（5 日）を避けて 6.44.0 を採っており、扱いが揃っていない。
- **なぜ問題か**: 規則と、その規則を書いた同じ表の行が食い違っている。後で読む人は「どちらが正しいのか」を判断できない。
- **直し方の案**: (a) 1.31.1 へ下げる。その場合は sha256 を取り直し、1.31.1 でも指摘の数が同じ（直した 23 件 ＋ 除外 1 件）かを確かめる。(b) 1.32.0 を残すなら、表か注記に「規則の例外。理由＝…、開発者の承認＝…」を書く（Plan の承認で版を承認済みなら、その引用でよい）。推測: 1.32.0 の採用は Plan で承認されている可能性があるが、完了報告がまだ無いため確かめられなかった。

### L-1（低）`release.yml` のキャッシュの注記の理由が不正確

- **ファイル:行**: `.github/workflows/release.yml:247-250`（「Actions のキャッシュは PR の run でも書ける(pr-checks.yml の go-test が保存する)。配布物を、PR 由来の中身で復元された…から組まない」）
- **事実**: GitHub Actions のキャッシュの範囲は ref ごとである。run が復元できるのは「自分の ref」と「既定ブランチ」のキャッシュだけ。PR の run が保存したキャッシュ（`refs/pull/N/merge` の範囲）は、タグの run からは復元できない。
- **なぜ問題か**: キャッシュを切る判断そのものは正しい（zizmor の cache-poisoning の型。既定ブランチのキャッシュは main への push の run や nightly が書く）。ただし、理由として書かれた経路が実際の経路と違う。後で「PR の範囲は隔離されているから戻してよい」という誤った判断を招きうる。
- **直し方の案**: 「タグの run は既定ブランチ（main）のキャッシュを復元できる。main のキャッシュは別のワークフロー（pr-checks の push の run ・nightly）が書くので、リリースの入力に混ぜない」へ書き換える。

### L-2（低）`pr-checks.yml` 冒頭の「4 job」「4 か所」が、lint の追加で古くなった

- **ファイル:行**: `.github/workflows/pr-checks.yml:41`（「非公開の開発リポでは 4 job とも `if:` で skipped」）・`:47`（「公開リポの名前を変えたらここ(4 か所)も直す」）
- **事実**: 新しい job `lint` も `github.repository == 'plexiblinp/tacpendium'` を持つ（`:552`）。公開リポの名前を書いた箇所は 5 か所になった。lint 自身の注記（「他の 4 job と同じ条件」）は正しい。
- **なぜ問題か**: リポジトリ名を変える人が冒頭の「4 か所」だけを直すと、lint の 1 か所が残る。
- **直し方の案**: 冒頭を「5 job」「5 か所」へ直す（または「`plexiblinp/tacpendium` を grep」へ）。

### L-3（低）`check-migration-license.sh` の `local form` を消しただけで、`label` ・`stmt` が大域に漏れたまま

- **ファイル:行**: `scripts/check-migration-license.sh:405`（`while IFS='|' read -r label stmt; do`。旧 `:405` の `local form` を削除）
- **事実**: 旧の `local form` は使われない変数の宣言だった（SC2034）。消した結果、ループの `label` ・`stmt` は関数内で `local` を持たない（旧でも持っていなかった）。今の挙動は変わらない（自己検査は合格、§3-5）。
- **なぜ問題か**: 旧の `local form` は「ループの変数を局所にする」意図の書き損じだった可能性が高い（推測）。消すだけでは意図が失われる。同じ関数で後から `label` を使う検査を足すと衝突しうる。
- **直し方の案**: `local label stmt` に置き換える（SC2034 も出ない）。`check-change-number-sync.sh` の `local label` は、本当に使われていない（`run_pos` は `$1` を使う）ので削除のままでよい。

### L-4（低・範囲外の申し送り）`stop-test.sh` に同じ SIGPIPE の型が残っている

- **ファイル:行**: `.claude/hooks/stop-test.sh:24-26`（`set -uo pipefail` の下の `printf '%s\n' "$changed" | grep -Eq …`）
- **事実**: 束 7 と本束で、ガードの 4 本はヒアストリングへ直った。`stop-test.sh` は同じ形のまま残っている。変更ファイルの一覧が約 64KB を超えると、`grep -q` が先に終わって `printf` が 141 で落ちる。そのとき `&&` の右が走らず、テストが回らない側へ倒れる。
- **なぜ問題か**: ガードではなく非ブロックのフックなので、実害は「テストが黙って回らない」に限られる。それでも、本束が直した型の取りこぼしである。
- **直し方の案**: 本束では直さない（投入プロンプトの範囲外）。設計伝達レポート §4 に followup の原稿を 1 行書く（例: `stop-test-grep-q-sigpipe`）。

### I-1（情報）`.devcontainer/*.sh` の 3 本は lint の対象の外

- **ファイル:行**: `.github/workflows/pr-checks.yml:602`（`git ls-files -z -- 'scripts/*.sh' '.claude/hooks/*.sh' '.codex/*.sh'`）
- **事実**: 追跡されている `*.sh` のうち `.devcontainer/init-firewall.sh` ・`.devcontainer/verify-env.sh` ・`.devcontainer/mobile-preview/preview.sh` が対象に入っていない。投入プロンプトの対象の指定どおりである。今は `-S warning` で 0 件だった（§3-2）。
- **なぜ書くか**: 対象を広げるかは開発者の判断。広げるなら pathspec に 1 つ足すだけで済む。公開の写しでは `.devcontainer/**` が DENY であり、公開リポの run ではどちらでも同じになる。

### I-2（情報）`pr-checks.yml:351` の go-test の Job summary に `${{ }}` が残る

- **事実**: go-vet-build の Job summary は env へ移した（`:250-257`）。go-test の Job summary（`:351`）には同じ形の式が残っている。zizmor の既定の persona では出ず、pedantic で `help[template-injection]` として出る。中身は真偽の比較と文字列の定数だけであり、注入の経路にはならない。
- **なぜ書くか**: `:250` の注記（「steps の出力は env で渡す」）と書き方が揃っていない。揃えるかは任意。

### I-3（情報）`release-targets.sh` のファイル全体の `disable=SC2034` は意図どおり効いている。一方で文書の書き方と揃っていない

- **事実**: 旧版は 9 件（32 行目〜115 行目）の SC2034 を出す。新版は 0 件。指示行を消すと 9 件に戻る。⇒ 指示はファイル全体に効いている（§3-3）。抑えるのは SC2034 だけであり、他の警告は残る。
- **なぜ書くか**: `rules-machine-checks.md` の lint の表は、除外の置き場を「行の注記 `# shellcheck disable=SCxxxx` ＋ 理由」としている。ファイル全体の注記という例外の形は書かれていない。また、将来このファイルに関数を足して本当に使われない変数ができても、出なくなる。表に「source される定数ファイルはファイル先頭で SC2034 だけを抑える」と 1 行あると親切。

### I-4（情報）CI の実物の run は本レビューでは確かめていない

- **事実**: 手元では、同じ版の道具（一時領域にあるもの）を job の `run:` と同じ引数で回し、3 本とも exit 0 だった（§3-2）。ただし `ubuntu-24.04` ランナーでの `python3 -m venv` ・`pip install --require-hashes --only-binary=:all:` の成否と、`GITHUB_PATH` の先頭への追加で、ランナーに入っている shellcheck より取得した 0.11.0 が優先されることは、実物の run でしか確かめられない。
- **なぜ書くか**: 投入プロンプトの完了条件（「CI の実物」）。完了報告に run の URL か出力を貼ること。

### I-5（情報）文書の版 ・日付 ・ライセンスの照合

- zizmor 1.32.0: PyPI の license は `MIT`、`requires_dist` は無し（依存 0）、`manylinux_2_28_x86_64` の wheel の sha256 は env の値と一致した。x86_64 の manylinux の wheel は 1 本だけなので、pip が別の wheel を選ぶことは無い。
- knip 6.44.0: npm の公開は 2026-10-29、license は `ISC`。6.45.1 は 2026-11-11 で、文書の「5 日」は採用日 2026-11-15 から見て合う（4〜5 日）。
- shellcheck ・actionlint: 一時領域にある tar.xz ・tar.gz の sha256 は env の値と一致した。actionlint の中のバイナリの mtime は 2026-03-30 で、文書の公開日と合う。shellcheck の表の行には公開日が書かれていない（推測: 0.11.0 は 2025-08-04。中のバイナリの mtime から）。他の行と揃えるなら書き足す。
- 文書の版: `rules-machine-checks.md` 1.10.0 ・`rules-dependency-policy.md` 1.5.0 は、どちらも履歴の先頭に正しく積まれていた。

### I-6（情報）install の step の `mkdir -p "$T" && cd "$T"`

- **事実**: `set -e` は、`&&` の並びのうち最後でないコマンドの失敗では止まらない。`mkdir` が失敗すると、`cd` されないまま作業ディレクトリで curl が走る。
- **なぜ書くか**: 実害は無い。照合は通り、続く `mv … "$T/shellcheck"` が失敗して step が赤になる。気になるなら `mkdir -p "$T"; cd "$T"` の 2 文に分ける。

---

## §3 確かめたこと

1. **差分の全体**: `git show db0115e --stat`（40 ファイル ・+225/−48）・`git diff db0115e~1 db0115e`（`.github/` ・`scripts/` ・`.claude/` ・`docs/`）を全部読んだ。投入プロンプトも読んだ。
2. **CI と同じ引数での 3 本**（一時領域の道具。再取得していない）:
   - `shellcheck -S warning -f gcc` を `git ls-files -z -- 'scripts/*.sh' '.claude/hooks/*.sh' '.codex/*.sh'` の **60 本**に → exit 0。`.devcontainer` の 3 本も別に回した → exit 0。
   - `actionlint -color -shellcheck=<0.11.0> -pyflakes=` → exit 0。
   - `zizmor --offline --config .github/zizmor.yml --format=plain .github/workflows/` → `No findings`（1 ignored, 6 suppressed）・exit 0。`--persona=pedantic` では 6 件（template-injection 4 ・undocumented-permissions 2。どれも help）。`--no-config` では `release.yml:111` の `self-repository` が low として出て exit 12。
3. **shellcheck の直しの挙動**:
   - `cd "$ROOT" || exit 2` の 26 件は、失敗の経路だけが変わる（`set -uo` の下で、旧は別のディレクトリのまま続行していた）。`app-build-supplychain-check.sh` だけは `|| exit 1` で、同じスクリプトの ERROR＝exit 1 の規約に合う。
   - `observe-scale-scan.sh` の `cd "$ROOT"` は `set -euo` の下なので直さなくてよい（shellcheck も出さない）。`GOPATH_DIR` への分離（SC2155）は、`|| echo` があるので `set -e` の下でも同じ値になる。`read -r h _ p2` は旧 `p1` が未使用なだけで、`p2` の中身は同じ。
   - `collect-doc-refs.sh` の case: `*/*` は `../x` にも当たる。⇒ 旧の `../*` は届かない枝であり、削除で挙動は変わらない。
   - `release-targets.sh`: 旧版 9 件 → 新版 0 件。指示行を消した写しでは 9 件（ファイル全体に効いている）。
   - 破壊確認: `check-doc-refs.sh` の写しで `|| exit 2` を外す → SC2164 で exit 1。
4. **`persist-credentials: false`**: 全ワークフローで `git fetch|pull|tag|ls-remote|submodule` ・`git push` の後続の step を grep した → 無し。`release.yml` は、タグの取得を checkout 自身（`fetch-depth: 0` ・`fetch-tags: true`。checkout は資格情報の保存とは別にトークンで取得する）で行う。その後は `git cat-file` ・`git verify-tag`（ローカルのみ）と `gh release create --verify-tag`（`GH_TOKEN`）だけ。⇒ 壊れる step は無い。
5. **軽い検査**: `bash scripts/check-artifact-integrity.sh` → 違反なし ／ `bash scripts/check-change-number-sync.sh --self-test` → 合格 ／ `bash scripts/check-migration-license.sh --self-test` → 合格。`go test` ・`pnpm test` ・`observe-scale-scan.sh` は指示どおり回していない。
6. **zizmor の除外の脆さ（M-1）**: ワークフロー 5 本と `zizmor.yml` を一時領域へ写した。写しのままで exit 0。`release.yml` の 10 行目に 1 行足すと `help[self-repository]` ・exit 12。
7. **design-desk-guard**:
   - `bash .claude/hooks/design-desk-guard.sh --self-test` → 合格（OK 31 行 ＝ allow 12 ・block 19。`run_case` の数を grep で数えた値と一致）。
   - 旧版の `decide()` に新版の `self_test()` を差し込んだ写しでは、新しい 2 件が `NG 期待=block 実際=allow`（不合格）。⇒ 長い入力のケースは旧実装を捕まえる。
   - 旧版の自己検査の `OK` 行と、新版の `OK` 行から複数行の 2 件を除いたものを `diff` → 差分 0（許す ・止める形は不変）。
   - ヒアストリングは末尾に改行を 1 つ足す。足されるのは空の行だけであり、判定の正規表現（`git([[:space:]]|$)` ・マーカー名 ・`\.\.` ・SCOPE_RE）は空の行に当たらない。⇒ 判定は変わらない。verb の抽出（`printf | grep -oE | sed` のプロセス置換）は `grep -o` が全部を読むので SIGPIPE の型ではなく、直さなくてよい。
   - bash 5.2.21 で、`TMPDIR=/nonexistent` の下でも 300KB のヒアストリングが正しく当たることを確かめた（一時ファイルを作れないことによる素通しは起きない）。
8. **lint job の手順**: curl → `sha256sum -c` → `tar` の順（照合の前に展開しない）。zizmor は `--require-hashes` で、照合の前に入らない。`git ls-files` の pathspec の `*` は `/` をまたぐ（`.claude/*.sh` で `.claude/hooks/*.sh` が出ることで確かめた）。⇒ `scripts/*.sh` は下の階層も拾う（今は下の階層に `.sh` は無い）。0 本の場合は `::error::` を出して exit 1。`if:` は go-vet-build と同じ式。公開の写しの manifest は `.github/**` ・`scripts/**` ・`.claude/**` を ALLOW にしているので、公開リポでも `.github/zizmor.yml` と対象のファイルがそろう。
9. **外部の照合**（公開の registry の API。個人の情報は送っていない）: PyPI `zizmor` 1.32.0 ／ 1.31.1 の upload の日時と wheel の sha256、npm `knip` 6.44.0 ／ 6.45.1 の公開日と license。
10. **リポジトリの状態**: `git status --short` → 本ファイルの追加だけ（作成の後）。参照系以外の git は打っていない。

---

*以上。*
