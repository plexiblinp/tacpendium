# 実行環境・コマンド（`AGENTS.md` §11 の本文）

| 項目 | 内容 |
|------|------|
| 文書ID | RULES-COMMANDS-AND-ENV |
| 文書種別 | **規約の分冊**（`AGENTS.md` §11 の本文。**正本は本書**。`AGENTS.md` §11 は見出しと 1〜2 行のポインタだけを持つ） |
| バージョン | **1.2.0**（2026-11-30。1.2.0＝`D-1419`：「作業ツリーに置くもの」の節＝相乗りは `_sidecar/` の下 ・`tmp/` に `.go` を置かない）／ **1.1.1**（2026-10-16。1.1.1＝改善レーン（見直し 1 回目の束）：節番号の注記の「754 箇所」を「数百箇所」へ＝数は書かない。1.1.0＝2026-09-23。1.0.0＝2026-09-22） |
| 由来 | 改善レーン 束 C 完了報告 §4-2（段 B＝ルールの分冊。方式＝オンデマンド・ポインタ）／ 開発者決定 2026-09-22（置き場＝`docs/process/rules-*.md`。`docs/rules/` 新設・`AGENTS.md` 内小節・`.claude/rules/` は不採用） |
| **いつ読むか** | **サーバやテストを起動する前・E2E を絞り込む前**（**`playwright` を直接叩かない**）**・パッケージを操作する前・承認プロンプトが続くとき** |
| 節番号 | **`AGENTS.md` §11 の番号は凍結されている**（数百箇所の `CLAUDE.md §N` 参照を壊さないため）。本書へ移しても §11 という呼び方は変わらない |
| 改訂 | 自由改訂（CHANGE 不要の運用文書）。内容を直すときは本書を直す。`AGENTS.md` 側には書き足さない（`E-76`＝同じ情報を 2 か所に持つと必ずドリフトする） |

> **なぜ分冊したか**——`AGENTS.md` は毎ターン全文が文脈に載る。コマンド一覧は「実際に打つ手番」にだけ要る。
> **Codex も本書を読める**（普通の相対パス参照。`.claude/rules/` や `web/CLAUDE.md` のように Codex から見えなくなる置き場は避けた＝followup `web-claude-md-codex-invisibility` の型を再生産しない）。

---

### 開発時に頻用するコマンド

```bash
# バックエンド開発サーバー
go run ./cmd/tacpendium

# フロントエンド開発サーバー
cd web && pnpm run dev

# ビルド(M1 で Makefile 作成後)
make build

# テスト
go test -count=1 ./...   # ★-count=1 を外さない(キャッシュの緑で空振りする。M45-02)。make test-go も同じ形
cd web && pnpm test

# Vitest(触ったファイルに関係するものだけ。段 (i) 作業中＝docs/process/rules-work-map.md §3.2)
make test-web-related F=src/lib/browser-storage.ts

# E2E の spec を画面(ルート)から引く(rules-work-map.md §3.3)。出た make e2e-only 行を回す
bash scripts/e2e-specs-for-route.sh /trash

# E2E(全数)
# ★M45-02 から: 再試行で通ったテスト(flaky)が 1 件でもあれば非 0 で終わる(failOnFlakyTests)。
#   末尾の「N flaky」とその spec 名で数える。終わりにポートが空いたかを確かめる
#   (scripts/e2e-ports-free.sh。残れば PID を出して非 0)。ビルドは make e2e-build を
#   webServer が呼ぶ(手で呼ぶ必要は無い)。本番と同じ embed 配信を通る spec が 1 本含まれる。
# ★改善レーン 束 3 から: make e2e / e2e-only は Playwright を pnpm を挟まずに呼ぶ。
#   途中で止めた(SIGINT)ときに非 0 で終わる(`pnpm e2e` は「N interrupted」でも 0 を返す)。
make e2e

# E2E(絞り込み)。★`pnpm exec playwright test <pattern>` を直接叩かないこと ——
# `PW_EXECUTABLE_PATH` が渡らず、UI を使う spec が
# `Executable doesn't exist ...` で全滅する(M24-09d / D-599)。
make e2e-only P=combo-crud
make e2e-only P="m24-13 -g 保存"
# 複数の spec は空白で区切る。★`P="a|b"` は Makefile の中でパイプになり 1 本も走らない(e2e-only は `|` を見つけると止まる。改善レーン 束 8b)
make e2e-only P="m54-01 m47-04"
# flaky の調べ方(再試行を切って繰り返す。M45-02)
make e2e-only P="m31-02-tag-field-drag --repeat-each=20 --retries=0"

# E2E の spec の型検査(Playwright は型を見ずに変換する。M45-02。PR の CI でも回る)
cd web && pnpm typecheck:e2e

# デバッグビルド(debug API を有効化)
go build -tags=debug -o tacpendium ./cmd/tacpendium
```

**パッケージマネージャ:** フロントエンドのパッケージ管理は **pnpm 10 系(10.34.8)** を使用する(npm/yarn は使わない)。`web/package.json` に `"packageManager": "pnpm@10.34.8+sha512.…"` フィールドが設定されている(corepack と pnpm 本体はこの版へ自動で切り替わる。`M53-05`)。pnpm 10 は依存のビルドスクリプトを既定で走らせないため、許す依存を `web/package.json` の `pnpm.onlyBuiltDependencies` に挙げている(今は `esbuild` だけ)。`web/pnpm-lock.yaml` がコミット対象、`package-lock.json`/`yarn.lock` は `.gitignore` で除外。`npx` の代わりに `pnpm dlx` を使うこと。

### マイグレーション

アプリ起動時に自動適用(`golang-migrate` を `internal/infra/migration/` 経由で実行)。

### 参照系コマンドの事前許可

`awk`、`sed`、`sort`、`uniq`、`cut`、`tr`、`xargs`、`jq`、`ps`、`tee`、`column`、`go version`、`go env` 等の参照系コマンドは `.claude/settings.json` の allow リストに登録済み。これらは承認なしで実行できる。承認プロンプトが続く場合は settings.json の allow リストの不足を疑い、`/fewer-permission-prompts` スキルを実行して洗い出すこと。

### 作業ツリーに置くもの（相乗りのプロジェクト ・作業用のファイル）

【2026-11-30・`D-1419`】Go の `./...` は、go.mod を持たない下位のディレクトリを本体のモジュールの一部として読む（`.gitignore` は見ない）。⇒ 作業ツリーに置いた別物が `go test ./...` ・`go vet ./...` ・`/app_build_check` の govulncheck を赤にする（実例＝相乗りの `tacpendium-comboauction/` の中の go.mod の無いディレクトリ ・`tmp/` の下の証拠フォルダの `.go`）。

- **相乗りの別プロジェクトは `_sidecar/` の下に置く**（Go は `_` ・`.` で始まるディレクトリと `testdata` を読まない。`.gitignore` の `/_sidecar/` で git からも外れる）。新しく相乗りを足すときも同じ。**例外は `combomgr-importer/`**＝`/precheck_seed_data` が `combomgr-importer/dist` を最初に探すので直下に残す（自分の go.mod を持つ別モジュールなので `./...` に入らない）。
- **`tmp/` に `.go` を置かない。** 置くなら `tmp/_<名前>/` の下（`_` で始まるディレクトリ）にするか、そのディレクトリに go.mod を置く。調べ ・証拠のために Go のファイルを写すときも同じ。
- 直下に新しいディレクトリを足したら、`go list -e -f '{{.Dir}}' ./...` に本体以外のパスが混ざっていないかを見る。

---

*以上。配置 `docs/process/rules-commands-and-env.md`。正本は本書。`AGENTS.md` §11 はポインタ。*
