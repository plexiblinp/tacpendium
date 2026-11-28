# M59-01 レビュー報告書

## 総評
本サブは指示書 §4.1〜§4.4 のとおりに作られている。§3.3 の着手前確認、`new` に受け取りの口を足す選択（§9.3-1）、`startUnsaved` の基準値の番兵（§9.3-2）、`closeThenRun` の切り出しは、根拠が示され筋が通っている。チェックリスト §0.2 の最重要ゲート 4 つ（全項目が渡る ・受け取りは 1 回だけ ・開いた直後から未保存 ・state なしの新規 ・コピー ・編集を変えない）は、どれもテストと破壊確認で裏付けがあり、自分で回したテストも緑だった。
一方で、**引き継ぎが入る前の前提で書かれた i18n 文面が 1 件残っている**（高）。開発者の手動確認と撮影（§7.1-4）はまだ無い。progress-log の索引行 ・設計伝達レポートも未作成で、いずれも Phase D の工程として予定されている。

## 設計準拠性レビュー結果
| 項目 | 評価 | 所見 |
|---|---|---|
| §3.3-1〜8 の結果の記載・全項目の表（`E-954`） | ◎ | 完了報告 §2.1 に `BasicFieldsValue` 24 欄 ＋ steps の全数がある。`QUICK_CREATE_CARRY_FIELDS` は `satisfies Record<keyof BasicFieldsValue, …>` で欄の追加を型検査で捕まえる（`/home/user/combomgr/web/src/features/combo/quickCreateCarry.ts`）。`setupsToCreate` ・`linkedSetups` を渡さない扱いも表に明記されている |
| §4.1［詳細登録］ | ◎ | 直しかけ（`isQuickCreate && guard.isUnsaved`）のときだけ carry を渡し、呼び手は `closeThenRun` で面を閉じる → 番人が下りる → state つきで `navigate`。未編集なら従来の `requestListChange`。その場の編集の［全部の項目を編集］は何も渡さない（テストあり） |
| §4.2 受け取り | ◎ | `readQuickCreateCarry` が kind ・キャラ一致 ・形を検査し、合わなければ捨てる。`applyQuickCreateCarry` は `initialBasic(undefined, キャラ)` に carry 欄だけを重ねるため、出していない欄は state なしの新規と同じ既定値になる。フォーム側も `mode==="new" && initial==null` のときだけ効く（コピー ・編集には入らない） |
| §4.3 1 回だけ | ○ | `ComboEditorPage` が `useState` で 1 回だけ読み、effect の中で `navigate(同じ URL, {replace:true, state:null})` を呼ぶ。`@remix-run/router` 1.23.4 の `replace` は `getIndex()` で idx を保つことを実物で確かめた（`CHANGE-155` の戻るの勘定は壊れない）。ただし完了報告 §2.5 の「`key` ・`idx` を保つ」は誤りで、`createLocation` は `createKey()` で新しい key を振る（中-1）。コード側で `location.key` に依存している箇所は無く、実害は無い |
| §4.4 離脱ガード | ◎ | 基準値を番兵 `QUICK_CREATE_CARRIED_BASELINE` にして、開いた直後から `isUnsaved`。それより先（番人 ・`beforeunload` ・リンクの横取り）は既存の経路のまま。state なし ・保存の後のテストもあり、破壊確認 (3)(4) で state なしが変わらないことも示している |
| §9.4 の 3 点（Plan の決定） | ◎ | 面は閉じたまま ／ 知らせは出さない（ロケールは無変更）／ タブは state なしと同じ。完了報告 §1.1 に Plan の承認の引用がある |
| 破壊確認 4 つ（§4.5） | ◎ | (1)〜(4) の出力と、戻した後の `git status --short`（空）がある |
| 開発者の手動確認 ・撮影（§7.1-4） | × | 完了報告 §9 は (a)〜(f) がすべて「開発者の確認待ち」で、撮影も無い。チェックリスト §6 の重大の条件に当たる（Phase D-0 で埋める予定と書かれているため、完了承認の前の必須項目として扱う） |
| 段 (ii) の全数 | ○ | 編集後の結果は Go EXIT=0 ／ Web EXIT=0（4873 passed）／ E2E 2 回目 EXIT=0（643 passed、d363156・単独で実行）。1 回目の赤は原因と直しが説明されている。ただし基準値の E2E が 593 passed の時点で打ち切られ、EXIT が無い（中-2） |
| 変えてはいけない面 | ◎ | `git diff --stat ea97052 -- internal/ migrations/ docs/design/ docs/handover/ go.mod web/package.json web/src/locales/` は空。`check-browser-storage-keys.sh` EXIT=0 |
| 新規ファイルの deletions（`E-225`） | ◎ | 新規 4 本（`quickCreateCarry.ts` ・`.test.ts` ・`ComboEditorPage.quick-create-carry.test.tsx` ・`m59-01-quick-register-carry.spec.ts`）はいずれも `+` だけ。deletions がある既存ファイルは、切り出し ・表の 1 行 ・注記の書き換えで説明どおり |
| 既存テストの直し（§3.3-7・N-3） | ◎ | `ComboListPage.quick-register.test.tsx` の表から［詳細登録］の行を外した件と、偽フォームの `onClick` を直した 2 ファイルが、報告 §2.7 に列挙されている |
| 常設の golden（§2.3） | ◎ | 期待値を更新しないまま緑。自分でも 2 本を回して緑だった |
| ドキュメント（§7.4） | △ | progress-log の索引行 ・設計伝達レポート（§1 の as-built ・§6 の CHANGE 原稿）はまだ無い（Phase D の予定。`check-progress-log-index.sh` EXIT=1 は報告 §7.3 で説明済み） |
| Stop フックの結果ファイル | — | 完了報告に `tmp/stop-checks-result.md` は貼られておらず、ファイル自体も無い。SHA の突き合わせは対象外 |

## 設計準拠性以外の指摘事項
1. **失効した i18n 文面**（`/home/user/combomgr/web/src/locales/*.json` の `comboEditor.inline.createHiddenFieldErrorNote`）。簡易登録で出していない欄に誤りがあるときの注記が、「入力は引き継がれない」という前提のまま残っている。
   - en: `"A field not shown here has an error. Enter the combo again with [Detailed add]."`
   - ja: `「…［詳細登録］で入れ直してください。」`
   - ko ・zh-Hans ・zh-Hant も「다시 입력 ／ 重新输入」で同じ意味。

   本サブの後は［詳細登録］が入力を引き継ぐため、「入れ直す」は利用者に誤った手順を伝える。テスト ・lint ・型検査はどれも緑のままで、人が読む以外に見つける経路が無い型である。§9.4-2 の決定（新しい知らせを出さない）とは別の、既存の文面の失効にあたる。
2. `ComboEditorPage.tsx` の `useEffect(…, [hasCarry])` は、`navigate` ・`location` を依存配列に入れていない。本リポジトリに ESLint（react-hooks）は無く、意図（1 回だけ）は注記に書かれている。ただし将来 lint を入れたときに警告となる。
3. E2E（`/home/user/combomgr/web/e2e/m59-01-quick-register-carry.spec.ts` 131 行）は、保存の後に新しい行が一覧の 1 ページ目に出ることを `[data-inline-edit-toggle=newId]` で待っている。全数の走行では、既定の並びが新しい順であることに依存している。全数 2 回目は緑だったが、1 回目と同じ型（行数が多いと見えない）の不安定さが残りうる。
4. 型の命名 ・コメント規約 ・import 順 ・`console.log` 無し ・ブラウザストレージ不使用など、`AGENTS.md` §4 ・§10 の規約には沿っている。

## 推奨修正（優先度別）
- 高（M59完了前に修正必須）:
  - 高-1: `comboEditor.inline.createHiddenFieldErrorNote` の 5 言語の文面が失効している（「入れ直してください ／ Enter the combo again」）。引き継ぎを前提とした文面へ直すか、文面の変更が設計の範囲（`DES-005` §5.4）に当たるなら、設計伝達レポート §6 の CHANGE 原稿に載せて設計卓へ回す。直す場合は `scripts/locale-merge.mjs` で 5 言語を揃える。
  - 高-2: 開発者の手動確認 (a)〜(f) と撮影（`docs/progress/M59-01-shots/`）を完了報告 §9 に入れる。チェックリスト §6 の重大の条件にあたる。
- 中（M60着手と並行可）:
  - 中-1: 完了報告 §2.5 の「`key` ・`idx` を保つ」を「`idx` を保つ（`key` は新しくなる）」へ直す。react-router 6.30 ／ @remix-run/router 1.23.4 の `replace` は `createKey()` で key を振り直す。設計伝達レポート §1（state を消す作り）へ写すときに誤りが複製されないようにするため。
  - 中-2: 段 (ii) の E2E 基準値（§3.3-8 ・`E-934`）は 593 passed の時点で打ち切られており、EXIT が無い。編集後の全数が 643 passed ／ 0 failed であるため実害は無いが、基準値が不完全であることを報告に明記しておく（現状も記載はある）。
  - 中-3: progress-log の索引行 ・設計伝達レポート（§1 の 5 項目 ・§6 の `DES-005` §5.4 ・§5.7 の原稿）を作り、`check-progress-log-index.sh` を回し直す（Phase D の予定どおり）。
- 低（将来対応）:
  - 低-1: `ComboEditorPage.tsx` の effect の依存配列について、注記に「lint を入れたら抑止の理由を書く」程度を足すか、`useRef` の 1 回限りフラグへ寄せる。
  - 低-2: E2E の一覧の行の確かめを、並び（新しい順）への依存が分かる注記にするか、絞り込みで確実に見える形にする。

## 良かった点
- `satisfies Record<keyof BasicFieldsValue, …>` で、欄が増えたときに分類漏れを型検査で捕まえる作りにした（`E-954` ・`E-124` の再発を機械で防ぐ）。
- 送る側は carry 欄だけを送り、受け取る側で新規の既定値に重ねる形にした。「面に出していない欄に既定と違う値が入らない」を、構造で保証している。
- 状態は履歴に残る外の値として扱い、受け取るときに形 ・目印 ・キャラを検査している。
- `discardAndProceed` から `closeThenRun` を切り出し、番人を履歴の途中に残さない順を再利用した。`NavigationGuardProvider` の API には触れていない。
- 破壊確認 4 本がそれぞれ狙いのテストを赤にしている。(3) を外したまま state なし ・golden が緑であることも示しており、`E-950` の観点を満たしている。
- E2E 1 回目の赤について、原因（spec 側の id の探し方）と直しを正直に記録している。

## 制約事項
- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 不明: 文面の変更（高-1）が製造の裁量で直せるのか、CHANGE を要するのか（`DES-005` §5.4 の簡易登録の表に文面の規定があるか）は、設計書本文を確かめておらず判断できない。
- 自分で回したもの（HEAD 9121781、作業ツリーはクリーン。`git status --porcelain` は空）:
  - `pnpm exec vitest run`（quickCreateCarry.test.ts ・ComboEditorPage.quick-create-carry.test.tsx ・ComboListPage.quick-register.test.tsx ・ComboListPage.inline-edit.test.tsx ・ComboEditor.inline.test.tsx ・ComboEditor.golden.test.tsx ・ComboEditorBasicFields.golden.test.tsx）VITEST EXIT=0（Test Files 7 passed ／ Tests 251 passed）
  - `pnpm lint` LINT EXIT=0
  - `pnpm typecheck:e2e` TYPECHECK_E2E EXIT=0
  - `bash scripts/check-artifact-integrity.sh` EXIT=0
  - `bash scripts/check-import-order.sh` EXIT=0
  - `bash scripts/check-browser-storage-keys.sh` EXIT=0
  - `bash scripts/check-ui-japanese-literals.sh` EXIT=0
  - `bash scripts/check-code-doc-refs.sh` EXIT=0
  - `bash scripts/check-md-emphasis.sh` EXIT=0
  - `git diff --stat ea97052 -- internal/ migrations/ docs/design/ docs/handover/ go.mod web/package.json web/src/locales/` は空
  - Go の全数 ・`make test-web` の全数 ・`make e2e` の全数は回していない（完了報告 §7.2 の出力を採った）

---

## 取り込み結果（自動トリアージ）

製造（Claude Code）が `/implement_plan_full` Phase C で記入（2026-11-18）。レビューは `tacpendium-reviewer`（Write ・Edit を持たない定義）で起動し、起動の前後で作業ツリーの指紋が同じであることを確かめた（`6e228f7f…` ＝ 前後で一致）。報告書の本文は返された全文をそのまま保存した。

| 指摘 | 採否 | 理由 ・やったこと |
|---|---|---|
| 高-1 失効した i18n 文面（`comboEditor.inline.createHiddenFieldErrorNote`） | **採用** | 「入れ直してください」は本サブの後は誤った手順を伝える。`DES-005` に文面の規定は無い（`grep` で 0 件）⇒ 製造の裁量で直し、設計伝達レポート §6 の CHANGE 原稿にも載せる。ja ・en は直接、ko ・zh-Hans ・zh-Hant は `scripts/locale-merge.mjs --replace`（3 本とも EXIT=0 ・キー 2065 ／ ja 2065）。新しい文面＝ja「ここに出していない項目に誤りがあります。［詳細登録］で直してください（入れた内容は引き継ぎます）。」（`93974c8`） |
| 高-2 開発者の手動確認 (a)〜(f) ・撮影 | **一部採用**（撮影は製造が撮る ・手動確認は開発者の手番） | 撮影は `M5901_SHOTS=1 make e2e-only P=m59-01` で `docs/progress/M59-01-shots/` へ撮った（完了報告 §9）。(a)〜(f) は開発者が実機で行う確認であり、製造は行えない。完了報告 §9 に、各項目を自動テストのどれが裏付けるかを書き、結果の欄は「開発者の確認待ち」のまま残した。★「高」の不採用ではない（製造が行える部分は全部行い、残りは指示書 §7.1-4 が開発者に割り付けた確認である）。完了の承認の前に開発者が行う。⇒ 追記（2026-11-18）: 開発者が (a)〜(f) すべて問題なしと報告した |
| 中-1 完了報告 §2.5 の「`key` ・`idx` を保つ」 | **採用** | 「`idx` を保つ（`key` は新しくなる）」へ直した。コードは `key` に依存していない |
| 中-2 E2E 基準値が打ち切り | **採用**（記録の明記） | 完了報告 §2.8 に「打ち切りで EXIT なし ・原因は製造の時間上限の設定」と既に書いてある。編集後の全数（643 passed ・EXIT=0）と、取り込み後の全数を §7.2 ・§10.1 に置いた |
| 中-3 progress-log の索引行 ・設計伝達レポート | **採用**（Phase D の予定どおり） | 索引行と設計伝達レポートを作り、`check-progress-log-index.sh` を回し直した（完了報告 §10.2 ・§11） |
| 低-1 effect の依存配列 | **採用** | 依存を `hasCarry` だけにしている理由と、lint を入れたときの扱いを注記した（`93974c8`） |
| 低-2 E2E の並びへの依存 | **採用** | 既定の並び（新しい順）に依ることと、変えたときの直し方を注記した（`93974c8`） |
| 指摘 2 ・3（設計準拠性以外） | 低-1 ・低-2 と同じ | 同上 |

- 「高」の不採用: **0 件**。
- 再レビューの往復: **0 回**（初回のみ。停止規律の上限 2 回に達していない）。
- 取り込み後の段 (ii): 完了報告 §10.1。
