# M43-16 完了報告：コンボのダメージの範囲（0〜99999）をサーバ ・CSV の取り込み ・確定反撃の生成にも揃える

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M43-16-combo-damage-range-all-paths.md` v1.0.0 |
| 実行 | `/ipf M43-16`（`implement_plan_full`）。§3.3 の実査と §9.4 の 2 点 ・§9.3-2 の撤退条件に当たった 1 点 ・CSV のコードの 1 点を Plan で示し、開発者の回答を得てから実装した |
| 着手基点 | `15d52a5`（**detached HEAD**。main と同じ） |
| ブランチ | `claude/m43-16`（`git branch` で作ったラベル。開発者が許可した。HEAD は detached のまま＝push の前に `git branch -f` で付け直す） |
| 実施日 | 2026-11-02 |
| 段 | 段 (ii)（`internal/service/` ・`internal/model/` ・`web/` に触れた。全数） |
| 振る舞いの変更 | **`damage` の 0〜99999 を、サーバ（`VAL-C19`）・CSV の取り込み ・確定反撃のパニッシュカウンター版の生成でも止める。** 仮登録にも当てる。画面の振る舞いは変えていない |
| スキーマ ・マイグレ | 変更なし ・消費なし |
| API | `POST /api/combos` ・`PUT /api/combos/:id` ・`PATCH /api/combos/:id` ・パニッシュカウンター版の生成の 4 つが、範囲外の `damage` を 400 `validation_failed`（issues に `VAL-C19` ・field `damage`）で拒否する。CSV の取り込みのプレビューは範囲外の行を ERROR（`VAL-C19`）にして取り込まない |
| 新規依存 | なし |
| CHANGE | **要る**（`DES-006` に `VAL-C19` ・CSV の値域。設計卓が受理の手番で起票＋同時反映する。as-built は設計伝達レポート §1） |

---

## 1. 要約

- **値域の正本**——`internal/model/combo.go` に `MinComboDamage = 0` ・`MaxComboDamage = 99999` を置いた。画面の写しは `web/src/constants/combo-damage.ts`（`MIN_COMBO_DAMAGE` ・`MAX_COMBO_DAMAGE`）。一致は Go のテスト `internal/model/combo_damage_sync_test.go` が TS のファイルを読んで確かめる（先例＝`position_sync_test.go`）。
- **サーバ（`VAL-C19`）**——`internal/service/validation/combo.go` に `CodeC19DamageRange` と `validateC19DamageRange` を足し、`ValidateComboForCreate`（作成 ・識別キーを変える PUT ・昇格）と `ValidateMetadataRanges`（PATCH）の両方から呼ぶ。形は `VAL-C13` に揃えた（NULL ならスキップ ・範囲外は ERROR ・field は camelCase ・文面の末尾に `(現在: <値>)`）。
- **確定反撃のパニッシュカウンター版の生成**——`internal/service/combo/materialize.go` で、生成物を組み立てた後 ・INSERT の前に `validation.ValidateDamageRange` を呼ぶ。範囲外なら tx を戻して 400 を返す（`VAL-C15` と同じ形）。仮登録の生成物にも当てる。
- **CSV の取り込み**——`csvcore` の `damage` 列に `DamageRange`（`model` の定数）と `VAL-C19`（ERROR）を入れた。形は `VAL-C04` ・`VAL-C13` と同じ（`value <n> out of range [0, 99999]`）。仮登録の行にも当てる。確定（Create）でもサービス層の `VAL-C19` が走る。
- **画面**——`web/src/features/combo/schema.ts` の `damage` を `optInt(MIN_COMBO_DAMAGE, MAX_COMBO_DAMAGE)` にした。値 ・文言は変わらない（`schema.behavior.test.ts` は 1 行も変えていない）。
- **訳文**——`errors.val.VAL-C19` ・`errors.valDetail.VAL-C19.current`（`ja` は空文字＝サーバの文面 ・`en` は訳文）・`comboImport.val.VAL-C19`（CSV のプレビューの行の文面）。`web/src/lib/api-error-message.ts` の `VAL_PATTERNS` に `VAL-C19` を足した（値の取り出しは `VAL-C13` と同じ `CURRENT_AT_END`）。
- **参照検査**——`scripts/check-code-doc-refs.sh` の ALLOW 表に `VAL-C19` を理由付きで足した（`DES-006` に行が無いため。§8.2）。

## 1.1 Plan の承認——開発者の回答（2026-11-02）

| 問い | 回答 | 実装した形 |
|---|---|---|
| §9.4-1 仮登録にも範囲を当てるか | **(a) 当てる**（推奨案） | `validateC19DamageRange` は `isDraft` を見ない。CSV も仮登録の行に当てる。materialize も仮登録の生成物に当てる |
| §9.4-2 範囲外の値をすでに持つコンボ | **(a) 何もしない**（推奨案） | 既存の行は書き換えない。次の保存（PATCH で `damage` を送る ・昇格 ・PUT）で `VAL-C19` が止める。読み込みの注意は出さない |
| §9.3-2 撤退条件：materialize（パニッシュカウンター版の生成）が検証を通らずに `damage` を書く | **案 A＝止めて 400 を返す**（推奨案。切り詰めない ・followup へ送らない） | §1 のとおり |
| CSV の値域のコード | **`VAL-C19`（番号付き）**（推奨案） | `csvcore` の `damage` 列のコードは `VAL-C19` |
| ブランチ（detached HEAD で起動） | **claude/m43-16 を作る** | `git branch claude/m43-16` |

---

## 2. as-built

### 2.1 `VAL-C19`

| 項目 | as-built（根拠＝`internal/service/validation/combo.go` と `m43_16_damage_range_test.go`） |
|---|---|
| 規則 | `damage` が在るとき、`model.MinComboDamage`（0）以上 `model.MaxComboDamage`（99999）以下。範囲外は ERROR |
| 空（NULL） | 見ない（本登録の必須は `VAL-C15`） |
| 仮登録 | 当てる |
| `field` | `damage` |
| 文面（`ja`・サーバ） | `ダメージは 0〜99999 の範囲である必要があります(現在: <値>)` |
| 文面（`en`） | `Damage must be between 0 and 99999 (current: <値>)`（**推測**：訳文は製造が置いた＝指示書 §9.2） |
| HTTP | 400 `validation_failed`、`details.validations.issues[]` |

### 2.2 `damage` を書く経路（指示書 §3.3-5）と、検証が走る場所

| 経路 | 入口 | 走る検証（着手後） | テスト |
|---|---|---|---|
| 作成（POST） | `service.go` `Create` | `ValidateComboForCreate` → `VAL-C19` | `TestM4316_Create_DamageBoundary`（本登録 ・仮登録 × -1 ・0 ・99999 ・100000）・`TestM4316_Create_EmptyDamage_IsNotC19` |
| CSV の取り込み（プレビュー） | `csvcore` `decodeNumericFields` | `VAL-C19`（ERROR） | `csvcore/m43_16_damage_range_test.go` |
| CSV の取り込み（確定） | `comboio/import.go` → `Create` | 上の作成と同じ | （作成のテストが同じ関数を通る） |
| 識別キーを変える PUT | `update_with_key_change.go` | `ValidateComboForCreate` → `VAL-C19` | `TestM4316_UpdateWithKeyChange_DamageBoundary` |
| PATCH（本登録のまま ／ 仮登録のまま） | `update_metadata.go` `validateMetadataPatch` | `ValidateMetadataRanges` → `VAL-C19` | `TestM4316_UpdateMetadata_DamageBoundary`（本登録 ・仮登録 × 4 値）・`TestM4316_UpdateMetadata_NullDamage_IsNotC19`（空にする） |
| PATCH の昇格（仮登録 → 本登録） | 同上 | `ValidateComboForCreate`（`merged` を見る）→ `VAL-C19` | `TestM4316_Promote_RejectsOutOfRangeDamage`（仮登録の範囲外を SQL で再現） |
| 確定反撃のパニッシュカウンター版の生成 | `materialize.go` | **`ValidateDamageRange` → `VAL-C19`（着手前は無し）** | `TestM4316_Materialize_RejectsComputedDamageOverMax`（本登録 ・仮登録）・`…_RejectsNegativeBase` ・`…_AllowsInRange` |

- `combos.damage` を書くのは repo の `InsertCombo`（呼び元 3 つ＝`Create` ・`UpdateWithKeyChange` ・`Materialize`）と `UpdateMetadata`（呼び元 1 つ）だけ（`grep -rniE 'update combos|insert into combos' internal`）。復元 ・ゴミ箱 ・採用 ・バックアップの復元は `damage` を書き換えない。

### 2.3 CSV の値域

| 項目 | as-built |
|---|---|
| 範囲 | `csvcore.DamageRange = IntRange{Min: model.MinComboDamage, Max: model.MaxComboDamage}` |
| コード ・重大度 | `VAL-C19` ・ERROR（行を取り込まない） |
| 文面 | `value <n> out of range [0, 99999]`（`VAL-C04` ・`VAL-C13` と同じ形）。画面のプレビューは `comboImport.val.VAL-C19`＝「ダメージが範囲外です（{{row}}行目）」 |
| 仮登録の行 | 当てる |

### 2.4 定数の置き場

| 側 | 置き場 |
|---|---|
| Go（正本） | `internal/model/combo.go` `MinComboDamage` ・`MaxComboDamage` |
| CSV | `csvcore.DamageRange`（Go の定数を参照） |
| 画面 | `web/src/constants/combo-damage.ts` `MIN_COMBO_DAMAGE` ・`MAX_COMBO_DAMAGE` |
| 同期の検査 | `internal/model/combo_damage_sync_test.go`（`check-enum-sync.sh` は文字列の列挙だけを見るため対象外。`rules-machine-checks.md` の「`check-enum-sync.sh` が見ない値の同期」の型＝正本の側の Go のテスト） |

---

## 3. §3.3 の確認結果

1. **§1.1 の 4 点は着手時の HEAD（`15d52a5`）でも同じだった。** 画面＝`web/src/features/combo/schema.ts:57` `damage: optInt(0, 99999)` ／ サーバ＝`internal/service/validation/combo.go:471` の `VAL-C15` だけ ／ CSV＝`internal/service/comboio/csvcore/validate.go:152` `intField(..., nil, "", 0)` ／ DB＝`migrations/000001_init_schema.up.sql:55` `damage INTEGER`（CHECK 無し）。`DES-006` に `damage` の範囲の VAL は無い。
2. **範囲の先例**＝§2 の表の形（`VAL-C04` ・`VAL-C13`）。サービス層は `ValidateComboForCreate` と `ValidateMetadataRanges` の両方から呼ぶ。CSV は番号付きのコード ・`value … out of range […]`。訳文は `ja` 空文字 ・`en` 訳文 ・`valDetail.<code>.current`。
3. **定数の置き場**＝`model.MaxPositionMass` と `web/src/constants/position.ts` の組が先例（§2.4）。
4. **画面の zod は仮登録にも当たっていた**（`comboFormSchemaDraft = comboFormBase.extend(...)`。`schema.behavior.test.ts:60` が「仮登録 damage -1」をエラーで固定している）。⇒ §9.4-1 は (a)。
5. **経路の全数**＝§2.2。**materialize が検証を通らずに `damage` を書いていた**（撤退条件 §9.3-2 に当たった）。Plan で案を並べ、開発者が案 A を選んだ。
6. **範囲外の `damage` は seed ・fixture ・E2E に無かった。** `migrations/` はコンボを入れない。CSV の testdata の `damage` は `0` ・`100` ・`2400` ・空 ・`x`（型エラーの行）。E2E の spec は `1000`〜`3500`。範囲外の値は `schema.behavior.test.ts` の -1 ・100000 ・1e20（画面がエラーにすることを固める行）だけ。⇒ 撤退条件 §9.3-1 には当たらない。
7. **段 (ii) の基準値**——着手前の全数は回していない（§5 の着手後の値だけ）。着手後の全数は Go ・Vitest ・E2E とも失敗 0 件であり、着手前と比べて切り分ける失敗が無いため、取り直していない（レビュー 低-2）。

---

## 4. 破壊確認（§4.4）

1 か所ずつ壊し、テストが赤になるのを見てから `sed` で戻した。各回とも、壊した直後の `git diff --stat` が壊したファイル 1 つだけであることと、戻した後の `git status --short` が空であることを見た（コミット `ec068e2` のまま）。戻した後の出力（3 回とも同じ）：

```text
$ git status --short; echo "---status above (empty=clean)"
---status above (empty=clean)
```

**1. サーバの上限を 1 つ上げる**（`validateC19DamageRange` の `v > model.MaxComboDamage` → `v > model.MaxComboDamage+1`）:

```text
$ go test -count=1 ./internal/service/combo/ -run TestM4316 > break1.txt 2>&1; echo "EXIT=$?"
EXIT=1
--- FAIL: TestM4316_Create_DamageBoundary (0.46s)
    --- FAIL: TestM4316_Create_DamageBoundary/draft=false/damage=100000 (0.01s)
        m43_16_damage_range_test.go:74: VAL-C19 = false, want true(issues=[])
    --- FAIL: TestM4316_Create_DamageBoundary/draft=true/damage=100000 (0.01s)
        m43_16_damage_range_test.go:74: VAL-C19 = false, want true(issues=[])
--- FAIL: TestM4316_UpdateMetadata_DamageBoundary (0.11s)
    --- FAIL: TestM4316_UpdateMetadata_DamageBoundary/draft=false/damage=100000 (0.01s)
        m43_16_damage_range_test.go:155: VAL-C19 = false, want true(issues=[])
    --- FAIL: TestM4316_UpdateMetadata_DamageBoundary/draft=true/damage=100000 (0.01s)
        m43_16_damage_range_test.go:155: VAL-C19 = false, want true(issues=[])
--- FAIL: TestM4316_Promote_RejectsOutOfRangeDamage (0.03s)
    --- FAIL: TestM4316_Promote_RejectsOutOfRangeDamage/damage=100000 (0.01s)
        m43_16_damage_range_test.go:193: 昇格で VAL-C19 が出ない: []
--- FAIL: TestM4316_UpdateWithKeyChange_DamageBoundary (0.06s)
    --- FAIL: TestM4316_UpdateWithKeyChange_DamageBoundary/damage=100000 (0.01s)
        m43_16_damage_range_test.go:217: VAL-C19 = false, want true(issues=[])
```

（materialize のテストは赤にならない——生成物は 99999 ＋ 加算で 100000 を超えるため、1 つ上げた上限でも止まる。境界は作成 ・PATCH ・昇格 ・PUT のテストが見ている。）

**2. CSV の値域を外す**（`intField(rr, ColDamage, cell, &DamageRange, "VAL-C19", SeverityError)` → `intField(rr, ColDamage, cell, nil, "", 0)`＝着手前の形）:

```text
$ go test -count=1 ./internal/service/comboio/csvcore/ -run TestM4316 > break2.txt 2>&1; echo "EXIT=$?"
EXIT=1
--- FAIL: TestM4316_DamageRange (0.00s)
    --- FAIL: TestM4316_DamageRange/draft=false/damage=-1 (0.00s)
        m43_16_damage_range_test.go:45: VAL-C19 の ERROR が 1 件出ていない: []
    --- FAIL: TestM4316_DamageRange/draft=false/damage=100000 (0.00s)
        m43_16_damage_range_test.go:45: VAL-C19 の ERROR が 1 件出ていない: []
    --- FAIL: TestM4316_DamageRange/draft=true/damage=-1 (0.00s)
        m43_16_damage_range_test.go:45: VAL-C19 の ERROR が 1 件出ていない: []
    --- FAIL: TestM4316_DamageRange/draft=true/damage=100000 (0.00s)
        m43_16_damage_range_test.go:45: VAL-C19 の ERROR が 1 件出ていない: []
```

**3. 画面とサーバの定数をずらす**（`web/src/constants/combo-damage.ts` の `MAX_COMBO_DAMAGE = 99999` → `99998`）:

```text
$ go test -count=1 ./internal/model/ -run ComboDamage > break3.txt 2>&1; echo "GO EXIT=$?"
GO EXIT=1
--- FAIL: TestComboDamageRangeIsMirroredInWebConstants (0.00s)
    combo_damage_sync_test.go:38: MAX_COMBO_DAMAGE = 99998, Go の値 = 99999
$ (cd web && pnpm exec vitest run src/constants/combo-damage.test.ts src/features/combo/schema.behavior.test.ts > break3w.txt 2>&1; echo "VITEST EXIT=$?")
VITEST EXIT=1
     × 値は 0〜99999 8ms
     × damage 99999(上限) 11ms
     × damage 100000 6ms
     × damage 1e20 2ms
```

（画面の表＝`schema.behavior.test.ts` も赤になる＝`schema.ts` が定数を参照していることの証拠。）

---

## 5. 自己テスト（段 (ii)）

**取り込み後**（コミット `c572288`〔レビューの取り込み〕の後の作業ツリー。以降のコミットは `docs/` だけ）。出力はファイルへ全量を落とした（パイプで切っていない）。取り込み前（`c3ccaed`）の 1 回目も同じ結果だった（Go debug 73 ok ・Vitest 3821 ・E2E 500 ・いずれも失敗 0）。

```text
$ (cd web && pnpm install --frozen-lockfile) > pnpm-install.txt 2>&1; echo "EXIT=$?"
EXIT=0
Lockfile is up to date, resolution step is skipped
Already up to date
$ make test-go-debug > s3-go.txt 2>&1; echo "GO-DEBUG EXIT=$?"; grep -cE "^--- FAIL|^FAIL" s3-go.txt; grep -c "^ok" s3-go.txt
GO-DEBUG EXIT=0
0
73
$ make test-go > s3-go-nodebug.txt 2>&1; echo "GO EXIT=$?"; grep -cE "^--- FAIL|^FAIL" s3-go-nodebug.txt; grep -c "^ok" s3-go-nodebug.txt
GO EXIT=0
0
72
$ make test-web > s3-web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  282 passed (282)
      Tests  3821 passed (3821)
$ make e2e > s3-e2e.txt 2>&1; echo "E2E EXIT=$?"; grep -cE '✘' s3-e2e.txt; grep -cE '✓' s3-e2e.txt
E2E EXIT=0
0
500
  500 passed (13.0m)
```

- `make test-go-debug` は `go test -count=1 -tags=debug ./...`（`make test-go` の上位集合）。`//go:build !debug` のファイルは触っていない。段 (i) の `make test-go` も EXIT=0 ・FAIL 0 件だった。
- 型検査: `cd web && pnpm exec tsc --noEmit -p tsconfig.json` EXIT=0。E2E の spec は触っていない（`pnpm typecheck:e2e` は対象外）。

### 5.1 main（`M51-02b` ほか）の取り込み後（2026-11-03）

`git merge origin/main`（`53aa4ba`）を取り込んだ `7cef257` の作業ツリーで、段 (ii) を回し直した。衝突は `docs/progress/progress-log.md` の末尾の索引行だけ（両側の行を残した）。件数の増分は main 側のサブの分（Vitest ＋50 ・E2E ＋4）。

```text
$ bash scripts/check-ui-japanese-literals.sh > /tmp/ui-ja.txt 2>&1; echo "EXIT=$?"
EXIT=0
現在 27 行 / ベースライン 27 行(印 i18n-allow で除いた行: 43)
結果: 違反なし
$ (cd web && pnpm install --frozen-lockfile) > /tmp/pnpm-install.txt 2>&1; echo "install EXIT=$?"
install EXIT=0
$ make test-go-debug > /tmp/go.txt 2>&1; echo "GO EXIT=$?"; grep -cE "^--- FAIL|^FAIL" /tmp/go.txt; grep -c "^ok" /tmp/go.txt
GO EXIT=0
0
73
$ make test-web > /tmp/web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  285 passed (285)
      Tests  3871 passed (3871)
$ make e2e > /tmp/e2e.txt 2>&1; echo "E2E EXIT=$?"
E2E EXIT=2
  1 flaky
  503 passed (7.0m)
$ make e2e > /tmp/e2e-2.txt 2>&1; echo "E2E(2) EXIT=$?"; grep -cE '✘' /tmp/e2e-2.txt; grep -cE '✓' /tmp/e2e-2.txt
E2E(2) EXIT=0
0
504
  504 passed (6.8m)
```

- E2E の 1 回目の EXIT=2 は、`playwright.config.ts` の `failOnFlakyTests: true` による（失敗 0 ・再試行で通った 1 件）。その 1 件は `m53-03-login-rate-limit.spec.ts:101`（待った後に「入る」が押せるようになるまでの時間に依存。本サブの差分の外）。`make e2e-only P=m53-03-login-rate-limit` を単独で 3 回回して 3 回とも EXIT=0、全数の 2 回目は 504 passed ・EXIT=0。コードは変えていない。
- `referenced-keys.test.ts`（参照しているキーが ja ・en の両方にあるか）と `locales.test.ts`（ja と en のキーが揃っているか）は、上の Vitest の全数に入っている。
- 常設の検査は `check-artifact-integrity.sh` を 1 本目に、`docs/process/rules-machine-checks.md` の表の 21 本（リリース系の 5 本を除く）がすべて EXIT=0。

---

## 6. 変更統計（`git diff --stat 15d52a5`）

```text
$ git diff --stat 15d52a5 HEAD   # HEAD＝設計伝達レポートのコミット ef02c61 の時点
 .../20261102-m43-16-design-exceptions.md           | 148 +++++++++
 docs/progress/M43-16-completion-report.md          | 244 +++++++++++++++
 docs/progress/m43-16-review.md                     | 122 ++++++++
 internal/api/combo/materialize_handler.go          |   2 +
 internal/model/combo.go                            |  13 +
 internal/model/combo_damage_sync_test.go           |  41 +++
 internal/service/combo/m43_16_damage_range_test.go | 335 +++++++++++++++++++++
 internal/service/combo/materialize.go              |  26 +-
 internal/service/combo/service.go                  |   3 +
 internal/service/combo/update_metadata.go          |   2 +-
 .../comboio/csvcore/m43_16_damage_range_test.go    |  88 ++++++
 internal/service/comboio/csvcore/rules.go          |   3 +
 internal/service/comboio/csvcore/validate.go       |  13 +-
 internal/service/validation/combo.go               |  36 ++-
 scripts/check-code-doc-refs.sh                     |   1 +
 web/src/constants/combo-damage.test.ts             |  43 +++
 web/src/constants/combo-damage.ts                  |  15 +
 web/src/features/combo/schema.ts                   |   4 +-
 web/src/lib/api-error-message.test.tsx             |   5 +-
 web/src/lib/api-error-message.ts                   |   3 +-
 web/src/locales/en.json                            |   5 +
 web/src/locales/ja.json                            |   5 +
 22 files changed, 1139 insertions(+), 18 deletions(-)
```

- **新規ファイル 8 本（テスト 4 ・定数 1 ・報告 3）はすべて `+` だけ**（deletions なし。教訓 `E-225`）。deletions の 18 行は既存ファイルの書き換え（コメントの失効の是正 ・`schema.ts` の 99999 → 定数 ・materialize の検証の組み直し ・ロケールの並べ替え）。
- 本表の後に、完了報告 ・`progress-log.md` の索引行のコミットが続く（`docs/` だけ）。

---

## 7. 開発者の手動確認（§7.1-4）

**2026-11-02 に開発者が実施。下の 1〜3（3 の (a)〜(e)）はすべて想定どおり**（開発者の回答＝「CSV取込は4パターンとも想定通り。a～e’も想定通り。」）。

**★違和感として 1 件の報告があった（本サブの差分の外。§7.1）。**

確かめてもらった手順：

1. CSV の取り込みで、`damage` が `-1` の行と `100000` の行がエラー（「ダメージが範囲外です（N行目）」）になり、取り込まれないこと。
2. 同じ CSV で `0` と `99999` の行は取り込めること。
3. コンボの編集画面（基本情報タブのダメージの欄）の振る舞いが今までと変わっていないこと。本サブは画面の値の持ち方（`99999` の直書き → 定数）だけを変えており、次の (a)〜(e) はすべて着手前と同じになるはず：
   - (a) 新規登録（本登録）でダメージに `100000` を入れて保存 → 保存されず、トースト「入力内容に誤りがあります。」と、検証の一覧に「99999以下の値を入力してください」（欄名ダメージ）が出る。
   - (b) 同じく `99999` で保存 → 保存できる（詳細でダメージ 99999）。`0` も同じく保存できる。
   - (c) ダメージ欄でキーボードの「-」を押す → 入力されない（着手前から。マイナスは打てない）。`-1` を貼り付けて保存 → 保存されず「0以上の値を入力してください」。
   - (d) 「仮登録」にチェックを入れて (a) と同じ `100000` → 仮登録でも保存されない（着手前から画面は仮登録にも範囲を当てている）。
   - (e) 既存のコンボを開き、ダメージだけを `100000` に変えて保存 → 保存されない。`99999` に変えて保存 → 保存できる（識別キーを変えない編集＝PATCH の経路）。
   - ★(a)〜(e) で画面が止めるため、サーバの `VAL-C19` の文面「ダメージは 0〜99999 の範囲である必要があります(現在: …)」は画面の操作では出ない（出るのは API ・パニッシュカウンター版の生成のとき）。

---

### 7.1 開発者の報告：ダメージ欄を `-` だけにすると、仮登録は保存できる

- **開発者の逐語**：「ダメージに-1を張り付けた後、1を消し-だけにする。登録はできないが仮登録は出来る。これは問題に感じた。」
- **仕組み（コードを読んだ見立て。実機の保存値は未確認）**：
  - ダメージ欄は `<input type="number">` である（`ComboEditorBasicFields.tsx` の `combo-editor-damage`）。ブラウザは数として読めない中身（`-` だけ）を `value === ""` として渡す。
  - 画面の状態は空になり、`parseOptInt("")`（`ComboEditor.tsx`）が `null` を返す。⇒ 保存の payload は「ダメージ未入力」と同じになる。
  - 本登録は必須（`VAL-C15` ・zod の `required`）で止まる。仮登録は未入力を許すので、**欄に `-` が見えたまま、ダメージ空で保存される**。
- **本サブの差分の外である**：`git diff --stat 15d52a5 HEAD -- web/src/features/combo/components/ web/src/features/combo/numericInput.ts` は空。着手前から同じ振る舞いである（指示書 §1.3 ・§9.1 は「画面の振る舞いを変えない」）。
- **同じ型は他の数値欄にもある見込み**（同じ `parseOptInt` / `parseOptFloat` を通る。とくに `-` を打てる有利フレーム ・ドライブダメージ）。
- **開発者の決定（2026-11-02）＝課題として残す**（本サブでは直さない）。設計伝達レポート §4-4 に followup の候補として書いた。

## 8. 製造判断 ・注記

### 8.1 判断した点（ハード列に当たらないもの）

- **`ValidateDamageRange` を単独の入口として足した**——materialize は `ValidateComboForCreate` を通らない経路であり、同じ判定を書き写さず、`VAL-C15` の `ValidateRequiredForPublished` と同じ「1 本を呼ぶ入口」の形にした。
- **materialize の検証の位置**——`VAL-C15` と同じ「tx の内側 ・INSERT の前」に置き、`VAL-C19` は仮登録にも、`VAL-C15` は本登録だけに当てる形に組み直した（エラーのときのロールバックは 1 か所）。
- **画面の定数のファイルを新設した**（`web/src/constants/combo-damage.ts`）——既存の `constants/` に `damage` の置き場が無く、`position.ts` と同じく「Go の定数の写し ＋ Go の同期テスト」の型にした。
- **`en` の訳文 ・定数の名前 ・テストの名前**は製造が置いた（**推測**＝指示書 §9.2）。

### 8.2 `check-code-doc-refs.sh` の ALLOW 表

`VAL-C19` は `DES-006` にまだ行が無いため、同検査が 37 件の「指す先が無い」で赤になった。`VAL-C17` ・`VAL-C18`（`M43-10`）の先例どおり、ALLOW 表へ理由付きで 1 行足した（コミット `c3ccaed`）。**`DES-006` に行が入ったら外すこと。** あわせて、`VAL-C17` ・`VAL-C18` はすでに `DES-006` に行があるのに ALLOW 表に残っている（設計伝達レポート §4）。

### 8.3 失効記述の走査（`rules-verify-and-report.md` §4.45 の 3 面）

- **コメント**——`damage` の値域に触れる Go ・TS のコメントを `grep -rnE 'damage|ダメージ' internal web/src | grep -iE '範囲|値域|上限|下限|range|99999'` で走査し、旧記述 4 か所を直した（`csvcore/validate.go` の「ダメージと消費ゲージは見ない」「既存 damage 列と同じ扱い」・`VAL-C15` の「範囲は VAL-C04/C05/C10/C13 の持ち場」2 か所〔`validation/combo.go` ・`csvcore/validate.go`〕・`update_metadata.go` ・`ValidateMetadataRanges` の「VAL-C04/C05/C13 = ERROR」）。
- **利用者に見える文字列**——`docs/usermanual/` ・`ja.json` にダメージの範囲を述べる文は無かった（足した `VAL-C19` の行だけ）。
- **設計書**——製造は編集しない。`DES-006` の直す先は設計伝達レポート §1 ・§2 に挙げた。

---

## 9. レビュー ・取り込み ・記録

- **レビュー報告書**: `docs/progress/m43-16-review.md`（Phase B。fresh subagent。fork は使っていない）。
- **指摘の件数 ・採否**: 高 1 ・中 1 ・低 4 ＝全 6 件。採用 6 件（低-2 は一部採用）・不採用 0 件。**「高」の不採用は 0 件。**
  - 高-1＝materialize の契約の説明（`service.go` の godoc ・ハンドラ ・処理順の godoc）に `VAL-C19` を足した。
  - 中-1＝下の §9.1 に常設の検査の全数を貼った。
  - 低-1＝`TestM4316_UpdateMetadata_NullDamage_IsNotC19` を足した。
  - 低-2＝§4 に戻した後の `git status --short` を貼った。着手前の基準値は取り直していない（§3-7）。
  - 低-3＝索引行 ・設計伝達レポート（Phase D）。
  - 低-4＝ロケールの `VAL-C19` のキーを番号順へ移した。
  - 採否と理由はレビュー報告書の末尾「取り込み結果（自動トリアージ）」にある。取り込みのコミットは `c572288`。
- **再レビューの往復**: 0 回。未解消のまま停止した項目は無い（§J 行の原稿なし）。
- **Phase D**: `docs/progress/progress-log.md` の末尾へ索引行を足した。設計伝達レポート `docs/handover/design-reports/20261102-m43-16-design-exceptions.md` を作った（`ef02c61`）。

### 9.1 常設の検査（`rules-machine-checks.md` の表。リリース系の 5 本〔`check-release-archive` ・`check-release-extraneous` ・`check-manual-images` ・`check-dist-readme` ・`check-release-version`〕を除く全数）

`9a72fcc`（完了報告 ・索引行 ・設計伝達レポートを書いた後）で回した。各コマンドは `bash scripts/<名前>.sh > <名前>.txt 2>&1; echo "<名前> EXIT=$?"` の形で、出力をファイルへ全量落とした。

```text
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-change-number-sync EXIT=0
check-code-doc-refs EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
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
check-md-emphasis(ファイル指定: M43-16-completion-report.md ・m43-16-review.md ・20261102-m43-16-design-exceptions.md) EXIT=0（検出 0 行）
```

- `check-code-doc-refs` は ALLOW 表に `VAL-C19` を足す前（`ec068e2`）は EXIT=1（`VAL-C19` の「指す先が無い」37 件）だった（§8.2）。
- `check-enum-sync` は「ベースラインから 6 件減少」と出る（警告型 ・常に EXIT=0。本サブの差分に文字列の列挙の定数は無い。減少の由来は確かめていない）。
- 本節を書き足した後に、完了報告を入力に取る 4 本をもう一度回した——結果は下の 1 行（コミットの直前）。

```text
check-progress-log-index EXIT=0 / check-completion-report-md-emphasis EXIT=0 / check-doc-inventory EXIT=0 / check-md-emphasis(files) EXIT=0
```

---

## ■ 併せて更新が要るもの

- **CHANGE 番号**: 起票していない（設計卓が受理の手番で採番する。`VAL-C19` の番号は設計卓が指示書で払い出し済み＝`D-1240`）。⇒ registry ・ボードの写しの直しは無い。
- **マイグレ連番**: 消費していない。
- **版を上げた文書**: なし（製造は設計書を編集していない）。
- **設計卓の手番で要るもの**（設計伝達レポート §6）:
  - `DES-006` へ `VAL-C19`（§2.1 ・§2.2 ・§6 ・§11.3）と、§6 の `VAL-C15` の注記の `C19`。`DES-002` §4.2 の materialize の行のエラー契約。
  - `DES-006` に行を足したら、`scripts/check-code-doc-refs.sh` の ALLOW 表の `VAL-C19` の行を外す（§8.2）。
  - followup `combo-damage-upper-bound-unspecified` を閉じる。
- **`progress-log.md` の索引行 ・設計伝達レポート**: 追記 ・作成済み（§9）。
