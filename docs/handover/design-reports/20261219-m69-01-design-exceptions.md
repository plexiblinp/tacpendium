# 設計伝達レポート（例外レポート）: M69-01 画面の小さな直し 4（「複製」の語〔§0 で「コピー」へ戻した〕・セットプレイの編集の取り直しの失敗 ・en の一覧の幅 ・プレイヤー比較の 1 行）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code ／ 2026-12-19（実装直後のセッション内で作成） |
| 指示書 | `docs/instructions/M69-01-small-fixes-wording-and-release-gaps.md` v1.0.0 |
| 実装コミット | ブランチ `claude/determined-pascal-vhvoki`（起点 `271683e`）。push は本レポートのコミットの後に行う |
| 関連 | 完了報告 `docs/progress/M69-01-completion-report.md` ／ レビュー `docs/progress/m69-01-review.md` ／ 撮影 `docs/progress/M69-01-shots/` |
| レビューの集計 | 高 1 ／ 中 3 ／ 低 3 ＝ 全 7 件（ほかに質問 1）・採用 5（中-3 は撮影の部分だけ）／ 不採用 2（低-1 ・低-2）・「高」の不採用 0 件・再レビュー往復 0 回（上限 2） |

本書は ①製造が独自に確定した実装仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりの部分は割愛する。**最重要は §0（手動確認を受けて「複製」を「コピー」へ戻し、文字コピーの口をアイコンだけにした＝§1-1 と `CHANGE-326` の一部を戻す）と §4-1（en の同じ概念の語が面ごとに割れた）。**

---

## §0 追補（2026-12-19・手動確認を受けた開発者の決定）——§1-1 を戻した

★**本節が §1-1 ・§6 の 1 行目 ・§4-2 に優先する。** 開発者の手動確認 (a) の結果は「OK。ただ逆にわかりにくくなってしまった感がある」であり、続けて次の指示があった（逐語）:

> テキストコピーはアイコンだけにして、複製はコピーに戻した方が良い気がしてきた。このセッションで対応可能なら設計伝達でこの件を書いて修正をしてください。

⇒ 同じセッションで次の 2 つを入れた（`D-1436` は戻った。`D-1436` を改める裁定番号の払い出しは設計卓の手番）:

| 何を | as-built | 根拠 |
|---|---|---|
| **レシピの文字コピーの口（`M68-01`）をアイコンだけにする** | 全面（一覧の行 ・カード ・マイコンボ ・詳細の上の操作の行 ・詳細のセットプレイのカード ・一覧のセットプレイのツリー）で、見える文字（「文字コピー」「文字でコピー」）を外し、コピーのアイコン ＋ ▾ だけにした。**▾ のメニュー（中身の選択）は残す。** 読み上げ名（`aria-label`＝「文字コピー: コンボ #N のレシピ」）と `title`（ホバーの説明）は不変。`card` ・`detail` の横の余白は `px-3` → `px-2` へ詰めた | `web/src/features/combo/components/RecipeCopyMenu.tsx`（`{label}` を外した行 ・`PART_CLASS`）／ テスト `RecipeCopyMenu.test.tsx`（見える文字が空 ・アイコンが在る）／ 撮影 `docs/progress/M69-01-shots/e-icononly-*.png`（6 枚） |
| **「複製」を「コピー」へ戻す** | `M69-01` で変えた語（§1-1 の表の全行）を **`271683e` の値へ戻した**。**加えて `M68-01`（`CHANGE-326`）でコンボの一覧 ・詳細の「コピー」を「複製」にした分も戻した**——`common.duplicate` を消し、4 面（コンボの一覧の行 ・詳細 ・プリセット一覧 ・セットプレイの編集〔`setup.editor.copy`〕）が `common.copy`（コピー ／ Copy ／ 复制 ／ 複製 ／ 복사）を引く。題名は「（コピー元: #N）」、プリセットの既定名は「<ベース名> のコピー」（en「Copy of」）、案内文も旧の文へ | `web/src/locales/*.json`（`git diff 271683e -- web/src/locales` は en の見出し 2 つ＝§1-3 と `common.duplicate` の削除だけ）・`PresetListTable.tsx` ・`SetupEditorHeader.tsx` ・`ComboTableRow.tsx` ・`ComboDetailPage.tsx` |
| 退けた語の網 | 「コピーして作成」の `useInstead` を「コピー」へ戻した。**「コピー元」の行を消し、「複製元」→「コピー元」の行を足した**（一度「複製元」にしたため、戻りを網で守る）| `web/src/locales/retired-words.test.ts` |

- **理由（開発者の観察の要約）**: 「複製」と「文字コピー」を語で見分ける形（`M68-01` の決定）より、文字コピーをアイコンにして操作の語を「コピー」1 つにする方が分かりやすい。
- ★**zh-Hant の衝突**（§1-1 の「`common.copy`＝複製 と `recipeCopy.label`＝複製文字 が同じ語」）は、文字コピーの口に見える文字が無くなったので画面上は起きない（読み上げ名には残る）。
- ★**§4-2（マニュアルの「コピー」14 行）は解消した**——マニュアルの語「コピー」が画面と一致へ戻った（`docs/usermanual/tacpendium-readme.html` に「複製」は 0 行＝`grep -c "複製"`）。**新規登録は不要**になった。ただしマニュアルに文字コピーの口の説明が無いこと（`M68-01` の分）は本サブの外。
- ★**`CHANGE-326`（`M68-01`）の「コンボの『コピー』→『複製』」は本追補で失効する。** `DES-005` へ反映済みなら、同じ箇所を「コピー」へ戻す必要がある。文字コピーの口の見た目（「アイコンだけ ＋ ▾」）も `CHANGE-326` の記述と違う形になった。
- 手動確認の結果（全体）: (a) OK ＋ 上の決定（戻した後の形も OK）／ (b) OK（タブを替えなくても帯が出入りした＝§4-4。説明の後に OK）／ (c) OK ／ (d) OK。**すべて OK。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### 1-1 「複製」の語の全数（`D-1436`）⇒ `DES-005` §5.4 ・§5.7 ・§5.9 ・§5.9.1 ・プリセット一覧 ・プリセットの編集

★**本節の変更は §0 で戻した（記録として残す）。**

「既存の 1 件を複製する」意味の語を全部「複製」へ揃えた（`M29-01` 裁定 2-A を改めた）。キー単位の全数（ja の旧 → 新。他の 4 言語は `common.duplicate` の既存の語＝Clone ・创建副本 ・建立副本 ・복제 に寄せた）:

| キー（画面） | ja 旧 → 新 |
|---|---|
| `common.copy`（プリセット一覧の行のボタン）| 「コピー」→ **キーを消し `common.duplicate`「複製」を引く** |
| `setup.editor.copy`（セットプレイの編集の見出しの右の導線）| 「コピー」→ **キーを消し `common.duplicate` を引く** |
| `comboEditor.titleCopy`（コンボ新規登録の題名）| （コピー元: #N）→（**複製元**: #N）／ en「(cloned from #N)」・zh「（副本来源 #N）／（副本來源 #N）」・ko「(#N에서 복제)」 |
| `setup.editor.createFromCopyTitle`（セットプレイ登録の題名）| 同上 |
| `preset.table.customEmpty` ・`preset.edit.readOnlyNotice` | 「コピー」から ／ で → 「**複製**」から ／ で |
| `preset.table.builtinNote` ・`errors.api.builtin_protected` | コピーして → **複製して** |
| `errors.api.invalid_base_preset` | コピー元には → **複製元**には |
| `preset.copyDialog.body` | をコピーして…すべてコピーされ → を**複製**して…すべて**引き継がれ** |
| `preset.copyDialog.defaultName`（カスタムプリセットの名前の既定値）| `{{name}} のコピー` → `{{name}} の複製` ／ en `Copy of` → `Clone of` ／ zh「的副本」不変 ／ ko「사본」→「복제본」 |

- **変えていない（「写す」意味）**: `recipeCopy.*`（文字コピー ・文字でコピー）・`intake.*`（プロンプトをコピー ・クリップボードへのコピー）。
- **変えていない（画面の語ではないもの）**: `data-testid`（`preset-copy-<id>` ・`setup-editor-copy`）・URL の `?copyFrom=` ・識別子（`onCopy` ・`PresetCopyDialog` ・`defaultCopyName` ・キー名 `titleCopy` 等）・API ・Go のエラー文。
- ★**zh-Hant の旧「複製」**（`common.copy` ・`setup.editor.copy`）は中国語では「写す」の語であり、文字コピー（`recipeCopy.label`＝複製文字）と同じ語だった。⇒ `common.duplicate`（建立副本）へ寄せたことで、ja と同じく見分けられる形になった。
- ★**退けた語の網**（`web/src/locales/retired-words.test.ts`）: 「コピーして作成」の `useInstead` を「コピー」→「複製」、理由を `D-1436` へ。**「コピー元」→「複製元」を 1 行足した**（「コピー」1 語は「写す」意味で生きているので退けられない）。根拠＝同ファイルの `word: "コピー元"` の行。
- 根拠: `web/src/features/preset/components/PresetListTable.tsx`（`common.duplicate`）・`web/src/features/setup/components/SetupEditorHeader.tsx`（同）・テスト `PresetListTable.test.tsx` ・`PresetCopyDialog.test.tsx` ・`PresetEditPage.test.tsx` ・golden `setup-editor-page.golden.json` ・E2E `m20-04` ・`m24-05` ・`m44-05`。

⇒ `DES-005` の上の節に、操作の語「複製」・題名「（複製元: #N）」・プリセットの既定名「<ベース名> の複製」・案内文の語を明文化してほしい（`CHANGE-326`〔M68-01〕で「複製」になったコンボの一覧 ・詳細と同じ語へ揃った）。

### 1-2 セットプレイの編集の取り直しの失敗 ⇒ `DES-005` §5.9（`CHANGE-309`〔§5.7〕と同じ形）

| 項目 | as-built |
|---|---|
| 条件 | `refetchFailed = mode === "edit" && setupQ.isError && setupQ.data !== undefined`（`web/src/pages/SetupEditorPage.tsx`） |
| 取り直しの失敗 | 画面を「読み込みエラー」に替えない。フォーム（入力中の値）を描き続け、**見出しの直下**に知らせを出す（`role="status"` ・`data-testid="setup-editor-refetch-error"` ・警告の帯の見た目はコンボの編集と同じ） |
| 知らせの文 | **コンボの編集と同じ文**＝`comboEditor.refetchError`（ja「最新の状態を取れませんでした。入力はそのまま残しています。保存のときに、ほかで変わっていないかを確かめます。」）。§9.4-1 の決定。キーはコンボの編集の名前空間のものを借りている（§4-3） |
| 次の取り直しが成功 | 知らせが消える。フォームはそのまま（入力の投入は `useSetupEditorForm` の「その id で初めて届いたときに 1 度だけ」のまま） |
| 初めの取得の失敗（`data` が無い）| 今のまま「セットプレイの読み込みに失敗しました。」の画面（`setup.editor.loadError`） |
| 送る版 | 不変（`CHANGE-324`＝開いたときの版） |

根拠: Vitest `SetupEditorPage.test.tsx` の `★M69-01 取り直しの失敗`（2 本）・E2E `web/e2e/m69-01-setup-editor-refetch-error.spec.ts`（GET を 500 にして窓へ戻す）・撮影 `b1-setup-editor-refetch-error-w1280.png`。

### 1-3 en の一覧の幅 ⇒ `DES-005` §5.4（表の幅＝`M56-05` ・`M63-01` の節）

- 着手時の実測（備考列 ON ・セットプレイを持つ行 ・はみ出し px）: en は **1280 で 122 ・1440 で 34**（1920 は 0）。ja ・zh-Hans ・zh-Hant ・ko は 3 幅とも 0。★**followup は 1280 だけを挙げていたが、1440 でもはみ出していた。**
- 広げていたのは en の見出し「STARTING POSITION」（150px。ja 73px）と「OPPONENT STANCE」（147px。ja 86px）。
- 詰め方（§9.4-2 の決定）: en の `comboList.column.position` を「**Position**」、`comboList.column.opponentStance` を「**Stance**」へ。表の部品（余白 ・列 ・class）と ja ・zh ・ko の値は不変。直した後は 1280 ・1440 の一覧（閉じた ・開いた）・マイコンボで 0。
- ★**同じキーを列の選択（`web/src/constants/combo-list.ts` の列の定義）とカード表示（`ComboCard.tsx`）も引く** ⇒ en ではそちらのラベルも「Position」「Stance」になった。絞り込みの欄（`comboList.filter.*`）・詳細の状況（`comboDetail.situation.*`）は別のキーで、旧のまま（§4-1）。
- 幅の E2E を en でも足した: `web/e2e/m69-01-list-width-en.spec.ts`（目印 `// @e2e-watch: combo-table-width` ・1280 と 1440）。

⇒ `DES-005` §5.4 の表の幅の注記に「en の一覧の見出しは短い訳（Position ・Stance）。en は幅 1280 ・1440 で E2E が見る」を足してほしい。

### 1-4 利用者の削除の確認のプレイヤー比較の 1 行 ⇒ `DES-005` §5.16（`CHANGE-325` の 1 行）

- `shown.playerCompareSessions > 0` のときだけ「プレイヤー比較の記録 N 件も消えます。」の段落を出す（`web/src/features/user/UserDeleteConfirmDialog.tsx`）。0 件なら段落ごと出さない。1 件以上なら今のまま（API で作った記録が消えることは知らせる）。
- 件数の口（`GET /api/users/:id/deletion-preview` の `playerCompareSessions`）・削除の振る舞い ・件数の 1 行 ・取り返せない旨は不変。
- 根拠: `UserDeleteList.test.tsx` の `★M69-01` 2 本（0 件 ・1 件の境界）・撮影 `d1-user-delete-confirm-no-player-compare-w1280.png`。

⇒ `DES-005` §5.16 の「0 件でも出す」を「1 件以上のときだけ出す（`D-1437`＝プレイヤー比較の画面が揃うまで見せない）」へ改めてほしい。

---

## §2 契約・設計に反する独自判断

なし（§9.4 の 3 点はすべて Plan で開発者が決めた＝§3-1）。

---

## §3 製造の判断

### 3-1 開発者へ確認して確定した点（2026-12-19・Plan の承認＝逐語「推し案で承認」）

| # | 問い | 決定 |
|---|---|---|
| 1 | セットプレイの編集の取り直しの失敗の知らせの文（§9.4-1） | コンボの編集と同じ文（`comboEditor.refetchError`） |
| 2 | en の幅の詰め方（§9.4-2） | en の見出しを「Position」「Stance」へ（「Opp. stance」では約 100px しか縮まず 1280 で足りないことを Plan で示した） |
| 3 | 「複製」の語の範囲（§9.4-3） | §1-1 の表の全部（プリセットの案内文 ・エラー文を含む）。**既定名「{{name}} の複製」も変える**（Plan で別に問うた点。推し案で承認） |

### 3-2 推測で進めた点（指示書 §9.2）

- 使わなくなった `common.copy` ・`setup.editor.copy` は 5 言語から消した（残すと同じ操作に 2 つのキーが在り、次の担当が古い方を引く）。
- 退けた語「コピー元」→「複製元」を足した（§1-1）。その網が golden のテストの**データの名前**「コピー元」（fixture のセットプレイの名前）に当たったため、fixture の名前を「複製元」へ変えて golden を作り直した（検査は弱めていない）。
- zh ・ko の訳（「副本来源 ／ 副本來源」・「에서 복제」・「복제본」・「创建副本作为」等）。
- 知らせの目印 `data-testid="setup-editor-refetch-error"`（コンボの編集の `combo-editor-refetch-error` に倣った）。
- 指示書 §5 は取り直しの失敗を Vitest だけで求めていたが、実物の画面で確かめる E2E を 1 本足した（§1-2）。

---

## §4 設計担当が未把握の残課題・申し送り

### 4-1 en の同じ概念の語が面ごとに割れた（新規登録の候補・レビュー 低-1 を不採用にした理由）

- スラッグ案: `en-position-stance-wording-split`
- 何が起きるか: en で、一覧の見出し ・列の選択 ・カードは「Position」「Stance」、絞り込みの欄（`comboList.filter.position` ・`opponentStance`）・詳細の状況（`comboDetail.situation.*`）は「Starting position」「Opponent stance」、ほかに「Opponent state」の訳も残る（`web/src/locales/en.json` の `comboList.filter.*` ・`comboDetail.situation.*` 等。レビューは 588 ・605 行目を挙げた）。同じ欄が別の語に見える。
- 不採用の理由: §9.4-2 の決定は「表の見出しを短くする」に閉じており、絞り込み ・詳細の語を変えるのは決定の外（ユーザー体験に影響＝ハード列）。
- 割付の候補: 次の「小さな直し」のサブ。揃え方（全部を短くする ／ 見出しだけ短い別キーにする ／ 今のまま）は開発者の判断事項。
- 新規登録。

### 4-2 利用者向けマニュアルの源泉に「コピー」が残る（新規登録の候補）

- スラッグ案: `usermanual-duplicate-wording`
- 何が起きるか: `docs/usermanual/tacpendium-readme.html` に「コピー」を含む行が **18 行**ある（`grep -c "コピー"`）。うち「写す」意味は 4 行（461 ＝書き出し ・ホバーの文字 ／ 933 ・940 ・948 ＝プロンプトのコピー）。**残り 14 行は「既存の 1 件を複製する」意味**（442 ・570 ・577 ・600 ・697 ・713 ・714 ・733 ・738 ・745 ・746 ・764 ・781 ・994。コンボの行末 ・詳細の「コピー」＝`M68-01` の分も、セットプレイの「コピー」、プリセットの「コピーして作る」「コピー元」）。
- ★完了報告の初稿 §8 は「9 行」と書いていたが、**`grep` の出力を `head` で切って数えた誤り**だった（レビューの質問で判明し、Phase C で訂正した。§7）。
- 不採用の理由（本サブで直さない）: 指示書の成果物（§2.1）に `docs/usermanual/` が無い。
- 割付の候補: マニュアルの手入れのサブ（撮影の差し替えも伴うか確かめが要る）。
- 新規登録。

### 4-3 知らせの文のキーを別の名前空間から借りている（レビュー 低-2 を不採用にした理由）

- セットプレイの編集が `comboEditor.refetchError` を引く。コンボの編集の側で文を直すと、セットプレイ側も黙って変わる。
- 不採用の理由: §9.4-1 の決定（同じ文）どおりであり、今は注記（`SetupEditorPage.tsx` の「文はコンボの編集と同じ」）で足りる。共有のキー（`common.*`）へ移すか、`setup.editor.refetchError` を持つかは、次にこの文を触るときに決める。
- followup への登録は不要（記録だけ）。

### 4-4 開発者の手動確認（指示書 §7.1-4 (a)〜(d)）

**2026-12-19 に実施（結果は §0 の末尾）。** (b) の「タブを替えなくても帯が出入りした」は、取り直しの合図が「タブの切り替え」ではなく「ページが隠れた ・見えた」（`visibilitychange`）であるためと見ている——ブラウザの窓が別のアプリ（サーバを止める端末等）に全面で覆われる ・最小化されると、タブを替えなくても隠れた扱いになり、戻ったときに取り直す。サーバが止まっている間の取り直しは失敗して帯が出、サーバを起動した後の取り直しは成功して帯が消える。**定期の取り直し（`refetchInterval`）や一斉の取り直しは `web/src/` に 0 件**（`grep`）。説明の後に開発者が OK とした（解消）。補助の撮影を `docs/progress/M69-01-shots/` に置いた（a1 ・a2 ・a3 ・b1 ・c1 ・d1。コンボの「複製元」の題名の撮影は撮れていない＝E2E `m44-05` が見ている）。

### 4-5 §J の原稿

なし（停止規律に当たる未解消の項目は無い）。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 271683e -- internal/ migrations/ cmd/ go.mod go.sum web/package.json docs/design/ docs/handover/followup-backlog.md` が空。
- 表の部品（`ComboTable.tsx` ・`ComboTableRow.tsx` の class）は不変（`ComboTableRow.tsx` の差分は注記 1 行だけ）。
- ja ・zh ・ko の `comboList.column.*` は不変。ja の表の幅の spec（`m24-03` ・`m44-02` ・`m56-03` ・`m56-05`）は段 (i) ・段 (ii) で緑。
- 送る版 ・入力の投入（`useSetupEditorForm.ts` ・`useSetupSave.ts`）は差分 0。成功の側の `m66-01-setup-editor-refetch.spec.ts` は緑。
- 件数の口 ・削除（`userApi.ts` ・`UserDeleteList.tsx`）は差分 0。`m61-01-user-delete.spec.ts` は緑。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- ~~`DES-005` の操作の語を「複製」へ（§1-1）~~ ⇒ **§0 で戻した。代わりに**: `DES-005` §5.4 ・§5.6 ・§5.9: 操作の語は「コピー」のまま（`M29-01` 裁定 2-A）。`CHANGE-326` の「コンボの『コピー』→『複製』」を戻し、レシピの文字コピーの口は「アイコンだけ ＋ ▾」（読み上げ名 ・`title` で説明する）と書く（§0）。`D-1436` を戻した旨の裁定の記録
- [ ] followup `copy-duplicate-wording-split` は「語を『コピー』1 つにして、文字コピーをアイコンにした」で閉じる（§0）
- [ ] `DES-005` §5.9: セットプレイの編集の取り直しの失敗（§1-2。`CHANGE-309` の §5.7 の記述と対にする）
- [ ] `DES-005` §5.4: en の一覧の見出しの短い訳 ・en の幅 1280 ・1440 の E2E（§1-3）
- [ ] `DES-005` §5.16: プレイヤー比較の 1 行は 1 件以上のときだけ（§1-4 ・`D-1437`）
- [ ] followup を閉じる: `setup-editor-refetch-error-replaces-form` ・`combo-list-en-overflow-1280-memo-column`
- [ ] followup へ新規登録の候補: `en-position-stance-wording-split`（§4-1）。~~`usermanual-duplicate-wording`（§4-2）~~ は §0 で不要になった
- マイグレの新規作成: なし。番号は起票時に registry で採番する。

---

## §7 教訓（retrospective 行き）

（親は本節を読まなくてよい。宛先は `retrospective-log` へのバッチ反映で、実施者は設計担当。）

- **数える `grep` を `head` で切る事故は、申し送りの件数でも起きる。** 着手時に `grep … | head` で見た「先頭の 10 行」から 1 行を除いて「9 行」と完了報告へ書いたが、実数は 18 行（複製の意味 14）だった。製造 CLI の「全数を数えるための出力を `head` ・`tail` で切らない」（`D-881`）は足し先の数え上げで書かれているが、**申し送りの件数も数え上げである**。⇒ 完了報告 ・設計伝達レポートに件数を書くときは、`grep -c` の結果とコマンドそのものを貼る形にすると、レビューが同じコマンドで照合できる（今回はレビューが `grep -c` で照合して見つけた）。
- **破壊確認が「別の検査で」赤になると、見たい検査が効くことは示せていない。** en の見出しを旧へ戻した破壊は、見出しの文字の検査で先に落ち、はみ出しの検査まで届いていなかった。⇒ 破壊確認の赤は、**どの `expect` で落ちたか**を出力で確かめ、狙いの検査でなければ前段の検査を一時的に外して回し直す。
- **退けた語の網は、データ（fixture の名前）にも当たる。** `retired-words.test.ts` は `web/src` の `.json` も走査するため、golden の期待値に入ったデータの名前に当たった。⇒ 検査を弱めず、データの側の名前を変えて golden を作り直すのが正しい。
