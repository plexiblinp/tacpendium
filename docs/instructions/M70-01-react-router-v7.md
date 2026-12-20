# 指示書 M70-01: react-router を 7.18.8 へ上げる（`react-router-dom` → `react-router` の一本化）

| 項目 | 内容 |
|------|------|
| 文書ID | M70-01 |
| バージョン | 1.1.0 |
| 推奨モデル | 高精度実装（メジャー版の更新 ・画面全体の移り方 ・テストの足場。実モデルはセッション起動時に開発者が選ぶ＝`docs/process/model-upgrade-ops.md` §0） |
| Plan Mode | **必須**（依存の版の変更＝`AGENTS.md` §6 ・全体に影響＝§9。§3.3 の実査結果と §9.4 の決めごとを示し、開発者の承認を得てから実装に入る。**★§9.3 の撤退条件に当たったら、Plan の段で止めて報告する**） |
| 型 | 依存の更新 ＋ 機械的な書き換え ＋ テスト。**スキーマ変更なし ・マイグレなし ・API の変更なし ・画面の振る舞いを変えない** |
| CHANGE | **要る見込み**（設計書に react-router の版 ・`react-router-dom` の名がある所＝`DES-001` ・`SUPP-001` 等。§3.3-1 で名指しする。**設計卓が受理の手番で起票＋同時反映する**） |
| 機械レビュー | 必須。チェックリスト＝`docs/instructions/reviews/M70-01-review-checklist.md` |
| 参照してよい先行資料 | `docs/progress/20261218-improvement-lane-bundle-16-completion-report.md` §1.3（版の調べ ・import の数）（**★他サブの指示書・チェックリストは含めない**＝D-217） |
| 並列性 | `M69-01` と import の行で重なる ⇒ **後にマージする側が取り込みの後に数え直す**（推し＝`M69-01` を先にマージ）。`M69-02` ・`M43-17` とは重なりが小さい |
| 依存 | 束 16（main に入っていること＝`vuln-exclusions.tsv` の容認の 2 行 ・vite 6.4.6） |
| 想定所要時間 | 300〜480 分 |
| 作成者・作成日 | 設計担当 Claude（設計卓・フェーズ5 の 10 代目）/ 2026-12-19 |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.1.0 | 2026-12-19 | **§0 追補 A＝Go の toolchain を go1.26.12 へ**（`D-1442`・開発者の依頼）。投入済みのセッションには開発者が追補を渡す |
| 1.0.0 | 2026-12-19 | 初版（`D-1440`）。上位＝`M70-overview` 0.1.0 |

---

## 0. ★追補 A（2026-12-19・`D-1442`）——Go の toolchain を go1.26.12 へ上げる

**本節は §1〜§11 に足す範囲であり、§1〜§11 の react-router の作業はそのまま。** 開発者の依頼（「M70-01 にこれも含めてもらえますか」2026-12-19）＝**`AGENTS.md` §6 の toolchain 行の承認**。

| 項目 | 中身 |
|---|---|
| 背景 | 束 16 の PR #548 で `security-vuln.yml` が赤（exit 2 ＝ WAIT）。中身は Go 側だけ＝govulncheck v1.8.0 が、コードから呼ばれる Go の標準ライブラリの勧告 5 件を toolchain go1.26.11 で見つけた（`GO-2026-7037` net/http ・httputil ・mime/multipart のメディアタイプの解析 ／ `GO-2026-7039` mime/multipart ／ `GO-2026-7049` net/http の HTTPS プロキシ ／ `GO-2026-7051` net/http の IDNA ／ `GO-2026-7052` httputil の ReverseProxy）。go.mod ・go.sum に触れない PR でも同じ赤になる（main でも） |
| やること | `go.mod` の `toolchain go1.26.11` → **`go1.26.12`**（2026-12-04 公開）。同じ手番で揃える＝`.devcontainer/Dockerfile` の `ARG GO_VERSION` ・`.devcontainer/mobile-preview/devcontainer.json` の go feature の version ・CI の setup-go の版（在るなら）・`docs/process/dependency-pin-ops.md` の台帳 #2（§3.2 の契機 1）・`AGENTS.md` §2 の「devContainer / CI は 1.26.11」の記述（**`AGENTS.md` は設計卓が直すので、変える文を報告に書く**） |
| 確かめ | **5 件が go1.26.12 で直るかは、PR の `security-vuln.yml` の緑で確定する**（クラウドの環境からは vuln.go.dev に届かない）。**直らなければ Plan の段に戻って開発者に問う**（go1.27.x＝最新 1.27.5 にするか ・容認するか）。`go test -count=1 ./...` ・`-tags=debug` ・`make e2e` を新しい toolchain で回す |
| 触ってよいもの（足す） | `go.mod` の toolchain 行 ・`.devcontainer/` の Go の版 ・`.github/workflows/` の Go の版の行（在るなら版の値だけ）・台帳 |
| やらないこと | `go` 行（言語の版）・Go の依存（`require`）の更新 ・go1.27 系（直らないときに問う） |

---

## 1. 背景と目的

### 1.1 背景

- react-router 6.30.6 に勧告 4 件（high `GHSA-x8j4-g9rr-8j87`＝`matchPath` ・`matchRoutes` の ReDoS ／ moderate `GHSA-7m2v-44vx-v55w`・`GHSA-wrjc-x8rr-h8h6`・`GHSA-337j-9hxr-rhxg`）。どれも 6 系では直らず ≥7.18.3（`GHSA-wrjc` ・`GHSA-337j` は ≥7.18.0）。今は 4 件とも `scripts/vuln-exclusions.tsv` で容認（新しい 2 件は期限 2027-01-31）。
- 束 16 の調べ（2026-12-19）＝7 系の最新 **7.18.8**（peer `react >=18`・node ≥20）／ 8 系 8.5.5 は `react >=19.2.7`（React 19 化が要る）。7 系で `react-router-dom` は `react-router` へ一本化。import の書き換えは約 112 ファイル（`MemoryRouter` 57 ・`Link` 24 ・`useLocation` 22 ・`Routes`／`Route` 21 ・`useNavigate` 18 ・`useSearchParams` 10 ・`BrowserRouter` 6 ・`useParams` 5 ・`Navigate` 2）。
- **開発者の決定**＝7.18.8 で一気に上げる（React 18 のまま。8 系 ・React 19 は採らない）・今すぐ ・次のリリースに入れる（`D-1439` ・`D-1440`）。

### 1.2 目的（本サブで作るもの）

| # | 作るもの |
|---|---|
| 1 | **react-router 7.18.8**（`web/package.json` ・lock。`react-router-dom` を外す）（§4.1） |
| 2 | **import の一本化**（`react-router-dom` → `react-router`。`web/src` ・`web/e2e` ・テスト）（§4.2） |
| 3 | **v7 の振る舞いの違いの確認と吸収**（future flags ・相対パス ・`useSearchParams` ・`Navigate` 等）＝**画面の移り方を変えない**（§4.3） |
| 4 | **容認の表から react-router の行を外す**（4 行）・台帳（`dependency-pin-ops.md`）・`SECURITY.md` 等の記述（§4.4） |

### 1.3 このサブで作らないもの（スコープ外）

- React 19 ・react-router 8 系。データルータ（`createBrowserRouter`・loader ・action）への移行（今の `<BrowserRouter>` ・`<Routes>` のまま）。
- 画面の振る舞いの変更。ほかの依存の更新。

---

## 2. 成果物

### 2.1 作成・変更するファイル（見込み）

| 面 | 見込み（**§3.3 で確かめる**） |
|---|---|
| 依存 | `web/package.json` ・`web/pnpm-lock.yaml` ・`docs/process/dependency-pin-ops.md`（固定が在るなら）・`scripts/vuln-exclusions.tsv`（react-router の 4 行を外す） |
| フロント | `web/src` の import（約 112 ファイル）・ルートの定義（`router.tsx` 等）・テストの足場（`MemoryRouter` を使うテスト） |
| E2E | `web/e2e` の import（在れば） |
| 文書 | 第三者の告知（`NOTICE` 等にパッケージ名 ・ライセンスの行が在るなら） |

### 2.2 変更しないもの（原則）

`internal/` ・`migrations/` ／ `docs/design/`（設計書は設計卓）／ `docs/handover/`（**★`followup-backlog.md` は 1 文字も編集しない**＝`D-838`）／ 画面の振る舞い ・URL の形 ・ブラウザストレージ ／ React の版。

### 2.3 例外条項

- **常設の golden**（`SUPP-001` §5.5.10）。**差 0 が正しい**（振る舞いを変えない）。差が出たら理由を書き、振る舞いの差なら直す。

---

## 3. 前提条件

### 3.1 必読ドキュメント

| 文書 | 節 | なぜ |
|---|---|---|
| `AGENTS.md` | §2 ・§4 ・§5 ・§6 ・§9 | 依存の規約 ・Plan Mode |
| `docs/process/rules-dependency-policy.md` | 全体 | 依存の追加 ・更新 ・ライセンス |
| `docs/process/dependency-pin-ops.md` | 台帳 | 固定 |
| `scripts/vuln-exclusions.tsv` | react-router の行 | 外す対象 |
| `docs/design/05-screen-design.md`（`DES-005`） | 画面の一覧 ・URL の query ・離脱ガード | 変えない振る舞い |
| react-router の 6 → 7 の移行の公式の手引き | 全体 | 振る舞いの違い（読んだ版 ・URL を報告に書く） |

### 3.2 参照不要

**本書と §3.1 の文書以外の指示書 ・チェックリストを参照しないこと**（**D-217**）。

### 3.3 着手前の確認（Plan Mode 必須）

1. **react-router の名と版が出る所の全数**＝コード ・テスト ・E2E ・設計書（`DES-001` 等）・第三者の告知 ・台帳 ・`SECURITY.md`。設計書の所は報告に名指しする（直すのは設計卓）。
2. **v6 で使っている API と v7 の違い**＝今のコードが使う API の一覧（`BrowserRouter` ・`Routes` ・`Route` ・`Link` ・`Navigate` ・`useNavigate` ・`useLocation` ・`useSearchParams` ・`useParams` ・`useBlocker` 等の離脱ガード ・`MemoryRouter`）と、v7 で振る舞いが変わる所（future flags〔`v7_startTransition` ・`v7_relativeSplatPath` ほか〕の既定 ・相対リンク ・`useSearchParams` の更新 ・state の扱い）。**今の振る舞いを保つための設定 ・書き換え**を Plan に示す。
3. **書き換えの方法**＝機械の置き換え（`react-router-dom` → `react-router`）の範囲と、手で直す所。
4. **離脱ガード**（`NavigationGuardProvider` ・未保存で離れるときの確認）の実装が v7 で同じに動くか。
5. **既存のテストの前提**＝ルート ・移り方を見る Vitest ・E2E ・golden（`E-931` ・`E-933`）。段 (ii) の全数で見る。
6. **段 (ii) の基準値。** **★基準値は編集を始める前に取り終える**（`E-934` ・`E-1013`）。

---

## 4. 詳細仕様

### 4.1 版（§1.2-1）

- `react-router` 7.18.8（`^7.18.8` か固定かは §9.4-1）を `dependencies` に、`react-router-dom` を外す。`pnpm install` の差（Packages の数 ・lock の行）を報告に。ライセンス（MIT）の確認。

### 4.2 import（§1.2-2）

- `react-router-dom` からの import を全部 `react-router` へ。`check-import-order.sh` が緑。

### 4.3 振る舞い（§1.2-3）

- **画面の移り方を変えない**＝URL の形 ・query（一覧 ・マイコンボ ・ゴミ箱の `page` ・`per_page` ・フィルタ）・戻る ・離脱ガード ・404 ・リダイレクト ・LAN の入口。v7 で既定が変わる所は、今の振る舞いを保つように合わせる（§3.3-2）。

### 4.4 容認の表と記録（§1.2-4）

- `scripts/vuln-exclusions.tsv` から react-router の 4 行を外す。外した後に `bash scripts/app-build-supplychain-check.sh` を回し、react-router の勧告が残らないことを示す。**TSV の変更は PR で `security-vuln.yml` を通す**（PR の作成は開発者）。台帳 ・`SECURITY.md` に記述が在るなら合わせる。

### 4.5 破壊確認

- (1) 離脱ガードのテストで、ガードを一時的に外すと赤になる（v7 でも守りが効いている）。
- (2) 容認の表の 1 行を一時的に戻しても検査が緑のまま＝react-router の勧告が残っていないこと（戻した行が当たらない）を示す。
- **必ず戻し、`git status --short` を貼る。**

---

## 5. テスト要件

| 対象 | テスト |
|---|---|
| Vitest | 全数（`MemoryRouter` を使うテストの足場の書き換え） |
| E2E | **全数**（移り方 ・query ・戻る ・離脱ガード） |
| 常設の golden | 差 0 |
| 全数 | **段 (ii)**（Go の全数 ・debug タグ ・Vitest ・E2E ・`pnpm lint` ・`pnpm typecheck:e2e` ・`pnpm build`） |

---

## 6. レビュー観点（別ファイル参照）

機械レビューは `docs/instructions/reviews/M70-01-review-checklist.md` に従う。

---

## 7. 完了条件（Definition of Done）

### 7.1 機能要件

1. **§1.2-1〜4。**
2. **画面の振る舞い ・URL の形 ・API ・スキーマ ・React の版を変えていない。** 常設の golden の差 0。
3. **§4.5 の破壊確認がある。**
4. **開発者の手動確認**＝(a) 一覧 ・詳細 ・編集 ・設定 ・確定反撃 ・セットプレイ ・ゴミ箱を一通り行き来し、戻る ・ページ送りの URL ・フィルタが今までどおり ／ (b) 編集中に離れようとすると確認が出る ／ (c) 存在しない URL ／ (d) LAN の他の端末からの入口。結果を完了報告に書く。

### 7.2 自己テスト結果（製造担当の責任範囲）

**段 (ii)**。**★テストの成否はコマンド自身の出力で判定し、出力を逐語で貼る**（`E-125`）。**`go test` は `-count=1` を付ける。** 終了コードは打った直後に変数へ取ってから出す（`E-1014`）。

### 7.3 品質チェック

- `bash scripts/check-import-order.sh` ・`bash scripts/app-build-supplychain-check.sh` ・第三者の告知の検査（`check-third-party-attribution.sh`）・`check-*.sh` の全数が緑。

### 7.4 ドキュメント

- **`docs/progress/progress-log.md` への追記**。報告書を `bash scripts/check-md-emphasis.sh <path>...` へ（`D-761`）。
- **設計伝達レポート**＝**§1 に版 ・書き換えの数 ・v7 の違いを吸収した所 ・容認の表。§6 に CHANGE の原稿**（設計書の react-router の記述）。
- **`docs-map.md` は再生成しない**（`D-979`）。

### 7.5 完了報告

`docs/progress/M70-01-completion-report.md`。**Plan の承認（§9.4）を引用する。**

---

## 8. 参照ドキュメント

| 文書（実パス） | 節 | 用途 |
|------|-----|------|
| `AGENTS.md` | §2 ・§6 | 依存 |
| `docs/process/rules-dependency-policy.md` | 全体 | 依存 |
| `scripts/vuln-exclusions.tsv` | react-router の行 | 容認 |

---

## 9. 注意事項・判断に迷ったら

### 9.1 推測で進めてはいけない事項

- **React 19 ・react-router 8 系にすること。** データルータへ移ること。
- **画面の振る舞い ・URL の形を変えること。**
- **ほかの依存を足す ・上げること。**

### 9.2 推測で進めてよい事項（その旨を明示）

- **書き換えの手順 ・テストの名前。** **★「推測」と書く。**

### 9.3 撤退条件

**★Plan の段で当たったら止めて報告する**：

1. **v7 で今の振る舞い（離脱ガード ・query の更新 ・相対リンク等）を保てない所があり、画面の振る舞いを変えないと上げられない。** ⇒ 変わる所と案を Plan に並べる。
2. **7.18.8 が他の依存（テストのライブラリ ・Vite のプラグイン等）と合わず、別の依存の更新が要る。** ⇒ 要る更新を並べる（開発者の承認事項＝`AGENTS.md` §6）。

### 9.4 Plan で開発者が決めること

| # | 決めること | 設計卓の推し（**推し。ただし指定ではない**） |
|---|---|---|
| 1 | 版の書き方 | `^7.18.8`（7 系の中の更新は受ける。固定しない） |
| 2 | future flags 等の既定が変わる所の扱い | 今の振る舞いを保つ側に合わせる（変える所は 0 にする） |
| 3 | `M69-01` との順 | `M69-01` を先にマージし、本サブが取り込んでから仕上げる |

---

## 10. 完了後の次ステップ

- **設計卓が受理し、CHANGE を起票＋同時反映する**。followup `react-router-v7-major-bump` を閉じる。**次のリリースの支援の投入プロンプト**。

---

## 11. 開発者への確認事項

§9.4 の 3 点（Plan の段）。§9.3 の撤退条件に当たったときの判断。

---

*以上、M70-01 製造指示書 v1.1.0。配置 `docs/instructions/M70-01-react-router-v7.md`。*
