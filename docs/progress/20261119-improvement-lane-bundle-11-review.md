# 改善レーン 束 11 レビュー報告書

対象: `git diff 29f6d64..HEAD`（ブランチ claude/charming-hawking-4nyc7i。f919cc0 ・ebea37a に加え、レビュー中に HEAD へ載った aad8a75＝完了報告と progress-log の索引行も読んだ）
指示: `docs/handover/session-prompts/20261119-improvement-lane-bundle-11.md` の「投入プロンプト」節 ／ 完了報告: `docs/progress/20261119-improvement-lane-bundle-11-completion-report.md`

## 総評

5 項目とも指示の範囲に収まっています。#4（knip）と #5（E2E ヘルパ）は振る舞いを変えていないことをコードの上で確かめました。ただし「失効した記述が残る」型の指摘が 2 件あり、どちらも検査が緑のまま通るものなので「高」に置きます。

- #3 の settings 差分案は「プラットフォームの制限(claude/ 以外へ push できない)」と書いていますが、`remote-ops.md` V-2 の実測（任意ブランチへの push は遮断されない。制限の実体は既定ブランチ main の保護）と食い違います。開発者が当てる前に直す必要があります。
- #5 で `createCombo` を寄せたため、`m23-05` のコメントにある「m23-04 spec の createCombo」は指す先が無くなりました。

ほかに、#4 で `PhysicalInputProvider.tsx` から 4 つの名前を外した結果、同じファイルのコメント（「export の名前を変えない」）と食い違っています（中）。

## 設計準拠性レビュー結果

| 項目 | 判定 | 根拠 |
|---|---|---|
| #1 `check-code-doc-refs.sh` の減少時の出力を 4 行へ | ○ | 文言は `check-import-order.sh:317-320` ・`check-md-emphasis.sh:438-440` ・`check-enum-sync.sh:300-302` ・`check-instruction-format.sh:399-` と同じ形。旧文「BASELINE を下げること」は出力から消えた。BASELINE がすべて 0 のため今は通らない分岐だが、完了報告 §2 が一時的に `BASELINE[CHANGE]=2` にして 4 行の出力を貼っている。冒頭コメントの指す先が空振りしている件は低-1 |
| #2 「`mcp__*` は deny」の文言の追随 | ○ | 指定の 6 ファイルは、過去の時点を付けるか今の事実（許可リスト 6 つと、main へ届く 7 つの名指し deny）へ直してある。deny の件数 75 は実測と合う（`.claude/settings.json` の `permissions.deny` は 75 件）。漏れは `mcp-allowlist-guard.sh:6-8` と playbook 2 か所で、どれも完了報告が範囲外として原稿・据え置きに挙げている（高-3 で優先度だけ補正） |
| #3 settings の注記の差分（本体は未編集） | △ | 本体は未編集（`git diff 29f6d64..HEAD -- .claude/settings.json` は 0 行）、差分後の JSON も読める。ただし差分の文が事実と食い違う（高-1）。`remote-ops.md:16` の修正は正しい |
| #4 knip の残り 11 件の削除 | ○ | 11 件すべてで、外した再 export ・宣言の使い手が無いことを grep で確かめた（使い手はみな定義元から直に import している）。`pdf.ts` の冒頭 ・`stepDetection.ts:89` ・`punish/types.ts` のコメントは直してある。`KeyboardTargetsAreDisjoint` は残っている。`PhysicalInputProvider.tsx` のコメントとの食い違いは中-1 |
| #5 `web/e2e/support/combo-api.ts` へ寄せた件 | ○ | 下記のとおり振る舞いは同じ。テスト数も同じ。`m23-05` のコメントの失効は高-2 |

#5 で確かめたこと:
- 消えた行の比較: m23-02/03/04/06/07 の 5 本で、呼び出し箇所を除いて消えた行は一字一句同じ（`ryuCharacterId` ・`createCombo` の本体と `minimalDraftSteps` の import 行）。ヘルパの本体 ・エラー文（`コンボ作成失敗:` ／ `コンボ作成に失敗:` ／ `seed に ryu が見つからない(配布クリーン状態の前提崩れ)`）・expect ・送る JSON（`characterId, isDraft: true, position: "mid_screen", memo, steps: minimalDraftSteps()`）も写しと同じ。後片付けは、各 spec の `createdComboIDs` を引数 `created` で渡して push しているので、afterEach が読む配列は変わらない。
- m12-06 ・m23-01 ・m23-05 ・m23-09 は `ryuCharacterId` だけを置き換えている。m23-01 の 4 引数の `createCombo` は spec に残っている（本体が違うので寄せないのが正しい）。
- テスト数: 12 本の spec で `test(` の数が 29f6d64 と HEAD で同じ（例: m23-09 は 5 → 5、m27-03 は 8 → 8）。
- import: `web/e2e/tsconfig.json` が `noUnusedLocals: false` で、型検査では使わない import を拾わない。そこで、変更した spec の冒頭の `expect` ・`Page` ・`APIRequestContext` ・`minimalDraftSteps` が使われているかを grep で確かめた。使われていない import は無い。`typecheck:e2e` は自分でも回して EXIT=0。

## 設計準拠性以外の指摘事項

1. 段 (ii) の証跡（`rules-work-map.md` §2.2 ・§2.4）: 完了報告 §7.2 にコマンドごとの `EXIT=`、Vitest 4890 passed、E2E 649 passed（基準値と同数）、§7.3 に check-*.sh 全数の exit が貼ってあり、段 (ii) を満たしている。細かい差は 2 つ。
   - Go は `make test-go-debug` ではなく `go test -count=1 ./...` と `-tags=debug` を直接回している。集合は同じなので実害なし。
   - release 系 3 本（exit 2）と `check-dist-readme.sh` ・`check-manual-images.sh` は、§2.2 では段 (ii) から外す 5 本に当たる。回したこと自体は害がない。
   - `tmp/stop-checks-result.md` は貼られていないので、SHA の照合は対象外。
2. `.claude/commands/` の変更に伴う Codex 派生物の同期の要否（§2.3）は、完了報告 §3.1 に書いてある（派生物は 0 行）。
3. 新規ファイル `web/e2e/support/combo-api.ts` は追加だけで、deletions は付いていない（E-225）。

## 推奨修正（優先度別）

- 高:
  - 高-1 #3 settings 差分案の「プラットフォームの制限(claude/ 以外へ push できない)」が事実と違う。`docs/process/remote-ops.md:446`（V-2）は「任意ブランチ(testperm/*)への push はプラットフォームで遮断されず＝プラットフォーム制限の実体は『ルーチン単位の Allow unrestricted branch pushes 設定＋デフォルトブランチ(main)保護』であり claude/* 限定ではない」と実測している。claude/ への限定はプラットフォームではなく `pre-push-guard.sh` と allow の単一形が担っている。開発者が当てる前に、括弧の中を「(既定ブランチ main への push を遮断。claude/ 限定ではない＝V-2)」のように直すこと。差分の場所: `/tmp/claude-0/-home-user-combomgr/419f44ee-bf19-5821-9eed-691d1d4f35c9/scratchpad/settings.diff`。完了報告 §4 に逐語で載っている置き換え文も同じく直す。
  - 高-2 `web/e2e/m23-05-duplicate-collision.spec.ts:47` の「⇒ m23-04 spec の createCombo(isDraft: true)をそのまま流用すると、判定が 1 度も走らないまま緑になる」が失効した。#5 で m23-04 の `createCombo` は消え、`support/combo-api.ts` の `createMidScreenDraftCombo` になっている。テストも型検査も拾えない。「`support/combo-api.ts` の `createMidScreenDraftCombo`(isDraft: true)」へ直す。
  - 高-3（既知・原稿済み。優先度の補正だけ）`.claude/hooks/mcp-allowlist-guard.sh:6-8` の「それまで(…settings の差分を開発者が当てるまで)は … `mcp__*` を一括で止めている … 本フックは settings に登録されるまで動かない」は、`60d2947` で登録された今では誤り（`.claude/settings.json:52-54` で登録済み）。完了報告が範囲外として §9 の原稿 1 にしたのは手順として正しい。ただしこの型は較正どおり「高」なので、設計卓が受理するときに低優先で埋もれさせないこと。playbook 2 か所（`docs/handover/playbook-change-and-design-docs.md:176`「`mcp__*` は引き続き `deny`」・`docs/handover/playbook-writing-instructions.md:1681`「今も deny」）も、現在形の誤りが残っている（指定どおり設計卓の手番）。
- 中:
  - 中-1 `web/src/features/physical-input/PhysicalInputProvider.tsx:72-73` のコメント「外のファイルは本ファイルから import する（本ファイルのパスと export の名前を変えない）」と、今回 `KeyboardInputState` ・`MotionCandidate` ・`PhysicalInputActionHandler` ・`StepCandidateHandler` を外したことが食い違う。一方で `stepDetection.ts:89` は「再 export は使われないため束 11 で外した」と書いている。外から `MotionCandidate` が要る日に、どちらへ倣うかが割れる。tsc が import の誤りを拾うので「中」に置いた。例えば「（パスは変えない。export は外から使われる名前だけを置く＝束 11 で未使用の 4 名を外した）」へ直す。
- 低:
  - 低-1 `scripts/check-code-doc-refs.sh:44` の「(下の BASELINE の注記・`D-388` ・`D-335`。…)」が指す BASELINE の注記（81-88 行）には、並走レーンの話も D-388 ・D-335 も無い。中身があるのは 430-437 行の減少時の出力。「下の減少時の出力」へ直すと読み手が迷わない（`check-enum-sync.sh:41` の書き方）。
  - 低-2 `docs/process/deny-rules-inventory.md` の冒頭が「**69 件**（2026-11-06 現在。★2026-11-18 から 75 件…）」と古い件数から始まっている。§1.2 の表 #9 `mcp__*` も、#12 のような取り消し線ではなく今も deny の行に見える。注記で補ってはあるが、表の慣例（外した行は取り消し線）と揃えるか、冒頭を 75 件にする方が誤読しにくい。
  - 低-3 seed の ryu を引くヘルパが `support/setup-link.ts` ・`support/setplay-api.ts` ・`support/combo-api.ts` の 3 つになった（ほかに `support/character.ts` の `characterIdOf` もある）。エラー文の違いを保つための分割として筋は通っている。統合は別の手番の候補として記録しておくとよい。

## 良かった点

- 削除の前に、11 件それぞれの使い手を表にしていた（完了報告 §5）。消したあとの knip の出力を貼り、誤検出 1 件を残すことも守っている。
- #5 で破壊確認をしていた（ヘルパの URL を壊すと、置き換えた spec 9 本と 7 本がすべて赤になり、ヘルパを呼ばない 1 件だけが緑）。寄せた先が本当に使われていることの証明として十分。
- spec ローカルの `createdComboIDs` への push を、隠れたグローバルにせず引数で受ける形にしたため、後片付けの経路が読みやすい。
- #2 は、過去の記録（design-reports ・parallel-board ・followup-backlog ・指示書）を書き換えず、現役の文書だけを直している。範囲外の失効（hook ・playbook）は原稿や据え置きとして明示している。
- #1 は、BASELINE が全種類 0 で今は通らない分岐を、一時的に値を変えて実際に通した出力を貼っている。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認 ・パフォーマンス ・実機テストは別途実施が必要。
- 不明: knip（`pnpm dlx knip@6.44.0`）はネットワークを使うため自分では回していない。誤検出 1 件だけという結果は完了報告の貼り付けに拠る。
- 不明: `make e2e`（649 passed）・Go テスト ・Vitest は自分では回していない（完了報告 §7 の値に拠る）。
- 自分で回したもの（コマンドと EXIT=）:
  - `bash scripts/check-artifact-integrity.sh` EXIT=0
  - `bash scripts/check-code-doc-refs.sh` EXIT=0（全種類 指す先が無い 0 ／ ベースライン 0）
  - `bash scripts/check-import-order.sh` EXIT=0
  - `bash scripts/check-md-emphasis.sh` EXIT=0
  - `bash scripts/check-doc-inventory.sh` EXIT=0
  - `bash scripts/check-enum-sync.sh` EXIT=0
  - `bash -n scripts/check-code-doc-refs.sh` EXIT=0
  - `cd web && pnpm run -s typecheck:e2e` EXIT=0
  - `cd web && pnpm exec tsc` EXIT=0
  - 差分後の settings の JSON 検証（`python3 -I -c json.load`）: OK
  - レビューの前後で `git status --porcelain` は空のまま（作業ツリーは変えていない）

関連パス:
- `/home/user/combomgr/web/e2e/m23-05-duplicate-collision.spec.ts`（47 行）
- `/home/user/combomgr/web/src/features/physical-input/PhysicalInputProvider.tsx`（72-73 行）
- `/home/user/combomgr/.claude/hooks/mcp-allowlist-guard.sh`（6-8 行）
- `/home/user/combomgr/scripts/check-code-doc-refs.sh`（44 行）
- `/home/user/combomgr/docs/process/remote-ops.md`（446 行 V-2）
- `/home/user/combomgr/docs/process/deny-rules-inventory.md`
- `/tmp/claude-0/-home-user-combomgr/419f44ee-bf19-5821-9eed-691d1d4f35c9/scratchpad/settings.diff`

---

指摘一覧（要約）:
- 高-1: settings 差分案の「プラットフォームの制限(claude/ 以外へ push できない)」が V-2 の実測と食い違う（当てる前に直す）
- 高-2: `m23-05` 47 行のコメントが、消えた「m23-04 spec の createCombo」を指している
- 高-3: `mcp-allowlist-guard.sh:6-8` と playbook 2 か所の失効（原稿済み・範囲外。受理時は「高」で扱う）
- 中-1: `PhysicalInputProvider.tsx` の「export の名前を変えない」コメントが、4 名を外したことと食い違う
- 低-1: `check-code-doc-refs.sh:44` の「下の BASELINE の注記」の指す先に該当する中身が無い
- 低-2: `deny-rules-inventory.md` の冒頭の件数と表 #9 の見せ方
- 低-3: ryu を引くヘルパが 3 つに分かれている（統合は別の手番の候補）
