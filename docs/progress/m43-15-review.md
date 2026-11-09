# M43-15 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M43-15-punish-tree-lane-and-screen-fixes.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M43-15-review-checklist.md` v1.0.0 |
| 対象差分 | `git diff 9fa3186 HEAD`（HEAD＝`fea58d3`。20 ファイル ＋1391 −131） |
| 完了報告 | `docs/progress/M43-15-completion-report.md`（Phase A 時点。レビュー ・Phase D の欄は未記入） |
| レビュー日 | 2026-10-21 |

## 総評

最重要ゲート 5 点（レーンの照合 ・判定を 2 か所目に書かない ・もう一方のタブの PC 版 ・手動確認レーンの戻り ・② の撤去と集合の関係の固定）は、コードとテストの両方で満たされている。レーンの判定は Go に `comboLane` を 1 つ新設し、画面の `recipeLeadLane` と**同じ JSON のケース表を両側のテストが読む**形で突き合わせており、写しを持たない良い設計である。§4.5 の破壊確認は条件 ・土台 ・追加の絞り込み ・目印 ・集合の関係まで揃い、段 (ii) の Go ・Vitest ・E2E は `EXIT=` と件数つきで貼られている。
一方で、(1) 実装が変わったのに旧い記述が残っている箇所が 6 つある（DTO の godoc 2 つを含む）。(2) 空中技の始動技（ジャンプのレーンだけを持つ）では、指示書の前提「規則どおり `ground` にだけ出る」が成り立たず、レシピにジャンプが無いコンボはツリーのどこにも出なくなる。これが報告に書かれていない。(3) 開発者の手動確認 ・progress-log ・設計伝達レポート ・常設の検査は Phase D 待ちで、まだ無い。

## 設計準拠性レビュー結果

| # | 項目 | 評価 | 所見 |
|---|---|---|---|
| 1 | §3.3 の実査（照合の今の形 ・判定関数の在り処 ・値の集合 ・往復 ・振り分け ・影響テスト ・基準値） | ◎ | 報告 §1.1〜§1.8 に 8 項目すべてある。`registeredCombos` が照合を通らないことも確かめてあり（§1.2）、チェックリスト §1 の 4 項目目を満たす |
| 2 | §4.1 照合のレーン（`CHANGE-274` a の表どおり） | ○ | `lane.go` の `comboLane` は「2 手目が始動技 ・1 手目が `dash_forward` → dash ／ `jump_forward` ・`jump_neutral` → jump ／ それ以外 ground」。`service.go` pass 2 で `comboLane(...) != st.Lane` を除外している。後ろステップ ・後ろジャンプ ・ステップ無し ・3 手目の移動も ground（ケース表 12 件）。**ただし空中技の始動技については「ground にだけ出る」が成り立たない**（設計準拠性以外の指摘 H-2） |
| 3 | §4.1 同じ判定を 2 か所目に書き起こさない | ◎ | Go に関数が無かったため新設し（報告 §1.3）、`testdata/combo_lane_cases.json` を Go（`TestComboLane_SharedCases`）と画面（`lockedLead.lane-sync.test.ts`）が読む。画面も `isAnchoredRecipe` を `recipeLeadLane` の上に書き直し、画面の中でも規則は 1 か所。両側とも 0 件で素通りしない検査がある |
| 4 | §4.3 もう一方のタブの PC 版（§9.4-1 の決定＝(a) Go） | ◎ | `otherTabPunishHitTypes` は model の正典（`AdoptablePunishHitTypes` − `PunishHitTypesForGuardType`）から引き、値を写していない。「この相手技に採用済み」なら載せる。`TestScan_OtherTabPunishCounterHiddenUnlessAdopted` が両タブで未採用は出ない ・採用済みは出る ・別の相手技にだけ採用済みは出ない ・normal と未設定は出る、を主張する。guard_type は `Scan` の冒頭（:191）で許容値を確かめ済み |
| 5 | §4.2 手動確認レーンの戻り（§9.4-2 の決定＝(a) `focusLane=manual`） | ◎ | `PunishReturnNode` を共用体にし、`parsePunishReturnTarget` は manual なら相手技だけを要る。壊れた目印 3 種は `null`。`PunishTree` は保存なら目印の相手技の範囲（`data-punish-manual-for`）で行へスクロール ・フォーカス ・札、キャンセルなら「登録して採用」へフォーカス、見つからなければ何もしない。URL クエリだけでブラウザストレージは使っていない（`check-browser-storage-keys.sh` 緑をレビュー側でも確認） |
| 6 | §4.4 ② の撤去と集合の関係のテスト | ○ | 見出し ・枠 ・説明 ・`reusable` 区分 ・`SectionKey` を消し、① ・③ ・解除は残る。i18n のキーは元から無かった（直書き。報告 §1.6）。集合の関係のテストは、`PUNISH_COUNTER_HIT_TYPES` と比べると恒真になることに気づき、`HIT_TYPE_VALUES` から名前で独立に引いた（推測と明記）。**旧い記述が 2 か所残る**（H-1 c ・b） |
| 7 | 応答の形 ・スキーマ ・既存コンボ ・§5.20 の自動採用の契約 | ◎ | DTO のフィールドは不変。`migrations/` ・`docs/design/` ・`docs/handover/` ・`go.mod` ・`web/package.json` に差分無し。`ComboEditor.tsx` は注記だけ |
| 8 | §2.3 例外条項で直した既存テスト | ◎ | 報告 §3 の表に 6 件、1 件ずつ理由つき。レーンを区別しない振る舞いを前提にしたテストは無かったことも §1.7 に記録 |
| 9 | §5 のテスト（Go ・フロント ・E2E 1 本以上） | ◎ | E2E は `m43-15-punish-tree-lane.spec.ts` の A ・B ・B'。A は API と画面の両方で ground ／ dash を照合する |
| 10 | §4.5 破壊確認 3 つ（(1) は条件と土台） ＋ 戻した後の `git status --short` | ◎ | 5.1〜5.5 に赤の出力がある。5.6 で戻した後の出力は空 |
| 11 | §7.1-4 開発者の手動確認 | × | 報告 §6「未実施（依頼中）」。チェックリスト §6 の重大の基準に当たる。完了承認の前に要る（H-3） |
| 12 | 段 (ii) の全数（`rules-work-map` §1.1 ・§2.2） | △ | Go（`make test-go-debug` EXIT=0 ・FAIL 0 ・ok 71 ／ `-v` PASS 1996 ・SKIP 8 ・FAIL 0）、Vitest（EXIT=0 ・263 files ・3539 tests）、E2E（`make e2e` EXIT=0 ・490 passed ・✘ 0）、`go vet` EXIT=0。件数は基準値 ＋ 足した本数 − 直した期待で説明されている。**常設の検査（`check-artifact-integrity.sh` を 1 本目にした全数 ・§7.3 の 4 本）の EXIT が無い**。段 (i) の import-order は「違反なし」とだけ書かれ EXIT が無い（H-3） |
| 13 | §7.4 progress-log ・設計伝達レポート（§1 ・§4 ・§6） | × | `progress-log.md` に M43-15 の行が無い。`docs/handover/design-reports/` に M43-15 のレポートが無い。Phase D で書く予定と読めるが、未了（H-3） |
| 14 | 完了報告に Plan の承認（§9.4）の引用 | ◎ | 報告 §0 に `AskUserQuestion` の回答を逐語で引用。撤退条件に当たらなかった根拠も実査つき |
| 15 | `E-225`（新規ファイルに deletions が無いこと） | ◎ | `git diff --stat 9fa3186` で新規 5 本（`lane.go` ・`lane_test.go` ・`combo_lane_cases.json` ・E2E spec ・`lockedLead.lane-sync.test.ts`）は `+` だけ。deletions のある既存ファイルの消えた行は diff で全部読んだ。消えたテストは報告 §3 の表の 6 件と一致した |

### レビュー側で回したもの（参考。製造の記録の代わりにはならない）

```text
$ go test -count=1 ./internal/service/punishfinder/ ./internal/infra/migration/   → ok ／ ok（EXIT=0）
$ go vet ./internal/service/punishfinder/                                         → VET=0
$ bash scripts/check-import-order.sh          EXIT=0  違反なし
$ bash scripts/check-browser-storage-keys.sh  EXIT=0  違反なし
$ bash scripts/check-code-doc-refs.sh         EXIT=0  ベースラインから増えていない
$ bash scripts/check-enum-sync.sh             EXIT=0  ベースラインどおり
$ bash scripts/check-artifact-integrity.sh    EXIT=0  違反なし
$ bash scripts/check-md-emphasis.sh docs/progress/M43-15-completion-report.md   EXIT=0  検出 0 行
$ pnpm exec vitest run （lockedLead ×2 ・constants/punish ・features/punish/）   10 files ・184 tests passed
```

## 設計準拠性以外の指摘事項

### H-1 実装が変わったのに旧い記述が残っている（6 か所）【高】

動作は正しく、テスト ・lint ・型検査はどれも緑のままである。読む以外に見つける経路が無い。

| # | 場所 | 旧い記述 | 今の実装 |
|---|---|---|---|
| a | `internal/service/punishfinder/service.go:87-89`（公開 DTO `ComboNode.HitType` の godoc） | 「走査述語には**非関与**の出力投影のみ(M18-03b)。FE が 2 つの条件に使う」 | M43-15 から**走査の述語に関与する**（pass 2 の `otherTab[*c.HitType] && !adoptedHere` で行を載せない）。godoc に 3 つ目の用途 ・M43-15 を足す |
| b | `internal/service/punishlist/service.go:120-122`（公開 DTO `ComboNode.HasMaterializedVersion` の godoc） | 「③ …として **①・② と同じ段の見出しで**出す(M48-03 #10)」 | ② は M43-15 で消えた。「① と同じ段」へ直す（差分の外のファイルだが、本サブの変更で失効した） |
| c | `web/src/features/punish/components/PunishList.tsx:445` の JSX 注記 | 「① 反撃に転用可能なコンボ＝**パニッシュカウンター系でないもの**」 | `splitUnclassified` は PC 系の値を見なくなり、PC 系の行も ① へ入る（報告 §2.4 ・`PunishList.test.tsx` の「② の枠は描かない」テストがそれを主張している）。同ファイル :71 の `convertible` の doc は直してあるのに、こちらは直っていない |
| d | `internal/service/punishfinder/service.go:326` | 「pass 2: 孫コンボを **1 回のクエリ**で取得し、始動技ノードへ割り当てる」 | `FindStepsForCombos` が 2 本目のクエリとして加わった。割り当てにレーンの一致と、もう一方のタブの PC 版の除外という 2 つの条件が加わったことも、この見出しの注記に無い |
| e | `internal/service/punishfinder/lane_test.go:13` ・`testdata/combo_lane_cases.json` の `_comment` | 「画面の **`lockedLead.test.ts`** と同じ表」「`web/src/features/combo/lockedLead.test.ts` の recipeLeadLane」 | 表を読むのは **`lockedLead.lane-sync.test.ts`** である。`lockedLead.test.ts` は実在するが表を読まないため、ファイルが在るのに中身が違い、`check-code-doc-refs.sh` でも見つからない。後任が規則を直すとき、違うファイルを開く |
| f | `web/src/pages/PunishSearchPage.tsx:61` | 「★M43-14: **成立ツリーから**新規登録して戻ったときの目印」 | 手動確認レーンの「登録して採用」の戻りも同じ目印を運ぶ（`focusLane=manual`）。M43-15 の 1 行を足す |

### H-2 空中技の始動技では「`ground` にだけ出る」が成り立たない。報告に無い【高】

- `buildStarters`（`service.go:442-482`）は、空中技（`IsAerial`）の始動技に **jump のノードしか作らない**（ground ・dash は `grounded := !sm.IsAerial` が条件）。地上技では dash の slack（`adv - dash_forward.total`）が `adv` より小さいため、dash が成り立てば ground も必ず成り立つ。⇒ **地上技なら、レシピが始動技から始まるコンボは必ず ground のノードに出る。空中技にはその受け皿が無い。**
- ⇒ レシピが `[j.強K, …]` で始まり、ジャンプの移動を持たないコンボ（`M43-13` より前に作った跳び込み ・**今も通常の新規登録で普通に作られる形**）は、M43-15 から**確定反撃サーチのツリーのどこにも出ない**。M43-14 までは jump のノードに出ていた。
- **この相手技に採用済みの行も消える。** 採用（`combo_punishes`）は外れず、マイリストからは解除できるため、checklist §6 の「解除できなくなる」には当たらない。それでも探す画面では、採用済みの行が見えなくなる。
- 指示書 §4.1 は「規則どおり `ground` にだけ出る。これは仕様である」と書き、§9.1 は推測で移動を足すことを禁じている。実装はこの規則に従っている。**ただし指示書が書いた帰結（ground に出る）が空中技では起きないため、指示書の前提が実装の実態と食い違う。** 報告 §1.7 ・§2.5 判断 2 ・§3 の Go のテストはどれもこの場合を扱っていない（`TestScan_CombosMatchJumpLane` は「612 が jump に出ない」ことだけを見ており、どこにも出なくなることには触れていない）。
- **求めること**: (1) 完了報告 §1.7 ・§2.5 と設計伝達レポート §1 に、この帰結を書く。(2) 利用者に見える変化であり `roles-and-routing` のハード列（ユーザー体験）に当たるため、開発者に確かめる。選択肢＝(a) 今のまま（どこにも出ない。リリースノートの原稿に 1 行書く）／ (b) 空中技の始動技に限り、ジャンプの移動を持たないレシピを jump に付ける（§9.1 の「推測で足す」に当たるかは設計卓の判断）／ (c) 別の扱い。**コードを変える必要があるかは判断の結果による。記録と確認は M43 の完了前に必須。**

### H-3 完了のゲートが未了（Phase D 待ち）【高】

- §7.1-4 の**開発者の手動確認が未実施**（報告 §6）。チェックリスト §6 の重大の基準に当たる。
- `docs/progress/progress-log.md` に **M43-15 の索引行が無い**（`AGENTS.md` §8。サブ完了時に必須）。
- **設計伝達レポートが無い**（§7.4。§1 の as-built ・§4 のリリースノートの原稿 ・§6 の CHANGE の原稿）。H-2 の記録もここに入る。
- 段 (ii) の**常設の検査**（`check-artifact-integrity.sh` を 1 本目にした全数）と §7.3 の 4 本（`check-import-order` ・`check-browser-storage-keys` ・`check-code-doc-refs` ・`check-enum-sync`）の `EXIT=` が報告に無い（§8 は「Phase D の後に記入」）。段 (i) の import-order も「違反なし」とだけ書かれている。`rules-work-map` §2.4 に従い、**出力が無いものは確かめていないものとして扱う**。レビュー側で回した結果は上に載せたが、製造の記録の代わりにはならない。完了報告を入力に取る検査（`check-progress-log-index.sh` 等）は、報告を書き終えた後にもう一度回すこと。

### その他

- **M-1（中）③ の番号の確認**：報告 §7 で、② を詰めずに ① ・③ のまま残したことの確認を求めている。指示書 §4.4「① と別枠（③）は今のまま」に従った判断で妥当だが、利用者に見える番号の飛び（① の次が ③）であり、開発者の回答が要る。手動確認（H-3）と同じ手番で聞くとよい。
- **L-1（低）`FindStepsForCombos` は全ステップを引く**：照合に要るのは 1 手目と 2 手目だけだが、自キャラの該当コンボの全ステップを `IN (?,…)` で取る。今の規模では問題にならない。コンボ数が大きくなったときの行数とプレースホルダの数（SQLite の上限）は、将来の計測で見る候補にする。
- **L-2（低）E2E A のガードのタブの主張が条件つき**：`if (blockNode?.starters.some(...ground))` の中だけで主張しており、前提が成り立たなければ黙って何も主張しない。Go のテストが同じ内容を両タブで固定しているため実害は無い。条件が成り立ったかを `test.info().annotations` に残すか、前提を `expect` にするとよい。
- **L-3（低）§4.4 の集合の関係は画面の側だけが固定する**：Go の側（`punishlist` の `punishHitTypes` ・model の `punishTabs`）にも同じ型の恒真がある。Go で PC 系の値を足しタブへ入れ忘れても、列挙の同期（`check-enum-sync.sh`）を経て画面のテストが赤になる経路はあるが、Go 単体では検出しない。将来の候補。
- **L-4（低）`model/move.go` の注記の非対称**：`MoveCodeJumpNeutral` には「M43-15 から BE も名指しする（`leadMovementLanes`）」を足したが、同じ map が名指しする `MoveCodeDashForward` ・`MoveCodeJumpForward` の注記には、この使い手が載っていない。両者は「BE は名指ししない」とは書いていないため失効ではない。使い手の一覧として揃えるとよい。
- **L-5（低）札は同じコンボ id の行すべてに出る**：報告 §2.5 判断 5 に開示済み。成立ツリー（M43-14）と同じ持ち方であり妥当。部品テスト「保存して戻ると…」は札の数を `> 0` でしか見ていないが、フォーカスの位置を相手技 20 に限って主張しているため十分である。
- 規約面：`fmt.Errorf("...: %w")` で wrap ・godoc あり ・`any` 無し ・import 順 OK ・新規依存なし ・`console.log` 無し。推測で決めた名前（`PUNISH_RETURN_LANE_MANUAL` ・PC 系の定義 ・テスト名）には「推測」と明記してある（§9.2）。

## 推奨修正（優先度別）

- 高（M43完了前に修正必須）:
  - **H-1**：旧い記述 6 か所を直す（a `ComboNode.HitType` の godoc ／ b `punishlist` の `HasMaterializedVersion` の godoc ／ c `PunishList.tsx:445` の ① の注記 ／ d `service.go:326` の pass 2 の注記 ／ e `lane_test.go:13` ・JSON の `_comment` のファイル名 ／ f `PunishSearchPage.tsx:61`）。
  - **H-2**：空中技の始動技で、ジャンプを持たないレシピのコンボ（採用済みを含む）がツリーから消えることを、完了報告と設計伝達レポート §1 に記録し、開発者に扱いを確かめる。リリースノートの原稿（§4）にも反映する。
  - **H-3**：開発者の手動確認（§7.1-4 の 4 点）・progress-log の索引行 ・設計伝達レポート（§1 ・§4 ・§6）・常設の検査の全数と §7.3 の 4 本の `EXIT=` を、完了報告に揃える。
- 中（M44着手と並行可）:
  - **M-1**：③ の番号（詰めるか）の開発者確認。
- 低（将来対応）:
  - L-1 `FindStepsForCombos` の取得範囲 ／ L-2 E2E A の条件つきの主張 ／ L-3 Go の側の集合の関係 ／ L-4 `move.go` の使い手の注記を揃える。

## 良かった点

- **判定を 2 か所に書く代わりに、ケース表を 1 つにした。** Go と画面のテストが同じ JSON を読むため、片方だけ直すともう片方が赤になる。写しを持たずに、言語をまたいだ同期を機械で守れている。画面の側でも `isAnchoredRecipe` を `recipeLeadLane` の上に組み直し、画面の中でも規則が 1 か所になった。
- **§4.4 のテストが恒真になる罠に気づき、独立な定義（`HIT_TYPE_VALUES` の名前）から引いた。** 推測であることも明記している。破壊確認 5.5 で、1 本目の赤は既存の「9 値」テストであり、本サブの主張は 2 本目である、と区別して書いている点も誠実である。
- **「このタブで採用済み」を「この相手技に採用済み」と読み替えた根拠**（採用はガード種別を持たない ・`Adopted` と同じ判定 ・画面の解除ボタンが出る条件と一致）を示し、「別の相手技にだけ採用済み」の境界までテストした（626 ・627）。
- 破壊確認は求められた 3 つ（(1) は条件と土台の 2 つ）に加え、もう一方のタブの絞り込みも自発的に壊して確かめた。戻した後の `git status --short` も毎回取っている。
- 段 (ii) の基準値を `git archive` の木で取り直した（作業木で取った初回は実装の途中の編集を拾ったため捨てた）。件数の増減を 1 本単位で説明できている。
- 手動確認ノードのフォーカスの探索範囲を `data-punish-manual-for` で目印の相手技に限った。同じコンボが複数の相手技に登録されうる場合まで、部品テスト（相手技 20 ・21 に同じ登録）で押さえている。
- `MoveCodeJumpNeutral` の「BE は名指ししない」の失効や、`ComboEditor.tsx` の注記の失効を、自分から見つけて直している（H-1 の残りは、この姿勢の延長で拾える範囲である）。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 段 (ii) の全数（Go 全数 ・Vitest 全数 ・E2E 全数）はレビュー側で再実行していない。完了報告に貼られた出力で判定した。レビュー側で回したのは「レビュー側で回したもの」に挙げた範囲だけである。
- H-2 の「空中技の始動技で、ジャンプを持たないコンボがどれだけ在るか」は、利用者のデータに依る。seed にコンボは無く（`migrations/` に該当なし）、件数は判断できない。
- 不明: 指示書 §4.1 の「`ground` にだけ出る」が、空中技の始動技を想定していたかは判断できない（H-2 で設計卓 ・開発者へ回す）。

---

## 取り込み結果（自動トリアージ）

製造（`/implement_plan_full` Phase C）が追記した。取り込みのコミット＝`e61fc5b`。**「高」の不採用は 0 件。** 再レビューの往復は 0 回（上限 2）。

| 指摘 | 採否 | 理由 ・したこと |
|---|---|---|
| **H-1** 失効した記述 6 か所 | **採用** | a `ComboNode.HitType` の godoc（BE も載せるかの条件に使う旨を足した）／ b `punishlist` の `HasMaterializedVersion` の godoc（② に詰めた形へ）／ c `PunishList.tsx` の ① の注記（「PC 版がまだ作られていないもの」・PC 系の行が来たらここに入る旨）／ d pass 2 の「1 回のクエリ」→「2 回」／ e `lane_test.go` ・JSON の `_comment` を `lockedLead.lane-sync.test.ts` に ／ f `PunishSearchPage.tsx` に手動確認レーンの目印を足した。あわせて「③」を grep で全数拾い、`punish.ts` ・`types.ts` ・`m18-03b` の spec の記述を直した（中の取り込みと同じ手番） |
| **H-2** 空中技の始動技で、ジャンプを持たないレシピがツリーから消える | **採用（開発者の決定）** | 開発者へ具体例（ジャンプ強P ・ジャンプ強K ・垂直ジャンプ強K の 73 行、ケンの昇龍拳など硬直 39F 以上の 8 技の下）を示して確かめた。回答＝**「ジャンプ経由に出す」**。`lane.go` の `laneMatches`＝jump のノードは comboLane=ground のレシピも受ける。`comboLane`（規則そのもの）は画面と同じまま。テスト＝`TestScan_CombosMatchJumpLane` の [始動技] は jump に出るへ期待を直し、[前ステップ, 始動技] は出ないを足した。E2E C を足した。**指示書 §4.1 ・§9.1 と違う判断として設計伝達レポート §2 に挙げる** |
| **H-3** Phase D 待ち（手動確認 ・索引行 ・設計伝達レポート ・常設の検査） | **採用** | 手順どおり Phase D で行う。開発者の手動確認は依頼中 |
| **M-1** ③ の番号 | **採用（開発者の決定）** | 回答＝**「③ を ② に詰める」**。見出し ・前置き ・注記 ・テスト ・`m18-03b` の spec を ① ・② に。`DES-005` §5.21 の番号の変更は CHANGE の原稿に書く |
| **L-1** `FindStepsForCombos` が全ステップを引く | **不採用** | 既存の関数を使い回す方が、ステップの読み方（`scanStep`）を 1 か所に保てる。引くのは自キャラの、ツリーに出る始動技のコンボだけで、量は小さい |
| **L-2** E2E A のガードのタブの主張が `if` の中 | **採用** | 条件つきの主張を外し、両タブの対称は Go のテストが持つ旨を注記した |
| **L-3** Go の側に PC 系の値とタブの集合の関係の検査が無い | **不採用** | Go は `punishTabs` が 4 値の唯一の表で、`AdoptablePunishHitTypes` ・`punishHitTypes` もそこから作る。② 再利用可能（PC 系 ∩ 区分不明）を作っていたのは画面であり、画面のテスト（`punish.test.ts`）が固定する |
| **L-4** `move.go` の注記の使い手 | **採用** | `MoveCodeDashForward` ・`MoveCodeJumpForward` にも `leadMovementLanes` を書いた |
