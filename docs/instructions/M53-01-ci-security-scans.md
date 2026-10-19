# 指示書 M53-01: CI の検査——脆弱性（govulncheck ・pnpm audit）・秘密情報（betterleaks）・gosec の 1 回の計測

| 項目 | 内容 |
|------|------|
| 文書ID | M53-01 |
| バージョン | 1.0.0 |
| 推奨モデル | 高精度実装（CI の契機 ・2 つのリポジトリでの振る舞いの違い ・除外の一覧を誤ると、赤が無視されるか脆弱性が隠れる。実モデルはセッション起動時に開発者が選ぶ＝`docs/process/model-upgrade-ops.md` §0） |
| Plan Mode | **必須**（§3.3 の実査結果と §9.4 の 4 点を示し、開発者の承認を得てから実装に入る） |
| 型 | 通常（`.github/workflows/` ・`scripts/` ・設定ファイル ・運用の文書）。**アプリのコード（`internal/` ・`cmd/` ・`web/src/`）・スキーマ ・API ・画面の変更なし** |
| CHANGE | **なし**（アプリの振る舞いを変えない。`DES-001` に道具の記述が要ると分かったら §1 に書く＝設計卓が起票する） |
| 機械レビュー | 必須。チェックリスト＝`docs/instructions/reviews/M53-01-review-checklist.md` |
| 参照してよい先行資料 | `docs/instructions/M53-overview.md`（§2 ・§5）／ `docs/process/20261007-security-hardening-proposal.md`（§S ・§P 2）／ `docs/handover/design-reports/20261011-m45-05-design-exceptions.md`（§1-4 ・§4-5）／ `docs/handover/design-reports/phase4/20260911-m26-04-design-exceptions.md`（betterleaks の実測）（**★他サブの指示書・チェックリストは含めない**＝D-217） |
| 並列性 | **`M52-03` と並列にできる**（本サブは `.github/` ・`scripts/` ・設定 ・`docs/process/`、`M52-03` は `internal/service/combo/` と `scripts/check-code-doc-refs.sh`）。**★`scripts/` の中でも触るファイルは重ならない** |
| 依存 | `M45` のマージ（済み）。**武装していないセッションで行う**（`.github/` を読む） |
| 想定所要時間 | 240〜420 分 |
| 作成者・作成日 | 設計担当 Claude（設計卓・フェーズ5 期）/ 2026-10-12 |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.0.0 | 2026-10-12 | 初版（`D-1137`）。上位＝`M53-overview` §3 の `M53-01` ・§5 の決定（`D-1129`） |

---

## 1. 背景と目的

### 1.1 背景

- **2 つのリポジトリがある。** 開発の正史は非公開の `combomgr`。公開の `tacpendium` は `combomgr` から**一方向に同期**したスナップショットであり、**`.github/**` も同期で運ばれる**（`docs/process/public-release-runbook.md` §1・`ALLOW .github/**`）。**⇒ 同じワークフローのファイルが両方で動く。リポジトリごとに振る舞いを変えるときは、ファイルの中で分ける**（公開側を直接編集しない＝同書の禁止 ★5）。
- **開発者の決定**（`M53-overview` §2 ・§5＝`D-1114` ・`D-1129`）:

| # | 決定 |
|---|---|
| 1 | **完全に無料。** CodeQL ・Secret scanning ＋ Push protection は `tacpendium` だけ（**有効化済み**＝`D-1131`） |
| 2 | **`combomgr` の脆弱性検査＝依存のファイル（`go.mod` ・`go.sum` ・`web/package.json` ・`web/pnpm-lock.yaml`）を変える PR ＋ 手動だけ。定期の実行は置かない** |
| 3 | **`tacpendium`＝Dependabot alerts（有効化済み）＋ govulncheck を週 1 ＋ リリース前のゲート。** 週 1 は Dependabot が見ない標準ライブラリ（ツールチェイン）を補うため。**★Dependabot alerts が Go の標準ライブラリの勧告を出すなら、週 1 も外す**（§3.3-2 で確かめる） |
| 4 | **秘密情報＝betterleaks を CI に常設する（抑制の設定つき）。** 新しい道具の承認は `D-1129` の回答が兼ねる（`AGENTS.md` §6）。`gitleaks-action` は独自 EULA のため使わない |
| 5 | **gosec＝本サブで 1 回回して偽陽性を数える。常設は数を見て決める**（本サブでは常設しない） |
| 6 | **除外は ID と理由つきの一覧で。パッケージ名では除外しない**（新しい勧告まで隠れる）。各行に見直す契機を持つ |

- **今の道具**＝`scripts/app-build-supplychain-check.sh`（`go mod verify` ・govulncheck ・`pnpm audit` を回して SAFE ／ CAUTION ／ WAIT を返す。WAIT で exit 2）。**問題が 3 つある**:
  1. govulncheck の出力を `tail -25` で切る（82 行目付近）＝**勧告の ID の行が落ちうる**。除外を ID で行うには ID の一覧が要る。
  2. govulncheck が無いときは `go run golang.org/x/vuln/cmd/govulncheck@latest`＝**版を固定していない**。CI で `@latest` を取るのは、それ自体がサプライチェーンの穴である。
  3. 除外の仕組みが無い。`pnpm audit` の容認済み 4 件（`M45-05`）が残るため、今は常に WAIT（high の `braces`）になる。
- **容認済みの勧告**（初期の除外の一覧の材料）＝`M45-05` 設計伝達レポート §1-4 の表（`GHSA-vfj7-8cjw-p6xm` ・`GHSA-rj75-hqrm-r3gf` ・`GHSA-wrjc-x8rr-h8h6` ・`GHSA-337j-9hxr-rhxg`）＋ **`GO-2026-5932`**（`golang.org/x/crypto/openpgp`。Fixed in N/A の恒久の指摘＝followup `x-crypto-openpgp-permanent-vuln-finding`）。**加えて** followup `dependabot-alerts-kept-open-as-watch`（`D-944`。`tacpendium` の Dependabot alerts で非該当と判定した 3 GHSA）と突き合わせる。
- **betterleaks の実測**（`M26-04`・2026-09-11・v1.8.1）＝現ツリーで 53 件、**すべて偽陽性**（`generic-password`。一意な一致は 11 種類＝認証テストの固定値 ・キー名が `Password` で終わる i18n 文言 等）。出典＝`20260911-m26-04-design-exceptions.md` の betterleaks の節と `docs/progress/phase4/M26-04-completion-report.md`。

### 1.2 目的（本サブで作るもの）

| # | 作るもの |
|---|---|
| 1 | **脆弱性の検査の CI**＝決定 2 ・3 の契機で govulncheck と `pnpm audit` を回すワークフロー。**`combomgr` では定期の実行をしない ／ `tacpendium` では週 1 で回る**（同じファイルの中でリポジトリを見分ける）。**リリース前のゲート**＝リリースのワークフローが、検査が WAIT のとき止まる |
| 2 | **除外の一覧**＝1 行 ＝ 勧告の ID ・生態系（Go ／ npm）・依存 ・重さ ・容認の理由 ・見直す契機 ・確認日。初期の行は §1.1 の 5 件（＋ `D-944` の突き合わせの結果） |
| 3 | **`app-build-supplychain-check.sh` の直し**＝(a) 勧告の ID の一覧を必ず出す（govulncheck は JSON 等の機械の出力から ID を取る）／ (b) 除外の一覧を ID で当てる（除外した ID は「除外した」と出力に残す。黙って消さない）／ (c) CI では版を固定した govulncheck を使う／ (d) 手元の使い方（`/app_build_check`）を壊さない |
| 4 | **betterleaks の常設**＝PR で今のツリー（差分ではなく、チェックアウトしたツリー）を走査する job。**版を固定し、取得したバイナリのチェックサムを確かめる。** 抑制の設定＝§1.1 の 11 種類を、**規則ごと止めるのではなく一致ごと（指紋 ・パス ＋ 規則）に**抑える |
| 5 | **gosec の 1 回の計測**＝CI に入れずに 1 回回し、規則ごとの件数と、本物 ／ 偽陽性の仕分けを報告に書く。常設するかの推しを書く |
| 6 | **運用の文書**＝`docs/process/rules-dependency-policy.md` に、容認している勧告の表（＝除外の一覧へのポインタと、一覧の読み方）を入れる。**followup `dependency-policy-accepted-advisories-text` を本サブで満たす**（`M45-05` §1-4 の原稿。5 件の表の確認日を 2026-10-11 へ進める分を含む）。`docs/process/rules-machine-checks.md` に新しい CI の検査の行 |

### 1.3 このサブで作らないもの（スコープ外）

- **アプリのコードの変更**（gosec が本物の問題を見つけても**直さない**。報告に書く＝設計卓が送り先を決める）。
- **除外の一覧に載らない新しい勧告への対応**（依存の更新はしない。見つけたら報告に書く）。
- **Actions の SHA 固定 ・ワークフローの静的検査 ・SBOM の走査**（followup `security-actions-sha-pin-and-sbom-scan`＝`M53` の後半）。**ただし本サブが新しく足す外部の道具の取得は、版とチェックサムで固定する**（§1.2-4）。
- **履歴全体の秘密情報の走査**（followup `secret-scan-before-release`＝開発者のローカルの手番。公開の直前に gitleaks と betterleaks の両方＝`D-1115`）。
- **CodeQL ・Secret scanning の設定**（`tacpendium` の設定画面。済み）。
- **`tacpendium` を直接編集すること**（同期で運ぶ）。

---

## 2. 成果物

### 2.1 作成・変更するファイル（見込み）

| 面 | 見込み |
|---|---|
| CI | `.github/workflows/` に脆弱性の検査と秘密情報の検査（新しいファイルか既存の PR checks への job の追加か＝§9.4-1）／ リリースのワークフローにゲートの段 |
| スクリプト | `scripts/app-build-supplychain-check.sh` |
| 設定 | 除外の一覧（置き場＝§9.4-2）／ betterleaks の抑制の設定（置き場は betterleaks の規約に従う） |
| 文書 | `docs/process/rules-dependency-policy.md` ／ `docs/process/rules-machine-checks.md` ／ `.claude/commands/app_build_check.md`（使い方が変わるときだけ） |

### 2.2 変更しないもの（原則）

アプリのコード ・テスト ／ `docs/design/` ／ `docs/handover/`（**★`followup-backlog.md` は 1 文字も編集しない**＝`D-838`）／ スキーマ ・マイグレ ／ `go.mod` ・`go.sum` ・`web/package.json` ・lockfile（**依存を足さない ・上げない**。道具は CI の中で取得する）／ 既存の CI の job の判定（PR checks の docs だけの判定＝`D-1127` 等）。

### 2.3 例外条項

- **公開スナップショットの許可リスト**（`check-public-snapshot.sh` が見るもの）に、本サブで新しく足すファイルが入らないと `tacpendium` で検査が動かない。**許可リストに足す変更は本サブの射程**とする。足したら `bash scripts/check-public-snapshot.sh` が緑であることを貼る。**`sync-public-snapshot.ps1` の `-RequiredFile` の既定値に足すかは報告に案を書く**（開発者の Windows 側の道具のため）。

---

## 3. 前提条件

> 文書ID ⇄ 実パスの正は `docs/handover/docs-map.md`（自動生成）。

### 3.1 必読ドキュメント

| 文書 | 節 | なぜ |
|---|---|---|
| `AGENTS.md` | §6 ・§10 | 依存 ・道具の追加 ・禁止事項 |
| `docs/instructions/M53-overview.md` | §2 ・§5 | 決定の正本 |
| `docs/process/public-release-runbook.md` | §1（一方向の同期）・同期の定型部分 ・「削除も運ばれる」の節 | 同じワークフローが 2 つのリポジトリで動く理由 |
| `docs/process/rules-dependency-policy.md` | 全体 | 容認の表を入れる先 |
| `docs/process/rules-machine-checks.md` | 表の読み方 | 新しい検査の行の書き方 |
| `docs/handover/design-reports/20261011-m45-05-design-exceptions.md` | §1-4 ・§4-5 | 容認した勧告の原稿 ・除外の一覧の要求 |
| `docs/handover/design-reports/phase4/20260911-m26-04-design-exceptions.md` | betterleaks の節 | 偽陽性の 11 種類 |
| `docs/process/rules-work-map.md` | §1.1 の製造の行 ／ §2 | 回すテストの段 |

### 3.2 参照不要

**★本書は自己完結している。他サブの指示書・レビューチェックリストを参照しないこと**（**D-217**）。

### 3.3 着手前の確認（Plan Mode 必須）

1. **今の CI の形**＝`.github/workflows/` のファイルと job の一覧、PR checks の契機（「要所でオン」の運用＝`D-1118` が何をオン ／ オフにしているか）、docs だけの PR の判定（`changes` job）、リリースのワークフローの段の順。**`combomgr` と `tacpendium` で同じファイルが動くことを、許可リストで確かめる。**
2. **Dependabot alerts が Go の標準ライブラリ（`stdlib` ・ツールチェイン）の勧告を出すか**＝GitHub の公式の文書（Dependabot の対応範囲 ・Go の生態系）で確かめ、出典の URL と該当の文を逐語で貼る。文書で決まらなければ、開発者に `tacpendium` の Security → Dependabot の画面で過去の stdlib の警告の有無を見てもらう。**判定のしかた**＝出す → `tacpendium` の週 1 を置かない（リリース前のゲートだけ）／ 出さない ・決まらない → 週 1 を置く。
3. **`pnpm audit` と govulncheck の今の出力**＝ID の一覧（`pnpm audit --json` ・`govulncheck -format json` 等）。§1.1 の 5 件が今も出るか、他に出るものは無いか。**govulncheck の「呼ばれている」と「モジュールにだけある」の区別**（`GO-2026-5932` は後者の見込み）と、それぞれの exit code。
4. **`D-944` の 3 GHSA と §1.1 の 4 件の突き合わせ**（重なり ・差）。
5. **betterleaks の今の出力**（現ツリー ・版は §9.4-4 の候補）＝件数 ・一意な一致の種類が `M26-04` の 11 種類と同じか。
6. **Actions の分数の見積もり**＝`combomgr`（非公開）で 1 か月に増える分数（依存を変える PR の頻度 × 1 回の分数 ＋ 秘密情報の job × PR の数）。数の出典（過去 1 か月の PR の数等）を書く。
7. **段 (ii) の基準値**（本サブはアプリを触らないが、`check-*.sh` の全数は回す）。

---

## 4. 詳細仕様

### 4.1 脆弱性の検査のワークフロー

- **契機**＝`pull_request`（`paths` で依存の 4 ファイル）・`workflow_dispatch`・`schedule`（週 1）・リリースのワークフローからの呼び出し。
- **`schedule` の job は `tacpendium` でだけ動く**＝`if:` でリポジトリを見分ける（例＝`github.repository` の値）。**`combomgr` で `schedule` が起きても job は skipped になり、分数を使わない**ことを Plan で示す。§3.3-2 で週 1 が要らないと決まったら、`schedule` 自体を置かない。
- **検査の中身は `app-build-supplychain-check.sh` を呼ぶ**（CI と手元で同じ判定にする。CI だけの判定を YAML に書かない）。
- **WAIT（exit 2）で job が赤になる。** 除外した ID は出力の「除外した」の節に並ぶ。
- **ネットワークの失敗**（vuln.go.dev に届かない等）は**赤にする**（CI では SKIP を緑にしない。今の CAUTION 扱いは手元のためのもの）。手元の振る舞いは変えない。

### 4.2 リリース前のゲート

- リリースのワークフローの**ビルドより前**に、§4.1 の検査を通す（`needs:` 等）。WAIT ならリリースが止まる。
- **除外の一覧で容認した ID だけが残るときは通る。**

### 4.3 除外の一覧

- 1 行 ＝ ID ・生態系 ・依存（経路）・重さ ・容認の理由 ・見直す契機 ・確認日。**機械が読む形**（スクリプトが読む）と**人が読む形**（`rules-dependency-policy.md` の表）を**二重に持たない**＝どちらか一方を正本にし、他方は正本を指す（`E-76`）。どちらを正本にするかは §9.4-2。
- **ID で当てる。パッケージ名 ・重さで除外しない。**
- **一覧に在るのに出なくなった ID**（直った ・依存が外れた）は、出力に「一覧に在るが出ていない」と並べる（赤にはしない）。見直しの合図にする。

### 4.4 `app-build-supplychain-check.sh` の直し

- §1.2-3 の (a)〜(d)。**手元の既定の振る舞い**（govulncheck はオプトイン ・CAUTION で exit 0）は変えない。CI のときの振る舞いは、環境変数かオプションで切り替える（名前は推測でよい）。
- **CI の govulncheck は版を固定する**（`go install golang.org/x/vuln/cmd/govulncheck@<版>` 等）。版は §9.4-4。
- **自己検査**＝合成の入力（govulncheck ・`pnpm audit` の JSON を模したもの）で、(1) 除外に在る ID だけ → SAFE、(2) 除外に無い high の ID → WAIT、(3) 一覧に在るが出ていない ID → 出力に並ぶ、の 3 本が通ること。置き場（`--self-test` 等）は推測でよい。

### 4.5 betterleaks の常設

- **契機**＝すべての PR（docs だけの PR も。秘密情報は文書にも入る）。**今のツリーを走査する**（履歴の走査はしない＝§1.3）。
- **取得**＝リリースのバイナリを版で固定し、**チェックサムを確かめてから**実行する（`curl … | sh` の形にしない＝`AGENTS.md` §10）。
- **抑制**＝§3.3-5 の一致を、**一致ごと**（指紋か、パス ＋ 規則）に抑える。**`generic-password` の規則ごと止めない。** 抑制の 1 行ごとに理由を書く（設定ファイルの形が許す範囲で。許さなければ別の表）。
- **陽性対照**＝一時的に、本物らしい秘密情報（例＝作った AWS のアクセスキーの形の文字列）を含むファイルを置くと赤になる出力を 1 本貼る。**コミットしない**（`git status --short` を貼る）。

### 4.6 gosec の 1 回の計測

- **版を固定して 1 回だけ回す**（手元か、`workflow_dispatch` の一時の job。**CI に常設しない**）。
- **報告に書くもの**＝規則ごとの件数 ・本物 ／ 偽陽性の仕分け（抜き取りではなく全件。件数が 100 を超えたら規則ごとに 5 件ずつの抜き取りに切り替え、その旨を書く）・常設するかの推し（常設するなら除外の形）。
- **本物の問題を直さない。**

### 4.7 否定形確認

**撤回する前提**＝「`app-build-supplychain-check.sh` が SAFE なら依存の既知の脆弱性は無い」。**この前提で書かれた文**（`docs/` ・`.claude/commands/` の中の「SAFE なら安全」の類）を走査し、除外の一覧を入れた後の意味（「除外の一覧で容認した ID を除いて」）と食い違えば直す（`docs/process/` と `.claude/commands/` の範囲。`docs/handover/` は報告に書く）。

---

## 5. テスト要件

| 対象 | テスト |
|---|---|
| スクリプトの自己検査 | §4.4 の 3 本が緑 |
| 手元の使い方 | `bash scripts/app-build-supplychain-check.sh` と `APP_CHECK_GO_VULN=1 bash scripts/app-build-supplychain-check.sh` の出力（前後で既定の振る舞いが同じ） |
| 除外の破壊確認 | 除外の一覧から 1 行（例＝`GHSA-vfj7-8cjw-p6xm`）を一時的に消すと WAIT ・戻すと元の判定。**必ず戻す** |
| betterleaks | 今のツリーで 0 件（抑制の後）／ §4.5 の陽性対照で赤 |
| CI | **本サブのブランチの PR で、ワークフローが動いた run の結果を貼る**（依存のファイルを触らない PR では脆弱性の job が動かないこと ・betterleaks の job が緑であること）。**依存のファイルを触る契機の確認**は `workflow_dispatch` の run で代えてよい（依存を変えないため） |
| 常設の検査 | `bash scripts/check-artifact-integrity.sh` を最初に、`check-*.sh` の全数。`bash scripts/check-public-snapshot.sh` |

- **★破壊確認 ・陽性対照で触ったファイルは必ず元に戻し、`git status --short` を貼る。**

---

## 6. レビュー観点（別ファイル参照）

機械レビューは `docs/instructions/reviews/M53-01-review-checklist.md` に従う。

---

## 7. 完了条件（Definition of Done）

### 7.1 機能要件

1. **§1.2 の 1〜6 がある。**
2. **`combomgr` では定期の実行で分数を使わない ／ `tacpendium` では §3.3-2 の判定どおり**（週 1 を置くか置かないか）。
3. **除外は ID だけで当たり、除外した ID が出力に残る。**
4. **外部の道具の取得がすべて版で固定され、betterleaks はチェックサムを確かめる。**
5. **アプリのコード ・依存のファイルを変えていない。**

### 7.2 自己テスト結果（製造担当の責任範囲）

**§5 の表のすべて**。**★テストの成否はコマンド自身の出力で判定し、出力を逐語で貼る**（`E-125`）。**貼って実行するコマンドは表ではなくコードブロックへ**（`E-126`）。

### 7.3 品質チェック

- `AGENTS.md` §10（危険なシェル操作）。`bash -n` ・`shellcheck` が手元に在る範囲で回す（**無いものは足さない**。回さなかったものは報告に書く）。

### 7.4 ドキュメント

- **`docs/progress/progress-log.md` への追記**（`AGENTS.md` §8）。
- **本サブで `docs/progress/` へ新規に作った報告書を `bash scripts/check-md-emphasis.sh <path>...` へ渡す**（`D-761`）。
- **設計伝達レポート**（`/design_handover_report`）を作る。**★§1 に＝§3.3-2 の判定と出典 ／ 除外の一覧の最終の行 ／ betterleaks の抑制の件数と型 ／ gosec の規則ごとの件数と推し ／ Actions の分数の見積もり ／ `DES-001` に道具の記述が要るか（要るなら原稿）。**
- **`docs-map.md` は再生成しない**（設計卓が行う＝`D-979`）。

### 7.5 完了報告

`docs/progress/M53-01-completion-report.md`。

---

## 8. 参照ドキュメント

| 文書（実パス） | 節 | 用途 |
|------|-----|------|
| `AGENTS.md` | §6 ・§10 | 道具 ・禁止事項 |
| `docs/instructions/M53-overview.md` | §2 ・§5 | 決定 |
| `docs/process/public-release-runbook.md` | §1 ・同期の節 | 2 つのリポジトリ |
| `docs/process/rules-dependency-policy.md` | 全体 | 容認の表 |
| `docs/process/rules-machine-checks.md` | 表 | 検査の行 |
| `docs/process/20261007-security-hardening-proposal.md` | §S ・§P 2 | 提案の出どころ |

---

## 9. 注意事項・判断に迷ったら

### 9.1 推測で進めてはいけない事項

- **パッケージ名 ・重さで除外すること**（ID だけ）。
- **`@latest` ・チェックサムを確かめない取得を CI に置くこと。**
- **`tacpendium` を直接編集すること ／ `combomgr` に定期の実行を置くこと**（決定 2）。
- **アプリのコード ・依存を変えること。**
- **§3.3-2 の判定を出典なしで決めること。**

### 9.2 推測で進めてよい事項（その旨を明示）

- **ワークフロー ・job ・環境変数 ・オプションの名前。** **★「推測」と書く。**

### 9.3 不明事項発見時の対応

**原則は「進めて報告する」**（`roles-and-routing` 共通原則 1）。**★ただし §9.4 は開発者が決める**（Plan の承認で）。

### 9.4 ★Plan で開発者に示し、決めてもらう点

1. **ワークフローの置き方**——(a) 脆弱性の検査と秘密情報の検査を新しいファイルに置く（例＝`security.yml`）／ (b) 既存の PR checks へ job を足す。**設計卓の推し＝(a)**（契機が PR checks と違う＝依存のファイル ・`schedule` ・リリースからの呼び出し。PR checks の「要所でオン」の運用＝`D-1118` と独立に動かせる。**ただし §3.3-1 の実査で PR checks の運用が新しいファイルにも効くなら、その事実を添えて案を出す**。**ただし指定ではない**）。
2. **除外の一覧の置き場と正本**——(a) 機械が読むファイル（例＝`scripts/` の下の TSV）を正本にし、`rules-dependency-policy.md` は表の読み方とファイルへのポインタだけ ／ (b) `rules-dependency-policy.md` の表を正本にし、スクリプトがその表を読む。**設計卓の推し＝(a)**（スクリプトが Markdown を読むと、文書の体裁を直すだけで検査が壊れる。**ただし指定ではない**）。
3. **最初の運用**——(a) 初日から赤にする（必須の check にはしない）／ (b) 2 週間は報告だけ（赤にしない）にしてから赤にする。**設計卓の推し＝(a)**（除外の一覧があるため、今の既知の勧告では赤にならない。報告だけの期間は、終わらせる手番が来ないまま残りやすい。**ただし指定ではない**）。
4. **道具の版**——govulncheck ・betterleaks ・gosec のそれぞれの版（§3.3 の実査の時点の最新の安定版と、その公開日）。**設計卓の推し＝公開から 2 週間以上たった最新の安定版**（出たばかりの版が侵害されていた場合に巻き込まれないため。**ただし指定ではない**）。

---

## 10. 完了後の次ステップ

- **設計卓が受理する。** gosec の常設の要否 ・`DES-001` の CHANGE の要否 ・`sync-public-snapshot.ps1` の `-RequiredFile` を決める。
- **開発者の手番**＝本サブのマージの後の最初の同期で、`tacpendium` の Actions に新しいワークフローが現れ、`workflow_dispatch` が緑になることを確かめる。
- 次＝`M53-02`（通信の入口の防御。CHANGE ・Plan Mode 必須）。

---

## 11. 開発者への確認事項

**§9.4 の 4 点**（Plan の承認で決める）と、**§3.3-2 で文書が決まらなかったときの `tacpendium` の画面の確認**。

---

*以上、M53-01 製造指示書 v1.0.0。配置 `docs/instructions/M53-01-ci-security-scans.md`。無料の範囲で、依存の脆弱性と秘密情報に気づく仕組みを CI に置き、2 つのリポジトリで契機を分ける。*
