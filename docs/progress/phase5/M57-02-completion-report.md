# M57-02 完了報告——入力の上限（メモ ・ステップ数 ・リンク類 ・修飾の文 ／ 設定の API の値）と、仮の検証コードの番号への差し替え

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M57-02-input-limits.md` v1.0.0 |
| ブランチ | `claude/cool-maxwell-x7pjc9`（セッション開始時から claude/ ブランチ。`git switch -c` は打っていない） |
| 着手基点 | `9d431db`（`Merge pull request #476`） |
| コミット | Go の上限 ・差し替え `92e2713` ／ 設定 API ・テスト `f153f61` ／ 画面 ・ロケール `01cef7a` ／ 取り込み `e0b6c9d` ／ ほかは §11 |
| 作成 | 製造担当（Claude Code）/ 2026-11-13 |

---

## 1. 要約

- **コンボの上限**（`VAL-C22`〜`C25`・ERROR・本登録 ・仮登録とも）: メモ 2000 字 ／ ステップ数 200 ／ メディア 3 列（`link` ・`videoPath` ・`imagePath`）各 2000 字 ／ ステップの `modifiers.notes` 2000 字。入口＝`POST /api/combos`（CSV の確定も）・`PUT` ・`PATCH`（送られた欄だけ）・昇格 ・**materialize**（着手前は長さの検証を通らない経路だったため `ValidateComboLengths` を足した）。
- **セットプレイの上限**（`VAL-S10` ・`S11`）: ステップ数 200 ／ 名前 ・説明 ・ステップの `modifiers.notes` 各 2000 字。入口＝`POST /api/combos/:id/setups`（CSV の確定も）・`POST /api/combos` の `setups[]`・`PATCH /api/setups/:id`。**★レシピを送らない PATCH（名前 ・説明だけ）は着手前 `ValidateSetupUpdate` を通らない経路だった**ため、`UpdateSetup` が `ValidateSetupLengths` を直接呼ぶようにした。
- **CSV の取込のプレビュー**: `csvcore` に同じ定数 ・同じコードの鏡を入れた。上限を超える行はその行だけ ERROR で取り込まない。無害化（書き出しの先頭の `'`）を剥がした後に数える。
- **画面**: 201 手目の追加を無効にし、上限に達したら短く表示する（コンボ ・セットプレイの両エディタ。足す口は `useStepListEditing.add` の 1 か所で、ボタン ・仮想 ・物理コントローラ ・キーボード ・コマンド技の入力すべてに効く。技変更の置き換えは手数が増えないため通す）。zod に `steps.max(200)` を保存の前の防御として足した。文字数の zod は 2000 のまま（リテラルを定数参照へ）。
- **設定の API**（`VAL-G01`〜`G04`）: `logging.level` の値域（正本＝ログの初期化の `parseLevel`）／ `logging.file` が空 ／ `logging.file` が DB ファイル（付随の `-wal` ・`-shm` ・`-journal`、環境変数 `TACPENDIUM_DB_PATH` の DB を含む）・`config.toml` と同じパス（正規化した絶対パス）／ サイズ類 3 つが負。応答は `VAL-P08` と同じ 422 `validation_failed` ＋ `issues[]{field, message}`。**起動の側は変えていない。**
- **差し替え**: `VAL-C-MOVE-MISSING`→`VAL-C20` ／ `VAL-PUNISH-REF-MISSING`→`VAL-C21` ／ `VAL-S-MOVE-MISSING`→`VAL-S08` ／ `VAL-S-PARENT-CHARACTER`→`VAL-S09` ／ `VAL-LOCALID-DUP`→`VAL-I11`。Go の定数の名前は据え置き（§4.2）。ロケールのキーは 5 言語すべて移した。
- **スキーマ ・マイグレ ・既存の行は変えていない。** `docs/design/` ・`followup-backlog.md` ・依存も変えていない。

## 1.1 Plan の承認（開発者の回答の引用・§9.4）

AskUserQuestion への開発者の回答（2026-11-13）:

- §9.4-3 画面のステップ数の上限の見せ方＝「**追加を無効＋短い表示 (Recommended)**」
- §9.4-2 上限を超える既存の行を保存し直すとき＝「**保存を止めて誤りを出す (Recommended)**」
- （追加の問い）`VAL-G01`〜`G04` の issue の形＝「**VAL-P08 と同じ形のまま (Recommended)**」（code を足さない）

§9.4-1（字数の数え方）は問わなかった——ずれが無いため。zod 4.6.7 の `string().max()` はコードポイント数（`node_modules/zod/v4/core/checks.js` の `util.codePointLength`）、Go は `utf8.RuneCountInString` で同じ単位。その後、計画（ExitPlanMode）が承認された。

## 2. §3.3 着手前の確認の結果

1. **仮の検証コード 5 つの全数**（着手基点。**単位**＝`docs/` の外は 39 行＝39 出現、`docs/` は 62 行 ・86 出現〔歴史の記録＝対象外〕。初版の「全 123 件 ・`docs/` 84 件」は単位が混ざっていた＝レビュー 低-4 で直した）。`docs/` の外 39 件＝Go の定数の定義 5 ／ Go のコメント 3 ／ Go のテスト 6（うち `comboio/m57_01_local_id_test.go` の 3 行はリテラルを見る）／ ロケール 25（5 言語 × `errors.val.*` 4 ＋ `comboImport.val.VAL-LOCALID-DUP`）。TS のコード ・TS のテスト ・E2E ・golden は 0 件。
2. **上限を掛ける項目**: コンボ＝`memo` ・`link` ・`video_path` ・`image_path` ・ステップ数 ・各ステップの `modifiers.notes`（`Modifiers` で自由文は `notes` だけ。`flags` ・`type` は固定選択の値）。セットプレイ＝`name` ・`description` ・ステップ数 ・各ステップの `modifiers.notes`（`VAL-S11` の対象）。**画面の zod の着手前の上限**: memo ・メディア 3 列 2000 字 ／ `notes` 200 字（ほかに止めない 50 字の警告）／ ステップ数 ・セットプレイの名前 ・説明は上限なし。
3. **書き込みの入口**:

   | 入口 | 通る検証 | 本サブの当て方 |
   |---|---|---|
   | `POST /api/combos` ・`PUT` ・昇格 ・CSV の確定 | `ValidateComboForCreate` | C22〜C25 |
   | `PATCH /api/combos/:id`（非昇格） | `ValidateMetadataRanges`（送られた欄） | C22 ・C24（PATCH はステップを運ばない） |
   | materialize | `ValidateDamageRange` ＋ 必須だけ | **`ValidateComboLengths` を足した**（基底を写すため） |
   | 同梱 `setups[]` ・`POST .../setups` ・CSV の確定 | `ValidateSetupCreate` | S10 ・S11 |
   | `PATCH /api/setups/:id` | `ValidateSetupUpdate`（**`Steps != nil` のときだけ呼ばれる**） | S10 ・S11。レシピを送らない更新は `UpdateSetup` が `ValidateSetupLengths` を直接呼ぶ |
   | CSV のプレビュー | `csvcore` だけ | 同じ定数で鏡 |
   | `PUT` の `setups[]` | 読まれていない（書かれない） | 対象外（設計伝達レポート §4） |

4. **既存の行で上限を超えるもの**（dev の DB は触っていない）: migrations の seed にコンボ ・セットプレイの行は無い。`character_data/*.csv` は技のデータだけ。テストの固定 CSV の最大＝memo 46 字 ・recipe 148 字（3 ファイル）。上限を超える行を作る既存の Go ・TS のテストも 0 件。⇒ **§9.3-1 の撤退条件に当たらない。** 上限を超える行を保存し直すと（§9.4-2）他の ERROR と同じく止まる（昇格 ・materialize も止まる＝テストあり）。
5. **`validateConfig` の今の形**: `internal/service/config/service.go` の `validateConfig` は `{field, message}` だけを返す（code を持たない）。着手前は `logging.level` ・サイズ類を見ていなかった。level の値域の正本＝`internal/infra/log/log.go` の `parseLevel`（大小 ・前後の空白を問わない。`debug` ／ `info` ／ 空 ／ `warn` ／ `warning` ／ `error`）。サイズ類は `max_size_mb` ・`max_backups` ・`max_age_days` の 3 つ（`compress` は無い）。`config.toml` のパスは `NewService` の `configPath`。DB は `cfg.Database.Path`（空は OS の既定＝`dbinfra.ResolveDBPath`、相対は作業ディレクトリ基準）。ログは `config.ResolveAppPath`（実行ファイルの置き場が基準）。
6. **段 (ii) の基準値**（着手基点 `9d431db` を `git archive` で写した別ディレクトリで回した。作業と同時に回して汚さないため）:

```
make test-go-debug  EXIT=0
make test-web       EXIT=2  (Tests 1 failed | 4626 passed (4627))
  FAIL ComboEditor.golden.test.tsx > punish-dash-lead-drive-impact（遅延した check-duplicate の fetch が 1 件多い＝負荷で出る時間依存）
make e2e            607 passed (13.2m)  ※ EXIT=2 は後段の「git リポジトリ内で実行してください」(写しが git でないため)
```

## 3. 実装（as-built）

| 面 | ファイル |
|---|---|
| 上限の正本 ・写し | `internal/model/input_limits.go`（新規）／ `web/src/constants/input-limits.ts`（新規）／ 同期テスト `internal/model/input_limits_sync_test.go`（新規） |
| コンボ | `internal/service/validation/combo.go`（`validateComboTextLengths` ・`validateComboStepLimits` ・`ValidateComboLengths`）／ `internal/service/combo/materialize.go` |
| セットプレイ | `internal/service/setup/validate.go`（`ValidateSetupLengths`）／ `internal/service/setup/service.go` |
| CSV | `internal/service/comboio/csvcore/validate.go`（`checkComboTextLengths` ・`checkRecipeLimits`）／ `internal/service/comboio/import.go`（`VAL-I11`） |
| 設定 API | `internal/service/config/service.go`（`validateLogging` ・`logFileCollision`）／ `internal/infra/log/log.go`（`ValidLevel`） |
| 画面 | `useStepListEditing.ts`（`maxCount` ・`atLimit`）／ `RecipeBuilder.tsx` ・`SetupRecipeEditor.tsx` ／ `schema.ts` ／ ロケール 5 本 |
| 差し替え | `validation/combo.go` ・`validation/reference.go` ・`setup/validate.go` ・`comboio/import.go`（値の文字列）、コメント ・テストの期待 |

**新しい検証の field ・文言**（Go のサービス層。文言は既存の `VAL-C19` に揃え末尾に `(現在: N)`）:

| 番号 | field | 文言の形 |
|---|---|---|
| VAL-C22 | `memo` | メモは 2000 字以内である必要があります(現在: N) |
| VAL-C23 | `steps` | レシピのステップは 200 手以内である必要があります(現在: N) |
| VAL-C24 | `link` ／ `videoPath` ／ `imagePath` | リンク ／ 動画のパス ／ 画像のパスは 2000 字以内… |
| VAL-C25 | `steps[N].modifiers.notes`（N は `stepOrder`＝VAL-C20 と同じ） | ステップの補足は 2000 字以内… |
| VAL-S10 | `steps`（同梱は `setups[k].steps`） | レシピのステップは 200 手以内… |
| VAL-S11 | `name` ／ `description` ／ `steps[i].modifiers.notes`（i は 0 始まり＝VAL-S08 と同じ） | セットプレイ名 ／ 説明 ／ ステップ i+1 の補足は 2000 字以内… |
| VAL-G01 | `logging.level` | invalid logging.level "x" (want "debug", "info", "warn" or "error") |
| VAL-G02 | `logging.file` | logging.file must not be empty |
| VAL-G03 | `logging.file` | logging.file must not point to the database file ／ config file |
| VAL-G04 | `logging.maxSizeMb` ・`logging.maxBackups` ・`logging.maxAgeDays` | invalid logging.maxSizeMb -1 (want >= 0) |

CSV の行の issue は `[VAL-C22] memo: exceeds 2000 characters (current: N)` の形（`csvcore` の既存の英語の文面に揃えた）。

### 3.1 設計判断（複数案と選定理由）

- **上限を仮登録にも当てる**: (a) 当てる ／ (b) 本登録だけ。→ (a)。F-06 は「保存される量」の問題で本登録か否かに依らない。`VAL-C19` も仮登録に当てている。指示書 §4.1 の「全入口」とも合う。
- **materialize**: (a) 長さの検証を足す ／ (b) 写すだけなので足さない。→ (a)。基底が CSV 等で上限を超えていれば、上限を超えたコンボが新しく生まれる。`ValidateDamageRange` を足した先例（M43-16）と同じ形。
- **名前 ・説明だけの PATCH**: (a) `ValidateSetupUpdate` の呼び出しを `if` の外へ出す ／ (b) 長さの検証だけを `else` で呼ぶ。→ (b)。(a) は `VAL-S06`（名前を空へ）も効くようになり、本サブの射程を越えて振る舞いが変わる。`VAL-S06` の同じ穴は設計伝達レポート §4 へ送った。
- **`VAL-G03` の比較の相手**: DB は `cfg.Database.Path` と環境変数 `TACPENDIUM_DB_PATH`（次の起動で実際に開く方）の両方、SQLite の付随ファイル（`-wal` ・`-shm` ・`-journal`）も同じ扱い。Windows ・macOS は大小を無視して比べる。推測: 付随ファイル ・環境変数 ・大小の扱いは「DB ファイルと同じパス」の趣旨（ログを DB へ書かせない）から製造が足した。
- **level の値域の正本**: (a) `infra/log` に `ValidLevel` を公開して呼ぶ ／ (b) 設定のサービスに値の一覧を書く。→ (a)（写しを増やさない）。import の循環は無かった。
- **`notes` の画面の上限 200 字は据え置き**: サーバの 2000 字は API ・CSV の入口の上限で、画面より緩い側なので矛盾しない（指示書 §1.2-3「文字数は今のまま」）。
- **ロケールの訳文に上限の数を書かない**（`errors.val.*`）: 値は定数にあり、訳文へ写すと定数だけ変えたときに失効する。画面の表示（`stepLimitReached` ・`stepsTooMany`）は `{{max}}` で差し込む。`ja` の `errors.val.*` は空文字（サーバの文面をそのまま出す＝既存の形）。
- 推測: 定数 ・関数 ・テストの名前、文言の言い回しは製造の判断（指示書 §9.2）。

## 4. テスト

| 種類 | ファイル（新規はすべて `+` だけ） | 中身 |
|---|---|---|
| Go | `internal/service/combo/m57_02_input_limits_test.go` | C22〜C25 の上限ちょうど ／ +1 を作成（本登録 ・仮登録）・PUT ・PATCH（4 欄）・昇格（既存の超過行）・materialize（既存の超過行）・同梱の S10 ・S11 |
| Go | `internal/service/setup/m57_02_input_limits_test.go` | S10 ・S11 の作成（ちょうど ／ +1）・更新（レシピ ・名前だけ ・説明だけ ・説明＋レシピ） |
| Go | `internal/service/comboio/csvcore/m57_02_input_limits_test.go` | プレビューの行（コンボ 6 項目 × 本登録 ・仮登録 × ちょうど ／ +1、セットプレイ 4 項目）・無害化の `'` を数えない |
| Go | `internal/service/config/m57_02_logging_validation_test.go` | G01（11 値）・G02 ・G03（DB ・正規化 ・付随 3 種 ・config ・重ならない 2 つ）・環境変数の DB ・G04 |
| Go | `internal/api/config/m57_02_logging_validation_test.go` | 本物のサービスで 422 の形（code を持たない） |
| Go | `internal/model/input_limits_sync_test.go` | 正本と画面の写しの一致 |
| Vitest | `web/src/features/combo/m57-02-input-limits.test.ts` | zod のステップ数 ／ `useStepListEditing` の `maxCount`（連続の候補 ・置き換え）／ 差し替えたコード ・新しいコードの訳文 ／ 取込のプレビューの訳文 |
| Vitest | `RecipeBuilder.test.tsx` ・`SetupRecipeEditor.test.tsx`（追記） | 200 手で［追加］が無効 ・上限の表示 ／ 199 手では出ない |
| E2E | 足していない | 理由: 上限の判定は Go の入口ごとのテストと画面の部品のテストで網羅した。200 手を画面で入れる E2E は重く、守るものが部品のテストと同じ。5 コードの文字列を見る既存の spec は 0 件（§2-1）で、更新も要らなかった |

**期待を直した既存のテスト**: `comboio/m57_01_local_id_test.go`（`[VAL-LOCALID-DUP]` → `[VAL-I11]` の 3 行）／ `combo/materialize_test.go` ・`api/punish/m57_01_missing_refs_test.go`（コメント ・Fatalf の文字列だけ）。

## 5. 常設の golden の差（`SUPP-001` §5.5.9＝「常設の golden（出力全体を凍結するテスト）」）

**差は 0**（golden の `testdata/` に 5 コードの文字列は無い＝§2-1。`TestConfigUpdateGolden` も既存のケースがすべて妥当な値で、差は出なかった）。更新はしていない。

## 6. 破壊確認（§4.3）

**(1) `VAL-C23` の判定を外す**（`validateComboStepLimits` の条件を `false &&`）→ 201 手のテストが赤:

```
--- FAIL: TestM5702_Create_Limits (0.23s)
    --- FAIL: TestM5702_Create_Limits/draft=false/steps/boundary=false (0.23s)
        m57_02_input_limits_test.go:92: issues = [], want ERROR VAL-C23 on steps
FAIL	github.com/plexiblinp/tacpendium/internal/service/combo	0.238s
EXIT=1
```

**(2) `VAL-G03` の判定を外す**（`logFileCollision` の結果を見ない）→ DB のパスにするテストが赤:

```
--- FAIL: TestM5702_G03_LoggingFileCollision (0.03s)
    --- FAIL: TestM5702_G03_LoggingFileCollision/db (0.00s)
        m57_02_logging_validation_test.go:129: issues = [], want only logging.file → database file
    --- FAIL: TestM5702_G03_LoggingFileCollision/db-not-clean (0.00s)
    --- FAIL: TestM5702_G03_LoggingFileCollision/db-wal (0.01s)
    --- FAIL: TestM5702_G03_LoggingFileCollision/db-shm (0.01s)
    --- FAIL: TestM5702_G03_LoggingFileCollision/db-journal (0.00s)
    --- FAIL: TestM5702_G03_LoggingFileCollision/config (0.00s)
EXIT=1
```

**(3) ロケールのキー `errors.val.VAL-C20` を旧の名前 `VAL-C-MOVE-MISSING` へ戻す。**

- **5 言語とも戻すと、既存の検査 `locales.test.ts` は赤にならない**（`Test Files 7 passed (7)` ・`Tests 79 passed (79)`・EXIT=0）。同検査は言語間のキーの一致と空文字だけを見ており、Go のコードとキーの対応は見ない（`referenced-keys.test.ts` も動的なキー `errors.val.${code}` を見ない）。**⇒ 既存の検査では検出できない。** 本サブで足した `m57-02-input-limits.test.ts` は赤になる:

```
     × VAL-C20 は en で訳文、ja でサーバの文面 8ms
 FAIL  src/features/combo/m57-02-input-limits.test.ts > 差し替えた検証コードと新しいコードの訳文(5 言語のキーは locales.test.ts が揃える) > VAL-C20 は en で訳文、ja でサーバの文面
 Test Files  1 failed | 8 passed (9)
      Tests  1 failed | 111 passed (112)
EXIT=1
```

- **1 言語（en）だけ戻すと `locales.test.ts` が赤**（`ja のキーはすべて en に存在する` ・`en のキーはすべて ja に存在する` の 2 件）。

**戻した後**: `git status --short` の出力は空（3 つとも戻した）。

## 7. 段 (ii) の結果（`rules-work-map` §1.1＝Go のサービス層 ・model ・infra ・画面）

**取り込み（`e0b6c9d`）の後の値**（`rules-work-map` §1.2 の取り込みの行＝段 (ii) を取り込み後のものに差し替えた）:

```
make test-go-debug > /tmp/m5702/go2.txt 2>&1; echo "EXIT=$?"   → EXIT=0
grep -cE "^--- FAIL" /tmp/m5702/go2.txt                        → 0
grep -c "^ok" /tmp/m5702/go2.txt                               → 73

make test-web > /tmp/m5702/web2.txt 2>&1; echo "EXIT=$?"       → EXIT=2
  Test Files  1 failed | 318 passed (319) ／ Tests  1 failed | 4646 passed (4647)
  FAIL ComboEditor.golden.test.tsx > punish-dash-lead-drive-impact（E2E と同時ではないが、直前の Go 全数の直後）
make test-web > /tmp/m5702/web3.txt 2>&1; echo "EXIT=$?"       → EXIT=0（何も並べずに再実行）
  Test Files  319 passed (319) ／ Tests  4647 passed (4647)

make e2e > /tmp/m5702/e2e2.txt 2>&1; echo "EXIT=$?"            → EXIT=0
  607 passed (11.8m) ／ E2E ports: free (47390 5273 48390 49390)
```

- **`ComboEditor.golden.test.tsx` の `punish-dash-lead-drive-impact` の赤は着手前からある**: 着手基点の基準値でも同じ 1 本が赤（§2-6）。差は「遅延した `POST /api/combos/check-duplicate` の fetch が 1 件多い」だけで、負荷のあるときだけ出る（単独で 3 回 ・全数の再実行は緑）。本サブはこの場面（コンボエディタの保存の流れ）の振る舞いを変えていない。既知＝followup 原稿 `combo-editor-golden-flaky-under-load`（`M54-03` の索引行）。取り込みの前（`01cef7a`）の全数でも同じ型で 2 本（`punish-adopt-with-linked-setup-and-warnings` を含む）が赤になり、そのとき E2E を同時に回していた。
- 取り込みの前の値（参考）: Go debug EXIT=0 ・FAIL 0 ・ok 73 ／ E2E EXIT=0 ・607 passed（11.7m）。

### 7.1 常設の検査（コマンドごと）

`docs/process/rules-machine-checks.md` に名のある `scripts/check-*.sh` 27 本からリリース系 5 本を除いた 22 本（1 本目に `check-artifact-integrity.sh`）。**下は本報告 ・索引行 ・設計伝達レポートを書いた後に回し直した値**（完了報告を入力に取る 3 本を含む）。

```
check-artifact-integrity.sh EXIT=0
check-actions-sha-pin.sh EXIT=0
check-browser-storage-keys.sh EXIT=0
check-change-number-sync.sh EXIT=0
check-code-doc-refs.sh EXIT=1
check-completion-report-md-emphasis.sh EXIT=0
check-derived-docs.sh EXIT=0
check-doc-inventory.sh EXIT=0
check-doc-refs.sh EXIT=0
check-enum-sync.sh EXIT=0
check-followup-backlog.sh EXIT=0
check-go-test-count1.sh EXIT=0
check-import-order.sh EXIT=0
check-instruction-format.sh EXIT=0
check-md-emphasis.sh EXIT=0
check-migration-license.sh EXIT=0
check-playbook-index.sh EXIT=0
check-progress-log-index.sh EXIT=0
check-public-snapshot.sh EXIT=0
check-stop-discipline.sh EXIT=0
check-third-party-attribution.sh EXIT=0
check-ui-japanese-literals.sh EXIT=0
go vet ./... EXIT=0
```

- **`check-code-doc-refs.sh` の EXIT=1 の内訳**（NG 123 行・指示書 §7.3 は緑を求める）: `VAL-C22` 23 ・`C23` 16 ・`C24` 15 ・`C25` 9 ・`S10` 21 ・`S11` 19 ・`G01` 9 ・`G02` 2 ・`G03` 5 ・`G04` 2（**新しい番号 10 種が `DES-006` にまだ無い**＝製造は設計書を編集しない。受理の CHANGE で `DES-006` に載れば緑に戻る見込み）／ `CHANGE-008` 2 件（`internal/api/combo/dto.go:149` ・`web/src/features/combo/types.ts:338`。本サブは両ファイルにも `docs/change-notes/` にも触れていない＝`git diff --stat 9d431db` に出ない。着手前からの状態と推測。要確認＝設計伝達レポート §4-5）。

## 8. 変更統計

`git diff --stat 9d431db`（`01cef7a` の時点）: 33 files changed, 1615 insertions(+), 70 deletions(-)。取り込み ・レビュー報告 ・設計伝達レポートの後（`87c65ae`）: 40 files changed, 2175 insertions(+), 81 deletions(-)。

- **新規ファイル 9 本はすべて `+` だけ**（`git diff --numstat --diff-filter=A 9d431db` で deletions 0）: `input_limits.go` ・`input_limits_sync_test.go` ・`input-limits.ts` ・Go のテスト 5 本 ・Vitest 1 本。
- deletions のあるファイルは既存のファイルの書き換えだけ（仮の名前の行 ・コメントの置き換え、ロケールの改名と末尾の `,`）。
- `migrations/` ・`docs/design/` ・`docs/handover/followup-backlog.md` ・`go.mod` ・`web/package.json` は変えていない。

仮の名前の 5 コードの残り（`docs/` の歴史の記録を除く）:

```
$ grep -rnE "VAL-C-MOVE-MISSING|VAL-PUNISH-REF-MISSING|VAL-S-MOVE-MISSING|VAL-S-PARENT-CHARACTER|VAL-LOCALID-DUP" --exclude-dir=docs --exclude-dir=node_modules --exclude-dir=.git . | wc -l
0
```

## 9. 開発者の手動確認（§7.1-5）

**開発者の手番**（本報告の時点では未実施）。手順:

- **(a)** コンボ（またはセットプレイ）の編集画面でステップを 200 手まで足す → 200 手目で［追加］が押せなくなり、仮想コントローラ等で押しても増えず、「ステップは 200 手までです。これ以上は足せません」が出る。1 手消すと表示が消えて再び足せる。
- **(b)** メモの列に 2001 字以上を入れたコンボ CSV を取込画面へ入れる → その行がプレビューで誤り（「メモが長すぎます(N行目)」）になり、取り込めない。

**2026-11-13 開発者の報告**（チャットで受けた内容）。**(a) ・(b) ・(b) の任意の確認とも問題なし**:

| # | 結果 |
|---|---|
| (a) | 問題なし（200 手のコンボを CSV で取り込み、編集画面で 201 手目が足せないことを確かめた） |
| (b) | 問題なし（メモ 2001 字の行がプレビューで誤りになった） |
| (b) の任意（2000 字ちょうどは通る） | 問題なし（開発者が追って実施。2000 字ちょうどの行はプレビューで誤りにならなかった） |

## 10. レビュー ・取り込み

- レビュー報告 `docs/progress/m57-02-review.md`（fresh subagent。fork ではない）。**高 5 / 中 5 / 低 7 ＝ 全 17 件。採用 10 / 不採用 7（中-1 ・低-1 ・低-2 ・低-3 ・低-5 ・低-6 ・低-7）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。** 採否と理由はレビュー報告の末尾「取り込み結果（自動トリアージ）」。
- 取り込み（`e0b6c9d`）: 高-1 テスト名に残った仮の名前 ／ 高-2 csvcore のメディア 3 列「検証エラーを出さない」の失効 ／ 高-3 `validateConfig` の「起動時と同等」の注記 ／ 高-4 PATCH の検証の列挙 ／ 中-2 入力欄の `maxLength` を定数へ ・HTML の単位の注記 ／ 中-4 `user_name_invalid` の注記 ／ 中-5 取込の `VAL-S11` の文言 ／ 中-3 ・低-4 は本報告（§7.1 ・§2-1）。高-5 は §9（開発者の手番）。
- 不採用のうち中-1 ・低-2 ・低-5 ・低-7 は、設計伝達レポート §4-3 に followup の原稿として残した。
- 設計伝達レポート: `docs/handover/design-reports/20261113-m57-02-design-exceptions.md`（§2 は 0 件 ・§6 に CHANGE の原稿）。

## 11. 記録

- `docs/progress/progress-log.md` の末尾へ索引行を足した（本報告の確定と同じコミット）。
- コミット: Go の上限 ・差し替え `92e2713` ／ 設定 API ・テスト `f153f61` ／ 画面 ・ロケール `01cef7a` ／ 草稿 `10c389a` ／ 取り込み `e0b6c9d` ／ レビュー報告 ・設計伝達レポート `87c65ae` ／ 本報告の確定と索引行（その次のコミット）。

## ■ 併せて更新が要るもの

- CHANGE 番号の消費: **なし**（製造は起票しない。`DES-006` の新しい検証 ・`VAL-G` の節 ・メディア 3 列の注記の失効 ・`DES-002` §4.2 の原稿は設計伝達レポート §6 に書く）。
- マイグレ連番の消費: **なし**。
- 版を上げた文書: **なし**。
- `docs-map.md`: 再生成しない（`D-979`）。
- 実施の状態: `docs/progress/progress-log.md` の末尾へ索引行を**追記済み**（本報告の確定と同じコミット）。設計伝達レポートは**作成済み**（`87c65ae`）。完了報告を入力に取る 3 本は、本報告と索引行を書いた後に回し直した（§7.1 の値）。開発者の手動確認（§9）は**実施済み**（2026-11-13・(a) ・(b) ・(b) の任意の確認とも問題なし）。
