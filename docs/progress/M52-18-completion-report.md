# M52-18 完了報告——TS の波 3：`ComboEditor.tsx` を分ける

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M52-18-split-combo-editor.md` v1.0.0 |
| ブランチ | `claude/gracious-curie-usqo0d`（main ・detached ではないため `git switch -c` は打っていない） |
| 着手基点 | `09731da`（Merge PR #448） |
| コミット | 段 0 `2bfccf4` ／ 段 1 `393acdf` ／ 報告 ・取り込み ・記録は §11 |
| 作成 | 製造担当（Claude Code）/ 2026-11-08 |

---

## 1. 要約

- **段 0**＝描画の結果と外へ出したものの全体を凍結する golden（`ComboEditor.golden.test.tsx`。**76 本＝シナリオ 75 ＋ 集合の一致 1**。期待値 `components/testdata/combo-editor.golden.json`）。**差し替えるのは `fetch` と、外へ出したものを記録する口（`sonner` の toast ・`window.scrollTo` ・`window.location` の reload）だけ**で、子の部品（`ComboEditorBasicFields` ・`RecipeBuilder` ・`SetupRegistrationSection` ・各ダイアログ）・i18n ・離脱ガードの provider ・物理入力の provider ・`BrowserRouter` は本物。必須の観点（本物の子との結線 ・物理入力の通し ・離脱ガード ・競合 ・重複の確認 ・確定反撃サーチからの登録 ・言語）を覆う。**期待値は分ける前の実装で作り、prod を触る前にコミットした**（`2bfccf4`）。
- **段 1**＝本体 1,423 行（自身の分岐 63 ・内側込み 173）の部品を、**フック 9 本 ・保存の流れ 5 本 ・純粋な関数 4 本 ・定数 1 本 ・描画の区画 6 本**へ分けた（`393acdf`）。**分けた後の最大は 145 行（`ComboEditor`）・自身の複雑度の最大は 23（`initialBasic`。移しただけで中身は不変）**。§5.2-8 の目安（150 行 ・30）を超えるものは 0。
- **段 0 の golden は段 1 の後も差 0**（期待値を再生成していない）。識別子（`--dump`）・className ・testid ・ロケールのキーの多重集合も前後で差 0。分岐の腕は前後とも 409 本で、未通過は前後とも同じ 21 本。
- `scc`＝`ComboEditor.tsx` 242 / 1,899 / 1,286 → **3 / 199 / 158**（分けた 25 ファイルの合計は 243 / 2,760 / 2,014）。

## 1.1 Plan の承認（§9.4-1・開発者の回答の引用）

AskUserQuestion への開発者の回答（2026-11-08）:

- 指示書の確定＝「**はい**」（引数 `M52-18` が前方一致で `M52-18-split-combo-editor.md` の 1 件に当たった）
- §9.4-1 置き場＝「**(a) 新しいファイル（推奨）**」

その後、計画（ExitPlanMode）が承認された。

## 2. §3.3 着手前の確認の結果

| # | 確認 | 結果 |
|---|---|---|
| 1 | 作業ブランチ ・依存 ・`check-code-doc-refs.sh` | `claude/gracious-curie-usqo0d` ／ `M52-16` ・`M52-17` はマージ済み（両方の完了報告 ・レビュー報告が在り、`M52-17` の段 0 ・段 1 のコミットが基点の履歴に在る）／ EXIT=0「どの種類もベースラインから増えていない」。最初に `pnpm install --frozen-lockfile`（EXIT=0。`+ @vitest/coverage-v8 4.1.12`） |
| 2 | `scc`（3.7.0。`GOBIN=<scratchpad>/bin go install github.com/boyter/scc/v3@v3.7.0`） | **242 / 1,899 / 1,286**（RESEARCH-02 §2.1 と一致。`611c253..HEAD` でこのファイルを変えたコミットは 0） |
| 2 | 関数 ・部品（`fnlines.js`。RESEARCH-02 §1.4 から逐語で写した） | §5.3 の「前」の表（RESEARCH-02 §2.2 と一致） |
| 3 | golden のシナリオ | §3.1 |
| 4 | 切れ目の案 | §5.1（Plan のとおり。1 点だけ足した＝§5.1 の注） |
| 5 | `--dump` の前 ・多重集合の前 | `--dump` 831 行 ／ className 21 ・testid 7 ・ロケールのキー 54（式は §5.2） |
| 6 | 段 (ii) の基準値 | E2E は何も変える前に採った＝`make e2e` EXIT=0 **595 passed**（10.3m）・`✘` 0 ／ `go test -count=1 ./...` EXIT=0（`ok` 72 行 ・FAIL 0）／ `make test-go-debug` EXIT=0（`ok` 73 行 ・FAIL 0）／ `make test-web` EXIT=0 **308 ファイル ・4,500 本**（★段 0 のコミットの後に採った＝golden の 76 本を含む。prod は基点のまま） |

**読んだ設計書の節**＝`DES-005` §5.7（見出しを `grep` で確かめた＝784 行。冒頭の as-built の差し替え〔`CHANGE-217`〕を読んだ。本サブは振る舞いを変えないため、段 0 の golden を正とした）。

## 3. 段 0——安全網（prod を触る前にコミット `2bfccf4`）

### 3.1 golden の形（§5.2-1〜6 を写した。`M52-20` の「差し替えは `fetch` と記録の口だけ」に揃えた）

- **1 シナリオ＝操作の列。各手番の後に `{ step, dom, effects }` を 1 つ積む。**
  - `dom`＝`document.body` を木の順に 1 行ずつ（ダイアログ ・候補は Portal で body 直下へ出るため）。タグ ・`data-testid` ・`id` ・`type` ・`role` ・`aria-*`（label ・selected ・controls ・describedby ・labelledby ・pressed ・expanded ・checked ・modal ・live）・`data-state` ・`data-seq-section` ・`data-seq-stop` ・`tabindex` ・`placeholder` ・`href` ・`hidden` ・`for` ・`lang` ・`title` ・`data-locked` ・入力の値 ／ checked ・`option` の selected ・disabled ・focus と、自身の文言。**className は持たない。** Radix が振る id は値を伏せる（`<auto>`）。`svg` の中身は持たない。
  - **★CSS の `hidden` で隠した区画は、隠れていることだけ（`css-hidden`）を持ち、中身を書き出さない**（§5.2-1 からの追加）。タブのパネルは 5 枚とも常に DOM に在るため、全部を書くと 1 手番が約 600 行になり期待値が 15 MB を超える。**見えるか否かは振る舞いである**ので印は残し、中身はそのパネルを開いた手番と保存の本文（`fetch` の body）で見る。中にフォーカスがある区画は中身も書く。
  - `effects`＝**1 本の列に呼ぶ順で**：`fetch`（メソッド ・URL ・本文はキーを並べた形。配列の順はそのまま）・`invalidateQueries` のキー（実物の `QueryClient` を包む）・`sonner` の `toast.*` ・`history.pushState` ／ `replaceState` ／ `go`（離脱ガードの番人かどうかと、渡した state）・`location`（遷移の後）・`location.reload` ・`window.scrollTo` ・`console.warn`。
- **包み**＝本番と同じく `QueryClientProvider` → `PhysicalInputProvider` → `BrowserRouter` → `NavigationGuardProvider`。履歴は `/origin` → 編集画面の 2 枚を積み直し、`location.state` は react-router の形（`usr`）で載せる。fixture＝キャラ 2（キャラ固有状態あり ／ なし）・技 6（通常技 ・必殺技 ・ドライブインパクト ・前ステップ ・前ジャンプ）・タグ ・既存のコンボ（紐付きセットプレイ 0 ／ 2 件）。
- 比較は `toEqual` で丸ごと。期待値の更新＝`cd web && TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/features/combo/components/ComboEditor.golden.test.tsx`。88,811 行 ・6.6 MB（★`M52-17` の 2.7 MB より大きい。上の `css-hidden` の刈り込みの後の値）。
- 言語＝`react-i18next` をスタブにせず `@/lib/i18n` を読み、シナリオごとに `i18n.changeLanguage`。en は `new-initial-en` ・`new-wiring-save-en` ・`new-save-warning-en` ・`punish-adopt-success-en` ・`edit-initial-en` ・`edit-conflict-version-en` の 6 本（＋ ja 69 本）。
- キーボード＝**本部品は独自のキー処理を持たない**（下の群の ↑ は `EditorTabNav` の処理、順送りは `useFieldSequence`）。①**物理入力の通し**＝キーボードの割当を `localStorage` へ置き（`keyboardRecipeInput.test.tsx` の作法）、`fireEvent.keyDown` ／ `keyUp` を本物の時計で同時押しの窓（90 ms）の後まで待って流し、レシピを 2 手作って保存のキーで保存する（`physical-keyboard-recipe-and-save`）・レシピ 0 本で保存のキーが効かない（`physical-keyboard-save-blocked`）。②`user-event` のネイティブ操作（クリック ・打鍵 ・Tab）で 1 本（`keyboard-native-user-event`）。
- **落ち着かせ方**＝`act(setTimeout 0)` ×5 → 1 フレーム → ×5（`M52-17` の補いと同じ）。リアルタイムの重複検知はデバウンスが 300 ms なので、その手番だけ 350 ms 待つ（`debounce` の手番）。
- **シナリオ（75）**＝新規の初期表示（ja ・en ・URL のキャラ）／ 本物の子との結線（基本情報 → レシピ → 保存の本文 ・トースト ・一覧への遷移）／ レシピ 0 本の押せない理由 ／ 入力の検証の誤り（タブの件数）／ 仮登録 ／ 保存中の再入 ／ 保存後の警告（とどまる ・進む ・en）・保存後の警告のトースト ・id の無い応答 ・キャラの無い応答 ／ 400（重複のダイアログ ・欄の呼び名 3 形）・通信断 ・500 ／ 既存のセットプレイの紐付け（成功 ・失敗 ・外して付け直し）・セットプレイの同時登録 ／ 保存前のゴミ箱の重複（復元 ・警告つきの復元 ・復元の失敗 → キャンセル ・新しく作る〔警告あり ・なし〕・確認の失敗）／ リアルタイムの重複（新規 ・編集）／ キャラの切替（入力なし ・入力あり → 確定 ・取消 ・コピー）／ タブの移動の群（次 ・前 ・最後の欄の Enter ・↑）／ 離脱ガード（変更なし ・変更あり → とどまる ・離れる ・保存の後 ・編集）／ 確定反撃サーチからの登録（初期表示と固定の手 ・採用の成功〔ja ・en ・紐付けと保存後の警告の重なり〕・dash の固定の手とインパクト始動 ・キャラの不一致 ・採用の失敗 ・PC 版でない区分〔入力の誤りと重なる組を含む〕・ジャストパリィのタブと未知のレーン ・採用しない文脈 ・出発点〔保存 ・キャンセル〕）／ 編集（初期表示 ・PATCH ・PUT の確認と取消 ・起き攻めの有利の変更 → 引き継ぎ〔確定 ・取消 ・その後の PUT〕・暗黙の引き継ぎ ・`setups` の無い行 ・保存後の警告 ・競合〔版の不一致 → 読み込み直す ・閉じる ・en ／ 404 → 新しく登録 ・一覧へ〕・本登録への昇格）／ コピー（保存 ・技の無いステップ）／ 物理入力 2 本 ・ネイティブ操作 1 本。

### 3.2 通っていない分岐の処遇の表（`--coverage` で実測。分ける前の実装 ・既存の 3 本 ＋ golden）

段 0 の初版（シナリオ 62）の直後に測った値＝**行 369/377 ・分岐 365/409**。通っていない腕 44 のうち 23 は到達できたので足した（足したシナリオ＝`new-validation-400-fields` ・`new-save-response-without-character` ・`new-trash-create-new-no-warnings` ・`edit-save-warning` ・`edit-realtime-duplicate` ・`edit-put-no-setups-key` ・`edit-knockdown-cancel` ・`copy-step-without-move` ／ 既存のシナリオへ足した手番＝`tabs-and-nav` の最後の欄の Enter と基本情報での ↑ ・`new-character-change-clean` の同じキャラの選び直し ／ fixture へ足した値＝既存のコンボのマス数 2 欄 ・開始残量 2 欄 ・ドライブダメージ ・復元の応答の id の欠け）。

足した後＝**行 376/377 ・分岐 388/409 ・関数 97/98**。残る 21 腕と未通過の 1 行 ・1 関数:

| 行（基点） | 分岐 | 処遇 | 理由 |
|---|---|---|---|
| 197 ・203 | `(punishState?.opponentMoveId ?? 0)` ・`punishSelfCharacterId` の `?? 0` の右 | **到達できない** | 直前の `Number.isInteger(…)` が真なら値は数で、`??` の右は評価されない |
| 345 ・352 | `if (panel)` の偽 | **到達できない** | パネルは見せるタブすべてで常に DOM に在り、移る先は見せるタブだけ |
| 396 | 固定の手の事前入力で `steps.length !== 0` の真 | **到達できない** | 固定の手は新規 ・確定反撃の文脈だけで、レシピは空で始まる。技の一覧が届く前にはレシピへ手を足せない（事前入力は一覧が届いた時点に 1 回） |
| 477 | `punishHitType ?? null` の右 | **到達できない** | `punishGuardType` が非 null なら `punishHitType` はそのタブの区分に入っている（非 null） |
| 484 | `punishHitTypeForGuard(…) ?? null` の右 | **到達できない** | タブは既知の値に絞られている（未知なら `punishGuardType` が null） |
| 647 | 再入ガードの真 | **到達できない** | 保存中は画面の保存が disabled、物理の保存は `canSave` を見る（どちらも `isMutating` を含む）。golden の `new-saving-and-reentry` は押しても届かないことを固定している |
| 718 ・739 | `proceedSave` の `initial && initialKey` の偽と、その先の `runCreate()` | **到達できない** | `proceedSave` は編集でだけ呼ばれ、編集は `initial` を持つ |
| 1004 | `runPut` の `!initial` の真 | **到達できない** | PUT の確認は編集でだけ開く |
| 1154 | `pendingCharacterId != null` の偽 | **到達できない** | 確認のダイアログはその値が非 null のときだけ開く |
| 1452 ・1457 ・1506 ・1514 | `onOpenChange(open)` の `open` が真の腕 | **到達できない** | 制御された開閉で、Radix は開く側を呼び手の trigger からしか呼ばない（trigger が無い） |
| 1542 | 警告のダイアログの `validationResult ?? undefined` の右 | **到達できない** | ダイアログは警告を持つ保存の結果を `setValidationResult` した後にだけ開く |
| 1803 | `nullIfEmpty` の `s == null` | **到達できない** | フォームの値は全欄が文字列（`initialBasic` が null を "" へ読み替える） |
| 1812 ・1820 | `Number.isFinite(n)` の偽 | **到達できない** | 数値の欄は `type="number"` で、有限でない文字列（`1e999` を試した）は空へ落ちる |
| 1886 ・1896 | 停止点の中にフォーカスを受ける要素が無い（次の停止点へ進む） | **足すほどでない** | 今の画面では先頭 ・末尾の停止点がどれも入力欄で、飛ばす並びに届かない（確定反撃の文脈でヒット種別の欄が全数 disabled になる停止点は中ほどにある） |
| 1762（関数） | `formDirtyKey` の id の並べ替えの比較関数 | **足すほどでない** | 既存のセットプレイの紐付けが 2 件以上のときだけ呼ばれる。紐付けの有無で離脱ガードが変わることは golden（`new-add-setup-and-cancel` ・紐付けの 2 本）が見ている |

### 3.3 呼ぶ順の入れ替え（段 1 の前・基点の実装で。`M52-overview` §4-10 ・§4-11）

1 か所ずつ書き換えて golden を回し、scratchpad の控えから `cp` で戻した（`cmp` で同一を確認）。**最後の表は最終の golden（76 本）で取り直したもの**（初版の素通りで入力を 2 本足した＝下の #1 ・#3）。

| # | 入れ替え | 結果 | 判定 |
|---|---|---|---|
| 1 | `onSave` の 2 つの門（入力の検証 ↔ PC 版の区分） | 初版は**緑** → **入力を足して赤 1 本** | 両方に当たる入力でだけ差が出る ⇒ `punish-not-pc-hit-type-and-invalid` を足した（期待値は基点の実装で作った） |
| 2 | `handleSaveSuccess` の dirty を落とす位置を id の検査の後へ | **赤 1 本**（`new-save-no-id`） | 観測できる |
| 3 | `runCreate` の保存後の警告のトーストを紐付け ・採用の後へ | 初版は**緑** → **入力を足して赤 1 本** | 警告と紐付け（か採用）が重なる入力でだけ差が出る ⇒ `punish-adopt-with-linked-setup-and-warnings` を足した |
| 4 | `handleSaveSuccess` の確定反撃の無効化を遷移先の計算の前へ | 緑 | **原理的に観測できない**（遷移先の計算は副作用の無い式。`E-872`） |
| 5 | `handleError` の競合の分岐 ↔ 検証の分岐 | 緑 | **原理的に観測できない**（`classifySaveError` の kind は 1 つで、2 つの分岐は排他） |
| 6 | `applyCharacterChange` の setter の並び（basic ↔ steps） | 緑 | **原理的に観測できない**（同じハンドラの中の state の更新。React 18 の自動のまとめ） |
| 7 | JSX のリアルタイムの重複警告 ↔ タブ列 | **赤 2 本** | 観測できる |
| 8 | 固定の手の事前入力の effect の中の setter の並び | 緑 | **原理的に観測できない**（同じ effect の中の state の更新） |
| 9 | 作成の後の段（紐付け ↔ 確定反撃の採用） | **赤 1 本** | 観測できる（#3 で足した入力） |
| 10 | JSX のダイアログの並び（起き攻めの有利の引き継ぎ ↔ PUT の確認） | 緑 | **原理的に観測できない**（Portal は開いた時点で body の末尾へ出る。2 つが同時に開くことは無い） |
| 11 | **分けた後に親が決める順**＝JSX のパネルの並び（基本情報 ↔ レシピ） | **赤 75 本** | 観測できる |
| 12 | **分けた後に親が決める順**＝保存の行の中（仮登録のトグル ↔ キャンセル） | **赤 75 本** | 観測できる |
| 13 | **分けた後に親が決める順**＝検証の一覧 ↔ 押せない理由の箱 | **赤 10 本** | 観測できる |
| 14 | effect の並び（タブを戻す effect をヒット種別の effect の後へ） | 緑 | **原理的に観測できない**（互いの結果を読まない別の state の effect。どの入力でも同じ値になる） |

`build-errs`（`error TS` ・`SyntaxError` ・`Transform failed` ・`build failed`）は 14 本とも 0。最後に `cmp <控え> ComboEditor.tsx` → 同一（`SAME`）、`git status --short` は空（段 0 はコミット済み）。

### 3.4 段 0 の 3 回（基点の実装）

```bash
pnpm exec vitest run src/features/combo/components/ComboEditor.golden.test.tsx  # ×3
# run1 EXIT=0  Tests 76 passed (76)  warn=0
# run2 EXIT=0  Tests 76 passed (76)  warn=0
# run3 EXIT=0  Tests 76 passed (76)  warn=0
```

警告（`act` ・key ・stderr）は 0 行（`grep -ciE "warning|not wrapped in act|stderr"` → 0）。テストの中でも `console.error` を集めて空であることを主張している。

## 4. 道具

新規の依存は 0（`@vitest/coverage-v8` 4.1.12 は `M52-16` が入れたもの）。

## 5. 段 1——分割（`393acdf`）と前後の比較

### 5.1 切れ目（名前と形は推測で置いた＝§9.2）

置き場は §9.4-1 の決定＝(a)。境目は変更の履歴の集まり方（保存 `M22` ・`M24` ／ 保存前の重複 `M23-09` ／ 競合 `M22-04` ／ 確定反撃 `M43-10`〜`M43-15` ／ タブ `M24-12` ・`M44-03` ・`M48-02` ／ キャラの切替 `CHANGE-036` ・`M24-01`）で引いた。

| 新しい単位 | 置き場（`features/combo/` 以下） | 中身（書き順を変えずに移した） |
|---|---|---|
| `useComboEditorPunishContext` | `hooks/` | `location.state` の読み取り ・`adoptsAfterCreate` ・固定の手の解釈 |
| `useComboEditorFormState` | `hooks/` | 既定キャラの解決と採り直しの effect ・basic ・レシピとその防壁 ・技 ・キャラ固有状態の定義 ・同時登録 ／ 紐付けのセットプレイ |
| `useComboEditorTabs` | `hooks/` | 開いているタブ ・見せるタブ ・消えたら戻す effect ・下の群での移動とフォーカス |
| `useComboEditorDirtyGuard` | `hooks/` | 離脱ガードの基準値 ・固定の手の事前入力の effect ・ガードの 3 フック ・キャンセル |
| `useComboEditorSaveState` | `hooks/` | 保存の流れの state（確認 ・検証の結果 ・競合 ・保存前の重複 ・再入ガード）・要求 7 つ ・タグの作成 ・押せる条件と保存中の表示 |
| `useComboEditorStarter` | `hooks/` | 識別キーの初期値 ・保存する始動技 ・確定反撃のタブからのヒット種別の effect |
| `useComboEditorRealtimeDuplicate` | `hooks/` | リアルタイムの重複検知 |
| `useComboEditorCharacterChange` | `hooks/` | キャラ変更の確認の state ・切替 ・確定 ・取消 |
| `createComboEditorSaveFlow` ＋ `SaveFlowContext` ・`SaveFlow` | `comboEditorSaveFlow.ts` | 段を組む ・押してから送るまで（`onSave` ・`proceedSave` ・引き継ぎの確認）・更新の要求（PATCH ・PUT） |
| `createSaveCompletion` | `comboEditorSaveCompletion.ts` | 遷移先 ・保存の成功 ・紐付けだけが落ちた経路 |
| `createTrashCheckHandlers` | `comboEditorTrashCheck.ts` | 保存前の重複の確認 ・復元 ・新しく作る ・キャンセル（**Plan に無かった 1 点**。作成の流れが 170 行で目安を超えたため分けた＝§5.2-10） |
| `createRunCreate` | `comboEditorCreateFlow.ts` | 作成の要求と、作成の後の段 |
| `createSaveErrorHandlers` | `comboEditorSaveErrors.ts` | 競合のダイアログの 3 つの道 ・保存の失敗の振り分け |
| 純粋な関数 | `comboEditorForm.ts` ・`comboEditorPayload.ts` ・`comboEditorFieldLabel.ts` ・`comboEditorPanelFocus.ts` | 初期値 ・離脱ガードのキー ・入力の有無 ・警告を落とす ・文字列の欄 ／ 保存の本文と重複検知の入力（閉包をやめ、`ComboEditorPayloadSource` を受ける）／ 欄の呼び名 ／ パネルのフォーカス先 |
| 定数 | `comboEditorConstants.ts` | `SAVE_BLOCKED_EMPTY_RECIPE_KEY` ・`SAVE_BLOCKED_REASON_ID`（入口が同じ名前で再 export） |
| 描画の区画 | `components/ComboEditorTabList.tsx` ・`ComboEditorFieldsPanel.tsx` ・`ComboEditorRecipePanel.tsx` ・`ComboEditorSaveRow.tsx` ・`ComboEditorDialogs.tsx` ・`SaveWarningConfirmDialog.tsx` | タブ列 ／ 入力のパネル（`renderFieldsPanel` を部品にした）／ レシピのパネル ／ 押せない理由 ＋ 保存の行 ／ 確認 ・競合 ・重複 ・キャラ変更のダイアログ ／ 保存後の警告のダイアログ（呼び名の計算と `ModalPresenceMarker` ごと） |
| `ComboEditor`（残り） | `components/ComboEditor.tsx`（パス不変） | Props ・フックの組み立て ・区画の並び ・再 export |

- **切り出しは基点の行の範囲をそのまま書き出した**（scratchpad の生成スクリプト。`sed` の代わりに行番号で切り、字下げだけを整えた）。閉包の参照だけを置き換えた＝本文の組み立ては引数（`buildCreatePayload(c)` 等）、段の間の呼び出しは `flow.`（呼ぶのはイベントの時点なので、組む順に依らない）。
- **effect と、effect を持つフックの呼ぶ順は元のまま**＝既定キャラの採り直し → タブを戻す → 固定の手の事前入力 → 要求のフック → ヒット種別 → 重複検知（`useCheckDuplicate`）。`useState` ・`useMutation` の宣言の位置は変わった（同じ部品のフックの列の中の位置で、外からは観測できない）。
- **★`SaveWarningConfirmDialog` は遷移先が null のときも描かれ、自分で null を返す**（呼び名の計算は元と同じく毎回の描画で走る。条件を親に残すと `!pendingNavigateTo` の腕が死ぬ）。分岐の数はこの 1 つ（`if (!pendingNavigateTo) return null`）だけ増え、合計の複雑度が 242 → 243 になった。
- **`export` は名前と型を変えていない**（`ComboEditor` ・`SAVE_BLOCKED_EMPTY_RECIPE_KEY` ・`SAVE_BLOCKED_REASON_ID`。定数 2 つは `export { … } from` の再 export で、リテラルの型のまま）。既存の 3 本の `vi.mock`（`./ComboEditorBasicFields` ・`./RecipeBuilder` ・`../api` ほか）も既存のテストの import も **1 行も直していない**（子のパスを動かしていない。切り出した部品 ・フックは同じモジュールを import するので、差し替えはそのまま効く）。
- 新しく書いた TSDoc ・コメントに識別子は書いていない（§4-8）。

### 5.2 前後の比較（§4.3）

| # | 見るもの | 前 | 後 | 判定 |
|---|---|---|---|---|
| 1 | Vitest ・E2E ・`go test` ・golden | §2（基準値） | §7 | §7 |
| 2 | `export` の名前と型 | 上の 3 つ | 同じ | 同じ |
| 3 | 移したコードを指す注記 | — | §5.4 | 走査済み |
| 4 | `scc` ・関数 ・部品 ・行のカバレッジ | §5.3 | §5.3 | 表 |
| 6 | 守られていない分岐 | §3.2 | 段 1 で新しく到達可能になった分岐は無い（未通過の 21 腕が移った先に同じ数だけ残る） | — |
| 7 | 識別子 | `check-code-doc-refs.sh` EXIT=0 ／ `--dump` 831 行（段 0 のコミットの後） | EXIT=0 ／ `diff` → **差 0** | 同じ |
| 10 | 段 0 の golden | 76/76 | **76/76（期待値を再生成していない。`testdata/` は段 1 のコミットに入っていない）** | 差 0 |
| — | className（`className=` の属性の式） | 21 | 21 ・`diff` → 差 0 | 同じ |
| — | testid（`data-testid=` ・`testIdPrefix=`。静的 ・テンプレートとも） | 7 | 7 ・`diff` → 差 0 | 同じ |
| — | ロケールのキー（`t("…")` ・`t(定数` ・キーの文字列） | 54 | 54 ・`diff` → 差 0 | 同じ |

多重集合の式（前は scratchpad へ写した基点のファイル、後は §5.1 の 25 ファイルを `cat` でまとめたもの）:

```bash
grep -oE 'className=("[^"]*"|\{`[^`]*`\}|\{[^}]*\})' <files> | sort
grep -oE 'data-testid=\{?["`][^"`]+["`]|testIdPrefix=\{?["`][^"`]+["`]' <files> | sort
grep -oE 't\(["`][^"`]+["`]|t\([A-Z_]+[^a-z]|"(comboEditor|common|help|trash|conflict)\.[A-Za-z.]+"' <files> | sort
```

### 5.3 複雑度 ・行数 ・行のカバレッジ（前 → 後）

`scc` 3.7.0（Complexity / Lines / Code）:

| ファイル（`features/combo/` 以下） | 前 | 後 |
|---|---|---|
| `components/ComboEditor.tsx` | 242 / 1,899 / 1,286 | **3 / 199 / 158** |
| `components/ComboEditorDialogs.tsx` | — | 16 / 137 / 116 |
| `components/ComboEditorSaveRow.tsx` | — | 4 / 121 / 97 |
| `components/SaveWarningConfirmDialog.tsx` | — | 2 / 101 / 86 |
| `components/ComboEditorRecipePanel.tsx` | — | 8 / 88 / 79 |
| `components/ComboEditorTabList.tsx` | — | 2 / 87 / 64 |
| `components/ComboEditorFieldsPanel.tsx` | — | 1 / 70 / 55 |
| `comboEditorSaveFlow.ts` | — | 20 / 277 / 228 |
| `comboEditorForm.ts` | — | 39 / 258 / 156 |
| `comboEditorPayload.ts` | — | 7 / 185 / 136 |
| `comboEditorSaveCompletion.ts` | — | 26 / 114 / 74 |
| `comboEditorCreateFlow.ts` | — | 13 / 100 / 84 |
| `comboEditorSaveErrors.ts` | — | 9 / 96 / 56 |
| `comboEditorTrashCheck.ts` | — | 7 / 90 / 57 |
| `comboEditorFieldLabel.ts` | — | 3 / 62 / 36 |
| `comboEditorPanelFocus.ts` | — | 4 / 24 / 17 |
| `comboEditorConstants.ts` | — | 0 / 13 / 2 |
| `hooks/useComboEditorSaveState.ts` | — | 7 / 138 / 100 |
| `hooks/useComboEditorFormState.ts` | — | 15 / 128 / 91 |
| `hooks/useComboEditorStarter.ts` | — | 20 / 105 / 74 |
| `hooks/useComboEditorPunishContext.ts` | — | 18 / 103 / 66 |
| `hooks/useComboEditorCharacterChange.ts` | — | 5 / 87 / 65 |
| `hooks/useComboEditorDirtyGuard.ts` | — | 8 / 84 / 57 |
| `hooks/useComboEditorTabs.ts` | — | 6 / 70 / 44 |
| `hooks/useComboEditorRealtimeDuplicate.ts` | — | 0 / 23 / 16 |
| 合計 | 242 / 1,899 / 1,286 | **243** / 2,760 / 2,014（import ・型 ・props の受け渡し ・返り値で行が増えた。複雑度の +1 は §5.1 の注） |

TS の「Complexity 60 超 または Lines 600 超」の表から本ファイルは外れる。分けたファイルはどれも当たらない（最大は `comboEditorForm.ts` 39 ／ `comboEditorSaveFlow.ts` 277 行）。

関数 ・部品（`fnlines.js`。行数 ・自身の複雑度 ・内側込み。10 行以上のもの）:

| 前 | 行数 | 自身 | 内側込み |
|---|---|---|---|
| `ComboEditor`（本体） | 1,423 | 63 | 173 |
| `initialBasic` | 136 | 23 | 23 |
| `onSave` ・`runCreate`（中の `onSuccess:` 59 ・自身 16）・`handleSaveSuccess` | 73 ・69 ・52 | 12 ・2 ・17 | 12 ・17 ・17 |
| `buildPatchPayload` ・`buildCreatePayload` ・`renderFieldsPanel` ・`visibleTabs.map` の関数 ・`handleTrashRestore` ・`checkInput`（`useMemo`）・`handleError` ・`proceedSave` | 41 ・39 ・33 ・32 ・31 ・30 ・28 ・24 | 2 ・3 ・3 ・3 ・1 ・3 ・6 ・4 | 2 ・4 ・3 ・3 ・4 ・4 ・7 ・4 |
| `fieldLabel` ・`runCreateWithTrashCheck` ・`formDirtyKey` ・`runPut` ・`buildCheckDuplicateInput` ・`runPatch` ・`initialKey` ・`punishDerivedHitType` ・`isFormDirty` ・`applyCharacterChange` ・`dropAnchoredStarterIssue` ・`handleCharacterChange` ・採り直しの effect | 19 ・18 ・16 ・14 ・14 ・12 ・12 ・12 ・12 ・12 ・10 ・10 ・10 | 4 ・4 ・1 ・4 ・1 ・1 ・4 ・6 ・4 ・1 ・2 ・3 ・4 | 同じ（採り直しの effect は 5） |

| 後 | 行数 | 自身 | 内側込み |
|---|---|---|---|
| `ComboEditor` | 145 | 5 | 5 |
| `initialBasic`（移しただけ） | 136 | 23 | 23 |
| `createSaveEntry` ・`createSaveCompletion` ・`createRunCreate` ・`createSaveErrorHandlers` ・`createTrashCheckHandlers` ・`createUpdateRequests` ・`createComboEditorSaveFlow` | 125 ・104 ・88 ・86 ・80 ・32 ・13 | 1 ・1 ・1 ・1 ・1 ・1 ・1 | 15 ・19 ・17 ・7 ・7 ・4 ・1 |
| `useComboEditorSaveState` ・`useComboEditorFormState` ・`useComboEditorPunishContext` ・`useComboEditorStarter` ・`useComboEditorCharacterChange` ・`useComboEditorTabs` ・`useComboEditorDirtyGuard` ・`useComboEditorRealtimeDuplicate` | 105 ・96 ・91 ・79 ・64 ・60 ・56 ・16 | 11 ・2 ・20 ・4 ・1 ・1 ・1 ・1 | 11 ・11 ・21 ・14 ・4 ・5 ・5 ・1 |
| `ComboEditorDialogs` ・`ComboEditorSaveRow` ・`SaveWarningConfirmDialog` ・`ComboEditorTabList` ・`ComboEditorRecipePanel` ・`ComboEditorFieldsPanel` | 99 ・97 ・84 ・70 ・55 ・44 | 10 ・6 ・6 ・1 ・7 ・3 | 14 ・6 ・6 ・3 ・7 ・3 |
| 中の関数（`onSave` 73 ・`runCreate` 69 ・`onSuccess:` 59 ・`handleSaveSuccess` 52 ・`buildPatchPayload` 47 ・`buildCreatePayload` 42 ・`buildRealtimeCheckInput` 33 ほか） | 元と同じ（閉包をやめた関数は宣言の数行だけ伸びた） | 元と同じ | 元と同じ |

**§5.2-8 の目安（150 行超 または 自身 30 超）に当たるもの＝0。** 最大は `ComboEditor` 145 行 ・自身の複雑度 `initialBasic` 23（分割の前から外れていた。中身は 1 行も変えていない）。**★途中で 2 度外れた**＝作成の流れ（`createRunCreateFlow` の初版）が 170 行、入口が 152 行になった。前者は保存前の重複の 4 つの手続きを `comboEditorTrashCheck.ts` へ移し（88 ・80 行）、後者は保存の流れへ渡す引数を 3 行に詰めて 145 行にした。

行のカバレッジ（既存の 3 本 ＋ golden。v8 の json から、文の始まりの行 ・分岐の腕 ・関数を数えた）:

| | 前（`ComboEditor.tsx` 1 本） | 後（分けた 25 ファイルの合計） |
|---|---|---|
| 行 | 376/377 | 426/427（未通過は前後とも固定の手の事前入力の `return` の 1 行） |
| 分岐の腕 | 388/409 | 388/409（**未通過の 21 腕は前後で同じもの**。移った先＝`comboEditorForm.ts` 3 ・`comboEditorPanelFocus.ts` 2 ・`comboEditorSaveFlow.ts` 3 ・`ComboEditorDialogs.tsx` 4 ・`SaveWarningConfirmDialog.tsx` 1 ・`useComboEditorCharacterChange.ts` 1 ・`useComboEditorDirtyGuard.ts` 1 ・`useComboEditorPunishContext.ts` 2 ・`useComboEditorStarter.ts` 2 ・`useComboEditorTabs.ts` 2） |
| 関数 | 97/98 | 118/119（未通過は前後とも `formDirtyKey` の並べ替えの比較関数） |

ファイルごと: `ComboEditor.tsx` 行 18/18 ・分岐 8/8 ／ `comboEditorCreateFlow.ts` 29/29 ・24/24 ／ `comboEditorTrashCheck.ts` 30/30 ・12/12 ／ `comboEditorSaveCompletion.ts` 28/28 ・37/37 ／ `comboEditorSaveErrors.ts` 25/25 ・12/12 ／ `comboEditorPayload.ts` 13/13 ・16/16 ／ `useComboEditorFormState.ts` 25/25 ・20/20 ／ `useComboEditorSaveState.ts` 25/25 ・16/16 ／ 残りは上の「移った先」のとおり。

### 5.4 移したコードを指していた注記（4 系統）

| 系統 | 走査 | 結果 |
|---|---|---|
| (1) 旧位置 `ComboEditor.tsx:<行>` | リポジトリ全体を `grep` | コード ・テスト ・spec ・スクリプトに 0 件。`docs/` の歴史記録（設計伝達レポート ・完了報告 ・レビュー ・followup 等 30 ファイル以上）＝書き換えない（`followup-backlog.md` は 1 文字も編集しない＝`D-838`） |
| (2) 前提の語（`buildCreatePayload` ・`buildPatchPayload` ・`formDirtyKey` ・`handleSaveSuccess` ・`runCreateWithTrashCheck` ・`saveInFlightRef` ・`renderFieldsPanel` ほか） | `web/src` ・`web/e2e` ・`internal` ・`cmd` ・`scripts` | 分けたファイルの外＝`useStartPositionInput.ts` 24 ・`customStateHandlers.ts` 58 ・`ComboEditor.test.tsx` 800 ・`e2e/combo-crud.spec.ts` 80 ・`e2e/m12-06` 13（関数は名前のまま在る＝正しい）／ `features/setup/` の同名の関数（別の画面の別の実装）。**2 件を直した**＝`schema.ts` 17 ・`editorTabs.ts` 68（`buildCreatePayload()` の呼び出しの形 → 置き場 `comboEditorPayload.ts` を添えた）。`constants/api-error.ts` 139 は `M45-04` までの歴史＝正しい |
| (3) 素のファイル名の前後 | 同上で `ComboEditor.tsx` | `lib/theme-color-map.ts` 150 の `where`＝**直した**（`hover:bg-secondary/80` を持つのは保存後の警告の「とどまる」だけ＝`SaveWarningConfirmDialog.tsx#hover`。テストは `where` を読まない）。`constants/api-error.ts` 139 は歴史 |
| (4) `docs/design/` の `<pkg>/<file>` | `grep -rn "ComboEditor" docs/design` | **パスを指す行は 0**（`05-screen-design.md` 1003 行が部品名 `ComboEditor` を書くだけ＝部品は残っている） |

**移したコメントの中で、指す先が変わった 5 か所は同じ手番で直した**＝`useComboEditorDirtyGuard.ts`「上の 4 つの useState」→「フォームの state(useComboEditorFormState)の 4 つの useState」・「(上の useEffect)」→「(useComboEditorFormState の useEffect)」／ `useComboEditorCharacterChange.ts`「(上の useEffect を参照)」→「(useComboEditorFormState の useEffect を参照)」／ `SaveWarningConfirmDialog.tsx`「本ファイルはレシピ入力面と同じツリーに居る」→「本ダイアログ（`ComboEditor` が描く）は…」／ `comboEditorSaveErrors.ts`「本コンポーネントの初期化は」→「この画面(ComboEditor とそのフック)の初期化は」。入口の「(renderFieldsPanel)」は部品名 `ComboEditorFieldsPanel` へ直した。その他の「下の ・上の ・ここ ・直前 ・直後 ・上記」は、同じファイルの中か画面の並びを指していて今も正しい（`grep` で全 37 件を読んだ）。

★段 1 のコミットの本文は「注記 4 か所」と書いたが、正しくは**移したコメントの中 6 か所 ＋ 範囲の外のコメント 2 か所 ＋ `where` 1 か所**である（本表が正）。

### 5.5 変更統計（`E-225`。`git diff --stat 09731da`。段 1 の後）

```
 web/src/features/combo/comboEditorConstants.ts     |    13 +
 web/src/features/combo/comboEditorCreateFlow.ts    |   100 +
 web/src/features/combo/comboEditorFieldLabel.ts    |    62 +
 web/src/features/combo/comboEditorForm.ts          |   258 +
 web/src/features/combo/comboEditorPanelFocus.ts    |    24 +
 web/src/features/combo/comboEditorPayload.ts       |   185 +
 .../features/combo/comboEditorSaveCompletion.ts    |   114 +
 web/src/features/combo/comboEditorSaveErrors.ts    |    96 +
 web/src/features/combo/comboEditorSaveFlow.ts      |   277 +
 web/src/features/combo/comboEditorTrashCheck.ts    |    90 +
 .../combo/components/ComboEditor.golden.test.tsx   |  1250 +
 web/src/features/combo/components/ComboEditor.tsx  |  1892 +-
 .../combo/components/ComboEditorDialogs.tsx        |   137 +
 .../combo/components/ComboEditorFieldsPanel.tsx    |    70 +
 .../combo/components/ComboEditorRecipePanel.tsx    |    88 +
 .../combo/components/ComboEditorSaveRow.tsx        |   121 +
 .../combo/components/ComboEditorTabList.tsx        |    87 +
 .../combo/components/SaveWarningConfirmDialog.tsx  |   101 +
 .../components/testdata/combo-editor.golden.json   | 88811 +++++++++++++++++++
 web/src/features/combo/editorTabs.ts               |     2 +-
 .../combo/hooks/useComboEditorCharacterChange.ts   |    87 +
 .../combo/hooks/useComboEditorDirtyGuard.ts        |    84 +
 .../combo/hooks/useComboEditorFormState.ts         |   128 +
 .../combo/hooks/useComboEditorPunishContext.ts     |   103 +
 .../combo/hooks/useComboEditorRealtimeDuplicate.ts |    23 +
 .../combo/hooks/useComboEditorSaveState.ts         |   138 +
 .../features/combo/hooks/useComboEditorStarter.ts  |   105 +
 web/src/features/combo/hooks/useComboEditorTabs.ts |    70 +
 web/src/features/combo/schema.ts                   |     2 +-
 web/src/lib/theme-color-map.ts                     |     2 +-
 30 files changed, 92721 insertions(+), 1799 deletions(-)
```

**新規のファイル 26 本はすべて `+` だけ**（deletions を持つのは既存の 4 本だけ＝入口 ・注記 2 ・`where` 1）。

## 6. 破壊確認（指示書 §4.4。段 1 の後のコードで。1 か所ずつ壊し、scratchpad の控えから `cp` で戻した）

| # | 壊したもの | 結果（golden ＋ 既存の 3 本＝235 本） |
|---|---|---|
| 1 | **分けた後に親が決める順**＝入口のパネルの並び（基本情報 ↔ レシピ） | EXIT=1 ・**75 failed** / 235（golden のシナリオすべて） |
| 2 | 切り出したフックの分岐＝`useComboEditorDirtyGuard` の `handleCancel` の `if (returnTo)` を反転 | EXIT=1 ・**8 failed**（golden 6 ＝キャンセルのシナリオ ・既存 2＝「保存の隣のキャンセルが navigate(-1) を呼ぶ」・「★M43-14: キャンセルは戻り先をそのまま使う」） |
| 3 | 切り出した関数の分岐＝`createSaveCompletion` の暗黙の引き継ぎのトーストの条件から `implicitCarry &&` を外す | EXIT=1 ・**2 failed**（`edit-knockdown-carry` ・`edit-knockdown-carry-then-put`） |

3 本とも **`error TS` ・`SyntaxError` ・`Transform failed` ・`build failed` の行は 0**（赤は比較の失敗）。差の抜粋（golden の差分。`+` が壊した後）：

```
# 1（パネルの並び）: レシピのパネルが基本情報のパネルより前に出る ・取りに行く順も変わる
+       "        <div data-testid=\"combo-editor-panel-recipe\" id=\"combo-editor-panel-recipe\" role=\"tabpanel\" aria-label=\"レシピ\" css-hidden>",
-         "url": "/api/tags",
+         "url": "/api/characters/1/command-index",
# 2（キャンセルの分岐）: 履歴を戻る代わりに空の戻り先へ置き換わる
-         "delta": -2,
-         "ev": "history.go",
+         "ev": "history.replaceState",
# 3（引き継ぎのトースト）: 明示の引き継ぎでも暗黙の引き継ぎの文言が出る
-           "保存しました",
+           "紐づくセットプレイ 2 件を引き継ぎました。必要に応じて内容を確認してください。",
```

戻した後に `cmp` で 3 ファイルとも控えと同一（出力 `restored` ×3）。そのときの `git status --short`（逐語。段 1 はコミット済み）は**空**（何も出力されない）。

## 7. テスト（段 (ii)）

（Phase A の終わりに回した記録を §7 に、取り込みでソースを変えたときは §11.2 に差し替えの記録を置く）

段 1（`393acdf`）の後に、出力を全量ファイルへ落として回した（パイプで切っていない）。

```bash
S=<scratchpad>
(cd web && pnpm install --frozen-lockfile > $S/install-after.txt 2>&1; echo "EXIT=$?")   # EXIT=0
go test -count=1 ./... > $S/go-after.txt 2>&1; echo "EXIT=$?"                             # EXIT=0
grep -cE "^(--- FAIL|FAIL)" $S/go-after.txt                                               # 0（ok 72 行）
make test-go-debug > $S/godebug-after.txt 2>&1; echo "EXIT=$?"                            # EXIT=0
grep -cE "^(--- FAIL|FAIL)" $S/godebug-after.txt                                          # 0（ok 73 行）
make test-web > $S/web-after.txt 2>&1; echo "EXIT=$?"                                     # EXIT=0
#  Test Files  308 passed (308)
#       Tests  4500 passed (4500)        （基準値 308 / 4,500 と同じ＝段 1 はテストを足していない）
(cd web && pnpm build > $S/build-after.txt 2>&1; echo "EXIT=$?")                          # EXIT=0
(cd web && pnpm lint > $S/lint-after.txt 2>&1; echo "EXIT=$?")                            # EXIT=0（tsc --noEmit）
(cd web && pnpm typecheck:e2e > $S/tce2e-after.txt 2>&1; echo "EXIT=$?")                  # EXIT=0
```

E2E の全数（build を含むターゲットは、これを回している間に回していない）:

```bash
make e2e > $S/e2e-after.txt 2>&1; echo "EXIT=$?"                                          # EXIT=0
#  595 passed (10.2m)     grep -c "✘" → 0        （前 595 passed ＝同じ）
```

常設の検査は §11.3。

## 8. 判断したこと ・推測で進めた点 ・段 0 で固定した怪しい振る舞い

- **推測**: 部品 ・フック ・ファイル ・テスト ・期待値の名前と置き場（§9.2）。保存の流れを「フック」ではなく「毎回の描画で組む関数」（`create…`）にしたこと（中でフックを呼ばず、段の間に循環の参照がある＝作成 ↔ 保存前の重複 ↔ 競合の「新しく登録」）。golden で CSS の `hidden` の区画の中身を書かないこと（§3.1）。
- **state の宣言の位置**＝`useState` ・`useMutation` は、使う段のフックへ集めた（同じ部品のフックの列の中の位置が変わるだけで、外からは観測できない）。**effect の順は保った**（§5.1）。
- **閉包をやめた関数**＝本文の組み立て 4 つは、元は描画の値を閉包で読んでいた。いまは呼び手が毎回の描画の値を渡す（中の書き順は 1 行も変えていない）。
- **段 0 で固定した怪しい振る舞い＝なし。** 検討した 2 点＝(a) 保存前のゴミ箱の重複のダイアログで「新しく作る」を選ぶと、保存後の警告から `VAL-C14` だけが落ち、未知のコード（`VAL-X99`）は残る（`new-trash-create-new`）＝ダイアログで既に告げた重複を二度告げないという作成時の注記どおり ／ (b) 保存後の警告で留まる分岐（`new-save-warning-*`）では、保存の時点で離脱ガードの番人を `history.go(-1)` で下ろす＝保存は成立しており dirty を落とすという注記どおり（留まった後に何も変えずにキャンセルしても確認は出ない）。

## 9. 設計伝達レポートへ渡すもの（§7.4）

設計伝達レポートに書く（§1＝前後の数 ・golden の差 ・多重集合の差 ・怪しい振る舞い ・常設 golden の行の原稿 ・設計書の `<pkg>/<file>` の行 ／ §4＝§5.2 の型に足すこと）。

## 10. ■ 併せて更新が要るもの

- **CHANGE 番号の消費**＝なし（本サブは CHANGE を起票しない）
- **マイグレの連番**＝なし
- **版を上げた文書**＝なし
- **`M52-overview` §6 の常設の golden の行**＝設計卓が受理の手番で足す（原稿は設計伝達レポート §1）
- **`docs/design/` の `<pkg>/<file>` の行**＝なし（§5.4 (4)）
- **`docs-map.md` ・`code-facts.md`**＝再生成しない（設計卓＝`D-979`）

（実施の状態＝索引行の追記 ・検査の結果は Phase D の後に §11.3 へ書く）

## 11. Phase B〜D（レビュー ・取り込み ・記録）

### 11.1 Phase B（レビュー）

fresh subagent（fork ではない）が `docs/progress/m52-18-review.md` を作った。指摘＝**高 2 ・中 2 ・低 4**（チェックリスト §6 の重大 0）。再レビューの往復＝0 回（上限 2）。レビュー担当は分けた 25 ファイルと基点を正規化した行で突き合わせ、Vitest（8 ファイル ・467 本）・多重集合 ・常設の検査を自分で回した。作業ツリーは書き換えていない（報告の後の `git status --short` は `?? docs/progress/m52-18-review.md` の 1 行だけ）。不明＝`--dump` の前後の diff を基点の写しで取れなかった（製造の側では段 0 の後 ・段 1 の後 ・取り込みの後をどれもリポジトリの中で取り、`diff` が空＝§5.2 #7）。

### 11.2 Phase C（取り込み・自動トリアージ）

| ID | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 `ComboEditorSaveRow.tsx` の「ルートが space-y-4」の失効 | **採用** | 呼び手のルートへ直し、フラグメントを返す理由を書き足した（`c3a0701`） |
| 高-2 Phase D の 3 点 | **採用** | 常設の検査 ・索引行 ・設計伝達レポートを作った（§11.3） |
| 中-1 「差し替えるのは fetch だけ」 | **採用** | golden の冒頭の注記と §1 ・§3.1 を直した |
| 中-2 `{} as SaveFlow` | **採用** | `satisfies SaveFlow` を通す形にした（`c3a0701`） |
| 低-1 展開による受け渡しのキーの衝突 | 不採用 | 衝突は無い。明示の列挙にすると入口が 150 行を超える。設計伝達レポート §4-3 |
| 低-2 TSDoc ・字下げ ・フラグメント | **一部採用** | `ComboEditorFieldsPanel` の TSDoc と字下げを直した。`ComboEditorTabList` のフラグメントは振る舞いに影響しないため残した |
| 低-3 「呼び出し側」「元の並び」 | **採用** | 指す先を名指す形へ直した（`c3a0701`） |
| 低-4 §7 の出力 | **採用** | 下の取り込みの後の記録は、出力ファイルの行を逐語で貼った |

**「高」の不採用は 0 件。**

取り込みでソースを変えたため、**段 (ii) を取り込みの後（`c3a0701`）にもう一度回した**（§7 は取り込みの前の記録。下が差し替えの記録）。各行は、出力ファイルへ全量を落として回した後の集計の 1 行の逐語である:

```
install EXIT=0
go EXIT=0 FAIL=0 ok=72
godebug EXIT=0 FAIL=0 ok=73
web EXIT=0 Test Files 308 passed (308) Tests 4500 passed (4500)
build EXIT=0
lint EXIT=0
typecheck:e2e EXIT=0
e2e EXIT=0 595 passed (10.1m) x=0
```

（集計の式＝`grep -cE '^(--- FAIL|FAIL)'` ・`grep -c '^ok'` ・`grep -E 'Test Files|^\s+Tests'` ・`grep -E 'passed|failed|flaky' | tail -3` ・`grep -c '✘'`。`git diff --stat c3a0701 -- web/src/features/combo/components/testdata` は空＝0 行）。取り込みの後も `--dump` ・className ／ testid ／ ロケールのキーの多重集合は差 0（同じ式で回し直した）。

### 11.3 Phase D（記録）と常設の検査

- `docs/progress/progress-log.md` の末尾へ索引行を追記した。
- 設計伝達レポート `docs/handover/design-reports/20261108-m52-18-design-exceptions.md` を作った（`/design_handover_report` の書式）。
- 常設の検査（`check-artifact-integrity.sh` を最初に。リリースの検査を除く 20 本）。**索引行 ・設計伝達レポートを書いた後に回した**:

```bash
for c in check-artifact-integrity check-browser-storage-keys check-change-number-sync check-code-doc-refs \
  check-completion-report-md-emphasis check-derived-docs check-doc-inventory check-doc-refs check-enum-sync \
  check-followup-backlog check-go-test-count1 check-import-order check-instruction-format \
  check-md-emphasis check-migration-license check-playbook-index check-progress-log-index check-stop-discipline \
  check-third-party-attribution check-ui-japanese-literals; do bash scripts/$c.sh > $S/chk/d-$c.txt 2>&1; echo "$c EXIT=$?"; done
# 20 本とも EXIT=0
#   ★索引行を足す前は check-progress-log-index が赤(完了報告を書いた時点の編集後のフックが「m52-18 が現れない」を出した)。足した後に EXIT=0
#   check-derived-docs は情報提供型(EXIT=0。docs-map ・code-facts の再生成は設計卓＝D-979)
bash scripts/check-md-emphasis.sh docs/progress/M52-18-completion-report.md docs/progress/m52-18-review.md \
  docs/handover/design-reports/20261108-m52-18-design-exceptions.md
# EXIT=0 ・検出: 0 行
```

★本節を書いた後にも `check-progress-log-index` ・`check-completion-report-md-emphasis` ・`check-md-emphasis`（ファイル指定）を回し直す（下の記録）。

本節を書いた後の回し直し（逐語）:

```
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0
emph EXIT=0 検出: 0 行(ファイル指定のためベースライン比較を行わない)
```

## 12. 手動確認（開発者・2026-11-08）

- 結果＝**問題なし**（全項目）。
- 確認した項目（製造が自動の確認の外に絞って依頼したもの）＝(1) 保存の行の余白（レシピ 0 本の理由の箱と保存の行の間隔 ・箱が消えたときに空白が残らない＝レビュー 高-1 で注記を直した箇所）／ (2) 見た目全般（タブ列 ・パネルの並び ・保存の行の並び ・保存後の警告のダイアログの「とどまる」の hover の色＝`theme-color-map` の行き先を移した箇所。ライト ・ダーク）／ (3) 下のタブの移動の群（先頭へのスクロール ・移った先の一番上の欄へのフォーカス ・↑ で最後の欄へ）／ (4) 物理入力（キーボードでレシピに技が入り、保存のキーで保存できる。ゲームパッドは手元にある場合）／ (5) 本物のブラウザの「戻る」での離脱の確認（入力の途中は確認が出る ・保存の後は 1 回で編集画面の前へ）。
- 依頼の理由＝golden は className を持たず、CSS で隠したパネルの中身も書かない。jsdom には本物のゲームパッドが無く、フォーカス ・スクロール ・ブラウザの戻るは本物のブラウザと違いうる。
- 指摘＝なし。⇒ 設計卓へ回す候補は無い。
