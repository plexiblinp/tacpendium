# 改善レーン 束 15 完了報告（検査の後始末 ・脆弱性の件数の差 ・E2E の後片付けと ryu の引き方の残り）

| 項目 | 内容 |
|------|------|
| 作業 ID | `20261130-improvement-lane-bundle-15`（裁定 `D-1420`） |
| 投入プロンプト | `docs/handover/session-prompts/20261130-improvement-lane-bundle-15.md` |
| ブランチ | `claude/improvement-lane-bundle-15-6mbj7f`（起点 `f303c5e`＝main。`git status -sb` が `## claude/improvement-lane-bundle-15-6mbj7f` で始まったため switch しなかった） |
| 追跡 | followup `code-doc-refs-allow-val-c26-c27` ・`dependabot-moderate-count-vs-local-exclusions` ・`e2e-published-fixture-cleanup-outside-finally` ・`e2e-spec-local-ryu-lookup` ・`ui-japanese-literals-fixture-tsx-not-excluded` |
| 前提の確認 | 設計卓＝`grep -n 'D-1420' docs/process/parallel-board.md` → `:578` 他 ／ `M65-01`＝`VAL-C27` は `06-validation.md` に 4 行 ・`VAL-C26` は `check-code-doc-refs.sh:103` に 1 行 ／ 束 14＝`ryuCharacterId` は `web/e2e/support/character.ts:45,48,53`。`check-artifact-integrity.sh` → EXIT=0 ・違反なし |
| 実行環境 | クラウドの container。Go 1.26.11。Chromium（Playwright 同梱）。vuln.go.dev へは proxy が通さない |

---

## 0. Plan の承認（引用）

Plan Mode で (a) #1 で消す 2 行 ／ (b) #2 の突き合わせの結果 ／ (c) #3 で直す箇所の一覧 ／ (d) #4 で置き換える 18 本の一覧 ／ (e) #5 の正規表現 を示し、**開発者が承認した**（ExitPlanMode の承認・2026-12-01。文言なし）。(b) は Plan の途中で開発者から Dependabot の 4 件の ID と、i18next の 1 件の詳細（下の §2）を受け取り、それを書き込んだ版を承認された。計画の写し＝本報告 §1〜§5。

**5 つとも今も在った**（「既に直っていた」ものは無い）。

**計画から変えたところ**＝1 つ。#4 に **19 本目**（`m24-06` の `ryuRecipe`。`CHARACTER_CODE` という定数を挟んでいたため、字面の `.code === "ryu"` で数えた 18 本から漏れていた）を足した。レビューの低-1 で見つかり、取り込みで直した。直し方は計画と同じ（`characterIdOf`）。

| # | 結果 | commit |
|---|---|---|
| 1 | ALLOW 表から `VAL-C26` ・`VAL-C27` の 2 行を消した（8 → 6 件）。検査は緑のまま | `5ec111e` |
| 2 | 差の 1 件は **同じ勧告（i18next の `GHSA-6jcc-5g8w-32mx`）を manifest ごとに 2 回数えたもの**。処置＝そのまま（容認の表 ・版は変えない） | なし（調べただけ） |
| 3 | 4 spec ・11 か所の本登録を、保存の応答の直後に id を積み afterEach で `purgeCombos` する形へ | `c56645d` |
| 4 | 自前に ryu を引く 18 本（＋取り込みで 19 本目）を `support/character.ts` へ。ryu と ken 等を 1 本の一覧から引く所は新設の `characterIdsOf`（GET 1 回）で | `462c043` ＋ `16d9b5b` |
| 5 | 除外を `\.fixture\.tsx?$` へ。自己検査に陽性 ・陰性を 1 本ずつ | `5ec111e` |

---

## 1. #1 `check-code-doc-refs.sh` の ALLOW（`code-doc-refs-allow-val-c26-c27`）

- 消した 2 行＝`"VAL-C26 :: M65-01 で設計卓が予約した番号(PUT の setups を断る)。…足したらこの行を消す"` ・`"VAL-C27 :: …同上"`。
- 指す先＝`docs/design/06-validation.md` に `VAL-C26` 3 行 ・`VAL-C27` 4 行（`CHANGE-322`）。コードの側で両番号を引く所は 33 か所（`internal` ・`web/src` ・`web/e2e` ・`cmd` の `*.go` / `*.ts` / `*.tsx`）。
- 消した後＝`bash scripts/check-code-doc-refs.sh` → **EXIT=0**「結果: OK どの種類もベースラインから増えていない(ALLOW 表 6 件。--list-allow で一覧)」。`--list` に `VAL-C26` ・`VAL-C27` は 0 行。`--self-test` → EXIT=0。

## 2. #2 Dependabot の 4 件とローカルの容認 3 件（`dependabot-moderate-count-vs-local-exclusions`）

**ローカル**（`bash scripts/app-build-supplychain-check.sh`、2026-12-01。EXIT=0 ・総合判定 CAUTION＝下の govulncheck を回せなかったため）:

| ID | パッケージ（版） | 経路（`pnpm audit --json` の paths） | 本番か開発用か | 直る版 |
|---|---|---|---|---|
| GHSA-wrjc-x8rr-h8h6 | react-router 6.30.6 | `.>react-router-dom>react-router` | 本番（`pnpm why`＝`tacpendium-web (dependencies)`） | ≥7.18.0 |
| GHSA-337j-9hxr-rhxg | react-router 6.30.6 | 同上 | 本番 | ≥7.18.0 |
| GHSA-6jcc-5g8w-32mx | i18next 23.16.8 | `.>i18next`（react-i18next 15.7.4 の相手でもある） | 本番（直接の依存） | ≥26.3.4 |

- 容認の 3 件のほか＝critical 0 ・high 0 ・moderate 0 ・low 0。
- **Go 側（govulncheck）はこの container では回らなかった**＝`fetching vulnerabilities: Get "https://vuln.go.dev/index/modules.json.gz": Forbidden (agent proxy: …)`。`go mod verify` は OK。
- Dependabot が読む manifest＝`go.mod` ・`web/package.json` ・`web/pnpm-lock.yaml`（＋ workflows の Actions）。`.github/dependabot.yml` は無い（アラートは依存グラフから出ている）。

**開発者が貼った Dependabot の 4 件**（2026-12-01）＝`GHSA-337j-9hxr-rhxg` ・`GHSA-6jcc-5g8w-32mx` ・`GHSA-6jcc-5g8w-32mx` ・`GHSA-wrjc-x8rr-h8h6`。i18next の 1 件の詳細＝「moderate · Direct · Detected in i18next (npm) · web/package.json」。

**差の 1 件の正体**＝**新しい勧告ではなく、同じ勧告（i18next の `GHSA-6jcc-5g8w-32mx`）が 2 件に数えられている。** 4 件の ID はローカルの容認 3 件の ID と一致する。

- i18next は `web/package.json` に直接書かれている依存（Direct）で、`web/pnpm-lock.yaml` にも載っている ⇒ manifest ごとに 1 件ずつで 2 件。**片方が `web/package.json` であることは開発者の画面で確かめた。もう片方が `web/pnpm-lock.yaml` であることは推測**（lock の中の i18next は 23.16.8 の 1 版だけなので、版の違いで 2 件に分かれたのではない）。
- react-router は react-router-dom を通して入るだけで（推移的な依存）、`package.json` には書かれていない ⇒ lock の 1 件ずつ。
- ⇒ プロンプトが挙げた候補（Go 側 ・別の manifest ・開発用の依存 ・容認の表の漏れ ・ローカルの audit が拾わない種類）は、**どれも差の原因ではない**。

**処置（開発者が Plan で承認）**＝**そのまま**。容認の表は勧告の ID だけで当てるので、2 件とも既に覆っている。`scripts/vuln-exclusions.tsv` も版も変えていない。

**読み方の注意**＝Dependabot の件数は manifest ごとに数えるので、ローカルの ID の数より多く出ることがある。直接の依存に勧告があると 2 件（`package.json` と lock）に分かれる。

## 3. #3 後片付けが finally の外か無い本登録（`e2e-published-fixture-cleanup-outside-finally`）

**直し方**＝束 14 と同じ形。ファイルの最上位に `const createdComboIds: number[] = []` と `test.afterEach(… purgeCombos(request, createdComboIds))` を置く（`support/combo-api.ts` の既存の `purgeCombos`）。id は**保存の応答の直後**、つまり一覧への遷移を確かめる前に積む。**expect ・テストの意図 ・テスト本体の後始末は変えていない**（`git diff -U0 web/e2e | grep -E '^[-+].*expect\('` → 0 行）。

| spec | 箇所 | 積み方 |
|---|---|---|
| `m38-01-required-and-unspecified` | `completeNewComboSave` の 4 か所（着手時 `:73` ・`:134` ・`:197` ・`:258`）。後片付けは無かった | 第 3 引数の `onCreated` で積む |
| `m27-02b-required-and-oki-states` | テストの中の保存（着手時 `:89`）＝1 か所 ／ `saveAndGetId`（`:187` ・`:213` ・`:233` ・`:314` の 4 か所が使う）。末尾の `deleteCombo`（ゴミ箱へ送るだけ）は途中で落ちると走らない | 201 を確かめた直後に積む。`deleteCombo` は残す |
| `m21-05-keyboard-input` | `:146` のテスト（`saveNewComboAndOpenDetail`）。画面での削除は末尾だけ | `saveNewComboAndOpenDetail` に任意の `onCreated` を足し（`support/new-combo.ts`。そのまま `completeNewComboSave` へ渡す）、それで積む |
| `m12-06-draft-promotion` | `:26`（仮登録を昇格させて本登録にする）。削除は末尾だけ | 同上 |

- `m27-02b:113`（仮登録で保存するテスト）は積んでいない（仮登録は VAL-C02 の対象外）。
- 確かめ＝`make e2e-only P='m38-01 m27-02b m21-05 m12-06-draft --repeat-each=2 --retries=0'` → **EXIT=0 ・60 passed** ・`purgeCombos` の警告 0。

## 4. #4 spec の中で自前に ryu を引く 19 本（`e2e-spec-local-ryu-lookup`）

**support に足したもの**（`web/e2e/support/character.ts`）:

- `charactersOf(request, codes)`（export しない）＝`GET /api/games/1/characters` を **1 回だけ**送り、code ごとに行を引く。`characterOf` もこの上に乗せ替えた。**送る要求は前と同じ 1 本**で、エラー文（ok でない＝本文 ／ 無い＝`character <code> not seeded`）も同じ。
- `characterIdsOf(request, ...codes)`＝複数の code の id を渡した順に返す。**ryu と ken 等を 1 本の一覧から引いていた所を、要求 1 本のまま**置き換えるため（`characterIdOf` を 2 回呼ぶと 2 本に増える）。

**置き換え**（ryu 以外を同じ一覧から引いていた所も一緒に置き換えた＝プロンプトが許す範囲）:

| spec | 前 | 後 | 1 ブロックあたりの GET の本数 |
|---|---|---|---|
| `combo-csv-io`（2 か所）・`moves-edit` ・`m51-01` ・`m20-04` | 自前の GET ＋ `find(ryu)` | `characterOf(…, "ryu")` | 1 → 1 |
| `m27-03` ・`m28-02c` ・`m31-03` ・`m37-03` | ファイル内の `ryu(request)` 関数 | 関数を消し、呼び手（各 1 か所）を `characterOf(…, "ryu")` へ | 1 → 1 |
| `m18-02` A（`idOf` で ryu ・ken）／ B（ryu だけ） | ローカルの `chars()` | `characterIdsOf(…, "ryu", "ken")` ／ `characterIdOf(…, "ryu")` | 1 → 1 |
| `m18-03a`（3）・`m18-03b`（5）・`m43-09`（2） | `chars()` ＋ ryu ・ken | `characterIdsOf(request, "ryu", "ken")` | 1 → 1 |
| `m18-03c`（6）・`m43-10`（1） | `characters()` ＋ ryu ・ken | 同上 | 1 → 1 |
| `m43-12` `fixture()`（ryu ・ken）／ `:248`（ken だけ） | `chars()` | `characterIdsOf(…, "ryu", "ken")` ／ `characterIdOf(…, "ken")` | 1 → 1 ／ 1 → 1 |
| `m43-05`（ryu ・cammy）・`m48-08`（ryu ・ken） | インラインの GET | `characterIdsOf` | 1 → 1 |
| `m51-02b`（ryu ・ken） | `support/characters.ts` の `fetchCharacters` | `characterIdsOf(page.request, "ryu", "ken")`。`fetchCharacters` は `m24-02` が使うので残した | 1 → 1 |
| **`m24-06`**（取り込みで追加＝19 本目） | `ryuRecipe` の中の自前の GET ＋ `find(CHARACTER_CODE)` | `characterIdOf(request, CHARACTER_CODE)` | 1 → 1 |

- 使われなくなったローカルの `chars()` ・`characters()` ・`ryu()` ・`type Char`（7 ファイル）と、m37-03 の `APIRequestContext` の import を消した（消し残しは `tsc -p e2e --noEmit --noUnusedLocals` で探して 0）。
- エラー文は `characterOf` の文に揃った（旧＝`seed に ryu が居ない(配布クリーン状態の前提崩れ)` 等。テストの中の文で利用者には見えない＝`D-1410` と同じ扱い）。
- 確かめ＝`make e2e-only` で 18 spec → **EXIT=0 ・72 passed**（18 ファイルすべてが出力に出ることを確かめた）。取り込みの後に m24-06 ・combo-csv-io ・moves-edit ・m37-03 ・m21-05 → **EXIT=0 ・15 passed**。`pnpm typecheck:e2e` EXIT=0 ・`check-import-order.sh` EXIT=0。
- **残り**＝code を引数で受ける汎用のヘルパ（spec ごとの `character` ・`charId` ・`characterId` 等と `support/recipe-view.ts` の `characterIdByCode`）。ryu を自前に引く形ではないので触っていない ⇒ §8 原稿 1。

## 5. #5 `check-ui-japanese-literals.sh` の除外（`ui-japanese-literals-fixture-tsx-not-excluded`）

- `select_targets` の `grep -vE '\.fixture\.ts$'` → **`grep -vE '\.fixture\.tsx?$'`**。冒頭の「対象範囲」の注記に `*.fixture.tsx` を足した。
- 自己検査に 2 本足した＝陽性（`y.fixture.tsx` は走査から除く）／ 陰性（`z.fixtures.tsx`＝名前が `.fixture.tsx` で終わらないものは除かない）。`--self-test` → **EXIT=0**（全件 ok）。本検査 → EXIT=0。
- **緩める向きの確認**（`.fixture.tsx` は実行時のコードから import されていない）＝`grep -rn 'SettingsSectionNetwork.fixture' web/src` の全件:

```
web/src/features/config/SettingsSectionNetwork.test.tsx:24:} from "./SettingsSectionNetwork.fixture";
web/src/features/config/SettingsSectionNetwork.qr.test.tsx:57:} from "./SettingsSectionNetwork.fixture";
```

  どちらもテスト。`web/src` の `*.fixture.tsx` はこの 1 本だけ（`find web/src -name '*.fixture.*'` → これと `seedRoster.fixture.ts`）。

---

## 6. テスト

### 6.1 基準値（編集の前に取り終えた＝`E-934`。起点 `f303c5e`）

| 検査 | 結果 |
|---|---|
| `make e2e`（全数 ・単独） | **EXIT=2 ・665 passed ／ 1 failed ／ flaky 0**（`m56-05:199` 幅 1280＝Received 45。§6.4） |
| `go test -count=1 ./...` | EXIT=0 ・ok 73 ・FAIL 0 |
| `go test -count=1 -tags=debug ./...` | EXIT=0 ・ok 74 ・FAIL 0 |
| `cd web && pnpm test --run` | EXIT=0 ・339 files ／ 4962 passed |
| `pnpm lint` ／ `pnpm typecheck:e2e` | EXIT=0 ／ EXIT=0 |

### 6.2 段 (ii)（編集の後。`make e2e` は最後に単独）

| 検査 | 結果 |
|---|---|
| `check-artifact-integrity.sh`（最初） | EXIT=0 ・違反なし |
| 残り 27 本の `check-*.sh`（HEAD `462c043`。終了コードは打った直後に変数へ取った＝`E-1014`） | **24 本 EXIT=0**。**3 本 EXIT=2**＝`check-release-archive` ・`check-release-extraneous` ・`check-release-version`（どれも `dist/release` が要るリリースの検査。本 container には `dist/` が無い）⇒ 3 本の `--self-test` で代えた＝3 本とも EXIT=0 |
| `check-ui-japanese-literals.sh --self-test` ／ `check-code-doc-refs.sh --self-test` | EXIT=0 ／ EXIT=0 |
| `go test -count=1 ./...` ／ `-tags=debug` | EXIT=0 ・ok 73 ／ EXIT=0 ・ok 74（Go のコードは触っていない） |
| `pnpm test --run` | EXIT=0 ・339 files ／ 4962 passed（基準値と同じ） |
| `pnpm lint` ／ `pnpm typecheck:e2e` | EXIT=0 ／ EXIT=0（取り込みの後にも typecheck:e2e EXIT=0） |
| `make e2e-only`（#3 の 4 本 ・`--repeat-each=2 --retries=0`） | EXIT=0 ・60 passed |
| `make e2e-only`（#4 の 18 本） | EXIT=0 ・72 passed |
| **`make e2e`（全数 ・単独 ・HEAD `462c043`）** | **EXIT=2 ・665 passed ／ 1 failed ／ flaky 0**。落ちたのは `m56-05:199` の幅 1280、**Received 45**＝基準値と同じ箇所 ・同じ値（§6.4）。`purgeCombos` の警告 0 |
| `make e2e-only`（取り込み `16d9b5b` で触った 5 本） | EXIT=0 ・15 passed ・警告 0 |

- 全数の E2E は取り込みの前（`462c043`）のコードで回した。取り込み（`16d9b5b`）は `web/e2e/` の 5 ファイルで、表記 ・コメント ・m24-06 の 1 か所の置き換えだけ。触った 5 本を `make e2e-only` で回して緑を確かめた。全数は回し直していない。
- 文書（本報告 ・レビュー ・progress-log）を足した後に、文書の検査をもう一度回した（§6.5）。

### 6.3 破壊確認（すべて戻した）

1. **#3**＝`m38-01` の afterEach の `purgeCombos` を外して `make e2e-only P='m38-01 --repeat-each=2 --retries=0'`:
   - 外した形 → **EXIT=2 ・4 failed ／ 20 passed**。落ちたのは 2 回目の 4 本（保存する 4 テスト）で、`POST /api/combos の応答に id が無い`。
   - 応答の本文を見るため、`completeNewComboSave` の expect の文に応答を一時的に埋めて同じことをもう一度した → 4 本とも `{"error":{"code":"validation_failed",…,"details":{"validations":{"issues":[{"code":"VAL-C02",…`＝**2 回目が VAL-C02 で赤**。
   - 直した形 → §3 の EXIT=0 ・60 passed。
2. **#5**＝`select_targets` の正規表現を `\.fixture\.ts$` に戻して `--self-test` → **EXIT=1**「`NG .fixture.tsx が除かれない: 'y.fixture.tsx '`」「自己検査: 不合格」→ 戻して EXIT=0。

戻した後の `git status --short`（どちらも、戻した直後でコミットの前に打った。壊した印 `BREAK` はどのファイルにも 0）:

- #5 の直後＝` M scripts/check-code-doc-refs.sh` ・` M scripts/check-ui-japanese-literals.sh` の 2 行（本来の変更。`5ec111e` で commit）。
- #3 の直後＝` M web/e2e/m12-06-draft-promotion.spec.ts` ・` M web/e2e/m21-05-keyboard-input.spec.ts` ・` M web/e2e/m27-02b-required-and-oki-states.spec.ts` ・` M web/e2e/m38-01-required-and-unspecified.spec.ts` ・` M web/e2e/support/new-combo.ts` の 5 行（本来の変更。`c56645d` で commit）。

### 6.4 着手前からの赤（本束の外）

`m56-05-inline-edit-compact.spec.ts:199`「幅 1280: セットプレイを持つ行でも、一覧 ・マイコンボの表は枠に収まる」＝一覧が **45px** はみ出す。着手前の全数でも、編集の後の全数でも、同じ箇所 ・同じ値で赤。束 14 の原稿 3（`e2e-m56-05-width-1280-overflow`）と同じもの。表の幅は本束の「やらないこと」。

### 6.5 文書を足した後

本報告 ・レビュー ・`progress-log.md` を足した後に、`check-artifact-integrity` ・`check-progress-log-index` ・`check-md-emphasis` ・`check-completion-report-md-emphasis` ・`check-doc-refs` ・`check-doc-inventory` ・`check-stop-discipline` を回した＝**7 本とも EXIT=0**（`check-doc-inventory`＝「型に無いファイルなし」／ `check-progress-log-index` は索引の 1 行を足す前は NG〔作業 ID が無い〕で、足した後に EXIT=0）。

---

## 7. `git diff --stat f303c5e..16d9b5b`（コードの差分。本報告 ・レビュー ・log は含まない）

```
 scripts/check-code-doc-refs.sh                   |  2 --
 scripts/check-ui-japanese-literals.sh            | 11 ++++++--
 web/e2e/combo-csv-io.spec.ts                     | 25 ++++++-----------
 web/e2e/m12-06-draft-promotion.spec.ts           | 16 +++++++++--
 web/e2e/m18-02-punish-search.spec.ts             | 20 +++-----------
 web/e2e/m18-03a-punish-mylist.spec.ts            | 20 +++-----------
 web/e2e/m18-03b-materialize.spec.ts              | 28 +++++--------------
 web/e2e/m18-03c-drainage.spec.ts                 | 32 +++++-----------------
 web/e2e/m20-04-preset-management.spec.ts         |  8 ++----
 web/e2e/m21-05-keyboard-input.spec.ts            | 18 ++++++++++++-
 web/e2e/m24-06-import-export-ux.spec.ts          | 12 +++------
 web/e2e/m27-02b-required-and-oki-states.spec.ts  | 17 ++++++++++--
 web/e2e/m27-03-list-and-detail.spec.ts           | 13 ++-------
 web/e2e/m28-02c-game-update.spec.ts              | 13 ++-------
 web/e2e/m31-03-column-order-and-row-link.spec.ts | 13 ++-------
 web/e2e/m37-03-list-and-trash.spec.ts            | 16 +++--------
 web/e2e/m38-01-required-and-unspecified.spec.ts  | 34 ++++++++++++++++++------
 web/e2e/m43-05-notation-tc-aerial.spec.ts        |  6 ++---
 web/e2e/m43-09-just-parry-materialize.spec.ts    | 16 +++--------
 web/e2e/m43-10-punish-adopt-pc-only.spec.ts      | 12 ++-------
 web/e2e/m43-12-drive-impact-punish.spec.ts       | 15 +++--------
 web/e2e/m48-08-punish-preset-alias.spec.ts       |  6 ++---
 web/e2e/m51-01-language-persistence.spec.ts      |  8 ++----
 web/e2e/m51-02b-punish-intake-export-en.spec.ts  |  6 ++---
 web/e2e/moves-edit.spec.ts                       | 17 +++++-------
 web/e2e/support/character.ts                     | 31 +++++++++++++++++----
 web/e2e/support/new-combo.ts                     |  9 +++++--
 27 files changed, 179 insertions(+), 245 deletions(-)
```

この後のコミットで `docs/progress/` の 3 ファイル（本報告 ・レビュー ・`progress-log.md`）が足される。

**0 行であるべき面**＝`git diff --numstat f303c5e..HEAD -- docs/process/parallel-board.md docs/handover/followup-backlog.md docs/design/ 'docs/handover/*playbook*' internal/ web/src migrations/ .github/ .claude/ go.mod web/package.json scripts/vuln-exclusions.tsv` → **0 行**。新しい依存なし。`tmp/` には触れていない。

---

## 8. 申し送り（followup の原稿。設計卓が畳む）

| 原稿 | 発生元 | 未解消の理由 | 再開に必要な条件 | 記録日・状態 |
|---|---|---|---|---|
| 1 `e2e-character-lookup-helpers-generic`（新規・低） | レビュー 低-2 | code を引数で受け、キャラの id を引く汎用のヘルパが spec ごとに残る＝`m55-01`（`character`）・`m55-04` ・`m43-13` ・`m43-14` ・`m43-15`（`charId`）・`m24-01`（`characterId`）・`m17-02` ・`m17-03`。support にも `support/recipe-view.ts` の `characterIdByCode`（`m58-01` ・`m44-05` ・`m24-03` ・`m58-02` ・`m24-06` が使う）があり、`characterIdOf` と同じ要求を送る 4 つ目のヘルパになっている。束 15 の射程（自前に ryu を引く形）の外 | 置き換えるなら `support/character.ts` の `characterIdOf` ／ `characterIdsOf` へ（送る要求は同じ 1 本）。`characterIdByCode` は呼び手を付け替えてから撤去する | 2026-12-01 ・未着手・低 |
| 2 `code-doc-refs-allow-val-c26-c27`（**閉じる**） | 本報告 §1 | — | — | 2026-12-01 ・**解消** |
| 3 `dependabot-moderate-count-vs-local-exclusions`（**閉じる**） | 本報告 §2 | 差の 1 件は同じ勧告（i18next の `GHSA-6jcc-5g8w-32mx`）を manifest ごとに 2 回数えたもの（`web/package.json` は画面で確認、もう片方の `web/pnpm-lock.yaml` は推測）。容認の表 ・版はそのまま（開発者の承認） | — | 2026-12-01 ・**解消** |
| 4 `e2e-published-fixture-cleanup-outside-finally`（**閉じる**） | 本報告 §3 | — | — | 2026-12-01 ・**解消** |
| 5 `e2e-spec-local-ryu-lookup`（**閉じる**） | 本報告 §4 | 18 本 ＋ 漏れていた m24-06 で 19 本 | — | 2026-12-01 ・**解消** |
| 6 `ui-japanese-literals-fixture-tsx-not-excluded`（**閉じる**） | 本報告 §5 | — | — | 2026-12-01 ・**解消** |

（`e2e-m56-05-width-1280-overflow` は束 14 の原稿 3 のまま。本束でも同じ 45px で赤だったことだけを足す。）

---

## 9. レビュー

独立したレビューを 1 回（`tacpendium-reviewer`。メイン会話の文脈を持たない新しい文脈。対象 `f303c5e..462c043`）＝[20261130-improvement-lane-bundle-15-review.md](20261130-improvement-lane-bundle-15-review.md)。

- 指摘＝高 0 ・中 0 ・低 4。**採用 3 ・不採用 1**（低-2＝射程の外 ⇒ 原稿 1）。「高」の不採用は無い。
- 取り込み＝`16d9b5b`。判断と、取り込んだ後の確かめはレビュー報告の末尾の「取り込み」の節にある。
- 全数の E2E と重ならないよう、レビュアーにはテストを回さないよう頼んだ。段 (ii) の `EXIT=` は本報告 §6 にある。
- 再レビューは回していない（往復の上限は 2 回。取り込みは指摘の直し方どおり）。
