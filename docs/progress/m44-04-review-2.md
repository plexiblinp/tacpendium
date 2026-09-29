# M44-04 再レビュー報告書（追補）

| 項目 | 内容 |
|------|------|
| 対象 | `M44-04` の追補（開発者が実機で確認したうえで出した修正依頼 3 点＝技ボタンを案 A に ／ ステップ一覧に表記を併記 ／ 上部のレシピ行を表記だけに）。範囲はコンボ登録・編集とセットプレイ編集の両方 |
| 差分 | `git diff 7e95310..HEAD`（実装 `daedbcb` ／ import 順 `5b8a90a` ／ E2E `5ce64a6` ／ 注記とスクリーンショット `a4d21bd` ／ 完了報告 §10 `be9e0db` ／ ★レビュー中に着地した設計伝達レポート改訂① `775a5a8` も含めた） |
| 前提 | 1 巡目 `docs/progress/m44-04-review.md`（取り込み済み）／ 完了報告 §10 ／ 指示書 ／ チェックリスト ／ `CHANGE-241` ／ `roles-and-routing.md` |
| レビュー日 | 2026-09-23 |
| 担当 | 品質レビュー担当（コードは変更していない） |

## 総評

最重要の 2 点は満たしている。

1 点目は、押したときに入る技が変わらないこと。各パネルの `onClick` の引数と testid は、着手前と同じく `m.id` ／ `m.code` から決まる。追補で変わったのは、`label` ／ `subLabel` ／ `aria` に何を渡すかだけである。部品テストの最重要ゲートでは、6 タブ × 公式・numeric の moveId 列が一致している。

2 点目は、既定が `official_ja_move` の利用者の見た目が変わらないこと。`git diff 67fcf0c..HEAD` を着手前と突き合わせて確かめた。`ControllerButton` は着手前の形に戻っており、差は `subLabel` に付けた `[overflow-wrap:anywhere]` だけである。技ボタン・系統ボタン・選択中の名前（`title` を含む）・ステップ一覧・上部のレシピ行は、`alias == null` のときどれも着手前と同じ文字列になる。`formatRecipeLine` の第 3 引数を省いたときの結果も、旧式 `nameJa ?? code ?? moveCode ?? #id` と一致する。

セットプレイ面（`SetupEditorPage` → `SetupRecipeEditor`）にも効いている。ステップ一覧は `StepPresetAlias` を共有し、技ボタンは `VirtualController` を共有しているためである。`SetupInputRow` の fetch 0 回の床（`SetupInputRow.test.tsx:262`）も壊していない。

指摘は 2 系統ある。

- **撤回済みの見せ方の記述が、2 か所に残っている（高）。** 1 つは `resolveFamilyLabel` の godoc で、「系統ボタンのラベル」「いまのラベルのまま」という案 C の語彙のままである。もう 1 つは `progress-log.md` の M44-04 の索引行で、案 C・ツールチップ・「ラベルが表記になる」を現在形で述べたまま、追補の行が無い。
- **セットプレイ行のレシピ行への配線がどのテストにも守られていない（中）。** `ComboEditor` → `SetupRegistrationSection` → `SetupInputRow` の経路である。破壊確認の 66 本にも入っていない。

## 設計準拠性レビュー結果（◎/○/△/×）

### 依頼 3 点との対応 — ○

| 依頼 | 評価 | 所見 |
|---|---|---|
| 1. 技ボタンを「技名＋下に小さく表記」（案 A） | ◎ | `DirectSpecPanel.tsx:115-120` ／ `SpecialMovePanel.tsx:206-208` が `label=official`・`subLabel=alias` を渡す。見た目は通常技タブの「LP ／ 弱P」と同じ `subLabel`（`ControllerButton.tsx`・`text-[0.65rem]`）。★1 巡目の `title` と `line-clamp-2` は撤去済み（`ControllerButton` の Props から `title` ／ `clampLabel` が消えている） |
| 2. ステップ一覧で公式名の横に表記 | ◎ | `StepRow.tsx:44-48` と `SetupRecipeEditor.tsx:332-336` が同じ `StepPresetAlias`（`StepRow.tsx:103-121`）を使う。技でないステップ・表記が無い技では何も出さない |
| 3. 上部のレシピ行を表記だけで | ◎ | `formatRecipeLine(steps, moves, aliasLookup)`（`utils.ts:146-158`）→ `recipeWord`（`moveLabel.ts:107-109`）。コンボ側 `RecipeBuilder.tsx:193-194` ／ 登録画面のセットプレイ行 `SetupInputRow.tsx:62`。★`SetupEditorPage` には上部のレシピ行が無いことを確かめた（`grep` で 0 件）。⇒ セットプレイ編集の画面では、ステップ一覧と技ボタンの 2 面になる。完了報告 §10.2 の表と一致する |
| 範囲＝両方の画面 | ○ | コード上は両面に効いている。★ただしセットプレイ行のレシピ行の配線はテストで守られていない（中-1） |

### 既存挙動の温存（非破壊性） — ◎

| 項目 | 評価 | 所見 |
|---|---|---|
| 押したときに入る技 | ◎ | 部品テストの最重要ゲート（`VirtualController.presetLabels.test.tsx`・6 タブ × 2 プリセットで `[40, 160, 31, 50, 172, 180]` が一致）。E2E はステップ一覧の技名で確かめている（`m44-04-vc-preset-labels.spec.ts:173-204`） |
| 既定が公式表記のときの見た目 | ◎ | 着手前（`67fcf0c`）と突き合わせて、上の総評のとおり同一と確かめた。部品テストと E2E（spec `:120-128`）も `span` が 1 個であることを確かめている |
| 縦幅 | ○（仕様変更） | チェックリスト §9 は「縦幅が増えた」を重大としている。一方、開発者は依頼の逐語で「縦幅が増えてもいいです」と撤回しており、それが完了報告 §10.1 に残っている。⇒ 重大としない。★ただし上限は無くなった（低-3） |
| `SetupInputRow` の fetch 0 回の床 | ◎ | 行の中でフックを呼ばず、`ComboEditor` で 1 回引いて prop で渡している。`SetupInputRow.test.tsx` 13 本は緑（レビュー側で再実行） |
| バックエンド・スキーマ・依存 | ◎ | 追補の差分は `web/` と `docs/` だけ |
| 新規ファイルの deletions（`E-225`） | ◎ | 追補の新規ファイルはスクリーンショット 12 枚だけで、すべて `create mode`（deletions なし） |

### `ComboEditor.tsx` の変更の最小性 — ○

- 変更は +6 行（import 1 ／ 注記 3 ／ フック呼び出し 1 ／ prop 1）で、完了報告と設計伝達レポート §1-7 の記述と一致する。タブの枠（`M44-03` の射程）には触れていない。
- 置き場の妥当性も確かめた。`SetupRegistrationSection.test.tsx` にも `SetupInputRow.test.tsx` にも `QueryClientProvider` が無い。⇒ どちらの中でフックを呼んでも、既存テストが落ちる。★`ComboEditor` で引くのは、既存の床を変えずに済む最小の案である。問い合わせは `RecipeBuilder` ／ `VirtualController` と同じ queryKey で重複排除されるため、通信は増えない。
- 注記に書かれた理由は、「行が保存経路を叩かない（fetch 0 回）ことを床が固定している」である。実際の制約は「床のテストが `fetch` を全面監視しており、`QueryClientProvider` も無い」ことで、趣旨は合っている。★製品では、行の中の `SetupRecipeEditor` がすでに同じフックを呼んでいる。⇒ 「行（の木）は fetch しない」わけではない。この点は低-5。

### `useMoveAliasLookup` の `Array.isArray` 防御 — △

- **害は無い。** プリセット一覧が配列でなければ `active=false` で `null` になり、表記は出ない。実 API は配列を返す（`presetApi.list`）。
- **一方、動機はテストのモックの不正確さである**（`ComboEditor.preSaveDuplicate.test.tsx:229-235` は、全 URL に同じ body を返す）。製品コードに入れたのは、テスト側の都合への対処である。3 か所のうち `primary.data` ／ `fallback.data` の 2 か所（`useMoveAliasLookup.ts:51,57`）は、その失敗の再現にも要らない。一覧が配列でなければ、その手前で `active=false` になるためである。低-1 に置く。

### テストの妥当性 — ○

| 面 | コンボ登録・編集 | セットプレイ編集（`SetupEditorPage`） | 登録画面のセットプレイ行 |
|---|---|---|---|
| 技ボタン | 部品 8 ／ E2E | ★部品なし（`SetupRecipeEditor.test.tsx` は VC をモックしている）・E2E なし。共有部品のため実害は小さい | 同左 |
| ステップ一覧 | `RecipeBuilder.test.tsx` +2 ／ E2E | `SetupRecipeEditor.test.tsx` +2 ／ E2E（spec `:206-219`） | （行は `SetupRecipeEditor` を内包する） |
| 上部のレシピ行 | `RecipeBuilder.test.tsx` +2 ／ `utils.test.ts` +1 ／ E2E | （面が無い） | `SetupInputRow.test.tsx` +1。**★lookup を直接渡しており、`ComboEditor` → `SetupRegistrationSection` → `SetupInputRow` の配線は未検証（中-1）** |

- 破壊確認（完了報告 §10.4）の `66` は、`SetupRecipeEditor` 17 ＋ `presetLabels` 8 ＋ `RecipeBuilder` 41 の和である。レビュー側で各ファイルの件数を数えて確かめた。★`SetupInputRow.test.tsx` はこの 66 本に入っていない。⇒ セットプレイ行の配線は、破壊確認でも見られていない（中-1 の根拠）。
- 件数の照合（`E-220`）：`moveLabel.test.ts` 17 ／ `presetLabels` 8 ／ E2E 8 本（5 ＋ 幅 2 ＋ セットプレイ面 1）は、すべて実数と一致した。

### 常設検査 — ○

| 検査 | 結果 |
|---|---|
| `check-artifact-integrity` ／ `check-import-order` ／ `check-enum-sync` ／ `check-browser-storage-keys` ／ `check-progress-log-index` | いずれも違反なし |
| `tsc --noEmit` | EXIT=0 |
| `check-md-emphasis.sh`（`D-761`・ファイル引数） | **完了報告 `:481` と設計伝達レポート `:150` で 1 行ずつ検出**（低-2） |

## 設計準拠性以外の指摘事項

1. **撤回済み・失効した記述の残り**（高-1 ／ 高-2）。grep の対象語は `clampLabel` ／ `line-clamp` ／ `ツールチップ` ／ `fromPreset` ／ `置き換` ／ `2 行` ／ `縦幅` ／ `aliasAria` ／ `ラベル`。`web/src` と `web/e2e` の全数を当たった。結果は次のとおり。
   - コード側で旧語彙のまま残っているのは `moveLabel.ts:64-75`（`resolveFamilyLabel` の godoc）だけ。
   - i18n（`controller.presetLabelAria`）・テスト名・E2E の注記は、すべて案 A へ更新されていた。
   - `moveLabel.test.ts:122`「いまのラベルと同一」は、`alias: null`（技名だけ）の意味として今も正しいため、指摘から外した。
   - ドキュメント側では、`progress-log.md` の索引行が旧いまま残っている。
2. **ラッシュ版のボタンの 2 段目と、入る技の表記が食い違う**（低-4）。seed の numeric では、`collarbone_breaker`＝`6MP`、`rush_collarbone_breaker`＝`DR > 6MP` である（`internal/seedgen/testdata/000072_m20_seed_aliases_numeric.up.sql:1107,1136`）。トグル ON のボタンは 2 段目に元技の `6MP` を出す（`DirectSpecPanel.tsx:115-120`）。一方、押すと入る `rush_…` は、ステップ一覧と上部のレシピ行で `DR > 6MP` と出る。設計伝達レポート §3 に「2 段目は元技の表記にした」とあり、意図した判断ではある。ただし、押す前と押した後で見える表記が変わる。
3. **セキュリティ**：該当なし。表記はテキストノードとして描画しており、ブラウザストレージにも触れていない。

## 推奨修正（優先度別）

- 高（M44完了前に修正必須）:
  - **高-1**：`web/src/features/combo/moveLabel.ts:64-75`。`resolveFamilyLabel` の godoc が案 C の語彙のまま残っている。
    - 「必殺技タブの系統ボタンの**ラベル**」「1 つでも表記が無ければ、**いまのラベル(系統の公式名)のまま**」「揃わなければ**いまのラベルのまま**」の 3 か所。
    - 返り値は `{ official, alias }` に変わった。案 A では、この関数が決めるのは系統ボタンの 2 段目に添える表記（`alias`）であり、ボタンのラベル（1 段目）は常に `official` である。
    - 同じ追補で、テスト名（`moveLabel.test.ts`「揃わなければ表記を添えない」等）と `inputResolution.ts` の `SpecialFamily.nameJa` の注記は案 A へ直されている。この godoc だけが取り残された。
    - ⇒ 「系統ボタンの 2 段目に添える表記を導く」「揃わなければ `alias: null`（表記を添えない。1 段目の公式名だけ）」の趣旨へ直すこと。
    - ★1 巡目の高-1（`nameJa` の godoc）と同じ型の残骸である。後任が「系統ボタンのラベル＝本関数の結果」と読み、置き換え型の前提で次のサブを書く危険がある。
  - **高-2**：`docs/progress/progress-log.md:1352-1364`（M44-04 の索引行）が案 C の as-built を現在形で述べたまま残っており、追補の行が無い。
    - 旧いまま残っているのは次の 3 点。「開発者が **案 C ＋ 見せ方 (a) 2 行で打ち切り＋公式名のツールチップ**を選んだ」「技ボタンの**ラベルが**…表記に**なる**」「系統ボタンは…揃えば**置換する**」。
    - 追補の結果（案 A への切り替え・ステップ一覧・上部のレシピ行・縦幅の撤回・Vitest 3006）が 1 行も無い。
    - `check-progress-log-index.sh` は「完了報告に対応する行が在るか」しか見ないため、緑のまま通る。
    - ⇒ 既存行は書き換えず、「★追補（2026-09-23）：案 A へ切り替え（`CHANGE-241` §2-c 発動）。…報告＝完了報告 §10 ／ 本レビュー」の行を足すこと。`AGENTS.md` §8 のサブ完了時の追記にあたる。§10.6 の E2E 全数と同じ手番でよい。
- 中（M45着手と並行可）:
  - **中-1**：登録画面のセットプレイ行のレシピ行への配線が、どのテストにも守られていない。
    - 経路は `ComboEditor.tsx:1116` → `SetupRegistrationSection.tsx:82` → `SetupInputRow.tsx:62`。
    - `SetupInputRow.test.tsx` の追加テストは `aliasLookup` を直接渡しているため、`ComboEditor.tsx:1116` ／ `SetupRegistrationSection.tsx:82` の `aliasLookup={aliasLookup}` を消しても、何も落ちない。
    - 破壊確認（§10.4 の 66 本）にも入っていない。E2E のセットプレイ面（spec `:206-219`）は `SetupEditorPage` のステップ一覧だけを見ている。
    - 依頼 3 の範囲（両方の画面）のうち、この面だけが無防備である。
    - ⇒ 最小の対応は 2 つ。1 つは既存の `m44-04` spec に 1 本足すこと（numeric で新規登録 → セットプレイ行を追加 → 技を入れる → `setup-input-recipe-summary-0` が表記で出る）。もう 1 つは `SetupRegistrationSection.test.tsx` に「受けた `aliasLookup` を行へ渡す」を 1 本足すこと。
- 低（将来対応）:
  - **低-1**：`web/src/features/combo/hooks/useMoveAliasLookup.ts:28-31,51,57`。テストの fetch モックの不正確さを、製品コードの防御で吸収している。`primary.data` ／ `fallback.data` の 2 か所は、再現した失敗にも要らない。本筋はテスト側（`ComboEditor.preSaveDuplicate.test.tsx:229-235` の stub）を URL で分けることである。残すなら、注記に「製品上は起きない。テストのモックの形への防御」と明記するとよい。
  - **低-2**：`docs/progress/M44-04-completion-report.md:481` と `docs/handover/design-reports/20260923-m44-04-design-exceptions.md:150`。`…（表記だけ）**に出る` は、閉じ側の `**` が全角括弧の直後で、しかも直後に文字が続く。CommonMark では閉じと認識されず、`**` がそのまま描画される（`check-md-emphasis.sh` が検出）。
  - **低-3**：案 C の `line-clamp-2` を外したため、技ボタンの 2 段目の高さに上限が無くなった。カスタムプリセットの表記は利用者が自由に長くできるため、長い表記ほどボタンが縦に伸びる。開発者は「縦幅が増えてもいい」と許しており、パネルには `max-h` とスクロールがある（`DirectSpecPanel.tsx:91-92`）ので、画面は壊れない。⇒ 修正は求めない。ただし、`CHANGE-241` の版上げで §2-b を撤回するなら、「上限なし」と明記しておくのがよい。
  - **低-4**：ラッシュ版のボタンの 2 段目（元技の `6MP`）と、押して入る技の表記（`DR > 6MP`）が食い違う（上の「設計準拠性以外」2）。ラッシュ版の技自身の表記を `resolveRushByCode` の結果から引く案もある。いまの形を採るなら、完了報告 §10.2 にもその判断を 1 行書いておくとよい（現在は設計伝達レポート §3 にだけある）。
  - **低-5**：`ComboEditor.tsx:217-219` ／ `SetupInputRow.tsx:23-24` の注記は「行は保存経路を叩かない(fetch 0 回)」を、行の中で引かない理由にしている。製品では、行の中の `SetupRecipeEditor` がすでに同じフックを呼んでいる。直接の制約は「床のテストが `fetch` を全面監視しており、`QueryClientProvider` も無い」ことである。趣旨は合っているが、理由を正確に書くとよい。あわせて、完了報告 §10.3 と設計伝達レポート §1-7 の `SetupInputRow.test.tsx:243` を直すこと。追補で 19 行足したため、現在の床の行は `:262` である。
  - **低-6**：`StepPresetAlias` がコンポーネントファイル `StepRow.tsx` から export され、`features/setup` から import されている（`SetupRecipeEditor.tsx:22`）。既存にも同じ向きの import（`ModifiersSummary` 等）があり、規約違反ではない。ただ、2 つの一覧が共有する部品なので、独立したファイルに置くほうが見つけやすい。
  - **低-7**：`MoveLabel` ／ `resolveMoveLabel` ／ `labelOf` の名前は、案 C の「ラベルを決める」の名残である。中身は `{ official, alias }` になった。直すのは任意だが、高-1 の godoc を直すときに型の JSDoc へ「ラベル＝1 段目は常に `official`」と 1 行書くと、誤読を防げる。

## 良かった点

- **`ControllerButton` を着手前の形へ戻し、差を `overflow-wrap:anywhere` の 1 点に絞った。** 公式表記の利用者に対する非破壊性を、着手前との diff だけで確かめられる形にしてある。
- **表記の解決（`resolveMoveLabel` ／ `resolveFamilyLabel`）を 1 本に保ち、3 面（技ボタン・ステップ一覧・レシピ行）はその結果の出し方だけを変えた。** 技ボタンとステップ一覧で表記が食い違う余地が、構造的に無い（ラッシュ版の例外を除く＝低-4）。
- **`formatRecipeLine` の第 3 引数を省略可能にし、既存の呼び出しと既存テスト 7 件を不変に保った。**
- **i18n・テスト名・E2E の注記の旧語彙を、ほぼ全数で直してある。** grep で当たった残りは `resolveFamilyLabel` の godoc の 1 か所だけだった。1 巡目の高-1 の教訓が効いている。
- **破壊確認で 3 面のテストがそろって赤になることを示し、緑に残ったものの理由も書いている。**
- **`ComboEditor` の変更を最小に抑え、`M44-03` と衝突しうることを設計伝達レポートに自分から書いている。**
- **セットプレイ面の E2E を 1 本足し、`SetupEditorPage` で実際に表記が出ることを確かめている。**

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- E2E（`make e2e` ／ `make e2e-only` ／ playwright）は、並行して全数が走行中のため指示に従って実行していない。E2E の結果は完了報告の記載（`8 passed`）に依拠している。完了報告 §10.6（E2E 全数）は未記入のプレースホルダであり、指摘の対象外とした。
- Vitest は関連 14 ファイル（`280 passed`）と `tsc --noEmit` だけを再実行した。全数（`3006`）は再実行していない。
- スクリーンショット（`addendum-*.png` 12 枚）の画像内容は目視確認していない。
- `CHANGE-241` が v1.0.0 のまま（§2-a「置き換える」・§2-b「縦幅は増やさない」）であることは、指摘していない。受理の手番で設計卓が版を上げる事項（チェックリスト N-0）であり、完了報告 §10.7 と設計伝達レポートが版上げを要請済みである。
- レビュー中に `775a5a8`（設計伝達レポート改訂①）が着地したため、対象に含めた。

---

## 取り込み結果（自動トリアージ）

**2026-09-23・製造（`/implement_plan_full` Phase C）。取り込みコミット `c9d2a56`（コード・テスト）＋ 文書の是正。** **再レビューの往復はこれで 2 回（上限）に達した。⇒ 3 巡目は行わない**（停止規律）。

| ID | 採否 | 理由・対応 |
|---|---|---|
| **高-1** | **採用** | `resolveFamilyLabel` の godoc を `{official, alias}` の語彙へ直した（「系統ボタンに添える表記」「`alias: null`」）。**あわせて `MoveLabel` の JSDoc に「Label は案 C の名残。1 段目は常に `official`」と書いた（低-7 の一部）** |
| **高-2** | **採用** | `progress-log.md` に**追補の索引行を追記した**（既存の M44-04 行は歴史記録として書き換えない）。追補行の冒頭で「初版の行の案 C は失効」と明記した |
| **中-1** | **採用** | 配線の 3 段のうち 2 段にテストを足した。(1) `ComboEditor.test.tsx`：既定が numeric なら、表記を引く関数がセットプレイ登録欄へ渡る（公式表記なら渡らない）。(2) `SetupRegistrationSection.test.tsx`：受けた lookup が行のレシピ行に効く。3 段目（`SetupInputRow`）は既存の +1 本 |
| 低-1 | 一部採用 | 防御は残した（害が無く、ほかの同型のモックにも効く）。注記に「製品上は起きない。**テストのモックの形への防御**」と明記した。テスト側の stub を URL で分ける是正は、本サブの射程外として見送った（既存 15 本の前提を動かすため） |
| 低-2 | 採用 | 閉じない強調 2 行を直した（`**…**（…）` の形へ）。`check-md-emphasis.sh` は 0 行 |
| 低-3 | 不採用 | 開発者が「縦幅が増えてもいい」と許した。パネルには `max-h` とスクロールがあり、画面は壊れない。**「上限なし」は設計伝達レポート §6 の版上げ項目に書く** |
| 低-4 | 一部採用 | 形は変えない。ラッシュ版の技そのものは seed に表記が無いため、「どの技のラッシュ版か」の目印として元技の表記を出す。**その判断を完了報告 §10.2 に 1 行書いた**（推測と明記） |
| 低-5 | 採用 | `ComboEditor.tsx` ／ `SetupInputRow.tsx` の注記を「床が fetch を全面監視し、しかも QueryClientProvider を持たない」へ直した。報告 2 本の行番号を `:243` → `:262` へ直した |
| 低-6 | 採用 | `StepPresetAlias` を独立ファイル `web/src/features/combo/components/StepPresetAlias.tsx` へ移した（作る前に同名が無いことを確かめた） |
| 低-7 | 一部採用 | 名前（`MoveLabel` ／ `resolveMoveLabel` ／ `labelOf`）は変えない（参照が多く、改名の差分が本旨を埋もれさせる）。型の JSDoc に名残であることを書いた（高-1 と同時） |

- **「高」の不採用は 0 件。**
- 取り込み後の検証：`tsc` EXIT=0 ／ Vitest 全数 `236 files ／ 3009 tests passed`（+3 は中-1 のテスト） ／ `check-import-order.sh` 違反なし ／ `make e2e-only P=m44-04` `8 passed`。
