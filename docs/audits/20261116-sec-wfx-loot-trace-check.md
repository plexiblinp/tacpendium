# wfx-loot の痕跡の確かめ（2026-11-17 実施）

- 依頼: `docs/handover/session-prompts/20261116-sec-wfx-loot-trace-check.md`（`2e4e582`）
- 実施ブランチ: `claude/sec-wfx-loot-trace-check-3oqqj3`（セッション開始時から claude/ ブランチの上に居たため `git switch -c` は打っていない。依頼にある `claude/sec-wfx-loot-trace-check` ではなく、セッションに割り当てられたこの名前へ push した）
- 見た時点の `origin/main` ＝ `0ca2834b01d4d5d85a0bb639d700f773135e4c80`（2026-11-17 13:48:19 +0900）。作業木の HEAD もこれと同じである
- 前段: `git fetch origin` 済み ／ `bash scripts/check-artifact-integrity.sh` は「違反なし」（exit 0）
- 本作業はコード ・ワークフロー ・設定 ・依存 ・ブランチを一切変えていない

## 1. 開発者に頼むこと（セッションからは見られない）

GitHub の画面で次の 3 つを見てください。

1. PR の一覧（閉じたものも含む）に「docs: dependency audit notes」という PR が無いか。
2. Actions の実行番号の欠番。ワークフロー（`nightly-crossbuild` ・`pr-checks` ・`release` ・`secret-scan` ・`security-vuln`）ごとに、実行の番号が飛んでいないか（攻撃者は実行ログを消す）。
3. リポジトリの設定の Deploy keys ・Webhooks ・Actions の秘密情報の一覧に、覚えの無いものが無いか。

加えて、本セッションの git 履歴は浅い（§3）ため、2026-11-05 より前のコミットは見ていない。直近 60 日の全数を確かめるなら、手元の完全なクローンで §2 の #2〜#5 のコマンドを回してください。

## 2. 見た痕跡ごとの結果

| # | 痕跡 | 見方 | 件数 | 当たったもの |
|---|---|---|---|---|
| 1 | ブランチ `wfx-docs` ・`chore/<英数 8 桁>` ・`ci-check-<数字 4 桁>` | `git branch -r` の全数と `git ls-remote --heads origin` を突き合わせ、`^(wfx-docs\|chore/[A-Za-z0-9]{8}\|ci-check-[0-9]{4})$` で照合。`wfx` ・`chore/` ・`ci-check` の緩い照合も併用 | 0 件 | なし。今あるリモートのブランチはサーバ側で 26 本（`main` 1 本 ＋ `claude/` 25 本）。`git branch -r` は 27 本を出すが、差の 1 本は本セッションのブランチ（push 前に追跡参照だけが在った）である |
| 2 | コミット件名「ci: refresh build cache」「chore: add ci helper」「chore: add dependency audit workflow」「ci: restore」「ci: cleanup」 | `git log --all --format='%H %an <%ae> %ad %s'` の件名を 5 つと一致 ・前方一致で照合。語の部分一致（大文字小文字無視）も併用 | 0 件 | なし |
| 2' | 直近 60 日の、開発者 ・Claude 以外の作者のコミット | 全 454 コミットの作者 ・コミッタを集計 | 0 件 | なし。作者は `Claude <noreply@anthropic.com>`（354 件）と `plexiblinp <137599042+plexiblinp@users.noreply.github.com>`（100 件。うち 89 件はコミッタが `GitHub <noreply@github.com>`＝画面からのマージ）だけ。★見えた範囲は 2026-11-05 以降に限る（§3） |
| 3 | `.github/workflows/build-audit-*.yml` | `git log --all --name-only --format= -- '.github/workflows/'` に加え、全 454 コミットの木を `git ls-tree -r` で全部並べて照合 | 0 件 | なし。全履歴で `.github/workflows/` に在ったことのあるファイルは 5 つだけで、今の `main` の 5 つと同じ: `nightly-crossbuild.yml` ・`pr-checks.yml` ・`release.yml` ・`secret-scan.yml` ・`security-vuln.yml` |
| 4 | `.ci-*.sh` | #3 と同じ全木の走査で `(^\|/)\.ci-[^/]*\.sh$`、および `.ci-` で始まる名前全般を照合 | 0 件 | なし |
| 5 | `web/package.json` への `postinstall` の追加 | `git log --all -p -- web/package.json`（8 コミット）の差分行で `postinstall` を照合。加えて全コミットの木の全 `package.json` で `install` ・`preinstall` ・`postinstall` の scripts を照合 | 0 件 | なし。ルートに `package.json` は無い。今の `main` の `web/package.json` の `scripts` は下に逐語で示す |
| 6 | ワークフローが外へ送る形 | 今の `main` の `.github/workflows/*.yml` で `curl` ・`wget` ・URL ・`secrets.` ・`GITHUB_TOKEN` ・`GH_TOKEN` ・`toJSON(secrets` ・`printenv` ・`base64` を照合。全ブランチのワークフロー差分の追加行（`curl` ・`wget` ・`secrets.` ・`GITHUB_TOKEN`）も照合 | 外へ送る行は 0 件 | なし。下に該当の行を逐語で示す |

### #5 今の `main` の `web/package.json` の `scripts`

```json
{
 "dev": "vite",
 "build": "tsc -b && vite build",
 "preview": "vite preview",
 "test": "vitest",
 "lint": "tsc --noEmit",
 "typecheck:e2e": "tsc -p e2e --noEmit",
 "e2e": "playwright test"
}
```

### #6 今の `main` のワークフローで照合に当たった行（コメント行を除く）

`curl` はすべて GitHub のリリースからの取得（ダウンロード）で、版とチェックサムで固定されている。外への送信（アップロード ・POST）は無い。

```
.github/workflows/pr-checks.yml:589:          curl -fsSL "${CURL_RETRY[@]}" -o "$SC_TAR" \
.github/workflows/pr-checks.yml:590:            "https://github.com/koalaman/shellcheck/releases/download/v${SHELLCHECK_VERSION}/${SC_TAR}"
.github/workflows/pr-checks.yml:594:          curl -fsSL "${CURL_RETRY[@]}" -o "$AL_TAR" \
.github/workflows/pr-checks.yml:595:            "https://github.com/rhysd/actionlint/releases/download/v${ACTIONLINT_VERSION}/${AL_TAR}"
.github/workflows/secret-scan.yml:62:          BASE="https://github.com/betterleaks/betterleaks/releases/download/v${BETTERLEAKS_VERSION}"
.github/workflows/secret-scan.yml:70:          curl -fsSL "${CURL_RETRY[@]}" -o "$ARCHIVE" "$BASE/$ARCHIVE"
.github/workflows/secret-scan.yml:71:          curl -fsSL "${CURL_RETRY[@]}" -o checksums.txt "$BASE/checksums.txt"
```

秘密情報 ・トークンの参照は次の 3 行だけで、いずれも `github.token` を `gh` 用の環境変数に渡す形である。`secrets.` の参照は 0 件。

```
.github/workflows/nightly-crossbuild.yml:86:          GH_TOKEN: ${{ github.token }}
.github/workflows/pr-checks.yml:106:          GH_TOKEN: ${{ github.token }}
.github/workflows/release.yml:498:          GH_TOKEN: ${{ github.token }}
```

用途は、`nightly-crossbuild.yml` が直前の実行の結論を引く判定（`Decide`）、`pr-checks.yml` が PR の変更ファイルを分類する段（`Classify changed files`）、`release.yml` がタグのときにリリースを作って資産を添付する段（`リリースを作って資産を添付する`）である。`pull_request_target` のトリガーは 0 件。

全ブランチのワークフロー差分で追加された `curl` の行は、上の取得の行と、その前の版（`curl -fsSL --retry 3 -o "$ARCHIVE" "$BASE/$ARCHIVE"` ・`curl -fsSL --retry 3 -o checksums.txt "$BASE/checksums.txt"`）とコメント行だけであった。

## 3. 見られなかったこと

- **git の履歴が浅い**（`git rev-parse --is-shallow-repository` が `true`。`.git/shallow` に 17 行）。全参照で見えたコミットは 454 件、日付は 2026-11-05〜2026-11-17、`origin/main` は 341 件で 2026-11-08 以降。⇒ #2 ・#2' ・#3 ・#4 ・#5 は**この範囲しか見ていない**。依頼の「直近 60 日」（2026-09-18 以降）のうち 2026-11-05 より前は見ていない。`git fetch --unshallow` は許可された取り込みの 5 つの形（`AGENTS.md` §10）に無いため打っていない。
- **消されたブランチ**は見られない。今あるリモートのブランチと、そこから辿れるコミットだけを見た（攻撃者がブランチを消していれば、その上のコミットはここに現れない）。
- PR の一覧 ・Actions の実行の履歴 ・Deploy keys ・Webhooks ・Actions の秘密情報の一覧は見ていない（`mcp__*` ・`gh api` は `AGENTS.md` §10 で deny）。§1 で開発者に頼んだ。
- タグ ・リリースの一覧は取っていない（当たりが無かったため、当たる期間のリリースを並べる必要が生じなかった）。
- `git ls-remote origin` の全参照の一覧（PR の参照 ・タグを含む）は、権限で拒否され取れなかった。`git ls-remote --heads origin` は取れた。

## 4. 結論

**見た範囲（2026-11-05 以降の全リモートブランチの履歴 ・今の `main` のワークフロー）では、痕跡は見つからなかった。** 6 項目すべて 0 件である。

ただし §3 のとおり 2026-11-05 より前の履歴と GitHub の画面側（PR ・Actions の実行 ・設定）は見ていない。§1 の 3 つと、完全なクローンでの再走査を開発者に頼む。そこで当たった場合の次の手は依頼のとおり＝(1) ワークフローに届く秘密情報をすべて再発行する、(2) 当たったコミットの日時以降に `release.yml` が作った配布物を疑う（開発者の手番）。

### 再走査のコマンド（完全なクローンで）

```bash
git fetch origin
git branch -r | grep -E 'origin/(wfx-docs$|chore/[A-Za-z0-9]{8}$|ci-check-[0-9]{4}$)'
git log --all --since=2026-09-18 --format='%H %an <%ae> %ad %s' | grep -E ' (ci: refresh build cache|chore: add ci helper|chore: add dependency audit workflow|ci: restore|ci: cleanup)'
git log --all --since=2026-09-18 --format='%an <%ae>' | sort | uniq -c
git log --all --name-only --format= | grep -E 'build-audit-|(^|/)\.ci-[^/]*\.sh$'
git log --all -p -- web/package.json | grep -E '^\+.*postinstall'
```
