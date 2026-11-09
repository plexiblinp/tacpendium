# M53-05 完了報告: pnpm を 10 系へ ／ devContainer のベースのイメージを上げる

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M53-05-pnpm-10-and-devcontainer-base.md` v1.2.0 |
| ブランチ | `claude/ipf-m53-05-y19fkh` |
| 着手基点 | `5867392` |
| 実施日 | 2026-10-24〜25 |
| 実施環境 | クラウドのセッション（Docker のデーモンなし）。**確かめに使った Node は scratchpad に置いた公式の v22.23.4**（ハッシュ照合済み。クラウドの備え付けは v22.22.0）。Go は go1.26.10 |
| 結論 | pnpm を **10.34.8** へ（lockfile 不変）。devContainer のベースのイメージを **`5-22-bookworm@sha256:6d80…7b9a`** へ。Codex CLI を **0.164.0** へ。devContainer の再ビルドと PR の CI は開発者の手番（§6） |

## 1. Plan の承認（§9.4）

- **§9.4-2（pnpm 10 の挙動の差への手当て）** ＝ 開発者の回答「**許可リストを足す (Recommended)**」。⇒ `web/package.json` に `pnpm.onlyBuiltDependencies: ["esbuild"]`。
- **pnpm の版** ＝ 開発者の回答「10.34.8 が問題のある版でないか、別セッションで調べてから確定。問題がありそうなら 7 にする」。⇒ 外部の調査（初回は 10.34.7 を推した）を受けて、**追補の調査で「10.34.8 へ更新する。10.34.7 を優先する理由は残っていない」**（CHANGELOG に 10.34.8 の修正 3 件・dist-tag `latest-10` が 10.34.8・deprecated なし）。⇒ **10.34.8**。
- **Codex CLI の版** ＝ 開発者の回答「0.164.0。Codex には承認を必要とする作業はあまり任せないので、あまり私には影響のない Issue なので」（外部の調査が挙げた `openai/codex#56570`＝Linux で承認の確認が出ない・Open を承知の上）。

## 2. §3.3 着手前の確認

### 2.1 eMudhra の対応（§3.3-1）

`go.mod:5` が `toolchain go1.26.10`、CI 4 本（`pr-checks` ・`release` ・`nightly-crossbuild` ・`security-vuln`）が `node-version: 22.23.4`。⇒ main に入っている。

### 2.2 pnpm の版を書いている箇所の全数（§3.3-2）

**走査のコマンド**（5 つの語。`docs/progress/` と `node_modules` ・`.git` を除く）：

```bash
grep -rnI -E '9\.13|pnpm@|packageManager|pnpm/action-setup|corepack' --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=progress . | wc -l
```

上げる前 **81 行**（39 ファイル）／ 上げた後 **85 行**。歴史の記録（`docs/instructions/phase*` ・`docs/handover/design-reports` ・`session-prompts` ・`followup-backlog` ・`parallel-board` ・`docs/process/archive` ・日付つきの裁定）を除いた**現役の箇所**と処置：

| 箇所 | 上げる前 | 処置 |
|---|---|---|
| `web/package.json:5` `packageManager` | `pnpm@9.13.0` | **`pnpm@10.34.8+sha512.f627a8e9…1fc5a8`**（正本） |
| `.devcontainer/Dockerfile` `ARG PNPM_VERSION` ・corepack の段 | `9.13` | `10.34.8` ・段を作り直した（§3.2） |
| `.devcontainer/devcontainer.json:12` `PNPM_VERSION` | `9.13` | `10.34.8` |
| **`.devcontainer/mobile-preview/devcontainer.json:29`** | `npm install -g pnpm@9.13` | `pnpm@10.34.8` |
| **クラウドのセッションの入口** `.claude/hooks/session-start.sh` | 版を持たない（PATH 上の pnpm を `web/` で呼ぶ） | 変更なし。`web/` の中では packageManager の版へ切り替わる（§5.3 で実測） |
| `.github/workflows/*.yml`（`pnpm/action-setup@v6` が 5 か所） | 版を書かず `package_json_file: web/package.json` | 変更なし。`pr-checks.yml:412` のコメントの版だけ直した |
| `AGENTS.md:400`（§11） | `pnpm 9.13` | `pnpm 10.34.8` |
| `docs/process/rules-commands-and-env.md:64` | `pnpm 9.13` ・`pnpm@9.13.x` | 10 系 ・`onlyBuiltDependencies` の 1 文を足した |
| `DEVELOPMENT.md:11,14` | `pnpm 9.13 以上` ・`pnpm@9.13.0` | 10 系 ・`pnpm@10.34.8` |
| `docs/process/remote-ops.md:50` | `pnpm 9.13` | 10 系 |
| `docs/process/rules-work-map.md:134` | `packageManager は 9.13.0` | `10.34.8`（クラウドの備え付けの実測値も更新） |
| `Makefile:24`（コメント） | 「pnpm 9.13.0 と 10.28.0 の両方で」 | **直さない**（実測の記録。10.34.8 でも `node_modules/.pnpm/lock.yaml` が lockfile とバイト一致することを本サブで確かめた＝§5.1） |
| `docs/design/01-tech-stack.md:153` | 版の数字を持たない（「packageManager が単一の正本」） | 直さない（設計書。CHANGE 不要の見込み） |
| `.claude/commands/` ・`.codex/` ・`scripts/` | 該当なし | — |

上げた後の現役の箇所に残る `9.13` は `Makefile:24` の 1 行だけ（`grep -E '9\.13'` で確認）。

**最新の版の一次情報**：npm のレジストリ `https://registry.npmjs.org/pnpm` の dist-tags ＝ `latest-10: 10.34.8` ・`next-10: 10.34.8`（2026-10-23 公開。10.34.7 は 2026-10-12）。`deprecated` は 10.34.7 ・10.34.8 とも無し。ハッシュは同レジストリの `dist.integrity`（`sha512-9ieo6XE0…`）を hex にしたもの。

### 2.3 CI の pnpm の導入の形（§3.3-3）

5 か所とも `pnpm/action-setup@v6` に `package_json_file: web/package.json` を渡し、版を書かない。action-setup v6 は `packageManager` の `+` 以降を外して版を取る（外部の調査が `src/install-pnpm/run.ts` で確認。**ハッシュの照合は action ではなく corepack が行う**）。⇒ ワークフローは変えない。

### 2.4 pnpm の公式の勧告（§3.3-8）

**pnpm 本体の版の表**（npm の bulk advisory API ＝ GitHub Advisory Database の写し。開発者の外部の調査が `github.com/pnpm/pnpm/security/advisories` の掲載 31 件と照合して一致を確認）：

| GHSA | 重大度 | 影響する版（10 系以前） | 修正の版 | 9.13.0 | 10.34.8 |
|---|---|---|---|---|---|
| GHSA-vq4v-j7r6-jq4m | high | <10.34.5 | 10.34.5 | 当たる | — |
| GHSA-c59q-g84q-2gj5 | high | <10.34.5 | 10.34.5 | 当たる | — |
| GHSA-vx52-2968-3vc6 | high | >=10.7.0 <10.34.5 | 10.34.5 | — | — |
| GHSA-qrv3-253h-g69c | high | <10.34.4 | 10.34.4 | 当たる | — |
| GHSA-72r4-9c5j-mj57 | high | <10.34.4 | 10.34.4 | 当たる | — |
| GHSA-fr4h-3cph-29xv | high | <10.34.4 | 10.34.4 | 当たる | — |
| GHSA-w466-c33r-3gjp | high | <10.34.2 | 10.34.2 | 当たる | — |
| GHSA-5wx6-mg75-v57r | high | <10.34.2 | 10.34.2 | 当たる | — |
| GHSA-gj8w-mvpf-x27x | high | <10.34.2 | 10.34.2 | 当たる | — |
| GHSA-3qhv-2rgh-x77r | moderate | <10.34.2 | 10.34.2 | 当たる | — |
| GHSA-4gxm-v5v7-fqc4 | moderate | <10.34.2 | 10.34.2 | 当たる | — |
| GHSA-q6j5-fjx5-2mc3 | moderate | <10.34.1 | 10.34.1 | 当たる | — |
| GHSA-rxhj-4m44-96r4 | high | <10.34.0 | 10.34.0 | 当たる | — |
| GHSA-hwx4-2j3j-g496 | high | <10.34.0 | 10.34.0 | 当たる | — |
| GHSA-cjhr-43r9-cfmw | moderate（外部の調査では高） | <10.34.0 | 10.34.0 | 当たる | — |
| GHSA-p4xf-rf54-rj3x | moderate | <10.34.0 | 10.34.0 | 当たる | — |
| GHSA-54hh-g5mx-jqcp | moderate | <10.34.0 | 10.34.0 | 当たる | — |
| GHSA-hg3w-7f8c-63hp | moderate | <10.33.4 | 10.33.4 | 当たる | — |
| GHSA-v253-rj99-jwpq | moderate | <10.28.2 | 10.28.2 | 当たる | — |
| GHSA-m733-5w8f-5ggw | moderate | <10.28.2 | 10.28.2 | 当たる | — |
| GHSA-6pfh-p556-v868 | moderate | <10.28.1 | 10.28.1 | 当たる | — |
| GHSA-6x96-7vc8-cm3p | moderate | <10.28.1 | 10.28.1 | 当たる | — |
| GHSA-xpqm-wm3m-f34h | moderate | <10.28.1 | 10.28.1 | 当たる | — |
| GHSA-2phv-j68v-wwqx | high | >=6.25.0 <10.27.0 | 10.27.0 | 当たる | — |
| GHSA-7vhp-vf5g-r2fw | high | <10.26.0 | 10.26.0 | 当たる | — |
| GHSA-379q-355j-w6rj | high | >10.0.0 <10.26.0 | 10.26.0 | — | — |
| GHSA-8cc4-rfj6-fhg4 | moderate | <10.0.0 | 10.0.0 | 当たる | — |
| GHSA-vm32-9rqf-rh3r | moderate | <9.15.0 | 9.15.0 | 当たる | — |
| GHSA-v23m-ccfg-pq9h | high | 11.3.0〜11.5.2 だけ | 11.5.3 | — | — |
| GHSA-2rx9-3g3h-c2jv | high | 12.0.0-alpha だけ | 12.0.0-alpha.5 | — | — |
| GHSA-5r98-f33j-g8h7 | high | `@pnpm/cafs` ほか（pnpm 本体ではない） | — | — | — |

**npm の API の照会の結果**（同じ API へ版ごとに投げた件数）：9.13.0 ＝ **26 件**（high 13）／ 10.28.0 ＝ 23 件 ／ 10.33.0 ＝ 19 件 ／ **10.34.5 ＝ 0 件 ／ 10.34.8 ＝ 0 件**。⇒ 10.34.8 はどの勧告にも当たらない。撤退条件には当たらない。

### 2.5 pnpm 10 の挙動の差の候補（§3.3-4）

ビルドスクリプト（`preinstall` ・`install` ・`postinstall`）を持つ依存を `web/node_modules/.pnpm` の全 `package.json` から走査した結果、**esbuild 0.25.12（`postinstall: node install.js`）の 1 件だけ**（ほかに 1 件当たった `ljharb-monorepo-symlink-test` は依存の中のテスト用の素材で、インストールの対象ではない）。Playwright の 2 パッケージは install のスクリプトを持たない（ブラウザは `pnpm exec playwright install` で別に入れる）。

### 2.6 ベースのイメージの差（§3.3-5）

**実測**＝MCR のレジストリから取ったイメージの設定（amd64）。**ほかは開発者の外部の調査**（`devcontainers/images` の履歴 `history/1.1.13.md` ・`history/5.2.3.md` ・`v0.4.35` の Dockerfile）。

| 項目 | `1-22-bookworm`（今まで） | `5-22-bookworm`（＝5.2.3） | 出典 |
|---|---|---|---|
| index の digest | `sha256:0d29e5fd…71af` | **`sha256:6d8043227ca99e19621859b847bbdb95a985f592e2f23b289d631a7184957b9a`**（`5.2.3-22-bookworm` も同じ） | 実測（Docker-Content-Digest）。指示書の値と一致 |
| amd64 の manifest | `sha256:375a211d…` | `sha256:a8473888…` | 実測。指示書 §1.1 の表と一致 |
| 作成日 ・release | 2025-05-30 ・v0.4.16 | 2026-10-09 ・v0.4.35 | 実測 |
| User ・remoteUser | root ・node | root ・node（同じ） | 実測 |
| uid | `useradd --uid 1000 … node` | 同じ行 | 実測（history の行。実地は再ビルドで `id node`） |
| Entrypoint ・Cmd | `docker-entrypoint.sh` ・`node` | 同じ | 実測 |
| PATH | `nvm/current/bin:npm-global/bin:…:/usr/local/bin:…` | 同じ | 実測 |
| Env の差 | — | `LANG=C.UTF-8` が増えた ・`NODE_VERSION=22.23.3` | 実測 |
| Debian | bookworm | bookworm（同じ） | 実測（`debian.sh … 'bookworm'`） |
| Node | 22.16.0 | 22.23.3（修正の前）⇒ **上書きの段を残す** | 実測 |
| features/node | `:1` | `:2`（`pnpmVersion` の既定は `latest`） | 実測 ・外部の調査 |
| 同梱の pnpm | 10.11.0（npm-global。eMudhra の対応の実地） | **12.10.1**。bin は `pnpm`・`pn`・`pnpx`・`pnx` の 4 つ（**Phase B のレビューが node feature の層を取得して確認**。製造の初稿は「未確認」としていた）⇒ **版によらず、本体を指す bin をすべて消す**（§3.2） | レビュー（層の一覧） |
| グローバルの ESLint | 9.27.0 | 10.12.0（本リポジトリは使っていない） | 外部の調査 |
| Git | 2.49.0 | 2.56.0 | 外部の調査 |
| apt のパッケージ | — | Debian が同じ bookworm なので、Dockerfile の `apt-get install` の名前はすべてそのまま | 推論（同じ配布の版） |

**Debian のサポートの期限**（**出典＝開発者の外部の調査**。`https://www.debian.org/releases/` ・`https://wiki.debian.org/LTS` ・`https://www.debian.org/News/2026/20260712`。**本セッションからは debian.org に届かなかった**＝403 ／ ENOTFOUND）：

| 版 | 通常のセキュリティサポートの終了 | LTS の終了 |
|---|---|---|
| Debian 12 bookworm | 2026-07-11（**終了済み**。2026-07-12 に LTS へ移った） | 2028-06-30 |
| Debian 13 trixie | 2028-08-09 | 2030-06-30 |

### 2.7 本セッションで確かめられる範囲（§3.3-6）

Docker のデーモンが無い。⇒ イメージのビルドは開発者の手番（§6）。本セッションでは Dockerfile の段の妥当性を、corepack の振る舞いの実測（§5.4）で裏付けた。

### 2.8 段 (ii) の基準値（§3.3-7。基点 `5867392` ・pnpm 9.13.0 ・Node v22.23.4）

```
$ go test -count=1 ./... > base-go.txt 2>&1; echo "go EXIT=$?"; grep -cE "^--- FAIL" base-go.txt
go EXIT=0
0
$ cd web && CI=true pnpm test > base-vitest.txt 2>&1; echo "vitest EXIT=$?"
vitest EXIT=0
 Test Files  265 passed (265)
      Tests  3549 passed (3549)
```

## 3. 実装（as-built）

### 3.1 pnpm（コミット `717d099`）

- `packageManager` ＝ `pnpm@10.34.8+sha512.f627a8e971343afe49dfd0f63d028234201dfa831d5cb588733e1e5f8db26bf16989a32161ab5c1b4db3b1fdbc373160606b5b89e002df6dd19a85adf91fc5a8`（corepack の形。今までの値はハッシュを持たなかった）。
- `pnpm.onlyBuiltDependencies: ["esbuild"]`（§9.4-2。`pnpm.overrides` の隣）。

### 3.2 devContainer（コミット `b5d3163`）

- `FROM mcr.microsoft.com/devcontainers/javascript-node:5-22-bookworm@sha256:6d8043227ca99e19621859b847bbdb95a985f592e2f23b289d631a7184957b9a`（タグと digest の両方）。
- **npm-global の pnpm を消す**。pnpm の本体（`node_modules/pnpm/`）を指す bin のリンクを `find -lname` ですべて消し（`pnpm`・`pn`・`pnpx`・`pnx`）、本体も消して、リンクが残っていないことを `test -z` で確かめる。版にも bin の名前にもよらない（Phase C の中-1 で直した。初稿は `pnpm`・`pnpx` だけを消していた）。
- **corepack の `--activate` を root と node の両方で打つ**。それぞれで `test "$(command -v pnpm)" = /usr/local/bin/pnpm` と `test "$(pnpm --version)" = "${PNPM_VERSION}"` を確かめ、外れたらビルドを落とす。
- `ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0`（ビルドの中と実行時に、corepack が対話の確認で止まらないため）。
- **残したもの**：Node の差し替え（22.23.4 ・ハッシュ照合 ・`node --version` の確かめ）、`/opt/venv` の markdown-it-py 4.2.0（pip 26.2.2）、apt の段。
- `devcontainer.json` の `PNPM_VERSION` を `10.34.8`、`mobile-preview/devcontainer.json` の `npm install -g pnpm@10.34.8`。
- **apt の段に `apt-get upgrade -y` を足した**（2026-10-25・開発者の承認。リビルドの前のサプライチェーンの確認＝§6.1 を受けて）。名前を挙げないベースイメージのパッケージ（ca-certificates ・libssl ・libcurl4 など）も、ビルドした日の版へ上がる。名前を挙げたパッケージは、もともと install がその日の最新を入れているので、失う再現性は小さい。

### 3.3 Codex CLI（コミット `4817875`）

`ARG CODEX_CLI_VERSION` ・`devcontainer.json` の `CODEX_CLI_VERSION` を `0.144.6` → **`0.164.0`**。npm の勧告は 0 件、`deprecated` なし（npm のレジストリで確認）。`engines` は `node >=16`（外部の調査）。

### 3.4 文書（コミット `01f9d73`）

§2.2 の表の「処置」のとおり。

## 4. 変更統計（`git diff --stat 5867392`。Phase A 終了時点）

```
 .devcontainer/Dockerfile                       | 36 +++++++++++++++++++++-----
 .devcontainer/devcontainer.json                |  4 +--
 .devcontainer/mobile-preview/devcontainer.json |  2 +-
 .github/workflows/pr-checks.yml                |  3 ++-
 AGENTS.md                                      |  2 +-
 DEVELOPMENT.md                                 |  4 +--
 docs/process/remote-ops.md                     |  2 +-
 docs/process/rules-commands-and-env.md         |  2 +-
 docs/process/rules-work-map.md                 |  2 +-
 web/package.json                               |  7 +++--
 10 files changed, 46 insertions(+), 18 deletions(-)
```

**新しいファイルは無い**（すべて既存ファイルの変更）。`web/pnpm-lock.yaml` ・`go.mod` ・`go.sum` ・`migrations/` ・`internal/` ・`web/src/` ・`cmd/` ・`docs/design/` ・`docs/handover/followup-backlog.md` は上の一覧に無い（＝変えていない）。

## 5. 実測（逐語）

### 5.1 pnpm 10.34.8 での frozen の install（`web/node_modules` を消してから）

```
$ cd web && pnpm --version
10.34.8
$ rm -rf node_modules && pnpm install --frozen-lockfile > p10-install.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ head -1 p10-install.txt
Lockfile is up to date, resolution step is skipped
$ grep -niE 'warn|ignored|build|postinstall|esbuild' p10-install.txt
17:.../esbuild@0.25.12/node_modules/esbuild postinstall$ node install.js
18:.../esbuild@0.25.12/node_modules/esbuild postinstall: Done
$ git diff -- web/pnpm-lock.yaml | wc -l
0
$ grep -E '"packageManager"|ignoredBuilds|storeDir|layoutVersion' node_modules/.modules.yaml
  "ignoredBuilds": [],
  "layoutVersion": 5,
  "packageManager": "pnpm@10.34.8",
  "storeDir": "/root/.local/share/pnpm/store/v10",
$ cmp node_modules/.pnpm/lock.yaml pnpm-lock.yaml && echo copy-identical
copy-identical
```

出力に「Update available! 10.34.8 → 12.15.0」の枠が出る（pnpm の通知。動作には効かない）。

### 5.2 pnpm 10 の挙動の差（§4.2）

| 候補 | 効く ／ 効かない | 実測 ・根拠 | 手当て |
|---|---|---|---|
| 依存のビルドスクリプトを既定で走らせない | **効く**（esbuild の 1 件） | 許可リストを足した状態で `postinstall: Done` ・`ignoredBuilds: []`（§5.1） | `onlyBuiltDependencies: ["esbuild"]`（§9.4-2） |
| 許可リストが無いとき | — | **未実測**（scratchpad の複製で試すインストールは権限の確認で止められた）。pnpm 10 の公式の既定（外部の調査＝10.0.0 のリリースノート ・settings）に依る | — |
| `onlyBuiltDependencies` の非推奨 | 効かない（10 系では有効） | 10.26.0 から後継 `allowBuilds`。**11 系で消える**（外部の調査） | 設計伝達レポート §4 へ申し送り |
| `package.json` の `pnpm` 欄（`overrides`）を読むか | 効かない | 10 系は読む（11 系から読まない＝外部の調査）。frozen が通り lockfile が不変（§5.1）＝overrides の結果が lockfile と一致 | なし |
| lockfile の形式 | 効かない | `lockfileVersion: '9.0'` のまま ・差分 0 行 | なし |
| store の版 | 効く（害なし） | `store/v10` へ入れ直した（9.13 は v3）。初回だけ取り直す | なし（devContainer は store を volume に持つ。再ビルド後の初回の install が遅くなるだけ） |
| `packageManager` への自動の切り替え | 効く（望む向き） | クラウドの備え付け 10.28.0 が `web/` の中で 10.34.8 へ切り替わる（§5.3） | なし |
| **`pnpm <script> -- <引数>` の `--`** | **効く**（Phase B の高-1。製造は見落としていた） | pnpm 9.13.0 は `--` を落として `["--run"]` を渡し、10.34.8 は `["--","--run"]` を渡す（最小のスクリプトで実測）。vitest は `--` より後ろを読まないため、`pnpm test -- --run` は watch へ入る（`pnpm test -- --run --version` は版を出さずにテストを走らせた） | `Makefile` の `test-web` と `pr-checks.yml` を `pnpm test --run` へ（`360163b`）。`pnpm test --run --version` → `vitest/4.1.11` |
| `pnpm dlx` | 効かない | `pnpm dlx playwright@1.63.0 --version` → `Version 1.63.0` ・EXIT=0 | なし |
| `pnpm exec` ・`pnpm test` ・`pnpm run build` ・`pnpm typecheck:e2e` | 効かない | 段 (ii) が緑（§5.6） | なし |

### 5.3 クラウドのセッションの pnpm（§4.5）

PATH の上の pnpm は `/opt/node22/bin/pnpm`（クラウドの環境が入れたもの）。

| 時点 | `web/` の外 | `web/` の中 |
|---|---|---|
| 上げる前（2026-10-24 実測） | 10.28.0 | 9.13.0 |
| 上げた後 | 10.28.0 | **10.34.8** |

SessionStart のフックが上げた後の版で動くこと（`web/node_modules` を消してからフックを走らせた）：

```
$ rm -rf web/node_modules && CLAUDE_PROJECT_DIR=$PWD bash .claude/hooks/session-start.sh; echo "hook EXIT=$?"
session-start: installed web/node_modules (make e2e / pnpm test の前提)
hook EXIT=0
$ grep -E '"packageManager"|ignoredBuilds' web/node_modules/.modules.yaml
  "ignoredBuilds": [],
  "packageManager": "pnpm@10.34.8",
```

⇒ **`web/` の外で打つ pnpm だけが 10.28.0 のまま残る**（環境の側。リポジトリからは直せない＝設計伝達レポート §4）。

### 5.4 devContainer の corepack の段の裏付け（scratchpad。corepack 0.36.0 ＝ Node 22.23.4 同梱）

```
$ export COREPACK_HOME=<空のディレクトリ>; corepack prepare "pnpm@10.34.8" --activate
Preparing pnpm@10.34.8 for immediate activation...
$ pnpm --version        # packageManager の無い場所
10.34.8
$ cat $COREPACK_HOME/lastKnownGood.json
{ "pnpm": "10.34.8" }
```

**`--activate` を打っていない COREPACK_HOME では、packageManager の無い場所で `pnpm --version` が 12.15.0（corepack の既定＝最新）を返した**（同じ scratchpad の別の COREPACK_HOME で実測）。⇒ 既定の版はユーザーごとに持つ。root だけで `--activate` すると、npm-global の pnpm を消した後の node ユーザーは `web/` の外で 12 系を取りに行く。⇒ Dockerfile は root と node の両方で `--activate` する（§3.2）。

### 5.5 §4.4 の破壊確認（packageManager を一時的に 9.13.0 へ戻した）

版の写しの一致を見る検査は足さなかった（指示書 §4.4「足さないなら走査の出力を貼る」）。⇒ 走査の出力は §2.2。戻したときに写しとの食い違いと動く版の差が出ることを示す：

```
--- 戻した状態の走査（packageManager の行）
5:  "packageManager": "pnpm@9.13.0",
--- Dockerfile/devcontainer の写しとの突合
.devcontainer/Dockerfile:24:ARG PNPM_VERSION=10.34.8
.devcontainer/devcontainer.json:12:      "PNPM_VERSION": "10.34.8",
web/ の中の pnpm: 9.13.0
--- 戻した後
$ git status --short
（出力なし）
```

### 5.6 段 (ii)（Phase A 終了時点 ・HEAD `01f9d73` ・Node v22.23.4 ・pnpm 10.34.8）

```
$ node --version; go version
v22.23.4
go version go1.26.10 linux/amd64
$ go test -count=1 ./... > ii-go.txt 2>&1; echo "go EXIT=$?"; grep -cE "^--- FAIL" ii-go.txt
go EXIT=0
0
$ make test-go-debug > ii-godebug.txt 2>&1; echo "test-go-debug EXIT=$?"; grep -cE "^--- FAIL" ii-godebug.txt
test-go-debug EXIT=0
0
$ cd web && CI=true pnpm test > ii-vitest.txt 2>&1; echo "vitest EXIT=$?"
vitest EXIT=0
 Test Files  265 passed (265)
      Tests  3549 passed (3549)
$ pnpm typecheck:e2e > ii-tce2e.txt 2>&1; echo "typecheck:e2e EXIT=$?"
typecheck:e2e EXIT=0
$ pnpm run build > i-build.txt 2>&1; echo "build EXIT=$?"      # コミット 1 の後（web/ はその後変えていない）
build EXIT=0
```

### 5.7 E2E 全数（HEAD `01f9d73` ・Node v22.23.4 ・`web/` の中の pnpm 10.34.8）

```
$ make e2e > ii-e2e.txt 2>&1; echo "e2e EXIT=$?"
e2e EXIT=0
$ grep -cE '^\s+✓' ii-e2e.txt; grep -cE '^\s+✘' ii-e2e.txt
492
0
$ tail -3 ii-e2e.txt
  492 passed (11.5m)
E2E ports: free (47390 5273 48390 49390)
```

（全 spec の個別の行は scratchpad の `ii-e2e.txt` に全量で落としてある。`make e2e` は `make e2e-build` で組み込みのビルドを作り直すため、pnpm 10 での `pnpm build` もここを通っている）

### 5.8 依存の監査（`pnpm audit`）と pnpm 本体の版は別の表（§7.4）

**pnpm 本体の版**は §2.4（10.34.8 は 0 件）。**依存の監査**（`cd web && pnpm audit`。pnpm 10.34.8。lockfile は上げる前と同じ＝本サブが変えたものではない）：

```
$ pnpm audit > audit.txt 2>&1; echo "audit EXIT=$?"
audit EXIT=1
11 vulnerabilities found
Severity: 1 low | 8 moderate | 2 high
```

| GHSA | 重大度 | 依存 | 影響する版 | 修正の版 |
|---|---|---|---|---|
| GHSA-587h-7wmj-h5pm | high | vite | <=6.4.3 | >=6.4.4 |
| GHSA-mrhx-c7xc-m3w5 | high | zod | <4.6.6 | >=4.6.6 |
| GHSA-698v-4r3x-3vcv | moderate | vite | <=6.4.3 | >=6.4.4 |
| GHSA-r825-w8mm-5pxw | moderate | vite | <=6.4.3 | >=6.4.4 |
| GHSA-rq7h-c2jc-7f22 | moderate | vite | <=6.4.3 | >=6.4.4 |
| GHSA-qxg6-89mg-rqv8 | moderate | @vitest/mocker | >=2.1.0-beta.7 <4.1.12 | >=4.1.12 |
| GHSA-xp26-3454-mjgp | moderate | @vitest/mocker | >=4.1.11 <4.1.12 | >=4.1.12 |
| GHSA-rj75-hqrm-r3gf | moderate | postcss-selector-parser | <7.1.6 | >=7.1.6 |
| GHSA-wrjc-x8rr-h8h6 | moderate | react-router | >=6.0.0 <7.18.0 | >=7.18.0 |
| GHSA-337j-9hxr-rhxg | moderate | react-router | >=6.4.0 <7.18.0 | >=7.18.0 |
| GHSA-9jrq-w75r-8gcw | low | vite | <=6.4.3 | >=6.4.4 |

依存は凍結中（`D-1193`）で、本サブは上げない（指示書 §1.3）。凍結の解除の後の材料として設計伝達レポート §4 に書く。

**CI の判定の見込み**（Phase B の中-2。`security-vuln` は `web/package.json` を変えた PR で走る）。判定のスクリプトを CI のモードで回した：

```
$ APP_CHECK_CI=1 bash scripts/app-build-supplychain-check.sh > supply.txt 2>&1; echo "EXIT=$?"
EXIT=1
=== 3. フロント依存 既知脆弱性 (pnpm audit) ===
  除外の一覧に無いもの: critical=0 high=1 moderate=5 low=1
    - GHSA-mrhx-c7xc-m3w5 [high] zod Zod can exhaust memory while validating oversized constrained collections
=== 総合判定 ===
ERROR
```

本環境の ERROR は vuln.go.dev に届かない（Forbidden）ためである。**CI では npm の段の zod の high（除外の一覧に無い）で WAIT ＝赤になる見込み。** lockfile は上げる前と同じで、本サブが起こしたものではない（main でも同じ結果になる見込み）。容認するかは開発者の判断（設計伝達レポート §4）。

### 5.9 追加の依頼：zod の勧告を除外の一覧へ（設計卓 `D-1218`・2026-10-25。コミット `c70773d`）

PR の check「vuln scan (govulncheck + pnpm audit)」が exit 2（WAIT）で赤になった（原因は §5.8 の zod GHSA-mrhx-c7xc-m3w5）。開発者の承認のもと、`scripts/vuln-exclusions.tsv` に 1 行足した：

- **勧告の一次情報**（`https://github.com/advisories/GHSA-mrhx-c7xc-m3w5`）：CVE-2023-54404 ・CWE-770 ・high（CVSS 4.0 で 8.2）。影響する版は 4.6.6 未満で、修正は 4.6.6。長さの上限の無い配列のスキーマへ攻撃者が大きな配列を送ると、`$ZodArray` の `handleArrayResult` が要素ごとの issue を上限なく溜め、メモリを使い切って落ちる。回避策の記載は無い。
- **本アプリの zod の使い方**（`web/src` の走査）：import は 2 ファイルだけ。(1) `features/combo/schema.ts` の `parseComboForm` を `ComboEditor.tsx:652` の保存（`onSave`）が呼び、エディタ自身の state から組んだ payload（`buildCreatePayload()`）を `safeParse` する。上限の無い配列は `steps`（`.min(1)` だけ）・`okiOptions` ・`modifiers.flags`。(2) `features/tag/hooks/useTagFormDialog.ts` の `zodResolver`（name ・category ・color の文字列。配列なし）。**どちらも入力は利用者自身の画面操作で、ネットワーク ・ファイル ・URL から zod に入る経路は無い。サーバは Go で、zod を使わない。** ⇒ 勧告の条件（攻撃者が配列を送り込む）に当たらないと判断して行を足した。
- **補足の事実**：zod 3.25.76 では `handleArrayResult` は `zod/v4/core/schemas.js` だけにあり、アプリが import する `zod` の入口は `./v3/external.js`。組み込みのビルド（`web/dist/assets/index-*.js`）の中の `handleArrayResult` は 0 件。ただし版の範囲（<4.6.6）の上では当たるので、容認の行として扱う。
- **行**：`GHSA-mrhx-c7xc-m3w5` ／ `npm` ／ `zod 3.25.76（直接の依存。web/ のブラウザ側だけ）` ／ `high` ／ reason（上の 2 点を書いた）／ revisit＝`M53-07 で zod を上げるとき ／ 期限 2026-11-30` ／ checked＝`2026-10-25`。

**確かめ**（`APP_CHECK_CI=1 APP_CHECK_GO_VULN=1 bash scripts/app-build-supplychain-check.sh`。手元は vuln.go.dev が Forbidden で総合判定が ERROR になるため、pnpm audit の側だけを貼る）：

```
$ APP_CHECK_CI=1 APP_CHECK_GO_VULN=1 bash scripts/app-build-supplychain-check.sh > supply2.txt 2>&1; echo "EXIT=$?"
EXIT=1
=== 3. フロント依存 既知脆弱性 (pnpm audit) ===
    - GHSA-mrhx-c7xc-m3w5 [high] zod → 除外の一覧で容認
  除外の一覧に無いもの: critical=0 high=0 moderate=5 low=1
=== 4. 除外の一覧 (scripts/vuln-exclusions.tsv) ===
  除外した: GHSA-337j-9hxr-rhxg (npm)
  除外した: GHSA-587h-7wmj-h5pm (npm)
  除外した: GHSA-mrhx-c7xc-m3w5 (npm)
  除外した: GHSA-rj75-hqrm-r3gf (npm)
  一覧に在るが出ていない: GHSA-vfj7-8cjw-p6xm (npm) → 直った ・依存が外れた可能性。一覧の行を見直す
  除外した: GHSA-wrjc-x8rr-h8h6 (npm)
```

除外の一覧に無い high は 0 件になった（WAIT の閾値は high 以上）。CI の緑は PR の再実行で確かめる。

## 6. 開発者の手動確認（§7.1-4）

**未実施**（devContainer の再ビルドと PR の CI は開発者の手番）。確かめる手順：

1. devContainer を再ビルドする（**「Dev Containers: Rebuild Container Without Cache」**。キャッシュが効くと apt の upgrade の層が古いまま使われる）。**ビルドが `test "$(command -v pnpm)" = …` か `test "$(pnpm --version)" = …` で落ちたら**、`which -a pnpm` と `ls /usr/local/share/npm-global/bin` の出力を添えて戻してほしい。
2. コンテナの中で：

```bash
id node; getent passwd node; echo "$SHELL"
node --version                      # v22.23.4
go version                          # go1.26.10
which -a pnpm; pnpm --version       # /usr/local/bin/pnpm ・10.34.8（web/ の外）
(cd web && pnpm --version)          # 10.34.8
ls -l /usr/local/share/npm-global/bin  # pnpm ・pn ・pnpx ・pnx が無いこと（codex ・claude ・eslint は残る）
codex --version                     # 0.164.0
python3 -c 'import markdown_it; print(markdown_it.__version__)'   # 4.2.0
bash .devcontainer/verify-env.sh
sudo /usr/local/bin/init-firewall.sh   # ファイアウォール（postStart で走るなら、そのログ）
bwrap --version; stat -c '%U:%G:%a' /usr/bin/bwrap   # root:root:4755
eslint --version                    # 10.12.0 の見込み（本リポジトリは使わない）
claude --version                    # latest（2026-10-25 時点は 2.1.310）。版を記録する
cat /etc/os-release                 # Debian 12 (bookworm)
apt-cache policy ca-certificates libssl3 libcurl4 curl   # Installed が Candidate と同じ（upgrade が効いた）
apt list --upgradable 2>/dev/null   # 空の見込み
sudo apt-get install -y debian-security-support && check-support-status   # LTS の対象外のパッケージ（chromium は対象外の見込み）
```

3. PR の CI で、`pr-checks` の要約表の `| pnpm | … |` 行が 10.34.8、`setup-node` が 22.23.4 で、`pr-checks` の全ジョブが緑であること。**`security-vuln` は赤（WAIT）になる見込み**（§5.8。zod の high。本サブが起こしたものではない）。

**記録（2026-10-25・リビルド後）**：開発者が `9225b73` で「Rebuild Container Without Cache」を行った。確かめは、開発者がコンテナの中で走らせた別の AI（Codex）による。報告の要旨：

| 項目 | 結果 | 判定 |
|---|---|---|
| OS ・ユーザー | Debian 12 ・node | ○ |
| Node ・Go | v22.23.4 ・go1.26.10 | ○ |
| pnpm | `web/` の外も中も **10.34.8** | ○ |
| Codex ・Claude Code | 0.164.0 ・2.1.310 | ○ |
| markdown-it-py | 4.2.0 | ○ |
| `verify-env.sh` | 実行できた 18 項目は合格。サンドボックスの中で 3 項目は省略 | ○（gopls の行は下の注記） |
| Vitest | 3,549 件成功 | ○ |
| E2E | 492 件成功 ・専用ポートは解放済み | ○ |
| 作業ツリー ・`web/pnpm-lock.yaml` | 変更なし | ○ |
| ファイアウォール | 起動ログに「完了」と疎通の確認の成功が記録されている。sudo での打ち直しは、エージェントの sudo を禁じる規則（`AGENTS.md` §10）で拒否された | ○（起動ログで確認） |
| bwrap の所有者 | Codex のサンドボックスの中では `nobody:nogroup:4755`（uid の付け替えによる見え方） | ○（**ビルドの中の `test "$(stat …)" = "root:root:4755"` が通っている**） |
| pnpm の置き場 ・npm-global の pnpm | 報告には個別の行が無い | ○（**ビルドの中の `test "$(command -v pnpm)" = /usr/local/bin/pnpm` と、本体を指すリンクが残っていない `test -z` が、root と node の両方で通っている**） |
| apt の upgrade | 実行時はファイアウォールでミラーに届かないため、いまの最新との比較はできない。入っている版は下の注記 | △（ビルドの中で実行済み） |
| `check-support-status`（Debian LTS の対象外） | 未実施（`debian-security-support` の導入に sudo が要る） | **未確認** |

- **gopls の行**：`verify-env.sh` は、gopls のキャッシュを作るときのエラーを成功として表示した（報告者の指摘）。本サブより前からある検査の形で、本サブは verify-env を変えていない。followup の原稿にした（設計伝達レポート §4-5）。
- **開発者の端末での追加の確かめ（2026-10-25）**：
  - `sudo apt-get update` は deb.debian.org へつながらない（`No route to host`）。**`init-firewall.sh` が外向きを既定で DROP し、許可リストに Debian のミラーが無いため**（設計どおり）。apt の upgrade はファイアウォールの前のビルドの中で走るので、ビルドには効いている。
  - `apt-cache policy`（ビルドの最後で apt の一覧を消しているので、Candidate は入っている版と同じになる。いまの Debian の最新との比較ではない）＝**ビルドした日の版**：

```
ca-certificates: Installed: 20250419~deb12u2
libssl3:         Installed: 3.0.22-1~deb12u1
libcurl4:        Installed: 7.88.1-10+deb12u15
curl:            Installed: 7.88.1-10+deb12u15
```

  - `debian-security-support` は入れられない（apt の一覧が無く、ファイアウォールでミラーにも届かない）。⇒ **`check-support-status` は未確認**。見るにはビルドの中で打つか、ファイアウォールの許可を変える必要があり、どちらも本サブの範囲の外なので行わない。
- **PR の CI**：未実施（PR はまだ作っていない）。`security-vuln` は赤の見込み（§5.8）。

### 6.1 リビルドの前のサプライチェーンの確認（2026-10-25）

開発者が `/devcontainer_rebuild_check` のプロンプトで外部の調査を行った（資料＝「Dev Container リビルド前のセキュリティ対応手順」2026-10-25）。**悪意のある版の公開 ・侵害の報告は挙がっていない。** 指摘は「注意」「一部注意」の水準で、処置は次のとおり。

| 指摘 | 処置 |
|---|---|
| Debian 12 は LTS（通常のサポートは 2026-07 に終了）。ベースイメージに無い修正を取り込むため apt の更新を | **採用**：apt の段に `apt-get upgrade -y`（§3.2）。リビルドは「Without Cache」。`check-support-status` で LTS の対象外を確かめる（§6 の手順） |
| ベースイメージは digest 固定を維持 | 済み（§2.6。MCR で照合） |
| curl などのライブラリ | apt の upgrade で上がる |
| golangci-lint の `curl \| sh`（スクリプト自体を照合しない。本サブより前からの形） | **本サブでは直さない**（開発者の判断＝起こりにくく、気にしなくてよい範疇）。followup の原稿（優先度 低）だけ設計伝達レポート §4-5 に置いた |
| Claude Code は latest | **latest のまま**（開発者の判断＝既存の方針）。リビルド後に `claude --version` を記録する |
| Codex CLI | `0.164.0` に固定済み |
| Chromium | Debian の `chromium` を apt で入れている（Playwright のブラウザの取得は使っていない）⇒ apt で最新になる。**Debian LTS では chromium はサポートの対象外の見込み**（`check-support-status` で確かめる） |

**このセッションで確かめたこと**：npm の勧告 API で pnpm 10.34.8 ・`@openai/codex` 0.164.0 ・`@anthropic-ai/claude-code` 2.1.310 はすべて 0 件。Node 22.23.4 の配布物は Dockerfile に固定したハッシュと一致した。

## 7. レビューと取り込み

### 7.1 集計

レビュー報告書：`docs/progress/m53-05-review.md`（fresh subagent。1 回目）。

| 優先度 | 件数 | 採用 | 不採用 |
|---|---|---|---|
| 高 | 2 | 2（高-1 ・高-2） | **0** |
| 中 | 3 | 3（中-1 は直した。中-2 ・中-3 は記録と原稿） | 0 |
| 低 | 3 | 2（低-1 は一部 ・低-3） | 1（低-2。既存の形で範囲外） |

- **「高」の不採用は 0 件**（採否と理由はレビュー報告書の末尾「取り込み結果（自動トリアージ）」）。
- 再レビューの往復は 1 回（初回のみ）。取り込みのコミットは `360163b`。
- **レビューの後の変更**：`apt-get upgrade -y` の 1 段（§3.2 ・§6.1。2026-10-25 の開発者の承認）はレビューの後に足したため、レビューを通っていない。変更は apt の RUN の先頭の 2 行と注記だけである。

### 7.2 取り込み分の確かめ（逐語）

**高-1**（`--` の受け渡し。最小のスクリプト `node a.js` で `process.argv.slice(2)` を出した）：

```
pnpm 9.13.0: '-- --run' -> ["--run"] ; '--run' ->
pnpm 10.34.8: '-- --run' -> ["--","--run"] ; '--run' -> ["--run"]
```

```
$ cd web
$ pnpm test --run --version          # 新しい形：引数が vitest に届く
vitest/4.1.11 linux-x64 node-v22.23.4
$ pnpm test -- --run --version       # 古い形：--version が読まれず、テストが走り出す
 RUN  v4.1.11 /home/user/combomgr/web
```

**中-1**（npm-global の bin の消し方。同じ形のディレクトリを scratchpad に作って、Dockerfile の RUN と同じ 3 段を打った）：

```
before: codex pn pnpm pnpx pnx
RUN 相当 EXIT=0
after: codex
```

### 7.3 段 (ii)（取り込み後）

取り込みで変えたのは `Makefile`（`test-web` の 1 行）・`pr-checks.yml`・`Dockerfile`・runbook。`web/` ・Go のコードは変えていない（`git diff --stat 01f9d73 360163b -- web/ internal/ cmd/` は空）。⇒ 変えたターゲットを回し直した。§5.6 ・§5.7 の Go ・E2E の記録はそのまま有効。

```
$ make test-web > c-testweb.txt 2>&1; echo "test-web EXIT=$?"
test-web EXIT=0
cd web && pnpm test --run
 Test Files  265 passed (265)
      Tests  3549 passed (3549)
```

## 8. 併せて更新が要るもの

- **消費した番号**：なし（CHANGE の番号は採っていない。原稿だけ＝設計伝達レポート §6）。
- **その番号の写し先**：なし。
- **マイグレの連番**：消費なし（`migrations/` の差分 0）。
- **版を上げた文書の参照元**：pnpm の版の写しは §2.2 の走査で全数を直した（`Makefile:24` の実測の記録だけ残す）。`pnpm test -- --run` の現役の箇所（`Makefile` ・`pr-checks.yml` ・runbook）を直した。指示書 ・起動キット ・引き継ぎ書の写しは歴史の記録なので直さず、設計伝達レポート §1-4 ・§4-5 に申し送った。
- **`docs/progress/progress-log.md`**：索引行を**追記済み**（`check-progress-log-index.sh` は追記の後に EXIT=0）。
- **設計伝達レポート**：`docs/handover/design-reports/20261025-m53-05-design-exceptions.md` を**作成済み**。
- **`docs-map.md`**：再生成しない（設計卓が行う＝`D-979`）。
- **Codex の派生物**（`.codex/` ・製造 Skill）：`.codex/` に pnpm ・Codex の版の写しは無く（走査で 0 件）、同期は不要。`AGENTS.md` の変更は §11 の版の 1 語だけ。

**最後の変更統計**（`git diff --stat 5867392`。Phase D の後）：

```
 .devcontainer/Dockerfile                           |  39 +-
 .devcontainer/devcontainer.json                    |   4 +-
 .devcontainer/mobile-preview/devcontainer.json     |   2 +-
 .github/workflows/pr-checks.yml                    |   7 +-
 AGENTS.md                                          |   2 +-
 DEVELOPMENT.md                                     |   4 +-
 Makefile                                           |   2 +-
 .../20261025-m53-05-design-exceptions.md           | 134 ++++++
 docs/process/public-release-runbook.md             |   2 +-
 docs/process/remote-ops.md                         |   2 +-
 docs/process/rules-commands-and-env.md             |   2 +-
 docs/process/rules-work-map.md                     |   2 +-
 docs/progress/M53-05-completion-report.md          | 452 +++++++++++++++++++++
 docs/progress/m53-05-review.md                     | 109 +++++
 docs/progress/progress-log.md                      |   6 +
 web/package.json                                   |   7 +-
 16 files changed, 754 insertions(+), 22 deletions(-)
$ git diff --numstat --diff-filter=A 5867392
134	0	docs/handover/design-reports/20261025-m53-05-design-exceptions.md
452	0	docs/progress/M53-05-completion-report.md
109	0	docs/progress/m53-05-review.md
```

新規のファイル 3 本はすべて deletions 0（`E-225`）。（完了報告自身の行数は、本節を書いた後に増えている）

## 9. 推測で決めたこと

- **推測**：同じ bookworm なので apt のパッケージ名はそのまま成り立つ（再ビルドで確かめる）。
- **推測**：`ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0` は実行時にも残してよい（corepack が版を取りに行くときの対話の確認を消すだけ）。
- `mobile-preview/devcontainer.json` の `features/node:1` も既定で pnpm（`latest`）を入れるが、後の `npm install -g pnpm@10.34.8` が同じ npm-global へ上書きする。`pnpmVersion: "none"` を足すのは本サブの範囲を広げるため見送った（`web/` の中では packageManager の版へ切り替わる）。
- `.devcontainer/verify-env.sh` は pnpm の版を照合しない（在れば ✓）。版の確かめは Dockerfile のビルドの中に置いた（§3.2）。verify-env へ足すのは範囲外とした。

## 10. 常設の検査（完了報告 ・`progress-log` ・設計伝達レポートを書き終えた後に回し直したもの）

`check-artifact-integrity.sh` を最初に、続けて `scripts/check-*.sh` の全数（各 `timeout 300 bash <検査> > <ファイル> 2>&1; echo "EXIT=$?"`）：

```
check-artifact-integrity.sh EXIT=0
check-browser-storage-keys.sh EXIT=0
check-change-number-sync.sh EXIT=0
check-code-doc-refs.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-derived-docs.sh EXIT=0
check-dist-readme.sh EXIT=0
check-doc-inventory.sh EXIT=0        （結果: 型に無いファイルなし）
check-doc-refs.sh EXIT=0
check-enum-sync.sh EXIT=0
check-followup-backlog.sh EXIT=0
check-go-test-count1.sh EXIT=0
check-import-order.sh EXIT=0
check-instruction-format.sh EXIT=0
check-manual-images.sh EXIT=0
check-md-emphasis.sh EXIT=0
check-migration-license.sh EXIT=0
check-playbook-index.sh EXIT=0
check-progress-log-index.sh EXIT=0
check-public-snapshot.sh EXIT=0
check-release-archive.sh EXIT=2      （dist/release が無い＝リリースの手順でだけ回す。対象外）
check-release-extraneous.sh EXIT=2   （同上）
check-release-version.sh EXIT=2      （引数の版が要る。同上）
check-stop-discipline.sh EXIT=0
check-third-party-attribution.sh EXIT=0
$ bash scripts/check-md-emphasis.sh docs/progress/M53-05-completion-report.md docs/progress/m53-05-review.md
検出: 0 行(ファイル指定のためベースライン比較を行わない)
```

（本節を書いた後に `check-progress-log-index.sh` ・`check-completion-report-md-emphasis.sh` ・`check-md-emphasis.sh`（ファイル指定）を回し直す＝下の 1 行）

```
check-progress-log-index.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-doc-inventory.sh EXIT=0
check-md-emphasis.sh（完了報告 ・レビュー報告書）検出: 0 行
```
