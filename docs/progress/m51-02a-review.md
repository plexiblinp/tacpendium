# M51-02a レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象 | `claude/loving-dirac-wx8x2s`（HEAD `dc41b92`）・着手基点 `0b52aba` |
| 指示書 | `docs/instructions/M51-02a-hardcode-editors-and-shared-parts.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M51-02a-review-checklist.md` v1.0.0 |
| 完了報告 | `docs/progress/M51-02a-completion-report.md`（§9・§10 は未記入＝Phase C・D の手番） |
| レビュー日 | 2026-10-31 |

## 総評

最重要ゲートの 4 点（ja の文言の不変・照合用の日本語の不変・本サブのファイルに印なしの直書きが残らない・英語の画面の E2E）はどれも満たしている。私の突き合わせでも、ja の文言のずれと照合用の値の変更は見つからなかった。`ja.json` の既存キーの値の変更は 0 件、追加 500 キーは en と集合が一致し、補間の変数とタグも全キーで ja ⇄ en が揃っている。印 `i18n-allow` の 28 行は、すべて照合用（serverText 17 ・タグ名 3 ・入力の解決 3 ・中黒 1）と開発用（console 3 ・throw 1）であり、画面に出る文言を逃がした行は無かった。

「高」は 1 件で、失効したコメントである。エディタが i18n を通るようになったのに、`constants/oki.ts` は「エディタは i18n を通らない」という前提のまま残っている。「中」は 5 件で、次のとおり。

- `Trans` に利用者の入力（プリセット名）を渡したため、名前の中の `<strong>` などがタグとして解釈される（実測で確かめた）
- E2E の除外が文字列の部分一致であり、UI の語と同じ文字列のデータ（システムタグ「使用中」など）も消してしまう
- `ja-label.ts` への依存（型 `Translate`）が 17 本増えたのに、申し送りに入っていない
- キーボードの保存値の形を推測で変えた
- 進捗ログの索引が未追記

## 設計準拠性レビュー結果

| # | 観点 | 評価 | 所見 |
|---|---|---|---|
| 1 | §3.3-1 件数を今の HEAD で取り直したか | ◎ | 994 行・印 7・398 本を `0b52aba` で測り直している（報告 §3 #1）。 |
| 2 | §4.1 の振り分けの表・迷った部品を本サブへ | ○ | 表あり（報告 §2.1）。迷った `move-warning.ts` ・`CollapsibleFieldset` は本サブに入れている。△ 2 画面以上から届く部品について、届く画面の一覧は「エディタ 2 画面で共有」「11〜15 画面」という区分の粒度で書かれており、部品ごとの一覧ではない（チェックリスト §1-2。軽微）。 |
| 3 | 本サブのファイルに印なしの直書きが残らない（§7.1-2） | ◎ | `check-ui-japanese-literals.sh` を自分で回した（`EXIT=0`、`現在 470 行 / ベースライン 470 行(印 i18n-allow で除いた行: 28)`）。`--list` の非印の行をファイルごとに数えると、すべて `02b`（intake ・punish ・combo-io ・ComboImportPage ・IntakeHelperPage）と `02c`（Header ・schema.ts ・一覧／詳細系の 1 行ずつ）のファイルだった。 |
| 4 | (b) 画面に出る日本語に印を付けて逃げていないか | ◎ | `git grep i18n-allow` で印の行を 28 行すべて見た。`modifier-flag.ts` の 17 行は `serverText` である。本番での読み手は `recipeDisplay.ts:143`（`KNOWN_FLAG_LABELS`）だけで、表示側（`ModifiersSummary` ・`ModifiersEditor` ・`RecipeBuilder` ・`ModifierOdVariantFields` ・`labels.ts`）はどれも `t(labelKey)` で引いている。`mycombo.ts` の 3 行は照合専用で、表示は `MYCOMBO_STATUS_LABEL_KEYS` へ分けてある。`text-filter.ts:49` は分割用の正規表現。開発用の 4 行は `console.warn` 3 行と Provider の外での `throw` 1 行。 |
| 5 | 値を埋め込む文の補間・断片の連結の解消 | ◎ | `LIMIT_REACHED_HINT` の `+` 連結、`defaultCopyName` のテンプレート、`customStates` の区切り「：」、`KnockdownAdvantageChangeModal` の件数などが、どれも 1 キーの補間になっている。 |
| 6 | aria-label ・title ・placeholder ・confirm ・トースト | ○ | 抜き取りで見た範囲（`ComboDraftToggleField` の aria-label、`PresetListTable` の title、起き攻めの aria-label）は移っている。全数は見ていない。 |
| 7 | 複数形キー（`_one` ・`_other`）を使っていない | ◎ | 追加 500 キーに 0 件。件数は `{{n}}` ＋「combo(s)」の書き方で済ませている。 |
| 8 | (a) ja の文言が着手前と 1 字も違わない | ◎ | 方法は下の「(a) の突き合わせ」に書いた。対象は 50 ファイル・570 断片で、ja.json の値に無いものは 4 件あったが、どれも文言ではない（コメント 3 ・正規表現 1）。JSX の改行が空白 1 つに詰まる箇所は 8 キーすべてを `git show 0b52aba:` と目で照合して一致した（例: `preset.copyDialog.body` の「作ります。 エイリアス」、`comboEditor.knockdownCarry.description` の「セットプレイ {{n}} 件」）。 |
| 9 | (c) 照合用の値を変えていない | ◎ | `MYCOMBO_STATUS_TAG_NAMES` 3 値・`serverText` 17 値・`inputResolution.ts` の 3 行は値が不変。`modifier-flag-labels.sync.test.ts` は Go の flagText と `serverText` を比べるように直してある。報告 §4.3 に破壊確認がある。 |
| 10 | (d) データの名前を訳していない | ○ | 技の表記・プリセット名・タグ名はどれも素通しで、キャラ名だけを言語に合わせている（`D-1208` #8 どおり）。△ ただし `Trans` に渡したプリセット名がマークアップとして解釈される（中-1）。「訳す」ではないが、データの名前の見え方が変わる。 |
| 11 | キャラ名（§4.4） | ◎ | 名前を選ぶのは `characterDisplayName` の 1 つだけ。`useCharacterName` がこれを通る。`name_en` が空なら `name_ja` を出す。テストは `useCharacters.test.ts` にある。 |
| 12 | (e) `api-error-message.ts` の取り出しと ja の空文字 | ○ | 下の「(e) の確認」に書いた。正規表現をサーバの `fmt.Sprintf` の書式と突き合わせ、15 コードすべてで成り立つことを確かめた。ja の `""` は i18next 23.16.8 の既定 `returnEmptyString: true` を前提にしている（低-2）。 |
| 13 | 複数文面の API コード 12 件（en は汎用・ja はサーバの文面） | ◎ | ja の 12 キーは `""`、en は日本語を含まない訳文。`api-error-message.test.tsx` が両方の言語を見ている。 |
| 14 | §4.6 の E2E | ○ | 画面ごとに 1 本以上あり、エディタの全タブ・キーボード・較正のダイアログを開いている。破壊確認では赤になった（報告 §4.2）。△ 除外のやり方に穴がある（中-2）。セットプレイは `/combos/:id/setups/new` だけで、`/setups/:id`（編集）を開いていない（同じ部品なので低）。 |
| 15 | 床（§4.7） | ◎ | `BASELINE` 994 → 470、`ALLOW_BASELINE` 7 → 28。理由はスクリプトの注記と報告 §2.4 にある（＋21 はすべて照合用）。下げたのは最後のコード変更のコミット `1cf82a1`。 |
| 16 | §9.4-2 の参照キーの検査 | ○ | `referenced-keys.test.ts` を足している。陽性対照（拾えていることを見るテスト）と陰性の破壊確認（報告 §4.4）がある。動的なキーは件数を出すだけ。△ `t(\`…${}\`)` 以外の動的な組み立て（`flag()` の `` `modifier.flag.${value}` `` ・`` `errors.valDetail.${code}.${variant}` `` など）は数えておらず、在るかどうかの検査も無い（低-3）。 |
| 17 | 段 (ii)（§2.4） | ○ | Go（`make test-go-debug`）・Vitest（`make test-web`）・E2E（`make e2e`）・常設の検査のどれにも `EXIT=` がある。Vitest は自分でも回した（`EXIT=0`、`Test Files 278 passed (278)`、`Tests 3700 passed (3700)`）。△ 報告の出力はコメントで要約した形で、逐語ではない（低-4）。 |
| 18 | 開発者の手動確認（§7.1-4） | △ | 「未実施（開発者の手番）」と書いてある。達成できない条件ではないが、受理の前に要る。 |
| 19 | `web/CLAUDE.md` #14 | ◎ | 差分は #14 の行と #14 の脚注だけで、ほかの行は不変。 |
| 20 | `migrations/` ・Go ・`docs/design/` ・`docs/handover/` ・`schema.ts` | ◎ | `git diff --stat 0b52aba -- internal/ cmd/ migrations/ docs/design/ docs/handover/ go.mod web/package.json web/src/features/combo/schema.ts` の出力は空。 |
| 21 | Plan の承認の引用・progress-log | △ | Plan の承認の引用は報告 §0 にある。progress-log は未追記で、`check-progress-log-index.sh` が `EXIT=1`（中-5）。 |
| 22 | `E-225`（新規ファイルの deletions） | ◎ | `--diff-filter=A` の 11 本はすべて deletions 0。削除・改名されたファイルも 0。deletions が additions を上回る 7 本（`field-requirement.ts` ・`label-keys.test.ts` ・`labels.ts` など）は中身を読み、直書き・写しの定数を撤去した分だった。テストが消えたものは無い。 |

### (a) の突き合わせの方法と件数

1. `git diff -U0 0b52aba -- 'web/src/*.ts' 'web/src/*.tsx' ':!**/*.test.*'` の削除行（`-` の行）から、コメントの行を除いた。
2. 引用符で囲まれた文字列、JSX のタグの間のテキスト、`${…}` ・`{…}` で割った断片のうち、日本語を含むものを取り出した。
3. 今の `ja.json` の全値をつないだ文字列の中に、各断片が部分文字列として在るかを見た。

- 対象は 50 ファイル・570 断片で、無かったのは 4 件だけだった。その中身はコメントの断片 3 件（`ComboEditorBasicFields.tsx` のコメント 2 行・`ComboDraftToggleField.tsx` の定数の文字列〔ラベル全体の文字列。head と note を `label` のキーで組み立て直したもので、ja は `{{head}}({{note}})`＝同じ文字列になる〕）と、`text-filter.ts` の正規表現 1 件である。
- 限界: 複数行の文字列が改行で詰まる部分の空白は、この方法では見えない。そこで ja の値に「和文＋半角空白＋和文」を持つ 8 キーを全部取り出し、`git show 0b52aba:<file>` の JSX と目で照合した（8/8 一致）。
- あわせて、`0b52aba` の ja.json と今の ja.json を平らにして比べた。追加 500・削除 0・既存キーの値の変更 0 で、en も同じだった。

### (e) の確認

サーバの文面（`internal/service/validation/combo.go` ・`duplicate.go` ・`internal/service/setup/validate.go`）の書式と、正規表現を並べて確かめた。

| コード | サーバの書式 | 取り出し | 判定 |
|---|---|---|---|
| C04 / C05 / C10 / C13 | `…(現在: %g)` / `%d`（半角の括弧） | `:\s*(-?[\d.]+)\)$` | ○（`%g` が指数の形〔`1e+21`〕になると外れ、汎用の訳文へ落ちる。表示は崩れない） |
| RANGE | `%sは 0〜%d マスの範囲…(現在: %d)` | `\d\D(\d+)\D…` | ○（`%s` は「始動位置」「運び量」で数字を含まない） |
| C08 | `技 id=%d は character_id=%d に存在しません` | `id=(\d+)\D+character_id=(\d+)` | ○ |
| C12 | 2 つの文面 | `originNotFound` → `noOrigin` の順 | ○（狭いほうを先に試す） |
| S03 | `ステップ %d の技 ID(%d) は…` | `(\d+)\D+\((\d+)\)` | ○ |
| C14 / S07 | `…%d 件が…` | 最初の `(\d+)` | ○（件数の前に数字が無い） |
| C02 | `details.existingComboId` | 値をそのまま使う | ○ |
| C11 | `起き攻め(%s / %s)…` | `\(([a-z_]+) / ([a-z_]+)\)` | ○ |

- ja の作り: `lookup` は値が `""` のとき「訳文が無い」として扱い、サーバの `message` へ落とす。i18next の `returnEmptyString` は既定で true（`node_modules/i18next` 23.16.8 の 1833 行）なので、ja は `""` を受け取り、en へは落ちない。テスト（`api-error-message.test.tsx`）は実物の i18n で ja と en の両方を見ている。
- CSV の取込の `VAL-RANGE` など（`csvcore`）は `value %d out of range […]` の英語で、`translateValidationIssue` を通らない（`formatIssue.ts` の経路）。影響は無い。

## 設計準拠性以外の指摘事項

- **`Trans` へ利用者の入力を渡す新しい書き方**（中-1）。`escapeValue: false` のもとでは補間した後の文字列が `Trans` のマークアップとして解析される。着手前の版で、`<Trans>` に `values` を渡している箇所は 0 件だった（本サブで初めて入った書き方）。React の要素として描くだけなので XSS にはならない。
- **`Translate` 型を `@/lib/ja-label` から import する本番ファイルが 17 本増えた**（中-3）。消す予定のモジュールへの依存が型として広がっている。
- 命名・import 順・型検査に問題は無い。`check-import-order.sh` `EXIT=0`、`tsc -p tsconfig.json --noEmit` `EXIT=0`、`pnpm typecheck:e2e` `EXIT=0`、`check-artifact-integrity.sh` `EXIT=0`、`check-browser-storage-keys.sh` `EXIT=0`、`check-code-doc-refs.sh` `EXIT=0`（どれも自分で回した）。
- 新しい依存・スキーマ・API の変更は無い。

## 推奨修正（優先度別）

### 高（M51完了前に修正必須）

- **高-1 失効したコメント: `web/src/constants/oki.ts:40` と `:125-126`**
  - 何が問題か: 2 か所とも「i18n を通らない画面(エディタ / PDF・画像出力)」と書いている。しかし本サブで、エディタ（`ComboEditorBasicFields.tsx:1297,1340,1344,1354`）は `OKI_VERIFIED_LABEL_KEY` ・`OKI_ATTACK_TYPE_LABEL_KEYS` を `t` で引くようになり、`okiTechAndGaugeLabel(spec, t)` を呼ぶようになった。着手前は `OKI_ATTACK_TYPE_LABELS` ・`OKI_VERIFIED_LABEL` ・`okiTechAndGaugeLabel(spec)` を使っていた。その結果、`OKI_ATTACK_TYPE_LABELS` と `OKI_VERIFIED_LABEL` は本番コードの読み手が 0 になった（着手前は 3 本と 2 本。`git grep 0b52aba` で数えた）。`:125-126` の「エディタは呼び出しを変えなくてよい」も、事実と逆になっている。
  - なぜ高か: 本サブは同じ型の記述を `combo-list.ts:240` ・`ja-label.ts:7` ・`labels.ts:251` ・`editorTabs.ts:32` ・`recipeDisplay.ts:50` ・`field-requirement.ts` では直しているのに、`oki.ts` だけを取りこぼした。`02b` ・`02c` が `oki.ts` を読んだとき、エディタを「i18n を通らない面」の側に数え直してしまう。
  - どう直すか:
    - `:40` を「i18n を通らない面〔PDF・画像出力〕向け。★M51-02a でエディタはキーを t で引くようになり、`OKI_ATTACK_TYPE_LABELS` ・`OKI_VERIFIED_LABEL` は本番の読み手が 0（撤去の候補＝後続のサブへの申し送り）」へ直す。
    - `:125-126` の「エディタ / 」を外し、「エディタ（ComboEditorBasicFields）は M51-02a から t を渡す」を足す。
    - 同じ考え方で、`recipeDisplay.ts:60-63` の【M43-11】の段落（「英語の画面では…空の文面と上の直書きは日本語のまま、という混在が残る」）と `:73-74`（「根本解決は 2 部品の直書きも i18n 化することだが…射程外」）も、本サブで成り立たなくなった。`:50` の「以下は…時点の記述」が両方の段落に掛かるのかが読み取れないので、両段落の頭に「（M51-02a で解消）」を付ける。あわせて、読み手が 0 になった `RECIPE_EMPTY_LABEL`（本番 0・テストだけ）と `RECIPE_STEPS_EMPTY_LABEL`（0）の注記も、`STARTER_MEATY_LABEL`（`combo-list.ts:324-326`）と同じ「撤去の候補」の形にする。
    - 設計伝達レポート §4 の「`02b` ・`02c` へ渡すもの」に、読み手が 0 になった写しの定数（上の 4 つと `STARTER_MEATY_LABEL`）を並べる。

### 中（M52着手と並行可）

- **中-1 `Trans` に渡したプリセット名がマークアップとして解釈される: `web/src/features/preset/components/PresetCopyDialog.tsx`（`<Trans i18nKey="preset.copyDialog.body" values={{ name: base?.name }}>`）・`PresetDeleteConfirmDialog.tsx`（`preset.deleteDialog.body` ・`bodyDefault` の 2 か所）**
  - 何が問題か: react-i18next 15.7.4 の `Trans` は、`values` を渡すと補間した後の文字列を HTML として解析する。`escapeValue: false` なので、利用者が付けたプリセット名に含まれるタグも解析される。scratchpad で `renderToStaticMarkup` を使って実測した結果は次のとおり。
    - 名前 `<strong>X</strong>` は、太字の「X」として描かれる（名前の文字列が消える）。
    - 名前 `x</name>y` は、強調の範囲が途中で切れる。
    - 着手前は `{base?.name}` を JSX の子として描いており、名前はそのまま文字として出ていた。削除の確認ダイアログは「どれを消すか」を名前で確かめる場面なので、名前が変わって見えるのは小さくない。§4.3 の「データの名前は日本語のまま（そのまま）出す」の趣旨にも合わない。
  - どう直すか: 名前を `values` に入れず、`components={{ name: <span className="font-medium">{base?.name}</span> }}` のように子として渡す（訳文は `<name></name>` の自己完結の形にする）。または `Trans` に `shouldUnescape` ・`tOptions={{ interpolation: { escapeValue: true } }}` を渡す。どちらにするかは製造の判断でよい。あわせて、タグを含む名前を描く陰性のテストを 1 本足す。

- **中-2 E2E の除外が部分一致の全置換で、UI の語と同じ文字列のデータも消す: `web/e2e/m51-02a-editors-en.spec.ts:46-71`（`dataNames`）・`:80-83`（`strip`）**
  - 何が問題か: `/api/tags` の全部を除外の集合に入れている。この中にはシステムタグ「使用中」「練習中」「頻度低下」がある。これらは `preset.table.inUse`（「使用中」）や `myCombo.status.*` の ja の語と同じ文字列である。さらに `strip` は `split(d).join(" ")` で、テキストの中のどこに現れても消す。そのため次のようになる。
    - `/presets` の「使用中」が日本語に戻っても、E2E は赤にならない。
    - 技の表記やエイリアスに 1〜2 文字の語（「弱」「中」など）があると、UI の文の中の同じ字も消える。
    - 破壊確認（報告 §4.2）で戻した 2 語は、たまたまこの穴に当たらなかった。チェックリスト §4-2 が求める「除外が見張りを空にしていないか」を、語ごとには示せていない。
  - どう直すか（どれか）:
    - (a) システムタグを除外の集合から外す（システムタグはこれらの画面には出ない）。
    - (b) 除外を「要素のテキスト全体が、ある 1 つのデータの名前と一致する」だけに絞り、部分一致は「データの名前を含む要素」に限る。
    - (c) 除外の集合のうち、ja.json の値と一致するものを検出したら失敗にする（陽性対照）。
    - あわせて、除外の集合の最短の長さと件数を `console.log` に出し、報告 §5.3 に貼る。

- **中-3 `ja-label.ts` の利用者の数え方と申し送り: 完了報告 §3 #4 ・§1.3（指示書 §1.3 の「最後の利用者を外した本で消す」）**
  - 何が問題か: 報告は「利用者 8 本 → 残り 4 本（oki ・combo-list ・utils ・recipeDisplay）」としている。実際には、本サブで `import type { Translate } from "@/lib/ja-label"` を 17 本の本番ファイルに足しており、今 `ja-label` を import している本番ファイルは 22 本ある。報告の残り 4 本の数え方は、`DuplicateRealtimeWarning.tsx` ・`moves/types.ts` ・`PresetAliasEditor.tsx`（いずれも既定値として `jaLabel` の値を使う）も落としている。このままでは、`ja-label.ts` を消すサブが型の移し先を決め直すことになり、「最後の利用者」の判定を誤る。
  - どう直すか: `Translate` ・`LabelVars` ・`LabelKeyMap` の型を `ja-label.ts` から独立したモジュール（例 `@/lib/translate-types.ts`）へ移し、`ja-label.ts` はそこから再 export する。または、少なくとも報告 §3 #4 と設計伝達レポート §4 に「値（`jaLabel`）の利用者 N 本（一覧）／型（`Translate`）の利用者 22 本」を分けて書く。

- **中-4 キーボードの保存値（台帳 #9）の形を推測で変えた: `web/src/features/keyboard/excludedKeys.ts`（`keyLabel` ・`displayKeyLabel`）・完了報告 §8-2**
  - 何が問題か: テンキーの保存値が「テンキー4」から `Numpad4` に、`code` が空のキーの保存値が「(不明なキー)」から `""` に変わった。キー名と JSON の構造は不変であり、§9.1 の「台帳に無いキー」にも当たらない。ただし、localStorage に永続化する値の意味が変わる変更を「推測で決めた」として進めている。また、旧版が保存した「(不明なキー)」は `displayKeyLabel` の分岐（`label === ""`）に当たらないので、英語でも日本語のまま出る（残り）。台帳 #9 の「保持するのは `KeyboardEvent.code` と表示ラベルのみ」も、テンキーについては「表示ラベル」ではなく `code` になった。
  - どう直すか: 次の 3 点を設計伝達レポート §1（製造判断）に明記し、台帳 #9 の文言を直すかどうかを設計卓に回す（本サブの例外条項 §2.3 は #14 だけなので、製造は #9 を書き換えない）。
    - 保存値の形の変更
    - 旧値の読み替え（テンキーは長さで判別している）
    - 「(不明なキー)」の旧値が残ること
    - あわせて `displayKeyLabel` に `label === "(不明なキー)"` の読み替えを足すかを決め、どちらにしても決めた内容を報告に書く。

- **中-5 進捗ログの索引が未追記: `docs/progress/progress-log.md`**
  - 何が問題か: `bash scripts/check-progress-log-index.sh` が `EXIT=1` になる（自分で回した）。報告では Phase D の手番としているが、`AGENTS.md` §8 はサブ完了時の追記を必須としている。
  - どう直すか: Phase D で索引行を足し、同じ検査を完了報告を書いた後にもう一度回して、`EXIT=0` を報告 §10 に貼る。

### 低（将来対応）

- **低-1** 完了報告 §1.1 の `126 files changed, 5980 insertions(+)` は、報告そのものを足す前の値である（今は `127 files changed, 6249 insertions(+), 1204 deletions(-)`）。「新規ファイル 10 本」も、報告を入れると 11 本になる。報告を書いた時点の値だと書き添える。
- **低-2** `api-error-message.ts` の「ja の値が `""` ＝サーバの文面」は、i18next の既定 `returnEmptyString: true` に頼っている。`lib/i18n.ts` には明記されていない。誰かが `returnEmptyString: false` にすると、ja は**英語の汎用の訳文**へ落ちる（`fallbackLng` = en）。`init` に `returnEmptyString: true` を明記して理由をコメントに書くか、それを確かめるテストを 1 本足す。
- **低-3** `referenced-keys.test.ts` は `` t(`…${}`) `` だけを動的なキーとして数えている。`flag()` の `` `modifier.flag.${value}` `` ・`` `errors.valDetail.${code}.${variant}` `` ・`` `errors.field.${field}` `` のように、`t(` の外で組み立てるキーは数えておらず、在るかどうかも見ていない。修飾フラグの 17 値・`VAL_PATTERNS` の variant について、ロケールに在るかを見るテストを足す。
- **低-4** 段 (ii) の出力（報告 §5.1）は `# GO_EXIT=0` のようにコメントで要約した形で、逐語ではない（`E-125`）。E2E の行には失敗件数（`0 failed` 等）が無い。次からは、出力ファイルの末尾の数行を逐語で貼る。
- **低-5** §4.6 の E2E はセットプレイの編集（`/setups/:id`）を開いていない（新規だけ）。同じ部品なので実害は小さいが、手動確認（§7.1-4）の「セットプレイの編集」と範囲を揃えるなら 1 本足す。
- **低-6** 報告 §8-4 の RecipeText のフラグのバッジ（サーバが組んだ日本語が英語でも出る）は、設計伝達レポート §4 の「訳文を適用していない経路」に載せる（`02c` か、サーバ側の変更が要る話として）。
- **低-7** §4.1 の表は、2 画面以上から届く部品について、部品ごとの「届く画面の一覧」になっていない（区分の粒度でまとめてある）。チェックリスト §1-2 の文言どおりにするなら、共通定数 8 本だけでも届く画面を並べる。

## 良かった点

- **表示と照合の分け方を型でも強制した。** `ModifierFlagOption` の `label` を `labelKey` と `serverText` に分け、取り違えるとコンパイルが止まる形にした。Go との同期テストも `serverText` を見るように直してある。照合用の定数（`MYCOMBO_STATUS_TAG_NAMES`）には「表示に使わない」理由と読み手 4 本を godoc に書いている。
- **ja の不変を機械で示した。** ja.json を平らにした差分（既存キーの値の変更 0）と、移す前の版で部品テストの ja の期待が緑になることを確かめた記録を、両方残している。チェックリスト §0.2 が求めた「機械で示しているか」に答えている。
- **値の取り出しを ASCII の部分に限った。** `api-error-message.ts` の正規表現は数・`id=` ・括弧だけを見ており、サーバの日本語の言い回しが変わっても崩れにくい。取り出せないときは汎用の訳文へ、それも無ければサーバの文面へ落ちるので、文面が消えない。
- **失効した記述の扱いが丁寧である。** `editorTabs.ts` ・`recipeDisplay.ts` ・`GamepadStatusBadge.tsx` ・`customStates.ts` で、旧記述を「失効」と明示して残した。読み手が 0 になった `STARTER_MEATY_LABEL` には「撤去の候補・申し送り」と書いた（高-1 はその取りこぼしの 1 件）。
- **E2E の除外の件数を出力に残した。** 除外を要素の種類で丸ごと外さず、件数を `console.log` と annotation に出しているので、除外の妥当性を後から検証できる（中-2 はその検証で見つけたもの）。
- **共通部品を本サブで閉じた。** 迷った部品を本サブへ入れ、`02b` ・`02c` が共通部品を触らずに済む形にしている。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 自分で回したもの: `make test-web`（`EXIT=0`、278 ファイル・3700 テスト）・`check-ui-japanese-literals.sh`（通常と `--list`）・`check-artifact-integrity.sh` ・`check-import-order.sh` ・`check-browser-storage-keys.sh` ・`check-code-doc-refs.sh` ・`check-progress-log-index.sh`（`EXIT=1`）・`tsc --noEmit` ・`pnpm typecheck:e2e`、`Trans` の描画の実測（scratchpad の Node スクリプト）。**E2E と Go のテストは回していない**（E2E は指示どおり回していない。Go は差分 0）。
- (a) の突き合わせは、削除行から機械で取り出した断片が ja.json の値の部分文字列に在るかを見る近似である。空白が詰まる 8 キーは目で照合した。全キーを 1 対 1 で照合したわけではない。
- 不明: 開発者の手動確認（§7.1-4）の結果は、報告の時点で未実施のため判断できない。

## 取り込み結果（自動トリアージ）

製造担当（`/ipf M51-02a` の Phase C）が 2026-10-31 に実施。**「高」の不採用は 0 件**（エスカレーション無し）。再レビューの往復 0 回（上限 2）。

| ID | 採否 | 理由 ・実施 |
|---|---|---|
| 高-1 | **採用** | `oki.ts:40` ・`:125-126` を「エディタは M51-02a から `t` を渡す」へ直し、読み手 0 の写し（`OKI_ATTACK_TYPE_LABELS` ・`OKI_VERIFIED_LABEL`）に撤去候補の注記。`recipeDisplay.ts` の【M43-11】段落と「根本解決は…射程外」に「（M51-02a で解消）」、`RECIPE_STEPS_EMPTY_LABEL` ・`RECIPE_EMPTY_LABEL` に撤去候補の注記（`cdebc6c`）。読み手 0 の写し 5 つは設計伝達レポート §4 へ |
| 中-1 | **採用** | プリセット名を `Trans` の `values` に入れず、`components` の子として渡す（訳文は `<name/>`。ja の表示は不変）。タグを含む名前の陰性テストを 2 本（削除の確認 ・コピー）。旧コードで赤になることを確かめた（`Tests 1 failed | 4 passed (5)`）（`cdebc6c`） |
| 中-2 | **採用**（(a) の変形 ＋ (b) の一部） | タグ名のうち ja.json の値と同じもの（システムタグ 3 件）を除外の対象から外した。短い名前（2 字以下）は要素のテキスト全体が一致するときだけ除く。件数 ・最短の長さを出力に出す。★技の表記まで UI の語で外すと「ドライブインパクト」等（仮想コントローラの語と同じ文字列のデータ）で偽の赤が出たため、外すのはタグ名だけにした。破壊確認＝`PresetListTable` の「使用中」を直書きへ戻すと `プリセットの一覧と編集` が赤（`"text": "使用中"`）（`cdebc6c` ・`9573980`） |
| 中-3 | **採用**（記録の側） | 型の移設は 21 本の import を書き換える横断の整理であり本サブの目的（直書きの移行）の外なので行わず、完了報告 §3 #4 と設計伝達レポート §4 に「値（`jaLabel`）の利用者 9 本 ／ 型（`Translate` 等）だけの利用者 12 本」を一覧で書いた |
| 中-4 | **採用** | `displayKeyLabel` に旧値「(不明なキー)」の読み替えを足した（ja.json の値と比べる）＋テスト。保存値の形の変更 ・旧値の読み替え ・台帳 #9 の文言を直すかは設計伝達レポート §1 で設計卓へ回す（製造は #9 を書き換えない） |
| 中-5 | **採用** | Phase D で索引行を足し、報告を書いた後に検査を回し直す（完了報告 §10） |
| 低-1 | **採用** | 完了報告 §1.1 を取り込み後の値へ直し、「報告 ・レビュー報告を含む」と書き添えた |
| 低-2 | **採用** | `lib/i18n.ts` の `init` に `returnEmptyString: true` を理由つきで明記 |
| 低-3 | **採用** | `referenced-keys.test.ts` に「修飾フラグのキー（全数）」と「`VAL_PATTERNS` の variant のキー（全数。`VAL_DETAIL_KEYS` を export）」が ja ・en に在るかを足した。`errors.field.<field>` は 4 欄で、無いときは field 名へ落ちる作りなので対象外 |
| 低-4 | **採用** | 取り込み後の段 (ii) は出力ファイルの末尾を逐語で完了報告 §5.1 に貼る |
| 低-5 | **不採用** | `/setups/:id` は `/combos/:id/setups/new` と同じ部品（`SetupEditorPage` ・`SetupBasicInfoForm` ・`SetupRecipeEditor`）を描き、部品の ja ・en は Vitest で見ている。開発者の手動確認（§7.1-4）の「セットプレイの編集」で実画面を見る。設計伝達レポート §4 に残す |
| 低-6 | **採用** | RecipeText のフラグのバッジ（サーバが組んだ日本語）を設計伝達レポート §4 の「訳文を適用していない経路」へ |
| 低-7 | **採用** | 完了報告 §2.1 に、共通定数 ・共通部品ごとの届く画面の一覧を足した |
