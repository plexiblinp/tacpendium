# M70-01 完了報告: react-router を 7.18.8 へ（`react-router-dom` → `react-router` の一本化）＋ 追補 A（Go の toolchain を go1.26.12 へ）

- 指示書: `docs/instructions/M70-01-react-router-v7.md` v1.1.0（Plan Mode 必須）
- ブランチ: `claude/serene-ritchie-tj0243`（セッションの開始時から claude/ ブランチだった。作っていない）
- 着手基点: `472ff448a9d1b0aeb0a5b145ae4bf48250afbd06`（開発者の指示「origin/main を取り込む」で `git fetch origin` → `git merge --no-edit origin/main`。fast-forward ・コンフリクトなし。取り込む前のローカルの `origin/main` は古く、指示書が 0 件だった）
- 進め方: `/ipf`（`implement_plan_full`）。Phase A → B（`tacpendium-reviewer`）→ C → D-0 → D
- 実装のコミット（古い順）:
  - `66c8124` react-router 7.18.8 ・import の一本化 ・`useTransitions={false}` ・コメント ・golden の読み飛ばしの撤去
  - `246d0f5` 容認の表の 4 行 ・`SECURITY.md` ・`rules-dependency-policy.md` ・`NOTICE`
  - `0e2ca75` 追補 A（`go.mod` の toolchain ・`.devcontainer/` の 3 か所 ・`DEVELOPMENT.md` ・台帳 #2）
  - `0a8eba7` 完了報告（Phase A の欄）
  - `a380f4b` レビューの取り込み（`createElement` のルータ 6 か所 ・`main.tsx` の注記 ・`rules-dependency-policy.md` の文）
  - 報告類（レビュー報告 ・設計伝達レポート ・progress-log ・本報告の §9）のコミットは §9.3
- スキーマ変更 0 ・マイグレ 0 ・API の変更 0 ・ブラウザストレージのキーの追加 0 ・`internal/` ・`migrations/` ・`web/e2e/` ・`docs/design/` ・`docs/handover/` の差分 0 バイト ・React は 18.3.1 のまま

---

## 1. Plan の承認（§9.4）

2026-12-20、開発者の返答（逐語）＝「**Plan を承認**」。Plan の末尾の問いは「この Plan（未決 1〜6 は推し案）で M70-01 の実装に入ってよいですか？」であり、未決 1〜6 を推し案で承認した形である。

| # | 決めること | 決定（推し案） |
|---|---|---|
| 1 | 版の書き方（§9.4-1） | `^7.18.8`（固定しない） |
| 2 | 既定が変わる所の扱い（§9.4-2） | ルータの JSX の全部に `useTransitions={false}` を付け、v6 と同じ動きに固定する（本番だけでなくテストにも付ける。テストだけ v7 の既定にすると、本番と違う動きを検査することになる） |
| 3 | `M69-01` との順（§9.4-3） | 解消済み（`M69-01` ・`M69-02` ・`M43-17` は着手基点の main に入っていた。数は取り込み後の木で数えた） |
| 4 | `DEVELOPMENT.md:9` の「1.26.11」 | 直す（指示書の「触ってよいもの」に名指しは無い。残すと失効した記述になる） |
| 5 | `NOTICE` に 1 行足すか | 足す（件数は 47 のまま） |
| 6 | `<Link>` が出す `data-discover` 属性 | そのまま受ける（消すには `<Link>` を使う全ファイルに `discover="none"` が要る） |

- ★Plan の未決 2 に書いた数の訂正: Plan は「本番 1 か所とテスト 66 か所」と書いたが、実数は **合計 66 か所**（本番 1＝`web/src/main.tsx` ／ テスト 65）である。Plan の数え誤り（合計を「テスト」の数として書いた）であり、付けた範囲（ルータの JSX の全部）は Plan のとおり。数えたコマンドは §3.2。
- ★**訂正**（Phase C ・レビュー 高-1）: 上の「合計 66 か所」も足りていなかった。**ルータを作る所は 72 か所**（JSX の開きタグ 66 ＋ `React.createElement(MemoryRouter, …)` 6）で、Phase A で付けたのは JSX の 66 だけだった（行頭の JSX だけを拾う `grep` で数えたため、`createElement` の形の 6 ファイルが漏れた）。`a380f4b` で 6 か所へ `useTransitions: false` を足し、72 か所の全部に付いた（§9）。
- ★**訂正**（Phase C ・レビュー 中-1）: Plan が決定 2 の理由に書いた「付けないと振る舞いの差が出る」は、**jsdom（Vitest）で確かめたことであり、実ブラウザでは再現しなかった**（Chromium ・1 ページ 50 件 ・5 回。§9.1）。決定 2 の中身（v6 と同じ同期の更新に固定する）は変えていないが、理由は「6 系の順の保証を保つ」までしか言えない。**開発者の判断の材料が変わるので、ここに明記する。**
- §9.3 の撤退条件は 2 つとも当たらなかった（1＝`useTransitions={false}` で今の振る舞いを保てた ／ 2＝ほかの依存の更新は要らなかった）。

---

## 2. §3.3 着手前の確認（結果）

1. **名と版が出る所の全数**（`grep -rn "react-router" --exclude-dir=node_modules --exclude-dir=.git`。出力は全量をファイルへ落として読んだ）:

   | 面 | 所 | 扱い |
   |---|---|---|
   | 依存 | `web/package.json:43`（`react-router-dom ^6.30.6`）・`web/pnpm-lock.yaml` | 直した |
   | コード | `web/src` の import 文 112 ファイル（指示書の数と一致）。`vi.mock("react-router-dom")` ・`importActual` を含めると文字列が出るのは 116 ファイル ・130 行 | 直した |
   | E2E | `web/e2e` は 0 件 | なし |
   | コメント | v6 を名指す 5 行（`NavigationGuardProvider.tsx:69,199` ・`linkClick.ts:4` ・`ComboDetailPage.tsx:67` ・`ComboDetailPage.test.tsx:204`） | 直した |
   | 容認の表 | `scripts/vuln-exclusions.tsv` の react-router の 4 行 | 外した |
   | 利用者向け文書 | `SECURITY.md` の「意図的に開いたままにしている警告」の React Router の 2 行 | 外した |
   | 運用文書 | `docs/process/rules-dependency-policy.md`（容認の節）・`docs/process/dependency-pin-ops.md`（台帳 #2 は追補 A。react-router の固定は無い） | 追記 ・版上げ |
   | 第三者の告知 | `NOTICE` にパッケージ名ごとの行は無い（直接の依存 47 件の集計だけ） | 1 行足した（決定 5） |
   | 設計書（直すのは設計卓） | `docs/design/supp-001-detailed-design.md:2012`（`ルータ` の行が `react-router-dom`）・`docs/design/05-screen-design.md:719`（「react-router v6 が `history.state` に持つ `idx`」）。追補 A は `docs/design/01-tech-stack.md:9,120,137,143,161`（Go 1.26.11） | 触っていない。CHANGE の原稿は設計伝達レポート §6 |

2. **v6 で使っている API と v7 の違い**。使っている API＝`MemoryRouter` 57 ・`Link` 24 ・`useLocation` 22 ・`Routes`／`Route` 21 ・`useNavigate` 18 ・`useSearchParams` 10 ・`BrowserRouter` 6 ・`useParams` 5 ・`Navigate` 2（import するファイルの数）と型 2 つ。`useBlocker` ・データルータ ・相対リンク ・future flags の指定は無い。v7 の違いは、react-router 7.18.8 の tarball（`https://registry.npmjs.org/react-router/-/react-router-7.18.8.tgz`）のソースと、同梱の公式の移行の手引き `docs/upgrading/v6.md`（7.18.8 に入っている版）で確かめた。同じ手引きの公開先は `https://reactrouter.com/upgrading/v6` だが、ここからは開いていない（読んだのは tarball に入っている版である）。

   | v7 の違い | このアプリへの影響 | 扱い |
   |---|---|---|
   | ルータの状態の更新が既定で `React.startTransition` に包まれる（v6 の `v7_startTransition` が既定になった） | **当たる。**「最後のページの最後の 1 件を消すと 1 つ前のページへ」が 1 ページ目へ飛ぶ（§2-5 の試行で赤 1 件） | `useTransitions={false}`（7.18.8 の公開の prop）で v6 と同じに固定。★「当たる」は jsdom での観測である（実ブラウザでは再現しなかった＝§1 の訂正 ・§9.1） |
   | `<Link>` が `data-discover="true"` 属性を出す | DOM の属性が 1 つ増えるだけ（宣言モードでは使われない）。golden の差は 0 | そのまま受ける（決定 6） |
   | `navigate` ・`<Navigate>` が別オリジンの遷移先を例外で拒む | 当たらない。遷移先は内部のパスだけ | なし |
   | `setSearchParams` の関数形が複製を渡す | 当たらない。関数形の呼び出しは自分で複製している | なし |
   | `history.state` に `masked` が足される（`usr` ・`key` ・`idx` は同じ） | 当たらない。番人は state を複製して積む | コメントだけ直した |
   | `v7_relativeSplatPath` | 当たらない。ルートは絶対パスの平らな定義（`web/src/router.tsx`）で、`*` は末尾の「存在しない URL → `/`」だけ | なし |
   | `useBlocker` はデータルータ専用（6.30 ・7.18 とも） | 当たらない。離脱ガードは自前 | なし |

3. **書き換えの方法**: 機械の置き換え＝`react-router-dom` → `react-router`（`sed`。116 ファイル）と、行頭のルータの JSX への `useTransitions={false}`。手で直した所＝v6 を名指すコメント 5 行 ・`main.tsx` の注記 ・golden 2 本の「React Router Future Flag Warning」の読み飛ばし。
4. **離脱ガード**: `NavigationGuardProvider` は自前の実装で `useBlocker` を使わない。前提の `history.state.idx` と popstate の扱いは v7 でも同じ。Vitest（`NavigationGuardProvider.test.tsx` ほか）と E2E `m24-04-editor-input-safety` が緑で、破壊確認（§5.3-1）で守りが効くことを示した。
5. **既存のテストの前提**（スクラッチの写しでの試行。本体の作業ツリーを編集する前）:

   | 構成 | 型検査 | Vitest 全数 | E2E 全数 |
   |---|---|---|---|
   | v7 の既定（import の置き換えだけ） | 0 エラー | 1 failed ／ 5013 passed | 未実施 |
   | v7 ＋ `useTransitions={false}` | 0 エラー | 343 ファイル ・5014 passed | 679 passed ・失敗 0 ・flaky 0 |

   - 赤の 1 件＝`src/pages/ComboListPage.inline-edit.test.tsx` の「最後のページの最後の 1 件(3 ページ目)を消すと 2 ページ目へ(1 ページ目へは飛ばない)」（`expected null to be '2'`）。`ComboListPage.tsx` のページの丸めの effect が、URL の更新より先に走るようになるため。
   - 写しの `make e2e` 自体は `EXIT=1` だった。Playwright は 679 passed で、写しに `.git` が無くポートの検査（`e2e-ports-free.sh`）が落ちたため。ポートの空きは別に確かめた。本体の段 (ii) は `EXIT=0`（§7.3）。
6. **段 (ii) の基準値**: 編集を始める前に取り終えた（§7.1）。

---

## 3. 作ったもの（as-built）

### 3.1 版（§4.1）

- `web/package.json`: `"react-router-dom": "^6.30.6"` → `"react-router": "^7.18.8"`。
- `pnpm remove react-router-dom` → `Packages: -3`（`react-router-dom@6.30.6` ・`react-router@6.30.6` ・`@remix-run/router@1.23.4`）。`pnpm add react-router@^7.18.8` → `Packages: +3`（`react-router@7.18.8` ・`cookie@1.1.1` ・`set-cookie-parser@2.7.3`）。pnpm は 10.34.8。
- ライセンス: 3 つとも MIT（各 tarball の `package.json` の `license`）。peer＝`react >=18` ・`react-dom >=18`（React 18.3.1 のまま満たす）。
- lock の差: `web/pnpm-lock.yaml` 30 行追加 ・28 行削除。react-router 以外のパッケージの版は動いていない。
- 新しい依存の選定理由 ・ライセンスは `progress-log` の索引行に書く（§9）。

### 3.2 import と振る舞い（§4.2 ・§4.3）

- `react-router-dom` → `react-router`: `web/src` の 116 ファイル ・130 行（import 文 112 ファイル ＋ `vi.mock` ・`importActual`）。置き換えの後、`grep -rn "react-router-dom" web/src web/e2e/*.ts web/package.json web/pnpm-lock.yaml | wc -l` → 0。
- `useTransitions={false}`: ルータの JSX の全部＝66 か所（`<MemoryRouter` 59 ・`<BrowserRouter` 7。本番は `web/src/main.tsx` の 1 か所、残り 65 はテスト）。`grep -rnE "^\s*<(MemoryRouter|BrowserRouter)( |>|$)" web/src | wc -l` → 66、うち `useTransitions={false}` を持たない行は 0。
  - ★**訂正**（Phase C ・高-1）: 上の検索は行頭の JSX しか拾わない。`React.createElement(MemoryRouter, …)` で作るテストが 6 ファイル在り（`MyComboPage.test.tsx` ・`SetupTreeRow.test.tsx` ・`SetupAccordionItem.test.tsx` ・`ComboDetailPage.test.tsx` ・`SetupEditorPage.test.tsx` ・`SetupEditorPage.copy.test.tsx`）、Phase A の時点では付いていなかった。`a380f4b` で足し、ルータを作る所 72 か所（JSX 66 ＋ `createElement` 6。本番 1 ・テスト 71）の全部に付いた。数え方は §9.1。ルータの形は `MemoryRouter` ・`BrowserRouter` の 2 つだけである（`HashRouter` ・`RouterProvider` ・`createMemoryRouter` 等は 0 件）。
  - `web/src/main.tsx` に「外さない」理由の注記を置いた（外すと §2-5 の赤が本番で起きる）。★**訂正**（Phase C ・中-1）: 「本番で起きる」は言い過ぎだった。jsdom では起きるが、実ブラウザでは再現していない。注記は `a380f4b` で「確かめたこと ／ 確かめられていないこと」に分けて書き直した（§9.1）。
- v6 を名指すコメント 5 行を「6 ・7 とも」の形へ（`history.state` の `masked` ・`useBlocker` の版）。
- golden 2 本（`ComboEditor.golden.test.tsx` ・`SetupEditorPage.golden.test.tsx`）の `console.warn` の読み飛ばし（「React Router Future Flag Warning」）を外した。7 系はこの告知を出さない。期待値のファイル（`*.golden.json`）の差は 0。
- 変えていないもの: ルートの定義（`web/src/router.tsx`）・`App.tsx` の `<Navigate>` ・離脱ガードの実装 ・URL の形 ・query の読み書き。`web/src` の差分は import の行 ・ルータの JSX の prop ・コメント ・golden の読み飛ばしだけである（§4）。

### 3.3 容認の表と記録（§4.4）

- `scripts/vuln-exclusions.tsv`: react-router の 4 行（`GHSA-wrjc-x8rr-h8h6` ・`GHSA-337j-9hxr-rhxg` ・`GHSA-x8j4-g9rr-8j87` ・`GHSA-7m2v-44vx-v55w`）を外した。残るのは `GHSA-6jcc-5g8w-32mx`（i18next）の 1 行。
- `SECURITY.md`: 「意図的に開いたままにしている警告」の React Router の 2 行を外した。
- `docs/process/rules-dependency-policy.md`: 1.6.0 → 1.7.0。「外した行」の段を足した。
- `NOTICE`: 1 行足した（`react-router-dom` 6 → `react-router` 7.18.8 ・MIT。件数は 47 のまま）。
- 外した後の `bash scripts/app-build-supplychain-check.sh`（§7.3）: npm の検出は `GHSA-6jcc-5g8w-32mx`（容認）だけ。react-router の勧告は 0。

### 3.4 追補 A（Go の toolchain）

- `go.mod`: `toolchain go1.26.11` → `toolchain go1.26.12`（`go` 行 ・`require` ・`go.sum` は不変）。
- `.devcontainer/Dockerfile`（`ARG GO_VERSION`）・`.devcontainer/devcontainer.json`（`GO_VERSION`）・`.devcontainer/mobile-preview/devcontainer.json`（go feature の version）を `1.26.12` へ。
- `.github/workflows/`: Go の版は `go-version-file: go.mod` で読む。版の値の行は無く、変更なし。
- `DEVELOPMENT.md:9`（決定 4）・`docs/process/dependency-pin-ops.md`（1.6.0 → 1.7.0 ・台帳 #2）。
- `AGENTS.md` は編集していない。変える文は §8。
- ★勧告 5 件（`GO-2026-7037` ・`7039` ・`7049` ・`7051` ・`7052`）が go1.26.12 で消えるかは、ここからは確かめられない（`vuln.go.dev` に届かず、govulncheck は実行エラー）。PR の `security-vuln.yml` の緑で確定する（指示書 §0）。

### 3.5 推測で決めたこと（§9.2）

- 推測: 書き換えの手順（`sed` ＋ 行頭の JSX だけへの prop の付与）・コミットの刻み（3 つ）。
- 推測: 破壊確認 (1) でガードを外す所＝`NavigationGuardProvider.tsx` の `blocked` の判定（Plan では「クリックの横取りの `preventDefault`」を想定と書いたが、1 か所で全経路〔クリック ・戻る ・`beforeunload`〕が外れる `blocked` にした）。
- 推測: `ComboListPage` の丸めの effect を v7 の既定に合わせて書き直す案は採らなかった（画面のコードを変えずに済む `useTransitions={false}` の方が、「振る舞いを変えない」に近い）。

### 3.6 観測（失敗ではない）: Vitest 全数の stderr

- v7 の Vitest 全数の stderr に、jsdom の `Error: Not implemented: window.scrollTo`（`useComboEditorTabs.ts:75` の `requestAnimationFrame` の中）が 2 行出ることがある。件数（`grep -c "Not implemented"`）:

  | 実行 | 件数 |
  |---|---|
  | v6 ・基準値（本体） | 0 |
  | v6 ・対照 2 回（`git archive 472ff44 web` の写し。`web/` の外を読む 8 ファイルは写しに無いファイルで落ちた＝対照としては不完全） | 0 ・0 |
  | v7 ・写しの試行 2 回 | 2 ・2 |
  | v7 ・段 (i)（本体） | 0 |
  | v7 ・段 (ii)（本体） | 2 |

- テストの失敗は 0（どの実行も 5014 passed）。呼び出し元はタブの切り替えの後の `window.scrollTo({ top: 0 })` で、ルータを通らない。実ブラウザでは `window.scrollTo` が在り、v6 でも v7 でも同じに呼ばれる。jsdom では「`scrollTo` を差し替えていないテストで、rAF がテストの環境の片付けより先に走るか」で出る ・出ないが決まると見ている（推測）。該当しそうな 6 ファイルを単独で回すと v6 ・v7 とも 0 行だった。
- どのテストが出しているかは突き止めていない（写しを計装して調べる手は、コマンドが許可されず止めた）。v7 で出やすくなったことは観測から言えるが、原因は未確定である。設計伝達レポート §4 に申し送る。
- ★**追記**（Phase C）: レビュー 高-1 の 6 か所（`React.createElement` で作るルータ。Phase A では v7 の既定の更新で走っていた）へ `useTransitions: false` を足した後は、Vitest 全数 3 回とも 0 行だった（§9.1）。⇒ 出どころはこの 6 ファイルのどれかだった可能性が高い（推測。上の表の「v7 ・段 (i)」も 0 行だったので、3 回の 0 行は証明ではない）。

---

## 4. 変更統計

`git diff --stat=140 472ff44`（`0e2ca75` の時点）。**129 ファイルはすべて既存ファイルの変更（`M`）で、Phase A で新規に作ったファイルは無い**（`git diff --name-status 472ff44` の先頭の字は `M` が 129）。`web/src` は 117 ファイル（+211 −205）＝置き換えの 116 ファイルと、コメントだけの 1 ファイル（`linkClick.ts`）。行が減っただけのファイルは `SECURITY.md`（−2）・`scripts/vuln-exclusions.tsv`（−4）の 2 つで、どちらも「外す」が目的の行である。

```
 .devcontainer/Dockerfile                                                 |  2 +-
 .devcontainer/devcontainer.json                                          |  2 +-
 .devcontainer/mobile-preview/devcontainer.json                           |  2 +-
 DEVELOPMENT.md                                                           |  2 +-
 NOTICE                                                                   |  1 +
 SECURITY.md                                                              |  2 --
 docs/process/dependency-pin-ops.md                                       |  4 ++--
 docs/process/rules-dependency-policy.md                                  |  4 +++-
 go.mod                                                                   |  2 +-
 scripts/vuln-exclusions.tsv                                              |  4 ----
 web/package.json                                                         |  2 +-
 web/pnpm-lock.yaml                                                       | 58 ++++++++++++++++++++++++++++++----------------------------
 web/src/App.entry.test.tsx                                               |  4 ++--
 web/src/App.test.tsx                                                     |  4 ++--
 web/src/App.tsx                                                          |  2 +-
 web/src/components/Footer.test.tsx                                       |  4 ++--
 web/src/components/Footer.tsx                                            |  2 +-
 web/src/components/Header.currentUser.test.tsx                           |  4 ++--
 web/src/components/Header.test.tsx                                       |  4 ++--
 web/src/components/Header.tsx                                            |  2 +-
 web/src/components/ThemeToggle.test.tsx                                  |  4 ++--
 web/src/features/combo/comboEditorSaveFlow.ts                            |  2 +-
 web/src/features/combo/components/ComboCard.tsx                          |  2 +-
 web/src/features/combo/components/ComboDetailInfoColumn.test.tsx         |  4 ++--
 web/src/features/combo/components/ComboDetailInfoColumn.tsx              |  2 +-
 web/src/features/combo/components/ComboEditor.conflict.test.tsx          |  2 +-
 web/src/features/combo/components/ComboEditor.golden.test.tsx            |  8 ++++----
 web/src/features/combo/components/ComboEditor.inline.test.tsx            |  6 +++---
 web/src/features/combo/components/ComboEditor.m65-01-unreadable.test.tsx |  4 ++--
 web/src/features/combo/components/ComboEditor.preSaveDuplicate.test.tsx  |  2 +-
 web/src/features/combo/components/ComboEditor.test.tsx                   |  2 +-
 web/src/features/combo/components/ComboEditor.tsx                        |  2 +-
 web/src/features/combo/components/ComboListFilters.test.tsx              |  4 ++--
 web/src/features/combo/components/ComboTable.test.tsx                    |  6 +++---
 web/src/features/combo/components/ComboTable.tsx                         |  2 +-
 web/src/features/combo/components/ComboTableRow.test.tsx                 |  6 +++---
 web/src/features/combo/components/ComboTableRow.tsx                      |  2 +-
 web/src/features/combo/components/CompareTable.test.tsx                  |  4 ++--
 web/src/features/combo/components/CompareTable.tsx                       |  2 +-
 web/src/features/combo/components/DuplicateRealtimeWarning.test.tsx      |  4 ++--
 web/src/features/combo/components/DuplicateRealtimeWarning.tsx           |  2 +-
 web/src/features/combo/components/DuplicateWarning.test.tsx              |  4 ++--
 web/src/features/combo/components/DuplicateWarning.tsx                   |  2 +-
 web/src/features/combo/components/SetupTreeRow.test.tsx                  |  6 +++---
 web/src/features/combo/components/SetupTreeRow.tsx                       |  2 +-
 web/src/features/combo/components/TrashList.test.tsx                     |  4 ++--
 web/src/features/combo/components/TrashListRow.test.tsx                  |  8 ++++----
 web/src/features/combo/components/TrashListRow.tsx                       |  2 +-
 web/src/features/combo/hooks/useComboEditorPunishContext.ts              |  2 +-
 web/src/features/combo/hooks/useComboListFilters.test.tsx                |  4 ++--
 web/src/features/combo/hooks/useComboListFilters.ts                      |  2 +-
 web/src/features/combo/hooks/useRecipeFullView.test.tsx                  |  4 ++--
 web/src/features/combo/hooks/useTrashComboPage.ts                        |  2 +-
 web/src/features/game-update/AffectedCombosButton.tsx                    |  2 +-
 web/src/features/game-update/GameUpdateBanner.test.tsx                   |  4 ++--
 web/src/features/game-update/GameUpdateBanner.tsx                        |  2 +-
 web/src/features/mycombo/components/MyComboPage.test.tsx                 |  2 +-
 web/src/features/mycombo/components/MyComboPage.tsx                      |  2 +-
 web/src/features/mycombo/hooks/useMyComboViewRetention.ts                |  2 +-
 web/src/features/navigation-guard/NavigationGuardProvider.test.tsx       |  4 ++--
 web/src/features/navigation-guard/NavigationGuardProvider.tsx            |  6 +++---
 web/src/features/navigation-guard/linkClick.ts                           |  2 +-
 web/src/features/preset/components/PresetListTable.test.tsx              |  8 ++++----
 web/src/features/preset/components/PresetListTable.tsx                   |  2 +-
 web/src/features/punish/components/PunishComboRow.tsx                    |  2 +-
 web/src/features/punish/components/PunishList.test.tsx                   |  4 ++--
 web/src/features/punish/components/PunishList.tsx                        |  2 +-
 web/src/features/punish/components/PunishManualSection.tsx               |  2 +-
 web/src/features/punish/components/PunishMovePresetAlias.test.tsx        |  4 ++--
 web/src/features/punish/components/PunishTree.golden.test.tsx            |  4 ++--
 web/src/features/punish/components/PunishTree.mutationErrors.test.tsx    |  4 ++--
 web/src/features/punish/components/PunishTree.returnTarget.test.tsx      |  4 ++--
 web/src/features/punish/components/PunishTree.test.tsx                   |  4 ++--
 web/src/features/punish/components/PunishTree.tsx                        |  2 +-
 web/src/features/punish/components/usePunishTreeActions.ts               |  2 +-
 web/src/features/setup/components/SetupAccordionItem.test.tsx            |  6 +++---
 web/src/features/setup/components/SetupAccordionItem.tsx                 |  2 +-
 web/src/features/setup/components/SetupEditorHeader.tsx                  |  2 +-
 web/src/features/setup/components/SetupSaveRejectionNotice.tsx           |  2 +-
 web/src/features/setup/hooks/useSetupEditorTarget.ts                     |  2 +-
 web/src/features/setup/hooks/useSetupPreSaveTrash.ts                     |  2 +-
 web/src/features/setup/hooks/useSetupSave.test.tsx                       |  4 ++--
 web/src/features/trash/restoreWarnings.test.tsx                          |  2 +-
 web/src/features/user/UserManagement.rename.test.tsx                     |  4 ++--
 web/src/main.tsx                                                         | 10 ++++++++--
 web/src/pages/ComboDetailPage.setupDelete.test.tsx                       |  8 ++++----
 web/src/pages/ComboDetailPage.test.tsx                                   |  4 ++--
 web/src/pages/ComboDetailPage.tsx                                        |  4 ++--
 web/src/pages/ComboEditorPage.character.test.tsx                         |  4 ++--
 web/src/pages/ComboEditorPage.quick-create-carry.test.tsx                |  4 ++--
 web/src/pages/ComboEditorPage.tsx                                        |  2 +-
 web/src/pages/ComboImportPage.test.tsx                                   |  6 +++---
 web/src/pages/ComboImportPage.tsx                                        |  2 +-
 web/src/pages/ComboListPage.banners.test.tsx                             |  4 ++--
 web/src/pages/ComboListPage.inline-edit.test.tsx                         |  6 +++---
 web/src/pages/ComboListPage.pagination.test.tsx                          |  4 ++--
 web/src/pages/ComboListPage.quick-register.test.tsx                      |  4 ++--
 web/src/pages/ComboListPage.tsx                                          |  2 +-
 web/src/pages/ComparePage.character.test.tsx                             |  4 ++--
 web/src/pages/ComparePage.test.tsx                                       |  4 ++--
 web/src/pages/ComparePage.tsx                                            |  2 +-
 web/src/pages/GameUpdateCombosPage.test.tsx                              |  4 ++--
 web/src/pages/GameUpdateCombosPage.tsx                                   |  2 +-
 web/src/pages/HomePage.test.tsx                                          |  4 ++--
 web/src/pages/HomePage.tsx                                               |  2 +-
 web/src/pages/IntakeHelperPage.test.tsx                                  |  4 ++--
 web/src/pages/IntakeHelperPage.tsx                                       |  2 +-
 web/src/pages/MovesEditGridPage.tsx                                      |  2 +-
 web/src/pages/PresetEditPage.test.tsx                                    |  6 +++---
 web/src/pages/PresetEditPage.tsx                                         |  2 +-
 web/src/pages/PunishListPage.tsx                                         |  2 +-
 web/src/pages/PunishPages.defaultCharacter.test.tsx                      |  4 ++--
 web/src/pages/PunishSearchPage.moveFilter.test.tsx                       |  4 ++--
 web/src/pages/PunishSearchPage.tsx                                       |  2 +-
 web/src/pages/SettingsPage.test.tsx                                      |  4 ++--
 web/src/pages/SettingsPage.tsx                                           |  2 +-
 web/src/pages/SetupEditorPage.conflict.test.tsx                          |  4 ++--
 web/src/pages/SetupEditorPage.copy.test.tsx                              |  2 +-
 web/src/pages/SetupEditorPage.golden.test.tsx                            |  8 ++++----
 web/src/pages/SetupEditorPage.preSaveDuplicate.test.tsx                  |  8 ++++----
 web/src/pages/SetupEditorPage.test.tsx                                   |  2 +-
 web/src/pages/TrashComboDetailPage.test.tsx                              |  8 ++++----
 web/src/pages/TrashComboDetailPage.tsx                                   |  2 +-
 web/src/pages/TrashPage.character.test.tsx                               |  4 ++--
 web/src/pages/TrashPage.i18n.test.tsx                                    |  6 +++---
 web/src/pages/TrashPage.pagination.test.tsx                              |  4 ++--
 web/src/pages/WizardPage.test.tsx                                        |  8 ++++----
 web/src/pages/WizardPage.tsx                                             |  2 +-
 web/src/router.tsx                                                       |  2 +-
 129 files changed, 253 insertions(+), 248 deletions(-)
```

---

## 5. テスト

### 5.1 足したテスト

なし（振る舞いを変えないサブであり、既存の全数で見る＝指示書 §5）。

### 5.2 直したテスト ・golden

- テストの足場: `react-router-dom` の import ・`vi.mock` の名前、`<MemoryRouter>` ・`<BrowserRouter>` への `useTransitions={false}`（65 か所）。期待値は 1 つも変えていない。
- golden: 期待値の差 0。読み飛ばしを 2 か所外した（§3.2）。

### 5.3 破壊確認（§4.5）

各破壊は、元のファイルを scratchpad へ写してから変え、確かめた後に写し戻した（`git restore` は deny のため）。

- **(1) 離脱ガード**: `web/src/features/navigation-guard/NavigationGuardProvider.tsx` の `const blocked = blockedIds.size > 0;` を `const blocked = false && blockedIds.size > 0; // BREAK-CHECK(M70-01 §4.5-1)` にした。
  - `pnpm exec vitest run src/features/navigation-guard/NavigationGuardProvider.test.tsx` → `EXIT=1`:

    ```
     × ja: 今の文言のまま出る 53ms
     × en: 英語で出る(日本語が残らない) 9ms
    TestingLibraryElementError: Unable to find an element by: [data-testid="unsaved-changes-dialog"]
     Test Files  1 failed (1)
          Tests  2 failed (2)
    ```

  - `make e2e-only P=m24-04-editor-input-safety` → `EXIT=2` ・`8 failed` ・`6 passed (2.4m)`。8 本とも同じ所で落ちた:

    ```
    Error: ★離脱ガードが張られていない(dirty になっていない可能性)
    Locator: getByTestId('unsaved-changes-armed')
    Expected: attached
    Error: element(s) not found
    ```

    （落ちた 8 本＝(1) 画面内のリンク ・(1b) 保存せずに離れる ・(5) ブラウザバック ・(9) キャンセル → 離れる ・(10) 入力して消した後 ・(11) セットプレイ編集の保存 ・(12) リロードを挟む ・(13) リロード後に入力せず戻る。ポートは free）
  - ★読み方（Phase C ・低-4）: この破壊は番人そのものを外すので、8 本は前提の「ガードが張られた印」（`unsaved-changes-armed`）が出ない所で落ちる。示せているのは「番人が外れたら E2E が赤になる」までであり、v7 の履歴の扱い（`history.state.idx` ・popstate）が効いていることは、戻した後の E2E 全数の緑（`m24-04` の (5) ブラウザバック ・(12)(13) リロードを含む 14 本）が担っている。
  - 戻した後: `grep -c BREAK-CHECK` → 0 ・同じ Vitest → `EXIT=0`（`Test Files 1 passed (1)` ・`Tests 2 passed (2)`）。
- **(2) 容認の表**: 外した `GHSA-x8j4-g9rr-8j87` の行を一時的に末尾へ戻して `bash scripts/app-build-supplychain-check.sh` → `EXIT=0` ・総合判定は `CAUTION` のまま（`WAIT` にならない）:

  ```
    除外の一覧: scripts/vuln-exclusions.tsv (有効 2 件 ・期限切れ 0 件 ・今日 2026-12-20)
  === 3. フロント依存 既知脆弱性 (pnpm audit) ===
    検出した ID:
      - GHSA-6jcc-5g8w-32mx [moderate] i18next → 除外の一覧で容認
    除外の一覧に無いもの: critical=0 high=0 moderate=0 low=0
  === 4. 除外の一覧 (scripts/vuln-exclusions.tsv) ===
    除外した: GHSA-6jcc-5g8w-32mx (npm)
    一覧に在るが出ていない: GHSA-x8j4-g9rr-8j87 (npm) → 直った ・依存が外れた可能性。一覧の行を見直す
  ```

  戻した行は当たらない＝react-router の勧告は残っていない。戻した後は外した後の TSV と `cmp` で一致。
- **戻した後の `git status --short`**: 空（0 行）。

---

## 6. 開発者の手動確認（§7.1-4）

**未実施である（製造は実機の操作をしていない）。開発者にお願いする。** 結果はこの節へ書き足す。

★**2026-12-20 に開発者が (a)(b)(c) を実施した: 3 つとも OK**（逐語「a,b,cはOK。」。PR `plexiblinp/combomgr#553` のブランチを手元の devContainer で動かして確かめた）。(d) は未実施（ファイアウォールの設定の後に行う）。

★**同じ日に (d) も実施した: OK**（逐語「すみません、理由はわかりませんが、なぜか繋がりました。dも問題なし。」）。**⇒ (a)〜(d) すべて OK。**

- (d) は初め他の端末からつながらなかった（開発者の逐語「ウイルス対策ソフトを止めて、ポートを解放して、TacpendiumもLANモードなのに、上手く繋がらない」）。製造は切り分けの手順（動かしている場所 ・実際のポート ・再起動 ・PC 自身から LAN の IP ・IP の一致 ・ネットワークの種別）を案内したが、**どれが効いたかは分かっていない**（開発者も理由は不明と書いている）。本サブは待ち受けるアドレス ・ポートの処理に触れていない（`internal/` の差分 0）ので、本サブの変更が原因だった根拠は無いが、原因を特定したわけでもない。

- 確かめの前に 1 度、Vite の画面に `Failed to resolve import "react-router" from "src/main.tsx"` が出た。原因は手元の `web/node_modules` が古かったこと（エラーのパスが `vite@6.4.5`＝束 16 より前。`react-router` 7 が入っていなかった）で、`pnpm install --frozen-lockfile` の後に動いた（開発者の逐語「動きました。」）。コードの不具合ではない。`make run-web` ・`make build` は起動の前に `node_modules` と lock の食い違いを見て入れ直す（`ensure-web-deps`）。

| # | 確かめること | 結果 | 製造が自動テストで見た範囲 |
|---|---|---|---|
| (a) | 一覧 ・詳細 ・編集 ・設定 ・確定反撃 ・セットプレイ ・ゴミ箱を一通り行き来し、戻る ・ページ送りの URL ・フィルタが今までどおり | **OK**（2026-12-20 ・開発者） | E2E 全数 679 passed（ページ送り＝`m56-04-combo-list-pagination` ・`m64-01-trash-pagination` ほか） |
| (b) | 編集中に離れようとすると確認が出る | **OK**（2026-12-20 ・開発者） | `m24-04-editor-input-safety`（14 本。破壊確認で 8 本が赤になる＝§5.3-1）・`NavigationGuardProvider.test.tsx` |
| (c) | 存在しない URL | **OK**（2026-12-20 ・開発者） | 常設のテストは見つけられなかった（`path="*"` を名指すテストは無い）。使い捨ての spec（コミットしていない。確かめた後に消した）で、`/m70-01-no-such-url/deep/path?x=1` を開くと `/combos` へ着き、履歴は 1 つだけ増え、`history.state` に `idx` ・`key` が在ることを見た（`make e2e-only P="zz-m70-01-unknown-url-tmp"` → `EXIT=0` ・`1 passed`）。v6 での同じ計測はしていない（`router.tsx` の `<Navigate to="/" replace />` は不変） |
| (d) | LAN の他の端末からの入口 | **OK**（2026-12-20 ・開発者。初めはつながらず、原因は不明のままつながった） | `m53-02-host-allowlist` ・`m26-05-wizard-lan-consent`（E2E 全数の中で緑）。別の端末からの接続は自動テストでは見ていない |

---

## 7. 自己テストの結果（段 (i) ・段 (ii)）

どれも `<コマンド> > <ファイル> 2>&1; rc=$?; echo "EXIT=$rc"` の形で、パイプを挟まずに取った。

### 7.1 基準値（着手基点 `472ff44` ・go1.26.11。編集を始める前に取り終えた）

```
make test-go-debug   → EXIT=0 ・grep -cE "^--- FAIL" = 0 ・ok 77 パッケージ
make test-web        → EXIT=0 ・Test Files 343 passed (343) ・Tests 5014 passed (5014)
make e2e             → EXIT=0 ・679 passed (17.2m) ・✘ 0 ・E2E ports: free
cd web && pnpm lint  → EXIT=0
pnpm typecheck:e2e   → EXIT=0
pnpm build           → EXIT=0 ・dist/assets/index-kfFqQg15.js 2,382.90 kB ・index-CFFNZmbs.css 78.65 kB
常設の検査 23 本      → すべて EXIT=0
app-build-supplychain-check.sh → EXIT=0 ・CAUTION（react-router の 4 件 ・i18next の 1 件は容認で出る。govulncheck は vuln.go.dev に届かず実行エラー）
```

### 7.2 段 (i)

- `66c8124` の編集の後: `cd web && pnpm lint` → `EXIT=0` ／ `bash scripts/check-import-order.sh` → `EXIT=0`（違反なし）／ `make test-web` → `EXIT=0` ・`Test Files 343 passed (343)` ・`Tests 5014 passed (5014)`。
- TSV を外した後: `bash scripts/app-build-supplychain-check.sh` → `EXIT=0` ・`CAUTION` ・npm の検出は `GHSA-6jcc-5g8w-32mx` だけ ・除外の一覧は有効 1 件。
- toolchain を上げた後: `go version` → `go version go1.26.12 linux/amd64` ／ `go mod verify` → `all modules verified` ／ `make test-go` → `EXIT=0` ・`grep -cE "^--- FAIL"` = 0 ・ok 76 パッケージ。

### 7.3 段 (ii)（`0e2ca75` の上 ・go1.26.12）

```
make test-go-debug   → EXIT=0 ・grep -cE "^--- FAIL" = 0 ・ok 77 パッケージ
make test-go         → EXIT=0 ・grep -cE "^--- FAIL" = 0 ・ok 76 パッケージ
make test-web        → EXIT=0 ・Test Files 343 passed (343) ・Tests 5014 passed (5014)
make e2e             → EXIT=0 ・679 passed (16.1m) ・✘ 0 ・E2E ports: free (47390 5273 48390 49390)
cd web && pnpm lint  → EXIT=0
pnpm typecheck:e2e   → EXIT=0
pnpm build           → EXIT=0 ・dist/assets/index-C35kvnq7.js 2,401.97 kB（基準値 2,382.90 kB。+0.8%）・index-CFFNZmbs.css 78.65 kB（同じ）
```

- 件数は基準値と同じ（Go 77 ／ Vitest 343 ・5014 ／ E2E 679）。テストは足しても消してもいない。
- E2E が 7.18.8 に対して走ったこと: E2E のバイナリ（`web/e2e/.tmp/bin/tacpendium-e2e-embed`）の中に `__reactRouterVersion="7.18.8"` が在る。
- `bash scripts/app-build-supplychain-check.sh` → `EXIT=0` ・`CAUTION`:

  ```
    除外の一覧: scripts/vuln-exclusions.tsv (有効 1 件 ・期限切れ 0 件 ・今日 2026-12-20)
      | govulncheck: fetching vulnerabilities: Get "https://vuln.go.dev/index/modules.json.gz": Forbidden (agent proxy: no rule or network setting allows this host)
      - GHSA-6jcc-5g8w-32mx [moderate] i18next → 除外の一覧で容認
    除外の一覧に無いもの: critical=0 high=0 moderate=0 low=0
    除外した: GHSA-6jcc-5g8w-32mx (npm)
  CAUTION
  ```

  `CAUTION` の理由は 2 つ＝i18next の容認の 1 行（本サブの前から）と、govulncheck が走れなかったこと。Go 側は PR の `security-vuln.yml` で見る。
- 常設の検査（リリース系 5 本を除く 23 本。1 本目は `check-artifact-integrity.sh`。本報告を書く前）: 22 本が `EXIT=0`、**`check-doc-refs.sh` だけ `EXIT=1`**:

  ```
  NG  docs/process/rules-dependency-policy.md → docs/progress/M70-01-completion-report.md (存在しない)
  結果: dead reference 1 件
  ```

  `246d0f5` で `rules-dependency-policy.md` に書いた本報告へのリンクが、本報告を書く前だったために当たった（先に参照を書いた順の誤り）。本報告を書いた後に回し直した結果は §9.2。

---

## 8. ■ 併せて更新が要るもの

- **消費した番号**: なし（CHANGE は設計卓が受理の手番で起票する＝指示書のヘッダ。製造は自採番しない）。
- **番号の写し先**: なし。
- **消費したマイグレ連番**: なし（`migrations/` の差分 0）。
- **版を上げた文書の参照元**: `docs/process/rules-dependency-policy.md` 1.6.0 → 1.7.0 ・`docs/process/dependency-pin-ops.md` 1.6.0 → 1.7.0。版を写している所は、生成物の `docs/handover/docs-map.md` だけだった（57 行目＝`DEPENDENCY-PIN-OPS` 1.5.1 ・770 行目＝`RULES-DEPENDENCY-POLICY` 1.5.0。どちらも本サブの前から古い）。`docs-map.md` は再生成していない（指示書 §7.4 ・`D-979`）。
- **設計卓へ申し送るもの**（原稿は設計伝達レポート）:
  - `AGENTS.md` §2（39 行目）の変える文: 「Go 1.26.4 以上(devContainer / CI は 1.26.11。…」→「Go 1.26.4 以上(devContainer / CI は 1.26.12。…」（`1.26.11` → `1.26.12` の 1 語）。
  - 設計書: `SUPP-001:2012`（`react-router-dom` → `react-router`）・`DES-005:719`（「v6 が」→ 版に依らない形）・`DES-001:9,120,137,143,161`（Go 1.26.11 → 1.26.12。先例＝`CHANGE-310`）。
  - followup を閉じる候補: `react-router-v7-major-bump` ／ `go-toolchain-1-26-12-stdlib-vulns`（こちらは PR の `security-vuln.yml` の緑を見てから）。
  - `SECURITY.md` の「意図的に開いたままにしている警告」に `postcss-selector-parser` の行が残っているが、容認の表（TSV）には対応する行が無い（本サブの範囲外。触っていない）。
  - §3.6 の stderr の観測。
  - ★（Phase C ・中-2）`docs/instructions/phase5/M52-overview.md:125`（golden の型 17「ライブラリの開発時の告知（React Router の将来のフラグ等。プロセスで 1 回だけ出る）を `console.warn` の記録から除く」）。golden 2 本はこの読み飛ばしをもう持たない（§3.2）。同書は後のサブが写す型の正本なので、直すのは設計卓である。
- **開発者の手番**: PR の作成と `security-vuln.yml` の確認（TSV の変更 ・Go の勧告 5 件）／ 手動確認 (a)〜(d)（§6）／ devContainer の再ビルド（Go 1.26.12）。

（実施の状態＝progress-log への索引行 ・設計伝達レポートの作成は Phase D の事実であり、§9 に書く）

---

## 9. レビューと取り込み

- レビュー: `docs/progress/m70-01-review.md`（`tacpendium-reviewer` で起動＝読み取り専用の定義 ・メインの文脈を引き継がない。報告書の保存は製造）。
- 作業ツリーの指紋: 起動の前 `a41a82ce3affa82bd17cabf53a51c65b2c8a0fb756a88e6dd53e845aae145ace` ＝ 後 `a41a82ce3affa82bd17cabf53a51c65b2c8a0fb756a88e6dd53e845aae145ace`（一致。HEAD `0a8eba7`）。
- 集計: **高 3 ／ 中 3 ／ 低 5 ＝ 全 11 件（ほかに「不明」2 ・範囲外 1）・採用 9 ／ 不採用 1（低-1）／ 設計卓への質問として転記 1（低-5）・「高」の不採用 0 件・再レビュー往復 0 回**（上限 2）。採否と理由はレビュー報告書の末尾「取り込み結果（自動トリアージ）」。
- ★**「高」のうち 2 件は製造では閉じられない**: 高-2（開発者の手動確認 (a)〜(d)＝§6 は「未」のまま）・高-3（PR の `security-vuln.yml`）。どちらも開発者の手番として残っている。**本サブの完了条件（指示書 §7.1-4 ・§0）は、この 2 つが済むまで満たされていない。**
- 取り込みのコミット: `a380f4b`（高-1 ・中-1 の注記 ・低-2）。報告の訂正（中-1 ・中-2 ・中-3 ・低-3 ・低-4）は本報告の各節の「★訂正」「★追記」「★読み方」。

### 9.1 取り込みで確かめたこと（`a380f4b` の上）

- **高-1: ルータを作る所の数**。形に依らず数える読むだけのスクリプト（JSX の開きタグ `<MemoryRouter` ・`<BrowserRouter` と、`React.createElement(MemoryRouter|BrowserRouter, …)` を、改行を挟む形も含めて拾う。コメントの行は除く。各所に `useTransitions` が在るかを見る）:

  ```
  JSX=66 createElement=6 total=72 missing=0
  ```

  ほかの形のルータは無い（`grep -rnE "\b(HashRouter|StaticRouter|RouterProvider|createMemoryRouter|createBrowserRouter|HistoryRouter)\b|<Router\b" web/src` → 当たるのは `linkClick.ts:5` のコメント 1 行だけ）。
- **中-1: 本番の prop を外したときの実ブラウザの動き**。使い捨ての spec（コミットしていない。確かめた後に消した）で、タグで絞った 101 件 ・1 ページ 50 件の 3 ページ目を開き、最後の 1 件を画面から消す、を 5 回くり返した。

  | `main.tsx` | `make e2e-only P="zz-m70-01-last-page-delete-tmp"` | 5 回の結果 |
  |---|---|---|
  | `<BrowserRouter useTransitions={false}>`（今のまま） | `EXIT=0` ・`1 passed (45.0s)` | 5 回とも `page=2` ・「全 100 件中 51〜100 件を表示」 |
  | `<BrowserRouter>`（一時的に外した。ビルドし直されている） | `EXIT=0` ・`1 passed (41.6s)` | 5 回とも `page=2` ・「全 100 件中 51〜100 件を表示」 |

  - ⇒ **実ブラウザ（Chromium）では、prop を外しても「1 ページ目へ飛ぶ」は再現しなかった。** jsdom（Vitest）で赤になるのは、モックの応答がすぐ返り、取り直しの結果の描画が URL の反映（transition）より先に入るためである。実ブラウザでは応答が返る前に URL の反映が終わる。順の保証は無いので「起きうる」が、「起きる」とは言えない（推測: 1 ページ 500 件のような重い描画では起きうる）。
  - 外した `main.tsx` は scratchpad の写しから戻し、`cmp` で一致 ・`grep -c BREAK-CHECK` → 0。
  - 常設の E2E は足していない（prop の有無で結果が変わらないので番人にならない）。`main.tsx` の注記を「確かめたこと ／ 確かめられていないこと」に分けて書き直した。
- **取り込み後の段 (ii)**（`<コマンド> > <ファイル> 2>&1; rc=$?; echo "EXIT=$rc"`）:

  ```
  make test-go-debug   → EXIT=0 ・grep -cE "^--- FAIL" = 0 ・ok 77 パッケージ
  make test-web        → EXIT=0 ・Test Files 343 passed (343) ・Tests 5014 passed (5014)
  cd web && pnpm lint  → EXIT=0
  pnpm typecheck:e2e   → EXIT=0
  pnpm build           → EXIT=0 ・dist/assets/index-C35kvnq7.js 2,401.97 kB（取り込みの前と同じハッシュ＝本番のバンドルは 1 バイトも変わっていない）
  make e2e             → EXIT=0 ・679 passed (16.0m) ・✘ 0 ・E2E ports: free (47390 5273 48390 49390)
  ```

- **stderr の取り直し**（§3.6）: 上の `make test-web` と、続けて回した 2 回（どちらも `EXIT=0` ・343 ファイル ・5014 passed）で、`grep -c "Not implemented"` は 0 ・0 ・0。
- `bash scripts/app-build-supplychain-check.sh` → `EXIT=0` ・`CAUTION`（§7.3 と同じ＝i18next の容認の 1 行 ・govulncheck は `vuln.go.dev` に届かず実行エラー）。

### 9.2 常設の検査（本報告 ・レビュー報告 ・設計伝達レポート ・progress-log を書いた後）

リリース系 5 本を除く全数 23 本。1 本目は `check-artifact-integrity.sh`。各 `bash scripts/<名前>.sh > out 2>&1; echo EXIT=$?`（HEAD `a380f4b` ＋ 未コミットの報告類 4 ファイル）:

```
check-artifact-integrity EXIT=0
check-actions-sha-pin EXIT=0
check-browser-storage-keys EXIT=0
check-change-number-sync EXIT=0
check-code-doc-refs EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-e2e-watch EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-progress-log-index EXIT=0
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-ui-japanese-literals EXIT=0
```

- §7.3 で赤だった `check-doc-refs.sh` は、本報告が在る今は `EXIT=0`。
- 報告類のファイル引数: `bash scripts/check-md-emphasis.sh docs/progress/M70-01-completion-report.md docs/progress/m70-01-review.md docs/handover/design-reports/20261220-m70-01-design-exceptions.md` → `EMPH_EXIT=0`（検出 0 行）。
- 本節 ・§9.3 ・§9.4 を書いた後に、完了報告を入力に取る 3 本と `check-doc-refs.sh`、ファイル引数の `check-md-emphasis.sh` を回し直した → `check-progress-log-index EXIT=0` ・`check-completion-report-md-emphasis EXIT=0` ・`check-doc-inventory EXIT=0`（型に無いファイルなし）・`check-doc-refs EXIT=0` ・`check-md-emphasis`（ファイル引数 3 本）`EXIT=0`。

### 9.3 progress-log の索引行 ・設計伝達レポート

- `docs/progress/progress-log.md` の末尾へ索引行（`### M70-01: …（2026-12-20）`）を追記した。依存の選定理由も同じ項に書いた。直後の `bash scripts/check-progress-log-index.sh` → `EXIT=0`（違反なし）。
- 設計伝達レポート `docs/handover/design-reports/20261220-m70-01-design-exceptions.md` を作成した（§2 の契約違反の独自判断は 0 件。§6 に CHANGE の原稿）。
- 報告類は 1 つのコミットにまとめ、`git push origin claude/serene-ritchie-tj0243` で push する（コミットの SHA と push の結果は、このファイルの外＝完了の連絡に書く。本報告に書くと、書いた時点では予測になるため）。

### 9.4 開発者の手番として残っているもの

1. PR の作成と `security-vuln.yml` の確認（TSV の変更 ／ Go の勧告 5 件が go1.26.12 で消えたか）。赤なら指示書 §0 のとおり Plan の段へ戻る。
2. 手動確認 (a)〜(d)（§6）。★**済んだ**（2026-12-20 ・(a)〜(d) すべて OK）。
3. devContainer の再ビルド（Go 1.26.12）。
4. `useTransitions={false}` の理由の訂正（§1 の★訂正）を踏まえて、決定 2 をそのままにするかの確認。製造の推しは「そのまま」（6 系と同じ順を保つ ・jsdom のテストが本番と同じ更新で走る ・外しても得るものが無い）。
   - ★**決まった**（2026-12-20 ・完了の連絡の後）: 開発者の返答（逐語）＝「残していいかと思っています。」「将来的に修正が必要になるかもしれない課題とは思うので設計卓へ記録はしてもらったほうがいいものという認識でいいですかね？ あってるなら伝達レポートへ記載を」。⇒ 決定 2 は変えない。設計伝達レポート §4-3a に、設計卓が `followup-backlog.md` へ登録する 2 行の原稿（5 フィールド）を書いた。コードの変更は無い。
