# M50-02 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象 | M50-02（ダークモードの画面の置き換え 1——コンボ）。HEAD `6134dad`（detached ・`claude/m50-02`）／ 着手基点 `46e5654` |
| 指示書 ・チェックリスト | `docs/instructions/M50-02-recolor-combo.md` v1.0.0 ／ `docs/instructions/reviews/M50-02-review-checklist.md` v1.0.0 |
| 完了報告 | `docs/progress/M50-02-completion-report.md`（レビュー欄 ・段 (ii) ・Phase D の欄はプレースホルダの段階） |
| 裁定 | `D-1263`（開発者経由。§9.4-1 は (a)、群＝716 件、本登録の印は success のまま、仮登録の印は provisional） |
| レビュー日 | 2026-11-05 |

## 総評

置き換えそのものの質は高い。差分の `-` 行と `+` 行を 1 行ずつ対応表（`theme-color-map.ts` の既定の行き先 ＋ `hover-strong` の `/90`）で機械的に再計算し、実装と突き合わせた（レビュー側で書いた一時スクリプト。リポジトリには置いていない）。食い違いは 45 行だった。内訳は `text-white` の組を手で決めた所（paired-text）、`overrides`（仮登録の印 ・強度色 ・`hover-same-step`）、テストの期待の追随だけである。対応表から外れた置き換えは 1 件も無い。群の生の色は 0 件、群の外（`components/` 等）への変更も無い。見張りのテストと E2E の破壊確認も揃っている。

一方で、指示書 §4.1 が名指しした「削除ボタン ＝ `bg-destructive` ＋ `text-destructive-foreground`」を満たしていない所が 2 か所ある（`AlertDialogAction` の上書き）。完了報告 §3.1 は「揃う」と書いているので、ここは報告と実装が食い違っている。ほかに、新しく書いたコメントの中に事実と違う記述が 1 件、test 名と中身の食い違いが 1 件ある。どちらも較正に従って「高」に置いた。

## 設計準拠性レビュー結果

| 観点 | 評価 | 所見 |
|---|---|---|
| §3.3-2 ／ §9.4-1 群の範囲と境界のページ | ◎ | `RECOLORED_SCOPE` の 2 ディレクトリ ＋ 7 ページは `D-1263` と一致する。`GameUpdateCombosPage` ・`ComboImportPage` は触っていない。`git diff --stat 46e5654` の 77 ファイルはすべて群 ・`lib/theme-*` ・`src/test/` ・`e2e/` ・`web/CLAUDE.md` の中にある |
| §1.2-1 群の生の色 0 件 | ◎ | 完了報告 §2 の grep の出力に加え、レビュー側でも群に対して同じ grep を回し、0 件を得た。16 進 ・`rgb()` ・`hsl()` ・任意値 `-[#…]` ・`style` の色も 0 件 |
| §4.1 対応表どおり | ○ | 上記の機械的な突き合わせで、既定の行き先から外れた所は 0 件。ただし削除ボタンの組は指示を満たさない（高-1） |
| §4.1 地と文字を同じ要素で | ○ | 塗りの地（`bg-info` 等 24 か所）は、すべて同じ文字列の中で `-foreground` と組んでいる。例外は `AlertDialogAction` の 3 か所で、文字色は `buttonVariants()` の `text-primary-foreground` を継いでいる（高-1） |
| §4.1 削除ボタン | △ | `ComboEditor.tsx` ・`TrashBulkActions.tsx` は満たす。`DeleteComboConfirm.tsx:37` ・`PermanentDeleteConfirm.tsx:41` は満たさない（高-1） |
| §4.2 `overrides` ・既定の行き先 | ◎ | 既定の `token` は 1 つも変えていない（diff は `overrides` と型と注記だけ）。`hover-same-step` の考え方は妥当で、対象の 8 か所も、地と hover が同じトークンへ寄る所を網羅している（レビュー側で群の全文字列を走査し、同じクラスが修飾の有無だけで重なる所を探した。`bg` は 0 件。`text` の残りは低-2） |
| §4.2 意味の取り違え | ○ | 仮登録の印 3 か所 → `provisional`、本登録の印 → `success` のまま（`D-1263` どおり）。強度色は `TONE_STYLES` の中だけ `strength-*` で、危険ボタンは `destructive` の群。エラー（`border-destructive`）・選択（`OptionButtonGroup` の `bg-info` ／ `bg-primary`）も意味どおり。気になる点は中-2 ・低-1 |
| §4.3 見張りのテスト | ○ | 一覧に足すだけで広がる。書き違い（実在 ・末尾 `/`）で空振りしない作りにもなっている。M50-06 で反転するときの形と、正規表現そのものの陽性対照に弱い所がある（中-3） |
| §4.4 破壊確認 | ○ | 2 本とも 1 か所ずつ壊して赤を得ている。「1 回目は赤にならなかった」ことを正直に記録し、spec の側を直している点は特に良い。§5.2 の `git status --short` は spec を直している途中のものなので、最終の状態を貼り直すとよい（低-5） |
| §5 E2E | ○ | 計算後の色を祖先へたどって重ね、要素が無ければ白とみなす（見落とさない側へ倒している）。判定の強さは十分。test 名と中身の食い違い（高-3）と、見ている粒度（低-4）がある |
| §5 既存テストの期待の変更 | ◎ | 完了報告 §6.2 の表に旧と新と理由がある。部分文字列から「クラスの単位」へ改めた理由（`bg-info` が `bg-info-subtle` の部分文字列でもある）も正しい。正規表現のまま残った 2 本は低-3 |
| §2.3 台帳 #15 | ◎ | 根拠の列の 1 セルだけが変わっている（`CHANGE 未採番（設計卓が受理で書く）` → `CHANGE-290（番号の書き込みは M50-02）`）。ほかの行は不変 |
| §2.2 変えていないもの | ◎ | `index.css` ・`tailwind.config.js` ・ロケール ・`components/` ・`internal/` ・`docs/design/` ・`docs/handover/` の差分はいずれも 0 |
| §7.2 段 (i) ・基準値 | ◎ | 基準値（`46e5654`）は Go（debug） ・Vitest 全数 ・E2E 全数がそろい、EXIT と件数がある。段 (i) は `test-web-related` ・`tsc` ・`typecheck:e2e` ・`e2e-only` ・常設の検査。`rules-work-map` §1.1 の「画面」と「E2E spec」の行を足し合わせた形を満たす。段 (ii) は実行中のため評価の対象外 |
| §7.1-4 手動確認 | △（保留） | 写真の撮り方と渡し方は書いてある。結果は「開発者の確認待ち」。完了の承認はこの結果を待つ（チェックリスト §6） |

レビュー側で実行した検査（いずれも HEAD `6134dad`）:

```
pnpm exec vitest run src/lib/theme-recolored-scope.test.ts src/lib/theme-color-map.test.ts \
  src/features/combo/components/{OptionButtonGroup,ComboEditorBasicFields,EditorTabNav}.test.tsx
  → Test Files 5 passed (5) / Tests 201 passed (201)
pnpm exec tsc --noEmit -p tsconfig.json → EXIT=0
pnpm typecheck:e2e → EXIT=0
check-artifact-integrity / check-ui-japanese-literals(現在 0 行) / check-import-order / check-browser-storage-keys / check-stop-discipline → いずれも EXIT=0「違反なし」
check-md-emphasis.sh docs/progress/M50-02-completion-report.md → 検出 0 行
check-progress-log-index.sh → EXIT=1（m50-02 の索引行が無い。Phase D で足す段階なので指摘しない）
```

## 設計準拠性以外の指摘事項

- 規約（命名 ・import 順 ・`any` 無し ・新規依存無し ・画面の直書き文言無し）はすべて満たす。
- `src/test/raw-color-scan.ts` へ正規表現を 1 つにまとめたことは妥当。`theme-color-map.test.ts` の `it` も 3 本のまま残っている。
- セキュリティに関わる変更は無い。

## 推奨修正（優先度別）

- 高（M50 完了前に修正必須）:
  - **高-1** 確認ダイアログの塗りのボタンが `text-*-foreground` と組んでいない。指示書 §4.1 の削除ボタンの規定を満たしておらず、完了報告 §3.1 の「`text-white` の組の規則で揃う」とも食い違う。
    - 場所: `web/src/features/combo/components/DeleteComboConfirm.tsx:37` ・`web/src/features/combo/components/PermanentDeleteConfirm.tsx:41`（どちらも followup `destructive-token-bypassed-in-delete-buttons` が名指しした箇所）、同型の `web/src/features/combo/components/PromoteToFinalButton.tsx:97`（`bg-success`）。
    - 中身: 元の行には `text-white` が無かった（`bg-red-600 hover:bg-red-700` だけ）。そのため組の規則が働かず、文字色は `AlertDialogAction` が通す `buttonVariants()` の既定 `text-primary-foreground` のまま残っている。今の値ではたまたま明暗どちらの配色でも読める（明るい配色＝白に近い文字 ／ 暗い配色＝濃い文字）。しかし「地は destructive、文字は primary の組」という意味の取り違えであり、`primary-foreground` の値を後で変えると静かに崩れる。
    - 修正案: `className="bg-destructive text-destructive-foreground hover:bg-destructive/90"`（`PromoteToFinalButton` は `bg-success text-success-foreground hover:bg-success/90`）。または `buttonVariants({ variant: "destructive" })` を通す形でもよい。あわせて完了報告 §3.1 の「削除ボタン」の行を、実際の処遇（`text-white` の無かった 2 か所をどう扱ったか）に合わせて直す。設計卓はこの行を元に followup の処遇を書くので、報告の記述が正しいことが要る。
  - **高-2** 新しく書いたコメントが事実と違う ／ 実装の色名を旧のまま述べている。
    - `web/src/features/combo/components/ComboEditorBasicFields.test.tsx:2042`「明るい配色の値は slate-700 ／ blue-600 相当のまま」: `bg-primary` の明るい値は `222.2 47.4% 11.2%`（`index.css:25`）で、slate-900 相当である。slate-700 ではない。つまり方式のピルの選択色は、明るい配色でも一段濃くなっている（本サブで変わった）。修正案:「明るい配色の値は primary（slate-900 相当）／ info（blue-600 相当）」。あわせて、この変化を完了報告 §8 か手動確認 (a) の観点に書き足す。
    - `web/src/features/combo/components/OptionButtonGroup.tsx:111`「選択色は青ではなく slate」・`web/src/features/combo/components/ComboEditorBasicFields.tsx:204`「選択色 slate」: 実装は `bg-primary` ／ `bg-info` になった。暗い配色では primary は白に近い地である。修正案:「選択色は info（青）ではなく primary（明るい配色で濃い灰）」。生のパレット名が godoc に残ると、後任がその名前を前提にコピーする。
  - **高-3** E2E の test 名と中身が食い違う。`web/e2e/m50-02-combo-dark.spec.ts:154` の名前は「マイコンボ: ページの地 ・並びの欄 ・空のカード」だが、本体は空のカードを見ておらず、ステータスのタブを見ている（完了報告 §6.3 の表も「ステータスのタブ」）。修正案（どちらか）: 名前を「…・ステータスのタブ」に直す。または、§5.1 の破壊確認で使った `MyComboPage.tsx:333` の空のカード（`bg-card`）を `expectDarkReadable` で実際に見る行を足す。後者のほうが見張りとして強い。
- 中（M51 着手と並行可）:
  - **中-1** 群の画面に「白地に白」が残るおそれがあるのに、完了報告 §8 は「白く残っていた」とだけ書いている。読めないのかどうかが分からない。`components/SearchableSelect.tsx:106` の `TRIGGER_CLASS` は `bg-white` を持つが文字色を持たない。選んだ値のラベル（`:275` 等）は `body` の `text-foreground` を継ぐので、暗い配色では白に近い文字が白地に載ると見込まれる（推測。描画はしていない）。この形は M50-01 の `body` のトークン化の時点から在るもので、本サブが作ったものではない（N-1 の範囲）。しかしコンボ一覧の主要な操作（キャラ ・ヒット種別 ・始動技）に当たる。修正案: 完了報告 §8 と設計伝達レポート §4 に「明るい部品が混ざる」ではなく「選んだ値が読めない（白地に白）」と区別して書く。`M50-05` を `M50-06` より確実に先に置くよう、設計卓の材料にする。`TagSelector` も同じ形か確かめて併記する。
  - **中-2** `hover-same-step` の `/15` は暗い配色で段差をほぼ作らない。
    - 例: `EditorTabNav.tsx:136` の `hover:bg-info/15`。暗い配色の `info`（`213.1 93.9% 67.8%`）の 15% をカード（slate-900）に重ねると、およそ rgb(27,44,73) になる。地の `info-subtle`（`226.2 57% 21%`）はおよそ rgb(23,37,84) で、相対輝度はほぼ同じ（レビュー側の手計算）。
    - `destructive/15` も、暗い配色では地より赤みの薄い灰紫に寄る（rgb(50,37,53) 対 地 rgb(69,10,10)）。
    - 明るい配色では意図どおり段差が出る。
    - 修正案: 手動確認 (b) の観点に「暗い配色で hover が見分けられるか」を明示して開発者に見てもらう。見分けられなければ、暗い配色だけ不透明度を上げる（`dark:hover:bg-info/30` 等）か、注記の定義を「明るい配色の段差を取り戻す」に限ると書き直す。どちらにするかは開発者の判断（見た目の好み＝ハード列）。
  - **中-3** 見張りのテストの、後のサブ ・M50-06 に向けた形に弱い所が 2 つある。
    - (a) `ALLOWED_RAW` は「ファイル × クラス」の単位である。一方、`web/src/lib/theme-recolored-scope.test.ts:11` のコメントは「M50-06 では `["./"]` にし、表そのもの等を ALLOWED_RAW に載せる」と書いている。表 `theme-color-map.ts` には 147 種類の鍵があるので、その形では 147 行を書くことになる。修正案: `ALLOWED_RAW` に `cls` を省いた「ファイルごと除く」形を許す。または `theme-color-map.test.ts` と同じく表のファイルを走査から除く 1 行を `scopeHits` に置き、コメントをその形に直す。
    - (b) 正規表現そのものの陽性対照が無い。「走査が空振りしていない」は件数ではなくファイル数（`files.length > RECOLORED_SCOPE.length`）を見ているので、`RAW_COLOR_RE` が壊れて何も拾わなくなっても群の見張りは緑のままになる。今は `theme-color-map.test.ts:33` の `toBeGreaterThan(1000)` が実質の陽性対照だが、全体は 1,142 件まで減っている。`M50-03`（約 400 件）でこの下限を割り、本サブと無関係のテストが赤になる（またはそこで下限を下げると陽性対照が消える）。修正案: `raw-color-scan.ts` に固定の文字列（例 `"hover:bg-slate-50 text-white"`）を走査して 2 件を得るテストを足す。`> 1000` の扱いは設計伝達レポート §4 に後のサブの材料として書く。
- 低（将来対応）:
  - **低-1** `OptionButtonGroup.tsx:236` の選ばれたピルの枠は、既定の行き先どおり `border-slate-700` → `border-input` になった。結果として選ばれていないピル（`:239` も `border-input`）と枠が同じになり、明るい配色では濃い塗りの周りに薄い枠が出る。選択は塗りで見分けられるので重大ではない。直すなら `overrides` に `border-primary` を足す（paired-border と同じ考え方）。手動確認 (a) の観点に入れるとよい。
  - **低-2** `StepRow.tsx:123` の `text-slate-400 hover:text-slate-600` が `text-muted-foreground hover:text-muted-foreground` になり、hover の文字色の変化が消えた（`hover:bg-muted` があるので操作の手応えは残る）。`MyComboStatusTabs.tsx:29` ・`:31` も、選ばれていないタブ（500 段）と選ばれたタブ（700 段）の文字色が同じトークンになった（地と下線で見分けられる）。`hover-same-step` の調査を `bg` だけで閉じた旨を報告に一言書くか、`text` 用の行き先を決める。
  - **低-3** `ModifiersEditor.test.tsx` ・`RecipeBuilder.test.tsx` の `/border-destructive/` は `border-destructive-border` にも当たる。§6.2 で `bg-info` をクラスの単位へ改めた理由と同じ穴なので、`className.split(" ")` と `toContain("border-destructive")` に揃える。
  - **低-4** E2E の容器（`main` ・絞り込みの欄 ・基本情報の欄）の文字の比は、容器が継いだ色を見ているだけで、中の実際の文字は見ていない。地の暗さを見る目的なら足りる。文字の比を強く言うなら、各容器の中の文字の要素（ラベル等）を 1 つずつ見る。
  - **低-5** 完了報告 §5.2 の `git status --short` は spec を直している途中の出力（` M web/e2e/m50-02-combo-dark.spec.ts`）である。やり直した破壊確認の後、部品のファイルを戻した最終の状態（`6134dad` のコミット後に空であること）を貼り直す。
  - **低-6** `overrides` の `where` の書き方がそろっていない（`VirtualController/ControllerButton.tsx#…` はパスつき、`ComboCard.tsx#draftBadge` はファイル名だけ。`#hover` ・`#delete` は実在する名前ではない）。使う側（`EditorTabNav.tsx:136` 等）からも表への参照が無い。§7 の軽微（鍵の名前）の範囲。後のサブが同じファイル名を持つ別の群に当たると曖昧になるので、`web/src` からの相対パスに揃えるとよい。

## 良かった点

- 置き換えが「文字列の単位」で一貫している。機械的に再計算しても対応表から外れた所が 1 件も無いのは、手作業の 716 件としては非常に良い。
- 破壊確認で「1 回目が赤にならなかった（共通ヘッダの `header` を拾っていた）」ことを隠さず記録し、spec を直してから赤を取り直した。偽の緑を潰す手順として模範的である。
- `text-white` の地が別の文字列にあった 3 件（`OptionButtonGroup` の数字の見出し）を手で見て決め、理由も残した。
- `hover-same-step` を見つけ、既定の行き先を変えずに `overrides` と注記の鍵で処理した。§4.2 の作法どおりである。
- 正規表現を 1 か所へ寄せた理由（片方だけ直して見張りが空振りする）を書いており、見張りのテストも書き違いで空振りしない作りになっている。
- 部分文字列の期待を「クラスの単位」へ改めた理由（`bg-info` ⊂ `bg-info-subtle`）が正確である。

## 制約事項

- 本レビューはコード上で判定できる範囲だけを対象にした。実際の動作確認 ・パフォーマンス ・実機テストは別途行う必要がある。
- `make e2e` ・`make e2e-only` ・Playwright は指示により実行していない（別のプロセスが E2E のポートを使用中）。E2E の判定は spec の読解と、完了報告に貼られた出力による。
- 中-1 ・中-2 の暗い配色での見え方は、トークンの値からの手計算と推測であり、描画は確かめていない。
- 不明: 手動確認 (a) ・(b) の結果（開発者の確認待ち）と段 (ii) の結果は、本レビューの時点で存在しないため判断できない。

## 取り込み結果（自動トリアージ）

取り込みのコミット＝`df904ef`。取り込みの後に段 (ii) を回し直した（完了報告 §6.4）。

| ID | 採否 | 理由 ・したこと |
|---|---|---|
| 高-1 | **採用** | `DeleteComboConfirm.tsx` ・`PermanentDeleteConfirm.tsx` に `text-destructive-foreground`、`PromoteToFinalButton.tsx` の確認ボタンに `text-success-foreground` を足した。完了報告 §3.1 の「`text-white` の組の規則で揃う」は、元に `text-white` が無かった 3 か所を手で足した旨へ直した |
| 高-2 | **採用** | `ComboEditorBasicFields.test.tsx` のコメントを事実へ直した（primary は明るい配色で slate-900 相当＝旧の slate-700 より濃い ／ info は blue-600 相当で旧と同じ）。`OptionButtonGroup.tsx` ・`ComboEditorBasicFields.tsx` の godoc の「選択色 slate」を `primary`（濃い灰）へ。方式のピルが明るい配色で一段濃くなったことは完了報告 §8 と手動確認 (a) の観点に書いた |
| 高-3 | **採用** | test 名を「ページの地 ・並びの欄 ・ステータスのタブ」へ（中身に合わせた） |
| 中-1 | **採用**（報告のみ） | 完了報告 §8 を「`SearchableSelect` は地が `bg-white` で文字色を持たず、選んだ値が暗い配色で白地に白になる（写真の一覧のキャラ選択で実際に読めない）」へ。`M50-05` を `M50-06` より先に置く材料として設計伝達レポート §4 に書く |
| 中-2 | **不採用（記録）** | `/15` の段差が暗い配色で小さいのは認める。読めること（AA）には影響せず、hover の段差の強さは好みが決め手のため、手動確認 (b) の観点に入れて開発者に見てもらう（完了報告 §9）。値を変えるかは手動確認の結果で決める |
| 中-3 | **一部採用** | 正規表現の陽性対照を見張りのテストに足した（固定の文字列で 6 件拾い、意味の色は拾わない）。`ALLOWED_RAW` の単位（ファイル × クラス）は今は 0 件で困らないため変えず、`M50-06` で広げる必要がある旨をコメントと設計伝達レポート §4 に書いた。`theme-color-map.test.ts` の `> 1000` の下限は今 1,142 件で割れていないため、`M50-03` の材料として §4 に書いた |
| 低-1 | **採用** | 選ばれたピルの枠を `border-primary` に（`overrides` に `border-slate-700` → `OptionButtonGroup.tsx#pillOn`） |
| 低-2 | **不採用（記録）** | 文字の hover の差が消えた所（`StepRow.tsx:123` ・`MyComboStatusTabs.tsx`）は、地 ・下線で見分けられ読めることに影響しない。完了報告 §3.2 に「`hover-same-step` の調査は `bg` だけで閉じた」旨を書いた |
| 低-3 | **採用** | `ModifiersEditor.test.tsx` ・`RecipeBuilder.test.tsx` をクラスの単位（`className.split(" ")` と `border-destructive-border`）へ |
| 低-4 | **不採用（記録）** | 容器の検査の目的は地の暗さであり、文字は各画面のボタン ・印 ・入力欄で個別に見ている。完了報告 §6.3 にその旨を書いた |
| 低-5 | **採用** | 完了報告 §5.2 に最終の `git status --short` を貼り直した |
| 低-6 | **採用** | `where` を `web/src` からの相対パスに揃えた（`TONE_STYLES` を含む）。`#` の後ろの名前はコード中の名前とは限らない旨を型のコメントに書いた |

- **「高」の不採用は 0 件。**
- 再レビューは行っていない（往復は初回の 1 回）。
