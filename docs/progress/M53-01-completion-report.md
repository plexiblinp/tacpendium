# M53-01 完了報告 — CI の検査（govulncheck ・pnpm audit ・betterleaks）と gosec の 1 回の計測

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M53-01-ci-security-scans.md` v1.0.0 |
| 実施日 | 2026-10-12 |
| ブランチ | `claude/keen-thompson-qsx6bu`（着手基点 `8453ee5`） |
| 製造 CLI | `/ipf M53-01`（`implement_plan_full`） |
| 計画の承認 | 2026-10-12 開発者「推し通りで OK」（§9.4 の 4 点 ・未決 ①〜④ すべて推しどおり）。**「途中で別セッション（docs.github.com 等へ接続できるローカル環境）へ引き継いでもよい」** |
| 段 | **段 (iii) ＋ 常設の検査の全数**（アプリのコードに触れない。下の §6） |

---

## 1. 作ったもの（§1.2 の 1〜6）

| # | 作ったもの | ファイル |
|---|---|---|
| 1 | 脆弱性の検査の CI ／ リリース前のゲート | `.github/workflows/security-vuln.yml`（新規）／ `.github/workflows/release.yml`（`vuln-gate` を足し、`release` に `needs: vuln-gate`） |
| 2 | 除外の一覧（正本） | `scripts/vuln-exclusions.tsv`（新規・初期 5 行） |
| 3 | 判定のスクリプトの直し | `scripts/app-build-supplychain-check.sh` |
| 4 | betterleaks の常設 ・抑制の設定 | `.github/workflows/secret-scan.yml`（新規）／ `.github/betterleaks.toml`（新規） |
| 5 | gosec の 1 回の計測 | 本報告 §4（CI には入れていない） |
| 6 | 運用の文書 | `docs/process/rules-dependency-policy.md`（1.3.0）／ `docs/process/rules-machine-checks.md`（1.4.0）／ `.claude/commands/app_build_check.md` |
| 付随 | 検査の偽の赤の是正 | `scripts/check-doc-refs.sh`（拡張子の候補に `tsv` を足した。§6.3） |

### 1.1 変更統計（`E-225`＝新規のつもりのファイルが `+` だけか）

```
$ git diff --stat 8453ee5
 .claude/commands/app_build_check.md     |   8 +
 .github/betterleaks.toml                |  73 +++++++
 .github/workflows/release.yml           |  16 ++
 .github/workflows/secret-scan.yml       | 102 +++++++++
 .github/workflows/security-vuln.yml     | 125 +++++++++++
 docs/process/rules-dependency-policy.md |  21 +-
 docs/process/rules-machine-checks.md    |  12 +-
 scripts/app-build-supplychain-check.sh  | 363 +++++++++++++++++++++++++++-----
 scripts/check-doc-refs.sh               |   4 +-
 scripts/vuln-exclusions.tsv             |  19 ++
 10 files changed, 685 insertions(+), 58 deletions(-)
```

（実装の時点。Phase C の取り込みで変わった分は §9。）新規の 4 ファイル（`betterleaks.toml` ・`secret-scan.yml` ・`security-vuln.yml` ・`vuln-exclusions.tsv`）は **`+` だけ**。作る前に `ls` で同名が無いことを確かめた。deletions はすべて既存の 4 ファイルの書き換えである。

### 1.2 アプリのコード ・依存を変えていないこと（§7.1-5）

```
$ git diff --stat 8453ee5 -- web/ internal/ cmd/ go.mod go.sum migrations/
（出力なし）
```

---

## 2. 着手前の確認（§3.3）

| # | 結果 |
|---|---|
| 1 CI の形 | ワークフローは 3 本だった（`pr-checks.yml`＝PR ・main への push ・手動 ／ `nightly-crossbuild.yml`＝毎日 ＋ 手動 ／ `release.yml`＝`v*` タグ ＋ 手動、job は `if: github.event.repository.private == false` で公開側だけ）。新しいファイルも `ALLOW .github/**`（manifest:78）で公開側へ運ばれる。**「要所でオン」（`D-1118`）は `PR checks` の手動のオン／オフであり、新しいファイルには掛からない** |
| 2 Dependabot alerts は標準ライブラリの勧告を出すか | **文書では決まらなかった。⇒ 判定の規則どおり週 1 を置いた。** 詳細は §2.1 |
| 3 今の出力 | `pnpm audit --json` は 4 件だけ（下の表）。§1.1 の 4 件と一致し、ほかは 0 件。**govulncheck はこの環境から vuln.go.dev が 403 で、計測できなかった**（§8 引継ぎ） |
| 4 `D-944` の 3 GHSA との突き合わせ | 重なり＝`GHSA-337j-9hxr-rhxg` ・`GHSA-wrjc-x8rr-h8h6`。**`GHSA-82fw-gwwq-j7x9`（Vitest の mocker・開発依存）は Dependabot にだけ出て `pnpm audit` には出ない ⇒ 除外の一覧に入れない**（載せても当たらない）。逆に `GHSA-vfj7` ・`GHSA-rj75` は `pnpm audit` にだけ出る |
| 5 betterleaks | v1.8.1 ・追跡 3859 ファイルで **56 件 ・すべて `generic-password` ・16 ファイル**（M26-04 の 53 件 ＋ その後に足された auth のテスト等）。指紋は `path:rule:行` の形で、行がずれると外れる ⇒ 抑制は「パス ＋ 規則」にした。**M26-04 の 11 種類との比較**は、一致した値の種類の数ではなくファイルの区分で行った（値そのものを表に出す走査は、このセッションでは許可されなかった）。区分は M26-04 と同じ 4 つ〔認証のテスト（Go 5 ・フロント ／ E2E 4 ファイル）・i18n（2）・URL の定数（1）・報告の引用（4）〕で、新しい区分は無い |
| 6 Actions の分数（`combomgr`） | **約 60〜70 分／月**。過去 30 日のマージ 49 PR（`git log --merges --since=2026-09-12` の `Merge pull request` の数）× betterleaks 約 1 分 ≒ 50 分 ／ 依存のファイルを触ったのは約 4 PR（同期間のコミット 9 本）× 約 3 分 ＋ 検査そのものを変える PR ≒ 15〜20 分。**週 1 は `combomgr` では skipped で 0 分** |
| 7 段の基準値 | 段 (iii) ＋ `check-*.sh` の全数（§6） |

`pnpm audit --json`（2026-10-12）の勧告：

| ID | 重さ | 依存 |
|---|---|---|
| `GHSA-vfj7-8cjw-p6xm` | high | `braces` 3.0.3（経路 6） |
| `GHSA-rj75-hqrm-r3gf` | moderate | `postcss-selector-parser` 6.1.4（経路 4） |
| `GHSA-wrjc-x8rr-h8h6` | moderate | `react-router` 6.30.6 |
| `GHSA-337j-9hxr-rhxg` | moderate | `react-router` 6.30.6 |

### 2.1 §3.3-2 の出典

- **docs.github.com はこの環境から名前を解決できない**（`getaddrinfo ENOTFOUND docs.github.com`）。
- 代わりに GitHub の文書の原稿を見た。`https://raw.githubusercontent.com/github/docs/main/data/reusables/dependabot/supported-package-managers.md` の Go の行は次のとおり（逐語）。標準ライブラリ ・ツールチェインの記述はこの原稿に無い。

```
Go modules     | `gomod`          | v1               | {% octicon "check" aria-label="Supported" %} | {% octicon "check" aria-label="Supported" %} | {% octicon "check" aria-label="Supported" %} | {% octicon "x" aria-label="Not supported" %} | {% octicon "check" aria-label="Supported" %} |
```

- Web の検索でも、Dependabot が標準ライブラリやツールチェインをどう扱うかを述べた公式の記述は見つからなかった。
- **開発者への依頼の記録**：計画の未決 ④ で「`tacpendium` の Security → Dependabot で stdlib の警告の前例を見てもらえれば、その結果で確定する」と依頼した。回答は「推しどおりで OK」（2026-10-12）であり、画面の結果は来ていない。
- **⇒ 判定＝「決まらない」 → 週 1 を置く**（指示書 §3.3-2 の規則）。**引継ぎ**：docs.github.com に届く環境で「Supported ecosystems and repositories」の Go の節を逐語で確かめるか、開発者が `tacpendium` の Security → Dependabot で過去に stdlib の警告が出たかを見る。**出すと分かったら `security-vuln.yml` の `schedule` を外す**（§8）。

---

## 3. 設計判断（指示書が推測を許した点 ・自分で決めた点）

| # | 判断 | 理由 |
|---|---|---|
| 1 | **ワークフローは 2 本**（`security-vuln.yml` ・`secret-scan.yml`） | `pull_request.paths` はワークフロー全体に掛かる。脆弱性は依存のファイルだけ、秘密情報はすべての PR、と契機が違うため（§9.4-1 の推し (a) ＝開発者承認） |
| 2 | **`security-vuln.yml` の `paths` に検査そのもの 3 ファイルも入れた**（同ファイル ・判定のスクリプト ・除外の一覧） | 除外の一覧を変えることは判定を変えることであり、依存を変えるのと同じく CI を通すべきため（未決 ① ＝開発者承認）。**代償**：§5 の「依存のファイルを触らない PR では動かない」は本 PR では示せない（本 PR は 3 ファイルを触る）。後の docs だけの PR の run で示す（§8） |
| 3 | **schedule の job の条件は `github.repository == 'plexiblinp/tacpendium'`** | schedule のイベントには `github.event.repository` が載らない見込みである。`release.yml` の `private == false` の形を schedule に使うと、公開側でも走らない（あるいは期待どおりに働かない）。名前で照合すると、外れたときは「走らない」側（分数を使わない）へ倒れる。**公開リポの名前を変えたら直す**（コメントに明記） |
| 4 | **`security-vuln.yml` に concurrency を置かない** | `workflow_call` で呼ばれると `github.workflow` が呼び出し元の名前になり、`release.yml` の concurrency の group と衝突しうるため |
| 5 | **CI と、未インストールの手元で go run するときの govulncheck の版の正本は、スクリプトの `GOVULNCHECK_VERSION` 1 か所**（手元でインストール済みのもの〔devContainer ・SessionStart フックは v1.1.4〕は従来どおりそちらが優先される＝レビュー 中-2） | ワークフローは `APP_CHECK_CI=1` を立てて呼ぶだけにした。CI のモードでは、手元に govulncheck があってもそれを使わず、必ず `go run …@v1.8.0` を使う（sum.golang.org で照合される）。手元のオプトインの経路も `@latest` から固定の版へ変えた |
| 6 | **Go の勧告の判定**＝除外に無い「呼ばれている」（`trace[0].function` あり）だけを WAIT、import だけ ・require だけは CAUTION | govulncheck のテキストの出力が exit 3 にするのは symbol 単位の検出だけであり、その意味に揃えた。旧スクリプトも「Vulnerability #」（symbol の節）で WAIT にしていた |
| 7 | **`pnpm audit` の失敗の検出は出力の形で行う**（`.advisories` を持つ JSON か） | `pnpm audit` は勧告があると exit 1 になるため、終了コードでは失敗と区別できない |
| 8 | **「一覧に在るが出ていない」は、その生態系を実際に走査できたときだけ言う** | govulncheck が届かない回に `GO-2026-5932` を「出ていない」と言うと、見直しの合図が偽になる。走査できなかったときは「未走査のため判定せず」と出す |
| 9 | **betterleaks の抑制は 5 ブロック ・16 パス、すべて `targetRules = ["generic-password"]`** | 規則ごとは止めない。同じファイルに別の規則（`github-pat` 等）の一致が入れば赤になることを陽性対照 (b) で確かめた（§5.4） |
| 10 | **betterleaks の SHA-256 は「公式 `checksums.txt` と照合したうえで、固定値とも照合する」2 段にし、固定値が空のうちは赤にする（fail-closed）** | この環境は github.com が 403 で、`gh api` も拒否された。そのため値を取れなかった（未決 ② ＝開発者承認）。空のまま緑にすると「固定した」と誤読されるため、空は赤にした。**初回の run のログに、公式と一致した値が `::error::` で出る**（§8） |
| 11 | **抑制の設定は `.github/betterleaks.toml`**（ルートの `.betterleaks.toml` ではない） | `ALLOW .github/**` に入るため、公開側の許可リストを変えずに済む。代わりに、手元で同じ判定を見るときは `-c .github/betterleaks.toml` が要る（ファイルの冒頭に書いた） |
| 12 | **陽性対照は GitHub の PAT の形を使った**（指示書の例は AWS のキー） | AWS のアクセスキーの形（`AKIA` ＋ 16 文字）は、それだけを置いても betterleaks v1.8.1 の既定の規則で検出されなかった（隔離したディレクトリで確かめた。`no leaks found`）。⇒ 確実に当たる `ghp_` ＋ 36 文字で陽性対照を取った |
| 13 | **版の公開日の出典**は proxy.golang.org の `/@v/<版>.info` の `Time` である（govulncheck v1.8.0＝2026-09-08 ・v1.9.0＝2026-10-11、betterleaks v1.8.1＝2026-08-18 ・v1.9.0＝2026-09-29、gosec v2.29.0＝2026-08-25） | これはモジュールのタグの時刻であり、GitHub のリリースの公開日と同じとは限らない（github.com に届かず照合していない） |

---

## 4. gosec の 1 回の計測（§4.6）

- 版 `v2.29.0`（2026-08-25 公開。`go install github.com/securego/gosec/v2/cmd/gosec@v2.29.0` を scratchpad へ入れた。**リポジトリには何も足していない**）。
- 回し方：`gosec -quiet -fmt json -out gosec.json ./...`（既定でテストのファイルは見ない）。
- 結果：`"files": 252, "lines": 42283, "nosec": 0, "found": 70`。
- **70 件 ≦ 100 なので、抜き取りではなく全件を仕分けた。**

| 規則 | 件数 | 仕分け | 根拠（代表の箇所） |
|---|---|---|---|
| G104 エラー未処理 | 17 | **偽陽性 17** | `cmd/genicon/main.go:127-134`（`bytes.Buffer` への書き込み 7＝失敗しない。開発用の道具）／ `internal/config/config.go:231-244`（エラーを返す経路での一時ファイルの後片付け `os.Remove` 4）／ `internal/repository/setup/repository.go:925-1025`（`rows.Close()` 6。`rows.Err()` は別に確かめている） |
| G304 変数のパスでのファイル読み | 14 | **偽陽性 14** | パスは設定 ・データディレクトリ ・スナップショットの内部で組み立てたもの（`internal/config` 4 ・`internal/infra/datadir` 5 ・`internal/infra/snapshot` 3）と、開発用の道具 ・テストの補助（`internal/seedgen` ・`internal/testutil/dbtest`）。HTTP の入力から来るパスは無い |
| G301 ディレクトリの権限 0755 | 11 | **要判断 11（権限の強化の候補・低）** | `snapshot.go:155/351/408` ・`migration/migrate.go:44` ・`log/log.go:56` ・`db/db.go:122` ・`datadir/*`（notice ・game_update_notice ・app_update_notice ・copy×2）。データディレクトリは利用者の DB ・ログ ・スナップショットを持つ。多人数で使う Linux ／ macOS では、ほかのローカル利用者から読める |
| G306 ファイルの権限 0644 | 10 | **要判断 3 ／ 偽陽性 7** | 要判断＝`datadir/notice.go:74` ・`game_update_notice.go:57` ・`app_update_notice.go:50`（G301 と同じ理由）。偽陽性＝`cmd/seedgen/main.go` 6 ・`internal/testutil/dbtest/dbtest.go:187` 1（開発用の道具 ・テスト） |
| G201 SQL の文字列整形 | 8 | **偽陽性 8** | 埋め込むのは `?` を並べたプレースホルダ（`combo/repository.go:1602/2221/2311` ・`setup/repository.go:773`）／ 許可リスト経由の ORDER BY と、プレースホルダだけの WHERE（`combo/repository.go:1058`。`resolveSortClause` は `sortFieldWhitelist` で引く）／ コードが決める列名 ＋ `?`（`move/edit.go:129` ・`tag/repository.go:179`）／ `sqlite_master` 由来の表名を `%q` で囲む（`datadir/verify.go:85`） |
| G202 SQL の文字列連結 | 4 | **偽陽性 4** | `?` のプレースホルダの連結（`setup/repository.go:466/850`）／ `VACUUM INTO` は bind を受けないため、内部で組み立てたパスを `'` をエスケープして渡す（`datadir/copy.go:167` ・`snapshot/snapshot.go:623`。コメントで明記済み） |
| G124 Cookie の属性 | 3 | **偽陽性 3（設計どおり）** | `auth/cookie.go:27` ・`usersession/cookie.go:20` は HttpOnly ＋ SameSite=Strict 済み。Secure を付けないのは、LAN 構成が平文の HTTP だからである（DES-002 §3 ・契約 F-3。コードのコメントに明記）。`testutil/usertest` はテストの補助 |
| G204 サブプロセス | 1 | **偽陽性 1** | `desktop/desktop_other.go:39`。コマンドは `explorer.exe` ／ `open` ／ `xdg-open` の固定で、引数は `exec.Command` に渡すフォルダのパスである。シェルを介さない |
| G115 整数の変換 | 1 | **偽陽性 1** | `cmd/genicon/main.go:133`（アイコンの画像の大きさ。開発用の道具） |
| G101 ハードコードの資格情報 | 1 | **偽陽性 1** | `internal/api/auth/routes.go:22`（`PathPassword = "/api/auth/password"`。betterleaks と同じ箇所） |
| **計** | **70** | **偽陽性 56 ／ 要判断 14 ／ 本物（直すべき欠陥）0** | |

**本物の問題は見つからなかった。** 要判断の 14 件（データディレクトリの 0755 ／ 0644）は直していない（§1.3）。送り先は設計卓が決める（§8 の候補）。

**常設するかの推し＝常設しない。**
- 偽陽性が 80%（56 ／ 70）である。しかも 6 つの規則（G104 ・G304 ・G201 ・G202 ・G124 ・G101）に集まっており、常設するなら規則ごとの除外が要る。規則ごとに除外すると、本物の SQL の組み立ての誤りまで見えなくなる。
- SQL injection ・パスの注入は、`tacpendium` で有効な CodeQL（Default setup。`D-1131`）が taint の解析で見ている。gosec の G201 ・G304 より偽陽性が少ない見込みである（推測）。
- **常設するなら**：`-exclude=G104,G101,G115,G204 -exclude-dir=cmd`、G201 ・G202 ・G304 は箇所ごとに `#nosec G201 -- <理由>`。G301 ・G306 は、要判断の 14 件を直すか容認するかを決めてから載せる。

---

## 5. 自己テストの結果（§5 ・§7.2。出力は逐語）

### 5.1 スクリプトの自己検査（§4.4 の 3 本 ＋ 3 本。**Phase C の後は 9 本**＝下の追記）

```
$ bash scripts/app-build-supplychain-check.sh --self-test; echo "EXIT=$?"
EXIT=0
self-test: app-build-supplychain-check.sh
  [PASS] 1 除外に在る ID だけ → SAFE (exit=0)
  [PASS] 2 除外に無い high の npm ID → WAIT (exit=2)
  [PASS] 3 一覧に在るが出ていない ID → 並ぶ ・SAFE のまま (exit=0)
  [PASS] 4 除外に無い呼ばれている Go ID → WAIT (exit=2)
  [PASS] 5a CI: 読めない出力 → ERROR (exit=1)
  [PASS] 5b 手元: 読めない出力 → CAUTION (exit=0)
self-test: 6 passed / 0 failed
```

（`EXIT=` はファイルへ落とした後に出した。表示順は実行時のまま。）

**Phase C の後**（レビュー 高-2 ・中-1 の取り込み。コミット `58da0ae`）：

```
EXIT=0
self-test: app-build-supplychain-check.sh
  [PASS] 1 除外に在る ID だけ → SAFE (exit=0)
  [PASS] 2 除外に無い high の npm ID → WAIT (exit=2)
  [PASS] 3 一覧に在るが出ていない ID → 並ぶ ・SAFE のまま (exit=0)
  [PASS] 4 除外に無い呼ばれている Go ID → WAIT (exit=2)
  [PASS] 5a CI: 読めない出力 → ERROR (exit=1)
  [PASS] 5b 手元: 読めない出力 → CAUTION (exit=0)
  [PASS] 6a CI: advisories が null → ERROR (exit=1)
  [PASS] 6b CI: finding に osv の ID が無い → ERROR (exit=1)
  [PASS] 7 CI: 一覧の書式の誤り → ERROR (exit=1)
self-test: 9 passed / 0 failed
```

6a が意味を持つこと（旧スクリプト `d02afeb` で同じ入力を CI のモードで回した）：`OLD EXIT=0 ／ SAFE` → 新スクリプト `NEW EXIT=1 ／ ERROR`。実ツリーでの手元の判定は、取り込みの後も `LOCAL EXIT=0 ／ CAUTION`（除外した 4 件は同じ）。

### 5.2 手元の使い方（前後の比較）

前＝`git show 8453ee5:scripts/app-build-supplychain-check.sh` を一時ファイルへ出して実行し、その場で消した。後＝今のスクリプトである。

```
BEFORE EXIT=2   （判定 WAIT。braces の high）
AFTER EXIT=0    （判定 CAUTION）
```

後の全出力（引数なし）：

```
アプリビルド前 サプライチェーン安全確認  (2026-10-12 14:23)
  WAIT 閾値(npm): high 以上 ／ Go: コードから呼ばれている勧告
  除外の一覧: scripts/vuln-exclusions.tsv (5 件)

=== 1. Go 依存の整合性 (go mod verify) ===
  OK: all modules verified

=== 2. Go 既知脆弱性 (govulncheck) ===
  実行エラー(exit 1。ネットワーク/FW で vuln.go.dev に到達できない可能性):
    | govulncheck: fetching vulnerabilities: Get "https://vuln.go.dev/index/modules.json.gz": Forbidden

=== 3. フロント依存 既知脆弱性 (pnpm audit) ===
  検出した ID:
    - GHSA-337j-9hxr-rhxg [moderate] react-router → 除外の一覧で容認
    - GHSA-rj75-hqrm-r3gf [moderate] postcss-selector-parser → 除外の一覧で容認
    - GHSA-vfj7-8cjw-p6xm [high] braces → 除外の一覧で容認
    - GHSA-wrjc-x8rr-h8h6 [moderate] react-router → 除外の一覧で容認
  除外の一覧に無いもの: critical=0 high=0 moderate=0 low=0
  詳細は: (cd web && pnpm audit) / 個別調査は pnpm why <pkg>

=== 4. 除外の一覧 (scripts/vuln-exclusions.tsv) ===
  除外した: GHSA-337j-9hxr-rhxg (npm)
  除外した: GHSA-rj75-hqrm-r3gf (npm)
  除外した: GHSA-vfj7-8cjw-p6xm (npm)
  除外した: GHSA-wrjc-x8rr-h8h6 (npm)
  未走査のため判定せず: GO-2026-5932 (go)

=== 総合判定 ===
CAUTION
  軽微な指摘またはスキップした検査があります。内容を確認の上で判断してください。
```

- **既定の振る舞いは同じ**である。終了コードの意味（0＝SAFE ／ CAUTION、2＝WAIT、1＝実行エラー）、govulncheck はオプトイン（入っていれば回す）、CAUTION で exit 0、の 3 つとも変えていない。
- WAIT から CAUTION へ変わったのは、除外の一覧の効果（braces が容認になった）である。この環境では govulncheck が届かないため CAUTION に留まった。
- `APP_CHECK_GO_VULN=1` 付きで回した結果も同じ CAUTION（exit 0）で、govulncheck の節は上と同じ `Forbidden` だった。

CI のモード（`APP_CHECK_CI=1`）：固定の版を go run し、届かないときは ERROR（exit 1）になる。

```
CI EXIT=1
=== 2. Go 既知脆弱性 (govulncheck) ===
  CI のモード: 固定の版を go run します(govulncheck@v1.8.0)
  実行エラー(exit 1。ネットワーク/FW で vuln.go.dev に到達できない可能性):
    | go: downloading golang.org/x/mod v0.41.0
    | go: downloading golang.org/x/tools v0.50.0
    | go: downloading golang.org/x/sync v0.23.0
    | govulncheck: fetching vulnerabilities: Get "https://vuln.go.dev/index/modules.json.gz": Forbidden
    | exit status 1
=== 総合判定 ===
ERROR
  CI のモードで、検査の一部を実行できませんでした(上の「実行エラー」/「SKIP」)。
  CI では未実行を緑にしません。ネットワーク ・道具の取得を確かめて再実行してください。
```

### 5.3 除外の破壊確認

`GHSA-vfj7-8cjw-p6xm` の行を一時的に消すと WAIT になり、戻すと元の判定に戻った。

```
REMOVED EXIT=2
    - GHSA-vfj7-8cjw-p6xm [high] braces braces vulnerable to stack-exhaustion denial of service through deeply nested patterns
  除外の一覧に無いもの: critical=0 high=1 moderate=0 low=0
WAIT
RESTORED EXIT=0
CAUTION
$ git status --short
 M scripts/app-build-supplychain-check.sh
?? scripts/vuln-exclusions.tsv
```

（この時点ではどちらも未コミットの成果物であり、TSV は scratchpad の写しから戻した。直後のコミット `269b128` の内容は戻した後のものである。）

### 5.4 betterleaks

抑制の後（今のツリー）：

```
$ betterleaks dir . -c .github/betterleaks.toml --redact --no-banner --report-format json --report-path …; echo EXIT=$?
EXIT=0
INF scanned ~77591801 bytes (77.59 MB) in 3.82s
INF no leaks found
0
```

陽性対照（作った `ghp_` ＋ 36 文字。ファイルは消し、コミットしていない）：

```
(a) EXIT=1
tmp-positive-control.go github-pat
(b) EXIT=1
internal/api/auth/routes.go github-pat
$ git status --short
 M .github/workflows/release.yml
?? .github/betterleaks.toml
?? .github/workflows/security-vuln.yml
```

- (a) 新しいファイルに置くと赤になる。
- (b) **抑制しているパス（`routes.go`）に別の規則の一致を置いても赤になる** ⇒ 抑制は `generic-password` だけに効いている。`routes.go` は scratchpad の写しから戻した。
- `git status` に残っているのは本サブの未コミットの成果物だけである（直後にコミット `0188344`）。

**Phase C の後の再走査**（レビュー 高-4。完了報告 ・レビュー報告を含む今のツリー）：`EXIT=0`、`no leaks found`（レポートの JSON は `null`＝0 件）。⇒ 完了報告の引用は新しい検出にならない。

**版について**：手元の計測には `go install github.com/betterleaks/betterleaks@v1.8.1` で作ったバイナリを使った（`betterleaks version` は `dev`）。CI はリリースのバイナリを使う。

### 5.5 文法

```
$ bash -n scripts/app-build-supplychain-check.sh && echo SYNTAX_OK
SYNTAX_OK
$ python3 -c "import yaml …"   # 3 本の YAML ・TOML の構文
.github/workflows/security-vuln.yml OK jobs= ['vuln-scan'] on= ['pull_request', 'workflow_dispatch', 'schedule', 'workflow_call']
.github/workflows/secret-scan.yml OK jobs= ['betterleaks'] on= ['pull_request', 'workflow_dispatch']
.github/workflows/release.yml OK jobs= ['vuln-gate', 'release'] on= ['push', 'workflow_dispatch']
toml OK 5 blocks 16 paths
```

**shellcheck ・actionlint は手元に無いため回していない**（§7.3＝無いものは足さない）。

### 5.6 CI（§5 の CI の行）

**未実施（PR 待ち）。** `claude/keen-thompson-qsx6bu` へは push 済みである。PR は開発者が開く（未決 ③ ＝開発者承認）。PR の run で確かめることは §8。

---

## 6. 段 (iii) の検査の全数

**1 本目に `check-artifact-integrity.sh` を回した。** 出力は scratchpad へ全量を落とした。

| 検査 | EXIT | 備考 |
|---|---|---|
| check-artifact-integrity | 0 | 違反なし |
| check-browser-storage-keys | 0 | |
| check-code-doc-refs | **1** | **本サブ由来ではない**（§6.2） |
| check-completion-report-md-emphasis | 0 | |
| check-derived-docs | 0 | |
| check-dist-readme | 0 | |
| check-doc-inventory | 0 | |
| check-doc-refs | 0 | **是正の後**。是正の前は 1（§6.3） |
| check-enum-sync | 0 | |
| check-followup-backlog | 0 | |
| check-go-test-count1 | 0 | |
| check-import-order | 0 | |
| check-instruction-format | 0 | |
| check-manual-images | 0 | |
| check-md-emphasis | 0 | |
| check-migration-license | 0 | |
| check-playbook-index | 0 | |
| check-progress-log-index | 0 | **本報告を書く前の値。Phase D の後に再実行する**（§10） |
| check-public-snapshot | 0 | 母数 3863 件 ／ 公開 3846 件 ／ 除外 17 件。違反なし。新しい 4 ファイルはすべて公開側（`--list` で確かめた） |
| check-release-archive ／ check-release-extraneous ／ check-release-version | 2 | リリース系であり、段 (ii) ・(iii) の対象外（`rules-work-map` §2.2。`dist/release/` が無い） |
| check-stop-discipline | 0 | |
| check-third-party-attribution | 0 | |

go ・Vitest ・E2E は回していない。§1.2 のとおり、`web/` ・`internal/` ・`cmd/` ・依存の差分は空である。

**段の名付け**（レビュー 低-5）：`rules-work-map` §1.1 に `.github/` 専用の行は無い。最も近い「`docs/` ・`scripts/` ・`.claude/` だけ」の行（段 (iii)）に倣った。そのうえで同書 :29 の「迷ったら §2.2 を全部回す」に沿い、常設の検査を全数回した。アプリのテストは差分が空のため回していない。`check-*.sh` は件数ではなく合否を返すため、失敗件数の代わりに EXIT を書いた。

### 6.2 `check-code-doc-refs.sh` の赤（本サブ由来ではない）

```
NG  CHANGE internal/api/combo/dto.go:149  CHANGE-008
NG  CHANGE web/src/features/combo/types.ts:338  CHANGE-008
NG  VAL    internal/service/comboio/import_branches_test.go:272  VAL-X1
NG  VAL    internal/service/comboio/import_branches_test.go:273  VAL-X2
NG  VAL    internal/service/comboio/import_branches_test.go:281  VAL-X1
NG  VAL    internal/service/comboio/import_branches_test.go:281  VAL-X2
結果: NG  ベースラインから増えた種類がある
```

- 同検査が走査するのは `internal/` ・`cmd/` ・`web/src/` ・`web/e2e/` であり、本サブはどれも触っていない（§1.2）。⇒ 着手基点から赤だったと判断した。
- 同検査の担当は並列のサブ `M52-03`（指示書の「並列性」の欄）である。本サブでは触らない。

### 6.3 `check-doc-refs.sh` の偽の赤を直した（付随）

**是正の前の出力：**

```
NG  docs/process/rules-dependency-policy.md → scripts/vuln-exclusions.ts (存在しない)
NG  docs/process/rules-machine-checks.md → scripts/vuln-exclusions.ts (存在しない)
NG  .claude/commands/app_build_check.md → scripts/vuln-exclusions.ts (存在しない)
結果: dead reference 3 件
```

**原因：** 同検査のパスの正規表現が、拡張子の候補に `tsv` を持っていなかった。そのため `.tsv` の参照が `.ts` までで切れて拾われていた。

**直し方：** 候補に `tsv` を足した（1 語。コミット `0489324`）。

**直した後：**
- 本体は EXIT=0。
- `--self-test` は合格。
- 陽性対照：ルール面の文書に `` `scripts/no-such-file.tsv` `` を一時的に足すと、`NG  docs/process/rules-machine-checks.md → scripts/no-such-file.tsv (存在しない)` で EXIT=1 になった。足した行は戻し、戻した後の `git status --short` は ` M scripts/check-doc-refs.sh` だけだった。

---

## 7. 否定形確認（§4.7）

撤回する前提は「`app-build-supplychain-check.sh` が SAFE なら、依存に既知の脆弱性は無い」である。

- **直したもの**
  - スクリプトの SAFE の文面（旧 :146「既知の問題は検出されませんでした。ビルドして問題ありません。」）→「除外の一覧で容認した ID を除いて、既知の問題は検出されませんでした。」
  - スクリプト冒頭のコメントに SAFE の意味を足した。
  - `.claude/commands/app_build_check.md` に SAFE の意味の段を足した。
  - `rules-dependency-policy.md` の新しい節に「★SAFE の意味」の行を置いた。
- **走査の結果**
  - 範囲は `docs/process/` ・`.claude/commands/` で、検索語は `SAFE` ・`app-build-supplychain` ・`app_build_check`。
  - 上のほかに「SAFE なら安全」と読める文は無かった。
  - `docs/process/20261007-security-hardening-proposal.md` は提案の記録であり、SAFE の意味を述べていない。
- **報告だけにしたもの**（範囲の外）
  - `docs/human-notes/custom-commands.md:48`（「サプライチェーン安全確認CLI」）
  - `docs/instructions/phase4/M28-03-toolchain-and-dependency-bump.md:102`
  - どちらも歴史 ・人のメモであり、手を入れていない。

**Codex への同期は要らない。**
- `.claude/commands/app_build_check.md` は製造系のコマンドであり、Codex 側は Skill の `description` と一覧に名前を持つだけで、本文を参照している（`.agents/skills/tacpendium-manufacturing-workflow/SKILL.md`）。
- 本サブは名前も `description` も変えていない。

---

## 8. 引継ぎ（この環境から確かめられなかったもの ・PR を待つもの）

| # | 何を | どうやって | 済んだら |
|---|---|---|---|
| H-1 | **betterleaks の SHA-256 を固定する（マージ前に必須）** | PR の `Security - secrets` の初回の run は**必ず赤**になる（固定値が空）。ログの `::error::… 公式 checksums.txt と一致した値: <値>` を、**そのまま写さない**（TOFU になる＝レビュー 高-1）。**別の経路で同じ値と確かめてから**（ブラウザでリリースのページの `checksums.txt` を開く ／ 別のネットワークの手元で `curl -fsSL https://github.com/betterleaks/betterleaks/releases/download/v1.8.1/checksums.txt`）`secret-scan.yml` の `BETTERLEAKS_SHA256` へ入れる。アセット名 ・アーカイブのメンバ名（`betterleaks`）が実物と合うことも、この run で確かめる（レビュー 低-3） | 次の run で緑。**この行が済むまで本サブの CI は完了ではない** |
| H-2 | **govulncheck の実測**（§3.3-3 の Go 側） | PR の `Security - dependency vulnerabilities` の run（本 PR は検査のファイルを触るため回る）のログを読む。`GO-2026-5932` が「除外した」に並び、ほかの ID が出ていないことを確かめる。**ほかの ID が出たら依存を上げずに報告する**（§1.3） | 判定が SAFE（exit 0） |
| H-3 | **§3.3-2 の出典の逐語** | docs.github.com の「Supported ecosystems and repositories」の Go の節を確かめる。または `tacpendium` の Dependabot の画面で stdlib の警告の前例を見る | 出すと分かったら `security-vuln.yml` の `schedule` を外す |
| H-4 | 依存のファイルを触らない PR では脆弱性の job が動かないこと | 後の docs だけの PR の Checks に `Security - dependency vulnerabilities` が現れないことを見る | — |
| H-5 | `tacpendium` での最初の動作 | マージの後の最初の同期で、Actions に 2 本が現れ、`workflow_dispatch` が緑になることを見る（指示書 §10。開発者の手番） | — |

**`sync-public-snapshot.ps1` の `-RequiredFile` への案（ファイルは変えていない）：**
- `.github/workflows/security-vuln.yml` を既定値へ足す。`release.yml` が `uses: ./.github/workflows/security-vuln.yml` で呼ぶため、無いとリリースのワークフローが壊れる。
- `secret-scan.yml` ・`betterleaks.toml` ・`vuln-exclusions.tsv` は足さなくてよい（無くてもリリースは壊れない。ただし `security-vuln.yml` が除外の一覧を読むため、`vuln-exclusions.tsv` も足すほうが安全）。

---

## 9. レビューと取り込み（Phase B ・C）

- **レビュー報告**：`docs/progress/m53-01-review.md`（fresh subagent。fork ではない）。
- **指摘の件数**：高 4 ／ 中 6 ／ 低 8。
- **取り込み**：コミット `58da0ae`。採否と理由の全件はレビュー報告の末尾「取り込み結果（自動トリアージ）」にある。
- **「高」の不採用は 0 件。** ただし高-1（SHA-256 の固定）は、この環境では完了できないため引継ぎとした（§8 H-1）。
- **再レビューの往復**：0 回（初回だけ）。
- **不採用**：低-2（値で絞る抑制）・低-4（runbook への 1 行）・低-8（「修正版」の列）。いずれも理由つきで、設計伝達レポート §4 の候補にする。
- **取り込みで直したファイル**：
  - `scripts/app-build-supplychain-check.sh`（jq の抽出の失敗 → ERROR ・一覧の書式の検査 ・CAUTION の `::warning::` ・版の注記）
  - `scripts/vuln-exclusions.tsv`（注記）
  - `.github/betterleaks.toml`（16 ファイル ・陽性対照の注記）
  - `.github/workflows/secret-scan.yml`（TOFU 回避の注記）
  - `.claude/hooks/session-start.sh`（撤回された記述。コメントだけ。Codex と共有するフックだが、挙動は変えていない）

---

## 10. ■ 併せて更新が要るもの

**何を更新するか（Phase A で書ける欄）：**

- **CHANGE 番号**：消費していない（本サブは CHANGE なし）。
- **マイグレの連番**：消費していない。
- **版を上げた文書の参照元**：
  - `rules-dependency-policy.md` 1.3.0 ・`rules-machine-checks.md` 1.4.0 の版数を本文に写している箇所は無い（`grep -rn 'rules-dependency-policy.md.*1\.2\.0\|rules-machine-checks.md.*1\.3\.0' docs .claude AGENTS.md` を Phase D で回す）。
- **`progress-log.md` の索引行**：Phase D で追記する。
- **`followup-backlog.md`**：本サブは 1 文字も編集しない（`D-838`）。§J の候補は設計伝達レポート §4 へ書く。
  - `dependency-policy-accepted-advisories-text` は本サブで満たした。閉じるのは設計卓である。
- **`docs-map.md`**：再生成しない（`D-979`）。

**実施の状態（Phase D の後に書いた）：**

- **`progress-log.md` の索引行**：末尾に `### M53-01` を追記した。直後に `check-progress-log-index.sh` を回し、EXIT=0（違反なし）。
- **版を上げた文書の参照元**：`grep -rn 'rules-dependency-policy.md.*1\.2\.0\|rules-machine-checks.md.*1\.3\.0' docs .claude AGENTS.md` の結果は次のとおりで、今の版を写している生きた箇所は 0 件だった。
  - `followup-backlog.md` 3 行（設計卓の台帳 ・当時の記述）
  - 束 2 ・`M52-01` の完了報告（歴史記録）
- **設計伝達レポート**：`docs/handover/design-reports/20261012-m53-01-design-exceptions.md` を作った（§4-1 に §J 行の原稿 3 件）。
- **報告を書き終えた後の再実行**：§10.1。

---

### 10.1 完了報告を入力に取る検査（報告を書き終えた後に再実行）

`progress-log` の索引行 ・設計伝達レポート ・本節以外の全節を書き終えた後に、再実行した結果：

| 検査 | EXIT | 備考 |
|---|---|---|
| check-progress-log-index | 0 | 違反なし |
| check-completion-report-md-emphasis | 0 | |
| check-doc-inventory | 0 | 情報提供型。「型に無いファイル 1 件」は `docs/progress/M48-08-alias-collisions-report.md` で、本サブ由来ではない |
| check-stop-discipline | 0 | |
| check-doc-refs | 0 | |
| check-artifact-integrity | 0 | |
| `check-md-emphasis.sh` | 0 | 対象は本報告 ・`m53-01-review.md` ・設計伝達レポート。検出 0 行 |

本節を書き足したことで本報告の内容が変わったため、上の 3 本（索引 ・強調 ・md-emphasis）はコミットの直前にもう一度回し、いずれも EXIT=0 だった。

---

## 11. 追補（2026-10-12・引継ぎ H-1〜H-3 の片付け）

別のセッション（同じブランチ `claude/keen-thompson-qsx6bu`）で、§8 の H-1〜H-3 を片付けた。

この環境から届いた先と、届かなかった先：

- 届いた：`github.com`（リリースのアセット）・`api.github.com`（認証なしの GET）・`vuln.go.dev`・`docs.github.com`
- 届かなかった：`proxy.golang.org`・`sum.golang.org`（`connect: no route to host`）
- `gh` は未認証のため、PR と Actions の run は見ていない。PR もまだ無い。

### 11.1 H-1：betterleaks の SHA-256 を固定した（解消。CI の run は §11.4c）

`betterleaks_1.8.1_linux_x64.tar.gz` の SHA-256 を、互いに独立した 3 つの経路で取った。3 つとも一致した。

| 経路 | 値 |
|---|---|
| 公式 `checksums.txt`（`curl -fsSL https://github.com/betterleaks/betterleaks/releases/download/v1.8.1/checksums.txt`。EXIT=0） | `efa407244e1ea8e35f582b8a42becdeac08bdead04f68eb752adda722d583c2a  betterleaks_1.8.1_linux_x64.tar.gz` |
| アーカイブを落として `sha256sum`（EXIT=0） | `efa407244e1ea8e35f582b8a42becdeac08bdead04f68eb752adda722d583c2a` |
| GitHub の Releases API（`api.github.com/repos/betterleaks/betterleaks/releases/tags/v1.8.1`）の asset の `digest`。GitHub がアップロードの時に計算する値で、`checksums.txt` とは別物 | `sha256:efa407244e1ea8e35f582b8a42becdeac08bdead04f68eb752adda722d583c2a` |

- リリースの `published_at` は `2026-08-18T21:15:55Z` で、§9.4-4 の記述と合う。
- 指示の経路 (a)＝PR の run のログは、まだ使っていない（PR が無く、`gh` も未認証）。代わりに、`checksums.txt` とは独立した経路（API の digest ・手元の `sha256sum`）で照合した。経路 (a) は、次の run の (2)（`sha256sum -c expected.txt`）と (3)（固定値との照合）が通ることで確かめられる。

アーカイブの中身（`tar -tzvf`。逐語）：

```
-rw-r--r-- runner/runner  1069 2026-08-18 21:12 LICENSE
-rw-r--r-- runner/runner  7023 2026-08-18 21:12 README.md
-rwxr-xr-x runner/runner 24109240 2026-08-18 21:13 betterleaks
```

- メンバ名は `betterleaks` である。`tar -xzf "$ARCHIVE" betterleaks` は EXIT=0 で、取り出したものの `betterleaks version` は `1.8.1` だった（レビュー 低-3 の確認）。
- 走査も試した。`git ls-files` の全ファイルを作業用のディレクトリへ写し、CI と同じ引数（`dir . -c .github/betterleaks.toml --redact --no-banner --report-format json`）で回した。出力は逐語で次のとおり。レポートの件数（`jq length`）は `0` だった。

```
3:37PM INF scanned ~77697607 bytes (77.70 MB) in 480ms
3:37PM INF no leaks found
EXIT=0
```

`secret-scan.yml` の変更：

- `BETTERLEAKS_SHA256` に上の値を入れた。
- TODO の行を消し、3 つの経路と「版を上げるときは空に戻す」を注記した。
- 冒頭の注記に「2026-10-12 の追補で固定済み」と書き足した。

完了の条件（次の run で `secret scan (betterleaks)` が緑 ・検出 0 件）は、§11.4b の修正の後の PR の run で満たした（§11.4c）。手元の走査でも 0 件だった。

### 11.2 H-2：govulncheck の実測（解消。固定の版 v1.8.0 の CI の run は §11.4c）

CI のモード（`APP_CHECK_CI=1 APP_CHECK_GO_VULN=1 bash scripts/app-build-supplychain-check.sh`）では、固定の版を `go run` で取りに行く。この環境は `proxy.golang.org` に届かないため、検査を実行できなかった。CI のモードの規則どおり ERROR になった（未実行を緑にしない）。逐語：

```
=== 2. Go 既知脆弱性 (govulncheck) ===
  CI のモード: 固定の版を go run します(govulncheck@v1.8.0)
  実行エラー(exit 1。ネットワーク/FW で vuln.go.dev に到達できない可能性):
    | go: golang.org/x/vuln/cmd/govulncheck@v1.8.0: golang.org/x/vuln/cmd/govulncheck@v1.8.0: Get "https://proxy.golang.org/golang.org/x/vuln/cmd/govulncheck/@v/v1.8.0.info": dial tcp 192.178.230.141:443: connect: no route to host

=== 3. フロント依存 既知脆弱性 (pnpm audit) ===
=== 総合判定 ===
ERROR
  CI のモードで、検査の一部を実行できませんでした(上の「実行エラー」/「SKIP」)。
  CI では未実行を緑にしません。ネットワーク ・道具の取得を確かめて再実行してください。
EXIT=1
```

手元のモード（`APP_CHECK_GO_VULN=1 bash scripts/app-build-supplychain-check.sh`）では、導入済みの `govulncheck`（`Scanner: govulncheck@v1.1.4`・`DB updated: 2026-10-08 22:31:09 +0000 UTC`）で回った。期待どおり `GO-2026-5932` が「除外した」に並び、ほかの ID は出ず、SAFE だった。逐語：

```
=== 1. Go 依存の整合性 (go mod verify) ===
  OK: all modules verified

=== 2. Go 既知脆弱性 (govulncheck) ===
  検出した ID(level: called=コードから呼ばれている / imported=import だけ / required=依存にあるだけ):
    - GO-2026-5932 [required] golang.org/x/crypto (The golang.org/x/crypto/openpgp package is unmaintained, unsafe by design, and has known security issues) → 除外の一覧で容認
  OK: 除外の一覧で容認した ID を除いて既知脆弱性なし

=== 3. フロント依存 既知脆弱性 (pnpm audit) ===
  検出した ID:
    - GHSA-337j-9hxr-rhxg [moderate] react-router → 除外の一覧で容認
    - GHSA-rj75-hqrm-r3gf [moderate] postcss-selector-parser → 除外の一覧で容認
    - GHSA-vfj7-8cjw-p6xm [high] braces → 除外の一覧で容認
    - GHSA-wrjc-x8rr-h8h6 [moderate] react-router → 除外の一覧で容認
  除外の一覧に無いもの: critical=0 high=0 moderate=0 low=0
  詳細は: (cd web && pnpm audit) / 個別調査は pnpm why <pkg>

=== 4. 除外の一覧 (scripts/vuln-exclusions.tsv) ===
  除外した: GHSA-337j-9hxr-rhxg (npm)
  除外した: GHSA-rj75-hqrm-r3gf (npm)
  除外した: GHSA-vfj7-8cjw-p6xm (npm)
  除外した: GHSA-wrjc-x8rr-h8h6 (npm)
  除外した: GO-2026-5932 (go)

=== 総合判定 ===
SAFE
  除外の一覧で容認した ID を除いて、既知の問題は検出されませんでした。ビルドを続けてよい状態です。
  ※ 本チェックは「既知 CVE + 整合性」の確認です。公開直後の速報的な侵害までは
    カバーしません。必要なら AI プロンプト版の併用を検討してください。
EXIT=0
```

JSON の解釈を実物の出力で確かめた結果：

- `govulncheck -format json ./...`（EXIT=0）の finding は `GO-2026-5932` の 1 件だけだった。`trace[0]` は `{"module":"golang.org/x/crypto","version":"v0.57.0"}` で、`function` も `package` も無い。⇒ スクリプトはこれを `required` と判定した（正しい）。`config` の行は `protocol_version":"v1.0.0"` だった。
- 「呼ばれている」の側も実物で確かめた。作業用のディレクトリに使い捨てのモジュールを作り、`openpgp.ReadKeyRing` を呼ばせた（`GOPROXY=off`。モジュールのキャッシュに在る `x/crypto v0.57.0` を使った。リポジトリの外である）。
  - 出力の finding には 3 つの水準が混ざっていた：`trace[0]` が `module` だけのもの ・`package` があるもの ・`function` があるもの（例 `{"package":"golang.org/x/crypto/openpgp","function":"ReadKeyRing",…}`）。
  - この JSON を `APP_CHECK_FIXTURE_GOVULN` で読ませると、スクリプトは `[called]` と判定した（`group_by(.osv)` の後の `any(.[]; .trace[0].function …)` が正しく働く）。§2 の逐語と総合判定：

```
=== 2. Go 既知脆弱性 (govulncheck) ===
  検出した ID(level: called=コードから呼ばれている / imported=import だけ / required=依存にあるだけ):
    - GO-2026-5932 [called] golang.org/x/crypto (The golang.org/x/crypto/openpgp package is unmaintained, unsafe by design, and has known security issues) → 除外の一覧で容認
  OK: 除外の一覧で容認した ID を除いて既知脆弱性なし
=== 総合判定 ===
SAFE
  除外の一覧で容認した ID を除いて、既知の問題は検出されませんでした。ビルドを続けてよい状態です。
  ※ 本チェックは「既知 CVE + 整合性」の確認です。公開直後の速報的な侵害までは
    カバーしません。必要なら AI プロンプト版の併用を検討してください。
EXIT=0
```

固定の版について：

- `GOVULNCHECK_VERSION="v1.8.0"` のタグが実在することは、`api.github.com/repos/golang/vuln/tags` で確かめた（`v1.9.0`・`v1.8.0`・`v1.7.0`… が並ぶ）。
- v1.8.0 そのものの出力は見ていない。⇒ PR の `Security - dependency vulnerabilities` の run で、上と同じ結果（`GO-2026-5932` が「除外した」・ほかの ID 無し・SAFE）になるかを見る。これが H-2 の残りである。

実測で気づいた点が 2 つある。いったん開発者へ報告し、設計伝達レポートの追補に原稿を置いた。2 は開発者の指示で直した（§11.4d）。

1. **除外した ID は、`called` になっても判定を変えない。** 上の逐語のとおり、`[called]` と出たうえで「除外の一覧で容認」になり、SAFE のままである。
   - これは「ID だけで当てる」（`D-1124`）の設計どおりの挙動である。
   - ただし `vuln-exclusions.tsv` の `GO-2026-5932` の revisit 列にある「govulncheck が「呼ばれている」と言ったとき」は、機械では拾われない。人が `[called]` の印を読んで初めて拾える。
2. **`pnpm audit --json` の出力が空だと、CI のモードでも「OK: 既知脆弱性なし」になる（fail-open）。**
   - 形の確かめの `jq -e 'type == "object" and …'` は、入力が空のとき EXIT=0 を返す（この環境の jq で、`jq -e 'type == "object"' /dev/null` が `jq=0`）。そのため確かめを素通りする。
   - `APP_CHECK_CI=1 APP_CHECK_FIXTURE_PNPM=/dev/null` で回すと、§3 は `OK: 既知脆弱性なし`、総合判定は SAFE（EXIT=0）になった（上の逐語）。
   - govulncheck の側は `-s` と `length > 0` を使うため、空の入力は ERROR になる。この穴は pnpm の側だけにある。
   - `pnpm audit` が stdout に何も書かずに落ちる場合（stderr は捨てている）に実害が出る。

### 11.3 H-3：Dependabot が Go の標準ライブラリの勧告を出すか（解消＝出さない。週 1 のまま。実績は §11.4d）

docs.github.com の本文を、markdown の API（`https://docs.github.com/api/article/body?pathname=<パス>`）で取った。どの取得も EXIT=0 だった。

「Dependabot supported ecosystems and repositories」（`/en/code-security/dependabot/ecosystems-supported-by-dependabot/supported-ecosystems-and-repositories`）の表の見出しと Go の行（逐語。アイコンの svg は `aria-label` に置き換えた）：

```
| Package manager | YAML value | Supported versions | Version updates | Security updates | Private repositories | Private registries | Vendoring |
| Go modules | `gomod` | v1 | [Supported] | [Supported] | [Supported] | [Not supported] | [Supported] |
```

- この頁には Go 専用の節（`### Go`）が無い。Rust には `### Rust toolchain` の節があるが、Go の `go` ／ `toolchain` のディレクティブ ・標準ライブラリの記述はどこにも無い。

「Dependency graph supported package ecosystems」（`/en/code-security/supply-chain-security/understanding-your-software-supply-chain/dependency-graph-supported-package-ecosystems`）の Go の行（逐語・同じ置き換え）：

```
| Package manager | Languages | Static transitive dependencies | Dependabot graph jobs | Automatic dependency submission | Recommended files | Additional files |
| Go modules | Go | [Not supported] | [Supported] | [Not supported] | `go.mod` | [None] |
```

ほかの頁も見た。標準ライブラリ ・ツールチェインの記述は、次のどの頁にも無かった。

- 「About Dependabot alerts」：`Only advisories reviewed by GitHub trigger alerts.`
- 「About the GitHub Advisory Database」：取り込み元に `The [Go Vulncheck database](https://pkg.go.dev/vuln/)` があり、レビュー済みの勧告の生態系に `Go (registry: <https://pkg.go.dev/>)` がある。ほかに `Dependabot doesn't create Dependabot alerts for unreviewed advisories as this type of advisory isn't checked for validity or completion.`
- 「Dependabot options reference」

傍証として、勧告のデータベースを引いた（文書ではない）：

- `vuln.go.dev` の索引から、最近更新された標準ライブラリ（`package.name == "stdlib"`）の勧告を 3 件取った：`GO-2026-6617`（CVE-2026-97032）・`GO-2026-6613`（CVE-2026-94439）・`GO-2026-6612`（CVE-2026-78663）。
- これを `api.github.com/advisories?cve_id=<CVE>&type=reviewed|unreviewed` で引いた。
  - reviewed は 3 件とも 0 件だった。
  - unreviewed は CVE-2026-94439 だけが `GHSA-2gfw-j3c5-j46w` に当たったが、パッケージの割り当て（`vulnerabilities[].package`）は空だった。
- `api.github.com/advisories?ecosystem=go&affects=stdlib` も `affects=toolchain` も 0 件だった。
- ⇒ 最近の標準ライブラリの勧告は、Dependabot のアラートの元になる「GitHub がレビューし、パッケージへ割り当てた勧告」に入っていない。傍証は「出さない」の側にある。ただし文書の逐語ではない。

判定：

- 文書では決まらない。⇒ 指示書 §3.3-2 の規則（「出さない ・決まらない → 週 1 を置く」）により、`security-vuln.yml` は変えていない（`schedule` も冒頭の注記もそのまま）。
- 確定させるには、開発者が `tacpendium` の Security → Dependabot の画面で、過去に stdlib（`go` ／ `toolchain` のディレクティブ）の警告が出たかを見る必要がある。

### 11.4 追補で変えたファイル

- `.github/workflows/secret-scan.yml`（H-1 ・§11.4b の Job Summary の修正）
- `scripts/app-build-supplychain-check.sh`（§11.4d の pnpm の空の出力の修正と、自己検査 1 本）
- `.github/workflows/security-vuln.yml`（§11.4d。冒頭の注記だけ）
- 本報告（本節）
- `docs/progress/progress-log.md`（M53-01 の節に追補の 1 行）
- 設計伝達レポート `docs/handover/design-reports/20261012-m53-01-design-exceptions.md`（追補の節）
- アプリのコード（`internal/` ・`cmd/` ・`web/`）・依存のファイル ・`scripts/vuln-exclusions.tsv` ・`.github/betterleaks.toml` ・`followup-backlog.md` は変えていない。
- 作業ツリーの `.gitignore` の変更は、本セッションより前から在ったもので、触れていないしコミットにも含めない。

### 11.4b PR の初回の run：Job Summary の手順が赤になった（直した）

- 開発者が PR の run の Job Summary の手順のログを共有した（逐語の抜粋）：

```
jq: error (at betterleaks-report.json:1): Cannot iterate over null (null)
Error: Process completed with exit code 5.
```

- 原因：検出が 0 件のとき、betterleaks v1.8.1 はレポートに `[]` ではなく `null` を書く。
  - これは §5.4（Phase C の後の再走査）で手元で実測済みであり、本追補の手元の走査でもレポートは `null` だった。
  - `jq 'length'` は null を 0 と返すため、件数の行は通る。表の行の `jq -r '.[] | …'` は null を辿れずに exit 5 で落ちる。
  - Job Summary の手順は `if: always()` であり、走査の手順が緑でも job を赤にする。
- 直し方：`secret-scan.yml` の Job Summary の 2 か所を `(. // [])` で配列にしてから読む形にした（件数 ・表の行）。注記を 1 行足した。
- 確かめたこと：
  - 直す前の式を手元で `null` のレポートに当て、同じ `Cannot iterate over null (null)` ・EXIT=5 を再現した。
  - Job Summary の `run:` を workflow のファイルから切り出し、`bash -e` で 3 つの場合に回した。結果は次のとおりで、いずれも EXIT=0 だった。

| レポート | EXIT | 出た表 |
|---|---|---|
| `null`（検出 0 件の実物の形） | 0 | 「検出(抑制の後) 0 件」・表は見出しだけ |
| `[{"File":"a","RuleID":"r","StartLine":3}]`（合成） | 0 | 「1 件」・`\| a \| r \| 3 \|` の 1 行 |
| ファイルなし | 0 | 「レポート不在(走査に到達する前に失敗)」 |

- H-1 の完了の条件（次の run で `secret scan (betterleaks)` が緑 ・検出 0 件）は、この修正の後の run を待つ。

### 11.4c 修正の後の PR の run：全部緑（H-1 ・H-2 を閉じる）

開発者が、PR の run が全部緑だったことと、2 つのログを共有した（2026-10-12）。

`Security - dependency vulnerabilities`（H-2 の残り）：

- run の時刻は `2026-10-12 15:57` で、CI のモードで固定の版 `govulncheck@v1.8.0` を `go run` した。
- `GO-2026-5932` だけが `[required]` で検出され、除外の一覧で容認された。ほかの ID は無い。判定は SAFE。
- §11.2 の手元の v1.1.4 と同じ結果である。⇒ **H-2 は解消した。**
- ログの逐語（見出しの 4 行と、総合判定の後の説明文は省いた）：

```
=== 1. Go 依存の整合性 (go mod verify) ===
  OK: all modules verified

=== 2. Go 既知脆弱性 (govulncheck) ===
  CI のモード: 固定の版を go run します(govulncheck@v1.8.0)
  検出した ID(level: called=コードから呼ばれている / imported=import だけ / required=依存にあるだけ):
    - GO-2026-5932 [required] golang.org/x/crypto (The golang.org/x/crypto/openpgp package is unmaintained, unsafe by design, and has known security issues) → 除外の一覧で容認
  OK: 除外の一覧で容認した ID を除いて既知脆弱性なし

=== 3. フロント依存 既知脆弱性 (pnpm audit) ===
  検出した ID:
    - GHSA-337j-9hxr-rhxg [moderate] react-router → 除外の一覧で容認
    - GHSA-rj75-hqrm-r3gf [moderate] postcss-selector-parser → 除外の一覧で容認
    - GHSA-vfj7-8cjw-p6xm [high] braces → 除外の一覧で容認
    - GHSA-wrjc-x8rr-h8h6 [moderate] react-router → 除外の一覧で容認
  除外の一覧に無いもの: critical=0 high=0 moderate=0 low=0
  詳細は: (cd web && pnpm audit) / 個別調査は pnpm why <pkg>

=== 4. 除外の一覧 (scripts/vuln-exclusions.tsv) ===
  除外した: GHSA-337j-9hxr-rhxg (npm)
  除外した: GHSA-rj75-hqrm-r3gf (npm)
  除外した: GHSA-vfj7-8cjw-p6xm (npm)
  除外した: GHSA-wrjc-x8rr-h8h6 (npm)
  除外した: GO-2026-5932 (go)

=== 総合判定 ===
SAFE
```

`Security - secrets`（H-1）：

- job は緑だった。
- Job Summary の手順は、§11.4b の修正の後の式で通った。共有されたのは手順のコマンドの表示（`env` に `BETTERLEAKS_SHA256: efa40724…583c2a`）で、描画された表（件数）は貼られていない。
- 検出が 0 件であることは、走査の手順が緑であることから言える。走査の手順はパイプを挟まず、検出があれば exit 1 になる（§5.4）。
- (2) 公式 `checksums.txt` との照合と (3) 固定値との照合も、CI の上で通った。⇒ §11.1 の経路 (a) の確認もこれで済んだ。
- ⇒ **H-1 は解消した。**

### 11.4d pnpm audit の空の出力の穴を直した ・H-3 を実績で確定した

開発者の指示（2026-10-12「直してください」）で、§11.2 の 2（`pnpm audit` の出力が空だと CI でも SAFE）を直した。

空の出力になる場面を、先に手元で実測した：

- レジストリに届かないとき（`--registry http://127.0.0.1:9/` ／ `https://registry.npmjs.invalid/`）は、rc=1 で、stdout に `{"error":{"code":"ECONNREFUSED",…}}` ／ `{"error":{"code":"ENOTFOUND",…}}` が出る。
- lockfile が無いときは、stdout に `{"error":{"code":"ERR_PNPM_AUDIT_NO_LOCKFILE",…}}` が出る。
- どちらも直す前から形の確かめで捕まり、ERROR になる。直した後も同じく、EXIT=1 ・`実行エラー: pnpm audit の出力を JSON として読めません` になることを、この実物の出力を入力にして確かめた。
- ⇒ 空になるのは、pnpm が何も書かずに落ちたとき（強制終了 ・起動の失敗。stderr は捨てている）に限られる。起きる見込みは低いが、起きると黙って緑になり、`tacpendium` のリリースのゲートも素通りする。

直し方（`scripts/app-build-supplychain-check.sh`）：

- `eval_pnpm` の形の確かめを `jq -e -s 'length == 1 and (.[0] | type == "object" and (.advisories | type) == "object")'` にした。値がちょうど 1 つあることまで見る。govulncheck の側（`-s` ＋ `length > 0`）と同じ形である。
- 自己検査に `6c CI: pnpm audit の出力が空 → ERROR` を足した（9 本 → 10 本）。

陰性対照（直す前に 6c だけを足して回した。逐語の抜粋）：

```
  [FAIL] 6c CI: pnpm audit の出力が空 → ERROR: exit=0(期待 1)
  [FAIL] 6c CI: pnpm audit の出力が空 → ERROR: 出力に「pnpm audit の出力を JSON として読めません」が無い
self-test: 9 passed / 1 failed
```

直した後の `--self-test`（逐語）：

```
self-test: app-build-supplychain-check.sh
  [PASS] 1 除外に在る ID だけ → SAFE (exit=0)
  [PASS] 2 除外に無い high の npm ID → WAIT (exit=2)
  [PASS] 3 一覧に在るが出ていない ID → 並ぶ ・SAFE のまま (exit=0)
  [PASS] 4 除外に無い呼ばれている Go ID → WAIT (exit=2)
  [PASS] 5a CI: 読めない出力 → ERROR (exit=1)
  [PASS] 5b 手元: 読めない出力 → CAUTION (exit=0)
  [PASS] 6a CI: advisories が null → ERROR (exit=1)
  [PASS] 6b CI: finding に osv の ID が無い → ERROR (exit=1)
  [PASS] 6c CI: pnpm audit の出力が空 → ERROR (exit=1)
  [PASS] 7 CI: 一覧の書式の誤り → ERROR (exit=1)
self-test: 10 passed / 0 failed
EXIT=0
```

- 実物の手元の検査（`APP_CHECK_GO_VULN=1 bash scripts/app-build-supplychain-check.sh`）も SAFE（EXIT=0）のままだった。§3 の 4 件はすべて除外の一覧で容認され、§4 の 5 件はすべて「除外した」に並んだ。
- `bash -n` は通った。`shellcheck` はこの環境に無い（`command not found`）。
- スクリプトを変えたため、PR の `Security - dependency vulnerabilities` がもう一度回る。それが CI での確かめになる。
- **その run（`4f415d0`）を含め、PR の run は全部緑だった**（開発者の確認。2026-10-12）。

H-3 を実績で確定した：

- 開発者の観察（2026-10-12）：`tacpendium` の Dependabot の警告は、対象外として開いたままの 5 件からずっと変わっていない（`SECURITY.md` の「意図的に開いたままにしている警告」）。
- その間に、M45-05 で `go1.26.8` の標準ライブラリの勧告 10 件（`GO-2026-6617` ・`GO-2026-6613` ・`GO-2026-6612` 等）が出ていた。§11.3 で GitHub の reviewed の勧告に 0 件だった 3 件も、この中にある。
- ⇒ Dependabot は標準ライブラリの勧告を出さない。判定は「出さない」で、規則により週 1 を残す（`schedule` は変えない）。
- `security-vuln.yml` の冒頭の注記を、「確かめられなかった」からこの実績へ書き換えた。
- 前提：勧告が出た時期の `tacpendium` の `go.mod` が `go1.26.8` 相当だったこと（開発者に確かめを依頼した。違っていれば判定は「決まらない」へ戻るが、週 1 を残すことは変わらない）。

### 11.5 書いた後の検査

（下の表は、報告を書き終えた後に回した結果である。）

| 検査 | EXIT | 備考 |
|---|---|---|
| `check-progress-log-index.sh` | 0 | |
| `check-md-emphasis.sh`（本報告 ・設計伝達レポート） | 0 | 検出 0 行 |
| `check-md-emphasis.sh`（`progress-log.md`） | 1 | 検出は 910 行の 1 行で、`M37-06` の節にある既存の行である。HEAD の版（`git show HEAD:…`）でも同じ 910 行が出る。本追補で足した行（1976 行）は検出されない |
| `check-completion-report-md-emphasis.sh` | 0 | |
| `check-doc-refs.sh` | 0 | |
| `check-artifact-integrity.sh` | 0 | |

本表を書き足した後に、上のすべてをもう一度回し、同じ結果だった。

*以上。*
