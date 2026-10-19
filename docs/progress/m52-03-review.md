# M52-03 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M52-03-split-service-combo.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M52-03-review-checklist.md` v1.0.0 |
| 対象 | ブランチ `claude/ipf-m52-03-19sd9a`。着手基点 `8453ee5` から HEAD `1137009` まで（11 コミット） |
| 実施 | 2026-10-12・品質レビュー担当（コードは変更していない。破壊確認は scratch へ複写したツリーで行った） |

## 総評

振る舞いを保ったまま分割できている。最重要ゲートの 4 点は、どれもレビュー側で再現して確かめた。(1) 「そのまま移す」3 コミットは削除行と追加行が完全に一致し、「切り出す」3 コミットではエラーの値・wrap の文字列・`defer` の Rollback の条件・Commit の位置が前後で一致した。(2) `go doc -all` の前後差は 0。(3) `--dump` の差は `d8f3534` と HEAD の間で 0。(4) 2 段の戻りの確かめは、土台（`UpdateMetadata` の `defer` Rollback）を壊すと赤になる。`err` を `:=` でシャドーする退行を足しても赤になる。

一方で、§4.4-3（移したコードを指していた注記の是正）に取りこぼしがある。完了報告の 2 系統の走査は、「`service.go`」とだけ書いて行番号も関数名も持たない注記を拾わない。その結果、コード 3 か所と設計書 1 か所（`SUPP-001` §7.2）が旧い置き場を指したまま残った。どれも「記述が旧のまま残る」型なので、較正に従って「高」に置く。

## 設計準拠性レビュー結果

### §1 段 0——識別子ごとの件数の出力：◎

- **判定は変わっていない。** `7d49266` の差分は usage のコメント、`--self-test` への 2 本の追加、`dump_counts`（`judge` の結果を awk で集計するだけ）、引数の受け口（`--list|--dump|""`）、`--dump` の早期 exit だけである。種類・正規表現・`BASELINE`・ALLOW 表には触れていない。
- **並びは固定。** スクリプト冒頭（`scripts/check-code-doc-refs.sh:68`）に `export LC_ALL=C` があり、`dump_counts` の `sort` に効く。
- **陽性対照がある。** `--self-test` の陰性対照（2 度数えて差 0）と陽性対照（`neg_change.go` の 1 行を消すと差が出る）は、レビュー側で回して合格した（`ST=0`）。実ツリーでの陽性対照も完了報告 §7 に貼られている。
- **コミット順も正しい。** 段 0（`7d49266`）は prod に触れる最初のコミット（`e18f928`）より前にある。
- **レビュー側の再測**: scratch へ展開したツリーに HEAD のスクリプトを当てて比べた。`d8f3534`（段 1 の後・分割の前）と HEAD の `--dump` は diff 0（763 行）。`8453ee5` と HEAD の差は 3 つで、`M52-03` の +2（段 1 の新規テストの冒頭）、`VAL-X1/X2` → `VAL-R99/X99`（`155f487`・開発者決定）である。どれも分割より前の段から来ており、理由がある。

### §2 段 1——安全網：◎

- **処遇の表は全件ある**（完了報告 §2.1・§2.2）。不達 1・不要 4 が、段 1 の後に残った count=0 のブロック 5 つとちょうど一致する、という突き合わせ（§2.3）もある。
- **「到達できない」「足すほどでない」をソースで 3 件抜き取って確かめた。**
  - `UpdateMetadata` 800-803（不達）: 現行の `validateMetadataPatch`（`update_metadata.go:193-198`・`232-235`）は、昇格する／しないのどちらの経路でも `currentBefore()` を必ず 1 度呼ぶ。失敗すればそこで return し、成功すれば `loadedCurrent` に持つ（`update_metadata.go:117-127`）。⇒ マス数補完の読み取り（`update_metadata.go:158-162`）が失敗する経路は無い。**事実と合う。**
  - `Materialize` 1629-1631・1725-1727（不要）: 生きた tx の Rollback を失敗させるには、ctx の取り消しと非同期のロールバックを競わせるしかない。指示書 §5 の「順序・時刻に依らない」と衝突するという理由は妥当。
  - `tx.Commit` の失敗（不要）: `M52-02` と同じ理由（ドライバの差し替えが要る）。妥当。
- **期待値は今の振る舞いに置かれている。** `LoadCurrentFails` と `ReloadAfterCommitFails` は `err != errUMInjected`（`==` 比較）で「包まずに返す」を固定し、`BaseMissing` は `err != combosvc.ErrNotFound` で同じことを固定している。書き込み経路の `ReloadAfterCommitFails` は、コミット後の行（版 +1・memo）まで読んで確かめている。
- **2 段の確かめになっている。** `umFixture.assertUnchanged`・`matFixture.assertRolledBack` は、どちらも先に `InUse == 0` を見てから状態の不変を見る。
- **レビュー側の再測**: `-count=3` で段 1 ＋ `M52-02` のテストを回して EXIT=0。完了報告 §6.2 にも 3 回分の出力がある。段 1 のコミット `d8f3534` は prod に触れる前にある。

### §3 段 2——分割：◎（注記の是正は △＝§4.4-3 を参照）

- **1 関数 ＝ 2 コミット**（そのまま移す ／ 切り出す）。移すコミット 3 本（`e18f928`・`97d1a84`・`10b8b93`）は、`service.go` の削除行と新ファイルの追加行を diff して、package 宣言と import を除けば**完全に一致した**（レビュー側で確認）。
- **トランザクションの境界は前後で同じ。** `BeginTx`、`defer` の Rollback、明示の Rollback（`UpdateMetadata` と `UpdateWithKeyChange` の検証エラー、`Materialize` の FR301 と VAL-C15）、`Commit`、読み直しは、3 関数とも元の関数に残っている。切り出した関数は `*sql.Tx` を受け取るだけで、閉じない。
- **`err` のシャドーは無い。** 3 関数とも戻り値に名前を付けておらず、`defer` が見るのは `tx, err := s.db.BeginTx` で宣言した関数の局所変数である。切り出した関数の呼び出しはすべて `err = …`（`if newID, err = …` を含む）で受けている。切り出した関数の中の `err :=`（`writeMetadataChildrenTx`・`findExistingMaterialized`・`writeMaterializedTx`）は別の関数のスコープなので、`defer` の条件に影響しない。
  - 元のコードには `return nil, result, fmt.Errorf("…: %w", err)`（`err` に包む前の値が入っている）の形があり、後では包んだ値が `err` に入る。**どちらも非 nil なので Rollback の有無は変わらない**（完了報告 §3.5 と一致）。
  - `Materialize` の `dmgErr`（`materialize.go:106-109`）は、今の振る舞いを保つために `err` へ代入していない。その旨のコメントも付いている。変えていないので正しい。
- **エラーの wrap の文字列は前後で同じ。** 差分の文字列リテラルを 1 つずつ突き合わせた（`count combo setups`・`soft delete old`・`rows affected`・`scan active`・`find old combo for carry`・`insert new combo`・`mark superseded`・`insert steps`・`update setup refs`・`unlink all setups`・`unlink excluded setups`・`move setup result references`・`move punish references`・`delete old cache`・`recompute cache`・`replace tag associations`・`replace oki options`・`materialize find duplicates`・`materialize get starter`・`materialize insert combo`・`materialize insert steps`・`materialize replace oki options`・`materialize recompute cache`・`materialize replace tags`・`materialize insert punish`・`materialize drain base punish`）。センチネル（`ErrNotFound`・`ErrConflict`・`ErrInvalidTagID`・`ErrMissingSetupCarryOptions`・`ErrInvalidSetupCarryMode`・`ErrMaterializeIneligibleHitType`）を包まずに返す点も同じ。ログ（`slog.WarnContext(… "key change: post-insert FindByID failed" …)`）は元の関数に残り、文言も level も同じ。
- **`result` の初期値も同じ。** `validateMetadataPatch` の名前付き戻り値 `result` はゼロ値であり、元の `validation.ValidationResult{}` と等しい。
- **公開の API は前後で同じ。** レビュー側でも `go doc -all ./internal/service/combo` を基点（scratch）と HEAD で取り、`GODOC-SAME`（355 行）を得た。
- **関数の大きさ**: 行数はレビュー側の awk で完了報告 §3.4 と一致した（`UpdateMetadata` 99・`UpdateWithKeyChange` 69・`Materialize` 131。切り出した関数は最大 59）。カバレッジも `go tool cover -func` で一致した（92.7%・97.0%・93.0%、パッケージ 86.8%）。**不明: 複雑度は、この環境に `gocyclo` が無いため再測できなかった。**
- **識別子のコメントは消えていない**（§1 の `--dump` の差 0）。
- **godoc**: 切り出した 13 関数すべてに付いている（N-7）。
- **△ §4.4-3（移したコードを指していた注記）に取りこぼしがある** → 高-1・高-2。**相対位置の注記が切り出しで外れた箇所もある** → 高-3。

### §4 破壊確認・否定形確認：◎

- **段 1 の破壊確認は 5 本**（D1〜D5）。うち 2 本が土台（`Materialize` と `UpdateMetadata` の `defer` Rollback を消す）で、2 段目（`InUse`）で赤になる出力が貼られている。
- **段 2 の後の破壊確認も 5 本**（P1〜P5）。とくに P2（`err = dmgErr` を足す＝§5-1 を「直す」変更）が赤になることを示しており、振る舞いの変更をテストが拾うことの確認として良い。戻した後の `git status --short`（空）も貼られている。
- **レビュー側の追試**（scratch のツリーで実施。作業ツリーは汚していない）:
  - `update_metadata.go` の `defer` Rollback を消す → `TestUpdateMetadata_` の 8 件（MidTx 5・InvalidTagID・LoadCurrent 2）が「接続が 1 本使われたまま」で赤。D2 を再現した。
  - `update_metadata.go` の `if err = s.writeMetadataChildrenTx(…)` を `if err := …` にする（チェックリスト §3 の名指しのシャドー）→ MidTx 4 件と InvalidTagID が赤。**シャドーの退行を安全網が拾うことを確かめた。**
  - 追試の後に作業ツリーで `git status --short` を打ち、空であることを確かめた。
- **§4.6 否定形確認**: 走査の正規表現・ヒット 3 件・各件の判定が完了報告 §4.3 にある。

### §5 テスト・ドキュメント・進捗ログ：○

- **段 (ii) は満たしている**（`rules-work-map` §1.1 のサービス層の行 ＝ Go debug 全数 ・Vitest 全数 ・E2E 全数 ・常設の検査）。
  - Go: `make test-go-debug` EXIT=0、`^--- FAIL` 0 件。件数は基準 2432 ＋ 24 ＝ 2456 で一致（§6.1）。非 debug も EXIT=0（§6.3）。
  - Vitest: EXIT=0、255 ファイル・3349 件（基準と同数）。
  - E2E: `make e2e` EXIT=0、`✘` 0 件、463 passed（基準と同数）。
  - 常設の検査: §6.5 は「Phase D の後に埋める」プレースホルダであり、未記入なのは正しい。**ただし本レビューの時点で `check-progress-log-index.sh` は EXIT=1 である**（完了報告はあるが、`progress-log` の索引行がまだ無い）。Phase D の追記の後に、各検査の `EXIT=` を 1 本ずつ貼ること（「19 本すべて EXIT=0」の要約だけにしない）。
- **`go vet`**: レビュー側で `go vet ./internal/service/...` を回して EXIT=0。`check-code-doc-refs.sh` EXIT=0（ベースライン以下・`CHANGE-008` の 2 件は N-5）。`check-artifact-integrity.sh`・`check-stop-discipline.sh`・`check-md-emphasis.sh <完了報告>` も EXIT=0。
- **差分の範囲**: §2.1 の外は 4 ファイル。`comboio/import_branches_test.go` は開発者決定（§1.1 に逐語の引用）、`validation/combo.go`・`interference-probe.ts`・`val_c02_race_test.go` は §4.4-3 に基づくコメント 1 行ずつで、§8 に書かれている。新規依存、`docs/design/`・`followup-backlog.md`・スキーマへの変更は無い。
- **`git diff --stat 8453ee5`（`E-225`）**: 新規 5 ファイル（`update_metadata.go`・`update_with_key_change.go`・`materialize.go`・2 本の `*_branches_test.go`）は、どれも挿入だけで deletions が付いていない。
- **Plan の承認（§9.4 の 2 点）は完了報告 §1.1 に逐語で引用されている。** 実装は (a)・(a) で、承認と一致する。
- **`progress-log.md` への索引行は未追記**（`implement_plan_full` Phase D の手番。現時点では指摘しない）。

## 設計準拠性以外の指摘事項

- **規約（`AGENTS.md` §4）**: エラーの wrap は前後で同じ。`ctx` は第一引数。非公開の関数にも godoc がある。命名は Go の慣例どおり。新しい定数・リテラルは足していない。問題なし。
- **テストの時刻依存**: `TestMaterialize_GetStarterFails_ReturnsErrorWithTxLeftOpen` は、ctx を取り消した後に `InUse` が 0 へ戻るのを最大 2 秒ポーリングで待つ（`materialize_branches_test.go` の該当テストの末尾）。database/sql の非同期のロールバックを待つための形であり、今は 3 回とも緑。ただし負荷の高い CI では時刻に依る余地が残る（低-2）。
- **セキュリティ**: 振る舞いは変わっておらず、新しい入力の経路も無い。該当なし。

## 推奨修正（優先度別）

- 高（M52完了前に修正必須）:
  - **高-1: 移したコードを `service.go` として指す注記がコードに 3 か所残っている（§4.4-3 の取りこぼし）。** 完了報告 §3.3 の走査は「`combo/service.go` か `service.go:<行>`」と「移した関数名と `service.go` が同じ行」の 2 系統だけであり、行番号も関数名も持たない素の `service.go` を拾わない。にもかかわらず §3.3 は「上記以外の 11 件は移したコードを指していない」と結論している。
    - `internal/repository/combo/repository.go:1567`: 「UpdateWithKeyChange が superseded_by_combo_id を打刻するときの判断(service.go の「version は動かさない／updated_at も触らない」)」。指している注記は今 `internal/service/combo/update_with_key_change.go:169-170`（`insertSuccessorTx` の中）にある。
    - `internal/service/combo/trash_duplicate_test.go:218`: 「自分自身が重複候補に当たる(service.go の既知コメント)」。指している注記は今 `update_with_key_change.go:48` にある。
    - `internal/service/combo/doc.go:4`: 「詳細実装は service.go / duplicate_keys.go を参照」。基点では prod のファイルが `service.go`・`duplicate_keys.go`・`deps_adapter.go`・`doc.go` の 4 本だけで、この記述は実態どおりだった。分割で `update_metadata.go`・`update_with_key_change.go`・`materialize.go` が増えたため、パッケージの godoc が失効した。
    - 直し方: 注記を新しいファイル名へ直す（コメントだけなので振る舞いは変わらない）。完了報告 §3.3 の走査の記述と「上記以外の 11 件」の結論も訂正する。
  - **高-2: 設計書 `SUPP-001` §7.2「呼出元の責務」の表が、移した 3 関数の置き場を `combo/service.go` のまま持っているのに、完了報告 §9 に記載が無い。** `docs/design/supp-001-detailed-design.md:2304`（`UpdateWithKeyChange`）・`:2305`（`UpdateMetadata`）・`:2308`（`Materialize`）。同じ表の `:2303` は「★2026-09-22 是正＝旧記載 `combo/create.go` 等のファイル分割は実在しない」と書いており、本サブがまさにファイル分割を実在させた。設計書は製造が直接編集しない（`AGENTS.md` §8）ので、**直すのではなく報告すること**。完了報告 §9 と設計伝達レポート §4 に候補として書き、設計卓（または CHANGE 通知）へ回す。完了報告 §9 は `code-facts.md` だけを確かめて「本サブで失効する行は無い」としており、設計書側を見ていない。
  - **高-3: 切り出しで相対位置の注記が逆向きになった。** `internal/service/combo/materialize.go:308`（`buildMaterializedCombo` の中）の「★★M31-01 追記: その先例そのものは**下で**塞いだ(VAL-C15 を通した)」。元は `Materialize` の中にあり、VAL-C15 の呼び出しは実際に下にあった。今その呼び出しは `Materialize` の中（`materialize.go:126-135`）にあり、ファイル上では `buildMaterializedCombo` より**上**にある。読み手が `buildMaterializedCombo` の下を探しても見つからない。直し方の例は「呼び出し側の `Materialize` で塞いだ」。`--dump` に影響しない言い換えで足りる。
- 中（M53着手と並行可）:
  - **中-1: §4.4-3 の走査の手順に、素の `service.go`（行番号も関数名も無いもの）と設計書（`docs/design/`）の系統が無い。** 高-1・高-2 は、2 系統の走査の形から必然的に漏れた。次の Go の波も同じ手順を写す見込みなので、設計伝達レポート §4 に「走査の 3 系統目（素のファイル名を、移した注記の中身の語句で突き合わせる）と、`docs/design/` の `<pkg>/<file>.go` の行を見る」を改善候補として書く（`M52-overview` §4-3 の改訂は設計卓の手番）。根拠: 完了報告 §3.3 の走査の定義。
- 低（将来対応）:
  - **低-1: 注記の行番号を新しい行番号へ打ち直したため、以後の変更で再びずれる。** `web/e2e/support/interference-probe.ts:169`（`service.go:783`）と、`update_with_key_change_branches_test.go` の 13 か所（`update_with_key_change.go:<行>`）。interference-probe.ts の 169 行の注記は、基点の時点ですでにずれていた（完了報告 §3.3）。同じファイルの 13 行目は `service.go:duplicateKeyOf` とシンボルで指しており、その形のほうがずれない。§4.4-3 の是正としては正しいので、今回は直さなくてよい。
  - **低-2: `TestMaterialize_GetStarterFails_ReturnsErrorWithTxLeftOpen` が時刻に依る待ち（2 秒のポーリング）を持つ。** 今の振る舞いを固定するのに必要な形だが、CI が遅いと揺れうる。揺れが観測されたら待ちの上限を伸ばす。followup `uwk-reload-failure-returns-input-built-combo` と同じ系統の別手番で §5-1 を直せば、この待ちごと消える。
  - **低-3: `checkMaterializeEligible` の本文の先頭が、元の手順の印「// 2. 対象判定(§4.1)…」の続きの行（`materialize.go:216` の `//    punish_counter 系は対象外…`。インデントが続きの行の形）から始まる。** 印の本体は `Materialize` に残ったので、続きの行だけが新しい関数の中で浮いている。体裁の問題であり、内容は正しい。

## 良かった点

- **「そのまま移す」と「切り出す」をコミットで分けた。** 移動に変更が混じっていないことを機械的に（diff で）確かめられ、切り出しの差分だけを精読すればよい形になっている。レビュー側の検証もこの分け方のおかげで短く済んだ。
- **§5-1（`Materialize` は始動技の読み取りに失敗すると tx を Rollback しない）を見つけ、直さずに固定した。** 固定のテストが `InUse == 1` を主張しているので、誰かが「直す」と赤になる（P2 で実証済み）。指示書 §4.2・§9.1 の「怪しい振る舞いは固定して報告」の手本になっている。§5-2（PATCH と PUT で読み直し失敗の扱いが逆）の指摘も、設計卓が followup を立てる材料として有用。
- **`--dump` の差が途中で 1 度出た（`VAL-C02` 151 → 152）ことを隠さず書き、原因（新しい godoc に識別子を書いた）と処置を残した。** 段 0 の出力が実際に役立った実例である。
- **処遇の表と、count=0 のブロックの列挙を突き合わせた**（§2.3）。「不達・不要」の主張を数で閉じている。
- **基点の検査の赤**（`M52-01` と `M52-02` の並列マージの衝突）**を着手前に見つけ、開発者の決定を逐語で引用してから直した。**

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- レビュー側で回したもの: `go vet ./internal/service/...`、`go test -count=1 -coverprofile ./internal/service/combo/`、段 1 と `M52-02` のテストの `-count=3`、`check-code-doc-refs.sh`（通常 ・`--self-test` ・`--dump`。基点 ・段 1 の後 ・HEAD の 3 点で比較）、`go doc -all` の前後比較、破壊確認 2 本（scratch のツリー）、`check-artifact-integrity.sh` ・`check-progress-log-index.sh` ・`check-stop-discipline.sh` ・`check-md-emphasis.sh`。**Go ・Vitest ・E2E の全数は回していない**（完了報告の出力で判定した）。
- 不明: 複雑度（`gocyclo`）は、この環境に `gocyclo` が無いため再測できなかった。完了報告 §3.4 の値をそのまま採った（行数とカバレッジは再測で一致）。

## 取り込み結果（自動トリアージ）

2026-10-12・製造（`/ipf` Phase C）。取り込みのコミット＝`2fc5f15`。往復 1 回目（再レビューは行っていない＝上限 2 回の内）。

| ID | 採否 | 理由 ・処置 |
|---|---|---|
| 高-1 | **採用** | 3 か所を直した: `internal/repository/combo/repository.go:1567`（→ `service/combo/update_with_key_change.go`）・`internal/service/combo/trash_duplicate_test.go:218`（→ `update_with_key_change.go` の既知コメント）・`internal/service/combo/doc.go`（3 経路を新しいファイルへ分けたことを足した）。あわせて第 3 の系統（素の `service.go` の前後 3 行に、移した関数名 ・「キー変更」・PATCH ・materialize の語がある行）で走査し直し、残り 0 件を確かめた（完了報告 §3.3） |
| 高-2 | **採用（報告として）** | `docs/design/supp-001-detailed-design.md` §7.2 の表（3 行）は製造が編集しない（`AGENTS.md` §8）。完了報告 §9 と設計伝達レポート §4 に、直す行と新しい置き場を書いた |
| 高-3 | **採用** | `materialize.go` の「下で塞いだ」を「呼び出し側の Materialize で、本関数の後に塞いだ」へ直した |
| 中-1 | **採用（報告として）** | 走査の 3 系統目と `docs/design/` の系統を、設計伝達レポート §4 に改善候補として書いた（`M52-overview` §4-3 の改訂は設計卓の手番） |
| 低-1 | 不採用 | 行番号の書式は `M52-02` のテストが採っていた形をそのまま保った（§4.4-3 は「ずれた注記を直す」であり、書式の変更は求めていない）。シンボルで指す形への書き換えは注記の意味を変えずにできるが、テストのファイルを広く触るため本サブでは行わない。次の波で同じファイルを触るときの候補 |
| 低-2 | 不採用 | 待つのは「ctx を取り消した後に database/sql が tx を戻す」非同期の後片付けだけであり、主張（`InUse == 1`）は取り消しの前に同期で見ている。待ちの後の確かめ（`InUse == 0`）が 2 秒で届かなければ赤になるが、ローカルでは 3 回とも数ミリ秒で戻った。揺れが観測されたら上限を伸ばす（§5-1 を直す別手番で待ちごと消える） |
| 低-3 | **採用** | 浮いていた行を `Materialize` の手順の印「// 2. 対象判定…」の下へ戻した（`--dump` の差 0 を保った） |

- **「高」の不採用は 0 件。** 取り込みの後に段 (ii) を回し直した（完了報告 §6.4）。
