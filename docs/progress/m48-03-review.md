# M48-03 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象 | `docs/instructions/M48-03-punish-gameupdate-import-trash.md` v1.0.0 ／ チェックリスト `docs/instructions/reviews/M48-03-review-checklist.md` v1.0.0 |
| 差分 | `79f3929..15e3537`（8 コミット・31 ファイル・+1239 / -99） |
| 完了報告 | `docs/progress/M48-03-completion-report.md` |
| レビュー日 | 2026-09-26 |

## 総評

最重要ゲートの 3 点（(1) 取込の本番・走査・自動採用・隠す／不採用の挙動を温存 ／ (2) FR301 で既存の PC 版を採用し、二重にしない ／ (3) #5 のプレビューの記号が本番と一致）は、コードの上ではすべて満たしている。Q6 は「外す」と「採用する」を同じ Tx に置き、`ON CONFLICT DO NOTHING` で note を守る設計になっている。破壊確認で赤になった行も、狙ったテストの行である。#5 は本番の `commitOneCombo`・`resolveSetupParent` の分岐を、画面が持っている材料だけで正確に写している。
ただし、本サブが直した「失効した注記」と同じ主張が、Go の DTO の godoc と TS の型の注記に残っている（高 1 件）。また、#10 の追加で足した［PC 版に置き換える］は、FR301 に一致しない基底でも押せる。その場合は置き換えにならず、2 本目の PC 版が作られる（中）。完了報告の §9（常設の検査）は、まだプレースホルダのままである（中）。

## 設計準拠性レビュー結果

| 観点（チェックリスト） | 評価 | 所見 |
|---|---|---|
| §1 取込の本番の結果が不変 | ◎ | `internal/service/comboio/import.go` の差分は 0。Go 側に本番の規則を固定するテスト（`TestImportSetupDuplicateParentSkippedUnderDupSkip`）を足している |
| §1 走査の結果が不変 | ◎ | `internal/service/punishfinder/` の差分は 0 |
| §1 自動採用の有無が不変 | ◎ | `PunishTree.tsx` の差分は文言と注記だけ。手動確認レーンの `goNewCombo` の引数は変えていない |
| §1 一時非表示と不採用の挙動が不変 | ◎ | 文言・`aria-label`・注記だけの差分。`hideStarter`・`hideCombo`・`toggleVerdict` は変えていない |
| §1 #7 で、専用画面を経由しない詳細 → 編集が今のまま | ◎ | `readGameUpdateReturnState` は `/game-update/combos` しか通さない。punish 側の `returnTo` も引き継がない（着手前と同じ）。E2E に対照がある |
| §1 #10 で解除の手段が残る | ◎ | ③ の行にも「確定反撃の採用を解除」が残っている（`renderCombos` はすべての区分に出す） |
| §2 #5 の記号が本番と一致 | ○ | 分岐は本番どおりである（選択・重複・`setups_only`・数値 ID の順序まで一致）。本番と一致しない 2 件（親の作成の検証エラー、実在しない数値 ID）は、着手前と同じ既知の限界として報告に明記されている。`isDraft` の分岐は、仮登録が選べない（`isImportSelectable`）ため実際には通らない。害は無い |
| §2 Q6 で採用され、二重にならない | ◎ | `drainBasePunish` が同じ Tx の中で `RemovePunishLink` と `InsertPunishIfAbsent` を呼ぶ。サービスのテストが 2 本、ハンドラのテストが JSON キーを見ている |
| §2 #6 を推測で見分けていない | ◎ | 開発者の選択で据え置いた。見分けられないという事実（`OnlyDeleted` の条件と 3 種の由来）が §4-6 にある（N-3） |
| §2 #7 で保存後に専用画面へ戻る | ◎ | ［詳細］・表のレシピのリンク・カードのレシピのリンクから state を渡す。詳細画面は編集のリンクへ引き継ぐ。E2E がある |
| §2 §9.4 の 4 点が Plan の選択どおり | ◎ | ○ ／ × ／ 重複で飛ばす、「登録して採用」、①②③（③ を末尾）、「今だけ隠す」／「不採用として記録」。完了報告 §2 の引用と一致する |
| §2 `PunishList.tsx` の注記 2 か所 | ○ | 2 か所とも直っている。**同じ主張が別のファイルに残っている**（高-1） |
| #10 の追加（③ の［PC 版に置き換える］） | △ | 開発者の追加決定どおりに実装されている。ただし、押して置き換えになるのは FR301 が一致する場合だけである（中-1） |
| §3 §5 の表の各行にテスト | ○ | #5・#7・#9・Q6・#10・#20 のそれぞれにある。#6 は据え置きのため対象外。カード表示（`ComboCard`）の state だけ、部品テストが無い（低-4） |
| §3 Q6 の破壊確認 | ◎ | 型の通る差し替えで、赤は `TestMaterialize_FR301_AdoptsExistingForOpponent` の 3 行だけ。`AlreadyAdopted_NoDouble` が赤にならない理由も書いてある |
| §3 全数の結果の逐語 | ○ | Go（`make test-go-debug`・EXIT=0・FAIL 0）、Vitest（EXIT=0・243/3140）、E2E（EXIT=0・404 passed。基準値は 401）。**常設の検査の出力は §9 が空で、貼られていない**（中-2） |
| §4 否定形確認 | ○ | 3 行の走査と、残った行の理由がある。**走査 #2 の対象が `web/src/features/punish/` に限られていた**ため、Go 側の同じ主張を拾えていない（高-1） |
| §5 Plan の承認の引用 ／ CHANGE-248 の as-built ／ `drive_parry` | ◎ | §2・§11・§6。`adoptedExisting: bool` の名前と型を、通知書 §2 の a〜g と突き合わせて書いている。`drive_parry` の 31 行・`damage = 0` はレビュー側で再計測して一致した |
| §5 「N 件」の実数 | ◎ | 純関数 7 本・ページ 2 本・`return-to` 3 本・`ComboTableRow` 3 本・`ComboDetailPage` 3 本・サービス 2 本・`drive_parry` 31 行・`punishfinder/service.go` L234-236 を、差分と実物で数え直した。すべて一致した |
| §6 規約 | ◎ | エラーの wrap・`ctx` 第一引数・interface の godoc・`json:"adoptedExisting"`（camelCase）。TS の型にも足してある。列挙定数は増えていない |
| §7 `docs/design/`・`followup-backlog.md`・スキーマ・マイグレ | ◎ | `git diff --stat 79f3929 -- docs/design docs/handover migrations` は空 |
| §7 progress-log ・設計伝達レポート | 対象外 | Phase D で行う予定（依頼の前提）。§14 に §J 行の原稿が 5 フィールドで用意されている |

## 設計準拠性以外の指摘事項

1. **（高-1）失効した注記が 3 か所に残っている**——本サブの #10 で③が見出しの付いた兄弟になった結果、次の記述が HEAD と食い違った。そのうち 1 件は、本サブが `PunishList.tsx` で「失効」として直した主張と同じものである。
   - `internal/service/punishlist/service.go` L111-120（`HasMaterializedVersion` の godoc）：
     - 「FE は本フラグが立った行を ①(反撃に転用可能)から外し、**件数だけを述べる**」
     - 「§5.20 が同じ問いに「畳む ＋ バッジ」で答えた前例に揃えてある」（`PunishList.tsx` からは本サブで削除した語）
     - 「★通常は materialize が基底の採用(combo_punishes)を外すため、本フラグが立った行がマイリストに残ること自体が稀である(再採用した場合などに起こる)」
     - 最後の文は、指示書 §1.2-8 で `PunishList.tsx` から直した「通常は 0 件」と同じ主張である（`M48-01` 報告 §4.2 が実測で否定し、本サブの新しい注記は「1 回の変換で必ず 1 件以上になる」と書いている）。
   - `web/src/features/punish/types.ts` L78-79：「⇒ ①「反撃に転用可能なコンボ」から外し、件数だけを述べる(黙って消さない)。」
   - `web/src/features/punish/components/PunishList.tsx` L66：「★★件数だけを述べて**捨てない**」（③ は見出し・説明文・置き換えのボタンを持つ区分になった）。
   - 見落とした経路：§4.7 の走査 #2 の対象が `web/src/features/punish/` に限られていた。`grep -rn "通常は materialize" internal/` を回せば 1 件目は当たる。
2. **（中-1）③ の［PC 版に置き換える］は、FR301 に一致する場合しか置き換えにならない**——
   - ③ に入る条件は `ListMaterializedBaseComboIDs` である（`materialized_from_combo_id` で引き、`is_draft` では絞らない。`internal/repository/punish/queries.go` L80-95 の注記）。
   - 一方、FR301 は `FindActivePublishedDuplicates` で「published・同じ識別キー・同じ recipe_hash」の既存だけに当たる。
   - ⇒ 生成した PC 版が仮登録になっている場合や、PC 版のレシピ・識別キーを後から編集した場合は、ボタンを押すと生成の経路に入る。**2 本目の PC 版が新しく作られ**、トーストも「作成しました」になる。
   - これは画面の説明文「登録済みのパニッシュカウンター版をこの相手技に採用し、元コンボの採用を外します」と食い違う。完了報告 §12-4 の「Q6 の分岐がそのまま「置き換え」の意味になる」も、この場合には成り立たない。
   - 一致しない場合のテストは無い（部品テストはモック、E2E は一致する場合だけ）。
   - 利用者の見え方に関わる（roles-and-routing のハード列「ユーザー体験に影響」）。直し方は開発者に選んでもらう必要がある。案は次の 3 つ。
     - (a) 説明文を「一致する PC 版があれば採用し、無ければ新しく作ります」にする
     - (b) 置き換えのときは生成を禁止する（一致しなければ 409 等で知らせる）
     - (c) 現状のまま、報告と CHANGE-248 f の as-built にこの条件を書く
3. **（中-2）完了報告 §9 の「常設の検査」がプレースホルダのまま（`（CHECKS_PLACEHOLDER）`）**——
   - §5 は「後の 2 本（`check-enum-sync.sh`・`check-browser-storage-keys.sh`）の出力は §9」と書き、§8 も「列挙の同期」を満たすとしている。しかし根拠となる出力が無い。
   - `rules-work-map.md` §2.2 の段 (ii)「常設の検査（1 本目は `check-artifact-integrity.sh`）」と、§7.4 の `check-md-emphasis.sh`（`D-761`）の結果も、どこにも貼られていない。
   - §2.4 により、確かめていないものとして扱う。
   - 参考として、レビュー側で回した結果はすべて EXIT=0 である。`check-artifact-integrity`・`check-import-order`・`check-enum-sync`（ベースラインどおり）・`check-browser-storage-keys`・`check-stop-discipline`・`check-doc-inventory`（型に無いファイルなし）、`check-md-emphasis.sh docs/progress/M48-03-completion-report.md`（0 行）。
   - 依頼の除外対象（§13 と progress-log）には §9 は含まれていない。
4. **（低-1）FR301 で採用するとき、リクエストの `note` を捨てている**——生成の経路は `InsertPunish(ctx, tx, newID, opp, input.Note)` で note を保存する。FR301 の経路は `InsertPunishIfAbsent` に note を渡さない。今の FE は note を送らないので実害は無いが、API（`MaterializeRequest.Note`）の上では、経路によって扱いが違う。新しく作る行にだけ note を入れる（`DO NOTHING` は保ったまま）か、godoc に「FR301 では無視する」と書くのがよい。
5. **（低-2）`drainBasePunish` の採用は、候補 `c` の生存を確かめ直していない**——候補を見た Tx はロールバックで閉じ、別の Tx で採用を書く。その間に `c` が論理削除されると、削除済みのコンボへの採用行ができる（一覧からは `deleted_at IS NULL` で消えるため、見えない行になる）。単一利用者のため確率は低い。`INSERT ... SELECT ... WHERE EXISTS (SELECT 1 FROM combos WHERE id = ? AND deleted_at IS NULL)` の形にすると防げる。
6. **（低-3）`Materialize` の godoc が FR301 の副作用を書いていない**——interface（`service.go` L262-263）と実装（L1519-1522）はどちらも「既存があれば生成せず既存 id を返す」だけである。基底の採用を外すことと、既存の PC 版を採用すること（Q6）が書かれていない。偽ではないが、読み手が API の意味を取り違えやすい。
7. **（低-4）カード表示の state に部品テストが無い**——`ComboCard.tsx` のレシピのリンクに `gameUpdateReturnState` を足したが、テストは `ComboTableRow` だけにある。E2E も 1280px の表で回している。

## 推奨修正（優先度別）

- 高（M48完了前に修正必須）:
  - **高-1** `internal/service/punishlist/service.go` L111-120・`web/src/features/punish/types.ts` L78-79・`PunishList.tsx` L66 の失効した注記を、③ の見出し ＋ 置き換え ＋ 解除の形と「1 回の変換で必ず 1 件以上になる」に直す。§4.7 の走査 #2 を `internal/` にも広げて回し直し、結果を報告に書く。
- 中（M49着手と並行可）:
  - **中-1** ③ の［PC 版に置き換える］が FR301 に一致しない場合の扱いを、開発者に選んでもらう（案 a〜c）。少なくとも完了報告 §12-4 と CHANGE-248 f の as-built に、この条件を書く。
  - **中-2** 完了報告 §9 に、段 (ii) の常設の検査（1 本目の `check-artifact-integrity.sh` から）と `check-md-emphasis.sh` の EXIT・出力を逐語で貼る。
- 低（将来対応）:
  - **低-1** FR301 の採用で `note` を扱うか、godoc で無視すると明記する。
  - **低-2** `InsertPunishIfAbsent` に、採用先の生存を確かめる条件を足す。
  - **低-3** `Materialize` の godoc に、FR301 の経路の副作用（外す ＋ 採用する）を書き足す。
  - **低-4** `ComboCard` のレシピのリンクの state に部品テストを足す。

## 良かった点

- **Q6 の置き場の判断が正確**である。`InsertPunish`（`DO UPDATE`）を流用すると note が消えることに気づき、`DO NOTHING` の専用メソッドを分けた。「外す」と「採用する」を同じ Tx に置いた理由（片方だけ残る 2 つの壊れ方）も、注記と報告の両方に書いてある。自前の Tx を閉じてから drain する既存の制約（BEGIN IMMEDIATE の自己衝突）も守っている。
- **#5 を画面で写す判断と、それを本番側で固定する Go のテストの組**がよい。写した規則が変わったら気づける形になっている。関数の冒頭に、本番と一致させられない 2 件を明記している点も誠実である。
- **#7 を許可リストで受けた**こと。任意の `returnTo` を編集画面へ流さず、対照の E2E で「経由しない詳細 → 編集は今のまま」を固定した。
- **破壊確認で、赤にならないテストがある理由まで書いた**こと（`AlreadyAdopted_NoDouble` は「採用しない」破壊では赤にならない）。
- **E2E の基準値を取り直した手順**。同じ作業ツリーで流すと実装途中のビルドを拾うと気づき、`git archive` で展開した別ディレクトリで流し直した。無効な基準値を捨てたことを記録している。
- 新規ファイルの deletions が 0 であることを、`--numstat` で自分から示していた（レビュー側でも確認した）。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- レビュー側で回したもの：
  - `go test -count=1 ./internal/service/combo/ ./internal/service/comboio/ ./internal/api/combo/ ./internal/repository/combo/`（EXIT=0）
  - `pnpm exec vitest run`（触った 7 か所。EXIT=0・23 ファイル・260 テスト）
  - 常設の検査 6 本 ＋ `check-md-emphasis.sh`（すべて EXIT=0）
  - `make e2e` と playwright は、依頼に従って回していない。
- 中-1 の「仮登録の PC 版」「編集した PC 版」で生成の経路に入ることは、`queries.go` の述語と `FindActivePublishedDuplicates` の条件をコードで突き合わせて判定した。実機では再現していない。
- 不明: 生成した PC 版を編集して保存したとき、`materialized_from_combo_id` が新しい行へ引き継がれるかは確かめきれなかった。引き継がれない場合、中-1 のうち「編集した PC 版」の形は ③ に現れない。「仮登録の PC 版」の形は、この点に関わらず成り立つ。

---

## 取り込み結果（自動トリアージ）

取り込みは 2026-09-26、`implement_plan_full` の Phase C（製造）で行った。取り込みのコミットは `a7d887c`・`49abb89`（gofmt）。

| 指摘 | 採否 | 理由・対応 |
|---|---|---|
| **高-1** 失効した注記が 3 か所に残る | **採用** | `punishlist/service.go`、`punish/types.ts`、`PunishList.tsx` の型注記を、③ の見出し・置き換え・解除の形と、「1 本の基底を 2 つ以上の相手技に採用していれば、1 回の変換で必ず残る（稀ではない）」に直した。§4.7 の走査 #2 は `internal/`・`web/src/`・`web/e2e/` に広げ、語も足して回し直した。`grep -rn "通常は materialize\|折りたたんだ別枠\|畳む ＋ バッジ\|件数だけを述べる\|稀である(再採用" internal web/src web/e2e \| wc -l` の結果は **0** |
| **中-1** ③ の置き換えが FR301 に当たらないと、新しい PC 版が作られる | **採用（説明文を実際の挙動に合わせる形）** | 生成を止める案（b）は、挙動を変える新しい判定が要り、開発者が選んだ「同じ materialize を呼ぶ」から外れるので採らなかった。③ の説明文を「登録済みの PC 版と同じ内容ならそれを採用し、同じでなければ新しく作ります」に直し、コード注記にも書いた（案 a と c）。どちらの場合も、元コンボの採用は外れ、その相手技には PC 版が採用される。トーストも「作成しました」と「既に登録…採用しました」で分かれる。**文言は利用者に見えるため、完了報告と最終の報告で開発者に明示し、別の形が良ければ差し戻してもらう** |
| **中-2** 完了報告 §9 がプレースホルダ | **採用** | 取り込み後に常設の検査を回し直し、EXIT と出力を逐語で貼った |
| **低-1** FR301 の採用で `note` を捨てる | **採用** | `InsertPunishIfAbsent` に `note` を足し、新しく採用するときだけ保存する（既に採用済みなら既存の note を残す）。`TestMaterialize_FR301_AdoptsExistingForOpponent` で note の保存を見る |
| **低-2** 採用先の PC 版が生きているかを確かめ直していない | **不採用** | 判定の Tx を閉じてから採用の Tx を開くまでの間に、同じ PC 版が削除される競合である。着手前の `drainBasePunish` も同じ窓を持っており、ローカルの単一利用者の構成では実害の見込みが小さい。条件を足すなら、FR301 の判定を採用の Tx の中でやり直す形になり、Q6 の範囲を越える。**停止規律の原稿**は完了報告 §14 に置いた |
| **低-3** `Materialize` の godoc に FR301 の副作用が無い | **採用** | interface と実装の両方の godoc に書き足した |
| **低-4** `ComboCard` のレシピのリンクの state にテストが無い | **採用** | `ComboTable.test.tsx` に、カード（幅 639px 以下）のレシピのリンクが影響コンボの画面では `returnTo` を渡し、それ以外では渡さないテストを足した |

- **「高」の不採用は 0 件。**
- 取り込みでソースを変えたため、段 (ii)（Go・Vitest・E2E の全数）を取り込み後に回し直した。記録は完了報告 §5 に差し替えた。
- 再レビューは行っていない（往復 1 回目で閉じた）。
