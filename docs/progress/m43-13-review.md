# M43-13 レビュー報告書

対象: ブランチ `claude/charming-ramanujan-ysq8i7`、`a707202..HEAD`（`aa2d56d` / `fca80f8` / `ae2ce81`）。完了報告は未作成のため、コードとテストだけを見た（段 (ii) の記録の有無は指摘の対象外）。テストは実行していない（製造が全数を回しているため。指示どおり）。

## 総評

固定の手を 3 層で守っている。`useStepListEditing` の各操作の門、`StepRow` / `SortableStepList` の UI の門、`ComboEditor.setSteps` の最終防壁（`respectsLockedLead`）である。レシピを変える経路（追加 4 経路・削除・末尾の削除・↑↓・ドラッグ・技変更・補足・キャラ変更）は、どれでも先頭の技が破れないことを確かめた。§9.4-3 についても、表記の文字列からの入力・元に戻す・全消去が実 UI に無いことを `grep` で確かめた（`recipe-clear-steps` はテストのモックにしか無い）。保存する始動技は `anchoredStarterMoveId` で固定の手の始動技になり、重複検査・`hasKeyChanges`・M43-12 のヒット種別の追従も同じ値を見る。

一方で次の 3 点が残る。

- 事前入力のせいで、何も触らずに離れようとしても未保存の確認が出る（高-5）。
- 開発者の追加の決定のうち「編集で保存済みの始動技を保つ」を固定するテストが、実は空振りしている（高-6）。
- 始動技を「レシピの先頭」と書いた記述が 4 か所で失効したまま残っている（高-1〜4）。

## 設計準拠性レビュー結果

| 項目 | 評価 | 所見 |
|---|---|---|
| §4.1 固定の手の表（ground / dash / jump、§9.4-2 (a)） | ◎ | `lockedLead.ts:69-77` は `neutral_jumping_` 接頭辞で `jump_neutral`、それ以外で `jump_forward` を選ぶ。seed の jump レーン候補 code（`jumping_heavy_*`・`*_holding`・`neutral_jumping_heavy_*`）と突き合わせて齟齬なし。`jump_neutral` 等の行は 000004 に 31 キャラ分、000015（アーデン）に 1 キャラ分あり、計 32 キャラ分で一致する |
| §4.2 ロック（消せない・入れ替えられない・前に足せない・ドラッグ） | ◎ | フック `useStepListEditing.ts:72-103` は add / move / remove / removeLast / toggleReplace のすべてに門がある。UI では `StepRow.tsx` の `disabled: locked`、↑ の `moveUpBlocked`、`SortableStepList.tsx:133` が止める。最後に `ComboEditor.tsx:285-288` の最終防壁がある。補足の保存（`RecipeBuilder.tsx:194-197`）は技 id を変えないので防壁を通る |
| §9.4-1 (a) 修飾は付け外しできる | ◎ | `respectsLockedLead` は `moveId` だけを見る。補足ボタンは固定の行にも出る |
| §9.4-3 該当なし | ◎ | 実査で確認した（総評を参照） |
| §1.2-3 保存する始動技 | ○ | 新規の POST・重複検査・ヒット種別の追従は、固定の手の始動技で揃っている。ただし dash レーンでドライブインパクトを始動技にしたときの追従がテストで固定されていない（中-2） |
| 追加の決定（編集で保存済みの始動技を保つ） | △ | 実装（`ComboEditor.tsx:424-440`）は決定どおり。しかし対応するテストが空振りしている（高-6） |
| 追加の決定（VAL-C03 を保存結果から落とす） | ○ | `dropAnchoredStarterWarning` は VAL-C03 だけを落とし、他の警告は残す。単体テストは対照つき。E2E では、落とした結果として確定反撃サーチへ戻ることを確かめていない（中-3）。保存がエラーになった経路では VAL-C03 が表示に残る（低-2） |
| §1.2-4 ツリーの同じ始動技・同じレーンの下に出る | ○ | E2E で API と画面の両方を確かめている。ただし照合は `starter_move_id` だけであり、レーンを区別しない（中-4） |
| state に固定の手が無い導線（手動確認レーン・通常の新規・編集・コピー） | ○ | 手動確認レーン・不正な形の state・state 無しの 3 つは対照テストで固定されている。PunishTree の手動確認レーンが固定の手を渡さないこともテストで固定されている。コピーの扱いは低-1 |
| §1.2-5 鍵の印・説明 | ◎ | 鍵の印・`lockedTitle`・`lockedAria`・説明の一文があり、ja と en の両方に入っている |
| 未保存の確認（離脱ガード）への影響 | × | 高-5 |

## 設計準拠性以外の指摘事項

- 規約（import 順・定数化・godoc）: 大きな問題は無い。`MOVE_CODE_JUMP_NEUTRAL`（FE）と `MoveCodeJumpNeutral`（Go）は 1:1 で、Go 側に godoc もある。`VAL_C03_STARTER_MATCHES_STEP1` も定数にした（リテラルの散在なし）。`NEUTRAL_JUMP_ATTACK_CODE_PREFIX` はモジュール内の定数として置かれている。
- `git diff --stat a707202`（E-225）: 新規の 3 ファイル（`lockedLead.ts`・`lockedLead.test.ts`・e2e spec）は insertions だけで、deletions は付いていない。
- 機能に影響しない体裁: `StepRow.tsx` の三項演算子と `{!locked && (...)}` の中の JSX が、字下げし直されていない（低-4）。
- セキュリティ: 遷移の state を `parsePunishLockedLead` が型・値域で検査している。さらに `isPunishSearchContext` と `resolveLockedLead`（一覧に無ければ null）の二重の門がある。問題なし。

## 推奨修正（優先度別）

- 高（M43完了前に修正必須）:
  - 高-1 失効した記述: `web/src/features/combo/components/ComboEditor.tsx:442-443`。C-12 のコメントが「手動 basic.starterMoveId は参照せず、常に autoStarterMoveId(レシピ先頭)を送る」のまま残っている。直後に M43-13 の但し書きを足しただけで、本文は「レシピ先頭」と言い切っている。
    - 失敗シナリオ: 後任がこの 2 行を始動技の規則として写し、別の画面（コピー・取込など）で「先頭の技＝始動技」を実装し直す。そうすると dash / jump のコンボがツリーから消える。
    - 推奨: 「レシピ先頭」の括弧を消し、本文を `anchoredStarterMoveId` の規則に書き換える。
  - 高-2 失効した記述: `ComboEditor.tsx:459-460`（M43-12 のブロック）。「ヒット種別をレシピの始動技(先頭の技)から決める」とあるが、M43-13 からは dash / jump で先頭の技は移動であり、始動技ではない。コードは `autoStarterMoveId`（2 手目）を見ている。
    - 失敗シナリオ: コメントを信じた改修者が `steps[0]` で category を引くように直す。そうすると [前ステップ, ドライブインパクト] がインパクトでない値で保存・採用される。
  - 高-3 失効した記述: `web/src/features/punish/components/PunishTree.tsx:134`。「エディタはレシピの始動技(先頭の技)がドライブインパクトかで」とあり、高-2 と同じ型の失効である。同じ関数の中に M43-13 のコメントを足しているのに、ここは直していない。
  - 高-4 失効した記述: `web/src/features/combo/utils.ts:404-405`。`extractKeyFields` の C-12 コメントに「現レシピ先頭を基準にキー比較する(current 側も effectiveStarterMoveId=auto を使うため整合)」とある。しかし今は唯一の呼び出し元（`ComboEditor.tsx:424-435`）が `starterMoveId` を `anchoredStarterMoveId` で上書きしており、この関数が返す始動技は使われていない。コメントが言う整合は、呼び出し側の上書きがあって初めて成り立つ。
    - 失敗シナリオ: 別の画面が `extractKeyFields` をそのまま使って `hasKeyChanges` を判定する。[移動, 始動技] のコンボは何も変えていないのに PUT（識別キーの変更）になる。ComboEditor.tsx:422-423 のコメントが自ら書いている現象である。
    - 推奨: 規則を `extractKeyFields` の側へ寄せる（moves と anchor を引数で受け取る）。少なくとも、このコメントに「呼び出し側が anchored の始動技で上書きする」と書く。
  - 高-5 欠陥: 何も触らずに離れようとしても未保存の確認が出る。
    - 原因: `ComboEditor.tsx:387-395` の `dirtyBaseline` は初回描画時の `steps=[]` で決まる。そのあと `:290-295` の事前入力の effect が `setStepsState(lockedLead.steps)` を入れるので、`currentDirtyKey !== dirtyBaseline` になる。
    - 失敗シナリオ: ツリーで「このコンボを新規登録する」を押す。エディタが開き、先頭が固定されて表示される。何も触らずに「キャンセル」かブラウザの戻るを押す。「保存していない変更があります」が出る。M43-13 より前は出なかった。M43-12 は同じ導線で「離脱の確認も誤って出ない」ことを守る設計にしている（`ComboEditor.tsx:463-464` のコメント）ので、それに反する。
    - 推奨: 事前入力と同時に `setDirtyBaseline` を事前入力後のキーへ更新する。「開いて何もせずキャンセルすると確認が出ない」ことをテストで固定する。
  - 高-6 テストの空振り: `web/src/features/combo/components/ComboEditor.test.tsx:2470-2503`「★編集: [移動, 保存済みの始動技, …] の形を保つ間は保存済みの始動技を送る」。このテストは PATCH が呼ばれることだけを確かめている。しかし着手前のコードでも、`initialKey.starterMoveId`（`extractKeyFields`＝10）と現在値（`autoStarterMoveId`＝10）は等しく、PATCH になる。つまり変更を戻しても緑のままである。PATCH の payload は始動技を運ばないので、「送る」ことも主張できていない。
    - 失敗シナリオ: `starterAnchorMoveId` の `mode === "edit"` 分岐（`ComboEditor.tsx:439-440`）を誰かが消す。開発者が塞いだ穴（編集で保存すると始動技が `dash_forward` に戻り、ツリーから消える）が再び開くが、テストは緑のままである。
    - 推奨: 編集で識別キー（例: `hitType` や後ろの手）を変えて PUT に進ませる。その PUT の payload の `starterMoveId` が 20 であることを確かめる。対照として、2 手目を別の技へ技変更したら先頭の技に戻ることも確かめる。

- 中（M44着手と並行可）:
  - 中-1 テストの穴: `web/src/features/combo/components/RecipeBuilder.test.tsx:1022`。コメントは「固定の手の直後の行は ↑ を押せない」と言うが、`r2` の ↑ ボタンの `disabled` を確かめていない。`moveUpBlocked`（`RecipeBuilder.tsx:517`）を固定するテストが無い。
    - 失敗シナリオ: `moveUpBlocked` の配線が外れる。↑ は押せるのに、フックの門で黙って何も起きない（押せるボタンが効かない UX）。それでも緑のままである。
  - 中-2 テストの穴: ヒット種別の追従（M43-12）が固定の手の始動技を見ることを固定するテストが無い。`ComboEditor.test.tsx:2355-2381` は非インパクトの始動技だけで、`payload.hitType` は state の値と同じである。
    - 失敗シナリオ: 追従を `steps[0]` で引くように壊す。dash レーンの [前ステップ, ドライブインパクト] が通常の PC 値で保存されるが、テストは緑のままである。
    - 推奨: `category: "drive_impact"` の始動技で dash レーンを開き、`payload.hitType` が `drive_impact_just_parry_punish_counter` になることを確かめる。
  - 中-3 E2E の穴: `web/e2e/m43-13-punish-registration-lock.spec.ts:151-172`。保存の後は `page.goto` でツリーを開き直しており、保存の後に確定反撃サーチへ自動で戻ったかを確かめていない。dash の保存には実サーバの VAL-C03 が付くので、フロントで落とせているかの end-to-end の唯一の観測点になるはずだった。
    - 推奨: 保存の後に `toHaveURL(/\/punish\/search/)` を足す。
  - 中-4 照合がレーンを区別しない（設計卓への申し送り）: `internal/service/punishfinder/service.go:329-333` は `byStarter` で始動技 id だけを見て孫を付ける。同じ始動技が ground と dash の両方のレーンに出る相手技では、[前ステップ, X] のコンボが「その場」レーンの X の下にも出る。逆に [X] のコンボも「前方ステップ」レーンの下に出る。§1.2-4 の「同じレーンの下に出る」は満たしているが、「違うレーンの下にも出る」ことは報告に書くべきである。
    - 失敗シナリオ: 利用者が「その場」レーンの X の下でダッシュ前提のコンボを見て、その場では届かないのに採用する。
    - 推奨: Go は変えない前提（指示書）なので、設計伝達レポート §4 に followup の原稿として書く。
  - 中-5 残る穴（設計卓への申し送り）: `internal/service/comboio/import.go:382-386`（と `:348`・`:63`）は、取込のときに `starter_move_id` を「レシピ先頭ステップ」から再導出する。M43-13 で作った [移動, 始動技] のコンボは、エクスポートして取り込み直すと始動技が `dash_forward` / `jump_*` に変わり、ツリーから消える。スコープ外（Go・API は変えない）だが、開発者が塞いだ「編集で戻る」穴と同じ型の経路なので、followup の候補として報告に書くべきである。
  - 中-6 設計書の記述が反する（CHANGE の原稿に含めること）: `docs/design/05-screen-design.md:2285` の M43-12 as-built に「レシピの先頭の技（＝保存される始動技）から決まり続ける」とある。M43-13 の後は dash / jump で成り立たない。`CHANGE-273` §e（`docs/change-notes/CHANGE-273-notification.md:36`）も同じである。設計卓が起票する CHANGE の原稿（設計伝達レポート §6）で、この一文の書き換えを明示すること。製造は設計書を直接は直さない（AGENTS.md §8）。
  - 中-7 広めの記述の失効（高-1〜4 ほど直接ではない）: `web/src/features/combo/editorTabs.ts:42`（「始動技は…レシピ先頭から自動で決まり」）、`ComboEditorBasicFields.tsx:96`、`ComboListFilters.tsx:157-158`。どれも始動技を「レシピ先頭」と言い切っている。高-1 と一緒に「既定はレシピ先頭、[移動, 始動技] の形なら 2 手目」へそろえることを勧める。

- 低（将来対応）:
  - 低-1 コピー: コピーでは `starterAnchorMoveId` が null（`ComboEditor.tsx:439-440`）なので、確定反撃サーチから登録した dash のコンボをコピーすると始動技が `dash_forward` になり、コピーはツリーに出ない。指示書は「今までどおり」を求めており仕様どおりだが、編集で始動技を保つ決定と非対称になる。不明: コピーでも保存済みの始動技を保つべきかは、開発者の判断が要る。
  - 低-2 VAL-C03 が残る経路: 保存が 400（例: VAL-C02 の重複エラー）になる `handleError`（`ComboEditor.tsx:1049-1050`）は `dropAnchoredStarterWarning` を通らない。固定の手のコンボで重複エラーが出ると、エラーと一緒に VAL-C03 の警告も表示される。
  - 低-3 最終防壁で拒んだあと、フックの ref がずれる: `useStepListEditing.ts:63-67` の `commit` は、親が拒んでも `latestRef.current` を拒まれた並びのまま残す（親の `steps` が変わらないので layout effect も走らない）。今はフックの門と親の門が一致しているので起きない。だが「部品側で 1 つ経路が漏れても破れない」（`ComboEditor.tsx:282-284`）が成り立つのは並びが壊れない点までである。漏れが起きると、後の操作はすべて拒まれた並びの上に積まれて拒まれ続け、エディタが黙って固まる。事前入力の時点で `prev` が空でない場合（`ComboEditor.tsx:294`）にも同じ固着が起きる（到達は困難）。
  - 低-4 体裁: `StepRow.tsx` の三項演算子の中の `<button>`（つまみ）と、`{!locked && (...)}` の中の 2 つの `<button>` が字下げし直されていない。
  - 低-5 到達しない経路: `applyCharacterChange`（`ComboEditor.tsx:1124`）は旧キャラの固定の手（技 id）を新キャラのレシピへ入れる。コメントどおりキャラ欄はロックされていて到達しないが、来た場合は別キャラの技 id が残る。`[]` に戻すか、来ないことを assert する方が安全である。

## 良かった点

- ロックを 3 層（UI の門・フックの門・`setSteps` の最終防壁）で持っている。最終防壁のテスト（`ComboEditor.test.tsx`「先頭を消す・丸ごと差し替える・空にする」）も、部品側の門を経由しない入口で書かれている。
- `parsePunishLockedLead` が遷移の state を信用しきらず、形が違えば今までどおり（固定しない）へ落とす。その対照テストもある。
- `anchoredStarterMoveId` / `isAnchoredRecipe` が純粋関数として分離され、境界（後ろステップは移動に数えない・非技のステップ・技の一覧がまだ無い・ground の [始動技]）まで単体テストで固定されている。
- `initialKey` を現在値と同じ規則で作り、「何も変えていないのに PUT」を事前に潰している（コメントにも理由がある）。
- VAL-C03 を落とす処理が「VAL-C03 だけ」で、他の警告を残す対照テストがある（M23-09 の先例に揃っている）。
- 列挙定数の同期規約に従い、Go と FE の両側に `jump_neutral` を足している。BE が参照しないことも godoc に書いている。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- テスト（vitest / go test / make e2e）は実行していない（製造が全数を実行中のため、依頼の指示に従った）。高-5 と高-6 は、コードを読んで導いた判定である。
- 完了報告・設計伝達レポートが未作成のため、§3.3 の実査結果・破壊確認・開発者の手動確認は確かめていない（依頼により対象外）。

## 取り込み結果（自動トリアージ）

取り込みのコミット＝`f15cbd2`（`b66bf70` の後）。**「高」の不採用は 0 件。**

| ID | 採否 | 理由・対応 |
|---|---|---|
| 高-1 | 採用 | `ComboEditor.tsx` の C-12 コメントを、規則の正本（`lockedLead.ts` の `anchoredStarterMoveId`）と既定 ／ M43-13 の分岐の書き方へ直した |
| 高-2 | 採用 | M43-12 のブロックの「(先頭の技)」を「autoStarterMoveId＝保存される始動技。dash・jump では 2 手目」へ直した |
| 高-3 | 採用 | `PunishTree.tsx` の同じ型の記述を直した |
| 高-4 | 採用（コメント） | `utils.ts` の `extractKeyFields` に「既定の規則だけ。呼び出し側が `anchoredStarterMoveId` で上書きする。上書きせずに `hasKeyChanges` へ渡すと PUT になる」を書いた。規則を関数側へ寄せる案は採らなかった。呼び出し元は 1 つで、技の一覧を引数に足すと型 `ComboKeyFields` の他の使い手にも波及するため |
| 高-5 | 採用（欠陥の修正） | 事前入力の effect を離脱ガードの基準値の後へ移し、事前入力と同時に `setDirtyBaseline` を事前入力後のキーへ合わせた。テスト＝「開いて何も触らずにキャンセルしても確認は出ない」と、対照の「後ろへ足してからなら出る」 |
| 高-6 | 採用 | テストを差し替えた。編集で後ろへ足して PUT へ進め、`payload.starterMoveId === 20` を見る。対照＝何も変えなければ PATCH ／ 形が崩れたら最初の技（5）。`PutConfirmDialog` のモックは、開いたときだけ確定の入口を出す形にした。**破壊確認**＝編集の anchor（`mode === "edit"` の分岐）を外すと、2 本が赤になることを確かめた（完了報告 §5） |
| 中-1 | 採用 | `RecipeBuilder.test.tsx` に、固定の手の直後の行の ↑ が `disabled` であることを足した |
| 中-2 | 採用 | dash レーンでドライブインパクトを始動技にするテストを足した。state は通常の値で渡す。2 手目からインパクトの値へ決め直し、その値で保存されることを見る |
| 中-3 | 採用 | E2E の保存の後に `toHaveURL(/\/punish\/search\?/)` を足した（実サーバの VAL-C03 を画面が落とせているかの実地の観測点） |
| 中-4 | 申し送り | Go は変えない（指示書の型の行）。設計伝達レポート §4 に原稿として書く |
| 中-5 | 申し送り | 同上（取込が始動技を 1 手目から決め直す） |
| 中-6 | 申し送り | 設計伝達レポート §6 の CHANGE の原稿で、`DES-005` §5.20 の M43-12 as-built と `CHANGE-273` §e の一文を書き換えることを明示する |
| 中-7 | 採用 | `editorTabs.ts`・`ComboEditorBasicFields.tsx`・`ComboListFilters.tsx` のコメントを「既定は最初の技。M43-13 から [移動, 始動技] の形なら 2 手目」へ直した（コメントだけ。画面の文言は変えていない） |
| 低-1 | 不採用（開発者へ確認） | 指示書 §1.3 は、確定反撃サーチ以外の導線を「今までどおり」とする。コピーで始動技を保つかは開発者の判断なので、完了報告の未決事項に挙げる |
| 低-2 | 採用 | 400 の `handleError` でも、同じ判定で VAL-C03 を落とす（`dropAnchoredStarterIssue`） |
| 低-3 | 不採用 | 今はフックの門と最終防壁の条件が一致しており、到達しない。直すにはフックの `latestRef` を親の採否に連動させる必要がある。そうすると M43-11 の「1 回の効果で候補を積む」形を変えることになり、得るものに比べて費用が大きい。最終防壁が守るのは並びが壊れないことまで、と完了報告に書く |
| 低-4 | 採用 | `StepRow.tsx` の字下げを直した |
| 低-5 | 採用 | `applyCharacterChange` は `[]` へ戻す（前のキャラの技 id を残さない） |

- 再レビューの往復は 0 回（初回のレビューだけ。上限 2 回の内）。
