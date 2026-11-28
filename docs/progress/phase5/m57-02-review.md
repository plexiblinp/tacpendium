# M57-02 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M57-02-input-limits.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M57-02-review-checklist.md` v1.0.0 |
| 対象差分 | `9d431db..10c389a`（`92e2713` ・`f153f61` ・`01cef7a` ・`10c389a`） |
| 完了報告 | `docs/progress/M57-02-completion-report.md`（草稿。§7 の Vitest ・E2E、§7.1、§10、§11 はプレースホルダ） |
| レビュー担当 | 品質レビュー担当（Claude Code）/ 2026-11-13 |

---

## 総評

最重要ゲートの (1) と (3) は満たしている。§4.1 の 10 個は番号と値のとおりで、コード経路を自分で辿った範囲では、書き込みの入口に抜けは見つからなかった（POST ・PUT ・PATCH 非昇格 ・昇格 ・materialize ・同梱 `setups[]` ・`POST .../setups` ・名前だけの setup PATCH ・CSV のプレビューと確定）。スキーマ ・`migrations/` ・`docs/design/` ・`followup-backlog.md` ・依存 ・起動の側（`config.Load` ・`log.Init`）にも差分は無い。

一方、ゲート (2) は文字どおりには満たしていない。仮の名前 `VAL-LOCALID-DUP` が `docs/` の外に 1 件残っており、完了報告 §8 に貼られた grep の「0」は HEAD では成り立たない。

ほかに、実装が変わったのに旧のまま残った記述が 3 か所ある（CSV のメディア列の「検証エラーを出さない」、`validateConfig` の「起動時の validate() と同等」、PATCH の検証の列挙）。どれも動作は正しくテストは緑のままなので、人が読む以外に見つける経路が無い。本プロジェクトの較正に従い「高」に置いた。

Go の関連パッケージは自分で回して緑だった（後述の制約事項）。

---

## 設計準拠性レビュー結果

| # | 項目 | 評価 | 所見 |
|---|---|---|---|
| 1 | §4.1 の番号 ・値（C22〜C25 ・S10 ・S11 ・G01〜G04） | ◎ | 正本 `internal/model/input_limits.go` の 6 定数が 2000 ／ 200 で、写し `web/src/constants/input-limits.ts` と一致する（同期テスト `input_limits_sync_test.go` あり）。コードの文字列も §4.1 のとおり |
| 2 | 書き込みの全入口（§3.3-3） | ○ | `ValidateComboForCreate`（POST ・PUT ・昇格 ・CSV の確定）、`ValidateMetadataRanges`（PATCH 非昇格・送られた欄だけ）、`ValidateComboLengths`（materialize・`materialize.go:204`）、`ValidateSetupCreate`（同梱 ・`POST .../setups` ・CSV の確定）、`ValidateSetupUpdate` に加えて名前 ・説明だけの PATCH は `UpdateSetup` の else 枝（`setup/service.go:554-561`）、CSV のプレビューは `csvcore` の鏡。`InsertCombo` ・`InsertSteps` ・`InsertSetup` ・`UpdateMetadata` ・`UpdateSetup` の呼び元を全数 grep し、ほかに書き込みの経路が無いことを確かめた。減点は中-1（modifiers の `type` ・`flags` がサーバ側で無制限） |
| 3 | 上限ちょうどは通り、1 超えると ERROR ／ 入口ごとのテスト | ○ | 作成（本登録 ・仮登録）・PUT ・PATCH 4 欄 ・昇格 ・materialize ・同梱 ・setup の作成 ・更新 4 形 ・CSV の行にテストがある。CSV の確定には comboio の層の専用テストが無く、`comboSvc.Create` と preview のテストで間接に守っている（低-6） |
| 4 | CSV はその行だけ ERROR ・無害化を剥がした後に数える | ◎ | `decodeFreeTextFields`（desanitize）の後に `checkComboTextLengths` を呼んでいる（`csvcore/validate.go:39-40`）。`TestM5702_MemoLimit_CountsAfterDesanitize` もある |
| 5 | 字数の数え方（§9.4-1） | ○ | zod 4.6.7 の `string().max()` は `util.codePointLength` で数えることを `node_modules/zod/v4/core/checks.js:273` ・`util.js:619` で確かめた。Go の `utf8.RuneCountInString` と単位が揃っている。ただし画面の `<textarea maxLength={2000}>` は UTF-16 の単位で数え、しかも定数ではなくリテラルで書いてある（中-2） |
| 6 | 画面のステップ数の上限（§9.4-3＝追加を無効＋短い表示） | ◎ | `useStepListEditing.add` の 1 か所で止めている。RecipeBuilder ・SetupRecipeEditor で `add` 以外に手数を増やす操作（insert ・paste ・duplicate）は無く、物理入力（`useStepDetection` → provider）も `add` を通る。技変更中の置き換えは通る。zod の `steps.max(200)` も保存の前の防御として入っている |
| 7 | `VAL-G01`〜`G04` ・応答の形（`VAL-P08` と同じ） | ◎ | `{field, message}` で code を持たない（開発者の決定どおり）。G01 の値域は `log.ValidLevel` → `parseLevel` を正本にしている |
| 8 | `VAL-G03` の正規化した絶対パスでの比較 | ○ | ログは `ResolveAppPath`（基準は AppBaseDir）、DB は `dbinfra.ResolveDBPath` ＋ `filepath.Abs`（基準は作業ディレクトリ）で解決している。起動時の `main.go:87,106` → `dbinfra.Open` と同じ基準であることを確かめた。`-wal` ・`-shm` ・`-journal` も見ており、大小の無視は Windows ・macOS だけ。残る穴は低-1 ・低-2 |
| 9 | 起動の側を変えていない | ◎ | `internal/config/` と `cmd/` に差分は無い。`internal/infra/log/log.go` は `ValidLevel` を足しただけで、`Init` ・`parseLevel` は変わっていない |
| 10 | 仮の名前の 5 コードが 0 件（`docs/` の外） | × | 1 件残っている（高-1） |
| 11 | ロケール 5 言語 | ○ | 5 言語すべてで `errors.val.*` 4 キーと `comboImport.val.VAL-I11` を差し替え、新しいキーを足している。`ja` の `errors.val.*` が空文字なのは既存の形どおり。セットプレイの補足の CSV の文面は誤読を招く（中-5） |
| 12 | 既存の行 ・スキーマ ・`migrations/` ・`docs/design/` ・`followup-backlog.md` を変えていない | ◎ | `git diff --stat 9d431db -- migrations docs/design docs/handover go.mod web/package.json` の出力は空 |
| 13 | E-225（新規ファイルの deletions） | ◎ | `git diff --numstat --diff-filter=A 9d431db` は 10 本すべて deletions 0 |
| 14 | §4.3 の破壊確認 3 つ ・戻した後の `git status --short` | ○ | 3 つとも出力がある。(3) では「既存の検査では検出できない」と正直に書いている。ただし「戻した後」の `git status --short` は「空」と書いてあるだけで、出力そのものが貼られていない |
| 15 | Plan の承認の引用（§9.4） | ◎ | §1.1 にある。§9.4-1 を問わなかった理由も根拠付きで書いてある |
| 16 | 開発者の手動確認（§7.1-5） | 不明 | 未実施（完了報告 §9＝開発者の手番）。完了承認の前提として高-5 に置いた |
| 17 | 段 (ii) の全数（rules-work-map §2.2 ・§2.4） | ○ | Go は `make test-go-debug` の EXIT=0 ・FAIL 0 ・ok 73 が貼られている。Vitest ・E2E ・常設の検査はプレースホルダ（指摘しない）。ただし §7.3 が緑を求める `check-code-doc-refs.sh` は、今は EXIT=1 になる（中-3） |
| 18 | 常設の golden（§2.3） | ◎ | 差は 0 と報告されている。仮の 5 コードの文字列は `docs/` の外では Go とロケールにしか無く、golden には無いことを自分で確かめた |

---

## 設計準拠性以外の指摘事項

- **コーディング規約**: 公開した識別子（`ValidLevel` ・`ValidateComboLengths` ・`ValidateSetupLengths` ・定数）にはどれも godoc がある。エラーの wrap ・`context.Context` の規約に反するところは無い。`go vet ./internal/...` は EXIT=0。
- **列挙の同期**: `bash scripts/check-enum-sync.sh` は「ベースラインどおり(増加なし)」。
- **定数の散在**: 画面に `maxLength={2000}` のリテラルが 4 か所残っている（中-2）。
- **セキュリティ**: VAL-G03 は防御を足す方向の変更であり、緩めているところは無い。`ValidateDataPath` との二重の issue（同じ `logging.file` に 2 件）は起こりうるが、害は無い。
- **ライブラリ**: 新しい依存は無い。

---

## 推奨修正（優先度別）

### 高（M57 完了前に修正必須）

- **高-1**（ゲート (2) ・完了報告の正しさ）: `web/src/features/combo/m57-02-input-limits.test.ts:112` のテスト名 `"取込のプレビュー: VAL-I11(旧 VAL-LOCALID-DUP)と上限のコードが訳文になる"` に仮の名前が残っている。指示書 §4.2 は「仮の名前は 1 つも残さない（`docs/` の歴史の記録は除く）」と定めており、チェックリスト §6 はこれを重大としている。さらに、完了報告 §8 に貼られた `grep ... | wc -l` → `0` は HEAD（`01cef7a` 以後）では `1` になる。同じコマンドを自分で回して確かめた。⇒ テスト名から旧の名前を外し、§8 の grep を取り直して貼り替えること。
- **高-2**（記述の失効）: `internal/service/comboio/csvcore/validate.go:193` の `// メディア 3 列(M17-01): 緩検証=検証エラーを出さない。` は、本サブで VAL-C24（ERROR）を足したため誤りになった。直上の `:188` の godoc「…そのまま復元する。検証はしない。」は、関数単体としては正しいが、長さは呼び出し側の `checkComboTextLengths` が見ることを書き添えないと「メディア列は検証しない」と読まれる。`csvcore/combo.go:65` の「緩検証」も、形式は強制しないが長さは見る、と書き分けるのが望ましい（zod 側の `schema.ts:104` 「形式強制はしない(最大長のみ memo と同基準)」は正しい書き方である）。
- **高-3**（記述の失効）: `internal/service/config/service.go:431` の godoc「既存 internal/config/config.go の validate() と同等ロジックを実装する」と、`:268` のコメント「バリデーション(既存 internal/config.validate() と同等ロジック)」は、もう成り立たない。VAL-G01〜G04 は PUT だけの検証であり、起動時の `validate()` は（指示書 §1.3 のとおり）見ない。⇒ 「PUT の側は起動時より厳しい（G01〜G04）」と書き直すこと。そのまま残すと、後任が「同等」に戻そうとして G 系を起動の側へ写すか、PUT から外すおそれがある。
- **高-4**（記述の失効）: `internal/service/combo/update_metadata.go:209-213` のコメント「範囲は Create 経路と同一基準(VAL-C04/C05/C13/C19 = ERROR で保存中止、VAL-C10 = WARNING)」は、PATCH が見るものの列挙として不完全になった。`ValidateMetadataRanges` は VAL-C22 ・C24 も見るようになっている（`validation/combo.go:319`）。⇒ 列挙へ C22 ・C24 を足すか、列挙をやめて godoc を指すこと。
- **高-5**（完了承認の前提。製造の欠陥ではない）: 指示書 §7.1-5 の開発者の手動確認 (a) ・(b) が未実施である（完了報告 §9）。チェックリスト §6 は「手動確認が無い」を重大としているため、結果を完了報告 §9 へ記入してから受理すること。

### 中（M58 着手と並行可）

- **中-1**（F-06 の残り ・§3.3-2 の数え）: `model.Modifiers` の `Type` と `Flags []string`（`internal/model/combo.go:161-165`）は、サーバ側で値域も長さも見ていない（`internal/service/validation` ・`setup` ・`csvcore` を grep して確かめた）。完了報告 §2-2 は「`flags` ・`type` は固定選択の値」としているが、DES-004 §2.3 の書き方は「flags マスタは固定選択式＝**UI 担保**・自由入力不可」であり、固定されているのは画面だけである。⇒ API ・CSV からは任意の長さの `type` ・任意の個数と長さの `flags` を保存できる。F-06（保存される量）の型が修飾の中に残っている。値域の検証にするか、長さの上限にするかは本サブの §4.1 の外にある決めごとなので、設計伝達レポート §4 に候補として書き、設計卓へ回すこと。
- **中-2**（定数の写しの抜け ・字数の単位）: `web/src/features/combo/components/MemoAndLinksSections.tsx:82,125,136,147` の `maxLength={2000}` がリテラルのままである。`input_limits_sync_test.go` が見るのは `constants/input-limits.ts` だけなので、定数だけを変えると入力欄が古い値のまま残り、どの検査も気づかない。また HTML の `maxLength` は UTF-16 の単位で数えるため、絵文字などのサロゲートペアを含む文字列は 2000 コードポイントより手前で止まる。`input_limits.go:10-11` の注記「利用者が見る字数と一致する」は zod についてしか成り立たない。⇒ 入力欄も定数を参照させること。単位のずれは「画面の方が厳しい側」で無害なので、注記を直すだけでもよい。
- **中-3**（§7.3 の検査）: `bash scripts/check-code-doc-refs.sh` は今 EXIT=1 になる（NG 115 行。うち VAL-C22〜C25 ・S10 ・S11 ・G01〜G04 が `DES-006` に未記載）。番号を先に振ったのは指示書であり、`DES-006` へは設計卓が受理の手番で反映する。⇒ 構造上、受理までは赤が正しい。それでも指示書 §7.3 は緑を求めているので、完了報告 §7.1 にこの事情と NG の内訳を逐語で貼ること。あわせて、NG に混ざっている `CHANGE-008`（`internal/api/combo/dto.go:149` ・`web/src/features/combo/types.ts:338`）が基点 `9d431db` の時点から NG だったのかを書くこと。不明: 本レビューは基点で同検査を回しておらず、判断できない。
- **中-4**（記述の失効に近いもの）: `internal/api/user/handler.go:81` の「コード名は推測で付けた仮の名前(設計卓が DES-002 へ載せる)」。指示書 §1.3 は `user_name_invalid` を「今の名前のまま確定する＝設計卓の判断」としている。改名しないこと（N-1）は正しいが、「仮の名前」という注記は確定と食い違う。本サブの差分の外であり、`DES-002` への反映は受理の手番なので「中」に置いた。受理で `DES-002` に載った時点で、本来は高と同型の失効になる。
- **中-5**（CSV のプレビューの文面）: セットプレイの行で、ステップの補足が上限を超えると、issue は `[VAL-S11] recipe: step[i]: notes exceeds …` になる（`csvcore/validate.go:650` は `ColSetupRecipe` を渡している）。これを `comboImport.val.VAL-S11`＝`"{{col}}が長すぎます"` と `col.recipe`＝`"レシピ"` で組むと、表示は「レシピが長すぎます(N行目)」になる。利用者には VAL-S10（ステップが多すぎる）と区別がつかない。コンボの側は VAL-C25 に専用の文面（「ステップの補足が長すぎます」）があるのに、セットプレイの側は名前 ・説明と同じ VAL-S11 の文面を使い回しているため起きる。

### 低（将来対応）

- **低-1**（VAL-G03 の比較の相手）: 環境変数 `TACPENDIUM_DB_PATH` があると、実行時の `cfg.Database.Path` は環境変数の値に置き換わっている（`config.go:365` の `applyEnvOverrides`）。保存のときは `configForPersistence`（`service.go:393`）がディスク上の `database.path` を残す。そのため、環境変数なしの次の起動で開く DB（ディスク上の値）とは比べていない。開発 ・テストに限られる経路なので「低」に置いた。
- **低-2**（パスの正規化の範囲）: `normalizePath` はシンボリックリンク ・Windows の 8.3 短縮名 ・UNC ／ `\\?\` 形を解決しない。同じファイルを別の書き方で指すと、比較をすり抜けうる。注記に射程を書くか、`EvalSymlinks`（失敗したら Abs へ落とす）を検討すること。
- **低-3**: VAL-G01 の文面（`service.go:507`）が値の一覧 `"debug", "info", "warn" or "error"` を自前で書いている。正本の `parseLevel` は `warning` と空文字も受けるうえ、`parseLevel` だけを変えると文面がずれる（`ValidLevel` の注記が避けようとした型の小さな残り）。
- **低-4**（完了報告の数え）: §2-1 の「全リポジトリ 123 件、うち `docs/` 84 件」。基点 `9d431db` で `git grep` すると、`docs/` は 62 行 ・86 出現、`docs/` の外は 39 行 ・39 出現だった。`docs/` の外の 39 は一致するが、`docs/` の件数は単位（行か出現か）が書かれておらず再現できない。単位を書き添えること。
- **低-5**: セットプレイの名前 ・説明の入力欄に、画面側の上限が無い（サーバの 2000 字だけ）。超えると保存で 400 が返るので壊れはしないが、コンボのメモと扱いが違う。指示書 §1.2-3 は「文字数は今のまま」なので本サブの範囲外である。
- **低-6**: CSV の確定の経路（`comboio/import.go:260` ・`:316`）に、上限を超えた行を確定へ回したときの comboio の層のテストが無い。今は `comboSvc.Create` ・`setupSvc.CreateSetup` のテストと、csvcore のプレビューのテストで間接に守っている。
- **低-7**（F-06 の射程の外）: `combo_punishes.note`（`InsertPunish` の `note`）・タグ名などの自由文にもサーバ側の長さ上限は無い。§4.1 の外なので、残課題として設計伝達レポート §4 に並べる候補である。

---

## 良かった点

- 入口を「表」で数え、着手前に検証を通っていなかった 2 経路（materialize と、名前 ・説明だけの setup PATCH）を自分で見つけて塞いだ。とくに後者で `ValidateSetupUpdate` の呼び出しを `if` の外へ出さず、`else` で長さだけを呼んだ判断は良い。VAL-S06 の振る舞いを変えないという射程の守り方に理由が書いてあり、同じ穴を §4 へ送る形も正しい。
- 字数の単位を推測で済ませず、zod の実装（`codePointLength`）を読んで確かめた。
- VAL-G03 で、ログと DB の解決の基準（AppBaseDir と作業ディレクトリ）の違いを起動の側と同じ形で再現した。SQLite の付随ファイルと環境変数まで見ている。
- 破壊確認 (3) で「既存の検査では赤にならない」を隠さずに報告し、新しいテストで補った。
- 値の正本と写しの同期を、`combo_damage_sync_test.go` の先例と同じ形のテストで固めた。
- 新規ファイルはすべて `+` だけで、既存のテストの期待の変更も最小で、理由が書いてある。

---

## 制約事項

- 本レビューはコード上で判定できる範囲だけを対象にした。実際の動作確認 ・パフォーマンス ・実機テストは別に要る。
- 自分で回したもの（コードは変えていない）:
  - `go test -count=1` を、validation ・combo ・setup ・comboio ・csvcore ・service/config ・api/config ・api/punish ・model ・infra/log の 10 パッケージで回した。すべて `ok`、EXIT=0。
  - `go vet ./internal/...` は EXIT=0。
  - `bash scripts/check-enum-sync.sh` は「ベースラインどおり(増加なし)」。
  - `bash scripts/check-code-doc-refs.sh` は EXIT=1（中-3）。
- Go の全数（`make test-go-debug`）・Vitest ・E2E は回していない（E2E は別プロセスで実行中のため。指示どおり）。
- 不明: 開発者の手動確認 (a) ・(b) の結果（未実施）。設計伝達レポート ・`progress-log.md` の索引行は Phase D の後に作られる予定で、今は存在しないため見ていない。

## 取り込み結果（自動トリアージ）

製造担当（`/implement_plan_full` Phase C）が 2026-11-13 に判断した。取り込みのコミット＝`e0b6c9d`。**「高」の不採用は 0 件**（安全弁の対象なし）。再レビューの往復 0 回（上限 2）。

| ID | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 | **採用** | テスト名から仮の名前を消した（`m57-02-input-limits.test.ts`）。`docs/` の外の grep は 0 件（完了報告 §8 を取り込み後の値に差し替え） |
| 高-2 | **採用** | `csvcore/validate.go` の `decodeFreeTextFields` ・メディア 3 列の注記と `csvcore/combo.go` の注記を「形式は見ない ・字数の上限（VAL-C22 ・C24）だけ掛かる」へ直した |
| 高-3 | **採用** | `config/service.go` の 2 か所の「起動時の validate() と同等」に、G01〜G04 は書き込みの入口だけと書き添えた |
| 高-4 | **採用** | `update_metadata.go` の PATCH の検証の列挙に VAL-RANGE ・C22 ・C24 を足し、C23 ・C25 が無い理由を書いた |
| 高-5 | **採用**（製造の欠陥ではない） | 開発者の手動確認は開発者の手番。完了報告 §9 に手順を置き「未実施」と明記したまま、結果を受けて記入する |
| 中-1 | 不採用 | `modifiers.type` ・`flags` の値域 ・長さは指示書 §4.1 の 10 個の外（§9.1＝値 ・番号を変えない）。設計卓の判断が要るため設計伝達レポート §4 に followup の原稿として残した |
| 中-2 | **採用** | `MemoAndLinksSections.tsx` の `maxLength` 4 か所を定数参照へ。`input_limits.go` の注記に HTML の `maxLength` は UTF-16 の単位であること（画面の欄が厳しい向きにだけ割れる）を書いた |
| 中-3 | **採用** | 完了報告 §7.1 に `check-code-doc-refs.sh` の EXIT=1 の内訳（新しい番号 10 種＝受理の手番で DES-006 に載る ／ `CHANGE-008` 2 件＝本サブが触っていないファイル ・`docs/change-notes/` も不変）を書いた |
| 中-4 | **採用** | `api/user/handler.go` の注記を「`user_name_invalid` で確定」へ（指示書 §1.3） |
| 中-5 | **採用** | 取込の `comboImport.val.VAL-S11` の文言を「{{col}}の文字数が上限を超えています(名前 ・説明 ・ステップの補足のいずれか)」へ（5 言語）。コードは分けない（§4.1 の番号を変えない） |
| 低-1 | 不採用 | 環境変数の上書きは開発 ・テストの経路で、比べる相手は次の起動で実際に開く DB（環境変数の値）を含めている。設計伝達レポート §4 に記録 |
| 低-2 | 不採用 | シンボリックリンク ・8.3 短縮名 ・UNC の解決は、指示書の「正規化した絶対パス」の外（`filepath.Abs` ＋ `Clean`）。§4 に記録 |
| 低-3 | 不採用 | 判定の正本は `ValidLevel`（=`parseLevel`）であり、文面の一覧は利用者向けの案内。判定はずれない |
| 低-4 | **採用** | 完了報告 §2-1 に単位（`docs/` 外は 39 行＝39 出現 ／ `docs/` は 62 行 ・86 出現）を書いた |
| 低-5 | 不採用 | 指示書 §1.2-3 は画面の文字数を「今のまま」とする。サーバ ・CSV は上限を持つ。§4 に記録 |
| 低-6 | 不採用 | 確定は `comboSvc.Create` ・`setupSvc.CreateSetup` を通り、両方に入口のテストがある。§4 に記録 |
| 低-7 | 不採用 | §4.1 の外（punish の note ・タグ名など）。設計伝達レポート §4 に followup の原稿として残した |
