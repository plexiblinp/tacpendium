# M45-04 完了報告：定数の二重持ち（位置の帯・修飾のラベル・zip の名前・検証コード・`dash_forward`・列挙の個数・queryKey）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M45-04-duplicated-constants.md` v1.0.0 |
| 実行 | `/ipf M45-04`（`implement_plan_full`）。§3.3 の実査を Plan Mode で示し、開発者の承認を得てから実装に入った |
| 始めの状態 | `git status -sb` は `## HEAD (no branch)` だった（detached HEAD）。HEAD は `295fbfe`（Merge PR #337）で、これを着手基点にした |
| 使ったブランチ | **`claude/m45-04-work`**（完了後に開発者が名前を訂正した）。手順は開発者がセッションの冒頭で明示したもので、3 つある。(1) detached HEAD のときは `git branch <名前>` で作り、切り替えない。(2) コミットのたびに、別の呼び出しとして `git branch -f <名前> HEAD` を打つ。(3) push は `git push origin <名前>` の単一形だけ。★当初は指示の名前 `claude/m45-02-work` で作業した。完了後、開発者が「M45-04 が正しい」と訂正したので、同じ HEAD（`87265fa`）に `claude/m45-04-work` を作り、以後のコミットはそちらで進めた。ローカルの `claude/m45-02-work` は削除していない（削除は開発者の手番）。 |
| push | **済み**。`git push origin claude/m45-04-work` は `* [new branch]` で通った（`git ls-remote` の値はローカルの HEAD と一致した）。★当初の `git push origin claude/m45-02-work` は `! [rejected] (fetch first)` で拒否された。リモートの同名ブランチ（`60990c4`）は M45-02 の作業であり、触っていない。 |
| 実施日 | 2026-10-04 |
| 段 | 段 (ii)（Go の model・service・API、画面 `web/src/` に触れた） |
| スキーマ・マイグレ | **変更なし**・消費なし |
| API・画面の振る舞い | **変更なし**（値は 1 つも変えていない。§4） |
| 新規依存 | なし（`go.mod`・`web/package.json` の差分は 0） |
| CHANGE | なし。`DES-004` との食い違い 2 点は設計伝達レポート §1 に書く（§3） |

---

## 1. 要約

- 7 行すべてを直した。値（帯の境界・ラベル・ファイル名・コード）は変えていない。
- Go と TS の両側に同じ値を置く行は、**食い違えば赤になる突き合わせのテスト**を置いた（§9.4-1 の (a)）。位置の帯と `VAL-C02` は Go のテストが TS の定数ファイルを読む。flag は M37-06 の同期テストがすでに在り、定数の置き場を `web/src/constants/` へ移した。
- 層をまたいで同じ値を 2 つ持っていた行（zip の名前・`VAL-C02`・`dash_forward`）は、1 か所の定数を参照する形にした。
- `check-enum-sync.sh` の散在は **29 件 → 28 件**（ベースライン 28 件）。`BASELINE_SCATTER` は下げていない。
- 足した突き合わせ・検査は、すべて片側を壊して赤になることを確かめた（§5.1）。

## 2. 開発者の選択（Plan の承認の引用）

Plan を出して承認を得た（2026-10-04）。Plan の「■ 未決事項」に書いた 3 点は、承認により推奨案どおりに決まった。

> 1. **§9.4-1 の守り方** — 推奨 (a) 突き合わせ（上記 1）。承認で (a) 確定とする。(b) 生成を望むなら指示ください。
> 2. **dash_forward の union を `typeof MOVE_CODE_DASH_FORWARD` にすること** — 推奨。不可なら union の 1 ファイルが残り散在は 29 件のまま（ベースライン超過が残る）。
> 3. **DES-004 の 2 点の食い違い** — 値は変えず報告に書く（指示書どおり）。異論があればどちらを正とするか指示ください。

## 3. 着手前の確認の結果（指示書 §3.3。HEAD `295fbfe`）

| # | 成り立つか | 実査 |
|---|---|---|
| 1 位置の帯 | 成立 | Go `internal/model/position.go` と TS `web/src/constants/position.ts` は 7 行（code・最小・最大・代表値・並び）と上限 160 まで完全に一致。Go と TS を見比べる検査は無かった。`position.ts` の注記「position.test.ts が両者の形を固定する」は誤りで、同テストは TS 側しか見ていない |
| 2 flag のラベル | **一部失効** | TS ⇄ Go の突き合わせは `modifier-flag-labels.sync.test.ts`（M37-06）が**すでに在った**。残っていたのは「flag の定数が `web/src/constants/` に無い」ことだけ |
| 3 zip の名前 | 成立 | `internal/api/comboio/handler.go` の `comboEntryName`/`setupEntryName`（取り込み）と `internal/service/comboio/types.go` の `comboCSVName`/`setupCSVName`（書き出し）の 2 系統 |
| 4 VAL-C02 | 成立（**5 か所**） | 報告の 4 か所に加え、`ComboImportPage.tsx:379` のテンプレート文字列 `…と重複(VAL-C02)` があった。`errors.ts:5` は export しないローカル定数 |
| 5 dash_forward | 成立 | 生の文字列が 3 ファイル（`moveSurfacing.ts`・`useControllerInput.ts`・`controllerTypes.ts` の union）。`MOVE_CODE_DASH_FORWARD` は定義済みで、import は 0 件だった |
| 6 個数 | 成立 | `optionButtons.test.ts` の個数がリテラル。注記が「緑のまま失効する」と自認していた |
| 7 queryKey | 成立 | 規約のテストは `queryKey:\s*\[` と `(setQueryData\|removeQueries)\s*\(\s*\[` だけを見ていた。本番コードの違反は 0 件 |

**§3.3-3 flag の 3 か所の突き合わせ**：TS・Go（波括弧を外した値）・`DES-004` §2.3 の 17 件（選択肢 14 ＋ 外した 3）はすべて一致した。食い違いは flag の外に 2 点ある。どちらも値は直していない。

- (i) `cancel_drive_rush` の表示語は、Go（`nonMoveTypeText`）が「キャンセルラッシュ」、TS（`MODIFIER_NON_MOVE_TYPES`）が「キャンセルドライブラッシュ」で割れている。ただし `DES-004` :332 は、これを意図した分割として記録している（開発者裁定 2026-09-14）。
- (ii) `DES-004` §2.3 冒頭の注記（:259・:261）が古いままである。注記は「機械検査は無い」と書くが、実際は M37-06 から同期テストがある。また「`parry_drive_rush` はサーバとUIで分割」と書くが、実際は両側とも「生ラッシュ」である。同じ節の :321・:331 はすでに新しい内容になっている。
- (iii) **本サブの結果として、`DES-004` の 2 か所が新たに古くなった**（レビュー 中-1）。
  - :259 は、`check-enum-sync.sh` が flag を見ない理由を「フロント側の定義が `web/src/constants/` ではなく `features/combo/` に在るため」と書いている。置き場は移した。実際の理由は、flag が Go 側で `internal/model` の定数ではなく、`notation` の `flagText` という非公開の map に在ることである（本サブで `resolver.go`・`modifier-flag.ts` の注記をこの内容に直した）。
  - :321 には「★残るのは (a) 本節との一致 と (b) 定数の置き場である」とある。このうち (b) は解消した。

**§3.3-4 `check-enum-sync.sh`**：着手前は `WARN 29 件(ベースライン 28 件)`・EXIT=0 だった。本サブの後は `WARN 28 件(ベースライン 28 件)`・「ベースラインどおり(増加なし)」。

**§3.3-5 E2E の基準値**（着手前に前景で採った）：

```bash
make e2e > e2e-base.txt 2>&1; echo "EXIT=$?"
```

```
EXIT=0
  1 flaky
    [chromium] › e2e/m31-02-tag-field-drag.spec.ts:49:5 › M31-02 追補: タグ欄で始めたドラッグの文字選択 › 右へ枠外までドラッグしても文字選択が消えない 
  460 passed (9.2m)
```

## 4. 実装

| # | スラッグ | やったこと |
|---|---|---|
| 1 | `position-bands-duplicated-go-and-ts` | 新規 `internal/model/position_sync_test.go`。`web/src/constants/position.ts` を読み、`POSITION_BANDS` の各行と `MAX_POSITION_MASS` を正規表現で抜き出す。それを `model.PositionBands`・`MaxPositionMass` と、件数・並び・値で照合する（前例は `internal/service/appupdate/failurekind_sync_test.go`）。抜き出しが空振りしても件数の不一致で赤になる。`position.ts` と `position.go` の注記を直した |
| 2 | `modifier-flag-labels-triplicated-without-check` | 新規 `web/src/constants/modifier-flag.ts` へ `ModifierFlagOption`・`MODIFIER_FLAGS_COMMON`・`MODIFIER_FLAGS_RETIRED`・`MODIFIER_OD_VARIANT_FLAGS`・`MODIFIER_FLAGS` を移した（値・並び・コメントは逐語）。`labels.ts` は再 export だけを持つので、既存の import 先 10 ファイルは触っていない。同期テストは移設先を直接 import する。`resolver.go`・`flagtext_internal_test.go`・`inputResolution.ts` の参照先の注記を直した |
| 3 | `zip-entry-name-constants-duplicated` | `service/comboio` の名前を export し（`ComboCSVName`・`SetupCSVName`）、API 層の別定数を消して参照へ置き換えた。新規 `internal/api/comboio/extract_zip_internal_test.go` は、リテラルの `"combos.csv"`・`"setups.csv"` で組んだ zip を `extractZip` が読むことと、エラー文がファイル名を名指すことを固定する |
| 4 | `combo-editor-val-c02-literal-scattered` | `web/src/constants/api-error.ts` に `VAL_C02_DUPLICATE_COMBO = "VAL-C02"` を足し、5 か所を置き換えた（`errors.ts` のローカル定数は消した）。新規 `web/src/constants/api-error.test.ts` が値を固定する。新規 `internal/service/validation/val_code_sync_test.go` が Go の `CodeC02Duplicate` と突き合わせる |
| 5 | `enum-sync-dash-forward-literals` | `moveSurfacing.ts`・`useControllerInput.ts` は `MOVE_CODE_DASH_FORWARD` を参照する。`controllerTypes.ts` の union の枝は `typeof MOVE_CODE_DASH_FORWARD` にした（`import type`。union の集合は変わらない）。`move-code.ts` の「画面は本定数を参照しない」という注記を直した |
| 6 | `option-count-literals-do-not-track-enum` | 列挙が裏付ける 5 行（始動位置・相手の状態・ヒット種別・相手の大きさ・マイコンボ）を、各定数の `.length`（＋中立の 1）から数える形にした。「緑のまま失効する」の注記を消した |
| 7 | `query-keys-convention-test-blind-to-constant` | 規約のテストに規則を 3 つ足した。(a) `queryKey:` の値が `queryKeys.` で始まらない。(b) 省略記法の `{ queryKey }`。(c) QueryClient のクエリ操作 13 種の第 1 引数が `queryKeys.` でも `{…}`（フィルタ）でもない。検出は純関数 `findQueryKeyViolations` に切り出し、違反 6 形・非違反 4 形のフィクスチャで規則そのものを固定した |

コミット（着手基点 `295fbfe` から）：

```
f84648f refactor(M45-04): 位置の帯の Go/TS 突き合わせテストと zip 名の定数一本化
2817b84 refactor(M45-04): flag 定数を constants/ へ移設、VAL-C02 と dash_forward を定数参照へ
df18f31 test(M45-04): 個数テストを列挙から数える形に、queryKey 規約に定数渡しの形を追加
e9952b7 docs(M45-04): PositionBands の注記に Go/TS 突き合わせテストの所在を追記
```

`git diff --stat 295fbfe`（実装の時点）：

```
 internal/api/comboio/extract_zip_internal_test.go  |  59 +++++++++++
 internal/api/comboio/handler.go                    |   8 +-
 internal/model/position.go                         |   1 +
 internal/model/position_sync_test.go               |  66 ++++++++++++
 internal/service/comboio/export.go                 |   6 +-
 internal/service/comboio/types.go                  |  10 +-
 .../service/notation/flagtext_internal_test.go     |   2 +-
 internal/service/notation/resolver.go              |  12 +--
 internal/service/validation/val_code_sync_test.go  |  27 +++++
 web/src/constants/api-error.test.ts                |  12 +++
 web/src/constants/api-error.ts                     |  13 +++
 web/src/constants/modifier-flag.ts                 | 107 +++++++++++++++++++
 web/src/constants/move-code.ts                     |   6 +-
 web/src/constants/position.ts                      |   5 +-
 web/src/features/combo/components/ComboEditor.tsx  |   3 +-
 .../VirtualController/controllerTypes.ts           |   6 +-
 .../VirtualController/useControllerInput.ts        |   3 +-
 web/src/features/combo/errors.ts                   |   6 +-
 web/src/features/combo/inputResolution.ts          |   2 +-
 web/src/features/combo/labels.ts                   | 117 ++-------------------
 .../combo/modifier-flag-labels.sync.test.ts        |   4 +-
 web/src/features/combo/moveSurfacing.ts            |   8 +-
 web/src/features/combo/optionButtons.test.ts       |  29 +++--
 web/src/lib/query-keys.convention.test.ts          |  84 +++++++++++++++
 web/src/pages/ComboImportPage.tsx                  |   7 +-
 25 files changed, 455 insertions(+), 148 deletions(-)
```

新規のファイルは 5 本ある（`extract_zip_internal_test.go`・`position_sync_test.go`・`val_code_sync_test.go`・`api-error.test.ts`・`modifier-flag.ts`）。`query-keys.convention.test.ts` は既存のファイルの変更である。「新規のつもりのファイルが `+` だけか」の観点で読み直し、新規の 5 本はすべて `+` だけだった。どれも作る前に `ls` で同名が無いことを確かめた。`labels.ts` の deletions 117 は、`modifier-flag.ts` へ移した 106 行のブロックと、そこに差し替えた再 export 11 行である。

## 5. 足したテスト（指示書 §5）

| 対象 | テスト |
|---|---|
| 位置の帯 | `internal/model/position_sync_test.go` `TestPositionBandsAreMirroredInWebConstants`（Go ⇄ TS） |
| flag | 既存の `modifier-flag-labels.sync.test.ts`（移設先を読む形へ） |
| zip の名前 | `internal/api/comboio/extract_zip_internal_test.go`（2 本）。書き出し側の名前は既存の `service_test.go` の `unzip(...)["combos.csv"]` が固定している |
| VAL-C02 | `web/src/constants/api-error.test.ts`（値）・`internal/service/validation/val_code_sync_test.go`（Go ⇄ TS）。既存のテストのリテラル `"VAL-C02"`（`saveError.test.ts`・`ComboEditor.conflict.test.tsx`・`DuplicateWarning.test.tsx` 等）は、値の固定として残した |
| 個数 | `optionButtons.test.ts`（列挙から数える） |
| queryKey | `query-keys.convention.test.ts`（本番の走査 1 本 ＋ 規則の自己検査 10 本） |
| 列挙の同期 | `check-enum-sync.sh` が 28 件（ベースライン以下） |

### 5.1 破壊確認（壊して赤を確かめ、退避したコピーから戻した）

| # | 壊したもの | 結果 |
|---|---|---|
| 1 | `position.ts` の `corner_self` の `maxMass: 25` → `26` | `go test ./internal/model/ -run TestPositionBandsAreMirrored` が EXIT=1。`0 行目: position.ts = {Code:corner_self MinMass:0 MaxMass:26 RepresentativeMass:12}, Go = {… MaxMass:25 …}` |
| 2 | `modifier-flag.ts` の `delay` の表示語を `ディレイX` に | `modifier-flag-labels.sync.test.ts` が EXIT=1。`flag delay の表示語が食い違っている(Go: ディレイ): expected 'ディレイX' to be 'ディレイ'` |
| 4 | `api-error.ts` の値を `"VAL-C2"` に | `go test ./internal/service/validation/ -run TestCodeC02` が EXIT=1。`web/src/constants/api-error.ts に export const VAL_C02_DUPLICATE_COMBO = "VAL-C02"; が無い` |
| 6 | `HIT_TYPE_VALUES` に一時的に 3 値を足す（8 → 11） | `optionButtons.test.ts` が EXIT=1。`× … ヒット種別 (11 個) はボタン化する`（1 failed / 27 passed）。**個数が列挙に追随し、上限を越えると赤になる** |
| 7 | 一時ファイル `web/src/lib/zz-m45-break.ts` に `const fooKey = ["foo"] as const; useQuery({ queryKey: fooKey, … })` を置く | `query-keys.convention.test.ts` が EXIT=1。`"lib/zz-m45-break.ts: queryKey の値が queryKeys.* でない"`。**旧来の 2 本は緑のままで（1 failed / 13 passed）、新しい規則だけが拾った** |
| 5 | （壊すのではなく到達の確認） | `check-enum-sync.sh` が `WARN 28 件(ベースライン 28 件)`。途中で、自分が書いたコメント中の `"dash_forward"` が散在として 1 件数えられ、29 件のままになった。そのコメントから引用符を外して解消した |

どの破壊確認も、退避したコピーから戻した（7 は一時ファイルを消した）。戻した後の `git status --short` は次のとおり。#1 の後の `position.ts` には、このサブで直した注記の差分だけが残っていた（`git diff --stat`＝`4 insertions(+), 1 deletion(-)`。その後コミット）。

```
（#6 の後）git status --short web/src/constants/   → 出力 0 行
（#7 の後）git status --short web/src/lib/          → M web/src/lib/query-keys.convention.test.ts（本サブの変更そのもの。一時ファイルは残っていない）
```

取り込み（Phase C）の後に #7 をもう一度回した。違反は `"lib/zz-m45-break.ts: queryKey の値が queryKeys.* でない(行 5)"` と行番号付きで出て、`1 failed | 14 passed (15)` だった。一時ファイルを消した直後の、リポジトリ全体の `git status --short` は次のとおり（レビュー 低-3）。

```
 M internal/model/combo.go
 M web/src/features/combo/components/ModifiersEditor.test.tsx
 M web/src/features/combo/components/ModifiersEditor.tsx
 M web/src/features/combo/components/VirtualController/SpecialMovePanel.tsx
 M web/src/lib/query-keys.convention.test.ts
?? docs/progress/m45-04-review.md
```

並んでいるのは取り込みの変更そのもの（直後に `652c13e` でコミットした）とレビュー報告書だけで、破壊確認の名残は無い。

## 6. 段 (ii) のテスト（逐語。レビュー取り込み後の最終）

取り込み（`652c13e`）の後に回し直した。出力ファイルは scratchpad に置いた。

```bash
make test-go-debug > go-final.txt 2>&1; echo "GO EXIT=$?"; grep -cE "^--- FAIL|^FAIL" go-final.txt; grep -c "^ok" go-final.txt
make test-go > go-nd.txt 2>&1; echo "GO(non-debug) EXIT=$?"; grep -cE "^--- FAIL|^FAIL" go-nd.txt
make test-web > web-final.txt 2>&1; echo "WEB EXIT=$?"; grep -E "Test Files|Tests  " web-final.txt; grep -c "FAIL" web-final.txt
```

```
GO EXIT=0
0
71
GO(non-debug) EXIT=0
0
WEB EXIT=0
 Test Files  255 passed (255)
      Tests  3349 passed (3349)
0
```

```bash
make e2e > e2e-final.txt 2>&1; echo "EXIT=$?"; grep -E "passed|failed|flaky" e2e-final.txt | tail -4; grep -c "✘" e2e-final.txt
```

```
EXIT=0
  461 passed (8.5m)
0
```

- E2E の本数：基準値は 460 passed ＋ 1 flaky ＝ 461 本で、今回も 461 本（本サブは spec を足していない）。基準値で flaky だった `m31-02-tag-field-drag.spec.ts:49` は、今回は通った。
- 取り込みの前にも全数を 1 度ずつ回していた。結果は、Go が EXIT=0 で FAIL 0 件、Vitest が EXIT=0 で 3348 passed、E2E が EXIT=0 で `460 passed ＋ 1 flaky`（同じ `m31-02` の spec）だった。
- `!debug` のファイル（`internal/api/debug/routes_noop.go`）は触っていない。非 debug の `make test-go` も上のとおり回した。

### 6.1 常設の検査

下の値は、完了報告・レビュー報告・設計伝達レポート・progress-log の索引行を書き終えた後に回したものである。

```bash
for s in check-artifact-integrity check-browser-storage-keys check-derived-docs check-doc-inventory check-doc-refs check-enum-sync check-followup-backlog check-import-order check-instruction-format check-md-emphasis check-migration-license check-playbook-index check-progress-log-index check-public-snapshot check-stop-discipline check-third-party-attribution check-completion-report-md-emphasis check-dist-readme; do timeout 300 bash scripts/$s.sh > chk-$s.txt 2>&1; echo "$s EXIT=$?"; done
bash scripts/check-md-emphasis.sh docs/progress/M45-04-completion-report.md docs/progress/m45-04-review.md docs/handover/design-reports/20261004-m45-04-design-exceptions.md; echo "EXIT=$?"
```

```
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-progress-log-index EXIT=0
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-completion-report-md-emphasis EXIT=0
check-dist-readme EXIT=0
EXIT=0
```

- 外したもの：リリース系の 4 本（`check-release-archive`・`check-release-extraneous`・`check-release-version`・`check-manual-images`）。どれも `make release-archives` の後に回すもので、段 (ii) の全数には含めない。
- `check-enum-sync`：`WARN 28 件(ベースライン 28 件)`・「ベースラインどおり(増加なし)」。
- `check-derived-docs`（情報提供）：`code-facts.md`・`docs-map.md`・retrospective-digest 群に「陳腐化疑い」が出ている。どれも着手前から古いものである。`docs-map` は指示書 §7.4 に従って再生成しない。`code-facts` も設計卓の手番に残す（§7）。

## 7. ■ 併せて更新が要るもの

- **消費した番号**：なし（CHANGE・マイグレとも）。
- **設計書**：`DES-004` §2.3 の 3 か所が古い。設計卓が CHANGE の要否を決める。原稿は設計伝達レポート §1 に置く。
  - :259・:261。もともと古かった（§3 の (ii)）
  - :259 の理由づけと :321 の (b)。本サブの移設で新たに古くなった（§3 の (iii)）
- **`check-enum-sync.sh` の `BASELINE_SCATTER`**：28 のまま下げていない。下げてよい値は **28**（今と同じ。本サブで 29 → 28 になり、超過が解消しただけ）。（3b）の Size・Stance をベースラインへ入れるかは、改善レーン 束 1 の射程。
- **`docs/handover/code-facts.md`**：`ComboCSVName`・`SetupCSVName`・`VAL_C02_DUPLICATE_COMBO`・`constants/modifier-flag.ts` が増えた。再生成は設計卓の手番（派生資料）。
- **`progress-log.md` の索引行**：Phase D で足す（実施の状態は Phase D の後に §11 へ書く）。

## 8. 判断したこと（複数案と選定の理由）

| 判断 | 検討した案 | 選んだ案と理由 |
|---|---|---|
| 位置の帯の突き合わせをどちらに置くか | (a) Go のテストが TS を読む ／ (b) Vitest が Go を読む ／ (c) `check-enum-sync.sh` を拡張する | (a)。正本が Go 側（`PositionBands`）なので、Go のテストで写しを見る。前例 `failurekind_sync_test.go` と同じ形。(c) は列挙の文字列を見る検査であり、数値の表を足すと役割が混ざる |
| flag の Go 突き合わせ | (a) 既存の同期テストを使う ／ (b) `check-enum-sync.sh` に flag を足す | (a)。同期テストは M37-06 から在り、表示語まで照合する。`check-enum-sync.sh` は `internal/model` の定数を起点にするが、flag は `notation` の非公開の map にあるので、そのままでは入らない |
| flag の移設で `labels.ts` をどうするか | (a) 再 export を残す ／ (b) importer 10 ファイルをすべて書き換える | (a)。値の置き場は 1 か所になり、変更の範囲が小さい。`labels.ts` の再 export に「値を直すときは constants/modifier-flag.ts を直す」と書いた |
| zip の名前の置き場 | (a) service の定数を API が使う ／ (b) model へ置く | (a)。指示書の見込みどおり。API 層はすでに `comboiosvc` を import している |
| VAL-C02 の Go 突き合わせ | (a) 値を固定する TS テストだけ ／ (b) Go ⇄ TS の突き合わせも足す | (b)。画面は重複をこのコードで拾い分けるので、Go 側が値を変えると重複が汎用のエラーとして出るだけになる。費用は 27 行のテスト 1 本 |
| `controllerTypes.ts` の union | (a) 生の文字列のまま（散在 29 件が残る）／ (b) `typeof MOVE_CODE_DASH_FORWARD` | (b)（Plan で承認）。論理ボタン名は move_code と同名なので、型の集合は変わらない |
| queryKey の規則の範囲 | (a) `const xKey = [` の宣言を見る ／ (b) 使う側（`queryKey:` の値・クエリ操作の引数）が `queryKeys.` でないことを見る | (b)。宣言の名前に関係なく、渡す時点で捕まえられる。現状の本番コードでは誤検出 0 件（`queryKey: queryKeys.*` 112 件・ファクトリかフィルタを渡す呼び出し 85 件で、正の対照になっている） |

## 9. 否定形確認（指示書 §4.5）

撤回した前提：「Go と TS の同じ値は、目で見て揃えれば足りる」。

```bash
grep -rn "緑のまま失効\|定数の移設\|目で揃\|手で揃え\|手で同期\|1 対 1 で対応させること\|1:1 で同期\|突き合わせる検査は無い\|機械検査は無い" internal web/src scripts --include=*.go --include=*.ts --include=*.tsx --include=*.sh
```

直したもの：

- `position.ts`：「position.test.ts が両者の形を固定する」→ 突き合わせは `position_sync_test.go`
- `position.go`：「1 対 1 で対応させること」の後に、突き合わせテストの所在を足した
- `labels.ts`（→ `modifier-flag.ts`）：「『定数の移設』は未了」→ M45-04 で移した
- `resolver.go`：「定数の置き場は動かしていない」→ 移した
- `optionButtons.test.ts`：「緑のまま失効する」→ 列挙から数える
- `move-code.ts`：「画面は本定数を参照しない」→ 参照する 3 か所

残したもの：

- `formatIssue.test.ts:47`。すでに `ja.json` から文字列を引く形に直っており、その理由を説明している注記だからである。
- `move-code.ts:2`・`punish.ts:1,113` の「1:1 で同期する」。本サブの 7 行の外の値である。move_code は `check-enum-sync.sh` が `MoveCode*` を拾っている。
- `modifier-flag-labels.sync.test.ts:12`・`:24` は M37-06 時点の経緯を述べる注記なので残した。直後に M45-04 で移設したことを足した。
- `resolver.go:47`「旧記述『機械検査は無い』は失効した」。是正済みであることを述べる注記である。

## 10. 推測で進めた点

- 定数・ファイル・テストの名前（`ComboCSVName`・`SetupCSVName`・`VAL_C02_DUPLICATE_COMBO`・`constants/modifier-flag.ts`・`position_sync_test.go`・`val_code_sync_test.go`・`extract_zip_internal_test.go`・`findQueryKeyViolations`）。指示書 §9.2 の範囲である。
- リモートの `claude/m45-02-work` の中身は、前の M45-02 の作業ブランチが残っているものと推測した。その後、開発者がブランチ名の誤りを訂正したことで、M45-02 の作業であると確定した（§11）。

## 11. Phase B〜D（レビュー・取り込み・記録）

- **Phase B**：fresh subagent（general-purpose。fork ではない）がレビューし、`docs/progress/m45-04-review.md` を作った。指摘は高 1・中 2・低 3 の全 6 件。
- **Phase C**：自動トリアージで 6 件すべてを採用した（低-1 は一部採用）。「高」の不採用は 0 件で、再レビューの往復は 0 回。取り込みのコミットは `652c13e`。採否と理由はレビュー報告書の末尾の「取り込み結果（自動トリアージ）」にある。取り込みの後に段 (ii) を回し直した（§6）。
  - 高-1：flag の旧置き場（`labels.ts`）を指す注記 4 か所を直した。§9 の否定形確認の grep 語に旧パスを入れていなかったのが原因で、教訓を設計伝達レポート §7 に書いた。
  - 中-1：DES-004 の、本サブで新たに古くなった 2 か所を確定形にした（§3 の (iii)・§7）。
  - 中-2：push の案と `git branch -f` の根拠を書き直した（冒頭の表・下の「push の状況」）。
- **Phase D**：`docs/progress/progress-log.md` の末尾へ索引行を追記した。直後に回した `check-progress-log-index.sh` は EXIT=0 だった。設計伝達レポートは `docs/handover/design-reports/20261004-m45-04-design-exceptions.md` に作った。
- **push の状況**：**`claude/m45-04-work` へ push 済み。**
  - 当初の `git push origin claude/m45-02-work` は、`! [rejected] claude/m45-02-work -> claude/m45-02-work (fetch first)` で拒否された。リモートの同名ブランチは M45-02 の作業である。
  - 開発者がブランチ名の誤り（正しくは M45-04）を訂正したので、次の順に進めた。
    - (1) 同じ HEAD（`87265fa`）に `git branch claude/m45-04-work` を作った。
    - (2) すぐに `git push origin claude/m45-04-work` を打ち、`* [new branch]` で通ることを確かめた。`git ls-remote origin refs/heads/claude/m45-04-work` の値は `87265fa…` で、ローカルの HEAD と一致した。
    - (3) 本報告などのブランチ名を直し、commit して push した。
  - リモートの `claude/m45-02-work` には触っていない。

## 12. 開発者の手動確認

2026-10-11 に開発者が確認し、問題は無かった。

| # | 確認したこと | 結果 |
|---|---|---|
| 1 | 取込のプレビューで、既存のコンボと重複する行のバッジ（`ComboImportPage.tsx` の `VAL-C02` を定数に置き換えた 3 か所） | 「要確認 / エラー」の欄に「既存コンボ(ID 184)と重複」だけが出た。重複の警告が一般の警告として 2 つ目に並ぶことは無かった |
| 2 | 書き出した zip をそのまま取込画面に渡す（`extractZip` が `ComboCSVName` / `SetupCSVName` を使う形に変えた経路） | 重複した行以外はプレビューに表示され、取込もできた |
