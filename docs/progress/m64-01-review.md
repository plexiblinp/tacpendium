# M64-01 レビュー報告書

> 起動: `subagent_type: tacpendium-reviewer`（fresh subagent。メインの文脈を継承しない）。報告書の本文はレビュアーが返したものを呼び手（製造）が逐語で保存した。作業ツリーの指紋はレビューの前後で一致した（`434aa92a…`）。対象の HEAD は `ed34da5`。

## 総評
実装はチェックリスト §0.2 の最重要ゲート 4 点を、コード上で判定できる範囲ではすべて満たしている——(1) ゴミ箱で 101 件目以降に届き全件数が出る（`limit` ・`offset` を送り `total` を表示）、(2) 一括の操作は開発者の決定 §9.4-2「ページを移ったら捨てる」のとおり今のページに見えている行だけが対象になる、(3) 欄の判定は `unreachableMessage` をそのまま使い本文のある誤りは今のまま、(4) API ・スキーマ ・ブラウザストレージ ・ほかのページ送りの振る舞いを変えていない。placeholder のキャラ持ち越し防止や、範囲の外への寄せ方の 2 分岐など細部の作りも丁寧である。一方で、完了報告に HEAD の時点で事実と違う記述が 2 か所（「差 0」と「撮影は置いた」）あり、開発者の手動確認（§7.1-4）と撮影が未実施で、チェックリスト §6 の重大（完了承認を妨げる）に当たる。完了の承認は手動確認 ・撮影の後、報告の 2 か所を直してからとするのが妥当である。

## 設計準拠性レビュー結果

| 項目 | 評価 | 所見 |
|---|---|---|
| §3.3-1〜5 の結果が報告にある | ◎ | 完了報告 §2。§3.3-2 で「`/trash` は着手前 query を 1 つも持たない」と指示書との食い違いを実査で見つけている（設計伝達レポートへ載せるべき事項） |
| §4.1 ページ送り（部品 ・置き場 ・要求） | ◎ | `TrashPage.tsx:160-170` で表の上に `ComboListPagination`。`useTrashCombos.ts:29` で `limit` ・`offset` を送る。`ComboListPagination` ・`pagination.ts` の口（props ・関数の形）は不変 |
| §9.4-1 ページの持ち場＝URL | ◎ | `useTrashComboPage.ts` が `parsePage` ・`parsePageSize` を使い、1 ページ目 ・既定の件数は書かない。ブラウザストレージのキーは足していない（`check-browser-storage-keys` EXIT=0。台帳 `web/CLAUDE.md` §1 にゴミ箱のキーは無い） |
| 1 ページ目に戻る場面 | ◎ | キャラの変更（`TrashPage.tsx:105`）・件数の変更（`useTrashComboPage.ts:45`）。テストあり |
| 範囲の外のページ | ○ | 指示書は「1 つ前」、開発者の決定（完了報告 §1「追加」）で「残った最後のページ」へ広げた。1 件なら同じ。実装 `TrashPage.tsx:64-76`。ただし低-2 の端の場合あり |
| 並び（削除日時の降順） | ◎ | 不変。godoc の「id DESC が第 2 キー」は `internal/repository/combo/repository.go:765` で確かめた |
| §9.4-2 選択とページ | ◎（決定どおり） | `TrashPage.tsx:81-83` でページ ・件数が変わると選択を空にする。バーへは今のページから作った選択だけが渡るため、見えない行が黙って対象になる経路は無い。ただし中-3 の質問あり |
| §4.2 ・§9.4-3 欄の文面 | ◎ | `useSetupSaveRejection.ts:59-61` が `unreachableMessage(err, t) ?? parsed.fatalMessage`。新しい判定を作っていない。kind が other ・notFound のときだけで、それ以外は着手前と同じく null |
| 常設の golden（§2.3） | ◎ | 差は `create-network-reject`（・`-en`）の欄の 2 行だけ（diff で確かめた。チェックリスト N-2） |
| 変えていないもの（§2.2 ・§7.1-2） | ○ | `internal/` ・`migrations/` ・`docs/design/` ・`followup-backlog.md` ・`go.mod` ・`web/package.json` は差 0。`ComboListPagination.tsx` ・`pagination.ts` は godoc のみ変更（4d1f2aa）——振る舞いの差は 0 だが報告 §3.3 の「差 0」と食い違う（高-2） |
| §4.3 破壊確認 | ○ | 2 つとも出力あり。(2) で本文のある誤り ・404 ・4xx ・版の不一致の 4 件が緑のまま残ることも示している（`E-950`）。戻した後の `git status --short` は「空だった（出力なし）」の文で、逐語の出力ではない |
| §7.1-4 開発者の手動確認 ・撮影 | × | 未実施（完了報告 §6）。`docs/progress/M64-01-shots/` も無い。開発者の手番だが、チェックリスト §6 の重大の判定基準に当たる（高-1） |
| 段 (ii) の全数（rules-work-map §2.2 ・§2.4） | ○ | 下記「段 (ii) の照合」 |
| `E-225`（新規に deletions が無いか） | ◎ | `git diff --stat bbbd107` で新規 4 ファイル（spec ・`useTrashComboPage.ts` ・`useSetupSaveRejection.test.ts` ・`TrashPage.pagination.test.tsx`）は `+` のみ |
| 完了報告に Plan の承認（§9.4）の引用 | ◎ | §1 に 4 問と回答の逐語。§9.4-2 が設計卓の推しと違う旨も開発者の決定として明記 |

段 (ii) の照合（触った面＝画面 ＋ E2E spec ⇒ Go 全数〔debug タグ〕・Vitest 全数 ・E2E 全数 ・常設の検査）:
- Go: `make test-go-debug` EXIT=0 ／ `--- FAIL` 0 件。`tmp/m64/s2-go.txt` の末尾も EXIT=0 を確かめた。
- Vitest: EXIT=0 ／ 337 files ／ 4926 passed。`tmp/m64/s2-web.txt` と一致。
- E2E 全数: EXIT=2 ／ 1 failed ／ 653 passed。`tmp/m64/s2-e2e.txt` と一致。落ちたのは基準値と同じ `m56-05-inline-edit-compact.spec.ts:198` の 1 件で、本サブの外と判断してよい。
- 常設の検査の全数: 完了報告に貼られていない（中-1）。
- Stop フックの結果ファイル `tmp/stop-checks-result.md` は完了報告に貼られていない。中の HEAD は `00f7808` で、対象の HEAD `ed34da5` と合わない。結果は赤（`check-progress-log-index` 1 件）＝Phase D 前のため想定どおり。

## 設計準拠性以外の指摘事項
- コーディング規約は守られている。queryKey は正本 `queryKeys.combos.trashPage` に足し invalidation の表に載せた（`web/CLAUDE.md` §1.5）。import 順 ・ブラウザストレージ ・UI の日本語リテラル ・E2E の見張りの検査は緑。推測で決めたことは「推測:」と明示（完了報告 §3.4）。
- `queryKeys.combos.trash(characterId)` は `trashPage` を足した後、本番コードからの呼び手が 0 になった。前方一致の親として表に残す意図は godoc にあるので、将来「使われていない」と消されないよう意図が書かれていることを確かめた（指摘ではない）。
- E2E はキャラを dee_jay に分け、id の集合で突き合わせ（`E-232`）、id は保存の応答から取り（`E-991`）、afterAll で後片付けしている。撮影は `M64_01_SHOTS` 明示時のみ（`E-967`）。

## 推奨修正（優先度別）
- 高（M64完了前に修正必須）:
  - 高-1【完了報告 §6 ・§6.1（`docs/progress/M64-01-completion-report.md:175-192`）】開発者の手動確認 (a)〜(d) と撮影が無い。チェックリスト §6「破壊確認 ・開発者の手動確認が無い」に当たる。完了の承認は、開発者の確認と `docs/progress/M64-01-shots/` の撮影が揃ってからにする。(b) の完全削除は E2E でも確かめていない（E2E は戻すだけ）。
  - 高-2【完了報告 §3.3（`docs/progress/M64-01-completion-report.md:85`）】「一覧 ・マイコンボ ・比較のモーダルのページ送り（`ComboListPagination` ・`pagination.ts` の差 0）」は HEAD で事実と違う。4d1f2aa が両ファイルの godoc を変えており、同じ報告の §8（`:234`）に「直した」とある。失効した記述が後任へ写される型（高に置く）。「振る舞いの差 0（godoc だけを 4d1f2aa で直した）」へ改める。あわせて §4 の diff stat（`:99-113`、11 files）は HEAD 時点の 14 files で取り直すか、00f7808 の時点と明記したうえで 4d1f2aa の 2 ファイルを書き足す。
  - 高-3【完了報告 §6（`docs/progress/M64-01-completion-report.md:188`）】「撮影は §6.1 に置いた。」は未実施の結果の断定である。§6.1 は `<!-- 撮影は §7 の後に追記する -->` のままで、置き場 `docs/progress/M64-01-shots/` も無い。撮影を置くまでは「撮影は §6.1 に置く（未実施）」とする。
- 中（M65着手と並行可）:
  - 中-1【完了報告 §7（`docs/progress/M64-01-completion-report.md:196-224`）】段 (ii) の「常設の検査」行の結果が無い（rules-work-map §2.2 ・§2.4）。`tmp/m64/chk-*.txt` は 23 本あり違反なしで、手元で HEAD に対して回した 8 本も EXIT=0 だったが、報告に無いため確かめていない扱いになる。1 本目を `check-artifact-integrity.sh` としてコマンドごとの `EXIT=` と結果行を貼る（`check-progress-log-index.sh` 等は Phase D の後にもう一度回す）。
  - 中-2【完了報告 §7】段 (ii) は 00f7808 で回した。HEAD までの差は godoc ・コメントだけで、その後 `pnpm lint` EXIT=0 を回し直している。差がコメントだけであることは diff で確かめたので結果の取り直しは不要だが、「対象の SHA ＝ 00f7808、HEAD までの差はコメントだけ（diff --stat を添える）」と明記する。Stop フックの結果（HEAD 00f7808 ・赤 1 件＝progress-log-index）にも触れる。
  - 中-3（質問）【`web/src/pages/TrashPage.tsx:81-83`】チェックリスト §0.2 (2) は「選択が黙って外れることが無い」を求める。開発者の決定「ページを移ったら捨てる」は、外したことを利用者に知らせない形で実装されている。決定の範囲内と判断するが、設計卓が CHANGE（`DES-005` §5.15）を起票するとき「捨てる旨の表示は持たない」を明文化するか確認したい（根拠＝チェックリスト §0.2 (2)・指示書 §9.4-2 ・完了報告 §1）。
- 低（将来対応）:
  - 低-1【`web/src/lib/query-keys.ts:42`】godoc「combos.all() は list / recent / trash の全部に前方一致で届く」の「trash」は、今は登録される query ではなく前方一致の親（登録されるのは `trashPage`）。誤りではないが「trash（登録されるのは trashPage）」とすると誤読しない。
  - 低-2【`web/src/pages/TrashPage.tsx:64-76`】`changedAtRef` は、操作の後の取り直しが失敗すると null に戻らない。その後に手で範囲の外の URL を開くと 1 ページ目ではなく最後のページへ寄る。実害は小さくテストも無い（持ち越し可）。
  - 低-3【`web/e2e/m64-01-trash-pagination.spec.ts:17-18` ・`:82`】コメントの「先に消した側から探す」に対し、コードは 2 ページ目に出た自分の行の先頭（`onPage2[0]`）を取る。動作は正しいが言い回しとの対応が弱い。「2 ページ目に出た自分の行のうち先頭」とすると正確。
  - 低-4【完了報告 §5.3（`:171`）】戻した後の `git status --short` は文の説明ではなく、逐語の出力（空なら空のコードブロック ＋ EXIT）で貼る（`E-125`）。

## 良かった点
- 指示書と実態の食い違い（`/trash` に query が無い）を Plan の段で実査して見つけ、撤退条件 1 に当たる構造（バーが今のページから選択を作る）を開発者へ選択肢として示した。
- `placeholderData` を「同じキャラのときだけ」前のページで保つ判定（`useTrashCombos.ts:25-26`）は、別キャラの行を選んで消せる 1 拍を構造的に塞いでいる。理由も godoc にある。
- 範囲の外への寄せ方を「操作の後」と「それ以外」に分け、placeholder の間は判定しない。どちらもテストで押さえている。
- 「取得中」の場面（`E-953`）、破壊確認での本文のある誤りの緑の残存（`E-950`）、golden の差が欄の 2 行だけであることの提示が揃っている。
- E2E の並行実行を踏まえ、キャラを分けて id の集合で判定している。
- 着手前に基準値を取り比較している（`E-934`）。E2E の落ちた 1 件が本サブの外であることを件数（651 ＋ 2 ＝ 653）で示している。

## 制約事項
- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 不明: 段 (ii) の E2E 全数 ・Vitest 全数は自分では回していない（製造の `tmp/m64/s2-*.txt` の末尾と照合したのみ）。
- 自分で回したもの（すべて HEAD `ed34da5`。作業ツリーはレビュー前後とも `git status --porcelain` 空）:
  - `bash scripts/check-artifact-integrity.sh` → EXIT=0
  - `bash scripts/check-import-order.sh` → EXIT=0
  - `bash scripts/check-browser-storage-keys.sh` → EXIT=0
  - `bash scripts/check-ui-japanese-literals.sh` → EXIT=0
  - `bash scripts/check-code-doc-refs.sh` → EXIT=0
  - `bash scripts/check-e2e-watch.sh` → EXIT=0
  - `bash scripts/check-enum-sync.sh` → EXIT=0
  - `bash scripts/check-md-emphasis.sh` → EXIT=0
  - `cd web && pnpm exec vitest run src/pages/TrashPage.pagination.test.tsx src/features/setup/hooks/useSetupSaveRejection.test.ts src/features/combo/hooks/useTrashCombos.test.ts src/lib/query-keys.invalidation.test.ts` → EXIT=0（Test Files 4 passed ／ Tests 53 passed）

---

## 取り込み結果（自動トリアージ）

> 製造（`/ipf` Phase C）が追記した。採否の判断は自動である。「高」の不採用は 0 件なので、開発者への確認は要らなかった。

| ID | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 | **採用**（一部は開発者の手番） | 撮影 4 枚を `docs/progress/M64-01-shots/` に置き（`M64_01_SHOTS=1` の E2E で撮った）、E2E に 2 ページ目での完全削除を足した（`554ebcc`）。**開発者の手動確認 (a)〜(d) は製造には代われない**ので、完了報告 §6 に未実施と明記した。完了の承認は開発者の確認の後になる |
| 高-2 | **採用** | 完了報告 §3.3 を「振る舞いの差 0、godoc だけ `4d1f2aa`」に改め、§4 の diff stat を取り込み後（`554ebcc`）の 17 files で取り直した |
| 高-3 | **採用** | 撮影を置いたうえで、§6 ・§6.1 を実在するファイルの表にした |
| 中-1 | **採用** | 常設の検査の全数を完了報告 §9.2 に貼る（Phase D の後に回し直したもの） |
| 中-2 | **採用** | 完了報告 §7 に、段 (ii) の SHA（`00f7808`）と HEAD までの差（godoc だけ）、Stop フックの結果を書いた。取り込みでソースを変えたので、段 (ii) を取り込みの後に回し直した（§9.1） |
| 中-3 | **採用**（引き継ぎ） | 製造が決めることではない。設計伝達レポート §4 に、CHANGE（`DES-005` §5.15）で「捨てる旨の表示は持たない」を明文化するかの問いとして引き継いだ |
| 低-1 | **採用** | `query-keys.ts` の godoc を「trash(登録されるのは trashPage)」にした |
| 低-2 | **採用** | 取り直しが失敗したら印を捨てる（`TrashPage.tsx` の `useEffect`）。テストを 1 件足し、直しを外すと赤になることを確かめた |
| 低-3 | **採用** | spec のコメントを「2 ページ目に出た自分の行のうち、先頭と 2 番目を使う」へ直した（完全削除を足したので 2 番目も使う） |
| 低-4 | **採用** | 完了報告 §5.3 の `git status --short` を、逐語の出力の形にした |

- 集計: 全 10 件。採用 10 ／ 不採用 0（「高」の不採用 0）。再レビューの往復 0 回（上限 2）。
