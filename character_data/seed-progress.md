# seed 投入進捗管理

手入力 seed データ(`character_data/*.csv`)の投入前チェック・配布取込の進捗を管理する。
`precheck_seed_data` コマンドが Phase 0 で対象決定に読み、Phase 3 で `precheck` 列を更新する。

- **precheck** = `precheck_seed_data` コマンドでのチェック・command 補完が完了したか(コマンドが更新)
- **seed_imported** = 配布 seed への取込(投入)が完了したか(**seed 投入工程/開発者が手動更新**。コマンドは読むだけ)

> **未処理キャラの自動対象化**: 引数省略で `precheck_seed_data` を実行すると、`character_data/*.csv` のうち `precheck` が「済」でないもの(この表に未登録の CSV を含む)を自動対象にする。既に `precheck=済` のキャラは、引数でキャラ名を明示しない限り再修正しない。
>
> **既配布の保護**: `seed_imported=済` のキャラを修正対象に含める場合、コマンドは警告して停止する(既配布 CSV の変更は後続 UPDATE マイグレ扱いになるため)。

| character_code | precheck | seed_imported |
|---|---|---|
| terry | 済 | 済 |
| guile | 済 | 済 |
| zangief | 済 | 済 |
| lily | 済 | 済 |
| juri | 済 | 済 |
| mai | 済 | 済 |
| ingrid | 済 | 済 |
| kimberly | 済 | 済 |
| ken | 済 | 済 |
| ryu | 済 | 済 |
| jamie | 済 | 済 |
| luke | 済 | 済 |
| manon | 済 | 済 |
| m_bison | 済 | 済 |
| rashid | 済 | 済 |
| jp | 済 | 済 |
| marisa | 済 | 済 |
| aki | 済 | 済 |
| akuma | 済 | 済 |
| cammy | 済 | 済 |
| chun_li | 済 | 済 |
| e_honda | 済 | 済 |
| ed | 済 | 済 |
| elena | 済 | 済 |
| alex | 済 | 済 |
| dee_jay | 済 | 済 |
| sagat | 済 | 済 |
| yasmine | 済 | 済 |
| blanka | 済 | 済 |
| c_viper | 済 | 済 |
| dhalsim | 済 | 済 |
| arjun | 済 | 済 |

> **★arjun は `M43-08`(`000015`・2026-10-18)で投入した**。`seed_imported` は 2026-10-18 に**開発者の依頼で製造が代行して「済」にした**(逐語＝「seed-progress.md の seed_imported を「済」は代行してもらえますか？」)。実績は本書末尾の **§アルジュン投入波(M43-08)の申し送り** の「投入の実績」小節。(2026-10-17 の時点では CSV だけが先にリポジトリへ入っていた)

---

## seed 波ごとに再適用する規則（★M20-02 で新設・2026-08-13）

**新キャラの CSV を投入する seed 波では、`moves` / `move_commands` の seed を作るだけでは足りない。**
**表記プリセット（`numeric` / `srk`）のエイリアスを生成する規則を再適用し、新しい連番のマイグレを起こすこと。**

> **★これを落とすと、新キャラだけエイリアスが空のまま取り残される。**
> `DES-004` §5.3 のフォールバックで `official_ja_move`（日本語の技名）が出るため**画面は壊れず、テストも緑のまま**であり、**人が見る以外に見つける経路が無い**。
> M19 で機械 backfill が第三波 seed より前にあったため 625 行が既定値のまま取り残された前例がある（**D-181**）。

### キャラを足すときのチェックリスト（2026-10-17・旧「手順」を書き直した）

**キャラを 1 人足すときに、何をしないといけないかの一覧である**（開発者の要望 2026-10-17）。**落としてもエラーにならない項目が多い**ので、上から順に消し込むこと。

> **★番号の読み方**——本節より下の小節（`#1`〜`#11` ほか）は **M33-02 より前の旧系列の番号**（`000025` / `000051` / `000064` / `000072` / `000082`〜`000101` 等）で書かれている。**今の `migrations/` には無い**（M33-02 が旧 111 本を `000003`〜`000008` へ潰した）。小節は「何が起きたか・なぜそうするか」の経緯として読み、**番号は手本として探さないこと**。今の手本は `000003`（characters）／ `000004`（moves・移動系）／ `000006`（move_derivations）／ `000008`（エイリアス）／ `000010`（安全飛び）である。

| # | 何をするか | 生成器か手書きか | マイグレに入るか | 正本（どこを見るか） |
|---|---|---|---|---|
| 1 | **precheck** を済ませる（`/precheck_seed_data <キャラ>`） | コマンド | 入らない | CSV ／ 本書の進捗表 |
| 2 | CSV をコミットし、**CSV を読むテストの期待値**を直す——`internal/seedgen` のキャラ数（`readAllCharacterRows`）・実測定数（`TestM4305_/TestM4808_GenerationMeasurements`）。**既存キャラの値が 1 つでも動いたら止める** | 手書き（テスト） | 入らない | `internal/seedgen/generate_m4808_test.go` ・`generate_m4305_test.go` |
| 3 | **取込の被りの表**を出し直す（`TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/ -run TestM4305_CollisionTableIsGenerated`）。`git diff` で増えた被りを確かめる | 生成器 | 入らない（Go のファイル） | `internal/aliascollision/table_gen.go` |
| 4 | CSV を投入より先に入れるなら、**CSV と DB の照合の未投入リスト**へキャラを足す。**投入したら外す**（DB に行が在るのにリストに残ると赤になる） | 手書き（テスト） | 入らない | `internal/infra/migration/csv_db_sync_test.go` の `notYetSeededCharacters` |
| 5 | **`characters` 行**（表示名はインゲームの表記＝`check-criteria.md` §7）。**★`moves` より前に置く**（後だと以降が 0 行投入のまま成功する） | 手書き | **入る** | `000003` の形 |
| 6 | `moves` ／ `is_derived` ／ `move_commands` | 生成器（`-mode moves` ／ `derived-backfill` ／ `move-commands`） | **入る** | CSV |
| 7 | **移動 system move 9 code**（`dash_forward` ・`dash_back` ・`jump_neutral` ・`jump_forward` ・`jump_back` ・`micro_forward` ・`micro_back` ・`forward` ・`back`）＋ **`drive_reversal`** と、それぞれの `official_ja_move` alias。**★CSV に無い**（CSV は攻撃技と `drive_parry` だけを持つ） | 手書き | **入る** | `000004` の形。移動 5 code の `total` は**開発者の実測** |
| 8 | `is_projectile` | 手書き | **入る** | CSV の同名列 |
| 9 | `startup_basis` ／ `fastest_unreachable` ／ `first_hit_startup`（seedgen は SQL へ出さない） | 手書き | **入る** | CSV（両列が埋まっていれば CSV が一次源＝`#6` 小節） |
| 10 | **`chain_cancel_total`**。**CSV にも同じ値を書く**（CSV は運搬役＝`#11` 小節。書かないと #4 の照合が赤） | 手書き | **入る** | `character_data/chain-cancel-measurements.md`。**測り方は `docs/seed-data/M19-OPS-01-chain-measurement-manual.md`**——**3 技のキャラはクロス 6 方向＋自己ペア 3 本を最初から取る** |
| 11 | 連打版の行（見つかった波だけ） | 手書き | **入る** | `chain-cancel-measurements.md`（CSV には足さない＝`#5` の派生 小節） |
| 12 | **`custom_states` の `states`**。**「不要」も受領する** | 手書き | **入る** | 開発者の定義。キーの形は `000003` の既存キャラに合わせる |
| 13 | **`custom_states.safe_jump`** | 手書き | **入る** | `000010` の形（`json_set`）。値は `jump_forward.total` から作る（真 ／ −1 ／ −2） |
| 14 | **`move_derivations`**（親子関係）。全 code の実在照合・自己参照の排除・候補数の増減の実測 | 手書き（候補は機械で作れる） | **入る** | 開発者の裁定（`#9` 小節） |
| 15 | **表記プリセットのエイリアス**（numeric ・srk の両方。`-movement-chars` は増えたキャラだけ。`-alias-report` を必ず読む） | 生成器（`-mode aliases`） | **入る** | CSV ＋ `internal/seedgen/generate_m2002.go` |
| 16 | **入力なし派生の固定表**へ、投入する技を足す（「`command` 空欄 ∧ `is_derived=true`」を数え、開発者が判定する）。`TestM2006_TargetSetIsEighteen` の件数も動かす | 手書き（Go の表） | 表は入らない（出力が #15 に入る） | `generate_m2002.go` の `noInputDerivedTargets` |
| 17 | **`p34Targets`** へ #16 の技を足す。**★DB を見るテストなので、投入と同じ手番で足す** | 手書き（テスト） | 入らない | `internal/infra/migration/migrate_m2006_test.go` |
| 18 | **空中技の分類**（`go test ./internal/seedgen/ -run TestM4305_AerialCandidatesAreClassified`）。赤なら `aerialTargets` か `aerialExcluded` へ足す（開発者に確かめる） | 手書き（Go の表） | 表は入らない（出力が #15 に入る） | `internal/seedgen/generate_m4305.go` |
| 19 | **別名の被り**を確かめる（`-alias-report` の `collision` と #3 の差分）。地上×空中型か、データ側の判断が要るものかを分ける | 確認 | — | `-alias-report` ／ `table_gen.go` |
| 20 | **セットプレイ用の、前進を含むパーツの辞書**（キャラ固有の接近技）へ足す。**★Go の表でマイグレには入らないが、`TestCanary_ApproachMovesExistInSeed` が DB を見るので、投入と同じ手番で足す**。どの技を入れるかは開発者が技名で渡す（強度の範囲も確かめる） | 手書き（Go の表） | 入らない | `internal/service/setplay/approach.go` の `characterApproachMoves` |
| 21 | **投入で動くテストの期待値**を直す（キャラ数・alias 数・SA ／ CA 数・照合した行数 等） | 手書き（テスト） | 入らない | 波ごとに実測する（アルジュンの分は §アルジュン投入波の申し送り） |
| 22 | **是正マイグレ**が自分の波の行に当たるかを 1 本ずつ見る（`grep -l "UPDATE preset_aliases\|UPDATE moves" migrations/*.up.sql`） | 確認 | — | `migrations/`（★今の系列で拾うのは `000004`（rush 版の `original_move_id`）・`000008`（コメント）・`000011` ・`000013` ・`000014`。**是正の 3 本（`000011` ・`000013` ・`000014`）はどれもキャラを名指しで絞っており、新しいキャラには当たらない**＝2026-10-17 実測。**★`M43-08` 以降は `000015`（arjun の投入）も拾うが、arjun を名指しで絞っており新しいキャラには当たらない**） |
| 23 | 自分のマイグレを**固定の一覧**へ足す（完了報告の前） | 手書き | — | `internal/migrationpin/applied.sha256`（上の §固定の一覧） |
| 24 | **データの来歴**を判定する（キャラ追加は引き金の 1 つ。ゲームデータの seed は名前に `_data_` が要る） | 確認 | — | **SUPP-001 §5.5.9** ／ `scripts/check-migration-license.sh` |
| 25 | **リリースノート**の変更点にキャラ追加を書く | 開発者が原稿を書く | 入らない | `docs/release-notes/<タグ>.md`（`scripts/generate-release-notes.sh --changes`。置き場は 2026-10-17 時点で未作成） |
| 26 | 本書の進捗表の **`seed_imported`** を済にする | 開発者 | — | 本書 |

**生成器が出す分のコマンド**（#6 ・#15。★stem には `_data_` を入れる＝`scripts/check-migration-license.sh`。旧版の例 `<連番>_seed_moves_<波>` は今の規約では赤になる）:

```bash
# 1) moves / is_derived / move_commands
go run ./cmd/seedgen -chars <新キャラ> -out <連番>_data_seed_moves_<波> -note "..."
go run ./cmd/seedgen -mode derived-backfill -chars <新キャラ> -out <連番>_data_backfill_moves_is_derived_<波> -note "..."
go run ./cmd/seedgen -mode move-commands    -chars <新キャラ> -out <連番>_data_seed_move_commands_<波>   -note "..."

# 2) ★表記プリセットのエイリアス（2 プリセット分を必ず両方走らせる）
#    ★-movement-chars には「その波で増えたキャラ」を渡す（省略すると -chars と同じ）。
go run ./cmd/seedgen -mode aliases -preset numeric -chars <新キャラ> -movement-chars <新キャラ> \
  -out <連番>_data_seed_aliases_numeric_<波> -note "..." -alias-report tmp/aliases-numeric.md
go run ./cmd/seedgen -mode aliases -preset srk     -chars <新キャラ> -movement-chars <新キャラ> \
  -out <連番>_data_seed_aliases_srk_<波>     -note "..." -alias-report tmp/aliases-srk.md
```

- **規則の実体**は `internal/seedgen/generate_m2002.go`。マイグレはその出力であり**手編集しない**（golden テストが drift を検出する）。
- **★移動系 9 code も波ごとに再適用が要る。** `000072` / `000073` は**適用時点の 19 キャラを明示列挙して**投入しており、新キャラには当たらない。**当初は `characters` を CROSS JOIN する形にしていたが、その場合 down 側を同じ形で絞れず、次の波の down が前の波の投入分まで消すため是正した**（M20-02 レビュー H-2）。⇒ **層 A / 層 B / rush 版と移動系のすべてが波ごとの再適用対象である。**
- **再適用は冪等である**——`NOT EXISTS` ガードで既存行を skip する（upsert ではない＝既存の表記を書き換えない）。
- **`-alias-report` を必ず出して確認すること。** 投入しない行（衝突・元技を解決できない rush・`command` を持たない派生）が全件列挙される。**衝突が出た行は投入されない**ので、放置すると当該技だけ日本語技名のままになる。
- **★`-movement-chars` は「その波で増えたキャラ」を渡すこと**（省略すると `-chars` と同じになる）。移動系の up と down はこの集合で絞られる。**前の波のキャラを混ぜてはならない**——down が前の波の投入分まで消す（生成器テスト `TestAliases_MovementDownIsScopedToItsOwnChars` が守っている）。
- **★`-alias-report` に出ない衝突が 1 種類ある。** 生成器は CSV しか見ないため、**`numeric` / `srk` の表記が同じキャラの別 move の `official_ja_move` 表記と一致する**ケースは検出できない（現状 0 件）。この型はマイグレ適用後に `migrate_m2002_test.go` の「同一キャラ内で 2 技が同表記」検査が拾う。**⇒ レポートが緑でも `go test ./internal/infra/migration/` まで回して確認すること。**

#### ★★表記の規則と、差分マイグレ ・被りの表の再生成（2026-09-30・M43-05 で追記。M48-08 の仕組みを含む）

**今の表記の規則**（`internal/seedgen` の `FormatCurrent`）:
- 派生技も表記の対象。被ったら優先の 1 つだけ残す（派生でない技 → 派生技 → CSV の行順）。ここまでが `M48-08`。
- ターゲットコンボは段を `~` でつなぎ、末尾に `(TC)` を付ける（numeric `5MP~5HP(TC)` ／ srk `st.MP~st.HP (TC)`）。ここからが `M43-05`。
- 空中から出す技には `j.` を付ける（垂直ジャンプ `nj.` ／ ハイジャンプ `hj.`）。

**⇒ 上の手順 2) の `-mode aliases` は、新しいキャラの行を今の規則で出す。** 規則に関して足す手順は無い。

**★新しいキャラの波で必ず確かめること**

1. **空中の技の分類**
   - 必殺技 ・SA ・ターゲットコンボの空中版は、CSV の `is_aerial` が `false` である。そのため、生成器が持つ固定表（`generate_m4305.go` の `aerialTargets` ／ `aerialExcluded`）で見分けている。
   - 次のテストが赤なら、新しいキャラの空中技の候補が未分類である。**`aerialTargets`（`j.` を付ける）か `aerialExcluded`（付けない。理由を書く）へ足す。どちらにするかはゲームの知識で決まるため、開発者に確かめること**（`M43-05` Plan §0）。
     ```bash
     go test ./internal/seedgen/ -run TestM4305_AerialCandidatesAreClassified
     ```
   - `move_derivations` を足したら、次も回す。親がジャンプの技を DB 側から突き合わせるテストである。
     ```bash
     go test ./internal/infra/migration/ -run TestRun_M4305_JumpChildrenAreClassified
     ```
2. **取込の被りの表**（`internal/aliascollision/table_gen.go`）
   - 被りの表は、全キャラを今の規則で生成した結果から作る。CSV を足したり直したりしたら、次で出し直し、`git diff` で増えた ・消えた被りを確かめる。
     ```bash
     TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/ -run TestM4305_CollisionTableIsGenerated
     ```
   - **★`-run` を絞ること。** 絞らずに回すと、作業中の未固定の差分マイグレまで出し直す（固定済みのマイグレは、`M43-07` 以降は絞らずに回しても書かれない）。

**★★固定の一覧と、出し直してよいマイグレ（2026-10-01・M43-07 で書き直した）**

**判定の基準は「固定の一覧 `internal/migrationpin/applied.sha256` に載っているか」である。** 番号の大小 ・手書きか生成かは問わない。

| 状態 | 意味 | テストの扱い |
|---|---|---|
| **一覧に載っている（固定済み）** | 適用済み（または完了したサブのもの） | 中身は sha256 が守る（`TestAppliedMigrations_SHA256Pinned`）。生成物テスト ・グラウンドトゥルースのテストは「在る」ことだけを確かめ、**今の CSV と照らさない**。`TACPENDIUM_UPDATE_GOLDEN=1` でも `cmd/seedgen` でも**書かれない** |
| **一覧に載っていない（未固定）** | 作っている最中のサブのもの | 今の CSV で作り直して照らし合わせる。**出し直してよいのはこれだけ** |

- `000001`〜`000014` は固定済みである（★2026-12-19 時点では `000001`〜`000020` が固定済み。`000019` ・`000020` は `M43-17` が足した）。**⇒ CSV を足す ・直しても `000012`（`M48-08`）・`000014`（`M43-05`）の生成物テスト（`TestM4808_DeltaMigrationIsGenerated` ・`TestM4305_MigrationIsGenerated`）とグラウンドトゥルース（`migrate_m4808_test.go` ・`migrate_m4305_test.go`）は赤にならない。**
- **★固定済みのマイグレは書き換えない。直すなら新しい連番のマイグレを起こす。** `cmd/seedgen` に固定済みの stem を `-out` で渡すと、書かずにエラーで止まる。
- **★未固定は末尾にまとまっている限り何本でもよい**（1 つのサブで 2 本以上作ってよい）。**固定済みの最大の番号以下に未固定のものが在ると赤**（固定漏れ）。

**手順（マイグレを作るサブ）**

1. **作業中**は一覧に足さない。生成物は未固定なので、出し直してよい（`-run` で自分のテストに絞る）:
   ```bash
   TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/ -run <自分の差分マイグレのテスト名>
   ```
2. **完了報告の前に、自分のマイグレ（up ・down の全部）を一覧へ足す**:
   ```bash
   (cd migrations && sha256sum 000015_xxx.up.sql 000015_xxx.down.sql) >> internal/migrationpin/applied.sha256
   (cd migrations && sha256sum -c ../internal/migrationpin/applied.sha256)   # 人が確かめるとき
   ```
   ⇒ 足した時点で、自分の生成物テスト ・グラウンドトゥルースも「在る」ことだけを確かめる側に移る。**足す前に、照らし合わせが緑であることを確かめておくこと。**
3. **レビューで未マージの自分のマイグレを直すとき**は、一覧の自分の行を外し、出し直し（1.）、照らし合わせが緑になったら、もう一度足す（2.）。**★他のサブのもの ・マージ済みのものの行は外さない。**

**★固定の漏れの隙**——マージから次のサブの完了までの間に固定し忘れたマイグレは、機械では止まらない（次のサブが自分のマイグレを固定した時点で赤になる）。**マイグレを作ったサブのレビューで「自分のマイグレを固定したか」を見る**（`M43-07` 指示書 §9.4-2）。

**★規則そのものを変えるときの型**（`M48-08` ・`M43-05` の先例）
1. 今の規則を `FormatPre<サブ>` として名前を付けて凍結する（`internal/seedgen/format.go`）。
2. `FormatCurrent` を新しい規則にする。
3. 差分マイグレ（組み込みの行の書き換え ・追加 ・削除）を生成器のテストで出す。**生成器は、決めた範囲の外の行が変わるなら止まる。**
4. 被りの表を出し直す。

#### ★★手順に含まれていないもの（2026-09-02・M14-03f で補記）

> **★2026-10-17**: 本小節の内容は上の **§キャラを足すときのチェックリスト** に取り込んだ。本小節の番号（`000082` 等）は旧系列であり、今の `migrations/` には無い。

**★上の bash 5 コマンドは seedgen が出す分だけである。** `M14-RESEARCH-03` §4-6 の実測により、**seed 波 1 回に必要な段は 13 あり、同節はそのうち 5 つしか書いていなかった。** 手順どおりに実行すると残りが落ちる。**★落ちてもエラーにならない。**

| # | 含まれていなかったもの | 誰が投入するか | 第四波での実績 |
|---|---|---|---|
| 1 | **`characters` 行** | 手書き（**★先に入れないと以降が全部サイレント no-op**） | `000082`・12 行 |
| 2 | **移動 system move 9 種 ＋ `official_ja_move` alias** | 手書き（`000025` は遡って埋めない） | `000083`・108 moves |
| 3 | **`moves.is_projectile`** | 手書き（一次源＝CSV の同名列） | `000087`・53 行 |
| 4 | **移動 5 code の `total`** | 手書き（**★開発者の実測値受領が前提**） | 第一段では落とし、**第二段 `000092` で投入**（70 行）。⇒ **全 31 キャラで充足** |
| 5 | **`moves.chain_cancel_total`** | 手書き（一次源＝`chain-cancel-measurements.md`。**★CSV ではない**） | 第一段 `000088`・2 行（`elena`＝資料に既に値があった分）。残り 13 キャラは実測待ちで落とし、**第三段 `000099` で 38 行を投入**（資料が v2.6.1＝93 件/31 キャラへ更新されたため）。⇒ **全 31 キャラ 93 行**。★ロースターは非対称（`e_honda`／`ed` は 2 技のみ・`blanka` は Stand LK・`dhalsim` は特殊技 `agile_kick` を含む）で、**圏外は「まだ測っていない」ではなく「測って圏外と確定した」**。NULL のままが正 |
| 6 | **frame_cost（`startup_basis` / `fastest_unreachable`）** | 手書き | `000089`（**★第四波は CSV を一次源にした。下記**） |
| 7 | **`custom_states`** | 手書き（**★開発者の定義・要否の受領が前提**） | 第一段では落とし、**第二段 `000093` で投入**（4 キャラ / 6 状態）。**★「不要」も受領すること**——9 キャラが不要と確定し、NULL のままが正になった |
| 8 | **`P-34`（層 C-3）の 2 本** | **★下記の条件つき。多くの波では不要** | 第四波では**不要だった** |

##### ★★#9 `move_derivations`（親子関係） — 波ごとに人手裁定が要る（2026-09-04・第四波の実績）

**seedgen は生成しない。** `notes_tool` と `move_code` 接頭辞から**候補表**は機械で作れるが、**確定はできない**:

- 親が**日本語の技名**で書かれている（「Sinister Slideから派生」）。`move_code` への写像は機械では決まらない
- **`move_derivations` は「許可される親をすべて」登録する表**である。「Xから派生」は「X が親の 1 つ」しか示さない

**第四波の実績（候補 277 件）**: **投入 169 件（61%）／ 行を作らない 108 件（39%）**。
**★4 割が「作らない」だった。** 候補に紛れていたのは **ターゲットコンボ ／ 強化版の別技 ／ ホールド版の独立技 ／ 複雑すぎて本アプリでは扱わない技**。**機械提案をそのまま投入してはいけない。**

**★手順**:

1. 候補表を作り、**確信度つきで**開発者へ出す（記入依頼＝`docs/progress/{日付}-{サブ}-manual-input-list.md`）
2. 裁定を受け取ったら、**全 code が CSV に実在することを機械照合する**。`INSERT ... SELECT` は子や親が居なくても **0 行投入で成功する**（サイレント no-op）
3. **★自己参照（child = parent）を必ず弾く。** 親リストに子自身が混ざる書き方が実際にあった（`elena/lynx_whirl_{light,medium,heavy}` の「リンクスワール系」9 code）。入れると導出「`standalone` ∧ 親あり → 単独入力不可」が自分自身で成立し、**単独で出せる技がセットプレイ候補から静かに落ちる**
4. **★候補集合の増減を実データで測る**（**`D-274`**＝「設計文書の読解だけを根拠にしない」）。第四波では単独入力不可が **17 → 86（+69）**。**この増減は既存テストを 1 本も動かさない**（`setplay` / `punishfinder` の件数固定テストは fixture ベース）⇒ **専用の測定テストを新設すること**
5. **down はキャラ単位で消さない。** `(child_move_id, parent_move_id)` のペアで限定する。同じキャラに別マイグレの行があると巻き添えになる（第四波の `dhalsim` は `000098` の 2 行と `000101` の 27 行が同居する）
6. **★既存行数は実測で置く。** マイグレの SQL をパースして見積もると落ちる——`000064` は `pa.code IN ('...')`、**`000067` は `pa.code = '...'` の単数形**で書かれており、同じ正規表現では拾えない（第四波で 74 と見積もって実測 90 だった）

###### ★★#9 の付則 — ジャンプ前提の技をどう扱うか（2026-09-04 裁定）

**「ジャンプしないと出せない技」は 3 種類あり、扱いが違う。**

| | 例 | `jump_*` 親を付けるか |
|---|---|---|
| **①ジャンプ攻撃そのもの** | `jumping_heavy_punch` ／ `neutral_jumping_heavy_kick` | **★付けない**（開発者裁定 2026-09-04・全 31 キャラで現状維持） |
| **②ジャンプ前提の必殺技・特殊技** | 空中竜巻斬空脚 ／ ドリルキック ／ 空中バーニングキック ／ エリアルローリング | **★付ける**（`000101` で 21 子 / 52 行を投入） |
| **③キャラ固有の「ジャンプする技」から出る技** | C.ヴァイパー `high_jumping_*` ← `high_jump` | **その技を親にする**（`jump_*` ではない）。`high_jump` は `category=unique`・command を持つ**入力技**であり、移動 system move とは別物 |

**★①が落ちやすい理由**——**`is_derived=false` なので候補表に載らない。** 候補表は「非 rush の派生技」を母数にするため、①は最初から視界に入らない。
**「候補表に無い＝判断済み」ではない。** 波ごとに、①を明示的に確認すること。

**★裁定は機械で守る。** `internal/infra/migration/migrate_m1403f_test.go` の `TestRun_M1403f_JumpNormalsHaveNoParent` が、①が 0 行であること・②の 52 行が残ること・③の親が `jump_*` でないことを対で固定している。**抽出条件を変える波は、このテストが落ちるかを先に見ること。**

**★付けたときに何が変わるか**（`internal/service/setplay/service.go`）:

| ゲート | 通常ジャンプ攻撃の現状 | `jump_*` 親を付けた場合 |
|---|---|---|
| **target 候補**（`service.go` §target 列挙） | **既に除外済み**。`fastest_unreachable=1` で先に落ちる | 変化なし |
| **filler 候補**（`isSoloUnavailable` ゲート） | 入っている | **落ちる** |
| **合成 filler 単位** | 通常の head 扱い | 「単独入力不可の員」側へ回る |

⇒ **実質の変化は filler の先頭から消えることである。** ①に付けると全 31 キャラ 186 行が一斉に落ちる。

**★ただし「提案から消える」ではない。** `buildFillerUnits`（`service.go:530`）は**連鎖の 2 番目以降にはむしろ単独入力不可の技を *優先して* 使う**（逐語＝「2 番目以降の候補。単独入力不可の員があればそれを使う」）。連打キャンセルで繋ぐ 2 発目は単独入力できなくてよいためである。⇒ **`chain_cancel_total` を持つ技に親を付けると、先頭からは消えるが連鎖の 2 発目では優先される**（2026-09-05 実測＝該当は連打版 4 行だけ）。

##### ★★#11 CSV と DB の同期 — 3 列は CSV が「運搬役」である（2026-09-04 裁定）

**アップデート対応は「CSV を外部ツールで取込 → 修正 → 差分のみマイグレで取込」という運びである。**
⇒ **CSV 側だけが陳腐化していると、DB にしか無い値が差分に現れず静かに落ちる。**

| 列 | 値の正本 | CSV の役割 |
|---|---|---|
| `startup_basis` | CSV（第四波以降）／ 手書きマイグレ（既 seed 分） | 運搬役。**DB と一致させる** |
| `fastest_unreachable` | 同上 | 同上 |
| `chain_cancel_total` | **`character_data/chain-cancel-measurements.md`**（測定と多重検算の記録） | 運搬役。**DB と一致させる** |

**★`chain_cancel_total` を CSV に書くのは `D-94` / `D-99` を覆した裁定である**（2026-09-04）。`000052` のヘッダは「CSV に書くと値が 2 か所に存在してどちらが正か分からなくなる」として転記しないと書いているが、**パイプラインで値が落ちる方が重い**という判断。**2 か所問題は機械検査で解く**（下記）。**適用済みマイグレのヘッダは改変しない**（`D-535`）ので、**ヘッダと現行運用は食い違ったまま残る**。

**★CSV に書けない行が 3 種ある**（同期テストの対象外）:

| 行 | 理由 |
|---|---|
| 連打版（`zangief` 3 ／ `dhalsim` 1） | CSV に足すと生成物が変わって golden が壊れ、値が 2 か所に存在する（`D-94` / `D-99`） |
| 移動 system move（9 code × 全キャラ） | CSV は攻撃技のみを持つ |

**⇒ DB 行数 − CSV 行数 = 移動 ＋ 連打版**で説明がつくこと（2026-09-04 実測＝3026 − 2743 = 283 = 279 ＋ 4）。

**★手順**:

1. **DB を唯一の出所にする。** クリーン DB へ全マイグレを適用して `moves` から dump する。**★SQL のパースで再導出しない**——`000064` は `pa.code IN (...)`、`000067` は `pa.code = '...'` の単数形で、同じ正規表現では拾えない（第四段で実際に 90 行を 74 行と見誤った）
2. **CSV の往復忠実性を先に確認する。** `csv.reader` → `csv.writer(lineterminator='\n')` の往復が byte 一致することを全ファイルで確かめてから書く。**★`marisa.csv` に改行を含む引用フィールドが 1 件あり、行単位の編集では壊れる**
3. **書式の制約**: `startup_basis` は enum 検証あり（`standalone` / `through` / `unknown` 以外は `ReadFile` が失敗）／ `chain_cancel_total` は整数 or 空 ／ `fastest_unreachable` は `true` / `false`
4. **`seedgen -check`（または `go test ./internal/seedgen/`）で golden 0 差分を確認してからコミットする。** 3 列は「読むだけで SQL 非投入」（`csv.go`）なので動かないはずだが、予想である

**★この 3 列は golden が守らない領域である。** SQL に出力されないので、CSV をどう書いても生成物は変わらない。
⇒ **`internal/infra/migration/csv_db_sync_test.go` の `TestCSVAndDBAgreeOnFrameCostColumns` が唯一のガードである。**
**陳腐化したのはテストが無かったからであり、値を揃えるだけでは再発する。**

##### ★★#10 `move_code` の入力ミスを直すとき — 三点更新（2026-09-04・第 2 例）

**CSV（正本）・golden（コミット済みマイグレ）・既存 DB の三点は不可分**（followup `csv-edit-vs-golden-divergence`。手順の正本は `docs/progress/m19-04c-completion-report.md` §12）。

**★「適用済みマイグレは改変しない」との関係は `D-336` が決着させている**——逐語＝「**両者は上下ではなく適用対象が違う。判別の述語＝そのマイグレは生成物か手書きか。**」

| 対象 | 扱い |
|---|---|
| **seedgen の出力**（`-mode moves` / `derived-backfill` / `move-commands` / `aliases`） | **再生成する。** CSV が正本である |
| **手書きマイグレ** | **1 バイトも触らない**（`D-535`）。旧 code を持っていたら、**新規連番の追随マイグレ**で当てる |

**★手順**:

1. **`seedgen -check` で先に測る**（書かずに差分だけ出る）。**どの生成マイグレが動くかを、直す前に知っておく**
2. CSV を直し、動いた生成マイグレだけ再生成して **diff が意図した行だけであること**を目視する
3. 既存 DB 用の改名マイグレを書く。**★`NOT EXISTS` ガードが要る**（m19-04c §12.1＝改名は「新規 DB では 0 行」で済むとは限らず、改名先が既に在る DB では UNIQUE 違反でマイグレ全体が落ちる）
4. **★golden に載らない列を確かめる**（m19-04c §12.2）。`startup_basis` / `is_projectile` / `chain_cancel_total` / `fastest_unreachable` は seedgen が出力しないため、**再生成しても新規 DB では未設定のまま残る**。手書きマイグレが旧 code で当てていたら、**改名「後」の新 code で当て直す追随が要る**
5. **★手書きマイグレの追随対象は「grep ヒット × seedgen が生成していない」の 2 条件**で絞る（m19-04c §12.3）。grep だけだと golden まで拾って過剰になる
6. **★`moves` に `name_ja` 列は無い**（`000001` §moves）。技名の実体は `preset_aliases.alias_text`（`official_ja_move`）である
7. **down は非対称になる**（m19-04c §12.5）。「新しく作った vN」と「HEAD から down した vN」は一致しない。ヘッダに明記する

##### ★★#5 の派生 — 「連打版」が見つかった波では moves 行の新規登録が要る（2026-09-04・第 2 例）

**チェーンの 2 打目以降に別性能の技が出るキャラがいる。** 通常版とはフレームが違うので通常版の行では表現できず、**`moves` へ変種別行を新規登録する**（`rush_variant` と同型）。

| | ザンギエフ（第 1 例・`000051` / `000061`） | ダルシム（第 2 例・`000097` / `000098`） |
|---|---|---|
| 出現条件 | **2 打目以降なら常に** | **直前技が Stand LP または 1LK のときだけ**（直前が屈弱P なら素が出る） |
| 判定の基準 | 位置 | **技の同一性**（同ボタンの Stand LP から出るのでボタンではない） |
| `move_derivations` の親集合 | グループ全行 ⇒ 3 親 × 3 子 = 9 行 | **2 技だけ** ⇒ 2 親 × 1 子 = 2 行 |
| 連打版の行数 | 3 | 1 |

**★手順（両例で共通）**:

1. **CSV には足さない。** 足すと `-mode moves` の生成物が変わって golden が壊れ、かつ同じ値が 2 か所に存在する（ボード **D-94／D-99**）。**値の正本は成果表 md 側**。
2. `moves` へ手書き INSERT（`is_derived = 1`／`startup_basis = 'standalone'`／**実測が無い `damage`・`on_hit`・`on_block` は NULL のまま**）。
3. **`official_ja_move` alias を対で入れる**（`moves` に `name_ja` 列は無く、alias が無いと画面に生 `move_code` が出る）。**`preset_aliases.character_id` も埋める**——`000051` の時点では同列が無く、`000074` で追加された。**`000051` を手本に写すとここだけ落ちる。**
4. `move_derivations` で親参照を入れる（`standalone` ＋ 親あり → 単独入力不可の導出を成立させる）。**★親集合は出現条件そのもの。直積にしてよいのはザンギエフ型だけ。**
5. `chain_cancel_total` は他の行とまとめて 1 本のマイグレへ（値の一次源を 2 か所に散らさない）。**ただし INSERT より後の連番に置くこと**——前だと 0 件更新になり、**それはエラーにならない**。
6. **`preset_aliases` の行数を固定しているテストが動く**（`internal/aliasindex/m2207b_third_stage_test.go`）。alias が 1 行増えるぶんを実査して更新する。

##### ★★#8 の条件 — `-noinput-only` の 2 本が要るのはどの波か（2026-09-02 確定）

**`000076` / `000077`（`M20-06`・`-noinput-only`）は、`000072` / `000073` が `M20-06` より前に生成されたことの追補である。**

**★`M20-06` 以降に起こす波では、層 C-3 は通常の `-mode aliases` の出力に含まれる**（生成器は全層を解決し、`-noinput-only` は**出力を絞るだけ**である＝`generate_m2002.go` の `runAliases`）。**⇒ 別途 `-noinput-only` を走らせる必要は無い。** 走らせても `NOT EXISTS` ガードで 0 行の no-op になるだけである。

**★ただし「固定表に自分の波のキャラが載っているか」は別問題である。** 層 C-3 の対象は `noInputDerivedTargets`（`generate_m2002.go`）という**固定表**であり、新キャラの行は自動では増えない。**⇒ 新しい波では「`command` 空欄 かつ `is_derived=true`」の行を数え、そのうち投入すべきものを開発者に判定してもらってから固定表へ足すこと。** 第四波は 11 件のうち 5 件を足した（開発者判断 2026-09-02）。

##### ★★#6 の値の出所は波によって違う（2026-09-02）

- **既 seed 17 キャラ**は CSV の `startup_basis` / `fastest_unreachable` 列が**ほぼ空**である（新列 3 本は 2026-08-19 以降の precheck バッチで導入されたため）。⇒ `000050` / `000062` の**機械規則**で埋め、残りを人手判断（`000064` / `000067` / `000068`）で埋めた。
- **第四波 14 キャラ**は CSV の両列が**完全に埋まっている**（空欄 0 件）。⇒ **CSV を一次源にした**（開発者裁定 2026-09-02）。
- **⇒ 次の波では、まず CSV の両列が埋まっているかを実測すること。** 埋まっていれば CSV が一次源、埋まっていなければ機械規則 ＋ 人手判断である。

**★★機械規則は `startup_basis` を *誤る* ことがある**（第四波の実測。全 1264 行を突き合わせた）。

| 規則 → CSV | 行数 | 意味 |
|---|---:|---|
| `unknown` → `standalone` / `through` | 131 / 110 | 規則が埋められない行を CSV が埋めている |
| **`standalone` → `through`** | **28** | **★規則が誤る行** |
| `standalone` → `unknown` | 10 | CSV が「自動提案に安全に使えない」と判定した行 |

**28 行の内訳は 3 つに割れる**——**ジャンプから通して測った値 23 行**（`akuma/zanku_hadoken`・`blanka/aerial_rolling_attack`・`cammy/cannon_strike`・`chun_li/aerial_hundred_lightning_kicks`・`dhalsim/yoga_comet` ほか）／**地上必殺技からの派生の通し値 4 行**（`ed/psycho_shoot`）／**根拠を確かめられなかった 1 行**（`chun_li/wall_jump`）。

**★`is_aerial` では説明できない**——26 行は `is_aerial=false` であり、true は 2 行だけである。**「空中技だから」で括らないこと。** いずれも `is_derived=0` のため規則は `standalone` と判定するが、実際は通し値である。**★誤ってもエラーにならない**——`M19-05` の費用規則が静かに誤った分類で回るだけである。

**⇒ CSV が埋まっている波で機械規則を使ってはならない。** 「規則の上位集合だから安全」ではない。

##### ★★`custom_states` は「要否」も受領項目である（2026-09-02・M14-03f）

**定義を受け取るだけでは足りない。「不要」の確定も受け取ること。**

第四波では 14 キャラ中 **4 キャラが要・9 キャラが不要・1 キャラが既存**（`c_viper`）と確定した。**⇒ NULL のままが正のキャラが 9 件ある。** `DES-003` §3.2 の逐語＝「**『入っていない』は『扱わない』を意味しない**」の裏返しであり、**「持たない」と確定した側と「まだ受領していない」側は、DB 上どちらも NULL で見分けが付かない。** ⇒ 完了報告で名指しして区別を残すこと。

**★`show_delta` を「int 型なら true」で決めないこと。** 正本は `web/src/features/combo/customStates.ts` の逐語＝**「方向可変（増える/減る両方あり）= true。一方向のみ（単調増加/減少）は false / 省略」**。第四波では **消費型ストック（`blanka_chan_bomb`）は `true`、単調増加のレベル（`jamie/drink_level`）は省略**となり、**同じ int 系でも扱いが割れた**。

##### ★★是正マイグレも再適用の対象である（2026-09-02・M14-03f で実際に踏んだ）

**`000062` ヘッダの一般化「1 回きりの backfill マイグレは、その後に INSERT される行を拾えない」は、backfill だけでなく *是正マイグレ* にも当たる。**

**★第四波は実際に踏んだ**——`000083`（移動 9 種の alias）を `000054` から写したところ、**`000080`（`M24-08` / `D-615`）が是正した旧表記「前ダッシュ / 後ろダッシュ」を 12 キャラへ入れ直していた。** `000080` は `000083` より前に走るため、二度と直らない。**★alias 行そのものは在るのでフォールバックも起きず、テストも lint も緑のままである。**

**⇒ 波を起こすときは、`grep -l "UPDATE preset_aliases\|UPDATE moves" migrations/*.up.sql` で是正マイグレを全数出し、1 本ずつ「自分の波の行に当たるか」を判定すること。**（★2026-10-17 注記: 下の `000080` 等は旧系列の番号である。今の系列で同じ grep が拾うものはチェックリスト #22 に書いた） 第四波の実測では、キャラを絞っていない是正は `000080` の 1 本だけだった（`000063` / `000065` / `000066` / `000068` はいずれも既 seed キャラを名指しで絞っている）。

---

#### ★M20-03 以降の変更点（2026-08-13）

- **★衝突の失敗の形が変わった。** `M20-03`（`000075`）が `UNIQUE(preset_id, character_id, alias_text)` と `UNIQUE(preset_id, character_id, alias_text_en) WHERE alias_text_en IS NOT NULL` を張った。**生成器のフィルタを抜けた衝突は、以後「静かな欠落」ではなく マイグレ適用時の UNIQUE 違反で落ちる。** 上の「衝突が出た行は投入されないので、放置すると当該技だけ日本語技名のままになる」は**生成器が検出できた衝突についての記述**であり、検出できなかった衝突（直上の 1 種類）は**適用時に落ちる**。⇒ **新しい波を起こしたら、`-alias-report` だけでなく必ずマイグレを適用してみること。**
- **★`character_id` は生成器が出す。** `000074` が `preset_aliases.character_id` を足した（**nullable**）。生成器 2 本（`internal/seedgen/generate.go` の `official_ja_move` 側と `generate_m2002.go` の表記プリセット側）が出力に含めるため、上記の手順で起こす波は自動的に埋まる。**手書きで `INSERT` する経路を作る場合は `character_id` を必ず入れること**——nullable なので入れなくても通り、**UNIQUE に当たらない行が静かにできる。**
- **★適用済みマイグレを再生成しないこと。** `000026` / `000030` / `000045` / `000055` / `000072` / `000073` は `character_id` を含まない旧形式で生成・適用済みである。`cmd/seedgen` は**出力先 stem からこの 6 件を判別して旧形式で生成する**ため、上記の再生成コマンドと `-check` はそのまま使える（`cmd/seedgen/main.go` の `preM2003Stems`）。**新しい波は新しい連番の stem を使うので、指定なしで自動的に新形式になる。**

### `seed_imported` の是正（2026-08-13・M20-02）

**上表の `seed_imported` が失効していたため、開発者の承認を得て 6 キャラを「未」→「済」へ是正した。**

`jamie` / `luke` / `m_bison` / `rashid` / `jp` / `marisa` は「未」と記録されていたが、**第三波（`000053` / `000055` / `000057`）で配布 seed へ投入済み**である（一時 DB へ全マイグレを適用して実測確認）。

> **★何が困っていたか。** 冒頭の**「既配布の保護」**は `seed_imported=済` のキャラを修正対象に含めたとき**警告して停止**する仕組みだが、**「未」のままだと発動しない**。実際には配布済みなので、CSV を編集すれば追随マイグレが要る——**M20-02 で OD 技 4 件を補記したときに golden が落ちて三点更新が必要になったのが、まさにその事象である**。保護は「編集する前に警告する」ためのものなのに、失効していたため**編集後に golden が赤くなって初めて気づく**状態だった。

**★本表は「seed 投入工程/開発者が手動更新」する列である。** 製造が書き換えたのは今回の是正のみで、通常は触らない。

**★M20-02 で編集した CSV（いずれも `seed_imported=済` のキャラ）**——`guile` / `jp` / `lily` の `command` 補記 5 件（OD 技 4 件＝D-318、`lily/windclad_od_condor_spire` 1 件＝入力漏れ）。**三点更新（CSV 是正 → golden 再生成 → 追随マイグレ `000071`）で処理済み**（`windclad_od_condor_spire` は `is_derived=true` のため生成物が変わらず、CSV 変更のみで閉じた）。

---

## `precheck` 列の「部分」(2026-08-19 新設)

**`precheck` 列に 3 つ目の値「部分」を導入した。** 従来は 済 / 未 の 2 値だったが、**公式 dist 未接続のセッションで CSV 内部の検査だけを済ませた状態**が表現できなかった。

| 値 | 意味 | `precheck_seed_data` の自動対象になるか |
|---|---|---|
| 済 | 公式突合まで含めて完了 | ならない(引数でキャラ名を明示した場合のみ再チェック) |
| **部分** | **CSV 内部の検査は完了。公式突合(command 補完・空中技フレーム補正・入力漏れ・公式値差分)が未実施** | **なる**(未と同じ扱い) |
| 未 | 未着手 | なる |

> **★「部分」を済と読まないこと。** command 補完の本体は未実施であり、**この状態で seed 投入すると `command` 空の技が配布 DB に載る**(＝表記プリセットのエイリアスも生成されない。`command-correction-history.md` 教訓39)。

### aki / akuma / cammy / chun_li / e_honda / ed / elena = 部分(2026-08-19)

`combomgr-importer` が未マウントのセッションで実施したため、**公式突合を要する検査をすべて未実施のまま**、CSV 内部で確信度「高」に達した 21 行だけを適用した。

- **実施した**: フレーム整合 / move_code の重複・異常・**系統一貫性** / 必須欠損 / category / is_aerial・is_derived / SA・CA 接頭辞 / condition 残留 / **新列 3 本の整合** / `notes_tool` 全読による意図的差分の弁別 / **表記プリセットのエイリアス生成 dry-run**
- **未実施**: command 補完(残 110 件)・空中技の発生フレーム補正漏れ・公式にあって手入力に無い技・公式値との数値差
- **適用した 21 行**と**引き継ぎ 10 項目**の詳細は `character_data/command-correction-history.md` §第5バッチ(2026-08-19)

**★未処理として残っている A 級**: `cammy` の `fastest_unreachable` が **51/99 行空欄**(投入すると既定値 `false` で確定)。

> **★上記 7 キャラは 2026-08-20 の第6バッチ(importer 接続下)で「済」へ更新済み。** A 級として残っていた `cammy` の `fastest_unreachable` も解消された。本節は経緯の記録として残す。

### alex / dee_jay / sagat / yasmine = 部分(2026-08-25) → **済(2026-08-25 追補で解消)**

`combomgr-importer` が未マウントのセッションで実施したため(接続手段そのものが無く、`add_repo` 相当のツールも未提供)、**公式突合を要する検査をすべて未実施のまま**、CSV 内部と既配布キャラの先例から確信度「高」に達した **20 行**だけを適用した。

- **実施した**: 表記プリセットのエイリアス生成 dry-run(2 プリセット)/ `move_commands` 索引の 1:N 検出 / `move_code` 規約検査 R1〜R7(全 28 CSV)/ **新列 3 本の整合** / フレーム整合 / 必須欠損 / category / SA・CA 接頭辞 / condition 残留 / **系統内の「接尾辞 → `name_ja`」対応** / TC 累積ダメージ / `notes_tool` 全 62 セル通読 / 非 rush `through` の親候補抽出
- **未実施**: **command 補完の本体(残 33 件)**・空中技の発生フレーム補正漏れ・公式にあって手入力に無い技・公式値との数値差
- **適用した 20 行**(command 補完 4 / `is_derived` 是正 10 / `move_code` 是正 3 / 表記整形 4。うち 1 行は command と `move_code` の両方)と**保留・引き継ぎ**の詳細は `character_data/command-correction-history.md` §第7バッチ(2026-08-25)

**★4 キャラとも `fastest_unreachable` / `startup_basis` は空欄 0 件**(前バッチで A 級だった型は再発していない)。

**★投入波の前提(2026-08-25 に確定)**

- 4 キャラとも `characters` 行がどのマイグレにも存在しない。**`moves` seed より前に入れないと FK で落ちる**(教訓68)
- **`yasmine` のバヤニモードは `custom_states` の定義対象**(開発者判断 2026-08-25)。`lily`/`juri`/`mai`/`kimberly` と同じ状態機構として扱う。**種別・値域・増減の定義と、`moves` seed との前後関係は投入波の設計で決める**

**Phase 4 の回答を受けた追加適用(2026-08-25)**: `alex` ラッシュ版 9 行の `on_hit`/`on_block` 是正 / `yasmine` アロン系 4 行の `move_code` 改名 / `talim_ng_hangin_light` の `damage=0` は据え置き(正典へ記録)。**第7バッチの適用は合計 33 行**。

> **★上記 4 キャラは同日(2026-08-25)の追補で「済」へ更新済み。** `combomgr-importer/dist` を解決できるセッションで**未実施 4 群をすべて処理**し、**command 補完 21 件(確信度「高」)を適用**した。本節は経緯の記録として残す。
>
> - **A-2(空中技の発生フレーム補正漏れ)は接続後も指摘 0 件**。基本ジャンプ通常技が公式と同値なのは**確立した運用**であり(既チェック 24 キャラで 143/144 が同値)、補正が要る空中技には実際に補正が入っていた(教訓84)
> - **公式値との数値差は全件が累積方式で説明された**(`sagat` の damage 一致率が基準値を下回るが、内訳は全件説明済み＝外れ値≠ミス)
> **Phase 4 の回答を受けた追加適用(同日)**: **`sagat` サベージタイガー 4 行の command を「SA の全入力 ＋ 派生ボタン」へ是正**(親行は追加しない＝開発者判断。`6 (SA2)` 等の誤表記が `214214K>6 (SA2)` になり、**`no-command` が 0 になった**) / `yasmine/bayani_*_alon` 4 行を補完 / `yasmine/pangil_sa_likuran_od` の damage を是正 / `yasmine` の `ulan`・`kulog` は **3 行維持**。**追補の適用は合計 30 セル**(`command` 29 ＋ `damage` 1)。
>
> `yasmine` の `ulan`・`kulog` は **3 行維持のまま 6 行へ公式値を投入**(`p` / `k`)。**同一値だが `is_derived=true` の行は衝突判定に載らないことを実測で確認済み**(`collision` は 4 / 0 のまま不変)。
>
> - **⇒ 実質の command 空は 33 件 → 1 件**(`alex/prowler_stance_cancel` のみ。dist に対応行が無く候補を作れないため**埋めない**)
> - **確認のみで是正不要と判定**: `dee_jay/air_slasher_projectile_od`・失敗版 SA2 6 行・`yasmine` の二重状態変種(意図的省略の公算)
> - 詳細は `character_data/command-correction-history.md` **§第7バッチ 追補(2026-08-25)**

---

## アルジュン投入波（M43-08）の申し送り（2026-10-17）

**`M43-08` はここと、上の §キャラを足すときのチェックリストを入口にする。** 番号は上の表の `#`。

### 前提

- `character_data/arjun.csv` は **84 行・precheck 済**で、リポジトリに入っている（投入は未）。記録は `command-correction-history.md` 第9バッチ（教訓 98〜102）と `docs/seed-data/input-notes.md` のアルジュン節。
- **次の空き番号は `000015`**。`000001`〜`000014` はすべて `internal/migrationpin/applied.sha256` で固定済みであり、`cmd/seedgen` は固定済みの stem への出力を拒否する（`cmd/seedgen/main.go`）。ゲームデータの seed は名前に **`_data_`** が要る。
- **済んでいるもの（2026-10-17・マイグレを伴わない分）**: #2 キャラ数 32 と実測定数 ／ #3 被りの表（アルジュンの 2 組だけが増えた）／ #4 未投入リスト `{"arjun"}` ／ #16 固定表に `justice_beyond_{light,medium,heavy,od}` の 4 行（`TestM2006_TargetSetIsEighteen` は 22 件）／ #18 空中技の分類（`TestM4305_AerialCandidatesAreClassified` は緑＝未分類 0）。

### 生成器が出すもの（#6 ・#15）

- `-mode moves` ／ `derived-backfill` ／ `move-commands` ／ `aliases`（numeric ・srk。`-movement-chars arjun`）。層 C-3 は `aliases` の出力に含まれるので `-noinput-only` は要らない。
- `game-version` は arjun の該当列が全行空なので出しても空である。
- **dry-run の実測**（2026-10-17・numeric ／ srk 同値）: 投入 73 行（層 C-3 の 4 行を含む）／ `no-command` 8（command を持たない (弾) 行。日本語技名で表示される）／ `collision` 3 ／ `rush-original-unfilled` 0 ／ SA 注記の欠落 0。

### 手書きが要るもの

| # | 内容 |
|---|---|
| 5 | **`characters` 行**。生成器は無い。スキーマは `000001`。id は明示せず `games.code='sf6'` から引く。表示名はインゲームの表記 |
| 7 | **移動 9 code と `official_ja_move` alias**。移動 5 code の `total`（**開発者の実測**）: `dash_forward` **22** ／ `dash_back` **25** ／ `jump_forward` ・`jump_neutral` ・`jump_back` **43**。`micro_forward` ・`micro_back` ・`forward` ・`back` は既存キャラと同じく値なし |
| 7 | **★`drive_reversal` の 1 行と別名「ドライブリバーサル」**。`000004` では全 31 キャラが持つが **CSV には無く、旧「手順」の表にも載っていなかった**（チェックリスト #7 で是正）。値の形は `000004` の既存行に合わせる |
| 8 | `is_projectile`: CSV で **16 行**が true |
| 9 | `startup_basis` ／ `fastest_unreachable`: CSV で両列とも空欄 0 件 ⇒ **CSV を一次源にする**。`first_hit_startup` は対象行なし（TC はすべて `standalone` ・`is_derived=false`） |
| 10 | **`chain_cancel_total`**（`chain-cancel-measurements.md` v2.7.0。変種の行なし）: `standing_light_punch` **13** ／ `crouching_light_punch` **12** ／ `crouching_light_kick` **14**。**★arjun.csv の同列は今は空**——投入と同じ手番で CSV にも書くこと（書かないと #4 のリストを外したとき照合が赤になる） |
| 12 | **`custom_states` は要る**（2026-10-17 の「不要の見込み」は誤りだった）。状態は次の 3 つ（**表記は開発者の言葉のまま**）: 「神気の巨巌接地中」／「神気の巨巌接地中（発動前）」／「OD神気の巨巌接地中（発動前）」。**キーの形は `000003` の既存キャラに合わせる**（`code` ・`name_ja` ・`name_en` ・`subject` ・`scope` ・`type` ・`value_definition`）。**3 つを別々の状態にするか、ダルシム `yoga_arch_is_set` のように 1 つの状態の選択肢にするか、`type` と英名は未決**——開発者に確かめる |
| 13 | `custom_states.safe_jump` = `{"true":43,"f5":42,"f6":41}`（`000010` と同じ `json_set` の形。#12 の `states` と同じ列に同居する） |
| 14 | `move_derivations`（下の表。すべて `notes_tool` と公式の条件が一致し、確信度は高） |

| 子 | 親 |
|---|---|
| `justice_beyond_{light,medium,heavy,od}` | `cruel_shoulder_{light,medium,heavy,od}`（同じ強度どうし） |
| `breathing_shockwave_{light,medium,heavy}` | `breathing_ring` |
| `breathing_shockwave_od` | `breathing_ring_od` |
| `moral_breakdown` | `indomitable_defense` |
| `follow_up` | `arm_of_justice_{light,medium,heavy}`（開発者「弱中強から派生」） |
| `follow_up_od` | `arm_of_justice_od` |

- `move_derivations` を足したら、候補数の増減を測る専用のテストを新設する（`#9` 小節の手順 4）。

### 投入と同じ手番で足す Go の表（DB を見るテストがあるため、今は足していない）

- **#17 `p34Targets`**（`migrate_m2006_test.go`）に `arjun/justice_beyond_{light,medium,heavy,od}` の 4 行（`alias_text` は CSV の `name_ja`、`alias_text_en` は `humanizeMoveCode` の形）。件数の注記 13 も動く。
- **#20 セットプレイの接近技の辞書**（`approach.go` の `characterApproachMoves`）。開発者の一覧（2026-10-17・口頭）＝「しゃがみ強K ／ 全強度 大義の巨腕 ／ 仁義の一刀 ／ 全強度 厳酷な岩肩とその派生の過剰な正義」:
  `"arjun": {"crouching_heavy_kick", "blade_of_duty", "arm_of_justice_light", "arm_of_justice_medium", "arm_of_justice_heavy", "arm_of_justice_od", "cruel_shoulder_light", "cruel_shoulder_medium", "cruel_shoulder_heavy", "cruel_shoulder_od", "justice_beyond_light", "justice_beyond_medium", "justice_beyond_heavy", "justice_beyond_od"}`（14 code。**追撃 `follow_up` ・`follow_up_od` は入れない**＝開発者の選択）
- **#4 `notYetSeededCharacters`**（`csv_db_sync_test.go`）を空にする（`TODO(M43-08)` の注記どおり）。

### 投入で値が動くテスト（#21・2026-10-17 の調査。数値は投入後に実測で置く）

| テスト | 今の期待値 | 投入後の見込み |
|---|---|---|
| `csv_db_sync_test.go` の `checked` | 2743 | 2827（2743 ＋ 84） |
| `migrate_test.go:470` | characters 31 | 32 |
| `migrate_test.go:526-529` | alias 数 numeric ・srk とも 2708 | 増える |
| `aliasindex/m2207b_third_stage_test.go:202` | 8473 | 増える |
| 同 `:318-319` | SA 138 ／ CA 32 | SA 141 ／ CA 33 |
| `aliasindex/m2207_baseline_test.go:102-105, 314` | （固定値） | 動く |
| `repository/movecommand/repository_test.go:117` | 31 | 32 |
| `service/punishfinder/service_test.go:396-398` | （固定値） | 動く |
| `migrate_m1403f_test.go:122,125` | — | `chain_cancel_total` を入れたときだけ動く |

### 別名の被り（#19・dry-run の実測）

- データ側の被りが 2 組 3 行ある（地上×空中型ではない）: `breathing_shockwave_heavy` × `blade_of_duty`（`6HP`。残るのは `blade_of_duty`）／ `breathing_shockwave_od` × `follow_up` × `follow_up_od`（`6P`。残るのは `follow_up`）。
- 開発者の裁定は「派生の command は既存ルールどおり派生部分だけ」（教訓 98）。ed の `psycho_shoot_heavy` × `cobra_punch` が同じ型のまま配布済みである（教訓 99）。⇒ CSV の書式ではなく、生成器の側（親を前置する等）で解く設計判断として残っている。

### 是正マイグレ（#22）

- 今の系列の是正 3 本（`000011` ・`000013` ・`000014`）はどれもキャラを名指しで絞っており、アルジュンには当たらない（2026-10-17 実測）。

### 投入の実績（M43-08・2026-10-18）

- **`000015_data_seed_arjun`** の 1 本で入れた（`internal/seedgen/generate_m4308.go` ＋ `generate_m4308_test.go` が生成。`000014` と同じ「生成器の出力 ＋ 手書きの表」を 1 本へ束ねる型）。固定の一覧へ載せ済み。
- 入れた行: characters 1 ／ moves 94（CSV 84 ＋ system move 10）／ preset_aliases 258（official_ja_move 94 ＋ numeric 82 ＋ srk 82）／ move_commands 51 ／ move_derivations 13 組（子 11 技）。
- `custom_states` は 1 状態＋選択肢（`divine_pillar_is_set`。code ・英名は製造の推測）と `safe_jump` を characters 行に同居させた。
- `arjun.csv` の `chain_cancel_total` に 13 ／ 12 ／ 14 を書いた（#10）。
- 表記が付かない行は 11（no-command 8 ・collision 3）。生成器のまま入れた（開発者の Plan の回答）。
- **`seed_imported` は 2026-10-18 に開発者の依頼で製造が代行して「済」にした**(手動確認 2 項目は開発者が合格と確認済み)。報告は `docs/progress/M43-08-completion-report.md`。

## 12/17 調整波（M43-17）の申し送り（2026-12-19）

ゲーム側の 2026-12-17 の調整を、既存 21 キャラの CSV と 2 本のマイグレ（`000019` ・`000020`）へ入れた波である（キャラは増えていない）。報告は `docs/progress/M43-17-completion-report.md`。

- **マイグレ**: 2 本（`internal/seedgen/generate_m4317.go` ＋ `generate_m4317_test.go` が生成）。固定の一覧へ載せ済み。
  - `000019_data_sf6_1217_balance`（層 B）＝moves の値 ・足した行 ・印。
  - `000020_games_version_20261217`（層 A）＝`games.current_data_version` の引き上げだけ。
  - **★分けた理由**＝`games` は層 A の表であり、`_data_` を持つファイルから書くと `scripts/check-migration-license.sh` の規則 (4a) が赤になる。`cmd/seedgen -mode game-version` は印と版の引き上げを 1 本に出すので、**次の調整波も同じく版の引き上げを層 A の 1 本へ分ける**（`M4317StripGamesBump` の型）。**★stem に `current_data_version` と書くと `_data_` を含んでしまう**（`000020` の名前を `games_version` にした理由）。
- **値の変更**: 64 行・98 値。UPDATE は「旧の値のままの行だけ」に当てる（利用者が直した値は上書きしない）。down は「新しい値のままの行だけ」を旧へ戻す。
- **新しい行**: 8 行（ed の `psycho_flicker_max_holding_*` 3 段とその rush 版 ／ yasmine の `linya_ng_liwanag_holding` とその rush 版）。`command` は空、`is_derived=true`（akuma の最大溜めと同じ型）。
- **印**: 値が変わった 64 行と新しい 8 行の `last_changed_game_version` が `2026.12.17.01`。`games.current_data_version` も `2026.12.17.01`（`000020`）。**★印は値の変わった行だけに付ける**（`TestM4317_CSVHoldsNewValuesAndMarks` が集合の一致で見る）。
- **total の式の例外**: arjun の `breathing_ring` 系 4 行は `startup+active−1+recovery=total` を満たさない（D-1438 #3）。`internal/seedgen/generate.go` の `totalFormulaExceptions` に理由付きで載せた。**★例外を足すときは理由を書くこと**（空の理由で足さない）。
- **chain_cancel_total**: ken の `crouching_light_kick` を 13 → 12（`chain-cancel-measurements.md` の「再実測ログ」の節）。
- **★凍結した生成物テストとの付き合い方**: 古いマイグレを今の CSV から出し直すテスト（`000026` ほか旧系列の凍結物）は、`generate_m4317_csv_test.go` の `readCSVBeforeM4317` で「12/17 の前の CSV」へ読み戻してから比べる（新しい行を落とし、値を戻し、印を消す）。**⇒ 次の調整波も同じ型で `readCSVBefore<サブ>` を 1 段重ねる。**
- **動いた件数**: `csv_db_sync_test.go` の `checked` 3486 → 3494 ／ `aliasindex/m2207b_third_stage_test.go` の行数 10572 → 10580 ／ web の `moveSurfacing.roster.test.ts`（総数 3486 → 3494 ・special 1060 → 1064 ・判定の付く special 964 → 968 ・混在ファミリー 7 → 9＝`ed/psycho_flicker` ・`yasmine/linya_ng_liwanag`）／ `specialFamilyLabel.roster.test.ts`（139 → 142 ・161 → 165）。
