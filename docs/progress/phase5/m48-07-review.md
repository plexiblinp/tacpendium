# M48-07 レビュー報告書

| 項目 | 内容 |
|------|------|
| 対象指示書 | `docs/instructions/M48-07-small-screen-fixes.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M48-07-review-checklist.md` v1.0.0 |
| 対象ブランチ ・基点 | `claude/eager-newton-wful1d` ／ 着手基点 `7c91b1c` → `d48b425`（4 コミット） |
| レビュー日 | 2026-09-27 |
| 担当 | 品質レビュー担当（コード変更なし・読み取りのみ） |

## 総評

3 件とも Plan で開発者が選んだ形（wide 区分 ／ 全欄・語の先頭一致 ／ 幅 sm 未満 ＋ 3 択の行）どおりに実装されており、最重要ゲート 3 点（入れられなくなった通常技が無い ・キャラの検索欄がすべて先頭一致 ・表のページ 7 つ ・並び順 ・押したときに入る技が不変）は、私の数え直しと seed の独自集計でも崩れていない。テストは在る条件と無い条件の両側を持ち、破壊確認も型の通る形で行われている。
一方で、通常技タブの入力面が「スマホでは 3 方向」に変わったのに、その入力面を「9 方向」と定義する既存の注記（`moveSurfacing.ts` ・`HitBoxLayout.tsx`）が旧のまま残っている。未分類タブの定義（どの面からも押せない技）はこの注記の不変条件に乗っており、スマホでは成り立たなくなりうる。これを「高」とした。
あわせて、幅の境界をまたいだとき（端末の回転等）に 3 択の強調と実際に入る技が食い違う経路が 1 本ある（中-1）。

## 設計準拠性レビュー結果

### §1 方向パッド（最重要）: ○

- スマホ判定は既存の `useIsMobile`（`(max-width: 639px)`）をそのまま使っており、§9.4-3 の選択（幅 sm 未満）どおり。`App.tsx` ・`ComboTable.tsx` と同じ判定である。◎
- 隠したときの入れ方（3 択の行）は §9.4-3 の選択どおり。部品テスト（`VirtualController.test.tsx` の M48-07 の 6 本）と E2E（`m48-07-small-screen-fixes.spec.ts` (c)）がある。◎
- **入れられなくなった通常技が無いこと**を自分で確かめた。`migrations/000001`〜`000006` を一時 DB（scratchpad）へ流し、`move_commands` × `moves.category` を集計した。
  - 通常技タブが組める形（方向 ＋ 単ボタン `LP`〜`HK`）で方向が 1 ・3 ・4 ・6 の token は **108 件**で、内訳は unique 6:52 ／ 4:33 ／ 3:15 ／ 1:4 ／ 4/6:1（`swift_thrust` の `4/6MP`）／ special 6:3。**category=normal は 0 件**。7 ・9 の token は 0 件。
  - unique はすべて特殊技タブ（`surfaceBuckets` の `buckets.unique`）、special はすべて必殺技タブ（`isOnSpecialTab`）に載る。⇒ 結論（入れられなくなる技は 0）は正しい。
  - ただし完了報告 §3-4 と `HitBoxLayout.tsx:74` の注記の数え方には誤りがある（中-3）。
- 押したときに入る技は不変。3 択は `onDirectionChange(5|2|8)` を呼ぶだけで、解決は `resolveDirectionalInput` ／ `resolveDirectionalRushInput` のまま。PC の「下 → 中K」とスマホの「しゃがみ → 中K」が同じ引数になることを部品テストが `toEqual` で主張している。◎
- △: 方向が 5 ・2 ・8 以外のままスマホ表示へ切り替わった場合、強調と実際に入る技が食い違う（中-1）。
- △: 「隠しても入れられない技は無い」は seed の状態に依存した結論であり、回帰の検査が無い（中-2）。

### §2 キャラの検索: ◎

- 検索欄の全数を数え直した。`grep -rn "<CharacterSelector" web/src --include=*.tsx | grep -v test` は 15 行で、部品自身の注記 1 行を引いて **14 コントロール ／ 12 ファイル**（設定 ・ウィザード ・マイコンボ ・登録編集 ・比較の追加モーダル ・プリセット編集 ・技マスタ編集 ・コンボ一覧 ・確定反撃サーチ 2 ・確定反撃マイリスト 2 ・他から引っ越し ・ゴミ箱）。完了報告 §3-1 と一致する。
- `<SearchableSelect` の本番の呼び出しは `CharacterSelector` と `ComboListFilters.tsx` の 3 つ（当て方 ・始動技 ・タグ）で、キャラを扱うものは `CharacterSelector` だけ。`characterSearchPlaceholder` を使う箇所も `CharacterSelector` だけ。`useCharacters` を使う他のファイル（`SetupBasicInfoForm` ・`GameUpdateCombosPage` 等）は名前の表示・グループ化だけで、検索欄を持たない。⇒ キャラを検索語で絞る独自実装は無い。
- `CharacterSelector.tsx:98` で `matchMode="wordPrefix"` を渡す 1 か所が 14 コントロールすべてに効く。
- 「ry」→ `ryu` だけ（単体 ・部品 ・E2E の 3 層）。先頭が一致すれば出る（`ryu` ・`ken` ・`ter` ・`リュウ`）。
- 日本語名も語の先頭一致（§9.4-2 の選択「全欄・語の先頭一致」どおり）。正規化は既存の `normalizeForSearch`（NFKC → trim → 小文字化）を共有しており、大文字小文字 ・全角半角を区別しない（`RY` ・`Ｒｙ` のテストあり）。
- 一致の判定は純粋関数 `matchesWordPrefix` ／ `filterByWordPrefix` にまとまり、単体テストがある。並び順は入力のまま（`CharacterSelector` の `sortCharactersByLocale` は触っていない）。
- タグ等の部分一致は据え置き（`filterByText` は不変、`SearchableSelect` の既定は `"substring"`）。

### §3 確定反撃の画面の幅: ◎

- §9.4-1 の選択（区分を足す wide）どおり。`PunishSearchPage.tsx:61` ・`PunishListPage.tsx:72` が `max-w-7xl` ・`data-page-width="wide"`。`data-page-width="wide"` は本番コードでこの 2 か所だけ。
- 表のページ 7 つ（`TABLE_PAGES`）の期待値は不変で、そこに wide が無いことも E2E で主張している。ヘッダの帯（`<Header />` は外枠の外）も不変。
- 撮影を確認した。`before-cammy-1280` では「[電刃錬気]SA1 真空波動拳」の行の「今だけ隠す」が次の行へ折り返し、`after-cammy-1280` では 1 行に収まっている。報告 §3-2 の記述どおり。

### §4 テスト: ○

- 指示書 §5 の表の各行にテストがある（#1＝`m44-05` の wide 3 本 ／ #2＝単体 10 本 ・部品 3 本 ・E2E 1 本 ／ #3＝部品 6 本 ・E2E 2 本）。
- 在る条件と無い条件の両側がある（スマホ ／ PC、一致する ／ しない、wide ／ table ・fixed）。
- 破壊確認は型の通る形（`startsWith` → `includes`、`matchMode` → `"substring"`、`useIsMobile() && false`）で行われ、赤の行が狙ったテストだけであることが逐語で貼られている。◎
- 段 (ii)（`rules-work-map` §2.2・§2.4）: Go（`make test-go-debug` EXIT=0 ・FAIL 0）／ Vitest（`make test-web` EXIT=0 ・246 files ・3231 tests ・FAIL 0）／ E2E（`make e2e` EXIT=0 ・430 passed ・✘ 0）が、コマンドと `EXIT=` と失敗件数つきで貼られている。E2E の基準値 424 も新しい spec の前に採られている。◎
- 常設の検査（§6.1）は Phase D の後に貼る予定と明記されており、本レビューでは指摘しない。参考として、レビュー側で `bash scripts/check-import-order.sh`（EXIT=0 ・ベースラインどおり）と `bash scripts/check-browser-storage-keys.sh`（EXIT=0 ・違反なし）を回した。`make test-web-related F="src/lib/text-filter.ts src/features/combo/components/VirtualController/HitBoxLayout.tsx src/hooks/useIsMobile.ts"` も EXIT=0（41 files ・772 tests）。
- △: E2E (c) のジャンプ強K の行は件数だけを見ており、中身を主張していない（低-1）。

### §5 否定形確認: ○

- 走査コマンド（`filterByText|部分一致|含む|\.includes\(`・309 行）と、残した行の理由が報告 §9 にある。私の走査（`部分一致|前方一致|先頭一致`）でも、キャラの検索に部分一致が残る行は無かった。
- △: 走査は「部分一致」という語を対象にしており、「通常技タブの入力面＝9 方向」という撤回された前提の残骸を拾っていない（高-1）。指示書 §4.4 の表は #2 だけを挙げているため製造の走査漏れとは言いにくいが、#3 でも同型の残骸が出ている。
- △: `text-filter.ts:7` の「3 か所」が指す先を失った（高-2）。

### §6 設計意図との整合: ○

- Plan の承認（§9.4 の 3 点の回答を逐語）が完了報告 §2 に引用されている。◎
- `CHANGE-255` §2 の as-built が通知書の表と突き合わせて §7.1 に書かれている。「先頭一致」を「語の先頭一致」として実装した差分と、`CHANGE-175` の注記「狭い画面は縦へ折り返す」が変わる点も申し送られている。◎
- 「N 件」の突き合わせ（E-220 ／ E-236）: 14 コントロール ／ 12 ファイル ・i18n 7 キーずつ ・989 キー（ja ／ en とも 989 を再計測）・新規 E2E 6 本 ・単体 3 本 ／ 7 本は一致。**§3-4 の「計 107 件」は 108 件の誤り**で、範囲の限定も欠けている（中-3）。

### §7 コード品質 ・規約遵守: ○

- `any` 不使用。テストのスタブは `as unknown as MediaQueryList`（既存の `useIsMobile.test.ts` と同じ型の逃がし方）。
- i18n のキーの数は ja ／ en とも 989 で一致。
- 新規依存なし（`web/package.json` ・`go.mod` の差分 0）。
- import 順は検査が緑。

### §8 ドキュメント ・進捗ログ: ○（一部は Phase D 予定）

- `followup-backlog.md` ・`docs/design/` は未編集（差分の名前一覧に無い）。
- 完了報告に「■ 併せて更新が要るもの」（§7）がある。
- 不明: `progress-log.md` への索引行 ・`check-md-emphasis.sh` の実行 ・設計伝達レポートは、本レビュー時点では未作成である（`docs/progress/progress-log.md` に `M48-07` の行が無い）。完了報告は §6.1 ・§12 を Phase D で埋めると明記しており、Phase D の手順に含まれるものと判断して指摘には上げない。Phase D の後に確かめること。
- 撮影の置き場 `docs/progress/M48-07-screens/` は先例 `M48-06-screens` と同じ型で、`check-doc-inventory.sh` も当該ディレクトリを挙げなかった。

## 設計準拠性以外の指摘事項

- **`useIsMobile` の本番コードを、テストの足場のために変えた**（`hooks/useIsMobile.ts:8-20`）。既存の先例は、各テストで `vi.mock("@/hooks/useIsMobile")` する形（`App.test.tsx` ・`ComboTable.test.tsx` 等 5 本）である。報告 §8-3 に比較と理由（通常技タブを描くテストが多い）があり、実ブラウザの判定は変わらないため許容する。ただし新しい分岐（`matchMedia` が無いときの false）に単体テストが無い（低-2）。
- アクセシブル名 `controller.stance.groupAria`＝「姿勢(スマホ)」／「Stance (mobile)」に端末の種別が入っている（低-3）。
- セキュリティ ・ブラウザストレージ ・スキーマへの影響は無い。

## 推奨修正（優先度別）

- 高（M48完了前に修正必須）:
  - **高-1** 通常技タブの入力面を「9 方向」と定義する注記が旧のまま残っている。
    - 場所: `web/src/features/combo/moveSurfacing.ts:40-45`（「通常技タブの入力面が持つ全組み合わせ(方向 9 × 強度 3 × ボタン 2)。★HitBoxLayout の DIRECTIONS / ATTACKS と同じ母集合である」）／ `web/src/features/combo/components/VirtualController/HitBoxLayout.tsx:19-20`（ファイル冒頭「方向パッド(テンキー 9 方向)× 強度 × ボタン」）・`:29-32`（`DIRECTIONS` を「通常技タブの入力面」として `moveSurfacing` と一致検査している旨）・`:127`（「★狭い画面では従来どおり縦へ折り返す」）。
    - 何が問題か: 本サブで、スマホの通常技タブの入力面は `STANCES`（5 ・2 ・8 の 3 方向）になった。ところが `normalTabMoveIds` ・`isControllerSurfaced` は今も 9 方向で「通常技タブから押せる」を数えており、未分類タブの定義「どの面からも押せない技」（`moveSurfacing.ts` の `isControllerSurfaced` の注記）はスマホでは成り立たなくなりうる。1 ・3 ・4 ・6 ・7 ・9 でしか通常技タブに届かない技が将来 1 件でも入ると、PC では通常技タブ、スマホではどこからも押せないのに、未分類タブにも出ない。今は seed の状態がたまたまそれを起こさないだけである（中-2）。注記は「9 方向が唯一の入力面」と読ませたままであり、後任はこの前提を複製する。`:127` の「縦へ折り返す」も、sm 未満では 3×3 自体を出さなくなったため失効している。
    - どう直すか: 4 か所の注記を「PC（sm 以上）の入力面」と限定し、スマホは `STANCES` の 3 方向であること、未分類の定義が「PC の 9 方向で数える」ことを前提にしていること、スマホでもそれが成り立つ根拠（1 ・3 ・4 ・6 の単ボタン token は unique ／ special だけ、7 ・9 は無い）とその検査（中-2）への参照を書く。`:127` は「sm 未満では 3×3 の代わりに 3 択の行を出す（M48-07）。攻撃ボタンとラッシュトグルは縦へ折り返す」へ直す。
  - **高-2** `web/src/lib/text-filter.ts:7` の「★同じ絞り込みを 3 か所へ書き写さない」が指す先を失った。
    - 何が問題か: 旧 `:3` は「タグフィルタ(一覧)・キャラ選択・タグ管理画面の 3 か所が本関数を通る」であり、`:7` の「3 か所」はそれを受けていた。本サブで `:3` を「タグフィルタ(一覧)・タグ管理画面ほかの部分一致」に直し、キャラ選択は `filterByWordPrefix` を通るようになったため、「3 か所」は数も中身も合わない（`filterByText` の本番の呼び元は `SearchableSelect` ・`TagManagementPage` の 2 ファイル）。
    - どう直すか: 件数を書かない形（例「同じ絞り込みを呼び元へ書き写さない」）にする。件数を本文に書かない方針は `SearchableSelect.tsx:18` が既に採っている。
- 中（M49着手と並行可）:
  - **中-1** 方向が 5 ・2 ・8 以外のままスマホ表示へ切り替わると、3 択の強調と実際に入る技が食い違う。
    - 場所: `HitBoxLayout.tsx:145`（`active={covers.includes(direction)}`）と `:114-117`（`resolve` は生の `direction` で解決する）。`direction` の状態は親 `VirtualController.tsx:128` にあり、`isMobile` の切り替えで初期化されない。
    - 再現の筋: 横向き（幅 640px 以上）で 3×3 の「前」(6) を押す → 縦向きへ回転（639px 以下）→ 3 択は「立ち」が強調されている → 強P を押す → 立ち強P ではなく 6HP（リュウなら鳩尾砕き）が入る。3 択しか見えない利用者には原因が分からない。`heldDirection` の強調（`:148`）も同じ形である。
    - どう直すか（候補）: (a) `isMobile` のとき、解決に渡す方向を `contractToZone` 相当で 5 ・2 ・8 へ縮めてから `resolve` する ／ (b) `isMobile` が真になったとき `direction` が 5 ・2 ・8 以外なら `onDirectionChange` で縮めた値へ寄せる ／ (c) 強調を完全一致だけにする（ただし何も強調されない状態が生まれる）。(a) か (b) を勧める。いずれも部品テスト（PC で 6 を選ぶ → スマホへ切り替え → 強P で standing の技が入る）を添える。報告 §8-4 は「表示が何も選ばれていない状態を避けた」としているが、強調が「立ち」を示すなら入る技も立ちでなければならない。
  - **中-2** 「方向パッドを隠しても入れられない技は無い」を守る検査が無い。
    - 場所: 根拠は完了報告 §3-4 の一回きりの実査と `HitBoxLayout.tsx:73-75` の注記だけ。
    - 何が問題か: 結論は seed のデータ（1 ・3 ・4 ・6 の単ボタン token が unique ／ special だけ）に依存する。seed の差し替えや技マスタ編集で category=normal の方向つき token が入ると、スマホでだけ入れられない技が黙って生まれ、テストもどの面の数え上げ（未分類）も気付かない（高-1）。
    - どう直すか: 実データを見る検査を 1 本足す。例＝`m30-01-controller-surfacing.spec.ts` と同じく実サーバ越しに全キャラの `moves` と `command-index` を取り、「`normalTabMoveIds`（9 方向）に入る技は、方向 5 ・2 ・8 で届くか、特殊技 ・必殺技 ・SA ・TC ・共通 ・固有状態のどれかに載る」を主張する。`STANCES` の方向を import して使い、3 択の母集合とも結びつける（`DIRECTIONS` と `ALL_DIRECTIONS` の一致検査と同じ考え方）。
  - **中-3** 実査の数と範囲の書き方が不正確であり、コード内の注記にも複製されている。
    - 場所: 完了報告 §3-4（「token のうち、方向が 1 ・3 ・4 ・6 のもの（計 107 件）は、すべて unique か special」）／ `HitBoxLayout.tsx:74`（「move_commands の 1/3/4/6 方向の技は全数が unique(特殊技タブ)か special(必殺技タブ)に在り」）。
    - 何が問題か: 限定なしに読むと偽である。`move_commands` には方向 1 ・3 ・4 ・6 の throw（`4LP+LK` の `throw_back` 等 32 件、`1LP+LK` の `russian_drop`、`6LP+LK` の `german_suplex` 等）や、複数ボタンの special（`4K+K+K` の `vanishing_sun_backward` 等）もある。数え方を「方向 ＋ 単ボタン」に限っても 108 件で、`4/6MP`（`swift_thrust`・unique）が落ちている。結論は変わらないが、後任がこの文を根拠にして別の判断（例＝throw の扱い）をする恐れがある。
    - どう直すか: 両方を「通常技タブが組める token（方向 ＋ 単ボタン `LP`〜`HK`。`4/6MP` のような `/` 表記を含む）のうち方向が 1 ・3 ・4 ・6 のもの＝108 件は、すべて unique か special」へ直し、表に `4/6`（unique 1）の行を足す。数えたクエリも報告に貼る。
- 低（将来対応）:
  - **低-1** `web/e2e/m48-07-small-screen-fixes.spec.ts:61-63`: 「ジャンプ → 強キック」の後は `toHaveCount(2)` だけで、入った技の名前を主張していない（報告 §5 の「ジャンプ強K を入れ」より弱い）。`expect(steps.nth(1)).toContainText(...)` を足す。同じ spec の後半の PC ／ スマホ比較で間接的には押さえているため低とした。
  - **低-2** `web/src/hooks/useIsMobile.test.ts`: 本サブで足した「`matchMedia` が無ければ false」の分岐にテストが無い。`window.matchMedia` を `undefined` にして `renderHook` が false を返し、例外を投げないことを 1 本足す。
  - **低-3** `web/src/locales/ja.json:459` ・`en.json` の `controller.stance.groupAria`（「姿勢(スマホ)」／「Stance (mobile)」）: 読み上げ名に端末の種別を入れる必然が無く、幅の判定で出る部品なのでタブレットの縦向き等でも「スマホ」と読まれる。「姿勢」／「Stance」で足りる。

## 良かった点

- **検索の規則を `filterByText` ごと変えず、`matchMode` でキャラだけ切り替えた判断**（報告 §8-1）。部分一致を前提にしたタグ等のテストを壊さず、変更点を `CharacterSelector` の 1 行に集めた。正規化（`normalizeForSearch`）を共有して規則の二重化を最小にしている。
- **3×3 の DOM ・testid ・aria を 1 つも変えず、3 択を別の testid ・別の aria 名にした**。既存の部品テストと E2E のセレクタが無傷で、3 択の aria 名が 3×3 の「下」「上」と当たらない配慮もある。
- **E2E の基準値を新しい spec の前に採り、424 → 430 の差を新規 6 本で説明した**。`M48-06` の教訓どおりである。
- **#1 の実測が丁寧**。全 31 キャラ ・2 タブ ・2 幅で折り返し行を数え、最も広い行（1,137px）から 1280px の余裕（143px）まで示しており、幅の値を推測で置いていない。
- **破壊確認を単体と E2E の両方で行い、赤の行がすべて狙ったテストであることと、元に戻した後の差分 0 まで貼っている。**
- **Plan の回答を逐語で引用し、as-built を通知書の表と行ごとに突き合わせた**。`CHANGE-175` の注記が変わる点まで設計卓へ申し送っている。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- E2E は回していない（完了報告の逐語出力に依拠した）。Vitest は関連分（41 files ・772 tests）だけを回した。
- seed の集計は `migrations/000001`〜`000006` を scratchpad の一時 DB へ流して行った。`command-index` の畳み込み（BE 側で `4/6MP` 等がどう展開されるか）は読んでいない。unique ／ special はタブに全数が載るため、結論には影響しない。
- `DES-005` の該当節は、as-built の申し送り（報告 §7.1）との矛盾が無いかを見る範囲で参照した。設計書への反映は設計卓の手番であり、本レビューの対象外である。

## 取り込み結果（自動トリアージ）

製造（`/ipf M48-07` Phase C）が 2026-09-27 に判断した。取り込みのコミットは `940cfb0`。

| ID | 採否 | 理由 ・直したこと |
|---|---|---|
| 高-1 | 採用 | 失効した注記は「高」として扱う（本報告の較正どおり）。`HitBoxLayout.tsx` の冒頭 ・`DIRECTIONS` の注記 ・方向パッドの JSX 注記 ・「縦へ折り返す」と、`moveSurfacing.ts` の `ALL_DIRECTIONS` の注記を「9 方向は PC の入力面。スマホは `STANCES` の 3 方向。未分類は PC の 9 方向で数え、スマホでも成り立つのは seed の前提による（検査は中-2）」へ直した |
| 高-2 | 採用 | `text-filter.ts` の「3 か所へ書き写さない」を、件数を書かない「呼び元へ書き写さない」にした |
| 中-1 | 採用 | 案 (a)。スマホでは解決と強調に使う方向を `stanceOf()` で 5 ・2 ・8 へ縮める。親の状態は触らない（PC へ戻れば元の方向が効く）。部品テスト「PC で 6 を選ぶ → 幅が狭まる → 立ち姿勢が強調され 立ち中P が入る」を足した（6MP を解決表で特殊技に当てて、縮めなければ赤になる形） |
| 中-2 | 採用 | `web/src/features/combo/mobileStanceReachability.test.ts` を新設。migrations の seed（000004 ・000005）を読み、通常技タブが組める token のうち 3 択に無い方向を含むものが全数 unique ／ special ／ SA ／ TC であることを主張する。`STANCES` を import して 3 択の母集合と結んだ。パーサの空振り対策に母集団の件数（>1000・>100）も主張する。E2E ではなく seed の直読みにした理由＝実 DB と同じ投入元であり、E2E スタックを要さず段 (i) で回せるため |
| 中-3 | 採用 | 完了報告 §3-4 と `HitBoxLayout.tsx` の注記を「方向 ＋ 単ボタン（`/` 表記を含む）のうち方向に 1 ・3 ・4 ・6 を含むもの＝108 件」へ訂正し、表に `4/6`（unique 1）を足した。数えた規則はテストの正規表現と同じ |
| 低-1 | 採用 | E2E のジャンプ強K の行に `toContainText("ジャンプ強K")` を足した（seed の `000008` で 31 キャラ分の表記を確認） |
| 低-2 | 採用 | `useIsMobile.test.ts` に「`matchMedia` が無ければ false・例外なし」を足した |
| 低-3 | 採用 | 読み上げ名を「姿勢」／「Stance」にした |

- 不採用：0 件（「高」の不採用は 0 件）。
- 破壊確認（取り込み分）：`effectiveDirection` を `direction` に戻し、テストの `OTHER_TAB_CATEGORIES` から `unique` を外した。赤は「PC で 前(6) を選んだまま幅が狭まっても…」と「3 択に無い方向を含む token の技は…」の 2 本だけ（`Tests  2 failed | 524 passed (526)`）。元に戻した。
- 再レビュー：行っていない（往復 1 回目で全件採用。停止規律の上限 2 回に達していない）。
