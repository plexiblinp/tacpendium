# M66-01 完了報告: 小さな直し 3（セットプレイの編集の別タブの穴 ・保存の失敗のトースト ・戻り先のフォーカス ・ゲームパッドの切断）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M66-01-small-fixes-setup-version-and-focus.md` v1.0.0 |
| 実施 | `/ipf M66-01`（`implement_plan_full`）。2026-12-01 |
| ブランチ | `claude/quirky-shannon-3o95va`（入口の確認＝main ・detached ではないため作らなかった） |
| 着手基点 | `f303c5e` |
| 型 | フロント ＋ テスト。スキーマ ・マイグレ ・API ・ブラウザストレージのキーは変えていない |

---

## 1. Plan の承認（§9.4）の引用

Plan を示し、開発者が対話（選択式の問い）で答えた。逐語：

| # | 問い | 開発者の答え |
|---|---|---|
| §9.4-1 | 404 ・本文のある 5xx のトーストの文 | 「保存できませんでした。(Recommended)」＝`setup.editor.saveFailed` へ揃える |
| §9.4-2 | 戻り先の待ちの捨て方 | 「閉じたら待ちを捨てる(Recommended)」 |
| §9.4-3 | 取り直しでフォームを上書きしないときの知らせ | 「知らせない(Recommended)」 |
| 追加 1 | コピー元から作る新規の画面（`?copyFrom=`）の取り直しでも入力が上書きされる件 | 具体例の説明を求めた上で「本サブで直す」 |
| 追加 2 | 古いキャッシュで編集画面を開いたとき（取り直しの結果は入らず、保存で 409） | 「そのまま受け入れる(Recommended)」 |
| 計画 | 作業順 1〜8 ・新規 E2E 1 本 ・破壊確認 3 つ ・段 (ii) 全数 | 「承認、実装へ」 |

- ★追加 1 は指示書 §4.1 の「新規の画面は今のまま」からの逸脱である（開発者の決定）。**版を送らない ・POST の振る舞いは変えていない**——変えたのは「コピー元を入れる」の回数（id ごとに 1 度）だけ。設計伝達レポート §2 に書く。
- 撤退条件（§9.3）には当たらなかった（§2 の 3.3-2）。

## 2. §3.3 着手前の確認（結果）

### 3.3-1 §1.1 の 4 つは main（`f303c5e`）で在った

4 つとも在った（「既に直っていた」は 0 件）。

| # | 在った形 |
|---|---|
| 1 | `useSetupEditorForm.ts` の `useEffect(..., [loaded])` が入力 ・基準を入れ直す ／ `useSetupSave.ts` が `version: loaded.version` を送る |
| 2 | `useSetupSaveRejection.ts` の else が `unreachableMessage(err, t) ?? t("setup.editor.networkError")` |
| 3 | `usePunishReturnFocus.ts` の依存が `[tree, pendingFocus, refreshing, expandedMaterialized]`（開閉を見ない）／ golden が凍結 |
| 4 | `useGamepadPolling.ts` の `handleDisconnected` が `snapshotRef` ・軸の静止値を残す ／ golden が凍結 |

### 3.3-2 セットプレイの編集とコンボの編集の対照（編集の画面＝PATCH）

| 項目 | コンボの編集（写す元・変えていない） | セットプレイ（着手前） | セットプレイ（後） |
|---|---|---|---|
| 送る版 | `baseVersion`＝開いたときの版（`useState`） | live の `loaded.version`（取り直しで進む） | **開いたときの版**（`useSetupEditorForm` の `baseVersion`）。保存の成功で応答の版へ進める |
| フォームの入れ方 | `useState` の初期値で 1 度 | 取り直しのたびに入れ直す | **その id で初めて届いたときに 1 度だけ**（ref で id を覚える） |
| 保存していないかの基準 | 開いたときの値 | 取り直しで戻る | 開いたときの値 ／ `markSaved` |
| 別のタブの保存の後に保存 | 409 ⇒ 競合のダイアログ | 200（上書き） | **409 ⇒ 版の不一致のモーダル**（中身は今のまま） |
| ［読み込み直す］ | `location.reload` | 同 | 同（最初から作り直す） |
| 保存の後 | inline の出口はフォームが残る | `setQueryData` で入れ直し → `leaveBack` | `setBaseVersion(応答)` → `markSaved` → `leaveBack`（入れ直さない） |

- **「マウント中に 1 度」ではなく「id ごとに 1 度」にした理由**＝`/combos/:comboId/setups/new` と `/setups/:setupId` は同じ位置で本画面を描き、重複のリンクで別のセットプレイへ移っても再マウントされない（`useSetupSaveRejection` の既存の注記）。移った先では入れる必要がある。
- 新規の画面（POST）：版を送らない（不変）。コピー元を入れる処理は §1 の追加 1 で id ごとに 1 度へ。
- **撤退条件 1**（取り直しで入れ直すことを前提にした振る舞い）：無し。取り直しの結果に頼るのは保存の後の `setQueryData` の入れ直しだけで、直後に `leaveBack` で画面を離れる。技の名前は moves の取得から引く（セットプレイの取得に頼らない）。
- **撤退条件 2**（部品を他の画面も使う）：無し。`useSetupEditorForm` ・`useSetupSave` ・`useSetupSaveRejection` の呼び手は `SetupEditorPage` だけ（`grep -rn` で確認）。

### 3.3-3 保存の失敗の経路

| 失敗の種類 | トースト（前 → 後） | 画面の上の欄 | モーダル |
|---|---|---|---|
| 入力の誤り（400） | 保存できませんでした。（不変） | 誤りの表示（不変） | — |
| 重複 | 保存できませんでした。（不変） | 重複のバナー（不変） | — |
| 版の不一致 | 無し（不変） | — | 版の不一致（不変） |
| **404 `not_found`** | 通信エラーが発生しました。 → **保存できませんでした。** | サーバーの文（不変） | — |
| **本文のある 5xx** | 通信エラーが発生しました。 → **保存できませんでした。** | サーバーの文（不変） | — |
| 本文の無い 5xx ・`fetch` の失敗 | `unreachableMessage`（不変） | `unreachableMessage`（不変） | — |

- 判定は既存の `unreachableMessage` ・`classifySaveError` のまま（新しい判定を作っていない）。
- `setup.editor.networkError` は呼び手が 0 になったため 5 言語から外した（`comboEditor.toast.networkError` は別のキーで、コンボの編集が使う。触っていない）。

### 3.3-4 戻り先の待ち（`pendingFocus`）

| 場面 | 着手前 | 後 |
|---|---|---|
| 目印が捨てられた（タブ ・キャラの変更） | 捨てる | 捨てる（不変） |
| 置いた | 捨てる | 不変 |
| 取り直しが済んでも置く先が無い | 捨てる | 不変 |
| 置く先が DOM に無い（閉じている） | 待ちを残す ⇒ 次の `tree` ・`refreshing` ・`expandedMaterialized` の変化で勝手に開いて飛ぶ | **利用者が置く先の相手技 ・始動技を閉じたら捨てる**（開き直しても、後の取り直しでも置かない） |
| 目印でない相手技を開閉 | 待ちは残る | 待ちは残る（不変） |

- 決め（§9.4-2）の実装の形＝**閉じる操作の側**（`PunishTree` の `toggleOpp` ・`toggleStarter`）で、閉じる前に開いていたかと、置く先（`findReturnNode(tree, pendingFocus)`）が閉じる対象かを見て `setPendingFocus(null)`。effect で開閉の状態を見る案は、取り直しの後にまだ開いていないノードへ移ったとき等に誤って捨てうるため採らなかった。手動確認のノードは閉じる操作が無いため当たらない。

### 3.3-5 既存のテストの前提

- 常設の golden（`SUPP-001` §5.5.10）：`SetupEditorPage.golden.test.tsx`（トーストの文）・`PunishTree.golden.test.tsx`（1 場面）・`PhysicalInputProvider.golden.test.tsx`（`real-polling-frames-and-disconnect-event`）。ほかの golden は差 0（§5.2 の diff）。
- Vitest：`SetupEditorPage.conflict.test.tsx` ・`SetupEditorPage.copy.test.tsx` ・`useSetupSave.test.tsx` ・`PunishTree.returnTarget.test.tsx`。
- 段 (i) の E2E：`bash scripts/e2e-specs-for-route.sh /combos/:comboId/setups/new /setups/:setupId /punish/search` → 28 本（下 §7.2）。`e2e-specs-for-files.sh` は 0 本。

### 3.3-6 段 (ii) の基準値

編集を始める前（`f303c5e`）に取った（§7.1）。

## 3. 作ったもの（as-built）

### 3.1 セットプレイの編集（§4.1）

- `useSetupEditorForm.ts`：`baseVersion` を持つ。`loaded` ・`copySource` の投入を「**開くごとに 1 度**」に（ref に入れた id と違う id が届いたら入れる ・**対象が外れたら〔`loaded` が `undefined` になったら〕ref を捨てる**）。`baseVersion` ・`setBaseVersion` を返す。
  - ★**1 回目の段 (ii) で赤を出して直した**（`e42302a`）。最初の実装は「id ごとに 1 度」で ref を捨てなかったため、**編集 #N →［コピー］（登録）→ 重複のリンクで #N の編集へ戻る**と、同じ id として入れ直さず、コピーで書いた名前が #N の編集画面に残った。`m45-03-duplicate-link.spec.ts:105`（セットプレイの重複のリンク）が `Expected: "e2e-m45-03-…" Received: "e2e-m45-03-…-dup"` で検出した（§7.3）。
  - 取り直しの間は react-query が前の data を返し続けるため、ref を捨てる分岐には当たらない（取り直しで入れ直さない、は保たれる）。
- `useSetupSave.ts`：PATCH は `version: baseVersion ?? loaded.version`（`?? loaded.version` は投入 effect が走る前の 1 描画だけの保険）。成功時 `setBaseVersion(saved.version)`。
- `SetupEditorPage.tsx`：つなぐだけ。

### 3.2 トースト（§4.2）

- `useSetupSaveRejection.ts` の else：`unreachableMessage(err, t) ?? t("setup.editor.saveFailed")`。
- ロケール 5 言語から `setup.editor.networkError` を外した。

### 3.3 戻り先（§4.3）

- `PunishTree.tsx`：`toggleOpp` ・`toggleStarter` で待ちを捨てる。`usePunishReturnFocus.ts` は注記だけ。

### 3.4 ゲームパッド（§4.4）

- `useGamepadPolling.ts` の `handleDisconnected`：`snapshotRef.current = null` ・`setAxesBaseline(null)` を足した（機体が 0 台の経路と同じ）。機体ごとの静止値の表（`baselineRef`）は 0 台の経路と同じく残す（選び直しで `setAxesBaseline` が戻す）。割り当て ・プロファイルの解決は不変。
- 選び直しのフレームで `onSample` が同じ押下で呼ばれるが、ステップの検出は自分の前の押下の状態と比べるため新しい立ち上がりにならない（golden の当該場面にステップの出力が無いことで確認）。

### 3.5 推測で決めたこと（§9.2）

- 推測: `baseVersion` ・`setBaseVersion` ・`hydratedLoadedIdRef` ・`hydratedCopyIdRef` ・`pendingTreeNode` の名前、新規のテストファイル名 `useGamepadPolling.test.ts` ・E2E の `m66-01-setup-editor-refetch.spec.ts`。

### 3.6 変えていないもの（§7.1-2）

API ・スキーマ ・ブラウザストレージ ・コンボの編集 ・届かない失敗の文面 ・画面の上の欄の文面。`internal/` ・`migrations/` ・`docs/design/` ・`followup-backlog.md` ・`go.mod` ・`web/package.json` は差分 0（§4）。

## 4. 変更統計（`NEW-FILE-OVERWRITE-GUARD`）

取り込み後の最終のソース（`9169582`。本報告 ・レビュー報告 ・設計伝達レポート ・progress-log ・撮影の文書は除く）：

```
$ git diff --stat f303c5e -- web/
 web/e2e/m66-01-setup-editor-refetch.spec.ts        | 109 +++++++++++++++
 web/src/features/gamepad/useGamepadPolling.test.ts | 119 ++++++++++++++++
 web/src/features/gamepad/useGamepadPolling.ts      |   6 +
 .../testdata/physical-input-provider.golden.json   |  21 +++
 .../punish/components/PunishTree.golden.test.tsx   |   8 +-
 .../components/PunishTree.returnTarget.test.tsx    |  61 ++++++++
 web/src/features/punish/components/PunishTree.tsx  |  28 +++-
 .../punish/components/punishTreeHelpers.ts         |   2 +-
 .../components/testdata/punish-tree.golden.json    |  23 +--
 .../punish/components/usePunishReturnFocus.ts      |   3 +-
 web/src/features/setup/hooks/useSetupEditorForm.ts |  46 +++++-
 web/src/features/setup/hooks/useSetupSave.test.tsx |  33 +++++
 web/src/features/setup/hooks/useSetupSave.ts       |  14 +-
 .../features/setup/hooks/useSetupSaveRejection.ts  |   6 +-
 web/src/locales/en.json                            |   3 +-
 web/src/locales/ja.json                            |   3 +-
 web/src/locales/ko.json                            |   3 +-
 web/src/locales/zh-Hans.json                       |   3 +-
 web/src/locales/zh-Hant.json                       |   3 +-
 web/src/pages/SetupEditorPage.conflict.test.tsx    | 155 +++++++++++++++++++--
 web/src/pages/SetupEditorPage.copy.test.tsx        |  25 +++-
 web/src/pages/SetupEditorPage.tsx                  |   2 +
 .../pages/testdata/setup-editor-page.golden.json   |   6 +-
 23 files changed, 622 insertions(+), 60 deletions(-)

$ git diff --stat f303c5e -- internal/ migrations/ docs/design/ docs/handover/followup-backlog.md go.mod web/package.json
（出力なし）
```

- 新規のつもりのファイル 2 本（`m66-01-setup-editor-refetch.spec.ts` ・`useGamepadPolling.test.ts`）は `+` だけ。作る前に `ls` で同名が無いことを確かめた。
- `punish-tree.golden.json` の deletions 23 は当該の 1 場面の名前 ・最後の手のフォーカス ・スクロールの効果（§5.2）。ロケールの deletions は `networkError` の行と、その直前の行末のカンマ。

## 5. テスト

### 5.1 足したテスト

| ファイル | 中身 |
|---|---|
| `SetupEditorPage.conflict.test.tsx` | 取り直しで入力が残る ／ 触っていなくても入れ直さない ／ 取り直しの後の保存は開いたときの版（2）を送る ／ 保存の後は応答の版へ進み続けて保存すると新しい版 ／ 別の id へ移ったらその値と版。トースト＝本文のある 500 ・404 は「保存できませんでした。」、対照＝`fetch` の失敗 ・本文の無い 500（既存）・400 ・重複 ・版の不一致 |
| `SetupEditorPage.conflict.test.tsx`（`e42302a`） | 対象が外れてから同じ id へ戻ったら入れ直す（m45-03 の経路）。★同時にこのファイルの `useSetup` のモックを「id が null なら data を返さない」へ直した——id=null にも data を返していたため、コピー元の投入が走って編集の投入の検証を覆い隠していた（ref を捨てる分岐を外しても緑のままだった。直した後は外すと赤＝`Tests  1 failed | 29 passed (30)`） |
| `SetupEditorPage.copy.test.tsx` | コピー元が新しい内容で届き直しても最初の値のまま |
| `useSetupSave.test.tsx` | 開いたときの版を送り loaded の版を送らない ／ 成功で応答の版へ |
| `PunishTree.returnTarget.test.tsx` | 相手技を閉じたら置かない ／ 始動技を閉じたら置かない ／ 目印の始動技が今のツリーに無い間に閉じても捨てる（レビュー 中-1・`0927eeb`）／ 対照＝目印でない相手技の開閉では待ちが残る |
| `useGamepadPolling.test.ts`（新規） | 切断の通知 → 同じ機体を押下を変えずに選び直すと snapshot ・軸の静止値が入る ／ 対照＝別の機体の通知 ・0 台の経路 |
| `web/e2e/m66-01-setup-editor-refetch.spec.ts`（新規） | 同じ文脈の 2 タブ ・幅 1280。B が書きかけ → A が保存 → B で `focus` → 入力が残る → 保存で PATCH 409 ・版の不一致のモーダル ・入力が残る ・A の保存が生きている。母集団は自分で作る親コンボに閉じる（`E-1016`） |

### 5.2 直したテスト ・golden

- `SetupEditorPage.conflict.test.tsx`：既存の「本文のある 500 は『通信エラーが発生しました。』のまま」を §9.4-1 へ。既存の「成功時に…」のモックの `onSuccess` に応答を渡すようにした（実物の mutation は応答を渡す。渡さないと `saved.version` で落ちた）。
- golden（`TACPENDIUM_UPDATE_GOLDEN=1` で再生成し、diff を読んだ）：
  - `setup-editor-page.golden.json`：トーストの文 3 か所だけ（`通信エラーが発生しました。` → `保存できませんでした。`）。PATCH の本文は差 0。
  - `punish-tree.golden.json`：「戻り先: 待っている間に相手技を閉じたら…」の 1 場面だけ（名前 ・最後の手のラベル ・`focused` と `scrollIntoView` ・`focus` の効果が消える）。
  - `physical-input-provider.golden.json`：`real-polling-frames-and-disconnect-event` の「切断の通知」に `axesBaseline: null`、「次のフレーム」に `axesBaseline` ・`held` ・`padId` ・`snapshot` が入る（21 行の追加だけ）。

### 5.3 破壊確認（§4.5）

**(1) 送る版を live の `loaded.version` へ戻す**（`useSetupSave.ts`。E2E は未使用変数でビルドが落ちるため `(void baseVersion, loaded.version)` の形で外した）

```
-        input: { name, description, steps, version: baseVersion ?? loaded.version },
+        input: { name, description, steps, version: (void baseVersion, loaded.version) },
VITEST EXIT=1
     × 編集は開いたときの版を送り、取り直しで進んだ loaded の版を送らない
     × ★取り直しの後に保存すると、開いたときの版(2)を送る(3 を送らない)
     × 保存が済んだら応答の版へ進め、続けて保存すると新しい版を送る
      Tests  3 failed | 34 passed (37)
E2E EXIT=2   (m66-01-setup-editor-refetch.spec.ts)
    Expected: 409
    Received: 200
  1 failed
```

**(2) トーストの分岐を旧へ戻す**（else だけ。`setup.editor.networkError` は外したため、同じ文の `comboEditor.toast.networkError` を差した）

```
-      toast.error(unreachableMessage(err, t) ?? t("setup.editor.saveFailed"));
+      toast.error(unreachableMessage(err, t) ?? t("comboEditor.toast.networkError"));
EXIT=1
✓ fetch の失敗は届かないの文
✓ 本文の無い 500 は届かないの文の末尾に（HTTP 500）
× ★本文のある 500 は「保存できませんでした。」(通信エラーと述べない)
× ★404 は「保存できませんでした。」(通信エラーと述べない)
✓ 対照: 入力の誤り(400)は「保存できませんでした。」のまま
✓ 対照: 重複は「保存できませんでした。」のまま
✓ 対照: 版の不一致はトーストを出さない(モーダルへ)
      Tests  2 failed | 27 passed (29)
```

（届かない失敗 ・入力の誤り ・重複は緑のまま＝`E-950`。★1 度、置換の形が広すぎて 400 ・重複の行まで書き換えた試行があった。それは破壊確認として数えず、else の 1 行だけの形で取り直した上の出力が正）

**(3) 切断の通知の `snapshotRef.current = null;` を外す**

```
-        snapshotRef.current = null;
EXIT=1
     × ★切断の通知の後、同じ機体が押下を変えずに選び直されたら snapshot が入る
     × real-polling-frames-and-disconnect-event
      Tests  2 failed | 33 passed (35)
```

**参考（追加の破壊確認）**：§4.3 の `toggleOpp` の捨てる 1 行を外すと「★待っている間に相手技を閉じたら…」が赤（`Tests  1 failed | 16 passed (17)`）。

戻した後の `git status --short`（(1)〜(3) それぞれの後に取った。どれも空）：

```
$ git status --short
（出力なし）
```

## 6. 開発者の手動確認（§7.1-4）

**【実施済み＝2026-12-03 開発者】** (a)〜(c) は期待どおり。(d) は直した経路を再現できなかった（下表の注）。製造は手順を示して結果を受け取った。代わりの確認として、(a) と同じ手順を実物の Chromium で回す E2E と撮影も残してある。

| # | 手順 | 開発者の確認 | 製造の代わりの確認 |
|---|---|---|---|
| (a) | セットプレイの編集画面を 2 つのタブで開き、片方で保存 → もう片方へ戻る → 入力が残り、保存で版の不一致のモーダル | 問題なし（窓へ戻っても入力が残り、保存で版の不一致のモーダル） | E2E `m66-01-setup-editor-refetch.spec.ts` が緑。撮影 §6.1 |
| (b) | 親コンボを別のタブで完全削除してから保存（404）→ トーストに「通信エラー」と出ない | 問題なし（トーストは「保存できませんでした。」。画面の上の欄はサーバーの文「コンボが見つかりません」） | Vitest（404 のトースト）。E2E は無し |
| (c) | 確定反撃サーチで保存して戻り、すぐ相手技を閉じる → 後で勝手にスクロールしない | 問題なし（DevTools の通信の速度を 3G に下げて待ちを長くし、取り直しの前に相手技を閉じた。勝手に開き直さず、スクロールもしない） | Vitest ・golden |
| (d) | （任意）ゲームパッドを抜き差しして、押さずに戻したときに入力が効く | 再現できず（注） | Vitest ・golden |

- **(d) の注**：USB を挿し直すと、「挿す → 1 回目の入力で有効になる → 次の入力からレシピに行が増える」という流れだった。1 回目の入力が有効化に使われるのは、ブラウザがボタンの押下（user gesture）までゲームパッドを見せない仕様による。以前から分かっている挙動である（`D-324`。`useGamepadPolling.ts` の冒頭）。本サブで直したのは「切断の通知が来たのに、機体が一覧に残ったまま同じ機体へ戻る」経路であり、USB の抜き差しでは機体が一覧から消えるため、この経路は通らない。⇒ 直した経路は Vitest（`useGamepadPolling.test.ts`）と golden だけで確かめている。新しい欠陥は見つかっていない。

### 6.1 撮影（`docs/progress/M66-01-shots/`。`M66_01_SHOTS=1 make e2e-only P="m66-01-setup-editor-refetch.spec.ts"` で撮る）

| ファイル | 中身 |
|---|---|
| `a1-tab-b-input-kept-after-refetch-w1280.png` | (a) 幅 1280。タブ A が保存した後、タブ B の窓へ戻って取り直しが済んだ時点。名前の欄に B の書きかけ（`…-B が書きかけ`）が残っている |
| `a2-tab-b-version-conflict-dialog-w1280.png` | (a) 幅 1280。タブ B で保存 → 「ほかの人がこのセットプレイを変更しました」のモーダル。後ろの名前の欄に B の書きかけが残っている |

- 撮影の前にだけ 500ms 待つ（ダイアログのフェードインが済んでから撮る。最初の撮影は半透明だったため撮り直した）。判定には使わない。

## 7. 自己テストの結果（段 (i) ・段 (ii)）

### 7.1 基準値（着手基点 `f303c5e`。編集を始める前に取った）

```
make test-go-debug > tmp/m66-base-go.txt 2>&1; echo "EXIT=$?"   → EXIT=0 ／ grep -cE "^--- FAIL" → 0
make test-web > tmp/m66-base-web.txt 2>&1; echo "EXIT=$?"       → EXIT=0 ／ Test Files 339 passed (339) ／ Tests 4962 passed (4962)
make e2e > tmp/m66-base-e2e.txt 2>&1; echo "EXIT=$?"            → EXIT=2 ／ 1 failed ／ 665 passed (15.9m)
  ✘ [chromium] › e2e/m56-05-inline-edit-compact.spec.ts:199:3 › M56-05 その場の編集＝最小の項目の形 › 幅 1280: セットプレイを持つ行でも、一覧 ・マイコンボの表は枠に収まる（retry #1 も ✘）
    Error: 一覧(閉じた)  Expected: <= 0  Received: 45
```

- ★E2E の 1 件は**着手前から赤**（本サブは表の部品に触れていない）。段 (ii) はこの 1 件を基準として比べる。

### 7.2 段 (i)

```
# Vitest(触ったファイルから引く。各 EXIT は make の戻り値)
make test-web-related F="src/features/setup/hooks/useSetupEditorForm.ts src/features/setup/hooks/useSetupSave.ts src/features/setup/hooks/useSetupSaveRejection.ts src/pages/SetupEditorPage.tsx"
  → EXIT=0 ／ Test Files 9 passed (9) ／ Tests 150 passed (150)
make test-web-related F="src/features/punish/components/PunishTree.tsx src/features/punish/components/usePunishReturnFocus.ts"
  → EXIT=0 ／ Test Files 9 passed (9) ／ Tests 159 passed (159)
make test-web-related F="src/features/gamepad/useGamepadPolling.ts"
  → EXIT=0 ／ Test Files 35 passed (35) ／ Tests 871 passed (871)
# 部品から引く E2E: e2e-specs-for-files.sh → 該当 0 本(どの run でも)
# 新規 spec
make e2e-only P="m66-01-setup-editor-refetch.spec.ts" → EXIT=0 ／ 1 passed
# e42302a の直しの後(同じ画面のまま移る経路)
make e2e-only P="m45-03-duplicate-link.spec.ts m66-01-setup-editor-refetch.spec.ts m24-05-setup-link-and-copy.spec.ts" → EXIT=0 ／ 10 passed
# 型 ・lint
cd web && pnpm exec tsc --noEmit -p tsconfig.json → EXIT=0
cd web && pnpm typecheck:e2e → EXIT=0
cd web && pnpm lint → EXIT=0
# 常設の検査(触った面)
check-import-order / check-enum-sync / check-browser-storage-keys / check-ui-japanese-literals / check-code-doc-refs / check-e2e-watch → いずれも EXIT=0
```

- ★`e2e-specs-for-route.sh` で名指しした 28 本（§2 の 3.3-5）は、`make e2e-only` で個別には回していない。代わりにその上位の集合である E2E 全数を段 (ii) で 3 回回した（§7.3。28 本はどの回でも緑）。1 回目の全数で `m45-03` の赤を拾った。

### 7.3 段 (ii)

**1 回目（`f91c645`＝実装の直後）**

```
make test-go-debug > tmp/m66-ii-go.txt 2>&1; echo "EXIT=$?"   → EXIT=0 ／ grep -cE "^--- FAIL" → 0
make test-web > tmp/m66-ii-web.txt 2>&1; echo "EXIT=$?"       → EXIT=0 ／ Test Files 340 passed (340) ／ Tests 4980 passed (4980)
make e2e > tmp/m66-ii-e2e.txt 2>&1; echo "EXIT=$?"            → EXIT=2 ／ 2 failed ／ 665 passed (14.7m)
  ✘ e2e/m45-03-duplicate-link.spec.ts:105:3 › セットプレイ: 同一レシピ重複のリンクから既存のセットプレイへ行ける(retry も ✘)
      Expected: "e2e-m45-03-…"  Received: "e2e-m45-03-…-dup"   ← 本サブが壊した。e42302a で直した(§3.1)
  ✘ e2e/m56-05-inline-edit-compact.spec.ts:199:3(基準値と同じ)
```

**2 回目（`e42302a`＝m45-03 の直しの後）**

```
make test-go-debug → EXIT=0 ／ FAIL 0
make test-web      → EXIT=0 ／ Test Files 340 passed (340) ／ Tests 4981 passed (4981)
make e2e           → EXIT=2 ／ 1 failed ／ 666 passed (14.1m)
  ✘ e2e/m56-05-inline-edit-compact.spec.ts:199:3(基準値と同じ。retry も ✘)
```

**3 回目（`9169582`＝レビューの取り込みの後。これが最終）**

```
make test-go-debug > tmp/m66-ii3-go.txt 2>&1; echo "EXIT=$?"   → EXIT=0 ／ grep -cE "^--- FAIL" → 0 ／ ok のパッケージ 74
make test-web > tmp/m66-ii3-web.txt 2>&1; echo "EXIT=$?"       → EXIT=0 ／ Test Files 340 passed (340) ／ Tests 4982 passed (4982)
make e2e > tmp/m66-ii3-e2e.txt 2>&1; echo "EXIT=$?"            → EXIT=2 ／ 1 failed ／ 666 passed (14.2m)
  ✘ e2e/m56-05-inline-edit-compact.spec.ts:199:3(基準値と同じ。retry も ✘)
```

- Vitest の件数：基準値 4962 → 4982（+20＝足したテスト。消えたテストは無い）。
- E2E：基準値 665 passed ／ 1 failed → 新しい spec が 1 本増え、赤は基準値と同じ `m56-05` の 1 件だけ。

## 8. ■ 併せて更新が要るもの

- **CHANGE**：要る（指示書の CHANGE の行）。**製造は採番していない**。原稿は設計伝達レポート `docs/handover/design-reports/20261201-m66-01-design-exceptions.md` §6。
- **消費した CHANGE 番号 ・その写し先**：なし（採番していない）。
- **消費したマイグレ連番**：なし。
- **版を上げた文書**：なし。
- **ロケール**：`setup.editor.networkError` を 5 言語から外した（`src/locales` のテスト 79 件は緑）。設計書にこの文言がある箇所は CHANGE で直す（レポート §6）。
- **`docs-map.md`**：再生成していない（`D-979`）。
- **`progress-log.md`**：索引行を末尾へ追記した（§9.3）。

## 9. レビューと取り込み

- レビュー報告：`docs/progress/m66-01-review.md`。起動の形は `tacpendium-reviewer`（読み取り専用）。起動の直前と直後で作業ツリーの指紋が一致した（`5b307265…34dc1`）。報告書は呼び手（製造）が保存した。
- 集計：高 2 ／ 中 2 ／ 低 2 ＝ 全 6 件・採用 6 ／ 不採用 0・**「高」の不採用 0 件**・再レビューの往復 0 回（上限 2）。
- 採否の理由は、レビュー報告の末尾の「取り込み結果（自動トリアージ）」の節にある。取り込みのコミットは `0927eeb`（高-1 ・高-2 ・中-1 ・低-1）。中-2 ・低-2 は本報告の記録で対応した（§4 ・§7）。
- 取り込み後の段 (ii) は §7.3 の 3 回目。

### 9.1 常設の検査（本報告 ・レビュー報告 ・設計伝達レポート ・progress-log を書き終えた後）

```
# 各 bash scripts/check-<名前>.sh > out 2>&1; echo EXIT=$?(リリース系 5 本を除く全数 23 本。1 本目は check-artifact-integrity.sh。結果は出力の最後の行を 110 バイトで切ったもの)
bash scripts/check-artifact-integrity.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-actions-sha-pin.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-browser-storage-keys.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-change-number-sync.sh → EXIT=0 ／ 結果: 一致
bash scripts/check-code-doc-refs.sh → EXIT=0 ／ 結果: OK  どの種類もベースラインから増えていない(ALLOW 表 8 件。--list-allow で一覧
bash scripts/check-completion-report-md-emphasis.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-derived-docs.sh → EXIT=0 ／ 結果: *以上。本レポートは stdout 出力のみで、リポジトリ内のファイルは変更していな
bash scripts/check-doc-inventory.sh → EXIT=0 ／ 結果: 型に無いファイルなし
bash scripts/check-doc-refs.sh → EXIT=0 ／ 結果: dead reference なし(例示 9 件は ALLOW 表で除外。--list-allow で一覧)
bash scripts/check-e2e-watch.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-enum-sync.sh → EXIT=0 ／ 結果: ベースラインどおり(増加なし)
bash scripts/check-followup-backlog.sh → EXIT=0 ／ 結果: 情報提供型: 未解決件数や判定不能件数では失敗させません。
bash scripts/check-go-test-count1.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-import-order.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-instruction-format.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-md-emphasis.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-migration-license.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-playbook-index.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-progress-log-index.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-public-snapshot.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-stop-discipline.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-third-party-attribution.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-ui-japanese-literals.sh → EXIT=0 ／ 結果: 違反なし
```

- 新しく作った 3 ファイル（本報告 ・レビュー報告 ・設計伝達レポート）は `bash scripts/check-md-emphasis.sh <path>...` にも渡した → 「検出: 0 行」・EXIT=0。

### 9.2 progress-log の索引行

`docs/progress/progress-log.md` の末尾へ「### M66-01: …（2026-12-01）」を追記した。
