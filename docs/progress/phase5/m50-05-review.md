# M50-05 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象 | M50-05（ダークモードの画面の置き換え 4＝設定 ・ウィザード ・認証ほか残りの群と共通の部品） |
| ブランチ ／ 着手基点 | `claude/compassionate-cerf-6vktdd` ／ `ae26f7f`（HEAD＝`18ff344`） |
| 指示書 ／ チェックリスト | `docs/instructions/M50-05-recolor-remaining-and-shared.md` v1.0.0 ／ `docs/instructions/reviews/M50-05-review-checklist.md` v1.0.0 |
| レビュー日 | 2026-11-06 |

## 総評

置き換えの網羅と範囲の線は良好である。レビュー側で `RAW_COLOR_RE` 相当の grep を今の HEAD に掛け、全体 301 件 ・本サブの群は `QRCodeModal.tsx` の QR の白い地 1 件だけ（`ALLOWED_RAW` で理由つき）を確かめた。差分の「消えた生の色 → 足した意味の色」を対応表と機械で突き合わせ、ずれは `text-white` → 組の `-foreground` と `overrides` の 6 件だけで、全件が表どおりだった。3 つの followup の部品（`SearchableSelect` ・`InfoMark` ・`UserSelectScreen`）は地と文字が同じ要素の組で直り、暗い配色の E2E が名指しで見ている。破壊確認 2 本（見張り ・E2E）は 1 か所ずつ壊し、`build failed` 0 件で赤になることが示されている。
重大（§6）に当たるものは無い。指摘は、見張りのテストの冒頭のコメントの失効 1 件（較正により高）、`disabled:` の段の差が消えた 3 か所（中）、`E-896` の走査の申告と実際のずれほか軽微なもの。

## 設計準拠性レビュー結果

| # | 項目 | 評価 | 所見 |
|---|---|---|---|
| 1 | 群の生の色のクラス 0 件（§1.2-1 ・§7.1-1） | ◎ | レビュー側の grep（`web/src` のテスト以外 ・`theme-color-map.ts` を除く）で全体 301。内訳は `M50-04` の群 297 ・`lib/theme-contrast.ts` 3（コメントの例示＝N-8）・`features/config/QRCodeModal.tsx` 1（QR）。完了報告 §2 の数と一致。動的に組み立てるクラス（`` `bg-${...}` `` 等）は群の中に無い。`theme-recolored-scope.test.ts` ・`theme-color-map.test.ts` ・`theme-init.test.ts` ・`Step05Network.test.tsx` をレビュー側で回して 21 本すべて緑（EXIT=0） |
| 2 | 対応表どおりの置き換え | ◎ | 差分の `-` 行 ↔ `+` 行を対にして、消えた生の色ごとに表の行き先（修飾つき）が `+` 行にあるかを機械で照合した。ずれは `text-white` → `text-info-foreground` ・`text-destructive-foreground`（注記 `paired-text` どおり）と、`overrides` の 6 件（`AffectedCombosButton#hover` ・`QRCodeModal#close` ・`DataMigrationBanner#dismiss` ・`OnboardingBanner#dismiss` ・`Step03Character#skip` ・`InfoMark#popover`）だけ。既定の行き先は変えていない |
| 3 | 例外の一覧（§4.1 ・§7.1-2） | ◎ | 完了報告 §3 に場所 ・クラス ・既定 ・例外の行き先 ・理由の鍵がそろう。鍵の名前 ・注記 `popover-text` は §9.2 のとおり「推測」と明示 |
| 4 | 地と文字を同じ要素で（§4.1 ・§4.2） | ○ | 生の `bg-white` の上で文字を継いでいた要素は `bg-card text-card-foreground`（24 か所。レビュー側でも 24 を確かめた）。削除ボタン（`RestoreBackupDialog`）は `bg-destructive` ＋ `text-destructive-foreground`。白地に白 ・暗い地に暗い文字の残りは見つからなかった。ただし `E-896` の走査の申告が実際より狭い（低-1） |
| 5 | `hover-same-step` ・文字の hover の段 | ○ | 同じ文字列の地 ・文字の hover が同じトークンへ寄る形は、レビュー側の grep でも 0 件（`bg-X … hover:bg-X` ・`text-X … hover:text-X`）。親の要素の地との重なりも、変更行の `hover:bg-*` を見た範囲では無い。ただし同じ型の `disabled:` の段が 3 か所で潰れている（中-1） |
| 6 | 3 つの followup の部品（§1.2-2） | ◎ | `SearchableSelect` はトリガーの地と文字 ・選ばれた行（`bg-info-subtle text-info-subtle-foreground`）・候補の hover ・枠が組。`InfoMark` は説明文が `text-popover-foreground`。`UserSelectScreen` は箱が `bg-card text-card-foreground` |
| 7 | 共通の部品が出る画面の一覧（§3.3-4） | ◎ | 完了報告 §4.2。手動確認の写真に他の群の画面（確定反撃サーチ）も含めている |
| 8 | `theme-init.js`（§1.2-4 ・§4.3） | ◎ | 差分はコメントの 2 行だけ。新しい記述は `scripts/check-browser-storage-keys.sh` の `PUBLIC_DIR` と `DIRECT_ALLOW` の `web/public/theme-init.js` の行と合っている。台帳 `web/CLAUDE.md` §1 #15 の同じ型の古い記述は、Plan の承認（完了報告 §0）で「直さずに報告」と決まっている |
| 9 | 見張り（§4.4 ・チェックリスト §2） | ○ | `RECOLORED_SCOPE` ・`ALLOWED_RAW` は配列の末尾に `// M50-05` の塊として足され、既存の行の並べ替えは無い。下限は 500 → 200（今 301）。ただし `"components/"` が `components/ui/` も含む点が書かれていない（低-2）。見張りの冒頭のコメントが失効した（高-1） |
| 10 | 暗い配色の E2E（§5） | ○ | 7 本で、指示書が名指しした 7 画面をすべて見ている。判定は `m50-02` を写し、testid ・見出しの完全一致で絞っている。破壊確認（`SearchableSelect` の地を `bg-white` に戻す）で赤。ウィザードの説明だけは部分一致 ＋ `.first()`（低-3） |
| 11 | 範囲の線（§1.3 ・§2.2 ・§9.1） | ◎ | `git diff --stat ae26f7f` の 55 ファイルに `index.css` ・`tailwind.config.js` ・`components/ui/` ・ロケール ・`M50-04` の群（`gamepad` ・`keyboard` ・`preset` ・`tag` ・`physical-input` ・`PresetEditPage` ・`PresetListPage` ・`TagManagementPageRoute`）・`internal/` ・`migrations/` ・`docs/design/` ・`docs/handover/` は無い |
| 12 | 消えた行（`E-225`） | ◎ | 新規の `web/e2e/m50-05-remaining-dark.spec.ts` は `+205 / -0`。部品 ・ページは 1 行の中のクラス名の置き換え（286 ↔ 286）。`Step05Network.test.tsx` の `-3` は期待の追随で、理由が完了報告 §5 にある（N-4） |
| 13 | 段 (ii)（`rules-work-map.md` §1.1 の画面 ・E2E の行 ／ §2.2） | ○ | `pnpm install --frozen-lockfile` EXIT=0 ／ `make test-go-debug` EXIT=0 ・`--- FAIL` 0 ／ `make test-web` EXIT=0 ・300 files ・4182 tests ／ `make e2e` EXIT=0 ・535 passed ・`✘` 0 ／ `pnpm typecheck:e2e` TC=0。常設の検査の全数（1 本目の `check-artifact-integrity.sh` を含む）は完了報告 §8.4 末尾で §11 ・§12（Phase C ・D の後）へ送っている＝未着。依頼の前提（Phase D の欄は後で書く）に当たるため指摘にしないが、受理の前にそろう必要がある。レビュー側で `check-artifact-integrity.sh` ・`check-ui-japanese-literals.sh` を回し、どちらも EXIT=0 |
| 14 | Plan の承認の引用（チェックリスト §3） | ◎ | 完了報告 §0 に §9.4-1 ＝ (a) と、開発者の回答が引用されている。ページ 7 本の振り分けは (a) どおり |
| 15 | 未発行のサブの ID をコメントに書かない（`E-889`） | ◎ | 差分のコメントに `M50-04` ・`M50-06` の ID は無い（「M50 の最後のサブ」と書いている） |

## 設計準拠性以外の指摘事項

- コーディング規約（`AGENTS.md` §4）：`any` ・class コンポーネント ・`console.log` の追加は無い。import 順の変化も無い。新規依存は無い。
- セキュリティ：振る舞いの変更はクラス名だけ。`theme-init.js` はコメントだけで、CSP ・ストレージの扱いは不変。
- 画面の文言の直書き：E2E の期待文字列だけ（spec はロケールの検査の外）。`check-ui-japanese-literals.sh` は EXIT=0。
- テストの期待の追随（N-4）：`Step05Network.test.tsx:49 ・52` の `text-yellow-700` → `text-warning` は理由が完了報告 §5 にある。ただし部分一致の弱さが残る（低-4）。

## 推奨修正（優先度別）

- 高（M50完了前に修正必須）:
  - 高-1 見張りのテストの冒頭のコメントが失効した。`web/src/lib/theme-recolored-scope.test.ts:12-13` は「M50 の最後のサブ(ゲートを開ける)の手番では … 残してよい出現(QR の白い地 ・表そのもの等)を ALLOWED_RAW に場所と理由つきで載せる」のまま。QR の白い地は本サブで `ALLOWED_RAW`（同ファイル `:68-72`）に載った。後任がこの 1 文を手順として読むと、QR をもう一度足すか「最後のサブで載せる前提」で `ALLOWED_RAW` の今の行を見落とす。コメントの更新が `ALLOWED_RAW` の docstring（「今は 0 件」の削除）だけで、同じファイルの冒頭に及んでいない。直し方の案＝「QR の白い地は M50-05 で載せた。最後のサブは表そのもの等を足し、単位を広げる」の形へ。優先度の較正（撤回済み ・失効した記述は高）に従い高に置く。直すのは 1 行。

- 中（M51着手と並行可）:
  - 中-1 `disabled:` の段が既定の行き先で同じトークンへ寄り、無効の見分けが消えた 3 か所。`web/src/features/app-update/AppUpdateBanner.tsx:94`（旧 `text-slate-600 … disabled:text-slate-400`）・`web/src/features/app-update/AppUpdateSettingsInfo.tsx:106`（旧 `text-gray-600 … disabled:text-gray-400`）・`web/src/features/game-update/GameUpdateBanner.tsx:85`（旧 `text-slate-600 … disabled:text-slate-400`）が、どれも `text-muted-foreground … disabled:text-muted-foreground` になった。`disabled:` のクラスは働かないクラスとして残り、処理中（`isPending`）の「たたむ」等が明るい ・暗いの両方で押せる見た目のまま。根拠＝`M50-overview` §5.5-4 (d)（文字の hover の段も同じトークンへ寄って差が消える＝見分けが地 ・下線に頼れない所は `overrides`）と同じ型で、修飾が `hover:` ではなく `disabled:` なだけ。完了報告 §3 の例外の一覧にも、走査の記述にも出てこない。直し方の案＝(a) `hover-same-step` と同じ扱いで `overrides`（例＝`disabled:opacity-50` に替える ・`text-muted-foreground/60` へ寄せる）、(b) 差が消えることを承知の上なら、その旨と箇所を完了報告 §3 と設計伝達レポートに書く。どちらにするかは製造の裁量の範囲（明るい配色の見え方の差は小さい）。

- 低（将来対応）:
  - 低-1 `E-896` の走査の申告が実際より狭い。完了報告 §3 は「塗り（`bg-info` 等）で文字色の無い文字列は `WizardProgress.tsx:19` の 1 つだけ」とする。レビュー側の走査では、組の `-foreground` の無い色の付いた地が他にもある＝`web/src/features/config/QRCodeModal.tsx:63`（`bg-secondary`。閉じるボタン。`text-secondary-foreground` が無い）・`web/src/features/wizard/Step02Language.tsx:34` ・`web/src/features/wizard/Step05Network.tsx:32 ・39`（選んだ選択肢の `bg-info-subtle`。`text-info-subtle-foreground` が無い）・`web/src/pages/ComboImportPage.tsx:356 ・458` ・`web/src/pages/IntakeHelperPage.tsx:405`（行の `bg-warning-subtle`）。`index.css` の値では `--foreground` と組の `-foreground` が両配色でほぼ同じ明るさなので、計算上は読める（白地に白にはならない）。ただし同じ部品の中で `SearchableSelect` の選ばれた行は組の文字色を付けており、書き方がそろっていない。直すか、報告の文を「塗り（`DEFAULT`）に限る。`-subtle` ・`secondary` は継いだ文字で AA を満たす」と範囲つきに直す。
  - 低-2 `RECOLORED_SCOPE` の `"components/"`（`web/src/lib/theme-recolored-scope.test.ts:53`）は先頭一致のため `components/ui/` も見張る。指示書 §1.3 は `components/ui/` を本サブの群の外とし、完了報告 §2 の表も「`components`（ui 以外）」と書く。今は ui の生の色が 0 件なので害は無く、見張りが広い分には安全側だが、意図か偶然かがコードにも報告にも書かれていない。1 行のコメント（「ui も含む。ui は 0 件」）か、報告への 1 文で足りる。
  - 低-3 E2E のウィザードの説明（`web/e2e/m50-05-remaining-dark.spec.ts:151-154`）は `getByText(…, { exact: false }).first()` で、他の 6 画面のような完全一致 ・testid の絞り方になっていない（`E-887`）。また、ウィザードで地を持つ要素（`Step02Language` の選んだ言語の `bg-info-subtle` ・`Step05Network` の LAN の警告の箱）は見ていない。指示書 §5 の名指しは満たしている。
  - 低-4 `web/src/features/wizard/Step05Network.test.tsx:49` の `expect(heading.className).toContain("text-warning")` は部分一致のため、見出しが `text-warning-subtle-foreground` 等へ替わっても緑のまま。旧の `text-yellow-700` は他のクラスの部分文字列になり得なかった。正規表現の語境界（`/(^|\s)text-warning(\s|$)/`）にすると、追随前と同じ強さに戻る。

## 良かった点

- 置き換えの道具の出力 281 行を 1 行ずつ読み、道具が拾わないコメントの中の生の色 2 か所を手で言い換えている（見張りがコメントも走査することを踏まえている）。
- `ALLOWED_RAW` の単位（ファイル × クラス）の穴（QR のモーダルの箱を `bg-white` へ戻しても見逃す）を、自分でコードのコメントと完了報告 §3 ・§10 に書いている。
- 破壊確認が `E-884` の形どおり（`✘` の件数と `build failed` 0 件の両方）で、戻しを `sed` で行い `git status --short` を貼っている。
- E2E の 2 人のユーザーを `page.route` で再現し、共有の users 表を書き換えていない（`m22-02` の形）。
- 群に生の色が 0 件の `features/intake` ・`character` ・`trash` も見張りに足し、後で生の色が入るのを止めている。
- 件数を群ごとに前後で並べ、「減った数 405 ＝ 群の 406 − 例外 1」の検算まで書いている。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 段 (ii) の Go ・Vitest ・E2E の全数はレビュー側では回していない（完了報告の逐語の出力で判定）。レビュー側で回したのは、見張り関連の Vitest 4 ファイル（21 本・EXIT=0）・`check-artifact-integrity.sh`（EXIT=0）・`check-ui-japanese-literals.sh`（EXIT=0）と、生の色の grep ・対応表との照合の一時スクリプト（scratchpad。リポジトリには置いていない）。
- 暗い配色のコントラストの所見（低-1）は `web/src/index.css` のトークンの値からの見積もりで、計算後の色は測っていない。
- 完了報告のレビュー ・手動確認（§9）・常設の検査の全数（§11 ・§12）・`progress-log.md` への索引行 ・設計伝達レポートは、依頼の前提どおり後の手番のため、本レビューでは評価していない。

## 取り込み結果（自動トリアージ）

製造（`/implement_plan_full` Phase C）が 2026-11-06 に判断した。**「高」の不採用は 0 件**。往復は初回の 1 回。

| ID | 採否 | 理由 ・直したこと |
|---|---|---|
| 高-1 | **採用** | `theme-recolored-scope.test.ts` 冒頭の「残してよい出現(QR の白い地 ・…)を最後のサブで ALLOWED_RAW に載せる」を、「表そのもの ・lib のコメントの例示等」へ直し、「QR の白い地は M50-05 で載せた(済み)」を書き足した |
| 中-1 | **採用** | 無効の文字が通常と同じ `muted-foreground` へ寄って見分けが消える 3 か所（`AppUpdateBanner.tsx:94` ・`AppUpdateSettingsInfo.tsx:106` ・`GameUpdateBanner.tsx:85`）を `disabled:text-muted-foreground/50` にした。対応表に新しい注記 `disabled-same-step` と `overrides`（`text-slate-400` の `#collapse` ・`#postpone`、`text-gray-400` の `#collapse`）を足した（鍵 ・注記の名前は推測） |
| 低-1 | **採用** | `QRCodeModal.tsx:63`（`bg-secondary`）に組の `text-secondary-foreground` を足した。薄い地（`-subtle`）で文字色を継ぐ所（`Step02Language` ・`Step05Network` の選択肢 ・取込 ／ 他から引っ越しの行の強調）は、継ぐ `text-foreground` が薄い地の上で明るい ・暗いの両方で読める組であるため変えず、完了報告 §3 の申告の範囲を「塗り（DEFAULT）の地」と「薄い地」に分けて書き直した |
| 低-2 | **採用** | `RECOLORED_SCOPE` の `"components/"` の直前に「先頭一致で `components/ui/` も見張る。意図どおり」のコメントを足した |
| 低-3 | **一部採用** | ウィザードの説明を文の完全一致（`exact: true`）で絞るよう直した。選んだ言語 ・LAN の警告の箱を E2E に足すのは見送り（ステップを進める操作が要り、選んだ言語の地は `info-subtle`＝確定反撃等で E2E 済みのトークンの組。手動確認 (b) と画面写真 `dark-03-wizard-step2` で見る） |
| 低-4 | **採用** | `Step05Network.test.tsx` の `toContain("text-warning")` を単語の境界つきの正規表現 `/(^\|\s)text-warning(\s\|$)/` にした（否定の側も） |
