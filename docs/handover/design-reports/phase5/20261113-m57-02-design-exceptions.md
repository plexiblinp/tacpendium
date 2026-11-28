# 設計伝達レポート（例外レポート） — `M57-02`（入力の上限 ／ 設定の API のログの項目 ／ 仮の検証コードの番号への差し替え）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-13。`/ipf M57-02` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M57-02-input-limits.md` v1.0.0 |
| 実装コミット | ブランチ `claude/cool-maxwell-x7pjc9`（push 済み）。着手基点 `9d431db`。Go の上限 ・差し替え `92e2713` → 設定 API ・テスト `f153f61` → 画面 ・ロケール `01cef7a` → 取り込み `e0b6c9d` ほか |
| 関連 | 完了報告 `docs/progress/M57-02-completion-report.md` ／ レビュー `docs/progress/m57-02-review.md` |
| レビュー集計 | 高 5 / 中 5 / 低 7 ＝ 全 17 件。採用 10 / 不採用 7（中-1 ・低-1 ・低-2 ・低-3 ・低-5 ・低-6 ・低-7）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0 ／ `migrations/` ・`docs/design/` ・`followup-backlog.md` ・`go.mod` ・`web/package.json` の差分 0 |
| Plan の承認（§9.4） | 2026-11-13。§9.4-1＝問わず（zod 4 と Go の単位が同じ＝コードポイント数）／ §9.4-2＝**保存を止めて誤りを出す** ／ §9.4-3＝**201 手目の追加を無効＋短い表示** ／ 追加の問い＝`VAL-G` の issue は **`VAL-P08` と同じ `{field, message}`**（code を足さない） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- **§2 は 0 件。**
- **最重要は §1-1（新しい検証 10 個の field ・文言 ・入口）と §1-3（`PUT /api/config` の応答の実物）**。どれも `DES-006` ・`DES-002` §4.2 への反映が要る（§6）。
- **入口の穴を 2 つ塞いだ**（§1-2）——materialize と、レシピを送らない `PATCH /api/setups/:id`。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 新しい検証 10 個（すべて ERROR）

値の正本＝`internal/model/input_limits.go`（画面の写し＝`web/src/constants/input-limits.ts`。一致は `internal/model/input_limits_sync_test.go` が TS を読んで見る）。字数＝コードポイント数（Go `utf8.RuneCountInString` ／ zod 4 `string().max()`）。**本登録 ・仮登録の両方に当てる**（`VAL-C19` と同じ）。

| 番号 | field（サービス層） | サーバの文言（ja はそのまま出る） | CSV の列 ・文面（プレビュー） |
|---|---|---|---|
| `VAL-C22` | `memo` | メモは 2000 字以内である必要があります(現在: N) | `memo: exceeds 2000 characters (current: N)` |
| `VAL-C23` | `steps` | レシピのステップは 200 手以内である必要があります(現在: N) | `recipe: recipe exceeds 200 steps (current: N)` |
| `VAL-C24` | `link` ／ `videoPath` ／ `imagePath` | リンク ／ 動画のパス ／ 画像のパスは 2000 字以内である必要があります(現在: N) | `link` ／ `video_path` ／ `image_path`: `exceeds 2000 characters (current: N)` |
| `VAL-C25` | `steps[N].modifiers.notes`（N は `stepOrder`＝`VAL-C20` と同じ） | ステップの補足は 2000 字以内である必要があります(現在: N) | `recipe: step[i]: notes exceeds 2000 characters (current: N)` |
| `VAL-S10` | `steps`（同梱は `setups[k].steps`） | レシピのステップは 200 手以内である必要があります(現在: N) | `recipe: recipe exceeds 200 steps (current: N)` |
| `VAL-S11` | `name` ／ `description` ／ `steps[i].modifiers.notes`（i は 0 始まり＝`VAL-S08` と同じ。同梱は `setups[k].` を前置き） | セットプレイ名 ／ 説明は 2000 字以内… ／ ステップ i+1 の補足は 2000 字以内…(現在: N) | `name` ／ `description` ／ `recipe` |
| `VAL-G01` | `logging.level` | invalid logging.level "x" (want "debug", "info", "warn" or "error") | — |
| `VAL-G02` | `logging.file` | logging.file must not be empty | — |
| `VAL-G03` | `logging.file` | logging.file must not point to the database file ／ the config file | — |
| `VAL-G04` | `logging.maxSizeMb` ・`logging.maxBackups` ・`logging.maxAgeDays` | invalid logging.maxSizeMb -1 (want >= 0) | — |

- **`modifiers` の自由文は `notes` だけ**として扱った（`flags` ・`type` は DES-004 §2.3 の固定選択の値）。⇒ `VAL-C25` ・`S11` は `notes` だけを見る。`flags` ・`type` の値域 ・長さはサーバで見ていない（§4-3）。
- **`VAL-G01` の値域の正本**＝`internal/infra/log/log.go` の `parseLevel`（大小 ・前後の空白を問わない。`debug` ／ `info` ／ 空（＝info）／ `warn` ／ `warning` ／ `error`）。設定のサービスは `logpkg.ValidLevel` を呼ぶ（値の一覧を写していない）。
- **`VAL-G03` の比べ方**: ログ＝`config.ResolveAppPath`（基準は実行ファイルの置き場）→ `filepath.Abs`。DB＝`dbinfra.ResolveDBPath`（空は OS の既定、相対はそのまま＝作業ディレクトリ基準。起動時と同じ）→ `filepath.Abs`。**比べる相手**＝`database.path` の DB とその付随ファイル（`-wal` ・`-shm` ・`-journal`）、環境変数 `TACPENDIUM_DB_PATH` があればその DB も、`config.toml`。Windows ・macOS は大小を無視する。⇒ `DES-006` の `VAL-G` の節にこの比べ方を明文化してほしい。
- **`VAL-G04` は 0 を通す**（lumberjack の既定に倒れるだけで起動は止まらない）。
- **起動の側（`config.Load` の `validate()` ・`log.Init`）は変えていない。** ⇒ `VAL-G01`〜`G04` は `PUT /api/config` だけの検証である（`internal/service/config/service.go` の注記に書いた）。
- **画面**: `useStepListEditing` に `maxCount`（`web/src/features/combo/hooks/useStepListEditing.ts`）。上限で末尾へ足す口を閉じ、`recipe-step-limit`（「ステップは 200 手までです。これ以上は足せません」）を出す。技変更（置き換え）は通す。全技一覧の［追加］は `disabled`。zod に `steps.max(200)`（文言「レシピは 200 ステップ以下にしてください」）。⇒ `DES-005` のレシピ入力の節へ「上限 200 手 ・到達時の表示」を明文化してほしい。

### §1-2 入口ごとの当たり方（書き込みの入口の全数）

| 入口 | 通る関数 | 当たる検証 |
|---|---|---|
| `POST /api/combos`（CSV の確定も） | `ValidateComboForCreate` | C22〜C25 |
| `PUT /api/combos/:id` | `ValidateComboForCreate` | C22〜C25 |
| `PATCH /api/combos/:id`（非昇格） | `ValidateMetadataRanges`（送られた欄） | C22 ・C24（PATCH はステップを運ばない） |
| `PATCH` の昇格（仮登録 → 本登録） | `ValidateComboForCreate`（今のレシピ） | C22〜C25（**上限を超えた既存の行は昇格が止まる**） |
| `POST /api/combos/:id/materialize` | **`ValidateComboLengths`（本サブで足した）** | C22〜C25（基底を写すため。**基底が上限を超えていれば生成が止まる**） |
| `POST /api/combos` の `setups[]` | `ValidateSetupCreate` | S10 ・S11（field は `setups[k].` 前置き） |
| `POST /api/combos/:id/setups`（CSV の確定も） | `ValidateSetupCreate` | S10 ・S11 |
| `PATCH /api/setups/:id`（レシピあり） | `ValidateSetupUpdate` | S10 ・S11（送られた欄） |
| `PATCH /api/setups/:id`（**名前 ・説明だけ**） | **`UpdateSetup` が `ValidateSetupLengths` を直接呼ぶ（本サブで足した）** | S11（着手前は `ValidateSetupUpdate` が `Steps != nil` のときだけ呼ばれ、検証を 1 つも通らなかった） |
| CSV のプレビュー | `csvcore`（鏡） | 同じ 6 コード。その行だけ ERROR。**書き出しの無害化の `'` を剥がした後に数える** |
| `PUT /api/config` | `validateConfig` → `validateLogging` | G01〜G04 |

**持たせなかった分岐**: 上限を超えた値を切り詰めて保存する分岐は無い（§9.4-2）。復元の経路（ゴミ箱から）は上限を見ない（既存の行を書き換えないため。復元は `validateRestoredCombo` のまま）。

### §1-3 応答の実物（実行結果の逐語）

`PUT /api/config`（本物のサービス ＋ ハンドラを `httptest` で叩いた出力）:

```
REQ {"logging":{"level":"verbose","file":"","maxSizeMb":-1,"maxBackups":-1,"maxAgeDays":-1}}
STATUS 422
{"error":{"code":"validation_failed","message":"configuration validation failed","details":{"validations":{"issues":[{"field":"logging.level","message":"invalid logging.level \"verbose\" (want \"debug\", \"info\", \"warn\" or \"error\")"},{"field":"logging.file","message":"logging.file must not be empty"},{"field":"logging.maxSizeMb","message":"invalid logging.maxSizeMb -1 (want >= 0)"},{"field":"logging.maxBackups","message":"invalid logging.maxBackups -1 (want >= 0)"},{"field":"logging.maxAgeDays","message":"invalid logging.maxAgeDays -1 (want >= 0)"}]}}}}
REQ {"database":{"path":"data/tacpendium.db"},"logging":{"file":"data/tacpendium.db-wal"}}
STATUS 422
{"error":{"code":"validation_failed","message":"configuration validation failed","details":{"validations":{"issues":[{"field":"logging.file","message":"logging.file must not point to the database file"}]}}}}
```

⇒ `DES-002` §4.2 の「`validation_failed` の 3 系統」の (1-b) の行は形が不変（`issues[]` は `field` ・`message` だけ・code ・severity を持たない）。**`PUT /api/config` の誤りの行に G01〜G04 の 4 つの field を足してほしい。**

コンボの保存の issue（`svc.Create` の結果を `json.MarshalIndent` した出力の抜粋。応答は既存の (1-a) の 400 `validation_failed` ＋ `details.validations.issues[]`）:

```
{ "code": "VAL-C22", "severity": "error", "field": "memo", "message": "メモは 2000 字以内である必要があります(現在: 2001)" }
{ "code": "VAL-C23", "severity": "error", "field": "steps", "message": "レシピのステップは 200 手以内である必要があります(現在: 201)" }
{ "code": "VAL-C25", "severity": "error", "field": "steps[2].modifiers.notes", ... }
```

### §1-4 仮の検証コードの差し替え（as-built）

`VAL-C-MOVE-MISSING`→`VAL-C20` ／ `VAL-PUNISH-REF-MISSING`→`VAL-C21` ／ `VAL-S-MOVE-MISSING`→`VAL-S08` ／ `VAL-S-PARENT-CHARACTER`→`VAL-S09` ／ `VAL-LOCALID-DUP`→`VAL-I11`。Go の定数の名前（`CodeMoveMissing` ほか）は据え置き。ロケールは `errors.val.VAL-C20` ・`C21` ・`S08` ・`S09` ・`comboImport.val.VAL-I11` へ 5 言語とも移した（値は不変）。`docs/` の外の旧名は 0 件。⇒ `DES-006` の `VAL-C20` ・`C21` ・`S08` ・`S09` ・`I11` の行の「実装の仮の名前は…番号への差し替えは `M57-02`」を消してほしい。followup `val-provisional-codes-to-numbers` は閉じてよい。

### §1-5 訳文（`DES-006` §11.3）

- `errors.val.VAL-C22`〜`C25` ・`S10` ・`S11`: `ja` は空文字（サーバの文面）、他の 4 言語は**数を書かない**汎用の訳文（値は定数にあり、訳へ写すと失効するため）。`VAL_PATTERNS`（値の差し込み）は足していない。
- `comboImport.val.*` の 6 コードと、取込の列名 `comboImport.col.memo` ・`link` ・`video_path` ・`image_path` ・`description` を 5 言語に足した（着手前は列名が無く、snake_case のまま出ていた）。

---

## §2 契約・設計に反する独自判断

なし。

---

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 決定 |
|---|---|
| §9.4-2 上限を超えた既存の行を保存し直すとき | 保存を止めて誤りを出す（昇格 ・materialize も止まる） |
| §9.4-3 画面のステップ数の上限の見せ方 | 201 手目の追加を無効にし、上限に達したことを短く出す |
| `VAL-G01`〜`G04` の issue の形 | `VAL-P08` と同じ `{field, message}`（code を足さない） |

### 3-2 推測で進めた点（指示書 §9.2）

- 定数 ・関数 ・テストの名前、文言の言い回し（サーバの文面 ・CSV の英語の文面 ・5 言語の訳）。
- `VAL-G03` で付随ファイル ・環境変数の DB ・大小の無視まで比べたこと（「ログを DB へ書かせない」の趣旨から足した）。
- 名前 ・説明だけの `PATCH /api/setups/:id` に、`VAL-S11` だけを当てた（`ValidateSetupUpdate` ごと呼ぶと `VAL-S06` の振る舞いまで変わるため。§4-3）。
- 画面の `notes` の上限 200 字 ・メモ ・メディアの 2000 字は値を変えていない（リテラルを定数参照へ替えただけ）。

---

## §4 設計担当が未把握の残課題・申し送り

### §4-1 既存の行の数え（指示書 §3.3-4）

- migrations の seed にコンボ ・セットプレイの行は無い。`character_data/*.csv` は技のデータだけ。テストの固定 CSV（`csvcore/testdata/` の 3 本）の最大＝memo 46 字 ・recipe 148 字。上限を超える行を作る既存のテストも 0 件。**dev の DB は触っていない**（利用者の手元の DB に上限超えの行があるかは未計測）。

### §4-2 リリースノートの原稿（利用者に効くもの）

- コンボのメモ ・リンク類 ・ステップの補足、セットプレイの名前 ・説明は 2000 字まで、ステップは 200 手までになった。API ・CSV の取込でも同じ。**これを超えるデータが既にあると、そのコンボ ・セットプレイを保存し直すときに誤りになる**（自動では縮めない）。
- 設定の API（`PUT /api/config`）は、次の起動を止めるログの値と、ログを DB ・設定ファイルへ書かせる値を受け付けなくなった。

### §4-3 followup の候補（新規登録の原稿）

| スラッグ | 何が起きるか | 根拠 | 割付の候補と理由 |
|---|---|---|---|
| `setup-patch-name-only-skips-val-s06` | レシピを送らない `PATCH /api/setups/:id` で名前を空にできる（`VAL-S06` が効かない） | `internal/service/setup/service.go` の `UpdateSetup`（`ValidateSetupUpdate` は `if input.Steps != nil` の中だけ）。`validate_test.go` は関数を直に叩くため気づけない | 小さな是正サブ。本サブは `VAL-S11` だけを `else` で当てた（射程外の振る舞いを変えないため） |
| `modifiers-flags-type-not-validated-server-side` | `modifiers.flags` ・`type` に任意の長さ ・値の文字列を API ・CSV から保存できる（F-06 と同型） | `internal/model/combo.go` の `Modifiers`（「DB 制約ではなく画面 UI で担保」）。レビュー 中-1 | 設計判断（値域を許可リストにするか、長さだけ見るか）。DES-004 §2.3 |
| `free-text-without-server-limit` | 確定反撃の `note`（`combo_punishes.note`）・セットプレイの結果の `note`（`combo_setup_results.note`）・タグ名などはサーバの長さの上限を持たない | レビュー 低-7。`internal/service/combo/materialize.go` の `MaterializeInput.Note` ・`setup/setup_results.go` | §4.1 の外。同じ形（model の定数 ＋ 入口の検証）で足せる |
| `put-combo-bundled-setups-ignored` | `PUT /api/combos/:id` の `setups[]` は読まれず黙って捨てられる（`PutRequest` が `CreateRequest` を埋め込むため受け取れる） | `internal/service/combo/update_with_key_change.go`（`input.Setups` を見ない） | 契約の明文化（400 にするか、無視を DES-002 に書くか） |
| `val-g03-symlink-unc` | `VAL-G03` はシンボリックリンク ・8.3 短縮名 ・UNC を解決しないため、別の書き方の同じファイルを通す | `internal/service/config/service.go` の `normalizePath`。レビュー 低-2 | 低。必要なら `filepath.EvalSymlinks`（存在しないパスでは使えない点に注意） |
| `setup-text-no-ui-limit` | セットプレイの名前 ・説明の入力欄に画面の上限が無い（サーバの 2000 字で 400 になる） | `SetupBasicInfoForm.tsx`。レビュー 低-5 | 画面の小改修（`maxLength` ＋ zod） |

### §4-4 レビュー低指摘の繰越

不採用 7 件の理由はレビュー報告の末尾「取り込み結果（自動トリアージ）」。中-1 ・低-2 ・低-5 ・低-7 は §4-3 の原稿へ。低-1（環境変数があるとき、ディスク上の `database.path` とは比べない）は開発 ・テストの経路で、次の起動で開く DB（環境変数の値）は比べている。低-3（G01 の文面が値を列挙）は文面だけで判定は正本を呼ぶ。低-6（CSV の確定の comboio 層の専用テスト）は確定が同じサービスの入口を通り、そこにテストがある。

### §4-5 検査の赤（受理の手番で緑に戻る見込み）

`bash scripts/check-code-doc-refs.sh` が EXIT=1。内訳＝新しい番号 10 種（`VAL-C22`〜`C25` ・`S10` ・`S11` ・`G01`〜`G04`）が `DES-006` に未記載（受理の CHANGE で載る）／ `CHANGE-008` 2 件（`internal/api/combo/dto.go:149` ・`web/src/features/combo/types.ts:338`。本サブは両ファイルにも `docs/change-notes/` にも触れていない＝着手前からの状態と推測。要確認）。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 9d431db -- migrations/ docs/design/ docs/handover/followup-backlog.md go.mod web/package.json` は空。
- 起動の側 `internal/config/config.go`（`validate()`）・`internal/infra/log/log.go` の `Init` ・`parseLevel` は不変（`ValidLevel` を足しただけ）。
- 常設の golden（`SUPP-001` §5.5.9）の `testdata/` は不変（`TestConfigUpdateGolden` ほか全緑）。
- 復元の経路 `internal/service/combo/service.go` の `validateRestoredCombo` は不変。

---

## §6 CHANGE 起票のたたき台

番号は起票時に registry で採番する。

1. **`DES-006` §2.1**: `VAL-C22`〜`C25` の行（§1-1 の field ・文言 ・入口＝§1-2）。§2.2 に「`VAL-C22`〜`C25` も仮登録に当てる」。
2. **`DES-006` §3**: `VAL-S10` ・`S11` の行（名前 ・説明だけの PATCH にも当たる）。
3. **`DES-006` §6**: メディア 3 列の注記「長さ上限は UI のみ（BE／CSV は非強制）」を失効にする（`VAL-C24` で BE ・CSV とも 2000 字 ERROR）。CSV のプレビューの表に 6 コードを足す。
4. **`DES-006` 新しい節（`VAL-G` 系）**: `VAL-G01`〜`G04`（§1-1 の比べ方 ・0 を通す ・起動の側は見ない）。
5. **`DES-006` の `VAL-C20` ・`C21` ・`S08` ・`S09` ・`I11` の行**: 「実装の仮の名前」の注記を消す（§1-4）。
6. **`DES-006` §11.3**: 訳文の追加（§1-5）。
7. **`DES-002` §4.2**: `PUT /api/config` の誤りの行に G01〜G04 の field（§1-3）。
8. **`DES-005`**: レシピ入力の上限 200 手と到達時の表示（§1-1 の画面）。
9. **`DES-003`**: `combos.memo` ・メディア 3 列 ・`setups.name` ・`description` の列の注記に上限（値の正本は `internal/model/input_limits.go`。CHECK 制約は無い）。
10. マイグレは作っていない。

---

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **「入口の検証の関数」に検査を足すときは、その関数を呼ばない書き込みの経路を先に数える。** 本サブでは materialize（写して書く）と、レシピを送らない PATCH（検証の呼び出しが `if` の中）の 2 つが、中央の関数に足しただけでは届かなかった。`repository` の書き込みメソッドの呼び元を全数 grep し、各呼び元がどの検証を通るかを表にすると漏れない。
- **訳文のキーを改名したとき、言語間の一致を見る検査（`locales.test.ts`）は 5 言語を揃えて戻すと緑のまま。** Go のコード ↔ 訳文のキーの対応はどの検査も見ていない。⇒ 改名したコードは、訳文が出ることを `translateValidationIssue` で直に確かめるテストを置く（本サブの `m57-02-input-limits.test.ts`）。
- **一時ディレクトリの絶対パスで設定のパスのテストを書くと、既存の管轄の検証（`ValidateDataPath`）が先に止めて、新しい判定が鳴ったか見分けられない**（初版の `VAL-G03` の環境変数のテストは別の理由の issue で「通って」いた）。⇒ 期待は「その field の issue がある」ではなく「issue がちょうど 1 件で、文面が期待のもの」と書く。
