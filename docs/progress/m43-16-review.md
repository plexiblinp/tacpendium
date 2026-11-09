# M43-16 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M43-16-combo-damage-range-all-paths.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M43-16-review-checklist.md` v1.0.0 |
| 対象差分 | `git diff 15d52a5 HEAD`（HEAD＝`9047c9d`。コミット 4 本） |
| 完了報告 | `docs/progress/M43-16-completion-report.md`（§6・§9・「■ 併せて更新が要るもの」は Phase C/D で埋める予定のプレースホルダ。§7 の手動確認は開発者待ち） |
| レビュー日 | 2026-11-02 |

## 総評

`damage` の 0〜99999 を、サーバ（`VAL-C19`）・CSV の取り込み・確定反撃のパニッシュカウンター版の生成（materialize）の 3 経路に揃えた。値域の正本は `model.MinComboDamage` / `MaxComboDamage` にあり、画面の写しは Go の同期テストが固めている。最重要ゲートは 4 つ（全経路で範囲が効く・コードが `VAL-C19` で先例に揃っている・画面の振る舞いが不変・同期をテストが固めている）で、すべて満たしている。`combos.damage` を書く SQL は `InsertCombo`（呼び元 3 つ）と `UpdateMetadata`（呼び元 1 つ）だけであることを自分でも grep で確かめ、完了報告 §2.2 の経路表と一致した。materialize が検証を通らずに書いていた穴（§9.3-2）は、開発者が選んだ案 A のとおり INSERT の前で止めている。
指摘は 3 つ。(1) materialize の契約を述べた godoc とハンドラのコメントが「400 は `VAL-C15`（本登録だけ）」のまま残っている（高）。(2) 完了報告の段 (ii) に常設の検査（`check-*.sh`）の出力が無い（中）。(3) テストの小さな穴と報告の体裁（低）。重大（§6）に当たるものは無い。

## 設計準拠性レビュー結果

### 総合評価

| 観点 | 評価 | 要旨 |
|---|---|---|
| 規則（`VAL-C19`）の中身と番号 | ◎ | 0〜99999・NULL はスキップ・ERROR・field `damage`・文面の末尾 `(現在: <値>)`。`VAL-C13` の形に揃っている |
| 経路の網羅 | ◎ | POST・識別キーを変える PUT・PATCH（本登録のまま／仮登録のまま）・昇格・materialize・CSV（プレビューと確定）。SQL の書き込み元を grep し直しても漏れは無い |
| Plan の決定どおりか | ◎ | §9.4-1 (a)・§9.4-2 (a)・§9.3-2 案 A・CSV のコード `VAL-C19` の 4 点が実装と一致する |
| 画面の振る舞いが不変か | ◎ | `schema.ts` は定数の参照に置き換えただけで、`schema.behavior.test.ts` は変更なし |
| 定数の同期 | ◎ | `position_sync_test.go` の先例どおり、Go のテストが TS のファイルを読んで突き合わせる |
| 訳文（`CHANGE-284` の形） | ◎ | `ja` は空文字（サーバの文面）、`en` は値を差し込んだ訳文。`VAL_PATTERNS` に `CURRENT_AT_END` を足している |
| 失効記述の掃除 | △ | 4 か所は直した。materialize の契約の記述 2 か所が旧のまま（高-1） |
| 段 (ii)・報告 | ○ | Go（debug）・Vitest・E2E は EXIT と件数がある。常設の検査の出力が無い（中-1） |

### チェックリスト §1 規則と経路

| 項目 | 判定 | 根拠 |
|---|---|---|
| §3.3-1 で §1.1 の事実を今の HEAD で取り直しているか | OK | 完了報告 §3-1 に 4 点が行番号付きで書かれている（`schema.ts:57`・`validation/combo.go:471`・`csvcore/validate.go:152`・`000001_init_schema.up.sql:55`） |
| §3.3-5 の経路の表があり、全経路で検証が走るか。§9.3-2 で止めたか | OK | 完了報告 §2.2。`grep -rniE 'insert into combos\|update combos' internal` で書き込み元を確かめた。damage を書くのは `repository.go:498`（`InsertCombo`。呼び元は `service.go:408`・`update_with_key_change.go:218`・`materialize.go:409`）と `repository.go:1377`（`UpdateMetadata`。呼び元は `update_metadata.go:165`）だけで、表と一致する。materialize の穴は Plan で示され、案 A で実装されている（§1.1） |
| `VAL-C19` の境界（-1・0・99999・100000・空）のテストがあるか。空を `VAL-C15` のまま扱っているか | OK（軽微あり） | `m43_16_damage_range_test.go`。4 値 × 本登録/仮登録 × Create/PATCH、PUT、昇格、materialize ×3。空は `TestM4316_Create_EmptyDamage_IsNotC19` が見ていて、本登録だけ `VAL-C15` が出ることを固めている。空は Create と CSV でしか見ていない（低-1） |
| CSV の -1・100000 がエラーで取り込まれず、0・99999 が通るか | OK | `csvcore/m43_16_damage_range_test.go`（本登録/仮登録 × 4 値。文面・`Summary.Error`・往復した値を見る）。確定は `import.go:243` が `comboSvc.Create` を呼ぶので、サービス層の `VAL-C19` も効く |

### チェックリスト §2 画面・定数・訳文

| 項目 | 判定 | 根拠 |
|---|---|---|
| 画面の振る舞いが不変で、`M53-08` の表の期待を書き換えていないか | OK | 差分に `schema.behavior.test.ts` は無い。`schema.ts` は `optInt(0, 99999)` → `optInt(MIN_COMBO_DAMAGE, MAX_COMBO_DAMAGE)` だけ。関連する Vitest 16 ファイル・252 件をレビュー側でも回し、全件 passed |
| 範囲の値が画面とサーバ・CSV で同じであることを固めるテストがあるか。置き場は §4 の規約に合うか | OK | `internal/model/combo_damage_sync_test.go`（Go ⇔ TS）・`csvcore` の `TestM4316_DamageRangeUsesModelConstants`（CSV ⇔ model）・`combo-damage.test.ts`（schema ⇔ 定数）。置き場は `web/src/constants/`（`AGENTS.md` §4）。数値なので `check-enum-sync.sh` の対象外で、Go 側のテストで固める型は先例どおり |
| `VAL-C19` の訳文が `CHANGE-284` の形か | OK | `errors.val.VAL-C19`・`errors.valDetail.VAL-C19.current` は `ja` が空文字、`en` が訳文。`api-error-message.test.tsx` の「ja は 1 字も変えない」「en は値を差し込む」の 2 つの表に C19 が入っている |

### チェックリスト §3 破壊確認・全数・ドキュメント

| 項目 | 判定 | 根拠 |
|---|---|---|
| §4.4 の破壊確認 3 つ（1 か所ずつ・戻した後の `git status --short`） | OK | 完了報告 §4。3 つとも赤の出力が逐語で貼られ、「戻した後の `git status --short` は空」と書かれている。★空の出力そのもの（コマンド行）は貼られていない（低-2 にまとめた） |
| 段 (ii) の全数がコマンド自身の出力で貼られているか（`E-125`） | 軽微→中 | Go（`make test-go-debug` EXIT=0・FAIL 0・ok 73）・Vitest（EXIT=0・3821 passed）・E2E（EXIT=0・500 passed）はある。**常設の検査（`check-artifact-integrity.sh` を 1 本目に全数）の出力が 1 本も無い**（中-1） |
| 開発者の手動確認（§7.1-4）が完了報告にあるか | 保留（開発者待ち） | §7 に確認手順 3 点は書かれていて、結果は未記入。製造の欠陥ではないが、**完了承認の前提条件**（チェックリスト §6「手動確認が無い」）なので、結果が記録されるまで承認は保留 |
| `migrations/`・`docs/design/`・`followup-backlog.md` を変えていないか | OK | `git diff --stat 15d52a5 -- migrations docs/design docs/handover` は空 |
| 完了報告に Plan の承認（§9.4）が引用されているか。`progress-log.md` へ索引行が追記されているか | 引用は OK／索引は保留 | §1.1 に 5 行の表がある。`check-progress-log-index.sh` は今 EXIT=1（`m43-16` が progress-log に現れない）。Phase D で追記する予定と読めるが、追記後に再確認が要る（低-3） |

### `git diff --stat 15d52a5`（教訓 `E-225`）

新規ファイル 6 本（`combo_damage_sync_test.go`・`m43_16_damage_range_test.go` ×2・`combo-damage.ts`・`combo-damage.test.ts`・完了報告）は、すべて追加行だけで削除行は 0。削除 18 行は既存ファイルのコメントの置き換えと `materialize.go` の分岐の組み直しで、diff を読んだ限り消えたロジックは無い。materialize は「本登録なら `VAL-C15`、その中で `HasError` ならロールバック」から「`VAL-C19` → 本登録なら `VAL-C15` → `HasError` ならロールバック」に組み直しただけで、`VAL-C15` 側の振る舞いは変わらない。

## 設計準拠性以外の指摘事項

- **コーディング規約**: 定数化（§4 共通）・godoc・`fmt.Errorf` の wrap は既存のまま。`console.log` / `fmt.Println` の追加は無い。import 順は `check-import-order.sh` EXIT=0。
- **命名**: `CodeC19DamageRange`・`validateC19DamageRange`・`ValidateDamageRange`・`DamageRange`・`MIN_COMBO_DAMAGE` はいずれも既存の C13 系・`MAX_POSITION_MASS` の命名に揃っている。
- **設計（単一の判定）**: materialize は `ValidateDamageRange` を通して同じ 1 本の判定を呼び、条件を写した 2 本目を書いていない。`ValidateRequiredForPublished` と同じ形で良い。
- **セキュリティ・依存**: 新規依存なし。値域の追加で受け付ける入力は狭くなるだけで、広がる面は無い。
- **ロケールの並び（体裁）**: `comboImport.val` では `VAL-C13` → `VAL-C19` → `VAL-C15`、`errors.val` では `VAL-C13` → `VAL-C19` → `VAL-C14` の順で、番号順になっていない（低-4）。
- **materialize の文面（UX の注記・修正不要）**: 範囲外で止めたときの「(現在: N)」は生成物の計算値で、基底の値ではない（例: 基底 99999 なら 100000 以上の値が出る）。利用者は「基底のダメージを下げる」と読み取る必要がある。設計伝達レポート §4 の影響の見立てに一言あると後任が迷わない（指摘には数えない）。

## 推奨修正（優先度別）

- 高（M43完了前に修正必須）:
  - **高-1 materialize の契約を述べた記述が「400 は `VAL-C15`（本登録だけ）」のまま残っている（失効記述）**
    - `internal/service/combo/service.go:281-283`（`Service.Materialize` の godoc）: 「生成物は本登録になりうるため VAL-C15（…2 欄）が掛かる。⇒ 検証エラーは err ではなく結果で返し」。M43-16 からは `VAL-C19` も掛かり、しかも**仮登録の生成物でも 400 になる**。今の文を読むと「仮登録の基底からの生成は検証エラーにならない」と受け取れる。
    - `internal/api/combo/materialize_handler.go:69-72`: 「VAL-C15（本登録の必須欄）は ERROR であり、生成を止める」。`vres.HasError()` の分岐は、今は `VAL-C19` でも通る。
    - 直し方: 両方に「★M43-16: `VAL-C19`（ダメージの値域 0〜99999。仮登録の生成物にも当てる）も同じ結果で返る」を 1 行ずつ足す。godoc は「VAL-C15 が掛かる」を「VAL-C15（本登録のみ）と VAL-C19（仮登録にも）が掛かる」に書き換えるのが望ましい。あわせて `materialize.go:18-19` の処理順「ダメージ計算 → combos INSERT」に「→ 検証（VAL-C19・本登録なら VAL-C15。ERROR なら 400）」を挟むと、godoc と本体の並びが揃う（この行の抜けは `VAL-C15` の時代からあったが、同じ節を直すなら一緒に）。
    - 高に置く理由: 動作は正しく、テスト・lint・型検査はすべて緑のままなので、人が読む以外に見つける経路が無い。次に materialize に触るサブは、このインタフェースの godoc を契約として写す。
- 中（M44着手と並行可）:
  - **中-1 完了報告 §5 に、常設の検査（段 (ii) の「常設の検査」行）の結果が無い**
    - `docs/progress/M43-16-completion-report.md` §5: 指示書 §7.3 は「`check-artifact-integrity.sh` を最初に、`check-*.sh` の全数（`check-enum-sync.sh`・`check-ui-japanese-literals.sh` を含む）」を求め、`rules-work-map.md` §2.2 も段 (ii) の必須行としている。§8.2 が `check-code-doc-refs.sh` に触れている以外、コマンドも EXIT も無い。§2.4 の基準で「確かめていないもの」に当たる。
    - レビュー側で回した結果（参考。リリース系 5 本を除く 21 本）: `check-progress-log-index.sh` だけが EXIT=1（低-3 の未追記が原因）、残る 20 本は EXIT=0。
    - 直し方: Phase C の後に、`bash scripts/check-artifact-integrity.sh > …; echo "EXIT=$?"` を 1 本目に、全数の EXIT をコードブロックで §5 に貼る。`check-progress-log-index.sh` は progress-log への追記の**後に**回し直した値を貼る（`rules-work-map.md` §2.2 の注記）。
- 低（将来対応）:
  - **低-1 空（NULL）の境界は Create と CSV でしか見ていない**: `internal/service/combo/m43_16_damage_range_test.go`。指示書 §5 の表は「境界（…・空）× 経路」。PATCH の present+null（NULL クリア）で `VAL-C19` が出ないこと・本登録なら `VAL-C15` が止めることを `TestM4316_UpdateMetadata_*` に 1 ケース足すと、表が埋まる。PUT は Create と同じ `ValidateComboForCreate` を通るので省略してよい。
  - **低-2 破壊確認の「戻した後の `git status --short`」がコマンドの出力として貼られていない**: 完了報告 §4 冒頭は散文で「空」と書いているだけ。指示書 §4.4-4 は「貼る」なので、`$ git status --short; echo "EXIT=$?"` と空の出力を 1 か所にまとめて貼る。§3.3-7（段 (ii) の着手前の基準値を回していない）も、「回していない」と明記しているので嘘は無いが、Vitest 3821 件・E2E 500 件の増減の根拠が無い。次のサブからは基準値を取ること。
  - **低-3 `progress-log.md` の索引行が未追記で、`check-progress-log-index.sh` が EXIT=1**: Phase D で追記する予定と推定する（AGENTS.md §8＝`implement_plan_full` Phase D）。あわせて設計伝達レポート（指示書 §7.4。`docs/handover/design-reports/` に `m43-16` のファイルはまだ無い）と、完了報告 §6・§9・■節を埋めた後に、`check-progress-log-index.sh`・`check-md-emphasis.sh` を回し直すこと。
  - **低-4 ロケールのキーの並びが番号順でない**: `web/src/locales/ja.json` / `en.json` の `comboImport.val`（C13 → C19 → C15）と `errors.val`（C13 → C19 → C14）。`VAL-C15` / `VAL-C14` の後ろへ移すと、後で探しやすい。機能への影響は無い。

## 良かった点

- **撤退条件を正しく踏んだ**: 経路を「受け取る側まで」数えて materialize の穴（サーバが damage を計算して書き、検証を 1 つも通っていない）を見つけ、実装を進めずに Plan で案を並べて開発者に決めてもらった。指示書 §9.3-2 の想定どおりの動きである。
- **書き込み元を SQL から数えた**: `insert into combos` / `update combos` を grep して、`InsertCombo` の呼び元 3 つと `UpdateMetadata` の呼び元 1 つに経路を還元した。レビュー側でも同じ結果を再現できた。
- **判定を 1 本に保った**: materialize に条件を写さず `ValidateDamageRange` を入口にし、`VAL-C15` と同じ「tx の内側・INSERT の前・ロールバック 1 か所」に並べた。
- **同期テストが 3 層ある**: Go ⇔ TS（Go のテスト）、CSV ⇔ model、schema ⇔ 定数。破壊確認 3 で `schema.behavior.test.ts` まで赤になることを示し、「schema が定数を参照している」ことの証拠にしている。
- **破壊確認の補足が正直**: 上限 +1 では materialize のテストが赤にならない理由（生成物は 99999 + 加算のため）を自分から注記している。
- **失効記述の自己走査**: `VAL-C15` の「範囲は C04/C05/C10/C13 の持ち場」や csvcore の「ダメージは見ない」など、4 か所の旧記述を grep で見つけて直している（高-1 の 2 か所は、この走査の語〔範囲・上限・99999〕に掛からない形の記述だった）。
- **新規のテストファイルを作った**（`E-225`）ので、diff で既存の行が消えていないことを確かめやすい。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- レビュー側で回したもの: `go test -count=1 ./internal/service/combo/ ./internal/service/comboio/... ./internal/service/validation/... ./internal/model/...`（EXIT=0）、Vitest の関連 16 ファイル（252 passed）、`scripts/check-*.sh` のうちリリース系を除く 21 本（`check-progress-log-index.sh` のみ EXIT=1）。Go の全数・Vitest の全数・E2E の全数は回していない（完了報告の値を採った）。
- 開発者の手動確認（指示書 §7.1-4）は未実施で、本レビューでは代替できない。完了承認はその記録を待つ。
- 不明: 完了報告 §6・§9・■節・progress-log・設計伝達レポートは Phase C/D で埋める前提と理解したが、その内容は本レビューの対象外で判断できない。

---

## 取り込み結果（自動トリアージ）

製造担当（`/implement_plan_full` Phase C）が 2026-11-02 に記入。取り込みのコミットは `c572288`。指摘は高 1 ・中 1 ・低 4 ＝全 6 件。採用 6 件（うち低-2 は一部採用）・不採用 0 件。**「高」の不採用は 0 件。** 再レビューの往復は 0 回。

| ID | 採否 | 理由 ・直したもの |
|---|---|---|
| 高-1 | **採用** | `internal/service/combo/service.go`（`Service.Materialize` の godoc）・`internal/api/combo/materialize_handler.go` に「`VAL-C19` も同じ 400 で返す ・仮登録の生成物にも掛かる」を足し、`internal/service/combo/materialize.go` の処理順の godoc に検証の手順を挟んだ。★あわせて画面側の 3 か所（`web/src/features/punish/materializeError.ts:10` ・`PunishList.tsx:162` ・`internal/model/api_error.go:126`）を読んだ。いずれも M31-01 の経緯（400 が増えた理由）を述べた記述で、契約を「`VAL-C15` だけ」と言い切っていないため直していない |
| 中-1 | **採用** | 完了報告 §5.1 に常設の検査の全数（`check-artifact-integrity.sh` を 1 本目）の `EXIT=` を貼る。完了報告 ・索引行 ・設計伝達レポートを書いた後に回した値を貼る（Phase D の後） |
| 低-1 | **採用** | `TestM4316_UpdateMetadata_NullDamage_IsNotC19`（本登録 ・仮登録）を足した。空で `VAL-C19` は出ず、本登録だけ `VAL-C15` が出る |
| 低-2 | **一部採用** | 破壊確認の後の `git status --short` を、コマンドと（空の）出力の形で完了報告 §4 に貼る。★着手前の基準値（§3.3-7）は取り直さない——着手後の全数が失敗 0 件であり、着手前と比べて切り分ける失敗が無いため。完了報告 §3 にその旨を書いた |
| 低-3 | **採用** | Phase D で `progress-log.md` へ索引行を足し、設計伝達レポートを作る。その後に `check-progress-log-index.sh` ほか完了報告を入力に取る検査を回し直す |
| 低-4 | **採用** | `ja.json` ・`en.json` の `comboImport.val` ・`errors.val` で `VAL-C19` を `VAL-C15` の後ろ（番号順）へ移した。`errors.valDetail` は既存の並びが番号順でない（`VAL-RANGE` の後に `VAL-C08`）ため、`VAL-C13` の直後のまま |

- 取り込みでソースを変えたため、段 (ii) を取り込み後に回し直し、完了報告 §5 の記録を差し替える。
