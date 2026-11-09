# M51-02c レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象 | `647f36c..HEAD`（ブランチ `claude/ipf-m51-02c-mxuxw6`。レビュー時の HEAD＝`841e1c8`） |
| 指示書 ／ チェックリスト | `docs/instructions/M51-02c-hardcode-rest-header-wizard.md` v1.0.0 ／ `docs/instructions/reviews/M51-02c-review-checklist.md` v1.0.0 |
| 完了報告 | `docs/progress/M51-02c-completion-report.md`（§6〜§10 は Phase C/D で埋める予定のため、空欄であることは指摘しない） |
| レビュー担当 | 品質レビュー担当（読み取りのみ。コードは変更していない） |

## 総評

最重要ゲートの 5 点はすべて満たしている。印の無い行の床は 27 → 0、`ja.json` は 28 キーの追加だけで既存の値の変更・削除は 0。`presets.name` とサーバの設定は書き換えておらず、組み込みプリセットの名前は全数の面で `presetDisplayName` を通る（面の見張りのテストもある）。ウィザードとヘッダの言語の切り替えには E2E がある。Plan の 3 点（§9.4-1 (a) ・-2 (b) ・-3 (b)）もそのとおりに実装されている。破壊確認 4 本は出力付きで、段 (ii)（Go ・Vitest ・E2E 全数）もコマンドごとの `EXIT=` と失敗件数が貼られている。
一方、**`jaLabel` ・日本語の写し（`*_LABELS`）・既定引数を撤去したのに、それを前提にした記述がコード上・台帳・設計書に残っている**。テストでは検出できない型の残りであり、本プロジェクトの較正に従い「高」に置く（高-1〜高-5）。ほかに、指示書の範囲外のシステムタグの翻訳（中-1）と、本サブで生じた参照 0 のロケールキー（中-2）がある。

## 設計準拠性レビュー結果

| # | 項目 | 評価 | 所見 |
|---|---|---|---|
| 1 | §1.2-1 床 0 ・`ja` 不変 | ◎ | `check-ui-japanese-literals.sh` を HEAD で回し直した結果は `現在 0 行 / ベースライン 0 行(印 i18n-allow で除いた行: 43)` で EXIT=0。ロケールを `647f36c` と比べた結果は ja ・en とも `added 28 removed 0 changed 0`（レビュー担当が JSON を平らにして確かめた）。`M53-08` の表のテスト 3 本の差分は、先頭に `import "@/lib/i18n";` を足しただけで、期待値は変わっていない |
| 2 | §1.2-2 / §4.2 共通ヘッダ | ◎ | ナビ 11 本 ・メニューの 2 語が `header.*` に移った。`LanguageMenu`（地球儀のアイコン → `DropdownMenuRadioGroup`）は §9.4-2 (b) のとおりで、`selectLanguage` を通る（台帳 #14 の既存のキー。新しいキーは足していない）。`Header.test.tsx` で保存と `<html lang>` を見ている。ただし、書き手を 2 面と書いた記述が残る（**高-4**） |
| 3 | §1.2-3 / §4.3 組み込みプリセットの名前 | ◎ | 見分け方は `isBuiltin` かつ `code ∈ BUILTIN_PRESET_CODES`。`ja` の値は空文字で、DB の名前に落ちる。出る面は 7 で、`displayName.surfaces.test.ts`（32 ケース。レビュー担当が実行して EXIT=0）が全数を見張る。プリセットのデータ ・Go は変わっていない |
| 4 | §1.2-4 / §4.4 ウィザード | ◎ | `initialWizardPresetId` は未初期化のときだけ言語に合わせる。これで撤退条件 2 の経路（初期化済みの `/wizard` の開き直し）を塞いでいる。選び直しでは `chosenPresetId` が勝つ。単体テストと E2E（完了時の PUT の `presetId` が SRK の id）がある |
| 5 | §1.2-5 / §4.5 失敗の表示 | ○ | タグ ・fetchJSON の 7 画面 ・ゴミ箱の復元 ・完全削除に `apiErrorReason` ／ `tagApiErrorReason` が当たった。backup ・auth は対象外とした（理由＝もともとサーバの文面を出していないという実査）が、妥当である。`unknownError` への代替の表示が無くなり、その結果キーが孤立した（**中-2**） |
| 6 | §1.2-6 / §4.5 `ja-label.ts` の削除 ・写しの撤去 | △ | 削除 ・型の移し先（`lib/translate.ts`）・テスト用の `src/test/ja-label.ts` は妥当である。既定引数を外して必須にしたら、型検査が本番の取りこぼし 2 件（「マス」）を拾った。これは良い判断である。**ただし、撤去したものを前提にした記述がコード ・設計書に残っている**（**高-1 ・高-2 ・高-3 ・高-5**）。撤去の結果、参照 0 になったキーもある（**中-2**） |
| 7 | §1.2-7 / §4.7 E2E | ◎ | 新しい spec は 5 本。画面ごと ・`/setups/:id` ・ヘッダの切り替えと再読み込み ・ウィザードの Step 1〜8 がある。拾い方は `support/no-japanese.ts` 1 本に寄った（`m51-02a` の spec の写しは消えた。`TreeWalker` を持つ e2e のファイルは support だけ）。共通ヘッダの除外も外れている |
| 8 | §4.6 zod | ◎ | 文言を関数で渡すので、検証のその時点の言語で引かれる。既定の文言（`zod-messages.ts`）は変えていない |
| 9 | §4.8 床の更新 | ◎ | `a0f6737` で `BASELINE=27 → 0`。印の床 43 は変わっていない |
| 10 | §4.9 破壊確認 | ◎ | D1〜D4 を 1 か所ずつ壊し、出力付きで記録している。戻した後の `git status --short` も書いてある。D2 では spec の順を直して、汎用の見張りで赤になることを示し直しており、良い |
| 11 | §9.4 の決定への準拠 | ◎ | (a) ・(b) ・(b) のとおり。§9.4-3 (b) のバッジは、照合を `serverText` のまま描画だけ `labelKey` にした。`ja` の値が `serverText` と一致することは、既存の `labels.test.ts` が見ている |
| 12 | §2.2 変えないもの | ◎ | `migrations/` ・`internal/` ・`cmd/` ・`docs/design/` ・`docs/handover/` の差分は 0（`git diff --stat` で確かめた） |
| 13 | 範囲（§1.3 ・`AGENTS.md` §10） | △ | システムタグの名前の翻訳（`tagDisplayName`）は指示書に無い追加である（**中-1**） |
| 14 | 段 (ii)（`rules-work-map.md` §2.2 ・§2.4） | ○ | 触った面は画面 ・E2E ・`scripts/` なので、Go ・Vitest ・E2E 全数 ・常設の検査が要る。前の 3 つは `EXIT=` と失敗件数付きで §5.1 にある（Go `^--- FAIL\|^FAIL` 0 件 ・Vitest 3928 passed ・E2E 509 passed ／ `✘` 0 件）。常設の検査は §6（Phase D）。レビュー担当が `check-*.sh` 26 本を回した結果は、EXIT≠0 が `check-progress-log-index.sh`（索引行は Phase D で追記予定）とリリース系 3 本（`dist/release` が無い。§2.2 で除外される）だけで、残りは EXIT=0 だった |
| 15 | E-225（新規ファイルの deletions） | ◎ | `A` の 10 本は `+` だけ。大きく削られたもの（`m51-02a` の spec −120 ・`label-keys.test.ts`）は読んで確かめた。テストの件数を比べた（`utils.test` 58→58 ・`oki.test` 5→5 ・`labels.test` 21→21 ・`RecipeText.test` 21→22 ・`DuplicateRealtimeWarning.test` 12→12）。消えたテストは、報告が書いている `label-keys.test.ts` の 1 本だけである |

## 設計準拠性以外の指摘事項

- **規約**: import の順（`check-import-order.sh` 98/98）・ブラウザストレージ（`check-browser-storage-keys.sh` EXIT=0）・複数形キー ・`Trans` の `values` へのデータ（いずれも使っていない。`PresetCopyDialog` ・`PresetDeleteConfirmDialog` は名前を `components` の子として渡している）は問題ない。
- **セキュリティ**: 問題は見当たらない。`Trans` へデータを `values` で渡していない。`apiErrorReason` の構造の分岐は `body.error.message` を文字列として出すだけである。
- **テストの頑健性**: `displayName.surfaces.test.ts` の拾い方には穴がある（低-2）。
- **振る舞いの細部**: 言語の切り替えで、編集中の名前が消える（中-3）。

## 推奨修正（優先度別）

### 高（M51完了前に修正必須）

- **高-1　テストのコメントとテスト名が、外した既定引数を前提にしたまま残っている。**
  - `web/src/constants/label-keys.test.ts:183-184`＝コメント「★既定引数が日本語固定であること。i18n を通らない画面はこの経路で描いている。」とテスト名「★okiOptionLabel は既定で日本語を組み立てる」。本サブで既定引数を外し、テスト本体も `jaLabel` を明示で渡す形へ直したのに、記述だけが旧のまま残った。
  - `web/src/features/combo-io/export-model.test.ts:244`＝「★本面は i18n を通らない(jaLabel が既定引数で効く)」。`jaLabel` の既定引数はもう存在しない（書き出しは M51-02b から `t` を通る）。
  - 直し方の例＝「`jaLabel` を渡すと日本語を組み立てる」のように、今の事実へ書き換える。
- **高-2　撤去した日本語の写しを「今の正典」として名指す本番コードのコメントが残っている。**
  - `web/src/constants/setup-result.ts:11-12`＝「web/src/constants/oki.ts の OKI_TECH_TYPES / OKI_TECH_TYPE_LABELS を再利用する」。
  - `web/src/features/combo/components/ComboListFilters.tsx:63`＝`` `POSITION_LABELS.mid_screen`(「画面中央」) ``。
  - `ComboListFilters.tsx:529`＝「ラベルの正典は OKI_TECH_TYPE_LABELS」。
  - `web/src/features/setup/components/VerifiedConditionsField.tsx:29`＝「語彙は OKI_TECH_TYPE_LABELS(項目6 由来)」。
  - `web/src/features/combo/utils.ts:19-20`＝見出しが「状況コード→日本語ラベル」「既存 import 互換のため re-export」のまま。日本語ラベルの re-export は本サブで消え、今はキー表だけを re-export している。
  - （参考）`RecipeBuilder.test.tsx:358` ・`SetupInputRow.test.tsx:197` の「既存定数 RECIPE_EMPTY_LABEL へ寄せた」は M24-07 の経緯である。ただ、その定数は本サブで消えたので、「当時の」と一言添えるか、`RECIPE_EMPTY_LABEL_KEY` へ直すとよい。
  - いずれも `OKI_TECH_TYPE_LABEL_KEYS` ・`POSITION_LABEL_KEYS` 等の今の名前へ直す。後任がこれを読んで、存在しない定数を探す（あるいは作り直す）経路を断つため。
- **高-3　`web/src/features/preset/displayName.ts:12` が、存在しないファイル `displayName.surfaces.test.tsx` を名指している**（実物は `.test.ts`）。面の全数の見張りへの導線が切れている。`check-code-doc-refs.sh` は拾っていない。
- **高-4　言語の書き手を「設定画面 ・初回ウィザード」の 2 面とした記述が残っている**（本サブで共通ヘッダが 3 面目の書き手になった）。
  - `web/src/lib/language.ts:6`（「利用者が設定画面 / 初回ウィザードで選んだもの」）・`:87`（「言語を選ぶ箇所(設定画面 ・初回ウィザード)はすべてここを通す」）。
  - `web/CLAUDE.md` §1 の台帳 #14＝「★書き手は 2 面〔設定 ／ 初回ウィザード〕」。台帳は許容キーの**正本**である（`AGENTS.md` §10.X）のに、完了報告の「■ 併せて更新が要るもの」は「`web/CLAUDE.md` §1: 変更なし」としている。⇒ コードのコメントを直す。台帳の行は、通常の経路（台帳の追記 ／ CHANGE addendum。設計伝達レポートで設計卓へ）で 3 面へ改める。報告の該当の行も直す。
- **高-5　設計書が、撤去した `lib/ja-label.ts` ・`OKI_*_LABELS` を今の SSOT として名指している。完了報告 ・申し送りには出てこない。**
  - `docs/design/04-notation-spec.md:224`（「i18n を通らない画面へは `web/src/lib/ja-label.ts` が同じ `ja.json` から日本語を配る」）。
  - `docs/design/03-data-model.md:1026`（「語彙の SSOT は `OKI_TECH_TYPE_LABELS`」）。
  - `docs/design/05-screen-design.md:623`（`OKI_ATTACK_TYPE_LABELS` ・`OKI_TECH_TYPE_LABELS` ・`OKI_USES_DR_LABEL` ・`OKI_NO_GAUGE_LABEL`）・`:644`（「既存 SSOT（項目6 の `OKI_TECH_TYPE_LABELS`）」）。
  - 製造は設計書を直さない（`AGENTS.md` §8）。⇒ **設計伝達レポート §1（または §2）に、失効した行として列挙し**、設計卓が本サブの CHANGE と同時に反映できるようにする。

### 中（M52着手と並行可）

- **中-1　システムタグ（マイコンボの状態 3 件）の名前の翻訳は、指示書の範囲外の追加である。**
  - 指示書 §1.3 ・チェックリスト N-1 は「タグ名が英語でも日本語」を仕様としている。`D-1240` が言語で切り替えると決めたのは**組み込みプリセットの名前**だけである。表示の語を変える選択は roles-and-routing のハード列（ユーザー体験に影響）に当たる。また `AGENTS.md` §10「設計書に記載のない機能を勝手に追加しない」にも触れる。
  - 「推測」と明示して設計伝達レポート §3 に出す予定であることは確認した。ただし、**受理の前に開発者の追認が要る**ことを、報告の冒頭で分かる形にすること。追認されない場合は `tagDisplayName` の 8 面（`TagListTable` ・`TagDeleteConfirmDialog` ・`TagBadgeList` ・`TagSelector` ・`TagManagementPage` の検索 ・`ComboListFilters`）を戻すことになる。
  - 付随する細部: 英語で `TagSelector` に「In use」と打つと、表示名でシステムタグに当たる。一方で「新規作成」の判定は DB の名前で行うので、同じ表示の利用者のタグ「In use」を作る選択肢も出る。
- **中-2　本サブで参照 0 になったロケールキーが ja ・en に残っている。**
  - `trash.common.unknownError`（ゴミ箱の行 ・ゴミ箱の詳細 ・詳細のセットプレイ削除の 5 か所を `apiErrorReason` に替えた結果、`web/src` のテスト以外の参照が 0 になった）。
  - `punish.verdict.adopted` ・`punish.verdict.unreachable`（`PUNISH_VERDICT_LABEL_KEYS` を撤去した結果、参照 0）。
  - 「読み手が 0 の写しを撤去する」（§4.5）の趣旨からすると、取り残しにあたる。このままだと、`M51-03`（中国語 ・韓国語）で使われないキーまで訳すことになる。消す（または残す理由を書く）。
  - あわせて、5 か所では非 `Error` が投げられたときの表示が「不明なエラー」から `String(err)` に変わった。実際上は `Error` しか来ないが、報告の「`ja` の見え方が変わる箇所」には挙がっていない。
- **中-3　`web/src/pages/PresetEditPage.tsx:78-80` の `useEffect` の依存に `t` を足したため、言語を切り替えると、編集中の利用者のプリセットの名前が DB の名前へ戻る。**
  - react-i18next の `t` は言語が替わると別物になる。共通ヘッダから 1 クリックで切り替えられるようになったため、届く経路ができた。
  - 組み込み（読み取り専用）では問題にならない。直し方の例＝依存は `preset` のままにし、組み込みのときだけ表示名を描画時に出す（`name` の state に入れない）。

### 低（将来対応）

- **低-1** `WizardPage.tsx` の `isInitialized: config?.isInitialized ?? false` は、config を読み込む前を「未初期化」として扱う。初期化済みの利用者が `/wizard` を開いた直後の一瞬だけ、英語なら SRK を出しうる（読み込み後は戻る。保存の経路には乗らない）。あわせて、`WizardPage.test.tsx:49` の効いていないモック（`@/features/combo/hooks/usePresets`＝実在しないパス）は、注記するだけでなく消すとよい。
- **低-2** `displayName.surfaces.test.ts` の拾い方の穴。`RAW_NAME` は変数名 `p|preset|base|created|deleting` だけを見るので、別名（`item.name` 等）で直に描く形を見落とす。`PRESET_USE` は型の import か `usePresets` のファイルしか拾わない。フィルタの `startsWith("features/preset/") ||` は後ろの `features/` と重複している。
- **低-3** 完了報告 §1.1 の `125 files changed, 1428 insertions(+)` は、`fa16c65` 時点の値である（今の HEAD では 126 files / 1759）。Phase D-0 で §1.1.1 を取り直すときに、この行も同時に差し替えること。§0 の Plan の承認は要約の表なので、開発者の回答の逐語があれば引用すると、根拠が強くなる。
- **低-4** 体裁: `apiData` のログの接頭辞が `[m51-02c]` のままである（他は `[no-japanese]` に揃えた）。`constants/oki.ts` の `OKI_VERIFIED_STATE_LABELS` を撤去した跡に空行が 2 行続く。
- **低-5** `errors.api.combo_not_in_trash` の `ja` は空（＝サーバの文面）だが、サーバの文面は英語なので、日本語の利用者には英語が出る（着手前から同じで、退行ではない）。日本語の訳文を持たせるかは後続で判断する。
- **低-6** `web/src/lib/character-sort.ts:10` の「上の 2 段落と下の 1 段落」の「下の 1 段落」は、旧記述を引用へ移した後では指す先が曖昧である。3〜8 行の「ロケールに関わらず `name_ja` で並べる」も現在形のままなので、失効の印の範囲が読み取りにくい。

## 良かった点

- **既定引数を外して必須にし、型検査に取りこぼしを拾わせた**（`ComboDetailHeader` ・`ComboDetailMetadata` の「マス」）。「緑だが日本語が出る」型の経路を、機械で塞ぐ形にしている。
- **撤退条件 2 の経路（初期化済みの `/wizard`）を自分で見つけ**、`isInitialized` を条件にして塞いだ。単体テストも足している。
- **行番号で引かれているファイルを、行をずらさずに直した**（`tagApi.ts` は末尾で再 export、`useTagFormDialog.ts` は import 行の置き換えだけ）。`sed -n` で確かめた記録もある（`E-846`）。
- **面の全数の見張り**（`displayName.surfaces.test.ts`）で、§4.9-4 の破壊確認を機械の赤として示した。
- **D2 の破壊確認で、spec 固有の主張が先に落ちたことに気付いた**。汎用の見張りで赤になる順へ直して取り直しており、「何が検出したか」に誠実である。
- E2E のウィザードは `page.route` で `isInitialized` だけを差し替え、PUT は横取りして中身を記録するだけにした。使い捨てスタックの状態を壊さずに Step 1〜8 を通している。
- 除いた件数（データの要素 ・データの属性）を毎回出力に残し、見張りが空でないことを示している。

## 制約事項

- 本レビューは、コード上で判定できる範囲だけを対象とする。実際の動作確認 ・パフォーマンス ・実機テストは別途必要である。
- レビュー担当が実行したもの（読み取りのみ）:
  - `check-*.sh` 26 本（結果は上の表 #14）。
  - `pnpm exec vitest run`（Header ・WizardPage ・label-keys ・preset ・tag ・api-error-message ・schema.behavior ・wizard ・locales ・RecipeText の 37 ファイル。EXIT=0 ・436 passed）。
  - `displayName.surfaces.test.ts` の詳細出力。
  - ロケールの JSON の比較。
  - Go ・E2E 全数は回していない（完了報告 §5.1 の出力に拠った）。
- 不明: 設計伝達レポート（`docs/handover/design-reports/` の M51-02c 分）はまだ作られていないため、§7.4 が求める §1 ・§4（`M51-03` への申し送り）の中身は判断できない。開発者の手動確認（§7.1-3）も未実施である（完了報告 §7。開発者の手番）。

---

## 取り込み結果（自動トリアージ）

製造（`/ipf` Phase C）が 2026-11-03 に記録。取り込みのコミット＝`c16f1b7` ・`2cd3321`。**「高」の不採用は 0 件**（高-5 は設計書を製造が直せないため、設計伝達レポートで設計卓へ渡す形で採用）。再レビューの往復＝0 回（上限 2）。

| ID | 採否 | 理由 ・やったこと |
|---|---|---|
| 高-1 | 採用 | `label-keys.test.ts` のコメントとテスト名・`export-model.test.ts` のコメントを、今の事実（`jaLabel` を明示で渡す）へ直した |
| 高-2 | 採用 | `setup-result.ts` ・`ComboListFilters.tsx`（2 か所）・`VerifiedConditionsField.tsx` ・`utils.ts` の見出しを `*_LABEL_KEYS` へ。参考の 2 件（`RecipeBuilder.test.tsx` ・`SetupInputRow.test.tsx`）にも撤去の注記を添えた。あわせて同型の `DuplicateRealtimeWarning.tsx:28` ・`PresetAliasEditor.tsx:34`（「既定は日本語」）・`TagSelector.tsx:38`（「タグ名は訳さない」→ システムタグの例外）も直した |
| 高-3 | 採用 | `displayName.ts` が名指すファイル名を `.test.ts` へ |
| 高-4 | 採用 | `lib/language.ts` の 2 か所と `web/CLAUDE.md` §1 #14 を「書き手は 3 面」へ（キー ・値の形 ・用途は不変。CHANGE の反映は設計伝達レポートで設計卓へ）。完了報告の「■ 併せて更新が要るもの」も直す |
| 高-5 | 採用（設計卓へ渡す） | 製造は設計書を直さない（`AGENTS.md` §8）。設計伝達レポート §1 に失効した 4 行（DES-004:224 ・DES-003:1026 ・DES-005:623 ・:644）を列挙する |
| 中-1 | 採用（開発者の追認を求める） | `tagDisplayName` は残す（英語の画面に日本語のシステムタグ名が残る取りこぼしを E2E が検出したため）。指示書の範囲外の追加なので、設計伝達レポート §2 に「契約・設計に反する独自判断」として挙げ、完了の報告で開発者の追認を求める。追認されなければ外す |
| 中-2 | 採用 | `trash.common.unknownError` ・`punish.verdict.*` を ja ・en から削除（参照 0 を `grep` で確かめた）。⇒ 完了報告の「既存キーの削除 0」を「3 キー削除」へ直す |
| 中-3 | 採用 | 名前の状態は DB の名前で持ち、組み込み（読み取り専用）だけ表示を `presetDisplayName` で訳す。回帰テスト 2 本（`PresetEditPage.test.tsx`）。見張りに `preset-name-raw:` の印を足した（表示でない 2 行） |
| 低-1 | 採用 | config を読む前は `isInitialized` を true 側へ倒す（言語で既定を書き換えない側）。効いていないモックを外した |
| 低-2 | 一部採用 | 重複した絞り込みは外した。拾い方を変数名に依らない形へ広げるのは繰越（誤検知の調整が要る。設計伝達レポート §4） |
| 低-3 | 採用 | Phase D-0 で §1.1 ・§1.1.1 を報告の確定の直前の HEAD で取り直す |
| 低-4 | 採用 | ログの接頭辞 ・`oki.ts` の空行 |
| 低-5 | 不採用（繰越） | 着手前から同じで退行ではない。日本語の訳文を持たせるかは文面の判断が要る（設計伝達レポート §4） |
| 低-6 | 採用 | 失効の範囲を「上の段落の 5 行と下の旧記述」と明示した |
