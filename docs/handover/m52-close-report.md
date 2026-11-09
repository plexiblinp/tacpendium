# M52 クローズ報告（長い関数 ・巨大ファイルの分割）

| 項目 | 内容 |
|------|------|
| 文書ID | M52-CLOSE-REPORT |
| 作成日 | 2026-11-08 |
| 作成者 | 設計担当 Claude（設計卓・フェーズ5 の 7 代目） |
| 位置づけ | `M52-overview` のクローズ ／ `phase5-overview` §3 `M52` の行のクローズ |
| 裁定 | ボード `D-1299`（開発者＝「`M52-18` の受理の後に `M52` をクローズしてリリースの準備へ」＝`D-1294` (4)） |

---

## 1. 結果

- **サブ**＝`M52-RESEARCH-01` ・`M52-01`（識別子の参照の検査）・`M52-02`（安全網）・Go の波 `M52-03` ・`06`〜`09` ・`11`〜`13` ・波の後の是正 `M52-04` ・`05` ・`10` ・seedgen の波 `M52-14` ・`15` ・`M52-RESEARCH-02` ・TS の波 `M52-16`〜`M52-21`。**すべて受理。**
- **CHANGE**＝`286`（`M52-09`）・`289`（`M52-10`）・`294`（`M52-20`）・`295`（`M52-21`）・`296`（`M52-17`）・`297`（クローズ＝常設の golden を `SUPP-001` §5.5.9 へ）ほか是正のサブの分。**すべて反映済み。**
- **スキーマ変更 0。マイグレ 0 本。** 依存の追加は開発の道具 1 つ（`@vitest/coverage-v8` 4.1.12＝`M52-16`・開発者の承認）。
- **対象の関数 ・部品は、どれも「複雑度 30 超 または 150 行超」（TS は関数 ・部品ごとの同じ目安）に当たらなくなった。** 常設の golden 15 本（`SUPP-001` §5.5.9 ・`M52-overview` §6）。

### 1.1 TS の波の前後（`scc` の Complexity / Lines）

| ファイル | 前 | 後 |
|---|---|---|
| `SetplaySuggestionSection.tsx` | 156 / 1,019 | 25 / 152 |
| `ComboEditorBasicFields.tsx` | 97 / 1,650 | 8 / 190 |
| `ComboEditor.tsx` | 242 / 1,899 | 3 / 199 |
| `PhysicalInputProvider.tsx` | 126 / 1,028 | 3 / 213 |
| `SetupEditorPage.tsx` | 98 / 650 | 11 / 156 |
| `PunishTree.tsx` | 97 / 862 | 4 / 137 |

## 2. 割り付けた行の処理

**母集団**＝`M52` の波を割付先に持つ行のうち、2026-11-08 の時点で閉じていない行。**5 行。** 各サブの受理で起票した行（怪しい振る舞い ・小さな残り）は、それぞれ割付先（次にその画面 ・パッケージを触るサブ ・改善レーン ・開発者の判断）を持つ＝`M52` の外へ送ってある。

| # | スラッグ | 処遇 |
|---|---|---|
| 1 | `code-comment-change-008-dangling` | **次へ送った**（`api/combo` ・`features/combo` を触る次のサブ。`check-code-doc-refs.sh` の NG 2 件は今もベースライン） |
| 2 | `setplay-filler-only-limit-dup` | **次へ送った**（`suggestFillerOnly` を触るサブ） |
| 3 | `setplay-suggest-query-edge-behaviors` | **次へ送った**（提案の API を触るサブ） |
| 4 | `code-doc-refs-allow-stale-val-c17-c18-c19` | **次へ送った**（改善レーンの次の束） |
| 5 | `seedgen-cli-partial-write-and-ignored-args`（`seedgen-runaliases-write-or-check-duplicate` と組） | **次へ送った**（seedgen の CLI の是正のサブ。低優先） |

## 3. 申し送り

- **常設の golden は、意図して振る舞いを変えるサブで赤になるのが正しい**（`SUPP-001` §5.5.9）。とくに TS の golden は子の部品を本物で描くものが多い＝**子の部品を変えるサブでも赤になりうる**（期待値の更新はそのサブの手番）。
- **誤りの出し方の是正**（`punish-tree-silent-mutation-errors` ・`drive-damage-no-input-clamp` ・`setup-save-non-network-error-toast`）は、その画面を次に触るサブに同乗させ、リリースまでに同乗先が無ければ是正のサブを 1 本立てる（`D-1294`）。直すと該当の golden が赤になる。
- **golden の期待値の大きさ**＝`combo-editor.golden.json` 6.6 MB ・`combo-editor-basic-fields.golden.json` 2.7 MB ほか（followup `golden-json-size`。リポジトリの大きさに効くようになったら、前の手番との差分で持つ形を検討する）。
- **`BasicInfoSection.tsx` が 603 行**（複雑度 7。大半は移した設計の経緯のコメント）で、規模の観測の「600 行超」に当たる。次の観測で見る。
- **TS の波の型**（`M52-overview` §5.2 の 1〜40）は、今後 TS の大きな部品を分けるときの手引きとして残す。

---

*以上、M52 クローズ報告。*
