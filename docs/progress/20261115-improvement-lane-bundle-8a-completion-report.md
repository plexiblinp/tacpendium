# 改善レーン 束 8a 完了報告（検査と CI＝shellcheck ・zizmor ・actionlint ・knip ／ 設計卓のガードの SIGPIPE）

| 項目 | 内容 |
|------|------|
| 投入プロンプト | `docs/handover/session-prompts/20261115-improvement-lane-bundle-8a.md` 1.0.0（`D-1351`） |
| 着手日 | 2026-11-16（ファイル名の日付は投入プロンプトの指定どおり 20261115） |
| 起点 | `3decd02`（main。PR #486 ・#487 のマージを含む。`grep -n 'D-1351' docs/process/parallel-board.md` は 3 行＝届いていることを確かめた。着手時の `check-artifact-integrity.sh` は「違反なし」） |
| 作業ブランチ | `claude/eager-franklin-th5kqu`（★セッションの開始時から `claude/` ブランチの上にいた＝`git status -sb` の先頭が `## claude/eager-franklin-th5kqu`。投入プロンプトの「`main` ・detached なら `git switch -c claude/improvement-lane-bundle-8a`」に当たらないため switch していない。push もこのブランチへ） |
| 実行環境 | クラウド（Claude Code on the web ・Go 1.26.10 ・pnpm 10.34.8）。GitHub の API（`api.github.com`）は 403 で閉じていた。releases の取得 ・PyPI ・npm ・proxy.golang.org は通った |
| 追跡 | 裁定 `D-1351` ・followup `shellcheck-ci-warning-level` ・`design-desk-guard-grep-q-sigpipe` ・`security-actions-sha-pin-and-sbom-scan`（ワークフローの静的検査の部分）・`process-audit-defer-list`（Q4） |

> 武装していない。`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`internal/` ・`cmd/` ・`migrations/` ・`web/src` ・`go.mod` ・`web/package.json` は 0 行（§7）。新しい道具は CI の job が取得するだけで、リポジトリの依存には入れていない。

---

## 0. Plan の承認（引用）

Plan Mode で計画（`/root/.claude/plans/refactored-hopping-pony.md`）を示し、ExitPlanMode で承認を求めた。計画の §6 の提案（表）を逐語で引く：

> | 道具 | 版（公開日） | ライセンス（原文で確認） | 入れ方（CI） | チェックサム | 1 段の時間（手元実測） |
> |---|---|---|---|---|---|
> | shellcheck | **0.11.0**（PyPI `shellcheck-py` 最新も 0.11.0.1） | **GPL-3.0**（`LICENSE.txt`「GNU GENERAL PUBLIC LICENSE Version 3」）。製品にリンク ・同梱しない開発の道具＝`D-1330` で許可済み | `curl` で releases の tar.xz → `sha256sum -c` → 展開 | 公式に無い ⇒ 取得値 `8c3be12b…7198`（tar.xz。試用の値と一致 ・PyPI wheel 内バイナリとバイト同一）を CI に直書き | 60 本 7.9 秒 |
> | actionlint | **v1.7.12**（2026-03-30。proxy.golang.org の @latest） | **MIT**（`LICENSE.txt`「the MIT License」） | releases の `linux_amd64.tar.gz` → `sha256sum -c` | 公式 `checksums.txt` の値 `8aca8db9…a3d8` と取得物が一致 ⇒ その値を CI に直書き | 0.2 秒 |
> | zizmor | **1.32.0**（2026-11-02。PyPI 最新・14 日経過） | **MIT**（wheel の `LICENSE`「The MIT License (MIT)」）。依存 0 | `python3 -m venv` → `pip install --require-hashes`（…wheel の sha256 `84a6acb9…2071`） | PyPI 記録の sha256 | 0.1 秒（`--offline`） |
> | knip | **6.44.0**（2026-10-29。最新 6.45.1 は 5 日で新しすぎるため 1 つ前を採る） | **ISC**（npm の `license`） | `cd web && pnpm dlx knip@6.44.0`（手元だけ。CI ・package.json に入れない） | pnpm の lockfile 無し実行（試し） | 7 秒 |

フックの直し（計画 (d)）は「`printf '%s' "$cmd" | grep -q…` 6 箇所をヒアストリングへ ・`--self-test` に長い入力 2 件 ・許す ・止める形は不変」。

**回答＝計画をそのまま承認（2026-11-16。「User has approved your plan」）。**

- ★Plan の zizmor の「14 日経過」は誤りだった＝公開 2026-11-02T23:30Z から採用まで約 12〜13 日（レビュー M-2）。版は承認どおり 1.32.0 に据え置き、`rules-dependency-policy.md` に基準の例外として書いた（§5）。
- 計画からの変更＝zizmor の要件ファイルを `.github/` に置く案をやめ、job の中で `$RUNNER_TEMP` に書く形にした（ファイルを 1 本減らすため）。それ以外は計画どおり。

---

## 1. 一覧

| # | 内容 | 結果 |
|---|---|---|
| #1 | shellcheck（`shellcheck-ci-warning-level`） | 警告 **42 → 0 件**。直した 29 本のスクリプトの `--self-test` と通常の実行の出力は前後で同じ（§2）。CI の job `lint` の 1 step（`-S warning`）。 |
| #2 | zizmor ・actionlint（Q1 ・Q2） | actionlint の初回は **0 件**。zizmor の初回は **23 件** ⇒ 22 件を直し、1 件を理由つきで除外（§3）。それぞれ CI の 1 step。 |
| #3 | knip（Q4・情報提供） | `pnpm dlx knip@6.44.0`：ファイル 3 ・依存 1 ・バイナリ 1 ・export 152 ・型 67 ・重複 1 組。**直していない ・CI に入れていない**（§4）。 |
| #4 | `design-desk-guard.sh` の SIGPIPE | 6 箇所をヒアストリングへ。自己検査は通す 12 ／ 塞ぐ 17 → **19**（長い入力 2 件）。直す前の形では新しい 2 件が NG（§6）。 |
| 文書 | | `rules-machine-checks.md` 1.10.0（CI の job `lint` の注記）・`rules-dependency-policy.md` 1.5.0（節「開発の道具」＝GPL-3.0 を許す理由） |

---

## 2. #1 shellcheck

**対象**＝`git ls-files -- 'scripts/*.sh' '.claude/hooks/*.sh' '.codex/*.sh'` の 60 本（`scripts/` 51 ・hooks 9 ・`.codex/` 0）。

| 型 | 件数 | 直し方 |
|---|---:|---|
| SC2164 `cd "$ROOT"` | 26 | `cd "$ROOT" \|\| exit 2`（25 本。直前の「git リポジトリ内で実行してください」と同じ exit 2）／ `app-build-supplychain-check.sh` だけ `\|\| exit 1`（同スクリプトの ERROR は exit 1） |
| SC2034 `release-targets.sh`（source される定数） | 9 | ファイル冒頭に理由 2 行 ＋ `# shellcheck disable=SC2034`（ファイル全体に効く） |
| SC2034 `check-change-number-sync.sh` の `local label` | 1 | 行を消した（関数の中で使っていない） |
| SC2034 `check-migration-license.sh` の `local form` | 1 | `local label stmt` に替えた（使っていない `form` の代わりに、`read` の受け手を関数に閉じた＝レビュー L-3） |
| SC2034 `observe-scale-scan.sh` の `read -r h p1 p2` | 1 | `p1` → `_` |
| SC2155 `export PATH="…$(go env GOPATH …)"` | 1 | `GOPATH_DIR=…` と `export` に分けた |
| SC2221 ・SC2222 `*/*\|../*)` | 2 | `*/*)` だけに（`../*` は `*/*` に含まれ、届かない枝だった） |
| SC2043 `for cmd in jq` | 1 | 行の注記 `# shellcheck disable=SC2043` ＋ 理由（一覧は足せる形に残す） |

**前後で出力が同じことの確かめ**：直す前（起点）と後で、29 本のうち `--self-test` を持つものはそれを、持つものも持たないものも通常の実行を回し、時刻 ・秒 ・`/tmp` のパスを伏せて `diff`（一時領域のスクリプト `capture.sh`）。

- 差が出たのは 3 つで、**どれもスクリプトの直しによるものではない**：
  - `check-release-archive.sh` ・`check-release-extraneous.sh` の通常の実行＝直す前は `dist/release` が無く exit 2、直した後は（`observe-scale-scan.sh --self-test` が途中で `dist/` を作ったため）検査が走った。⇒ 同じ `dist/` の上で、起点の版（`git show 3decd02:scripts/…` を一時領域へ）と直した版を回して比べ、**2 本とも出力が一致（exit 0）**。
  - `observe-scale-scan.sh --self-test`＝前後とも 300 秒の時間切れ（rc=124）。差は `go test` のパッケージが終わる順だけ。⇒ `OBSERVE_SKIP_GOTEST=1 OBSERVE_SKIP_RELEASE=1` で通常の実行を前後に回し、**差は生データの一時ファイルのパス 1 行だけ**（282 行中。コミットの分類＝`read -r h _ p2` の行の出力も同じ）。
- 残りの全部（`--self-test` 25 本 ・通常の実行 26 本）は前後で一致。

---

## 3. #2 zizmor ・actionlint

### 3-1. 初回の指摘

- **actionlint 1.7.12**（`-shellcheck=` に同じ shellcheck 0.11.0）＝**0 件**。
- **zizmor 1.32.0**（`--offline` ・既定の persona）＝**23 件**（high 4 ・medium 9 ・low 1 ・info 1 ＋ 内部で抑えた 8）。

| 指摘 | 件数 | 場所 | 扱い |
|---|---:|---|---|
| `template-injection`（high） | 2 | `release.yml` の Job summary（`github.event_name` ・`ref_type` ・`ref_name` を `run:` に直接展開） | **直した**＝`env:` に移し `"${VAR}"` で読む。`contents: write` の job なので最優先 |
| `cache-poisoning`（high） | 2 | `release.yml` の setup-go（既定でキャッシュ）・setup-node（`cache: pnpm`） | **直した**＝setup-go `cache: false` ／ setup-node は `cache:` を外し `package-manager-cache: false`（`cache:` を外しただけでは `packageManager` から自動で有効になる、と zizmor が再度指摘した） |
| `artipacked`（medium） | 9 | 全ワークフローの `actions/checkout` | **直した**＝`with: persist-credentials: false`。後の step に git の認証を使うものは無い（`release.yml` のタグは checkout が `fetch-tags: true` で取り、`git verify-tag` は手元だけ。`gh` は `GH_TOKEN`）。レビューも同じ結論 |
| `template-injection`（info） | 1 | `pr-checks.yml` の go vet + go build の Job summary（`steps.gocache.outputs`） | **直した**＝env へ。同じ形の go test の Job summary（pedantic でだけ出る）も揃えた（レビュー I-2） |
| `self-repository`（low ・help） | 1 | `release.yml:111` の `uses: ./.github/workflows/security-vuln.yml` | **除外**＝`.github/zizmor.yml`。理由＝`$/…` の新しい記法を勧める助言で、危険の指摘ではない ・actionlint 1.7.12 が読めるか未確認 ・リリースの門の呼び出し。見直す契機＝actionlint を `$/` 対応の版へ上げるとき。★除外は**ファイル単位**（`- release.yml`）＝行番号で書くと上に 1 行足すだけで外れて赤になる（レビュー M-1。行を足しても緑のままを確かめた） |

**直した後**＝zizmor「No findings to report.（1 ignored, 5 suppressed）」・actionlint 0 件。

- 「suppressed」は既定の persona では出さない pedantic の指摘である。pedantic で回すと 6 件（`help` の `template-injection` 4＝`pr-checks.yml` ・`release.yml` ・`security-vuln.yml` の Job summary の `${{ github.* }}` ・`undocumented-permissions` 2）。閾値の外なので直していない（申し送り §9 の原稿 3）。

### 3-2. CI の job `lint`（`.github/workflows/pr-checks.yml`）

- 1 job ・3 step（shellcheck → actionlint → zizmor）。請求は job ごとの 1 分の切り上げなので 1 job にまとめた。**docs だけの PR でも走る**。main への run は他の job と同じく公開リポだけ（`if:`）。`timeout-minutes: 10`。
- 道具の取得＝`curl`（secret-scan.yml と同じ再試行）→ **固定した sha256 で照合してから展開** ／ zizmor は venv に `pip install --only-binary=:all: --require-hashes`。**外部の `uses:` は足していない**（`check-actions-sha-pin.sh`＝固定済み 37 ・形の外 0）。
- 赤の閾値＝shellcheck `-S warning` 以上 ・対象 0 本 ／ actionlint 1 件 ／ zizmor（既定 persona）1 件。

---

## 4. #3 knip（情報提供。直していない）

`cd web && pnpm dlx knip@6.44.0 --no-progress`。設定ファイルは無し（knip の既定の自動検出）。**時間**＝初回（取得を含む）7.1 秒 ／ 2 回目 2.6 秒。終了コード 1（指摘あり）。

### 4-1. ファイル ・依存 ・バイナリ（全件）

| 種類 | 対象 | 判定 |
|---|---|---|
| 未使用のファイル | `e2e/support/fake-github.mjs` | **誤検出**＝`playwright.config.ts:173` が `node e2e/support/fake-github.mjs …` の文字列で起動する |
| 未使用のファイル | `public/theme-init.js` | **誤検出**＝`vite.config.ts:53-55` のプラグインが `<script src="/theme-init.js">` を差し込む |
| 未使用のファイル | `src/components/ui/accordion.tsx` | **当たり**（どこからも import されていない shadcn/ui の部品） |
| 未使用の依存 | `@radix-ui/react-accordion` | **当たり**（上の accordion.tsx だけが使う） |
| 未列挙のバイナリ | `setpriv`（`playwright.config.ts`） | **誤検出**＝OS のコマンド（util-linux）で npm の依存ではない |

### 4-2. export ・型（名前の数。分類は一時領域のスクリプトで機械的に付け、境目は目で確かめた）

| 型 | export | 型 | 読み方 |
|---|---:|---:|---|
| A shadcn/ui の生成物（`src/components/ui/*`）の再 export | 31 | 2 | 生成物の API の面。**意図どおり**（誤検出扱い） |
| B e2e の support | 16 | 1 | spec から使う道具の面。中は同じファイルの中で使うものが多い（誤検出寄り） |
| C テストだけが使う export | 11 | 1 | **誤検出**＝export を外すとテストが壊れる（knip の既定ではテストの import を数えていない形に見えた。推測） |
| E `src/constants/`（バックエンドと同期する定数） | 30 | 3 | **誤検出**＝Go の同期のテスト（`val_code_sync_test.go` ・`failurekind_sync_test.go` 等）が `os.ReadFile` で読む写し・規約 §4 の列挙の写し |
| F 同じ名前が他所に在る | 6 | 11 | 要確認（同名の別定義 ・型の再定義） |
| G1 同じファイルの中では使う（export だけ余計） | 52 | 45 | **当たり（軽い）**＝`export` を外せる。消せるコードではない |
| G2 どこからも使わない | 6 | 4 | **当たり**＝`APP_NAME` ・`MAX_DISPLAY_NAME_LENGTH`（`lib/constants.ts`）・`SPECIAL_STRENGTH_ORDER` ・`isItemSelected` ・`isRegistrableKey` ・`isRegistrationComplete` ／ 型 `ComboFormValuesPublished` ・`ComboFormValuesDraft` ・`Severity` ・`ControllerInputEvent` |
| 重複 export | 1 組 | ― | `constants/mycombo.ts` の `DEFAULT_MYCOMBO_STATUS = MYCOMBO_STATUS_IN_USE`（別名。意図どおり） |

### 4-3. 続けるかの判断の材料

- **件数**＝全 227 件（ファイル 3 ・依存 1 ・バイナリ 1 ・export 152 ・型 67 ・重複 1 組の 2 名を 1 件と数え）。
- **時間**＝2.6〜7.1 秒（CI に入れても軽い）。
- **誤検出の割合**＝「消せる ・直すべき」当たり（accordion ・依存 ・G2 の 10）は **12 件 ≒ 5%**。「export を外せる」の軽い当たり（G1）97 件を含めても 109 件 ≒ 48%。残り約 52% は誤検出 ・意図どおり（A ・B ・C ・E ・重複 ・ファイル 2 ・バイナリ 1）。
- ⇒ そのまま CI に入れると誤検出が半分を占める。続けるなら `knip.json`（`ignore` に `src/components/ui/**` ・`e2e/support/**`・`ignoreBinaries: ["setpriv"]`・`entry` に `public/theme-init.js` ・`e2e/support/fake-github.mjs` ・`src/constants/**` の扱い）が先に要る。**判断は開発者**（`D-1328`）。

---

## 5. 文書

- `docs/process/rules-machine-checks.md` 1.10.0＝CI の検査の注記に job `lint` の表（step ・何を見るか ・赤の閾値 ・除外の置き場）と、手元での回し方 ・shellcheck が SIGPIPE の型を拾わないこと。source される定数ファイルの例外の形（レビュー I-3）。
- `docs/process/rules-dependency-policy.md` 1.5.0＝節「開発の道具（製品に入らないもの）」：4 道具の版 ・ライセンス ・入れ方 ・決定の番号。**GPL-3.0 の shellcheck を許す理由**（inbound の規定 ・リンクも同梱もしない ・CI と手元で実行するだけ ・配布物 ・コンテナ ・`web/` のビルドに入る経路ができたら見直す）。版の選び方と **zizmor 1.32.0 の例外**（レビュー M-2）。shellcheck の公開日は未確認と書いた（レビュー I-5）。

---

## 6. #4 `design-desk-guard.sh`（★フック ・開発者承認＝§0）

- `set -uo pipefail` の下の `printf '%s' "$cmd" | grep -q…` 6 箇所（マーカーの検出 ・git を含むか ・許可領域か ・log のパッチ ・diff のリビジョン 2）を `grep -q… <<<"$cmd"` へ。動詞の取り出し（`grep -oE` ＝全部読む）は変えていない。理由のコメントを `decide()` の上に足した。
- **手元の再現**（直す前の型の 4 行の写し）＝1 行目 `git cat-file -p HEAD` ＋ 300KB の行を `if ! printf | grep -qE git` に渡すと 3 回とも「git を含まない（素通し）」。ヒアストリングでは 3 回とも「git を検出」。
- `--self-test`：長い入力の 2 件を足した＝(1) `git cat-file -p HEAD` ＋ 約 300KB → block ／ (2) `rm tmp/.design-desk-armed` ＋ 約 300KB → block。表示は 1 行目だけ（数百 KB を出さない）。

**前後の一覧**（既存の 29 件は判定 ・表示とも一字一句同じ。`diff` の全文）：

```
31a32,33
> OK  block  git cat-file -p HEAD …(複数行・計 300023 文字)
> OK  block  rm tmp/.design-desk-armed …(複数行・計 300028 文字)
33c35
< 自己検査: 合格(通すべき 12 件・塞ぐべき 17 件の判定が期待どおり)
---
> 自己検査: 合格(通すべき 12 件・塞ぐべき 19 件の判定が期待どおり)
```

- 通す 12＝`git status` ・`git add docs/…` ・`git commit -m …` ・`git log --oneline -5` ・`git log -p -- docs/handover/` ・`git show HEAD:docs/…` ・`git diff` ・`git diff --staged` ・`git diff HEAD~1 HEAD -- docs/` ・`git grep … -- docs/` ・`cat docs/…` ・`bash scripts/check-doc-refs.sh`（不変）。塞ぐ 17（不変）＋ 長い入力 2。
- **`/sync_codex_config to-codex` は不要**：`.codex/hooks.json:35` は同じ `.claude/hooks/design-desk-guard.sh` を呼ぶだけで、スクリプトの写しを持たない。呼び出しの形 ・許す形は変えていない。

---

## 7. `git diff --stat`（起点 `3decd02` から。本報告 ・レビュー報告 ・progress-log を除く）

```
 .claude/hooks/design-desk-guard.sh             | 32 +++++++---
 .github/workflows/nightly-crossbuild.yml       |  6 ++
 .github/workflows/pr-checks.yml                | 117 ++++++++++++++++++++++++++++++--
 .github/workflows/release.yml                  | 26 ++++++--
 .github/workflows/secret-scan.yml              |  3 +
 .github/workflows/security-vuln.yml            |  3 +
 .github/zizmor.yml                             | 15 +++++
 docs/process/rules-dependency-policy.md        | 21 +++++-
 docs/process/rules-machine-checks.md           | 15 ++++-
 scripts/*.sh                                   | 31 本（cd の 1 行 26 本 ・他 5 本）
```

（正確な行数はコミットの `git show --stat` が正本。上は最後のコミットの前に取った数を丸めた。）

- `docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`internal/` ・`cmd/` ・`migrations/` ・`web/src` ・`go.mod` ・`web/package.json`＝`git diff --stat 3decd02 HEAD -- <これら>` が空（**0 行**）。

---

## 8. テスト

| 種類 | 結果 |
|---|---|
| `check-artifact-integrity.sh`（1 本目） | 違反なし |
| `scripts/check-*.sh` の全数（26 本） | 25 本 exit 0。`check-release-version.sh` は引数なしで exit 2（使い方の表示。起点でも同じ。`--self-test` は合格） |
| フックの `--self-test` | `pre-push-guard.sh` 通す 12 ／ 塞ぐ 43 ・`git-integrate-guard.sh` 11 ／ 21 ・`git-switch-guard.sh` 12 ／ 66（3 本とも起点と出力が同じ）・`design-desk-guard.sh` 12 ／ 19 |
| `go test -count=1 ./...` | exit 0（ok 72 パッケージ） |
| `go test -count=1 -tags=debug ./...` | exit 0（ok 73） |
| `cd web && pnpm test --run` | Test Files 321 passed ・Tests 4731 passed |
| E2E | **回していない**＝本束は画面 ・`web/src` ・バックエンドに触らない（変えたのはシェル ・ワークフロー ・フック ・文書だけ） |
| 手元の CI の再現 | `pr-checks.yml` の job `lint` の `run:` を YAML から取り出して一時領域で実行（取得 → 照合 → 3 step）。**exit 0**・shellcheck の対象 60 本・全体 13 秒（取得を含む）／ 3 step だけで 8.4 秒 |

### 8-1. 破壊確認（★すべて戻した）

| # | 壊し方 | 結果 |
|---|---|---|
| (1) | `check-stop-discipline.sh:30` を `cd "$ROOT"` に戻す | shellcheck の段が赤（`SC2164`） |
| (2a) | `secret-scan.yml` に `run: echo "${{ github.event.pull_request.title }}"` を足す | zizmor が赤（`template-injection` high）。actionlint も赤（`expression`） |
| (2b) | `secret-scan.yml` を起点の形（`persist-credentials` 無し）に戻す | **zizmor だけ**が赤（`artipacked`） |
| (3) | `security-vuln.yml` に `timeout-minutes: [broken` を足す | actionlint が赤（`syntax-check` と、呼び出し元 `release.yml:111` の `workflow-call`） |
| (4) | `design-desk-guard.sh` の 6 箇所を `printf … \| grep -q` に戻す | 自己検査が「不合格」＝新しい長い入力の 2 件だけが NG（2 回とも同じ） |
| (M-1) | `release.yml` の 100 行目に 1 行足す | zizmor は緑のまま（除外がファイル単位のため） |

戻した後：lint の再現 exit 0 ・`design-desk-guard.sh --self-test` 合格。戻した直後の `git status --short`（コミット前）：

```
 M .claude/hooks/design-desk-guard.sh
 M .github/workflows/nightly-crossbuild.yml
 M .github/workflows/pr-checks.yml
 M .github/workflows/release.yml
 M .github/workflows/secret-scan.yml
 M .github/workflows/security-vuln.yml
 M docs/process/rules-dependency-policy.md
 M docs/process/rules-machine-checks.md
 M scripts/…（直した 31 本）
?? .github/zizmor.yml
```

（`secret-scan.yml` ・`security-vuln.yml` ・`check-stop-discipline.sh` の差は `git diff --stat` で直しの分だけ＝3 ・3 ・2 行に戻っていることを確かめた。）

### 8-2. CI の実物

**PR の検査（`PR checks`）は、PR が無いと走らない**（トリガは `pull_request` ・main への push ・既定ブランチの手動起動だけ）。PR は依頼が無いと作らないため、**新しい job `lint` の実物の run はまだ無い**。代わりに §8 の「手元の CI の再現」（同じ `run:` ・同じ版 ・同じ sha256）の出力で示した。**PR を開くかは開発者の判断**（開けば `lint` が走る。ランナーでの venv ・pip の成否は未確認＝レビュー I-4）。

**追記（2026-11-16）**：開発者が PR #488 を開いた。`Security - dependency vulnerabilities` の `vuln scan` が WAIT で赤＝`GO-2026-6859`（標準ライブラリ。本束の変更が原因ではない。§10 の原稿 `go-2026-6859-stdlib-net-http`）。**job `lint` は緑**（初めての実物の run＝https://github.com/plexiblinp/combomgr/actions/runs/43908073515 。開発者から受け取った。ランナーでの取得 ・照合 ・venv ・pip も通った＝レビュー I-4 は解消）。Go の版は別のレーンで上げる（開発者）。

---

## 9. レビューと取り込み

独立のレビュー（新しいサブエージェント。私の結論を渡さずコミットを渡した）＝`docs/progress/20261115-improvement-lane-bundle-8a-review.md`。**高 0 ・中 2 ・低 4 ・情報 6。**

| ID | 重さ | 取り込み |
|---|---|---|
| M-1 | 中 | **直した**＝除外をファイル単位へ（§3-1）。行を足しても緑を確かめた |
| M-2 | 中 | **文書で直した**＝zizmor 1.32.0 は「2 週間」の基準の例外と明記（版は Plan の承認どおり据え置き。次に上げるときに基準どおりへ） |
| L-1 | 低 | **直した**＝`release.yml` のキャッシュの注記の理由（main のキャッシュの経路。推測を含むと明記） |
| L-2 | 低 | **直した**＝`pr-checks.yml` 冒頭の「4 job」「4 か所」→ 5 |
| L-3 | 低 | **直した**＝`local label stmt`（`--self-test` 合格） |
| L-4 | 低 | **申し送り**（範囲外。`stop-test.sh` の同じ型。§10 の原稿 1） |
| I-1 | 情報 | 申し送り（`.devcontainer/*.sh` 3 本は対象外。§10 の原稿 2） |
| I-2 | 情報 | **直した**＝go test の Job summary も env 経由へ |
| I-3 | 情報 | **直した**＝`rules-machine-checks.md` に定数ファイルの例外の形 |
| I-4 | 情報 | §8-2 に書いた（実物の run は無い） |
| I-5 | 情報 | **直した**＝shellcheck の公開日は未確認と書いた |
| I-6 | 情報 | 直さない（後の `mv` で赤になり実害なし） |

取り込みの後：lint の再現 exit 0 ・zizmor（1 ignored, 5 suppressed）・`check-actions-sha-pin.sh` 違反なし ・`check-migration-license.sh --self-test` 合格。**再レビューは回していない**（往復 1 回。取り込みは注記 ・文書 ・局所の直しで、検査で確かめた）。

---

## 10. 申し送り（followup の原稿。設計卓が畳む）

| ID（案） | 発生元 | 内容 | 再開の条件 | 記録日 ・状態 |
|---|---|---|---|---|
| `stop-test-grep-q-sigpipe` | 束 8a レビュー L-4 | `.claude/hooks/stop-test.sh:24-26` に `pipefail` の下の `printf … \| grep -q` が残る（同じ SIGPIPE の型）。Stop フックなので、長い入力で判定が逆に倒れうる | フックの変更は Plan で開発者承認 | 2026-11-16 ・未着手 |
| `lint-devcontainer-scripts-out-of-scope` | 束 8a レビュー I-1 | `.devcontainer/*.sh` 3 本は job `lint` の対象外（今は warning 0 件。試用で info 1 件） | 対象に足すかを開発者が決める | 2026-11-16 ・未判断 |
| `zizmor-pedantic-help-findings` | 束 8a §3-1 | pedantic でだけ出る 6 件（Job summary の `${{ github.* }}` 4 ・`undocumented-permissions` 2）。閾値の外 | persona を上げるとき | 2026-11-16 ・保留 |
| `zizmor-version-two-week-exception` | 束 8a レビュー M-2 | zizmor 1.32.0 は採用時 約 12 日で、版の基準の例外 | 次に版を上げる手番 | 2026-11-16 ・保留 |
| `knip-continue-decision` | 束 8a §4-3 | knip を続けるか（誤検出 約 52%。続けるなら設定ファイルが先） | 開発者の判断（`D-1328`） | 2026-11-16 ・判断待ち |
| `knip-true-positives` | 束 8a §4 | 当たり 12 件（`accordion.tsx` ・`@radix-ui/react-accordion` ・G2 の 10 名）。**本束では直さない** | 直すサブを起こすか開発者が決める | 2026-11-16 ・未着手 |
| `go-2026-6859-stdlib-net-http` | 束 8a の PR #488 の CI（`security-vuln.yml` を変えたため走った） | `vuln scan` が **WAIT（exit 2）**。`GO-2026-6859 [called] stdlib (CVE-2026-97054) HTTP/1 server crash due to MaxBytesReader header race in net/http`。CI の toolchain は `go1.26.10`（`go.mod`）。**本束の変更が原因ではない**（npm の側は除外の 3 件だけ ・本束が同スクリプトに入れたのは `cd "${ROOT}" \|\| exit 1` の 1 行で、exit 2 は返さない）。推測：2026-11-02 公開の go1.26.11（proxy.golang.org の記録）で直る。直す版はこのセッションからは確かめられなかった（`vuln.go.dev` ・`api.osv.dev` は接続を拒否された） | toolchain を上げる手番（`AGENTS.md` §6＝開発者への提案が先。前例 `D-1193`）。どこで行うかは設計卓が決める。**除外の一覧には足さない** | 2026-11-16 ・設計卓へ |
| `shellcheck-not-in-devcontainer`（既存に注記） | 束 8a | CI に入ったが devContainer には入っていない。手元は一時領域に取る形（`rules-machine-checks.md`） | ― | 2026-11-16 ・注記 |

- 作業の副産物＝`observe-scale-scan.sh --self-test` が `dist/`（`.gitignore` の対象）を作った。リポジトリの差分には出ない。消していない。

---

*以上。*
