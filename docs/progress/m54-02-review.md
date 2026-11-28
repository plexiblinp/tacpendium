# M54-02 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M54-02-import-setplay-twin-ui.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M54-02-review-checklist.md` v1.0.0 |
| 完了報告 | `docs/progress/M54-02-completion-report.md`（Phase B 時点。§8 の E2E 全数 ・§8.2 ・§11 以降はプレースホルダ） |
| 着手基点 | `45f7d3d`（レビュー時の HEAD＝`28c2648` ＋ 未追跡の完了報告） |
| レビュー担当 | 品質レビュー担当 Claude / 2026-11-12 |

## 総評

SP の条件パネル ・結果の行の改善を、計算 ・API ・データ ・採用の形を変えずに画面側だけで取り込めている。重ねたときの有利は SP の `lib/advantage.ts` と同じ式（on_block ／ on_hit ＋ N − 1、投げは出さない）で、純粋な関数 ・Stryker ・破壊確認 ・E2E まで揃っている。golden の「外へ出したもの（effects）」は既存 40 場面で差 0 件であることをレビュー側でも再計算して確かめた（下記 §制約事項の前の「レビュー側で回したもの」）。
一方で、**今回の変更で役目を失った値 ・定数 ・id に、旧の役目を述べるコメントが残っている箇所が 5 件ある**（H-1〜H-5）。動作は正しいままなのでテストでは検出できない型であり、本プロジェクトの較正に従い「高」に置いた。加えて、レビュー時点で E2E 全数 ・開発者の手動確認が未了であり（H-6）、チェックリスト §6 の重大の判定に当たるため、それが埋まるまで完了承認はできない。

## 設計準拠性レビュー結果

| # | 観点（チェックリスト） | 評価 | 所見 |
|---|---|---|---|
| 1-1 | §3.3-0 SP の読みの確かめ | ◎ | 完了報告 §2 に `git -C … log -1` の逐語あり |
| 1-2 | §3.3-2 改善の全数（RESEARCH に無いものの印）・Plan の選択との一致 | ◎ | A〜M の表、★印 2 件（E ・I）。Plan の回答の逐語引用あり（§1.1）。I は「既に在った」で差なし＝正しく報告 |
| 1-3 | 取り込まないもの（使い方 ・コピー ・計算時間 ・共有 ・票）が入っていない ／ SP 不変 | ◎ | diff に該当なし。SP は読んだだけ（書き込み痕跡なし） |
| 2-1 | §4.1 選び方の切り替え ・選んだ側だけ ・もう一方の値の扱い | ◎ | 「種類」へ戻すと技を外し、種類のチェックは保つ＝SP `ConditionsPanel.tsx` の `chooseByMove` と同じ |
| 2-2 | 区画の並び ・誤りのまとめ ・押せない理由（§9.4-3 (b)） | ○ | 形は指示どおり（まとめ＋直下）。ただし「技の select へ移る」id が配線されていない（H-3）。並びのテストは誤りのまとめ ・押せない理由 ・時間の警告の位置を見ていない（L-5） |
| 2-3 | 有利調整 ・安全飛びのモードが M54-01 のまま | ◎ | `hasTarget` で当てる技の区画を出さない。golden の effects 差 0、安全飛びの場面の DOM の差は区画の並び ・リセットのボタンに限られる |
| 2-4 | 条件のリセット（§9.4-2 (a)）・計算中は押せない | ◎ | モードを保ち、全モードの欄 ・選び方 ・絞り込み ・安全飛びの種類 ・結果を戻す。範囲を「今のモードだけ」より広く取った理由が報告 §3.1-8 にある |
| 3-1 | 重ねたときの有利（式 ・投げ ・値が無い側 ・純粋な関数のテスト ・Stryker） | ◎ | SP と同式。値が無い側は「出さない」（指示書 §4.2。SP は「—」）。Stryker 49 killed / 1 survived（等価変異の説明あり）。表示の分岐に死んだ既定値がある（L-1） |
| 3-2 | 技の表記（§9.4-1 (a)）・行 ・ピッカー ・採用のパネルで同じ解決 | ○ | 行とピッカーは同じ `moveName` で解決し、テストあり。**採用のパネル（安全飛びのジャンプ攻撃の選択肢）を表記つきで描く経路はどのテストも通っていない**のに、テスト名がそれを主張している（M-3） |
| 4-1 | §5 のテスト ・E2E 1 本以上 ・§2.3 の grep | ○ | 部品 ・golden ・E2E 3 本あり。§3.3-5 の grep あり。M-3 の穴 |
| 4-2 | §4.5 破壊確認 3 つ ・戻した後の `git status --short` | ◎ | 3 つとも型検査 EXIT=0 を先に取ってから赤を数えている。(3) で型の赤を避けてやり直した経緯も記録 |
| 4-3 | 開発者の手動確認 | × | 未了（報告 §10 は依頼文のみ）。H-6 |
| 5-1 | 段 (ii) の全数 ・基準値を編集前に取得 | △ | 基準値は §3.3-6 にあり。Go ・debug ・Vitest は EXIT= と件数あり。**E2E 全数はプレースホルダ**（H-6）。**常設の検査は 6 本のみ**（M-1） |
| 5-2 | `migrations/` ・`internal/` ・`docs/design/` ・`followup-backlog.md` 不変 | ◎ | `git diff --stat 45f7d3d` は `web/` の 19 ファイルだけ |
| 5-3 | 設計伝達レポート ・progress-log の索引行 | × | どちらもまだ無い（M-2。Phase D で埋める前提と読めるが、レビュー時点では未充足） |

## 設計準拠性以外の指摘事項

- **規約（AGENTS.md §4）**: `any` なし、関数コンポーネントのみ、import 順の検査は EXIT=0。新しい定数（`TARGET_MODE_*` ・`SETPLAY_CONDITION_DEFAULTS` ・`NO_ADVANTAGE_CATEGORY`）でマジックストリングを避けている。
- **死んだコード**: 今回の変更で `currentModeFieldsValid` ・`usingSpecificMove`（hook の返り値）・`TARGET_TYPE_SPECIAL_PROJECTILE`（types.ts）・`fieldIds.targetMove` の行き先が消えた。いずれもコメントが旧の役目を述べたまま残る（H-1〜H-3）。
- **妥当性の定義が 2 本になった**: 押せるかどうかは `formErrors` ＋ `submitBlockReasons` が決め、旧の `currentModeFieldsValid` は同じ条件を別の式で持ち続けている。今は等価だが、片方だけ直すと静かにずれる（H-1）。
- **セキュリティ ・ストレージ**: 新しいブラウザストレージのキーなし（`check-browser-storage-keys.sh` EXIT=0）。`dangerouslySetInnerHTML` なし。誤りのまとめのフォーカスは `document.getElementById` で、`useId` の id を使うため同じ画面に 2 つ描いても衝突しない。
- **i18n**: 5 言語のキー集合は一致（レビュー側で平坦化して比較＝各 1973 キー、差 0）。撤去 5 キーは全ロケールから消えている。

## 推奨修正（優先度別）

### 高（M54完了前に修正必須）

- **H-1 役目を失った `currentModeFieldsValid` ・`usingSpecificMove` が、旧の役目を述べるコメントつきで残っている**
  - `web/src/features/setplay/hooks/useSetplaySuggestionConditions.ts:188-196`（コメント「いまのモードが使う数値の欄がすべて正しいときだけ『提案を出す』を押せる」）・`:173`（`usingSpecificMove`）・返り値 `:326` ・`:332`。
  - 根拠: 着手基点では `SetplayConditionPanel.tsx` が `disabled={!currentModeFieldsValid}` と `usingSpecificMove`（種別欄の disabled ・クリアのボタン）で使っていた（`git show 45f7d3d:…SetplayConditionPanel.tsx` の 34・74・81・108 行）。今は `web/src/` のどこからも読まれない（`grep -rn "currentModeFieldsValid\|usingSpecificMove" web/src`＝定義の hook だけ）。ボタンは `submitBlockReasons` で決まる。
  - 害: 後任がコメントを信じて `currentModeFieldsValid` を直しても、ボタンの押せる条件は変わらない。同じ条件を 2 本の式で持つためずれうる。
  - 直し方: 2 つを撤去する（または `currentModeFieldsValid` を `formErrors` から導く 1 本へ寄せ、コメントを as-built に合わせる）。

- **H-2 `TARGET_TYPE_SPECIAL_PROJECTILE` のコメントが撤去した弾の注記を指している**
  - `web/src/features/setplay/types.ts:82-83`「条件パネルで弾の説明の 1 行を出す条件に使う(M47-02)」。
  - 根拠: 弾の注記は本サブで撤去した（`SetplayRangeFields.tsx` の diff）。定数の参照は定義の 1 か所だけ（`grep -rn TARGET_TYPE_SPECIAL_PROJECTILE web/src`）。
  - 直し方: 定数を撤去する（使い道が残るならコメントを今の用途へ）。

- **H-3 「誤りのまとめから移る先」として足した技の select の id に、移ってくる誤りが無い**
  - `web/src/features/setplay/components/SetplayTargetPicker.tsx:18-19`（「M54-02: 誤りのまとめから移る先(技の select の id)」）・`hooks/useSetplaySuggestionConditions.ts:72-82`（`fieldIds.targetMove`。「誤りのまとめから欄へフォーカスで移るための id」）・`SetplayConditionPanel.tsx:204`。完了報告 §3 の表「ピッカー … 技の select へ id」も同じ前提。
  - 根拠: `formErrors` に積まれるコードは `nMinInvalid` ・`nMaxInvalid` ・`nMaxBelowMin` ・`gapRangeInvalid` ・`gapMaxBelowMin` ・`fillerRemainRequired` ・`targetTypesRequired` の 7 つで、`fieldIds.targetMove` を `fieldId` に持つものが無い（技が未選択は押せない理由と直下の表示だけに出る＝`useSetplaySuggestionConditions.ts:199-244`）。
  - 直し方: (a) 技が未選択をまとめに載せて select へ移す（指示書 §4.1「各行から欄へ移れる」に揃う）／ (b) id とコメントを撤去し、報告の記述も直す。どちらを取ったかを報告に書く。

- **H-4 「計算中に押し直すと前の要求を取り消す」というコメントが、押せなくした後も残っている**
  - `web/src/features/setplay/hooks/useSetplaySuggestions.ts:17-18`「★signal を使うことで、計算中に条件を変えて押し直したときや画面を離れたときも、react-query が前の要求を自動で取り消す(計算が積み重ならない)」。
  - 根拠: 本サブで計算中は「提案を出す」を押せなくした（§3.3-2 G、`SetplayConditionPanel.tsx:119`、`running` の定義＝`SetplaySuggestionSection.tsx:120-121`）。「押し直した」経路は画面から消えた（取り消しの経路は「中断」と画面を離れることだけ）。
  - 直し方: コメントを「画面を離れたとき（と中断）」へ改める。あわせて、`DES-005` §5.6 項目 12 ・M47-03 の記述に「計算中に押し直すと前の要求を取り消す」があれば、設計伝達レポート §6 の CHANGE の原稿へ載せる（不明: `DES-005` 本文の該当行の有無はレビューで確定できなかった）。

- **H-5 golden の手順名が、無くなった注記を前提にしている**
  - `web/src/features/setplay/components/SetplaySuggestionSection.golden.test.tsx:296`「弾を OFF(注記が消える)」（同じ文字列が `testdata/setplay-suggestion-section.golden.json` の `initial-and-target-conditions` の手番名にも入っている）。
  - 根拠: 注記は本サブで撤去した。今の画面では弾を OFF にしても消えるものは無い。golden を更新した手番で手順名だけが旧のまま残った。
  - 直し方: 手順名を「弾を OFF」へ改め、`TACPENDIUM_UPDATE_GOLDEN=1` でそのテストだけ再生成する（effects ・DOM に差が出ないことを確かめる）。

- **H-6 完了の前提が未了（チェックリスト §6 の重大に当たる）**
  - 完了報告 §8「E2E 全数：（Phase B の間に回している。結果は Phase C で埋める）」・§8.2「（Phase C で埋める）」・§10「開発者の手動確認——お願いすること」（結果なし）。
  - 根拠: `rules-work-map` §2.2（`web/` に触れたので E2E 全数は必須）・§2.4（出力の無いものは確かめていないものとして扱う）・チェックリスト §4 ・§6「破壊確認 ・E2E ・開発者の手動確認が無い」は重大。
  - 直し方: `make e2e` の `EXIT=` と passed / failed / flaky 件数を逐語で貼る（基準値 602 passed との比較。新規 3 本を足して 605 になる見込みかを書く）。§8.2 の残数 0 の grep（検索語と走査範囲つき）を貼る。手動確認の結果（SP と同じキャラ ・KA ・技で有利の値が一致したか）を開発者から得て書く。

### 中（M55着手と並行可）

- **M-1 段 (ii) の常設の検査が全数でない**
  - 完了報告 §8.1 は 6 本（artifact-integrity ・import-order ・enum-sync ・browser-storage-keys ・code-doc-refs ・ui-japanese-literals）。`rules-work-map` §2.2 は `rules-machine-checks.md` の表の全数（リリース系 5 本を除く）を求める。表には 27 本の検査があり、リリース系を除いても `check-progress-log-index.sh` ・`check-md-emphasis.sh` ・`check-doc-refs.sh` ・`check-go-test-count1.sh` などが回っていない。報告 §12 が「Phase D の後に埋める」なので、そこで全数を `EXIT=` 付きで貼ること。

- **M-2 progress-log の索引行と設計伝達レポートがまだ無い**
  - レビュー側で `bash scripts/check-progress-log-index.sh` を回した結果＝`EXIT=1`、`NG 作業 ID m54-02 が docs/progress/progress-log.md … に現れない`（違反 1 件）。`docs/handover/design-reports/` に M54-02 のファイルは無い（`find docs/handover/design-reports -iname "*m54-02*"`＝0 件）。
  - 指示書 §7.4 の §1 ・§4 ・§6 の中身（改善の一覧 ・有利の式 ・golden の差の内訳 ・Stryker ・SP へ移すときの対応 ・CHANGE の原稿）を忘れずに。H-4 の CHANGE 原稿への追記もここ。

- **M-3 「採用のパネルの技名も同じ解決」を主張するテストが、採用のパネルの技名を見ていない**
  - `SetplaySuggestionSection.test.tsx` の「技の表記: 既定のプリセットの表記で行 ・ピッカー ・採用のパネルの技名を出す(同じ解決)」は行とピッカーしか確かめていない。golden の `notation-preset-alias`（コメント「行 ・ピッカー ・採用のパネルの技名を出す」）は重ねるモードで採用を開くが、重ねるモードの採用のパネルは技名を描かない（`SetplayAdoptPanel.tsx:59` の `displayName` は安全飛びのジャンプ攻撃の選択肢だけ。golden の当該手番の DOM にも `2LK` ・`6MP` は行とピッカーにしか出ない）。
  - 害: `SetplaySuggestionRow.tsx:130` で `SetplayAdoptPanel` へ渡す名前の関数を `officialName` へ取り違えても、どのテストも赤くならない（指示書 §4.3 の「採用のパネル」が守られていない）。
  - 直し方: 安全飛びのモード ＋ 表記ありで採用を開き、ジャンプ攻撃の選択肢が表記で出ることを確かめるテストを 1 本足し、破壊確認（`officialName` へ取り違える）を 1 件取る。テスト名 ・golden のコメントは実際に見ている範囲へ合わせる。

- **M-4 `useMoveAliasLookup` の「使う面は 3 つ」が実態と合わない（本サブで読み手がさらに増えた）**
  - `web/src/features/combo/hooks/useMoveAliasLookup.ts:11`「★使う面は 3 つ＝仮想コントローラの技ボタン ／ ステップ一覧 ／ 上部のレシピ行」。呼び出しは今 6 か所（`RecipeBuilder` ・`VirtualController` ・`useComboEditorFormState` ・`SetupRecipeEditor` ・`PunishMovePresetAlias` ・本サブの `SetplaySuggestionSection`）。
  - 失効は本サブ以前からだが、本サブはこのフックの読み手を足した手番であり、列挙を直す機会だった。数を書かない形（「既定のプリセットの表記を出す面が使う」）へ改めるのが安全。

### 低（将来対応）

- **L-1 有利の表示の分岐に、届かない既定値がある**
  - `SetplaySuggestionRow.tsx:93` `formatAdvantage(advantage.hit ?? 0)`。`meatyAdvantage` は両方 null なら null を返すので、この分岐では `hit` は常に非 null。`?? 0` は型を通すためだけの値で、将来 `meatyAdvantage` の契約が変わると「ヒット ±0」を黙って出す。`advantage.hit != null ? … : null` の形にするか、表示の文字列を純粋な関数（`advantage.ts`）へ出してテストする。

- **L-2 種類 0 個の文が 1 画面に 3 回出る**
  - 欄の直下（`setplay-target-types-required`）・誤りのまとめ ・押せない理由。§9.4-3 (b) と報告 §3.1-6 の判断の結果であり誤りではないが、手動確認で冗長と感じられたら押せない理由の側を「欄の誤りを直すと押せます」へ寄せる案がある。

- **L-3 汚連携のモードでも見出しが「重ねる技」になる**
  - `setplay.targetTypeLegend`＝「重ねる技」・`targetTypesRequired`＝「重ねる技の種類を…」は汚連携（当てる技を空振りさせる）でも出る。SP も同じ（SP の `ConditionsPanel.tsx:179` は `!isFiller` で同じ見出し）なので仕様どおりだが、開発者の手動確認で違和感があれば文言を見直す。質問: 指示書 §3.3-2 H / 報告 §2 H に対し、汚連携での見出しも「重ねる技」でよいか。

- **L-4 投げの判定が `category === "throw"` だけ**
  - `advantage.ts:14,36`。コマンド投げが `special` 区分で on_hit を持つと「ヒット +X」が出る。SP と同じ目安（`lib/advantage.ts:10`）であり指示書の式どおりなので低。データにコマンド投げの印があるなら将来見直す。

- **L-5 区画の並びのテストが後半を見ていない**
  - 「区画の並びは モード → 重ねる技 → 範囲 → 絞り込み → [提案を出す][条件をリセット]」は誤りのまとめ ・押せない理由 ・時間の警告を含まない（まとめと「提案を出す」の前後は別のテストが見ている）。指示書 §1.2-3 の並び全体を 1 本で固定するとよい。

- **L-6 利用者マニュアルの画像**
  - `docs/usermanual/tacpendium-readme.html:555` の `images/ch07-combo-detail-3.png`（セットプレイ自動提案）は旧の条件パネルを写しているはず（推測。画像は見ていない）。本サブの範囲外。設計伝達レポート §4 の followup 原稿の候補。

## 良かった点

- **SP との突き合わせが具体的**: §3.3-2 の表が SP のファイル ・行 ・SP の報告の根拠 ・本体の着手時の形まで書いており、「I は既に在った」と差なしを正直に書いている。撤退条件 2 に当たらないことを `git log … -- engine internal cmd` で示したのも良い。
- **有利の材料を応答に足さずに解決した**: 画面が既に持つ技の一覧（`Move.onBlock` ・`onHit`）から組み、Go ・API を不変に保った。サーバの `blockSafe` の絞り込みと同じ式であることも示している。
- **採用で保存する名前を表記の設定から切り離した判断**（`officialName`）は、「保存されるデータ」と「見せ方」を分けた妥当な線引きで、テストと破壊確認で守られている。
- **既定値を 1 か所に集めた**（`SETPLAY_CONDITION_DEFAULTS`）ので、初期値とリセットがずれない。
- **破壊確認の質**: 型検査の緑を先に取ってから赤を数え、型の赤になった試行をやり直したことまで記録している（`E-918` ・`E-932` の型）。
- **golden の差の分類**: effects の差が 0 であることを場面ごとに確かめ、未分類 0 と分類の限界まで書いている。レビュー側の再計算でも一致した。

## レビュー側で回したもの（逐語の要約）

```
cd web && pnpm exec vitest run src/features/setplay   → VT EXIT=0 / Test Files 9 passed (9) / Tests 205 passed (205)
cd web && pnpm exec tsc --noEmit -p tsconfig.json     → TSC EXIT=0（出力 0 行）
cd web && pnpm typecheck:e2e                          → TCE EXIT=0
bash scripts/check-import-order.sh                    → EXIT=0
bash scripts/check-browser-storage-keys.sh            → EXIT=0
bash scripts/check-code-doc-refs.sh                   → EXIT=0
bash scripts/check-ui-japanese-literals.sh            → EXIT=0
bash scripts/check-enum-sync.sh                       → EXIT=0
bash scripts/check-md-emphasis.sh docs/progress/M54-02-completion-report.md → EXIT=0（検出 0 行）
bash scripts/check-progress-log-index.sh              → EXIT=1（違反 1 件＝m54-02 の索引行なし。M-2）
```

- golden の effects の再計算: 着手基点の json（`git show 45f7d3d:…golden.json`）と今の json を場面 ・手番ごとに比べた。既存 40 場面のうち手番の数が変わったのは `initial-and-target-conditions`（12 → 11）だけで、手番を対応づけると effects はすべて一致（旧「特定の技から探すを閉じる」の手番が無くなっただけ）。ほかの 39 場面は手番ごとに effects 一致。
- `make e2e` ・`make e2e-only` ・playwright は起動していない（指示どおり。製造が裏で回しているため）。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- E2E 全数の結果と開発者の手動確認（SP を横に並べた比較）はレビュー時点で存在せず、評価していない。
- 不明: `DES-005` §5.6 項目 12 に「計算中に押し直すと前の要求を取り消す」の記述があるか（H-4 の CHANGE 原稿の要否）は、レビューでは確定できなかった。

## 取り込み結果（自動トリアージ）

製造担当（`/ipf M54-02` の Phase C）が 2026-11-12 に振り分けた。取り込みのコミット＝`b158699`。

| ID | 優先度 | 採否 | 理由 ・やったこと |
|---|---|---|---|
| H-1 | 高 | 採用 | `currentModeFieldsValid` ・`usingSpecificMove` を撤去し、押せる条件は `submitBlockReasons` の 1 本と書いた（`useSetplaySuggestionConditions.ts`） |
| H-2 | 高 | 採用 | `TARGET_TYPE_SPECIAL_PROJECTILE` を撤去（`types.ts`。参照 0） |
| H-3 | 高 | 採用（(b)） | 技の select の id ・`fieldIds.targetMove` ・`moveSelectId` を撤去。技が未選択はまとめに載せない形を保った（押せない理由とピッカーの直下に出る。まとめへ載せると同じ文が 3 か所になる） |
| H-4 | 高 | 採用 | `useSetplaySuggestions.ts` のコメントを「画面を離れたとき。計算中は押せない」へ。`DES-005` §5.6 項目 12 に「計算中に条件を変えて押し直したとき…取り消す」が在ることを確かめ（`CHANGE-253` の行）、設計伝達レポート §2-3 ・§6 へ載せた |
| H-5 | 高 | 採用 | 手順名を「弾を OFF」へ。golden を再生成し、差は手順名の 1 行だけ（DOM ・effects の差 0） |
| H-6 | 高 | 採用（一部は開発者の手番） | E2E 全数（取り込み前 605 passed ・取り込み後は完了報告 §8.2）と §8.3 の grep を完了報告へ貼った。**開発者の手動確認は開発者の手番**として完了報告 §10 に残した（不採用ではない） |
| M-1 | 中 | 採用 | 完了報告 §12 に `rules-machine-checks.md` の表の全数（リリース系を除く）を EXIT= つきで貼った |
| M-2 | 中 | 採用 | Phase D で `progress-log.md` へ索引行を追記 ・設計伝達レポート `docs/handover/design-reports/20261112-m54-02-design-exceptions.md` を作成 |
| M-3 | 中 | 採用 | 部品テスト「技の表記: 採用のパネル(安全飛びのジャンプ攻撃の選択肢)も表記で出す」を足し、破壊確認（`SetplayAdoptPanel` へ `officialName` を渡す）で赤 1 件を確かめた。既存のテスト名 ・golden のコメントを「行 ・ピッカー」へ合わせた |
| M-4 | 中 | 採用 | `useMoveAliasLookup.ts` ・`moveLabel.ts` の「使う面は 3 つ」を、数を書かない形へ改めた |
| L-1 | 低 | 採用 | 有利の文言を `advantageLabel` へ出し、届かない既定値 `?? 0` を外した（`SetplaySuggestionRow.tsx`） |
| L-2 | 低 | 不採用 | §9.4-3 (b)（直下も残す）と指示書 §4.1（種類 0 個は押せない理由の 1 つ）の帰結。開発者の手動確認で冗長なら寄せる（設計伝達レポート §4-5） |
| L-3 | 低 | 不採用（質問として送った） | SP と同じ文言で、開発者が §3.3-2 H で選んだ。設計伝達レポート §4-4 に followup の原稿 `setplay-target-legend-in-gap-mode` |
| L-4 | 低 | 不採用 | 指示書 §4.2 の式どおり ・SP と同じ目安。設計伝達レポート §4-4 に followup の原稿 `setplay-advantage-command-throw` |
| L-5 | 低 | 採用 | 部品テスト「区画の並びの後半は 誤りのまとめ → … → 時間の警告」を足した |
| L-6 | 低 | 採用（記録） | 画像を目で確かめ、古い条件パネル（モード 3 つ）であることを確認。撮り直しは範囲外のため、設計伝達レポート §4-4 に followup の原稿 `usermanual-setplay-panel-screenshot` |

- **「高」の不採用は 0 件**（開発者へのエスカレーションなし）。
- 再レビューの往復は 0 回（上限 2）。
