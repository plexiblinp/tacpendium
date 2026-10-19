# M43-12 レビュー報告書

対象: 指示書 `docs/instructions/M43-12-hit-type-drive-impact-just-parry-punish-counter.md` v1.0.0 ／ チェックリスト `docs/instructions/reviews/M43-12-review-checklist.md` v1.0.0 ／ 完了報告 `docs/progress/M43-12-completion-report.md`（下書き）／ 差分 `git diff 2306601..HEAD`（6 コミット、45 ファイル、+1523 / -203）。

## 総評

最重要ゲート 4 点（チェックリスト §0.2）は、コード上ではすべて満たしている。(1) 列挙の全数: 許可リスト（`punishTabs` ・`DefaultHitTypes` ・`PUNISH_HIT_TYPES_BY_GUARD`）にも対象外リスト（`checkMaterializeEligible` ・`PUNISH_COUNTER_HIT_TYPES`）にも新しい値が入っている。(2) タブ ⇄ 値の対応は `internal/model/punish.go` の `punishTabs` 1 か所にあり、採用 ・マイリスト ・探す画面 ・「作成済み」・変換がそこを見る。(3) マイグレは無く、既存の値も書き換えていない。(4) エディタの他のボタンは E2E で 1px 単位まで崩れていないことを確かめている。採用の SQL が値を 2 個に決め打ちしていた点（`len != 2` と `IN (?, ?)`）を実査の段階で見つけて直したのは良い判断で、見落としていれば採用がすべて失敗していた。

一方、「2 値」「8 値」「punish_counter / just_parry_punish_counter だけ」という古い記述がコメント ・godoc ・テストのコメントに 7 か所以上残っている（優先度の較正に従い「高」）。ほかに、段 (ii) の常設の検査の出力が完了報告に無いこと、自動判定できない相手技の「登録して採用」がインパクトの値に追従しないこと、開発者の手動確認がまだ無いことを指摘する。

## 設計準拠性レビュー結果

| 項目 | 評価 | 所見 |
|---|---|---|
| §1.2-1 値の追加（識別子 ・表示名 ・命名規則） | ◎ | `drive_impact_just_parry_punish_counter`（§9.4-1 (a)）。const ブロックの末尾、`HIT_TYPE_VALUES` の末尾、`DefaultHitTypes` の末尾に足している（SUPP-001 の手順 3 を満たす）。既存 8 値の識別子と表示名は不変。表示名は「親の区分名 ＋ 半角括弧」に従う |
| §3.3-2 列挙の全数（許可 ／ 対象外） | ○ | 完了報告 §3.3-2 の表に許可リストと対象外リストの区別が書かれている。`check-enum-sync.sh` は EXIT=0 で 29 件（ベースライン 29）。ベースラインを 28 → 29 に上げた理由（`labels.ts` の当たり）も注記されている。ただし表には、値を 2 個で列挙した**コメント**の当たり先（`validation/combo.go` の VAL-C17 ・`punish/types.ts` ・`ComboEditor.tsx`）が載っておらず、それらは古い記述のまま残った（高-1〜高-3） |
| §4.2 タブの区分 ・対応を 1 か所に置く | ◎ | `punishTabs` が正典。`PunishHitTypeForGuardType(guard, di)` ／ `PunishHitTypesForGuardType` ／ `AdoptablePunishHitTypes` はどれもここから引く。punishlist の `punishHitTypes` も写しをやめ、model から作る形になった。フロントの `PUNISH_HIT_TYPES_BY_GUARD` は同じ形で、`PUNISH_COUNTER_HIT_TYPES` と `isAdoptablePunishHitType` はそこから導いている |
| VAL-C17 ・VAL-C18 | ○ | 判定は 4 値の集合を見る。VAL-C18 は「4 値の外へ変える」ときだけ拒否する。M43-10 のテストを反転させた理由もコメントにある。ただし `validation/combo.go` の VAL-C17 の godoc が 2 値のまま（高-1） |
| §1.2-4 変換 ・§3.3-3 インパクト始動の判定 | ◎ | `starter_move_id` が指す技の `moves.category = drive_impact` で判定する（Plan で開発者が (A) を選択）。`punishfinder.Scan` が始動技へ紐づける列と同じ。FR301 の探索キーも生成する値で作る。始動技を読む処理は tx を開いた後に置き、失敗すれば defer の Rollback が走る |
| §9.4-3 ダメージ | ◎ | (a) 写す ＋ `drive_impact_manual`。ジャストパリィ ＋ インパクトもインパクトの理由で返す（§8.1 に判断の記録あり）。N-3 に当たる |
| §1.2-5 既存の DI-PC の採用 | ◎ | ガードのタブへ移る（N-2）。Go のテスト（`m43_12_drive_impact_tab_test.go`）と E2E の両方がある。**件数（§3.3-7）は未計測**（開発者の DB が要る。高-6） |
| §9.4-2 エディタのボタン | ◎ | (a) `fullRowValues` に `col-span-full w-0 min-w-full` を付けた。E2E は「外す前後で他 8 個の幅と高さが変わらない」ことを PC 1280 とスマホ 390 で確かめており、破壊確認でも赤になる（628.5px ・156px のずれ）。スクリーンショットはリポジトリに無い（質問 Q-1） |
| §3.3-6 区分が 2 値になって変わるところの全数 | △ | 自動判定できない相手技（`manualReviewNodes`）の「登録して採用」は始動技を持たないため、通常の値（`punish_counter` ／ `just_parry_punish_counter`）を入れてロックするまま。この導線でインパクト始動のコンボを登録すると、インパクトの値にできない。§3.3-6 の表にこの導線が載っていない（中-2） |
| §4.3 破壊確認 | ◎ | Go 5 パッケージ ・Vitest 8 件 ・E2E 2 件がそれぞれ赤になった出力と、戻した後の `git status --short` がある（実装前の E2E 2 ファイルだけが残っている） |
| §5 テスト要件 | ○ | サービス（採用 4 値 ・マイリスト ・変換 4 通り）、フロント（ボタン ・`punishAdoptButton`）、E2E 5 件が揃っている。探す画面でインパクトの始動技の下に出る事前入力と title にはテストが無い（中-3） |
| §7.2 段 (ii) | △ | Go（debug、EXIT=0、FAIL 0、ok 71）・Vitest（EXIT=0、3403 件）・E2E 全数 1 回目（EXIT=2、1 件。原因の特定と直しあり）がある。2 回目の欄が空なのは既知（Phase C 後）。**常設の検査（1 本目の `check-artifact-integrity.sh` を含む）と `go vet` の出力が無い**。`pnpm lint` と `pnpm typecheck:e2e` は本文に「→ EXIT=0」と書いただけで、出力が無い（中-1） |
| §2.2 変更しないもの | ◎ | `migrations/` ・`docs/design/` ・`docs/handover/`（`followup-backlog.md` を含む）・`go.mod` ・`web/package.json` に差分なし |
| 完了報告 §1.1 Plan の承認の引用 | ◎ | §9.4 の 3 点と §3.3-3 の回答を表で引用している |
| 新規ファイルの deletions（`E-225`） | ◎ | `git diff --stat 2306601 --diff-filter=A` で調べた新規 6 ファイルは、すべて追加行だけ（deletions 0） |

## 設計準拠性以外の指摘事項

### 古い記述の残り（全数）

`internal/` ・`web/src/` ・`web/e2e/` を `git grep` で走査した（head で切らずに全数を見た）。検索語は「どちらのタブにも属さない」「どのタブにも属さない」「名前だけパニッシュカウンター」「PUNISH_HIT_TYPE_BY_GUARD」「punish-list-di-punish-counter-tab-placement」「di-punish-counter-not-adoptable」。

- 上の 6 語の当たりは **0 件**。製造が M43-12 の触った範囲で直したことを確かめた。
- 「8 値」は 21 件当たった。そのうち hit_type の値域を今の事実として述べているものが **7 件**残っている（高-4）。履歴として書かれたもの（`ComboListFilters.test.tsx:538`「当時の実測の記録」）と、別の軸（始動位置 ・`position.go` ・セットプレイ）は対象外とした。
- 「2 値」は 57 件当たった。採用 ・区分の文脈で古いものは **1 件**（高-2）。ほかに、「punish_counter / just_parry_punish_counter」の 2 つだけを並べて全数のように読める記述が **3 件**ある（高-1 ・高-3）。

### その他

- **`MOVE_CATEGORY_DRIVE_IMPACT` の置き場と型**（`web/src/constants/punish.ts:115`）: 技の category は `web/src/features/moves/types.ts` の `MoveCategory` 型が既に列挙している。確定反撃の定数ファイルに `string` で置くと、型の上では `MoveCategory` とつながらない（低-1）。
- **`HIT_TYPE_FULL_ROW_VALUES` の生リテラル**（`labels.ts`）: `check-enum-sync.sh` のベースラインが 28 → 29 になった原因である。`HitType` の型注釈（または `satisfies`）を付ければ、綴りの誤りを型検査で拾える（低-2）。
- セキュリティ: `fmt.Sprintf` で SQL の `IN` 句を組んでいるが、埋め込むのは `inPlaceholders(n)` が作る `?` だけで、値はすべてバインド引数である。注入の経路は無い。両方のテンプレートの SQL に `%` は他に含まれていない（`datetime('now')` のみ）ことも確かめた。

### レビュー担当が回したもの（読み取りのみ）

```text
$ bash scripts/check-artifact-integrity.sh   → EXIT=0 「結果: 違反なし」
$ bash scripts/check-enum-sync.sh            → EXIT=0 「WARN 29 件(ベースライン 29 件)」「ベースラインどおり(増加なし)」
$ bash scripts/check-code-doc-refs.sh        → EXIT=0 「どの種類もベースラインから増えていない」
$ bash scripts/check-import-order.sh         → EXIT=0 「ベースラインどおり(増加なし)」
$ bash scripts/check-browser-storage-keys.sh → EXIT=0 「台帳と実装が一致」
$ go vet ./...                               → EXIT=0
$ go test -count=1 ./internal/model/ ./internal/repository/... ./internal/service/...  → EXIT=0、--- FAIL 0、ok 32
$ make test-web-related F="src/constants/punish.ts src/features/combo/components/OptionButtonGroup.tsx src/features/combo/labels.ts src/features/punish/components/PunishTree.tsx src/constants/combo-list.ts"
  → EXIT=0、Test Files 82 passed (82)、Tests 1433 passed (1433)
```

上の結果から、中-1 で求める出力は緑になる見込みである。ただし完了報告の記録としては、製造自身が回した出力が要る。

## 推奨修正（優先度別）

- 高（M43完了前に修正必須）:
  - **高-1** `internal/service/validation/combo.go:45-46` の VAL-C17 の godoc が「タブと一致するパニッシュカウンター版(punish_counter / just_parry_punish_counter)だけ」のまま。実装は 4 値で、`DES-006` の CHANGE 原稿もこの定数の近くを見て書かれうる。4 値（`model.AdoptablePunishHitTypes`）を指す形に直す。あわせて `internal/service/combo/update_with_key_change.go:111` の「PC 系どうし(punish_counter ⇄ just_parry_punish_counter)」も 4 値の例に直す。
  - **高-2** `web/src/features/combo/components/ComboEditor.tsx:1586` の `parsePunishHitType` のコメントが「タブのパニッシュカウンター版(2 値)だけを受ける」のまま。実装は `isAdoptablePunishHitType`（4 値）を通しており、探す画面からインパクトの値が渡る経路（`PunishTree` の `driveImpactStarter`）は M43-12 で足したものである。後任が「2 値だけ」と読んでガードを足すと、インパクトの事前入力が黙って落ちる。
  - **高-3** `web/src/features/punish/types.ts:124-126` の `unclassifiedNodes` のコメント「hit_type が punish_counter / just_parry_punish_counter のいずれでもない(通常 / カウンター / 未設定)」が、BE の `punishlist/service.go`（直してある）と食い違う。「両タブの区分（4 値）のいずれでもない」に直す。
  - **高-4** hit_type の値域を「8 値」と今の事実として書いた記述が 7 か所残る:
    - `web/src/features/combo/components/ComboEditorBasicFields.tsx:826`「`SUPP-001` §3.2 の値域は 8 値であり」
    - 同 `:1550`「`SUPP-001` §3.2 の値域 8 値に「不問」が無い」
    - `web/src/features/combo/labels.ts:47`「値域(`SUPP-001` §3.2 の 8 値)に「不問」は無く」
    - `web/src/features/combo/components/ComboEditor.tsx:1474`「SUPP-001 §3.2 の 8 値に「不問」は無い」
    - `web/src/features/combo/components/ComboEditorBasicFields.test.tsx:143`「値域 8 値の全数を数える」（ループは `HIT_TYPE_VALUES` を回すので実際は 9）
    - 同 `:413`「(`SUPP-001` §3.2)は 8 値であり」
    - `internal/repository/combo/repository_test.go:1959`「TestList_FilterByHitType_M2701 は hit_type 8 値すべてが」（本サブで 9 個目を足した、まさにそのテストの godoc）

    同じ趣旨の `labels.ts:128` と `:188` は「(M43-12 で 9 値)」と直してあり、扱いが揃っていない。数を書かない形（「値域に「不問」は無い」）にすれば次の追加でも古くならない。
  - **高-5** `web/src/features/combo/optionButtons.test.ts:53-57` の上限の余白の記述が「ヒット種別は **8** になった ⇒ 余白は 1 から 2 へ増えた」のまま。今は 9 値で余白は 1、編集で `(未指定)` が付くと 10 ボタンで**余白 0** である（完了報告 §3.3-2 の「上限の内側」と同じ事実）。SUPP-001 の「`hit_type` へ値を足すときの手順」の手順 4（UI の上限を数える）の記録がまさにこの行であり、次に値を足す担当が「余白 2」と読むと上限を超える。今の余白（新規 1 ・編集 0）に書き直す。
  - **高-6**（コードの欠陥ではなく、完了の条件）: 開発者の手動確認（§7.1-4。完了報告 §7 の 1〜4）と、既存の DI-PC の件数（§3.3-7）がまだ無い。チェックリスト §6 は「開発者の手動確認が無い」を重大としている。開発者の手番を待ち、結果を §7 に書いてから受理すること。
- 中（M44着手と並行可）:
  - **中-1** 完了報告 §5 に段 (ii) の常設の検査の出力が無い。`rules-work-map.md` §2.2 は 1 本目の `check-artifact-integrity.sh` と `rules-machine-checks.md` の表の全数を、指示書 §7.3 は `go vet ./...` ・`check-enum-sync.sh` ・`check-code-doc-refs.sh` を求めている。`pnpm lint` と `pnpm typecheck:e2e` も本文に「→ EXIT=0」とあるだけでコードブロックの出力が無く、`E-126` の形になっていない。レビュー担当が回した範囲では緑だった（上記）が、製造が自分の出力を `EXIT=` 付きで貼ること。
  - **中-2** 自動判定できない相手技の「登録して採用」（`PunishTree.tsx:601` の `goNewCombo(…, { opponentMoveId })`）は第 3 引数を渡さないため、通常の値を入れてロックする。この導線は保存の後に自動で採用されるので、インパクト始動のコンボをここから登録すると `punish_counter`（または `just_parry_punish_counter`）で採用され、変換の規則（インパクト始動ならインパクトの値）と食い違う。あわせて、完了報告 §1 と §8.1 は M43-12 で直した導線を「登録して採用」と書いているが、実際に直したのはツリーの「このコンボを新規登録する」（`PunishTree.tsx:445`。自動では採用しない）である。報告の表記を直し、手動レーンを §3.3-6 の表に足し、扱い（ロックを外す ／ 始動技の推定後に選ばせる ／ スコープ外として followup にする）を設計伝達レポート §4 で設計卓に回すこと（ユーザー体験に関わるのでハード列）。
  - **中-3** 探す画面の `driveImpactStarter`（`st.category === MOVE_CATEGORY_DRIVE_IMPACT`）による事前入力（`punishHitTypeForGuard(guardType, true)`）と変換ボタンの title には、Vitest も E2E も無い。`PunishTree.test.tsx` に、`category: "drive_impact"` の始動技の下で `navigate` の state の `hitType` がインパクトの値になる 1 本（両タブ）を足すとよい。BE の `category` の付与は `m43_12_starter_category_test.go` で固定されているが、FE 側の読み取りは固定されていない。
- 低（将来対応）:
  - **低-1** `MOVE_CATEGORY_DRIVE_IMPACT` を `MoveCategory` 型とつなぐ（`satisfies MoveCategory`）か、技のドメインの定数の置き場へ寄せる。
  - **低-2** `HIT_TYPE_FULL_ROW_VALUES` に `HitType` の型を付ける（綴りの誤りを型検査で拾えるようにする）。
  - **低-3** `materialize_drive_impact_test.go` の `TestM4312_Materialize_DriveImpact_FR301` の godoc は「同じ基底の通常のガード版(punish_counter)とは衝突しない」と書くが、テストが確かめているのはジャストパリィ(DI) とガード(DI) が衝突しないことである。godoc を本体に合わせる。

### 質問

- **Q-1** 完了報告 §2.2 / チェックリスト §3: スクリーンショット（`hit-type-1280.png` ・`hit-type-390.png`）は「開発者へ別途送った」とあり、リポジトリにも報告にも無い。不明: 開発者が受け取って確かめたかを、コード上からは判断できない。手動確認（高-6）の結果の欄に、受け取ったかどうかを書いてほしい。

## 良かった点

- 採用の SQL が値を 2 個に決め打ちしていた（`len(hitTypes) != 2` と `IN (?, ?)`）。これを Plan の実査で見つけ、値の数だけプレースホルダを組む形に直した。テストも「2 値目以降の PC 版が書ける」ことで固定している。区分を 4 値に広げるだけなら型検査もテストも緑のまま、採用がすべて失敗していたはずである。
- 対象外リスト（`checkMaterializeEligible`）が「足さないと既定で生成できてしまう」型であることを明記して足し、フロントの `PUNISH_COUNTER_HIT_TYPES` は区分の和から導く形にして写しを無くした。
- punishlist の `punishHitTypes` を手書きの写しから model の正典へ寄せ、1 か所の対応という指示書の要求を実体で満たした。
- エディタのボタンの E2E は「新しいボタンを DOM から外す前後で他 8 個の寸法が一致する」ことを主張しており、見た目の崩れを機械で検出できる形になっている。破壊確認では実際に 628.5px のずれで赤になった。
- E2E 全数で出た 1 件を、自分の spec が残したデータによる後続 spec への干渉と特定した。`afterAll` で消す形に直し、2 本を同じ順で回して確かめている。
- 推測で決めた名前（Go の定数名 ・短縮名）に「推測」と明記している。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- `make e2e` は別のプロセスが走行中のため回していない。完了報告 §5 の「着手後 2 回目」は空欄のまま（既知）。
- 完了報告 §6 ・§9 ・「■ 併せて更新が要るもの」の一部、progress-log の索引行、設計伝達レポートは Phase D の手順であり、まだ無いことを指摘の対象にしていない。

## 取り込み結果（自動トリアージ）

製造（`/ipf M43-12` の Phase C）が記入した。取り込みのコミットは `31b5ce7`（コード）と、完了報告 ・本節の更新（Phase D のコミット）。

| 指摘 | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 VAL-C17 ・VAL-C18 の godoc が 2 値のまま | **採用** | `validation/combo.go` を `model.AdoptablePunishHitTypes`（4 値）を指す形に、`update_with_key_change.go` の例を 4 値の間の変更に直した |
| 高-2 `parsePunishHitType` のコメント「(2 値)だけを受ける」 | **採用** | `isAdoptablePunishHitType`（4 値）を指す形に直した |
| 高-3 `types.ts` の `unclassifiedNodes` のコメント | **採用** | 「どちらのタブの区分（PC 系 4 値）にも属さない」に直した |
| 高-4 「8 値」の記述 7 か所 | **採用** | 数を書かない形（「値域に『不問』は無い」）に直した。`repository_test.go` の godoc は「M27-01 で 8 値・M43-12 で 9 値」。あわせて全数を grep し直し、`combo-list.ts:121`（「値域(8 値)の先頭へ」）も同じく直した。走査の結果 35 行のうち残りは、別の軸の 8 値（始動位置）・別の 2 値 ・歴史の記録（`ComboListFilters.test.tsx:538` は「当時の実測の記録」と明記）・M43-12 の新しい記述で、失効ではない |
| 高-5 `optionButtons.test.ts` の余白の記録 | **採用** | 「新規 9 ボタンで余白 1 ・編集で `(未指定)` が付くと 10 ボタンで余白 0。次に値を足すと編集時に上限を越える」を足した。旧の「余白 1 → 2」は M38-01 時点の記録として残した（同じ行の既存の書き方＝失効した記述を残して注記する、に倣った） |
| 高-6 開発者の手動確認 ・§3.3-7 の件数が無い | **採用（開発者の手番待ち）** | コードの欠陥ではなく完了の条件である。不採用ではないため、安全弁（「高」の不採用のエスカレーション）には当たらない。完了報告 §7 に確かめてほしい項目と SQL を置き、開発者に依頼した。結果が来たら §7 に書く |
| 中-1 段 (ii) の常設の検査 ・`go vet` ・lint ・typecheck:e2e の出力が無い | **採用** | Phase D の後（完了報告を書き終えた後）に全数を回し、出力を完了報告 §5 ・§9 に貼る（完了報告を入力に取る検査があるため、書いた後に回す手順） |
| 中-2 手動レーンの「登録して採用」は通常の値でロックする ・報告の表記の誤り | **一部採用** | 報告の表記を「このコンボを新規登録する」に直し、手動レーンを §3.3-6 の表と §8.4 に足した。**振る舞いは変えていない**——扱い（ロックを外す ／ 推定後に選ばせる ／ followup）は利用者の体験に関わるハード列のため、設計伝達レポート §4 で設計卓へ回した |
| 中-3 探す画面のインパクト始動の事前入力 ・title のテストが無い | **採用** | `PunishTree.test.tsx` に 3 本（両タブの事前入力 ・title）。`driveImpactStarter` を `false &&` で殺すと 3 本とも赤になることを確かめた |
| 低-1 `MOVE_CATEGORY_DRIVE_IMPACT` を `MoveCategory` 型とつなぐ | **不採用** | `MoveCategory` は `web/src/features/moves/types.ts` にあり、`web/src/constants/` から `@/features` を import している箇所は 0 件である（定数の層は機能の層に依らない）。つなぐと依存の向きが逆になる。値の同期はコメントで BE の `model.MoveCategoryDriveImpact` を指している |
| 低-2 `HIT_TYPE_FULL_ROW_VALUES` に型 | **採用** | `readonly HitType[]` にした |
| 低-3 FR301 のテストの godoc | **採用** | 本体（ジャストパリィ(DI) とガード(DI) が衝突しない）に合わせた |
| Q-1 スクリーンショットを開発者が受け取ったか | **回答** | 本セッションで開発者へ送る（完了の報告に添える）。受け取って確かめた結果は、手動確認（高-6）と一緒に完了報告 §7 に書く |

- **件数**: 高 6 ・中 3 ・低 3（全 12 件）。採用 11（高-1〜6 ・中-1〜3 ・低-2 ・低-3。高-6 は開発者の手番待ち、中-2 は一部採用）・不採用 1（低-1）。ほかに質問 1 件（Q-1）へ回答。
- **「高」の不採用は 0 件。**
- **再レビューの往復**: 0 回（未解消のまま停止した項目は無い）。

## 追補レビュー（(b) の実装・`git show HEAD`）

対象: `e1d1328`「確定反撃サーチからの新規登録で、ヒット種別をレシピの始動技から決める（開発者の選択 (b)）」。`ComboEditor.test.tsx` ・`PunishTree.test.tsx` を Vitest で単体実行し 111 本緑、`scripts/check-import-order.sh` は違反なしを確認した（E2E は走行中のため未実行）。

### 総評

(b) の実装は小さく、筋が良い。導出を `useMemo`（純粋な値）＋ 値が違うときだけ `setBasic` する `useEffect` に分けているため、ループは起きない（`prev.hitType === derived` なら同じオブジェクトを返す ／ 技の一覧の再取得で `movesQ.data` の参照が変わっても導出値が同じなら no-op）。キャラ変更はこの導線ではロックされている（`ComboEditorCharacterField` の `lockedReason`）ため、キャラ変更確認ダイアログや `applyCharacterChange`（`initialBasic(undefined, …)` で state の値を捨てる既存の挙動）との競合は実際には起きない。保存前の判定 ・`runCreate` の採用 ・トーストは `basic.hitType` ／ `adoptsAfterCreate` を見ており、導出値はそのまま payload に乗る（4 値のどれでも `isAdoptablePunishHitType` を通る）。古い state（`punishGuardType` 無し）の後方互換も保たれている。
「撤回済み・失効した記述がコードに残っている」は見当たらなかった（`PunishTree.tsx:119` の「始動技はプリフィルしない」は starterMoveId を渡さないことの記述として今も正しい ／ `parsePunishHitType` のコメントも正しい）。
指摘は、**レシピを空へ戻したときに導出値が戻らない**点（新しく書いたコメントと挙動が合わない ・離脱ガードの誤検知）と、**下げる方向（インパクト → 通常）のテストが無い**点の 2 つが中心。

### 推奨修正（優先度別）

- 高:
  - なし。

- 中:
  - **中-1 レシピを空へ戻すと、ヒット種別が直前の始動技から導いた値のまま残る（コメントと挙動が食い違い、離脱ガードを誤って立てる）**。`ComboEditor.tsx:391-392` は「レシピが空のあいだ ・技の一覧がまだ無いあいだは state の値のまま」と書くが、`punishDerivedHitType` は `autoStarterMoveId == null` で `null` を返し、effect は `null` のとき何もしない。⇒ 成り立つのは「最初にレシピを入れるまで」だけである。
    - 再現: 手動レーン（state＝`just_parry_punish_counter`）でレシピにドライブインパクトを 1 手足す → `drive_impact_just_parry_punish_counter` になる → その 1 手を消す。レシピは空だが欄はインパクトの値のまま。`formDirtyKey` は `basic.hitType` を含み、基準値（state の値）と違うため `isUnsaved = true` ——見た目は開いた直後と同じなのに、離脱で「保存していない変更」の確認が出る。ツリーのインパクトの始動技から来た場合（state＝インパクトの値）に通常の技を足して消したときも同じ。
    - 保存はレシピが空なら別の検証で止まる見込みのため、誤った値で採用される実害は無い（不明: 空レシピ＋仮登録の保存が通るかは未確認。通るなら空レシピのまま直前の導出値で採用されうる）。
    - 推奨: `punishGuardType != null && autoStarterMoveId == null` のときは state の値（`punishHitType`）へ戻す（技の一覧が未取得のとき＝`starter == null` は今のまま据え置く、と区別する）。あるいはコメントを「最初にレシピを入れるまで」へ直し、離脱ガードの誤検知を受け入れる旨を書く。いずれもテストを 1 本（足して消す → state の値 ・`isUnsaved` が立たない）。
  - **中-2 下げる方向（インパクトの値 → 通常の値）のテストが無い**。(b) で振る舞いが変わったのは手動レーンだけではない——ツリーのインパクトの始動技の下の「このコンボを新規登録する」（state＝インパクトの値）で、利用者がレシピの 1 手目を通常の技にすると、今は通常の値へ下がる。この方向を確かめるテストが単体 ・E2E ともに無い。
    - 「対照: 始動技がドライブインパクトでなければタブの通常の値のまま」（`ComboEditor.test.tsx:1372`）は state が通常の値で始まるため、導出が動いても動かなくても緑であり、導出の検証になっていない（「上げるだけで下げない」実装へ退行しても赤にならない）。
    - 推奨: state＝`drive_impact_just_parry_punish_counter`（ツリーのインパクト始動の形）＋ 技の category＝`normal` で 1 手足すと `just_parry_punish_counter` になり、その値で保存されるテストを足す。上の対照テストもこの形に置き換えると対照として意味を持つ。

- 低:
  - **低-1 タブの値の検査が正典表の外にもう 1 つある**。`ComboEditor.tsx:197-201` は `PUNISH_GUARD_TYPE_BLOCK || PUNISH_GUARD_TYPE_JUST_PARRY` と並べて検査しているが、タブの集合の正典は `PUNISH_HIT_TYPES_BY_GUARD`（`punish.ts` のコメント「対応の正典は本表の 1 か所」）。タブを足したときに片方だけ直る形である。`PUNISH_HIT_TYPES_BY_GUARD[x] !== undefined`（または `punishHitTypeForGuard(x) !== undefined`）で判定すれば 1 か所に寄る。
  - **低-2 state の `hitType` と `punishGuardType` の食い違いを見ていない**。例えば `punishGuardType: "block"` と `hitType: "just_parry_punish_counter"` が来ると、レシピを入れた時点で黙ってガードのタブの値へ書き換わる。渡す側は `PunishTree` の 1 か所で同じ `guardType` から作っており実害は無いが、`punishHitTypesForGuard(punishGuardType).includes(punishHitType)` でないときは `punishGuardType` を `null`（従来どおり固定）に落とすと、「遷移の state を信用しきらない」（`ComboEditor.tsx:596-597` の既存方針）と揃う。
  - **低-3 「事前入力」系のコメントに、それが初期値に過ぎないことが書かれていない**。`PunishTree.tsx:115`（「始動技がドライブインパクトなら、タブのインパクトの値を事前入力する」）と `ComboEditor.tsx:1517-1518`（`initialBasic` の「確定反撃サーチ経由(initialHitType あり)は従来どおりそちらが勝ち」）は失効ではないが、(b) の後は「レシピを入れるまでの初期値で、以後はレシピの始動技で決め直す（`punishDerivedHitType`）」が正しい読み方である。1 行ずつポインタを足すと、`driveImpactStarter` を渡す意味（空レシピのあいだの表示）が読み取れる。

### 良かった点

- 導出を純粋な `useMemo` に閉じ、effect は「違うときだけ書く」1 行にしているため、ループ ・再取得での無駄な再描画 ・依存配列の漏れが無い。
- 「技の一覧が未取得なら据え置く」（`starter == null` で `null`）を明示しており、一覧の取得前に通常の値へ倒して採用を誤らせる窓を作っていない。
- 古い state（`punishGuardType` 無し）を明示的に従来どおりへ落とし、そのことをテスト（「対照: タブが渡らない state」）で固定している。
- ロックを外さず（利用者に選ばせず）に済ませており、開発者の補足（インパクト始動なら確定でインパクト版）にそのまま沿っている。BE の materialize と同じ判定（`moves.category = drive_impact`、同期された定数 `MOVE_CATEGORY_DRIVE_IMPACT`）を使っている。
- 手動レーンを両タブ（`it.each`）で単体、ジャストパリィのタブで E2E（作成 ・採用の 204 ・BE に保存された値 ・探す画面に載ること）まで通しており、保存 ・採用の経路で値が合っていることを端から端まで確かめている。`PunishTree.test.tsx` も両導線で `punishGuardType` を検査している。
- テストのモックの型（`MockMove`）を足して `category` を返せるようにしており、`any` を持ち込んでいない。import 順も規約どおり（検査で違反なし）。

### 取り込み結果（自動トリアージ・追補）

製造（Phase C）が記入した。

| 指摘 | 採否 | 理由 ・対応 |
|---|---|---|
| 中-1 レシピを空へ戻しても導いた値が残る ・離脱の確認が誤って出る | **採用** | レシピが空なら遷移で渡された値（`punishHitType`）へ戻す形にした。技の一覧が未取得のときは据え置く（区別した）。コメントも直した。テスト「レシピを空へ戻すと遷移で渡された値へ戻り、キャンセルで確認が出ない」を足した（モックの RecipeBuilder に「空へ戻す」入口を足した）。戻す処理を止めるとこのテストが赤になることを確かめた |
| 中-2 下げる方向のテストが無い | **採用** | 意味の無かった対照テストを、「ツリーのインパクトの始動技から来ても、1 手目が通常の技ならタブの通常の値へ下がり、その値で保存される」に置き換えた。下げる方向を止める（インパクトでなければ null を返す）とこのテストが赤になることを確かめた |
| 低-1 タブの値の検査が正典表の外にある | **採用** | `punishHitTypesForGuard`（正典表から引く関数）で判定する形にし、`PUNISH_GUARD_TYPE_*` を並べた検査を消した |
| 低-2 state の区分とタブの食い違いを見ていない | **採用** | state の区分がそのタブの区分に入っていないときは、タブを null に落とす（従来どおり、state の値で固定）。対照のテストを 1 本足した |
| 低-3 「事前入力」系のコメントに、初期値に過ぎないことが書かれていない | **採用** | `PunishTree.tsx` の `goNewCombo` と、`ComboEditor.tsx` の `initialBasic` に 1 行ずつ足した |

- **件数**: 高 0 ・中 2 ・低 3（全 5 件）。採用 5 ・不採用 0。**「高」の不採用は 0 件。**
- **再レビューの往復**: 0 回。
