# 試用: shellcheck と StrykerJS（CI に組まずに単独で回した結果）

| 項目 | 内容 |
|------|------|
| 文書種別 | 監査・計測（試用のレポート） |
| 日付 | 2026-11-11 |
| 根拠 | `D-1328` ・`D-1329`（独立監査の Q5 ・Q6） |
| 基準 commit | `2c82524`（`main` の HEAD。作業ブランチ `claude/trial-shellcheck-stryker-n2zcxb`） |
| 環境 | Claude Code on the web のコンテナ。4 コア ／ Node 22.23.4 ／ pnpm 10.28.0（`web/node_modules` は既に入っていた） |
| 立ち位置 | **道具はセッションの一時領域（scratchpad）にだけ置いた。** `web/package.json` ・lockfile ・`go.mod` ・`.github/` ・`scripts/` ・`Makefile` は変えていない。**指摘は直していない。推奨は書かない。** |

## 0. 要旨（5 行以内）

- shellcheck 0.11.0 を 60 本（16,416 行）に回した。既定で 230 件（warning 42 ・info 173 ・style 15）、`-S warning` で 42 件、**`-S error` で 0 件**。1 回あたり約 8 秒（4 並列なら約 2.3 秒）。
- warning 42 件のうち 26 件は `cd "$ROOT"` の SC2164 で、12 件は SC2034（未使用の変数。9 件は source される定数ファイル）。**実際に誤動作しうると見立てた指摘は 0 件。**
- **束 7 の「`pipefail` の下の `printf … | grep -q`（SIGPIPE）」の型は、shellcheck が拾わない**（既定でも `-o all` でも 0 件）。`design-desk-guard.sh` は既定で 0 件。
- StrykerJS 10.1.1 を純粋な関数のファイル 3 本に回した。変異スコアは suggestionInput 100% ／ moveFilter 91.95% ／ text-filter 85.00%。生き残った変異は 20 件（推測：半数近くは等価な変異）。
- 時間は、関連テストを全部使うと 1 本あたり 49 秒〜4 分 45 秒、専用のテスト 1 本に絞ると 9〜39 秒。同じファイルの Vitest は約 1.1 秒。Stryker は「要らないテスト」の判定を出さない。

## 1. 道具（版 ・取得元 ・チェックサム ・ライセンス ・入れ方の逐語）

### 1-1. shellcheck

| 項目 | 値 |
|---|---|
| 版 | **0.11.0**（`shellcheck --version` の逐語＝`version: 0.11.0`） |
| 取得元 | `https://github.com/koalaman/shellcheck/releases/download/v0.11.0/shellcheck-v0.11.0.linux.x86_64.tar.xz` |
| 配布物の sha256 | `8c3be12b05d5c177a04c29e3c78ce89ac86f1595681cab149b65b97c4e227198`（tar.xz） |
| バイナリの sha256 | `4da528ddb3a4d1b7b24a59d4e16eb2f5fd960f4bd9a3708a15baddbdf1d5a55b` |
| チェックサムの照合 | **公式の releases にはチェックサムのファイルが無い**（`sha256sum.txt` ・`*.sha256` はどちらも 404）。⇒ 別の経路で照合した。PyPI の `shellcheck-py` 0.11.0.1（同じ版のバイナリを包んだ wheel。PyPI が記録する wheel の sha256＝`1b274df81de5b000ff78db433e7328b87e52e3c38481c60f8e488c3095beef05`、取得したものと一致）の中のバイナリが、上のバイナリと**バイト同一**（sha256 一致） |
| ライセンス | **GPL-3.0**（`LICENSE.txt` の逐語＝`GNU GENERAL PUBLIC LICENSE Version 3, 29 June 2007`） |
| 最新かどうか | このセッションでは GitHub API が閉じていて（`GitHub access to this repository is not enabled for this session`）、releases の一覧は見られなかった。PyPI の `shellcheck-py` の最新が 0.11.0.1 なので、0.11.0 が最新と見た（推測） |

入れ方の逐語（`$SP` は scratchpad）:

```bash
mkdir -p $SP/sc-dl && cd $SP/sc-dl
curl -sSL -o sc.tar.xz https://github.com/koalaman/shellcheck/releases/download/v0.11.0/shellcheck-v0.11.0.linux.x86_64.tar.xz
sha256sum sc.tar.xz
tar xJf sc.tar.xz        # → $SP/sc-dl/shellcheck-v0.11.0/shellcheck（単一の静的バイナリ）
```

**★`AGENTS.md` §6 との関係（事実だけ）**: shellcheck は GPL-3.0 である。§6 の禁止ライセンスは inbound（取り込む依存）の規定であり、shellcheck はリンクも同梱もしない開発用の道具になる。この区別をどう扱うかは `docs/process/rules-dependency-policy.md` に照らした開発者の判断になる。

### 1-2. StrykerJS

| 項目 | 値 |
|---|---|
| 版 | `@stryker-mutator/core` **10.1.1** ／ `@stryker-mutator/vitest-runner` **10.1.1**（npm への公開＝2026-10-23） |
| 取得元 | npm registry（`registry.npmjs.org`） |
| integrity | core＝`sha512-4xJAOCw9utJMLyrTk9gINi434tBxnyuwt8lU/InyoKagKd2/zh/2ui7ncWoD0qZeJrxClYzblg8iUh5ewBAB3Q==`（shasum `a383305dd719c7a29456c886149826a323100459`）／ vitest-runner＝`sha512-w/OmNt1vHD4Yeacy8Rxhl2Ue/9l662iyOW8XxM4rc9huixF6IySHW3cvhTs8JnMvG9tG7vS7ZZ52wUXx7xy1IQ==`（shasum `955ac29458e8c67baa03e6770cf2a210d316730d`）。npm の lockfile に入った値と、`npm view` の値が一致 |
| ライセンス | 両方とも **Apache-2.0** |
| 推移的な依存 | 173 パッケージ。ライセンスの内訳＝MIT 142 ・Apache-2.0 15 ・ISC 10 ・BSD-3-Clause 3 ・CC-BY-4.0 1（`caniuse-lite`）・BlueOak-1.0.0 1 ・0BSD 1 |

入れ方の逐語（`web/` の外。`pnpm add` は使っていない）:

```bash
mkdir -p $SP/stryker-tool && cd $SP/stryker-tool
echo '{"name":"stryker-trial","private":true}' > package.json
npm install --ignore-scripts --no-audit --no-fund --legacy-peer-deps \
  @stryker-mutator/core@10.1.1 @stryker-mutator/vitest-runner@10.1.1
# プロジェクトの版を使わせるため、web/node_modules の 2 つを一時領域へリンクした
ln -s /home/user/combomgr/web/node_modules/vitest     node_modules/vitest       # 4.1.12
ln -s /home/user/combomgr/web/node_modules/typescript node_modules/typescript
```

- **★`--legacy-peer-deps` を付けた理由**: 付けずに入れると、npm が peer として **vitest 5.1.0 ・vite 8.3.8** を一時領域に入れた（プロジェクトは vitest 4.1.12 ・vite 6.4.5）。プロジェクトと違う版でテストを回さないために、peer を入れない形に替えた。
- **typescript のリンク**: core は `typescript` を peer 扱いで要求する（無いと `ERR_MODULE_NOT_FOUND: Cannot find package 'typescript'` で止まった）。

**作業ツリーを汚さないための形**: `web/` を一時領域へ `tar` で写し（`node_modules` ・`dist` ・`coverage` は除いた。24MB）、`node_modules` は本物へのシンボリックリンクにした。Stryker はその写しで動かした。Stryker の設定（`*.config.json`）・レポート（JSON ・HTML）・サンドボックス（`.stryker-tmp`）はすべて一時領域にある。

- **★`tempDirName` を絶対パス（`web/` の外）にすると動かない**: サンドボックスから `vite` が見つからず `ERR_MODULE_NOT_FOUND: Cannot find package 'vite' imported from …/sandbox-…/vite.config.ts.timestamp-….mjs` で止まった（推測：`node_modules` のリンクをサンドボックスに張るのは、サンドボックスが元の木の下に在るときだけ）。⇒ 写しの中の `.stryker-tmp` に置いた。**リポジトリで直接回すなら `.stryker-tmp` が `web/` の下にできる**（今の `.gitignore` に無い）。

## 2. shellcheck

### 2-1. 対象

| 群 | 本数 | 行数 |
|---|---:|---:|
| `scripts/*.sh` | 51 | 15,167 |
| `.claude/hooks/*.sh` | 9 | 1,249 |
| **計（対象）** | **60** | **16,416** |
| ほかの `.sh`（対象外。参考に回した） | 3 | ― |

- ほかの `.sh` ＝ `.devcontainer/init-firewall.sh` ・`.devcontainer/verify-env.sh` ・`.devcontainer/mobile-preview/preview.sh`。3 本で 1 件（SC2016 の info）。
- 60 本とも 1 行目が `#!/usr/bin/env bash`。⇒ shellcheck は全部を bash として読む（`-s` の指定は要らなかった）。
- **既存の抑えの注記が 32 箇所ある**＝`# shellcheck disable=SC2064` 21 ・`disable=SC2086` 4 ・`# shellcheck source=` 7。誰かが shellcheck を意識して書いた跡である。`.shellcheckrc` は無い。CI ・Makefile ・devContainer に shellcheck は無い（followup `shellcheck-not-in-devcontainer` は未解消）。

### 2-2. 3 通りの結果

| 実行 | 総数 | error | warning | info | style | 規則の種類 | 該当ファイル | 時間（60 本・逐次） |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| (a) 既定（`-S style` 相当） | 230 | 0 | 42 | 173 | 15 | 19 | 43 | 8.0 秒 |
| (b) `-S warning` | 42 | 0 | 42 | ― | ― | 6 | 31 | 8.4 秒 |
| (c) `-S error` | **0** | 0 | ― | ― | ― | 0 | 0 | 8.6 秒 |
| 参考: `-o all`（任意の検査を全部有効） | 5,226 | 0 | 42 | 475 | 4,709 | ― | ― | 8.8 秒 |

- 時間は `date +%s.%N` の差（壁時計）。重さを絞っても時間は変わらない（全規則を回してから捨てるため）。**`xargs -P4 -n4` で 4 並列にすると既定の実行が 2.3 秒**だった。いちばん重いファイルは `scripts/generate-code-facts.sh`（845 行）で 0.27 秒。
- 終了コード＝(a) 1 ・(b) 1 ・(c) 0。

#### (a) 既定: 規則ごとの上位 10

| 規則 | 重さ | 件数 | shellcheck の説明（逐語） |
|---|---|---:|---|
| SC2016 | info | 117 | Expressions don't expand in single quotes, use double quotes for that. |
| SC2015 | info | 36 | Note that A && B \|\| C is not if-then-else. C may run when A is true. |
| SC2164 | warning | 26 | Use 'cd ... \|\| exit' or 'cd ... \|\| return' in case cd fails. |
| SC2034 | warning | 12 | （変数名） appears unused. Verify use (or export if used externally). |
| SC2181 | style | 12 | Check exit code directly with e.g. 'if ! mycmd;', not indirectly with $?. |
| SC2329 | info | 6 | This function is never invoked. Check usage (or ignored if invoked indirectly). |
| SC2019 | info | 3 | Use '[:upper:]' to support accents and foreign alphabets. |
| SC2018 | info | 3 | Use '[:lower:]' to support accents and foreign alphabets. |
| SC2012 | info | 2 | Use find instead of ls to better handle non-alphanumeric filenames. |
| SC2035 | info | 2 | Use ./\*glob\* or -- \*glob\* so names with dashes won't become options. |

残りの 9 規則（各 1〜2 件）＝SC2094 2 ・SC2086 2 ・SC2155 1 ・SC2126 1 ・SC2221 1 ・SC2222 1 ・SC2004 1 ・SC2129 1 ・SC2043 1。

#### (a) 既定: ファイルごとの上位 10

| ファイル | 件数 |
|---|---:|
| `scripts/generate-code-facts.sh` | 46 |
| `scripts/generate-docs-map.sh` | 17 |
| `scripts/check-ui-japanese-literals.sh` | 17 |
| `scripts/check-migration-license.sh` | 12 |
| `scripts/check-actions-sha-pin.sh` | 10 |
| `scripts/release-targets.sh` | 9 |
| `scripts/check-import-order.sh` | 8 |
| `scripts/generate-release-notes.sh` | 6 |
| `scripts/check-change-number-sync.sh` | 6 |
| `scripts/observe-scale-scan.sh` | 5 |

#### (b) `-S warning`: 規則ごと（6 規則で全部）

| 規則 | 件数 |
|---|---:|
| SC2164 | 26 |
| SC2034 | 12 |
| SC2155 | 1 |
| SC2221 | 1 |
| SC2222 | 1 |
| SC2043 | 1 |

#### (b) `-S warning`: ファイルごとの上位 10

| ファイル | 件数 |
|---|---:|
| `scripts/release-targets.sh` | 9 |
| `scripts/observe-scale-scan.sh` | 2 |
| `scripts/collect-doc-refs.sh` | 2 |
| `scripts/app-build-supplychain-check.sh` | 2 |
| `scripts/generate-release-notes.sh` | 1 |
| `scripts/e2e-ports-free.sh` | 1 |
| `scripts/check-third-party-attribution.sh` | 1 |
| `scripts/check-stop-discipline.sh` | 1 |
| `scripts/check-release-version.sh` | 1 |
| `scripts/check-release-extraneous.sh` | 1 |

（残りの 21 本は各 1 件。どれも SC2164）

### 2-3. 重さ「error」の全件

**0 件。**（(a) ・(b) ・(c) ・`-o all` のどれでも error は出なかった）

### 2-4. 「warning」の代表（規則ごと）

**SC2164（26 件）** — Use 'cd ... || exit' or 'cd ... || return' in case cd fails.

```text
scripts/generate-release-notes.sh:51:        cd "$ROOT"
scripts/e2e-ports-free.sh:27:             cd "$ROOT"
scripts/check-third-party-attribution.sh:58: cd "$ROOT"
```

- 見立て: **誤動作しにくい。** 26 件とも `cd "$ROOT"` の 1 行で、直前に `ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || { …; exit 2; }` の形で ROOT が空でないことを確かめている（`e2e-ports-free.sh:23` ・`check-artifact-integrity.sh:35` で確認）。26 本とも `set -e` を使わず `set -uo pipefail` なので、cd が失敗すれば別のディレクトリで続く形ではある。推測：ROOT を作った直後の cd が失敗するのは、ディレクトリが途中で消えたときぐらいである。

**SC2034（12 件）** — appears unused. Verify use (or export if used externally).

```text
scripts/release-targets.sh:32:          RELEASE_TARGETS=(
scripts/observe-scale-scan.sh:298:      git log --format='%H %P' "$FROM"..HEAD | while read -r h p1 p2; do
scripts/check-change-number-sync.sh:193:  local label
```

- 見立て: **誤動作しない。** 9 件は `release-targets.sh`（他のスクリプトが `source` する定数ファイル。`check-release-extraneous.sh:63` に `# shellcheck source=scripts/release-targets.sh` がある）で、ファイル単体で読むと使われていないように見えるだけ。残りの 3 件は使っていない `local` と `read` の受け手（`p1`）で、動きには関わらない。

**SC2221 ・SC2222（1 件ずつ・同じ行）** — This pattern always overrides a later one ／ This pattern never matches because of a previous pattern.

```text
scripts/collect-doc-refs.sh:252:    */*|../*)
```

- 見立て: **誤動作しない。** `../*` は `*/*` に含まれるので、`../*` は書いても意味が無い。同じ枝の中の 2 つなので、どちらに当たっても同じ処理になる。

**SC2155（1 件）** — Declare and assign separately to avoid masking return values.

```text
scripts/observe-scale-scan.sh:31: export PATH="$PATH:$(go env GOPATH 2>/dev/null || echo "$HOME/go")/bin"
```

- 見立て: **誤動作しない。** 置き換えの中の失敗は `|| echo "$HOME/go"` で拾っている。

**SC2043（1 件）** — This loop will only ever run once. Bad quoting or missing glob/expansion?

```text
scripts/app-build-supplychain-check.sh:170: for cmd in jq; do
```

- 見立て: **誤動作しない。** 前提コマンドの一覧が今は 1 つだけ、という形（推測：あとで足せるように書いた）。

### 2-5. 束 7 の「`pipefail` の下の `printf … | grep -q`」の型を拾えたか

**拾えなかった。**

- `.claude/hooks/design-desk-guard.sh` は `set -uo pipefail`（24 行目）の下に `printf '%s' "$cmd" | grep -q…` を 6 箇所持つ（51 ・56 ・62 ・77 ・84 ・85 行目）。shellcheck の既定ではこのファイルは **0 件**。`-o all` でも出るのは SC2250（波括弧）37 ・SC2292（`[[ ]]`）12 ・SC2312 2 で、SC2312 は 99 行目の置き換え `$(...)` の話であり、この型ではない。
- 型が実在することは一時領域の 4 行の写しで確かめた（`set -uo pipefail` の下で、1 行目が当たる 300KB の入力を `printf '%s' "$cmd" | grep -qE …` に渡すと、`miss rc=141 0`＝書き手が SIGPIPE で死んで「当たらない」になる）。同じ写しに `-o all` を回しても、`grep -q` の行には何も出なかった。
- ⇒ この型を機械で止めるなら、shellcheck ではなく別の検査が要る（事実：shellcheck 0.11.0 にはこの型の規則が無い）。

### 2-6. 誤検出に見えるもの（意図した書き方）と抑え方

| 規則 | 件数 | 例（逐語） | なぜ意図どおりか |
|---|---:|---|---|
| SC2016 | 117 | `scripts/generate-release-notes.sh:149: *windows*) printf '\| Windows \| \`%s\` \| 公式サポート \|\n' "$name" ;;` | Markdown のバッククォートを字のまま出したい。`$` を展開しないのも意図（awk ・jq のプログラムも同じ） |
| SC2015 | 36 | `scripts/check-ui-japanese-literals.sh:367: [ "$(hits_of "$tmp/jsx.tsx")" = "1" ] && ok "陽性対照…" \|\| ng "…"` | 自己検査の決まった型。`ok` は表示だけで失敗しない（推測：`ok` が非 0 を返さない限り `ng` は走らない） |
| SC2329 | 6 | `scripts/check-release-version.sh:53: cleanup() {` | `trap cleanup EXIT INT TERM`（60 行目）から呼ばれる。`observe-scale-scan.sh:44` の `g()` は `val` に渡す文字列の中から呼ばれる |
| SC2034 | 9 | `scripts/release-targets.sh:32: RELEASE_TARGETS=(` | source される定数ファイル |
| SC2094 | 2 | `scripts/collect-doc-refs.sh:337: grep -qxF "$rp" "$TARGET_LIST" && continue` | 同じファイルを読む 2 か所で、書いてはいない |
| SC2043 | 1 | `scripts/app-build-supplychain-check.sh:170: for cmd in jq; do` | 1 つだけの一覧 |

抑える方法（**どちらもリポジトリには置いていない**）:

- 行の注記: 該当行の直前に `# shellcheck disable=SC2016`（既に 25 箇所で使われている形）。
- 全体の設定: リポジトリのルートに `.shellcheckrc` を置き、`disable=SC2016,SC2015` のように書く。source されるファイルは `external-sources=true` と、呼ぶ側の `# shellcheck source=…`（既に 7 箇所ある）で解ける。
- 重さで切る: `-S warning` にすると info ・style の 188 件は出ない。

## 3. StrykerJS

### 3-1. 対象と理由

| ファイル | 行数 | 専用のテスト | 本数 | 選んだ理由 |
|---|---:|---|---:|---|
| `web/src/features/setplay/suggestionInput.ts` | 28 | `suggestionInput.test.ts`（47 行） | 14 | 小さい。DOM のイベントを受ける関数（`selectAllOnFocus`）を含み、「純粋」の境目で何が起きるかを見る |
| `web/src/features/punish/moveFilter.ts` | 197 | `moveFilter.test.ts`（124 行） | 12 | 分岐が多い（選択の 3 種 ・null の扱い ・2 つの Map）。変異の数が多くなる見込み |
| `web/src/lib/text-filter.ts` | 83 | `text-filter.test.ts`（170 行） | 20 | import が 0 本の完全な純粋関数。正規表現と文字列の比較が中心で、テストの本数が多い |

- 本数は Vitest の実行結果の `Tests N passed`。
- Stryker の設定（3 本とも同じ形。`mutate` だけ替えた）:

```json
{
  "testRunner": "vitest",
  "mutate": ["src/lib/text-filter.ts"],
  "coverageAnalysis": "perTest",
  "reporters": ["clear-text","json","html","progress"],
  "tempDirName": ".stryker-tmp",
  "concurrency": 4,
  "vitest": {"configFile": "vite.config.ts", "related": true}
}
```

- 回し方は 2 通り。**(全)** ＝リポジトリの `vite.config.ts` のまま（vitest-runner の既定 `related: true` ＝変異したファイルを import するテストを全部使う）。**(専)** ＝写しの中にだけ置いた `vite.only-<名前>.config.ts`（`export default { ...base, test: { ...base.test, include: ["<専用のテスト>"] } }`）で、専用のテスト 1 本に絞った。

### 3-2. 結果

| ファイル | 回し方 | 変異 | 殺された | 生き残った | 時間切れ | テストが触れない | エラー | 変異スコア | 使ったテスト（ファイル ／ 本数） | 全体の時間 | 1 変異あたり |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---:|---:|
| suggestionInput.ts | (全) | 27 | 27 | 0 | 0 | 0 | 0 | **100.00** | 6 ／ 147 | 50.3 秒 | 1.86 秒 |
| suggestionInput.ts | (専) | 27 | 25 | 0 | 0 | 2 | 0 | 92.59 | 1 ／ 14 | 10.1 秒 | 0.37 秒 |
| moveFilter.ts | (全) | 174 | 160 | 14 | 0 | 0 | 0 | **91.95** | 15 ／ 397 | 244.2 秒（4 分 3 秒） | 1.40 秒 |
| moveFilter.ts | (専) | 174 | 157 | 15 | 0 | 2 | 0 | 90.23 | 1 ／ 12 | 40.4 秒 | 0.23 秒 |
| text-filter.ts | (全) | 40 | 34 | 6 | 0 | 0 | 0 | **85.00** | 27 ／ 489 | 286.4 秒（4 分 45 秒） | 7.16 秒 |
| text-filter.ts | (専) | 40 | 32 | 8 | 0 | 0 | 0 | 80.00 | 1 ／ 20 | 13.0 秒 | 0.33 秒 |

- 時間は `stryker run` の壁時計（起動からレポートの書き出しまで）。1 変異あたり＝全体の時間 ÷ 変異の数。
- (全) の時間の大半は最初のテストの実行（dry run）である。Stryker のログの逐語＝moveFilter `Ran 397 tests in 1 minute and 26 seconds (net 65745 ms, overhead 20960 ms)` ／ text-filter `Ran 489 tests in 1 minute and 37 seconds` ／ suggestionInput `Ran 147 tests in 16 seconds`。(専) は 3 本とも約 1 秒。
- **(全) と (専) の差**（どちらで殺され、どちらで生き残ったか）:
  - suggestionInput: `selectAllOnFocus`（17 ・18 行目）の 2 変異は、専用のテストが関数を呼ばない（触れない）。(全) では画面のテスト（`SetplaySuggestionSection.test.tsx` 等）が殺した。
  - moveFilter: 156 ・157 行目の `tree?.nodes` → `tree.nodes`（OptionalChaining）と 180 行目の `mv.nameJa ?? undefined` → `mv.nameJa && undefined` は、(専) では生き残り、(全) では画面のテストが殺した。
  - text-filter: 79 行目 `filterByWordPrefix` の「検索語が空なら全件」の 2 変異は、(専) では生き残り、(全) ではキャラ選択の画面のテストが殺した。

### 3-3. 生き残った変異（(全) の 20 件・全件）

「見立て」は、その変異を殺すには何を確かめればよいか、の 1 行である。**等価な変異**＝元のコードと動きが変わらず、どんなテストでも殺せない変異（推測を含む）。

#### moveFilter.ts（14 件）

| # | 行:列 | 変異の種類 | 元 → 変異 | テストが確かめていない振る舞い（見立て） |
|---|---|---|---|---|
| 1 | 30:7 | ConditionalExpression | `!/^\d+$/.test(raw)` → `false` | 数字だけの形の確かめ。`Number()` が受け付けるが数字だけでない値（`1e3` ・`+5` ・`0x10`）を捨てることを、テストが見ていない |
| 2 | 30:8 | Regex | `/^\d+$/` → `/^\d+/` | 同上（`1e3` は `^\d+` に当たり `1000` として通る） |
| 3 | 30:8 | Regex | `/^\d+$/` → `/\d+$/` | 同上（`+5` ・`0x10` が通る） |
| 4 | 48:22 | ConditionalExpression | `raw === ""` → `false` | 推測：等価。空の文字列は `split(",")` → `positiveInt("")` が null → 空 → none と、同じ結果に落ちる |
| 5 | 48:30 | StringLiteral | `""` → `"Stryker was here!"` | 推測：等価（#4 と同じ） |
| 6 | 75:7 | ConditionalExpression | `sel.kind === "some" && sel.ids.includes(moveId)` → `false` | **同じ参照を返すこと**。既に在る技を足したとき、テストは `toEqual`（値が同じ）で見ており、`toBe`（同じもの）を見ていない（`moveFilter.test.ts:58`） |
| 7 | 75:20 | StringLiteral | `"some"` → `""` | 同上 |
| 8 | 96:23 | ConditionalExpression | `sel.kind === "some"` → `true` | 推測：等価。none のとき `new Set(undefined)` は空の集合になり、結果は同じ |
| 9 | 96:55 | ArrayDeclaration | `[]` → `["Stryker was here"]` | 推測：等価。数の id と文字列は一致しない |
| 10 | 156:34 | ArrayDeclaration | `tree?.nodes ?? []` → `?? ["Stryker was here"]` | **ツリーが null のときに余計な行が出ないこと。** 覆うテストは 1 本（`PunishPages.defaultCharacter.test.tsx`）で、行の数を確かめていない。専用のテストは tree=null を渡さない |
| 11 | 157:46 | ArrayDeclaration | `tree?.manualReviewNodes ?? []` → `?? ["Stryker was here"]` | 同上（手動確認の側） |
| 12 | 173:33 | BooleanLiteral | `prunedIds?.has(mv.id) ?? false` の `false` → `true` | **隠した技の一覧がまだ無い（null）とき、空中技 ・system の技が並ばないこと** |
| 13 | 173:8 | LogicalOperator | `prunedIds?.has(mv.id) ?? false` → `… && false` | **隠した技が空中技 ・system の技のときにも並ぶこと**（テストの「隠した技」は地上の通常技だけ） |
| 14 | 187:5 | CallExpression | `seen.add(n.moveId);` → `;` | **同じ技の id が成立ツリーと手動確認の両方に在るとき、1 行にまとまること**（推測：実際の応答でこの重なりが起きるかは未確認） |

#### text-filter.ts（6 件）

| # | 行:列 | 変異の種類 | 元 → 変異 | テストが確かめていない振る舞い（見立て） |
|---|---|---|---|---|
| 15 | 38:7 | ConditionalExpression | `q === ""` → `false` | 推測：等価。`"…".includes("")` は常に真なので、早く返すかどうかだけの違い |
| 16 | 38:13 | StringLiteral | `""` → `"Stryker was here!"` | 推測：等価（#15 と同じ） |
| 17 | 61:7 | ConditionalExpression | `q === ""` → `false` | 推測：等価。`startsWith("")` は常に真 |
| 18 | 61:13 | StringLiteral | `""` → `"Stryker was here!"` | 推測：等価（#17 と同じ） |
| 19 | 63:7 | ConditionalExpression | `t.startsWith(q)` → `false` | **区切りを含む検索語**（例＝`c.v` ・`m. b`）が全体の先頭一致で当たること。テスト（`text-filter.test.ts:114-128`）の検索語には区切りが無く、どれも語ごとの先頭一致で当たる |
| 20 | 49:24 | Regex | `/[\s._\-・]+/u` → `/[\s._\-・]/u` | 推測：等価。区切りが続くと空の語ができるが、空の語は空でない検索語に先頭一致しない |

- 内訳: 推測で等価＝9 件（#4 ・5 ・8 ・9 ・15〜18 ・20）／ 値は同じで参照だけが違う＝2 件（#6 ・7）／ **テストの穴と見えるもの＝9 件（#1〜3 ・10〜14 ・19）**。

### 3-4. 時間の比較（CI の時間への影響の材料）

| 対象 | 同じファイルの Vitest（壁時計・3 回） | Stryker (専) | Stryker (全) |
|---|---|---:|---:|
| suggestionInput.ts | 1.03 ／ 1.09 ／ 1.05 秒 | 10.1 秒 | 50.3 秒 |
| moveFilter.ts | 1.25 ／ 1.11 ／ 1.15 秒 | 40.4 秒 | 244.2 秒 |
| text-filter.ts | 1.09 ／ 1.07 ／ 1.07 秒 | 13.0 秒 | 286.4 秒 |
| 3 本まとめて | 3.3 秒（`Duration 1.92s`） | 63.5 秒（3 回の和） | 580.9 秒（3 回の和） |
| 参考: `web/` の全テスト（`vitest run`） | 159.2 秒（311 ファイル ・4,453 本。写しの木なので 8 ファイルが落ちた＝§5-1） | ― | ― |

- 比で言うと、(専) は Vitest の約 10〜35 倍、(全) は約 50〜270 倍。
- (全) が遅いのは、`related: true` が画面のテスト（jsdom で描く重いテスト）まで集めて dry run に回すため。text-filter は 27 ファイル ・489 本になった。
- 参考: `web/src` の非テストの `.ts` は 276 本、`.tsx` は 221 本ある。

**Stryker はテストを減らす手がかりを出すか（出力の事実）**:

- **「要らないテスト」「重複したテスト」の判定は出さない。**
- 出すのは clear-text の「All tests」の一覧で、テストごとに 3 つの印が付く。`✓ … (killed N)` ＝変異を N 個殺した ／ `~ … (covered N)` ＝N 個の変異を通ったが 1 つも殺していない ／ `✘ … (covered 0)` ＝変異に触れなかった。

| 実行 | ✓ | ~ | ✘ |
|---|---:|---:|---:|
| suggestionInput (全) | 14 | 123 | 11 |
| moveFilter (全) | 20 | 7 | 370 |
| text-filter (全) | 14 | 210 | 265 |
| suggestionInput (専) | 7 | 7 | 0 |
| moveFilter (専) | 12 | 0 | 0 |
| text-filter (専) | 9 | 11 | 0 |

- **★この印は「要らない」を意味しない。** Stryker は既定で、変異ごとに最初に赤になったテストで止まる（bail）。⇒ `~` は「ほかのテストが先に殺した」ことも含む。`✘` は「この変異のファイルを（間接に）import しているが、その関数を実行しない」テストで、たとえば `App.test.tsx` は 3 本の (全) すべてで `✘` だった。
- 設定の `disableBail: true` で止めずに全部のテストを回させれば「どのテストがどの変異を殺せるか」の全体が JSON（`killedBy`）に出る。今回は回していない（時間がさらに延びる）。

## 4. CI に組むとしたら（事実だけ）

### 4-1. shellcheck

| 項目 | 事実 |
|---|---|
| かかる時間 | 60 本で約 8 秒（逐次）／ 約 2.3 秒（4 並列）。取得は 2.5MB の tar.xz 1 本 |
| 初回に直す量（`-S error`） | 0 件 |
| 初回に直す量（`-S warning`） | 42 件（31 ファイル）。うち 26 件は `cd "$ROOT"` の 1 行の型で、同じ直し（`cd "$ROOT" \|\| exit 2` 等）が繰り返し使える。9 件は source されるファイルで、注記 1 行か `.shellcheckrc` で消える |
| 初回に直す量（既定） | 230 件（43 ファイル）。うち SC2016 の 117 件 ・SC2015 の 36 件は意図した書き方（§2-6） |
| 抑えの設定の量の見込み | `-S warning` なら、注記を数行（release-targets.sh の 9 件をまとめて抑える 1 行 ＋ 残りの数件）か、`.shellcheckrc` の 1〜2 行。既定なら、SC2016 ・SC2015 ・SC2329 を `.shellcheckrc` で切る（3 行程度）か、行の注記が 150 箇所を超える |
| 拾えないもの | `pipefail` の下の `printf … \| grep -q`（束 7 の型。§2-5） |
| 版の固定 | 公式にチェックサムのファイルが無いので、固定するなら取得した値（§1-1）をどこかに持つことになる |
| ライセンス | GPL-3.0（§1-1 の注） |
| CI のランナー | 推測：GitHub の `ubuntu-latest` には shellcheck が最初から入っている（このセッションでは GitHub のランナーを確かめられない。版はランナーの更新で変わる） |

### 4-2. StrykerJS

| 項目 | 事実 |
|---|---|
| かかる時間（今回の 3 本） | (専) で計 63.5 秒、(全) で計 580.9 秒（約 9 分 41 秒）。4 コア ・concurrency 4 |
| 1 変異あたり | (専) 0.23〜0.37 秒 ／ (全) 1.40〜7.16 秒 |
| 全体に回したときの見込み | 推測：`web/src` の非テストのファイルは 497 本ある。1 本あたり (専) と同じ 10〜40 秒なら数時間の規模になる。PR ごとに回すなら、変わったファイルだけに絞る形（Stryker の `--incremental` や、`mutate` を差分のファイルにする形）になる。今回は incremental を試していない |
| 初回に直す量 | 今回の 3 本で、テストの穴と見えるのは 9 件（§3-3）。変異スコアに閾値（`thresholds.break`）を置くなら、等価な変異（今回 9〜11 件）が残るため 100% は届かない |
| 抑えの設定 | 行の注記 `// Stryker disable next-line <変異の種類>: <理由>` で個別に抑えられる。今回の等価な変異を抑えるなら 9〜11 箇所 |
| 依存の量 | 173 パッケージ（§1-2）。`web/package.json` に入れるなら、devDependencies に 2 本（core ・vitest-runner）が増え、lockfile が 173 パッケージ分ふくらむ。peer の扱い（vitest の版）に気をつける必要がある（§1-2） |
| 作るファイル | `.stryker-tmp/`（サンドボックス）と `reports/mutation/`（既定のレポートの置き場）。今の `.gitignore` には無い |
| 写しの木で動かすときの制約 | §5-1 |

## 5. 想定外の発見

1. **`web/` のテストの中に、`web/` の外のファイルを読むものが 8 ファイルある。** `web/` だけを写した木で `vitest run` を回すと 8 ファイルが落ちた（テストの 2 本と、読み込みの時点で落ちた 6 ファイル）。読みに行くもの＝`Makefile` ・`character_data/*.csv` ・`migrations/000004_data_seed_moves.up.sql` ・`go.mod`（`リポジトリルート(go.mod)が見つからない`）。落ちたファイル＝`lockedLead.lane-sync.test.ts` ・`mobileStanceReachability.test.ts` ・`modifier-flag-labels.sync.test.ts` ・`moveSurfacing.roster.test.ts` ・`specialFamilyLabel.roster.test.ts` ・`specialFamilyRepresentativeName.roster.test.ts` ・`moveOrderDictionary.test.ts` ・`theme.test.ts`。**Stryker のサンドボックスも `web/` だけを写す**ので、これらのテストが変異の対象に関わると、Stryker の dry run で落ちる（推測。今回の 3 本では関係しなかった）。リポジトリで直接回すときも、サンドボックスの位置（`web/.stryker-tmp/…`）から見た `../Makefile` は無い。
2. **npm は peer の vitest を勝手に新しい版（5.1.0）で入れる。** Stryker を一時の木に入れるとき、`--legacy-peer-deps` を付けないとプロジェクトと違う vitest でテストが回る（§1-2）。
3. **既存のシェルスクリプトには、shellcheck の注記が既に 32 箇所ある**（§2-1）。今の CI ・devContainer には shellcheck が無いので、これらの注記を確かめる経路も今は無い。
4. **shellcheck の公式の releases にチェックサムのファイルが無い**（§1-1）。今回は PyPI の `shellcheck-py` の中のバイナリと突き合わせて同一を確かめた。
5. 本レポートの `check-md-emphasis.sh` は、このコンテナに `markdown-it-py` が無かったため、scratchpad に `pip install --target` で 4.2.0（スクリプトの床を測った版）を入れて回した。

---

*以上。道具 ・設定 ・依存はリポジトリに足していない。指摘は直していない。*
