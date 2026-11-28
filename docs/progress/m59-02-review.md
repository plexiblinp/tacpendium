# M59-02 レビュー報告書

> レビュアー＝`tacpendium-reviewer`（fresh subagent・読み取り専用）。対象 HEAD `a07d901`。起動の前後で作業ツリーの指紋が一致した（`5c484200…a4dbf`）。本文はレビュアーの返した全文を保存したもの。

## 総評
①（比較のモーダルのページ送り）と②（書き出しダイアログの取得中・失敗の表示）は、指示書 §4.1・§4.2 と開発者の決定（§9.4-1＝一覧と同じ 50/100/200/500・既定 100、§9.4-2＝対象の行に出す）のとおりにできています。チェックリスト §0.2 の最重要ゲート (1)(2)(4) は満たしています。(3) は開発者の決定で対象外です。

- `ComboListPagination` と `pagination.ts` は口を変えずに使っています。ページの状態は `useState` だけに持ち、URL にもブラウザストレージにも漏れていません。
- `internal/`・`migrations/`・`docs/design/`・`docs/handover/`・`go.mod`・`web/package.json` は差分に入っていません。
- 新規ファイル（spec 1 本、撮影 7 枚、完了報告）に deletions はありません（E-225）。

一方、共有部品のコメント 2 か所に「一覧・マイコンボ専用・URL だけに持つ」という範囲の記述が残っており、今回 3 つ目の使い手（モーダルの中の状態）が加わったことで実態と合わなくなりました。較正に従い「高」に置きます。ほかに、段 (ii) の常設の検査が全数貼られていない点を「中」として指摘します。

## 設計準拠性レビュー結果
- **◎ §4.1 モーダルのページ送り**
  - `AddComboToCompareModal.tsx` は `limit: pageSize`、`offset: pageOffset(page, pageSize)` を送ります。
  - 1 ページ目へ戻る場面は 3 つとも入っています。開き直し（立ち上がりエッジの effect）、キャラの変更（`handleCharacterChange`）、件数の変更です。
  - `total` を出しています（`showSummary` は既定の true）。
  - `currentIds` の扱いは変えていません。既定キャラの解決も変えていません。
  - 件数の選択肢と既定は `PAGE_SIZE_OPTIONS` と `DEFAULT_PAGE_SIZE` をそのまま使っており、§9.4-1 のとおりです。
  - 状態は `useState` だけに持ちます。`check-browser-storage-keys` は EXIT=0 です。
- **◎ §4.2 書き出しダイアログ**
  - 取得中は「対象の件数を数えています…」と出し、「全 0 件」は出しません。
  - 失敗したら、対象の行の `role="alert"` の中に理由（既存の `apiErrorReason`）と［もう一度取得］を出します。
  - 出力ボタンはどちらの間も押せません。
  - 選択があるときは `allFetch` が undefined で、ダイアログ側も `!isSelectionActive` で二重に防いでいます（今のまま）。
  - 書き出しの上限 1000 件は変えていません（N-3）。
- **— §4.3 / §4.4-(3) / §7.1-4 (c)**: 開発者の決定（2026-11-18）で対象外です。§2-3 の実査（`fetchJSON` が `HTTP ${status}: ${body}` を組むこと、Vite proxy の `writeHead(500).end()`、`apiErrorReason` の呼び手が約 15 画面＝撤退条件 §9.3-2 に該当）は記録されています。ただし本文の無い 500 は「ソースで確かめた」までで、サーバを止めた実物の確認は追補へ回しています。この扱いは報告 §2-3 に明記されているため、可とします。
- **○ §3.3-1〜5 の結果**: 報告 §2 に 5 項目すべてあります。基準値は編集の前（`ea97052`）に取られています（§5.1）。
- **○ §4.4 破壊確認**: (1)（6 件赤）と (2)（1 件赤）の出力と、戻した後の `git status --short` があります。(3) は上記のとおり対象外です。
- **○ §7.1-4 手動確認**: (a)(b)(d) は撮影付きです。ただし Playwright による代行であり、報告にも「開発者自身の目での確認は受理の手番で」と書かれています。(b) は「サーバを止める」ではなく「全件の取得だけを本文の無い 500 で失敗させる」形に置き換えており、理由（サーバを止めるとダイアログを開くボタン自体が押せない）も書かれています。妥当です。
- **○ Plan の承認の引用（§7.5）**: 報告 §1.1 に 4 問の回答があります。
- **△ 段 (ii) の全数（rules-work-map §2.2・§2.4）**: Go（debug）、Vitest、lint、`typecheck:e2e`、E2E 全数には、いずれも EXIT= と件数があります。一方、常設の検査は 6 本しか貼られていません。しかも計った HEAD は E2E spec を足す前の `f2cd6a0` です。§2.2 の「常設の検査」行は、`rules-machine-checks.md` の表の全数（リリース系 5 本を除く）を求めています（下の中-2）。
- **△ 設計伝達レポート・progress-log・停止時記録の原稿**: Phase D で埋める予定のため、指摘の対象外です。ただし③の持ち帰りの停止時記録（5 フィールド）は「設計伝達レポート §4 に置く」とだけ書かれ、まだ存在しません。現時点では確かめられません（下の中-3）。

## 設計準拠性以外の指摘事項
1. **失効した範囲の記述（共有部品のコメント）**: 下の高-1。
2. **既存コメントのずれ**: `AddComboToCompareModal.tsx` 52〜53 行の既存コメント（「モーダルが開いた瞬間(立ち上がりエッジ)のみ既定キャラを…同期する」）と、本来説明する `useEffect` との間に、M59-02 のブロックコメントと `useState` 2 行が挟まりました。結果として、このコメントがページの状態の宣言を説明しているように読めます。
3. **clamp の effect のコメントが不正確**: 「(件数を増やした直後 ・件数が減った)」とありますが、件数を変えると `onPageSizeChange` が先に `setPage(1)` するため、「件数を増やした直後」に寄せが要る場面はありません。実際に効くのは「`total` が減った（よそで削除された等）」場面です。
4. **E2E のコメントと主張のずれ**: `m59-02-compare-modal-pagination.spec.ts` のコメントは「作った順の最後が 2 ページ目に来る」と書いていますが、テストが主張しているのは `target !== anchor` だけです。コメントの主張が検証されていません。
5. 規約面（import 順、`any` 不使用、i18n 5 言語、`console.log` 無し、関数コンポーネント）は問題ありません。

## 推奨修正（優先度別）
- **高（M59完了前に修正必須）:**
  - **高-1 共有部品のコメントの範囲が失効**: 2 か所とも、使い手がモーダル（ページの状態をコンポーネントの中に持つ）を含めて 3 つになったことと、「URL に持つ」のは一覧・マイコンボ側の決めごとであることを書き直してください。動きは正しく、テスト・lint・型検査では見つかりません。後任がこの記述を前提にして部品へ URL の結び付けを足すと、モーダルを壊します。
    - `web/src/features/combo/pagination.ts` 冒頭の godoc
      ```
      コンボ一覧 ・マイコンボのページ送り(M56-04)の純粋関数と定数。
      ★ページと 1 ページの件数は URL の query だけに持つ(開発者決定・§9.4-1 (a))。
      ```
      M59-02 でモーダルが `pageOffset`・`clampPage`・`DEFAULT_PAGE_SIZE` を `useState` の状態で使うようになり、「URL の query だけに持つ」「一覧・マイコンボ」は実態と合いません。
    - `web/src/features/combo/components/ComboListPagination.tsx` の godoc「コンボ一覧 ・マイコンボのページ送り(M56-04)」。使い手が 3 面になっています。
    - §2.2 が守るのはページ送りの「振る舞い」なので、コメントの修正は範囲内です。
- **中（M60着手と並行可）:**
  - **中-1**: `AddComboToCompareModal.tsx` の立ち上がりエッジのコメントを、本来の `useEffect` の直上へ戻してください（指摘事項 2）。
  - **中-2 段 (ii) の常設の検査**: 完了報告 §5.5 に貼られているのは 6 本（HEAD `f2cd6a0`）だけです。`rules-machine-checks.md` の全数（`check-doc-refs`、`check-md-emphasis`、`check-stop-discipline`、`check-go-test-count1`、`check-public-snapshot`、`check-third-party-attribution`、`check-migration-license`、`check-actions-sha-pin`、`check-completion-report-md-emphasis` 等）を、最終の HEAD で EXIT= 付きで貼ってください。参考として、レビュー側で `a07d901` に対して回した結果は下の制約事項にあります。`check-progress-log-index` の 1 件以外はすべて EXIT=0 でした。
  - **中-3 Stop フックの結果ファイル**: `tmp/stop-checks-result.md` は HEAD `ae5c93b`（対象の HEAD `a07d901` ではない）で「赤」（`check-progress-log-index` 違反 1 件）でした。完了報告には貼られていません。Phase D の後に `a07d901` 以降の HEAD で緑になったことを示してください。あわせて、③の停止時記録の原稿（5 フィールド）が設計伝達レポート §4 に実際に置かれたことも確かめてください。現時点ではファイルが無く、確かめられません。
- **低（将来対応）:**
  - **低-1**: clamp の effect のコメントを実際の場面（`total` が減ったとき）に合わせてください（指摘事項 3）。
  - **低-2**: E2E のコメント「作った順の最後が 2 ページ目に来る」は、主張を足すかコメントを弱めるかのどちらかにしてください（指摘事項 4）。
  - **低-3（質問）**: 書き出しの全件の取得が一度成功した後、再取得（`refetch`）だけが失敗した場合の扱いの確認です。TanStack Query では `data` が残ったまま `error` が入るため、手元に id があっても失敗の表示が出て出力ボタンが押せなくなります。安全側の挙動ですが、意図したものかを確認したいです（指示書 §4.2）。
  - **低-4**: ページを送るたびに `data` が undefined になり、その間ページ送り部品が消えてモーダルの高さが跳ねます。`keepPreviousPage` を使わない理由は報告 §4.1 に書かれており、受け入れられます。見た目の改善は将来の検討で構いません。

## 良かった点
- `ComboListPagination` の口を変えずに置けることを Plan の段で確かめ（撤退条件 §9.3-1 に当たらないこと）、そのとおりに実装しています。
- `keepPreviousPage` を使わなかった理由（キャラ切り替えの直後に別キャラのコンボを足せてしまう）を、コードと報告の両方に残しています。
- `allFetch` を任意の prop にしたことで、既存の呼び手とテストを壊していません。
- 取得中の判定を `isPending` ではなく `isFetching && !data` にした理由も書かれています。
- Vitest に「取得中」の場面（E-953）を両方の部品で置いています。破壊確認は失敗件数まで具体的です。
- E2E は他の spec が使っていないキャラ（`elena`）を grep で確かめて選んでいます（E-232）。2 ページを合わせると作った 101 件と一致する（境で重ならず抜けない）ことを主張しています。撮影は環境変数で明示したときだけ行います（E-967）。
- ③で撤退条件 §9.3-2 に当たったとき、実装に入らず Plan の段で止めて開発者に判断を仰いでいます。その経緯を報告 §1.1・§8 に記録しています。
- 再試行の約 7.6 秒の待ちを実測で報告しています。

## 制約事項
- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 開発者自身の手動確認（§7.1-4）は Playwright による代行です。開発者の目での確認は受理の手番に残っています。
- 不明: 設計伝達レポート（§1 の as-built、§4 の停止時記録の原稿、§6 の CHANGE の原稿）と progress-log の索引行は、まだ作られていないため判断できません。
- レビュー側で回したもの（HEAD `a07d901`。前後で作業ツリーに変化が無いことを `git status --porcelain` で確認）:
  - `bash scripts/check-artifact-integrity.sh` EXIT=0
  - `bash scripts/check-import-order.sh` EXIT=0
  - `bash scripts/check-browser-storage-keys.sh` EXIT=0
  - `bash scripts/check-ui-japanese-literals.sh` EXIT=0
  - `bash scripts/check-code-doc-refs.sh` EXIT=0
  - `bash scripts/check-enum-sync.sh` EXIT=0
  - `bash scripts/check-doc-refs.sh` EXIT=0
  - `bash scripts/check-md-emphasis.sh` EXIT=0
  - `bash scripts/check-stop-discipline.sh` EXIT=0
  - `bash scripts/check-go-test-count1.sh` EXIT=0
  - `bash scripts/check-public-snapshot.sh` EXIT=0
  - `bash scripts/check-third-party-attribution.sh` EXIT=0
  - `bash scripts/check-migration-license.sh` EXIT=0
  - `bash scripts/check-actions-sha-pin.sh` EXIT=0
  - `bash scripts/check-completion-report-md-emphasis.sh` EXIT=0
  - `bash scripts/check-progress-log-index.sh` EXIT=1（progress-log への追記が未了のため。Phase D の予定どおり）
  - `pnpm exec vitest run`（`AddComboToCompareModal.test.tsx`・`ExportDialog.test.tsx`・`ComboListPagination.test.tsx`）EXIT=0 / Test Files 3 passed / Tests 56 passed
  - Go 全数、Vitest 全数、E2E 全数はレビュー側では回していません（完了報告 §5.5 の出力に依拠）。

---

## 取り込み結果（自動トリアージ）

製造が Phase C で判定した（2026-11-18）。取り込みのコミットは `022f41d`。**「高」の不採用は 0 件。** 不採用は「低」の 2 件で、どちらも理由を書いた。

| 指摘 | 採否 | 理由 ・どう直したか |
|---|---|---|
| 高-1 共有部品のコメントの範囲が失効 | **採用** | `pagination.ts` の冒頭の godoc を「使い手 3 面」「持ち場は面ごとに違う」へ直した。一覧 ・マイコンボは URL、モーダルは `useState`。URL 用の関数（`PAGE_QUERY_KEY` ・`parsePage` 等）は 2 面のためにあると明記した。`ComboListPagination.tsx` の godoc も 3 面へ直し、「URL の結び付けをここへ足さないこと」を書いた |
| 中-1 立ち上がりエッジのコメントの位置 | **採用** | `useEffect` の直上へ戻した |
| 中-2 段 (ii) の常設の検査の全数 | **採用** | 最終の HEAD で `rules-machine-checks.md` の表の全数（リリース系 5 本を除く）を回し、完了報告 §5.5 に EXIT= 付きで貼る |
| 中-3 Stop フックの結果 ・停止時記録の原稿 | **採用** | Phase D（progress-log の索引行）と設計伝達レポート §4 の原稿（5 フィールド）の後に、最終の HEAD で `check-progress-log-index.sh` ・`check-stop-discipline.sh` を回して完了報告に貼る |
| 低-1 clamp の effect のコメント | **採用** | 「開いている間に total が減った場面で効く。件数 ・キャラの変更は先に 1 ページ目へ戻すため当たらない」へ直した |
| 低-2 E2E のコメントと主張のずれ | **採用（主張を足した）** | `expect(target).toBe(createdIds[COUNT - 1])` を足した。並びの根拠（default の並び＝始動技 ・位置などが同じなので id 昇順）をコメントに書いた。`make e2e-only P="m59-02 m24-03 m56-04"` EXIT=0 ・8 passed |
| 低-3（質問）再取得だけが失敗したとき | **不採用（今の挙動を意図とする）** | 一度取れた id が手元に残っていても、再取得が失敗したらその id は今の絞り込みと合う保証が無い（よそで足された ・消された）。黙って古い id を書き出すより、理由を出して［もう一度取得］させる安全側を採る。M29-02 の「黙って一部だけ出さない」と同じ向きである。設計伝達レポート §1 に as-built として書く |
| 低-4 ページを送るたびの高さの跳ね | **不採用（将来の検討）** | `keepPreviousPage` を使わない理由（キャラを変えた直後に別キャラのコンボを足せてしまう）が優先する。見た目は将来の検討とする。レビュアーも「受け入れられる」とした |

再レビューは行っていない（往復は初回の 1 回だけ）。取り込みはコメント ・E2E の主張だけで、振る舞いを変えていない。段 (ii) は取り込みの後に Vitest ・E2E の全数を回し直した（完了報告 §5.5）。
