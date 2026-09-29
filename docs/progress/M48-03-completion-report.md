# M48-03 完了報告：確定反撃・ゲーム更新・取込・ゴミ箱の分かりやすさ（画面の分かりやすさ）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M48-03-punish-gameupdate-import-trash.md` v1.0.0 |
| 実行 | `/ipf M48-03`（`implement_plan_full`）。Plan Mode で計画を示し、§9.4 の 4 点と #6 を開発者が選んでから実装した |
| 着手基点 | `79f3929`（ブランチ `claude/quirky-planck-zu2mt1`） |
| 実施日 | 2026-09-26 |
| 段 | **段 (ii)**（Go のサービス・API・リポジトリと、画面・E2E spec に触れた） |
| スキーマ ・マイグレ | **変更なし。消費 0 本** |
| 新規依存 | **なし**（`go.mod`・`web/package.json` の差分は 0） |

---

## 1. 要約

- **Q6（FR301）**：既存の PC 版と一致する変換でも、既存の PC 版をその相手の技へ採用するようにした（既に採用済みなら何もしない）。元のコンボの採用を外すのは今のまま。応答に `adoptedExisting` を足し、トーストで「採用しました」と伝える。
- **#10**：「区分を判定できない反撃」の中身を ① ② ③ の同じ段の見出しにそろえ、③ を末尾へ置いた（開発者の選択）。① は 0 件でも見出しを残す。
- **#10 の追加（開発者の決定・指示書の範囲外）**：③ の各行に［PC 版に置き換える］を足した。Q6 の分岐を使い、既存の PC 版をその相手の技に採用して、元コンボの採用を外す。
- **#9**：手動確認レーンのボタンを「登録して採用」にした。ツリー側の「このコンボを新規登録する」は変えていない。
- **#20**：「一時非表示」を「今だけ隠す」に、保存する側の「不採用」を「不採用として記録」にした。挙動は変えていない。
- **#5**：取込のプレビューの「親解決」を、本番の結果と一致する 3 値（○ ／ × ／ 重複で飛ばす）にした。API と本番の挙動は変えていない。
- **#7**：影響コンボの画面 →［詳細］→ 編集 で保存したときも、影響コンボの画面へ戻るようにした。影響コンボの画面を経由しない詳細 → 編集は今のまま。
- **#6**：**据え置いた（開発者の選択）。** ゴミ箱に出る行は、データからは由来を見分けられない（§4-6）。
- **注記**：`PunishList.tsx` の失効していた注記 2 か所を、変えた後の形で書き直した。

## 2. 開発者の選択（Plan の承認の引用）

Plan は 2026-09-26 に承認された。§9.4 の 4 点と #6 は AskUserQuestion で、#10 の追加はチャットで選ばれた。

| # | 選択（逐語） | 実装 |
|---|---|---|
| #5 | 「○ / × / 重複で飛ばす (Recommended)」 | 3 値目はセルに文字で出す |
| #6 | 「何もしない（据え置き）」 | コードは変えていない。事実を §4-6 と設計伝達レポートに記録した |
| #9 | 「登録して採用 (Recommended)」 | そのとおり |
| #10 | 最初の回答は「イメージが出来ていない。モックを先にください」。`M48-01` のモックと今の画面を送り、完成形のプレビューを見せて聞き直した。選択は「①②③（③を末尾） (Recommended)」 | ① は 0 件でも見出しを出す。②・③ は 0 件なら出さない（**推測**：今の挙動に合わせた） |
| #10 の追加 | 「案1」（③ に［PC 版に置き換える］を足す）。質問は「PC 版を作ったときに通常版は採用解除されるか」 | ③ の行にボタンを足した |
| #20 | 「今だけ隠す ／ 不採用として記録 (Recommended)」 | 復帰バーは「今だけ隠しているもの: …」にそろえた（**推測**） |

### 2.1 開発者の手動確認（2026-09-27）

開発者が実機で確かめ、「**確認完了**」だった。
- 対象：①②③ と［PC 版に置き換える］（トーストと ③ の説明文を含む）／ 確定反撃サーチの語（#9・#20）／ 取込のプレビューの親解決（#5）
- 差し戻しの文言は無かった。
- #7 は、開発者のデータに影響コンボが無いため飛ばした（E2E 2 本と部品テストで担保）。

## 3. DoD の充足（指示書 §7）

| # | 条件 | 状態 | 根拠 |
|---|---|---|---|
| 7.1-1 | §1.2 の 8 行が、決まっている形と選んだ形どおり | 満たす（#6 は開発者の選択で据え置き） | §1・§2・§4 |
| 7.1-2 | 取込の本番の結果 ・走査の結果 ・自動採用の有無 ・一時非表示と不採用の挙動が変わっていない | 満たす | 取込：`import.go` の差分は 0。本番側のテストを足した（§4-5）。走査：`internal/service/punishfinder/` の差分は 0。自動採用：`goNewCombo` の引数は変えていない（`PunishTree.test.tsx` の既存 2 本が緑）。隠す／不採用：文言と注記だけの差分 |
| 7.1-3 | `drive_parry` が両タブで除外されていることを HEAD で確かめ直した | 満たす | §6 |
| 7.1-4 | §4.7 の否定形確認 | 満たす | §7 |
| 7.2 | 段 (ii) の全数 | §5 | — |
| 7.3 | 規約 ・列挙の同期 ・i18n のキーの数 | 満たす | §8 |
| 7.4 | progress-log ・md-emphasis ・併せて更新 ・設計伝達レポート | §10・§11 | — |

## 4. 変えたもの（行ごと）

### 4-Q6 FR301 で既存の PC 版を採用する

- `internal/repository/combo/repository.go`：`InsertPunishIfAbsent(ctx, tx, comboID, oppID) (bool, error)` を足した。`ON CONFLICT DO NOTHING` で、`RowsAffected` から「作ったか」を返す。**既存の `InsertPunish` は `DO UPDATE`（note を上書き）なので、「採用済みなら何もしない」には使えなかった。**
- `internal/service/combo/service.go`：
  - `drainBasePunish` は、同じ短い Tx の中で「元の採用を外す」と「既存の PC 版を採用する」を行う。片方だけ残る形を作らないため、同じ Tx に置いた。
  - `MaterializeResult.AdoptedExisting` を足した。生成の経路は変えていない。
- API：`MaterializeResponse.adoptedExisting`（`bool`・`json:"adoptedExisting"`）を足した。
- 画面：`materializeExistingDescription(adoptedExisting)`（`web/src/constants/punish.ts`）を足し、`PunishTree.tsx` と `PunishList.tsx` の FR301 のトーストに使う。
  - 採用したとき：「登録済みのパニッシュカウンター版を、この相手技の確定反撃に採用しました」
  - 既に採用済みだったとき：今までの「登録済みのパニッシュカウンター版を開けます」
  - **推測**：語は指示書 §9.2 の範囲。
- テスト：`materialize_test.go` に 2 本（採用される ／ 既に採用済みなら二重にならず note も残る）。生成の経路で `AdoptedExisting=false` であることは、1 本目の前半で見ている。ハンドラのテストで JSON キーを見る。

**破壊確認**（指示書 §5・playbook §4.32）：`InsertPunishIfAbsent` の呼び出しを、型の通る `adopted, err = false, nil` へ差し替えて回した。赤は狙ったテストだけだった。

```bash
go test ./internal/service/combo/ -run 'Materialize' -count=1 > $S/break.txt 2>&1; echo "EXIT=$?"
```

```text
EXIT=1
--- FAIL: TestMaterialize_FR301_AdoptsExistingForOpponent (0.02s)
    materialize_test.go:526: existing PC combo should be newly adopted for opponent B
    materialize_test.go:530: existing PC combo should be adopted for B, got 0 rows
    materialize_test.go:541: adoptions for B should stay 1, got 0
```

差し替えを戻して、同じコマンドが `ok` になることを確かめた。**`AlreadyAdopted_NoDouble` はこの破壊では赤にならない**（採用しない実装では二重にならないため）。note を消さないことは、同テストの note の検査が見ている。

### 4-10 第 3 セクションの見出し ・③ の置き換え ・注記

- `PunishList.tsx`：
  - ① は常に出す（0 件なら「該当するコンボはありません。」）。② は今のまま。
  - 別枠は `h3`「③ パニッシュカウンター版を作成済みの元コンボ(N 件)」と説明文を持つ兄弟にし、② の後ろへ移した。
  - ③ の行に［PC 版に置き換える］（`section === "materialized"` で、PC 系でない行だけ）。
  - 解除の手段は 4 区分とも残る。
- 注記の是正（指示書 §1.2-8）：
  - 「折りたたんだ別枠」は「③ へ回す」に直した。単独では折りたためないことも書いた。
  - 「★通常は materialize が基底の採用を外すため 0 件である」は「1 本の元コンボを 2 つ以上の相手技に採用していると、1 回の変換で必ず 1 件以上になる」に直した。
  - `splitUnclassified` の型注記にあった「変換導線は出さない」は、置き換えを出す形に直した。
- テスト：`PunishList.test.tsx` に足した・直したもの：
  - 見出しの順（`h3` を 3 つ、①②③ の順）
  - ① の 0 件表示
  - ③ の見出しと置き換えのボタン
  - 置き換えが materialize を呼び、トーストが「採用しました」になること
  - FR301 で採用済みのときのトースト
  
  E2E は `m18-03b-materialize.spec.ts` E（2 つの相手技に採用 → 片方で変換 → ③ で置き換え → API で PC 版が B に採用され、基底が第 3 セクションから消える）。

### 4-9 ・4-20 語の書き分け（`PunishTree.tsx`）

- 手動確認レーンのボタン：「手動で確定反撃を登録」を「登録して採用」にした。
- 始動技とコンボの隠すボタン：「一時非表示」を「今だけ隠す」にした（`aria-label` も「…を今だけ隠す」）。`title`「この端末のみ・画面更新で戻ります」は残した。
- 保存する verdict のボタン：「不採用」を「不採用として記録」にした。「不採用理由(任意)」の入力欄は変えていない。
- 復帰バー：「一時的に非表示: …」を「今だけ隠しているもの: …」にした。
- `PUNISH_VERDICT_LABELS`（`constants/punish.ts`）の「不採用」は**変えていない**。画面のどこからも参照されていない（`grep -rn PUNISH_VERDICT_LABELS web/src` はその定義の 1 件だけ）。これは verdict の値の表示名であり、ボタンの語ではないためである。
- E2E：`m18-03c-drainage.spec.ts` のボタン名を追随させた。

### 4-5 取込の親解決（3 値）

- 純関数 `web/src/features/combo-io/setup-parent-outcome.ts` を新設した。本番の規則（`import.go` の `commitOneCombo`・`resolveSetupParent`）を、画面が持っている材料だけで写す。材料はプレビューのコンボ行の `localId`・`duplicate`・`isDraft`、commit へ送る選択と同じ集合、`dupAction`。
  1. 選ばれた親行が、重複でない・仮登録・`setups_only` のいずれか → ○
  2. 数値 ID → ○
  3. 選ばれた親行が重複で、`skip` → 重複で飛ばす
  4. それ以外（親行が無い・エラー行・未選択）→ ×
- **重複の判定そのものは画面では判定し直していない。** プレビューの `duplicate` は、本番と同じ `checkDuplicate`（VAL-C02）で立てられている。
- `ComboImportPage.tsx` は記号と行の強調（○ 以外を強調）にこの関数を使う。API の `parentResolvable` は互換のため残し、Go・TS の両方の注記に「画面の記号には使わない」と書いた。
- **本番とまだ一致しないもの**（着手前と同じ・プレビュー時点では分からない）：親コンボの作成が検証エラーで失敗する場合と、数値 ID が実在しない場合。
- テスト：
  - 純関数に 7 本。在る条件と無い条件（重複する／しない・選ぶ／選ばない・skip／setups_only・仮登録・数値・親無し）を置いた。
  - ページに 2 本（skip で「重複で飛ばす」と ○、setups_only に切り替えると両方 ○）。
  - Go の本番側に 1 本（`TestImportSetupDuplicateParentSkippedUnderDupSkip`）。重複の親はプレビューで `duplicate` が立ち、`skip` の commit では配下が skip される。画面が写している規則を固定するためのものである。
- **採らなかった案**：プレビュー API に `dupAction` と選択を渡す。チェックを切り替えるたびに再取得が要るためである。

### 4-7 詳細経由の編集の戻り先

- `web/src/features/game-update/return-to.ts` を新設した。
  - `GAME_UPDATE_COMBOS_PATH`：戻り先のパスの定数。
  - `gameUpdateReturnState`：影響コンボの画面から開いたときだけ `{ returnTo }` を返す。
  - `readGameUpdateReturnState`：影響コンボの画面のパスだけを通す。
- 影響コンボの画面で、［詳細］とレシピのリンク（表の `ComboTableRow`・カードの `ComboCard`）も `state={{ returnTo }}` を渡す。［編集］は同じ関数に置き換えた（挙動は同じ）。
- `ComboDetailPage.tsx` は受け取った `returnTo` を［編集］のリンクへ引き継ぐ。それ以外から来たときは state を渡さない（今のまま）。
- 「戻る」は今のまま（履歴を戻る）。
- テスト：
  - `return-to.test.ts`：3 本
  - `ComboTableRow.test.tsx`：3 本（［詳細］・［編集］の state、影響コンボの画面以外では渡さない）
  - `ComboDetailPage.test.tsx`：3 本（引き継ぐ ／ 渡さない ／ `fromSave` や別のパスは渡さない）
  - E2E：`m28-02c-game-update.spec.ts` に 2 本（詳細 → 編集 → 保存で `/game-update/combos` へ戻る ／ 対照として、影響コンボの画面を経由しなければ `/combos/:id` へ戻る）

### 4-6 ゴミ箱の由来の札（据え置き）

**コードは変えていない。** §3.3-3 の実査の結果：

- ゴミ箱の一覧の条件は `deleted_at IS NOT NULL AND superseded_by_combo_id IS NULL`（`internal/repository/combo/repository.go` の `OnlyDeleted`）。**⇒ ゴミ箱に出る行はすべて印が NULL であり、印では見分けられない。**
- ゴミ箱に出る行は次の 3 種である。
  1. 自分で削除した行（`SoftDelete`。印に触れない）
  2. `M23-01` より前の編集で積まれた行（埋め戻していない）
  3. 置き換え先が完全削除されて、印が NULL に戻った行（`HardDelete` と、FK の `ON DELETE SET NULL`）
- `M23-01` 以降の編集で積まれた行は、そもそもゴミ箱に出ない。
- ほかの手がかり（`version`・秒単位の時刻・`recipe_cache`・`materialized_from_combo_id`）は `M23-RESEARCH-01` がすべて退けている。
- **⇒ 推測で見分けることになるため（指示書 §9.1）、Plan で「行の札は出さず画面に注記」と「何もしない」を示し、開発者は「何もしない」を選んだ。**

## 5. 段 (ii) のテスト（逐語）

基準値（着手時・`79f3929`）：直前に 2 本（#291・#292）がマージされていたため採った（rules-work-map §4.46 の規約 2）。

- **初回は無効。** 同じ作業ツリーで流したため、実装の途中の未完成の Go をビルドして起動に失敗した（`EXIT=2`・`s.repo.InsertPunishIfAbsent undefined`）。
- `git archive 79f3929` で展開した別のディレクトリで流し直した。

```bash
git archive HEAD | tar -x -C $S/base   # HEAD=79f3929 の時点
cd $S/base && make e2e > $S/e2e-base.txt 2>&1; echo "EXIT=$?" >> $S/e2e-base.txt
```

```text
  401 passed (11.0m)
EXIT=0
```

段 (ii)。**取り込み後に回し直した値に差し替えてある**（`49abb89`。取り込みの前の値は `93a4197`・`13939c1` で、Go EXIT=0・FAIL 0・64 パッケージ ／ Vitest 243 ファイル・3140 テスト ／ E2E 404 passed・EXIT=0）：

```bash
make test-go-debug > $S/go-ii2.txt 2>&1; echo "GO_EXIT=$?"
grep -cE "^--- FAIL|^FAIL" $S/go-ii2.txt
make test-web > $S/web-ii2.txt 2>&1; echo "WEB_EXIT=$?"
grep -E "Test Files|Tests " $S/web-ii2.txt
```

```text
GO_EXIT=0
0
WEB_EXIT=0
 Test Files  243 passed (243)
      Tests  3141 passed (3141)
```

`make test-go-debug` の `ok` の行は 64 パッケージ。

```bash
make e2e > $S/e2e-ii2.txt 2>&1; echo "EXIT=$?" >> $S/e2e-ii2.txt
```

```text
  404 passed (9.9m)
EXIT=0
```

`✘` の行は 0 件。基準値の 401 に、本サブで足した 3 本（`m18-03b` E ／ `m28-02c` の 2 本）を加えた数である。

段 (i) で回したもの：
- `make test-go`：EXIT=0・FAIL 0
- 触った画面の E2E：`bash scripts/e2e-specs-for-route.sh /punish/list /punish/search /import/combo /game-update/combos` が出した 10 spec を `make e2e-only P="…"` で回した。EXIT=0・61 passed。新しい 3 本（E ／ 詳細 → 編集 ／ 対照）はその中にある。
- 常設の検査 3 本：`check-import-order.sh`（違反なし）・`check-enum-sync.sh`・`check-browser-storage-keys.sh`。後の 2 本の出力は §9。

## 6. `drive_parry` を HEAD で確かめ直した（設計書の是正の材料）

`internal/service/punishfinder/service.go` L234-236 の `// a: damage=0 は完全除外(画面に出さない)。 if om.Damage != nil && *om.Damage == 0 { continue }` は、タブで分ける前に効く。seed の `drive_parry` は 31 行すべてが `damage = 0` である。

```bash
awk -F, 'FNR==1{for(i=1;i<=NF;i++) if($i=="damage") d=i} $2=="drive_parry"{print $d}' character_data/*.csv | sort | uniq -c
```

```text
     31 0
```

**⇒ `drive_parry` はガードとジャストパリィの両タブで除外される**（コードで名指しした除外ではなく、`damage = 0` の除外による）。

- `internal/service/punishfinder/m31_04_drive_reversal_test.go:79` の注記「drive_parry も…走査に出続けなければならない」は、`Damage: ip(500)` の架空の技で「コードで名指しして除外していない」ことを見るテストの注記である。実データの挙動とは違う。本サブの射程外なので直していない。設計伝達レポート §4 へ回す。

## 7. §4.7 否定形確認

```bash
grep -rn "① に出していません\|パニッシュカウンター版が既にあるコンボ" web/src web/e2e | wc -l     # 1
grep -rn "通常は materialize\|折りたたんだ別枠" web/src/features/punish/ | wc -l                   # 0
grep -rn "一時非表示\|一時的に非表示\|手動で確定反撃を登録\|>\s*不採用\s*<" web/src web/e2e | wc -l  # 3 → 1 件を直して 2
grep -rn '"不採用"' web/src web/e2e | wc -l                                                       # 3
```

| # | 残った行 | 残す理由 |
|---|---|---|
| 1 | `PunishList.tsx:435`「① が消えて「① に出していません」が宙に浮く形をなくした」 | 旧い形を説明する注記（変えた理由） |
| 3 | `PunishTree.test.tsx:214・216` | 旧い語が出ないことを確かめる否定のテスト |
| 3 | `PunishTree.tsx:87` の注記「ブラウザ内の一時非表示」 | **直した**（`13939c1`）。「今だけ隠す」へ |
| 3b | `constants/punish.ts:60` `PUNISH_VERDICT_LABELS` の「不採用」 | 画面から参照されていない verdict の値の表示名（§4-9・4-20） |
| 3b | `locales/ja.json:915` `"reject": "不採用"` | セットプレイの語であり、確定反撃ではない |
| 3b | `PunishTree.test.tsx:217` | 否定のテスト |

`docs/progress/`・`docs/usermanual/` の既存の本文は書き換えていない（`D-274` (3)）。

## 8. 品質チェック（指示書 §7.3）

- Go：エラーは wrap した（`insert punish if absent: %w` ほか）。サービスのメソッドは `ctx` を取る。interface に足した公開メソッドに注記を付けた。JSON タグは camelCase（`adoptedExisting`）。
- **列挙の同期**：新しい列挙定数は足していない。`adoptedExisting` は bool である。
- **i18n**：`ja.json`・`en.json` の差分は 0（`git diff --stat 79f3929 -- web/src/locales/` が空）。確定反撃と取込の画面は、周りのコードが日本語の直書きであり、それに合わせた。#6 を据え置いたので、ゴミ箱の i18n のキーは足していない。
- **フロントの型**：`MaterializeResponse.adoptedExisting` を `web/src/features/punish/types.ts` に足した（コンボ型の 3 分岐には触れていない）。
- `tsc --noEmit`：EXIT=0。

## 9. 常設の検査

完了報告・レビュー報告・progress-log の索引行・設計伝達レポートを書き終えた**後に**回した（`8ae24af` の後の作業ツリー）。1 本目は `check-artifact-integrity.sh`。リリース系の 4 本は除く（rules-work-map §2.2）。

```bash
for c in artifact-integrity browser-storage-keys enum-sync import-order doc-refs doc-inventory derived-docs md-emphasis stop-discipline followup-backlog instruction-format migration-license third-party-attribution public-snapshot progress-log-index completion-report-md-emphasis; do bash scripts/check-$c.sh > $S/chk2-$c.txt 2>&1; echo "$c EXIT=$?"; done
bash scripts/check-md-emphasis.sh docs/progress/M48-03-completion-report.md docs/progress/m48-03-review.md docs/handover/design-reports/20260926-m48-03-design-exceptions.md; echo "EXIT=$?"
```

```text
artifact-integrity EXIT=0
browser-storage-keys EXIT=0
enum-sync EXIT=0
import-order EXIT=0
doc-refs EXIT=0
doc-inventory EXIT=0
derived-docs EXIT=0
md-emphasis EXIT=0
stop-discipline EXIT=0
followup-backlog EXIT=0
instruction-format EXIT=0
migration-license EXIT=0
third-party-attribution EXIT=0
public-snapshot EXIT=0
progress-log-index EXIT=0
completion-report-md-emphasis EXIT=0
EXIT=0          # check-md-emphasis.sh（ファイル指定 3 本）「検出: 0 行」
```

主な行（逐語）：

```text
artifact-integrity      結果: 違反なし
browser-storage-keys    OK  台帳と実装が一致(未記載キーの使用なし・状態のズレなし)
enum-sync               結果: ベースラインどおり(増加なし)
import-order            結果: 違反なし（「現在 97 ファイル / ベースライン 98 ファイル … BASELINE を 97 へ下げること」の案内が出る。着手時点の値は測っていない（基点の展開先は git リポジトリではなく、同検査が走らない）。ベースラインを下げるのはスクリプトの変更であり、本サブの範囲外なので行っていない）
doc-inventory           結果: 型に無いファイルなし
progress-log-index      OK  検査した 145 件すべてが progress-log に現れる(ALLOW 除外 17 件)
stop-discipline         結果: 違反なし
```

**注**：索引行を追記する前（Phase B の前）は、`check-progress-log-index.sh` が EXIT=1 だった（完了報告に対応する索引行が無いため。想定どおり）。上の表はすべてを書き終えた後の再実行の値である。

## 10. 変更統計（`git diff --stat 79f3929 -- internal web`。`docs/` の本報告・レビュー報告・progress-log は除く）

```text
 internal/api/combo/dto.go                          |   7 +-
 internal/api/combo/materialize_handler.go          |   1 +
 internal/api/combo/materialize_handler_test.go     |   9 +-
 internal/repository/combo/repository.go            |  24 +++++
 internal/service/combo/materialize_test.go         |  93 ++++++++++++++++
 internal/service/combo/service.go                  |  36 +++++--
 internal/service/comboio/service_test.go           |  37 +++++++
 internal/service/comboio/types.go                  |  11 +-
 web/e2e/m18-03b-materialize.spec.ts                |  63 ++++++++++-
 web/e2e/m18-03c-drainage.spec.ts                   |   2 +-
 web/e2e/m28-02c-game-update.spec.ts                |  82 ++++++++++++++
 web/src/constants/punish.test.ts                   |  13 +++
 web/src/constants/punish.ts                        |   8 ++
 .../features/combo-io/setup-parent-outcome.test.ts |  54 ++++++++++
 web/src/features/combo-io/setup-parent-outcome.ts  |  56 ++++++++++
 web/src/features/combo-io/types.ts                 |   2 +
 web/src/features/combo/components/ComboCard.tsx    |   8 +-
 .../combo/components/ComboTableRow.test.tsx        |  52 ++++++++-
 .../features/combo/components/ComboTableRow.tsx    |  12 ++-
 web/src/features/game-update/return-to.test.ts     |  30 ++++++
 web/src/features/game-update/return-to.ts          |  30 ++++++
 .../features/punish/components/PunishList.test.tsx |  73 ++++++++++++-
 web/src/features/punish/components/PunishList.tsx  | 119 +++++++++++++--------
 .../features/punish/components/PunishTree.test.tsx |  17 +--
 web/src/features/punish/components/PunishTree.tsx  |  28 +++--
 web/src/features/punish/types.ts                   |   3 +
 web/src/pages/ComboDetailPage.test.tsx             |  48 ++++++++-
 web/src/pages/ComboDetailPage.tsx                  |   5 +
 web/src/pages/ComboImportPage.test.tsx             |  56 ++++++++++
 web/src/pages/ComboImportPage.tsx                  |  22 +++-
 30 files changed, 902 insertions(+), 99 deletions(-)
```

**新規ファイル（`setup-parent-outcome.ts`・`.test.ts`、`return-to.ts`・`.test.ts`）は、どれも `+` だけ**である（`git diff --numstat 79f3929` の deletions 列が 0）。deletions のある既存のファイルは、文言の置き換え・`state` の差し替え・`PunishList.tsx` の描画の組み替えによるものであり、テストは消していない。`PunishList.test.tsx` の 5 行と `PunishTree.test.tsx` の 6 行は、期待値の語を置き換えた行である。

## 11. ■ 併せて更新が要るもの

- **操作説明書（`docs/usermanual/`）**：次の記述が、この変更の後の画面と食い違う見込みがある。**本サブでは直していない**（指示書 §2.2 の「変更しないもの」に含まれないが、説明書の改訂は設計卓の手番で、どの版をどう直すかを決めるため）。
  - 取込の「○ でも取り込まれないことがある」
  - ゲーム更新の「どちらの編集を押したか覚えておけ」
  - 確定反撃の「一時非表示」「不採用」「手動で確定反撃を登録」の語
  - 第 3 セクションの別枠の説明
- **CHANGE-248 の as-built**（通知書 §2 との突き合わせ・設計卓が反映する）：

| 通知書 §2 | as-built |
|---|---|
| a §5.14 | そのとおり。3 値＝○ ／ × ／ 重複で飛ばす。**API は変えていない**（画面が本番の規則を写す）。「既知の乖離」の注記を閉じてよい。ただし、親の作成が検証エラーで失敗する場合と、実在しない数値 ID は残る |
| b §5.15 | **反映なし**（開発者の選択で据え置き。§4-6） |
| c §5.19b | そのとおり。レシピのリンク（表とカード）からの詳細も同じ。`DES-002` は変更なし |
| d §5.20 | 「登録して採用」／「今だけ隠す」と「不採用として記録」。復帰バーは「今だけ隠しているもの」 |
| e §5.20・§5.21（FR301） | そのとおり。新しく採用するときはリクエストの `note` も保存する（既に採用済みなら既存の note を残す）。**`DES-002` §4.2**：`POST /api/combos/:id/materialize` の応答に `adoptedExisting: bool` を足した。**`DES-006`** は変更なし（VAL-C02 の判定は変えていない） |
| f §5.21 | 順は ①②③（③ を末尾）。① は 0 件でも見出しを出す。**★追加（開発者の決定）**：③ の行に［PC 版に置き換える］（同じ materialize を呼ぶ）。FR301 に当たれば既存の PC 版がその相手技に採用され、当たらなければ新しい PC 版が作られる。どちらでも元コンボの採用は外れる。③ の説明文は「PC 版への置き換えか、採用の解除ができます。…登録済みの PC 版と同じ内容ならそれを採用し、同じでなければ新しく作ります」 |
| g §5.20（是正） | HEAD で確かめ直した（§6） |

- **番号**：CHANGE 番号・マイグレ連番は消費していない。版を上げた文書はない。
- **`docs-map.md`**：再生成しない（`D-979`）。
- **実施の状態**（Phase D の後に記入）：`progress-log.md` の末尾へ索引行を追記した。設計伝達レポートを作成した。`followup-backlog.md` は編集していない（§J の原稿は §14 と設計伝達レポート §4）。

## 12. 判断したこと（複数案と選定の理由）

1. **Q6 の置き場**：`drainBasePunish` の Tx に採用を足した。外す Tx と採用する Tx を分けると、片方だけが残る形（採用が減る ／ 同じ相手技に基底と PC 版が並ぶ）が生まれるためである。`InsertPunish` を流用する案は採らなかった。`DO UPDATE` で既存の note を消すためである。
2. **#5 を画面で写した**：API に `dupAction` と選択を渡す案は、選択のたびに再取得が要るので採らなかった。本番側の Go のテストで、写している規則を固定した。
3. **#7 は許可リストで受ける**：詳細画面は、`returnTo` が影響コンボの画面のパスのときだけ編集へ引き継ぐ。任意の文字列を通すと、影響コンボの画面を経由しない詳細 → 編集が今のままである保証が弱くなるためである。
4. **③ の置き換えは同じ materialize を呼ぶ**：新しい API は作っていない。FR301 に当たれば Q6 の分岐で既存の PC 版が採用され、当たらなければ（既存の PC 版が仮登録・ゴミ箱にある・キーやレシピを後から変えた）新しい PC 版が作られる。**どちらの場合も、その相手技には PC 版が採用され、元コンボの採用は外れる。** 画面の説明文は、両方の場合を述べる形にした（レビュー 中-1 の取り込み）。

## 13. レビューの取り込み

レビュー報告は `docs/progress/m48-03-review.md`（fresh な general-purpose のサブエージェント）。指摘は **高 1 ／ 中 2 ／ 低 4**。採否は同報告の末尾「取り込み結果（自動トリアージ）」にある。

| 指摘 | 採否 |
|---|---|
| 高-1 失効した注記が 3 か所に残る | 採用（走査を `internal/` に広げて 0 件） |
| 中-1 ③ の置き換えが FR301 に当たらないと新しい PC 版を作る | 採用（説明文を実際の挙動に合わせた。**利用者に見える文言なので、開発者に明示する**） |
| 中-2 §9 がプレースホルダ | 採用 |
| 低-1 FR301 の採用で note を捨てる | 採用 |
| 低-2 採用先の PC 版の生存を確かめ直していない | 不採用（着手前からある同じ窓。§14 に原稿） |
| 低-3 godoc | 採用 |
| 低-4 カードのレシピのリンクのテスト | 採用 |

- **「高」の不採用は 0 件。**
- 再レビューの往復は 0 回（初回で閉じた）。
- 取り込みのコミットは `a7d887c`・`49abb89`。取り込みでソースを変えたため、§5 の段 (ii) は取り込み後の記録である。

## 14. 設計伝達レポート §4 へ回す原稿

**移し済み**：設計伝達レポート `docs/handover/design-reports/20260926-m48-03-design-exceptions.md` の §4-2・§4-3・§4-4 に載せた。以下は同じ内容の原本である。

- `m31_04_drive_reversal_test.go:79` の注記が実データの挙動と違う（§6）。**§J 行の原稿**：
  - ID：`punishfinder-drive-parry-test-comment-stale`
  - 発生元：`M48-03`（本報告 §6）
  - 未解消の理由：本サブの射程外（走査の判定のテストには触れない）
  - 再開に必要な条件：`DES-005` §5.20 の是正（CHANGE-248 g）が反映された後に、注記を as-built へ直す手番
  - 記録日・状態：2026-09-26・未着手
- 説明書の追随（§11）。
- レビュー 低-2（不採用）の **§J 行の原稿**：
  - ID：`materialize-fr301-adopt-existing-race`
  - 発生元：`M48-03`（`docs/progress/m48-03-review.md` 低-2）
  - 未解消の理由：FR301 の判定の Tx と、採用の Tx（`drainBasePunish`）の間に、既存の PC 版が削除されると、ゴミ箱の行を採用しうる。着手前から同じ窓があり、ローカルの単一利用者では実害の見込みが小さい
  - 再開に必要な条件：複数の利用者が同時に書く運用が現実になったとき、FR301 の判定を採用の Tx の中でやり直す形へ変える
  - 記録日・状態：2026-09-26・未着手
