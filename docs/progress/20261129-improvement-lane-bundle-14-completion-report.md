# 改善レーン 束 14 完了報告（E2E の一意化の穴 ・seed の ryu のヘルパ ・`/app_build_check` の失敗の書き分け ・設定の画面のテストの足場）

| 項目 | 内容 |
|------|------|
| 作業 ID | `20261129-improvement-lane-bundle-14`（裁定 `D-1410`） |
| 投入プロンプト | `docs/handover/session-prompts/20261129-improvement-lane-bundle-14.md` |
| ブランチ | `claude/youthful-darwin-abn8ur`（起点 `2cd1a80`＝main。`git status -sb` が `## claude/youthful-darwin-abn8ur` で始まったため switch しなかった） |
| 追跡 | followup `e2e-m18-03b-uniqueness-key-mismatch` ・`e2e-seed-ryu-helpers-three` ・`app-build-check-conflates-load-failure-with-network` ・`e2e-fixture-duplication-settings-network` |
| 前提の確認 | `grep -n 'D-1410' docs/process/parallel-board.md` → 2 行（`:577` ・`:1732`＝設計卓のブランチは main にある）／ `check-artifact-integrity.sh` → 違反なし |
| 実行環境 | クラウドの container。Go 1.26.11。Chromium（Playwright 同梱） |

---

## 0. Plan の承認（引用）

Plan Mode で (a) #1 の洗い出しの結果（spec ・行 ・直し方）／ (b) #2 のまとめ先と揃えるエラー文 ／ (c) #3 の判定の条件と文 ／ (d) #4 の切り出す足場の範囲 を示し、**開発者が承認した**（ExitPlanMode の承認・2026-11-29。文言なし）。計画の写し＝本報告 §2〜§5。

**4 つとも今も在った**（「既に直っていた」ものは無い）。

**計画から変えたところ**＝1 つ。#1 の画面から本登録する spec に **`m24-12` (6)** を足した（洗い出しで漏れていた。repeat-each=2 の確かめで見つけた＝§2.3）。直し方は計画の画面の系と同じ（後片付け）。

---

## 1. 一覧

| # | 結果 | commit |
|---|---|---|
| 1 | 洗い出し＝該当 **9 か所**（API 5 ・画面 4〔計画の後に見つけた m24-12 (6) を含む〕・CSV 1〔直さない〕。§2.1）。API の 5 か所は一意の値をステップの `modifiers.notes`（`recipe_hash` の材料）へ入れた。画面の 4 か所は操作を変えずにキーへ差を足せないので、作った id を積んで afterEach で完全に削除する（`purgeCombos`）。セットプレイは 0 件 | `2eb470b` ＋ レビュー取り込み `db065c4` |
| 2 | `support/character.ts` の `ryuCharacterId` 1 つにした（エラー文は `characterOf` の文）。呼び手 28 本の import を付け替え | `2eb470b` |
| 3 | govulncheck の失敗のうち、stderr に版ずれの印があるときだけ別の文（手元＝`GOTOOLCHAIN` の固定＝`remote-ops` §5.2.1 ／ CI＝setup-go の版）。判定 ・終了コードは不変。自己検査 17 → 22 件 | `16a0b52` ＋ `db065c4` |
| 4 | `SettingsSectionNetwork.fixture.tsx` へ 4 つ（設定の値 ・描画 ・モックの戻り値 2 つ）を切り出した。`vi.mock` は各ファイルに残す。7 ＋ 5 件のまま緑 | `7c3f6aa` |

---

## 2. #1 E2E の一意化の穴（`e2e-m18-03b-uniqueness-key-mismatch`）

### 2.1 洗い出し

**確かめた前提**（コードで）:

- `VAL-C02`（ERROR）は**本登録で、削除されていない行だけ**が相手。仮登録は判定外（`isDraft` を省くと本登録＝`internal/api/combo/dto.go` の `CreateRequest.IsDraft` は素の bool）。
- キー＝キャラ ・始動技 ・位置 ・相手の状態 ・ヒット種別 ・相手の大きさ ・持続当て（`internal/repository/combo/repository.go` の `DuplicateKey`）＋ `recipe_hash`。**`recipe_hash` の材料は各ステップの `move_id` と `json(modifiers)`**（`internal/recipehash/recipehash.go`）⇒ **`modifiers.notes`（自由文字列）はキーに入る**。memo ・damage ・名前は入らない。NULL は NULL と一致。
- materialize＝仮登録の基底からは仮登録が出る（判定外）。本登録の基底からは本登録が出て、重複は「既存を返す」。`VAL-C14`（ゴミ箱に同じもの）は WARNING。
- セットプレイの `VAL-S04`＝同じ親コンボ ＋ 同じレシピ（名前は入らない。`docs/design/06-validation.md`）。
- `playwright.config.ts`＝`workers: 1` ・`retries: 1` ・1 回の実行で DB は 1 つ（spec をまたいで共有）。

**全 145 spec ＋ `support/` を見た**（コンボ ・セットプレイを作る全箇所を抽出し、本登録の箇所は手で読んだ）。**一意の値を判定キーの外（memo）にだけ入れている本登録の下ごしらえ**:

| spec ・行（着手時） | 作るもの | キー（＋レシピ） | 一意の値 | ぶつかる相手 | 直し方 |
|---|---|---|---|---|---|
| `m18-03b-materialize.spec.ts` B（`:187`） | 本登録の基底 ＋ PC 版 | ryu ・5LP ・corner_opponent ・standing ・normal ・standard ・[5LP] | memo だけ。後片付け無し | 自身の retry（基底の POST が必ず VAL-C02＝§6.3 で再現） | ステップの `modifiers.notes` に memo（`createNormalCombo`） |
| 同 E（`:272`） | 本登録 | 同上 ＋ large2 | memo だけ（finally で削除） | 理論上 | 同じヘルパを通るので同時に直る |
| `m28-02c-game-update.spec.ts` (b)`:205` ・「幅 390」`:395` | 本登録 2 本 | **同じキー ・同じレシピ**（ryu ・moves[1] ・corner_self ・standing ・normal ・standard ・[moves[1]]） | `STAMP-b` ／ `-d` を memo だけ。(b) の削除は finally の外 | 同ファイル（(b) が途中で落ちると 幅 390 と (b) の retry が落ちる） | ステップの `modifiers.notes` に `STAMP-b` ／ `-d` |
| 同 (c)`:246` | 本登録 | moves[2] ・corner_opponent | memo だけ。削除は finally の外 | 自身の retry | `modifiers.notes` に `STAMP-c` |
| `m24-04-editor-input-safety.spec.ts` (2)`:89` | 画面から本登録 | 画面の既定のキー ・[PDR, 5LP] | memo だけ。後片付け無し | 自身の retry | 保存の応答から id を積み、afterEach で `purgeCombos` |
| `m24-12-editor-rebuild.spec.ts` (3)`:31` | 画面から本登録 | 既定のキー ・[5LP] | memo だけ。削除はテストの末尾 | 自身の retry ＋ 後に走る `m27-02b:314`（同キー [5LP]・201 を期待） | 同上 |
| `m24-12-editor-rebuild.spec.ts` (6)`:203`（**計画の後に見つけた**） | 画面から本登録 | 既定のキー ・[5LP, 5LP] | memo だけ。削除（ゴミ箱へ）はテストの末尾 | 自身の retry（ゴミ箱の同じ行が保存を止める＝§2.3） | 同上 |
| `m44-03-editor-tabs.spec.ts` `:54` | 画面から本登録 | ryu ・[5LP×3] ・位置 ・大きさ | memo だけ（コメント自身が「STAMP では区別できない」と書く）。削除は末尾 | 自身の retry | 同上 |
| `combo-csv-io.spec.ts:64` → `m24-06` (1)`:48` | CSV 取込の本登録 | ryu ・5LP ・NULL ・[5LP] | memo の接頭辞 | 前後で自分の接頭辞を掃除する ⇒ 理論上のみ | **直さない**（前掃除で retry は安全） |

**セットプレイ＝0 件**。どれも同じテストか beforeAll で作った親に付けており、`VAL-S04` は親ごとに見る（`m19-01:95/101` は重複の 409 を意図して見ている）。

**安全だったもの**（抜粋）＝仮登録だけ（`support/` の `createMidScreenDraftCombo` ・`setup-link.createCombo` ・`recipe-view.createComboWithSteps` 等と、それを使う spec 群・画面で仮登録を付けて保存する spec 群）／ 仮登録の基底からの materialize（m18-03b A ・C ・D、m18-03c、m43-09/10/12）／ 本登録だがキー ・レシピで分け、afterAll ・afterEach ・finally で片付けるもの（m27-03 ・m31-03 ・m44-02 ・m28-02c の beforeAll と e ・f ・m57-01）／ 衝突を意図して見て片付けるもの（m23-05 ・m23-09 ・m45-03 ・`support/interference-probe.ts`）／ プレビューだけ（m51-02b ・m24-06 (2)〜(4) ・m50-05）／ 画面を開くが保存しないもの。

**この型ではないが同じ結果になるもの**（一意の値そのものが無く、後片付けが finally の外にあるか無い）＝`m38-01`（:62 ・:128 ・:153 ・:247。後片付け無し）・`m27-02b`（:79 ・:187 ・:213 ・:233 ・:314）・`m21-05:146` ・`m12-06-draft-promotion:26`。**直さず原稿 1 にした**（束の射程＝「memo だけに一意の値」）。`m24-12` (3) を直したので、`m27-02b:314` との交差は片側が消えた。

### 2.2 直し方

- **API で作るもの**＝一意の値（memo と同じ文字列）を**ステップの `modifiers.notes`** にも入れた。`recipe_hash` の材料なのでキーに入る。m18-03b の materialize は基底のステップを写すので、B の「2 回目の変換は既存を返す」は変わらない（基底が同じなら PC 版の検索も同じものに当たる）。
- **画面から作るもの**＝ステップの注記を画面で入れると操作が変わる（テストの意図が変わる）。⇒ **作った id を積み、afterEach で完全に削除する**。id は保存の応答の直後に積む（m24-04 は自前の `waitForResponse` の直後、ほかは `completeNewComboSave` に足した任意の `onCreated`＝一覧への遷移を確かめる**前**。レビュー 中-1）。完全削除が 2xx でないときは `console.warn`（レビュー 低-4）。`support/combo-api.ts` に `purgeCombos(request, ids)` を足した（`m23-05` の afterEach の形＝ゴミ箱へ送ってから `/permanent`）。ゴミ箱に残すと、次の同じ登録で `VAL-C14` の案内が出て画面の流れが変わるため、完全な削除まで行う。テスト本体の後始末（UI での削除 ・API の削除）は残した（意図の一部である場合があるため）。
- **expect ・テストの意図は不変**（`git diff` で `expect(` の行は変えていない）。

### 2.3 確かめ

- 対象 spec を絞って実行（§6.2）＝緑（m56-05 の幅 1280 だけ赤＝着手前から赤。§6.4）。取り込みの後の repeat-each=2（m18-03b ・m44-03 ・m24-04 ・m24-12）＝56 passed。
- **repeat-each=2 ・retries=0**（同じ DB で 2 回）: `make e2e-only P='m44-03 m24-04 m24-12 --repeat-each=2 --retries=0'`。1 回目は m24-12 (6) が赤だった——**ゴミ箱に残った 1 回目の行が 2 回目の保存を止め、保存の POST が飛ばずに時間切れ**（洗い出しで漏れていた）。(6) も積む形にしたあとは **46 passed**。

---

## 3. #2 seed の ryu のヘルパを 1 つに（`e2e-seed-ryu-helpers-three`）

- **まとめ先**＝`web/e2e/support/character.ts` の `ryuCharacterId(page)`（＝`characterIdOf(page.request, "ryu")`）。**送る要求は同じ**（`GET /api/games/1/characters` の 1 本）。
- **揃えたエラー文**＝`characterOf` の文（応答が ok でない＝`expect(res.ok(), 応答の本文)` ／ 見つからない＝`character ryu not seeded`）。旧＝`seed に ryu が見つからない(配布クリーン前提崩れ)` ／ `(配布クリーン状態の前提崩れ)`、ok でないときは本文なし。利用者に見えないテストの中の文である（設計卓の決定 `D-1410`）。
- **撤去**＝`setup-link.ts` の `ryuCharacterId`（同ファイル内の 2 か所は `character.ts` から import）・`combo-api.ts` の `seedRyuCharacterId` ・`setplay-api.ts` の `ryuCharacterId` の再 export。
- **呼び手**＝28 本の import を `./support/character` へ付け替えた（`seedRyuCharacterId` は名前も `ryuCharacterId` へ）。import の並びは `check-import-order.sh` で違反なし。
- **触っていないもの**＝spec の中で自前に ryu を引いている **18 本**（`cs.find((x) => x.code === "ryu")` 等）。「3 つのヘルパ」の外 ⇒ 原稿 2。

---

## 4. #3 `/app_build_check` の失敗の書き分け（`app-build-check-conflates-load-failure-with-network`）

### 4.1 実際の文（条件にする前に確かめた）

go1.25 でビルドした govulncheck v1.1.4（`GOTOOLCHAIN=go1.25.0 go install …`）を本リポジトリ（`go 1.26.4`）に当てた：**exit 1**、stderr は次の形（パッケージごとに 1 行。最後の行は `For details on package patterns…` なので、旧実装の `tail -5` では原因の行が見えないことがある）。

```
govulncheck: loading packages: 
There are errors with the provided package patterns:

/home/user/combomgr/internal/service/user/delete.go:1:1: package requires newer Go version go1.26 (application built with go1.25)
…
For details on package patterns, see https://pkg.go.dev/cmd/go#hdr-Package_lists_and_patterns.
```

### 4.2 分岐と文

- 条件＝`run_govuln` の失敗の分岐（`rc != 0 && rc != 3`）の中で、stderr に `requires newer Go version|application built with go|go\.mod requires go >=`（`GOVULN_TOOLCHAIN_MISMATCH_RE`）が当たるとき。3 つ目は go コマンド自身が拒む形（レビュー 低-1。go1.25.0 ・`GOTOOLCHAIN=local` で `go list ./...` → `go: go.mod requires go >= 1.26.4 (running go 1.25.0; GOTOOLCHAIN=local)` を実測）。
- 版ずれの文＝`実行エラー(exit N。Go の版ずれ: 使っている Go が本体コードの要求より古く、読み込みで落ちた。ネットワークの問題ではない):` ＋ 当たった行を最大 3 行 ＋ 対処（手元＝`GOTOOLCHAIN="$(go env GOVERSION)" を付けて govulncheck を入れ直す(docs/process/remote-ops.md §5.2.1)` ／ CI＝`runner の Go の版(setup-go)を go.mod の go ／ toolchain 行に合わせる`。CI は固定の版をその場で go run するので入れ直す物が無い＝レビュー 低-2）。
- 当たらないとき＝従来の文（`ネットワーク/FW で vuln.go.dev に到達できない可能性`）と `tail -5`。
- **どちらも `cannot_run` を呼ぶ**（手元 CAUTION ／ CI ERROR）＝**総合判定 ・終了コード ・CI の扱いは不変**。
- `.claude/commands/app_build_check.md` の補足に 3 行（2 つの文の読み方）。

### 4.3 自己検査（`--self-test`。17 → 22 件）

合成 JSON を使わず `run_govuln` の経路を通すため、偽の道具を一時ディレクトリに置いて PATH の前へ（`run_case` に「出てはいけない文字列」と「PATH の前」の 2 引数を足した。既存の 17 件は渡さない＝不変）。

```
  [PASS] 9a 手元: 版ずれ → 版ずれの文 ・CAUTION (exit=0)
  [PASS] 9b 手元: 届かない → ネットワークの文 ・CAUTION (exit=0)
  [PASS] 9c 手元: 成功 → SAFE (exit=0)
  [PASS] 9d CI: 版ずれ → 版ずれの文(setup-go)・ERROR (exit=1)
  [PASS] 9e 手元: go.mod requires の形 → 版ずれの文 ・CAUTION (exit=0)
self-test: 22 passed / 0 failed
```

9a ・9d ・9e は「ネットワーク/FW」が出ないことも見る（9a は「setup-go」が出ない、9d は「入れ直す」が出ないことも）。9d は CI の `go run …@固定の版` を偽の `go` で通す。

**実物でも確かめた**（§4.1 の古い govulncheck を PATH の前に置き、pnpm だけ合成の空の結果。レビュー取り込みの前の文）：

```
=== 2. Go 既知脆弱性 (govulncheck) ===
  実行エラー(exit 1。Go の版ずれ: govulncheck をビルドした Go が本体コードより古く、読み込みで落ちた。ネットワークの問題ではない):
    | /home/user/combomgr/embed_migrations.go:18:1: package requires newer Go version go1.26 (application built with go1.25)
    | /home/user/combomgr/cmd/genicon/main.go:18:1: package requires newer Go version go1.26 (application built with go1.25)
    | /home/user/combomgr/internal/migrationpin/migrationpin.go:22:1: package requires newer Go version go1.26 (application built with go1.25)
  対処: GOTOOLCHAIN="$(go env GOVERSION)" を付けて govulncheck を入れ直す(docs/process/remote-ops.md §5.2.1)
…
CAUTION
```

（exit 0＝手元の CAUTION。着手前と同じ判定）

---

## 5. #4 設定の画面のテストの足場（`e2e-fixture-duplication-settings-network`）

- 新ファイル `web/src/features/config/SettingsSectionNetwork.fixture.tsx`（先例＝`features/combo/seedRoster.fixture.ts`。vitest の include は `src/**/*.test.{ts,tsx}` なので走らない ・実行時コードから import しない ・`tsc` の型検査は受ける）。
- **切り出した**＝`makeConfig(mode, network?)`（2 本の値は同じだった。qr 側の「network を明示で渡せる」形）・`renderWithClient` ・`stubUpdateConfig(mutate?)` ・`stubAuthStatus(passwordSet)`（`vi.mocked(...).mockReturnValue` の写し）・既定の LAN の値の定数。
- **共有しなかった**＝`vi.mock(...)` の 3 つ（ファイルの先頭へ巻き上がる必要があり、qr 側だけ `qrcode.react` も差し替える）・docblock の `@vitest-environment-options` ・qr 側の定数（`WRONG_HOST` 等）。足場の import は各ファイルのモックを受け取る。
- テストの数 ・名前 ・expect＝不変（HEAD と `it(` ・`expect(` の行を突き合わせて一致。7 ＋ 5 件）。2 ファイルの Vitest＝12 passed。

---

## 6. テスト

### 6.1 基準値（編集の前に取り終えた＝`E-934`。起点 `2cd1a80`）

| 検査 | 結果 |
|---|---|
| `go test -count=1 ./...` | EXIT=0 ・ok 73 ・FAIL 0 |
| `go test -count=1 -tags=debug ./...` | EXIT=0 ・ok 74 ・FAIL 0 |
| `cd web && pnpm test --run` | EXIT=0 ・338 files ／ 4938 passed ／ 0 failed |
| `pnpm typecheck` | **EXIT=254＝script が無い**（`ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL`）⇒ 同じ範囲の `pnpm lint`（= `tsc --noEmit`。`web/CLAUDE.md` §3）で代えた＝EXIT=0 |
| `pnpm typecheck:e2e` | EXIT=0 |
| `make e2e`（全数・単独） | **EXIT=2 ・657 passed ／ 1 failed ／ flaky 0**（`m56-05:198` 幅 1280＝§6.4） |

### 6.2 段 (ii)（編集の後。`make e2e` は最後に単独）

| 検査 | 結果 |
|---|---|
| `check-artifact-integrity.sh`（最初） | EXIT=0 ・違反なし |
| 残り 27 本の `check-*.sh` | **24 本 EXIT=0**。**3 本 EXIT=2**＝`check-release-archive` ・`check-release-extraneous` ・`check-release-version`。どれも `dist/release` が要る（`make release-archives` の後に回すリリースの検査）。本 container には `dist/` が無い。3 本の `--self-test` は EXIT=0（合格）。本束はリリースの成果物を作らない ・触らない |
| `app-build-supplychain-check.sh --self-test` | EXIT=0 ・22 passed ／ 0 failed |
| `go test -count=1 ./...` ／ `-tags=debug` | EXIT=0 ・ok 73 ／ EXIT=0 ・ok 74（Go のコードは触っていない） |
| `pnpm test --run` | EXIT=0 ・338 files ／ 4938 passed ／ 0 failed（足場はテストとして数えられない＝ファイル数は同じ） |
| `pnpm lint` ／ `pnpm typecheck:e2e` | EXIT=0 ／ EXIT=0（取り込みの後にも再度 EXIT=0） |
| `make e2e-only`（#1 の 5 本 ＋ #2 の 28 本） | EXIT=2 ・135 passed ／ 1 failed（同じ m56-05） |
| `make e2e-only P='m18-03b m44-03 m24-04 m24-12 --repeat-each=2 --retries=0'`（取り込みの後） | EXIT=0 ・56 passed ／ 0 failed ／ `purgeCombos` の警告 0 |
| `make e2e-only P=m28-02c`（取り込みの後） | EXIT=0 ・6 passed |
| **`make e2e`（全数・単独・HEAD `db065c4` のコード）** | **EXIT=2 ・657 passed ／ 1 failed ／ flaky 0**。落ちたのは `m56-05:199`（行は 1 つ下がっただけ＝import の 1 行）の幅 1280、**Received 45**＝基準値と同じ箇所 ・同じ値（§6.4）。`purgeCombos` の警告 0 |

- **★1 本目の `check-*.sh` の結果の訂正**: 最初の一括（`#1` ・`#2` のコミットの直後）は全 28 本「rc=0」と出たが、**ループの `echo "$(basename $f) rc=$?"` の `$?` が `basename` の終了コードを拾っていた**（ログには 3 本とも `ERROR: dist/release が在りません` が出ていた）。2 本目（上の表）は終了コードを変数へ取ってから出した。
- **★全数の 1 本目（編集の後 ・取り込みの前）は途中で止めた**（279/658・それまで失敗 0）。レビューの取り込みで `web/e2e/` を直すため、直した後に全数を 1 回で取り直した（上の表の最後の行）。

### 6.3 破壊確認（すべて戻した）

1. **#1**＝m18-03b B の `modifiers.notes` を外し、`make e2e-only P='m18-03b -g FR301 --repeat-each=2 --retries=0'`：
   - 直した形 → EXIT=0 ・`2 passed`
   - 外した形 → EXIT=2 ・`1 failed ／ 1 passed`。2 回目が `{"code":"VAL-C02",…,"message":"同一キャラ・同一レシピ・同一状況のコンボが既に存在します(id=1)"}`（1 回目の基底＝使い捨ての DB の 1 本目）
2. **#3**＝`GOVULN_TOOLCHAIN_MISMATCH_RE` を当たらない値へ替えて `--self-test`：
   - 取り込みの前（21 件）→ `19 passed / 2 failed`（9a ・9d）
   - 取り込みの後（22 件）→ `19 passed / 3 failed`（9a ・9d ・9e。「Go の版ずれ」が無い ／「ネットワーク/FW」が在る で赤）
   - 戻して → `22 passed / 0 failed`

戻した後の `git status --short`（どれもコミットの前に打った。戻したことは、壊した値が残っていないこと〔#3 は自己検査が全件 passed ／ #1 は `grep -c 'notes: memo'` が 1〕で確かめた）:

- #3（1 回目）の直後＝` M scripts/app-build-supplychain-check.sh` の 1 行だけ（本来の変更。`16a0b52` で commit）。
- #1 の直後＝` M web/e2e/…` の 37 行（#1 ・#2 の本来の変更だけ。`web/e2e/` の外は 0。`2eb470b` で commit）。
- #3（2 回目＝取り込みの後）の直後＝取り込みの本来の変更 7 行（` M scripts/app-build-supplychain-check.sh` ・` M web/e2e/` の 6 ファイル ・`?? docs/progress/…-review.md`）。`db065c4` で commit。

### 6.4 着手前からの赤（本束の外）

`m56-05-inline-edit-compact.spec.ts:198`「幅 1280: セットプレイを持つ行でも、一覧 ・マイコンボの表は枠に収まる」＝**一覧（閉じた）の横のはみ出しが 45px**（`Expected: <= 0`）。**main（`2cd1a80`）の着手前の全数でも、単独（`make e2e-only P=m56-05`＝EXIT=2 ・2 passed ／ 1 failed）でも、retry でも同じ 45 で赤**＝決定的。本束の後の全数でも同じ箇所 ・同じ 45。本束は prod の表を触れない（表の幅は投入プロンプトの「やらないこと」の `table-width-locale-changes-unwatched` の隣）⇒ 原稿 3。

---

## 7. `git diff --stat 2cd1a80..HEAD`

```
 .claude/commands/app_build_check.md                |   3 +
 ...improvement-lane-bundle-14-completion-report.md | 223 +++++++++++++++++++++
 .../20261129-improvement-lane-bundle-14-review.md  | 109 ++++++++++
 docs/progress/progress-log.md                      |   6 +
 scripts/app-build-supplychain-check.sh             |  86 +++++++-
 web/e2e/m12-06-presence-detection.spec.ts          |   4 +-
 web/e2e/m18-03b-materialize.spec.ts                |  16 +-
 （web/e2e の spec 29 本・中略。#2 の import の付け替えは 1 本あたり 2〜9 行）
 web/e2e/m24-04-editor-input-safety.spec.ts         |  12 +-
 web/e2e/m24-12-editor-rebuild.spec.ts              |  21 +-
 web/e2e/m28-02c-game-update.spec.ts                |  13 +-
 web/e2e/m44-03-editor-tabs.spec.ts                 |  15 +-
 web/e2e/support/character.ts                       |  13 ++
 web/e2e/support/combo-api.ts                       |  41 ++--
 web/e2e/support/new-combo.ts                       |   5 +
 web/e2e/support/setplay-api.ts                     |   8 +-
 web/e2e/support/setup-link.ts                      |  11 +-
 .../config/SettingsSectionNetwork.fixture.tsx      |  81 ++++++++
 .../config/SettingsSectionNetwork.qr.test.tsx      |  64 ++----
 .../config/SettingsSectionNetwork.test.tsx         |  53 +----
 46 files changed, 706 insertions(+), 191 deletions(-)
```

（本報告の行数は上の時点。本節を書いた後に本報告 ・レビューの記入が増える）

**0 行であるべき面**＝`git diff --numstat 2cd1a80..HEAD -- docs/process/parallel-board.md docs/handover/followup-backlog.md docs/design/ 'docs/handover/*playbook*' internal/ migrations/ .github/ .claude/settings.json .claude/hooks/ go.mod web/package.json` → **0 行**。`web/src` で変わったのはテスト 2 本と足場 1 本だけ（`SettingsSectionNetwork.fixture.tsx` ・`.qr.test.tsx` ・`.test.tsx`）。新しい依存なし。

---

## 8. 申し送り（followup の原稿。設計卓が畳む）

| 原稿 | 発生元 | 未解消の理由 | 再開に必要な条件 | 記録日・状態 |
|---|---|---|---|---|
| 1 `e2e-published-fixture-cleanup-outside-finally`（新規・低） | 本報告 §2.1 | 一意の値そのものが無く、後片付けが finally の外にあるか無い本登録の下ごしらえ＝`m38-01`（4 本 ・後片付け無し）・`m27-02b`（5 か所）・`m21-05:146` ・`m12-06-draft-promotion:26`。途中で落ちると自身の retry が VAL-C02 で必ず落ち、本来の失敗が読めなくなる。束 14 の射程（memo だけに一意の値）の外 | 同じ形（`completeNewComboSave` の `onCreated` か保存の応答で id を積み、afterEach で `purgeCombos`）で直す手番を起こす | 2026-11-29 ・未着手・低 |
| 2 `e2e-spec-local-ryu-lookup`（新規・低） | 本報告 §3 | spec の中で自前に ryu を引く 18 本（`cs.find((x) => x.code === "ryu")` 等）が残る。support の 3 つのヘルパの外 | 置き換えるなら `support/character.ts` の `ryuCharacterId` ／ `characterIdOf` へ。送る要求は同じ 1 本 | 2026-11-29 ・未着手・低 |
| 3 `e2e-m56-05-width-1280-overflow`（新規・中） | 本報告 §6.4 ・§10 | 着手前の main で決定的に赤（一覧の閉じた行がはみ出す）。**2026-11-30 開発者機でも再現した（40px。container は 45px）⇒ container 特有ではなく、表が本当に枠からはみ出している。** prod の表の幅で、本束の射程の外 | 表の幅の手番（`table-width-locale-changes-unwatched` の周り）を起こす。セットプレイを持つ行の閉じた状態で、幅 1280 の一覧の列の幅を見直す | 2026-11-29 ・未着手（開発者機で再現 2026-11-30） |
| 5 `devcontainer-nested-projects-in-go-pattern`（新規・中） | 本報告 §10.1 ／ 開発者（2026-11-30） | devContainer に相乗りさせた別プロジェクト（`tacpendium-comboauction/` ・`tacpendium-setplay/`。どれも `.gitignore` 済み ・リポジトリには入っていない）が、go.mod を持たないと本体の `./...` に入る。`/app_build_check` の govulncheck が毎回「読み込みの失敗」で止まる（判定は CAUTION）。`go test ./...` ・`go vet ./...` 等の `./...` を使う道具にも同じことが起こりうる。CI ・クラウドのクローンには無いので起きない。**開発者の要望＝相乗りはしばらく続けるので、対象外にする方法が欲しい** | 案（§10.1）から開発者が選ぶ。推し＝(A) 相乗りの置き場を `_` か `.` で始まるディレクトリにする（Go の `./...` は仕様で読まない。検査 ・Makefile を変えずに全部の道具に効く）。スクリプトで外す (C) は検査の対象を変えるので設計卓の裁定が要る | 2026-11-30 ・未着手（開発者の判断待ち） |
| 4 `ui-japanese-literals-fixture-tsx-not-excluded`（新規・低） | レビュー 低-3 | `scripts/check-ui-japanese-literals.sh:347` の除外は `\.fixture\.ts$` だけで、`.fixture.tsx`（本束の `SettingsSectionNetwork.fixture.tsx`）は prod として走査される。今は日本語の文字列が無く違反なし。scripts は本束で `app-build-supplychain-check.sh` しか触れない | 除外を `\.fixture\.tsx?$` へ広げる（検査の変更なので、検査を触ってよい手番で） | 2026-11-29 ・未着手・低 |
| 5 `e2e-m18-03b-uniqueness-key-mismatch`（**閉じる**） | 本報告 §2 | — | — | 2026-11-29 ・**解消** |
| 6 `e2e-seed-ryu-helpers-three`（**閉じる**） | 本報告 §3 | — | — | 2026-11-29 ・**解消** |
| 7 `app-build-check-conflates-load-failure-with-network`（**閉じる**） | 本報告 §4 | — | — | 2026-11-29 ・**解消** |
| 8 `e2e-fixture-duplication-settings-network`（**閉じる**） | 本報告 §5 | — | — | 2026-11-29 ・**解消** |

---

## 9. レビュー

独立したレビューを 1 回（`tacpendium-reviewer`。メイン会話の文脈を持たない新しい文脈。対象 `2cd1a80..2eb470b`）＝[20261129-improvement-lane-bundle-14-review.md](20261129-improvement-lane-bundle-14-review.md)。

- 指摘＝高 1 ・中 2 ・低 4。**採用 6 ・不採用 1**（低-3＝触ってよい範囲の外 ⇒ 原稿 4）。「高」の不採用は無い。
- 取り込み＝`db065c4`（コード）・本報告の §6 の書き方（中-2）。取り込みの判断と後の確かめはレビュー報告の末尾の「取り込み」の節。
- 再レビューは回していない（往復の上限 2 回の内。取り込みは指摘の直し方どおりで、確かめは §6.2 の取り込みの後の行）。

---

## 10. 開発者の確認（2026-11-30）の後の追補

開発者が手元（devContainer）で 2 つを回した。

1. **`make e2e-only P=m56-05`** → 幅 1280 のテストが **40px** で赤（container は 45px）。**container 特有ではない**と分かった ⇒ 原稿 3 を更新した（値の違いは字形の差と見られる。どちらも 0 を超える）。
2. **`/app_build_check`** → 総合判定 CAUTION（Go の整合性 OK ・npm 0 件 ・除外 3 件有効）。govulncheck が exit 1 で落ち、**旧い文のまま「ネットワーク/FW」と出た**。実際の原因は、作業ツリーに置かれた別リポジトリ（`.gitignore` 済み ・go.mod が無い）が `./...` に入り、その import が解決できなかったこと（`could not import … (invalid package name: "")`）。**版ずれではない読み込みの失敗が、まだ「届かない」と取り違えられていた**＝本 followup（`app-build-check-conflates-load-failure-with-network`）の名前そのものの穴。

**直したこと（#3 の追補。判定 ・終了コードは不変）**:

- 手元で同じ形を再現した（作業ツリーに go.mod の無い一時ディレクトリを置き、解決できない import を書いて govulncheck を当てた → exit 1 ・stderr の先頭が `govulncheck: loading packages:` ・`invalid package name: ""`。確かめた後に消した）。本当に届かないときは、読み込みの後の取得の段（`govulncheck: fetching vulnerabilities: …`）で落ちる。
- 書き分けを 3 通りにした（順に）＝**版ずれ**（従来）→ **読み込みの失敗**（新規＝`GOVULN_LOAD_FAILURE_RE='^govulncheck: loading packages:'`。見出しと `For details…` を飛ばして原因の行を最大 3 行 ＋「対処: ./... に入っているパッケージを確かめる(go.mod の無い入れ子のディレクトリ ・リポジトリは本体の一部として読まれる)」）→ **ネットワーク/FW**（従来・それ以外）。どれも `cannot_run`。
- 自己検査 9f（読み込みの失敗の文が出て、「ネットワーク/FW」「Go の版ずれ」「For details…」が出ない）。**EXIT=0 ・23 passed ／ 0 failed**。
- 破壊確認＝`GOVULN_LOAD_FAILURE_RE` を当たらない値にすると 9f が赤（22 passed ／ 1 failed）→ 戻して 23 passed。戻した後の `git status --short`＝` M scripts/app-build-supplychain-check.sh` の 1 行（本来の変更）。
- 実物＝上の一時ディレクトリを置いたまま本スクリプトを回した（pnpm だけ合成の空の結果）→ EXIT=0（CAUTION）・「読み込みの失敗」の文と原因の 3 行が出た。一時ディレクトリは消した。
- `.claude/commands/app_build_check.md` の補足を 3 通りの読み方へ。

### 10.1 devContainer に相乗りさせた別プロジェクトを `./...` の対象外にする方法（開発者の要望 ・原稿 5）

**事実**: `tacpendium-comboauction/` は combomgr にコミットされていない（`.gitignore:10` ・`:124` で無視。`/tacpendium-setplay/` も `:122` で無視。`git log --all -- tacpendium-comboauction` は 0 件 ・クラウドのクローンにも無い）。**devContainer の作業ツリーにだけ在る**ので、CI ・クラウドでは起きない。Go の `./...` は、go.mod を持たない下位ディレクトリを本体のモジュールの一部として読む（`.gitignore` は見ない）。⇒ `/app_build_check` の govulncheck のほか、`go test ./...` ・`go vet ./...` ・`go build ./...` も同じ入れ子を読みうる。

**対象外にする案**（推しの順）:

| 案 | やり方 | 効く範囲 | 費用 ・注意 |
|---|---|---|---|
| **(A) 置き場の名前を `_` か `.` で始める（推し）** | 相乗りを `_sidecar/tacpendium-comboauction/` 等へ置く（devContainer の配置 ・`.gitignore` の 1 行を合わせる） | **Go の仕様で `./...` は `_` ・`.` で始まるディレクトリと `testdata` を読まない** ⇒ govulncheck ・go test ・go vet ・go build の全部に、検査 ・Makefile を変えずに効く | 置き場を移すだけ。相乗り先のプロジェクトの中身は触らない |
| (B) 入れ子に go.mod を置く | 相乗りの各ディレクトリの直下に go.mod（そのプロジェクトのもの）を置く | go.mod の在る所でモジュールが切れ、本体の `./...` から外れる | 相乗り先のプロジェクトに go.mod が無い場合はそちらにファイルを足すことになる。プロジェクトが増えるたびに要る |
| (C) スクリプト側で外す | `app-build-supplychain-check.sh` が `./...` ではなく「git が追跡しているパッケージ」（`git ls-files '*.go'` のディレクトリ）か、環境変数で渡したパターンだけを検査する | `/app_build_check` だけ（go test 等には効かない） | **検査の対象を変える**ので設計卓の裁定が要る（緩める方向に読める）。CI の対象と食い違わないことの確認が要る |

**推しの理由**: (A) は相乗りがいくつ増えても置き場 1 つで済み、Go の全部の道具に効き、本リポジトリの検査を 1 行も変えない（検査を緩めたことにならない）。(B) はプロジェクトごとに手当てが要り、(C) は `/app_build_check` にしか効かない。

**開発者の手元の govulncheck の結果について**: 入れ子のリポジトリ（`tacpendium-comboauction/`）が作業ツリーにある限り、Go の CVE 検査は毎回この読み込みの失敗で止まる（判定は CAUTION のまま）。CVE まで見るときは、そのディレクトリを作業ツリーの外へ移すか、その位置に go.mod を置いて本体のモジュールから外す（本束はリポジトリの外のものに触れていない）。

