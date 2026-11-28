# M50-03 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象 | `M50-03`（ダークモードの画面の置き換え 2——確定反撃 ・セットプレイ ・起き攻め ＋ 濃い地の色） |
| 範囲 | `git diff bd025c2..HEAD`（HEAD＝`1083dc8`） |
| 準拠 | 指示書 `docs/instructions/M50-03-recolor-punish-setplay-setup.md` v1.1.0 ／ チェックリスト `docs/instructions/reviews/M50-03-review-checklist.md` v1.1.0 |
| レビュー日 | 2026-11-06 |

## 総評

最重要ゲート 5 点（新しい色の AA と `CONTRAST_PAIRS`・既定の行き先を替えたのは濃い地の段だけ・群の生の色 0 件と `RECOLORED_SCOPE`・暗い配色で白地に白が無い・範囲の線）は、コード上ですべて満たしている。置き換えは対応表の機械的な写しで、群の全差分を対応表の既定の行き先と突き合わせた。表と合わない行は 20 行あり、内訳は `text-white` から組の `-foreground` への置き換え（16 行）、`overrides` に登録した hover の 4 か所、確認ダイアログに手で足した文字色（2 か所）だけだった（表に載っていない逸脱は 0）。`M50-02` の群の戻し（ピルの地と枠・「控え」のタブの枠）も漏れていない。
ただし、置き換えた所のコメントに旧い配色の説明が 1 か所残っている（高-1。失効した記述として「高」に置く）。progress-log の索引行・設計伝達レポート・開発者の手動確認・完了報告 §11/§12 は Phase D と開発者の手番で埋める予定のため、まだ空である（中-1・中-2）。

## 設計準拠性レビュー結果

| 項目 | 評価 | 所見 |
|---|---|---|
| §4.1 新しい色 `surface-strong` の値と置き場所 | ◎ | 明るい配色＝`215.3 25% 26.7%`（slate-700）と白、暗い配色＝slate-200 と slate-900。`index.css` の変更は 2 hunk で、どちらも既存の `:root`・`.dark` の塊の中（強度色の手前）にある。`:lang()` の塊には触れていない。`tailwind.config.js` は `pair("surface-strong")` の 1 行だけ。 |
| §4.1 `CONTRAST_PAIRS` | ◎ | `{ fg: "surface-strong-foreground", bg: "surface-strong" }` を足した。破壊確認 3（暗い値を 35% にずらすと比 2.35 で赤）の出力が完了報告 §7.3 にある。私が回した `theme-contrast` を含む vitest は緑だった（後述）。 |
| §4.1・§9.4-1 既定の行き先の変更の範囲 | ◎ | 替えたのは `bg-gray-600`・`bg-slate-700`・`border-gray-600`・`border-slate-600`・`border-slate-700` の 5 行だけで、Plan の承認（(a) と未決 2）の引用と一致する。他の行の既定の行き先は差分に無い。冒頭の規則のコメントと注記 `dark-surface`・`paired-text` の説明も同じ手番で直してあり、旧 `bg-primary` の記述は残っていない（`grep primary` で確認。残りは「旧」と明示した 2 か所だけ）。 |
| §4.2 `M50-02` の群の戻し | ◎ | `46e5654..bd025c2` の削除行を grep すると、5 つの鍵から寄せた所は 2 行（ピル・「控え」のタブ）だけだった。完了報告 §4 の 3 か所（ピルの地と枠・ピルの数字の見出し・タブの枠）と一致する。`pillOn` の `overrides` を外した理由のコメントもある。ピルを明るい配色で見る E2E（slate-700 ±2）もある。 |
| §4.3 群の置き換えの正しさ | ○ | 対応表の正規表現と既定の行き先で、群の差分を 1 行ずつ機械的に照合した（スクリプトは scratchpad に置いた）。表と合わない行の内訳は総評のとおり（`text-white` → 組の `-foreground` が 16 行、`overrides` 4、手で足した確認ダイアログの文字色 2）で、表にも報告にも載っていない逸脱は 0。地と文字は同じ文字列の中で同時に替わっている。削除ボタンは `bg-destructive` ＋ `text-destructive-foreground`（`SetupAccordionItem.tsx:184・246・266`・`TrashSetupDeleteConfirm.tsx:38`・`TrashSetupList`）。同じ文字列の中で地と hover が同じトークンへ寄る所の走査は 0 件。文字の hover の段 2 か所は、別のトークンに寄るので差が残る。減点はコメントの失効 1 件（高-1）。 |
| §4.3 意味を運ぶ色 | ○ | 採用は `success`、不採用の押下中は `surface-strong`、手動確認の理由は `warning`（`provisional` へは寄せない）、PC 版は `highlight`。いずれも色相の群で区別が保たれる。indigo の件数バッジが紫になる点は完了報告 §5.2 に書いてあり、手動確認 (a) に回してある（規則どおり）。 |
| §4.4 仮登録のトグル | ◎ | `ComboDraftToggleField.tsx` に `className="data-[state=checked]:bg-provisional"` を足しただけ。`components/ui/switch.tsx` は差分に無い。twMerge で `bg-primary` が外れることと、オフの `bg-input` が残ることを部品のテストが見ている。 |
| §4.5 破壊確認 | ◎ | 3 本とも出力がある。2 は `build failed` が 0 件であることも確かめている（`E-884`）。戻した後の `git status --short` もある。 |
| §5 E2E | ○ | 暗い配色の 3 本（確定反撃サーチ・セットプレイ自動提案・セットプレイの編集）と、明るい配色のピル 1 本。見る要素はラベルの完全一致・`data-testid`・`コンボ #<id>` で絞ってある（`E-887`）。群の外の `SearchableSelect` は見ていない（正しい）。不採用の押下中（暗い配色の `surface-strong` の地）と確認ダイアログは E2E で見ていない（低-1）。 |
| §5 見張りと下限 | ◎ | `RECOLORED_SCOPE` に群の 4 ディレクトリとページ 4 本がある（`MovesEditGridPage` は 0 件の見張りだけ）。下限は 1,000 → 500 で、今は 706 件。同じファイルの陽性対照のコメントも直してある。 |
| 範囲の線（§2.2・§9.1） | ◎ | `git diff --stat bd025c2 -- web/src/components internal migrations docs/design docs/handover cmd` は空。`components/ui/` にもロケールにも触れていない。群の外のソースの変更は `OptionButtonGroup`・`MyComboStatusTabs`・`ComboDraftToggleField`（と、そのテスト）だけ。台帳 #14 は既に書かれていたため変えていない（完了報告 §1 に根拠がある。正しい判断）。 |
| 段 (ii) | ○ | Go（debug タグ）・Vitest 4182・E2E 528 について、EXIT= と失敗件数をコマンド自身の出力で貼ってある（`35dd35c` 時点）。`check-public-snapshot.sh` の EXIT=1 は着手基点より前のコミット `8e7de83` が原因で、範囲の外であることを示している。 |
| §7.1-4 手動確認・§7.4 ドキュメント | △ | 手動確認の結果・progress-log の索引行・設計伝達レポート・完了報告 §11/§12 がまだ空（中-1・中-2）。 |

### レビュー担当が自分で回したもの（`1083dc8`）

```
$ cd web && pnpm exec vitest run src/lib/theme src/features/combo/components/ComboEditorBasicFields.test.tsx src/features/combo/components/OptionButtonGroup src/features/punish src/features/setplay src/features/setup src/features/moves src/features/mycombo
 Test Files  49 passed (49)
      Tests  815 passed (815)
EXIT=0
$ (生の色の件数。完了報告 §2 と同じ取り方)  全体 706 ／ 群 0
check-artifact-integrity EXIT=0 ／ check-ui-japanese-literals EXIT=0 ／ check-import-order EXIT=0 ／
check-code-doc-refs EXIT=0 ／ check-browser-storage-keys EXIT=0 ／ check-enum-sync EXIT=0 ／
check-progress-log-index EXIT=1（違反 1 件＝M50-03 の索引行が無い。中-1）
```

`git diff --stat bd025c2` の結果、新規のファイルは spec と完了報告の 2 本だけで、どちらも deletions は 0（`E-225`）。消えたテストは無い。

## 設計準拠性以外の指摘事項

- コーディング規約：`any` は無い。import 順の検査は緑。新規依存は無い。画面の文言の直書きも無い（床 0）。未発行のサブの ID をコメントに書いた所は見つからなかった（`E-889`）。
- 失効コメント：`VerifiedConditionsField.tsx:83` のコメントが旧い配色を説明したまま残っている（高-1）。
- 完了報告の数え方：§1 の「群の 22 ファイル」は、差分に出る群のソースの本数（テストを除き 19 本、`VerifiedConditionsField.test.tsx` を入れて 20 本）と合わない（低-2）。
- 対応表の `overrides` の `where`（`#hover`・`#dismissJustRegistered`）は、コード上の場所と機械的には結び付いていない（`M50-01` からの構造で、本サブで生じたものではない）。注記 `hover-same-step` の説明は、地と hover が同じ要素にある形しか書いていない。本サブで見つかった「地が親の箱にある」形は完了報告 §10 にしか無い（低-3）。

## 推奨修正（優先度別）

- 高（M50完了前に修正必須）:
  - **高-1** `web/src/features/setup/components/VerifiedConditionsField.tsx:83` のコメント「それ以外の配色は中身のテーブル(SetupResultEditor 由来＝slate)に合わせる。」は失効している。本サブで `SetupResultEditor` も本フィールドも slate を使わなくなり、非 section の枠は `border-border`、文字は `text-muted-foreground` になった。slate と gray の区別も `D-1247` C で消えている。直前の行（`border-gray-300` → `border-input`）だけを直し、この行は旧のまま残した。⇒ 例えば「それ以外（`border-border`）は中身のテーブル（`SetupResultEditor` と同じ枠）に合わせる」へ直す。テストでは検出できず、後のサブが「slate に合わせる」を前提として写す型の失効（M19-DESIGN-08 §3.1 の D-250 と同型）なので「高」とする。
- 中（M51着手と並行可）:
  - **中-1** progress-log の索引行と設計伝達レポートがまだ無い。`check-progress-log-index.sh` が EXIT=1（違反 1 件）を返す。完了報告 §12 と「併せて更新が要るもの」は Phase D で埋める予定と書いており、作業の流れとしては予定どおり。ただし DoD §7.4 の必須項目なので、受理の前に必ず埋めること。設計伝達レポート §1・§4・§6 の中身（指示書 §7.4 の列挙）は完了報告 §3〜§6・§10 から写せる状態にある。
  - **中-2** 開発者の手動確認（§7.1-4 (a)〜(c)。仮登録のトグルの琥珀色の採否を含む）の結果が「待っている」のまま。画面写真を開発者へ渡したことは書いてある。採らない場合は本サブの中で `className` を外す（§4.4）ので、結果に応じて `ComboDraftToggleField.tsx` とそのテストの扱いが決まる。完了報告 §9 と §11 を埋めること。撤退条件 2（「大きく変わった」）に当たるかどうかも、ここで決まる。
- 低（将来対応）:
  - **低-1** 暗い配色で `surface-strong` の地（不採用の押下中＝`PunishTree.tsx` の `toggleClass`）と、セットプレイの削除・紐付け解除の確認ダイアログ（`SetupAccordionItem.tsx:246・266`。文字色を手で足した所）を、計算後の色で見る E2E が無い。単体の `CONTRAST_PAIRS` は見ている。押さない制約（共有 DB）は理解できる。押下中の状態を作れる経路（その spec 専用のデータ）か、ダイアログを開くだけの手順があれば足す余地がある。
  - **低-2** 完了報告 §1 の「群の 22 ファイル」を、差分の実数（テストを除き 19 本、テストを入れて 20 本）と揃える。または数え方を書く。
  - **低-3** 対応表の注記 `hover-same-step` の説明（`theme-color-map.ts` の注記の鍵の godoc）に「地が親の要素にある形（薄い地の箱の中のボタン）もある」を 1 行足す。後のサブは完了報告ではなく表を読む。

## 良かった点

- 置き換えを対応表から機械的に起こしたうえで出力を読んでいるので、照合で表の外の逸脱が 0 だった。表の外の行（`overrides` 4・手で足した文字色 2）は、すべて完了報告に場所と理由が載っている。
- `M50-02` レビュー 高-1 と同じ型（`AlertDialogAction` に地だけ渡す）を自分で見つけて直し、群の中を走査して 0 件であることまで確かめている。
- `hover-same-step` の「地が別の要素」の形を見つけ、同じ文字列の走査では拾えない理由と、後のサブへの申し送りを書いている。
- 既定の行き先を替えたときに、表の冒頭の規則・注記の説明・ピルの godoc・テストのコメント（「primary ＝ slate-900 相当〔旧より濃い〕」）を同じ手番で直しており、失効の芽を自分で摘んでいる（直し漏れは高-1 の 1 行だけ）。
- 未置き換えの群への影響（5 つの鍵が群の外に 0 件）を実査で示しており、既定を替える判断の副作用が読める。
- 破壊確認 2 で `build failed` が 0 件であることを確かめている（`E-884`）。`check-public-snapshot` の赤が範囲の外であることを、祖先のコミットの判定で示している。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- `make e2e`（全数）と Go の全数は回していない。完了報告 §8.4 の出力に拠った。私が回したのは、群と theme の vitest（49 ファイル）と常設の検査 7 本だけ。
- 明るい配色の見え方が従来と変わらないか（とくに indigo → 紫の件数バッジと「控え」のタブの枠）は、開発者の手動確認 (a) に属する。コード上では判定していない。

## 取り込み結果（自動トリアージ）

| ID | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 | **採用** | `VerifiedConditionsField.tsx:83` のコメントを今の配色（`border-border` ・`text-muted-foreground`）へ書き換えた。群の中の他のコメントにも旧い色名が残っていないことを走査した（生の色のクラス名 0 件 ・`slate` の語は 0 件） |
| 中-1 | **採用** | Phase D で `progress-log.md` の索引行と設計伝達レポートを作る（本トリアージの後の手番）。完了報告 §12 に検査の結果を書く |
| 中-2 | **採用** | 手動確認 (a)〜(c) は 2026-11-06 に受領（いずれも問題なし ・(c) 琥珀を採用）。完了報告 §9 に記録した |
| 低-1 | 不採用（記録） | 不採用の押下中（`surface-strong` の地）を E2E で見るには採否を保存する操作が要り、使い捨て DB を spec 間で共有するため他の spec の前提を崩しうる。地の値は明るい配色のピルの E2E（同じトークン）と `theme-contrast.test.ts`（明るい ・暗いの AA）で見ている。確認ダイアログの塗りの文字色は `M50-02` と同じ型で、群の中の「塗りの地があって組の文字色の無い文字列」が 0 件であることを走査で確かめた（完了報告 §5.1） |
| 低-2 | **採用** | 完了報告 §1 を「群の 19 ファイル ＋ ページ 3 本（テストを除く）」へ直した（22 はページ 3 本を含んだ数で、二重に数えていた） |
| 低-3 | **採用** | `theme-color-map.ts` の注記 `hover-same-step` の説明に「地が親の要素（薄い地の箱）にある形」と該当 3 か所 ・見つけ方（同じ文字列の走査では拾えない）を書き足した |

- **「高」の不採用は 0 件。** 再レビューの往復は 0 回（初回のみ）。
- 取り込みの後に段 (ii) を回し直した（結果は完了報告 §8.4 の取り込み後の行）。
