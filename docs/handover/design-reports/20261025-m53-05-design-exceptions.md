# 設計伝達レポート（例外レポート） — `M53-05`（pnpm 10 系 ・devContainer のベースのイメージ ・Codex CLI）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-25。`/ipf M53-05` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M53-05-pnpm-10-and-devcontainer-base.md` v1.2.0 |
| 実装コミット | ブランチ **`claude/ipf-m53-05-y19fkh`**（push 済み）。着手基点 `5867392`。実装 4（`717d099` pnpm ・`b5d3163` devContainer ・`4817875` Codex ・`01f9d73` 文書）＋ 取り込み 1（`360163b`）＋ レビューの後に足した apt の upgrade 1（`9225b73`・開発者の承認。**レビューを通っていない**）＋ docs |
| 関連 | 完了報告 `docs/progress/M53-05-completion-report.md` ／ レビュー `docs/progress/m53-05-review.md` |
| レビュー集計 | 高 2 / 中 3 / 低 3 ＝ 全 8 件。採用 7（うち中-2 ・中-3 は記録と原稿）／ 不採用 1（低-2）。「高」の不採用 0 件。再レビューの往復 1 回（初回のみ） |
| CHANGE / マイグレ / 依存 | CHANGE 0（原稿は §6）／ マイグレ 0 本 ／ **新規依存 0 ・lockfile の差分 0 行** ／ `docs/design/` ・`followup-backlog.md` ・`internal/` ・`web/src/` ・`go.mod` の差分 0。**版の固定の変更**＝pnpm 10.34.8 ・ベースのイメージ ・Codex CLI 0.164.0（いずれも開発者の承認＝`D-1201` ・`D-1203` ・本サブの Plan） |
| API・画面 | 変えていない。E2E 492 passed |
| Plan の承認 | §9.4-2 ＝ **許可リストを足す**（`pnpm.onlyBuiltDependencies: ["esbuild"]`）。pnpm の版 ＝ 開発者が外部セッションで 2 回調べ、**10.34.8**（追補で「10.34.7 を優先する理由は残っていない」）。Codex CLI ＝ **0.164.0**（`openai/codex#56570` を承知の上） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。

- §2 は **0 件**。
- **最重要は §1-4（pnpm 10 で `pnpm test -- --run` の `--run` が vitest に届かなくなった）と §4-2（PR の CI の `security-vuln` は赤の見込み＝容認するかは開発者の判断）。** devContainer の再ビルドは済み・合格（§4-1）。PR の CI は未実施。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 pnpm の版の全箇所（as-built）

| 箇所 | 値 |
|---|---|
| `web/package.json` `packageManager`（**正本**） | `pnpm@10.34.8+sha512.f627a8e9…1fc5a8`（ハッシュは npm の `dist.integrity` を hex にしたもの。照合するのは corepack。action-setup は `+` 以降を外して版だけを使う） |
| `.devcontainer/Dockerfile` `ARG PNPM_VERSION` | `10.34.8`（写し） |
| `.devcontainer/devcontainer.json` `PNPM_VERSION` | `10.34.8`（写し） |
| `.devcontainer/mobile-preview/devcontainer.json` | `npm install -g pnpm@10.34.8`（写し。ハッシュ照合なし＝既存の形） |
| CI（`pnpm/action-setup@v6` が 5 か所） | 版を書かない（`package_json_file: web/package.json`） |
| クラウドのセッション（`.claude/hooks/session-start.sh`） | 版を書かない。`web/` の中で packageManager の版へ切り替わる |
| 文書 | `AGENTS.md` §11 ・`rules-commands-and-env` ・`DEVELOPMENT.md` ・`remote-ops` §5 ・`rules-work-map` §3.2 を 10.34.8 へ |

**動く版の実測**：

| 場所 | `web/` の外 | `web/` の中 |
|---|---|---|
| クラウドのセッション（上げる前） | 10.28.0（`/opt/node22/bin/pnpm`） | 9.13.0 |
| クラウドのセッション（上げた後） | **10.28.0（環境の側。直せない）** | **10.34.8** |
| devContainer（再ビルド後の見込み） | 10.34.8（corepack の `--activate`） | 10.34.8 |
| CI | — | 10.34.8（action-setup が packageManager を読む） |

### §1-2 pnpm 本体の勧告の表 ・依存の監査（別の表）

- **pnpm 本体**：公式の勧告 31 件（開発者の外部調査が `github.com/pnpm/pnpm/security/advisories` で照合）を版ごとに表にした（完了報告 §2.4）。npm の勧告 API では **9.13.0 ＝ 26 件（high 13）／ 10.34.8 ＝ 0 件**。
- **依存の監査**（`pnpm audit`。lockfile は不変で、本サブが起こしたものではない）：11 件（high 2＝vite GHSA-587h-7wmj-h5pm〔除外の一覧で容認済み〕・**zod GHSA-mrhx-c7xc-m3w5〔除外の一覧に無い〕**／ moderate 8 ／ low 1）。表は完了報告 §5.8。

### §1-3 pnpm 10 の挙動の差（実測の表は完了報告 §5.2）

- **ビルドスクリプト**：今の依存で持つのは esbuild だけ。`onlyBuiltDependencies: ["esbuild"]` で今までどおり走る（`ignoredBuilds: []`）。**`onlyBuiltDependencies` は 10.26.0 から非推奨（後継 `allowBuilds`）で、11 系では消える**（§4-5）。
- **store** は `v10` へ入れ直す（初回だけ遅い）。lockfile の形式（v9）・`pnpm dlx` ・`pnpm exec` は変わらない。
- **`packageManager` への自動の切り替え**：備え付けの pnpm 10.28.0 も `web/` の中では 10.34.8 で動く。

### §1-4 ★`pnpm <script> -- <引数>` の `--` の受け渡しが変わった（レビュー 高-1）

pnpm 9.13.0 は `--` を落とし、10.34.8 は `--` もスクリプトへ渡す（実測）。vitest は `--` より後ろを読まないため、**`pnpm test -- --run` は watch へ入る**（CI ・エージェントでは watch にならず緑のまま＝気づけない）。`Makefile` の `test-web` と `pr-checks.yml` を **`pnpm test --run`** へ直した。

- **★指示書・引き継ぎ書の写しに `cd web && pnpm test -- --run` が多数残っている**（`docs/instructions/M42-02` ・`M42-03` ・`M44-02`〜`04` の段 (ii) の行、`docs/human-notes/phase-startup-kit/phase5-kickoff-startup-kit.md:402` ほか）。歴史の記録と開発者のメモなので製造は直していない。**次の指示書・起動キットを書くときは `pnpm test --run`（または `CI=true pnpm test`）と書くこと。**

### §1-5 ベースのイメージ

- `FROM mcr.microsoft.com/devcontainers/javascript-node:5-22-bookworm@sha256:6d8043227ca99e19621859b847bbdb95a985f592e2f23b289d631a7184957b9a`（タグと digest。MCR の Docker-Content-Digest で 2026-10-24 に照合。`5.2.3-22-bookworm` も同じ）。
- **差の表**（完了報告 §2.6）：User ・remoteUser（node）・uid 1000 の行 ・Entrypoint ・PATH ・Debian（bookworm）は同じ。Node 22.16.0 → 22.23.3、`LANG=C.UTF-8` が増え、features/node が `:1` → `:2`。
- **Node の上書き**（22.23.4 ・ハッシュ照合）は残した（イメージの Node は 22.23.3）。
- **同梱の pnpm は 12.10.1**（bin は `pnpm`・`pn`・`pnpx`・`pnx`。レビューが層から確認）。本体を指す bin をすべて消し、残っていないことをビルドの中で確かめる。
- **corepack の既定の版はユーザーごと**（COREPACK_HOME の `lastKnownGood.json`）。`--activate` を root と node の両方で打ち、両方で `command -v pnpm` ＝ `/usr/local/bin/pnpm` と版を確かめる（外れたらビルドが落ちる）。`--activate` しないと、packageManager の無い場所では corepack の既定（最新＝12.15.0）が出た（実測）。
- `ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0` を足した。
- **apt の段に `apt-get upgrade -y` を足した**（2026-10-25・開発者の承認。リビルドの前の外部の調査＝完了報告 §6.1）。ベースイメージ（2026-10-09 作成）に入っていて Dockerfile で名前を挙げないパッケージ（ca-certificates ・libssl ・libcurl4 など）も、ビルドした日の版へ上がる。eMudhra の件（2026-10-21）は ca-certificates に関わりうる（Debian の更新の有無は未確認）。
- Debian の期限（出典＝開発者の外部調査）：Debian 12 の通常のサポートは **2026-07-11 で終了済み**（LTS は 2028-06-30 まで）。Debian 13 は通常のサポートが 2028-08-09 まで、LTS が 2030-06-30 まで。

### §1-6 Codex CLI

`0.144.6` → **`0.164.0`**（npm の勧告 0 件 ・deprecated なし）。**`openai/codex#56570`（Linux で、`workspace-write` ＋ `on-request` のとき承認の確認が出ない・Open）は、開発者が承知の上で採った。**

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### §3-1 開発者へ確認して確定した点

| # | 点 | 確定 |
|---|---|---|
| 1 | §9.4-2 | 許可リストを足す |
| 2 | pnpm の版 | 10.34.8（外部調査を 2 回） |
| 3 | Codex CLI の版 | 0.164.0（issue を承知の上） |

### §3-2 推測で進めた点（指示書 §9.2）

- 同じ bookworm なので、apt のパッケージ名はそのまま成り立つ（再ビルドで確かめる）。
- `packageManager` にハッシュを付けた（今までは付いていなかった）。action-setup がこの形を読むことは外部調査がソースで確かめたが、実地は PR の CI で確かめる。
- `ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0` は実行時にも残す。
- `make test-web` の watch は、本環境では vitest がエージェントと判定して watch に入らないため、人の端末での「止まらない」は未実測（引数が届かないことは実測した）。
- 許可リストが無いときに esbuild のスクリプトが止まることは、scratchpad での試行のインストールが権限の確認で止められたため未実測（pnpm 10 の公式の既定に依る）。

## §4 設計担当が未把握の残課題・申し送り

- **§4-1 開発者の確認（§7.1-4）**：**devContainer の再ビルドは済み・合格**（2026-10-25。`9225b73` を「Rebuild Container Without Cache」。開発者がコンテナの中で走らせた別の AI と、開発者の端末で確かめた。詳細は完了報告 §6）。
  - **合格**：Debian 12 ・node ユーザー ・Node v22.23.4 ・Go go1.26.10 ・pnpm は `web/` の内外とも 10.34.8 ・Codex 0.164.0 ・Claude Code 2.1.310 ・markdown-it-py 4.2.0 ・`verify-env.sh`（実行できた 18 項目）・Vitest 3549 ・E2E 492 ・作業ツリーと lockfile は不変。ファイアウォールは起動ログで完了と疎通の確認を確かめた。
  - **ビルドの中の `test` で担保**：PATH 上の pnpm が `/usr/local/bin/pnpm`（root と node）・npm-global に pnpm の本体を指すリンクが無い ・bwrap が `root:root:4755`（Codex のサンドボックスの中では `nobody:nogroup` に見えるが、uid の付け替えによる見え方）。
  - **apt の upgrade の版**（ビルドした日の版。実行時は `init-firewall.sh` が Debian のミラーへの通信を止める＝設計どおり。そのため、いまの最新とは比べられない）：ca-certificates 20250419~deb12u2 ・libssl3 3.0.22-1~deb12u1 ・libcurl4 / curl 7.88.1-10+deb12u15。
  - **未確認**：`check-support-status`（Debian LTS の対象外のパッケージ。実行時はファイアウォールで `debian-security-support` を入れられない。ビルドの中で打つか、許可を変える必要があり、範囲の外なので行わない）・**PR の CI**（PR はまだ作っていない）。
  - `verify-env.sh` の gopls の行が、キャッシュ作成のエラーを ✓ と表示した（本サブより前から。原稿は §4-5）。
- **§4-2 ★PR の CI で `security-vuln` が赤（WAIT）になる見込み**：`web/package.json` を変えたので走る。zod の high（GHSA-mrhx-c7xc-m3w5）が `scripts/vuln-exclusions.tsv` に無い（判定のスクリプトを CI のモードで回して確かめた。本環境では vuln.go.dev に届かず総合判定は ERROR）。**本サブが起こしたものではない**（lockfile は不変）。**容認の行を足すか（期限つき）、凍結の解除の後に zod を上げるかは開発者の判断。** 同じ判定で「`GHSA-vfj7-8cjw-p6xm` は一覧に在るが出ていない」も出た（既存の followup `vuln-exclusion-stale-ghsa-vfj7`）。
- **§4-2a 【D-1218 の依頼で対応済み】zod の勧告を除外の一覧へ足した**（コミット `c70773d`・開発者の承認）。行＝`GHSA-mrhx-c7xc-m3w5` ／ npm ／ zod 3.25.76 ／ high ／ revisit「M53-07 で zod を上げるとき ／ 期限 2026-11-30」。reason は、勧告の一次情報（CVE-2023-54404 ・<4.6.6 ／ 修正 4.6.6 ・上限の無い配列のスキーマへ攻撃者が大きな配列を送るとメモリを使い切る）と、`web/src` の事実から書いた。zod はブラウザの中の 2 か所（コンボのエディタの保存で、自分の state から組んだ payload を `safeParse`／タグのフォームの `zodResolver`）だけで、入力は利用者自身の画面操作である。ネットワーク ・ファイル ・URL から zod に入る経路は無く、サーバは Go である。⇒ 勧告の条件に当たらない。判定のスクリプトを CI のモードで回すと、npm の側で zod が「除外した」に並び、除外の一覧に無い high は 0 件（moderate 5 ・low 1）。手元は vuln.go.dev に届かず総合判定は ERROR。CI の緑は PR の再実行で確かめる。逐語は完了報告 §5.9。
- **§4-3 凍結（`D-1193`）の Node の解除の材料**：pnpm 10.34.8 が使われる場所＝**CI（5 ワークフロー）・devContainer（再ビルドの後）・クラウドのセッションの `web/` の中**。**`web/` の外で打つ pnpm だけは、クラウドの環境の備え付け（10.28.0。勧告に当たる版）が残る**——リポジトリの中からは直せない（クラウドの環境の設定〔Setup script〕か、開発者の手元の操作）。依存の追加 ・更新は `web/` の中で打つので、解除の条件は満たせる見込み。なお Node はクラウドの備え付けが v22.22.0 のまま（eMudhra の対応の申し送りどおり）。
- **§4-4 followup を閉じる候補**：`pnpm-9-unsupported-high-advisories`（§1-1 ・§1-2）・`devcontainer-base-image-1x-frozen`（§1-5。再ビルドの確認の後）・`devcontainer-base-image-pnpm-shadows-corepack`（§1-5。同上）・`pnpm-version-doc-vs-runtime`（§1-1。文書と packageManager は揃った。クラウドの `web/` の外の 10.28.0 は §4-3）・`devcontainer-codex-cli-version-stale`（§1-6）。
- **§4-5 新規登録の候補（§J 行の原稿・停止時記録ではない）**：

| ID（スラッグ） | 発生元 | 内容 | 再開に必要な条件 | 記録日・状態 |
|---|---|---|---|---|
| `pnpm-11-only-built-dependencies-removed` | M53-05（Plan の外部調査 Q5。完了報告 §5.2） | `web/package.json` の `pnpm.onlyBuiltDependencies` ・`pnpm.overrides` は、pnpm 11 系では読まれない（`allowBuilds` ・`pnpm-workspace.yaml` へ移す） | pnpm 11 ・12 系へ上げるサブ（`pnpm-10-to-12-before-2027-04`）で一緒に移す | 2026-10-25・新規 |
| `pnpm-test-double-dash-in-instruction-copies` | M53-05（レビュー 高-1） | 指示書 ・起動キットの写しに `pnpm test -- --run` が残る（§1-4） | 指示書のテンプレート ・起動キットの生成元を直す（設計卓） | 2026-10-25・新規 |
| `session-start-dockerfile-line-ref-stale` | M53-05（レビュー 低-1） | `.claude/hooks/session-start.sh:133` の「`.devcontainer/Dockerfile:129-135`」が失効（govulncheck の段は別の行）。指示書 §2.3 の例外条項の外で直さなかった | 段の名前で書き直す（改善レーン） | 2026-10-25・新規 |
| `devcontainer-golangci-lint-install-script-unverified` | M53-05（リビルド前の外部の調査。完了報告 §6.1） | `Dockerfile` の golangci-lint の段は `curl -sSfL https://golangci-lint.run/install.sh \| sh` で、スクリプト自体を照合しない（Go ・Node は ARG のハッシュで照合する）。配布元が乗っ取られると、ビルド中に任意のスクリプトが node の権限で走り、イメージに仕込みを残しうる。開発者の判断＝起こりにくく急がない（優先度 低） | 直すなら、リリースの tarball を ARG のハッシュで照合してから展開する形へ（改善レーンか、次に devContainer を触るサブ） | 2026-10-25・新規 |
| `verify-env-gopls-cache-error-shown-as-ok` | M53-05（リビルド後の確認。完了報告 §6） | `.devcontainer/verify-env.sh` の gopls の行が、キャッシュを作るときのエラーを成功（✓）として表示した（開発者が走らせた別の AI の報告。本サブより前からある形） | verify-env の gopls の確かめを、終了コードか出力で判定する形へ直す（改善レーン） | 2026-10-25・新規 |
| `codex-0-164-linux-approval-prompt` | M53-05（Plan の開発者の決定） | Codex CLI 0.164.0 は `openai/codex#56570`（Linux で承認の確認が出ない・Open）を承知で採った。`/permissions` で選び直すと直るとの報告あり | issue が直った版が出たら上げる | 2026-10-25・新規 |

- **§4-6 リリースノートの原稿（1 行）**：「開発環境：pnpm を 10.34.8 へ上げました（9 系の既知の脆弱性への対応）。devContainer のベースのイメージを更新しました。アプリの動作は変わりません。」（利用者向けの変更は無いため、リリースノートに載せない判断もありうる）
- **§4-7 停止時記録の原稿**：なし（往復上限に達していない）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 5867392 -- web/pnpm-lock.yaml web/src/ internal/ cmd/ migrations/ docs/design/ docs/handover/followup-backlog.md go.mod go.sum` が空。
- 新しいファイルは完了報告 ・レビュー報告書 ・本書の 3 本だけ（コードの新規ファイルは無い）。
- 段 (ii)：Go の全数 ・debug タグ ・Vitest 3549 ・E2E 492 は、すべて基準値と同数で緑（Node v22.23.4 ・pnpm 10.34.8）。

## §6 CHANGE 起票のたたき台

- **`DES-001` §2（`docs/design/01-tech-stack.md:153` の段落）**（レビュー 中-3。要否は設計卓の判断）。今の記述は「★pnpm は `web/package.json` の `packageManager` が単一の正本である」で、同じ段落の Go には「devContainer は `Dockerfile` の `ARG GO_VERSION` に別の写しを持つ」と書いてある。as-built は pnpm にも写しが 3 か所ある。原稿：「★pnpm は `web/package.json` の `packageManager`（`pnpm@10.34.8+sha512.…`）が正本である。devContainer は `Dockerfile` の `ARG PNPM_VERSION` ・`devcontainer.json` ・`mobile-preview/devcontainer.json` に写しを持つ（CI は写しを持たない）。pnpm 10 は依存のビルドスクリプトを既定で走らせないため、許す依存を `pnpm.onlyBuiltDependencies` に挙げる（今は esbuild）。」
- 同じ段落の `1.26.8`（今は 1.26.10）・「3 か所に `node-version: 22` を直書き」（今は `22.23.4`）も as-built と食い違う（本サブ以前から。eMudhra の対応の `CHANGE-276` の扱いと合わせて設計卓が判断）。
- devContainer のベースのイメージ（タグ ・digest）を設計書に書くかは設計卓の判断（今の DES-001 には書かれていない）。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい。

- **パッケージマネージャのメジャーの上げでは、引数の受け渡し（`--`）を候補に入れる。** 製造が作った挙動の差の表はビルドスクリプト ・store ・lockfile ・dlx を見たが、`pnpm test -- --run` を見落とした。**CI とエージェントでは watch にならないため、テストは緑のまま**で、人の端末でだけ止まる。見つけたのはレビューで、段 (ii) を `make test-web` ではなく `CI=true pnpm test` で回していたことが発見を遅らせた（標準の経路を通すこと）。
- **ベースのイメージの「同梱物の版」は、イメージの層を取れば確かめられる。** 製造は「未確認」とし、bin の名前を推測で 2 つ（`pnpm`・`pnpx`）だけ消した。レビューは層を取得して 12.10.1 ・bin 4 つを確かめた。**消す対象は名前で列挙せず、「本体を指すリンク」で選ぶ。**
- **corepack の `--activate` はユーザーごとである。** root で打っても node ユーザーには効かない（`lastKnownGood.json` は COREPACK_HOME ごと）。
