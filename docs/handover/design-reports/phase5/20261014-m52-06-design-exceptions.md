# 設計伝達レポート（例外レポート） — `M52-06`（Go の波 2：取込の `csvcore.decodeRow` を分ける）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-14。`/ipf M52-06` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M52-06-split-csvcore-decoderow.md` v1.0.0 |
| 実装コミット | ブランチ **`claude/m52-06-split-csvcore-decoderow`**（push 済み。**detached HEAD で起動したため `git branch` で名前を付けた**＝§4-2）。着手基点 `597f937`。段 0 `14002b5` ・分割 `5fbad97` ・注記 `704de97` ・取り込み `ee52a30` ＋ docs |
| 関連 | 完了報告 `docs/progress/M52-06-completion-report.md` ／ レビュー `docs/progress/m52-06-review.md` |
| レビュー集計 | 高 0 / 中 1 / 低 3 ＝ 全 4 件。採用 4 / 不採用 0。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE 0 ／ マイグレ 0 本 ／ 新規依存 0（`gocyclo` は scratchpad の `GOBIN` だけ）／ prod の差分は `internal/service/comboio/csvcore/validate.go` だけ ／ `docs/design/` ・`followup-backlog.md` の差分 0 |
| API・画面 | 変更なし（取込の検証の結果 ・順 ・文言は前後で同一。§5） |
| Plan の承認 | 2026-10-14。§9.4-1 は **(a) 常設の golden**（開発者が目的の説明を求めた後に選択） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §4-1（課題の積む順は既存のテストでは守られておらず、新しい golden だけが拾う。後の波の安全網の形）。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 分割後の形（`internal/service/comboio/csvcore/validate.go`）

`decodeRow`（15 行目）は次の順に呼ぶだけになった。課題はこの順に積まれる。

セル上限 `checkCellSizes` → キャラ `decodeCharacter` → is_draft → 起き攻め 13 列 `decodeOkiFlags` → マス 2 ＋ starter `decodePositionAndStarter` → DR の整合 `checkOkiDRConsistency` → 数値 `decodeNumericFields` → enum `decodeEnumFields` → 自由文 ・メディア `decodeFreeTextFields` → `decodeSituation` → `decodeTags` → `decodeRecipe` → 必須欄 `validateC15RequiredForPublished` → `finalize`

| | 前 | 後 |
|---|---|---|
| `decodeRow` の複雑度 ／ 行数 | 26 ／ 204 | **1 ／ 38** |
| 切り出した 11 関数の最大 | — | `decodeRecipe` 10 ／ 37 |
| カバレッジ | 100.0% | `decodeRow` と 11 関数すべて 100.0% |

- 置き場は同じ `validate.go`（554 → 604 行）。新しいファイルは作っていない（§9.2）。
- 段 0 の比較の差 **0**（golden ・一時の全数キャプチャ 120 呼び出し）／ 識別子の多重集合（`--dump`）の差 **0** ／ `go doc -all` の差 **0**。
- **設計書の `<pkg>/<file>.go` の行**: `docs/design/` に `csvcore/validate.go` ・`decodeRow` を指す行は **0**。直す行は無い。

### §1-2 常設の golden（新しい安全網）

- `csvcore/decode_row_golden_test.go` の `TestDecodeRowGolden` を足した。入力は `testdata/decode_row_golden_input.csv`（32 行 ＋ 列の足りない行 2）と `testdata/export_golden_combos.csv`。設定は 3 通り（既定 ／ Lookup ＋ EnumStrict ／ セル上限 64）。`ParseAndValidate` の `Result` 全体を `testdata/decode_row_golden.json` と比べる。
- **⇒ 今後、取込の検証の規則 ・文言 ・重大度 ・順を意図して変えるサブ（CHANGE を伴うもの）では、この golden が赤になる。** 期待値の更新は `TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/service/comboio/csvcore/ -run TestDecodeRowGolden`（書き出しの golden と同じ環境変数）。更新したら差分を読むこと。
- ⇒ `SUPP-001` §5.5 等に golden の一覧があるなら、1 行足すかは設計卓の判断。指示書テンプレートに「取込の検証を変えるなら golden を更新する」を書くかも同じ。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 確定 |
|---|---|
| §9.4-1（段 0 を常設にするか） | **(a) 常設の golden**。開発者は先に「どういう目的のテストか」を尋ね、(a) ／ (b) の得失の説明の後に選んだ |
| ブランチ | 開発者の許可を得て `git branch claude/m52-06-split-csvcore-decoderow`（§4-2） |

### 3-2 推測で進めた点（指示書 §9.2）

- 関数の名前 ・置き場（同じファイル）・golden の入力の行と設定 ・出力の形（JSON）。
- 課題を積む先の渡し方: 既存の 2 つの形（field ヘルパの `rr *RowResult` ／ `validateC15RequiredForPublished` の `add` クロージャ）を関数の性質で使い分けた。課題のスライスを返して呼び手で連結する案は、積む順の責任が呼び手へ移るので採らなかった。
- 一時の全数キャプチャ: `ParseAndValidate` を一時的に書き換えて全テストの呼び出しを記録した（コミットしていない。毎回戻して `git status` で確かめた）。

## §4 設計担当が未把握の残課題・申し送り

### §4-1 （申し送り・登録は任意）後の波の安全網の形

- **何が起きたか**: 破壊確認で `decodeSituation` と `decodeTags` の呼ぶ順を入れ替えた。**既存のテストはすべて緑**のまま通り、`TestDecodeRowGolden` だけが赤になった（完了報告 §4）。レビューでも、入れ替え 11 通りのうち 1 通り（キャラを is_draft の後へ）が golden でも緑のまま通った。Phase C で入力を 2 行足し、塞いだ（レビュー 中-1）。
- **理由**: 既存のテストは行ごとに「狙ったコードが出るか」の 1 点を見る形であり、課題の**順**や狙っていない列は見ない。
- **割付の候補**: 同じ形の関数（`decodeSetupRow` 13 ／ 77 行 ・`ParseSetupsCSV` 17 ／ 89 行。どちらも今の範囲の外）や、検証を積む形の関数を後で分ける波では、**`Result` 全体を凍結する golden を先に置き、課題が重なる行を入れる**。指示書テンプレートの段 0 に書くかは設計卓の判断。
- 新規登録は不要と考える（申し送りだけ）。

### §4-2 （既存の候補の追加の観測）`session-started-on-main-without-claude-branch`

- 本セッションは **detached HEAD**（`HEAD detached from refs/heads/main`）で起動し、`claude/` ブランチが無かった。`M52-04` ・`M52-05` の `main` 起動と同型であり、3 本続けて起きた。
- 改善レーン（`20261013-improvement-lane-branch-guard`）の確認はまだ製造 CLI に入っていなかった。製造は手順の冒頭で `git branch --show-current`（空）と `git status` で検出し、開発者に聞いてから `git branch` で名前を付けた。
- **新しい落とし穴（改善レーンの手順書に足す候補）**: `git branch <名前>` は**その時点の HEAD** に名前を付ける。コミットを積んだ後に最初の push をすると、**基点のままのブランチが push される**（本セッションで 1 度起きた。`597f937` が push された）。⇒ **push の前に毎回 `git branch -f <名前> HEAD` を打つ**、と手順に書くこと。
- **既存の候補の更新**（追加の観測 1 件）。

### §4-3 レビュー低指摘の繰越

なし（低 3 件はすべて採用した）。

### §4-4 停止時記録の原稿

なし（往復 1 回で未解消の指摘なし）。

## §5 参考（触れていない＝不変の証跡）

- 段 (ii)（Phase C の後）: Go `make test-go-debug` EXIT=0（ok 71 ・FAIL 0）・Vitest 255 files ／ 3349 ・E2E 463 passed。着手前の基準値と一致（完了報告 §6.2）。
- `csvcore` の外の prod の差分 0 ／ 公開の API（`go doc -all`）の差分 0 ／ `--dump` の差分 0（完了報告 §3）。
- 既存のテストの期待値は変えていない（`decode_row_branches_test.go` の差分は注記 8 行だけ）。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

なし（振る舞いを変えていない。設計書に直す行も無い）。

## §7 教訓（retrospective 行き）

※ 親は本節を読まなくてよい（設計担当が `retrospective-log` へバッチ反映する）。

- **分割の安全網を「狙った 1 点を見るテスト」とカバレッジ 100% で済ませると、呼ぶ順の入れ替えは素通りする。** 本サブは `decodeRow` 100% の状態で順を入れ替えても既存テストが緑だった。⇒ 結果を積む関数を分けるときは、**出力全体を凍結する golden ＋ 複数の段の結果が同じ行に重なる入力**を先に置き、**呼ぶ順の入れ替えで破壊確認する**。
- **golden の期待値は、変える前の実装で生成する。** 取り込みで入力を足したとき、期待値を分割前の `validate.go` に差し替えて作り、分割後で緑を確かめた。変えた後の実装で生成すると、比べる先が比べられる側から作られてしまい、何も示さない。
- **`git branch <名前>` で HEAD に名前を付ける回避は、push の前に毎回 `git branch -f` が要る。** 名前は付けた時点のコミットに留まり、後のコミットについてこない（§4-2）。
