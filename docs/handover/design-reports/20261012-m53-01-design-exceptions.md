# 設計伝達レポート（例外レポート） — `M53-01`（CI の検査：govulncheck ・pnpm audit ・betterleaks ・gosec の 1 回の計測）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-12。`/ipf M53-01` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M53-01-ci-security-scans.md` v1.0.0 |
| 実装コミット | ブランチ **`claude/keen-thompson-qsx6bu`**（push 済み）。着手基点 `8453ee5`。本体 7 コミット（〜`0cb7e45`）＋ 追補 4 コミット（`3dd8376`〜`4f415d0`）＋ 本書の更新 1 コミット |
| 関連 | 完了報告 `docs/progress/M53-01-completion-report.md` ／ レビュー `docs/progress/m53-01-review.md` |
| レビュー集計 | 高 4 / 中 6 / 低 8 ＝ 全 18 件。採用 15（うち一部採用 1 ・説明での採用 2）/ 不採用 3（低-2 ・低-4 ・低-8）。**「高」の不採用 0 件**（高-1 は「採用 ・この環境では完了できず引継ぎ」）。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 ・更新 0（`go.mod` ・`go.sum` ・`web/package.json` ・lockfile の差分 0）／ `docs/design/` ・`followup-backlog.md` の差分 0 |
| API・画面 | **変わらない**（`web/` ・`internal/` ・`cmd/` の差分 0） |
| Plan の承認 | 2026-10-12。§9.4 の 4 点 ・未決 ①〜④ をすべて推しどおりで承認。**「途中で別セッション（docs.github.com 等へ接続できるローカル環境）へ引き継いでもよい」** |
| 環境の制約 | 製造の環境は vuln.go.dev ・github.com（リリース ・API）・docs.github.com に届かなかった。⇒ §4-1 の 3 件は引継ぎになった。**別のセッション（同じブランチ）で 3 件とも解消した（末尾の「追補」）** |
| CI の結果 | **PR の最後の run（`4f415d0`）は全部緑**（開発者の確認。2026-10-12）。`Security - secrets` ・`Security - dependency vulnerabilities`（govulncheck v1.8.0 で SAFE） |
| 追補のレビュー | 追補（4 コミット）はレビューを回していない。確かめは自己検査 ・陰性対照 ・PR の run（完了報告 §11） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 1 件（脆弱性の job の契機に、検査そのもの 3 ファイルを足した。開発者の承認済み）。
- **最重要は §1-1（指示書 §7.4 が求める 6 項目）と、末尾の「追補」（§4-1 の 3 件の解消 ・追補で変えた as-built）。**
- §4-1 の「マージ前に必須」（betterleaks の SHA-256）は解消した。⇒ **マージを止める残課題は無い。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 指示書 §7.4 が名指す 6 項目

**(1) §3.3-2 の判定と出典**
- 判定は「決まらない」。⇒ **`tacpendium` に週 1 を置いた**（`security-vuln.yml` の `schedule: "0 19 * * 1"`。job の `if: github.event_name != 'schedule' || github.repository == 'plexiblinp/tacpendium'`）。
- docs.github.com はこの環境から名前を解決できなかった。代わりに GitHub の文書の原稿 `github/docs` の `data/reusables/dependabot/supported-package-managers.md` を見た。Go について書かれているのは `Go modules | gomod` の行だけで、標準ライブラリ ・ツールチェインの記述は無い。
- 計画の未決 ④ で、開発者に `tacpendium` の画面の確認を依頼した。回答は「推しどおり」で、画面の結果は来ていない。

**(2) 除外の一覧の最終の行**（正本 `scripts/vuln-exclusions.tsv`。5 行）
- `GHSA-vfj7-8cjw-p6xm`（npm ・braces ・high）
- `GHSA-rj75-hqrm-r3gf`（npm ・postcss-selector-parser）
- `GHSA-wrjc-x8rr-h8h6`（npm ・react-router 6）
- `GHSA-337j-9hxr-rhxg`（npm ・react-router 6）
- `GO-2026-5932`（go ・x/crypto/openpgp）
- 理由 ・見直す契機は M45-05 §1-4 と followup `x-crypto-openpgp-permanent-vuln-finding` から写した。
- **`D-944` の `GHSA-82fw-gwwq-j7x9` は載せない**（`pnpm audit` に出ないため、載せても当たらない）。

**(3) betterleaks の抑制**
- `.github/betterleaks.toml` に 5 ブロック ・16 パス。すべて `targetRules = ["generic-password"]` の「パス ＋ 規則」で、規則ごとは止めていない。
- 型は M26-04 の 4 区分のまま：認証のテスト（Go 5 ・フロント ／ E2E 4）・i18n（2）・URL の定数（1）・報告の引用（4）。
- 着手時は 56 件で、抑制の後は 0 件。
- 一意な一致の種類の数は数えていない。一致した値を表に出す走査がこのセッションでは許可されなかったため、ファイルの区分で比べた。

**(4) gosec の規則ごとの件数と推し**
- 70 件 ＝ G104 17 ・G304 14 ・G301 11 ・G306 10 ・G201 8 ・G202 4 ・G124 3 ・G204 1 ・G115 1 ・G101 1。
- 仕分けは偽陽性 56 ／ 要判断 14 ／ 本物 0。要判断は、データディレクトリのディレクトリ 0755 が 11 件、ファイル 0644 が 3 件。
- **推しは常設しない**（偽陽性 80% ・6 規則に集中 ・`tacpendium` では CodeQL が同じ領域を見ている）。全件の根拠は完了報告 §4。

**(5) Actions の分数の見積もり**
- `combomgr` で**約 60〜70 分／月**。
  - betterleaks：49 PR × 約 1 分。
  - 脆弱性の検査：依存を変える PR（約 4 本）と、検査そのものを変える PR × 約 3 分。
- 週 1 は `combomgr` では skipped で 0 分。

**(6) `DES-001` に道具の記述が要るか**
- 推しは「要る。1 段落」。原稿：

> **CI のセキュリティ検査**（`M53-01`・2026-10-12）
> - 依存の既知の脆弱性：govulncheck（`golang.org/x/vuln`。版の正本は `scripts/app-build-supplychain-check.sh` の `GOVULNCHECK_VERSION`）と `pnpm audit`。`.github/workflows/security-vuln.yml` が回す。
> - 秘密情報：betterleaks（MIT。CLI を版 ＋ SHA-256 で固定して取得する）。`.github/workflows/secret-scan.yml` が回す。
> - 除外の一覧の正本は `scripts/vuln-exclusions.tsv`。
> - 新しい依存は増えない（道具は CI の中でだけ取得する）。

### §1-2 判定のスクリプトの契約（as-built。`scripts/app-build-supplychain-check.sh`）

**終了コード**
- 0 ＝ SAFE ／ CAUTION
- 2 ＝ WAIT
- 1 ＝ 実行エラー。**CI のモード（`APP_CHECK_CI=1`）では、検査を実行できなかったときも 1（ERROR）** になる。

**Go の判定**
- 除外に無い「コードから呼ばれている」勧告（finding の `trace[0].function` あり）は WAIT。
- import だけ ・require だけの勧告は CAUTION（govulncheck の text の exit 3 の意味に揃えた）。

**npm の判定**
- 除外に無い勧告を、閾値 `APP_CHECK_FAIL_LEVEL` で判定する（既定は high 以上で WAIT）。

**出力の節**

| 表示 | 意味 |
|---|---|
| 「除外した: ID」 | 出て、除外の一覧で容認した勧告 |
| 「一覧に在るが出ていない: ID」 | その生態系を走査できたのに出なかった。赤にはしない |
| 「未走査のため判定せず: ID」 | その生態系を走査できなかった |
| 「一覧の書式の誤り」 | 生態系が go ／ npm でない行、または理由 ・見直す契機が空の行。CI では ERROR |

- **持たせなかった分岐**：パッケージ名 ・重さでの除外は無い。CI では、govulncheck が手元にあってもそれを使わない（必ず固定の版を `go run`）。
- **SAFE の意味**は「除外の一覧で容認した ID を除いて、既知の問題が無い」。`rules-dependency-policy.md` と `/app_build_check` に書いた。

---

## §2 契約・設計に反する独自判断

### §2-1 `security-vuln.yml` の `pull_request.paths` に、検査そのもの 3 ファイルを足した（開発者の承認済み）

- **何に反したか**
  - 指示書 §4.1 の契機は、`paths` を依存の 4 ファイルとしている（決定 2＝`D-1129` の「依存のファイルを変える PR ＋ 手動」）。
  - §5 の CI の行は「依存のファイルを触らない PR では脆弱性の job が動かない」を求めている。
- **実装**：`paths` に `.github/workflows/security-vuln.yml` ・`scripts/app-build-supplychain-check.sh` ・`scripts/vuln-exclusions.tsv` を足した（`security-vuln.yml` の `on.pull_request.paths`）。
- **理由**
  - 除外の一覧を変えることは判定を変えることであり、依存を変えるのと同じく CI を通すべきため。
  - あわせて、本 PR で govulncheck を CI で回せる（`workflow_dispatch` は main に入るまで使えない）。
  - 計画の未決 ① として示し、開発者が承認した。
- **影響**
  - 本 PR では §5 の「動かない」を示せない（後の docs だけの PR で示す＝§4-1 H-4）。
  - 分数の増分は、3 ファイルを触る PR の数 × 約 3 分。
- ⇒ **受理なら、`M53-overview` §5 の決定 2 の文面（「依存のファイルを変える PR」）に「と、検査そのものを変える PR」を足してほしい。**

---

## §3 製造の判断

### §3-1 開発者へ確認して確定した点

| 点 | 確定 |
|---|---|
| §9.4-1 ワークフローの置き方 | 新しいファイル 2 本（`security-vuln.yml` ・`secret-scan.yml`）。`PR checks` には触らない |
| §9.4-2 除外の一覧の正本 | `scripts/vuln-exclusions.tsv`。文書は読み方とポインタだけ |
| §9.4-3 最初の運用 | 初日から赤（必須の check にはしない） |
| §9.4-4 道具の版 | govulncheck v1.8.0 ・betterleaks v1.8.1 ・gosec v2.29.0（公開から 14 日以上たった最新の安定版。日付は proxy.golang.org の `.info`） |
| 未決 ② SHA-256 の取り方 | CI のログから取る（ただし Phase C で「別の経路で照合してから入れる」に強めた＝§4-1） |
| 未決 ③ PR の作成 | 製造は push まで。PR は開発者が開く |

### §3-2 推測で進めた点

- **schedule の job の条件はリポジトリの名前で照合した。**
  - schedule のイベントには `github.event.repository` が載らない見込みであり、`release.yml` の `private == false` の形は使えないと判断した。
  - 照合が外れると「走らない」側に倒れる。⇒ 公開リポの名前を変えたら、ここも直す（コメントに明記）。
- **`security-vuln.yml` に concurrency を置かなかった。** `workflow_call` では `github.workflow` が呼び出し元の名前になり、`release.yml` の group と衝突しうるため。
- **陽性対照は GitHub の PAT の形を使った。** 指示書の例は AWS のアクセスキーの形だが、AWS の形だけでは betterleaks v1.8.1 の既定の規則で検出されなかった（隔離したディレクトリで確かめた）。
- **betterleaks の設定は `.github/betterleaks.toml` に置いた。** `ALLOW .github/**` に入るため、許可リストを変えずに済む。代わりに、手元で同じ判定を見るときは `-c` が要る。
- **付随の是正 2 件**（どちらも指示書 §2.1 の表の外）
  - `scripts/check-doc-refs.sh`：拡張子の候補に `tsv` を足した。`.tsv` の参照が `.ts` で切れて偽の赤になっていた。
  - `.claude/hooks/session-start.sh`：コメントの撤回された記述（旧 `:92` ・「→ SKIP」）を直した（レビュー 高-3）。挙動は変えていない。Codex と共有するフックである。

---

## §4 設計担当が未把握の残課題・申し送り

### §4-1 この環境では完了できなかったもの（**§J 行の原稿**。停止規律＝`D-838`）

| ID（スラッグ） | 発生元 | 未解消の理由 | 再開に必要な条件 | 記録日・状態 |
|---|---|---|---|---|
| `m53-01-betterleaks-sha256-unpinned` | `M53-01` ／ `docs/progress/m53-01-review.md` 高-1 | `secret-scan.yml` の `BETTERLEAKS_SHA256` が空である。空のうちは job が必ず赤になる（fail-closed）。この環境は github.com が 403 で、`gh api` も拒否されたため、値を取れなかった。**マージした時点で、両リポジトリのすべての PR が赤になる** | **マージ前に**、PR の初回の run のログに出る値（公式 `checksums.txt` と一致したもの）を、**別の経路**（ブラウザでリリースのページを開く ／ 別のネットワークの手元で `curl`）**で同じ値と確かめてから**入れる。アセット名 ・メンバ名が実物と合うことも同じ run で確かめる | 2026-10-12・未解消（引継ぎ。開発者は別のセッションへの引継ぎを許している） |
| `m53-01-govulncheck-ci-unmeasured` | `M53-01` ／ 完了報告 §8 H-2 | この環境は vuln.go.dev が 403 で、govulncheck の実際の出力（§3.3-3 の Go 側）を見ていない。判定の JSON の解釈は合成の入力でしか確かめていない | PR の `Security - dependency vulnerabilities` の run（本 PR は検査のファイルを触るため回る）で、`GO-2026-5932` が「除外した」に並び、ほかの ID が出ないことを確かめる。**ほかの ID が出たら、依存は上げずに報告する** | 2026-10-12・未解消（PR 待ち） |
| `m53-01-dependabot-stdlib-source` | `M53-01` ／ 指示書 §3.3-2 | 出典の逐語が取れず、判定が「決まらない」→ 週 1 のままである | docs.github.com で「Supported ecosystems and repositories」の Go の節を確かめるか、`tacpendium` の Dependabot の画面で stdlib の前例を見る。出すと分かったら `security-vuln.yml` の `schedule` を外す | 2026-10-12・未解消 |

### §4-2 followup への登録の候補（設計卓が迷わず足せる形）

| スラッグ | 何が起きるか | 根拠 | 割付の候補 | 新規 ／ 更新 |
|---|---|---|---|---|
| `datadir-file-permissions-0755-0644` | データディレクトリ（DB ・ログ ・スナップショット ・通知）のディレクトリが 0755、ファイルが 0644 で作られる。多人数で使う Linux ／ macOS では、ほかのローカル利用者から読める | gosec G301 11 件（`internal/infra/snapshot/snapshot.go:155/351/408` ・`migration/migrate.go:44` ・`log/log.go:56` ・`db/db.go:122` ・`datadir/*`）・G306 3 件（`datadir/notice.go:74` 等） | `M53` の後半か改善レーン（セキュリティの判断が要る＝ハード列） | 新規 |
| `govulncheck-local-version-v1-1-4` | 手元（devContainer の Dockerfile の ARG ・`session-start.sh:83`）の govulncheck は v1.1.4 で、CI の v1.8.0 と食い違う。手元ではインストール済みのものが優先される | レビュー 中-2。`scripts/app-build-supplychain-check.sh` の冒頭の注記 | 改善レーン（版の固定の変更＝`AGENTS.md` §6 の提案が要る） | 新規 |
| `release-day-new-advisory-procedure` | リリース前のゲートは、その時点の勧告で判定する。リリースの当日に新しい high が出ると、除外の行を足すのに新しいコミットとタグが要る。その手順が `public-release-runbook` に無い | レビュー 低-4 | 改善レーン（runbook への 1 行） | 新規 |
| `betterleaks-allowlist-file-level` | i18n ・報告書は、ファイル単位で `generic-password` を抑制している。そのファイルに本物の値が入っても隠れる（別の規則は赤になる） | レビュー 低-2。`.github/betterleaks.toml` | 見直すときに `regexes` ／ `stopwords` で値まで絞るか判断する | 新規 |
| `security-vuln-scan-in-ci` ・`cloud-env-cannot-reach-vuln-go-dev` | 本文が旧スクリプトの行番号（`:82` ・`:92`）を指す。M53-01 で行も文言も変わった（`tail -25` は撤去 ・govulncheck の分岐は関数 `run_govuln`） | レビュー 低-6（`followup-backlog.md:1788` ・`:3263`） | 設計卓 | 更新（`security-vuln-scan-in-ci` は本サブで満たした＝閉じてよい見込み） |
| `dependency-policy-accepted-advisories-text` | 本サブで満たした（`rules-dependency-policy.md` 1.3.0。5 件の表の確認日を 2026-10-11 へ）。ただし followup が求めた「修正版」の列は TSV に無い（§4.3 の列の定めに無いため、理由の文中に書いた） | レビュー 低-8 | 設計卓（閉じるか、列を足すか） | 更新 |

### §4-3 そのほか

- **`sync-public-snapshot.ps1` の `-RequiredFile` に、`.github/workflows/security-vuln.yml` と `scripts/vuln-exclusions.tsv` を足す案。** `release.yml` が `uses:` で前者を呼び、前者が後者を読む。無いとリリースが壊れる。ファイルは変えていない（開発者の Windows 側の道具）。
- **`check-code-doc-refs.sh` が赤（`CHANGE-008` ・`VAL-X1` ・`VAL-X2`）。** 本サブの差分は同検査の走査範囲に触れていない。並列の `M52-03` の射程。
- **`M53-overview` §5 決定 2 の文面**（§2-1 の受理に伴う）。

### §4-4 レビュー低指摘の繰越（不採用の理由）

- **低-2（値で絞る抑制）**：一致した値を設定へ写すことになり、その値を表に出す走査もこのセッションでは許可されなかった。規則は `generic-password` に限っている。⇒ §4-2 `betterleaks-allowlist-file-level`。
- **低-4（runbook への 1 行）**：本サブの射程外。⇒ §4-2 `release-day-new-advisory-procedure`。
- **低-8（「修正版」の列）**：§4.3 の列の定めに無い。⇒ §4-2 の更新行。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 8453ee5 -- web/ internal/ cmd/ go.mod go.sum migrations/` が空（完了報告 §1.2）。
- `docs/design/` ・`docs/handover/followup-backlog.md` の差分は 0。
- 既存の CI の job の判定（`pr-checks.yml` の `changes` ・重い 3 job ・`nightly-crossbuild.yml`）は不変。`release.yml` は `vuln-gate` の追加と `needs:` だけ。
- `check-public-snapshot.sh` は違反なし。新しい 4 ファイルはすべて既存の ALLOW（`.github/**` ・`scripts/**`）に当たる。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- `DES-001` に「CI のセキュリティ検査」の 1 段落（§1-1 (6) の原稿）。アプリの振る舞いは変わらないため、CHANGE にするか直接の追記にするかは設計卓の判断。
- マイグレの新規はなし。
- 番号は起票時に registry で採番する。

---

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい。宛先は `retrospective-log` へのバッチ反映（実施者は設計担当）。

- **jq の抽出を `$(…)` で受けると、失敗が「0 件」に化ける。** `jq -e` で形を確かめても、次の抽出が `.advisories[]` で null を辿ると、stderr に出るだけで変数は空になり、SAFE で通る。⇒ 抽出の終了コードを `if ! x="$(jq …)"` で受け、形の違う合成の入力（`null` ・ID の欠け）を自己検査に置く（レビュー 高-2 で検出。旧スクリプトでは CI で SAFE、新スクリプトでは ERROR を実測）。
- **パスを拾う正規表現の拡張子の選言に、短い拡張子だけを並べると、長い拡張子が切れて偽の参照を作る**（`.tsv` → `.ts`）。新しい種類のファイルを足すときは、参照を検査する側の拡張子の表も見る。
- **秘密情報の検査の陽性対照は、「指示書の例の形」ではなく「道具が実際に当てる形」で取る。** AWS のキーの形だけでは betterleaks の既定の規則は当たらなかった。陽性対照が当たらない状態を「検査が効いていない」と誤読しないよう、別の形で取り直す。

---

## 追補（2026-10-12・引継ぎ H-1〜H-3 の片付け ・PR の run）

別のセッション（同じブランチ `claude/keen-thompson-qsx6bu`）で、§4-1 の 3 件を片付けた。追補の節番号は本書（テンプレート）の §1〜§7 に対応させてある。詳細と出力の逐語は、完了報告 `docs/progress/M53-01-completion-report.md` §11 にある。

- 追補の §2（契約・設計に反する独自判断）は **0 件**である。
- **⇒ 設計卓に求めるのは、追補-1 の as-built の §1-2 への取り込みと、追補-4 の §J の原稿の転記だけである。**

### 追補-1 製造が確定した実装仕様（§1-2 の as-built への追記）

**betterleaks の取得の固定**（`.github/workflows/secret-scan.yml`）
- `BETTERLEAKS_SHA256` に `efa407244e1ea8e35f582b8a42becdeac08bdead04f68eb752adda722d583c2a`（`betterleaks_1.8.1_linux_x64.tar.gz`）を固定した。
- 次の 3 つの経路の一致を確かめてから入れた。CI の上でも、(2) 公式 `checksums.txt` との照合と (3) 固定値との照合が通った。
  - 公式 `checksums.txt`
  - 手元の `sha256sum`
  - GitHub Releases API の asset の `digest`
- アーカイブのメンバは `LICENSE` ・`README.md` ・`betterleaks` の 3 つ。`tar -xzf "$ARCHIVE" betterleaks` で取り出せる。
- **版を上げる手順**（env の注記に書いた）：`BETTERLEAKS_SHA256` を空に戻す → job が赤になり、`checksums.txt` の値をログに出す → 別の経路で同じ値と確かめてから入れる。

**betterleaks のレポートの形**
- 検出が 0 件のとき、betterleaks v1.8.1 はレポートに `[]` ではなく **`null`** を書く。
- Job Summary は `(. // [])` で配列にしてから、件数と表の行を読む（`secret-scan.yml` の Job Summary の手順）。
- 確かめた 3 つの場合：
  - `null` → 「0 件」
  - 検出あり → 表に行が出る
  - レポートなし → 「レポート不在」

**判定のスクリプトの npm の入力の確かめ**（`scripts/app-build-supplychain-check.sh` の `eval_pnpm`）
- `jq -e -s 'length == 1 and (.[0] | type == "object" and (.advisories | type) == "object")'` で、値がちょうど 1 つあることまで見る。
- **`pnpm audit --json` の出力が空（何も書かずに落ちた）なら、検査できずとして扱う。** CI のモードでは ERROR（exit 1）になる。
  - 旧版は `jq -e` が空の入力で exit 0 を返すため、空の出力が SAFE で素通りしていた。
  - govulncheck の側（`-s` ＋ `length > 0`）と同じ形にそろえた。
- `pnpm audit` のエラーの出し方（実測）：レジストリに届かないときも、lockfile が無いときも、stdout に `{"error":{"code":…}}` を書く。これは修正の前から ERROR になる。⇒ 空になるのは、pnpm が何も書かずに落ちたときだけである。
- 自己検査は **10 本**になった（`6c CI: pnpm audit の出力が空 → ERROR` を追加）。`rules-machine-checks.md` の行は本数を書かない決まり（`M46-02`）で、「CI のモードで読めない出力 → ERROR」が空の出力も含むため、変えていない。

**Go の JSON の解釈を、実物の出力で確かめた**（スクリプトは不変）
- govulncheck v1.1.4 ・v1.8.0 とも、このリポジトリの finding は `GO-2026-5932` の 1 件だけだった。`trace[0]` は `module` だけで、`required` と判定される。
- 使い捨てのモジュールで `openpgp.ReadKeyRing` を呼ばせると、`trace[0].function` を持つ finding が出た。スクリプトは `[called]` と判定した。
- **持たせなかった分岐（再掲 ・確認済み）**：除外した ID は、`called` になっても判定を変えない（`[called]` の印が付いたうえで容認され、SAFE のまま）。

**`security-vuln.yml` の週 1 の理由**
- 冒頭の注記を、「確かめられなかった」から「出さない（実績）」へ書き換えた。`schedule` と job の条件は不変である。根拠は追補-3 の 2 行目。

⇒ §1-2 の as-built に、上の「npm の入力の確かめ（空 → ERROR）」と「betterleaks の 0 件のレポートは `null`」を足してほしい。

### 追補-2 契約・設計に反する独自判断

なし。

### 追補-3 製造の判断

**開発者へ確認して確定した点**

| 点 | 確定した内容 |
|---|---|
| pnpm audit の空の出力の穴を、この PR で直すか | 「直してください」（2026-10-12）。引継ぎの射程（H-1〜H-3）の外であり、いったん報告だけして指示を待った |
| H-3 の判定 | 開発者の観察：`tacpendium` の Dependabot の警告は、`SECURITY.md` で対象外として開いたままの 5 件からずっと変わっていない。⇒ M45-05 の `go1.26.8` の標準ライブラリの勧告 10 件（`GO-2026-6617` 等）は警告にならなかった。判定は「出さない」で、週 1 を残す |
| PR の run の結果 | 開発者が、`Security - dependency vulnerabilities` のログと「全部緑」を共有した |

**推測で進めた点**

| 点 | 推測 ／ 判断 |
|---|---|
| H-1 の値の取り方 | 引継ぎは「(a) PR の run のログ ＋ (b) 手元の `checksums.txt`」を求めていた。(a) は PR が無く `gh` も未認証のため、先には使えなかった。代わりに、`checksums.txt` とは独立した 2 経路（Releases API の `digest` ・手元の `sha256sum`）で照合して固定した。(a) に当たる確認は、その後の PR の run の照合 (2) ・(3) が通ったことで済んだ |
| H-3 の前提 | 推測：勧告が出た時期の `tacpendium` の `go.mod` が `go1.26.8` 相当だったと仮定した（開発者には確かめを依頼した）。違っていれば判定は「決まらない」へ戻るが、週 1 を残す結論は変わらない |
| H-1 の「検出 0 件」 | 共有された Job Summary は手順のコマンドの表示で、描画された件数ではなかった。「走査の手順が緑 ＝ 0 件」（検出があれば exit 1）を根拠にした |

### 追補-4 設計担当が未把握の残課題・申し送り

**§4-1 の §J 行の原稿 3 件は、すべて解消した。** 設計卓が転記するときは、「記録日・状態」の列を次のとおりにしてほしい（または §J へ足さずに閉じてよい）：

- `m53-01-betterleaks-sha256-unpinned`：`2026-10-12・解消（3 経路で一致した値を固定し、PR の run で緑を確認）`
- `m53-01-govulncheck-ci-unmeasured`：`2026-10-12・解消（手元 v1.1.4 と CI の v1.8.0 の両方で SAFE）`
- `m53-01-dependabot-stdlib-source`：`2026-10-12・解消（実績で「出さない」。週 1 を残す）`

追補で見つけて、追補の中で直したもの（§J へ足す必要は無い）：

- `m53-01-pnpm-audit-empty-output-fail-open`：`pnpm audit` の出力が空だと、CI のモードでも SAFE になっていた。開発者の指示で直した（追補-1）。
- betterleaks の Job Summary が、0 件のレポート（`null`）で exit 5 になり、job を赤にしていた。PR の初回の run で発覚し、直した（追補-1）。

followup への登録の候補（新規。設計卓の判断）：

- **スラッグ案 `vuln-excluded-id-turned-called`**
  - 何が起きるか：除外の一覧の ID が、govulncheck で `called`（コードから呼ばれている）になっても、判定は SAFE のまま変わらない。
  - 根拠：完了報告 §11.2（実物の `called` の出力で実測）。`vuln-exclusions.tsv` の `GO-2026-5932` の revisit 列「govulncheck が「呼ばれている」と言ったとき」は、人が出力の `[called]` を読まないと拾えない。
  - 割付の候補：改善レーン。「除外した ID が called になったら CAUTION」を足す案（数行 ＋ 自己検査 1 本）。理由は、`D-1124`（ID だけで当てる）を崩さずに、revisit の条件だけを機械化できるため。

マージの後に開発者が見るもの（完了報告 §8。変わらない）：

- H-4：docs だけの PR で脆弱性の job が出ないこと
- H-5：`tacpendium` の最初の同期で 2 本が現れ、`workflow_dispatch` が緑になること
- `sync-public-snapshot.ps1` の `-RequiredFile` への案

### 追補-5 参考（触れていない ＝不変の証跡）

- `git diff 0cb7e45..HEAD -- internal cmd web go.mod go.sum migrations docs/design docs/handover/followup-backlog.md scripts/vuln-exclusions.tsv .github/betterleaks.toml` は 0 行。
- 追補で変えたのは 6 ファイルだけ：`secret-scan.yml` ・`security-vuln.yml`（注記だけ）・`app-build-supplychain-check.sh` ・完了報告 ・`progress-log.md` ・本書。
- `--self-test`：直す前は 6c だけが FAIL（9 passed / 1 failed）。直した後は 10 passed / 0 failed。
- 手元の `APP_CHECK_GO_VULN=1 bash scripts/app-build-supplychain-check.sh` は、直した後も SAFE（EXIT=0）。

### 追補-6 CHANGE 起票のたたき台

なし（CHANGE の自採番 0 ・マイグレ 0 本 ・依存の変更 0。DES の反映は追補-1 の §1-2 だけで、CHANGE を要する設計変更は無い）。

### 追補-7 教訓（retrospective 行き）

親は本節を読まなくてよい。宛先は `retrospective-log` へのバッチ反映（実施者は設計担当）。

- **道具の「0 件」の出力の形は、それを読むすべての箇所に当てて確かめる。** betterleaks が 0 件のときに `null` を書くことは、製造中に実測して完了報告に書いてあった。しかし Job Summary の手順は合成の入力でも回しておらず、PR の初回の run で初めて落ちた。`jq 'length'` は null で通るため、件数の行だけを見ると気づけない。⇒ 道具の出力を読む手順は、「0 件 ・1 件 ・出力なし」の 3 つで回してから PR に出す。
- **`jq -e` は入力が空だと exit 0 を返す。** 「形を確かめた」つもりの `jq -e '<条件>'` は、空の入力を素通りさせる。⇒ 外部の道具の出力を確かめるときは `-s` で読み、`length == 1`（または `> 0`）まで条件に入れる。空の入力を自己検査の合成の入力に置く。
- **引継ぎで指定された確認の経路が使えないときは、それと独立した別の経路を探す。** PR の run のログ（経路 (a)）が無くても、GitHub の Releases API の `digest` は `checksums.txt` と独立に照合できた。
