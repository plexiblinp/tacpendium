# M43-03 完了報告（データの訂正の束：ダルシムの弾 ／ 豪鬼のジャンプ ／ 空中必殺技の派生）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M43-03-data-fixes-dhalsim-akuma.md` v1.0.0 |
| ブランチ ／ 着手基点 | `claude/tender-hopper-f0bg78` ／ `9e1de80` |
| 消費したマイグレ | **`000011`**（`000011_data_fix_dhalsim_projectile_akuma_jump`。`ls migrations/` の最後が `000010` だった） |
| CHANGE | なし（値の訂正だけ）。**ただし `DES-003`（`docs/design/03-data-model.md` L199）が「seed の `jump_forward.total` の 45 は設定ミス」と書いており、本サブで失効する**。番号は振らず、設計伝達レポート §4 で申し送る（`D-293`。レビュー 高-1 で判明＝§8） |
| レビュー | `docs/progress/m43-03-review.md`（**Phase C で埋める**） |

---

## 1. Plan の承認（§9.4 の 2 点・逐語）

- **§9.4-1（豪鬼の `jump_neutral`・`jump_back` の値）**＝開発者の回答「**3 行とも 43 (Recommended)**」。材料として、豪鬼は 3 行とも 45、他の 30 キャラも全員 3 行が同じ値（43 が 25 人、lily・aki 45、zangief 44、chun_li 47、dhalsim 73）であることを示した。
- **§9.4-2（同じ束の他の行を入れるか）**＝判断材料（今のデータ ・ジャンプの派生の登録のされ方 ・登録すると変わること）を示したうえで、次の順で決まった。
  1. 「**キャミィの 4 行だけ入れる**」
  2. 計画の提示に対して「**ヨガコメットとキャミィSA2も同じ処置をしてください。ベガは別物なので対象外。**」
  3. 親のジャンプについて「**前だけ**」（キャミィの 5 行。ヨガコメットは注記「後方、垂直、前方ジャンプから」どおり 3 つ）
- 引数の解決（`M43-03` → 本指示書）＝開発者「はい」。

---

## 2. 直したもの

### 2.1 ダルシムの弾 22 行（`is_projectile` 0 → 1。マイグレと `character_data/dhalsim.csv` の両方）

| 系統 | move_code | 行数 |
|---|---|---|
| ヨガファイア | `yoga_fire_{light,medium,heavy,od}`・`yoga_fire_holding_{light,medium,heavy}` | 7 |
| ヨガアーチ | `yoga_arch_{light,medium,heavy,od}` | 4 |
| ヨガフレイム | `yoga_flame_{light,medium,heavy,od}` | 4 |
| ヨガコメット | `yoga_comet_{light,medium,heavy,od}` | 4 |
| SA2 ヨガサンバースト | `sa2_yoga_sunburst`・`_holding`・`_max_holding` | 3 |

- **巻き込んでいないもの**: `yoga_blast_*` 4 行（同じ `r dr d dl l` の系統だが、開発者の 22 行に無い）・SA1 インフェルノ・SA3 / CA マーシレス・テレポート・フロート。
- CSV の差分は 22 セルだけ（`git diff --word-diff` で、変わったのは 22 行の `is_projectile` 列の `false`→`true` だけであることを確かめた）。
- 着手前に、全キャラで CSV と `000004` の `is_projectile`・`is_derived` を突き合わせた。**2743 行すべて一致**しており、DB の `is_projectile=1` は 188 行だった。直した後は 210 行になる。

### 2.2 豪鬼のジャンプ 3 行（`total` 45 → 43）

- `jump_neutral` / `jump_forward` / `jump_back`。移動技は CSV に無いため、マイグレだけで直した。
- **`AND total = 45` のガード付き**（製造判断＝§5-1）。安全飛びの値（`custom_states.safe_jump`＝43）は触っていない。

### 2.3 空中必殺技の派生 17 行（`move_derivations` へ INSERT）

| 子 | 親 | 行数 |
|---|---|---|
| `dhalsim/yoga_comet_{light,medium,heavy,od}` | `jump_neutral`・`jump_forward`・`jump_back` | 12 |
| `cammy/cannon_strike_{light,medium,heavy,od}` | `jump_forward` | 4 |
| `cammy/sa2_aerial_killer_bee_spin` | `jump_forward` | 1 |

- ベガの `somersault_skull_diver` は対象外（開発者＝別物）。
- `is_derived`・`startup_basis`（9 行とも `through`）は変えていない。⇒ 「単独では出せない」の判定（`startup_basis IN ('standalone','unknown')` かつ親あり）は変わらない。

### 2.4 マイグレの形

- up は UPDATE 2 文と INSERT … SELECT 2 文（code から id を引く。id を直書きしない）。
- down は、足した 17 行だけを親子の組で明示的に DELETE し（`DES-003` §3.20）、豪鬼は `AND total = 43` で 45 へ、ダルシムの 22 行は 0 へ戻す。
- **down で復元されないもの**を up / down の冒頭に書いた。利用者が豪鬼のジャンプを既に 43 へ編集していた場合、down はそれを 45 にする（編集の有無が記録されていないため区別できない）。
- 既存のマイグレ（`000001`〜`000010`）は 1 バイトも変えていない（下の `git diff --stat` に現れない）。

---

## 3. 変更したファイル（`git diff --stat 9e1de80`・コード変更のコミット `9ee2dd8` 時点）

```
 character_data/dhalsim.csv                         |  44 ++--
 internal/infra/migration/csv_db_sync_test.go       |  28 ++-
 .../infra/migration/head_seed_invariants_test.go   |   1 +
 internal/infra/migration/migrate_m1403f_test.go    |   4 +-
 internal/infra/migration/migrate_m1904c_test.go    |   2 +-
 internal/infra/migration/migrate_m4303_test.go     | 278 +++++++++++++++++++++
 internal/infra/migration/migrate_m4704_test.go     |   2 +-
 ...data_fix_dhalsim_projectile_akuma_jump.down.sql |  44 ++++
 ...1_data_fix_dhalsim_projectile_akuma_jump.up.sql |  62 +++++
 9 files changed, 432 insertions(+), 33 deletions(-)
```

新規 3 ファイル（`migrate_m4303_test.go`・`000011` の up / down）は `git diff --numstat` で deletions 0（`278 0` ／ `44 0` ／ `62 0`）。新規のつもりで既存を上書きしたものは無い（`E-225`）。作る前に同名が無いことを `ls` で確かめた。

---

## 4. テスト

### 4.1 足したテスト・直したテスト

| 対象（指示書 §5） | テスト |
|---|---|
| ダルシム 22 行が 1 ／ 他の行・他のキャラが変わらない | `TestRun_M4303_DataFix`。v10 と v11 で moves の**全行 × 全列**（`SELECT *`）と `move_derivations` の全行を突き合わせ、差分が期待表（moves 25 セル＝ダルシム 22 ＋ 豪鬼 3、派生 +17 行）と**完全に一致**することを見る。直した行と直さない行の両方を 1 本で見る |
| 豪鬼 3 行が 43 ／ 他のキャラの移動技が変わらない | 同上（差分に他の行が出れば赤）。HEAD の不変条件 `TestRun_HEAD_MovementSystemMoveTotals` の期待表（`m1403fMovementTotals`）の akuma を 43 にした |
| マイグレの up・down・グラウンドトゥルース | 同上。v11 → v10 の結果を fresh DB の v10（グラウンドトゥルース）と全行で比べる。down の前に対象外の派生（`ryu/crouching_medium_kick ← jump_forward`）を 1 行仕込み、それだけが残ることで「表を空にする」誤実装と区別する。最後に当て直して同じ差分になることを見る |
| 利用者の編集を上書きしない | `TestRun_M4303_KeepsUserEditedJumpTotal`（`jump_back` を 50 へ編集 → up・down を通して 50。編集していない `jump_forward` は 43 → 45 と動く） |
| CSV との一致（グラウンドトゥルース） | `TestRun_HEAD_SeedValuesMatchCSV` に `is_projectile` 列を足した（9 列 → 10 列）。「覆っていない列」のコメントから `is_projectile` を外した |
| `v0.1.0` からの前進 ／ 既存の sha256 | 既存の `TestForwardCompat_V010ToHEAD_KeepsUserRows/from_v9`（v9 → HEAD＝11）・`TestForwardCompat_V010Migrations_SHA256Pinned` が緑（本サブは両ファイルとも変えていない） |
| seed の生成（golden） | `go test ./internal/seedgen/` と `go run ./cmd/seedgen -check` が緑で、**golden は変わらなかった**（§5-3） |

失効コメントの追随: `migrate_m1904c_test.go`（「現在 188」→ 000010 時点 188 ／ 000011 で 210）、`migrate_m4704_test.go`（「45 は設定ミス」→ 000011 で 43 へ直した）、`head_seed_invariants_test.go`・`migrate_m1403f_test.go`（豪鬼の出所注記）。

```
--- PASS: TestRun_HEAD_SeedValuesMatchCSV (0.15s)
--- PASS: TestRun_HEAD_MovementSystemMoveTotals (0.13s)
--- PASS: TestRun_M4303_DataFix (0.29s)
--- PASS: TestRun_M4303_KeepsUserEditedJumpTotal (0.11s)
--- PASS: TestForwardCompat_V010Migrations_SHA256Pinned (0.00s)
--- PASS: TestForwardCompat_V010ToHEAD_KeepsUserRows (0.00s)
    --- PASS: TestForwardCompat_V010ToHEAD_KeepsUserRows/from_v9 (0.26s)
    csv_db_sync_test.go:366: CSV と配布シードの一致を 2743 行 × 10 列で確認した
```

### 4.2 破壊確認（playbook §4.32。型の通る形で壊し、直後に元へ戻した＝`cmp` で一致を確認）

**(a) up から `yoga_comet_od` を 1 行外した**（22 行のうち 1 行を 0 のまま）:

```
EXIT=1
--- FAIL: TestRun_HEAD_SeedValuesMatchCSV (0.13s)
--- FAIL: TestRun_M4303_DataFix (0.23s)
          dhalsim/yoga_comet_od is_projectile: CSV="true" DB="false"
          dhalsim/yoga_comet_od is_projectile: 0 → 1
```

赤は狙った 2 本だけ（CSV との一致 ／ 差分の期待表）。

**(b) down からキャミィの派生の DELETE を外した**:

```
EXIT=1
--- FAIL: TestRun_M4303_DataFix (0.21s)
    migrate_m4303_test.go:228: down 後の move_derivations の差分 = [+cammy/cannon_strike_heavy<-jump_forward +cammy/cannon_strike_light<-jump_forward +cammy/cannon_strike_medium<-jump_forward +cammy/cannon_strike_od<-jump_forward +cammy/sa2_aerial_killer_bee_spin<-jump_forward +ryu/crouching_medium_kick<-jump_forward], want [+ryu/crouching_medium_kick<-jump_forward](仕込んだ対象外の行だけが残る)
```

### 4.3 段 (ii) の全数（出力はファイルへ全量を落とし、パイプを挟まずに判定した）

触る面＝マイグレ・seed（`migrations/`・`character_data/`）＋ Go の infra（`internal/infra/migration/` のテスト）。`internal/infra/` に触れるため E2E 全数も回した（`rules-work-map.md` §2.2）。

**取り込み後**（Phase C でテストのコメントを直した後。コミット `a9a7247` の内容で回した。これが段 (ii) の記録である）:

```bash
make test-go-debug > go2.txt 2>&1; echo "EXIT=$?"     # EXIT=0
grep -cE "^\s*--- FAIL" go2.txt                        # 0
grep -cE "^ok " go2.txt                                # 66
make test-web > web2.txt 2>&1; echo "EXIT=$?"          # EXIT=0
#  Test Files  249 passed (249)
#       Tests  3265 passed (3265)
make e2e > e2e2.txt 2>&1; echo "EXIT=$?"               # EXIT=0
#   433 passed (8.6m)
```

取り込み前（コミット `9ee2dd8`）:

```bash
make test-go-debug > go.txt 2>&1; echo "EXIT=$?"      # EXIT=0
grep -cE "^\s*--- FAIL" go.txt                         # 0
grep -cE "^ok " go.txt                                 # 66
make test-web > web.txt 2>&1; echo "EXIT=$?"           # EXIT=0
#  Test Files  249 passed (249)
#       Tests  3265 passed (3265)
make e2e > e2e.txt 2>&1; echo "EXIT=$?"                # EXIT=0
#   433 passed (8.2m)
```

**基準値**（編集の前に前景で回し終えた。§3.3-6）:

```bash
make e2e > e2e-baseline.txt 2>&1; echo "EXIT=$?"       # EXIT=0
#   1 flaky
#     [chromium] › e2e/m31-02-tag-field-drag.spec.ts:49:5 › M31-02 追補: タグ欄で始めたドラッグの文字選択 › 下へ枠外までドラッグしても文字選択が消えない
#   432 passed (8.8m)
```

基準値の flaky 1 件は、本サブが触らないタグ欄のドラッグの spec であり、変更後の全数では passed に入った（433 passed・flaky 0）。

### 4.4 常設の検査（1 本目は `check-artifact-integrity.sh`。リリース系 4 本は除く）

コード変更の後に回した値（完了報告を入力に取る 3 本は §7 で報告を書いた後にもう一度回す）:

```
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-import-order EXIT=1
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-progress-log-index EXIT=0
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
```

**`check-import-order` の赤は本サブのものではない**（「現在 99 ファイル / ベースライン 98 ファイル」）。本サブは `web/` に 1 文字も触れていない（`git diff --stat 9e1de80 -- web/` の出力は 0 行）。検査対象は `web/src/` だけなので、着手基点でも同じ 99 である。違反ファイルのうち最終コミットが最も新しいのは 2026-09-27 の `web/src/pages/SettingsPage.test.tsx`・`web/src/pages/ComboDetailPage.test.tsx`・`web/src/features/user/useCreateUser.session.test.tsx` であり、並行レーンの合流で増えたと推測する（推測：どれが 99 本目かは特定していない）。**⇒ 直さず報告する**（`web/` は本サブの射程外）。

---

## 5. 設計判断と、指示書との差

1. **豪鬼の UPDATE にガード（`AND total = 45` ／ down は `AND total = 43`）を付けた**（製造判断）。`total` は `PATCH /api/moves/:id` で利用者が編集できる列であり、playbook §4.17（実ユーザー前提）に従って利用者の編集を上書きしない。検討した案は次の 2 つ。
   - 無条件で書き換える案: 利用者の編集を失う。
   - ガード付きの案（採用）: 利用者が既に 43 にしていた行だけ、down が 45 にしてしまう。この端のケースは up / down の冒頭に明記した。
   - ダルシムの `is_projectile` は編集できない列なので、ガードは付けていない（元の値は必ず 0）。
2. **§3.3-2（確定反撃の結果の差）の実測**は、既存の canary ハーネス `TestCanary_PunishScanProjection`（全キャラ総当たり）で前後を採って diff した（§6）。
3. **指示書 §5 の「seed の生成（CSV を変えた分だけ golden が変わる）」は成り立たなかった。** `is_projectile` は seedgen が「読むが SQL へ出さない」列である（`internal/seedgen/model.go:85` の「保全のみ・SQL 非投入」）。そのため CSV を直しても golden は 1 バイトも変わらない。`go test ./internal/seedgen/` EXIT=0、`go run ./cmd/seedgen -check` は「OK: 生成物は既存ファイルと一致」。CSV とマイグレの一致の守りは、golden ではなく `TestRun_HEAD_SeedValuesMatchCSV` へ `is_projectile` を足すことで作った（§4.1）。
4. **§4.4**（「ダルシムに弾は無い」「距離依存 0 件」を前提にしたテスト・コメント）は、次の 2 本の grep を `internal`・`web/src`・`web/e2e`・`cmd`・`scripts` の全体に回し、出力を全量ファイルへ落として読んだ。
   - 技の code ／ 日本語名で 52 行
   - 「dhalsim と projectile / 飛び道具 / distance」の組で 3 行

   前提にしているものは 0 件（当たったのはカスタム状態・入力ボタンの表記と、本サブが書いた行だけ）。件数の注記「現在 188」だけを直した（§4.1）。

---

## 6. 影響の実測（canary の前後）

### 6.1 確定反撃サーチ（`TestCanary_PunishScanProjection`。before＝v10 ／ after＝v11）

before 97,067 行。diff は 699 行で、分類すると次のとおり。**説明できない差は 0 件**（分類外＝OTHER 0）。

| 分類 | 行数 |
|---|---|
| 相手＝ダルシムの弾が成立（ACC）から消えた | −467 |
| 相手＝ダルシムの手動確認（MR）行が変わった | −62 ／ +62 |
| 自キャラ＝豪鬼の成立行が、ジャンプ経由レーンを含む形に置き換わった | −54 ／ +54 |

- **ダルシムを相手にしたとき、手動確認「距離依存」へ回る技**: 異なる技の数で **0 → 22**（指示書 §1.1 の見込みどおり）。延べでは 0 → 1,364（＝22 技 × 自キャラ 31 × ガード種 2〔block / just_parry〕）。22 技以外のダルシムの技は距離依存に入っていない。
  例（before で成立していたもの）: `ACC aki dhalsim block yoga_fire_light adv=6 crouching_light_kick:ground,…`。これは after で消え、MR 側の `yoga_fire_light:distance_dependent` へ移った。
- **豪鬼の提案の差の例**: 豪鬼が自キャラのとき、ジャンプ経由レーンの閾値が `adv >= 45−4=41` から `adv >= 43−4=39` になる。有利 39〜40F の相手技 54 行で、ジャンプ強攻撃（`…:jump`）の始動が新たに成立側へ加わった（行が置き換わった 54 行はすべて `:jump` を含む）。
- 他のキャラの組み合わせは差 0。

### 6.2 セットプレイ提案（`TestCanary_SetplayProjection`）

before 4,404 行・diff **0 行**。

- **このハーネスは FILLER / TARGET の move_code だけを出し、対象の種別を出さない。** そのため、ダルシムの special 19 行が種別 `special` から `special_projectile` へ移る変化（`internal/service/setplay/service.go` の `moveTargetType`）は、この射影では見えない。候補の集合が変わらないことだけを示している。
- 安全飛び（M47-04）は `custom_states.safe_jump`（豪鬼は既に 43）を読み、`jump_forward` は id を引くだけなので、豪鬼の修正では変わらない。
- **豪鬼の前ジャンプを繋ぎに使う提案の差（指示書 §1.1・§7.1-3）＝差は無い。** セットプレイ提案のエンジンは移動技を繋ぎの候補に入れない（canary の FILLER に `jump_*` が 1 行も無い。`internal/model/move.go` の `MoveCodeJumpForward` の注記＝バックエンドの計算は名指ししない）。安全飛びの値は既に 43 である。⇒ 豪鬼の `total` を読むのは確定反撃のジャンプ経由レーンだけであり、その差は §6.1 の 54 行である（レビュー 中-2 への回答）。
- **派生 17 行によるセットプレイ提案の表記の変化**（レビュー 中-1。コードで確かめた）。`startup_basis=through` の技は、`move_derivations` の親のうち code が最小のものを前置して表記する（`internal/service/setplay/service.go` の `newParentResolver`）。
  - キャミィの 5 行: 前に「前ジャンプ」が付く。
  - ヨガコメット 4 行: 親が 3 つあり、code 順（`jump_back` < `jump_forward` < `jump_neutral`）で「**後ジャンプ**」が付く。これは同じくジャンプ 3 つを親に持つ既存の技（ダルシムのドリルキック・ヨガマミー、ブランカ、ザンギエフ）と同じ既存の規則であり、新しい振る舞いではない。
  - 利用者への影響: 採用済みのセットプレイにこれらの技が含まれていると、ステップが増えるためレシピが一致せず、「採用済み」の判定から外れうる。
  - 前置する親の選び方（後ジャンプでよいか）は画面に出る表記であり、開発者の確認事項として設計伝達レポート §4 に書く。→ §10 で裁定済み。

---

## 7. ■ 併せて更新が要るもの

- **マイグレ連番**: `000011` を消費した。ボード §2.2 の「次に払い出す番号」を `000012` へ（設計卓）。
- **CHANGE 番号**: 払い出していない。
- **版を上げた文書**: なし。
- **リリースノート（`M43-02`）に書く利用者への影響**: 設計伝達レポート `docs/handover/design-reports/20260927-m43-03-design-exceptions.md` §4-4 に書いた。
- **`progress-log.md` の索引行・検査の再実行**: 下の §9 に実施結果を書いた。

---

## 8. 残課題（新たに見つけたもの。直していない）

- **ベガ `somersault_skull_diver` は `move_derivations` に親が 0 行**（シャドウライズも親でない）。`is_derived=true`・`startup_basis=standalone`。開発者＝「別物なので対象外」。followup `aerial-special-jump-derivation-missing` のベガの部分の扱いは設計卓へ（設計伝達レポート §4）。
- **`check-import-order.sh` が基点で赤**（§4.4。本サブの外）。
- **`DES-003` L199 の「seed の `jump_forward.total` の 45 は設定ミス」が失効する**（設計書は製造が直さない。設計伝達レポート §4 へ）。
- **ヨガコメットのセットプレイ表記に前置される親が「後ジャンプ」になる**（§6.2。既存の規則どおり。開発者の確認事項）。→ §10 で裁定済み。

---

## 9. レビューと記録（Phase C・D で埋める）

- **レビュー**: `docs/progress/m43-03-review.md`（fresh な general-purpose サブエージェント。往復 1 回）。指摘は 高 2 ／ 中 2 ／ 低 3。**採用 6 ／ 不採用 1（低-3）。「高」の不採用は 0 件。** 採否と理由は同報告書の末尾「取り込み結果（自動トリアージ）」にある。
  - 高-1: ヘッダの訂正と、`DES-003` L199 の申し送り
  - 高-2: `csv_db_sync_test.go` の godoc 2 箇所
  - 中-1・中-2: §6.2 に追記
  - 低-1・低-2: 本報告の訂正
  - 低-3: 不採用（理由は同報告書）
- **`progress-log.md`**: 末尾へ `M43-03` の索引行を追記した。
- **設計伝達レポート**: `docs/handover/design-reports/20260927-m43-03-design-exceptions.md` を作った。
- **完了報告を入力に取る検査**: 報告と設計伝達レポートを書き終えた後に、もう一度回した。

```
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0
check-md-emphasis.sh docs/progress/M43-03-completion-report.md docs/progress/m43-03-review.md
  検出: 0 行(ファイル指定のためベースライン比較を行わない)
```

---

## 10. 追補：開発者の裁定（2026-09-27）

- **逐語**: 「いまは後ジャンプの表記はそのままで大丈夫です。将来課題としては前ジャンプ、垂直、後ろとしたいことを申し送りに記載してください。」
- **本サブでは対応しない**（コード・マイグレ・テストの変更なし）。
- **将来課題**: セットプレイ提案で親が複数のジャンプのとき、前置する親を **前ジャンプ → 垂直 → 後ろ** の優先順で選ぶ。設計伝達レポート §4-2 に新規登録の候補 `setplay-parent-prefix-jump-order` として申し送った。
