# 設計伝達レポート（例外レポート） — `M52-21`（TS の波 6：`PunishTree.tsx` を分ける）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-08。`/ipf M52-21` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M52-21-split-punish-tree.md` v1.0.0 |
| 実装コミット | ブランチ `claude/vigilant-planck-6uieub`（push 済み）。着手基点 `80477fb0`。段 0 `32fff1b` ・`4ff28f3`（import の順）→ 段 1 `f7f9cce` → 取り込み `b24b117`（報告の文書のコミットを除く） |
| 関連 | 完了報告 `docs/progress/M52-21-completion-report.md` ／ レビュー `docs/progress/m52-21-review.md` |
| レビュー集計 | 高 0 / 中 2 / 低 7 ＝ 全 9 件。採用 8 / 不採用 1（低-1。理由は §4-3）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0 ／ `internal/` ・`cmd/` ・`migrations/` ・`docs/design/` ・`.github/` ・ロケール ・`package.json` ・lockfile ・`followup-backlog.md` の差分 0 |
| Plan の承認（§9.4） | §9.4-1＝「(a) 同じ feature の新しいファイル（推奨）」（開発者の回答。2026-11-08）。計画は ExitPlanMode で承認 |
| 開発者の手動確認 | 2026-11-08 に受領・問題なし（`/punish/search` の見た目 ・キーボード ・戻り先のスクロールとフォーカス ・手動確認レーン ・ボタンの操作） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §1-2（`M52-overview` §6 の常設の golden の行の原稿）・§1-3（`DES-005` の 1 行）・§1-4（段 0 で固定した怪しい振る舞い 2 件）。**

---

## §1 製造が独自に確定した実装仕様

### 1-1 前後の数

| 見るもの | 前 | 後 |
|---|---|---|
| `scc` 3.7.0（Cx / Lines / Code）`PunishTree.tsx` | 97 / 862 / 768 | **4 / 137 / 113** |
| 同、分けた 10 ファイルの合計 | 97 / 862 / 768 | 97 / 1,167 / 1,014 |
| TS の「Cx 60 超 または Lines 600 超」の表 | 本ファイルが入る | **外れた**（分けた 10 ファイルの最大は `PunishStarterRow.tsx` 15 / 235） |
| 関数 ・部品の最大（`fnlines.js`） | 本体 734 行 ・自身 4 / 込み 67 ／ `renderStarter` 260 ・12 / 25 | **最長 132 行（`usePunishTreeActions`）・自身の最大 15（フォーカスの effect。前と同じ）**。§4.3 の目安に当たるもの 0 |
| 行のカバレッジ（golden だけ） | 行 100% ・分岐 99.37%（段 0 で 2 シナリオを足した後） | 行 100% ・分岐 99.36%（未通過は手動確認の `row == null` の 1 腕＝到達できない。前の 213 行が `usePunishReturnFocus.ts` へ移った） |
| 行のカバレッジ（既存の 2 本だけ） | 行 81.71% ・分岐 82.38% | 行 84.31% ・分岐 82.27% |
| 段 0 の golden | 49/49 | **49/49（期待値を再生成していない＝差 0）** |
| className ・testid ・`t("…")` ・`data-*` ／ `aria-*` ／ `role` ／ `tabIndex` の多重集合 | 93 行（testid は 0） | **差 0** |
| 識別子の多重集合（`check-code-doc-refs.sh --dump`） | 830 行 | **+4＝すべて段 0 の golden が持つ分**（`VAL-C15` +1 ・`VAL-C17` +2 ・`VALWORD VAL-X` +1。fixture の課題のコードとシナリオ名）。分けた 10 ファイルの識別子の多重集合は基点の `PunishTree.tsx` と差 0。段 1 ・Phase C の後の `--dump` は段 0 の時点と差 0 |
| Vitest ・E2E ・Go | 302 ファイル ・4,235 本 ／ — ／ — | 303 ・4,284 本（+golden 49）／ 595 passed（✘ 0）／ `make test-go-debug` EXIT=0 ・FAIL 0 |

分けた先（すべて `web/src/features/punish/components/`。名前は推測＝§9.2）＝`punishTreeHelpers.ts`（純粋な関数）・`punishTreeView.ts`（部品へ渡す状態と操作の型）・`JustRegisteredBadge.tsx` ・`usePunishReturnFocus.ts`（戻り先のフォーカスの effect 2 本）・`usePunishTreeActions.ts`（mutation 6 種 ・`goNewCombo` ・`toggleVerdict` ・`doMaterialize`）・`PunishComboRow.tsx` ・`PunishStarterRow.tsx`（＋中の `PunishStarterHeader`）・`PunishCandidatesSection.tsx`（＋`PunishOpponentRow`）・`PunishManualSection.tsx`（＋`PunishManualRow`）。入口 `PunishTree.tsx` のパス ・export ・props の型は不変。

### 1-2 `M52-overview` §6 の常設の golden の行の原稿

| テスト | 置いたサブ | 凍結するもの | 赤になるサブ | 更新のコマンド |
|---|---|---|---|---|
| `PunishTree golden`（`web/src/features/punish/components/PunishTree.golden.test.tsx`） | `M52-21` | 確定反撃サーチの結果ツリーの、操作の列ごと ・各手番の後の **DOM の木**（タグ ・状態の属性〔`role` ・`tabindex` ・`aria-*` ・`title` ・`placeholder` ・`data-punish-*` ・`data-i18n-data`〕・入力の値 ・disabled ・focus ・自身の文言。**className は持たない**）と、**外へ出したものの列**（GET 以外の `fetch` の method ・URL ・本文〔採否 ・pruning ・採用 ・変換〕・`invalidateQueries` のキー ・`toast` の種類 ・文言 ・オプション ・遷移の場所と `state`〔キーを並べた形〕・`focus()` と `scrollIntoView` の対象とオプション、呼ぶ順のまま）。API のフックは差し替えない（`fetch` を差し替える）。48 シナリオ（ja 44 ・en 4。キーボード 2 を含む）。期待値＝`web/src/features/punish/components/testdata/punish-tree.golden.json` | 結果ツリーの表示 ・文言（ja ・en の `punish.*`）・属性 ・ボタンの出し分け（`punishAdoptButton` ・`PUNISH_COUNTER_HIT_TYPES`）・API へ渡す値 ・無効化とトーストの順 ・新規登録へ渡す `state`（`punishReturn` ・`hitType` ・`punishLockedLead` ほか）・戻り先のフォーカスとスクロールを変える ／ **`PunishTree`（`types.ts`）以下の型 ・`MaterializeResponse` ・`PunishLockedLeadState` ・`PunishReturnTarget` のフィールドを足す ・名前を変える** ／ `PunishAttributionBadge` ・`PunishMovePresetAlias` の描画を変える。**色（className）の変更では赤にならない** | `cd web && TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/features/punish/components/PunishTree.golden.test.tsx` |

表の後の注記の原稿＝**★`PunishTree golden` で観測できない入れ替え**＝フォーカスの 2 つの `useEffect`（目印が捨てられたら捨てる ／ フォーカスを置く）の順と、入口が呼ぶ 2 つのフック（`usePunishReturnFocus` ／ `usePunishTreeActions`）の順（どれも描画中に外へ何も出さず、同じ commit の同じ値を読むため）。**★`scrollIntoView` と `focus` の順 ・「変換済みの畳みを開く」と行を探す順 ・2 つのセクションの順 ・孫のコンボと変換済みの畳みの順は赤になる**（段 0 の入れ替え ・段 1 の破壊確認）。**★段 0 で固定した怪しい振る舞い 2 件**（§1-4）を直すサブでも赤になる。

### 1-3 設計書の `<pkg>/<file>` の行

- **`docs/design/05-screen-design.md` 696 行**「**(i) (ii) とも 探す側**（`/punish/search`）**の `PunishTree.tsx` に同居している**」——(i) 今だけ隠す の state とハンドラは今も `PunishTree.tsx` に在るが、**(ii) `adopted` / `unreachable` のトグルは `PunishStarterRow.tsx`（ボタン ・`PunishStarterHeader`）と `usePunishTreeActions.ts`（`toggleVerdict`＝要求）へ移った**。⇒ ファイル名の単位では失効した。直すなら「探す側の結果ツリー（`web/src/features/punish/components/` の `PunishTree` 以下）に同居している」の形を提案する（直すのは設計卓。本サブは設計書を触っていない）。
- `docs/design/` にほかに `PunishTree` を指す行は 0（`git grep -n "PunishTree" docs/design/` の当たりは上の 1 行だけ）。

### 1-4 段 0 で固定した怪しい振る舞い（直していない）

1. **戻り先のフォーカスの effect は、相手技 ・始動技の開閉を依存に持たない。** 保存して戻り、取り直しを待っている間に利用者が相手技を閉じると、取り直したツリーが届いても行が DOM に無いので待ち続ける。**開き直しただけでは探し直さず、次に依存（ツリー ・`refreshing` ・変換済みの畳み）が変わったとき**（例＝次の取り直し）に、利用者の操作と無関係に行へスクロール ・フォーカスする。根拠＝`web/src/features/punish/components/usePunishReturnFocus.ts` の 2 本目の effect の依存配列（基点の `PunishTree.tsx` 246 行）・golden「戻り先: 待っている間に相手技を閉じたら、開き直しただけでは探し直さず、次の取り直しでフォーカス」。
2. **pruning ・採否 ・採用の解除の失敗は画面に何も出ない**（`onError` が無い。採用 ・変換の失敗はトーストで理由を出す）。根拠＝`PunishCandidatesSection.tsx` の `addPruning.mutate` ・`usePunishTreeActions.ts` の `toggleVerdict` ・`PunishComboRow.tsx` の `removePunish.mutate`（基点の 334 ・342 ・456 ・729 行）・golden「pruning: 失敗してもトーストは出さない」。

どちらも §4-2 に followup の候補として書いた。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 開発者の回答 |
|---|---|
| 引数 `M52-21` の解決（`M52-21-split-punish-tree.md`） | 「そのファイルであっています。のちの質問は日本語で教えてください」 |
| §9.4-1 切り出した先の置き場 | (a) 同じ feature の新しいファイル（推奨） |

### 3-2 推測で進めた点

- 部品 ・フック ・ファイルの名前と境目（変更の履歴が集まる所＝戻り先のフォーカス〔`M43-14` ・`M43-15`〕・孫の行の採用 ・変換〔`M43-09` ・`M43-10`〕・新規登録の `state`〔`M43-12` ・`M43-13`〕・手動確認レーン〔`M43-15`〕）。
- 部品へ渡す状態を 1 つの型 `PunishTreeView` にまとめた（案＝props を並べる ／ 1 つの型 ／ context。今の「state を入口の 1 か所で持つ」形をそのまま写せるため）。`pendingFocus` の state は入口に残し、effect だけをフックへ移した（初期値が他の state と同じ目印から決まり、宣言の順を変えないため）。
- golden は GET（子の部品 `PunishMovePresetAlias` の別名の取得）を記録しない。別名は自キャラ ／ 相手キャラで違う値を返す fixture にして、どちらの id で引いたかを DOM で見ている。

## §4 設計担当が未把握の残課題・申し送り

### 4-1 `M52-overview` §5.2 の型に足すこと

1. **API のフックを差し替えない部品の golden の形**（§5.2-1 の補い）＝既存のテストが `vi.mock` を持たず `fetch` を差し替えている部品では、`fetch` を `vi.spyOn` で差し替えて **GET 以外の要求を `{method, url, body}` で積む**（GET は子の部品が引くものとして積まない）。`sonner` の `toast` は `vi.mock` で積み、トーストの action は手番から押す。遷移はルートに場所と `state` をマウント時に積む部品を置く。フォーカスは `HTMLElement.prototype.focus` を包み、`scrollIntoView` は jsdom に無いので記録用に定義するシナリオと定義しないシナリオの両方を置く。**記録用に定義したものは `finally` で消す**（レビュー 低-2）。
2. **testid の無い部品で要素を引く方法**（§5.2-1 の補い）＝構造（`:scope > ul > li`）・`aria-*` ・`data-*` ・翻訳の文（`i18n.t(key)`）で引く。testid を足さない。
3. **注記の走査（`M52-overview` §4-3）に「部品名だけの言及」を足す**（レビュー 中-2）＝系統 (3) の「素のファイル名」は `PunishTree.tsx` のような拡張子つきを想定しているが、注記は部品名だけ（`` `PunishTree` の「…」が作る ``）で指すことがある。**`git grep -nE "\b<部品名>\b"` でコードの全体を拾い、指す中身が分けた先へ移っていないかを読む**。本サブでは `lockedLead.ts:41` ・`RecipeText.tsx:59` の 2 か所が漏れ、レビューで拾った（Phase C で直した）。
4. **段 0 の直後のカバレッジで見つけた分岐を足すシナリオが、怪しい振る舞いを見つけることがある**（本サブ §1-4-1。「データには在るが DOM に描かれていない」腕へ届く操作を作ったら、依存配列の穴が見えた）。

### 4-2 followup の候補（新規登録）

| スラッグ | 何が起きるか | 根拠 | 割付の候補 |
|---|---|---|---|
| `punish-return-focus-ignores-collapse` | 保存して戻り取り直しを待つ間に相手技 ・始動技を閉じると、開き直してもフォーカスせず、次の取り直しの時に操作と無関係に行へスクロール ・フォーカスする（§1-4-1） | `usePunishReturnFocus.ts` の 2 本目の effect の依存配列 ・golden「戻り先: 待っている間に相手技を閉じたら…」 | 確定反撃サーチを次に触るサブ（直すなら開閉の state を依存に入れるか、閉じたら待ちを捨てる。どちらでも golden の当該シナリオが赤になる＝期待値の更新が要る）。急がない |
| `punish-tree-silent-mutation-errors` | pruning ・採否の記録 ・採否の解除 ・採用の解除の失敗が画面に出ない（採用 ・変換の失敗はトーストで理由を出す）（§1-4-2） | `PunishCandidatesSection.tsx` の `addPruning.mutate` ・`usePunishTreeActions.ts` の `toggleVerdict` ・`PunishComboRow.tsx` の `removePunish.mutate` ・golden「pruning: 失敗してもトーストは出さない」 | 同上（`adoptErrorMessage` と同じ形のトーストを足す。golden の当該シナリオが赤になる）。ユーザー体験に関わるため、直すかは開発者の判断 |

### 4-3 レビュー指摘の繰越（不採用 1 件の理由）

- 低-1（フック ・純粋関数 ・型の 4 ファイルを feature の直下ではなく `components/` に置いた）＝不採用。開発者が §9.4-1 で (a) を選んだ。分けた 4 ファイルはどれも結果ツリーの部品だけが使うもので、`components/` に置くと変更が集まる所が 1 つのディレクトリにまとまる。feature の直下の `returnTarget.ts` ・`api.ts` は画面やマイリストも使う feature 全体のモジュールであり、性質が違う。

### 4-4 progress-log のマージ

`docs/progress/progress-log.md` の末尾へ本サブの索引行を足した。並列に走る `M52-17` ・`M52-19` ・`M52-20` も末尾へ足すため、マージで同じ位置の追記どうしが重なる見込み（解消は両方を残すだけ）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 80477fb -- internal/ cmd/ migrations/ docs/design/ .github/ web/src/locales/ web/package.json web/pnpm-lock.yaml` は空。
- 既存の `PunishTree.test.tsx` ・`PunishTree.returnTarget.test.tsx` ・`PunishMovePresetAlias.test.tsx` は 1 行も変えていない（どれも `./PunishTree` だけを import し `vi.mock` を持たない）。
- 呼び手 `web/src/pages/PunishSearchPage.tsx` の差分 0。
- `docs/handover/code-facts.md` に分けたシンボルを指す行は無い（当たるのは `usePunishTree` ＝`api.ts` の 1 行で、今も正しい）。
- 範囲外のファイルはコメントだけ直した（`theme-color-map.ts` の `where` と注記 ・`lockedLead.ts:41` ・`RecipeText.tsx:59`）。

## §6 CHANGE 起票のたたき台

なし（振る舞いを変えない。マイグレ 0）。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映＝設計担当）。

1. **破壊確認の壊し方が型の誤りを生むことがある**（三項の 2 つの腕の入れ替えは、TypeScript の絞り込みで「比べても重ならない」誤りになった）。壊したら **`tsc` を回して EXIT=0 を確かめてから**赤を数える。型の誤りの赤は振る舞いの赤ではない。
2. **注記を移すときは、「何を指す注記か」と「どこに置かれていたか」の 2 つを分けて見る。** 元の関数の頭にあった注記をその関数の部品の頭へ移すと、注記が指す要素（ボタン）が子の部品へ移っていた（レビュー 低-5）。書き順を守るのは、移した先でも同じ要素の直前に置くためである。
3. **注記の走査は、拡張子つきのファイル名だけでなく部品名だけの言及も拾う。** 部品を分けると「`X` の〜が作る」の `X` は残っても、作る場所が子へ移る。
