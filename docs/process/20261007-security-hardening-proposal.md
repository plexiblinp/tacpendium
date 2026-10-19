# セキュリティ強化の提案（脆弱性の検査体制 ＋ アプリ側の防御）— 取り込みと設計卓の仕分け

| 項目 | 内容 |
|---|---|
| 種別 | 日付つきの運用調査（`docs/process/YYYYMMDD-*.md` の型） |
| 版 | 1.0.0（2026-10-07・`D-1113`） |
| 出どころ | **§S＝設計卓の仕分け**（武装中のため実装ソースは読んでいない。台帳 ・設計書 ・ボードと突き合わせた）／ **§P＝開発者が別の AI に作らせた提案の全文**（2026-10-07。リポジトリの実物を調べたうえで書かれている。**逐語で取り込んだ**） |
| 台帳 | followup §GA `security-*` の 9 行 |
| 状態 | **【2026-10-08 開発者が決めた＝`D-1114`】(1) `M53`（セキュリティ強化）にする。(2) 完全に無料で行う。非公開リポで有料になる機能は公開リポ `tacpendium` にだけ付ける。無料で付けられる対策は両方に。★本提案の調査は `tacpendium` で回したもの＝`combomgr` との差がある。** 以下は前回の記述： **課題として取り込んだ。** どの束をいつ・どのマイルストーンで行うかは開発者が決める（§S.3） |

---

## S. 設計卓の仕分け

### S.1 提案の前提と、このリポジトリの事実の突き合わせ

| # | 提案の前提 | 突き合わせ | 出典 |
|---|---|---|---|
| 1 | CodeQL ・Secret scanning は「公開リポジトリは無料」（§P 2 B1 ・B2、§6 の未確認） | **★開発のリポジトリ `combomgr` は非公開である**（公開は配布用の `tacpendium` だけで、中身は公開スナップショットとリリース）。⇒ **`combomgr` で有効にするには有料の機能（GitHub Advanced Security 系）が要る見込み。** 公開側で有効にしても、開発中のコードは見ない。**費用はハード列**（月 3,000 円以内 ・他の恩恵があるもの＝`D-1089` の基準） | `public-release-runbook.md` §1 |
| 2 | CI のジョブを足す（A1 ・A2） | 非公開リポの Actions は月の無料の分数に上限がある。**nightly の分数を見積もってから足す。** A2（リリース前のゲート）は `release.yml` が公開リポでだけ走るため、公開側の分数になる | 同上 §1 |
| 3 | govulncheck の除外は不要（§P 2 A1 は pnpm だけを論じる） | **`GO-2026-5932`（`x/crypto/openpgp`）は恒久に出続ける＝修正版が無い**。⇒ **Go 側にも ID と理由つきの除外が要る** | followup `x-crypto-openpgp-permanent-vuln-finding` |
| 4 | D1（Host の許可リスト）は「`localhost` ・`127.0.0.1` ・LAN の IP」 | **★スマホの実機確認（案 C）は Host が `*.app.github.dev` になる**（`D-1111`）。許可リストに入れなければ、外出先の手動確認が壊れる。LAN の mDNS 名も同じ。**⇒ 開発用の口を持つか、許可の形をどうするかが CHANGE の論点** | study §5 ・`DES-002` §4.4「守れないもの＝DNS rebinding」 |
| 5 | D5 データディレクトリの権限 | **既に食い違いの行が在る**＝移行してきた環境だけ 700、新規は 755 | followup `datadir-migrated-dir-perm-differs-from-fresh-install` |
| 6 | D3 ログインの試行回数 | パスワードの初回の設定の窓（`password-initial-setup-unauthenticated-window`）と同じ節を触る。**同じ CHANGE で扱える** | `D-1112` |
| 7 | A3 SQLite の版 | **データ破損の論点であり、依存の版上げを伴いうる**＝走行前の `M45-05`（依存の更新）の段 1 に入れるのが最も安い | `M45-05` §3.3 |
| 8 | `D-944` の 5 件 | `pnpm-audit-wait-frontend-deps` と `M45-05` 段 1（群 1）で扱っている。**除外リストはその結論と 1:1 にする** | `D-1108` ・`D-1109` |

### S.2 取り込んだ課題（followup §GA）

| 行 | 中身（§P の番号） | 推しの置き場 | 優先 |
|---|---|---|---|
| `security-sqlite-wal-reset-version` | A3 | **`M45-05` 段 1 に入れた**（指示書 1.2.0 §3.3-6） | **すぐ** |
| `security-vuln-scan-in-ci` | A1 ・A2 ・B3 ・C4 ＋ S.1-3 の除外 | **新しいサブ**（CI だけ。アプリは触らない） | 高 |
| `security-dns-rebinding-host-allowlist` | D1 | **新しいサブ（CHANGE ・Plan Mode 必須）** | 高 |
| `security-headers-clickjacking-csp` | D2 | D1 と同じサブ（同じミドルウェアの並び） | 中 |
| `security-login-rate-limit-and-ip-extractor` | D3 | D1 と同じ MS の別サブ（パスワードの初回の窓と一緒に） | 中 |
| `security-http-server-timeouts` | D4 | D1 と同じサブ | 低 |
| `security-datadir-permissions` | D5 | 既存行 `datadir-migrated-dir-perm-differs-from-fresh-install` と束ねる | 低 |
| `security-github-settings-codeql-secret-scanning` | B1 ・B2 | **開発者の手番**（S.1-1 の費用の確認が先） | 中 |
| `security-actions-sha-pin-and-sbom-scan` | C1 ・C2 ・C3 | 任意。新しい道具は `AGENTS.md` §6 の提案 | 低 |

**見送り**（§P 4 の表）は設計卓も同意する（公開サーバ向けの対策）。**確認のみの項目**（§P 3 の末尾）は記録に留める。

### S.3 開発者に決めてほしいこと（**2026-10-08 決定＝`D-1114`**。§S.4）

1. **新しいマイルストーン（例＝`M53` セキュリティ強化）にするか。** 推し＝**する**。中身＝(01) CI の脆弱性検査 ／ (02) Host の許可リスト ・基本のヘッダ ・タイムアウト（CHANGE）／ (03) ログインの試行回数 ・初回の設定の窓（CHANGE）。**`M45` の後 ・`M52`（分割）と並列**（触るファイルが分かれる見込み）。
2. **CodeQL ・Secret scanning の費用**——非公開の `combomgr` で使うなら有料の見込み。**推し＝まず料金を確かめ、3,000 円を超えるなら gitleaks（無料 ・CI）と gosec で代える**（新しい道具＝§6 の提案）。

### S.4 決定と、リポジトリごとの割り振り（2026-10-08・`D-1114`）

| 対策 | `combomgr`（非公開・開発） | `tacpendium`（公開・配布） | 理由 |
|---|---|---|---|
| CodeQL（default setup）・Secret scanning ＋ Push protection | **付けない**（有料の見込み） | **付ける**（開発者が設定画面で有効にする） | 公開リポは無料。**ただし `tacpendium` は公開スナップショットだけを持つ＝検出は同期の後になる** |
| 秘密情報の検出の代わり（gitleaks 等）・Go の静的解析（gosec 等） | **CI で回すかを `M53` の Plan で提案**（無料の道具。新しい道具＝`AGENTS.md` §6 の提案） | 不要（CodeQL ・Secret scanning が担う） | 非公開側の穴を無料で塞ぐ |
| CI の脆弱性検査（`app-build-supplychain-check.sh`） | **PR ＋ 週 1 程度**（非公開リポの Actions の分数を見積もって決める） | **nightly**（公開リポは分数の上限が無い）＋ リリース前のゲート | 配布物の依存の新しい CVE を毎朝知る |
| アプリ側の防御（Host の許可リスト ・ヘッダ ・試行回数 ・タイムアウト ・権限） | コードとして入る | 同期で同じものが入る | コードの変更は 1 か所 |
| Actions の SHA 固定 | 両方（ワークフローは同期される） | 同 | 無料 |

**★各サブの着手前の確認で `combomgr` の今の形を取り直す**（本提案の調査は `tacpendium` で回したもの）。

---

## P. 提案の全文（別の AI ・2026-10-07。逐語）

> 原題＝「提案：脆弱性チェック体制の強化（＋アプリ側の追加防御）」

| 項目 | 内容 |
|---|---|
| 作成日 | 2026-10-07 |
| 種別 | 提案（未承認・リポジトリ未コミット） |
| 根拠 | リポジトリの実物調査（本セッション）＋ 別 AI の DeepResearch レポート「Go（Echo）+ TypeScript（React）+ SQLite 自作アプリのセキュリティ対策調査報告」 |
| 宛先 | 開発者 → 採用分は設計卓で指示書／CHANGE 化 |

---

### 0. 結論

1. **最優先は「CVE 検査を CI の定期実行に載せる」こと。** 現状、検査スクリプト（`scripts/app-build-supplychain-check.sh`）は良くできているが **手動でしか回らず**、Go 側は環境次第で SKIP される（`D-454`）。**新しい CVE はコードを変えなくても出る**ので、PR 時だけでなく **nightly の schedule** で回すのが要点。
2. 次に **静的解析（CodeQL か gosec）と シークレット検出** を足す。どちらも GitHub 側の設定だけで始められるものがある。
3. DeepResearch レポートは「**インターネット公開サーバが攻撃を受けている**」前提で書かれており、**CDN / WAF / SIEM / TLS / DB 暗号化 等の大半は本アプリ（ローカル／LAN の単一バイナリ）には当たらない**。ただし **アプリ側で拾うべき項目が 5 つ** ある（§3）。とくに **DNS rebinding 対策（Host ヘッダ検査）** はレポートに無いが、本アプリの形にはいちばん効く。

---

### 1. 現状（調査結果の要約）

| 領域 | 現状 | 自動？ |
|---|---|---|
| Go 依存の改ざん検知 | `go mod verify`（スクリプト §1） | 手動 |
| Go 依存・標準ライブラリの CVE | `govulncheck`（スクリプト §2。v1.1.4 をセッション開始フックが導入） | 手動・**環境により SKIP** |
| フロント依存の CVE | `pnpm audit`（スクリプト §3） | 手動 |
| Dependabot | alerts のみ有効（`dependabot.yml` 無し）。5 件を open のまま見張り（`D-944`） | 自動（通知のみ） |
| CI（PR / nightly） | `go vet` / `gofmt` / build / test / Vitest / E2E。**脆弱性検査なし** | — |
| リリース | SBOM（syft）・provenance 証明・タグ署名検証。**SBOM の走査はしていない** | 自動 |
| コード静的解析（SAST） | **なし**（`go vet` のみ） | — |
| シークレット検出 | **なし** | — |
| Actions の参照 | タグ参照（`@v7` / `anchore/sbom-action@v0` 等）。SHA 固定なし | — |
| 開発環境 | リビルド前に Perplexity 用の調査プロンプト生成（`/devcontainer_rebuild_check`） | 手動 |

---

### 2. 提案（脆弱性チェック体制）

#### P0：すぐやる（小さく・効果が大きい）

##### A1. CI に `vuln-scan` ジョブを足す（PR ＋ nightly schedule）
- **中身**: 既存の `scripts/app-build-supplychain-check.sh` をそのまま呼ぶ（検査ロジックを二重化しない）。govulncheck は session-start フックと同じ **v1.1.4 固定**で入れる。
- **置き場**: `pr-checks.yml` に 1 ジョブ ＋ `nightly-crossbuild.yml` に 1 ジョブ。**本命は nightly**（依存を動かさなくても新 CVE で赤くなる＝それが知りたい情報）。
- **副次効果**: GitHub runner は `vuln.go.dev` に届くので、**`D-454` の「Go 側 SKIP」問題が CI では解消**する。
- **段階導入**: 最初の 2 週間は **報告のみ**（Job summary に判定を出し、ジョブは落とさない）→ 誤検知と除外リストが固まったら **WAIT で赤** に切り替え。
- **注意点（`D-944` との整合）**: open のまま保持している 5 件（実質 3 GHSA）で `pnpm audit` が常に赤くなる可能性がある。⇒ **除外は「黙って消す」のではなく、ID と理由を書いた除外リストで行う**（pnpm の `pnpm.auditConfig`。pnpm 9.13 で使えるキーは着手時に確認）。除外リストが `D-944` の記録と 1:1 になるようにする。
- **工数**: 2〜4h。新規依存なし（`actions/setup-go` 等は既存）。

##### A2. リリース前ゲートにする
- `release.yml` のビルド前に同スクリプトを実行し、**WAIT ならリリースを止める**。
- いまは「`/app_build_check` を回してからビルドする」運用頼みなので、回し忘れを機械で止める。
- **工数**: 1h。

##### A3. SQLite 本体の版を確認する（5 分）
- DeepResearch レポートの指摘：**SQLite 3.7.0〜3.51.2 に WAL-reset 不具合**（WAL ＋ 同一 DB への複数接続 ＋ 並行書き込み／checkpoint で破損し得る。3.51.3 で修正）。
- 本アプリは **WAL モード・`SetMaxOpenConns` 無し（複数接続）** なので**条件に当たる**。
- `modernc.org/sqlite v1.58.0` が内蔵する SQLite の版を、**アプリ自身の接続で `SELECT sqlite_version()`** して確かめる。3.51.3 未満なら modernc の版上げを検討（§6 の提案対象）。
- ※ これはセキュリティではなく**データ破損**の話だが、「脆弱性の見張り」に入れておくべき種類のもの。

#### P1：次にやる

##### B1. コードの静的解析（SAST）
| 案 | 中身 | 長所 | 短所 |
|---|---|---|---|
| **B1-a（推奨）CodeQL default setup** | GitHub の設定画面で有効化（ワークフローファイル不要） | Go と TS の両方。公開リポジトリは無料。設定だけで始まる | 結果は GitHub の Security タブ |
| B1-b gosec（単体 or golangci-lint 経由） | CI ジョブで実行 | Go 特化・ローカルでも回せる | **新ツールの導入 ⇒ AGENTS.md §6 の提案対象**。TS は見ない |

- まず B1-a。既存の動的な SQL（`internal/repository/move/edit.go:129`・`tag/repository.go:179` の `Sprintf` による SET 句）の扱いを CodeQL がどう判定するかを見る。

##### B2. シークレット検出
- **GitHub の Secret scanning ＋ Push protection を有効化**（設定のみ・公開リポジトリは無料）。
- リリース署名鍵の運用（`.github/allowed_signers`）がある以上、秘密鍵の誤コミットは最も重い事故の 1 つ。
- gitleaks を CI に足すのは任意（§6 の提案対象）。

##### B3. Go ツールチェインの追従を「CVE 起点」にする
- govulncheck は **標準ライブラリの CVE も Go の版から判定する**。A1 の nightly で stdlib の CVE が出たら、それを `docs/process/dependency-pin-ops.md` §3.2（ツールチェインを上げる契機）の **契機の 1 つとして明記**する。
- 現在 `toolchain go1.26.8` を固定しているので、**固定が CVE 修正の取り込みを止めていないか**を機械で知れるようになる。

#### P2：余裕があれば

| # | 内容 | 備考 |
|---|---|---|
| C1 | **Actions を SHA 固定**（`uses: actions/checkout@<sha> # v7`） | タグの付け替えによるサプライチェーン攻撃への対策。`release.yml` は `contents: write` を持つので優先度はここから |
| C2 | ワークフローの静的検査（zizmor 等） | 新ツール ⇒ §6 の提案対象 |
| C3 | **リリース SBOM の走査**（grype / osv-scanner で `tacpendium.spdx.json` を検査） | 同梱物ベースの検査になり、lockfile ベースの A1 と補完関係。新ツール ⇒ §6 |
| C4 | 除外リストの棚卸しを契機化 | `D-944` の見張り 5 件を、React Router 7 / Vitest 4 のメジャー更新時に再評価、と台帳に書く |

---

### 3. DeepResearch レポートから拾う「アプリ側」の項目

レポートの多くは公開サーバ向けだが、以下は本アプリにも当たる。

| # | 項目 | 現状（実物） | 提案 | 優先 | 進め方 |
|---|---|---|---|---|---|
| D1 | **DNS rebinding 対策**（※レポートには無い。本アプリ固有） | DES-002 §4.4 が「守れないもの」と明記。`CrossOriginProtection` は Origin と Host の一致で判定するため、rebinding では両者が揃って素通りする。**パスワード OFF（既定）だと、悪意あるサイトがローカルの API を読み書きできる余地がある** | **Host ヘッダの許可リスト検査**（`localhost` / `127.0.0.1` / 起動時に確定した LAN IP。CORS の許可 Origin と同じ起動時確定方式） | **P1（実害の筋がいちばん現実的）** | 設計変更 ⇒ **CHANGE 通知書**。LAN で mDNS 名やポート転送で開く使い方を壊さないかが論点（開発者判断） |
| D2 | **クリックジャッキング対策＋基本ヘッダ** | セキュリティ系ヘッダなし。パスワード OFF では Cookie が要らないので、他サイトが iframe で本アプリを埋め込める | `X-Content-Type-Options: nosniff` ／ `X-Frame-Options: DENY`（または CSP `frame-ancestors 'none'`）。CSP 本体は **Report-Only から**（レポートの推奨どおり） | P1 | 新規依存なし（Echo の `middleware.Secure` か手書き）。CSP は CHANGE |
| D3 | **ログインの試行回数制限** | なし。LAN モード＋パスワード ON のとき総当たりを止めない | 失敗回数でログイン応答を遅延／一時拒否（メモリ内カウンタ。依存なし）。**キーに IP を使うなら `e.IPExtractor = echo.ExtractIPDirect()` を併せて設定**（Echo v4 の `RealIP()` は `X-Forwarded-For` を信用するため。いまはアクセスログの `remote_ip` が詐称可能） | P1 | パスワード機能の挙動変更 ⇒ CHANGE。ロックアウトで本人が詰む設計にしないこと（`M22-08` の「詰み」の教訓と同じ論点） |
| D4 | **HTTP サーバのタイムアウト** | `srv.Start(bindAddr)` で起動しており `ReadHeaderTimeout` 等が未設定（Slowloris 型でソケットを握られ得る。LAN モードのみ実害） | `e.Server.ReadHeaderTimeout = 5s` 程度。**`WriteTimeout` は CSV 書き出しや長い処理を切らない値に** | P2 | 小。リソース監査（`/audit_resource_delta`）と併せて |
| D5 | **データディレクトリの権限** | DB ディレクトリ `0o755`、通知ファイル等 `0o644` | 共有 PC で他のローカル利用者から DB を読まれないよう `0o700` / `0o600` へ | P2 | Windows では効かない（ACL）。既存データの移行時の権限も論点 |

**その他（確認のみ・対応不要）**
- `dangerouslySetInnerHTML` / `eval`：本番コードに無し ✅
- Vite の source map：設定なし＝既定 `false` ✅
- SQL：値はプレースホルダ。動的 SET 句 2 箇所は列名が固定候補由来かを B1 の結果と併せて目視確認
- `Recover` ミドルウェア：無いが net/http がリクエスト単位で panic を回収するためプロセスは落ちない（P2 以下）

---

### 4. 見送る項目（レポートにあるが本アプリには当たらない）

| レポートの項目 | 見送る理由 |
|---|---|
| CDN / WAF / DDoS 対策サービス / オリジン秘匿 | インターネットに公開するサーバではない（local は `127.0.0.1`、lan は家庭内 LAN） |
| 集中ログ・SIEM・Fail2ban・検知ルール・Playbook | 単一 PC で動くデスクトップ型アプリ。運用者＝利用者 |
| TLS / HSTS / Cookie の `Secure` | LAN を平文 HTTP で使う設計（DES-002 §3）。付けると Cookie が保存されない |
| Echo の CSRF トークン方式 | `SameSite=Strict` ＋ `CrossOriginProtection` で代替済み（DES-002 §4.4） |
| SQLite の暗号化（SEE / SQLCipher） | 利用者自身の PC のデータ。脅威に見合わない |
| PostgreSQL への移行・HA | 単一利用者のローカルアプリ |
| リバースプロキシの信頼設定 | プロキシを置かない。ただし D3 の `IPExtractor` だけは設定する |

---

### 5. 進め方の案

| 束 | 中身 | 性質 | 承認が要るもの |
|---|---|---|---|
| **束 1（CI）** | A1・A2・B3 | CI とスクリプト呼び出しだけ。アプリのコードは触らない | govulncheck を CI で使う＝ツール追加として **§6 の提案に当たるかの判断** ／ pnpm audit の除外リスト（`D-944` との対応） |
| **束 2（GitHub 設定）** | B1-a・B2 | 開発者が GitHub の設定画面で有効化するだけ | 開発者の操作 |
| **束 3（確認）** | A3 | 5 分の確認。結果次第で modernc の版上げ | 版上げなら §6 |
| **束 4（アプリ）** | D1〜D3（＋D4・D5） | アプリの挙動変更 | **CHANGE 通知書**（D1・D2 の CSP・D3）。D1 は DES-002 §4.4 の改訂を伴うので **Plan Mode** |
| **束 5（任意）** | C1〜C4 | ハードニング | 新ツール分は §6 |

**推奨順**: 束 3（5 分）→ 束 1 → 束 2 → 束 4（D1 → D2 → D3）→ 束 5。

**完了の目安**: 「新しい CVE が出たら、誰も手を動かさなくても翌朝までに nightly が赤くなり、どの依存の・どの CVE かが Job summary に出る」状態。

---

### 6. 未確認・前提

- pnpm 9.13 で `pnpm.auditConfig` の GHSA 単位の除外が使えるか（A1）
- `modernc.org/sqlite v1.58.0` が内蔵する SQLite の版（A3）
- リポジトリが公開状態か（CodeQL・Secret scanning が無料で使える条件。`public-release` 関連資料からは公開済みと推測）
- LAN 利用で mDNS 名・ポート転送の Host を使っている利用者がいるか（D1 の許可リストの設計に影響）

---

*以上。配置 `docs/process/20261007-security-hardening-proposal.md`。§P は逐語。*
