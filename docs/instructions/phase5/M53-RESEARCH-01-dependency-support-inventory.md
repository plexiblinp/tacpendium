# 指示書 M53-RESEARCH-01: 依存ライブラリのサポート期限の棚卸し（Echo v4 の EOL を起点に）

| 項目 | 内容 |
|------|------|
| 文書ID | M53-RESEARCH-01 |
| バージョン | 1.0.0 |
| 種別 | 調査指示書（read-only。実装・マイグレ作成/編集・コード変更・seed 変更・ファイル移動を一切行わない） |
| 対象 | 製造担当 Claude Code |
| モデル | 高精度実装（実コードの実測と、一次情報での期限の確かめ。実モデルはセッション起動時に開発者が選ぶ＝`docs/process/model-upgrade-ops.md` §0） |
| レビュー | 不要（read-only。実装物が無いため機械レビュー対象なし） |
| 並列性 | **走行中の作業と並列可**（read-only。依存を変えないため、依存の凍結〔`D-1193`〕の間でも回せる） |
| 作成者・作成日 | 設計担当 Claude（設計卓・フェーズ5 の 6 代目）/ 2026-10-22 |
| 前提 | 開発者の調査依頼（2026-10-22・`D-1195`）。サブ番号は開発者の承認（`D-1196`）。上位＝`docs/instructions/M53-overview.md` |
| 主参照 | followup `echo-v4-eol-and-dependency-support-inventory` ・`x-crypto-openpgp-permanent-vuln-finding` ・`react-router-v7-major-bump` ・`no-check-for-version-string-sync` ・`devcontainer-arg-override-undetected`（`docs/handover/followup-backlog.md` を grep で読む。編集しない）／ `docs/process/rules-dependency-policy.md` |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.0.0 | 2026-10-22 | 初版（`D-1196`）。開発者の調査依頼（2026-10-22）を指示書の型へ移した |

---

## 0. この指示書の特殊性

### 0.1 製造担当として起動し、調査だけを行って閉じる

§4 の事実を列挙し、§5 の様式でレポートを作って閉じる。**移行をいつ ・どう行うかは、設計卓が本調査の結果から案を作り、開発者が決める。**

### 0.2 read-only 厳守

- **許可**＝view ・grep ・履歴の参照 ・find ・ls ・テストの実行（読むだけの目的）・**一次情報の取得**（公式のリリースノート ・サポートの方針 ・リポジトリ。Web）。
- **書き込みの例外は 2 つ**＝(1) §5 の調査レポート（`docs/progress/M53-RESEARCH-01-report.md`）／ (2) **`docs/progress/progress-log.md` への索引行の追記**（`AGENTS.md` §8）。
- **禁止**＝コード ・`go.mod` ・`go.sum` ・`web/package.json` ・lockfile ・`.claude/` ・CI ・`docs/design/` ・`followup-backlog.md` の変更 ／ 依存の追加 ・更新（**凍結中**＝`D-1193`）／ 採番 ／ **followup への登録**（登録案を出すだけ。登録は設計卓）。

### 0.3 判断 ・提案を含めない（judgement-free）

事実を列挙する。**ただし §5 の「緊急度」と「登録案」は依頼の成果物なので書く**（緊急度は §4 の基準で機械的に付ける）。移行の手順 ・時期の推奨は書かない。**想定外の発見 ・明らかな矛盾の事実は記録する。**

---

## 1. 背景と目的

### 1.1 背景

- **Echo v4 のサポートが 2026-12-31 で終わる**（開発者が点検で気づいた）。**開発者が Web で確かめた事実**＝Echo v5.0.0 は 2026-01-18 に公開 ・v4 はセキュリティ修正とバグ修正だけで 2026-12-31 まで ・v5 は Go 1.25 以上（本アプリは `go.mod` で `go 1.26.4`）。出典＝`https://github.com/labstack/echo/releases/tag/v5.0.0` ・`https://github.com/labstack/echo/blob/v5.0.0/API_CHANGES_V5.md`。**★設計卓は確かめていない。⇒ 一次情報で裏を取り直す。**
- 開発者の見立て＝EOL の後すぐに危険にはならない（LAN 前提で公開面が小さい）が、放置するほど不利になるので、フェーズ5 のうちに計画的に移行する想定。**★この見立てと調査の結果が食い違えば、結果を優先してレポートに明記する。**

### 1.2 目的

**(1) Echo v4 → v5 の影響範囲を実コードで実測し、(2) Echo 以外の依存 ・ツールチェインの「期限切れ ／ 期限が近い ／ メンテが止まっている」を洗い出し、followup への登録案を作る。**

### 1.3 この調査でやらないこと

- 移行 ・版の更新 ・依存の追加（凍結中）。
- 移行の手順 ・時期の推奨。

---

## 2. 成果物

### 2.1 作成するファイル

- `docs/progress/M53-RESEARCH-01-report.md`（§5 の様式）

### 2.2 変更しないもの

§0.2 の禁止のとおり。

---

## 3. 前提条件

> 文書ID ⇄ 実パスの正は `docs/handover/docs-map.md`（自動生成）。

### 3.1 必読ドキュメント

| 文書 | 節 | なぜ |
|---|---|---|
| `docs/instructions/M53-overview.md` | 全体 | 上位 |
| `docs/process/rules-dependency-policy.md` | 全体 | 依存の規則（2 年の規則 ・推移依存の扱い） |
| `docs/design/02-architecture.md` | §3（起動 ・ポート）・§4.4（入口の防御）・§10 | Echo に依る契約 |
| `AGENTS.md` | §2 ・§6 | 技術スタック ・依存の規則 |

---

## 4. 調査項目

### 調査 1：Echo v4 → v5 の影響範囲（実コードを grep で実測。推定で書かない）

- **1-1**＝`echo.Context` を使う箇所の数（**本番のコード ／ テストのコードを分けて数える**）。
- **1-2**＝v5 で削除 ・変更された API の使用箇所（ファイル ・行 ・件数）：
  - `e.Listener` ・`e.Start` ・`e.Shutdown` ・`e.Server`（**`main.go` のポートの競合の退避＝`netutil.ListenAvailable()` との関係を必ず書く**）
  - `middleware.Logger` ・`LoggerWithConfig`（v5 で削除）
  - `HTTPErrorHandler` の独自の実装（v5 で引数の順が逆）
  - `echo.NewHTTPError` ・`HTTPError.Message`（v5 で string だけ）
  - `c.Response()` の戻り値に依る箇所（`.Committed` ・`.Status` 等）
  - `CORS` ・`RequestID` などミドルウェアの設定の書き方（`M53-02` の Host の許可リスト ・ヘッダ ・`CrossOriginProtection` の組み立てを含む）
  - `Static` ・`StaticFS` ・埋め込んだ画面の配信と SPA のフォールバック
  - `c.ParamNames` ・`c.ParamValues` ・`FormParam*` ・独自の Binder
- **1-3**＝Echo の周辺のモジュール（`echo-jwt` ・`echo-contrib` 等）を使っているか。
- **1-4**＝移行の後に「コンパイルは通るが振る舞いが変わりうる箇所」の一覧（エラーの応答の形 ・CORS ・ログの出力 ・静的配信 ・ミドルウェアの順）。**API_CHANGES_V5 の項目と、1-2 の箇所を対で書く。**
- **1-5**＝1-4 の振る舞いの差を捕まえる既存のテスト。**★ハンドラの単体テストは移行で一緒に書き換わるため、安全網として弱い。** ⇒ **Echo に依らない E2E（Playwright）と API の外形のテスト**で、1-4 がどこまで覆えているかを書く（覆えていない項目を明記）。
- **1-6**＝依存の経路の変化＝followup `x-crypto-openpgp-permanent-vuln-finding` の「`x/crypto` は `echo/v4` → `acme` の経由」が v5 でどうなるか（`go mod graph` の今の経路と、v5 の `go.mod` の一次情報）。**判定できなければ「未判定」と書く。**
- **1-7**＝§1.1 の事実（v5 の公開日 ・v4 の期限 ・Go の要求）を一次情報で確かめた結果（URL と、確かめた文言の引用）。

### 調査 2：Echo 以外の同種のリスク

**対象**＝`go.mod` の直接依存 ・`web/package.json` の直接依存 ・ツールチェイン（Go ／ Node ／ pnpm）。各項目について**一次情報**（公式のリリースノート ・サポートの方針 ・リポジトリ）で次を確かめる：

- 使っている版と最新の版（メジャーの差の有無）
- 使っているメジャーの版のサポートの期限、または EOL か
- メンテの状況（最後のリリースの日 ・アーカイブ化 ・非推奨の表明）

**少なくとも次は必ず見る**（★各項目に既知の結論を置いていない。予断なく調べる）：

- Go＝`modernc.org/sqlite` ・`golang-migrate/migrate/v4` ・`gopkg.in/natefinch/lumberjack.v2` ・`BurntSushi/toml` ・そのほかの直接依存
- フロント＝React 18 ・react-router（**★followup `react-router-v7-major-bump` が既にある。重複して登録せず、参照で済ませる**）・Vite ・Tailwind CSS ・TanStack Query ・i18next ・zod ・Playwright ・Vitest
- ツールチェイン＝Go 1.26 系のサポートの期間 ・Node（**版を書いている箇所の件＝`no-check-for-version-string-sync` ・`devcontainer-arg-override-undetected` と関係づける**）・pnpm

**★期限が公表されていないものは「公表なし」と書き、推測で日付を埋めない。** 一次情報を取得できなければ「確認不能」と書き、取得できなかった URL を残す。

**★緊急の作業（Go 1.26.10 ・Node の修正版へ）が並列で走っている**（`docs/handover/session-prompts/20261021-emudhra-go-1-26-10.md` ・`20261022-emudhra-node-update.md`）。**使っている版は、調査の基準 commit の値を書き、その commit を明記する。**

**緊急度**（3 段。機械的に付ける）：

| 段 | 基準 |
|---|---|
| **高** | 期限切れ、または 6 か月以内（2026-10-22 から数える） |
| **中** | 1 年以内、またはメンテの停滞 |
| **低** | それ以外 |

---

## 5. 報告様式（`M53-RESEARCH-01-report.md`）

```
## 0. 要旨（5 行以内。Echo の影響の件数 ・テストの覆い ・緊急度「高」「中」の件数）
## 1. 調べ方（基準 commit ・使ったコマンドの逐語 ・一次情報の取得の方法）
## 2. 調査 1：Echo v4 → v5（1-1〜1-7）
## 3. 調査 2：一覧表（列＝名前 ／ 使用中の版 ／ 最新版 ／ 期限 ・状態 ／ 出典 URL ／ 緊急度）
## 4. followup への登録案
   - Echo v5 の移行＝スラッグ案 ・内容 ・割付案（フェーズ5 ／ 改善レーン）・着手の目安
   - 調査 2 で緊急度「中」以上＝1 件 1 行で同じ形
   - 既存の行と重なるもの＝新規にせず「既存の行への追記案」（行のスラッグを名指し）
## 5. 開発者の見立て（§1.1）と結果の突き合わせ（食い違いは明記する。無ければ「無い」と書く）
## 6. 想定外の発見 ・矛盾の事実
## 7. 要決定事項（開発者 ・設計卓が決めることを番号付きで。推奨は書かない）
```

- 本レポートを `bash scripts/check-md-emphasis.sh docs/progress/M53-RESEARCH-01-report.md` へ渡す（`D-761`）。
- `docs/progress/progress-log.md` へ索引行を追記する。
- **設計伝達レポートは要らない**（read-only の調査。レポートそのものを設計卓が読む）。

---

## 6. 判断に迷ったら

- **read-only で確かめられない**＝「確認不能」とし、確かめるのに何が要るかを書く。
- **推測で埋めない。** 推測を書くときは「推測：」と明示する。
- **数は母集団と一緒に書く**（「何件のうち何件」・どのディレクトリを走査したか）。
- **依存の追加 ・更新が要る確かめ方**（v5 を入れて試す等）は**しない**（凍結中・read-only）。代わりに一次情報の文面で確かめる。

---

*以上、M53-RESEARCH-01 調査指示書 v1.0.0。配置 `docs/instructions/M53-RESEARCH-01-dependency-support-inventory.md`。Echo v4 の EOL を起点に、依存のサポート期限を棚卸しし、followup への登録案を作る。*
