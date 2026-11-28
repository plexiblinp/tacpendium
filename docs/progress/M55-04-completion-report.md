# M55-04 完了報告——確定反撃サーチの相手の技の選び場を種類で選べるようにし、確定反撃の無い技を出さない

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M55-04-punish-move-filter-by-type.md` v1.0.0 |
| ブランチ | `claude/friendly-hypatia-cbnyzu`（セッション開始時から claude/ ブランチ。`git switch -c` は打っていない） |
| 着手基点 | `9d431db607da0461069a9227b46a92ee6cbdefb8` |
| コミット | 実装 `7743717` ／ E2E `f668433` ／ 本報告の草稿 `60284c7` ／ 取り込み `5518b0b` ／ 本報告の確定 ・レビュー ・索引行 ・設計伝達レポートは §11 |
| 作成 | 製造担当（Claude Code）/ 2026-11-13 |

---

## 1. 要約

- **選び方の切り替え**（決定 B）: 「種類で選ぶ」（既定）／「技を指定」。選んだ側の欄だけを出す。種類＝分類のチェック（分類ごとに技の数を添える。選んでいる分類は今のタブで 0 件でも出す）／ 技＝M55-01 の分類別のチェックボックス ・名前の検索。「種類で選ぶ」へ戻すと指定した技を外し、直前の分類のチェックを戻す。「技を指定」へ移ると空から始める。選び方と直前の分類のチェックは画面が持つ（走査の取り直しで選び場が作り直されても残る）。
- **「候補なし」の技を選び場に出さない**（決定 A）: 今のタブで確定反撃の候補が 0 の技（印「候補なし」）を一覧から外す。種類で選んだときの対象からも外れる。「隠した技」・「自動判定できない」は印付きで残す。隠した技の一覧が届く前（印を出さない状態）は外さない。
- **タブを替えたとき**（決定 C）: 「技を指定」で選んでいた技が新しいタブで「候補なし」なら、選択から外す（URL を replace で書き直すので、タブを戻しても戻らない）。選んだ技の欄の上に 1 行「このタブで確定反撃の無い技を選択から外しました: A, B」。次の操作（選択 ・タブ ・キャラの変更）で消える。
- **query `moves` の種別の形**（決定 D）: `moves=types:normal,special`。開くたびに今のタブの選び場から対象の技を求め直す（技の一覧が届くまでは解かずに「読み込み中」を出す）。今の形（無し ・`all` ・`12,34`）はそのまま。
- **共有の部品**: 選び方のボタン列を `web/src/components/ChoiceModeButtons.tsx` へ出し、セットプレイ自動提案も同じ部品を使う（DOM ・class ・testId は元のまま。セットプレイの golden は差 0）。
- **Go ・マイグレ ・API の応答の形 ・走査 ・pruning の意味は変えていない**（`git diff --stat 9d431db -- internal/ cmd/ migrations/` は空）。ブラウザストレージは使わない。

## 1.1 Plan の承認（開発者の回答の引用）

AskUserQuestion への開発者の回答（2026-11-13）:

- 指示書の解決（`M55-04` → `M55-04-punish-move-filter-by-type.md`）＝「**はい**」
- §9.4-1 セットプレイの切り替えの部品を共有にするか＝「**共有にする (Recommended)**」
- §9.4-2 「技を指定」へ移るときの初期の選択＝「**空から始める (Recommended)**」
- §9.4-3 外した「候補なし」の技の数を出すか＝「**出さない**」（★設計卓の推し「1 行で出す」とは違う。数は出さず、黙って外す）
- §9.4-4 タブを替えて外した技の知らせ方＝「**選んだ技の欄の上に 1 行 (Recommended)**」

その後、計画（ExitPlanMode）が承認された。

## 2. §3.3 着手前の確認の結果

1. **今の選び場の形**: `buildPunishMovePickEntries`（`web/src/features/punish/moveFilter.ts`）が (a) 応答に出た技 ∪ (b) 隠した技 ∪ (c) 空中でない ・`system` 以外の技を並べ、各行に `candidate / manual / none / pruned / unknown` のどれかを付ける。壊れた値は `validMoveIds` で表示のときだけ捨てる（URL は書き直さない）。相手キャラを替えたら `moves` を消す。
2. **「候補なし」の判定**: 今のタブの `GET /api/punish-finder` の応答（成立ツリー ・手動確認のノード）と、`GET /api/punish-list` の `hiddenPrunings` で決まる。隠した技の一覧が届く前は `unknown`。ツリーの応答が届く前は「走査中」を出していて、選び場はまだ描いていない。
3. **API**: 今の応答だけで、技ごとの候補の有無が分かる。どちらのクエリも guard がキーに入っていて、タブを替えると取り直す（`placeholderData` は無いので、取り直しのあいだ `data` は undefined）。**⇒ 撤退条件 1 には当たらない。**
4. **セットプレイの切り替えの部品**: `SetplayConditionPanel.tsx` の中の非公開の JSX（`aria-pressed` ・`bg-info` ・testId `setplay-target-mode*`）。共有にできると判断した（§9.4-1 で共有に決まった）。
5. **分類の値域**: `MOVE_CATEGORY_ORDER`（10 値）。`system` は (a)(b) のときだけ並ぶ。空中技は並べない。技の一覧に無い応答の技は分類が空 →「その他」。
6. **基準値**（編集を始める前に前景で取り終えた）: Go debug EXIT=0（`--- FAIL` 0 件）／ Vitest EXIT=0（318 files ・4627 tests）／ E2E EXIT=0（607 passed・12.1m）。

## 3. 実装（as-built）

| ファイル | 変更 |
|---|---|
| `web/src/features/punish/moveFilter.ts` | 選択に `{ kind: "types"; categories }` を足した。`types:` の parse / serialize（`MOVE_CATEGORY_ORDER` の順 ・重複を除く ・知らない分類は捨てる ・全部捨てたら none）。`punishPickCategory`（一覧に無い分類 ・空 → `other`）・`normalizePunishCategories` ・`toggleCategorySelected` ・`resolvePunishMoveSelection`（種類 → 技）・`visiblePunishMovePickEntries`（none を外す）・`punishMovesToDropOnTabChange` ・`withoutMoves`。`withMoveSelected` は types のとき変えない |
| `web/src/components/ChoiceModeButtons.tsx`（新規） | 選び方のボタン列。セットプレイの元の JSX を移した |
| `web/src/features/setplay/components/SetplayConditionPanel.tsx` | ボタン列を `ChoiceModeButtons` に差し替えた（DOM は同じ） |
| `web/src/features/punish/components/PunishMoveFilter.tsx` | 選び方の切り替え ・分類のチェック ・選んだ種類の欄 ・タブで外した知らせ（`data-punish-move-dropped`）。印「候補なし」の表示を外した |
| `web/src/pages/PunishSearchPage.tsx` | 選び場へ渡す行を `visibleEntries` にした（壊れた値の判定も同じ集合）。種類を技へ解いてツリーを絞る（技の一覧が届くまでは解かない）。タブを替えたあと新しいタブの結果がそろったら 1 回だけ外す（`evaluatedGuardRef`）。種類で 0 件のときの案内。選び方と直前の分類のチェック（`PunishPickUiState`）を持つ（取り込みで部品から移した） |
| ロケール 5 言語 | `punish.filter` に `modeLabel` ・`modeTypes` ・`modeMove` ・`typesLead` ・`selectedTypes` ・`droppedOnTab` ・`typesEmpty` を足し、使われなくなった `status.none` を消した |

### 3.1 設計判断（複数案と選定理由）

- **タブで外す時点**: (a) タブを押したとき ／ (b) **新しいタブの走査 ・隠した技の一覧 ・技の一覧がそろってから 1 回**（採用）。押した時点では新しいタブの候補の有無が分からないため (b)。ツリーの応答の `guardType` が今のタブと一致することも確かめる。
- **開いた最初のタブで「候補なし」の id が URL にあるとき**: (a) URL から消す ／ (b) **表示の上で捨てるだけ**（採用）。M55-01 の「壊れた値は URL を書き直さない」に揃えた。決定 C の「外す」はタブを替えた操作に対するものと読んだ（推測）。
- **選び方の状態**: (a) URL に持つ ／ (b) **URL に持たず、選択の形（`some` → 技 ・`types` → 種類）が決めるときはそちらに従う**（採用）。query の形は決定 D のとおり 4 つのまま。技を指定で何も選んでいない状態だけは、再読込で既定の「種類で選ぶ」に戻る（推測: 選んでいないので失うものは無い）。**持つ場所は、初めは選び場の部品だったが、レビュー 低-1 を受けて画面へ移した**（部品はキャッシュの無いタブへ替えると作り直され、状態が消えていた）。
- **「その他」の分類の値**: `other`（推測: 名前は本サブで決めた）。技の一覧に無い ・知らない分類の技をまとめる。M55-01 では知らない分類はその分類名の見出しで出ていたが、種類の値を URL に持つため「その他」へまとめた。
- **種類で選んで 0 件**: ツリーの空の案内ではなく 1 行の案内（推測の文言＝「選んだ種類に、このタブで確定反撃のある技はありません。」）。
- **戻り先**（新規登録から戻る）: 種類で選んでいるときは技の id を足さない（推測: 戻り先の技は種類で出したツリーから来る）。戻り先 URL は `types:…` のまま運ぶ。
- **部品の名前**: `ChoiceModeButtons`（推測: 名前は本サブで決めた）。

## 4. テスト

| 対象 | テスト |
|---|---|
| `moveFilter.test.ts` | 12 本 → 24 本（M55-04 で 12 本を足した: `types:` の parse ・serialize ・往復 ・壊れた値 ・今の形は不変 ・`other` ・分類の操作 ・none だけ外す ・種類の解き方 ・戻り先 ・タブで外す技 ・`withoutMoves`。取り込みで既存の 2 本のテスト名を直した＝レビュー 高-1） |
| `PunishSearchPage.moveFilter.test.tsx` | 14 本 → 実行数 34（M55-01 の 3 本を新しい形に合わせた＝技を指定へ切り替えてから選ぶ ・候補なしは並ばない ・開いた URL の候補なしの id は表示の上で捨てる。M55-04 で足した: 既定は種類 ・種類で選ぶ ・切り替えの往復 ・応答の前は外さない ・`types:` で開く ・壊れた `types:` ・タブで外して知らせる ・知らせが消える ・全部外れたら選び場へ ・種類はタブで保つ ・種類で 0 件の案内 ・戻り先 URL ・戻ったとき。取り込みで足した: 技の一覧の前の `types:`〔`it.each` 2 本〕・走査の取得中を挟んで選び方を保つ ・直前の分類を保つ ・0 件の分類のチェックを外せる） |
| E2E `m55-04-punish-move-filter-by-type.spec.ts`（新規） | 2 本: 種類で選んで結果が出て、同じ URL を別のタブで開いて同じ状態 ／ 技を指定で選んだ技がタブで外れ、知らせが出て、選び場に出ず、戻しても戻らない |
| E2E `m55-01-punish-move-filter.spec.ts` | 1 手順を足した（技を選ぶ前に「技を指定」を押す） |

- **新しい部品 `PunishMoveFilter` の単体テストは作らなかった**（計画では足すとしていた）。部品はページのテストで本物のまま描いており、計画で挙げた観点（既定 ・選んだ側の欄だけ ・戻すと外す ・空から始まる ・知らせ）はすべてページのテストにある。同じ観点を 2 か所に持たないようにした。

## 5. 常設の golden の差（§2.3）

- `PunishTree.golden.test.tsx`: 差 0（選び場はツリーの外にある）。
- `SetplaySuggestionSection.golden.test.tsx`（共有の部品にした側）: **差 0**（`pnpm exec vitest run src/features/setplay` で 9 files ・208 tests、EXIT=0。golden の JSON は変えていない）。

## 6. 既存の E2E に足した手順（§2.3）

- `m55-01-punish-move-filter.spec.ts` の 1 本目: 技のチェックボックスを押す前に `page.getByRole("button", { name: "技を指定" }).click()` を足した（既定の選び方が種類に変わったため）。ほかの 2 本は URL の `moves=<id>` で開くので、選び方は技を指定から始まり、変更は要らない。

## 7. 破壊確認（§4.5）

対象＝`src/pages/PunishSearchPage.moveFilter.test.tsx`。毎回 `moveFilter.ts` を一時的に書き換え、退避した元のファイルで戻した。

```text
# (1) visiblePunishMovePickEntries を `return [...entries];` にした（候補なしを外さない）
BRK1 EXIT=1
     × 選び場の行(技を指定): 分類ごと ・空中技と結果に無い system の技は並べない ・隠した技の印(M55-04: 候補なしは並べない) 73ms
     × 開いた URL の技が今のタブで候補なし ⇒ 表示の上で捨てる(URL は書き直さない) 20ms
     × 既定は「種類で選ぶ」: 分類のチェックだけを出し、技の一覧は出さない 27ms
     × 技を指定へ移ると空から始まり、種類で選ぶへ戻すと指定した技を外して分類のチェックを戻す 76ms
     × 種類で選んだ分類に、今のタブで確定反撃のある技が無い ⇒ 案内を出す 18ms
      Tests  5 failed | 24 passed (29)

# (2) punishMovesToDropOnTabChange の先頭を `return [];` にした（タブで外さない）
BRK2 EXIT=1
     × 技を指定でタブを替える ⇒ 新しいタブで候補なしの技を選択から外し、知らせる。タブを戻しても戻らない 39ms
     × タブで外した知らせは、次の選択の操作で消える 26ms
     × 選んだ技がすべて外れたら、選び場を出す状態へ戻る 27ms
      Tests  3 failed | 26 passed (29)

# (3) parse の `types:` の分岐を `if (false && …)` にした（types を読まない）
BRK3 EXIT=1
     × 種類で選ぶ ⇒ その分類の技すべての候補が出て、URL は分類のまま持つ 37ms
     × 技を指定へ移ると空から始まり、種類で選ぶへ戻すと指定した技を外して分類のチェックを戻す 109ms
     × URL の `moves=types:…` から開く(順 ・重複は表示の上で正す) 14ms
     × 壊れた `types:`(知らない分類 ・空)は捨てる ・全部捨てたら選び場を出す状態 13ms
     × 種類で選ぶのときはタブを替えても分類を保ち、今のタブの結果から技を求め直す 16ms
     × 種類で選んだ分類に、今のタブで確定反撃のある技が無い ⇒ 案内を出す 16ms
     × 種類で選んだ状態の戻り先 URL は `types:…` のまま運ぶ 14ms
     × 種類で選んだ状態で戻る ⇒ 選択は分類のまま(技の id を足さない) 19ms
      Tests  8 failed | 21 passed (29)
```

戻した後の `git status --short`: 出力なし（作業ツリーはコミット `f668433` と同じ）。

※ 表のテストの数（29）は取り込み前のもので、`it.each` を 1 件ずつ数えた実行数。

取り込みで足した「選び方を画面が持つ」（レビュー 低-1）についても、同じ形で確かめた（`PunishSearchPage.tsx` の `pickUi.opp === opp ? pickUi.state :` を `false ? pickUi.state :` にして、保存した状態を使わない形にした）:

```text
BRK4 EXIT=1
     × 選び場の行(技を指定): 分類ごと ・空中技と結果に無い system の技は並べない ・隠した技の印(M55-04: 候補なしは並べない) 77ms
     × 技を 2 つ選ぶ ⇒ その 2 つだけがツリー ・手動確認のセクションに出て、URL に残る 159ms
     × 技を指定へ移ると空から始まり、種類で選ぶへ戻すと指定した技を外して分類のチェックを戻す 59ms
     × 隠した技の一覧が届く前は、候補の有無が言えないので外さない 27ms
     × 走査の取得中を挟んで選び場が作り直されても、選び方(技を指定)を保つ 34ms
     × 走査の取得中を挟んでも、種類へ戻したときに戻す直前の分類のチェックを保つ 100ms
      Tests  6 failed | 28 passed (34)
```

戻した後の `git status --short` は、取り込みの未コミットの変更（`PunishMoveFilter.tsx` ・`moveFilter.ts` ・2 つのテスト ・`PunishSearchPage.tsx` ・レビュー報告）だけで、一時的な書き換えは残っていない（その後 `5518b0b` でコミットした）。

## 8. 段 (ii) の結果（`rules-work-map` §1.1＝画面 ＋ E2E spec）

**取り込み（`5518b0b`）の後に回し直した値**（取り込みでソースを変えたため差し替えた。コマンドと出力は逐語＝レビュー 低-3。`$S` はセッションの scratchpad）:

```text
$ make test-go-debug > $S/go2.txt 2>&1; echo "EXIT=$?"; grep -cE "^--- FAIL" $S/go2.txt; grep -cE "^ok " $S/go2.txt
EXIT=0
0
73
$ make test-web > $S/web2.txt 2>&1; echo "EXIT=$?"; grep -E "Test Files|Tests " $S/web2.txt | tail -2
EXIT=0
 Test Files  318 passed (318)
      Tests  4659 passed (4659)
$ make e2e > $S/e2e2.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -E "passed|failed|flaky" $S/e2e2.txt | tail -3; grep -c "✘" $S/e2e2.txt
  609 passed (11.9m)
0
```

- 失敗の件数: Go `--- FAIL` 0 件 ／ Vitest 0 件（`failed` の行が無い）／ E2E `✘` 0 件（`failed` ・`flaky` の行も無い）。
- 取り込みの前の値（参考）: Go EXIT=0 ・FAIL 0 ／ Vitest EXIT=0 ・318 files ・4654 tests ／ E2E EXIT=0 ・609 passed（11.9m）。
- 基準値（着手前）は §2-6（E2E 607 passed）。差の 2 本は本サブで足した `m55-04-punish-move-filter-by-type.spec.ts` の 2 本。

段 (i) の絞り込み（実装の途中）: `make e2e-only P="<route /punish/search の spec 15 本 ＋ setplay の spec 3 本>"` → EXIT=0 ・81 passed（2.3m）。`cd web && pnpm typecheck:e2e` → EXIT=0。`cd web && pnpm lint` → EXIT=0。

### 8.1 常設の検査（コマンドごと）

1 本目は `check-artifact-integrity.sh`。`rules-machine-checks.md` の表の全数からリリース系の 5 本を除いた 22 本（実装の後 ・本報告を書く前の値。**完了報告を入力に取る 3 本は、本報告と索引行を書いた後に回し直して §11 に書く**）:

```text
artifact-integrity EXIT=0
actions-sha-pin EXIT=0
browser-storage-keys EXIT=0
change-number-sync EXIT=0
code-doc-refs EXIT=0
completion-report-md-emphasis EXIT=0
derived-docs EXIT=0
doc-inventory EXIT=0
doc-refs EXIT=0
enum-sync EXIT=0
followup-backlog EXIT=0
go-test-count1 EXIT=0
import-order EXIT=0
instruction-format EXIT=0
md-emphasis EXIT=0
migration-license EXIT=0
playbook-index EXIT=0
progress-log-index EXIT=0
public-snapshot EXIT=0
stop-discipline EXIT=0
third-party-attribution EXIT=0
ui-japanese-literals EXIT=0
```

## 9. 変更統計

`git diff --stat 9d431db -- web/`（取り込みの後）: `14 files changed, 1063 insertions(+), 127 deletions(-)`。下は実装 ・E2E の後 ・取り込みの前の全体（参考）:

```text
 web/e2e/m55-01-punish-move-filter.spec.ts          |   3 +-
 web/e2e/m55-04-punish-move-filter-by-type.spec.ts  | 177 ++++++++++++++++
 web/src/components/ChoiceModeButtons.tsx           |  51 +++++
 .../punish/components/PunishMoveFilter.tsx         | 228 ++++++++++++++++-----
 web/src/features/punish/moveFilter.test.ts         | 109 ++++++++++
 web/src/features/punish/moveFilter.ts              | 121 ++++++++++-
 .../setplay/components/SetplayConditionPanel.tsx   |  26 +--
 web/src/locales/en.json                            |  10 +-
 web/src/locales/ja.json                            |  10 +-
 web/src/locales/ko.json                            |  10 +-
 web/src/locales/zh-Hans.json                       |  10 +-
 web/src/locales/zh-Hant.json                       |  10 +-
 web/src/pages/PunishSearchPage.moveFilter.test.tsx | 216 +++++++++++++++++--
 web/src/pages/PunishSearchPage.tsx                 |  80 +++++++-
 14 files changed, 941 insertions(+), 120 deletions(-)
```

**新規ファイル 2 本（`ChoiceModeButtons.tsx` ・`m55-04-punish-move-filter-by-type.spec.ts`）は `+` だけ**（取り込みの後の `git diff --numstat 9d431db` でも deletions 0）。既存の `moveFilter.test.ts` は取り込みの前は足しただけで、取り込みで既存のテスト名 2 本を書き換えた（deletions 2）。deletions のあるファイルは書き換えだけ（M55-01 のテスト 3 本の書き換え ・部品の差し替え ・ロケールの `status.none` の削除）。

## 10. 開発者の手動確認（§7.1-4）

**2026-11-13 開発者の確認＝4 点すべて OK**（(a)〜(d)。開発者の回答「全てOK」）。確かめた 4 点（`make` で起動し、`/punish/search` で自キャラ ・相手キャラを選ぶ）:

- (a) 既定の「種類で選ぶ」で分類（例＝通常技）をチェックすると、その分類の技の候補が出る。
- (b) 「技を指定」へ切り替えた一覧に印「候補なし」の技が無い（「隠した技」・「自動判定できない」の印の技は出る）。
- (c) ジャストパリィのタブで「技を指定」から技を選び、ガードのタブへ替えると、ガードで確定反撃の無い技が選択から外れ、「このタブで確定反撃の無い技を選択から外しました: …」が出る。ジャストパリィへ戻しても戻らない。
- (d) 種類で選んだ状態の URL を別のタブで開くと、同じ結果 ・同じ分類のチェックになる。

## 11. レビュー ・取り込み

- レビュー報告 `docs/progress/m55-04-review.md`（fresh subagent。fork ではない）。**高 1 / 中 2 / 低 3 ＝ 全 6 件。採用 6 / 不採用 0。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。** 採否と理由はレビュー報告の末尾「取り込み結果（自動トリアージ）」。
- 取り込み（`5518b0b`）: 高-1 失効したコメント ・テスト名 ／ 中-1 技の一覧が届くまで `types:` を解かない ／ 低-1 選び方 ・直前の分類のチェックを画面が持つ ／ 低-2 0 件の分類のチェックも出す ／ 低-3 本報告 §8 を逐語に。**中-2（質問）はコードを変えず、設計伝達レポート §2-1 で裁定を求める。**
- 設計伝達レポート: `docs/handover/design-reports/20261113-m55-04-design-exceptions.md`（§2 は 1 件＝自キャラの切り替え ・初めに開いた URL で候補なしの技を知らせずに表示から捨てる）。

### 11.1 書き終えた後の検査（本報告 ・索引行 ・レビュー報告 ・設計伝達レポートを書いた後）

常設の検査 22 本（1 本目は `check-artifact-integrity.sh`）をもう一度回した:

```text
artifact-integrity EXIT=0
actions-sha-pin EXIT=0
browser-storage-keys EXIT=0
change-number-sync EXIT=0
code-doc-refs EXIT=0
completion-report-md-emphasis EXIT=0
derived-docs EXIT=0
doc-inventory EXIT=0
doc-refs EXIT=0
enum-sync EXIT=0
followup-backlog EXIT=0
go-test-count1 EXIT=0
import-order EXIT=0
instruction-format EXIT=0
md-emphasis EXIT=0
migration-license EXIT=0
playbook-index EXIT=0
progress-log-index EXIT=0
public-snapshot EXIT=0
stop-discipline EXIT=0
third-party-attribution EXIT=0
ui-japanese-literals EXIT=0
```

この手番で作った報告書 3 本を `check-md-emphasis.sh` のファイル引数モードへ渡した:

```text
$ bash scripts/check-md-emphasis.sh docs/progress/M55-04-completion-report.md docs/progress/m55-04-review.md docs/handover/design-reports/20261113-m55-04-design-exceptions.md
検出: 0 行(ファイル指定のためベースライン比較を行わない)
md-emphasis(files) EXIT=0
```

`check-doc-inventory.sh`（情報提供型）は「型に無いファイルなし」。本節を書き足した後に、完了報告を入力に取る 3 本をもう一度回した（本報告のコミットの直前）:

```text
progress-log-index EXIT=0
completion-report-md-emphasis EXIT=0
doc-inventory EXIT=0
md-emphasis(report) EXIT=0
```


## ■ 併せて更新が要るもの

- CHANGE 番号の消費: **なし**（CHANGE は設計卓が受理の手番で起票する＝指示書の CHANGE の行）。
- マイグレ連番の消費: **なし**。
- 版を上げた文書: **なし**。
- `docs-map.md`: 再生成しない（`D-979`）。
- `followup-backlog.md`: 編集しない（`D-838`）。followup `punish-move-filter-by-category-and-hide-no-punish` は設計卓が閉じる。
- 実施の状態: `docs/progress/progress-log.md` の末尾へ索引行を**追記済み**。設計伝達レポート `docs/handover/design-reports/20261113-m55-04-design-exceptions.md` を**作成済み**（本報告 ・索引行と同じコミット）。完了報告を入力に取る 3 本（`check-progress-log-index.sh` ・`check-completion-report-md-emphasis.sh` ・`check-doc-inventory.sh`）と常設の検査の全数は、本報告 ・索引行 ・レビュー報告 ・設計伝達レポートを書き終えた後に回し直した（§11.1）。
