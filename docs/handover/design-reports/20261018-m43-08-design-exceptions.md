# 設計伝達レポート（例外レポート） — `M43-08`（SF6 の 10/13 の更新への追従——新キャラ アルジュンの投入）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-18。`/ipf M43-08` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M43-08-sf6-1013-arjun.md` v1.5.0 |
| 実装コミット | ブランチ `claude/determined-lovelace-q809kh` ／ 着手基点 `2306601`。`8ac2eff` 生成器 ・000015 ・契約テスト ／ `2eefdc5` 期待値と Go の表の追随 ／ `bf18dad` 固定 ・完了報告の草稿 ／ `6e0d9af` E2E の記録 ／ `c4d8c71` レビュー取り込み ／ 以降は文書（Phase D）。push 済み |
| 関連 | 完了報告 `docs/progress/M43-08-completion-report.md` ／ レビュー `docs/progress/m43-08-review.md` |
| レビュー集計 | 高 4 / 中 5 / 低 7 ＝ 全 16 件。採用 15 ・一部不採用 1（低-3 の 1 か所）。「高」の不採用 0 件（高-3 ・高-4 は採用したうえで開発者の確認待ち）。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE 自採番 0 ／ **マイグレ 1 本＝`000015_data_seed_arjun`**（着手時に `migrations/` の最後〔000014〕を実査して払い出した。固定の一覧へ載せ済み）／ 新規依存 0 件 ／ スキーマ ・生成器の規則 ・`docs/design/` ・`followup-backlog.md` の差分 0 |
| Plan の承認 | 2026-10-18。§9.4-1＝「既存の記録を引く (推奨)」／ §9.4-2＝「生成器のまま (推奨)」／ custom_states＝「1 状態＋選択肢 (推奨)」／ 固定の手番＝「本サブで足す (推奨)」 |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- 最重要は §2-1（指示書 §2.1 と規約 (26)-4 の食い違い）。
- **★2026-10-18 追記**: §3-2-1（custom_states の推測の文言）と §4-1（手動確認）は、開発者の回答で解消した。前者は推測のまま承認、後者は 2 項目とも合格である。`seed_imported` は開発者の依頼で製造が「済」にした。
- §2 は 1 件。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 入れた行の数（v14 → v15 の実測。`TestRun_M4308_OnlyAddsArjunAndDownRestores` が固定）

| テーブル | 行 | 内訳 |
|---|---:|---|
| characters | 1 | `name_ja='アルジュン'` ・`name_en='Arjun'` |
| moves | 94 | CSV 84 ＋ system move 10（移動 9 ＋ `drive_reversal`） |
| preset_aliases | 258 | official_ja_move 94 ＋ numeric 82 ＋ srk 82（CSV 73 ＋ 移動系 9） |
| move_commands | 51 | |
| move_derivations | 13 組（子 11 技） | |

- 既存の行は 1 行も変わらない。v14 の全表の全行が v15 にそのまま在る。
- down は v14 の実状態へ全表 ・全行で戻る。戻さないのは sqlite_sequence と、利用者が up の後に作った行（下の §1-3）。

### §1-2 1 本のマイグレの作り方（`000014` の型の 2 例目）

- `internal/seedgen/generate_m4308.go` に、手書きの分の表と emitter を置いた。
  - 対象: characters 行、system move 10 行とその official_ja_move の別名、seedgen が SQL へ出さない 5 列（is_projectile ・startup_basis ・fastest_unreachable ・chain_cancel_total ・first_hit_startup）、派生の組。
  - 5 列の値は CSV から読む。
- 生成器テスト `renderM4308Migration`（`generate_m4308_test.go`）が、既存の生成器の出力と手書きの分を 1 本へ束ねる。
  - 生成器の出力: `GenerateWithHeader` ・`GenerateDerivedBackfill` ・`GenerateMoveCommands` ・`GenerateAliases`（numeric ・srk）
  - up の順: characters → moves → system move → is_derived → 5 列 → move_commands → numeric → srk → 派生
  - down は逆順
- **⇒ `character_data/seed-progress.md` の「生成器が出す分のコマンド」（CLI で 5 本に分けて出す手順）とは別の形である。** 今後の新キャラの波もこの型で 1 本にするなら、`SUPP-001` §5.5.8 か seed-progress.md の手順にその形を明文化してほしい。チェックリストの各項目と emitter の対応は完了報告 §3。

### §1-3 down の扱い（000015 の down のヘッダ）

- マイグレは FK=OFF の接続で走る。⇒ down は利用者の行（アルジュンで作ったコンボ ・セットプレイ ・メインキャラの設定等）で止まらず、それらの行の `character_id` ／ `move_id` は宙吊りになる（利用者の行は消さない）。
- カスタムプリセットの別名だけは、アルジュンの技を指す行を消す。既存の生成器の down（`buildCharDown`）と同じである。
- レビュー高-1 で、初版の「FK で止まる」を事実へ直した。
- ⇒ 新キャラの seed の down が利用者の行を宙吊りにすることは、既存の生成器でも同じであり、設計書に記述が無い。`SUPP-001` §5.5.2 か playbook §4.17 の「戻さないもの」に一般形として書くか、判断してほしい（§3 の設計判断の申し送りを参照）。

### §1-4 custom_states の形（開発者の回答＝1 状態＋選択肢）

- `{"states":[{"code":"divine_pillar_is_set", …, "type":"level","value_definition":{"kind":"integer","min":0,"max":3,"single_value":true,"options":[0 なし ／ 1 神気の巨巌接地中（発動前）／ 2 OD神気の巨巌接地中（発動前）／ 3 神気の巨巌接地中]}}],"safe_jump":{"true":43,"f5":42,"f6":41}}`
- `safe_jump` は `000010` の `json_set` ではなく、characters 行の INSERT の値に同居させた（新しい行なので UPDATE が要らない）。
- 全文は完了報告 §4.2。

### §1-5 設計書の「31」（§3.3-5。設計書は編集していない）

`03-data-model.md:412,1080` ・`02-architecture.md:1344` ・`supp-001-detailed-design.md:489` ・`04-notation-spec.md:73,765` ・`05-screen-design.md:296,920,2543,2579`。

- 多くは日付の付いた実測の記録である。
- 今の事実として読めるものは 2 か所ある。`03-data-model.md:412`（drive_reversal「31 → 31 行」）と `supp-001:489`（「全 31 ファイル」）。⇒ as-built は 32 キャラ ・CSV 32 本 ・drive_reversal 32 行。直すかどうかの判断をお願いしたい。

### §1-6 データ来歴（`SUPP-001` §5.5.9）

- 引き金は「キャラの追加」。
- `000015` の up ・down は層 B（CC-BY-SA-4.0・`_data_`）。`arjun.csv` は層 B。生成器のコードは層 A。
- 公開のスナップショットで区分の外に出るものは無い（`check-public-snapshot.sh` ・`check-migration-license.sh` とも違反なし）。
- 公式の値は文書へ写していない。

## §2 契約・設計に反する独自判断

### §2-1 固定の手番＝本サブで `000015` を固定した（指示書 §2.1 ・チェックリスト N-2 に反する）

- **何に反したか**: 指示書 §2.1 の表のテストの行「固定の一覧（`M43-07`）への `000015` の追加は**しない**（固定は次のマイグレを作るときの手番＝規約 (26)）」と、チェックリスト §0.3 N-2。
- **なぜ**: 規約 (26)-4 の逐語は「**固定は、マイグレを作ったサブ自身の完了条件である。** 完了報告の前に自分のマイグレ（up ・down の全部）を一覧へ足す」であり、指示書と逆である。seed-progress.md のチェックリスト #23 も (26)-4 と同じ。
  - 設計書を指示書より上位とした（`AGENTS.md` §8）。
  - Plan で開発者に選んでもらった（「本サブで足す (推奨)」）。
- **実装**: `internal/migrationpin/applied.sha256` の末尾 2 行。固定の前後で生成物テストとグラウンドトゥルースが緑であることを確かめた（完了報告 §6.4）。
- **裁定のお願い**: 受理するなら、指示書のテンプレート側（データ系サブの §2.1 の書き方）を (26)-4 に合わせてほしい（レビュー低-7）。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 回答 |
|---|---|
| §9.4-1 precheck のレポート | 再実行しない。第9バッチ（教訓 98〜102）の記録を引く |
| §9.4-2 規則に当たらない行 | (a) 生成器のまま。表記が付かないのは 11 行（no-command 8 ＝ `divine_pillar_projectile*` の (弾) 8 行 ／ collision 3 ＝ `breathing_shockwave_heavy` ・`breathing_shockwave_od` ・`follow_up_od`） |
| custom_states の形 | 1 状態＋選択肢 |
| 固定の手番 | 本サブで足す（§2-1） |

### 3-2 推測で進めた点

1. **custom_states の文言**（レビュー高-3。**2026-10-18 に開発者が推測のまま承認**＝逐語「custom_states の文言は推測のままでOK。」）。推測で置いたのは次の 4 点。
   - `code`：`divine_pillar_is_set`
   - 状態名：`name_ja`「神気の巨巌接地」・`name_en`「Divine Pillar is set」
   - 選択肢の英語：「Set (before activation)」／「OD set (before activation)」／「Set」
   - 選択肢の並び
   - 変えるなら、マージ前に `generate_m4308.go` の `arjunCustomStates` を直し、(26)-5 の手順で 000015 を出し直す。
2. 英名 `Arjun` の大文字小文字は、既存行（`Dhalsim` 等）に合わせた。
3. マイグレの名前 `000015_data_seed_arjun`・テストの名前（指示書 §9.2 の許容）。
4. `drive_reversal` の値は、`000004` の 31 行がすべて同値（damage 500 ・on_block −6 ・recovery 27）であることを確かめて写した。アルジュン固有の値の受領は無い。

### 3-3 設計判断として申し送るもの

- **down を止めるガードを足さなかった**（レビュー高-1 の代案）。利用者の行が在れば `RAISE` で止める案は、既存の生成器の down の扱いを変え、利用者が down できなくなるため採らなかった。新キャラの seed の down の方針（宙吊りを許すか、止めるか）は設計判断として預ける。
- **被りの 2 組は生成器の側で解く判断が残っている**（ed の `psycho_shoot_heavy` × `cobra_punch` と同じ型。教訓 99）。本サブは規則を変えていない。

## §4 設計担当が未把握の残課題・申し送り

### §4-1 開発者の手動確認（§7.1-3）——**2026-10-18 に合格**（逐語＝「手動確認も問題なし。」。`seed_imported` は開発者の依頼で製造が代行して「済」）

- 確認するのは 2 点。(1) アルジュンでコンボを 1 本登録できる。(2) 確定反撃の走査にアルジュンが出る。完了承認はその後になる。
- `seed-progress.md` の `seed_imported` も開発者の手番である。

### §4-2 リリースノートの原稿の 1 行（§1.2-6）

> - **新キャラ「アルジュン」に対応しました**（SF6 の 2026-10-13 の更新）。技 ・表記（数字 ・SRK）・移動系 ・連打キャンセル ・安全飛びの値 ・状態（神気の巨巌の接地）を、ほかのキャラと同じ揃いで入れています。

### §4-3 マイグレの連番の写し

- `000015` を消費した。次は `000016`。
- ボード §2.2 の「次に払い出す番号」は設計卓の手番（製造はボードを編集しない）。

### §4-4 レビュー低指摘の繰越

- 低-3 の 1 か所（`moveSurfacing.roster.test.ts:20` の「CSV 2743 行 / 実 DB 3026 行」）は残した。M30-03 の実測の記録だからである。同ファイル 116 行目に更新の注記が既にある。

### §4-5 §J 行の原稿

なし（停止規律に達していない）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 2306601 -- internal/seedgen/testdata` は空（凍結 golden 17 stem の差 0）。
- `git diff 2306601 -- docs/design/ docs/handover/followup-backlog.md` は空。
- 生成器の規則（`format.go` ・`generate_m2002.go` ・`generate_m4305.go`）の差 0。
- `TestAppliedMigrations_SHA256Pinned` は緑（000001〜000014 の sha256 は不変）。
- `TestForwardCompat_V010ToHEAD_KeepsUserRows` は緑（前進の検査。HEAD＝v15）。
- `TestRun_M4308_OnlyAddsArjunAndDownRestores` は緑（既存行の不変 ・down の忠実性）。
- `TestRun_M4308_GroundTruth` は緑（CSV ＋ 生成器 ＋ 手書きの表と一致。固定前に照合した）。
- `TestCSVAndDBAgreeOnFrameCostColumns` ・`TestRun_HEAD_SeedValuesMatchCSV` は緑（arjun を含む 2827 行）。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] §1-5 の設計書の「31」のうち、今の事実として読める 2 か所の as-built（32 キャラ ・CSV 32 本 ・drive_reversal 32 行）
- [ ] §1-2 の「生成器の出力 ＋ 手書きの表を 1 本へ束ねる」新キャラの波の型の明文化（任意）
- [ ] §1-3 の新キャラの seed の down の「戻さないもの」（利用者の行の宙吊り）
- [ ] §2-1 の指示書テンプレートの §2.1（固定の手番）を規約 (26)-4 に合わせる
- [ ] マイグレ `000015_data_seed_arjun`（着手時に実査して払い出した）
- 番号は起票時に registry で採番。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **down のヘッダの「何が起きるか」は、推論で書かずに実測する。** 「FK で止まる」と推論で書いたが、マイグレの接続は FK=OFF だった。破壊確認（down から `DELETE FROM move_derivations` を除く）で宙吊りが黙って残ったのが手がかりだったのに、その観測をヘッダの記述へ戻さなかった。⇒ 破壊確認で見たことは、同じ手番でヘッダ ・注記と照らす。
- **指示書と設計書が手番の規則で食い違うときは、Plan で開発者に選んでもらう。** 推測で片方に寄せない。データ系サブのテンプレートに古い手番が残っていると、次のサブにも出る。
