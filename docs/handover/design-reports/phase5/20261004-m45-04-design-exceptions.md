# 設計伝達レポート（例外レポート） — `M45-04`（定数の二重持ち）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-04。`/ipf M45-04` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M45-04-duplicated-constants.md` v1.0.0 |
| 実装コミット | ブランチ **`claude/m45-04-work`**（push 済み）。detached HEAD（`## HEAD (no branch)`）で始まった。開発者の手順どおり `git branch` で作り、切り替えずに、コミットごとに `git branch -f` で進めた。★当初は指示の名前 `claude/m45-02-work` で作業したが、完了後に開発者が名前を訂正した。同じ HEAD `87265fa` に `claude/m45-04-work` を作って push した。着手基点は `295fbfe`。コミットは `f84648f`（位置の帯・zip）、`2817b84`（flag・VAL-C02・dash_forward）、`df18f31`（個数・queryKey）、`e9952b7`（注記）、`652c13e`（レビューの取り込み）。ほかに報告類のコミットがある |
| 関連 | 完了報告 `docs/progress/M45-04-completion-report.md` ／ レビュー `docs/progress/m45-04-review.md` |
| レビュー集計 | 高 1 / 中 2 / 低 3 ＝ 全 6 件。採用 6（低-1 は一部採用）/ 不採用 0。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 新規依存 0 件 ／ スキーマの変更 0 ／ `docs/design/`・`followup-backlog.md` の差分 0 |
| API・画面 | **変わらない**（値は 1 つも変えていない。置き場と検査だけを変えた） |
| Plan の承認 | 2026-10-04。§9.4-1 は (a) 突き合わせ。`controllerTypes.ts` の union は `typeof MOVE_CODE_DASH_FORWARD`。DES-004 の食い違いは報告に書く（値は変えない） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- 最重要は §1-1（DES-004 §2.3 の 3 か所の記述が古くなった。うち 2 か所は本サブの移設による）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 DES-004 §2.3 の突き合わせの結果（指示書 §3.3-3 ・§7.4 の指定）

**flag の 17 件（選択肢 14 ＋ 外した 3）は、TS・Go・DES-004 §2.3 の 3 か所すべてで一致した**（コードと表示語。Go は波括弧を外して比べた）。値の食い違いは無い。

古くなった記述は 3 か所ある。

| 行 | 今の記述（要旨） | 実態 | 古くなった時期 |
|---|---|---|---|
| :259 | 「★★★機械検査は無い＝`check-enum-sync.sh` は flags を見ていない。⇒ フロント側の定義が `web/src/constants/` ではなく `features/combo/` に在るためである〔…規則 2 に反する配置〕。★定数の移設は波及が読めないため単独の手番が要る」 | 機械検査は M37-06 から在る（`web/src/features/combo/modifier-flag-labels.sync.test.ts`）。**定義は M45-04 で `web/src/constants/modifier-flag.ts` へ移した**。`check-enum-sync.sh` が flag を見ないのは今も事実だが、**理由は置き場ではない**。同検査は `internal/model` の列挙定数を起点にしており、flag は Go 側で `internal/service/notation/resolver.go` の非公開の map `flagText` に在るからである（`resolver.go` と `modifier-flag.ts` の注記はこの内容に直した） | 「機械検査は無い」は M37-06 ／ 理由づけと「移設が要る」は **M45-04** |
| :261 | 「`parry_drive_rush` はサーバ『生ラッシュ』／ UI『パリィドライブラッシュ』の食い違いが残っている」 | 両側とも「生ラッシュ」（同じ節の :331 はすでに新しい内容） | M37-06 |
| :321 | 「★残るのは (a) 本節との一致 と (b) 定数の置き場である」 | **(b) は M45-04 で解消した**。残るのは (a) だけで、DES-004 そのものはどの検査からも見られていない | **M45-04** |

⇒ DES-004 §2.3 の冒頭の注記（:257-261）と :321 を、上の「実態」の列の内容へ改めてほしい。表の本体（:267-296）と :329-332 は直す必要が無い。

- `cancel_drive_rush` の表示語は Go が「キャンセルラッシュ」、TS が「キャンセルドライブラッシュ」で割れている。:332 がこれを開発者裁定（2026-09-14）による意図した割れとして記録しているので、食い違いとしては挙げない。
- DES-004 に `labels.ts` という文字列は出てこない（`grep -n "labels.ts" docs/design/04-notation-spec.md` は 0 件）。

### §1-2 Go と TS の同じ値を突き合わせるテストの置き場（§9.4-1 (a) の as-built）

| 値 | 正本 | 写し | 突き合わせ |
|---|---|---|---|
| 位置の帯（7 行・上限 160） | `internal/model/position.go` `PositionBands`・`MaxPositionMass` | `web/src/constants/position.ts` | **Go のテスト**が TS を読む：`internal/model/position_sync_test.go` `TestPositionBandsAreMirroredInWebConstants`。件数・並び・値を照合する |
| 重複コンボの issue コード | `internal/service/validation` `CodeC02Duplicate` | `web/src/constants/api-error.ts` `VAL_C02_DUPLICATE_COMBO`（**新設**） | **Go のテスト**が TS を読む：`internal/service/validation/val_code_sync_test.go` |
| flag の表示語 | `notation/resolver.go` `flagText` | `web/src/constants/modifier-flag.ts`（**移設**。`features/combo/labels.ts` は再 export だけを持つ） | **Vitest** が Go を読む（M37-06 の既存テスト。import 先を移設先へ変えた） |
| zip の中のファイル名 | `internal/service/comboio` `ComboCSVName`・`SetupCSVName`（**export した**） | 写しは無くした（API 層の `extractZip` が参照する） | — |

⇒ 次の 2 点を明文化するかどうかの判断材料として渡す。

- `AGENTS.md` §4 の「列挙定数の同期」は、`check-enum-sync.sh` が拾わない値（`internal/model` の外の定数・数値の表）の扱いを書いていない。本サブ（と前例の `appupdate/failurekind_sync_test.go`）は「正本の側のテストが写しのファイルを読む」形で統一した。playbook §4.8 か `.claude/rules/enum-sync.md` に、この型を書き足すかどうか。
- DES-002 §7.6（zip の契約）には、名前の定数の所在（`service/comboio`）を書いてもよい。

### §1-3 `check-enum-sync.sh` の散在とベースライン（指示書 §4.4 ・§7.4 の指定）

- 散在は **29 件 → 28 件**（ベースライン 28 件、「ベースラインどおり(増加なし)」）。超過の 1 件は `dash_forward` だった。生の文字列が 3 ファイルにあり、3 ファイルとも `MOVE_CODE_DASH_FORWARD` を参照する形にした（`controllerTypes.ts` の union は `typeof MOVE_CODE_DASH_FORWARD`）。
- **`BASELINE_SCATTER` は下げていない**（28 のまま）。下げてよい値は **28** で、今の値と同じである。本サブで超過が解消しただけで、ベースラインそのものを下げる余地は無い。（3b）の Size・Stance をベースラインへ入れるかどうかは、改善レーン 束 1 の射程である。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 決定 |
|---|---|
| §9.4-1 Go と TS の同じ値の守り方 | (a) 両側に置いたまま、食い違えば赤になる突き合わせのテストを足す（設計卓の推し） |
| `controllerTypes.ts` の論理ボタンの union | `typeof MOVE_CODE_DASH_FORWARD` にする（型の集合は変わらない） |
| DES-004 との食い違い | 値は変えず、報告に書く（§1-1） |

### 3-2 推測で進めた点（指示書 §9.2 の範囲）

- 定数・ファイル・テストの名前（`ComboCSVName`・`SetupCSVName`・`VAL_C02_DUPLICATE_COMBO`・`constants/modifier-flag.ts`・`position_sync_test.go`・`val_code_sync_test.go`・`extract_zip_internal_test.go`・`findQueryKeyViolations`）。
- flag の移設で `labels.ts` に再 export を残した。既存の import 先 10 ファイルは書き換えていない。値の置き場は 1 か所になっている。
- 個数のテスト（§1.2-6）では、列挙が裏付ける 5 行だけを定数から数える形にした。キャラ固有状態・起き攻めの全数・区分フィルタ・キャラクターの行は、単一の列挙定数を持たないのでリテラルのままである。
- queryKey の規約（§1.2-7）は、宣言（`const xKey = [`）ではなく**渡す側**を見る規則にした。値が `queryKeys.` で始まらない形・省略記法・クエリ操作 13 種の第 1 引数を見る。既知の誤検出は 3 形あり（`queryFn: ({ queryKey })` の分割代入・型注記・三項演算子）、規則の注記に書いた。本番コードの現状は 0 件である。

## §4 設計担当が未把握の残課題・申し送り

### §4-1 push（解消済み）

- 当初の `git push origin claude/m45-02-work` は `! [rejected] (fetch first)` で拒否された。リモートの同名ブランチ（`60990c4`）は M45-02 の作業である。
- 開発者がブランチ名の誤りを訂正した（正しくは M45-04）。同じ HEAD に `claude/m45-04-work` を作り、push した（`* [new branch]`）。**設計卓は `claude/m45-04-work` の HEAD で本書を読める。**
- リモートの `claude/m45-02-work` には触っていない。ローカルの `claude/m45-02-work` も残っている（削除は開発者の手番）。

### §4-2 followup の閉じ

指示書 §1.2 の 7 行のスラッグは、すべて本サブで直した。

- `position-bands-duplicated-go-and-ts`
- `modifier-flag-labels-triplicated-without-check`。(a) の Go ⇄ TS と (b) の定数の置き場は済んだ。DES-004 との一致は検査の外のまま残る（§1-1）
- `zip-entry-name-constants-duplicated`
- `combo-editor-val-c02-literal-scattered`。研究報告は 4 か所としていたが、実際は 5 か所だった（`ComboImportPage.tsx:379` のテンプレート文字列）
- `enum-sync-dash-forward-literals`
- `option-count-literals-do-not-track-enum`
- `query-keys-convention-test-blind-to-constant`

⇒ 既存行の更新として、状態を「閉」にしてよい。`modifier-flag-labels-triplicated-without-check` だけは、残る部分（DES-004 が検査の外）を DES-004 の改訂（§6）へ寄せて閉じるか、行を残すかを設計卓が決める。

### §4-3 レビュー低指摘の繰越

- 低-1 のうち「規則を緩めて誤検出を消す」部分は採らなかった。理由は 2 つある。本番コードの現状は 0 件で、誤検出は赤くなる側に倒れる。また、分割代入を除くには括弧の対応を見る正規表現が要り、検査が脆くなる。既知の形を規則の注記へ書くことで代えた。新しい followup 行は不要と判断した。

### §4-4 開発者の手動確認（済み）

- 2026-10-11 に開発者が確認し、問題は無かった。自動テストが画面の上までは確かめていない 2 点を見てもらった。
  - 取込の重複行のバッジ：「既存コンボ(ID N)と重複」が 1 つだけ出た。
  - 書き出した zip の取り込み：重複行以外がプレビューに出て、取込もできた。
- 詳細は完了報告の §12。

## §5 参考（触れていない＝不変の証跡）

- 値の不変：`position_test.go`・`position.test.ts`・`service_test.go` の `unzip(...)["combos.csv"]`・既存テストのリテラル `"VAL-C02"`（`saveError.test.ts`・`DuplicateWarning.test.tsx` 等）は、変更せずに緑。
- `go.mod`・`web/package.json`・`migrations/`・`docs/design/`・`docs/handover/followup-backlog.md` の差分は 0（`git diff --stat 295fbfe -- <各パス>` が空）。
- `scripts/check-enum-sync.sh` は変更していない（`BASELINE_SCATTER=28` のまま）。
- E2E 全数は 461 本で、基準値と同数（spec の追加・削除 0）。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] DES-004 §2.3 の冒頭の注記（:257-261）と :321 を §1-1 の「実態」の列へ改める（`CHANGE` にするか、軽微な改訂とするかは設計卓が判断する）
- [ ] （任意）DES-002 §7.6 に、zip の名前の定数の所在を足す（§1-2）
- [ ] （任意）`.claude/rules/enum-sync.md` か playbook §4.8 に、`internal/model` の外の値は「正本の側のテストが写しを読む」と書き足す（§1-2）

番号は起票時に registry で採番する。マイグレは作成していない。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施は設計担当）。

- **置き場を移す変更では、否定形確認の grep 語に「移す前の置き場のファイル名」を必ず入れる。** 本サブは「緑のまま失効」「定数の移設」等の*前提の語*で走査したため、`labels.ts` を指す注記 4 か所を取りこぼした（レビュー 高-1）。注記は前提を語らず、場所を名指すことが多い。⇒ 移設の否定形確認は「前提の語」と「旧パス」の 2 系統で走査する。
- **散在の検査は、検査を直すために書いたコメントも数える。** `"dash_forward"` を引用符付きでコメントに書いたため、散在が 1 件残った。⇒ 生の文字列を消すサブでは、注記の中でも引用符を付けない（または検査を回してから確定する）。
