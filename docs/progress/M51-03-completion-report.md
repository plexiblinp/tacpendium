# M51-03 完了報告 — 中国語（簡体 ・繁体）・韓国語に対応する

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M51-03-add-chinese-korean.md` v1.0.0 |
| ブランチ | `claude/m51-03`（detached HEAD で始まったため、開発者の許可を得て `git branch claude/m51-03` で名前を付けた＝remote-ops §6.1.1） |
| 着手基点 | `46e5654`（`origin/main`。`M51-02c` ・`M50-01` のマージ後） |
| 実施 | 製造担当 Claude Code（`/ipf M51-03`）。2026-11-05 |
| CHANGE / マイグレ / 依存 | CHANGE 要（設計卓が起票＝指示書ヘッダ。as-built は設計伝達レポート §1）／ マイグレ 0 ／ 新規依存 0 ／ Go ・API の変更 0 ／ フォントの同梱 0 |

---

## 0. Plan の承認（§9.4。2026-11-05・対話）

| 点 | 開発者の回答 |
|---|---|
| §9.4-1 言語のコード | **(a) `zh-Hans` ・`zh-Hant` ・`ko`**（文字体系で分ける） |
| §9.4-2 キャラ名 ・キャラ固有状態の名前 | **(a) 英語名 `name_en`**（アプリ更新の一言も英語に揃える） |
| §9.4-3 初回の既定のプリセット | **(a) SRK**（英語と同じ） |
| §9.4-4 本数 | **(a) 1 本** |
| 計画 | **承認して実装**（`ExitPlanMode` の承認） |

Plan の「■ 未決事項（軽微）」は回答が無かったため、推奨案で進めた（Plan に「回答が無ければ推奨案」と明記したもの）。

- 地域なしの `zh` ・地域の分からない `zh-*` は `zh-Hans` に寄せた（推測）
- ヘッダのバッジは ASCII の `JA` ／ `EN` ／ `SC` ／ `TC` ／ `KO` にした。Plan の推奨案は CJK の 1 字（`简`／`繁`／`한`）だったが、実装中に変えた。理由はコードに CJK の字を直書きすると `check-ui-japanese-literals.sh` の床（0）に当たるため（§2.2）。**2026-11-05 に開発者が「SC ／ TC ／ KO のままで OK」と確定した**
- `MoveEditGrid` の `localeCompare("ja")` は直さず、設計伝達レポート §4 に書く

---

## 1. 作ったもの（§1.2 の 1〜6）

| # | 結果 |
|---|---|
| 1 | 言語の一覧を 5 言語にした（`SUPPORTED_LANGUAGES = ["ja","en","zh-Hans","zh-Hant","ko"]`）。表 `LANGUAGE_META`（名前のキー ・バッジ ・名前を英語で出すか）を置き、ヘッダ ・設定画面 ・ウィザードの選択肢をこの表から作る（設定 ・ウィザードの直書きの 2 つを撤去）。`normalizeLanguage` は対応表で書き直した（§2.1）。推定 ・保存 ・`<html lang>` もこの関数に追随する |
| 2 | 3 言語のロケール `web/src/locales/zh-Hans.json` ・`zh-Hant.json` ・`ko.json` を新規で作った。各 1,931 キーで、`ja` と同じ集合。空文字は 0 件。`ja` で空文字の 49 キーも訳文を持つ（§2.3）。入れたのは追記の道具 `scripts/locale-merge.mjs`（新規）で、ロケールの JSON は直接編集していない（`E-850`） |
| 3 | 言語ごとの選び方（§2.4）: キャラ名 ・キャラ固有状態の名前と選択肢 ・アプリ更新の一言は、中国語 ・韓国語で英語の値にした。並べ替えはその言語のコードで照合する。初回の既定のプリセットは SRK |
| 4 | 見張り（§2.5）: (a) キー一致を 5 言語で双方向に見る。(b) 新規 `no-kana-in-cjk.test.ts`。(c) 参照キーを 5 言語で見る。差し込みの名前 ・`Trans` の部品の一致も見る |
| 5 | CJK の表示: `<html lang>` は言語のコード（簡体 ・繁体を分ける）。`index.css` に `html:lang(zh-Hans|zh-Hant|ko)` のフォントの並びを置き、書き出し（PNG ・PDF）にも同じ並びを入れた（`fontFamily.ts`）。ja ・en は指定なしのまま（§2.6） |
| 6 | E2E は新規 `web/e2e/m51-03-cjk-languages.spec.ts`（7 テスト）。3 言語それぞれで、一覧 ・エディタ（全タブ）・設定と、ウィザードの Step 1〜4 を見る。あわせて、設定で韓国語を選んで再読み込みしても保たれることを見る（§5.3） |

### 1.1 変更統計（`E-225`）

新規のファイル（`scripts/locale-merge.mjs` ・3 つのロケール ・`fontFamily.ts` ・`fontFamily.test.ts` ・`SettingsSectionBasic.language.test.tsx` ・`no-kana-in-cjk.test.ts` ・`m51-03-cjk-languages.spec.ts`）は、どれも `+` だけで deletions は無い。作る前に同名が無いことを `ls` で確かめた。

`ja.json` ・`en.json` は `+3` だけで、既存の値の変更 ・削除は 0 である（言語名の 3 キーを足しただけ）。

`git diff --stat 46e5654 67c2e29` の全文:

```
 scripts/locale-merge.mjs                           |  139 ++
 web/CLAUDE.md                                      |    2 +-
 web/e2e/m51-03-cjk-languages.spec.ts               |  118 +
 web/e2e/support/no-japanese.ts                     |   30 +-
 web/src/components/Header.test.tsx                 |   22 +-
 web/src/components/Header.tsx                      |   18 +-
 web/src/features/app-update/highlight.test.ts      |    7 +
 web/src/features/app-update/highlight.ts           |    6 +-
 .../combo-io/export-layout/ComboExportDocument.tsx |   16 +-
 .../combo-io/export-layout/fontFamily.test.ts      |   27 +
 .../features/combo-io/export-layout/fontFamily.ts  |   24 +
 web/src/features/combo/customStates.test.ts        |   31 +
 web/src/features/combo/customStates.ts             |   25 +-
 .../config/SettingsSectionBasic.language.test.tsx  |   58 +
 web/src/features/config/SettingsSectionBasic.tsx   |   20 +-
 web/src/features/wizard/Step02Language.test.tsx    |   18 +
 web/src/features/wizard/Step02Language.tsx         |   41 +-
 web/src/features/wizard/initialPreset.test.ts      |    4 +
 web/src/features/wizard/initialPreset.ts           |   11 +-
 web/src/index.css                                  |   23 +
 web/src/lib/character-sort.test.ts                 |   18 +
 web/src/lib/character-sort.ts                      |   28 +-
 web/src/lib/i18n.ts                                |    8 +
 web/src/lib/language.test.ts                       |   94 +-
 web/src/lib/language.ts                            |   59 +-
 web/src/locales/en.json                            |    3 +
 web/src/locales/ja.json                            |    3 +
 web/src/locales/ko.json                            | 2509 ++++++++++++++++++++
 web/src/locales/locales.test.ts                    |  141 +-
 web/src/locales/no-japanese-in-en.test.ts          |   10 +
 web/src/locales/no-kana-in-cjk.test.ts             |   61 +
 web/src/locales/referenced-keys.test.ts            |   37 +-
 web/src/locales/zh-Hans.json                       | 2509 ++++++++++++++++++++
 web/src/locales/zh-Hant.json                       | 2509 ++++++++++++++++++++
 34 files changed, 8509 insertions(+), 120 deletions(-)
```

### 1.2 変えていないもの（§2.2 ・§9.1）

`git diff --stat 46e5654 67c2e29 -- migrations internal cmd docs/design docs/handover` の出力は空である。

- `followup-backlog.md` は 1 文字も編集していない
- データ（技の表記 ・プリセットの別名 ・タグ名）は訳していない
- サーバ ・API ・Go は変えていない
- 新規依存は無い（`package.json` ・`go.mod` は不変）
- 新しいストレージのキーは無い（言語は台帳 #14 のまま。`check-browser-storage-keys.sh` は違反なし）

---

## 2. 仕様（as-built）

### 2.1 言語のコードと推定の対応（§3.3-3 ・§4.1）

正本は `web/src/lib/language.ts` の `normalizeLanguage`。大小 ・`-`／`_` は問わない。

| ブラウザの言語 ・保存値 | 言語 |
|---|---|
| `zh-Hans*`（例 `zh-Hans-HK`）| `zh-Hans`（文字体系の指定は地域より優先） |
| `zh-Hant*`（例 `zh-Hant-TW`）| `zh-Hant` |
| `zh-TW` ・`zh-HK` ・`zh-MO` | `zh-Hant` |
| `zh-CN` ・`zh-SG` ・`zh-MY` ・`zh`（地域なし）・そのほかの `zh-*` | `zh-Hans`（**推測**：話者の多い側） |
| `ko` ・`ko-*` | `ko` |
| `ja*` ／ `en*` | 今のまま |
| それ以外（`fr` ・`kok` ・`zhx` 等）| 対応なし → 英語（今のまま） |

`navigator.languages` の先頭から最初に対応するものを採る（今のまま）。

### 2.2 選択肢 ・言語名 ・バッジ（§4.1）

- 言語名は、全ロケールで各言語の自称にした（`settings.basic.languageJa` ・`languageEn` ・`languageZhHans` ・`languageZhHant` ・`languageKo`＝日本語 ／ English ／ 简体中文 ／ 繁體中文 ／ 한국어）。`lang` を付け、`data-i18n-data="language-name"` の印を付ける（M51-02c と同じ）
- ヘッダのバッジは、コードを大文字にして出す形をやめ、`LANGUAGE_META.badge` にした。値は `JA` ／ `EN` ／ `SC` ／ `TC` ／ `KO`
  - `ZH-HANS` だと長いため
  - **推測**：SC ・TC は Simplified ／ Traditional Chinese の慣用の略
  - CJK の字にするとコードの日本語の文字の直書きが増え、床 0 の `check-ui-japanese-literals.sh` に当たる
- 設定画面とウィザードの `data-testid` は `settings-language-select` ／ `wizard-language-<コード>` のまま（既存の E2E ・テストと同じ形）

### 2.3 `ja` で空文字のキーを新しい言語でどうしたか（§1.1 ・§4.2）

- `ja` で空文字のキーは 49 件ある。中身は `errors.val` 16 ・`errors.valDetail` 14 ・`errors.api` 16 ・`preset.builtin.*.name` 3
- 新しい言語では、すべて en を元に訳文を持つ（サーバの日本語の文面 ・DB の日本語の名前を出さない）
- 値を差し込むもの（`errors.valDetail.*`・`VAL-C15` ・`VAL-RANGE`）は、en と同じ差し込みの名前を持つ（`field` ・`moveId` ・`characterId` ・`originId` ・`attackType` ・`techType` ・`current` 等）
- `en` で空文字の 6 件（`controller.attack.*.subLabel`）も、全キーに訳文を持たせるため ja を元に訳した（轻P ／ 輕P ／ 약P 等）

### 2.4 言語ごとの選び方（§4.3 ・§9.4-2 ・-3）

| 何 | ja | en | zh-Hans ・zh-Hant ・ko |
|---|---|---|---|
| キャラ名（`characterDisplayName`）| `name_ja` | `name_en` | **`name_en`**（空なら `name_ja`） |
| キャラの並べ替え（`sortCharactersByLocale` ・`collationLocale`）| `Intl.Collator("ja")` | `("en")` | **その言語のコード**（キーは表示している英語名） |
| キャラ固有状態の名前 ・選択肢（`customStateName` ・`optionLabelFor`）| `_ja` | `_en` | **`_en`** |
| キャラ固有状態の固定句（`localePhrase`）| ja の辞書 | en の辞書 | **その言語の辞書**（`LOCALE_DICTS` を 5 言語に） |
| アプリ更新の一言（`pickAppUpdateHighlight`）| `highlightJa` 先 | `highlightEn` 先 | **`highlightEn` 先**（サーバは日英の 2 つだけ） |
| 初回の既定のプリセット（`initialPreset.ts`）| config の既定 | SRK | **SRK** |
| 書き出しのフォント（`exportFontFamily`）| 今の並び | 今の並び | **その言語の並び** |

- 判定は `usesEnglishDataNames(lang)` 1 本に寄せた（表 `LANGUAGE_META.dataNamesInEnglish`）
- 言語が無い ・対応しない値は、M51-03 より前と同じく日本語の値になる（各関数の旧「`en` で始まらなければ日本語」と同じ行き先）

### 2.5 見張りの形（§4.4）

| 見張り | 形 |
|---|---|
| `web/src/locales/locales.test.ts`（書き直し） | 5 言語のキー一致（ja 基準で双方向）。陽性対照＝葉が 1,900 件超 ・差し込みを持つ値が 200 件超 ・部品を持つ値が 5 件超。3 言語は空文字なし。差し込みの名前と `Trans` の部品が基準（en。en が空なら ja）と同じ。言語名は全ロケールで自称。複数形キーなし |
| `web/src/locales/no-kana-in-cjk.test.ts`（新規） | 3 言語にかな（U+3040–30FF。「ー」「・」を含む）が無い。陽性対照つき。例外の表は 0 件（「日本語」は漢字だけ） |
| `web/src/locales/referenced-keys.test.ts` | コードが参照するキーと、組み立てるキーの表（修飾フラグ ・組み込みプリセット名 ・`VAL_DETAIL_KEYS`）を 5 言語で見る |
| `web/src/locales/no-japanese-in-en.test.ts` | 例外の表に `languageZhHans` ・`languageZhHant` を足した（言語名の自称が漢字のため）。「한국어」は範囲の外なので要らない |
| `web/e2e/support/no-japanese.ts` | `KANA` ・`expectNoKana`（拾い方 ・データの除き方は `expectNoJapanese` と同じで、文字の範囲だけ違う）と `localeText(lang, key)` を足した |
| `scripts/locale-merge.mjs`（新規の道具）| 書く前に 6 点を確かめ、1 つでも当たれば何も書かない。(1) キーが ja に在る ・重複なし ・上書きは `--replace` だけ (2) 空でない (3) 差し込みの名前 (4) `Trans` の部品 (5) かななし (6) 書いた後のキーの集合が ja と一致。対象は `zh-Hans` ・`zh-Hant` ・`ko` だけで、ja ・en は受け付けない |

### 2.6 フォントの並び（§4.5）

| 言語 | 並び（`index.css` の `html:lang(...)` ・`fontFamily.ts` で同じ） |
|---|---|
| zh-Hans | `"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", "Noto Sans SC", sans-serif` |
| zh-Hant | `"Microsoft JhengHei", "PingFang TC", "Noto Sans CJK TC", "Noto Sans TC", sans-serif` |
| ko | `"Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans CJK KR", "Noto Sans KR", sans-serif` |
| ja ・en | 指定しない（Tailwind の preflight の並び。書き出しは今の日本語向けの並び） |

フォント名は次の一次情報で確かめた（2026-11-05 の WebSearch）:

- Windows: Microsoft の font list（https://learn.microsoft.com/en-us/typography/font-list/）に Microsoft YaHei ・Microsoft JhengHei ・Malgun Gothic がある
- macOS ・iOS: Apple の Pages の言語ごとの推奨フォントのページ（https://support.apple.com/en-is/guide/pages/tanfbd4156e/mac）が PingFang SC ・PingFang TC ・Apple SD Gothic Neo を挙げる。システムフォントの一覧は https://developer.apple.com/fonts/system-fonts/
- Noto: https://github.com/notofonts/noto-cjk が Noto Sans CJK SC ・TC ・KR を示し、Google Fonts での名前（Noto Sans SC ・TC ・KR）にも触れている

---

## 3. 着手前の確認（§3.3）

| # | 結果 |
|---|---|
| 1 | §1.1 の 11 か所はすべてあった。一覧より広く二択を前提にしていた箇所は 3 つ。(1) `normalizeLanguage` は主タグだけを見ていた（`zh-Hans` ・`zh-TW` がどちらも `zh` に潰れる）。(2) `customStates.ts` は型 ・`LOCALE_DICTS` ・`optionLabelFor` ・`customStateName` も二択だった。(3) `character-sort.ts` は 3 関数とも二択だった。11 か所の外にある実装は、`app-update/highlight.ts` ・`ComboExportDocument.tsx` の書き出しフォント ・`MoveEditGrid.tsx:392` の 3 か所で、撤退条件 1（5 か所超）には当たらない。テスト（`locales` ・`referenced-keys` ・`language.test`）は §1.2-4 の範囲内。`MoveEditGrid` は直していない（§7） |
| 2 | 葉は 1,928 件（足した後は 1,931 件）・名前空間 49。`ja` で空文字のキーは 49 件（§2.3）、`en` で空文字のキーは 6 件。`{{…}}` を含む値は ja 260 ・en 276、`Trans` の部品を含む値は 12、複数形キーは 0 |
| 3 | 推定の今の規則は「主タグ `ja` → ja ／ `en` → en ／ それ以外 → en」だった。新しい対応は §2.1 |
| 4 | `font-family` の指定は 0 件（`index.css` ・`tailwind.config.js` ・`index.html`）。字形の確かめは §6.1 |
| 5 | 見張りはどれも `ja` ／ `en` を名指していた（§2.5 で 5 言語へ） |
| 6 | 訳文は名前空間で 8 組に分け、fresh なサブエージェント 8 体が並列で作った。各組は ja ・en の値を入力に、3 言語の平らな JSON を scratchpad へ書いた。それを `locale-merge.mjs` で確かめてから入れた（dry-run → 本書き込み）。前後の空白と改行が en と食い違ったのは 2 件で、どちらも中国語の列挙の読点「、」（区切りの後に空白を置かない）であり、正しい |
| 7 | 段 (ii) の基準値（着手基点 `46e5654`。出力はファイルへ全量）: Go `EXIT=0` ・`--- FAIL` 0 件 ・`ok` 73 パッケージ ／ Vitest `EXIT=0` ・296 ファイル ・4,083 テスト ／ E2E `EXIT=0` ・513 passed |

§3-6 の投入で `scripts/locale-merge.mjs` が出したもの（rules-work-map §2.3＝道具は回した出力を貼る。レビュー 低-4）。

まず dry-run で 8 組を確かめた（言語名の 3 キーを足す前で、1,928 件）:

```
確認のみ: zh-Hans へ 1928 件（書いた後の合計 1928 ／ ja 1928）
EXIT=0
確認のみ: zh-Hant へ 1928 件（書いた後の合計 1928 ／ ja 1928）
EXIT=0
確認のみ: ko へ 1928 件（書いた後の合計 1928 ／ ja 1928）
EXIT=0
```

言語名の 3 キーを ja ・en に足した後、8 組と言語名の断片を本書き込みした:

```
書いた: web/src/locales/zh-Hans.json へ 1931 件（合計 1931 ／ ja 1931）
EXIT=0
書いた: web/src/locales/zh-Hant.json へ 1931 件（合計 1931 ／ ja 1931）
EXIT=0
書いた: web/src/locales/ko.json へ 1931 件（合計 1931 ／ ja 1931）
EXIT=0
```

推測で進めた点: 訳文の質は求めない（`D-1192`）。繁体の 1 組（名前空間の組 0）は、サブエージェントが自分の判断で簡体から OpenCC（s2twp）で変換した。道具はサブエージェントの scratchpad の中で使っただけで、本リポジトリの依存ではない。

---

## 4. 破壊確認（§4.7。壊すのは 1 か所ずつ ・必ず戻した）

戻しは scratchpad の写しを `cp` で書き戻した（`git restore` は deny のため）。

### 4.1 3 言語のロケールの 1 つから 1 キーを消す — `zh-Hans.json` の `comboList.title`

```
 web/src/locales/zh-Hans.json | 1 -
EXIT=1
     × ja のキーはすべて zh-Hans に存在する(その言語の設定での英語 ・キー名の混在防止) 5ms
AssertionError: expected [ 'comboList.title' ] to deeply equal []
+   "comboList.title",
      Tests  1 failed | 22 passed (23)
```

### 4.2 値を日本語（かなを含む）にする — `ko.json` の `comboList.title`「콤보 목록」→「コンボ一覧」

```
 web/src/locales/ko.json | 2 +-
EXIT=1
     × ko: 例外の表の外にかなを含む値が無い 9ms
+   "comboList.title = \"コンボ一覧\"",
      Tests  1 failed | 7 passed (8)
```

### 4.3 差し込みの名前を替える — `zh-Hant.json` の `errors.valDetail.VAL-C08.notFound` の `{{characterId}}` → `{{charId}}`

```
 web/src/locales/zh-Hant.json | 2 +-
EXIT=1
     × zh-Hant の差し込みの名前({{x}})が基準と同じ 7ms
+   "errors.valDetail.VAL-C08.notFound: 基準 [characterId,moveId] ／ zh-Hant [charId,moveId]",
      Tests  1 failed | 22 passed (23)
```

### 4.4 追加の確認（指示書の外）

E2E のかなの見張り: `zh-Hans.json` の `settings.basic.heading`「基本设置」→「基本設定(テスト)」にして `make e2e-only P="m51-03-cjk-languages.spec.ts:36"` を回した。

```
EXIT=2
  ✘  1 [chromium] › e2e/m51-03-cjk-languages.spec.ts:36:5 › M51-03 zh-Hans(ブラウザ zh-CN)の画面にかなが残らない › 一覧 ・エディタ(全タブ)・設定 (2.1s)
  ✓  3 [chromium] › e2e/m51-03-cjk-languages.spec.ts:36:5 › M51-03 zh-Hant(ブラウザ zh-TW)の画面にかなが残らない › 一覧 ・エディタ(全タブ)・設定 (2.1s)
  ✓  4 [chromium] › e2e/m51-03-cjk-languages.spec.ts:36:5 › M51-03 ko(ブラウザ ko-KR)の画面にかなが残らない › 一覧 ・エディタ(全タブ)・設定 (2.0s)
    Error: zh-Hans /settings: 中国語 ・韓国語の画面に残ったかな
    +     "where": "text<h2>",
  1 failed
  2 passed (33.0s)
```

追記の道具の拒否: かな ・差し込みの欠け ・ja に無いキーの断片を `ko` へ渡すと、3 件を挙げて何も書かない。`ja` を渡すと使い方を出して止まる。

```
拒否（何も書いていない）: 3 件
  - ja に無いキー: settings.basic.nope（…/badfrag.json）
  - かなが混ざっている: comboList.title = "コンボ"
  - 差し込みの名前が基準と違う: errors.valDetail.VAL-C08.notFound（基準 [characterId,moveId] ／ 訳 [moveId]）
EXIT=1
使い方: node scripts/locale-merge.mjs <zh-Hans|zh-Hant|ko> <fragment.json>... [--replace] [--partial] [--dry-run]
EXIT=2
```

### 4.5 戻した後

各手順の後に `git status --short` を回した。出力は次のとおりどれも空で、作業ツリーは `67c2e29` と同じだった（レビュー 低-6 で、文ではなくブロックで貼る形に直した）。

```
$ cp $S/bk/zh-Hans.json src/locales/zh-Hans.json; git -C .. status --short; echo "(1) restored"
(1) restored
$ cp $S/bk/ko.json src/locales/ko.json; git -C .. status --short; echo "(2) restored"
(2) restored
$ cp $S/bk/zh-Hant.json src/locales/zh-Hant.json; git -C .. status --short; echo "(3) restored"
(3) restored
$ cp $S/bk/zh-Hans.json web/src/locales/zh-Hans.json; git status --short; echo restored   ← §4.4 の E2E
restored
```

`echo` の行の前に `git status --short` の出力が 1 行も無いことが、戻した証跡である。

---

## 5. テスト

### 5.1 段 (ii)（コード `67c2e29` で実測。出力はファイルへ全量）

```bash
make test-go-debug > fin-go.txt 2>&1; echo "GO EXIT=$?"
make test-web > fin-web.txt 2>&1; echo "WEB EXIT=$?"
make e2e > fin-e2e.txt 2>&1; echo "E2E EXIT=$?"
grep -cE "^--- FAIL" fin-go.txt
```

```
GO EXIT=0
WEB EXIT=0
E2E EXIT=0
0            ← grep -cE "^--- FAIL"（ok は 73 パッケージ）
 Test Files  299 passed (299)
      Tests  4174 passed (4174)
  520 passed (8.4m)
```

基準値（§3 の 7）と比べた。

- Vitest は +3 ファイル ・+91 テスト。新規 3 ファイルと既存のテストへの追加による
- E2E は +7 で、新規 spec の 7 テストである
- 既存の E2E は `ja-JP` ・`en-US` のまま全数が緑

前に `pnpm install --frozen-lockfile` を回した（`EXIT=0`。`E-849`）。

### 5.2 段 (i)

- `make test-web-related F="…"`（変えた 14 ファイル）: `EXIT=0` ・162 ファイル ・2,337 テスト
- `pnpm exec tsc --noEmit -p tsconfig.json`: `EXIT=0`
- `cd web && pnpm typecheck:e2e`: `EXIT=0`
- `make e2e-only P=m51-03`: `EXIT=0` ・7 passed

### 5.3 E2E（§1.2-6）の中身

| テスト | 見るもの |
|---|---|
| 3 言語 × 「一覧 ・エディタ（全タブ）・設定」 | `<html lang>` がその言語のコード。ナビの語がその言語のロケールの値。エディタのキャラ名が `Ryu`（英語名）。設定の言語の選択がその言語。各画面とエディタの全タブにかなが残らない |
| 3 言語 × 「初回ウィザード Step 1〜4」 | `isInitialized` だけを false に差し替える（M51-02c と同じ形。完了の PUT は送らない）。推定した言語が Step 2 で選ばれ、選択肢が 5 つ。Step 4 の初期選択が SRK（その言語の名前）。各段にかなが残らない |
| 「設定で韓国語を選ぶと保たれる」（`ja-JP`） | 選んだら `<html lang=ko>`・ナビが韓国語。再読み込みしても保たれる。後片付けで ja に戻す |

データの名前の除き方は `dataNames` ・`apiData`（M51-02c と同じ）。使い捨ての DB のデータにかなが無いため、除いた項目は各画面 0 件だった。⇒ 見張りが実際に赤になることは §4.4 で示した。

`make e2e-only P=m51-03` の出力のうち `[no-kana]` の行（レビューの「不明」に応えて貼る）:

```
[no-kana] zh-Hans /combos: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 1 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hans /combos/1/edit タブ 1: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hans /combos/1/edit タブ 2: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hans /combos/1/edit タブ 3: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hans /combos/1/edit タブ 4: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hans /combos/1/edit タブ 5: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hans /settings: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 5 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hans wizard step 1: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hans wizard step 2: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 5 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hans wizard step 3: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hans wizard step 4: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hant /combos: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 2 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hant /combos/2/edit タブ 1: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hant /combos/2/edit タブ 2: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hant /combos/2/edit タブ 3: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hant /combos/2/edit タブ 4: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hant /combos/2/edit タブ 5: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hant /settings: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 5 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hant wizard step 1: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hant wizard step 2: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 5 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hant wizard step 3: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] zh-Hant wizard step 4: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] ko /combos: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 3 個 ・データの属性 0 個 ・残り 0 件
[no-kana] ko /combos/3/edit タブ 1: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] ko /combos/3/edit タブ 2: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] ko /combos/3/edit タブ 3: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] ko /combos/3/edit タブ 4: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] ko /combos/3/edit タブ 5: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] ko /settings: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 5 個 ・データの属性 0 個 ・残り 0 件
[no-kana] ko wizard step 1: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] ko wizard step 2: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 5 個 ・データの属性 0 個 ・残り 0 件
[no-kana] ko wizard step 3: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
[no-kana] ko wizard step 4: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 0 個 ・データの属性 0 個 ・残り 0 件
```

### 5.4 段 (ii)（取り込み後。コード `4cea046` で実測＝最終）

§5.1 と同じコマンドを、出力をファイルへ全量で落として回した（取り込みでソースを変えたため、段 (ii) の記録はこちらに差し替える＝rules-work-map §1.2）:

```
GO EXIT=0
WEB EXIT=0
E2E EXIT=0
0            ← grep -cE "^--- FAIL"（ok は 73 パッケージ）
 Test Files  299 passed (299)
      Tests  4174 passed (4174)
  520 passed (8.5m)
```

- テストの数は §5.1 と同じである。取り込みで足したのは、既存のテストの中の期待（かなの陽性対照 2 行）とテストの題 ・注記の直しだけのため
- 取り込みの段 (i) は次のとおり:
  - `tsc` は `EXIT=0`
  - `pnpm typecheck:e2e` は `EXIT=0`
  - `make test-web-related`（直した 8 ファイル）は `EXIT=0` ・170 ファイル ・2,415 テスト
  - `check-import-order.sh` ・`check-ui-japanese-literals.sh` はどちらも `EXIT=0`
  - 道具の拒否の追加（ja に無いキー `zzzStale`）は `EXIT=1` で拒否した

---

## 6. 品質チェック（§7.3）

### 6.1 CJK の字形（§3.3-4）

この環境には、CJK のフォントが WenQuanYi Zen Hei（と IPAGothic ・Unifont）しか無い（`fc-list :lang=zh`）。Microsoft ・Apple ・Noto CJK の各フォントは入っていない。⇒ 実際の字形の差は、ここでは観測できない。

観測できたのは「`lang` ごとに `font-family` の指定が替わること」である。Playwright の CDP（`CSS.getPlatformFontsForNode`）で、`index.css` と同じ規則のページを見た。

```
ja       | computed: ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", " | used: Inter(3), WenQuanYi Zen Hei(8)
en       | computed: ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", " | used: Inter(3), WenQuanYi Zen Hei(8)
zh-Hans  | computed: "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", "Noto  | used: Liberation Sans(3), WenQuanYi Zen Hei(8)
zh-Hant  | computed: "Microsoft JhengHei", "PingFang TC", "Noto Sans CJK TC", "No | used: Liberation Sans(3), WenQuanYi Zen Hei(8)
ko       | computed: "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans CJK KR",  | used: Liberation Sans(3), WenQuanYi Zen Hei(8)
```

⇒ 規則は当たっている。日本語の字形で描かれないことの確かめは、開発者の手動確認（§7.1-3 (c)）に委ねる。

### 6.2 常設の検査（コード `67c2e29`）

`check-artifact-integrity.sh` を 1 本目に回した。続けて `docs/process/rules-machine-checks.md` の表の全数（26 本）からリリース系の 5 本を除いた 21 本を回した。

```
check-artifact-integrity.sh EXIT=0
check-browser-storage-keys.sh EXIT=0
check-change-number-sync.sh EXIT=0
check-code-doc-refs.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-derived-docs.sh EXIT=0
check-doc-inventory.sh EXIT=0
check-doc-refs.sh EXIT=0
check-enum-sync.sh EXIT=0
check-followup-backlog.sh EXIT=0
check-go-test-count1.sh EXIT=0
check-import-order.sh EXIT=0
check-instruction-format.sh EXIT=0
check-md-emphasis.sh EXIT=0
check-migration-license.sh EXIT=0
check-playbook-index.sh EXIT=0
check-progress-log-index.sh EXIT=0
check-public-snapshot.sh EXIT=0
check-stop-discipline.sh EXIT=0
check-third-party-attribution.sh EXIT=0
check-ui-japanese-literals.sh EXIT=0
```

- `check-ui-japanese-literals.sh` は「現在 0 行 / ベースライン 0 行（印 i18n-allow で除いた行: 43）」で、印の無い行の床は 0 のまま
- `check-enum-sync.sh`（情報提供型）は「ベースラインから 6 件減少」と出た。ベースラインの数は更新していない（本サブの範囲外）
- この表は完了報告を書く前の値である。完了報告を入力に取る検査を書いた後に回し直した結果は §10

---

## 7. 既知の影響 ・判断

- `MoveEditGrid.tsx:392` の `localeCompare(…, "ja")` は直していない。並べる値の多くは技のデータ（日本語）であり、日本語の照合順のままが正しいため。設計伝達レポート §4 に書く
- `check-ui-japanese-literals.sh` は日本語の文字の範囲だけを見る（§4.6）。ハングルの直書きは見ない。中国語の直書きは、漢字が範囲に入るため数えられる（簡体 ・繁体だけの字形の字を除く）。広げていない。設計伝達レポート §4 に書く
- ヘッダのバッジの文字が変わった（`ja`／`en` を CSS で大文字にしていたものが、`JA`／`EN` の文字そのものになった）。見た目は同じ
- `Header.test.tsx` の 1 行の期待を `"en"` → `"EN"` に直した
- 訳文の質は確かめていない（`D-1192`。指示書 §1.3）。技の表記 ・プリセットの別名 ・タグ名は日本語のまま（データ）

---

## 8. 開発者の手動確認（§7.1-3）

**実施済み（2026-11-05・開発者。結果は対話で受け、製造が要旨を記録した）**

- 準備: `make build-windows` の exe を空のフォルダへ置き、`$env:APPDATA` を別のフォルダへ向けて起動する。ブラウザはプライベートウィンドウで開く
- (a) 3 言語を選ぶと全体が替わり、再読み込みしても保たれる
  - 「ざっと見た感じ全て切り替わっていた」
  - **ただし韓国語のヘッダのナビ「Punish 검색 ／ Punish 목록」に英語が混ざっていることの指摘を受けた** ⇒ 訳語をそろえた（§8.1）
- (b) ブラウザの言語が中国語 ・韓国語なら、その言語で始まる
  - 問題なし。ブラウザの言語設定に連動した
- (c) 日本語の字形で描かれていない
  - 目視で、簡体と繁体の見た目が変わっていることを確かめた。DevTools の「Rendered Fonts」は見ていない
  - 製造の注記: 簡体 ・繁体の違いは主に字そのもの（设置／設置）である。⇒ これは「日本語のフォントで描かれていない」ことの確証ではない。確証が要るなら Rendered Fonts で見る
- (d) 日本語 ・英語に戻して見え方が変わっていない
  - 変化なし
- 開発者の発言（2026-11-05）: 中国語 ・韓国語は分からないため、訳文の正しさは評価しない。⇒ その旨を文書に書く必要がある（設計伝達レポート §3-1 ・§4-1 `cjk-translation-not-evaluated-notice`）

### 8.1 手動確認の指摘を受けた訳語の統一（追補）

- 実査すると、日本語の「確定反撃」に当たる語が言語の中でばらばらだった
  - ko: 「확정 반격」が主。ナビは「Punish」、VAL-C17／18 は「응징」
  - zh: `punish.*` の多くは「确定反击」／「確定反擊」。ナビ ・エディタのトースト ・VAL-C17／18 は「惩罚」／「懲罰」（罰する）
  - ko の Punish Counter が「펀치 카운터」（パンチ・カウンター＝誤り）だった
  - zh の 2 件だけ「Punish Counter」の英語のままだった
- 開発者の選択（2026-11-05）＝格ゲー用語に直す。直した規則:
  - 「確定反撃」は ko「확정 반격」・zh-Hans「确定反击」・zh-Hant「確定反擊」
  - ナビの語は各言語のページの題と同じにした（ko「확정 반격 검색 ／ 확정 반격 마이리스트」・zh-Hans「确定反击搜索 ／ 确定反击列表」・zh-Hant「確定反擊搜尋 ／ 確定反擊列表」）
  - Punish Counter は ko「Punish Counter」（en と同じく英語の用語）・zh「惩罚反击」／「懲罰反擊」（言語の中で多い側）
- 差し替えは `scripts/locale-merge.mjs --replace` で行った（dry-run → 書き込み）。JSON は直接編集していない
  - ko 21 件 ・zh-Hans 12 件 ・zh-Hant 12 件＝計 45 キー
  - 「약펀치」等の「パンチ」の正しい訳 6 件は対象から外した

```
確認のみ: ko へ 21 件（書いた後の合計 1931 ／ ja 1931）
EXIT=0
確認のみ: zh-Hans へ 11 件（書いた後の合計 1931 ／ ja 1931）
EXIT=0
確認のみ: zh-Hant へ 11 件（書いた後の合計 1931 ／ ja 1931）
EXIT=0
書いた: web/src/locales/ko.json へ 21 件（合計 1931 ／ ja 1931）
EXIT=0
書いた: web/src/locales/zh-Hans.json へ 11 件（合計 1931 ／ ja 1931）
EXIT=0
書いた: web/src/locales/zh-Hant.json へ 11 件（合計 1931 ／ ja 1931）
EXIT=0
書いた: web/src/locales/zh-Hans.json へ 1 件（合計 1931 ／ ja 1931）   ← errors.api.hit_type_not_materializable
EXIT=0
書いた: web/src/locales/zh-Hant.json へ 1 件（合計 1931 ／ ja 1931）
EXIT=0
```

- 書いた後に読み取り専用のスクリプトで拾い直した。拾った条件は ko「Punish（Counter を除く）・응징 ・펀치 카운터」、zh「惩罚／懲罰（反击／反擊を除く）・Punish」で、残りは 0 件
- `git diff --stat` は `ko.json` 42 ・`zh-Hans.json` 24 ・`zh-Hant.json` 24 行の書き換えだけ（キー ・形は不変）
- 回したテスト（段 (i)。値だけの変更でキー ・形は不変のため、E2E は本サブの spec だけにした）:

```
WEB EXIT=0
 Test Files  299 passed (299)
      Tests  4174 passed (4174)
E2E(m51-03) EXIT=0
  7 passed (1.2m)
```
---

## 9. レビューと取り込み（Phase B ・C）

- レビュー報告書は `docs/progress/m51-03-review.md`。fresh なサブエージェントが作った（fork ではない）
- 指摘は高 3 ・中 3 ・低 6
- 採否（同報告書の末尾「取り込み結果（自動トリアージ）」が正本）:
  - 採用 11。そのうち高-3（開発者の手動確認）と中-1（バッジ）の 2 件は、開発者の手番として残した
  - どちらも 2026-11-05 に済んだ。手動確認は §8。バッジは「SC ／ TC ／ KO のままで OK」と開発者が確定した
  - 不採用 1（低-5＝ロケールの静的 import。記録のみ）
- 「高」の不採用は 0 件
- 取り込みのコミットは `4cea046`
- 再レビューは行っていない（往復 1 回）
- 取り込み後の段 (ii) は §5.4

---

## 10. 報告を書いた後の検査

完了報告 ・レビュー報告 ・設計伝達レポートを書き、`progress-log.md` へ索引行を追記した。その後に、報告を入力に取る検査を回し直した:

```
check-artifact-integrity.sh EXIT=0
check-progress-log-index.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-doc-inventory.sh EXIT=0
check-stop-discipline.sh EXIT=0
check-doc-refs.sh EXIT=0
```

- `check-progress-log-index.sh` は「検査した 227 件すべてが progress-log に現れる(ALLOW 除外 22 件)／ 結果: 違反なし」だった。完了報告を作った直後は、`m51-03` が progress-log に無いため赤だった（Write の後のフックが検出）。索引行を足した後に緑になった
- 本手番で作った 3 本（完了報告 ・レビュー報告 ・設計伝達レポート）を `check-md-emphasis.sh` のファイル引数モードへ渡した。結果は `EXIT=0` ・検出 0 行
- 本節と「■ 併せて更新が要るもの」を書き足した後にも、同じ検査をもう一度回した（最終の手順。結果は最終の報告に書く）

---

## ■ 併せて更新が要るもの

- CHANGE 番号: 起票していない（設計卓が受理の手番で起票する＝指示書ヘッダ）。登録も無い
- マイグレ連番: 消費 0
- 版を上げた文書: 無し。`web/CLAUDE.md` §1 #14 の行に値の集合と推定の対応を書き足した（用途 ・形は不変）
- `docs-map.md`: 再生成していない（`D-979`）
- `progress-log.md` の索引行: **追記済み**（`### M51-03: 中国語（簡体 ・繁体）・韓国語に対応する（2026-11-05）`。`check-progress-log-index.sh` は `EXIT=0`＝§10）
- 設計伝達レポート: **作成済み**（`docs/handover/design-reports/20261105-m51-03-design-exceptions.md`）
- 停止規律の §J の原稿: なし（往復は 1 回で、未解消のまま止めた項目は無い。開発者の手番として残した 2 件＝手動確認 ・バッジの確認は、設計伝達レポート §4 に書いた）

---

## 11. PR の CI の是正（secret-scan）

### 11.1 原因

- PR #429 の CI「Security - secrets」が赤だった。ログは「betterleaks 1.8.1 … leaks found: 14 … exit code 1」
- 当たったのは、本サブで足したロケールの、キー名が Password で終わる文言（「设置密码」「비밀번호 변경」等）。規則は `generic-password`。内訳は `ko.json` 6 件 ・`zh-Hans.json` 4 件 ・`zh-Hant.json` 4 件の計 14 件
- `.github/betterleaks.toml` の抑制 3 番（i18n の文言）は、パスとして `ja.json` ・`en.json` しか許していなかった
- 本サブの段 (ii) の検査には secret-scan が無い（CI だけで回る）。そのため PR を出すまで見えなかった

### 11.2 直したこと

- `.github/betterleaks.toml` の抑制 3 番のパスへ `zh-Hans.json` ・`zh-Hant.json` ・`ko.json` を足した。説明の行とコメントも 3 言語に合わせた
- 抑制は「パス ＋ 規則（`generic-password`）」のまま。規則ごとは止めていない。指紋は使っていない（ファイル冒頭の方針）
- 他の抑制 ・`web/src/` のコードは触っていない
- 設計伝達レポートの §4-1 `locale-keys-need-three-translations` に、言語を足すときは本抑制のパスにも足す旨を書き足した

### 11.3 確かめた結果

- betterleaks 1.8.1 を scratchpad に取った。アーカイブの SHA-256 は `efa407244e1ea8e35f582b8a42becdeac08bdead04f68eb752adda722d583c2a` で、`secret-scan.yml` の固定値と一致した
- 走査の対象は、追跡されているファイルだけを scratchpad へ写した木である（CI のチェックアウトに無い `web/dist/` 等を除くため）
- 直す前の設定（`HEAD` の `betterleaks.toml`）では 14 件（ko 6 ・zh-Hant 4 ・zh-Hans 4。すべて `generic-password`）。CI のログと一致した
- 直した後の設定では「no leaks found」・終了コード 0（レポートは `null`＝0 件）
- 段 (iii) の検査の結果は最終の報告に書く
