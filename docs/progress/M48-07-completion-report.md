# M48-07 完了報告：画面の小さな直し 3 件（確定反撃の画面の幅 ／ キャラの検索を先頭一致に ／ スマホで通常技タブの方向パッドを隠す）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M48-07-small-screen-fixes.md` v1.0.0 |
| 実行 | `/ipf M48-07`（`implement_plan_full`）。Plan Mode で §3.3 の実査を示し、§9.4 の 3 点を開発者が選んでから実装した |
| 着手基点 | `7c91b1c`（ブランチ `claude/eager-newton-wful1d`） |
| 実施日 | 2026-09-27 |
| 段 | 段 (ii)（`web/src/` と `web/e2e/` に触れた。Go は触れていない） |
| スキーマ ・マイグレ ・API ・seed | 変更なし。マイグレ消費 0 本 |
| 新規依存 | なし（`go.mod`・`web/package.json` の差分は 0） |
| CHANGE | `CHANGE-255`（as-built は §7.1） |

---

## 1. 要約

- #1: 確定反撃サーチ ・確定反撃マイリストの外枠を、旧 `max-w-4xl`（896px）から新しい区分 `wide`（`max-w-7xl`＝1280px、`data-page-width="wide"`）へ移した。実測では、旧幅で折り返していた行（相手の技 62 行 ・自分の始動技 63,219 行）が、新しい幅では 0 行になった（§3-2）。表のページ 7 つ ・他の今の幅のページ ・ヘッダの帯は変えていない。
- #2: キャラの検索を「語の先頭一致」にした。`name_ja` ／ `name_en` ／ `code` の 3 つとも、文字列の先頭か、区切り（空白 `.` `_` `-` `・`）の後の語の先頭で一致を見る。「ry」→ リュウだけ（テリーは出ない）。「viper」「ヴァイパー」「bison」「本田」は引き続き引ける。タグ等の部分一致は変えていない。
- #3: スマホ（既存の `useIsMobile`＝幅 639px 以下）では、通常技タブの 3×3 の方向パッドを出さず、「立ち ／ しゃがみ ／ ジャンプ」の 3 択を出す。PC は今のまま。押したときに入る技は変わらない。隠したことで入れられなくなる技は無い（§3-4）。

## 2. 開発者の選択（Plan の承認の引用）

§9.4 の 3 点は AskUserQuestion で聞き、Plan を ExitPlanMode で承認された（2026-09-27）。回答（逐語）：

| 問い | 回答（逐語） | 実装 |
|---|---|---|
| #1 の形（§9.4-1） | 「区分を足す wide (推奨)」 | `data-page-width="wide"`・`max-w-7xl` を新設し、`/punish/search`・`/punish/list` を入れた |
| #2 日本語名の扱い（§9.4-2） | 「全欄・語の先頭一致 (推奨)」 | 3 欄とも語の先頭一致（`filterByWordPrefix`） |
| #3 判定と入れ方（§9.4-3） | 「幅sm未満＋3択の行 (推奨)」 | `useIsMobile` が真のとき 3 択の行（`recipe-stance-5/2/8`） |

- 幅の具体値 1280 は Plan では「推測。実測で改行が残れば広げる」とした。実測で改行が 0 になったため 1280 のままにした（§3-2）。

### 2.1 開発者の手動確認（2026-09-27）

- 手順は本セッションで示した確認 1〜3（幅 ・キャラの検索 ・スマホの通常技タブ）。開発者の回答（逐語）：「確認し問題なかったです。スマホの通常技タブ確認7については、縮める前に前か後ろを選んでいても、特殊技が解決しないようにしているという事ですね？正しい仕様です。」
- 結果：確認 1〜3 すべて期待どおり。差し戻しなし。
- 確認 3-7（PC 幅で前 ・後ろを選んだまま幅を縮める → 3 択の強調どおり立ちの技が入り、6HP 等の特殊技には解決しない）は、レビュー 中-1 で入れた挙動であり、開発者が正しい仕様と追認した。

## 3. 着手前の確認の結果（指示書 §3.3）

### 3-1 検索欄の全数（§3.3-1）

- キャラの検索欄は、共有部品 `CharacterSelector`（`web/src/features/mycombo/components/CharacterSelector.tsx`）1 つにまとまっている。呼び出しは 14 コントロール ／ 12 ファイル。
  - 数えたコマンド：`grep -rn "<CharacterSelector" web/src --include=*.tsx | grep -v test`（部品自身の注記が 1 件当たるため 1 引く）
  - 内訳：設定 ／ ウィザード ／ マイコンボ ／ 登録 ・編集 ／ 比較の追加モーダル ／ プリセット編集 ／ 技マスタ編集 ／ コンボ一覧のヘッダ帯 ／ 確定反撃サーチ（自 ・相手）／ 確定反撃マイリスト（自 ・相手）／ 他から引っ越し ／ ゴミ箱
- 絞り込みの経路：`CharacterSelector` → `SearchableSelect`（`web/src/components/SearchableSelect.tsx`）→ `lib/text-filter.ts`。直したのは `CharacterSelector` が `matchMode="wordPrefix"` を渡す 1 か所であり、14 コントロールすべてに効く。
- ヘッダ（`components/Header.tsx`）に検索欄は無い。キャラを検索語で絞る独自実装は他に無い。
- 同じ `filterByText` を使う非キャラの面（タグの絞り込み ・当て方 ・始動技 ・タグ管理）は部分一致のまま残した。部分一致を前提にしたテスト（`text-filter.test.ts` の「攻め → 起き攻め」等）が在る。
- 共通部品をモックしているテストの足場：`CharacterSelector` を `vi.mock` するテストが 4 本在る（`AddComboToCompareModal.test.tsx` ／ `useRecipeFullView.test.tsx` ／ `TrashPage.character.test.tsx` ／ `WizardPage.test.tsx`）。いずれも一致の規則に依存しておらず、変更は要らなかった。`SearchableSelect` ・`text-filter` をモックするテストは無い。

### 3-2 #1 の改行の実測（§3.3-2）

- 今の外枠：`/punish/search`・`/punish/list` とも `max-w-4xl`（896px）・`data-page-width="fixed"`。
- 改行の原因：行は `flex flex-wrap` で、技名の横に「隠す理由」の入力欄（`w-40`）・ボタン・レーン表示・発生 ・採否ボタンが並ぶ。技名が長いと、行の後ろの部品が次の行へ折り返す。
- 計測の方法：使い捨ての E2E スタックで一時的な spec（コミットしない）を回した。自キャラ＝ryu、相手＝全 31 キャラ、タブ＝ガード ・ジャストパリィ、幅＝1280 ・1920。相手の技をすべて開き、外枠の `max-width` を 896px（旧）と 1280px（新）に切り替えて、各行が折り返しているか（子の縦の中心がずれるか）を数えた。あわせて、各行を折り返さずに並べたときの幅を子の幅の和から出した。
- 結果（幅 1280 と 1920 で同じ値）：

| 行の種類 ・タブ | 行数 | 旧 896px で折り返し | 新 1280px で折り返し |
|---|---|---|---|
| 相手の技 ・ガード | 937 | 14 | 0 |
| 相手の技 ・ジャストパリィ | 2,084 | 48 | 0 |
| 自分の始動技 ・ガード | 47,766 | 15,734 | 0 |
| 自分の始動技 ・ジャストパリィ | 154,736 | 47,485 | 0 |

- 行数は、開いた状態で画面に出る行を全相手キャラ分足した延べ数である。
- どこまで広げれば改行が消えるか：最も広い行は 1,137px（cammy の「フェイタルレッグツイスター(【ホールド】強フーリガンコンビネーション派生)」・ジャストパリィ）。1,024px を超える行が 4,920 行、1,152px を超える行は 0 行。1280px なら 143px の余裕が残る。
- 撮影：`docs/progress/M48-07-screens/`（cammy ・ジャストパリィ。旧 896px を再現した `before-*` と、新しい幅の `after-*`、幅 1280 ・1920）。`before-cammy-1280` で「[電刃錬気]SA1 真空波動拳」の行の「今だけ隠す」が次の行へ折り返しているのが見える。

### 3-3 #2 先頭一致にしたとき候補が変わる例（§3.3-3）

- 今の規則：`filterByText`＝NFKC → trim → 小文字化の後の `includes`（部分一致）。大文字 ・小文字は区別しない。新しい関数も同じ正規化（`normalizeForSearch`）を通す。
- seed（`migrations/000003_data_seed_characters.up.sql`・31 キャラ）で変わる例：
  - 英字：「ry」→ terry が消える ／「ke」→ luke ／「sa」→ marisa ／「ma」→ akuma ／「in」→ yasmine
  - 日本語名：「リ」→ テリー ・ジュリ ・キンバリー ・マリーザ ・イングリッド が消える（リュウ ・リリーは残る）／「ル」→ ダルシム ・ガイル が消える（ルークは残る）／「ガ」→ ベガ ・サガット が消える（ガイルは残る）
  - 語の先頭で見るので、2 語目で引ける：「viper」「ヴァイパー」→ C.ヴァイパー ／「bison」→ ベガ（M. Bison）／「本田」「honda」→ E.本田 ／「jay」→ ディージェイ ／「li」→ 春麗（chun_li）

### 3-4 #3 方向パッドを隠したときの入れ方（§3.3-4）

- 通常技タブでは、方向パッドが方向を選ぶ唯一の手段である（`HitBoxLayout.tsx`）。方向は押した後も保持され、攻撃ボタンを押すたびに「方向 × ボタン」を解決する。
- 実査：`migrations/000005_data_seed_move_commands.up.sql` の token のうち、通常技タブが組める形（方向 ＋ 単ボタン `LP`〜`HK`。`4/6MP` のような `/` 表記を含む）で、方向に 1 ・3 ・4 ・6 を含むもの＝108 件は、すべて `unique`（特殊技タブ）か `special`（必殺技タブ）の技であった。
  - ★対象を「方向 ＋ 単ボタン」に限っている。`4LP+LK`（後ろ投げ）や `4K+K+K` のような複数ボタンの token は通常技タブでは組めないため数えていない（レビュー 中-3 で範囲を明記し、初版の「107 件」を 108 件へ訂正した。初版は `4/6MP` を落としていた）。
  - 数えた規則は `web/src/features/combo/mobileStanceReachability.test.ts` の `NORMAL_TAB_TOKEN`（正規表現 `^((?:[1-9])(?:\/[1-9])*)?(LP|MP|HP|LK|MK|HK)$`）と同じである。

| 方向 | 種類 | 件数 |
|---|---|---|
| 1 | unique | 4 |
| 3 | unique | 15 |
| 4 | unique | 33 |
| 4/6 | unique | 1 |
| 6 | unique | 52 |
| 6 | special | 3 |

- 7 ・9 には token が 1 件も無い。解決表に無いときは、7 ・9 は 8 と同じ `jumping_*` へ、1 ・3 は 2 と同じ `crouching_*` へ、4 ・6 は 5 と同じ `standing_*` へ落ちる（`inputResolutionStage2.contractToZone`）。
- ⇒ 立ち（5）・しゃがみ（2）・ジャンプ（8）の 3 択で、入れられなくなる技は無い。6HP 等は特殊技タブから入れる（E2E で「鳩尾砕き」を特殊技タブから入れて確かめた）。
- ★この結論は seed のデータに依存する。回帰は `mobileStanceReachability.test.ts` が seed を読んで止める（レビュー 中-2 で足した）。

### 3-5 スマホの判定（§3.3-5）

- 既存の `web/src/hooks/useIsMobile.ts`（`(max-width: 639px)`＝sm 未満）を使った。`App.tsx`・`ComboTable.tsx` が使っている判定と同じである。
- `useIsMobile` に 1 点だけ足した：`window.matchMedia` が無い環境（jsdom の既定）では false を返す。通常技タブが本フックを呼ぶようになり、`matchMedia` をスタブしていない既存の部品テスト（`RecipeBuilder` 等）からも呼ばれるためである。実ブラウザでの判定は変わらない。

### 3-6 E2E 全数の基準値（§3.3-6）

- 新しい spec を作る前に採った（着手基点の `7c91b1c`、コード変更前）。

```
make e2e > e2e-baseline.txt 2>&1; echo "EXIT=$?"
EXIT=0
Running 424 tests using 1 worker
  424 passed (10.0m)
```

### 3-7 `M47-04` との衝突（指示書ヘッダの並列性）

- 安全飛び（`M47-04`）のフロントのコードは本ブランチに無い（`web/src` に `safe_jump`・`安全飛び` は 0 件）。`HitBoxLayout` ・`DIRECTIONS` ・`ATTACKS` を再利用する部品も無い。⇒ 仮想コントローラでの衝突は無い。

## 4. 実装

| # | ファイル | 内容 |
|---|---|---|
| 1 | `web/src/pages/PunishSearchPage.tsx`・`PunishListPage.tsx` | 外枠を `max-w-7xl`・`data-page-width="wide"` へ |
| 2 | `web/src/lib/text-filter.ts` | `matchesWordPrefix`・`filterByWordPrefix` を足した。`filterByText` は変えていない |
| 2 | `web/src/components/SearchableSelect.tsx` | 任意の prop `matchMode`（既定 `"substring"`）を足した |
| 2 | `web/src/features/mycombo/components/CharacterSelector.tsx` | `matchMode="wordPrefix"` を渡す |
| 3 | `web/src/features/combo/components/VirtualController/HitBoxLayout.tsx` | `useIsMobile` が真のとき 3 択の行（`STANCES`）を出す。PC の 3×3 は DOM ・testid ・aria とも変えていない |
| 3 | `web/src/hooks/useIsMobile.ts` | `matchMedia` が無い環境で false を返す |
| 3 | `web/src/locales/ja.json`・`en.json` | `controller.stance.*`（7 キーずつ）。キーの数は両方 989 で一致。まとまりの読み上げ名は「姿勢」／「Stance」（レビュー 低-3 で端末の種別を外した） |
| 3 | `web/src/features/combo/moveSurfacing.ts` | 注記だけ：9 方向は PC の入力面であり、未分類は PC の 9 方向で数えること（レビュー 高-1） |

- 3 択の行の振る舞い：押すと `onDirectionChange(5|2|8)` を呼ぶ。解決は PC と同じ関数である。スマホでは、解決と強調に使う方向を `stanceOf()` で 5 ・2 ・8 へ縮める（4/5/6 → 立ち、1/2/3 → しゃがみ、7/8/9 → ジャンプ）。PC で 6 等を選んだまま幅が狭まっても（端末の回転等）、強調と入る技が食い違わない（レビュー 中-1 で直した。初版は強調だけを縮め、解決は元の方向のままだった）。ラッシュ ON のときジャンプは無効（3×3 の 7/8/9 と同じ）。
- aria 名は「立ち姿勢」「しゃがみ姿勢」「ジャンプ姿勢」にした。3×3 の aria（ニュートラル ／ 下 ／ 上）と名前が当たらないようにするためである。

## 5. 足したテスト（指示書 §5）

| 対象 | テスト |
|---|---|
| #1 | `web/e2e/m44-05-layout-and-titles.spec.ts`：確定反撃の 2 画面は `wide` で幅 `min(width, 1280)`（1920 ・1280 ・390）。wide のページには table ・fixed が無い。表のページ 7 つ ・今の幅のページには wide が無い（在る条件と無い条件の両側）。表のページの期待値は変えていない |
| #2 | `web/src/lib/text-filter.test.ts`：`matchesWordPrefix`（3 本）・`filterByWordPrefix`（7 本）。「ry」で ryu だけ ／ 先頭が一致すれば出る ／「リ」でリュウ ・リリーのみ ／ 2 語目の先頭 ／ 大文字小文字 ・全角 ／ 空 ／ 並び順は入力のまま |
| #2 | `CharacterSelector.test.tsx`：部品を通して「ry」→ リュウのみ ／「リ」→ テリーを出さない ／「viper」→ C.ヴァイパー |
| #2 | `web/e2e/m48-07-small-screen-fixes.spec.ts` (b)：コンボ一覧のキャラ選択で「ry」→ リュウ 1 件 ／「ter」→ テリー ／「viper」→ ヴァイパー |
| #3 | `VirtualController.test.tsx`：スマホで 3×3 が 0 件 ・3 択が出る ／ PC で 3×3 が出て 3 択が無い ／ しゃがみ → 中K ／ ジャンプ → 強P ／ PC の「下 → 中K」とスマホの「しゃがみ → 中K」が同じ step ／ PC で 6 を選んだまま幅が狭まると 立ち が強調され 立ち中P が入る（中-1）／ ラッシュ ON でジャンプが無効 |
| #3 | `mobileStanceReachability.test.ts`（新規）：seed の token で、3 択に無い方向を含むものは全数が他のタブに載る category（中-2） |
| #3 | `useIsMobile.test.ts`：`matchMedia` が無い環境で false を返し、例外を投げない（低-2） |
| #3 | `m48-07-small-screen-fixes.spec.ts` (c)：幅 390 で方向パッドが 0 件 ・3 択で しゃがみ中P ・ジャンプ強K（名前まで主張＝低-1）・立ち中P を入れ、特殊技タブから 鳩尾砕き（6HP）を入れる ／ 幅 1280 で 3×3 が 9 個 ・3 択が無い ／ PC の「8 → 強K」とスマホの「ジャンプ → 強K」が同じ step |

- タグ等の部分一致が残ることは、既存の `text-filter.test.ts`「部分一致で引ける」・`SearchableSelect.test.tsx` の「攻め → 起き攻め」がそのまま緑であることで押さえている。

### 5.1 破壊確認

単体（#2）：`matchesWordPrefix` の `t.startsWith(q)` を `t.includes(q)`（部分一致）へ戻した。型は通る。

```
make test-web-related F="src/lib/text-filter.ts" > break-2.txt 2>&1; echo "EXIT=$?"
EXIT=2
   × CharacterSelector > M48-07 語の先頭一致 > ★「ry」で リュウ だけが出て テリー は出ない 96ms
   × CharacterSelector > M48-07 語の先頭一致 > ★日本語名の途中(「リ」)では テリー を出さない 120ms
   × matchesWordPrefix > 先頭が一致すれば真・途中の一致は偽 13ms
   × filterByWordPrefix > ★「ry」で ryu が出て terry が出ない(D-1031 の報告そのもの) 3ms
   × filterByWordPrefix > ★日本語名も語の先頭一致(「リ」→ リュウ・リリーのみ。テリー・ジュリは出ない) 1ms
   × filterByWordPrefix > 大文字小文字・全角を区別しない 1ms
      Tests  6 failed | 347 passed (353)
```

- 赤の 6 行は、すべて先頭一致を主張するテストであった。元に戻した後、同じコマンドで緑（§6）。

E2E（#2 ・#3）：`CharacterSelector` の `matchMode="wordPrefix"` を `"substring"` に、`HitBoxLayout` の `useIsMobile()` を `useIsMobile() && false` にした（型は通る）。

```
make e2e-only P="m48-07-small-screen-fixes" > e2e-break.txt 2>&1; echo "EXIT=$?"
EXIT=2
  ✘  1 … M48-07 (b) キャラの検索は語の先頭一致 › 「ry」でリュウだけが出てテリーは出ない ／ 先頭が一致すれば出る
  ✘  3 … M48-07 (c) スマホの通常技タブ › スマホ: 方向パッドが出ず、3 択でしゃがみ・ジャンプの通常技を入れられる
  ✘  5 … M48-07 (c) スマホの通常技タブ › PC: 3×3 の方向パッドが出て 3 択は出ない ／ 押したときに入る技はスマホと同じ
    Error: expect(locator).toHaveCount(expected) failed
    Expected: 1
    Received: 2
    > 33 |     await expect(listboxOptions(page)).toHaveCount(1);
    Error: expect(locator).toBeVisible() failed
```

- (b) は「ry」で 2 件（リュウ ・テリー）になって赤、(c) は 3 択の行が無くて赤。2・4・6 は同じテストの再試行（`retries`）である。元に戻した後の差分は 0（`git diff --stat` が空）。

## 6. 段 (ii) のテスト（逐語）

触った面：画面（`web/src/`）＋ E2E spec（`web/e2e/`）。⇒ Go ・Vitest ・E2E の全数を回した。
★レビューの取り込み（`940cfb0`）でソースを変えたため、下は取り込み後に回し直した値である。

```
make test-go-debug > go2.txt 2>&1; echo "EXIT=$?"
EXIT=0
grep -cE "^--- FAIL|^FAIL" go2.txt
0
```

```
make test-web > web2.txt 2>&1; echo "EXIT=$?"
EXIT=0
 Test Files  247 passed (247)
      Tests  3235 passed (3235)
grep -cE "FAIL" web2.txt
0
```

```
make e2e > e2e2.txt 2>&1; echo "EXIT=$?"
EXIT=0
  430 passed (9.1m)
grep -cE "^\s+✘" e2e2.txt
0
```

- E2E は基準値 424 ＋ 新規 6（`m44-05` の wide 3 本 ＋ `m48-07` 3 本）＝ 430。
- 取り込み前の回（`e0856ff` 時点）も Go EXIT=0 ・Vitest 3231 passed ・E2E 430 passed（9.0m）で緑だった。

段 (i) で回したもの（抜粋）：

```
make test-go > go-i.txt 2>&1; echo "EXIT=$?"
EXIT=0
make test-web-related F="src/lib/text-filter.ts src/components/SearchableSelect.tsx src/features/mycombo/components/CharacterSelector.tsx"
EXIT=0   Test Files  22 passed (22)   Tests  353 passed (353)
make test-web-related F="src/features/combo/components/VirtualController/HitBoxLayout.tsx src/hooks/useIsMobile.ts"
EXIT=0   Test Files  26 passed (26)   Tests  578 passed (578)
make e2e-only P="m44-05-layout-and-titles m48-07-small-screen-fixes"
EXIT=0   24 passed (52.1s)
```

### 6.1 常設の検査

Phase D（`progress-log` の索引行 ・設計伝達レポート）の後に、`docs/process/rules-machine-checks.md` の表の全数（リリース系の 4 本を除く）を回した。1 本目は `check-artifact-integrity.sh`。

```
for c in check-artifact-integrity check-browser-storage-keys check-completion-report-md-emphasis check-derived-docs check-doc-inventory check-doc-refs check-enum-sync check-followup-backlog check-import-order check-instruction-format check-md-emphasis check-migration-license check-progress-log-index check-public-snapshot check-stop-discipline check-third-party-attribution; do bash scripts/$c.sh > chk-$c.txt 2>&1; echo "$c EXIT=$?"; done
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-progress-log-index EXIT=0
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
```

- `check-derived-docs.sh`・`check-doc-inventory.sh` は情報提供型（常に EXIT=0）。`check-doc-inventory.sh` は「型に無いファイルなし」。
- 本サブで新規に作った文書（本報告 ・レビュー報告 ・設計伝達レポート）を `check-md-emphasis.sh` のファイル引数モードへ渡した：検出 0 行、EXIT=0。
- 完了報告を入力に取る検査（`check-progress-log-index.sh`・`check-completion-report-md-emphasis.sh`・`check-doc-inventory.sh`）は、本節を書き終えた後にもう一度回した（下）。

## 7. ■ 併せて更新が要るもの

### 7.1 `CHANGE-255` の as-built（通知書 §2 との突き合わせ）

| # | 通知書 §2 の反映案 | as-built | 食い違い |
|---|---|---|---|
| a | §4.4.1（と §5.20 ・§5.21）確定反撃の画面の左右の余白を減らす。形は Plan で選ぶ。表のページ 7 つは不変 | 区分を 1 つ足した：`data-page-width="wide"`（`max-w-7xl`＝1280px、左右 `px-4` は残す）。入るのは `/punish/search`・`/punish/list` の 2 画面。表のページ 7 つ ・今の幅のページ ・ヘッダの帯は不変。⇒ §4.4.1 の「2 区分」は「3 区分」になり、目印は `table｜fixed｜wide` になる | なし（形は wide を選んだ） |
| b | §4.3 検索の一致の規則＝先頭一致。どの欄で見るかは Plan で選ぶ。並び順は不変 | `name_ja`・`name_en`・`code` の 3 つとも「語の先頭一致」。文字列の先頭、または区切り（空白 `.` `_` `-` `・`）の後の語の先頭。正規化は NFKC → trim → 小文字化（大文字小文字 ・全角半角を区別しない）。並び順は不変。タグ等の検索は部分一致のまま | 「先頭一致」を「語の先頭一致」として実装した（開発者の選択）。設計書には「語」の区切りの文字も書く必要がある |
| c | §5.7 通常技タブ ・§7 スマホのとき方向パッドを出さない。判定と入れ方は Plan で選ぶ。PC は不変 | 判定は幅 639px 以下（`useIsMobile`・sm 未満）。スマホでは 3×3 の代わりに「立ち ／ しゃがみ ／ ジャンプ」の 3 択（方向 5 ・2 ・8 を選ぶ）。ラッシュ ON でジャンプは無効。1/3/4/6 方向の技は特殊技 ・必殺技タブから入れる（入れられなくなる技は 0）。PC は不変 | なし |

- 設計書へ書くときの注意：§5.7 の `CHANGE-175` の注記「狭い画面（`sm` 未満）は縦へ折り返す」は、通常技タブについては「sm 未満では 3×3 を出さない」に変わる（攻撃ボタンとラッシュトグルは縦へ折り返すまま）。

### 7.2 その他

- 消費した番号：なし（CHANGE は `255` を起票済みのものを使った。新たな採番なし）。マイグレ連番：消費なし。
- 版を上げた文書：なし。
- 操作説明書（`docs/usermanual/tacpendium-readme.html`）：本文に、キャラの検索の一致の規則 ・通常技タブの方向パッドの説明は無い（`grep` で「部分一致」「方向パッド」「テンキー」0 件）。⇒ 文章の追随は要らない。ただし確定反撃サーチ ・マイリストの画像（`images/ch19-punish-search-*.png` 等）は幅が変わるため、次に撮り直すときに見た目が変わる。撮り直しは本サブでは行っていない。
- `docs/design/`・`docs-map.md`・`followup-backlog.md` は触っていない（設計卓が受理の手番で行う）。

## 8. 判断したこと（複数案と選定の理由）

1. キャラだけ先頭一致にする入口：(A) `filterByText` 自体を先頭一致にする ／ (B) `SearchableSelect` に `matchMode` を足し、`CharacterSelector` だけが `wordPrefix` を渡す。⇒ B を選んだ。A はタグ ・当て方 ・始動技 ・タグ管理の部分一致まで変え、部分一致を前提にした既存テストと合わない。指示書の対象はキャラの検索だけである。
2. スマホの判定の実装：(A) CSS だけ（`hidden sm:grid` と `sm:hidden` で両方を DOM に置く）／ (B) `useIsMobile` で片方だけ描く。⇒ B を選んだ。A だと jsdom の部品テストでは両方が見え、「スマホでは出ない」をテストで主張できない。既存の判定（`App.tsx`・`ComboTable.tsx`）とも揃う。
3. `useIsMobile` の `matchMedia` の無い環境：(A) 各テストでスタブする ／ (B) フック側で false を返す。⇒ B を選んだ。通常技タブを描くテストは多く（`RecipeBuilder` ・`SetupRecipeEditor` 等）、A はテストの足場を広く触る。実ブラウザには常に `matchMedia` がある。
4. 選択中の方向が 5 ・2 ・8 以外のままスマホ表示になったとき（レビュー 中-1）：(a) 解決に渡す方向も 5 ・2 ・8 へ縮める ／ (b) 幅が狭まった時点で親の状態を書き換える ／ (c) 強調を完全一致だけにする。⇒ (a) を選んだ。親の状態（`VirtualController` の `direction`）を触らずに済み、PC へ戻れば元の方向がそのまま効く。(c) は「何も選ばれていない」表示を生む。
5. 特殊技タブへの誘導文（「6HP 等は特殊技タブから」）は置かなかった。推測：タブ名で分かり、行を増やすと縦が伸びる（`M37-02` が縦の寸法を詰めた経緯がある）。要れば設計卓の判断で足す。
6. 撮影の置き場：`M48-06-screens` と同じ型で `docs/progress/M48-07-screens/` にした。

## 9. 否定形確認（指示書 §4.4）

走査のコマンド（`web/src/`・`web/e2e/`、`*.ts`・`*.tsx`）：

```
grep -rnE "filterByText|部分一致|含む|\.includes\(" web/src web/e2e --include=*.ts --include=*.tsx > neg-scan.txt; wc -l < neg-scan.txt
309
```

- 309 行を読み、キャラの検索に関わるものを仕分けた。キャラの検索で部分一致が残っている行は 0 件である。
- 残した行と理由：
  - `lib/text-filter.ts` の `filterByText`（部分一致）と、それを使う `SearchableSelect`（既定）・`TagManagementPage.tsx`：タグ等の検索であり、指示書の対象外（部分一致のまま）。
  - `lib/text-filter.test.ts` の `filterByText` の各テスト：タグ等の部分一致の主張。キャラの例を使う「複数の検索対象のいずれかに一致すれば残る」には「汎用の性質の確認であり、キャラの本番経路は `filterByWordPrefix`」と 1 行足した。
  - `features/tag/components/TagSelector.tsx:54` の `includes`：タグの付与側の検索（別実装）。対象外。
  - その他の「部分一致」「含む」「includes」：Playwright の名前照合の注記、move code の照合、URL の照合、配列の包含など、キャラの検索と無関係。
- 注記の失効：`text-filter.ts` 冒頭の「キャラ選択 ・タグ管理画面の 3 か所が本関数を通る」と、`filterByText` の docstring の「例: キャラは name_ja / name_en / code」を直した（キャラは `filterByWordPrefix` を通る）。

## 10. 変更統計

```
git diff --stat 7c91b1c
 .../punish-search-after-cammy-1280.png             | Bin 0 -> 288876 bytes
 .../punish-search-after-cammy-1920.png             | Bin 0 -> 295525 bytes
 .../punish-search-before-cammy-1280.png            | Bin 0 -> 281478 bytes
 .../punish-search-before-cammy-1920.png            | Bin 0 -> 287547 bytes
 web/e2e/m44-05-layout-and-titles.spec.ts           |  27 ++++-
 web/e2e/m48-07-small-screen-fixes.spec.ts          | 100 +++++++++++++++++++
 web/src/components/SearchableSelect.tsx            |  13 ++-
 .../components/VirtualController/HitBoxLayout.tsx  |  78 +++++++++++----
 .../VirtualController/VirtualController.test.tsx   | 109 ++++++++++++++++++++-
 .../mycombo/components/CharacterSelector.test.tsx  |  51 ++++++++++
 .../mycombo/components/CharacterSelector.tsx       |   3 +
 web/src/hooks/useIsMobile.ts                       |   9 ++
 web/src/lib/text-filter.test.ts                    |  90 ++++++++++++++++-
 web/src/lib/text-filter.ts                         |  48 ++++++++-
 web/src/locales/en.json                            |  15 +++
 web/src/locales/ja.json                            |  15 +++
 web/src/pages/PunishListPage.tsx                   |   3 +-
 web/src/pages/PunishSearchPage.tsx                 |   3 +-
 18 files changed, 537 insertions(+), 27 deletions(-)
```

- 新規のファイル（`m48-07-small-screen-fixes.spec.ts` と撮影 4 枚）は `+` だけであり、deletions は無い（上書きしていない）。
- deletions のある既存ファイル：`HitBoxLayout.tsx`（3×3 を三項演算子の枝へ入れて字下げが変わった分）・`m44-05`（`FIXED_PAGES` から `/punish/search` を外した 1 行）・`text-filter.ts`（注記 2 行）・`SearchableSelect.tsx`（`filterByText(` の呼び出し 1 行）・`text-filter.test.ts`（import 1 行）・確定反撃の 2 画面（外枠 1 行ずつ）。消えたテストは無い。

## 11. レビューの取り込み

- レビュー報告書：`docs/progress/m48-07-review.md`（fresh subagent。コードは変えていない）。
- 指摘：高 2 ／ 中 3 ／ 低 3。**全件採用**。不採用は 0 件（「高」の不採用は 0 件）。取り込みのコミットは `940cfb0`。
- 各指摘の採否と理由は、レビュー報告書の末尾「取り込み結果（自動トリアージ）」に置いた。要旨：
  - 高-1：9 方向を「PC の入力面」と限定する注記へ直した（`HitBoxLayout.tsx` 4 か所 ・`moveSurfacing.ts`）
  - 高-2：`text-filter.ts` の「3 か所」を件数を書かない形へ
  - 中-1：スマホでは解決にも 5 ・2 ・8 へ縮めた方向を使う（`stanceOf()`）。強調と入る技が一致する
  - 中-2：seed を読む回帰テスト `mobileStanceReachability.test.ts` を新設
  - 中-3：§3-4 の範囲と件数（107 → 108 件、`4/6` を追加）を訂正
  - 低-1 ・低-2 ・低-3：E2E の技名の主張 ・`useIsMobile` の分岐のテスト ・読み上げ名
- 再レビューの往復：0 回（初回で全件採用。停止規律の上限 2 回に達していない）。
- 取り込みでソースを変えたため、§6 の段 (ii) は取り込み後に回し直した値へ差し替えた。

## 12. 設計伝達レポート §4 へ回す原稿

- 設計伝達レポート `docs/handover/design-reports/20260927-m48-07-design-exceptions.md` §4 に置いた：既存 3 行（`punish-search-long-move-name-wraps` ・`character-search-substring-not-prefix` ・`vc-normal-tab-direction-pad-on-mobile`）の状態更新と、新規 `usermanual-punish-screens-wider-images`。
- 停止規律の原稿：なし（上限に達していない。未解消のまま停止した項目は無い）。
- `progress-log.md` の索引行は追記した（`### M48-07: 画面の小さな直し 3 件（2026-09-27）`）。

## 付録：本報告を書き終えた後の再検査

```
check-progress-log-index EXIT=0  結果: 違反なし
check-completion-report-md-emphasis EXIT=0  結果: 違反なし
check-doc-inventory EXIT=0  結果: 型に無いファイルなし
bash scripts/check-md-emphasis.sh docs/progress/M48-07-completion-report.md
検出: 0 行(ファイル指定のためベースライン比較を行わない)
```
