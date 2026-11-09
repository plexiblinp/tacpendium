# 指示書 M53-05: pnpm を 10 系へ上げる ／ devContainer のベースのイメージを上げる

| 項目 | 内容 |
|------|------|
| 文書ID | M53-05 |
| バージョン | 1.2.0 |
| 推奨モデル | 高精度実装（パッケージマネージャのメジャーの上げと devContainer の土台の差し替え。挙動の差を実測で確かめる。実モデルはセッション起動時に開発者が選ぶ＝`docs/process/model-upgrade-ops.md` §0） |
| Plan Mode | **必須**（§3.3 の実査結果と §9.4 の 2 点を示し、開発者の承認を得てから実装に入る。**★§9.3 の撤退条件に当たったら、Plan の段で止めて報告する**） |
| 型 | 通常（道具 ・CI ・devContainer ・文書）。**スキーマ変更なし ・マイグレなし ・アプリのコードの変更なし ・新規依存なし。** **版の固定の変更**＝pnpm（`web/package.json` の `packageManager`）・devContainer のベースのイメージ（**開発者の承認＝`D-1201`**） |
| CHANGE | **見込みあり**（`DES-001` §2 の pnpm の版の記述 ・devContainer の記述が在れば。**設計卓が受理の手番で as-built を見て起票＋同時反映する**） |
| 機械レビュー | 必須。チェックリスト＝`docs/instructions/reviews/M53-05-review-checklist.md` |
| 参照してよい先行資料 | 設計伝達レポート `docs/handover/design-reports/20261022-emudhra-response-design-exceptions.md`（§1-1 の Node の固定の形 ・§4-3 の pnpm とベースのイメージの原稿）／ 完了報告 `docs/progress/20261022-emudhra-node-update-completion-report.md`（§5.5 のベースのイメージの差の見込み）（**★他サブの指示書・チェックリストは含めない**＝D-217） |
| 並列性 | **`M51-01` ・`M53-06` と並列で投入する**（**1.2.0＝開発者の決定・`D-1216`**。修正の無い高い勧告への対応で、待つほど危険が続くため）。lockfile ・`.devcontainer/` ・`packageManager` を触るのは本サブだけ（`M51-01` は `web/src`、`M53-06` は `go.mod`）。**マージは本サブを先にする**（後の 2 本は取り込んでから全数を回し直す）。以下は 1.1.0 の記述： ~~**単独が望ましい**（`web/package.json` ・lockfile ・`.devcontainer/` ・CI を触る。走行中のサブが無い時期に）~~ |
| 依存 | **eMudhra の対応（`claude/nifty-cannon-w4fnpa`）のマージ**（Node 22.23.4 の固定 ・Dockerfile の Node の上書きの上に積む） |
| 想定所要時間 | 300〜480 分 |
| 作成者・作成日 | 設計担当 Claude（設計卓・フェーズ5 の 6 代目）/ 2026-10-22 |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.2.0 | 2026-10-24 | **開発者の別セッションの調査資料（pnpm の版と脆弱性）を受けて 4 点を足した**（`D-1216`）＝(1) 全数に `.devcontainer/mobile-preview/devcontainer.json` ・クラウドのセッションの入口（`.claude/hooks/session-start.sh`）を名指し ／ (2) **pnpm の全部の公式勧告**（GHSA-vq4v-j7r6-jq4m ・GHSA-hwx4-2j3j-g496 を含む）を着手時に確かめて上げる先を決める（§3.3-8 ・§4.1）／ (3) 依存の監査と pnpm 本体の版を分けて報告する（§7.4）／ (4) クラウドのセッションで動く pnpm の版を実測する（§4.5 ・§5）。並列性＝`M51-01` ・`M53-06` と並列 ・マージは本サブを先に。followup `pnpm-version-doc-vs-runtime` を本サブへ割り付けた |
| 1.1.0 | 2026-10-23 | **ベースのイメージを `5-22-bookworm`（digest つき）に決めた ・移すときの必須作業を足した ・Codex CLI の版の上げを足した ・markdown-it-py の venv を保つことを足した**（`D-1203`。開発者の外部調査＝推奨 `5-22-bookworm` ・移行リスク中 ・`1-` の系列は公式のセキュリティパッチの対象外 ・trixie は apt の t64 改名 7 件などで後日の別件。digest は eMudhra の製造が MCR で照合）。§9.4-1 を外した |
| 1.0.0 | 2026-10-22 | 初版（`D-1201`）。開発者の承認＝サブ番号 `M53-05` ・上げる先は pnpm 10 系の最新 ・ベースのイメージも上げる |

---

## 1. 背景と目的

### 1.1 背景

- **pnpm 9 系に、修正の無い高い勧告がある**（followup `pnpm-9-unsupported-high-advisories`。修正は 10.34.5 以上だけ）。依存の tarball の展開 ・lockfile の解釈の欠陥で、**依存を足す ・上げる操作で当たる**。⇒ **依存の凍結（`D-1193`）の Node の側は、本サブの受理で解く**（`D-1200` の順）。 **【1.2.0】勧告は 1 件ではない**＝GHSA-vq4v-j7r6-jq4m（10.34.5 未満の 10 系とそれより古い版。**依存の tarball で `pnpm install --ignore-scripts` でも任意のファイルの書き込みが起こりうる**）・GHSA-hwx4-2j3j-g496。**10.34.5 は前者の修正の下限であり、全部の勧告に対する安全の保証ではない。** また **`--frozen-lockfile` は依存の解決の固定であって pnpm 本体の対策ではなく、`pnpm audit` は依存の検査であって pnpm 本体の版を見ない**（開発者の別セッションの調査資料 2026-10-24）。
- **devContainer のベースのイメージ `javascript-node:1-22-bookworm` は 2025-05-30 から更新されていない**（`1-` の系列の更新が止まっている。Node 22.16.0）。Dockerfile の `apt-get install` は名前を挙げたパッケージしか上げない（followup `devcontainer-base-image-1x-frozen`）。**同梱の pnpm 10.11.0 が corepack の 9.13 を隠す**（`devcontainer-base-image-pnpm-shadows-corepack`）。
- **開発者の外部調査（2026-10-22）**：

| タグ | 作成日 | Node | amd64 の digest |
|---|---|---|---|
| `1-22-bookworm`（今） | 2025-05-30 | 22.16.0 | `sha256:375a211d9ea3…` |
| `5-22-bookworm` | 2026-10-09 | 22.23.3 | `sha256:a84738883bdf…` |
| `5-22-trixie` | 2026-10-09 | 22.23.3 | `sha256:aded9f5e732f…` |

  **どのタグも Node は 22.23.3**（修正版 22.23.4 より前）。⇒ **eMudhra の対応で入れた Node の上書き（ハッシュの照合）は、ベースのイメージを上げた後も残す。**

### 1.2 目的（本サブで作るもの）

| # | 作るもの |
|---|---|
| 1 | **pnpm を 10 系の最新（10.34.5 以上。§3.3-2 で最新を、§3.3-8 で全部の公式勧告を確かめる）へ上げる**＝`web/package.json` の `packageManager`（版とハッシュ）・CI の pnpm の導入 ・devContainer の corepack ・文書の写しを同じ手番で同期する |
| 2 | **lockfile を変えない**＝`pnpm install --frozen-lockfile` が pnpm 10 で通ること。**変わるなら理由を書く**（§9.3 の撤退条件 1） |
| 3 | **pnpm 10 の挙動の差を実測で確かめる**（§4.2） |
| 4 | **devContainer のベースのイメージを `5-22-bookworm` へ上げる**（**1.1.0 で決まった**＝開発者の外部調査の推奨。trixie は後日の別件＝followup `devcontainer-base-image-trixie-later`）。**`FROM` はタグと digest の両方で固定する**＝`5-22-bookworm`（＝`5.2.3-22-bookworm`）`@sha256:6d8043227ca99e19621859b847bbdb95a985f592e2f23b289d631a7184957b9a`（eMudhra の製造が MCR で照合した値。**着手時に一次情報で照合し直す**） |
| 5 | **イメージの差（ユーザー ・PATH ・Entrypoint ・Debian の版 ・同梱の pnpm ・apt のパッケージ）を表にして確かめる。** **移すときの必須作業**（開発者の外部調査）＝Node 22.23.4 の差し替えの継続（`5-` も 22.23.3）・**npm-global の pnpm の除去**（corepack の版を隠さない）・**uid 1000 の確認** ・**ファイアウォール ／ bubblewrap の実地の確認**（開発者の再ビルドの後）・**`/opt/venv` の markdown-it-py 4.2.0 を保つ**（eMudhra の対応で入れた。pip 26.2.2 から入れる形） |
| 6 | **Codex CLI を最新へ上げる**（今 0.144.6 ・調査時の最新 0.163.0。開発者＝上げたい。**版の固定の変更＝開発者の承認＝`D-1203`**）。**pnpm を上げ、Node の依存の凍結の条件（pnpm 10 系）を満たした後の段で行う**（npm で入れるため） |

### 1.3 このサブで作らないもの（スコープ外）

- **pnpm 11 系への上げ**（`M53-RESEARCH-01` の結果と一緒に判断する）。
- **依存の追加 ・更新**（凍結中＝本サブの受理まで）。lockfile の中身を上げない。
- **アプリのコードの変更。**

---

## 2. 成果物

### 2.1 作成・変更するファイル（見込み）

| 面 | 見込み |
|---|---|
| `web/package.json` | `packageManager` の 1 行（版とハッシュ）。pnpm 10 の設定の項目が要るなら（§4.2）その項目 |
| `.devcontainer/` | `Dockerfile` の `FROM`（タグ ＋ digest）・corepack の準備 ・Node の上書きの段はそのまま |
| `.github/workflows/` | pnpm の導入の段（`pnpm/action-setup` ・corepack ほか。§3.3-3） |
| 文書 | `AGENTS.md`（§2 ・§11 の「pnpm 9.13」）・`docs/process/rules-commands-and-env.md` ・`DEVELOPMENT.md` ・`.claude/commands/` ・`.codex/` の写し（§3.3-1 の全数） |

### 2.2 変更しないもの（原則）

`migrations/` ／ `internal/` ・`web/src/` ・`cmd/`（アプリのコード）／ `docs/design/` ／ `docs/handover/`（**★`followup-backlog.md` は 1 文字も編集しない**＝`D-838`）／ `web/pnpm-lock.yaml`（**§1.2-2。変わるなら撤退条件 1**）／ `go.mod` ・`go.sum`。

### 2.3 例外条項

- `.claude/commands/` ・`.codex/` の写しの直しは、版の数字の同期に限る（Codex の Skill へは `/sync_codex_config` の手順で）。

---

## 3. 前提条件

> 文書ID ⇄ 実パスの正は `docs/handover/docs-map.md`（自動生成）。

### 3.1 必読ドキュメント

| 文書 | 節 | なぜ |
|---|---|---|
| `AGENTS.md` | §2 ・§6（版の固定は開発者の承認＝`D-1201` で得た）・§11 | 規約 |
| `docs/process/rules-commands-and-env.md` | pnpm ・`pnpm dlx` の節 | pnpm の運用 |
| `docs/process/rules-dependency-policy.md` | 全体 | 依存の規則 |
| `docs/design/01-tech-stack.md`（`DES-001`） | §2 | 版の記述（`CHANGE-276` の段落を含む） |

### 3.2 参照不要

**本書と §3.1 の文書 ・ヘッダの先行資料以外の指示書 ・チェックリストを参照しないこと**（**D-217**）。

### 3.3 着手前の確認（Plan Mode 必須）

1. **eMudhra の対応が main に入っていること**（`go.mod` の `toolchain go1.26.10` ・CI の `node-version: 22.23.4`）。
2. **pnpm の版を書いている箇所の全数**＝`packageManager` ・CI ・devContainer（corepack ・ベースのイメージ同梱の pnpm。**★`.devcontainer/mobile-preview/devcontainer.json` も**＝1.2.0）・**クラウドのセッションの入口**（`.claude/hooks/session-start.sh` が `pnpm install --frozen-lockfile` を回す。どの pnpm が動くか＝1.2.0）・`AGENTS.md` ・`rules-commands-and-env.md` ・`DEVELOPMENT.md` ・`.claude/` ・`.codex/` ・`scripts/`。**走査の語は `9.13` ・`pnpm@` ・`packageManager` ・`pnpm/action-setup` ・`corepack` の 5 つで引く**（playbook §4.78）。**歴史の記録（`docs/progress/` ・裁定）は直さない。** **pnpm 10 系の最新の版を一次情報（pnpm のリリース）で確かめ、10.34.5 以上であること。**
3. **CI の pnpm の導入の形**（どの段が版を決めるか）。
4. **pnpm 10 の挙動の差のうち、本リポジトリに効くものの候補**（一次情報＝pnpm 10 のリリースノート）。とくに**依存のビルドスクリプトを既定で走らせない**こと（`onlyBuiltDependencies` 等）で、今の依存のうちビルドスクリプトを持つもの（例＝esbuild 系 ・Playwright の取得）がどうなるか。
5. **ベースのイメージの差**（`5-22-bookworm` と今の `1-22-bookworm`。1.1.0 で trixie は外した）＝ユーザー ・PATH ・Entrypoint ・Debian の版 ・同梱の pnpm ・Dockerfile が `apt-get install` するパッケージ（`python3-markdown-it` ほか）が新しい Debian で同じ名前で在るか。**一次情報**（イメージの設定 ・Debian のパッケージの一覧）で。**Debian 12（bookworm）・13（trixie）のサポートの期限も一次情報で確かめる**（推測で日付を書かない）。
6. **本セッションで確かめられる範囲**＝クラウドのセッションは Docker のデーモンが無い見込み（eMudhra の対応の X1）。⇒ **devContainer の再ビルドは開発者の手番**とし、確かめの手順を開発者向けに書く。
7. **段 (ii) の基準値。**
8. **【1.2.0】pnpm の全部の公式勧告**（一次情報＝`https://github.com/pnpm/pnpm/security/advisories`。GHSA-vq4v-j7r6-jq4m ・GHSA-hwx4-2j3j-g496 を含む）。**勧告ごとに「影響する版 ・修正の版」を表にし、上げる先の 10 系の版がどれにも当たらないことを示す。** 10 系の最新で塞がらない勧告が在れば、**Plan の段で止めて報告する**（11 系 ・12 系への上げは本サブの外＝§1.3 ・followup `pnpm-10-to-12-before-2027-04`）。

---

## 4. 詳細仕様

### 4.1 pnpm の上げ

- `packageManager` を `pnpm@<10 系の最新>+sha512.<ハッシュ>` の形へ（今の形に合わせる）。CI ・devContainer ・文書の写しを全数で同期する。
- `pnpm install --frozen-lockfile` が通り、`web/pnpm-lock.yaml` が変わらないこと（`git diff --stat` で 0 行）。
- **【1.2.0】上げる先は §3.3-8 の勧告の表で決める**（「10 系の最新」と「全部の勧告を塞ぐ版」が食い違えば後者を採り、理由を書く）。

### 4.2 pnpm 10 の挙動の差

- §3.3-4 の候補ごとに、**実測で**「効く ／ 効かない」を表にする。**効くもの**は、今の振る舞いを保つ設定（例＝ビルドスクリプトを許す依存の一覧）を足すか、足さずに済む理由を書く。
- **確かめ**＝`pnpm install --frozen-lockfile` の出力（警告を含む）・`pnpm run build` ・`CI=true pnpm test` ・`make e2e` ・`pnpm dlx` を使う既存の手順（`rules-commands-and-env.md`）が動くこと。

### 4.3 ベースのイメージ

- `5-22-bookworm` へ（1.1.0）。`FROM` は**タグと digest の両方**で書く（例＝`…:5-22-bookworm@sha256:…`。digest は開発者の外部調査の値を一次情報で確かめ直す）。
- Node の上書きの段（ハッシュの照合 ・`node --version` の確かめ）は**残す**（どのタグも 22.23.3）。
- 同梱の pnpm が corepack の版を隠す件（§1.1）は、pnpm を 10 系に揃えた後の今の振る舞いを表で書く（`web/` の中と外で何が動くか）。

### 4.4 破壊確認

- `packageManager` を一時的に 9.13 へ戻すと、§5 で足す「版の写しの一致」の確かめ（足すなら）か、文書の走査が差を出すことを示す。**足さないなら、破壊確認の代わりに走査の出力（5 つの語の全数）を貼る。** **必ず戻し、`git status --short` を貼る。**


### 4.5 クラウドのセッション（**1.2.0**）

- クラウドのセッション（本サブの製造のセッションそのもの）で、**`web/` の中と外の `pnpm --version`** を、上げる前と上げた後で実測して表にする。SessionStart（`.claude/hooks/session-start.sh`）の `pnpm install --frozen-lockfile` が上げた後の版で動くこと。
- 環境の側の pnpm（`packageManager` の外で動くもの）が古いまま残る経路が在れば、**直せる場所（リポジトリの中）と直せない場所（クラウドの環境の設定 ・開発者の手元）を分けて**設計伝達レポート §4 に書く。

---

## 5. テスト要件

| 対象 | テスト |
|---|---|
| 全数 | **段 (ii)**（Go の全数 ・debug タグ ・Vitest ・E2E。pnpm 10 で） |
| pnpm | `pnpm install --frozen-lockfile`（lockfile 不変）・`pnpm run build` ・`pnpm dlx` を使う手順 |
| CI | PR の CI で pnpm 10 が使われていること（開発者が PR を作って確かめる＝§7.1-4） |
| クラウドのセッション | **【1.2.0】`pnpm --version`（`web/` の中と外）の上げる前 ・後**（§4.5） |
| devContainer | **開発者の再ビルドで**＝`pnpm --version`（`web/` の中と外）・`node --version`（v22.23.4）・`go version`（go1.26.10）・`verify-env`（§7.1-4） |

---

## 6. レビュー観点（別ファイル参照）

機械レビューは `docs/instructions/reviews/M53-05-review-checklist.md` に従う。

---

## 7. 完了条件（Definition of Done）

### 7.1 機能要件

1. **§1.2-1〜6。**
2. **`web/pnpm-lock.yaml` ・アプリのコード ・`go.mod` を変えていない**（撤退して開発者が選んだときを除く）。
3. **§4.4 の確かめがある。**
4. **開発者の確認**（devContainer の再ビルド＝§5 の devContainer の行 ／ PR の CI で pnpm 10 ・Node 22.23.4 が使われ緑）を、確かめた環境と一緒に完了報告に記録する。

### 7.2 自己テスト結果（製造担当の責任範囲）

**段 (ii)**。**★テストの成否はコマンド自身の出力で判定し、出力を逐語で貼る**（`E-125`）。**貼って実行するコマンドは表ではなくコードブロックへ**（`E-126`）。**`go test` は `-count=1` を付ける。** **型検査は `pnpm run build`（`tsc -b`）と `pnpm typecheck:e2e`**（`pnpm typecheck` は `web/package.json` に無い＝`M-268`）。**クラウドの備え付けの Node は v22.22.0**＝確かめは 22.23.4 の Node で行い、使った Node を書く。

### 7.3 品質チェック

- `bash scripts/check-artifact-integrity.sh` を最初に、`check-*.sh` の全数。

### 7.4 ドキュメント

- **`docs/progress/progress-log.md` への追記**（`AGENTS.md` §8）。
- **本サブで `docs/progress/` へ新規に作った報告書を `bash scripts/check-md-emphasis.sh <path>...` へ渡す**（`D-761`）。
- **設計伝達レポート**（`/design_handover_report`）を作る。**★§1 に＝pnpm の版の全箇所 ・§3.3-8 の勧告の表 ・**依存の監査（`pnpm audit`）の結果と pnpm 本体の版を分けた 2 つの表**（1.2.0）・pnpm 10 の挙動の差の表 ・ベースのイメージの差の表 ・digest ・Node の上書きの扱い ・同梱の pnpm の振る舞い。§4 に＝凍結（`D-1193`）の Node の解除の材料**（pnpm 10 が CI ・devContainer ・クラウドのどこで使われるか）**・リリースノートの原稿の 1 行。§6 に CHANGE の原稿（`DES-001` に pnpm ・devContainer の記述が在れば）。**
- **`docs-map.md` は再生成しない**（設計卓が行う＝`D-979`）。

### 7.5 完了報告

`docs/progress/M53-05-completion-report.md`。

---

## 8. 参照ドキュメント

| 文書（実パス） | 節 | 用途 |
|------|-----|------|
| `AGENTS.md` | §2 ・§6 ・§11 | 規約 |
| `docs/process/rules-commands-and-env.md` | pnpm | 運用 |
| `docs/design/01-tech-stack.md` | §2 | 版 |

---

## 9. 注意事項・判断に迷ったら

### 9.1 推測で進めてはいけない事項

- **依存を足す ・上げること**（凍結中。lockfile の中身を上げない）。
- **pnpm 11 系へ上げること。**
- **Node の上書きの段を外すこと**（どのタグも 22.23.3）。

### 9.2 推測で進めてよい事項（その旨を明示）

- **注記の文言 ・表の体裁。** **★「推測」と書く。**

### 9.3 不明事項発見時の対応 ・撤退条件

**原則は「進めて報告する」**（`roles-and-routing` 共通原則 1）。**★ただし §9.4 は開発者が決める**（Plan の承認で）。

**★撤退条件**（Plan の段で当たったら、実装に入らずに報告して止める）：

1. **pnpm 10 で `--frozen-lockfile` が通らない ／ lockfile の形式が変わる。** ⇒ 変わる理由と、lockfile を変える案（凍結中の扱いを含む）を Plan に並べ、開発者が選ぶ。
2. **新しいベースのイメージで、Dockerfile の段（apt のパッケージ ・ユーザー ・PATH）が成り立たない。** ⇒ pnpm の上げだけを先に行い、ベースのイメージは followup の原稿にして分ける。

### 9.4 ★Plan で開発者に示し、決めてもらう点

1. **（1.1.0 で外した。ベースのイメージは `5-22-bookworm` に決まった＝`D-1203`）**
2. **pnpm 10 の挙動の差への手当て**（§4.2 で「効く」ものが在ったとき）——設定を足して今の振る舞いを保つ ／ 新しい既定に合わせる。**設計卓の推し＝今の振る舞いを保つ設定を足す**（本サブは版の上げであり、振る舞いを変えない。**ただし指定ではない**）。

---

## 10. 完了後の次ステップ

- **設計卓が受理し、凍結（`D-1193`）の Node の依存の追加 ・更新を解く**（`D-1200` の順）。CHANGE が要るなら起票＋同時反映。followup `pnpm-9-unsupported-high-advisories` ・`devcontainer-base-image-1x-frozen` ・`devcontainer-base-image-pnpm-shadows-corepack` を閉じる。

---

## 11. 開発者への確認事項

**§9.4 の 2 点**（Plan の承認で決める）・§9.3 の撤退条件に当たったときの判断 ・§7.1-4 の再ビルドと CI。

---

*以上、M53-05 製造指示書 v1.2.0。配置 `docs/instructions/M53-05-pnpm-10-and-devcontainer-base.md`。pnpm を 10 系へ上げ、devContainer のベースのイメージを止まった系列から上げる。*
