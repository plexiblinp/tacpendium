# 指示書 M53-07: 凍結の解除の後の依存の更新（vite 6.4.5 ・zod の勧告 ・除外の一覧の整理 ・公開リポの Dependabot の棚卸し）

| 項目 | 内容 |
|------|------|
| 文書ID | M53-07 |
| バージョン | 1.1.0 |
| 推奨モデル | 標準実装（依存のパッチの上げと除外の一覧の整理。勧告の一次情報を読んで判断する。実モデルはセッション起動時に開発者が選ぶ＝`docs/process/model-upgrade-ops.md` §0） |
| Plan Mode | **必須**（§3.3 の実査結果と §9.4 の 1 点を示し、開発者の承認を得てから実装に入る。**★§9.3 の撤退条件に当たったら、Plan の段で止めて報告する**） |
| 型 | 通常（依存の更新 ・除外の一覧）。**スキーマ変更なし ・マイグレなし ・アプリのコードの変更なし（撤退して開発者が選んだときを除く）。** **依存の更新**＝vite ・zod（同じメジャーの中。**開発者の承認＝`D-1218`**）。新規依存なし |
| CHANGE | **見込みなし**（`DES-001` に vite ・zod のパッチの版は書かれていない。書かれていたら設計卓が受理の手番で判断する） |
| 機械レビュー | 必須。チェックリスト＝`docs/instructions/reviews/M53-07-review-checklist.md` |
| 参照してよい先行資料 | 設計伝達レポート `docs/handover/design-reports/20261025-m53-05-design-exceptions.md`（§1-2 依存の監査 ・§4-2 zod）／ 完了報告 `docs/progress/M53-05-completion-report.md` §5.8（`pnpm audit` の表） |
| 並列性 | **`M51-01` と並列で可**（`M51-01` は `web/src`、本サブは `web/package.json` ・lockfile ・`scripts/vuln-exclusions.tsv`）。**`M53-06` とも並列で可**（`go.mod` だけを触る）。 |
| 依存 | **`M53-05` のマージ**（pnpm 10.34.8。凍結〔`D-1193`〕の Node の側の解除＝`D-1217`） |
| 想定所要時間 | 180〜300 分 |
| 作成者・作成日 | 設計担当 Claude（設計卓・フェーズ5 の 6 代目）/ 2026-10-25 |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.1.0 | 2026-10-31 | **範囲を広げた**（`D-1225`。開発者の承認）＝§1.2-5 `GO-2026-5932` の除外の行を外す（`M53-06` で x/crypto が外れた）／ §1.2-6 公開リポ `tacpendium` の Dependabot alerts 9 件の棚卸しの表 ／ §1.2-7 `D-944` の基準の件数を新しくする材料 |
| 1.0.0 | 2026-10-25 | 初版（`D-1218`）。開発者の承認＝サブ番号 `M53-07` ・同じメジャーの中で上げる |

---

## 1. 背景と目的

### 1.1 背景

- **依存の凍結（`D-1193`）は、`M53-05` のマージで Node の側も解けた**（`D-1217`）。凍結の間に、容認で受けていた勧告が 2 つある。
- **vite の GHSA-587h-7wmj-h5pm**（High。launch-editor・開発サーバの問題で配布物に入らない）。`scripts/vuln-exclusions.tsv` で**期限 2026-11-30 つきで容認**している（followup `vite-6-4-3-launch-editor-advisory`）。直し方＝vite を 6.4.4 ／ 6.4.5 へ（今の範囲 `^6.4.3` の中＝lockfile だけが変わる見込み）。
- **zod の GHSA-mrhx-c7xc-m3w5**（High）。`M53-05` の PR の CI で `security-vuln` が赤（WAIT・exit 2）になった（`M53-05` が起こしたものではない。lockfile は不変）。**`M53-05` の製造が期限 2026-11-30 つきの容認の行を足してマージした**（`D-1218`）。今の zod は 3.25.76（3 系の最後のリリース＝`M53-RESEARCH-01`）。⇒ **3 系に修正版が無いかもしれない**（§3.3-3・§9.3）。

### 1.2 目的（本サブで作るもの）

| # | 作るもの |
|---|---|
| 1 | **vite を GHSA-587h-7wmj-h5pm の修正版（6.4.4 以上 ・6 系の中）へ上げ、`scripts/vuln-exclusions.tsv` の同じ ID の行を外す** |
| 2 | **zod の GHSA-mrhx-c7xc-m3w5 を塞ぐ**＝3 系の中に修正版が在れば上げて、除外の行を外す。**無ければ §9.3 の撤退条件 1**（Plan で止めて報告） |
| 3 | **`pnpm audit` の全数を、上げる前と後で表にする**（増えた ・消えた ID。除外の一覧の「一覧に在るが出ていない」も） |
| 4 | **CI の `security-vuln` が緑になること**（開発者が PR で確かめる） |
| 5 | **【1.1.0】`scripts/vuln-exclusions.tsv` の `GO-2026-5932` の行を外す**（`M53-06` で Echo v5 へ移り x/crypto が依存グラフから外れ、govulncheck の finding 0 ＝検査の出力の「一覧に在るが出ていない」に並ぶ。followup `vuln-exclusion-go-2026-5932-removable`）。**govulncheck は `vuln.go.dev` へ届かない環境では回らない**＝届かなければ、外した後の判定は PR の CI（`security-vuln`）で確かめる |
| 6 | **【1.1.0】公開リポ `tacpendium` の Dependabot alerts の棚卸しの表**（§4.4。開発者が 2026-10-31 に挙げた 9 件）。**dismiss ・reopen などの GitHub の操作はしない**（表を見て開発者が行う） |
| 7 | **【1.1.0】followup `dependabot-alerts-kept-open-as-watch`（`D-944`）の基準の件数を新しくする材料**（今の基準＝5 件 ／ 実質 3 GHSA・2026-09-21。§4.4 の表から「開けておく」の件数と ID） |

### 1.3 このサブで作らないもの（スコープ外）

- **メジャーの上げ**（zod 4 ＝followup `zod-3-to-4` ・vite 7 ・React 19 ほか）。
- **除外の一覧の期限の列**（followup `vuln-exclusions-no-expiry-column`＝改善レーン）。
- **ほかの依存の更新**（`pnpm update` を全体へ打たない。上げるのは vite と zod と、その解決に要る間接の依存だけ）。
- **アプリのコードの変更。**
- **【1.1.0】公開リポ `tacpendium` への push ・GitHub の警告の操作**（棚卸しは表だけ。公開リポへの反映は次のリリースの同期＝`public-release-runbook`）。
- **【1.1.0】code scanning の `web/e2e/support/fake-github.mjs` の警告**（E2E の偽の取得先。開発者が「Used in tests」で dismiss する＝`D-1225`）。

---

## 2. 成果物

### 2.1 作成・変更するファイル（見込み）

| 面 | 見込み |
|---|---|
| `web/package.json` | vite ・zod の範囲（範囲の中で上がるなら変えない） |
| `web/pnpm-lock.yaml` | vite ・zod と、その間接の依存 |
| `scripts/vuln-exclusions.tsv` | GHSA-587h-7wmj-h5pm ・GHSA-mrhx-c7xc-m3w5 の行を外す（§1.2-2 で塞げないときは残す）・**`GO-2026-5932` の行を外す**（1.1.0） |

### 2.2 変更しないもの（原則）

`migrations/` ／ `internal/` ・`web/src/` ・`cmd/`（アプリのコード）／ `go.mod` ・`go.sum` ／ `docs/design/` ／ `docs/handover/`（**★`followup-backlog.md` は 1 文字も編集しない**＝`D-838`）／ `.devcontainer/` ・CI の定義。

### 2.3 例外条項

- なし。

---

## 3. 前提条件

> 文書ID ⇄ 実パスの正は `docs/handover/docs-map.md`（自動生成）。

### 3.1 必読ドキュメント

| 文書 | 節 | なぜ |
|---|---|---|
| `AGENTS.md` | §6（依存の更新は開発者の承認＝`D-1218` で得た）・§11 | 規約 |
| `docs/process/rules-dependency-policy.md` | 全体（とくに「容認している既知の勧告」） | 依存の規則 ・除外の一覧の読み方 |
| `docs/process/rules-commands-and-env.md` | pnpm の節 | **pnpm 10.34.8。依存の操作は `web/` の中で打つ**（クラウドの `web/` の外は備え付けの古い pnpm＝`D-1217`） |

- **`docs-map.md` は再生成しない**（設計卓が行う＝`D-979`）。

### 3.2 参照不要

**本書と §3.1 の文書 ・ヘッダの先行資料以外の指示書 ・チェックリストを参照しないこと**（**D-217**）。

### 3.3 着手前の確認（Plan Mode 必須）

1. **`M53-05` が main に入っていること**（`web/package.json` の `packageManager` が `pnpm@10.34.8`）。`web/` の中で `pnpm --version` が 10.34.8 であること。
2. **2 つの勧告の一次情報**（GitHub の勧告のページ）＝影響する版 ・修正の版 ・何が起きるか。
3. **zod の 3 系に GHSA-mrhx-c7xc-m3w5 の修正版が在るか。** 無ければ、**本アプリの zod の使い方が勧告の条件に当たるか**（どの API ・どの入力。`web/src` の中の使い方を数える）を事実として集める（§9.4-1 の材料）。
4. **vite の修正版が今の範囲（`web/package.json`）の中か**、範囲を変える要があるか。
5. **段 (ii) の基準値**と、**`pnpm audit` の今の全数**（`--json` の ID の一覧）。
6. **【1.1.0】§4.4 の 9 件の勧告の一次情報**（GitHub の勧告のページ＝パッケージ ・影響する版 ・修正の版 ・深刻度）。

---

## 4. 詳細仕様

### 4.1 上げ方

- `web/` の中で、vite ・zod だけを上げる（例＝`pnpm update vite@<版> zod@<版>`。**全体への `pnpm update` は打たない**）。
- lockfile の差分は vite ・zod とその間接の依存だけであること。**それ以外が動いたら理由を書く**（§9.3 の撤退条件 2）。

### 4.2 除外の一覧

- 塞いだ勧告の行を `scripts/vuln-exclusions.tsv` から外す。外した後、`bash scripts/app-build-supplychain-check.sh` の出力で、その ID が「除外した」にも「一覧に在るが出ていない」にも出ないことを示す。
- **塞げなかった勧告の行は残し**、理由 ・見直す契機の列を §9.4-1 の決定で書き直す。

### 4.3 破壊確認

- 外した行の 1 つを一時的に戻すと、検査の出力の「一覧に在るが出ていない」にその ID が出ることを示す。**必ず戻し、戻した後の `git status --short` を貼る。**


### 4.4 公開リポの Dependabot alerts の棚卸し（**1.1.0**）

**対象の 9 件**（開発者が 2026-10-31 に公開リポの画面から挙げた ID）＝`GHSA-qxg6-89mg-rqv8` ・`GHSA-wrjc-x8rr-h8h6` ・`GHSA-xp26-3454-mjgp` ・`GHSA-337j-9hxr-rhxg` ・`GHSA-9969-6676-49h5` ・`GHSA-f48p-c9v4-h7xv` ・`GHSA-h7wr-284f-5qvc` ・`GHSA-vfj7-8cjw-p6xm` ・`GHSA-cxf3-9h37-7rr8`。

**設計卓の記録との突き合わせ**（製造は一次情報で確かめ直す）：

| ID | 記録 |
|---|---|
| `GHSA-wrjc-x8rr-h8h6` ・`GHSA-337j-9hxr-rhxg` | react-router 6。**見張りとして開けている**（`D-944`。除外の一覧にも在る） |
| `GHSA-vfj7-8cjw-p6xm` | braces。除外の一覧で容認（`pnpm audit` 側） |
| `GHSA-qxg6-89mg-rqv8` ・`GHSA-xp26-3454-mjgp` | @vitest/mocker（moderate。`M53-06` 設計伝達レポート §4-8） |
| `GHSA-9969-6676-49h5` ・`GHSA-f48p-c9v4-h7xv` ・`GHSA-h7wr-284f-5qvc` ・`GHSA-cxf3-9h37-7rr8` | **記録に無い**（パッケージを調べる） |

**作る表**（1 行 1 ID）＝パッケージ ・生態系（npm ／ Go）・依存の経路（直接 ／ 間接 ・開発だけか配布物に入るか）・深刻度 ・影響する版 ・修正の版 ・**公開リポの lockfile（v0.3.0 の同期の時点）の版** ・**combomgr の main の版** ・**本サブの上げの後の版** ・**推す扱い**（(i) 次のリリースで直る〔本サブか main で塞がる〕／ (ii) 理由をつけて開けておく〔`D-944` の形〕／ (iii) dismiss とその理由〔GitHub の選択肢＝Fix started ・No bandwidth ・Tolerable risk ・Inaccurate ・Not used〕）。

- **公開リポの警告は、公開側の lockfile（リリースのときの写し）を見ている。** 本サブで塞いでも、公開リポに届くのは次のリリースの同期である。⇒ 表の (i) はその旨を書く。
- **本サブの範囲の外の上げが要るもの**（メジャー ・ほかのパッケージ）は上げず、followup の原稿（設計伝達レポート §4）にする。
- **(ii) ・(iii) の理由は、勧告の一次情報と本アプリの使い方の事実から書く**（§9.1）。

---

## 5. テスト要件

| 対象 | テスト |
|---|---|
| 全数 | **段 (ii)**（Go の全数 ・debug タグ ・Vitest ・E2E） |
| 依存 | `pnpm install --frozen-lockfile` ・`pnpm run build` ・`pnpm audit`（前と後）・`bash scripts/app-build-supplychain-check.sh` |
| CI | PR の CI で `security-vuln` と `pr-checks` が緑（開発者が PR を作って確かめる＝§7.1-4） |

---

## 6. レビュー観点（別ファイル参照）

機械レビューは `docs/instructions/reviews/M53-07-review-checklist.md` に従う。

---

## 7. 完了条件（Definition of Done）

### 7.1 機能要件

1. **§1.2-1〜4**（§1.2-2 が撤退のときは、§9.4-1 の決定どおり）。
2. **アプリのコード ・`go.mod` ・`.devcontainer/` ・CI の定義を変えていない。**
3. **§4.3 の破壊確認がある。**
4. **開発者の確認**（PR の CI の `security-vuln` ・`pr-checks`）を完了報告に記録する。

### 7.2 自己テスト結果（製造担当の責任範囲）

**段 (ii)**。**★テストの成否はコマンド自身の出力で判定し、出力を逐語で貼る**（`E-125`）。**貼って実行するコマンドは表ではなくコードブロックへ**（`E-126`）。**`go test` は `-count=1` を付ける。** **vitest の 1 回の実行は `pnpm test --run`（または `make test-web`）**（pnpm 10 では `pnpm test -- --run` が watch に入る＝`D-1217`）。

### 7.3 品質チェック

- `bash scripts/check-artifact-integrity.sh` を最初に、`check-*.sh` の全数。

### 7.4 ドキュメント

- **`docs/progress/progress-log.md` への追記**（`AGENTS.md` §8）。
- **本サブで `docs/progress/` へ新規に作った報告書を `bash scripts/check-md-emphasis.sh <path>...` へ渡す**（`D-761`）。
- **設計伝達レポート**（`/design_handover_report`）を作る。**★§1 に＝上げた版 ・`pnpm audit` の前と後の表 ・除外の一覧の差 ・§4.4 の棚卸しの表。§4 に＝followup を閉じる候補（`vite-6-4-3-launch-editor-advisory` ・`vuln-exclusion-go-2026-5932-removable` ほか）・`D-944` の新しい基準の件数 ・範囲の外の上げの原稿。**
- **`docs-map.md` は再生成しない**（設計卓が行う＝`D-979`）。

### 7.5 完了報告

`docs/progress/M53-07-completion-report.md`。

---

## 8. 参照ドキュメント

| 文書（実パス） | 節 | 用途 |
|------|-----|------|
| `AGENTS.md` | §6 ・§11 | 規約 |
| `docs/process/rules-dependency-policy.md` | 全体 | 依存 ・除外の一覧 |
| `docs/process/rules-commands-and-env.md` | pnpm | 運用 |

---

## 9. 注意事項・判断に迷ったら

### 9.1 推測で進めてはいけない事項

- **メジャーを上げること**（zod 4 ・vite 7 ほか）。
- **vite ・zod 以外の依存を上げること**（間接の依存が解決で動く分を除く。動いたら理由を書く）。
- **勧告の影響の判断を一次情報なしで書くこと**（除外の行の理由は、勧告のページと `web/src` の使い方の事実から書く）。

### 9.2 推測で進めてよい事項（その旨を明示）

- **注記の文言 ・表の体裁。** **★「推測」と書く。**

### 9.3 不明事項発見時の対応 ・撤退条件

**原則は「進めて報告する」**（`roles-and-routing` 共通原則 1）。**★ただし §9.4 は開発者が決める**（Plan の承認で）。

**★撤退条件**（Plan の段で当たったら、実装に入らずに報告して止める）：

1. **zod の 3 系に GHSA-mrhx-c7xc-m3w5 の修正版が無い。** ⇒ vite だけを上げる案と、§9.4-1 の選択肢を Plan に並べる。
2. **vite ・zod を上げると、lockfile でそれ以外の直接の依存が動く ／ ビルド ・テストが壊れる。** ⇒ 動く理由と案を Plan に並べ、開発者が選ぶ。

### 9.4 ★Plan で開発者に示し、決めてもらう点

1. **zod の勧告を 3 系の中で塞げないとき**——(a) 容認を続ける（§3.3-3 の使い方の事実から理由を書き直し、見直す契機を `zod-3-to-4` にする）／ (b) zod 4 へ上げる別のサブを起こす（followup `zod-3-to-4`）。**設計卓の推し＝使い方が勧告の条件に当たらなければ (a)、当たるなら (b)**（ただし指定ではない）。**修正版が在れば本項は問わない。**

---

## 10. 完了後の次ステップ

- **設計卓が受理し**、followup `vite-6-4-3-launch-editor-advisory` を閉じる。zod の勧告の行（`D-1218` で登録）を閉じるか、§9.4-1 の決定で付け替える。

---

## 11. 開発者への確認事項

**§9.4 の 1 点**（修正版が無いときだけ）・§9.3 の撤退条件に当たったときの判断 ・§7.1-4 の PR の CI。

---

*以上、M53-07 製造指示書 v1.1.0。配置 `docs/instructions/M53-07-dependency-updates-after-unfreeze.md`。凍結の解除の後、容認で受けていた vite ・zod の勧告を同じメジャーの中で塞ぐ。*
