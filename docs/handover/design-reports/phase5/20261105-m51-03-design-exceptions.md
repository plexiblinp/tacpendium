# 設計伝達レポート（例外レポート） — `M51-03`（中国語〔簡体 ・繁体〕・韓国語に対応する）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-05。`/ipf M51-03` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M51-03-add-chinese-korean.md` v1.0.0 |
| 実装コミット | ブランチ **`claude/m51-03`**（push 済み）。着手基点 `46e5654`。実装 ・テストは `4cb0b46` 〜 `67c2e29`、レビューの取り込みは `4cea046`、手動確認の指摘による訳語の統一は `c63beb7`（ほかは報告 ・記録のコミット）。`origin/main` の取り込みは `1e670db`（開発者がコンフリクトを解消。下記の注）。PR #429 の secret-scan の是正は `.github/betterleaks.toml` の 1 か所（§5） |
| 関連 | 完了報告 `docs/progress/M51-03-completion-report.md` ／ レビュー `docs/progress/m51-03-review.md` |
| レビュー集計 | **高 3 / 中 3 / 低 6 ＝ 全 12 件。採用 11（うち高-3＝手動確認 ・中-1＝バッジの 2 件は開発者の手番として残す）・不採用 1（低-5。§4）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）** |
| CHANGE / マイグレ / 依存 | CHANGE 要（原稿は §6）／ マイグレ 0 ／ 新規依存 0 ／ フォントの同梱 0 ／ `internal/` ・`cmd/` ・`migrations/` ・`docs/design/` ・`docs/handover/`（本書を除く）の差分 0。**★`.github/` は secret-scan の是正で `betterleaks.toml` の抑制 3 番だけを変えた**（§5） |
| Plan の承認 | 2026-11-05（対話）。§9.4-1 **(a) `zh-Hans` ・`zh-Hant` ・`ko`** ／ §9.4-2 **(a) 英語名** ／ §9.4-3 **(a) SRK** ／ §9.4-4 **(a) 1 本** |

- 注（`1e670db`）：開発者が `origin/main` を取り込んだとき、台帳 `web/CLAUDE.md` §1 #14 の根拠の列へ **`CHANGE-291`（5 言語＝`M51-03`）が書き込まれた**（コンフリクトの解消で）。⇒ followup `ui-language-ledger-row-14-change-291`（`M50-03` 指示書 1.1.0 §2.3 に割付）は、本 PR のマージで済む。`M50-03` で二重に書かないよう指示書から外すかは設計卓の判断

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。**最重要は §1-1（言語のコードと推定の対応）と §1-4（`ja` で空文字のキーの扱い）。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 言語のコードと推定の対応（`DES-002` §5.4 ・`REQ-001` NFR307）

- 言語は 5 つ＝`ja` ・`en` ・`zh-Hans` ・`zh-Hant` ・`ko`（`web/src/lib/language.ts` の `SUPPORTED_LANGUAGES`）
- コードは保存値（台帳 #14 `ui-language-v1`）と `<html lang>` にそのまま使う
- 推定 ・保存値の読み取りは `normalizeLanguage` 1 本で行う。大小 ・`-`／`_` は問わない

| 入力（ブラウザの言語 ・保存値） | 言語 |
|---|---|
| `zh-Hans*`（`zh-Hans-HK` 等。文字体系の指定は地域より優先） | `zh-Hans` |
| `zh-Hant*` | `zh-Hant` |
| `zh-TW` ・`zh-HK` ・`zh-MO` | `zh-Hant` |
| `zh-CN` ・`zh-SG` ・`zh-MY` ・地域なしの `zh` ・そのほかの `zh-*` | `zh-Hans`（**推測**：§3-2） |
| `ko` ・`ko-*` | `ko` |
| `ja*` ／ `en*` | 従来どおり |
| それ以外 | `en`（従来どおり） |

- 決まる順は従来どおり。(1) 保存した言語 → (2) `navigator.languages` の先頭から最初に対応するもの → (3) `en`。`fallbackLng` も `en` のまま
- 根拠は `web/src/lib/language.test.ts` の「M51-03 中国語 ・韓国語の推定」（19 の入力 → 期待の表）
- ⇒ `DES-002` §5.4 の「(2) `ja` ／ `en` で始まる最初のもの」を、5 言語と上の対応表に改めてほしい。`REQ-001` §1 の「i18n は日本語 ・英語のみ」と NFR307 は、5 言語へ改めてほしい

### §1-2 選択肢 ・言語名 ・ヘッダのバッジ（`DES-005` §4.1「言語切替」・§5.1 Step 2 ・§5.16 設定）

- ヘッダ ・設定画面 ・ウィザードの選択肢は、表 `LANGUAGE_META`（`language.ts`）から作る。並びは日本語 ／ English ／ 简体中文 ／ 繁體中文 ／ 한국어
- 言語名は全ロケールで各言語の自称（キー `settings.basic.languageJa` ・`languageEn` ・`languageZhHans` ・`languageZhHant` ・`languageKo`）
- ヘッダのボタンのバッジは `JA` ／ `EN` ／ `SC` ／ `TC` ／ `KO` にした。旧はコードを CSS で大文字にした `JA` ／ `EN`。**2026-11-05 に開発者が確定＝このままでよい**（SC ・TC は Noto ・Source Han 等で使われる慣用の略。KO は言語のコード〔KR は国のコード〕で、`JA` とそろう）
- ⇒ `DES-005` の 3 面に、選択肢が 5 つで言語名は自称であることを明文化してほしい

### §1-3 言語ごとの選び方（`DES-002` §5.4 ・`DES-005` の詳細 ・比較 ・ウィザード）

| 何 | `ja` | `en` ・`zh-Hans` ・`zh-Hant` ・`ko` |
|---|---|---|
| キャラ名（`characterDisplayName`）| `name_ja` | `name_en`（空なら `name_ja`） |
| キャラの並べ替え（`sortCharactersByLocale`）| `Intl.Collator("ja")` | 言語のコードの照合（キーは表示している名前） |
| キャラ固有状態の名前 ・選択肢 | `name_ja` ・`label_ja` | `name_en` ・`label_en` |
| キャラ固有状態の固定句 | その言語の辞書（`customStates.ts` の `LOCALE_DICTS` を 5 言語に） | 同左 |
| アプリ更新の一言（`pickAppUpdateHighlight`）| `highlightJa` を先に | `highlightEn` を先に（サーバは日英の 2 つだけ） |
| 初回ウィザードの Step 4 の初期選択（未初期化のときだけ）| config の既定 | SRK |

- 判定は `usesEnglishDataNames(lang)` 1 本に寄せた
- 言語が無い ・対応しない値は、従来どおり日本語の値になる（呼び手の既定を変えないため）
- アプリ更新の一言を英語にしたのは、指示書の 11 か所の外である（`features/app-update/highlight.ts`）。§9.4-2 (a) と揃えた
- ⇒ `DES-002` §5.4（または `DES-005` の該当面）に、この表を明文化してほしい

### §1-4 `ja` で空文字のキーの扱い（`DES-006` §11.3）

- `ja` で空文字の 49 キーは、3 言語ではすべて訳文を持つ
  - 中身は `errors.val` 16 ・`errors.valDetail` 14 ・`errors.api` 16 ・`preset.builtin.*.name` 3
  - 空文字の意味は「サーバの文面 ／ DB の名前をそのまま出す」である。3 言語では日本語のサーバの文面と DB の名前を出さない
- 値を差し込むもの（`errors.valDetail.*` 等）は、en と同じ差し込みの名前を持つ。値は今の `VAL_PATTERNS` がサーバの文面の ASCII の部分から取る（言語に依らない）
- ⇒ `DES-006` §11.3 の「`ja` の値は空文字＝サーバの文面。`en` だけ汎用の訳文」を、「空文字を持つのは `ja` だけ。ほかの 4 言語は汎用の訳文と差し込み」に改めてほしい
- 3 言語に空文字が無いことは `locales.test.ts` の「%s に空文字の値が無い」が見る

### §1-5 CJK の表示（`DES-002` §5.4 または `DES-005` の共通）

- `<html lang>` は言語のコードそのもの
- `web/src/index.css` に `html:lang(zh-Hans)` ・`(zh-Hant)` ・`(ko)` のフォントの並びを置いた。ja ・en は指定なしのまま
  - zh-Hans: `"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", "Noto Sans SC", sans-serif`
  - zh-Hant: `"Microsoft JhengHei", "PingFang TC", "Noto Sans CJK TC", "Noto Sans TC", sans-serif`
  - ko: `"Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans CJK KR", "Noto Sans KR", sans-serif`
- 書き出し（PNG ・PDF）にも同じ並びを入れた（`features/combo-io/export-layout/fontFamily.ts`。ja ・en は従来の日本語向けの並び）。指示書の 11 か所の外である。2 か所を同じに保つ旨を両方のコメントに書いた
- フォント名は一次情報で確かめた（Microsoft の font list ・Apple の Pages の推奨フォントのページ ・notofonts/noto-cjk）
- フォントは同梱しない
- ⇒ 設計書に、言語ごとのフォントの並びを OS のフォント名で持つことを明文化してほしい

### §1-6 見張り（`DES-002` §5.4 の「見張り」の行）

| 見張り | 形 |
|---|---|
| `web/src/locales/locales.test.ts` | 5 言語のキー一致（ja 基準で双方向）。3 言語は空文字なし。差し込みの名前 ・`Trans` の部品が基準（en。en が空なら ja）と同じ。言語名は全ロケールで自称。陽性対照つき |
| `web/src/locales/no-kana-in-cjk.test.ts`（新規）| 3 言語にかな（U+3040–30FF ・U+31F0–31FF ・U+FF66–FF9F）が無い。例外の表は 0 件 |
| `web/src/locales/referenced-keys.test.ts` | コードが参照するキーを 5 言語で見る（`Record<AppLanguage>`） |
| `web/e2e/m51-03-cjk-languages.spec.ts`（新規）| 3 言語 × 一覧 ・エディタ（全タブ）・設定 ・ウィザードの Step 1〜4 にかなが残らない。`<html lang>` を見る。韓国語を選んで再読み込みしても保たれる |
| `scripts/locale-merge.mjs`（新規の道具）| 3 言語のロケールへ訳文を入れる。キー ・空でない ・差し込み ・部品 ・かな ・ja との一致を書く前に確かめ、1 つでも当たれば何も書かない。ja ・en は受け付けない |

- ⇒ `DES-002` §5.4 の見張りの行に、かなの見張り（中国語 ・韓国語）と道具を足してほしい

---

## §2 契約・設計に反する独自判断

なし。

---

## §3 製造の判断

### §3-1 開発者へ確認して確定した点

| 点 | 決定 |
|---|---|
| §9.4-1 言語のコード | (a) `zh-Hans` ・`zh-Hant` ・`ko` |
| §9.4-2 キャラ名 ・キャラ固有状態 | (a) 英語名（アプリ更新の一言も英語に揃えると Plan で示して承認） |
| §9.4-3 初回の既定のプリセット | (a) SRK |
| §9.4-4 本数 | (a) 1 本 |
| 訳文の正しさ（Plan の後・2026-11-05 の対話） | **開発者は中国語 ・韓国語が分からないため、訳文の正しさは評価しない。⇒ その旨を文書に書く必要がある**（開発者の発言。`D-1192`「訳文の質は求めない」を、利用者に見える文書へ明記する話へ広げたもの）。書く先と原稿は §4-1 の `cjk-translation-not-evaluated-notice` |
| 手動確認（§7.1-3。2026-11-05） | (a)(b)(d) 問題なし。(c) は目視（簡体 ・繁体の見た目が違うことを確認。Rendered Fonts は未確認）。**(a) で韓国語のナビ「Punish 검색」の英語混じりを指摘され、開発者が「格ゲー用語に直す」を選んだ** ⇒ 「確定反撃」の訳語を ko「확정 반격」・zh-Hans「确定反击」・zh-Hant「確定反擊」へ、Punish Counter を ko「Punish Counter」・zh「惩罚反击」／「懲罰反擊」へそろえた（45 キー。ko の「펀치 카운터」＝誤訳も直した）。詳細は完了報告 §8.1 |

### §3-2 推測で進めた点

- **地域なしの `zh` ・地域の分からない `zh-*` は `zh-Hans`**：話者の多い側。Plan の未決事項に推奨案として示したが、回答は無かった
- **ヘッダのバッジ `SC` ／ `TC` ／ `KO`**：Plan の推奨案は CJK の 1 字（`简`／`繁`／`한`）だったが、実装中に ASCII へ変えた
  - 変えた理由は、コードに CJK の字を直書きすると `check-ui-japanese-literals.sh` の床（0）に当たるため
  - 利用者の目に触れるため、開発者に確かめる（レビュー 中-1）
- **訳文**：8 組に分け、fresh なサブエージェントが ja ・en を入力にして作った（質は求めない＝`D-1192`）
  - 繁体の 1 組は、サブエージェントが簡体から OpenCC（s2twp）で変換した（サブエージェントの scratchpad の中だけ。本リポジトリの依存ではない）
  - `en` で空文字の `controller.attack.*.subLabel` 6 件は、ja（弱P 等）を元に訳した
- **`MoveEditGrid.tsx:392` の `localeCompare(…, "ja")` は直していない**：並べる値の多くは技のデータ（日本語）のため
- **ウィザードの E2E は Step 1〜4 まで**：英語の Step 1〜8 は `M51-02c` の spec が見ている。3 言語の目的（言語の推定 ・選択肢 ・既定のプリセット）は Step 4 までで足りる

---

## §4 設計担当が未把握の残課題・申し送り

### §4-1 followup の候補（設計卓が本表へ足すかを決める）

| スラッグ案 | 何が起きるか | 根拠 | 割付の候補 | 新規/更新 |
|---|---|---|---|---|
| `locale-keys-need-three-translations` | UI のキーを足すたびに、ja ・en に加えて 3 言語の訳文が要る（キー一致の検査が赤になる）。中国語 ・韓国語のロケールは JSON を直接編集せず `scripts/locale-merge.mjs` を通す決まりは、今は `language.ts` の冒頭とテストのコメントにしか書かれていない。★言語を足すときは `.github/betterleaks.toml` の抑制 3 番（i18n の文言）のパスにも足すこと（M51-03 の PR で `generic-password` に 14 件当たり secret-scan が赤になった） | レビュー 中-3。`web/src/locales/locales.test.ts` の「ja のキーはすべて %s に存在する」 | 指示書の書き方（playbook の i18n の節）・`web/CLAUDE.md` | 新規 |
| `cjk-game-term-glossary` | SF6 の用語（確定反撃 ・Punish Counter ・Drive Rush ・ジャストパリィ等）の言語ごとの訳語の表が無い。訳文をキーごと ・組ごとに作ると訳語がばらつく。手動確認で「確定反撃」が ko 3 通り ・zh 2 通り、Punish Counter が ko 2 通り（うち「펀치 카운터」は誤訳）に割れていたのを見つけ、そろえた（完了報告 §8.1） | 開発者の手動確認（2026-11-05） | `locale-keys-need-three-translations` と一緒に（訳語の表を `scripts/locale-merge.mjs` の確認に足す ・または指示書の訳文の手順に添える） | 新規 |
| `ui-literal-check-hangul` | `check-ui-japanese-literals.sh` は日本語の文字の範囲だけを見る。ハングルの直書きは数えない。中国語の直書きは漢字が範囲に入るので数える（簡体 ・繁体だけの字形の字は除く） | 指示書 §4.6。`scripts/check-ui-japanese-literals.sh:110` の `JA` | 改善レーン | 新規 |
| `cjk-translation-not-evaluated-notice` | **開発者の要求（2026-11-05）＝中国語 ・韓国語の訳文の正しさは評価しない旨を文書に書く。** 今の文書はどれも 5 言語を前提にしていない。(1) `README.md:25` は「英語対応（一部対応済み）」のまま（`README.en.md:25` も「English support (partially available)」のまま）。(2) 利用者向けマニュアル `docs/usermanual/tacpendium-readme.html:219` のウィザードの説明は「日本語か English です」で、5 言語になって失効している。(3) 配布物の `docs/usermanual/dist-readme.txt` は言語に触れていない（足すかは設計卓の判断）。**書く中身の原稿**：「中国語（簡体 ・繁体）・韓国語の画面の訳文は機械（AI）で作りました。開発者はこの 3 言語を読めないため、訳文の正しさは評価していません。誤りに気づいたらお知らせください。」報告の受け口の案は (a) README ・マニュアルに「GitHub の issue へ」と書く ／ (b) 設定画面の言語の欄の下に 1 行の注記とリンク（UI を足すなら `DES-005` の改訂）| 開発者の発言（本書 §3-1）・`D-1192` ・指示書 §7.4 | README ・マニュアルの保守（設計卓。マニュアルの版上げを伴う）。(b) を採るなら画面のサブ | 新規 |
| `locale-static-import-size` | 5 言語のロケール（3 言語で約 350KB。圧縮前）を `i18n.ts` ・`customStates.ts` が静的に import する。使わない言語も最初の束に入る。単一バイナリの LAN アプリのため許容したが、言語を増やすなら遅延読み込みを検討する | レビュー 低-5（不採用。理由＝配る束の大きさの要件が無く、遅延読み込みは i18n の初期化の形を変える設計の変更） | 任意 | 新規 |
| `moveeditgrid-collation-ja` | `features/moves/MoveEditGrid.tsx:392` の並べ替えは `localeCompare(…, "ja")` 固定。技のデータの列は正しいが、訳したラベルで並べる列は中国語 ・韓国語 ・英語でも日本語の照合順になる | §3-2。レビュー 低-5 | 任意 | 新規 |
| `header-language-badge-ascii` | **閉じてよい（2026-11-05 に開発者が「SC ／ TC ／ KO のままで OK」と確定）。** 以下は確定前の記述: ヘッダのバッジが `SC` ／ `TC` ／ `KO`（§1-2）。CJK の字にしたいなら、略号を訳のキー（自称）へ移す形にすれば床に当たらない | §3-2。レビュー 中-1 | 開発者の確認の結果しだい | 新規 |

### §4-2 手動確認（§7.1-3）

- (a)〜(d) は 2026-11-05 に開発者が実施した（結果は §3-1 の「手動確認」の行 ・完了報告 §8）。(c) の Rendered Fonts は未確認のまま
- この環境には CJK のフォントが WenQuanYi Zen Hei しか無い。⇒ 字形の差は観測できず、`lang` ごとに `font-family` の指定が替わることだけを確かめた（完了報告 §6.1）
- (c) の字形は開発者が実機の目視で確かめた（簡体 ・繁体の見た目が違う）

### §4-3 リリースノートの原稿（1 行）

- 画面の言語に中国語（簡体 ・繁体）と韓国語を足しました。ブラウザの言語が中国語 ・韓国語ならその言語で始まり、画面上部のアイコン ・設定 ・初回ウィザードから選べます（中国語 ・韓国語の訳は機械で作っており、開発者は正しさを確かめていません。誤りがあればお知らせください。技の表記 ・プリセットの別名 ・タグ名は日本語のままです）。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 46e5654 67c2e29 -- migrations internal cmd docs/design docs/handover` は空
- `ja.json` ・`en.json` は言語名の 3 キーの追加だけ（`+3` ・既存の値の変更 0）
- 既存の E2E は `ja-JP` ・`en-US` のまま全数緑（完了報告 §5）
- 台帳 #14 のキー ・形は不変（値の集合を書き足しただけ。`check-browser-storage-keys.sh` は違反なし）
- `check-ui-japanese-literals.sh` は印の無い行 0 のまま（印の床 43 も不変）
- `.github/` は、PR #429 の CI「Security - secrets」（betterleaks 1.8.1）の是正で `.github/betterleaks.toml` の抑制 3 番（i18n の文言）のパスへ `zh-Hans.json` ・`zh-Hant.json` ・`ko.json` を足しただけ（他の抑制 ・規則は不変。原因は 3 言語のキー名が Password で終わる文言＝ko 6 ・zh-Hans 4 ・zh-Hant 4 の計 14 件。完了報告 §11）

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] `REQ-001` §1「i18n は日本語 ・英語のみ」と NFR307「日本語 ・英語の 2 言語」を 5 言語へ（`D-1192`）
- [ ] `REQ-001` NFR307 を 5 言語へ改めるとき、**中国語 ・韓国語の訳文の正しさは評価しない**ことを注記する（`D-1192` ＋ 2026-11-05 の開発者の発言＝§3-1）
- [ ] `REQ-001` FR202 の「多言語対応は UI ラベルのみ（NFR307）」の参照先の文言を確認
- [ ] `DES-002` §5.4 の冒頭「日本語 ・英語の 2 言語」を 5 言語へ。§1-1 の推定の対応表 ・§1-3 の選び方の表 ・§1-5 のフォントの並び ・§1-6 の見張り
- [ ] `DES-005` §4.1 共通ヘッダ「言語切替」・§5.1 Step 2 ・§5.16 設定の言語の選択＝選択肢 5 つ ・自称 ・バッジ（§1-2）
- [ ] `DES-005` §5.1 Step 4 の初期選択＝英語 ・中国語 ・韓国語は SRK（§1-3）
- [ ] `DES-006` §11.3＝空文字を持つのは `ja` だけ（§1-4）
- [x] `web/CLAUDE.md` §1 #14 は製造が値の集合を書き足し済み。**`CHANGE-291` の番号は `1e670db`（開発者のコンフリクト解消）で書き込み済み**＝followup `ui-language-ledger-row-14-change-291` は本 PR のマージで済む（ヘッダの注）
- [ ] README ・利用者向けマニュアルへ「訳文の正しさは評価していない」旨と 5 言語の記載（§4-1 `cjk-translation-not-evaluated-notice`。マニュアル L219 の失効も直す）
- [ ] followup `m51-03-language-touchpoints` を閉じる（指示書 §10）
- 番号は起票時に registry で採番。マイグレは無い

---

## §7 教訓（retrospective 行き）

**親は本節を読まなくてよい**（宛先は `retrospective-log` へのバッチ反映。実施は設計担当）。

- **言語のコードに文字体系（`zh-Hans`）を使うなら、主タグだけを見る正規化は使えない。** 「`split("-")[0]` で寄せる」形は 2 言語の間は正しく見えるが、`zh-Hans` ・`zh-TW` を同じ `zh` に潰す。言語を足す指示書は、正規化の関数を触る箇所として名指すとよい（設計卓の 11 か所の一覧に無かった）。
- **「`en` で始まらなければ日本語」という二択の判定は、関数ごとに複製されていた**（`character-sort` ・`customStates` ・`highlight` の 3 か所）。言語を増やすときは、まず判定を 1 本（表 ＋ 関数）へ寄せてから、各所を置き換えると漏れない。
- **大量のロケールを訳すときは、名前空間の組ごとに fresh なサブエージェントへ並列で作らせ、書く前に検査する道具を通すと、1 回で通る。** 道具の検査は差し込みの名前 ・部品 ・かな ・キーの集合である。8 組 × 3 言語が、手戻り 0 で入った。
- **Write ツールで書いた正規表現の `\uXXXX` は、ファイルでは文字そのものになることがある。** 後から文字列置換で直すときは、エスケープではなく実際の文字で探すこと（取り込みで 1 度空振りした）。
