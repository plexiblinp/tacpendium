# 設計伝達レポート（例外レポート）: M70-01 react-router を 7.18.8 へ（`react-router-dom` → `react-router`）＋ 追補 A（Go の toolchain を go1.26.12 へ）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code ／ 2026-12-20（実装直後のセッション内で作成） |
| 指示書 | `docs/instructions/M70-01-react-router-v7.md` v1.1.0 |
| 実装コミット | ブランチ `claude/serene-ritchie-tj0243`（起点 `472ff44`）。`66c8124`（react-router）・`246d0f5`（容認の表と記録）・`0e2ca75`（追補 A） ・`0a8eba7`（完了報告）・`a380f4b`（レビューの取り込み）。push は本レポートのコミットの後に行う |
| 関連 | 完了報告 `docs/progress/M70-01-completion-report.md` ／ レビュー `docs/progress/m70-01-review.md` |
| レビューの集計 | 高 3 ／ 中 3 ／ 低 5 ＝ 全 11 件（ほかに「不明」2 ・範囲外 1）・採用 9 ／ 不採用 1（低-1）／ 質問の転記 1（低-5）・「高」の不採用 0 件（高-2 ・高-3 は開発者の手番として残る）・再レビュー往復 0 回（上限 2） |

本書は ①製造が独自に確定した実装仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりの部分は割愛する。**★追補（2026-12-20）: 開発者が `useTransitions={false}` を残すと決め、将来の課題としての記録を求めた ⇒ §4-3a に followup の原稿 2 行。** **最重要は §1-3（ルータに `useTransitions={false}` を付けて v6 と同じ同期の更新に固定した。★「付けないと一覧のページの戻り方が変わる」は jsdom での観測で、実ブラウザでは再現しなかった）と §4-1（Go の勧告 5 件が go1.26.12 で消えたかは PR の `security-vuln.yml` でしか確かめられない）である。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### 1-1 版

- `web/package.json`: `"react-router-dom": "^6.30.6"` → `"react-router": "^7.18.8"`（Plan の決定 1。固定しない）。入った版は 7.18.8。
- 依存の差: −3（`react-router-dom@6.30.6` ・`react-router@6.30.6` ・`@remix-run/router@1.23.4`）＋3（`react-router@7.18.8` ・`cookie@1.1.1` ・`set-cookie-parser@2.7.3`。3 つとも MIT）。ほかの依存の版は動いていない。React は 18.3.1 のまま。
- JS のバンドル: 2,382.90 kB → 2,401.97 kB（+0.8%）。CSS は同じ。

### 1-2 書き換えの数

| 書き換え | 数 | 数えたコマンド |
|---|---|---|
| `react-router-dom` → `react-router` | `web/src` の 116 ファイル ・130 行（import 文 112 ファイル ＋ `vi.mock` ・`importActual`）。`web/e2e` は 0 | 置き換えの後 `grep -rn "react-router-dom" web/src web/e2e/*.ts web/package.json web/pnpm-lock.yaml \| wc -l` → 0 |
| `useTransitions={false}` | **72 か所**（JSX の開きタグ 66＝`<MemoryRouter` 59 ・`<BrowserRouter` 7 ／ `React.createElement(MemoryRouter, …)` 6。本番は `web/src/main.tsx` の 1 か所、テスト 71）。★`createElement` の 6 か所は Phase A で漏れ、レビュー 高-1 を受けて `a380f4b` で足した | 完了報告 §9.1（JSX と `createElement` の両方を拾う検索。72 行 ・付いていない所 0） |
| v6 を名指すコメント | 5 行（`NavigationGuardProvider.tsx` 2 ・`linkClick.ts` 1 ・`ComboDetailPage.tsx` 1 ・`ComboDetailPage.test.tsx` 1） | — |
| golden の読み飛ばしの撤去 | 2 か所（`ComboEditor.golden.test.tsx` ・`SetupEditorPage.golden.test.tsx` の「React Router Future Flag Warning」）。期待値の差は 0 | — |

### 1-3 v7 の違いを吸収した所 ⇒ `DES-005`（画面の移り方）・`SUPP-001`（ルータ）

| v7 の違い | 吸収のしかた |
|---|---|
| ルータの状態の更新が既定で `React.startTransition` に包まれる | **ルータを作る所の全部に `useTransitions={false}` を付けた**（7.18.8 の公開の prop。v6 と同じ同期の更新に戻る）。**確かめたこと**＝jsdom（Vitest）では、付けないとコンボ一覧で「3 ページ目の最後の 1 件を消すと 2 ページ目へ」が 1 ページ目へ飛ぶ（`ComboListPage.tsx` のページの丸めの effect が URL の更新より先に走る。`ComboListPage.inline-edit.test.tsx` の 1 本が赤）。**確かめられていないこと**＝実ブラウザ（Chromium ・1 ページ 50 件）では、`main.tsx` の prop を外しても 5 回とも 2 ページ目へ移った（使い捨ての spec。完了報告 §9.1）。実ブラウザで飛ぶかは描画の重さと応答の速さの競合で、「必ず飛ぶ」とは言えない。`web/src/main.tsx` の注記もこの 2 つに分けて書いた |
| `<Link>` が `data-discover="true"` 属性を出す | そのまま受けた（Plan の決定 6。宣言モードでは使われない属性で、動きは変わらない） |
| `history.state` に `masked` が足される | コードは不変（番人は state を複製して積む。`usr` ・`key` ・`idx` は同じ）。コメントだけ直した |
| `navigate` の別オリジンの拒否 ・`setSearchParams` の関数形の複製 ・`v7_relativeSplatPath` ・`useBlocker` | 当たらない（内部のパスだけ ・自分で複製している ・平らな絶対パスの定義 ・離脱ガードは自前） |

- ★設計書に書くなら「ルータは react-router 7（宣言モード＝`<BrowserRouter>` ＋ `<Routes>`）。`useTransitions={false}` を付けて状態の更新を同期にしている（6 系と同じ順＝URL の反映が先、を保つため）」の 1 文が要る。将来 `useTransitions` の既定へ寄せるなら、`ComboListPage` の丸めの effect の順を先に直す必要がある（§4-3）。

### 1-4 容認の表

- `scripts/vuln-exclusions.tsv` から react-router の 4 行を外した（`GHSA-wrjc-x8rr-h8h6` ・`GHSA-337j-9hxr-rhxg` ・`GHSA-x8j4-g9rr-8j87` ・`GHSA-7m2v-44vx-v55w`）。残る行は `GHSA-6jcc-5g8w-32mx`（i18next）の 1 つ。
- `SECURITY.md` の React Router の 2 行を外した。`docs/process/rules-dependency-policy.md` を 1.7.0 へ（「外した行」の段）。`NOTICE` に 1 行。
- 外した後の `app-build-supplychain-check.sh`: `EXIT=0` ・`CAUTION`（npm の検出は i18next の 1 件だけ。`CAUTION` の残りの理由は govulncheck が `vuln.go.dev` に届かないこと）。

### 1-5 追補 A（Go の toolchain）⇒ `DES-001` §2（先例＝`CHANGE-310`）・`AGENTS.md` §2

- `go.mod` の `toolchain` を `go1.26.12` へ（`go` 行 ・`require` ・`go.sum` は不変）。`.devcontainer/Dockerfile` ・`.devcontainer/devcontainer.json` ・`.devcontainer/mobile-preview/devcontainer.json` ・`DEVELOPMENT.md:9` ・`docs/process/dependency-pin-ops.md`（1.7.0 ・台帳 #2）を揃えた。CI は `go-version-file: go.mod` なので変更なし。
- go1.26.12 で `make test-go-debug` ・`make test-go` ・`make e2e` が緑（完了報告 §7.3）。

---

## §2 契約・設計に反する独自判断

なし（§9.4 の 3 点と、Plan で足した 3 点はすべて開発者が決めた＝§3-1）。

---

## §3 製造の判断

### 3-1 開発者へ確認して確定した点（2026-12-20・Plan の承認＝逐語「Plan を承認」）

| # | 決めること | 決定 |
|---|---|---|
| 1 | 版の書き方 | `^7.18.8` |
| 2 | 既定が変わる所の扱い | `useTransitions={false}` をルータを作る所の全部に（本番 1 ・テスト 71）。★Plan が理由に書いた「付けないと振る舞いの差が出る」は jsdom での観測だった（§1-3）。決定の中身は変えていない。**理由の訂正を伝えた上で、開発者が「残す」と決め直した（2026-12-20＝§4-3a）** |
| 3 | `M69-01` との順 | 解消済み（着手基点の main に入っていた） |
| 4 | `DEVELOPMENT.md:9` の「1.26.11」 | 直す（指示書の「触ってよいもの」に名指しは無い） |
| 5 | `NOTICE` に 1 行 | 足す |
| 6 | `<Link>` の `data-discover` | そのまま受ける |

### 3-2 推測で進めた点（指示書 §9.2）

- 書き換えの手順（`sed` ＋ 行頭の JSX だけへの prop の付与）・コミットの刻み。
- 破壊確認 (1) でガードを外す所＝`NavigationGuardProvider.tsx` の `blocked` の判定（1 か所で全経路が外れる）。
- `ComboListPage` の丸めの effect を v7 の既定に合わせて書き直す案は採らなかった（画面のコードを変えない方を選んだ）。

---

## §4 設計担当が未把握の残課題・申し送り

### 4-1 Go の勧告 5 件は PR の `security-vuln.yml` でしか確かめられない

`GO-2026-7037` ・`7039` ・`7049` ・`7051` ・`7052` が go1.26.12 で消えたかは、クラウドの環境からは確かめていない（`vuln.go.dev` に届かない）。PR の `security-vuln.yml` が緑なら確定、赤なら指示書 §0 のとおり Plan の段に戻って開発者に問う（go1.27.x にするか ・容認するか）。followup `go-toolchain-1-26-12-stdlib-vulns` を閉じるのは緑を見てから。

### 4-2 Vitest 全数の stderr の `window.scrollTo` の未実装の行（レビューの取り込みで出なくなった。原因は未確定）

Phase A の時点では、v7 の Vitest 全数で jsdom の `Error: Not implemented: window.scrollTo`（`useComboEditorTabs.ts:75` の `requestAnimationFrame` の中）が 2 行出ることがあった（v7 の全数 4 回のうち 3 回で 2 行 ／ v6 の全数 3 回は 0 行。v6 の 2 回は `web/` だけの写しでの不完全な対照）。テストの失敗は 0。

レビュー 高-1 の 6 か所（`React.createElement` で作るルータ）へ `useTransitions: false` を足した後は、全数 3 回とも 0 行だった。⇒ 出どころは、v7 の既定の更新で走っていたこの 6 ファイルのどれかだった可能性が高い（推測。どのテストかは突き止めていない。3 回の 0 行は「出ない」の証明ではない）。呼び出し元はルータを通らず、実ブラウザでは同じに呼ばれるので、画面の振る舞いには関わらない。また出るようなら、テストの側で `window.scrollTo` を差し替えるのが手である。

### 4-3 `useTransitions={false}` に頼っている所が画面の 1 か所に在る（新規登録の候補）

`ComboListPage.tsx` のページの丸めの effect は「URL の更新が、取り直しの結果の描画より先に届く」ことに頼っている。jsdom では `useTransitions` を既定に戻すと順が入れ替わって 1 ページ目へ飛ぶ。実ブラウザ（Chromium ・1 ページ 50 件 ・5 回）では入れ替わらなかったが、順の保証は無い（推測: 1 ページ 500 件のような重い描画では起きうる）。react-router の将来の版で opt-out が無くなる ・React 19 ／ 8 系へ上げるときは、先にこの effect を順に頼らない形へ直すのが安全である。

- 本番の 1 行（`main.tsx` の prop）を外しても赤になる E2E は無い（レビュー 中-1）。使い捨ての spec（3 ページ目の最後の 1 件を消す ・5 回）は prop の有無で結果が変わらなかったため、番人にはならず、常設には足していない。「3 ページ以上の最後の 1 件を消す」を実ブラウザで見る常設の E2E も無い（Vitest の 1 本だけ）。
- prop の無いルータをテストに書いても何も止めない（レビュー 低-1）。Phase A で `createElement` の形の 6 か所が漏れたのがその実例である。lint か共通の描画ヘルパで守る案がある。

### 4-3a ★開発者の決定（2026-12-20・完了の連絡の後）＝`useTransitions={false}` は残す。将来の課題として設計卓へ記録する

製造が「理由を訂正した上で（§1-3）、そのまま残してよいか」を問い、開発者が決めた。逐語:

- 「残していいかと思っています。」
- 「将来的に修正が必要になるかもしれない課題とは思うので設計卓へ記録はしてもらったほうがいいものという認識でいいですかね？ あってるなら伝達レポートへ記載を」

⇒ Plan の決定 2 は変えない（ルータを作る所 72 か所の `useTransitions={false}` はそのまま）。§4-3 の中身は「新規登録の候補」ではなく、**開発者が記録を求めた課題**である。設計卓は受理の手番で `followup-backlog.md` へ次の 2 行を登録してほしい（製造は同ファイルを編集しない＝`D-838`。名前は推測）。

**(1) 新規**: `combo-list-page-clamp-depends-on-sync-router-update`（推測の名前）

| フィールド | 内容 |
|---|---|
| ID | `combo-list-page-clamp-depends-on-sync-router-update`（推測の名前） |
| 発生元 | M70-01 ／ 本書 §1-3 ・§4-3 ／ 完了報告 `docs/progress/M70-01-completion-report.md` §9.1 ／ レビュー `docs/progress/m70-01-review.md` 中-1 |
| 未解消の理由 | `web/src/pages/ComboListPage.tsx` のページの丸めの effect（全ページ数より大きいページを 1 ページ目へ寄せる）は、「URL の更新が、一覧の取り直しの結果の描画より先に届く」ことに頼っている。react-router 7 の既定（ルータの状態の更新を `React.startTransition` で包む）ではこの順の保証が無く、jsdom では「3 ページ目の最後の 1 件を消すと 2 ページ目へ」が 1 ページ目へ飛ぶ。いまは `useTransitions={false}`（`web/src/main.tsx` ・テストのルータ 71 か所）で 6 系と同じ順に固定して避けている。実ブラウザ（Chromium ・1 ページ 50 件 ・5 回）では prop を外しても再現しなかった（競合であり「必ず飛ぶ」ではない）。画面のコードを変えるのは本サブの範囲の外（指示書 §4.3＝振る舞いを変えない）だった |
| 再開に必要な条件 | 次のどれかが起きるとき、その前に直す: (a) React 19 ／ react-router 8 系へ上げる ／ (b) react-router が `useTransitions` の opt-out を外す ・非推奨にする ／ (c) データルータ（`createBrowserRouter`）へ移す ／ (d) 実ブラウザで「最後のページの最後の 1 件を消すと 1 ページ目へ飛ぶ」が報告される。直し方の案＝丸めの effect を順に頼らない形にする（削除の後の「1 つ前のページへ」と丸めを 1 つの判定にまとめる等）。あわせて「3 ページ以上の最後の 1 件を消す」を実ブラウザで見る E2E を足す（今は Vitest の 1 本だけ） |
| 記録日・状態 | 2026-12-20 ・未着手（急がない。今は `useTransitions={false}` で避けている） |

**(2) 新規**: `router-use-transitions-prop-unguarded-in-tests`（推測の名前）

| フィールド | 内容 |
|---|---|
| ID | `router-use-transitions-prop-unguarded-in-tests`（推測の名前） |
| 発生元 | M70-01 ／ 本書 §4-3 ／ レビュー `docs/progress/m70-01-review.md` 高-1 ・低-1 |
| 未解消の理由 | テストで `<MemoryRouter>` ・`<BrowserRouter>`（JSX でも `React.createElement` でも）を `useTransitions={false}` 無しで書いても、lint ・型検査 ・テストのどれも止めない。その場合、そのテストだけ本番と違う更新のしかた（7 系の既定）で走る。本サブの Phase A で `createElement` の形の 6 か所が実際に漏れ、レビューで見つかった。守る仕組み（lint の規則か、共通の描画ヘルパ）は新しい仕組みの追加で、本サブの範囲の外と見た（レビュー 低-1 を不採用にした理由）。今の守りは `web/src/main.tsx` の注記「新しくルータを書くテストにも付けること」だけである |
| 再開に必要な条件 | 設計卓が、守り方（ESLint の規則 ／ テスト用の共通の描画ヘルパへの寄せ ／ `scripts/check-*.sh` の 1 本）を決める。(1) を直して `useTransitions={false}` を外せるなら、本項は要らなくなる（その時に閉じる） |
| 記録日・状態 | 2026-12-20 ・未着手 |

### 4-4 `SECURITY.md` の表に `postcss-selector-parser` の行が残っている（本サブの範囲外）

`GHSA-rj75-hqrm-r3gf` の行は、容認の表（TSV）からは 2026-11-28（改善レーン 束 12）に外れている（`rules-dependency-policy.md` の「外した行」）。`SECURITY.md` の「依存の更新で警告が閉じたら、その行は表から外す」に照らすと外す行に見えるが、Dependabot の警告が開いているかどうかを製造は見られないため触っていない。

### 4-5 `docs-map.md` の版の写しが古い

`docs/handover/docs-map.md` の 57 行目（`DEPENDENCY-PIN-OPS` 1.5.1）・770 行目（`RULES-DEPENDENCY-POLICY` 1.5.0）は本サブの前から古く、本サブで 1.7.0 になった。再生成していない（`D-979`）。

### 4-6 開発者の手動確認（指示書 §7.1-4 (a)〜(d)）

未実施（完了報告 §6 に欄を置いた）。(c) の「存在しない URL」は常設のテストが無かった（`router.tsx` の `path="*"` を名指すテストは無い）。使い捨ての spec で v7 の動き（`/combos` へ着く ・履歴は 1 つだけ増える）を見たが、常設のテストは足していない。

### 4-7 `M52-overview.md` の golden の型 17 が古くなった（レビュー 中-2）

`docs/instructions/phase5/M52-overview.md:125`「ライブラリの開発時の告知（React Router の将来のフラグ等。プロセスで 1 回だけ出る）を `console.warn` の記録から除く」。golden 2 本（`ComboEditor.golden.test.tsx` ・`SetupEditorPage.golden.test.tsx`）はこの読み飛ばしをもう持たない（7 系は告知を出さない）。同書は後のサブが写す型の正本なので、「React Router の」の例を外すか「6 系のとき」と書き足すのがよい。

### 4-8 レビューからの質問（低-5）

チェックリスト `docs/instructions/reviews/M70-01-review-checklist.md` §2 の 4 項目め「`go.mod` ・`web/package.json` を変えていないか」は、本サブの目的（指示書 §0 ・§4.1）と逆である。両ファイルとも指示どおりの 1 行だけの変更で、レビューは指摘にしていない。チェックリストの型の側の話として申し送る。

### 4-9 §J の原稿

なし（停止規律の上限には達していない。未解消で残るのは開発者の手番の 2 つ＝§4-1 ・§4-6 で、製造が往復で解く項目ではない）。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 472ff44 -- internal/ migrations/ cmd/ go.sum web/e2e/ docs/design/ docs/handover/ AGENTS.md .github/` が空（`a380f4b` の時点。本レポートのコミットで `docs/handover/design-reports/` に 1 ファイル増える）。
- `go.mod` の差は `toolchain` の 1 行だけ。`web/package.json` の差は react-router の 1 行だけ。
- ルートの定義（`web/src/router.tsx`）・`App.tsx` の `<Navigate>` ・離脱ガードの実装（`NavigationGuardProvider.tsx` はコメント 2 行だけ）・golden の期待値（`*.golden.json`）は不変。
- 件数は基準値と同じ（Go 77 パッケージ ／ Vitest 343 ファイル ・5014 ／ E2E 679）。取り込みの後（`a380f4b`）も同じで、JS のバンドルのハッシュは取り込みの前と同じ（`index-C35kvnq7.js`）。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] `SUPP-001`（`docs/design/supp-001-detailed-design.md:2012`）: 第三者の表の `| ルータ | \`react-router-dom\` | MIT |` → `| ルータ | \`react-router\` | MIT |`（7 系でパッケージが一本化された。ライセンスは MIT のまま）
- [ ] `DES-005`（`docs/design/05-screen-design.md:719`）: 「判定材料は react-router v6 が `history.state` に持つ `idx`」→「判定材料は react-router が `history.state` に持つ `idx`（6 系 ・7 系とも。7 系は `masked` も持つ）」
- [ ] `DES-005` か `SUPP-001` のルータの記述へ: 「react-router 7（宣言モード）。`useTransitions={false}` で状態の更新を同期にしている」（§1-3）
- [ ] `DES-001`（`docs/design/01-tech-stack.md:9,120,137,143,161`）: ビルドに使う Go `1.26.11` → `1.26.12`（追補 A ・`D-1442`。先例＝`CHANGE-310`。理由＝標準ライブラリの勧告 5 件 `GO-2026-7037` ・`7039` ・`7049` ・`7051` ・`7052`）
- [ ] `AGENTS.md` §2（39 行目）: 「devContainer / CI は 1.26.11」→「devContainer / CI は 1.26.12」
- [ ] followup を閉じる: `react-router-v7-major-bump` ／ `go-toolchain-1-26-12-stdlib-vulns`（PR の `security-vuln.yml` の緑を見てから）
- [ ] **followup へ登録する（開発者が記録を求めた＝§4-3a に 5 フィールドの原稿）**: `combo-list-page-clamp-depends-on-sync-router-update` ・`router-use-transitions-prop-unguarded-in-tests`
- [ ] followup へ新規登録の候補: `security-md-postcss-selector-parser-row-stale`（§4-4）・`unknown-url-redirect-no-standing-test`（§4-6）
- [ ] `docs/instructions/phase5/M52-overview.md:125` の golden の型 17 を直す（§4-7）
- マイグレの新規作成: なし。番号は起票時に registry で採番する。

---

## §7 教訓（retrospective 行き）

（親は本節を読まなくてよい。宛先は `retrospective-log` へのバッチ反映で、実施者は設計担当。）

- **メジャー版の更新は、スクラッチの写しで「既定のまま」を先に全数で回すと、変わる所が 1 本の赤として出る。** 移行の手引きの一覧（future flags）からは「どの画面が当たるか」は読めなかったが、写しで import だけを置き換えて Vitest 全数を回すと、当たる所が 1 本の赤（一覧のページの丸め）として出た。Plan の段でこれを示せたので、撤退条件に当たるかどうかを事実で言えた。
- **これから書く報告へのリンクを、先に別の文書へ書くと `check-doc-refs.sh` が赤になる。** `rules-dependency-policy.md` に完了報告へのリンクを書いたコミットの時点では、完了報告がまだ無かった。段 (ii) の常設の検査で 1 本だけ赤になって気づいた。⇒ 報告へのリンクを持つ記述は、報告と同じコミットに入れるか、報告を先に置く。
- **「全部に付けた」を数える検索は、書き方の形を 1 つに決め打ちしない。** 行頭の JSX（`<MemoryRouter`）だけを拾う `grep` で「66 か所 ・付いていない所 0」と書いたが、`React.createElement(MemoryRouter, …)` の 6 か所が漏れていた（レビュー 高-1）。⇒ 識別子の出現（import ・閉じタグ ・コメントを除く）で数え、形ごとの数を足し合わせて突き合わせる。
- **jsdom の赤から「本番で起きる」と書かない。** Vitest の 1 本の赤（モックの応答はマイクロタスクで返る）から「外すと本番で飛ぶ」と Plan ・コードの注記 ・完了報告に書いたが、実ブラウザでは 5 回とも起きなかった（レビュー 中-1）。⇒ 順序の競合は、実ブラウザで外して回すまで「起きうる」としか書けない。観測と推定を分けて書く。
- **Plan に書いた数は、実装の後に数え直して報告で突き合わせる。** Plan は「本番 1 か所とテスト 66 か所」と書いたが、66 は JSX の合計で、ルータを作る所の実数は 72 だった。完了報告で 2 度訂正した。
