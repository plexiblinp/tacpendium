# M63-01 完了報告: コンボ一覧の表の列の最小の幅を見直し、幅 1280 に収める

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M63-01-combo-table-fit-1280.md` v1.0.0 |
| ブランチ | `claude/friendly-fermat-oe8lws`（着手基点 `49ffde0`＝main の先頭。claude/ ブランチは初めから在ったので作っていない） |
| 実装コミット | `d151e76`（実装）／ `a4b3cc6`（レビューの取り込み） |
| 製造 | `/ipf M63-01`（`implement_plan_full`）。Plan を 2 段に分けた（段 M＝実測 → §9.4 を問う → 段 I＝実装） |
| レビュー | `docs/progress/m63-01-review.md`（`tacpendium-reviewer`）。高 1 ／ 中 4 ／ 低 4 ＝ 9 件・採用 9 ／ 不採用 0・「高」の不採用 0 件・再レビュー往復 0 回 |

## 1. Plan の承認（§9.4）の引用

- 1 回目の承認（2026-11-29）：計画を 2 段に分ける形（段 M の実測の後でもう一度止まる）を承認。
- 2 回目＝開発者の回答（AskUserQuestion・2026-11-29。逐語）：
  - §9.4-1「どの直し方で、コンボ一覧の表を幅 1280 に収めますか？」⇒「**D 余白を詰める (Recommended)**」
  - §9.4-2「直す前と後をどう比べますか？」⇒「**画素の差＋列の幅の表 (Recommended)**」
- 3 回目の承認（2026-11-29）：段 I の計画（案 D の実装）を承認。

## 2. §3.3 着手前の確認（結果）

### 2.1 列ごとの最小の幅の出どころ（直す前・幅 1280・備考列 ON・セットプレイを持つ行。この container＝Inter ＋ WenQuanYi Zen Hei）

| 列 | 幅 | 決めているもの |
|---|---|---|
| 先頭 | 107.5 | 「セットプレイ」「直す」の口（`whitespace-nowrap`・`px-2`＝M56-05） |
| ルート | 122.2 | 中身の最小の幅（ステップは語の途中で折らない＝`[&>span]:whitespace-nowrap`）＋ 余白 32 |
| ダメージ ・ヒット種別 ・始動位置 ・相手の状態 | 82 ・94.3 ・81.2 ・93.8 | 見出しの最小の幅（見出しは `whitespace-nowrap`＝M44-02）＋ 余白 32 |
| タグ | 90.4 | タグの札の中身の最小の幅 ＋ 余白 32 |
| 登録状態 | 81.2 | 見出し ＋ 余白 32 |
| 備考 | 208 | **固定の幅** `w-44`（176）＋ 余白 32 |
| ステータス | 136 | 選択の欄の幅 ＋ 余白 16（`px-2`） |
| 操作 | 194.7 | **`whitespace-nowrap`**（詳細 ・編集 ・コピー ・削除）＋ 余白 32 |

枠 1246 ／ 表 1291 ⇒ **はみ出し 45px**（束 12 §7 の値と同じ）。どの列も最小の幅まで縮んでいる。幅 1440 ・1920 では表＝枠（1406 ・1886）で、余りが列に配られている。

### 2.2 詰められる量（候補ごとに作業ツリーを一時的に書き換えて実測し、戻した）

| 案 | 1280 のはみ出し（長い備考 ・短い備考） | 1440 ・1920 の画素の差 | 1280 の見た目 |
|---|---|---|---|
| A 備考 `w-44`→`max-w-44`（設計卓の推し） | 0 ・0 | **短い備考で 11,629〜12,951**（§9.3-2 に当たる） | 短い備考のとき備考の列が細る |
| B1 1400 未満で備考 w-36 ＋ 操作 mr-2 | **1** ・1 | ≤6 | 足りない |
| B2 1400 未満で備考 w-32 | 0 ・0（余り 3） | ≤6 | 備考の 2 行目（「中P始動の基本」）が欠ける |
| B3 1400 未満で備考 8.5rem ＋ mr-2 | 0 ・0（余り 0） | ≤6 | 備考が欠ける |
| **D 1400 未満で余白 px-4→px-3** | **0 ・0（余り 27）** | **≤6** | 中身は変わらない |

- 揺れの床：同じコードを 2 回撮ると 0〜6 画素の差が出る ⇒ 6 画素以下を差 0 とみなした。
- 比べ方の破壊確認（§4.3-2）＝§5.3。

### 2.3 既存のテストの前提（§3.3-4）

- 表の列の幅のクラス ・`nowrap` を見るテスト：**0 件**（`w-44` を見るテスト 0 件。`combo-memo-cell` は文言だけを見る＝`ComboTable.test.tsx` ・`m44-02:326`）。
- 常設の golden（`SUPP-001` §5.5.10）：ComboTable 系は入っていない ⇒ 赤になる golden は無い。
- 段 (i) の幅の spec（`bash scripts/e2e-specs-for-files.sh web/src/features/combo/components/ComboTableRow.tsx web/src/features/combo/components/ComboTable.tsx` の出力）：

```
# 入力: web/src/features/combo/components/ComboTableRow.tsx web/src/features/combo/components/ComboTable.tsx
# 該当 4 本(部品のグループから)
m24-03-recipe-readability.spec.ts	combo-table-width ← ComboTableRow.tsx, ComboTable.tsx
m44-02-list-display.spec.ts	combo-table-width ← ComboTableRow.tsx, ComboTable.tsx
m56-03-quick-register.spec.ts	combo-table-width ← ComboTableRow.tsx, ComboTable.tsx
m56-05-inline-edit-compact.spec.ts	combo-table-width ← ComboTableRow.tsx, ComboTable.tsx
make e2e-only P="m24-03-recipe-readability.spec.ts m44-02-list-display.spec.ts m56-03-quick-register.spec.ts m56-05-inline-edit-compact.spec.ts"
```

## 3. 作ったもの（as-built）

- `ComboTableRow.tsx`：定数 `NARROW_CELL_PX = "max-[1399px]:px-3"` を export（godoc に理由 ・境目 ・付ける列を書いた）。ルート〜操作のセル（既定の余白 `px-4` のもの。影響コンボの専用画面の 3 列を含む）に付けた。
- `ComboTable.tsx`：`DATA_HEAD_CLASS`（`HEAD_CLASS` ＋ `NARROW_CELL_PX`）を作り、ルート〜操作の見出しに使った。
- **付けていないもの**：先頭の列 ・ステータスの列（`px-2`）・選択の列 ・その場のフォーム ・簡易登録 ・セットプレイのツリーの全幅のセル ・カード（639px 以下）・`ui/table.tsx`（他の表と共有）。
- **1400px 以上ではこのクラスは効かない** ⇒ 幅 1440 ・1920 の見た目は前と同じ（§4）。
- 境目 1400 の理由：今の余白のまま収まる幅（この container で約 1325px）より上、1440 より下。
- 推測で決めたこと（§9.2）：定数の名前と置き場（`ComboTableRow.tsx` から export）。一時的な測る spec（`web/e2e/zz-m63-measure.spec.ts`。`TACPENDIUM_M63_SHOTS=1` のときだけ走る）はスクラッチから一時的に置いて使い、消した（コミットしていない）。

## 4. 前後の比べ（§4.2・開発者の決定＝画素の差 ＋ 列の幅の表）

### 4.1 列の幅（px。備考列 ON・セットプレイを持つ行。一覧とマイコンボは同じ値）

| 幅 | | 先頭 | ルート | ダメージ | ヒット種別 | 始動位置 | 相手の状態 | タグ | 登録状態 | 備考 | ステータス | 操作 | 表 ／ 枠 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1280 | 前 | 107.5 | 122.2 | 82 | 94.3 | 81.2 | 93.8 | 90.4 | 81.2 | 208 | 136 | 194.7 | 1291 ／ 1246 |
| 1280 | 後 | 107.5 | 114.2 | 74 | 86.3 | 73.2 | 85.8 | 107.3 | 74.9 | 200 | 136 | 186.7 | **1246 ／ 1246** |
| 1440 | 前＝後 | 107.5 | 129.3 | 86.9 | 99.9 | 86 | 99.3 | 137.9 | 88.9 | 220.2 | 144 | 206.1 | 1406 ／ 1406 |
| 1920 | 前＝後 | 107.5 | 177.1 | 119 | 136.8 | 117.7 | 136 | 188.9 | 121.8 | 301.6 | 197.2 | 282.3 | 1886 ／ 1886 |

- 1280 の変化：余白の 8 列ぶん（各 −8px。計 64px で、はみ出しの 45px より 19px 多く詰めた）。余った分はタグの列に回った（90.4→107.3）。**ただし備考列 ON の撮影では、タグの札（「m5605-／abc12a」）と「仮登／録」は前と同じく 2 行のまま**（`after-long-list-1280.png`。【2026-11-29 訂正＝レビュー 中-1】初版は「タグの札が 1 行になった」と書いたが、撮影と合わなかった）。セルの中身（備考の 2 行 ・操作の 4 つ ・ルート）は前と同じ。［削除］が枠の中へ戻った。
- 既定の列（備考 OFF）の 1280 も余白が詰まる（はみ出しは前後とも 0）。タグ ・登録状態の札が 1 行になり、行の高さが 121→120px。
- 短い備考のときも 1440 ・1920 の列の幅は前と同じ（短い備考 ・既定の列の表も測った。数値は測りの出力にある）。
- **★幅 1400 未満では、フォントやはみ出しの有無を問わず、誰の画面でも見た目が変わる**（レビュー 中-2）。クラスはビューポートの CSS の幅だけで決まるため、Windows のフォントで今収まっている 1280、1366 幅の画面、表示倍率 150% の 1920 の画面（CSS の幅 1280）も、列の間隔が 8px ずつ狭くなる。既定の列では札が 1 行になり行の高さが 1px 変わる。⇒ 指示書 §1.1 の決定 2（今収まっている環境の見た目を変えない）に対しては、**1440 以上は変えない ・1400 未満は余白だけを変える**、という形である。開発者の手動確認（§6 (a)）で受け入れられた（2026-11-30）。
- **測っていない面**（レビュー 中-3 ・低-1）：影響コンボの専用画面（`GameUpdateCombosPage`。同じ表の部品で、1400 未満では同じく 8px ずつ詰まる。列は狭くなる向きにしか変わらない）と、選択モード（比較の選択の列 `w-10`。余白は詰めていない＝`px-4` のまま。備考 ON ・セットプレイを持つ行 ・幅 1280 で収まるかは測っていない。直す前からある構成で、本サブでは悪くしていない）。どちらも撮影は無い。

### 4.2 画素の差（同じデータを前後で撮り、ブラウザの canvas で数えた。6 以下は揺れの床）

| 撮影 | 1280 | 1440 | 1920 |
|---|---|---|---|
| 長い備考 ・一覧 | 14,334 | 6 | 6 |
| 長い備考 ・マイコンボ | 14,328 | 0 | 0 |
| 短い備考 ・一覧 | 12,289 | 0 | 6 |
| 短い備考 ・マイコンボ | 12,295 | 6 | 6 |
| 既定の列 ・一覧 | 11,182 | 6 | 6 |
| 既定の列 ・マイコンボ | 高さが違う（121→120） | 0 | 0 |

⇒ **1440 ・1920 は差 0**（揺れの床だけ）。1280 の差は §4.1 の余白の詰めによるもの。

撮影は `docs/progress/M63-01-shots/`（`before-` ／ `after-` × 長い備考の一覧 ・マイコンボ × 1280 ・1440 ・1920、既定の列の 1280）。

## 5. テスト

### 5.1 足したテスト

- `ComboTable.test.tsx`「ComboTable 幅 1400 未満の横の余白(M63-01)」：全列 ON ・ステータスの列ありで、ルート〜操作の見出しとセルは `NARROW_CELL_PX` を持ち、先頭 ・ステータスの列は持たない。

### 5.2 変えていないもの

E2E の期待値（はみ出し ≤ 0）・幅 ・フォント ／ 列の数 ・並び ・見出しの語 ・既定で出す列。テストだけを通す細工（E2E の時だけ効く CSS ・`navigator.webdriver` ・テスト用のクラス）は無い。クラスはビューポートの幅だけで決まる。

### 5.3 破壊確認（§4.3）

(1) `NARROW_CELL_PX` を一時的に `""` にすると、`m56-05` の幅 1280 が赤に戻る：

```
make e2e-only P="m56-05-inline-edit-compact -g 幅"   → EXIT=2
    Received:    45
    Received:    45
  1 failed
```

(2) 比べ方が差を拾うこと：1400 以上でだけ備考を `w-48` にした版（案 X）を同じ手順で比べると、1440 ・1920 で 7,644〜10,023 画素の差が出た（1280 は 0〜6）。

戻した後の `git status --short`（どちらも、戻した直後）：

```
(1)  M web/src/features/combo/components/ComboTable.test.tsx
     M web/src/features/combo/components/ComboTable.tsx
     M web/src/features/combo/components/ComboTableRow.tsx
    ?? docs/progress/M63-01-shots/        ← 本サブの編集だけ（コミット前）
(2) ?? web/e2e/zz-m63-measure.spec.ts     ← 一時的な測る spec だけ（後で消した）
```

## 6. 開発者の手動確認（§7.1-4）

**【2026-11-30 開発者の確認】(a)〜(c) すべて OK**（開発者の回答の逐語＝「全てOK」）。幅 1280 の余白の差（16→12px ・既定の列で札が 1 行になる）は受け入れられた。

確認した項目（手順はチャットで示した＝Windows の Chrome ・DevTools の Responsive で幅 1280 ・1920 ・`v0.5.0` と見比べ）：(a) Windows の配布物と同じ見え方で、幅 1280 ・1920 の一覧の表を `v0.5.0` と見比べる ／ (b) マイコンボの表も同じ ／ (c) 備考の「…」とホバーの全文が今のとおり。

- 見込み＝1920 は差なし。**1280 は Windows でも列の間隔が 8px ずつ狭くなる**（はみ出していなかった環境でも変わる。§4.1 の★）。
- 開発者に問うたこと：この 1280 の差を「§4.2 の表のとおりの小さな差」として受け入れてよいか ⇒ **受け入れ（上記）**。

## 7. 自己テストの結果

```
# 基準値(着手基点 49ffde0。編集を始める前に取った)
make e2e                          → 1 failed / 657 passed (15.5m)  EXIT=2   ← m56-05-inline-edit-compact.spec.ts:198(一覧(閉じた) 45 ・retry も 45)
go test -count=1 ./...            → EXIT=0  ok 73  FAIL 0
go test -count=1 -tags=debug ./...→ EXIT=0  ok 74  FAIL 0
CI=true pnpm test                 → EXIT=0  Tests 4938 passed (4938)

# 段 (i)(実装のコミット d151e76)
make e2e-only P="m24-03-recipe-readability m44-02-list-display m56-03-quick-register m56-05-inline-edit-compact" → EXIT=0  17 passed (1.2m)
make test-web-related F="…ComboTable.tsx …ComboTableRow.tsx …ComboTable.test.tsx" → EXIT=0  Test Files 11 passed ・Tests 155 passed
pnpm exec tsc --noEmit -p tsconfig.json → EXIT=0 ／ pnpm lint → EXIT=0(中身は tsc --noEmit だけ。ESLint は走らない)
check-import-order ・check-ui-japanese-literals ・check-code-doc-refs ・check-e2e-watch → 4 本とも EXIT=0

# 段 (ii)(d151e76)
go test -count=1 ./...            → EXIT=0  ok 73  FAIL 0
go test -count=1 -tags=debug ./...→ EXIT=0  ok 74  FAIL 0
CI=true pnpm test                 → EXIT=0  Tests 4939 passed (4939)
pnpm typecheck:e2e → EXIT=0 ／ pnpm lint → EXIT=0 ／ pnpm build → EXIT=0
check-artifact-integrity(1 本目) → EXIT=0 ／ ほかの check-*.sh 27 本 → EXIT=0。ただし check-release-archive ・check-release-extraneous ・check-release-version の 3 本は EXIT=2(dist/release が無い＝リリースの成果物が前提。束 12 の基準値と同じ。本サブはリリースの経路を触らない)
make e2e(単独)                    → EXIT=0  658 passed (15.7m)  ✘ 0 行(下の 7.1)
```

- 基準値で取っていないもの：`check-*.sh` 全数 ・`pnpm typecheck:e2e` ・`pnpm lint` は編集の前に回していない（計画では基準値に入れていた）。段 (ii) でどれも EXIT=0（リリースの 3 本を除く）なので、悪くなったものは無い。

### 7.1 `make e2e`（段 (ii)・単独）

```
make e2e > tmp/m63/ii-e2e.txt 2>&1; echo "EXIT=$?"
  658 passed (15.7m)
EXIT=0
grep -c "✘" tmp/m63/ii-e2e.txt → 0
```

基準値の 1 failed（`m56-05:198`）が直り、0 failed になった（基準値 657 ＋ 1 ＝ 658）。retry ・flaky も無い。

## 8. 変更統計（`git diff --stat 49ffde0`・`d151e76` の時点）

```
 .../M63-01-shots/after-default-list-1280.png       | Bin 0 -> 23202 bytes
 .../M63-01-shots/after-default-mycombo-1280.png    | Bin 0 -> 22499 bytes
 .../progress/M63-01-shots/after-long-list-1280.png | Bin 0 -> 24642 bytes
 .../progress/M63-01-shots/after-long-list-1440.png | Bin 0 -> 24549 bytes
 .../progress/M63-01-shots/after-long-list-1920.png | Bin 0 -> 25190 bytes
 .../M63-01-shots/after-long-mycombo-1280.png       | Bin 0 -> 23857 bytes
 .../M63-01-shots/after-long-mycombo-1440.png       | Bin 0 -> 23712 bytes
 .../M63-01-shots/after-long-mycombo-1920.png       | Bin 0 -> 24374 bytes
 .../M63-01-shots/before-default-list-1280.png      | Bin 0 -> 23840 bytes
 .../M63-01-shots/before-default-mycombo-1280.png   | Bin 0 -> 22906 bytes
 .../M63-01-shots/before-long-list-1280.png         | Bin 0 -> 23806 bytes
 .../M63-01-shots/before-long-list-1440.png         | Bin 0 -> 24550 bytes
 .../M63-01-shots/before-long-list-1920.png         | Bin 0 -> 25189 bytes
 .../M63-01-shots/before-long-mycombo-1280.png      | Bin 0 -> 23037 bytes
 .../M63-01-shots/before-long-mycombo-1440.png      | Bin 0 -> 23712 bytes
 .../M63-01-shots/before-long-mycombo-1920.png      | Bin 0 -> 24374 bytes
 .../features/combo/components/ComboTable.test.tsx  |  26 ++++++++++++++
 web/src/features/combo/components/ComboTable.tsx   |  34 ++++++++++--------
 .../features/combo/components/ComboTableRow.tsx    |  40 ++++++++++++++-------
 19 files changed, 73 insertions(+), 27 deletions(-)
```

新規のファイルは撮影の PNG だけ（すべて `0 ->`）。deletions は既存の 3 ファイルの書き換えの行だけ。

## 9. ■ 併せて更新が要るもの

- CHANGE 番号：起票していない（製造は採番しない）。`DES-005` §5.4 の「表の幅」の原稿は設計伝達レポート §6。
- マイグレ連番：消費なし。
- 版を上げた文書：なし。
- `web/CLAUDE.md` の台帳：変更なし（ブラウザストレージを使っていない）。
- 実施の状態：`progress-log.md` へ索引行を追記済み（Phase D）。設計伝達レポート `docs/handover/design-reports/20261129-m63-01-design-exceptions.md` を作成済み。`docs-map.md` は再生成していない（設計卓＝`D-979`）。

## 10. レビューと取り込み

- レビュー担当＝`tacpendium-reviewer`。作業ツリーの指紋は前後で一致（`a5c4f71f…`）。報告書は呼び手が保存した。
- 全 9 件を採用（「高」の不採用 0 件）。採否と理由はレビュー報告書の「取り込み結果（自動トリアージ）」。高-1（開発者の手動確認）は §6 で開発者に問う形にした。
- 取り込みでソースを変えた（godoc ・テストだけ＝`a4b3cc6`）ので、段 (ii) を回し直した：

```
# 段 (ii)(取り込みの後 a4b3cc6)
go test -count=1 ./...             → EXIT=0  ok 73  FAIL 0
go test -count=1 -tags=debug ./... → EXIT=0  ok 74  FAIL 0
CI=true pnpm test                  → EXIT=0  Tests 4940 passed (4940)
pnpm typecheck:e2e → EXIT=0 ／ pnpm lint → EXIT=0
make e2e(単独)                     → EXIT=0  658 passed (15.0m)  ✘ 0 行
```

### 10.1 常設の検査（本報告 ・レビュー報告 ・設計伝達レポート ・progress-log を書いた後。1 本目は check-artifact-integrity）

```
check-artifact-integrity EXIT=0
check-actions-sha-pin EXIT=0
check-browser-storage-keys EXIT=0
check-change-number-sync EXIT=0
check-code-doc-refs EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-dist-readme EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-e2e-watch EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-manual-images EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-progress-log-index EXIT=0
check-public-snapshot EXIT=0
check-release-archive EXIT=2      ← dist/release が無い(リリースの成果物が前提。基準値と同じ)
check-release-extraneous EXIT=2   ← 同上
check-release-version EXIT=2      ← 同上(引数の版が要る)
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-ui-japanese-literals EXIT=0
```

新規の報告書 3 本（本報告 ・レビュー報告 ・設計伝達レポート）を `check-md-emphasis.sh` のファイル引数モードに渡した：検出 0 行・EXIT=0。

### 10.2 本節を書いた後の再実行（完了報告を入力に取る検査）

```
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0
check-md-emphasis(本報告 ・レビュー報告 ・設計伝達レポートの 3 本) EXIT=0
```
