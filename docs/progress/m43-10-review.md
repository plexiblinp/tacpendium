# M43-10 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象 | `fb31d38..HEAD`（`debf12b` ・`7c2e986` ・`12a797a` ・`fee6187` ・`2656789`） |
| 基準 | 指示書 v2.0.0 ・チェックリスト v2.0.0（開発者から平文で受領した写し）。repo の v1.0.0 は基準にしていない |
| レビュー日 | 2026-10-16 |
| 方式 | コードの読取 ＋ 軽い検査の再実行（下の「再実行した検査」）。重い検査（`make e2e`）は回していない |

## 総評

最重要ゲートの 4 点は満たしている。(1) 新しい採用を作る経路は 2 本で、どちらも PC 系の判定を通る。`POST /api/combo-punishes` は `punishfinder.AddPunish` で判定する。もう 1 本の materialize は PC 版にしか書かない。区分を判定できない採用ができていた最後の経路（PUT で区分を変えたときの `MovePunishReferences` による付け替え）は、VAL-C18 で塞いだ。(2) PC 版の行のボタンは、その PC 版の `comboId` で採用する。これは開発者が選んだ形どおりで、単体テストと E2E の両方で固定してある。(3) 既存の採用の行は書き換えていない。(4) スキーマとマイグレも変えていない。debug 用の口が本番ビルドに入らないことは `go list` で確かめた。
一方で、M43-10 で変わった前提をそのまま述べている記述が 3 か所（Go のコメント 1 ・E2E のヘッダ 2）残っている。また、今回新しく書いたコメントのうち 1 か所が実装やテストと逆のことを述べている。どちらもテストでは検出できないため、優先度の較正に従い「高」に置いた。
段 (ii) は Go ・Vitest ・E2E の全数がそろっている。常設の検査は 8 本しか報告されておらず、表の全数に届いていない。索引行 ・設計伝達レポート ・手動確認は Phase D と開発者の手番を待っている。

## 設計準拠性レビュー結果

| # | 項目 | 評価 | 所見 |
|---|---|---|---|
| 1 | §1.2-1 / §4.1 探す画面のボタンの条件 | ◎ | `punishAdoptButton`（`web/src/constants/punish.ts:139-149`）が表の 5 行を 4 値で表す。もう一方のタブの PC 版と DI-PC は `none` ／ `adopted_other` になり、扱いも完了報告 §2.1 に書いてある。`PunishTree.tsx:270-297` は `none` のときボタンを出さない。`punish.test.ts` の `it.each` 11 行と `PunishTree.test.tsx` の 4 件で固定してある |
| 2 | §3.3-2 PC 版がすでにあるとき（開発者の回答＝PC 版の行のボタンで、畳まれた基底には出さない） | ◎ | 基底は `hasMaterializedVersion` で畳まれ、PC 系でないため `none` になる。PC 版の行の「確定反撃に採用」は `combo.comboId`（PC 版の id）で POST する。E2E の `m43-10-punish-adopt-pc-only.spec.ts:170-185` が、要求本文が `{comboId: generated}` であることと、畳まれた基底にボタンが 0 件であることを確かめている。`listMaterializedBaseComboIDsSQL`（`internal/repository/punish/queries.go:101`）がタブで絞るので、もう一方のタブの PC 版しか無い基底は畳まれない |
| 3 | §1.2-2 採用の API（VAL-C17） | ◎ | `internal/service/punishfinder/service.go:534-544`。判定の値は `model.IsAdoptablePunishHitType` が `PunishHitTypeForGuardType` から引く（表を写していない）。ハンドラは 400 `validation_failed` ／ 不在は 404 を返す（`internal/api/punish/handler.go:118-125`）。サービス 6 通り ＋ 不在 ・ハンドラ 2 件 ・repo 4 通りのテストがある |
| 4 | §3.3-3 採用の経路の全数 | ○ | 自分で grep して全数を確かめた。`combo_punishes` へ書く経路は 6 本。(a) `punish.AddPunish`。呼び元はサービスの判定の後と debug のみ (b) `InsertPunish`（`materialize.go:397`。生成した PC 版） (c) `InsertPunishIfAbsent`（`materialize.go:211`。FR301 が `hit_type = pc` で探した既存） (d) `MovePunishReferences`（`update_with_key_change.go:310`。C18 の後） (e) debug の `SeedLegacyPunish`（`//go:build debug`。`go list ./internal/api/debug/` の非 debug ビルドは `[doc.go routes_noop.go]`） (f) curation は別の表。完了報告 §3-3 と一致する。ただし (a) は判定と書き込みが同じ tx ではない（中-1） |
| 5 | §1.2-3 コンボの更新（VAL-C18）・§9.4-2 (a) | ◎ | `checkAdoptedHitTypeChangeTx`（`internal/service/combo/update_with_key_change.go:115-140`）は、tx 内で旧行の区分と採用の有無を 1 クエリで引く。拒否するときは Rollback し、旧行も採用も残す。テスト 8 通りが「黙って外さない」ことを確かめている。PC ⇄ JP-PC の変更は通す。`hit_type` を変えられるのは PUT だけである（`hasKeyChanges` が `hitType` を見る＝`web/src/features/combo/utils.ts:313`。PATCH は `hit_type` を持たない）ことも確かめた |
| 6 | §1.2-4 「登録して採用」の保存前の判定 | ○ | `ComboEditor.tsx:561-574` で、コンボを作る前に止める。保存前の判定と採用の呼び出しが同じ `adoptsAfterCreate` を見る。動作はよい。ただし `parsePunishHitType` のコメントが動作と逆のことを述べている（高-2） |
| 7 | §1.2-5 / §9.4-1 (a) 既存の通常版の採用 | ◎ | マイリストは変えていない。探す画面は `adopted_other` のとき「確定反撃に採用済み（通常版）」を出し、押すと外せる。未変換なら変換のボタンも出る。新しく採用するボタンは出さない |
| 8 | 既存の採用の行の値 ・スキーマ ・マイグレ | ◎ | `git diff --stat fb31d38 -- migrations docs/design docs/handover go.mod go.sum web/package.json` は空だった。`combo_punishes` への UPDATE ／ DELETE は増えていない |
| 9 | §4.4 破壊確認 | ◎ | 3 通りある（C17 → Go ・C17 → E2E ・C18 → Go）。戻した後の `git status --short internal/` も貼られている |
| 10 | §5 テスト要件 | ○ | サービス ・フロント ・E2E は満たしている。ハンドラは VAL-C17（①）だけで、PUT の VAL-C18（②）の 400 応答を確かめるハンドラのテストが無い（低-1） |
| 11 | 段 (ii) の全数（`rules-work-map.md` §2.2 ・§2.4） | △ | Go の debug ／ 非 debug ・Vitest ・E2E は `EXIT=` と件数がある。常設の検査は 8 本だけで、表の全数（リリース系を除くと 19 本）に届いていない（中-2） |
| 12 | 完了条件の記録類（索引行 ・設計伝達レポート ・手動確認 ・§3.3-6 の件数） | △ | 未了。`check-progress-log-index.sh` が EXIT=1（`m43-10` の索引行が無い）。完了報告 §9 は Phase D の後に埋めることになっており、手動確認と件数は開発者の手番である。製造の誤りではないが、M43 の完了前に埋まっている必要がある（中-3） |
| 13 | 新規ファイルの deletions（`E-225`） | ◎ | `git diff --stat fb31d38` で、新規の 8 本（`legacy_punish*.go` ・`m43_10_*_test.go` 4 本 ・`m43-10-*.spec.ts` ・`support/legacy-punish.ts`）はどれも `+` だけである |

## 設計準拠性以外の指摘事項

- **撤回済みの前提の残存（高-1 ・高-3 ・高-4）**: 「探す画面の採用は `hit_type` を見ない」「探す画面で normal を採用する」という前提が、Go のコメント 1 か所と E2E のヘッダ 2 か所に残っている。DTO の注記にも、`hitType` の用途を「変換のボタンの条件」だけとする記述が残っている。詳細は推奨修正の欄に書いた。
- **新しく書いたコメントの誤り（高-2）**: `parsePunishHitType` のコメントは「PC 版でない区分は通常の新規登録へフォールバックし、採用の自動化も外れる」と書いている。実装では採用の自動化は外れない（`adoptsAfterCreate` は区分を見ない）。保存も止まる。同じサブで足したテスト（`ComboEditor.test.tsx` の「遷移の state の区分が PC 版でないときも…止める」）も、外れずに止まることを主張している。
- **判定と書き込みの間の競合（中-1）**: `AddPunish` のコメントは「単一利用者のローカルアプリでは起きない前提」と書いている。しかし設定には `lan` モードがあり（`internal/config/config.go:76`）、M48 で利用者も複数になった。前提が実態と合っていない。
- **セキュリティ**: debug の口は `//go:build debug` で、本番ビルドに入らない（確かめた）。500 で `err.Error()` を返すが、debug 専用なので問題にしない。
- **命名 ・規約**: VAL の定数と文言の定数の置き場、JSON の camelCase、import の順、列挙値の同期は規約どおり（`check-import-order.sh` ・`check-enum-sync.sh` EXIT=0）。`IsAdoptablePunishHitType` には godoc があり、FE と BE で同じ判定を 1 か所の表から引いている。

## 推奨修正（優先度別）

- 高（M43完了前に修正必須）:
  - **高-1** `internal/service/punishlist/service.go:72-73`——「探す画面の「確定反撃に採用」は hit_type を見ないため、こうしたコンボが combo_punishes に入り得る。」は M43-10 で偽になった。今は API が VAL-C17 で拒否し、探す画面もボタンを出さない。第 3 セクションに入るのは「M43-10 より前に作られた既存の行」だけである。このままだと後任は「新しい通常版の採用が今も入る」と読み、第 3 セクションの扱いを誤って設計する。⇒ 「M43-10 より前に作られた既存の行（今は採用の API が VAL-C17 で拒否するため、新しくは入らない）」へ直す。あわせて同じ注記の値域「(normal / counter / NULL)」に `drive_impact_punish_counter` が抜けている（`IsAdoptablePunishHitType` は DI-PC も false。既存の行には DI-PC もありうる）。
  - **高-2** `web/src/features/combo/components/ComboEditor.tsx:1586-1588`（`parsePunishHitType` のコメント）——「それ以外(通常版等)は未知の値と同じく捨て、通常の新規登録へフォールバックする(区分を判定できない採用を作らない＝採用の自動化も外れる)」は実装と逆である。`adoptsAfterCreate`（`:194-195`）は `punishHitType` を見ないため、採用の自動化は残る。区分が PC 版でなければ、`onSave`（`:561`）が保存そのものを止める。本サブのテスト（`ComboEditor.test.tsx` の 2 件目）も「止める」を主張している。⇒ 「区分の欄のプリフィル ・ロックだけを外す。採用は `adoptsAfterCreate` のまま残り、PC 版を選ぶまで保存前の判定が止める」へ直す。
  - **高-3** `web/e2e/m18-03b-materialize.spec.ts:5` ・`web/e2e/m18-03c-drainage.spec.ts:6`——ヘッダの「探す→normal を採用→第3セクションに出る」「探すで normal を採用 → 第3セクション」は、M43-10 でできなくなった操作である。本文は debug の口へ差し替えたが、ヘッダが旧の 1 本動線のままになっている（`m18-03c` の本文 `:249-265` は、逆に「採用のボタンが無い」ことを確かめている）。⇒ 「既存の通常版の採用（debug の口で準備）→第3セクション→変換…」へ直す。
  - **高-4** `internal/service/punishfinder/service.go:85`（`ComboNode.HitType` の注記）——用途を「FE の変換ボタン表示条件(§4.8・punish_counter 系は非表示)」とだけ書いている。M43-10 から、FE は同じ値で採用のボタンの種類も決める（`punishAdoptButton`）。注記が旧のままだと、後任がこの値を「変換のためだけの投影」と読み、省略や値の変更の影響を見落とす。⇒ 「採用のボタンの種類（M43-10・`punishAdoptButton`）」を足す。
- 中（M44着手と並行可）:
  - **中-1** `internal/service/punishfinder/service.go:532-544`——判定（`GetLiveComboHitType`）と書き込み（`repo.AddPunish`）が別の文で、同じ tx の中に無い。PUT 側（`UpdateWithKeyChange`）は先に write lock を取っている。間に区分を通常へ変える PUT が割り込むと（`lan` モード ・複数の利用者）、通常版の採用が 1 行生まれる。最重要ゲート (1) の、狭いが実在する抜け道である。コメントの「単一利用者のローカルアプリ」という前提も、`lan` モードと合わない。⇒ 書き込みを `INSERT … SELECT … FROM combos WHERE id=? AND deleted_at IS NULL AND hit_type IN (…)` の 1 文にする。または、判定と書き込みを 1 つの tx に入れる。直さないなら、コメントの前提を実態に合わせ、残余リスクとして設計伝達レポート §4 へ書く。
  - **中-2** 完了報告 §5.1——常設の検査は 8 本しか報告されていない。`rules-work-map.md` §2.2 はリリース系を除く表の全数を求めている。未報告は `check-doc-refs` ・`check-derived-docs` ・`check-followup-backlog` ・`check-go-test-count1` ・`check-instruction-format` ・`check-playbook-index` ・`check-public-snapshot` ・`check-stop-discipline` ・`check-third-party-attribution` ・`check-completion-report-md-emphasis`。レビュアーが回したところ、どれも EXIT=0 だった。報告の形も「→ EXIT=0」の要約で、コマンドの出力そのものではない。§5 の Go の「(ok 71 パッケージ)」も同じく言い換えである。⇒ Phase D で全数を回し、出力をそのまま貼る（`E-125` ・`E-126`）。
  - **中-3** 完了条件のうち未了のもの——`progress-log.md` の索引行（`check-progress-log-index.sh` EXIT=1）・設計伝達レポート（§1 as-built ・§4 リリースノート ・§6 CHANGE の原稿）・§7 の開発者の手動確認 ・§3.3-6 の件数。チェックリスト §6 は「開発者の手動確認が無い」を重大に置いている。製造の手番（Phase D）と開発者の手番で、M43 の完了までに埋めること。
  - **中-4** DI-PC のコンボは、どちらのタブでも採用 ・変換のボタンを出さない（`punishAdoptButton` は `none`。変換は `PUNISH_COUNTER_HIT_TYPES` で除外。サーバも `ErrMaterializeIneligibleHitType`）。M43-10 より前は採用できた。⇒ ドライブインパクトのパニッシュカウンターで登録したコンボは、確定反撃に入れる手段が無くなった。指示書 §1.1 の見立て「変換で PC 版を作れないコンボは無い」と合わない。完了報告 §2.1 は事実を書いているが、開発者への問いにはしていない。ユーザー体験に関わるため（roles-and-routing のハード列）、開発者に確かめること。
- 低（将来対応）:
  - **低-1** `internal/api/combo/` に、PUT が VAL-C18 で 400 `validation_failed` を返すことを確かめるハンドラのテストが無い（指示書 §5「ハンドラ＝400 と VAL コード ①②」）。既存の汎用の経路（`handler.go:523-525`）で 400 になるため、動作の欠陥ではない。
  - **低-2** `checkAdoptedHitTypeChangeTx` が版の照合（`softDeleteOldForKeyChangeTx`）より前にある。古い `version` で区分を変えた PUT は、409 ではなく 400（VAL-C18）を返す。採用を外して出し直すと、今度は 409 になる。2 度手間にはなるが、データは壊れない。
  - **低-3** `ComboEditor.test.tsx` の 1 件目の `expect(PUNISH_REGISTRATION_REQUIRES_PC_MESSAGE).toContain("パニッシュカウンター版")` は、定数を定数で確かめているだけである。`hitType` 欄にその文言が出ることを確かめていない。
  - **低-4** state の区分が不正で（`isPunishRegistration` が偽）、利用者が PC 版を選んで保存した場合、採用は走る（`adoptsAfterCreate`）。しかしトーストは「確定反撃への採用は探す画面で行えます」（`ComboEditor.tsx:681-684`）になり、事実と食い違う。探す画面は常にタブの PC を渡すため、実際には通らない経路である。着手前からの不整合だが、M43-10 で不正扱いの値が増えた。

## 良かった点

- 判定の値を `PunishHitTypeForGuardType` 1 か所から引き、BE（`IsAdoptablePunishHitType`）と FE（`isAdoptablePunishHitType`）の両方で表を写さなかった。DI-PC を両方のタブから外す判断も、正典から自然に出ている。
- VAL-C18 の条件に「区分が変わる」を入れた。これで、既存の通常版の採用を持つコンボのレシピの修正を止めずに済む（§9.4-1 (a) と §1.2-3 の両立）。理由もコメントとテストに残っている。
- 「登録して採用」で、保存前の判定と採用の呼び出しを同じ `adoptsAfterCreate` に揃えた。条件がずれて半端な状態ができる経路を、構造で塞いでいる。
- 着手前は黙って捨てていた採用の失敗を、理由つきのトーストにした（`adoptErrorMessage`）。抽出した `punishMutationErrorMessage` は、既存の `materializeErrorMessage` の振る舞いを変えていない。
- 既存の 5 本の E2E の準備を debug の口へ差し替えるとき、観点を変えなかった。`m18-03c` の A は、採用のボタンが無いことの主張へ置き換えて、新しい振る舞いの守りにもしている。
- 破壊確認を、C17 の Go と E2E、C18 の Go の 3 通りで行った。どれも「戻した後」を示している。
- 採用の経路の全数（§3.3-3）と、区分を変える経路の全数（§3.3-5）を表で出している。レビュアーの grep と一致した。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 再実行した検査（レビュアー）:
  - `go vet ./...` は EXIT=0。
  - `go test -count=1` の対象 5 パッケージ（`punishfinder` ・`service/combo` ・`api/punish` ・`repository/punish` ・`model`）は EXIT=0（全 ok）。
  - `go test -count=1 -tags=debug ./internal/api/debug/` は ok。
  - `check-artifact-integrity` ・`check-code-doc-refs` ・`check-enum-sync` ・`check-import-order` ・`check-md-emphasis` ・`check-browser-storage-keys` ・`check-migration-license` ・`check-doc-inventory` と、中-2 に挙げた 10 本は EXIT=0。`check-progress-log-index` は EXIT=1（中-3）。
  - Vitest ・E2E の全数は回していない（完了報告の値に依った）。
- 不明: §3.3-6（開発者の DB にある既存の通常版の採用の件数）は、このレビューでは判断できない（開発者の DB が無い）。
- docs/design/ ・CHANGE の内容（設計卓の手番）は、レビューの対象外とした（チェックリスト N-6）。

---

## 取り込み結果（自動トリアージ）

製造が Phase C で記入した（`implement_plan_full`）。取り込みのコミットは `24a905a`。

| ID | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 | **採用** | `punishlist/service.go` の `UnclassifiedNodes` の注記を直した。「探す画面の採用は hit_type を見ない」を、「M43-10 以降は新しく増えず、既存の行だけが入る」へ。値域に `drive_impact_punish_counter` を足した（`punishHitTypes` の注記も同じく直した） |
| 高-2 | **採用** | `parsePunishHitType` のコメントを実態に合わせた。採用の自動化は外れず、保存前の判定が止める（`adoptsAfterCreate` は区分を見ない） |
| 高-3 | **採用** | `m18-03b` ・`m18-03c` のヘッダを直した。normal の採用は探す画面から作れず、debug の口で作る |
| 高-4 | **採用** | `ComboNode.HitType` の注記に、採用のボタンの種類（`punishAdoptButton`）の用途を足した |
| 中-1 | **採用** | 判定と書き込みを 1 文にした（`repo.AddPunishIfHitTypeIn`＝`INSERT … SELECT … WHERE c.hit_type IN (?, ?)`）。書けなかったときだけ、理由（不在 ／ 区分違い）を見分けるため `hit_type` を引き直す。実 DB のテスト（PC 版 ・再採用で note 更新 ・normal ／ DI-PC ／ NULL ／ 論理削除済みは書かない）を足した。破壊確認をやり直した（完了報告 §4） |
| 中-2 | **採用** | Phase D の後に、常設の検査をリリース系を除いて全数回し、コマンドごとの `EXIT=` を完了報告 §9 に貼る |
| 中-3 | **採用（Phase D で実施 ／ 開発者の手番）** | 索引行と設計伝達レポートは Phase D で作る。手動確認と §3.3-6 の件数は開発者の手番であり、完了報告 §7 に記入欄を置いてある |
| 中-4 | **不採用（開発者へ確認として回す）** | 指示書 v2.0.0 §1.2-2 は、採用できる値を `punish_counter` ／ `just_parry_punish_counter` の 2 つと明記している。⇒ DI-PC を拒否するのは指示書どおりである。ただし指摘のとおり「DI-PC のコンボは確定反撃に入れる手段が無い」のはユーザー体験に関わる（ハード列）。⇒ 完了報告 §8.5 ・設計伝達レポート §4 に書き、開発者に示した。**開発者の決定（2026-10-17）＝設計卓の課題として挙げる（本サブのスコープ外）** |
| 低-1 | **不採用** | PUT の 400 は、既存の汎用の経路（`handler.go` の `result.HasError()` → `NewValidationFailedError`）を通るだけで、ハンドラは変えていない。VAL-C18 の issue の形はサービスの実 DB テストで固定した。経路そのものは既存の VAL のハンドラのテストが守っている |
| 低-2 | **不採用** | 版の照合より前に判定するため、古い版で区分を変えた PUT は 409 ではなく 400 になる。データは壊れず、利用者には「採用を外してから」と出る。判定を論理削除の後へ動かすと、tx の中で旧行が見えなくなる（判定は `deleted_at IS NULL` で旧行を引く）。旧行の読み方を変える手間に見合わない |
| 低-3 | **採用** | 定数を定数で確かめていた主張を外した（`ValidationDisplay` はこのテストではモックされている。文言が画面に出ることは確かめられないため、止まること〔POST が飛ばない〕だけを主張する） |
| 低-4 | **採用** | 保存後のトーストの条件を `adoptsAfterCreate` にした。採用が走った経路と同じ 1 つを見る。`isPunishRegistration` は使い先が無くなったので外した |

- **「高」を不採用にした指摘: 0 件**（安全弁の対象なし）。
- **再レビューの往復**: 0 回（初回のレビューで閉じた。未解消のまま停止した項目は無い）。
