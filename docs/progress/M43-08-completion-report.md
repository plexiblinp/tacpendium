# M43-08 完了報告: アルジュン（ARJUN）の投入

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M43-08-sf6-1013-arjun.md` v1.5.0 |
| ブランチ | `claude/determined-lovelace-q809kh` |
| 着手基点 | `2306601` |
| マイグレ | `000015_data_seed_arjun`（up ・down）。スキーマ変更なし |
| 作成日 | 2026-10-18 |

---

## 1. Plan の承認（§9.4 と未決事項への回答）

Plan Mode で開発者が選んだ答えを逐語で引く（AskUserQuestion の回答・2026-10-18）。

| 点 | 開発者の回答 | 本サブでしたこと |
|---|---|---|
| **§9.4-1** precheck のレポートの扱い | 「既存の記録を引く (推奨)」 | `/precheck_seed_data` は再実行していない。レポートは `character_data/command-correction-history.md` 第9バッチ（教訓 98〜102）と `docs/seed-data/input-notes.md` のアルジュン節（2026-10-17・precheck の担当）を正とする。**CSV の変更は `chain_cancel_total` の 3 セルだけ**（seed-progress.md チェックリスト #10 の指示） |
| **§9.4-2** 規則に当たらない技 | 「生成器のまま (推奨)」 | (a)。生成器の規則は変えていない。表記が付かない 11 行は §4.3 に列挙した |
| custom_states の形 | 「1 状態＋選択肢 (推奨)」 | ダルシム `yoga_arch_is_set` と同じ型（`type=level` ・`single_value`）。§4.2 |
| 固定の手番 | 「本サブで足す (推奨)」 | `000015` の up ・down を `internal/migrationpin/applied.sha256` へ足した（§5） |

---

## 2. §3.3 の着手前の確認

| # | 結果 |
|---|---|
| 1 | `character_data/arjun.csv` は 84 データ行。ヘッダ（25 列）は全 32 本の CSV で同じ（`dhalsim.csv` と一致） |
| 2 | 既存のキャラの CSV の差は 0。本サブの CSV の差分は `arjun.csv` の 3 セルだけ（`git diff --stat 2306601 -- character_data/` ＝ `arjun.csv | 6 +++---`） |
| 3 | 今の系列の先例は `000003`（characters）／ `000004`（moves ・移動系 ・`drive_reversal`）／ `000006`（派生）／ `000008`（別名）／ `000010`（安全飛び）。生成物と手書きを 1 本に束ねる型は `000014`（`renderM4305Migration` ＋ `KimberlySprintDerivationsSQL`）。本サブは後者の型に従った |
| 4 | キャラの一覧は DB だけから出る（`web/src/constants` ・locales ・`internal/model` にキャラの名前の定数は無い）。表示名は `characters.name_ja='アルジュン'` ・`name_en='Arjun'`（英名の大文字小文字は既存行の `Dhalsim` 等に合わせた） |
| 5 | 設計書にキャラの一覧は無い。数「31」を書いているのは `03-data-model.md:412,1080` ・`02-architecture.md:1344` ・`supp-001-detailed-design.md:489` ・`04-notation-spec.md:73,765` ・`05-screen-design.md:296,920,2543,2579`。設計書は編集していない（設計伝達レポート §1 へ） |
| 6 | 規約 (26) の逐語は下に貼った。**指示書 §2.1 ・チェックリスト N-2 は「固定は次のサブの手番」と書いており、(26)-4 と食い違う**。設計書を上位（`AGENTS.md` §8）として Plan で開発者に確かめ、本サブで固定した |
| 7 | §1 の §9.4-1 のとおり |
| 8 | 技以外の 3 種の値はすべて揃っていた。連キャン 13 ／ 12 ／ 14（`chain-cancel-measurements.md` v2.7.0 の 3 行・多重検算合格）／ ダッシュ 前 22 ・後 25 ／ ジャンプ 3 種 43 ／ 安全飛び `{"true":43,"f5":42,"f6":41}`。段 (ii) の基準値は §6.1 |
| 9 | 先行作業（`21f4890` ・`ab57da7` ・`5acdc3f` ・D-1162〜1167）はすべて HEAD の祖先。着手時の `make test-go-debug` は EXIT=0 ・FAIL 0（§6.1）＝先行作業で既存のキャラの生成物は動いていない |
| 10 | §3 の表 |

規約 (26)-4 の逐語（`SUPP-001` §5.5.4）:

> **★★★4** | **固定は、マイグレを作ったサブ自身の完了条件である。** 完了報告の前に自分のマイグレ（up ・down の全部）を一覧へ足す（足す前に照らし合わせが緑であることを確かめる）。⇒ マージの時点で全部が固定済みになる

---

## 3. §3.3-10: 手書きが要るものの全数（チェックリスト 26 項目）

| # | 入れる ／ 入れない | 中身 |
|---|---|---|
| 1 | 済（先行作業） | precheck 済。§1 |
| 2 | 済（先行作業） | `readAllCharacterRows` 32 ・実測定数 |
| 3 | 済（先行作業） | 被りの表。本サブで `TestM4305_CollisionTableIsGenerated` を回し差 0 |
| 4 | **入れた** | `notYetSeededCharacters` を空にし、`TODO(M43-08)` を消した |
| 5 | **入れた** | `characters` 1 行。`moves` より前に置き、`game_id` は `games.code='sf6'` から引く。順序は `TestM4308_GenerationMeasurements` が固定 |
| 6 | **入れた**（生成器） | moves 84 ・is_derived 25 ・move_commands 51 |
| 7 | **入れた** | 移動 9 code ＋ `drive_reversal` の 10 行と official_ja_move の別名 10 行。`drive_reversal` は `000004` の 31 行がすべて同値（damage 500 ・on_block −6 ・recovery 27 ・`startup_basis='unknown'`）であることを `grep` で確かめて写した |
| 8 | **入れた** | `is_projectile` 16 行（CSV） |
| 9 | **入れた** | `startup_basis`（standalone 61 ・through 23）・`fastest_unreachable`（6 行）。CSV の両列とも空欄 0 ⇒ CSV を一次源にした。`first_hit_startup` は対象 0 行（生成器は CSV に値があれば出す） |
| 10 | **入れた** | `chain_cancel_total` 3 行。CSV にも同じ値を書いた |
| 11 | 入れない | 連打版の行は無い（`chain-cancel-measurements.md` §アルジュン） |
| 12 | **入れた** | `custom_states.states`（§4.2） |
| 13 | **入れた** | `safe_jump`。§4.2 の characters 行に `states` と同居させた（`000010` の `json_set` ではなく INSERT の値に含めた。新しい行なので UPDATE は要らない） |
| 14 | **入れた** | `move_derivations` 13 組（子 11 技）。§4.4 |
| 15 | **入れた**（生成器） | numeric ・srk 各 82 行（CSV 73 ＋ 移動系 9） |
| 16 | 済（先行作業） | 固定表に `justice_beyond_*` 4 行 |
| 17 | **入れた** | `p34Targets` に arjun の 4 行（17 行に） |
| 18 | 済（先行作業） | `TestM4305_AerialCandidatesAreClassified` 緑 |
| 19 | 確かめた | 被り 2 組 3 行。§4.3 |
| 20 | **入れた** | `characterApproachMoves["arjun"]` に 14 code（開発者の一覧。追撃 2 技は入れない）。14 code が CSV に在ることと name_ja を照らした。`TestCanary_ApproachMovesExistInSeed` 緑 |
| 21 | **入れた** | §5 の表 |
| 22 | 当たらない | §4.5 |
| 23 | **入れた** | §5 |
| 24 | 判定した | §7 |
| 25 | 原稿を書いた | 設計伝達レポート §4 |
| 26 | **代行した** | `seed_imported` は開発者が更新する列だが、2026-10-18 に開発者の依頼で製造が「済」にした（本書 §8） |

---

## 4. 実装

### 4.1 000015 の作り方

`000014` と同じく、`internal/seedgen` の生成器テストが 1 本へ束ねる（手編集しない）。

- `internal/seedgen/generate_m4308.go`（新規）: 手書きの分の表と emitter。対象は characters 行、system move 10 code とその別名、seedgen が SQL へ出さない 5 列の UPDATE（値は CSV から読む）、派生 13 組。
- `internal/seedgen/generate_m4308_test.go`（新規）: `renderM4308Migration` が 000015 を組む。
  - up の順: characters → moves（`GenerateWithHeader`）→ system move → is_derived → 5 列 → move_commands → numeric → srk → 派生
  - down はその逆順で、最後に characters を消す
  - 再生成のコマンド: `TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/ -run TestM4308_MigrationIsGenerated`
- **生成器の規則は 1 行も変えていない**（既存の関数を呼ぶだけ。`FormatCurrent` 等に差分なし）。

テーブルごとに入れた行（v14 → v15 の実測。`TestRun_M4308_OnlyAddsArjunAndDownRestores` が固定）:

| テーブル | 行 | 内訳 |
|---|---:|---|
| characters | 1 | |
| moves | 94 | CSV 84 ＋ system move 10 |
| preset_aliases | 258 | official_ja_move 94 ＋ numeric 82 ＋ srk 82 |
| move_commands | 51 | |
| move_derivations | 13 | |

### 4.2 custom_states（**code ・英名・選択肢の英語は推測**）

状態名と選択肢の日本語は開発者の言葉のまま。

```json
{"states":[{"code":"divine_pillar_is_set","name_ja":"神気の巨巌接地","name_en":"Divine Pillar is set",
 "subject":"self","scope":"persistent","type":"level","value_definition":{"kind":"integer","min":0,"max":3,"single_value":true,
 "options":[{"value":0,"label_ja":"なし","label_en":"None"},
  {"value":1,"label_ja":"神気の巨巌接地中（発動前）","label_en":"Set (before activation)"},
  {"value":2,"label_ja":"OD神気の巨巌接地中（発動前）","label_en":"OD set (before activation)"},
  {"value":3,"label_ja":"神気の巨巌接地中","label_en":"Set"}]}}],
 "safe_jump":{"true":43,"f5":42,"f6":41}}
```

- 推測: `code` は技の code `divine_pillar_*` から作り、ダルシムの `*_is_set` の形に合わせた。
- 推測: 状態名 `name_ja` の「神気の巨巌接地」は 3 つの言葉に共通する部分を取った。
- 推測: 選択肢の並びは「発動前 → OD 発動前 → 接地中」とした。
- **★レビューの高-3**: 上の推測の文言が固定済みのマイグレに入っている。**2026-10-18 に開発者が推測のまま承認した**（逐語＝「custom_states の文言は推測のままでOK。」）。⇒ 000015 は出し直さない。
- `subject=self` ・`scope=persistent` はダルシムの設置物に合わせた。

### 4.3 表記が付かない行（§9.4-2 (a)。numeric ・srk 同じ）

| 理由 | 行 | 表示 |
|---|---|---|
| no-command（command を持たない (弾) の行） | `divine_pillar_projectile_{light,medium,heavy,od}` ・`divine_pillar_projectile_holding_{light,medium,heavy,od}` の 8 行 | 日本語の技名（DES-004 §5.3 のフォールバック） |
| collision（`6HP`） | `breathing_shockwave_heavy`（残るのは `blade_of_duty`） | 同上 |
| collision（`6P`） | `breathing_shockwave_od` ・`follow_up_od`（残るのは `follow_up`） | 同上 |

- `rush-original-unfilled` は 0 件。SA 注記の欠落は 0 件。
- 被りは ed の `psycho_shoot_heavy` × `cobra_punch` と同じ型（教訓 99）。生成器の側で解く設計判断として残っている（設計伝達レポート §3）。

### 4.4 move_derivations（申し送りの表のとおり）

| 子 | 親 | 組 |
|---|---|---:|
| `justice_beyond_{light,medium,heavy,od}` | 同じ強度の `cruel_shoulder_*` | 4 |
| `breathing_shockwave_{light,medium,heavy}` | `breathing_ring` | 3 |
| `breathing_shockwave_od` | `breathing_ring_od` | 1 |
| `moral_breakdown` | `indomitable_defense` | 1 |
| `follow_up` | `arm_of_justice_{light,medium,heavy}` | 3 |
| `follow_up_od` | `arm_of_justice_od` | 1 |

`TestM4308_HandwrittenTablesMatchCSV` が次を機械で照らす。

- 全 code が CSV に在ること
- 自己参照が無いこと
- 子が CSV で `is_derived=true` であること
- CSV で `is_derived=true` かつ rush でない行が全部、子として載っていること（11 技）

**単独入力不可の増分は +2（v14＝97 → v15＝99）**。内訳は `follow_up` と `follow_up_od` で、他の 9 技は CSV で `through` のため入らない（seed-progress.md #9 小節の手順 4）。

- 新しく足した測定は `migrate_m4308_test.go` の `m4308SoloUnavailableDelta`。
- ジャンプ攻撃（①）には親を付けていない。`TestRun_M1403f_JumpNormalsHaveNoParent` は緑。

### 4.5 是正マイグレ（#22）

```
$ grep -l "UPDATE preset_aliases\|UPDATE moves" migrations/*.up.sql
```

ヒットしたもののうち、`000011` ・`000013` ・`000014` はどれも WHERE でキャラを名指しに絞っており、arjun には当たらない。`000004` と `000008` は seed 本体である。`000015` 自身もヒットする。

### 4.6 §4.4 否定形の確認（「キャラは 31 体」）

走査のコマンド。出力は全量をファイルへ落とした。

```
grep -rn "toBe(31)\|31 体\|31 キャラ\|31体\|31 characters\|全 31" web/e2e web/src internal cmd scripts --include=*.ts --include=*.tsx --include=*.go --include=*.sh
```

結果は 46 行。分け方は次のとおり。

- **直した（今の事実として書いていたもの）**: 9 か所。
  - E2E: `m12-05`（期待値 31→32 ・テスト名）・`m30-01:178` ・`m30-04:125`（arjun の最初の special も非 derived であることを確かめた）
  - コード: `moveSurfacing.ts:66` ・`moveSurfacing.roster.test.ts:123,500` ・`specialFamilyLabel.roster.test.ts:17`
  - Go テスト: `migrate_m1403f_test.go:345` ・`migrate_m1403b_test.go:14` ・`migrate_m4808_test.go:71`
  - あわせて `csv_db_sync_test.go:79` と `scripts/public-snapshot-manifest.txt:86`（「手入力 CSV 31 本」→32）も直した。
- **残した**:
  - 日付 ・サブの付いた実測の記録（「M14-03f で 31 キャラ」「実測 2026-09-02」「seed CSV 31 キャラで 5 件」等）。その時点の観測として正しく、書き換えると来歴が消える。
  - `utils.test.ts:43,314` の `toBe(31)`。文字列の長さであり、キャラ数とは無関係。
- `docs/design/` は触っていない（§2 の 5）。

---

## 5. 期待値の追随と固定

| テスト | 前 → 後 | 理由 |
|---|---|---|
| `csv_db_sync_test.go` `checked` | 2743 → 2827 | arjun の CSV 84 行 |
| `migrate_test.go` characters | 31 → 32 | |
| 同 numeric ・srk | 2708 → 2790 | 82 行ずつ |
| `m2207b_third_stage_test.go` 行数 | 8473 → 8731 | +258（§4.1） |
| 同 SA ／ CA | 138 ／ 32 → 141 ／ 33 | |
| `m2207_baseline_test.go` X | 124 ／ 98 ／ 26 → 128 ／ 102 ／ 26 | arjun の 4 通りがすべて確定 |
| 同 Y（衝突組） | 32 → 33 | arjun の CA vs SA3。形の対テストは緑 |
| `movecommand/repository_test.go` | 31 → 32 | |
| `punishfinder/service_test.go` | legacy 65 → 67 ・案 C 71 → 73 | arjun の `jumping_heavy_{punch,kick}` |
| `migrate_m1403f_test.go` 連キャン | 93 ／ 31 → 96 ／ 32 | |
| `migrate_m3704_test.go` TC | 126 ／ 8 → 132 ／ 14 | arjun の TC 6 行はすべて非 derived ・standalone。埋める対象 106 は不変 |
| `migrate_m2006_test.go` `p34Targets` | 13 → 17 行 | |
| E2E `m12-05` | 31 → 32 | |

**固定**: 照らし合わせが緑であることを確かめた後に、`000015` の up ・down を `internal/migrationpin/applied.sha256` の末尾へ足した。固定後に `go test ./internal/seedgen/ ./internal/infra/migration/` を回し直して緑（§6.4）。レビューの高-1 で down のヘッダを直したときは、規約 (26)-5 の手順で進めた（固定を外す → 出し直し → 照合 → 固定し直す）。

---

## 6. テスト

### 6.1 段 (ii) の基準値（着手時・`2306601`）

```
$ make test-go-debug > base-go.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL" base-go.txt
0
```

### 6.2 段 (ii) の結果（1 回目＝固定前 ・レビュー前）

```
$ make test-go-debug > go-debug.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL" go-debug.txt
0
$ make test-web > web.txt 2>&1; echo "EXIT=$?"
 Test Files  256 passed (256)
      Tests  3388 passed (3388)
EXIT=0
$ (cd web && pnpm typecheck:e2e); echo "EXIT=$?"
EXIT=0
$ make e2e > e2e.txt 2>&1; echo "EXIT=$?"
  471 passed (8.5m)
EXIT=0
$ grep -cE "^\s+✘|^\s+[0-9]+\) " e2e.txt
0
```

`m12-05` の 2 本（ロースター 32 体を含む）は 12 ・13 番目に緑で走っている（出力は全量をファイルに落とした）。

### 6.3 破壊確認

`000015.down.sql` から `DELETE FROM move_derivations` の文を一時的に除いて回した。

```
--- FAIL: TestRun_M4308_OnlyAddsArjunAndDownRestores (0.44s)
    migrate_m4308_test.go:232: move_derivations の down 後と v14 の実状態 が 13 件食い違う:
```

戻した後、`TestM4308_MigrationIsGenerated` が byte 一致で緑になることを確かめた（ファイルが生成器の出力に戻っている）。

### 6.4 固定後の再実行

固定（`applied.sha256` に 000015 を足した）の後、生成物テストとグラウンドトゥルースが「在ることだけを確かめる」側へ移っても緑であることを確かめた。

```
$ go test -count=1 ./internal/seedgen/ ./internal/infra/migration/ ./internal/migrationpin/ ./cmd/seedgen/ > go-pinned.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL" go-pinned.txt
0
$ (cd migrations && sha256sum -c ../internal/migrationpin/applied.sha256 | grep -c OK)
30
```

### 6.5 常設の検査

リリース系の 5 本（`check-release-archive` ・`check-release-extraneous` ・`check-release-version` ・`check-manual-images` ・`check-dist-readme`）を除いた全数。報告を書き終えた後に回した結果は §11 に貼る。

### 6.6 golden

```
$ git diff --stat 2306601 -- internal/seedgen/testdata
（出力なし＝差 0）
```

- `internal/seedgen/testdata/` の凍結 golden 17 stem は、固定のキャラの並びを読む。どれも arjun を含まない。
- CSV を読む全キャラのテスト（キャラ数 ・実測定数 ・被りの表）は先行作業（`21f4890`）で更新済み。
- 本サブの CSV の変更（`chain_cancel_total`）は seedgen が SQL へ出さない列である。⇒ golden は 1 つも動かない。
- 被りの表 `internal/aliascollision/table_gen.go` も差 0（`TestM4305_CollisionTableIsGenerated` 緑）。
- 本サブで生成物が変わったのは、新しい `000015` だけである。

---

## 7. データ来歴（SUPP-001 §5.5.9）

- **引き金**: (a) の「キャラが追加された」。CSV が 1 本、`migrations/` の seed が 1 対増えた。
- **母集団**: 公開されるものの差分は `character_data/arjun.csv`（既存。本サブは 3 セル）・`migrations/000015_data_seed_arjun.{up,down}.sql`（新規）・`internal/seedgen/generate_m4308*.go` ・テスト。いずれも `check-public-snapshot.sh` の ALLOW に当たり、違反なし。
- **階層 1（グロブ）**:
  - `migrations/*_data_*.sql` ＝ 層 B（CC-BY-SA-4.0）。`check-migration-license.sh --list` で 000015 の up ・down が「B ・新規 ・CC-BY-SA-4.0」。
  - `character_data/**` ＝ 層 B。
  - `internal/seedgen/*.go` ＝ 層 A（本体のコード）。
- **階層 2（ファイル）**: 000015 は手入力 seed とカプコン由来の事実が混ざる型で、既存の `000003`〜`000008` と同種。
- **階層 3（列）**:
  - CSV のフレーム ・ダメージ ・名前は「カプコン由来の事実を開発者が手入力したもの」。
  - `command` は「情報内容は公式由来、表記は本アプリのトークン語彙」（(d)-2）。
  - `notes_tool` は開発者の記述。
  - 移動系の total ・連キャン ・安全飛びは開発者の実測。
  - custom_states の状態名は開発者の言葉で、英語は製造の推測。
- **階層 1 の件数**: 追跡しているファイル 3983 のうち、公開（ALLOW）が 3966、DENY が 17（`check-public-snapshot.sh --list | wc -l` ／ `git ls-files | wc -l`）。本サブの差分 29 ファイルは、層 B が 3（`000015` の up ・down ・`arjun.csv`）、層 A が 26（コード ・テスト ・`seed-progress.md` ・本書等）。
- **自分の差分の広い網**: `git diff 2306601 | grep '^+'` は 1974 行。公式の値を文書へ写した行は無い。`docs/` に足した数値は、開発者の実測（移動系 ・連キャン ・安全飛び）と件数だけである。
- **判定対象の最終変更日**: `character_data/arjun.csv` は 2026-10-18（本サブの 3 セル）。
- **判定できないもの**: 公式 dist との数値の突き合わせは本サブでは行っていない（precheck の担当が 2026-10-17 に実施済み＝§1）。
- 公式の値は本書へ写していない（(d)-9）。
- 検査日は 2026-10-18。

---

## 8. 開発者の手動確認（§7.1-3）

| 確認 | 状態 |
|---|---|
| アルジュンを選んでコンボを 1 本登録できる | **済**（開発者・2026-10-18） |
| 確定反撃の走査にアルジュンが出る | **済**（開発者・2026-10-18） |

- 開発者の逐語＝「手動確認も問題なし。」
- `seed-progress.md` の `seed_imported` は開発者が更新する列だが、開発者の依頼（逐語＝「seed-progress.md の seed_imported を「済」は代行してもらえますか？」）で製造が代行して「済」にした。
- 「アルジュン投入波の申し送り」の末尾に、実績の行を足した。

---

## 9. 変更統計（`git diff --stat 2306601`）

```
 character_data/arjun.csv                                          |   6 +-
 character_data/seed-progress.md                                   |  13 ++-
 docs/handover/design-reports/20261018-m43-08-design-exceptions.md | 162 ++++++++++++++++++++++++++++++++++
 docs/progress/M43-08-completion-report.md                         | 360 ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
 docs/progress/m43-08-review.md                                    | 192 +++++++++++++++++++++++++++++++++++++++++
 docs/progress/progress-log.md                                     |   6 ++
 internal/aliasindex/m2207_baseline_test.go                        |  10 ++-
 internal/aliasindex/m2207b_third_stage_test.go                    |  10 ++-
 internal/infra/migration/csv_db_sync_test.go                      |  11 +--
 internal/infra/migration/migrate_m1403b_test.go                   |   2 +-
 internal/infra/migration/migrate_m1403f_test.go                   |  11 +--
 internal/infra/migration/migrate_m2006_test.go                    |  15 +++-
 internal/infra/migration/migrate_m3704_test.go                    |   9 +-
 internal/infra/migration/migrate_m4308_test.go                    | 364 +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
 internal/infra/migration/migrate_m4808_test.go                    |   2 +-
 internal/infra/migration/migrate_test.go                          |   9 +-
 internal/migrationpin/applied.sha256                              |   2 +
 internal/repository/movecommand/repository_test.go                |   5 +-
 internal/seedgen/generate_m4308.go                                | 312 ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
 internal/seedgen/generate_m4308_test.go                           | 159 ++++++++++++++++++++++++++++++++++
 internal/service/punishfinder/service_test.go                     |   5 +-
 internal/service/setplay/approach.go                              |   2 +
 migrations/000015_data_seed_arjun.down.sql                        |  88 +++++++++++++++++++
 migrations/000015_data_seed_arjun.up.sql                          | 598 ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
 scripts/public-snapshot-manifest.txt                              |   2 +-
 web/e2e/m12-05-seed-cleanup-and-controller-resolve.spec.ts        |   9 +-
 web/e2e/m30-01-controller-surfacing.spec.ts                       |   2 +-
 web/e2e/m30-04-derived-to-row-end.spec.ts                         |   2 +-
 web/src/features/combo/inputResolution.ts                         |   2 +-
 web/src/features/combo/moveSurfacing.roster.test.ts               |   6 +-
 web/src/features/combo/moveSurfacing.ts                           |   2 +-
 web/src/features/combo/specialFamilyLabel.roster.test.ts          |   2 +-
 32 files changed, 2331 insertions(+), 49 deletions(-)
```

本書の §9 自身の更新はこの統計に含まない（この表を作った後のコミット）。

新規のつもりのファイル 9 本（`generate_m4308.go` ・`generate_m4308_test.go` ・`migrate_m4308_test.go` ・`000015` の up ・down ・本書 ・レビュー報告 ・設計伝達レポート）は、いずれも `+` だけで deletions は 0（E-225）。

---

## 10. レビューと取り込み

- レビュー報告は `docs/progress/m43-08-review.md`（fresh subagent・2026-10-18）。指摘は高 4 ・中 5 ・低 7。
- **「高」の不採用は 0 件。** 高-1 ・高-2 はコードで直した（`c4d8c71`）。高-3（custom_states の推測の文言）・高-4（手動確認）は、採用したうえで開発者の確認待ちとして §12 に残した。**⇒ 2026-10-18 に両方とも開発者の回答で解消した**（§8 ・§12）。
- 中は 5 件すべて採用。低は 6 件を採用、低-3 は一部不採用（M30-03 の実測の記録を残すため）。採否と理由は、レビュー報告末尾の「取り込み結果（自動トリアージ）」にある。
- 再レビューの往復は 0 回。
- 取り込みの後に、段 (ii) を回し直した（§11）。

---

## ■ 併せて更新が要るもの

- **CHANGE 番号**: 起票していない（指示書の CHANGE 欄＝設計卓が受理の手番で起票）。
- **マイグレの連番**: `000015` を消費した。次は `000016`。ボード §2.2 の「次に払い出す番号」は設計卓が直す（本サブは `docs/process/parallel-board.md` を編集しない）。
- **固定の一覧**: `000015` の up ・down を足した。
- **版を上げた文書**: なし。
- **`docs-map.md` ・`code-facts.md`**: 再生成しない（`D-979`。設計卓が行う）。
- **実施の状態**: `progress-log.md` へ索引行を追記済み。`seed-progress.md` に投入の実績を追記済み。設計伝達レポート `docs/handover/design-reports/20261018-m43-08-design-exceptions.md` を作成済み。`000015` を固定済み（§5）。

## 11. Phase D の記録 ・段 (ii)（取り込み後）

### 11.1 段 (ii)（レビュー取り込み `c4d8c71` の後）

```
$ make test-go-debug > go-debug2.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL" go-debug2.txt ; grep -cE "^ok\s" go-debug2.txt
0
71
$ make test-web > web2.txt 2>&1; echo "EXIT=$?"
 Test Files  256 passed (256)
      Tests  3388 passed (3388)
EXIT=0
$ make e2e > e2e2.txt 2>&1; echo "EXIT=$?"
  471 passed (8.4m)
EXIT=0
$ grep -cE "^\s+✘|^\s+[0-9]+\) " e2e2.txt
0
```

基準値（§6.1）と比べた件数: Go は ok 71 ・FAIL 0 で同じ（本サブで足したテストは既存パッケージの中）。Vitest 3388 は Vitest のテストの本数を変えていない（注記だけ）。E2E 471 は spec の本数を変えていない（`m12-05` の期待値だけ）。

### 11.2 常設の検査（リリース系 5 本を除く全数。完了報告 ・索引行を書いた後に回した）

```
check-artifact-integrity EXIT=0
check-stop-discipline EXIT=0
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-instruction-format EXIT=0
check-playbook-index EXIT=0
check-doc-refs EXIT=0
check-code-doc-refs EXIT=0
check-browser-storage-keys EXIT=0
check-third-party-attribution EXIT=0
check-enum-sync EXIT=0
check-import-order EXIT=0
check-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0   結果: 型に無いファイルなし
check-migration-license EXIT=0
check-go-test-count1 EXIT=0
check-public-snapshot EXIT=0
check-followup-backlog EXIT=0
check-change-number-sync EXIT=0
$ bash scripts/check-md-emphasis.sh docs/progress/M43-08-completion-report.md docs/progress/m43-08-review.md docs/handover/design-reports/20261018-m43-08-design-exceptions.md
検出: 0 行   EXIT=0
```

本書を最後に更新した後に、完了報告を入力に取る 3 本（progress-log-index ・completion-report-md-emphasis ・doc-inventory）と、ファイル指定の md-emphasis をもう一度回した。結果は本節の直後のコミットのメッセージに書く。

## 12. 開発者への確認事項（**2026-10-18 にすべて解消**）

- 1. は開発者が推測のまま承認した（逐語＝「custom_states の文言は推測のままでOK。」）。2. は合格（逐語＝「手動確認も問題なし。」）。⇒ 未決は無い。以下は経緯として残す。

1. **custom_states の文言**（レビュー高-3）。開発者の回答が要るのは次の 4 点。
   - `code`：推測 `divine_pillar_is_set`
   - 状態名：推測 `name_ja`「神気の巨巌接地」・`name_en`「Divine Pillar is set」
   - 選択肢の英語：推測「Set (before activation)」／「OD set (before activation)」／「Set」
   - 選択肢の並び：推測は「なし ／ 接地中（発動前）／ OD 接地中（発動前）／ 接地中」
   - 変えるなら、マージ前に `generate_m4308.go` の `arjunCustomStates` を直し、(26)-5 の手順で 000015 を出し直す。
2. **手動確認 2 項目**（§8・レビュー高-4）。
