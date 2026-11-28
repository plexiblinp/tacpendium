# 設計伝達レポート（例外レポート） — `M52-17`（TS の波 2：`ComboEditorBasicFields.tsx` を分ける）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-08。`/ipf M52-17` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M52-17-split-combo-editor-basic-fields.md` v1.0.0 |
| 実装コミット | ブランチ `claude/determined-turing-oas1e3`（push 済み）。着手基点 `80477fb`。段 0 `efd6be0` → 段 1 `7b49575` → 取り込み `ef90dad`（報告の文書のコミットを除く） |
| 関連 | 完了報告 `docs/progress/M52-17-completion-report.md` ／ レビュー `docs/progress/m52-17-review.md` |
| レビュー集計 | 高 1 / 中 3 / 低 4 ＝ 全 8 件。採用 5（低-1 は一部採用）/ 不採用 3（低-2 ・低-3 ・低-4。理由は §4-4）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0 ／ `internal/` ・`cmd/` ・`migrations/` ・`docs/design/` ・`.github/` ・ロケール ・`web/package.json` ・lockfile ・`followup-backlog.md` の差分 0 |
| Plan の承認（§9.4） | §9.4-1＝「(a) 新しいファイル（推奨）」（開発者の回答。2026-11-08）。計画は ExitPlanMode で承認 |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §1-2（`M52-overview` §6 の常設の golden の行の原稿）・§1-3（`docs/design/testid-convention.md` の置き場の列）・§4-1（§5.2 の型に足すこと）。**

---

## §1 製造が独自に確定した実装仕様

### 1-1 前後の数

| 見るもの | 前 | 後 |
|---|---|---|
| `scc` 3.7.0（Cx / Lines / Code）`ComboEditorBasicFields.tsx` | 97 / 1,650 / 1,115 | **8 / 190 / 135** |
| 同、分けた 13 ファイルの合計 | 97 / 1,650 / 1,115 | 97 / 2,209 / 1,582 |
| TS の「Cx 60 超 または Lines 600 超」の表 | 12 本（`M52-16` の後） | **12 本**（本ファイルが外れ、`BasicInfoSection.tsx` 7 / **603** / 477 が Lines の条件で入れ替わりに入る＝§4-2） |
| 関数 ・部品の最大（`fnlines.js`） | 本体 1,265 行 ・自身 20 ・込み 78 ／ `supportedStateDefs.map` の関数 200 行 | **最長 130 行（`useStartPositionInput`）・自身の最大 9（入口の `ComboEditorBasicFields`）**。§5.2-8 の目安に当たるもの 0 |
| 行のカバレッジ（`ComboEditorBasicFields.test.tsx` ＋ golden） | 行 186/186 ・分岐 151/158（段 0 で 146 → 151） | 分けた 13 ファイルとも行 100%。分岐 151/158（未通過 7 腕は前と同じもの。どれも画面 ・DB から到達できない） |
| 段 0 の golden | 52/52 | **52/52（期待値を再生成していない＝差 0）** |
| 識別子の多重集合（`check-code-doc-refs.sh --dump`） | 830 行 | **差 0**（注記の追随 ・取り込みの後も） |
| className ／ testid（`data-testid=` ・`testIdPrefix=`）／ ロケールのキーの多重集合 | 40 ／ 42 ／ 90 | 差 0 ／ 差 0 ／ 差 0 |
| Vitest ・E2E | 302 ファイル ・4,235 本 ／ 595 passed | 303 ・4,287 本（+52＝golden）／ 595 passed（✘ 0。取り込みの後にも回した） |

段 0 で固定した怪しい振る舞い＝**なし**（検討した 2 点＝min > max の定義では値が max へ丸まる＝データの誤りで実データに無い ／ DB に状態タグが欠けているとその状態を選ぶと状態タグが外れる＝付けるタグが無いことの帰結）。

分けた先（推測で名付けた＝§9.2）＝`components/BasicInfoSection.tsx`（基本情報の節 ＋ 内部の 5 群）・`CustomStatesSection.tsx`（キャラ固有状態の節 ＋ flag ／ int の振り分け ／ 1 欄 ／ ①②）・`OkiSection.tsx`（起き攻めの節 ・攻撃種別の群 ・「調べた」の確認ダイアログ）・`MemoAndLinksSections.tsx` ・`BasicFieldsField.tsx`（旧 `Field`）／ `hooks/useStartPositionInput.ts` ・`useOkiFieldHandlers.ts` ・`useBasicFieldsSections.ts` ・`useMyComboStatusField.ts` ／ `customStateHandlers.ts`（`createCustomStateHandlers`）・`basicFieldsOptions.ts`（選択肢の表 ・キー）・`basicFieldsValue.ts`（値の型 ・節の型 ・節の並び ・`SetBasicField`）。**入口のパスと `export`（`ComboEditorBasicFields` ・`BasicFieldsValue` ・`BasicFieldsSection` ・`ALL_BASIC_FIELDS_SECTIONS` ・`blockNonNumericKeys` ・`clampNumericString`）は不変**で、`ComboEditor` の 3 本の `vi.mock` も既存のテストも 1 行も直していない。**state とフックの呼ぶ順は入口に残した**（`ComboEditor` はタブごとに別のインスタンスを `hidden` で隠すだけなので、寿命の前提を変えない）。

### 1-2 `M52-overview` §6 の常設の golden の行の原稿

| テスト | 置いたサブ | 凍結するもの | 赤になるサブ | 更新のコマンド |
|---|---|---|---|---|
| `ComboEditorBasicFields golden`（`web/src/features/combo/components/ComboEditorBasicFields.golden.test.tsx`） | `M52-17` | コンボの登録 ・編集の「基本情報」の欄の、操作の列ごと ・各手番の後の **`document.body` の DOM の木**（タグ ・testid ・状態の属性〔`aria-*` ・`data-state` ・`data-seq-*` ・`tabindex` ・`title` ・`placeholder` ・`min` ・`max` ・`step` ほか〕・入力の値 ・disabled ・focus ・自身の文言。**className は持たない**。確認ダイアログとタグの候補〔Portal〕を含む）と、**外へ出したものの列**（`onChange` に渡した次の値〔キーを並べた形 ・配列の順はそのまま〕・`onSequenceEnd` ・`onCreateTag` ・`tagApi.list` の引数 ・キー入力の既定動作を止めたか、呼ぶ順のまま）。51 シナリオ（ja 47 ・en 4 ・キーボード 9〔うち `user-event` のネイティブ操作 1〕を含む）。期待値＝`web/src/features/combo/components/testdata/combo-editor-basic-fields.golden.json` | 基本情報の欄の表示 ・文言（**ja ・en のロケールの `comboEditor.*` ・`common.*` ・`help.*` ・`situation.*` ・`fieldRequirement.*` ・`tag.selector.*` ・`myCombo.status.*` ・起き攻めの語を含む**）・testid ・属性 ・欄の並び ・数値のクランプ ・既定動作を止めるキー ・始動位置と運び量の連動 ・キャラ固有状態の書き方 ・起き攻めの連動と確認 ・マイコンボの状態のタグ ・**キーボードの順送り**（停止点 ・数字キー ・節を開く ・末尾の通知）を変える ／ **`BasicFieldsValue` のフィールドを足す ・名前を変える**（次の値を丸ごと比べる）／ `OptionButtonGroup` ・`MassPercentInput` ・`CollapsibleFieldset` ・`TagSelector` ・`InfoMark` ・`FieldRequirementBadge` ・`ComboDraftToggleField` ・`useFieldSequence` の描画 ・振る舞いを変える（子として本物を描く）。**色（className）の変更では赤にならない** | `cd web && TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/features/combo/components/ComboEditorBasicFields.golden.test.tsx` |

表の後の注記の原稿＝**★`ComboEditorBasicFields golden` で観測できない入れ替え**＝フックの呼ぶ順（golden は記録しない）／ 結果が入力に依らず同じになる書き換え（不問の早期 return と `keepsMass` の順 ・キャラ固有状態の「代入してから消す」）。**★min ・max のクランプの順は min > max の定義（`custom-inverted-range`）だけが赤にする**（データとしては誤りの合成の定義。減らすときは残す）。**★落ち着かせ方は 5 回 ＋ 1 フレーム ＋ 5 回**（順送りがタグ欄で候補を開いた次のフレームにフォーカスを戻すため。5 回だけでは 3 回に 1 回揺れた）。

### 1-3 設計書の `<pkg>/<file>` の行

**`docs/design/testid-convention.md` 90〜94 行**の置き場の列が `web/src/features/combo/components/ComboEditorBasicFields.tsx` のまま。分けた後の置き場＝

| 行 | testid | 分けた後の置き場 |
|---|---|---|
| 90 | `combo-editor-custom-state-{code}` | `web/src/features/combo/components/CustomStatesSection.tsx`（`CustomStateFlagField`） |
| 91 | `combo-editor-draft-checkbox` | `web/src/features/combo/components/ComboDraftToggleField.tsx` 64 行（★分割の前から、この testid を描くのは `ComboDraftToggleField` だった＝置き場の列は本サブの前から不正確。入口は部品を配置するだけ） |
| 92 ・93 ・94 | `combo-editor-image-path` ・`-link` ・`-video-path` | `web/src/features/combo/components/MemoAndLinksSections.tsx`（`LinksSection`） |

115 行の「実測＝`ComboEditorBasicFields.tsx:372` / `:535` / `:603`」は歴史の実測の記録（その時点の行番号）。⇒ `testid-convention.md` の置き場の列を直してほしい（割付＝設計卓）。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 開発者の回答 |
|---|---|
| §9.4-1 切り出した先の置き場 | (a) 同じ feature の新しいファイル（推奨）。材料＝コメントの中のサブの ID が節ごとに集まる（始動位置 `M37-01` ・`M38-01` ／ キャラ固有状態 `M16-07` ・`M27-02b` ・`M31-05` ／ 起き攻め `M16-03` ・`M27-02b` ・`M31-01`） |

### 3-2 推測で進めた点

- 部品 ・フック ・ファイルの名前と境目（節の境目で切った）。`createCustomStateHandlers` はフックを呼ばないので `use` を付けない関数にした。
- **Plan に無かった 1 点**＝`useBasicFieldsSections`（節の開閉 ・描く節 ・順送りの結線）。入口が 151 行で目安を 1 行超えたため、§5.2-10 のとおり state ごと移した。呼ぶ順は元と同じ位置。
- `map` が返す要素の `key` を、切り出した部品の要素へ移した（中の `div` からは外した）。DOM は同じ（golden 差 0）。
- 切り出した部品は `useTranslation()` を自分で呼ぶ（入口は `t` を使わなくなった）。
- golden の落ち着かせ方に 1 フレームの待ちを足した（§1-2 の注記）。

## §4 設計担当が未把握の残課題・申し送り

### 4-1 `M52-overview` §5.2（TS の波の型）に足すこと

1. **（§5.2-5 に足す）非同期の落ち着かせ方**＝部品が `requestAnimationFrame` でフォーカスを動かすなら、`setTimeout 0` の 5 回に加えて **1 フレーム待ち、もう一度 5 回**。jsdom のフレームは約 16ms のタイマーで、5 回だけでは届いたり届かなかったりする（本サブでは 3 回に 1 回赤）。`ComboEditor`（`M52-18`）は同じ `useFieldSequence` を通るため、同じ型が要る見込み。
2. **（§5.2-1 に足す）制御部品の golden**＝親が value を持つ部品は、`useState` で value を持つ包みで描き、`onChange` を受けたら反映する（反映しないと操作の列が進まない）。外へ出したものの列には `onChange` の次の値を丸ごと（キーを並べた形）積む。
3. **（§5.2-1 に足す）Portal**＝確認ダイアログ ・Popover を持つ部品は `document.body` を直列化する。Radix が振る id（`aria-controls` 等）は描画の回数で変わるため属性に入れない。
4. **（§5.2-7 に足す）ロケールのキーの多重集合の式**＝キーを定数で渡す部品（`t(SOME_KEY)` ・`labelKey: "…"`）は `t("…")` だけでは数え漏れる。本サブの式＝`grep -oE 't\(["\`][^"\`]+["\`]|t\([A-Z_]+[^a-z]|"(comboEditor|common|help)\.[A-Za-z.]+"'`。className ・testid は `M52-16` の式（testid は `testIdPrefix=\{?["\`]…` でテンプレートも拾う形へ広げた）。
5. **（§4-11 の補い）**＝入れ替えが素通りしたとき、差が出る入力が「データとして誤り」（min > max の定義）しか無い場合がある。足すかどうかは、凍結する値が怪しい振る舞いでないこと（ここでは丸めの順の帰結）を確かめてから足した。
6. **移す手段**＝base の行の範囲をそのまま切り出して書き出すスクリプト（scratchpad）で移すと、コメントの取りこぼしと書き順の入れ替えが起きない。字下げだけは手で揃える必要がある（本サブでは 1 か所ずれ、レビュー 低-1 で直した）。

### 4-2 600 行超のファイル

`web/src/features/combo/components/BasicInfoSection.tsx` が 603 行（複雑度 7）で、RESEARCH の表の条件「Lines 600 超」に当たる。中の 6 部品は最長 105 行で §5.2-8 の目安の内。長さの大半は移した設計の経緯のコメント。次の観測（`audit_scale_health`）で表に載る見込み。分けるか（例＝始動位置 ・運び量を別ファイルへ）は設計卓の判断（新規の followup は不要と考えるが、登録するなら候補スラッグ `combo-basic-info-section-over-600-lines`・割付＝`M52-18` の後の観測）。

### 4-3 `code-facts.md`

`docs/handover/code-facts.md` 78 行（`ComboEditorBasicFields` の Props）は今も正しい（Props は入口に残った）。分けた先のファイルは載っていない（生成物。再生成は設計卓＝`D-979`）。

### 4-4 レビュー指摘の繰越（不採用 3 件の理由）

- 低-2（`useStartPositionInput` の名前が運び量を含まない）＝名前は推測（§9.2）。TSDoc の 1 行目に「始動位置 ・運び量の入力の手続きと、入力方式」とある。名前を変えるなら `M52-18` で触るときの候補。
- 低-3（`IntView` を部品ごとの props に分ける）＝振る舞いに影響しない（`M52-16` の低-3 と同じ判断）。
- 低-4（600 行超）＝§4-2。

### 4-5 progress-log のマージ

`docs/progress/progress-log.md` の末尾へ本サブの索引行を足した。並列の `M52-19` ・`M52-20` ・`M52-21` も末尾へ足すため、マージで同じ位置の追記どうしが重なる見込み（解消は両方を残すだけ）。

### 4-6 followup の候補（新規登録）——ドライブダメージ欄は打ち込みで丸めない

開発者の手動確認（2026-11-08）で出た 1 件。**分割で生じたものではない**（基点 `80477fb` の同じ行も同じ形。golden の差 0）。開発者の決定＝設計卓へ候補として回す（本サブではコードを変えない）。

| スラッグ | 何が起きるか | 根拠 | 割付の候補 |
|---|---|---|---|
| `drive-damage-no-input-clamp` | ドライブダメージ欄（-6〜6）に範囲外（例 `9` ・`-10`）を打ち込める。保存を押すと画面の zod が「6 以下」「-6 以上」で止め、サーバも `VAL-C13` で拒む。**開始ドライブ ・開始 SA ・消費 SA ・消費ドライブの 4 欄は打ち込みの時点で丸める**ため、基本情報の数値の欄で作法が割れている | `web/src/features/combo/components/BasicInfoSection.tsx` のドライブダメージの `Input`（`onChange` が `clampNumericString` を通していない。`min` ・`max` の属性はあるが、ブラウザは打ち込みでは止めない）／ 基点 `80477fb` の `ComboEditorBasicFields.tsx` 976〜993 行 ／ `web/src/features/combo/schema.ts` 89 行（`optFloat(-6, 6)`）／ `DES-006` 51 行（`VAL-C13`） | 基本情報の欄を次に触るサブ（`M52-18` は振る舞いを変えないので不可）。丸めるなら `clampNumericString(v, -6, 6)` を通す形が素直だが、**負号 ・小数の打ちかけ（`-` ・`-1.`）が丸めで消えないか**を先に確かめる要がある。画面の振る舞いの変更であり、CHANGE の要否も設計卓の判断 |

新規登録（既存行の更新ではない）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 80477fb -- internal/ cmd/ migrations/ docs/design/ .github/ web/src/locales/ web/package.json web/pnpm-lock.yaml` は空。
- `ComboEditor.tsx` ・`ComboEditor.test.tsx` ・`.conflict.test.tsx` ・`.preSaveDuplicate.test.tsx` ・`ComboEditorBasicFields.test.tsx`（161 本）の差分 0。
- 範囲の外で直したのはコメントだけ（`constants/position.ts` ・`field-requirement.ts` ・`oki.ts` ・`MassPercentInput.tsx` ・`e2e/m15-01-metadata-testid.spec.ts`。指示書 §2.3）。

## §6 CHANGE 起票のたたき台

なし（振る舞いを変えない。マイグレ 0）。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映＝設計担当）。

1. **完了報告の数は、最後の形で測り直してから書く。** 途中で目安を外して 1 か所切り出し直したのに、表の 1 行（入口の複雑度）と合計だけが前の版の値のまま残った（レビュー 中-1）。⇒ 段 1 の最後のコミットの後に `scc` ・`fnlines.js` を 1 度通しで回し、その出力から表を作る。
2. **移したコメントの「同ファイル」「本ファイル」「ここ」は、置き場が変わると指す先が黙って変わる。** 「下記」「上記」は `grep` で拾えたが、「同ファイル」は拾う語に入れておらず漏れた（レビュー 高-1）。⇒ 移した後の走査の語に「同ファイル ・本ファイル ・このファイル」を必ず入れる。
3. **フォーカスを `requestAnimationFrame` で動かす部品は、`setTimeout 0` の落ち着かせ方では golden が揺れる。** 3 回連続の緑で確かめる手順が、この揺れを凍結の前に拾った。⇒ 3 回の確認を省かない。
