# 改善レーン 束 10 完了報告（表の幅の検査を段 (i) へ ・セットプレイの E2E のヘルパの共通化）

| 項目 | 内容 |
|------|------|
| 投入プロンプト | `docs/handover/session-prompts/20261118-improvement-lane-bundle-10.md` 1.0.0（`D-1383`） |
| 着手日 | 2026-11-18 |
| 起点 | `bb1ccd2`（main。束 9 のマージ #508）。着手時は `ea97052` の上にいて束 9 が main に無かったため、開発者へ伝えて止めた。開発者が束 9 をマージした後、`git fetch origin` → `git merge origin/main`（fast-forward `ea97052..bb1ccd2`）。`grep -n 'D-1383' docs/process/parallel-board.md` は 2 行 ／ 束 9 の完了報告は在る ／ `check-artifact-integrity.sh` は「違反なし」 |
| 取り込みの記録 | `git log --oneline -3` ＝ `bb1ccd2 Merge pull request #508 …` ／ `fab3756 Merge branch 'main' into claude/hopeful-goldberg-f4xnhn` ／ `ea97052 Merge pull request #506 …`。`git status --short` は空 |
| 作業ブランチ | `claude/modest-goodall-yugt1f`（セッションの開始時から `claude/` ブランチの上にいた。「`main` ・detached なら `switch -c`」に当たらないため switch していない。push もこのブランチへ） |
| 実行環境 | クラウド（Claude Code on the web） |
| 追跡 | 裁定 `D-1383` ・`D-1372` ・followup `table-width-specs-in-stage-i` ・`setplay-e2e-helpers-duplicated` |

> 武装していない。`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`internal/` ・`cmd/` ・`migrations/` ・`web/src` ・`go.mod` ・`web/package.json` は 0 行（§7）。新しい依存は足していない。`.claude/` も触っていない。

---

## 0. Plan の承認（引用）

Plan Mode で計画（`/root/.claude/plans/nested-sleeping-meerkat.md`）を示し、ExitPlanMode で承認を求めた。判定にかかわる部分を逐語で引く：

> **spec の側の目印**＝冒頭のコメント `// @e2e-watch: combo-table-width`。spec を改名しても目印は spec と一緒に動く。

> **手で一覧を持たない。** `ComboTable.tsx` から import をたどって届く `.tsx` 全部を毎回計算する（`@/` と相対の import を解決。`*.test.*` は除く）。

> **`m48-07-small-screen-fixes` には付けない**：中身はキャラの絞り込み ・方向パッドで、表の幅を測っていない

> **`make test-web-related` の最後で同じ道具を呼び、該当があれば E2E の行を出す**（E2E を走らせはしない。情報として出すだけで、vitest の終了コードは変えない）。

**回答＝計画をそのまま承認（2026-11-18。「User has approved your plan」）。**

計画からの変更（レビューの取り込み＝§9）：
- 監視する `.ts` を 1 本から 3 本へ（`recipeDisplay.ts` ・`features/combo/utils.ts` を足した）。
- `ryuCharacterId` ・`createCombo` は新しいファイルに本体を置かず、既にあった `support/setup-link.ts` を再 export した（本体が同じだった）。
- 検査の種類に [S]（形の違う目印）を足した。

---

## 1. 一覧

| # | 内容 | 結果 |
|---|---|---|
| #1 | 表の幅の検査を段 (i) へ（`table-width-specs-in-stage-i`） | `scripts/e2e-specs-for-files.sh`（部品のファイル → 幅の spec と `make e2e-only` 行）＋ 検査 `scripts/check-e2e-watch.sh`。目印は 4 本。`make test-web-related` の最後でも出る。§2 |
| #2 | セットプレイの E2E のヘルパ（`setplay-e2e-helpers-duplicated`） | 9 本の spec から定義 24 個を消し、`web/e2e/support/setplay-api.ts`（＋ 再 export で `setup-link.ts`）から引く。数えた 24 ＝ 置き換えた 24。§3 |

---

## 2. #1 表の幅の検査を段 (i) へ

### 2.1 作り

- **対応表の正本**＝(1) spec の冒頭の目印 `// @e2e-watch: combo-table-width` ＋ (2) スクリプトの中のグループの表 `GROUPS`（起点の部品 ・名指しの `.ts` ・目印の床）。spec の名前はどこにも書かない。
- **監視するファイル**＝起点 `ComboTable.tsx` から import（`@/` と相対）でたどって届く `.tsx`（テストを除く）＋ 名指しの `.ts` 3 本。今の全数は 14 本（`--list`）：

| 種類 | ファイル |
|---|---|
| 起点から届く `.tsx`（11） | `features/combo/components/` の `ComboTable` ・`ComboTableRow` ・`ComboCard` ・`SetupTreeRow` ・`RecipeText` ／ `features/mycombo/components/MyComboStatusSelect` ／ `features/tag/components/TagBadgeList` ／ `components/ui/` の `table` ・`checkbox` ・`select` ・`badge` |
| 名指しの `.ts`（3） | `constants/combo-list.ts`（列の定義）・`features/combo/recipeDisplay.ts`（レシピの見せ方）・`features/combo/utils.ts`（値の整形） |

- `.tsx` に絞った理由＝`.ts` まで含めると 37 本になり（`lib/utils` ・`browser-storage` ほか）、ほぼ何を触っても幅の spec が出る。
- **一覧のずれ**＝部品が `ComboTable` から import されれば自動で入る。起点 ・名指しの `.ts` が消えれば [R] で赤。

### 2.2 目印を付けた spec（全数＝4 本）

| spec | 何を測るか |
|---|---|
| `m44-02-list-display` | (5) 幅 1280 ・1920 で表が枠に収まる |
| `m56-05-inline-edit-compact` | 幅 1280 でセットプレイを持つ行も一覧 ・マイコンボの表が枠に収まる |
| `m56-03-quick-register` | 簡易登録の面を開いた表が枠に収まる ・スマホで横にはみ出さない |
| `m24-03-recipe-readability` | (6) 一覧（1280/768/390）がページの横へはみ出さない |

- 全数の数え方＝`web/e2e/*.spec.ts` 135 本のうち `scrollWidth` を含む 10 本と `pageOverflowsHorizontally` を含む 2 本を 1 本ずつ読み、コンボの表（一覧 ・マイコンボ）の幅を測るものだけを採った。残りは仮想コントローラ ・ナビ ・設定 ・詳細の幅で、表の部品ではない。
- **★投入プロンプトとの食い違い**：プロンプトは `m48-07-small-screen-fixes` を幅の検査の spec として名指ししているが、**付けていない**。中身はキャラの絞り込みと方向パッドで、`scrollWidth` ・`boundingBox` ・`pageOverflowsHorizontally` のどれも無い。`M56-05` 完了報告の表の行 6 にも「`m48-07-small-screen-fixes` は一覧の幅を見ない」とある。レビューも妥当と判定した。
- 付けたのは冒頭のコメント 3 行（目印 1 行 ＋ 説明 2 行）だけ。測る値 ・幅は変えていない。

### 2.3 検査（`check-e2e-watch.sh` ＝ `e2e-specs-for-files.sh --check`）

| 記号 | 赤にするもの |
|---|---|
| [R] | 起点 ・名指しの `.ts` が無い（部品の改名 ・削除） |
| [F] | 目印の付いた spec が床（4）を割る（spec の削除 ・目印の消失）。ベースライン固定型 |
| [U] | 表に無いグループ名の目印 ・exempt |
| [S] | `@e2e-watch` を含むのに形が違う行（コロンが無い ・後ろに語 ・ブロックコメントの中） |
| [M] | 目印を持つのに幅を測らない（目印が古い） |
| [C] | 目印の無い spec が表の幅を測る形（`locator("table")` ＋ `scrollWidth`）を持つ（付け忘れ）。除くなら `// @e2e-watch-exempt: <グループ> <理由>` |

出力に母数を出す（`E-957` ・`E-962`）：走査 135 本 ・目印 4 本（名前つき）・床 4 ・監視 14 本 ・exempt 0 本 ・候補の形を持たない exempt 0 本。

**着手前の実物で赤になった**（目印を付ける前に `--check` を回した）：`[F] 0 本で floor 4 に届かない` と `[C]` が `m44-02` ・`m56-03` ・`m56-05` の 3 本＝新しく足した幅の spec の付け忘れを [C] が実際に拾う。

### 2.4 段 (i) への入れ方

- `bash scripts/e2e-specs-for-files.sh <触ったファイル>...`：`e2e-specs-for-route.sh` と同じ形の出力で、最終行が `make e2e-only P="…"`。
- **`make test-web-related F=…` の最後で同じ道具を呼ぶ**（E2E は走らせない ・終了コードは vitest のもの）。段 (i) は既に触ったファイルを `F` に渡すので、人が部品と画面の対応を判断しなくても出る。
- 文書＝`rules-work-map.md` 1.4.0（§2.1 の表に行 ・§3.2 に中身 ・§3.3 に箇条）／ `rules-machine-checks.md` 1.13.0（`check-e2e-watch.sh` の行）。

### 2.5 限界（スクリプトの冒頭にも書いた）

- 起点から import で届かないものは出ない：行の中で開くエディタ（`ComboEditor`。`ComboListPage` が render prop で渡す）と、表を載せるページ（ページは `e2e-specs-for-route.sh` の `/combos` 等から引ける）。
- **ロケールの文言（`web/src/locales/*.json`）だけの変更では出ない**。`M56-02` の 63px（操作の列の文言）はこの型。ロケールはほぼ全ての画面の変更で触るため、入れると毎回出て意味を失うと判断した（§8 の原稿 2）。
- [C] は文字列の照合。別の書き方で表の幅を測る spec は、付け忘れても床が割れない限り赤にならない。

---

## 3. #2 セットプレイの E2E のヘルパ

### 3.1 数えた数と置き換えた数

`bb1ccd2` で `^async function <名前>` を数え、本体を空白を畳んだハッシュで同じものの組に分けた。セットプレイの 9 本：

| ヘルパ | 数えた定義 | 置き換えた | 置き場 |
|---|---|---|---|
| `ryuCharacterId` | 9（m19-01/02/03/07 ・m47-03/04/05 ・m54-01/02） | 9 | `setup-link.ts`（`setplay-api.ts` が再 export） |
| `createCombo` | 9（本体 3 種＝m19-01/02/03 ／ m19-07 ／ m47-03/04/05 ・m54-01/02） | 9 | 同上 |
| `moveIdByCode` | 2（m47-04 ・m54-01） | 2 | `setplay-api.ts` |
| `savedStepMoveIds` | 2（同上） | 2 | `setplay-api.ts` |
| `starterMoveId` | 2（m19-03 ・m19-07） | 2 | `setplay-api.ts` |
| **計** | **24** | **24** | — |

- `HEAD` で 9 本の中の同名の定義は 0。消した行のうち `expect(` を含むものは 26 行＝消したヘルパの中の数（9＋9＋2＋2＋4）と一致。`test(` ・`test.describe(` の行は 1 行も消していない（テストの数は不変）。
- **振る舞い**：本体 ・エラー文 ・expect は写しのまま。`createCombo` の 3 種：
  - m19-01/02/03＝そのまま。
  - m47 / m54 系＝写しは KA を常に送る形。呼び出しは全部数値なので送る中身は同じ（JSON のキーの順も同じ）。
  - m19-07＝写しは `(page, cid, memo)` で KA 40 を固定。呼び出し 3 か所を `createCombo(page, cid, 40, memo)` にした（JSON のキーの順だけ変わる。中身は同じ）。
- 使わなくなった `minimalDraftSteps` の import と、4 本の `type Page` の import を消した。
- **対象外**（投入プロンプトの「やらないこと」）：m12-06 ・m23-0x の `ryuCharacterId`（本体が違う）と、ほかの 14 種の `createCombo`。§8 の原稿 3。

---

## 4. テスト

### 4.1 基準値（編集の前）

`make e2e-only P="<セットプレイ 9 本> m44-02-list-display m56-03-quick-register m56-05-inline-edit-compact m24-03-recipe-readability"` → **EXIT=0 ・56 passed（1.8m）**。

### 4.2 置き換えた spec

| いつ | 結果 |
|---|---|
| #2 の直後（`5b9d2c8` の後） | 同じ 13 本 → **EXIT=0 ・56 passed（1.6m）** |
| レビューの取り込みの後（`7d83aaa`） | 同じ 13 本 → **EXIT=0 ・56 passed（1.4m）** |

### 4.3 段 (ii)＝`make e2e`（全数。単独で回した＝`E-976`）

| いつ | 結果 |
|---|---|
| 取り込みの前（`bc6fbf9`） | **EXIT=0 ・639 passed（11.0m）**・`E2E ports: free` |
| 取り込みの後（`7d83aaa`） | **EXIT=0 ・639 passed（10.7m）**・`E2E ports: free` |

### 4.4 型検査 ・常設の検査

- `cd web && pnpm typecheck:e2e` → EXIT=0（#2 の後 ・取り込みの後）。
- `bash scripts/check-artifact-integrity.sh` を 1 本目に → **1 回目は赤**＝`check-e2e-watch.sh の --self-test が「自己検査: 合格」を出力しない`。その語を出すように直した（`bc6fbf9`）→ 「違反なし」。
- `scripts/check-*.sh` の全数（リリース系 5 本を除く 23 本）→ すべて EXIT=0（取り込みの後に回し直した）。`check-e2e-watch.sh` は「違反なし」（135 本 ・目印 4 ・監視 14）。
- `bash scripts/check-e2e-watch.sh --self-test` → **陽性 8 ・陰性 11 ・不合格 0 ・自己検査: 合格**（取り込みの後）。
- Go ・Vitest の全数は回していない＝`git diff --stat bb1ccd2..HEAD -- web/src internal/ cmd/ migrations/` は空（触ったのは `web/e2e/`・`scripts/`・`Makefile`・`docs/`）。Vitest は `make test-web-related` を回した（§4.6）。

### 4.5 `e2e-specs-for-route.sh` の回帰

`bb1ccd2` の `web/e2e` ・`router.tsx` ・スクリプトを `git archive` で取り出し、`/combos` ・`/combos/:id` ・`/combos/new` ・`/mycombo` の出力を今のものと比べた → 4 つとも同じ（該当 41 ・44 ・48 ・9 本）。目印のコメントと消したヘルパは、ルートのリテラルを持たない。

### 4.6 `make test-web-related`（`5b9d2c8` の時点）

```
$ make test-web-related F=src/features/combo/components/ComboTableRow.tsx  → EXIT=0
 Test Files  10 passed (10)
      Tests  146 passed (146)
--- E2E(部品から引く。scripts/e2e-specs-for-files.sh。走らせはしない) ---
# 入力: web/src/features/combo/components/ComboTableRow.tsx
# 該当 4 本(部品のグループから)
m24-03-recipe-readability.spec.ts	combo-table-width ← ComboTableRow.tsx
m44-02-list-display.spec.ts	combo-table-width ← ComboTableRow.tsx
m56-03-quick-register.spec.ts	combo-table-width ← ComboTableRow.tsx
m56-05-inline-edit-compact.spec.ts	combo-table-width ← ComboTableRow.tsx
make e2e-only P="m24-03-recipe-readability.spec.ts m44-02-list-display.spec.ts m56-03-quick-register.spec.ts m56-05-inline-edit-compact.spec.ts"

$ make test-web-related F=src/does-not-exist.ts  → EXIT=2(vitest の「1 件も当たらない」の赤がそのまま残る)
# 該当 0 本(監視する部品に触れていない)。画面から引くのは e2e-specs-for-route.sh
make: *** [Makefile:201: test-web-related] Error 1
```

取り込みの後（`7d83aaa`）の道具だけの出力も同じ 4 本。`web/src/locales/ja.json` ・`ComboEditor.tsx` → 該当 0 本（§2.5 の限界どおり）。

### 4.7 破壊確認（すべて戻した）

| # | 壊し方 | 結果 |
|---|---|---|
| 1a | 共有の表の部品 `ComboTableRow.tsx` を入力にする | 幅の spec 4 本と `make e2e-only` 行が出る（§4.6） |
| 1b | `m44-02` の目印を一時的に外す | `check-e2e-watch.sh` EXIT=1＝`[F] 3 本で floor 4 に届かない` ＋ `[C] m44-02-list-display.spec.ts …目印が無い` |
| 1c | `ComboTable.tsx` を一時的に別の場所へ移す（部品の改名の想定） | `check-e2e-watch.sh` EXIT=1＝`[R] …ComboTable.tsx が無い`。道具は EXIT=2 で止まる（黙って 0 本にしない） |
| 1d | `m44-02` を一時的に改名する | 緑のまま（目印が spec と一緒に動き、`m44-02-renamed.spec.ts` として数えた） |
| 2a | `setplay-api.ts` の `ryuCharacterId` の code を `"ryu-BREAK"` に（#2 の直後） | 9 本 → **EXIT=2 ・39 failed**。9 本すべてに ✘ |
| 2b | 再 export に変えた後、`setup-link.ts` の同じ箇所を `"ryu-BREAK"` に | 9 本 → **EXIT=2 ・39 failed**。9 本すべてに ✘ |

戻した後の `git status --short`：

```
（1a〜1d の後）
 M scripts/e2e-specs-for-files.sh        ← 自己検査の語の直し(bc6fbf9 でコミット)。壊した箇所ではない
（2b の後）
 M web/e2e/support/setplay-api.ts        ← 中-1 の取り込み(7d83aaa でコミット)。setup-link.ts は戻って出ていない
```

---

## 5. 文書

| ファイル | 変えたこと |
|---|---|
| `docs/process/rules-work-map.md` 1.3.0 → **1.4.0** | §2.1 の表に「E2E（部品から）」の行 ／ §3.2 に `test-web-related` の新しい中身 ／ §3.3 に部品から引く箇条（出ないもの＝ロケール ・エディタ ・名指しの外の `.ts`） |
| `docs/process/rules-machine-checks.md` 1.12.0 → **1.13.0** | `scripts/check-e2e-watch.sh` の行 |

---

## 6. `Makefile`

`test-web-related` のレシピ：vitest の後に `bash scripts/e2e-specs-for-files.sh $(F)` を呼ぶ。`rc=0; (cd web && pnpm exec vitest related …) || rc=$$?; …; exit $$rc` で vitest の終了コードを保つ。道具が引けなかったときは標準エラーに案内を出し、落とさない。出力は §4.6。

---

## 7. `git diff --stat`（起点 `bb1ccd2` から。本報告 ・progress-log を除く。レビューの取り込みの後）

```
 Makefile                                           |  10 +-
 docs/process/rules-machine-checks.md               |   3 +-
 docs/process/rules-work-map.md                     |   6 +-
 .../20261118-improvement-lane-bundle-10-review.md  | 115 ++++++
 scripts/check-e2e-watch.sh                         |  22 ++
 scripts/e2e-specs-for-files.sh                     | 389 +++++++++++++++++++++
 web/e2e/m19-01-setplay-suggestion.spec.ts          |  32 +-
 web/e2e/m19-02-suggestion-refinement.spec.ts       |  32 +-
 web/e2e/m19-03-setup-results.spec.ts               |  38 +-
 web/e2e/m19-07-setup-conditions.spec.ts            |  40 +--
 web/e2e/m24-03-recipe-readability.spec.ts          |   4 +
 web/e2e/m44-02-list-display.spec.ts                |   4 +
 .../m47-03-suggestion-cancel-and-warning.spec.ts   |  19 +-
 web/e2e/m47-04-filler-only-and-safe-jump.spec.ts   |  40 +--
 web/e2e/m47-05-suggestion-filters.spec.ts          |  19 +-
 web/e2e/m54-01-safe-jump-mode.spec.ts              |  40 +--
 web/e2e/m54-02-setplay-twin-ui.spec.ts             |  19 +-
 web/e2e/m56-03-quick-register.spec.ts              |   4 +
 web/e2e/m56-05-inline-edit-compact.spec.ts         |   4 +
 web/e2e/support/setplay-api.ts                     |  46 +++
 20 files changed, 619 insertions(+), 267 deletions(-)
```

`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`internal/` ・`cmd/` ・`migrations/` ・`web/src` ・`go.mod` ・`web/package.json` ・`.claude/` は 0 行（下の `git diff --stat` に出ない）。

---

## 8. 申し送り（followup の原稿。設計卓が畳む）

| 原稿 | 内容 | 宛先 | 状態 |
|---|---|---|---|
| 1 `check-e2e-watch-not-wired` | `scripts/check-e2e-watch.sh` を CI（`pr-checks.yml` の「呼ばれない検査」の段）と Stop フック（`stop-checks.sh` の `web/` が変わったときの組）につなぐ。本束は `.github/` ・`.claude/` を触らない範囲だった | 改善レーン | 未着手 |
| 2 `table-width-locale-changes-unwatched` | ロケールの文言だけの変更（`M56-02` の 63px の型）では幅の spec が出ない。入れると毎回出るので外した。キーの単位で「表に出る文言」を引けるかを判断する | 改善レーン（低） | 未着手 |
| 3 `ryu-character-id-other-specs` | m12-06 ・m23-01〜09 の 9 本が持つ `ryuCharacterId`（本体が違う型）と、ほかの spec の `createCombo` 14 種の共通化。本束の対象外 | 改善レーン（低） | 未着手 |

---

## 9. レビュー

独立したレビューを 1 回通した（`tacpendium-reviewer`。報告＝`docs/progress/20261118-improvement-lane-bundle-10-review.md`。**高 0 ・中 4 ・低 5**）。全件採用（「高」の不採用は 0）。

| # | 指摘 | 取り込み |
|---|---|---|
| 中-1 | `setup-link.ts` に同じ `ryuCharacterId` ・`createCombo` が既にある | 採用。`setplay-api.ts` から再 export（`7d83aaa`）。破壊確認 2b を `setup-link.ts` で回し直した |
| 中-2 | 形の違う目印が黙って外れる | 採用。[S] を足し、陰性 3 本（コロン無し ・後ろに語 ・ブロックコメント）と CRLF の陽性 1 本（`6ad7ed2`） |
| 中-3 | ロケールとレシピの見せ方の `.ts` が監視の外 | 採用。`recipeDisplay.ts` ・`utils.ts` を名指しに足した。ロケールは限界に明記し原稿 2 へ（`6ad7ed2`） |
| 中-4 | `rules-work-map.md` §3.2 の「中身は」が古い | 採用（`6ad7ed2`） |
| 低-1 | 限界の「再 export の * は追わない」が実装と違う | 採用。「動的 import ・require は追わない」へ |
| 低-2 | import の正規表現が文字列の中の from に釣られる | 採用。行頭の文ごとに `;` まで切り出す形へ。陽性 1 本（P8） |
| 低-3 | 同じ spec の目印 2 行で床を 2 と数える | 採用。1 本と数える。陰性 1 本（N10） |
| 低-4 | 古い exempt を見ない | 採用。未知のグループの exempt は [U]（陰性 N11）、候補の形を持たない exempt は件数を出す |
| 低-5 | 「そのまま移した」は厳密には違う | 採用。冒頭のコメントを実態どおりに |

---

## 10. `/sync_codex_config to-codex` の要否

**不要**。`.claude/`（commands ・hooks ・settings）と `AGENTS.md` を変えていない。`scripts/` の新しい検査は Codex からも普通に呼べる。

---

## 追補 A（2026-11-18。#A1 検査をつなぐ ・#A2 picomatch ・#A3 減少時の出力）

開発者の指示（2026-11-18）で、束 10 の後に 3 件を足した。PR #509 は開発者が一度取り下げた。起点＝`23d15c4`（束 10 本体の最後）。追跡＝followup `check-e2e-watch-not-wired`（束 10 の申し送り 1）・`picomatch-redos-ghsa-fc5q`（`D-1387`）・`baseline-update-message-same-type`（束 9 の申し送り）。

### A.0 Plan の承認（引用）

Plan Mode で計画（`/root/.claude/plans/nested-sleeping-meerkat.md` を追補の内容へ書き換えた）を示し、ExitPlanMode で承認を求めた。判定にかかわる部分を逐語で引く：

> 前提の道具：`check-e2e-watch` は python3 の標準ライブラリだけを使う（glob ・re ・tempfile）。今の前提の step（python3 3.11 以上）で足りるので、step は足さない。

> 3. lockfile の更新では上げられない（直った版が無い）。override も同じ ⇒ lockfile ・package.json は変えない。⇒ 段 (ii) の全数は要らない（lockfile を変えないため）。
> 4. **開発者の決定（2026-11-18 の AskUserQuestion）＝期限つきで除外、期限は 1 か月＝2026-12-18**

**回答＝計画をそのまま承認（2026-11-18。「User has approved your plan」）。**

Plan の前に AskUserQuestion で 2 回問うた：
1. picomatch の扱い → 回答「推しの期限付き除外。ただし期限 2 月は過剰な可能性がある。どれぐらいで対応されるか予想はしたい。」
2. 修正の見通しを調べて示したうえで期限 → 回答「1 か月＝2026-12-18（推し）」。

### A.1 #A1 `check-e2e-watch.sh` をつなぐ（`f9bc2d7`）

| 場所 | 変えたこと |
|---|---|
| `.github/workflows/pr-checks.yml` | 「呼ばれない検査」の段の配列に `check-e2e-watch` を足して **9 本**。step の名前 ・コメント ・summary の見出し ・`9 本とも EXIT=0` ・前提の step の `::error::`（「9 本のうち 6 本が未実行」）を 9 本へ。赤で止める ・EXIT=2 も赤 ・1 本の赤で残りを止めない形は今のまま |
| 前提の道具 | **step は足していない**。`check-e2e-watch` は python3 の標準ライブラリ（glob ・re ・tempfile ・shutil）だけで走り、既存の前提の step（python3 3.11 以上）で足りる |
| `.claude/hooks/stop-checks.sh` | `WEB=(…)` に `check-e2e-watch`（`web/` が変わったときの組＝4 → 5 本）。`--self-test` の「web/ が変わったら WEB の検査を足す」に `check-e2e-watch.sh` が結果ファイルに並ぶことを足し、「migrations/ が変わったら」には並ばないことを足した |
| `docs/process/rules-machine-checks.md` 1.13.0 → **1.14.0** | 段の注記（8 → 9 本 ・対象 ・job summary ・前提 ・時間 ・Stop フックと重なる内訳 ・マージの前に回す本数）・Stop フックの行（`web/` の組 4 → 5 本）・`check-e2e-watch.sh` の行（「まだつないでいない」→ 結線の記述） |

- 9 本の時間（手元）：計 約 2.6 秒（ワークフローの `run:` を切り出して回した各本の ms の和。`check-e2e-watch` は 0.1 秒弱。レビュー低-1 で 3 か所の値を揃えた）。
- shellcheck 0.11.0（`-S warning`。CI の job `lint` と同じ版 ・同じ sha256 で取った）→ 65 本 **EXIT=0**。actionlint 1.7.12（同）→ **EXIT=0**。zizmor は回していない（venv が要る。変えたのは `run:` の配列と文言だけ）。
- `stop-checks.sh --self-test`：**合格**。**`WEB` から `check-e2e-watch` を一時的に外すと「自己検査: **不合格**」・EXIT=1**（足したケースが外れを捕まえる。すぐ戻した）。

### A.2 #A2 picomatch（GHSA-fc5q-39xc-vjpf）（`ec5dfbe`）

**`cd web && pnpm why picomatch`（逐語）**

```
picomatch@2.3.2
├─┬ anymatch@3.1.3
│ └─┬ chokidar@3.6.0
│   └─┬ tailwindcss@3.4.19
│     ├── tacpendium-web (devDependencies)
│     └─┬ tailwindcss-animate@1.0.7
│       └── tacpendium-web (dependencies)
├─┬ micromatch@4.0.8
│ ├─┬ fast-glob@3.3.3
│ │ └── tailwindcss@3.4.19 [deduped]
│ └── tailwindcss@3.4.19 [deduped]
└─┬ readdirp@3.6.0
  └── chokidar@3.6.0 [deduped]

picomatch@4.0.7
├─┬ fdir@6.5.0
│ ├─┬ tinyglobby@0.2.17
│ │ ├─┬ sucrase@3.35.1
│ │ │ └─┬ tailwindcss@3.4.19
│ │ │   ├── tacpendium-web (devDependencies)
│ │ │   └─┬ tailwindcss-animate@1.0.7
│ │ │     └── tacpendium-web (dependencies)
│ │ ├─┬ vite@6.4.5
│ │ │ ├─┬ @vitejs/plugin-react@4.7.0
│ │ │ │ └── tacpendium-web (devDependencies)
│ │ │ ├─┬ @vitest/mocker@4.1.12
│ │ │ │ └─┬ vitest@4.1.12
│ │ │ │   ├─┬ @vitest/coverage-v8@4.1.12
│ │ │ │   │ ├── tacpendium-web (devDependencies)
│ │ │ │   │ └── vitest@4.1.12 [circular]
│ │ │ │   └── tacpendium-web (devDependencies)
│ │ │ ├── tacpendium-web (devDependencies)
│ │ │ └── vitest@4.1.12 [deduped]
│ │ └── vitest@4.1.12 [deduped]
│ └── vite@6.4.5 [deduped]
├── tinyglobby@0.2.17 [deduped]
├── vite@6.4.5 [deduped]
└── vitest@4.1.12 [deduped]

Found 2 versions of picomatch
```

**親は開発の道具だけか**：はい。2 版とも、根は `tailwindcss` ・`vite` ・`vitest` ・`@vitejs/plugin-react` ・`@vitest/coverage-v8`（すべて devDependencies）。例外の見かけは `tailwindcss-animate`（`dependencies` に在る）だが、tailwind のプラグインでビルドのときに読まれるだけで、配る JS には入らない（次の grep で確かめた）。

**`web/dist` に入っていないか**：`cd web && pnpm build`（EXIT=0）→ `grep -rl picomatch web/dist` → **一致なし（EXIT=1）**。親の `micromatch` ・`anymatch` ・`tinyglobby` ・`fdir` も一致なし。`web/dist` は 5 ファイル（`index.html` ・`theme-init.js` ・`assets/` ・`.gitkeep`）。⇒ Go の埋め込みで配る画面には入らない。

**渡すパターン**：自分たちの設定の glob＝`tailwind.config` の `content: ["./index.html", "./src/**/*.{ts,tsx,html}"]`、`vite.config.ts` の vitest の `include` ・`exclude`。**加えて vite の開発サーバの `server.fs.deny` の既定**（`.env` ・`*.{crt,pem}` ・`**/.git/**` 等）も picomatch でコンパイルされ、HTTP の要求から作ったパスがそれに照らされる（レビュー中-1。vite 6.4.5 の実物）。勧告の型はパターン側（single-branch repeated extglobs）で、どのパターンも extglob（`+(` 等）を含まない。外から変えられるのは開発サーバ（localhost）で照らされるパスの側だけ。配る本体（Go の埋め込み）には picomatch が無い。⇒ 設計卓の見立て（推測）は結論として実物と合う（「パターンを渡すのは開発者の設定だけ」は vite の既定を足して正確になる）。

**上げられるか**：**上げられない**。`pnpm audit` の勧告は「影響 `<=4.0.7` ・直った版 `<0.0.0`（＝無い）」、レジストリの `latest` も 4.0.7（2026-08-24）。lockfile の更新でも `pnpm.overrides` でも行き先が無い ⇒ lockfile ・`package.json` は変えていない（段 (ii) の全数は不要）。

**修正の見通し（開発者が「予想はしたい」とした。2026-11-18 に調べた）**

| 材料 | 事実 |
|---|---|
| 勧告 | 2026-10-19 公開 ・11-17 更新。CVSS v4 8.7（可用性だけ）。直った版＝なし |
| 候補の修正 | 上流の PR #194 は未マージ。作者自身が「セキュリティの修正ではない」と書き、勧告の例の `+(*a)` はこの PR でも直らないと書いている。11-18 に「マージの予定は？」の問いがあり、返事は無い |
| リリースの間隔 | 53〜101 日。最後は 4.0.7（8-24・86 日前）。前回のセキュリティ修正（3-23）は 4.x ・3.x ・2.x を同じ日にまとめて出した |
| 結論 | 予想できない。数週で出る根拠は無い ⇒ 期限は短く切る（1 か月）。他のプロジェクトにも 2026-12-18 で期限を切った例がある |

**除外の一覧に足した行**（`scripts/vuln-exclusions.tsv`。8 列 ・タブ区切り）：id `GHSA-fc5q-39xc-vjpf` ／ npm ／ picomatch 2.3.2 ・4.0.7（開発の道具の推移依存。`tailwindcss-animate` の注記つき）／ high ／ 理由（直った版が無い ・`web/dist` に入らない ・パターンは自分たちの glob と vite の `server.fs.deny` の既定だけで extglob 無し ・外から変えられるのは開発サーバで照らされるパスだけ）／ 見直す契機（直った版〔4.0.8 以上〕が出たら lockfile で上げて行を消す。期限が来たら上流を見直す）／ 2026-11-18 ／ **expires 2026-12-18**。

**`/app_build_check`（`bash scripts/app-build-supplychain-check.sh`）の判定**

| いつ | 判定 | 内訳 |
|---|---|---|
| 行を足す前 | **WAIT**（EXIT=2） | 除外の一覧に無いもの high=1（picomatch）。除外した 3 件（react-router 2 ・postcss-selector-parser） |
| 行を足した後 | **CAUTION**（EXIT=0） | 除外の一覧に無いもの 0。除外した 4 件。CAUTION の理由は govulncheck が `vuln.go.dev` に届かなかった（`Forbidden`＝このクラウドの網の制限。Go の整合性 `go mod verify` は OK）。手元 ・CI の `security-vuln.yml` では govulncheck が走る |
| `APP_CHECK_TODAY=2026-12-18` | CAUTION | 期限の当日はまだ有効 |
| `APP_CHECK_TODAY=2026-12-19` | **WAIT**（EXIT=2） | 「期限切れの除外: GHSA-fc5q-39xc-vjpf（期限 2026-12-18）→ 除外を外して判定した」＝期限が来たら黙って隠れたままにならない |

`--self-test` → `17 passed / 0 failed`。

### A.3 #A3 減少時の出力を 4 行へ（`837d62c`）

`check-enum-sync.sh`（`BASELINE_SCATTER`）・`check-instruction-format.sh`（`BASELINE_FORBIDDEN` ・`BASELINE_CHECKLIST_MISMATCH`）の 3 か所を、`check-import-order.sh`（束 4）・`check-md-emphasis.sh`（束 9）と同じ 4 行にした。「…へ更新してよい」は消した。

減少の分岐を実際に通した出力（定数を一時的に上げて回し、すぐ戻した。戻した後の定数は 23 ・0 ・0）：

```
$ bash scripts/check-enum-sync.sh   (BASELINE_SCATTER を 23 → 25 にした状態。EXIT=0)
結果: ベースラインから 2 件減少
    → ★レーン(worktree / ブランチ)の作業中は BASELINE_SCATTER を下げないこと。
      並走レーンが足したぶんが見えず、マージした瞬間にずれる(D-388 ・D-335)。
      下げるのは並走レーンが無い手番で、作業ツリー全体を 23 と測ったときだけ。

$ bash scripts/check-instruction-format.sh   (BASELINE_FORBIDDEN 0 → 2 ・BASELINE_CHECKLIST_MISMATCH 0 → 3。EXIT=0)
OK  ベースラインから 2 件減少
    → ★レーン(worktree / ブランチ)の作業中は BASELINE_FORBIDDEN を下げないこと。
      並走レーンが足したぶんが見えず、マージした瞬間にずれる(D-388 ・D-335)。
      下げるのは並走レーンが無い手番で、作業ツリー全体を 0 と測ったときだけ。
OK  ベースラインから 3 件減少
    → ★レーン(worktree / ブランチ)の作業中は BASELINE_CHECKLIST_MISMATCH を下げないこと。
      並走レーンが足したぶんが見えず、マージした瞬間にずれる(D-388 ・D-335)。
      下げるのは並走レーンが無い手番で、作業ツリー全体を 0 と測ったときだけ。
```

`--self-test` → 2 本とも「自己検査: 合格(陽性は赤・陰性は緑)」。

### A.4 テスト

- `bash scripts/check-artifact-integrity.sh` を 1 本目に → 「違反なし」。`scripts/check-*.sh` の全数（リリース系 5 本を除く 23 本）→ すべて EXIT=0。
- `bash .claude/hooks/stop-checks.sh --self-test` → 合格。`check-e2e-watch.sh --self-test` → 合格（本体は変えていない）。
- shellcheck ・actionlint → EXIT=0（A.1）。
- Go ・Vitest ・E2E は回していない＝ソース（`internal/` ・`cmd/` ・`migrations/` ・`web/src` ・`web/e2e`）と lockfile は 0 行（A.7）。

### A.5 破壊確認（#A1。すべて戻した）

`m44-02` の目印を一時的に外し（`check-e2e-watch` だけが赤になる）、`pr-checks.yml` の 9 本の step の `run:` を**ワークフローのファイルから機械で切り出して**そのまま `bash -e` で回した（`GITHUB_STEP_SUMMARY` は一時ファイル）。

| 状態 | 結果 |
|---|---|
| 壊す前 | **EXIT=0** ・9 本とも EXIT=0 ・最後に `9 本とも EXIT=0` |
| `m44-02` の目印を外す | **EXIT=1** ・`check-e2e-watch: EXIT=1` ・`::error::check-e2e-watch が EXIT=1(2 は前提の道具の不在＝未実行。緑ではない)` ・`赤: check-e2e-watch(EXIT=1)` ・summary の表に `` | `check-e2e-watch` | 1 | 78 | ``。他の 8 本は回り切って EXIT=0 |
| 同じ状態で Stop フック | **EXIT=2**（差し戻し）・結果ファイルに `` | `bash scripts/check-e2e-watch.sh` | 1 | 結果: 違反 2 件 | `` |

戻した後の `git status --short`（目印は戻り、残るのは #A1 の 3 ファイルだけ＝その後 `f9bc2d7` でコミット）：

```
 M .claude/hooks/stop-checks.sh
 M .github/workflows/pr-checks.yml
 M docs/process/rules-machine-checks.md
```

### A.6 `/sync_codex_config to-codex` の要否

**不要**。`.claude/hooks/stop-checks.sh` を変えたが、Codex の `.codex/hooks.json` の Stop は `stop-test.sh` ・`merge-state-check.sh` だけを呼び、`stop-checks.sh` を呼ばない（束 8b の完了報告 §H のとおり Codex の Stop には足していない）。`.claude/settings.json` ・commands ・`AGENTS.md` は変えていない。

### A.7 `git diff --stat 23d15c4..HEAD`（本報告 ・progress-log ・review を除く）

（取り込みのコミットの前の値。取り込みで変えたファイルは A.9）

```
 .claude/hooks/stop-checks.sh         |  7 ++++---
 .github/workflows/pr-checks.yml      | 28 +++++++++++++++-------------
 docs/process/rules-machine-checks.md | 20 ++++++++++----------
 scripts/check-enum-sync.sh           |  7 ++++++-
 scripts/check-instruction-format.sh  | 12 ++++++++++--
 scripts/vuln-exclusions.tsv          |  1 +
 6 files changed, 46 insertions(+), 29 deletions(-)
```

`git diff --stat 23d15c4..HEAD -- web/ internal/ cmd/ migrations/ go.mod go.sum` の出力（空であること＝rules-work-map §2.4）：

```
(空)
```

`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`internal/` ・`cmd/` ・`migrations/` ・`web/` ・`go.mod` は 0 行。

### A.8 申し送り（followup の原稿。設計卓が畳む）

閉じてよいもの＝`check-e2e-watch-not-wired`（A.1）・`baseline-update-message-same-type`（A.3）。`picomatch-redos-ghsa-fc5q` は下の行へ置き換える。

| ID | 発生元 | 未解消の理由 | 再開に必要な条件 | 記録日 ・状態 |
|---|---|---|---|---|
| `picomatch-exclusion-expires-20261218` | 本報告 A.2 ・`D-1387` | picomatch に直った版が無く、期限つき（2026-12-18）で除外した。期限の翌日から `/app_build_check` ・`security-vuln.yml` ・`release.yml` の `vuln-gate` が WAIT になる | 2026-12-18 までに上流（PR #194 ・リリース）を見る。直った版が出たら lockfile で上げて行を消す。出ていなければ期限と理由を書き直す PR | 2026-11-18 ・待ち |
| `baseline-lower-message-code-doc-refs` | 追補 A のレビュー 低-2 | 同じ型（「…BASELINE を下げること」）が `check-code-doc-refs.sh:43`（冒頭コメント）・`:430`（減少時の出力）に残る。追補の範囲（2 本）の外 | 次の改善レーンの束。束 4 ・束 9 ・本追補と同じ 4 行 | 2026-11-18 ・未着手 ・低 |
| `bundle-10-addendum-ci-run-unverified` | 本報告 A.5 | 9 本の段の実物の run を見ていない（PR が取り下げ中）。手元でワークフローの `run:` を切り出して回しただけ | PR を開き直したとき、`go vet + go build` の job summary の「呼ばれない検査 9 本」に 9 行並ぶことを見る | 2026-11-18 ・待ち |

### A.9 レビュー

独立したレビューを 1 回通した（`tacpendium-reviewer`。追補の差分だけ。報告＝`docs/progress/20261118-improvement-lane-bundle-10-addendum-a-review.md`。**高 1 ・中 1 ・低 4**）。全件採用（「高」の不採用は 0）。

| # | 指摘 | 取り込み |
|---|---|---|
| 高-1 | `check-enum-sync.sh:41` ・`check-instruction-format.sh:104` の冒頭コメントに無条件の「減ったら本値を下げること」が残り、新しい出力と食い違う | 採用。`check-md-emphasis.sh` と同じ但し書き（下げるのは並走レーンが無い手番に限る ・D-335）を足した。2 本の `--self-test` は合格のまま |
| 中-1 | 除外の理由「外からの入力は届かない」が vite の `server.fs.deny`（要求のパスを照らす）を落としている | 採用。TSV の理由と依存の列（`tailwindcss-animate` の注記）・A.2 の「渡すパターン」を直した。列数は 8 のまま、判定は CAUTION のまま |
| 低-1 | 9 本の所要時間が 3 か所で食い違う | 採用。約 2.6 秒（各本の ms の和）に揃えた（`pr-checks.yml` ・`rules-machine-checks.md` ・A.1） |
| 低-2 | `check-code-doc-refs.sh` に同じ型が残る | 範囲外 ⇒ followup の原稿へ（A.8 `baseline-lower-message-code-doc-refs`） |
| 低-3 | step id `checks8prereq` に 8 が残る | 採用。`checksprereq` へ（2 か所）。actionlint ・shellcheck を回し直して EXIT=0 |
| 低-4 | A.7 の diff stat が空 ／ `D-1387` が board に無い | diff stat を貼った（A.7）。`D-1387` は開発者の追補の指示に書かれていた番号をそのまま引いた。本ブランチの board（`bb1ccd2` の時点）の「次の裁定番号」は `D-1384` なので、設計卓が別の手番で採番したものと見る（推測）。設計卓の受理の手番で board に在ることを確かめてほしい |


---

*以上。*
