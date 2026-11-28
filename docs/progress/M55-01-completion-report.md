# M55-01 完了報告——確定反撃サーチで相手の技を絞るのを既定にする ＋ ツリーの操作の失敗を画面に出す

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M55-01-punish-opponent-move-filter.md` v1.0.0 |
| ブランチ | `claude/modest-galileo-gdd084`（セッション開始時から claude/ ブランチ。`git switch -c` は打っていない） |
| 着手基点 | `94ad3ab8f8b29158676d7ffe70e009c229a8e1f7` |
| コミット | 実装 `793c467` ／ E2E `8351933` ／ 報告の草稿 `8a9bc1f` ／ 取り込み `d1b88f5` ／ レビュー ・設計伝達レポート `5a8636d` ・`a4c2aca` ／ 本報告の確定と索引行は §11 |
| 作成 | 製造担当（Claude Code）/ 2026-11-10 |

---

## 1. 要約

- **相手キャラがそろった直後は、ツリーを全件で出さず「相手の技を選ぶ」場を出す。** 選んだ技だけを成立ツリー ・「自動判定できない相手技」の両方に出す。「すべての技を出す」で今の全件、「技を絞る」で選び場へ戻る。
- **選択は URL の query `moves` だけに持つ**（`moves=all` ／ `moves=12,34`＝相手技の id）。壊れた値 ・その相手キャラに無い技は捨て、全部が捨てられたら選び場へ戻る。タブの切り替えでは保ち、相手キャラを替えたら捨てる（「すべて」も捨てる）。
- **新規登録の戻り先**: 戻り先 URL に今の選択を載せ、戻ったとき戻り先の相手技（`focusOpp`）が選択に無ければ足す（URL にも残す）。既存の開く ・札 ・フォーカスは不変。
- **(B)** 隠す ・採否の記録 ・採否の解除 ・採用の解除の失敗を、採用 ・変換と同じ形（`punishMutationErrorMessage` を通す理由つきのトースト）で出す。
- **Go ・マイグレ ・`GET /api/punish-finder` の応答の形 ・走査 ・pruning の意味は変えていない**（`git diff --stat 94ad3ab -- internal/ cmd/ migrations/` は空）。

## 1.1 Plan の承認（開発者の回答の引用）

AskUserQuestion への開発者の回答（2026-11-10）:

- 【撤退条件 1】選び場の材料＝「**既存APIを使う (Recommended)**」（技の一覧と分類は `/api/moves`、隠した技は `/api/punish-list` の `hiddenPrunings`。Go と応答の形は変えない）
- §9.4-1 選び場の形＝「**(a) 分類別一覧から複数選択 (Recommended)**」
- §9.4-2 保持＝「**(a) URL の query だけ (Recommended)**」
- §9.4-3 「すべて」の後＝「**(a) 絞り込みへ戻る (Recommended)**」

その後、計画（ExitPlanMode）が承認された。

## 2. §3.3 着手前の確認の結果

| # | 項目 | 結果 |
|---|---|---|
| 1 | 画面の今の流れ | `PunishSearchPage` が `self`（`useResolvedCharacterId`）・`opp` ・`guard`（既定 `just_parry`）を URL から読み、`usePunishTree`（`queryKeys.punishFinder.byMatchup`）で `GET /api/punish-finder` を呼ぶ。描画＝`PunishTree` → `PunishCandidatesSection`（`nodes`）／ `PunishManualSection`（`manualReviewNodes`） |
| 2 | 選び場の材料 | **撤退条件 1 に当たった**。応答は候補のある技と手動確認の技だけを持ち、**pruning 済み ・始動技 0 件 ・damage 0 の技は出ない**（`internal/service/punishfinder/scan.go` `classifyOpponentMove` ・`classifyOpponentMoves`）。**相手技の分類も応答に無い**。⇒ 案を並べて開発者が「既存 API」を選んだ（§1.1） |
| 3 | URL の query | self ・opp ・guard は `setParam`（push）。戻り先の目印は mount 時に lazy `useState` で 1 回読み、`stripPunishReturnParams` を replace で書く。`buildPunishReturnUrl` は self ・opp ・guard だけで組んでいた（⇒ 選択を足した） |
| 4 | 戻り先の差し込み口 | 撤退条件 2 には当たらない。ページが「選択 ∪ {focusOpp}」で絞った tree を最初の描画から渡すため、`PunishTree` の lazy な初期化（開く ・札 ・フォーカス）はそのまま効く |
| 5 | (B) の 4 つ | `PunishCandidatesSection.tsx` の `addPruning.mutate`（onSuccess だけ）／ `usePunishTreeActions.ts` の `deleteVerdict` ・`setVerdict`（オプション無し）／ `PunishComboRow.tsx` の `removePunish`（無し）。採用 ・変換は `materializeError.ts` の `adoptErrorMessage` ・`materializeErrorMessage`。**楽観的な更新は無い**（成功時に invalidate だけ）⇒ 失敗のとき画面は押す前のまま |
| 6 | 常設の golden | `PunishTree.golden.test.tsx` ＋ `testdata/punish-tree.golden.json`。赤になる見込み＝「pruning: 失敗してもトーストは出さない」1 本（実測も 1 本＝§5） |
| 7 | 影響を受ける E2E | 相手キャラを URL で渡してすぐツリーを期待するもの 11 spec ＋ 輝度の m50-06（§6） |
| 8 | 段 (ii) の基準値 | 直前のマージ 2 本（#460 ・#459）は `docs/` と `scripts/` の検査 ・生成器だけ（`git diff --name-only bd2fa2c^1 94ad3ab` の docs 以外＝`scripts/archive-resolved.sh` ・`scripts/generate-code-facts.sh`）。playbook §4.46 規約 3 で基準値は採っていない |

## 3. 実装（as-built）

| ファイル | 内容 |
|---|---|
| `web/src/features/punish/moveFilter.ts`（新規） | query `moves` の parse ・serialize、`withMoveSelected` ・`toggleMoveSelected`、`filterPunishTree`（`nodes` と `manualReviewNodes` を同じ選択で絞る）、`buildPunishMovePickEntries`（選び場の行と状態） |
| `web/src/features/punish/components/PunishMoveFilter.tsx`（新規） | 選び場。分類ごと（`MOVE_CATEGORY_ORDER` ・`moveCategoryLabel`）のチェックボックス ＋ 名前の検索欄 ・「すべての技を出す」・「選び直す / 選ぶ欄を閉じる」・「選択を外す」。全件の表示中は「技を絞る」だけを出す |
| `web/src/pages/PunishSearchPage.tsx` | 選択を読み、未選択なら選び場 ＋ 案内、選択ありなら絞った tree を `PunishTree` へ。`moves` の書き込みは replace。相手キャラを替えたら `moves` を消す。戻り先の相手技を選択に足す |
| `web/src/features/punish/returnTarget.ts` | `buildPunishReturnUrl` に任意の `moveSelection` を足した（未指定なら今までと同じ URL） |
| `PunishTree.tsx` ・`usePunishTreeActions.ts` | prop `moveSelection` を戻り先 URL へ渡す。採否の記録 ・解除に `onError` |
| `PunishCandidatesSection.tsx` ・`PunishComboRow.tsx` | pruning ・採用の解除に `onError` |
| `materializeError.ts` | `pruneErrorMessage` ・`verdictErrorMessage` ・`verdictClearErrorMessage` ・`unadoptErrorMessage`（共通の `punishMutationErrorMessage` を通す） |
| ロケール 5 言語 | `punish.filter.*`（17 キー）・`punish.toast.*Failed` ／ `*FailedWithReason`（8 キー）。ja ・en は直接、zh-Hans ・zh-Hant ・ko は `scripts/locale-merge.mjs`（3 言語とも「書いた: 25 件（合計 1956 ／ ja 1956）」） |

### 3.1 設計判断（複数案と選定理由）

- **選び場に並べる技**＝応答に出た技 ∪ 隠した技 ∪ 空中でない非 system の技。**推測: system の技は応答に出たときだけ並べる**——移動 9 code の除外はサーバの定数にあり、フロントへ写すと 2 か所で持つため。空中技は走査が完全に除外するため並べない。案＝(a) 応答の技だけ（候補なしの技を選べない＝§4.1 の印が成り立たない）／ (b) 技の一覧をすべて（移動 ・空中が並ぶ）→ 本案を採った。
- **印**＝`候補なし`（今のタブで結果に無い）／ `隠した技`（pruning）／ `自動判定できない`（手動確認に出る技）。選んだ技の欄にも同じ印を付けて残す（黙って消さない）。
- **query の名前と形**＝`moves`。値は相手技の id（code はキャラ間で同じ値を持つため id にした）。推測: 名前は本サブで決めた。
- **書き込みは replace**（チェックのたびに履歴を積まない）。相手キャラ ・自キャラ ・タブの push は今のまま。
- **絞り込みはページ側**で行い、`PunishTree` には絞った tree を渡す——golden の入力を変えない（§5 の差が (B) の 1 行だけになった）。絞った tree は query の文字列で memo する（戻り先のフォーカスの effect が tree を見ているため、描画ごとに参照を変えない）。
- **`usePunishList` の呼び方**＝相手キャラ未選択の間は guard に空を渡して無効にする（全相手キャラの一覧を取りに行かない。既存のテスト `PunishPages.defaultCharacter.test.tsx` が自キャラの値を見ているため self は渡し続ける）。
- **楽観的な更新は足していない**（無いため「失敗の前へ戻す」は今の形で満たす。テストで押下状態が変わらないことを見る）。

## 4. テスト

| ファイル | 本数 | 内容 |
|---|---:|---|
| `web/src/features/punish/moveFilter.test.ts`（新規） | 11 | parse（壊れた値 ・validIds ・全部捨て）・serialize ・足す ・切り替え ・絞る ・行の状態 ・`buildPunishReturnUrl` の `moves` |
| `web/src/pages/PunishSearchPage.moveFilter.test.tsx`（新規） | 13 | 選び場が出る ・行と印 ・2 つ選ぶ（ツリー ・手動確認）・候補なしで残る ・すべて / 絞る ・URL から開く ・壊れた値 ・全部壊れた値 ・タブで保つ ・相手を替えて捨てる ・戻り先の技を足す ・「すべて」なら足さない ・旧い戻り先 URL ・戻り先 URL に選択を載せる |
| `web/src/features/punish/components/PunishTree.mutationErrors.test.tsx`（新規） | 5 | (B) 4 つの失敗のトーストと押下状態の不変 ＋ 理由の無い失敗 |
| `web/e2e/m55-01-punish-move-filter.spec.ts`（新規） | 1 | 相手キャラを画面で選んだ直後に全件が出ない → 2 技を選ぶとその 2 つだけ → 再読込 → すべて → 絞る |

## 5. 常設の golden の差（`SUPP-001` §5.5.9）

更新＝`cd web && TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/features/punish/components/PunishTree.golden.test.tsx`（EXIT=0 ・49 passed）。差は次の 2 つだけ。

| 差の行 | 理由 |
|---|---|
| シナリオ「pruning: 失敗してもトーストは出さない」の手番「相手技 10 を隠す」の効果の末尾に `{"ev":"toast.error","message":"隠せませんでした: boom","opts":null}` が足された | §2.3 の理由 (2)＝(B) のトースト |
| 同シナリオの名前を「pruning: 失敗は理由つきのトーストで出す(M55-01)」へ（テストの name と JSON のキー） | 同 (2)。旧い名前は撤回した振る舞いを述べる失効記述になるため |

**(1) 絞り込みの既定による差は 0**（絞り込みはページ側で行い、`PunishTree` の入力は変えていない）。更新の後、`TACPENDIUM_UPDATE_GOLDEN` を付けずに回して EXIT=0 ・49 passed を確かめた。

## 6. 既存の E2E に足した手順（§2.3）

**理由はすべて同じ 1 つ**＝相手キャラを URL で渡した直後にツリーが出ることを前提にしており、本サブの既定（選び場）では出ないため。**goto の URL に `&moves=all`（「すべての技を出す」と同じ状態）を足した**。戻り先 URL を正規表現 ・文字列で比べている行は、戻り先 URL が今の選択を運ぶようになったため `&moves=all` を足した。

| spec | 直した行 | 理由 |
|---|---:|---|
| `m18-02-punish-search.spec.ts` | 1 | goto |
| `m18-03c-drainage.spec.ts` | 6 | goto 5 ・戻った URL の比較 1 |
| `m43-05-notation-tc-aerial.spec.ts` | 1 | goto |
| `m43-10-punish-adopt-pc-only.spec.ts` | 1 | goto |
| `m43-12-drive-impact-punish.spec.ts` | 1 | goto |
| `m43-13-punish-registration-lock.spec.ts` | 2 | goto |
| `m43-14-punish-registration-return.spec.ts` | 4 | goto 2 ・戻った URL の比較 2 |
| `m43-15-punish-tree-lane.spec.ts` | 5 | goto 3 ・戻った URL の比較 2 |
| `m48-08-punish-preset-alias.spec.ts` | 2 | goto |
| `m50-03-punish-setplay-setup-dark.spec.ts` | 1 | goto（ツリーの色を見ている） |
| `m50-06-all-routes-dark.spec.ts` | 1 | goto（輝度。ツリーを描いた画面を見続けるため） |
| `m51-02b-punish-intake-export-en.spec.ts` | 2 | goto（英語の見張り。全件で見る） |

**英語の見張りの E2E**＝選び場の技名は `data-i18n-data="move"` の印で除く（文字列で除いていない）。m51-02b は「すべて」の状態で見るため、選び場の欄は「技を絞る」のボタンだけになる。

## 7. 破壊確認（§4.5）

**(1) 絞り込みを外す**（`filterPunishTree` の先頭に `const BREAK = true as boolean; if (BREAK && sel.kind !== "none") return tree;`）。★最初の 2 回の壊し方は `tsc` が型の誤りで止めたため数えず、型が通る形に直してから数えた（`TSC=0`）。

```
     × 成立ツリーと手動確認を同じ選択で絞る 7ms
     × 技を 2 つ選ぶ ⇒ その 2 つだけがツリー ・手動確認のセクションに出て、URL に残る 142ms
     × 選んだ技が結果に無いとき、選んだ技の欄に「候補なし」の印で残る(黙って消さない) 31ms
     × URL の選択から開く(再読込 ・共有)／ 壊れた値は捨てる 31ms
     × ガード種別のタブを切り替えても選択を保つ 43ms
      Tests  5 failed | 19 passed (24)
```

E2E（`make e2e-only P="m55-01-punish-move-filter.spec.ts"`・EXIT=2）:

```
  ✘  1 [chromium] › e2e/m55-01-punish-move-filter.spec.ts:59:3 › M55-01 確定反撃サーチ: 相手の技を絞るのが既定 › 相手キャラを選んだ直後は全件が出ず、技を 2 つ選ぶとその 2 つの候補だけが出る (16.3s)
    Error: expect(locator).toHaveCount(expected) failed
    Expected: 2
    Received: 66
  1 failed
```

**(2) 戻り先の技を選択に足すのを外す**（ページの `withMoveSelected(` 2 か所を恒等の関数へ。`TSC=0`）:

```
     × 新規登録から戻る: 戻り先の相手技が選択に無ければ足して開き、URL にも残す(目印は消す) 32ms
     × 新規登録から戻る: 選択が無い URL(旧い戻り先)でも戻り先の相手技を選んで開く 24ms
      Tests  2 failed | 11 passed (13)
```

**(3) pruning の `onError` を外す**（`onError: (e) => void [e, pruneErrorMessage]`。`TSC=0`）:

```
     × pruning(隠す)の失敗: 理由つきのトースト ・成功のトーストは出さない 1169ms
     × 理由の無い失敗(本文が解釈できるが理由が無い): 前置きだけのトースト 1017ms
     × pruning: 失敗は理由つきのトーストで出す(M55-01) 51ms
      Tests  3 failed | 51 passed (54)
```

**3 つとも戻した。** 各回の後に回した（レビュー 低-6 を受けてブロックで貼る）:

```
$ git status --short     # (1) の後
$ git status --short     # (2) の後
$ git status --short     # (3) の後
```

（3 回とも出力なし＝作業ツリーは HEAD と同じ）

## 8. 段 (ii) の結果（`rules-work-map` §1.1＝画面 ＋ E2E spec）

**★取り込み（`d1b88f5`）の後に回し直した値**（`rules-work-map` §1.2 の取り込みの行）。出力はファイルへ全量を落とし、パイプを挟まずに判定した。

```bash
cd web && pnpm install --frozen-lockfile; echo "EXIT=$?"     # EXIT=0（取り込みの前に 1 回）
make test-go-debug > go.txt 2>&1; echo "EXIT=$?"              # EXIT=0
grep -cE "^--- FAIL" go.txt                                   # 0（ok の行 73）
make test-web > web.txt 2>&1; echo "EXIT=$?"                  # EXIT=0
#  Test Files  311 passed (311)
#       Tests  4531 passed (4531)
make e2e > e2e.txt 2>&1; echo "EXIT=$?"                       # EXIT=0
#   598 passed (12.8m)
grep -c '✘' e2e.txt                                           # 0
```

- **★Vitest の 1 回目は EXIT=2 だった**（`ComboEditor.golden.test.tsx` の「punish-dash-lead-drive-impact」1 本＝リアルタイムの重複検知の `POST` が 1 件多い）。本サブは `web/src/features/combo/` に触れていない（`git diff --stat 94ad3ab -- web/src/features/combo` は空）。同ファイルだけを 3 回回して 3 回とも EXIT=0 ・76 passed、全数のやり直しで上の EXIT=0。負荷の下の時間の窓の競合と推測し、設計伝達レポート §4-3 に followup の候補として書いた。
- E2E は取り込みの前にも回したが、取り込みでソースを変えるため途中で止めた（その時点で 381 passed ・失敗 0）。上の値は取り込みの後の全数である。m55-01 の spec 3 本も上の全数に入っている。

段 (i) で回したもの（取り込みの後）:

```bash
cd web && pnpm exec tsc --noEmit -p tsconfig.json; echo "EXIT=$?"   # EXIT=0
cd web && pnpm typecheck:e2e; echo "EXIT=$?"                        # EXIT=0
make e2e-only P="m55-01-punish-move-filter.spec.ts m51-02b-punish-intake-export-en.spec.ts m43-14-punish-registration-return.spec.ts"   # EXIT=0 ・9 passed
```

取り込みの前の段 (i): `make e2e-only P="<ルート /punish/search の 14 spec ＋ m55-01>"` EXIT=0 ・123 passed (3.7m)。

### 8.1 常設の検査（コマンドごと）

`docs/process/rules-machine-checks.md` に名のある `scripts/check-*.sh` からリリース系 5 本を除いた 21 本（`grep -oE "scripts/check-[a-z0-9-]+\.sh" docs/process/rules-machine-checks.md | sort -u` で拾った）。§7.3 の 4 本はこの中に入っている。**完了報告を入力に取る 3 本**（`check-progress-log-index` ・`check-completion-report-md-emphasis` ・`check-doc-inventory`）**は本報告と索引行を書いた後に回し直した値**である。

```
check-artifact-integrity.sh EXIT=0
check-browser-storage-keys.sh EXIT=0
check-change-number-sync.sh EXIT=0
check-code-doc-refs.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-derived-docs.sh EXIT=0
check-doc-inventory.sh EXIT=0
check-doc-refs.sh EXIT=0
check-enum-sync.sh EXIT=0
check-followup-backlog.sh EXIT=0
check-go-test-count1.sh EXIT=0
check-import-order.sh EXIT=0
check-instruction-format.sh EXIT=0
check-md-emphasis.sh EXIT=0
check-migration-license.sh EXIT=0
check-playbook-index.sh EXIT=0
check-progress-log-index.sh EXIT=0
check-public-snapshot.sh EXIT=0
check-stop-discipline.sh EXIT=0
check-third-party-attribution.sh EXIT=0
check-ui-japanese-literals.sh EXIT=0
```

## 9. 変更統計

`git diff --stat 94ad3ab`（取り込み前の時点）: 32 files changed, 1533 insertions(+), 66 deletions(-)。取り込みの後の全体は §11。**新規ファイル 7 本（`moveFilter.ts` ・`moveFilter.test.ts` ・`PunishMoveFilter.tsx` ・`PunishTree.mutationErrors.test.tsx` ・`PunishSearchPage.moveFilter.test.tsx` ・`m55-01-punish-move-filter.spec.ts` ・本報告）は `+` だけ**（`git diff --numstat` で deletions 0）。deletions のあるファイルは既存のファイルの書き換えだけ（E2E の goto の行の置き換え ・ロケールの末尾行のカンマ ・各部品の差し替えた行）。

## 10. 開発者の手動確認（§7.1-4）

**2026-11-10 開発者の確認＝5 点すべて問題なし**（1〜4 を先に、5 は下の「ブロック」の手順で 4 つのトースト「隠せませんでした: Failed to fetch」「採否を記録できませんでした: Failed to fetch」「採否の記録を解除できませんでした: Failed to fetch」「確定反撃の採用を解除できませんでした: Failed to fetch」をすべて確認）。 あわせて出た使い勝手の要望（種別単位で出す ・確定反撃がない技は出さない）はスコープ外とされ、設計伝達レポート §4-6 に followup の原稿として申し送った。確かめる 5 点:

1. 相手キャラを選んだ直後に選び場が出る（ツリーは出ない）
2. 技を 2 つ選ぶとその 2 つだけが出る（成立ツリー ・自動判定できない相手技）
3. 「すべての技を出す」で今の全件
4. 新規登録から戻ると戻り先の技が選択に入って開く
5. ツリーの操作の失敗でトーストが出る——**失敗の起こし方**（2026-11-10 訂正）:
   - **★旧い案内の 2 つは使えない。** (a) バックエンドを止めて画面へ戻ると、TanStack Query の既定 `refetchOnWindowFocus` がツリーを取り直し、失敗すると画面全体が「走査に失敗しました: HTTP 500:」に置き換わる（押すボタンが消える。開発者の確認で実際に起きた）。(b) DevTools の Offline は、TanStack Query v5 の既定 `networkMode: 'online'` が mutation を送らずに一時停止するため、失敗にならずトーストも出ない（`web/src/main.tsx` は networkMode を変えていない）。
   - **下準備**（ブロックの前に）: 自キャラ ・相手キャラを選び、技を選んで相手技 → 始動技を開く。どれかの始動技で「採用」を押して記録しておく（解除の確認用）。どれかのコンボを「確定反撃に採用」して「確定反撃に採用済み」にしておく（採用の解除の確認用）。
   - **ブロック**: F12 → DevTools 右上の「⋮」→「More tools」→「Request conditions」（旧い版は「Network request blocking」）→ 機能を有効にし、パターン `*://*:*/api/combo-punish*` を足して「ブロック」にする（★新しい版は URLPattern の書き方しか受けず、`*combo-punish*` は「This pattern failed to parse as a URLPattern」で無効になる＝開発者の確認で実際に起きた）（当たるのは書き込みの `/api/combo-punish-prunings` ・`/api/combo-punish-starters` ・`/api/combo-punishes` だけ。ツリーの取得 `/api/punish-finder` ・`/api/punish-list` は当たらない）。
   - **押すもの と 出るトースト**（理由の部分はブラウザの文言。Chrome ・Edge は `Failed to fetch`）: 「確定反撃のない技なので隠す」→「隠せませんでした: Failed to fetch」／ 記録していない始動技の「採用」か「不採用として記録」→「採否を記録できませんでした: …」／ 下準備で記録した（押下状態の）「採用」をもう一度 →「採否の記録を解除できませんでした: …」／ 下準備の「確定反撃に採用済み」→「確定反撃の採用を解除できませんでした: …」。あわせて画面が押す前のまま（相手技が消えない ・押下状態が変わらない）こと。
   - 終わったらブロックのチェックを外す。

## 11. レビュー ・取り込み

- レビュー報告 `docs/progress/m55-01-review.md`（fresh subagent。fork ではない）。**高 2 / 中 2 / 低 6 ＝ 全 10 件。採用 10 / 不採用 0。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。** 採否と理由はレビュー報告の末尾「取り込み結果（自動トリアージ）」。
- 取り込み（`d1b88f5`）: 高-1 失効コメント 3 か所 ／ 中-2 E2E 2 本（選択の外の目印で戻る ・キャンセルで選択を保つ）／ 低-1 選び場に並ばない id を捨てる ／ 低-2 隠した技の一覧が無いときは印を出さない（状態 `unknown`）／ 低-3 `satisfies MoveCategory` ／ 低-5 m51-02b に選び場の英語の見張り ／ 中-1 ・低-6 は本報告の §7 ・§8 の形。高-2 は E2E 全数 ・索引行 ・設計伝達レポートで埋めた（開発者の手動確認は §10 のとおり開発者の手番）。低-4 は設計伝達レポート §1-3 に挙動として書いた。
- テストの数（取り込みの後）: `moveFilter.test.ts` 12 本 ・`PunishSearchPage.moveFilter.test.tsx` 14 本 ・`PunishTree.mutationErrors.test.tsx` 5 本 ・E2E `m55-01-punish-move-filter.spec.ts` 3 本（§4 の表は取り込み前の数）。
- 設計伝達レポート: `docs/handover/design-reports/20261110-m55-01-design-exceptions.md`（§2 は 0 件）。

## ■ 併せて更新が要るもの

- CHANGE 番号の消費: **なし**（CHANGE は設計卓が受理の手番で起票する＝指示書の CHANGE の行）。
- マイグレ連番の消費: **なし**。
- 版を上げた文書: **なし**。
- `docs-map.md`: 再生成しない（`D-979`）。
- 実施の状態: `docs/progress/progress-log.md` の末尾へ索引行を**追記済み**（本報告と同じコミット）。設計伝達レポートは**作成 ・push 済み**（`5a8636d` ・`a4c2aca`）。完了報告を入力に取る 3 本は、両方を書いた後に回し直した（§8.1 の値）。
