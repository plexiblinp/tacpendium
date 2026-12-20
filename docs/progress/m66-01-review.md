# M66-01 レビュー報告書

> 起動の形: `subagent_type: tacpendium-reviewer`（fresh ・読み取り専用）。報告書の本文はレビュアーが最後のメッセージで返した全文で、保存は呼び手（製造）が行った。対象 HEAD `e42302a`（着手基点 `f303c5e`）。起動の直前 ・直後の作業ツリーの指紋は一致（`5b307265…34dc1`）。

## 総評
4 件の直し（セットプレイの編集の送る版の固定とフォームの 1 度だけの投入／404 と本文のある 5xx のトースト／戻り先の待ちを閉じたら捨てる／切断の通知で写しを捨てる）は、指示書 §4 と開発者の決定（§9.4-1〜3、追加 1・2）どおりに入っています。API・スキーマ・ブラウザストレージ・コンボの編集は差分 0 です。破壊確認 3 つ（追加の 4 つ目もあり）、golden の差の読み、m45-03 の赤を受けて ref を捨てる分岐を足した経緯も、完了報告に揃っています。
一方、テストのコメントに撤回済みの振る舞いの記述が 2 か所残っています（較正により「高」）。段 (ii) は最終 HEAD `e42302a` の分（tmp/m66-ii2-*）がまだ走っている途中なので、全数の緑は確かめられていません。戻り先の捨てる判定には、目印の始動技がまだ古いツリーに無いと捨て損なう穴の疑いがあります（中・要確認）。

## 設計準拠性レビュー結果
| 項目 | 評価 | 所見 |
|---|---|---|
| §3.3-1〜6 の結果（チェックリスト §1） | ◎ | 4 つが main に在ったこと、コンボの編集との対照表、失敗の経路の表、戻り先の待ちの表、既存のテストの名指し、基準値（`f303c5e` で取得、E2E m56-05 は着手前から赤）がすべて書かれている。撤退条件 1・2 の確かめもある（呼び手は `SetupEditorPage` だけ） |
| §4.1 送る版＝開いたときの版、保存の後は応答の版 | ◎ | `useSetupEditorForm.ts` の `baseVersion` と `useSetupSave.ts:86` の `version: baseVersion ?? loaded.version`、成功時の `setBaseVersion(saved.version)`。`?? loaded.version` に落ちるのは投入の前だけで、その間は `name` が null なので `saveDisabled` が効き、実際には届かない |
| §4.1 フォームの投入は「開くごとに 1 度」 | ○ | id を ref で覚え、`loaded` が undefined になったら捨てる。`useSetup` に `placeholderData` が無いので、id が変われば data は undefined を通る（`useSetup.ts` で確認）。対象が外れて戻る経路（m45-03）、別の id へ移る経路、取り直しで入れ直さない経路をテストで固定している |
| §4.1 409 → 版の不一致のモーダル、［読み込み直す］ | ◎ | E2E `web/e2e/m66-01-setup-editor-refetch.spec.ts` で、2 タブ・focus の発火・PATCH 409・モーダル・先のタブの保存が残ることまで見ている。［読み込み直す］は `location.reload` のままで変更なし |
| 新規の画面（追加 1＝開発者が承認した逸脱） | ○ | POST と版の扱いは変えず、コピー元を入れる回数だけを id ごとに 1 度にしている。逸脱は完了報告 §1 に書かれており、設計伝達レポート §2 に書く予定とある（未作成のため、中身は見ていない） |
| §4.2 トースト | ◎ | `useSetupSaveRejection.ts:90` は `unreachableMessage(err, t) ?? t("setup.editor.saveFailed")` で、判定を新しく作っていない。欄（`fatalError`）は不変。使われなくなった `setup.editor.networkError` は 5 言語から外した（呼び手は 0 件と grep で確認） |
| §4.3 戻り先 | ○ | 閉じる操作の側（`PunishTree.tsx` の `toggleOpp`・`toggleStarter`）で待ちを捨てる。目印でない開閉の対照テストもある。ただし穴の疑いがある（下の中-1） |
| §4.4 切断 | ◎ | `snapshotRef.current = null` と `setAxesBaseline(null)` を足し、0 台の経路と揃えた。`baselineRef` は残す。golden の差は「切断の通知」に `axesBaseline: null`、「次のフレーム」に `snapshot`・`padId`・`held`・`axesBaseline` が入るだけで、ステップの出力は出ない（新しい押下にならない） |
| §2.3 常設の golden | ◎ | 差は決めた 3 本の当該場面だけ。`setup-editor-page.golden.json` はトーストの文 3 か所だけで、PATCH の本文は差 0 |
| §4.5 破壊確認 | ◎ | 3 つとも出力があり、(2) で届かない失敗・400・重複が緑のまま（E-950）。戻した後の `git status --short` も空。広すぎる置換で 1 回やり直したことも正直に書いてある |
| §7.1-4 開発者の手動確認・撮影 | △（未完了・想定どおり） | (a)〜(d) は「開発者の確認待ち」、撮影は Phase D-0 で撮る予定。完了の前に埋める必要がある |
| 段 (ii)（rules-work-map §2.2・§2.4） | △ | 基準値と 1 回目（`f91c645` 時点。Go debug EXIT=0・FAIL 0、Vitest EXIT=0・340 files/4980 tests、E2E EXIT=2 で m45-03 と m56-05 の 2 件）は tmp に出力がある。しかしソースを変えた `e42302a` の段 (ii) は実行中で、完了報告 §7.3 も空。`e42302a` で見たのは関係する spec 10 本の緑だけ（tmp/m66-e2e-fix.txt。make e2e-only の展開。ファイル内に EXIT= の行は無い）。全数の差し替えが要る（中-2） |
| Stop フックの結果 | ○ | `tmp/stop-checks-result.md` の HEAD は `e42302aa…` で対象と一致。赤は `check-progress-log-index.sh` の 1 件だけで、progress-log への追記が Phase D 待ちのため。追記の後に回し直す必要がある |
| E-225（新規ファイルの deletions） | ◎ | 新規の 2 本（`m66-01-setup-editor-refetch.spec.ts` +106、`useGamepadPolling.test.ts` +119）に deletions は無い。`punish-tree.golden.json` の -23 は当該場面の効果が消えた分 |
| 変えてはいけない面 | ◎ | `internal/`・`migrations/`・`docs/design/`・`docs/handover/`・`go.mod`・`web/package.json` は差分 0 |

## 設計準拠性以外の指摘事項
1. **撤回済みの振る舞いの記述が残っている（2 か所）**
   - `web/src/features/punish/components/PunishTree.golden.test.tsx:602-603`
     ```
     // ★今の振る舞いを固定する(直さない)。フォーカスの effect は相手技 ・始動技の開閉を依存に持たないため、
     //   開き直しただけでは探し直さず、次に依存(ツリー ・取り直しの状態 ・変換済みの畳み)が変わったときに置く。
     ```
     直下の M66-01 の注記（604-605 行）と逆のことを言っている。旧の「直さない・次の取り直しで置く」が消されずに残った。
   - `web/src/pages/SetupEditorPage.conflict.test.tsx:326-327` の describe の注記「それ以外は「通信エラーが発生しました。」のまま。」。同じ describe の中のテストは、今は「保存できませんでした。」を主張している。
2. E2E の冒頭の注記（`m66-01-setup-editor-refetch.spec.ts:13-14`）は、着手前の穴をまだ「推測。指示書 §1.1-1」と書いている。破壊確認 (1) で E2E が `Expected: 409 / Received: 200` を出し、実測で確かめられた。誤りではないが、確かめた状態が反映されていない。
3. 規約：import 順・ブラウザストレージ・UI の日本語リテラル・code-doc-refs・e2e-watch・lint・`typecheck:e2e` は自分で回して緑。`any` の導入なし。推測で決めた名前は §3.5 で明示済み（指示書 §9.2）。
4. ロケールから外したキーについて：`docs/design/06-validation.md` §11.3 などの設計書にこの文言が残っていても、直すのは設計卓の CHANGE の手番（チェックリスト N-3）。設計伝達レポート §6 の原稿に「`setup.editor.networkError` を外した」ことを入れてほしい。

## 推奨修正（優先度別）
- 高（M66 完了前に修正必須）:
  - 高-1：`PunishTree.golden.test.tsx:602-603` の旧の注記（「今の振る舞いを固定する(直さない)…次に…変わったときに置く」）を消すか、M66-01 の注記へ置き換える。
  - 高-2：`SetupEditorPage.conflict.test.tsx:327` の「それ以外は「通信エラーが発生しました。」のまま」を、M66-01 の決定（404・本文のある 5xx は「保存できませんでした。」）へ直す。
- 中（M67 着手と並行可。ただし中-2 は完了の前に要る）:
  - 中-1（要確認）：`PunishTree.tsx` の捨てる判定は `findReturnNode(tree, pendingFocus)` が `kind: "tree"`（相手技と始動技の両方が今のツリーに在る）ときだけ効く。目印の始動技がまだ古いツリーに無く、取り直しで初めて現れる場合（その始動技の最初の 1 本を登録して戻った等）に相手技を閉じると、待ちが捨てられず、取り直しの後に勝手に開いて飛ぶ旧の振る舞いが残るように読める。不明：そのような戻り方が実際に起きるかは、コードからは判断できない。起きるなら `toggleOpp` では `pendingFocus.opponentMoveId === id`（手動確認のノードを除く）だけで判定すれば塞げる。起きないなら、その旨を完了報告 §3.3-4 に一言書いてほしい。
  - 中-2：`e42302a` の段 (ii)（Go debug・Vitest・E2E 全数。tmp/m66-ii2-*）の EXIT= と失敗件数を完了報告 §7.3 へ貼る。E2E は基準値の m56-05 の 1 件だけが赤であることを示す。§4 の変更統計も最終の値（22 files, +589/-55）へ差し替える。progress-log へ追記した後、`check-progress-log-index.sh` を回し直す。
- 低（将来対応）:
  - 低-1：E2E の冒頭の「推測」を、破壊確認 (1) で確かめた旨へ直す。
  - 低-2：`tmp/m66-tce2e.txt` に EXIT= の行が無い（自分で回し直して EXIT=0 は確認した）。段 (i) の記録に貼るときは EXIT= を添える。

## 良かった点
- 1 回目の段 (ii) で m45-03 の赤を見落とさず、原因（同じ id へ戻る経路）を突き止めた。そのうえで、テストのモックが id=null にも data を返して検証を覆い隠していたことまで見つけ、モックを直してから「外すと赤」を確かめている。テストが空振りしていないかを疑う姿勢は模範的です。
- 捨てる判定を effect ではなく閉じる操作の側に置き、採らなかった案の理由（取り直しの後にまだ開いていないノードで誤って捨てる）を書いている。対照テスト（目印でない開閉）もある。
- 破壊確認 (2) で、無関係な分岐が緑のまま残ることまで示している（E-950）。広すぎる置換でのやり直しを隠さず書いた点もよい。
- 「マウント中に 1 度」ではなく「開くごとに 1 度」にした理由（同じ位置で描く 2 ルート）を、既存の注記に結びつけて書いている。
- golden の差を項目ごとに読み、「PATCH の本文は差 0」まで確かめている。

## 制約事項
- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テスト（ゲームパッドの抜き差し、2 タブの手動確認）は別途実施が必要。
- 2 回目の段 (ii)（`e42302a`。tmp/m66-ii2-*）は実行中のため結果を見ていない。指示どおり E2E・Playwright は起動していない。
- 設計伝達レポートは未作成のため、§1・§6 の中身は見ていない。
- 自分で回したもの（どれも作業ツリーは変えていない。終了時の `git status --porcelain` は `?? docs/progress/M66-01-completion-report.md` だけで、開始時と同じ）:
  - `cd web && pnpm exec vitest run src/pages/SetupEditorPage.conflict.test.tsx src/pages/SetupEditorPage.copy.test.tsx src/features/setup/hooks/useSetupSave.test.tsx src/features/punish/components/PunishTree.returnTarget.test.tsx src/features/punish/components/PunishTree.golden.test.tsx src/features/gamepad/useGamepadPolling.test.ts src/features/physical-input/PhysicalInputProvider.golden.test.tsx src/pages/SetupEditorPage.golden.test.tsx src/locales` → EXIT=0（Test Files 15 passed、Tests 278 passed）
  - `bash scripts/check-import-order.sh` EXIT=0 ／ `check-browser-storage-keys.sh` EXIT=0 ／ `check-ui-japanese-literals.sh` EXIT=0 ／ `check-code-doc-refs.sh` EXIT=0 ／ `check-e2e-watch.sh` EXIT=0 ／ `check-artifact-integrity.sh` EXIT=0
  - `bash scripts/check-progress-log-index.sh` EXIT=1（違反 1 件。progress-log への追記が Phase D 待ちのため）
  - `cd web && pnpm lint` EXIT=0 ／ `pnpm typecheck:e2e` EXIT=0

---

## 取り込み結果（自動トリアージ）

製造（`/ipf` Phase C）が 2026-12-01 に記入。取り込みのコミットは `0927eeb`（高-1・高-2・中-1・低-1）。中-2・低-2 は記録のほうで対応した（完了報告）。**「高」の指摘で不採用にしたものは 0 件。**

| 指摘 | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 `PunishTree.golden.test.tsx` の撤回済みの注記 | **採用** | 旧の「直さない ・次の取り直しで置く」の 2 行を消した（直下の M66-01 の注記が今の振る舞いを述べている） |
| 高-2 `SetupEditorPage.conflict.test.tsx` のトーストの describe の注記 | **採用** | §9.4-1 の決め（404 ・本文のある 5xx は「保存できませんでした。」）と、400 ・重複 ・版の不一致の扱いを書き直した |
| 中-1 捨てる判定が今のツリーに頼る | **採用** | 起きうるかは、コードからは否定できなかった（取り直しの途中のツリーは置く先を一時的に欠きうる）。そのため、判定を目印そのもので行う形に変えた（相手技＝`pendingFocus.opponentMoveId` ／ 始動技＝`starterKey(opponentMoveId, {starterMoveId, lane})`。手動確認のノードは除く）。`starterKey` の引数の型を `Pick<StarterNode, "moveId" \| "lane">` に広げた（呼び手の値は変わらない）。テストを 1 本足した（目印の始動技が今のツリーに無い間に閉じても捨てる）。旧の判定へ戻すとこのテストが赤（`Tests  1 failed \| 17 passed (18)`）になることを確かめた |
| 中-2 最終 HEAD の段 (ii) と変更統計 ・索引行 | **採用** | 取り込み後の HEAD で段 (ii) を回し直し、完了報告 §7.3 ・§4 を最終の値へ差し替えた。progress-log へ追記した後に `check-progress-log-index.sh` を回し直した（完了報告 §9） |
| 低-1 E2E の冒頭の「推測」 | **採用** | 破壊確認 (1) で確かめた旨へ書き換えた |
| 低-2 `tmp/m66-tce2e.txt` に EXIT= が無い | **採用（記録で対応）** | 完了報告の段 (i) に `pnpm typecheck:e2e` を EXIT= 付きで貼り直した |

- 再レビューは回していない（往復は初回の 1 回）。取り込みは注記 ・判定の形の局所的な変更で、新しく足した判定には「外すと赤」を確かめたテストが付いているため。
- 指摘 4（設計伝達レポート §6 に `setup.editor.networkError` を外したことを書く）は、設計伝達レポートに書いた。
