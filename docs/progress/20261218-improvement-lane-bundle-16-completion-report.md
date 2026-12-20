# 改善レーン 束 16 完了報告（依存の脆弱性の対処 ・検査の後始末 ・E2E のキャラの引き方 ・古いコメント）

| 項目 | 内容 |
|------|------|
| 作業 ID | `20261218-improvement-lane-bundle-16`（裁定 `D-1437`） |
| 投入プロンプト | `docs/handover/session-prompts/20261218-improvement-lane-bundle-16.md` |
| ブランチ | `claude/magical-allen-eawvi9`（起点 `271683e`＝main。`git status -sb` が `## claude/magical-allen-eawvi9` で始まったため switch しなかった） |
| 追跡 | followup `code-doc-refs-allow-val-pc` ・`e2e-character-lookup-helpers-generic` ・`debug-users-comment-stale-since-m61-01` ／ #1 は Dependabot の 7 件 |
| 前提の確認 | 設計卓＝`grep -n 'D-1437' docs/process/parallel-board.md` → 3 行 ／ `M67-01`＝`VAL-PC01` は `06-validation.md:776` 他 ・`check-code-doc-refs.sh:105` に在った。`check-artifact-integrity.sh` → EXIT=0 ・違反なし |
| 実行環境 | クラウドの container。Go 1.26.11 ・Node 22.23.5 ・pnpm 10.34.8。vuln.go.dev へは proxy が通さない（govulncheck は未走査） |

---

## 0. Plan の承認（引用）

Plan Mode で (a) #1 の勧告の一覧と対処の案 ／ (b) #2 で消す 6 行 ／ (c) #3 の置き換えの一覧 ／ (d) #4 の直す文 を示し、**開発者が承認した**（ExitPlanMode の承認・2026-12-19）。Plan の前に AskUserQuestion で 2 問を問い、開発者の回答は次のとおり（逐語）:

- react-router（6 → 7 のメジャー跨ぎ）を本束で上げるか ⇒ 「**別サブで実施。なおちまちま上げるぐらいなら一気に上げたい。一番いいバージョンを調べて**」
- 同じメジャーの中で直る 3 件（vite ・ws ・semver）を上げるか ⇒ 「**3 件とも上げる**」

4 つとも今も在った（「既に直っていた」ものは無い）。

| # | 結果 | commit |
|---|---|---|
| 1 | vite `^6.4.6` ・ws の override の下限 8.23.0 ・semver の override `^6.3.2` を新設。react-router の新しい 2 件は別サブ（版 ・容認の表とも触らない）。一番いい版の調べは §1.3 | `56410e0` |
| 2 | ALLOW 表から `VAL-PC01`〜`06` の 6 行を消した（14 → 8 件）。検査は緑のまま | `70b440c` |
| 3 | spec ローカルの 8 か所と `characterIdByCode`（呼び手 8 spec）を `support/character.ts` へ。`characterIdByCode` は撤去 | `13fd316` |
| 4 | `internal/api/debug/users.go` のコメントを今の事実へ（コードは不変） | `70b440c` |

---

## 1. #1 Dependabot の high 2 ・moderate 5

### 1.1 突き合わせ（ID で）

開発者が貼った Dependabot の 7 件（2026-12-19）＝`GHSA-x8j4-g9rr-8j87` ・`GHSA-37g9-w4hg-h9qr` ・`GHSA-337j-9hxr-rhxg` ・`GHSA-6jcc-5g8w-32mx` ・`GHSA-6jcc-5g8w-32mx` ・`GHSA-7m2v-44vx-v55w` ・`GHSA-wrjc-x8rr-h8h6`。ローカル＝`bash scripts/app-build-supplychain-check.sh`（着手時 rc=2 ・WAIT）と `pnpm audit --json`。

| ID | 重さ | パッケージ（版） | 経路（audit の paths） | 本番か開発用か | Dependabot | 直る版 | 容認の表 | 対処 |
|---|---|---|---|---|---|---|---|---|
| GHSA-x8j4-g9rr-8j87 | high | react-router 6.30.6 | `.>react-router-dom>react-router` | 本番 | 在る | ≥7.18.3 | 無い | **別サブ**（開発者）。残る |
| GHSA-7m2v-44vx-v55w | moderate | react-router 6.30.6 | 同上 | 本番 | 在る | ≥7.18.3 | 無い | **別サブ**。残る |
| GHSA-wrjc-x8rr-h8h6 | moderate | react-router 6.30.6 | 同上 | 本番 | 在る | ≥7.18.0 | 在る | そのまま |
| GHSA-337j-9hxr-rhxg | moderate | react-router 6.30.6 | 同上 | 本番 | 在る | ≥7.18.0 | 在る | そのまま |
| GHSA-6jcc-5g8w-32mx（×2） | moderate | i18next 23.16.8 | `.>i18next` | 本番 | 在る（package.json と lock で 2 件＝束 15 §2） | ≥26.3.4 | 在る | そのまま |
| GHSA-37g9-w4hg-h9qr | high | ws 8.21.3 | `.>jsdom>ws` | 開発用 | 在る | ≥8.23.0 | 無い | **上げた**（8.23.4） |
| GHSA-p4f5-76q4-ffq7 | **critical** | vite 6.4.5 | `.>vite` | 開発用（直接） | **無い** | ≥6.4.6 | 無い | **上げた**（6.4.6） |
| GHSA-rfgr-cjwv-66j6 | moderate | semver 6.3.1 | `.>@vitejs/plugin-react>@babel/core>semver` | 開発用 | **無い** | ≥6.3.2 | 無い | **上げた**（6.3.2） |

- Dependabot の 7 件の ID はすべてローカルにも出た。**ローカルだけの 2 件**（vite の critical ・semver）は Dependabot の一覧に無い——推測：Dependabot 側の検出がまだ追いついていない（どちらも lock に載る版なので manifest の読み漏れではない）。
- Go 側＝`go mod verify` OK。**govulncheck は回らなかった**（`vuln.go.dev` が proxy で 403）＝「Go に脆弱性が無い」ではない。

### 1.2 入れた変更（`web/package.json` ・lock ・`dependency-pin-ops.md`）

| 対象 | 前 | 後 | 解決版 |
|---|---|---|---|
| `devDependencies.vite` | `^6.4.5` | `^6.4.6` | 6.4.5 → 6.4.6 |
| `pnpm.overrides` ws | `ws@>=8.0.0 <8.21.0` → `>=8.21.0` | `ws@>=8.0.0 <8.23.0` → `>=8.23.0` | 8.21.3 → 8.23.4 |
| `pnpm.overrides` semver | なし | `semver@>=6.0.0 <6.3.2` → `^6.3.2`（6 系に留める＝`@babel/core` の要求 `^6.3.1`。7 系 7.8.6 は当たらない） | 6.3.1 → 6.3.2 |

- `pnpm install` の差＝Packages +6 -6（lock 51 行）。
- 台帳（`docs/process/dependency-pin-ops.md` §2）＝#3 ws の行を更新、#7 semver を追加、版 1.6.0。vite は固定ではないので台帳に載せない。
- 対処の後の `app-build-supplychain-check.sh`＝rc=2 ・WAIT。**残る＝react-router の 2 件（high 1 ・moderate 1）だけ**（critical 0）。容認 3 件はそのまま。

### 1.3 react-router の「一番いい版」（別サブへの申し送り）

`npm view react-router`（2026-12-19）:

| 系 | 最新 | peer | engines | 4 勧告 |
|---|---|---|---|---|
| 7 系（`version-7`） | **7.18.8**（2026-12-16） | `react >=18` ・`react-dom >=18` | node ≥20 | すべて直る（≥7.18.3） |
| 8 系（`latest`） | 8.5.5（2026-12-16） | **`react >=19.2.7`** ・`@types/react >=19.2.0` | node ≥22.22 | 直る |

- アプリは React 18.3.1（`AGENTS.md` §2）⇒ **8 系は React 19 化と同じ手番でしか入らない**。
- **推奨＝7.18.8**（React 18 のまま入る 7 系の最新。`react-router-dom` は 7 系で `react-router` に一本化されるので、import の 112 ファイルの書き換え〔`MemoryRouter` 57 ・`Link` 24 ・`useLocation` 22 ・`Routes`/`Route` 21 ・`useNavigate` 18 ・`useSearchParams` 10 ・`BrowserRouter` 6 ・`useParams` 5 ・`Navigate` 2〕と future flags の確認が要る）。
- 「一気に」を最大にする代案＝**React 19 ＋ react-router 8.5.x を同じサブで**。影響は UI 全体（React 19 の破壊的変更 ・`@types/react` ・テストのライブラリ）に広がる。どちらにするかは開発者の判断 ⇒ §7 原稿 1。**【2026-12-19 決定】開発者が「7.18.8 で起こす」と回答した**（完了報告を書いた後の対話）。


### 1.4 react-router の 2 件の期限つきの容認（2026-12-19・完了報告の後の追加）

開発者の回答＝「**期限つきで容認**」（別サブが入るまでの間）。`scripts/vuln-exclusions.tsv` に 2 行を足した（期限 **2027-01-31**＝はじめは開発者の指定が無かったので次のリリースと別サブの起票を見込んだ約 6 週として置き、**開発者が「2027-01-31 のまま」と確認した**〔2026-12-19〕）:

| ID | 重さ | 容認の理由（要旨。逐語は TSV） | 見直す契機 |
|---|---|---|---|
| GHSA-x8j4-g9rr-8j87 | high | `matchPath` ・`matchRoutes` の ReDoS。アプリは直接呼ばない（`web/src` を grep して 0 件）が `<Routes>` が内部で使う ⇒ 当たる入力は利用者が自分で開く URL の path だけ。手元の 1 人用で Host の許可リストあり（M53-02）＝外から押し込めない | 7.18.8 の別サブが main に入ったら消す |
| GHSA-7m2v-44vx-v55w | moderate | `redirect()` のオープンリダイレクト。`<BrowserRouter>` でデータルータを使わず、`redirect()` を呼ばない（grep 0 件） | 同上 |

- 後の `app-build-supplychain-check.sh`＝**rc=0 ・CAUTION**（除外の一覧に無いもの critical 0 ・high 0 ・moderate 0。CAUTION は govulncheck を回せなかったため）。WAIT は消えた。
- TSV の規則どおり、行を足すことは判定を変えること ⇒ **PR で `security-vuln.yml` を通す**（PR の作成は開発者）。

## 2. #2 `check-code-doc-refs.sh` の ALLOW（`code-doc-refs-allow-val-pc`）

`scripts/check-code-doc-refs.sh:105-110` の `VAL-PC01`〜`VAL-PC06` の 6 行を消した。消した後 `bash scripts/check-code-doc-refs.sh` → **EXIT=0**（「どの種類もベースラインから増えていない(ALLOW 表 8 件)」）。

**ついでに見つけたこと**＝残る ALLOW の `VAL-C26` ・`VAL-C27` の 2 行（「DES-006 へ足したらこの行を消す」）は、`06-validation.md` に `VAL-C26|VAL-C27` が 5 行在る（`CHANGE-322`）。束 15 #1 で消したはずの 2 行に見える——推測：束 15 の消しと M65-01 の行が取り込みで戻った。**範囲外なので触っていない** ⇒ §5 原稿 2。

## 3. #3 汎用のキャラのヘルパ（`e2e-character-lookup-helpers-generic`）

| spec | 前 | 後 | 1 呼び出しあたりの GET |
|---|---|---|---|
| `m55-01`（6 か所）・`m55-04`（4） | ローカルの `character(request, code)` | `characterOf(request, code)`（`nameJa` も使う） | 1 → 1 |
| `m43-13`（2）・`m43-14`（4）・`m43-15`（8） | ローカルの `charId(request, code)` | `characterIdOf(request, code)` | 1 → 1 |
| `m24-01`（3 ＋ 2） | ローカルの `characterId(page, code)` ・`characterName(page, code)` | `characterIdOf(page.request, code)` ・`(await characterOf(page.request, code)).nameJa` | 1 → 1 ／ 1 → 1 |
| `m17-03`（2） | ローカルの `characterIdOf(page, code)` | support の `characterIdOf(page.request, code)` | 1 → 1 |
| `m17-02`（1） | インラインの GET ＋ `idOf` 2 回 | `characterIdsOf(page.request, "ryu", "lily")` | 1 → 1 |
| `characterIdByCode` の呼び手＝`m58-01` ・`m68-01` ・`m44-02` ・`m24-06`（2）・`m44-05` ・`m24-03` ・`m59-02` ・`m58-02`（2） | `support/recipe-view.ts` の `characterIdByCode` | `characterIdOf` | 1 → 1 |

- `characterIdByCode` を `support/recipe-view.ts` から撤去（`grep -rn characterIdByCode web/e2e` → 0 件）。使われなくなった `Page` の import（m24-01）を消した。
- **expect ・テストの意図は変えていない**。エラー文は `characterOf` の文（`character <code> not seeded`）に揃った（テストの中の文＝`D-1410` と同じ扱い）。`m24-01` の `characterName` は `res.ok()` を見ていなかったが、`characterOf` は見る（落ち方が明確になるだけ）。
- プロンプトの一覧に無かった `characterIdByCode` の呼び手（`m68-01` ・`m44-02` ・`m59-02`）も、撤去のため付け替えた。
- 確かめ＝`make e2e` 全数 674 passed（§4）・`pnpm typecheck:e2e` EXIT=0 ・`tsc -p e2e --noEmit --noUnusedLocals` は触った spec で 0 件（既存の `m20-05` ・`m37-01` の 2 件は着手前から）・`check-import-order.sh` EXIT=0。
- **破壊確認**＝`m43-13:101` の `characterIdOf(request, "ken")` を `"no_such_char"` にして `make e2e-only P='m43-13 --retries=0'` → **rc=2 ・2 failed**（`Error: character no_such_char not seeded`＝`support/character.ts:36`）。戻した後の `git status --short` は §3 のコミット前の 22 ファイルだけ（`grep -c no_such_char` → 0）。

## 4. #4 古いコメント（`debug-users-comment-stale-since-m61-01`）

`internal/api/debug/users.go:19` の「★本番には利用者の削除が無い(tags / presets が ON DELETE CASCADE のため＝M22-02)」を、次へ直した（5 行。コードは不変）:

> ★本番の利用者の削除は DELETE /api/users/:id(M61-01＝internal/api/user/delete.go)にある。あちらは自分自身 ・最後の 1 人 ・config の既定のプリセットがその人のカスタムプリセットを指す人を拒み、消す前にスナップショットを取り、子を明示的に消す(recipe_cache のキーの掃除も含む)。本経路はそれらを通さず users の行だけを消す、E2E の後始末の口である。外部キーの子は ON DELETE CASCADE が消すが、recipe_cache のキーは掃除しない。

（文はレビューの低-1 ・低-2 を取り込んだ後のもの）

根拠＝`internal/api/user/routes.go:17`（本番の DELETE）・`internal/api/user/delete.go:17-21,52-55`（自分自身の判定 ・スナップショット）・`internal/service/user/delete.go:24-30`（拒む 3 条件）・`:189-212`（子を明示的に消す・`:193` の `DeletePresetCache`）・users を参照する外部キー 3 本が CASCADE（`migrations/000001:84,93` ・`000018:20`）。

## 5. テスト

基準値は編集の前の木（`git archive 271683e` を scratchpad へ展開し、同じ lock で `pnpm install --frozen-lockfile --offline`）で取った。**作業ツリーで始めた基準取りは、途中で編集 ・`pnpm install` が重なったので止めて捨てた**（`go test ./...` の EXIT=0 だけはその前に取れた）。

| 段 | 着手前 | 後 |
|---|---|---|
| `go test -count=1 ./...` | EXIT=0 | EXIT=0 |
| `go test -count=1 -tags=debug ./...` | EXIT=0 | EXIT=0 |
| `pnpm test --run` | EXIT=0 ・342 files / 5004 tests | EXIT=0 ・342 files / 5004 tests |
| `pnpm lint` | EXIT=0 | EXIT=0 |
| `pnpm typecheck:e2e` | EXIT=0 | EXIT=0 |
| `make e2e`（単独） | **674 passed (14.7m)**（後段の `git リポジトリ内で実行してください` は展開した木が git でないための後片付けの段。テストは全数通過） | **EXIT=0 ・674 passed (15.1m)** ・ports free |
| `check-*.sh` 28 本（integrity を最初に。release の 3 本は `--self-test`） | integrity EXIT=0 | **すべて EXIT=0** |
| `app-build-supplychain-check.sh` | rc=2 WAIT（容認外＝critical 1 ・high 2 ・moderate 2） | rc=2 WAIT（容認外＝high 1 ・moderate 1。react-router のみ） |

- `pnpm typecheck` という script は無い（アプリの型は `pnpm build` の `tsc -b` が見る。`make e2e` が build を通す）。

## 6. `git diff --stat 271683e..13fd316`

```
 docs/process/dependency-pin-ops.md                |  5 ++-
 internal/api/debug/users.go                       |  5 ++-
 scripts/check-code-doc-refs.sh                    |  6 ---
 web/e2e/m17-02-command-index-api.spec.ts          | 18 +++-----
 web/e2e/m17-03-stage2-input.spec.ts               | 18 ++------
 web/e2e/m24-01-character-and-list.spec.ts         | 28 ++++---------
 web/e2e/m24-03-recipe-readability.spec.ts         |  4 +-
 web/e2e/m24-06-import-export-ux.spec.ts           |  5 +--
 web/e2e/m43-13-punish-registration-lock.spec.ts   | 13 ++----
 web/e2e/m43-14-punish-registration-return.spec.ts | 17 +++-----
 web/e2e/m43-15-punish-tree-lane.spec.ts           | 25 ++++-------
 web/e2e/m44-02-list-display.spec.ts               |  4 +-
 web/e2e/m44-05-layout-and-titles.spec.ts          |  5 ++-
 web/e2e/m55-01-punish-move-filter.spec.ts         | 21 ++++------
 web/e2e/m55-04-punish-move-filter-by-type.spec.ts | 17 +++-----
 web/e2e/m58-01-combo-detail-layout.spec.ts        |  5 ++-
 web/e2e/m58-02-editor-recipe-two-column.spec.ts   |  7 ++--
 web/e2e/m59-02-compare-modal-pagination.spec.ts   |  4 +-
 web/e2e/m68-01-recipe-copy.spec.ts                |  5 ++-
 web/e2e/support/recipe-view.ts                    | 13 ------
 web/package.json                                  |  7 ++--
 web/pnpm-lock.yaml                                | 51 ++++++++++++-----------
 22 files changed, 102 insertions(+), 181 deletions(-)
```

`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`migrations/` ・`character_data/` ・`.github/` ・`.claude/` ・`go.mod` ・`go.sum` は 0 行（`scripts/vuln-exclusions.tsv` は完了報告の後に 2 行足した＝§1.4）。

## 7. 申し送り（followup の原稿。設計卓が畳む）

**原稿 1（`react-router-v7-major-bump` の更新）**

| ID | 発生元 | 未解消の理由 | 再開に必要な条件 | 記録日・状態 |
|---|---|---|---|---|
| `react-router-v7-major-bump` | 束 16 #1（Dependabot の GHSA-x8j4-g9rr-8j87 high ・GHSA-7m2v-44vx-v55w moderate。どちらも ≥7.18.3 でしか直らず、容認の表に無い ⇒ `app-build-supplychain-check.sh` は WAIT） | 開発者の判断で別サブ（「ちまちま上げるぐらいなら一気に上げたい。一番いいバージョンを調べて」）。調べ＝§1.3。**推奨 7.18.8**（React 18 のまま。`react-router-dom` → `react-router` 一本化 ・112 ファイル）／ 代案＝React 19 ＋ react-router 8.5.x を同時に | **版は決定済み＝7.18.8**（2026-12-19・開発者「7.18.8 で起こす」。React 18 のまま・8 系 ／ React 19 は採らない）。設計卓がサブを起こす（番号 ・指示書）。**その間の 2 件は期限 2027-01-31 で容認済み**（§1.4・開発者「期限つきで容認」）＝サブが期限までに入らなければ検査が WAIT に戻る | 2026-12-19・未着手（版は決定済み・サブの起票待ち） |

**原稿 2（新規候補・`code-doc-refs-allow-val-c26-c27-reappeared`）**

| ID | 発生元 | 未解消の理由 | 再開に必要な条件 | 記録日・状態 |
|---|---|---|---|---|
| （新規候補） | 束 16 #2 の確かめの途中。`scripts/check-code-doc-refs.sh` の ALLOW に `VAL-C26` ・`VAL-C27` の 2 行が在り、`06-validation.md` には両方の行が在る（束 15 #1 で消したはずの 2 行） | 本束の範囲（`VAL-PC`）の外 | 次の改善レーンの束で 2 行を消し、検査が緑のままであることを示す | 2026-12-19・未着手 |

**原稿 3（情報・レビューの範囲外の指摘）**＝spec の中で 1 キャラだけを自前に引くインラインの箇所が 3 つ残る（`character-default.spec.ts:49` ・`m14-03b-custom-states-realdata.spec.ts:24` ・`m14-03d-manon-seed.spec.ts:27`）。code を引数に取る「ヘルパ」ではないので本束の範囲外。`characterIdOf` ／ `characterOf` へ置き換えられる。

**原稿 4（情報）**＝Dependabot の画面に無い勧告がローカルに先に出ることがある（本束は vite の critical ・semver）。件数で突き合わせると見落とす ⇒ ID で突き合わせる（`E-1020` の補強）。

## 8. レビュー

独立したレビュー（`tacpendium-reviewer`、新しい文脈）を 1 回通した ⇒ `docs/progress/20261218-improvement-lane-bundle-16-review.md`。取り込みは §8.1。

### 8.1 取り込み

指摘＝高 1 ・中 1 ・低 5。取り込みのコミットは `docs(束16)` の 1 本（本報告と同じ手番）。

| 指摘 | 判断 | 処置 |
|---|---|---|
| 高-1 台帳 #3 の解除条件の例が `>=8.21.0` のまま | **採用** | 例を `>=8.23.0` へ。旧の例で外すと GHSA-37g9 が戻ることを注記 |
| 中-1 台帳 #3 の理由に GHSA-37g9 が無い ・状態の日付 | **採用** | 理由の列に GHSA-37g9（high ・`<8.23.0`）を足し、状態を「2026-12-19・束 16 で下限を更新」へ |
| 低-1 users.go の「既定のプリセットを持つ人」が不正確 | **採用** | 「config の既定のプリセットがその人のカスタムプリセットを指す人」へ |
| 低-2 recipe_cache のキーの掃除の違い ・句読点 | **採用** | 「recipe_cache のキーは掃除しない」を足し、文を切り直した |
| 低-3 m24-01 ・m43 ・m55 で GET をさらに減らせる | **不採用** | プロンプトの「送る要求は同じ」を守るため本数は着手前のまま（減らすのは回帰ではないが、本束で示す主張を崩さない）。任意の改善 |
| 低-4 台帳 #7 に `@babel/helper-compilation-targets` が無い ／ ws の置き換え先に上限が無い | **前半を採用 ・後半は不採用** | 引く者に足した。あわせて「不明」の「`@babel/core` 8 系〔semver 7 を引く〕」は一次情報を確かめていないので「`@babel/core` を上げて semver 6 系を引かなくなる」へ弱めた。ws を `^8.23.0` にするのは承認の範囲外（既存の #3 ・#4 の形）＝開発者の判断の材料として本表に残す |
| 低-5 `api-error-message.ts:187` の「Vite 6.4.5」 | **不採用** | 過去の実測の記録。アプリのコードに触れない（プロンプトの範囲外） |

取り込みの後＝`go vet -tags=debug ./internal/api/debug/` OK ・`gofmt -l` 0 件 ・`check-*.sh` 28 本を回し直した（§8.2）。

### 8.2 取り込みの後の検査

`check-*.sh` 28 本（`check-artifact-integrity.sh` を最初に。release の 3 本は `--self-test`。各終了コードは打った直後に変数へ取った）→ **すべて EXIT=0**（`check-progress-log-index.sh` ・`check-doc-inventory.sh` を含む）。変えたのは台帳の文 ・Go のコメントだけなので、段 (ii) は回し直していない（`go vet -tags=debug` ・`gofmt` で足りると判断）。
