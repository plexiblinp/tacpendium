# 設計伝達レポート（例外レポート） — `M48-03`（確定反撃・ゲーム更新・取込・ゴミ箱の分かりやすさ）

| 項目 | 内容 |
|---|---|
| **対象** | **親チャット（設計卓）** |
| **発信** | 製造担当 Claude Code（2026-09-26。`/ipf M48-03` と同じセッションの中で作成 ／ **改訂①（2026-09-27）＝開発者の手動確認の結果を §3-1 に追記**） |
| **指示書** | `docs/instructions/M48-03-punish-gameupdate-import-trash.md` **v1.0.0** ／ 上位 `docs/instructions/M48-overview.md` v1.2.1 ／ `docs/change-notes/CHANGE-248-notification.md` v1.0.0 |
| **実装コミット** | ブランチ `claude/quirky-planck-zu2mt1` ／ 着手基点 `79f3929`。本レポートの前までのコミットは 11 本（`52107f0` 〜 `8ae24af`）。**push 済み** |
| **関連** | 完了報告 `docs/progress/M48-03-completion-report.md` ／ レビュー `docs/progress/m48-03-review.md` |
| **レビュー集計** | **高 1 / 中 2 / 低 4 ＝ 全 7 件 ・ 採用 6 / 不採用 1（低-2）・「高」の不採用 0 件・再レビューの往復 0 回（上限 2）** |
| **CHANGE / マイグレ / 依存** | **CHANGE 0 本（`CHANGE-248` は起票済みを使った）／ マイグレ 0 本 ／ 新規依存 0 件** ／ `docs/design/`・`followup-backlog.md`・`docs-map.md`・i18n（`ja.json`・`en.json`）の差分 0 |
| **Plan の承認** | 開発者が 2026-09-26 に承認。§9.4 の 4 点と #6 は AskUserQuestion で選ばれた。#10 は最初に「モックを先にください」と求められたので、`M48-01` のモックと完成形のプレビューを見せて聞き直した。**③ の置き換えは開発者がチャットで追加した**（§3-1） |

本書は **①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題** に絞る。指示書どおりに実装した部分は割愛する。

- **★§2 は 0 件。**
- **★最重要は次の 3 つである。**
  - §1-1：`materialize` の応答に `adoptedExisting` を足した。`DES-002` §4.2 の as-built である。
  - §1-4：③ の［PC 版に置き換える］。開発者が追加を決めた、指示書の範囲外の機能である。
  - §4-1：#6 は据え置いた。データからは見分けられないため。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 `POST /api/combos/:id/materialize` の FR301 の経路（Q6・CHANGE-248 e）

- **挙動**：FR301 で既存の PC 版（本登録で、識別キーとレシピが一致）が見つかったとき、次の 2 つを**同じ短い Tx**（`drainBasePunish`・`internal/service/combo/service.go`）で行う。
  1. 基底のその相手技への採用と、同じキーの curation を外す（今までどおり）
  2. 既存の PC 版をその相手技へ採用する（**新しい**）
- 既に採用済みなら何もしない。`InsertPunishIfAbsent` が `ON CONFLICT DO NOTHING` で、既存の `note` も `updated_at` も残す。
- 新しく採用するときは、リクエストの `note` を保存する（生成の経路の `InsertPunish` と同じ）。
- 生成の経路（FR301 に当たらない）は変えていない。
- **応答の実 DTO**（`json.MarshalIndent(MaterializeResponse{…})` の出力）：

```json
{
  "comboId": 12,
  "alreadyExisted": true,
  "adoptedExisting": true,
  "damageAdded": false
}
{
  "comboId": 12,
  "alreadyExisted": true,
  "adoptedExisting": false,
  "damageAdded": false
}
{
  "comboId": 13,
  "alreadyExisted": false,
  "adoptedExisting": false,
  "damageAdded": true
}
```

- **`adoptedExisting`**（bool・常に出る）：`alreadyExisted=true` で、既存の PC 版を新しく採用したときだけ `true` になる。既に採用済みだったときと、生成したときは `false`。
- **エラー契約**：**変えていない**（200 ／ 400 `invalid_id`・`invalid_request`・`hit_type_not_materializable`・`validation_failed` ／ 404 `not_found` ／ 503 `database_busy` ／ 500）。採用の Tx の開始で混雑したときは、今までの `drainBasePunish` と同じ `busyOr` を通るので 503 になる。
- **持たせなかった分岐**：
  - 「既存の PC 版がゴミ箱・仮登録」は FR301 に当たらない（今までどおり）ので、採用の経路にも入らない。
  - 採用先の PC 版の生存を、採用の Tx の中で確かめ直すことはしていない（レビュー 低-2 を不採用。§4-3）。
- 根拠：`TestMaterialize_FR301_AdoptsExistingForOpponent`（`note` の保存を含む）、`TestMaterialize_FR301_AlreadyAdopted_NoDouble`（二重にならず note を残す）、`TestHandler_Materialize_200_AlreadyExisted`（JSON キー）。
- 破壊確認：採用の呼び出しを外すと、1 本目だけが赤になる（完了報告 §4-Q6）。
- ⇒ **`DES-002` §4.2** の materialize の行に `adoptedExisting` を、**`DES-005` §5.20・§5.21** の FR301 の記述に「既存の PC 版をその相手技へ採用する（採用済みなら何もしない）」を明文化してほしい。
- 画面：トーストの題は「この確定反撃は既に登録されています」のまま。説明文は `adoptedExisting=true` のとき「登録済みのパニッシュカウンター版を、この相手技の確定反撃に採用しました」にし、false のときは今までの「…を開けます」のままにした（`materializeExistingDescription`・`web/src/constants/punish.ts`）。

### §1-2 取込のプレビューの親解決（#5・CHANGE-248 a）

- **API は変えていない。** 画面の純関数 `setupParentOutcome`（`web/src/features/combo-io/setup-parent-outcome.ts`）が、本番（`internal/service/comboio/import.go` の `commitOneCombo`・`resolveSetupParent`）の規則を写す。
  1. 選ばれた親行が、重複でない・仮登録・`setups_only` のいずれか → ○
  2. 数値 ID → ○
  3. 選ばれた親行が重複で、`skip` → 「重複で飛ばす」
  4. それ以外（親行が無い・エラー行・未選択）→ ×
- ○ 以外の行は強調する。
- **重複の判定は画面ではやり直していない。** プレビューのコンボ行の `duplicate` は、本番と同じ `checkDuplicate`（VAL-C02）で立つ。
- 未選択とエラー行の親は、**着手前は ○ だったが今は ×** になる。本番の結果（「取込対象外/未作成のためスキップ」）と一致させた結果である。
- **まだ残る乖離**（着手前と同じ）：親の作成が検証エラーで失敗する場合と、実在しない数値 ID（本番は「失敗」）。
- API の `parentResolvable` は互換のため残し、Go と TS の注記に「画面の記号には使わない」と書いた。
- 本番の規則を固定するテスト：`TestImportSetupDuplicateParentSkippedUnderDupSkip`。
- ⇒ **`DES-005` §5.14** の「親解決可否表示（○/×）は dupAction 非依存＝実行結果と乖離しうる。恒久対応は繰越」を、上の 3 値と残る乖離に置き換えてほしい（`import-parent-resolution-mark-contradicts-result` を閉じる材料）。

### §1-3 詳細経由の編集の戻り先（#7・CHANGE-248 c）

- 影響コンボの画面（`/game-update/combos`）で、次のリンクが `location.state` に `{ returnTo: "/game-update/combos" }` を渡す。
  - ［詳細］と［編集］（`ComboRowActions`）
  - **レシピのリンク**（表の `ComboTableRow`・カードの `ComboCard`）
- 詳細画面（`ComboDetailPage`）は、`returnTo` が**このパスのときだけ**［編集］のリンクへ引き継ぐ（`readGameUpdateReturnState`・`web/src/features/game-update/return-to.ts`）。
- 影響コンボの画面を経由しない詳細 → 編集は、今のまま（コンボ詳細へ戻る）。「戻る」は変えていない。
- ⇒ **`DES-005` §5.19b** に「［詳細］・レシピ → 詳細 → 編集 で保存しても専用画面へ戻る」を明文化してほしい（`game-update-return-to-lost-via-detail` を閉じる見込み）。

### §1-4 確定反撃マイリストの第 3 セクション（#10・CHANGE-248 f）

- 中身は **① 反撃に転用可能 → ② 再利用可能 → ③ パニッシュカウンター版を作成済みの元コンボ** の順で、3 つとも同じ段の `h3` の見出しを持つ（開発者の選択＝①②③）。
- ① は 0 件でも見出しと「該当するコンボはありません。」を出す。②・③ は 0 件なら出さない（**推測**：今の挙動に合わせた）。
- **③ の各行に［PC 版に置き換える］を足した**（開発者の追加の決定。§3-1）。同じ `materialize` を呼ぶ。
  - FR301 に当たれば、§1-1 の経路で既存の PC 版がその相手技に採用される。
  - 当たらなければ（既存の PC 版が仮登録・ゴミ箱・キーやレシピを後から変えた）、新しい PC 版が作られる。
  - **どちらでも、その相手技には PC 版が採用され、元コンボの採用は外れる（元コンボ自体は残る）。**
  - ③ の説明文：「PC 版への置き換えか、採用の解除ができます。「PC 版に置き換える」で、この相手技の確定反撃をパニッシュカウンター版へ置き換え、元コンボの採用を外します（登録済みの PC 版と同じ内容ならそれを採用し、同じでなければ新しく作ります。元コンボ自体は残ります）。」
- 解除の手段は 4 区分とも残る。
- ⇒ **`DES-005` §5.21** に、順・① の 0 件表示・③ の見出しと置き換えを明文化してほしい。

### §1-5 確定反撃サーチの語（#9・#20・CHANGE-248 d）

- 手動確認レーンのボタン：「手動で確定反撃を登録」→「登録して採用」
- 隠すボタン：「一時非表示」→「今だけ隠す」（`aria-label` も「…を今だけ隠す」。`title`「この端末のみ・画面更新で戻ります」は残した）
- verdict のボタン：「不採用」→「不採用として記録」
- 復帰バー：「一時的に非表示: …」→「今だけ隠しているもの: …」（**推測**）
- 挙動は変えていない。
- 画面から参照されていない `PUNISH_VERDICT_LABELS`（`web/src/constants/punish.ts`）の「不採用」は変えていない。
- ⇒ **`DES-005` §5.20** の語を as-built へ。

---

## §2 契約・設計に反する独自判断

なし。

- ③ の置き換え（§1-4）は指示書の範囲外だが、製造の独自判断ではなく、**開発者がチャットで選んだ**ものである（§3-1）。
- #6 の据え置きも開発者の選択である（§4-1）。

---

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 事項 | 確定内容 |
|---|---|
| §9.4-1 #5 の記号 | ○ ／ × ／ 重複で飛ばす |
| §9.4-2 #9 の語 | 「登録して採用」 |
| §9.4-3 #10 の順 | ①②③（③ を末尾）。最初の回答は「イメージが出来ていない。モックを先にください」で、`M48-01-mock/punish-list.html`・`10-now-b-after.png` と完成形のプレビューを示して聞き直した |
| §9.4-4 #20 の語 | 今だけ隠す ／ 不採用として記録 |
| #6 | 「何もしない（据え置き）」（事実は §4-1） |
| **手動確認（2026-09-27・改訂①）** | 開発者が実機で確かめ、**「確認完了」**。対象＝①②③ の見出しと ③ の［PC 版に置き換える］（トーストの語・③ の説明文を含む）／ 確定反撃サーチの語（#9・#20）／ 取込のプレビューの親解決（#5）。**差し戻しの文言は無い**（③ の説明文もそのまま受け入れられた）。**#7 は開発者のデータに影響コンボが無いため手動確認を飛ばした**。#7 の担保は E2E（`m28-02c-game-update.spec.ts` の「［詳細］→ 編集 → 保存でも専用画面へ戻る」と対照の 2 本）と部品テストだけである |
| ③ の置き換え（範囲外の追加） | 開発者の問い「PC 版を作ったときに通常版は採用解除されるか。PC 版があれば通常版は確定反撃マイリストとしては不要（コンボとしては残したい）」に、製造が事実（変換した相手技の採用だけが外れる／③ は解除しかできない）を答えた。そのうえで案 1〜3 を示し、**開発者が案 1（③ に［PC 版に置き換える］）を選んだ**。案 2（変換の時点で基底の採用をすべての相手技から外し、PC 版をそれらすべてに採用する）は採られていない |

### 3-2 推測で進めた点

- **③ の説明文をレビュー 中-1 で直した。** FR301 に当たらないと新しい PC 版が作られる事実を、説明文と注記に書いた。生成を止める案は、開発者が選んだ「同じ materialize を呼ぶ」から外れるので採らなかった。**改訂①：開発者の手動確認で、この文言のまま受け入れられた**（§3-1）。
- トーストの説明文・復帰バーの語・②③ の 0 件の扱いは、指示書 §9.2 の範囲の推測である。
- i18n：確定反撃と取込の画面は周りのコードが日本語の直書きなので、それに合わせた（`ja.json`・`en.json` の差分 0）。

---

## §4 設計担当が未把握の残課題・申し送り

### §4-1 #6 ゴミ箱の由来は、データからは見分けられない（据え置きの根拠）

- ゴミ箱の一覧の条件は `deleted_at IS NOT NULL AND superseded_by_combo_id IS NULL`（`internal/repository/combo/repository.go` の `OnlyDeleted`）。**⇒ 出る行はすべて印が NULL である。**
- 出る行は次の 3 種で、区別する列も履歴も無い。
  1. 自分で削除した行
  2. `M23-01` より前の編集で積まれた行（埋め戻していない）
  3. 置き換え先が完全削除されて、印が NULL に戻った行（`HardDelete` と FK の `ON DELETE SET NULL`）
- `M23-01` 以降の編集で積まれた行は、そもそもゴミ箱に出ない。
- **⇒ CHANGE-248 §2-b は as-built で「反映なし」。** `trash-mixes-two-origins-with-time-asymmetry` の状態の更新（据え置き・理由）を、設計卓の手番でお願いしたい（既存行の更新）。

### §4-2 `drive_parry` の是正の材料と、テスト注記の食い違い（CHANGE-248 g）

- HEAD で確かめ直した：`internal/service/punishfinder/service.go` L234-236 の `damage = 0` の除外がタブより先に効き、seed の `drive_parry` 31 行はすべて `damage = 0`。**⇒ 両タブで除外される。**
- `internal/service/punishfinder/m31_04_drive_reversal_test.go:79` の注記「drive_parry も…走査に出続けなければならない」は、架空の技（`Damage: ip(500)`）で「コードで名指しして除外していない」ことを見るテストの注記であり、実データの挙動と食い違う。本サブの射程外なので直していない。
- **§J 行の原稿**：
  - ID：`punishfinder-drive-parry-test-comment-stale`
  - 発生元：`M48-03`（完了報告 §6）
  - 未解消の理由：本サブの射程外（走査の判定のテストに触れない）
  - 再開に必要な条件：`DES-005` §5.20 の是正（CHANGE-248 g）が反映された後に、注記を as-built へ直す手番
  - 記録日・状態：2026-09-26・未着手

### §4-3 レビュー 低-2 の不採用（FR301 の判定と採用の Tx の間の窓）

- 判定の Tx を閉じてから `drainBasePunish` の Tx を開くまでの間に既存の PC 版が削除されると、ゴミ箱の行を採用しうる。着手前から同じ窓があり、ローカルの単一利用者では実害の見込みが小さい。
- **§J 行の原稿**：
  - ID：`materialize-fr301-adopt-existing-race`
  - 発生元：`M48-03`（`docs/progress/m48-03-review.md` 低-2）
  - 未解消の理由：上のとおり。直すには FR301 の判定を採用の Tx の中でやり直す形になり、Q6 の範囲を越える
  - 再開に必要な条件：複数の利用者が同時に書く運用が現実になったとき
  - 記録日・状態：2026-09-26・未着手

### §4-4 操作説明書の追随

`docs/usermanual/` の次の記述が、今の画面と食い違う見込みがある。

- 取込の「○ でも取り込まれないことがある」
- ゲーム更新の「どちらの編集を押したか覚えておけ」
- 確定反撃の旧い語（「一時非表示」「不採用」「手動で確定反撃を登録」）
- 第 3 セクションの別枠の説明

本サブでは直していない。改訂の手番の割付をお願いしたい。

### §4-5 本サブで閉じる見込みの followup

- `import-parent-resolution-mark-contradicts-result`（§1-2）
- `game-update-two-edit-entrances-behave-differently` と `game-update-return-to-lost-via-detail`（§1-3）
- `punish-two-registration-paths-differ-in-auto-adopt`（§1-5）
- `materialize-fr301-drops-adoption`（§1-1）
- `punish-list-third-section-nesting-unreadable`（§1-4）
- `punish-search-has-two-kinds-of-reject`（§1-5）
- `punish-list-already-materialized-comment-stale`（注記は `PunishList.tsx`・`punish/types.ts`・`punishlist/service.go` の 3 ファイルで直した。レビュー 高-1）

状態の更新は設計卓の手番である。

---

## §5 参考（触れていない＝不変の証跡）

- 取込の本番：`git diff 79f3929 -- internal/service/comboio/import.go` は空
- 確定反撃の走査：`git diff 79f3929 -- internal/service/punishfinder/` は空
- 自動採用：`PunishTree.test.tsx`「自動採用用の相手技は渡さない」と、手動確認レーンの 20 を渡すテストが緑のまま
- スキーマ・seed：`git diff 79f3929 -- migrations/ character_data/` は空
- i18n：`git diff 79f3929 -- web/src/locales/` は空
- 設計書・followup：`git diff 79f3929 -- docs/design/ docs/handover/followup-backlog.md docs/handover/docs-map.md` は空
- 段 (ii)（取り込み後）：Go（debug）EXIT=0・FAIL 0 ／ Vitest 3141 passed ／ E2E 404 passed（基準値 401 ＋ 足した 3 本）

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- 新しい CHANGE は要らない見込み。**`CHANGE-248` の反映の手番で、§1-1〜§1-5 と §4-1・§4-2 を as-built として反映する**（突き合わせの表は完了報告 §11）。
- 反映先の追加：**`DES-002` §4.2**（materialize の応答 `adoptedExisting`）。`DES-006` は変更なし（VAL-C02 の判定は変えていない）。
- マイグレの新規作成なし。番号は起票時に registry で採番する。

---

## §7 教訓（retrospective 行き）

> 親は本節を読まなくてよい。宛先は `retrospective-log` へのバッチ反映（実施者は設計担当）。

- **基準値の E2E は、作業ツリーと別の場所で回す。** `make e2e` は起動のたびに作業ツリーの Go をビルドするので、基準値を背景で流しながら実装を始めると、途中の未完成のコードで起動に失敗する（本サブの初回。`EXIT=2`）。`git archive <基点> | tar -x` で展開し、`node_modules` をリンクした別のディレクトリで回せば、実装と並行できる。
- **失効した注記の走査は、同じ概念を持つ層をすべて対象にする。** 指示書の走査の対象（`web/src/features/punish/`）だけを見て、同じ主張を持つ Go のサービスの注記と TS の型の注記を取りこぼした（レビュー 高-1）。**注記の語は、DTO の定義元（Go）と写し（TS）の両方に居る。**
- **「同じ API を呼べば目的の分岐に入る」と説明文に書く前に、その分岐に入らない条件を数える。** ③ の置き換えを FR301 の分岐だけで説明し、生成の経路に入る条件（仮登録・ゴミ箱・キーの変更）を説明文から落とした（レビュー 中-1）。
