# M69-01 レビュー報告書

> レビュアー: `tacpendium-reviewer`（fresh subagent・読み取り専用）。報告書の本文は同エージェントが最後のメッセージで返した全文であり、保存は呼び手（製造）が行った。作業ツリーの指紋は起動の前後で一致（`34a7073dc5f6e69c5544237216f1a2af4ece739b4ea9111d731c8b2b6714529d`・HEAD `f34eef9`）。

## 総評
変更は指示書のとおり 4 点に絞られています。「複製」の語の統一、セットプレイの編集で取り直しが失敗しても前のデータで描き続ける直し、en の見出しを短くして一覧の幅に収める直し、プレイヤー比較の記録が 0 件なら確認の 1 行を出さない直し、の 4 点です。範囲外の変更はありません（`internal/`・`migrations/`・`docs/design/`・`followup-backlog.md`・`go.mod`・`web/package.json` の差分は 0）。

取り直しの失敗の直しは、コンボの編集の `ComboEditorLoader.tsx` と同じ形をそのまま写しています。破壊確認は (3) の空振りに自分で気づいて回し直しており、確かめ方が丁寧です。

ただし、本サブで改めた既定名の記述が godoc に旧のまま 1 か所残っています（高）。また段 (ii) の常設の検査は、1 本ずつの `EXIT=` が貼られていません（中）。

## 設計準拠性レビュー結果

- **◎ §4.1 「複製」の語。** ja ロケールに残る「コピー」は、`intake.*`（プロンプトをコピー・クリップボード）と `recipeCopy.*`（文字コピー）の「写す」意味だけでした（自分で grep して確かめた）。題名は「複製元」、案内文は「『複製』から」になっています。en は Clone、zh は 创建副本 ／ 建立副本、ko は 복제 で、M68-01 の語に揃っています。`data-testid`・`?copyFrom=`・識別子は変えていません。golden の差分は、語を正規化すると全行が対になって消えることを自分で確かめました（語の差と fixture の名前の差だけ）。
- **◎ §4.2 取り直しの失敗。** 条件は `refetchFailed = mode === "edit" && setupQ.isError && setupQ.data !== undefined` で、初回の失敗は今の「読み込みエラー」のままです。知らせの場所は出さないときも `null` で取ってあり、フォームはアンマウントされません。Vitest はフォームが同じ要素のまま残ること（`toBe(input)`）まで見ています。送る版（`CHANGE-324`）と入力の投入（`useSetupEditorForm`）には触れていません。文は §9.4-1 の決定どおり `comboEditor.refetchError` です。
- **○ §4.3 en の一覧の幅。** en の値 2 つだけを変え、ja・zh・ko の値と表の部品は不変です。E2E は新規 1 本で、1280 と 1440 の 2 ケースがあり、目印 `@e2e-watch: combo-table-width` も付いています。1440 でもはみ出していたことを着手時に実測で見つけて報告した点は良いです。ただし en の他の面との語の揺れが残ります（低-1）。
- **◎ §4.4 プレイヤー比較の 1 行。** `shown.playerCompareSessions > 0 &&` で出し分けています。テストは 0 件と 1 件（境界）の両方を見ています。件数の口と削除の振る舞いは不変です。
- **◎ §4.5 破壊確認。** (1)〜(3) の出力と、戻した後の `git status --short` があります。(3) は 1 度目の赤が見出しの文字の検査で落ちていたことに気づき、はみ出しの検査だけで回し直しています（123px ・34px で赤）。
- **◎ §9.1 推測で進めてはいけない事項。** API・スキーマ・依存・ja の一覧の見た目・「写す」意味の「コピー」は、どれも変わっていません。
- **◎ Plan の承認の引用（§7.5）。** 完了報告 §1 に「推し案で承認」が逐語で引かれています。
- **△ 段 (ii) の全数（rules-work-map §2.4）。**
  - Go（`GO_EXIT=0`・FAIL 0）、Vitest（`WEB_EXIT=0`・5009 passed）、E2E 全数（`E2E_EXIT=0`・677 passed＝基準値 674 ＋ 新規 3）は、`EXIT=` と件数が揃っています。
  - 常設の検査は「23 本すべて `EXIT=0`」とまとめて書いてあるだけです。どの 23 本を回し、1 本ずつ何が返ったかがありません。§2.4 の「『緑』とだけ書いて出力が無いもの」に当たるため、確かめていないものとして扱います（中-1）。
  - 基準値は編集の前に取ったと書かれています（§7.1）。
- **△ ドキュメント（§7.4）。** `progress-log.md` の索引行と設計伝達レポートは、まだ差分にありません。Phase D の手番と書かれているので、それ自体は流れどおりです。ただし今の時点で `check-progress-log-index.sh` は `EXIT=1`（違反 1 件）です（中-2）。
- **× 開発者の手動確認（§7.1-4）。** 未実施です（開発者の手番と明記）。撮影の置き場 `docs/progress/M69-01-shots/` もまだありません。DoD としては未完了です（中-3）。
- **Stop フックの結果。** `tmp/stop-checks-result.md` は完了報告に貼られていません。手元のファイルの HEAD は着手基点の `271683e` で、レビュー対象の HEAD `f34eef9` とは合いません。報告の根拠には使えないため、照合の対象外としました。

## 設計準拠性以外の指摘事項

- **失効した godoc**（高-1）: `web/src/features/preset/components/PresetCopyDialog.tsx` の 18 行目が旧のままです。
  ```
   * 「<ベース名> のコピー」とする(指示書 §9.2-4 の推測で進めてよい事項)。
  ```
  本サブで既定名は「{{name}} の複製」に変わりました。2 行下の en の注記（20 行目）は「Clone of」へ直してあるのに、ja のこの行だけが残っています。16 行目の「defaultCopyName はコピー時の既定名」も、画面の語としては「複製時」です（関数の識別子は変えないとしても、説明文は揃えるべきです）。
- **翻訳キーを別の名前空間から借りている**（低-2）: セットプレイの編集が `comboEditor.refetchError` を引いています。§9.4-1 の「同じ文」の決定どおりですが、コンボの編集の側で文を直すと、セットプレイ側も黙って変わります。今のところ注記（「文はコンボの編集と同じ」）で足ります。
- **規約の面**: `console.log` の追加、`any` の使用、`eslint-disable` の追加はありません。import 順・ブラウザストレージ・enum の同期・画面の日本語リテラル・e2e-watch は、自分で回した検査がすべて `EXIT=0` でした。localStorage のキー `combo-list-columns-v1` は台帳の #1 にあります。
- **E2E の後片付けの順**（低-3）: `m69-01-list-width-en.spec.ts` は、`finally` で「使用中」のタグを消します。そのあとの `afterEach` でコンボを消すので、タグはコンボに付いたまま削除を試みることになります。失敗は `catch` で握りつぶしているため、残骸が出ても気づけません。`m56-05` と同じ手順を写したのであれば、既存と同型です。
- **「コピー元」が識別子の説明として残っている**（指摘ではない）: `useSetupEditorTarget.ts`・`useSetupEditorForm.ts`・`SetupEditorHeader.tsx` 62 行目などのコメントです。どれも `copySourceQ`・`copyFrom` という内部の概念を説明しており、画面の語の記述ではないため、失効には数えません。

## 推奨修正（優先度別）

- **高（M69 完了前に修正必須）:**
  - **高-1** `web/src/features/preset/components/PresetCopyDialog.tsx` の 16・18 行目の godoc を、今の既定名（「<ベース名> の複製」。§9.2-4 の経緯と M69-01・D-1436 で改めたことを併記）へ直す。テスト・lint・型検査が緑のまま残る型の失効なので、高に置きます。
- **中（M70 着手と並行可。ただし本サブの Phase C・D の中で片付く）:**
  - **中-1** 段 (ii) の常設の検査を、1 本ずつ `<名前> EXIT=<値>` の形で完了報告に貼る。取り込みと報告を書いた後の回し直しの結果で差し替える（rules-work-map §2.2 の「完了報告を入力に取る検査は書き終えた後に再実行」）。
  - **中-2** Phase D で `progress-log.md` に索引行を足し、`check-progress-log-index.sh` が `EXIT=0` になることを貼る。設計伝達レポートは §1（語の全数の表・取り直しの失敗の as-built・en の詰め方・1 行の条件）と §6（CHANGE の原稿）を、指示書 §7.4 のとおりに揃える。
  - **中-3** 開発者の手動確認 (a)〜(d) と撮影を、§6 と `docs/progress/M69-01-shots/` に入れる。それまでは §7.1-4 は未完了です。
- **低（将来対応）:**
  - **低-1** en の同じ概念の語が面ごとに揺れている。一覧の見出し・列の選択・カードは「Position」「Stance」です。一方 `en.json` 259・266・344・345 行目（絞り込みの欄・詳細の状況など）は「Starting position」「Opponent stance」、588・605 行目は「Opponent state」のままです。幅のために表の見出しだけを短くするのは §9.4-2 の決定どおりですが、絞り込みの欄と見出しが別の語に見えます。設計伝達レポートで設計卓へ申し送る候補です。
  - **低-2** `comboEditor.refetchError` を共有キーへ移すか、`setup.editor.refetchError` を持つかを、次にこの文を触るときに決める。
  - **低-3** 幅の spec の後片付けを、コンボ → タグの順にする。
  - **質問** 完了報告 §8 は、`docs/usermanual/tacpendium-readme.html` に「複製」の意味の「コピー」が残る行を、着手時の grep で 9 行と書いています。今の `grep -c "コピー"` は 18 行です（「写す」意味を含む数え方かもしれません）。不明: 申し送りの 9 行がどの条件で数えた行かは判断できません。設計伝達レポートに数え方を書くとよいです。

## 良かった点

- 着手前の確認（§3.3）で、使い捨ての計測から 5 言語 × 3 幅の表を作っています。1440 でもはみ出していたことと、同じキーをカード・列の選択も使っていることを見つけ、Plan に出しています。
- 破壊確認 (3) で、1 度目の赤が別の検査（見出しの文字）で落ちていたことを自分で見抜き、検査を外して回し直しています。破壊確認が空振りしていないことを示す手本になる記録です。
- `git restore` が使えない中で、元のファイルを scratchpad へ写して戻し、戻したことを `grep -c` で確かめています。
- `retired-words` に「コピー元」の行を足したことで fixture の名前に当たったとき、検査を弱めずに fixture のほうを直しています。golden の差を語ごとの行数で数えて貼っています。
- zh-Hant の旧「複製」が、中国語では「写す」の語として文字コピーと重なっていたことに気づき、建立副本 へ揃えた判断と理由が書かれています。
- 失効していた M68-01 の注記（`ComboTableRow.tsx`・`ComboDetailPage.tsx`）や、en の注記などを自分から直しています（取りこぼしは高-1 の 1 か所だけ）。
- Vitest が、フォームが同じ要素のまま残ること（アンマウントされない）まで見ており、E2E で実物の画面でも確かめています。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- E2E は回していません（指示どおり）。E2E 全数（677 passed）と破壊確認の E2E は、完了報告の記載だけで判断しています。
- 自分で回したもの（作業ツリーは前後とも `git status --porcelain` が空、HEAD `f34eef9` のまま）:
  - `git diff --stat 271683e`: 26 ファイル。新規の spec 2 本は追加の行だけで、deletions は 0（E-225 は問題なし）。
  - `cd web && pnpm exec vitest run src/pages/SetupEditorPage.test.tsx src/pages/SetupEditorPage.golden.test.tsx src/features/user/UserDeleteList.test.tsx src/locales/ src/features/preset src/pages/PresetEditPage.test.tsx src/features/combo/components/ComboTable.test.tsx` → `EXIT=0`・Test Files 19 passed・Tests 262 passed
  - `bash scripts/check-artifact-integrity.sh` → `EXIT=0`
  - `bash scripts/check-import-order.sh` → `EXIT=0`
  - `bash scripts/check-ui-japanese-literals.sh` → `EXIT=0`
  - `bash scripts/check-e2e-watch.sh` → `EXIT=0`
  - `bash scripts/check-browser-storage-keys.sh` → `EXIT=0`
  - `bash scripts/check-enum-sync.sh` → `EXIT=0`
  - `bash scripts/check-md-emphasis.sh docs/progress/M69-01-completion-report.md` → `EXIT=0`
  - `bash scripts/check-progress-log-index.sh` → `EXIT=1`（違反 1 件＝M69-01 の索引行が未追記。Phase D の手番）

対象ファイル（絶対パス）:
- /home/user/combomgr/web/src/features/preset/components/PresetCopyDialog.tsx（高-1）
- /home/user/combomgr/web/src/pages/SetupEditorPage.tsx
- /home/user/combomgr/web/src/features/user/UserDeleteConfirmDialog.tsx
- /home/user/combomgr/web/src/locales/en.json（低-1）
- /home/user/combomgr/web/e2e/m69-01-list-width-en.spec.ts（低-3）
- /home/user/combomgr/docs/progress/M69-01-completion-report.md（中-1〜3）

---

## 取り込み結果（自動トリアージ）

> 製造（呼び手）が追記。採否は `implement_plan_full` Phase C の自動トリアージ。「高」の不採用は 0 件（エスカレーション不要）。

| 指摘 | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 `PresetCopyDialog.tsx` の godoc が旧の既定名のまま | **採用** | 16 ・18 行目を「複製時の既定名」「<ベース名> の複製」へ。初めの経緯（M20-04 §9.2-4）と M69-01 ・D-1436 で改めたことを併記。同じ godoc の「2 つ目のコピー」「コピー 2」も「複製」へ揃えた（`0adbb20`） |
| 中-1 常設の検査を 1 本ずつ `EXIT=` で貼る | **採用** | 完了報告 §9.2 に、報告類を書き終えた後に回し直した 23 本を 1 本ずつ貼る |
| 中-2 progress-log の索引行 ・設計伝達レポート | **採用** | Phase D で追記し、`check-progress-log-index.sh` の `EXIT=0` を貼る。設計伝達レポート `docs/handover/design-reports/20261219-m69-01-design-exceptions.md`（§1 に語の全数 ・取り直しの失敗の as-built ・en の詰め方 ・1 行の条件、§6 に CHANGE の原稿） |
| 中-3 手動確認と撮影 | **一部採用** | 撮影は採用＝`docs/progress/M69-01-shots/` に 6 枚（完了報告 §6.1）。手動確認 (a)〜(d) は開発者の手番であり、製造は代われない（未実施のまま完了報告 §6 と設計伝達レポート §4-4 に明記） |
| 低-1 en の同じ概念の語が面ごとに揺れる | **不採用** | §9.4-2 の決定は「表の見出しを短くする」に閉じている。絞り込み ・詳細の語を揃えるのは決定の外であり、ユーザー体験に関わる（ハード列）。設計伝達レポート §4-1 へ新規登録の候補（`en-position-stance-wording-split`）として申し送った |
| 低-2 `comboEditor.refetchError` を別の名前空間から借りている | **不採用** | §9.4-1 の決定（コンボの編集と同じ文）どおり。今は注記で足りる。キーの持ち方は次にこの文を触るときに決める（設計伝達レポート §4-3 に記録） |
| 低-3 幅の spec の後片付けの順 | **採用** | `finally` の中でタグより先にコンボを消す形へ（`0adbb20`）。取り込み後の段 (ii) の E2E 全数で緑 |
| 質問 マニュアルの「9 行」の数え方 | 回答 ・訂正 | **「9 行」は誤り**だった（`grep -n … \| head` の先頭 10 行から「写す」意味の 1 行を除いた数＝`head` で切った出力を数えた）。実数は `grep -c "コピー"` 18 行・うち複製の意味 14 行。完了報告 §8 を訂正し、設計伝達レポート §4-2 ・§7 に書いた |
