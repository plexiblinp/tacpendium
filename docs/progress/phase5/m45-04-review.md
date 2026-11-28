# M45-04 レビュー報告書

- 対象: 指示書 `docs/instructions/M45-04-duplicated-constants.md` v1.0.0 ／ チェックリスト `docs/instructions/reviews/M45-04-review-checklist.md` v1.0.0
- 差分: 着手基点 `295fbfe` → HEAD `5f468c8`（コミット 5 本: `f84648f` / `2817b84` / `df18f31` / `e9952b7` / `5f468c8`）
- 完了報告: `docs/progress/M45-04-completion-report.md`（Phase C 前の草稿。§6.1・§11 が空であることは指摘対象外）
- レビュー日: 2026-10-04

## 総評

7 行すべてに手が入っており、最重要ゲートの 3 点（値が変わっていない ／ 足した突き合わせが破壊確認で赤になる ／ ベースラインを下げていない）はコード上でいずれも満たされている。位置の帯・VAL-C02 の Go→TS 突き合わせ、flag 定数の `web/src/constants/` への移設、zip 名の一本化、`dash_forward` の定数参照、個数テストの列挙追随、queryKey 規約の拡張は、どれも筋がよく、値は逐語で保たれている。
一方、flag 定数の移設に伴う否定形確認（指示書 §4.5）の走査が「labels.ts」という語を拾っておらず、移設前の置き場を指す注記がコード 4 か所に残っている。動作には影響しないが、本プロジェクトの較正では「撤回済み・失効した記述の残存」は高に置くため、高 1 件とする。

## 設計準拠性レビュー結果

| # | 項目 | 評価 | 所見 |
|---|---|---|---|
| 1 | 位置の帯の突き合わせ（§1.2-1・§4.1） | ◎ | `internal/model/position_sync_test.go` が `position.ts` を読み、7 行の code・境界・代表値・並びと `MAX_POSITION_MASS` を照合する。件数不一致で赤になるため、正規表現の空振りで緑にならない。破壊確認（`corner_self` の `maxMass` 25→26 で EXIT=1）が完了報告 §5.1 にある。§9.4-1 は (a) で Plan 承認済み（報告 §2 に引用あり） |
| 2 | flag の定数の移設と突き合わせ（§1.2-2） | ○ | `web/src/constants/modifier-flag.ts` へ値・並び・コメントを逐語で移し、`labels.ts` は再 export のみ（106 行の移動を差分で確認）。同期テストは移設先を直接 import する。破壊確認（`delay` の表示語）あり。DES-004 との 3 か所突き合わせ結果（17 件一致、flag 外の食い違い 2 点）が報告 §3 にある。**ただし移設前の置き場を指す注記が 4 か所残る（高-1）**、および DES-004 側で本サブにより新たに失効した記述の特定が曖昧（中-1） |
| 3 | zip の名前の一本化（§1.2-3） | ◎ | `service/comboio` の `ComboCSVName` / `SetupCSVName` を export し、API 層の別定数を削除。`extract_zip_internal_test.go` がリテラル名で組んだ zip を読むことを固定し、書き出し側は既存 `service_test.go` が固定する。godoc に DES-002 §7.6 の契約である旨を記載（§7.6 の実在を確認） |
| 4 | VAL-C02 の定数化（§1.2-4） | ◎ | `VAL_C02_DUPLICATE_COMBO` を `api-error.ts` に追加し、報告より 1 か所多い 5 か所（`errors.ts` 1・`ComboEditor.tsx` 1・`ComboImportPage.tsx` 3）を置き換え。本番コードに `"VAL-C02"` の生文字列は残っていない（コメントのみ）。値の固定テストと Go⇄TS 突き合わせテストを追加し、破壊確認あり |
| 5 | `dash_forward` の定数参照（§1.2-5） | ◎ | 3 ファイルを置き換え、union は `typeof MOVE_CODE_DASH_FORWARD`（Plan 承認済み）。本番コードの生文字列は `move-code.ts` の定義 1 か所のみ。`check-enum-sync.sh` は `WARN 28 件(ベースライン 28 件)`・「ベースラインどおり」（レビュー時に再実行して確認） |
| 6 | 個数テストの列挙追随（§1.2-6） | ◎ | 5 行を `*_VALUES.length`（＋中立 1）へ。置き換え後の値は旧リテラルと一致（7+1=8・4・8・4+1=5・3+1=4 を定数の実体で確認）。破壊確認（HIT_TYPE を 11 値へ）で赤 |
| 7 | queryKey 規約の拡張（§1.2-7） | ○ | 3 規則を追加し、純関数 `findQueryKeyViolations` に切り出して違反 6 形・非違反 4 形を常設の自己検査として残した点は良い。破壊確認（一時ファイル）で新規則だけが赤。誤検出しうる形と診断の粒度に改善余地（低-1） |
| 8 | 値の不変（§7.1-2） | ◎ | 帯の境界・ラベル・ファイル名・コードのいずれも差分上で値の変更なし |
| 9 | ベースライン（§4.4・D-335） | ◎ | `BASELINE_SCATTER` は 28 のまま。下げてよい値（28）を報告 §7 に記載。`scripts/` の差分 0 |
| 10 | 否定形確認（§4.5） | △ | 走査コマンドと直した・残した注記の一覧は報告 §9 にあるが、走査語に「labels.ts」が無く、移設で失効した置き場の注記を取りこぼした（高-1） |
| 11 | 変更禁止の面（§2.2） | ◎ | `docs/design/`・`docs/handover/`・`go.mod`・`go.sum`・`web/package.json`・`scripts/` の差分 0（`git diff --stat 295fbfe --` で確認）。スキーマ・API の形の変更なし |
| 12 | 段 (ii) のテスト（§7.2・rules-work-map §2.4） | ○ | Go（`make test-go-debug` EXIT=0・FAIL 0）、Vitest 全数（EXIT=0・255 files / 3348 tests・FAIL 0）、E2E 全数（EXIT=0・460 passed・1 flaky＝基準値と同じ spec）がコマンドと出力付きで貼られている。E2E 基準値は着手前に前景で採取。常設の検査（報告 §6.1）は Phase D 後の欄のため対象外。破壊確認後の `git status` はディレクトリを絞った 2 回分のみ（低-3） |
| 13 | `git diff --stat` の deletions（E-225） | ◎ | 新規 5 本（`extract_zip_internal_test.go`・`position_sync_test.go`・`val_code_sync_test.go`・`api-error.test.ts`・`modifier-flag.ts`）はすべて `+` のみ。`labels.ts` の 117 deletions は移設ブロックの移動で、移設先に逐語で在ることを確認 |
| 14 | progress-log・設計伝達レポート（§7.4） | — | Phase D で行う旨が報告 §7・§11 にある。現時点では未着手（指摘対象外。Phase D での実施を要確認） |

レビュー時に実行した検査（読み取り・テストのみ）:

```
go test ./internal/model/ ./internal/service/validation/ ./internal/api/comboio/ ./internal/service/comboio/ ./internal/service/notation/  → 5 パッケージ ok、EXIT=0
bash scripts/check-enum-sync.sh   → WARN 28 件(ベースライン 28 件)、結果: ベースラインどおり(増加なし)、EXIT=0
bash scripts/check-import-order.sh → 結果: 違反なし、EXIT=0
pnpm exec vitest run (query-keys.convention / optionButtons / api-error / modifier-flag-labels.sync / position / errors) → 5 files / 55 tests passed
pnpm exec tsc --noEmit -p .        → EXIT=0
git status --short                 → 出力 0 行
```

## 設計準拠性以外の指摘事項

1. **（高-1）移設前の置き場を指す注記が 4 か所残っている。** flag 定数の定義は `web/src/constants/modifier-flag.ts` へ移り、`labels.ts` は再 export だけになったが、次の注記は定義・コメントが今も `labels.ts` に在る前提のままである。
   - `internal/model/combo.go:139` 「表示語は … resolver.go の flagText と web/src/features/combo/labels.ts が持つ。値を増やすときは 3 か所を同時に直すこと。」——値を足す担当がこの注記を読むと `labels.ts` を開くが、そこには再 export しか無い。
   - `web/src/features/combo/components/ModifiersEditor.tsx:106` 「分類は並び順(labels.ts のコメント)で表し」——分類のコメント（タイミング系・キャンセル系…）は `modifier-flag.ts` へ移り、`labels.ts` には残っていない。明確に事実と食い違う。
   - `web/src/features/combo/components/VirtualController/SpecialMovePanel.tsx:58` 「`labels.ts` の `MODIFIER_OD_VARIANT_FLAGS`」
   - `web/src/features/combo/components/ModifiersEditor.test.tsx:93` 「表示語そのものは labels.ts に残っている」
   原因は否定形確認（報告 §9）の grep 語に「labels.ts」が無かったこと。Go 側（`resolver.go`・`flagtext_internal_test.go`）と `inputResolution.ts` は直されているので、取りこぼしである。テスト・lint・型検査では検出されない。
2. **（中-1）DES-004 で本サブにより新たに失効した箇所の特定が曖昧。** 報告 §3 (ii) は移設前から古かった :259・:261 を挙げ、§7 は「DES-004 に『labels.ts』と書いてある所があれば」と仮定形で書いている。実際には本サブの結果として次の 2 か所が新たに失効した。設計伝達レポート §1 にはこれを確定形で書くべきである。
   - `DES-004` :259 「フロント側の定義が `web/src/constants/` ではなく `features/combo/` に在るためである」——置き場は移った。しかも本サブが書いた新しい注記（`resolver.go`・`modifier-flag.ts`）は「flags を見ない理由は flag が `internal/model` の定数でないため」としており、:259 の理由づけそのものと食い違う。
   - `DES-004` :321 「★残るのは (a) 本節との一致 と (b) 定数の置き場である」——(b) は解消した。
3. **（中-2）push の扱いの案に、未確認のリモート内容を失う選択肢が含まれる。** 報告 §11 は対応案として「リモートの古いブランチを消してから push し直す」を挙げるが、リモートの `claude/m45-02-work` は中身を確かめられていない（M45-02 の作業と推測しているだけ）。未マージの M45-02 の作業であれば消失する。開発者へ渡す案としては「別名で push する」を第一案とし、削除案には「中身を確認してから」の条件を付けるべきである。あわせて、`git branch -f claude/m45-02-work HEAD`（ref の付け替え）を毎コミット打っている点は、AGENTS.md §10 が許可する「参照系の `git branch`」の範囲を超える ref 操作と読める。開発者の指示の範囲内だったかを報告に明記されたい。
   - 不明: 開発者がブランチ名 `claude/m45-02-work` と `-f` での付け替えまで指示したのかは、完了報告の記述（「開発者の指定名」）からは判断できない。
4. **（低-1）queryKey の新規則が誤検出しうる形がある。**
   - 規則 2（省略記法 `[{,]\s*queryKey\s*[,}]`）は、TanStack の正規の書き方である `queryFn: ({ queryKey }) => …`（分割代入）にも当たる。
   - 規則 1（`queryKey\s*:\s*(?!queryKeys\.)\S`）は、型注記 `queryKey: QueryKey` や、`queryKey: cond ? queryKeys.a() : queryKeys.b()` にも当たる。
   現状の本番コードでは 0 件で、誤検出しても赤くなる側なので実害は無い。ただし、次の担当が正規の書き方で赤を受けたとき、規則を緩めるのか書き方を変えるのかを判断する材料がテストに無い。自己検査の非違反側にこれらの形を足すか、規則の注記に「既知の誤検出」として書くことを推奨する。あわせて、違反の報告がファイル単位で行番号を持たない（`.test(src)` でファイル全体を判定）ため、違反箇所を探す手間がかかる。
5. **（低-2）完了報告 §4 末尾の記述が数え違いに見える。** 「新規のつもりのファイルは 6 本ある（…・`query-keys.convention.test.ts` は既存）」の直後に「新規 5 本は」と続く。括弧書きで既存 1 本を含めて列挙しているため、読み手には 6 本なのか 5 本なのかが分かりにくい。「新規 5 本（…）。`query-keys.convention.test.ts` は既存の変更」と書き分けるのがよい。
6. **（低-3）破壊確認の後の `git status` の証跡が部分的。** 指示書 §5 は「触ったファイルを元に戻し、`git status` で差分が無いことを貼る」を求めるが、報告 §5.1 に貼られているのは `web/src/constants/`・`web/src/lib/` に絞った 2 回分だけで、#1（`position.ts`）は `git diff --stat` の要約、#2・#4 は #6 後の constants/ の結果に含まれると読むしかない。レビュー時点の `git status --short` は 0 行で、実害は無い。Phase D で全体の `git status --short` を 1 回貼れば足りる。

## 推奨修正（優先度別）

- 高（M45完了前に修正必須）:
  - **高-1**: 移設前の置き場（`labels.ts`）を指す注記 4 か所（`internal/model/combo.go:139`・`ModifiersEditor.tsx:106`・`SpecialMovePanel.tsx:58`・`ModifiersEditor.test.tsx:93`）を `web/src/constants/modifier-flag.ts` に直す。あわせて報告 §9 の走査語に `labels\.ts` を足して再走査し、結果を貼る。
- 中（M46着手と並行可）:
  - **中-1**: 設計伝達レポート §1 に、本サブで新たに失効した DES-004 の 2 か所（:259 の理由づけ、:321 の (b)）を確定形で書く（設計書は直さない）。
  - **中-2**: push の対応案から「未確認のままリモートを消す」選択肢を外すか条件を付け、`git branch -f` の使用が開発者の指示の範囲内だったかを明記する。
- 低（将来対応）:
  - **低-1**: queryKey 規則の既知の誤検出の形（`queryFn` の分割代入・型注記・三項）を自己検査か注記に残す。可能なら違反の行番号を出す。
  - **低-2**: 完了報告 §4 の新規ファイル数の記述を書き分ける。
  - **低-3**: Phase D で全体の `git status --short` を貼る。

## 良かった点

- 着手前の実査で、調査報告の前提を 2 点正した（flag の Go⇄TS 同期テストは M37-06 から既に在った ／ VAL-C02 は 4 か所ではなく 5 か所）。前提をそのまま信じず HEAD で確かめている。
- Go→TS の突き合わせテストが、空振りで緑にならない作りになっている（位置の帯は件数の不一致で `Fatalf`、VAL-C02 は宣言行の完全一致）。既存の先例 `failurekind_sync_test.go` の形にそろえている。
- queryKey の規則を純関数に切り出し、違反と非違反の形をフィクスチャとして常設した。破壊確認を一回限りで終わらせず、規則を緩めたときに赤になる形で残している。
- flag の移設で再 export を残して importer 10 ファイルを触らず、値の置き場は 1 か所という目的だけを達した。範囲を小さく保つ判断と理由が報告 §8 にある。
- `dash_forward` の散在を減らす途中で、自分が書いたコメント中の引用符付き文字列が散在として数えられたことに気づき、検査の出力で確かめて解消している（「緑」と書くだけで済ませていない）。
- 判断ごとに複数案と選んだ理由が表になっており（報告 §8）、共通原則 3 に沿っている。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- Go 全数・Vitest 全数・E2E 全数はレビュー側では再実行していない（完了報告の逐語出力と、対象パッケージ・対象ファイルの再実行で確認した）。
- 完了報告は Phase C 前の草稿であり、§6.1（常設の検査）・§11（Phase B〜D）・progress-log の索引行・設計伝達レポートは未着手の段階でレビューした。

## 取り込み結果（自動トリアージ）

取り込みのコミットは `652c13e`。報告書の更新は Phase D でコミットする。取り込みの後に段 (ii) を回し直した（Go `make test-go-debug`・`make test-go` は EXIT=0 で FAIL 0 件、Vitest は EXIT=0 で 3349 passed、E2E は EXIT=0 で 461 passed）。

| 指摘 | 採否 | 理由・対応 |
|---|---|---|
| 高-1 移設前の置き場を指す注記 4 か所 | **採用** | `internal/model/combo.go:139`・`ModifiersEditor.tsx:106`・`SpecialMovePanel.tsx:58`・`ModifiersEditor.test.tsx:93` の参照先を `constants/modifier-flag.ts` に直した。続けて `grep -rn "labels" … \| grep -iE "MODIFIER\|flag\|表示語\|OD"` で注記をもう一度走査した。flag の置き場を `labels.ts` と書く注記は残っていない（`import … from "../labels"` は再 export を通る正規の import なので残した） |
| 中-1 DES-004 で新たに失効した 2 か所 | **採用** | 完了報告 §3・§7 と設計伝達レポート §1 に、:259 の理由づけと :321 の (b) を確定形で書いた。設計書そのものは直していない（指示書 §1.3） |
| 中-2 push の案と `git branch -f` | **採用** | 完了報告 §11 の案を書き直した。第 1 案を「別の名前で push」にし、削除の案には「中身を確かめてから」の条件を付けた。`git branch claude/m45-02-work`（作るだけで切り替えない）と、コミットごとの `git branch -f claude/m45-02-work HEAD` は、開発者がこのセッションの冒頭で明示した手順（名前も含む）であることを、完了報告の冒頭の表に書いた |
| 低-1 queryKey の規則の誤検出・行番号 | **一部採用** | 違反に行番号を付けた（ブロックコメントの改行を残す形にし、自己検査を 1 本足した）。既知の誤検出 3 形（`queryFn` の分割代入・型注記・三項演算子）は規則の注記に書いた。**規則は緩めていない**。本番コードの現状は 0 件であり、誤検出は赤くなる側に倒れる。分割代入を除く規則を足すと、正規表現が括弧の対応を見る必要が出て検査自体が脆くなる |
| 低-2 新規ファイルの本数の書き方 | **採用** | 完了報告 §4 を「新規 5 本（…）。`query-keys.convention.test.ts` は既存の変更」に書き分けた |
| 低-3 破壊確認の後の全体の `git status` | **採用** | 完了報告 §5.1 に、リポジトリ全体の `git status --short` を貼った |

- 「高」を不採用にした指摘：**0 件**（エスカレーションなし）。
- 再レビュー：行っていない（往復 1 回目で取り込み済み。上限 2 回の範囲内）。
- 追記（中-2 の後日談）：完了後、開発者がブランチ名の指示の誤りを訂正した（正しくは M45-04）。同じ HEAD に `claude/m45-04-work` を作り、push 済み。リモートの `claude/m45-02-work` は M45-02 の作業であり、触っていない。
