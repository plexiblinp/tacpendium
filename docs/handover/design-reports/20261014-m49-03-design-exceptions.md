# 設計伝達レポート（例外レポート） — `M49-03`（更新通知に「目玉の一言」を出す）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-14。`/implement_plan_full M49-03` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M49-03-update-notice-highlight.md` v1.0.0 |
| 実装コミット | ブランチ **`claude/m49-03-update-notice-highlight`**（push 済み。**detached HEAD に積み、`git branch` でラベルした**＝§4-1）。着手基点 `597f937`。実装 5 コミット（`0a2c513` ・`36d3bd6` ・`81cb673` ・`061f155` ・`258a551`）＋ 取り込み `2508086` ＋ docs |
| 関連 | 完了報告 `docs/progress/M49-03-completion-report.md` ／ レビュー `docs/progress/m49-03-review.md` |
| レビュー集計 | 高 0 / 中 2 / 低 5 / 質問 1 ＝ 全 8 件。採用 6（中-1 ・中-2 ・低-1 ・低-3 ・低-4 ・低-5）／ 不採用 1（低-2）／ 質問 1 は回答（変更なし）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE **要る**（§6 に原稿）／ マイグレ 0 本 ／ 新規依存 0 ／ `docs/design/` ・`followup-backlog.md` の差分 0 |
| 通信 | **変えていない**（取得先 ・回数 ・送るもの ・ヘッダ不変。同じ 1 回の応答の `body` を読むだけ） |
| Plan の承認 | 2026-10-14。§9.4 は 3 点とも設計卓の推しのとおり（(a) HTML のコメント ／ (a) 日本語と英語 ／ 60 文字） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §1-1（印の行の書式）と §1-3（API の応答）。** どちらも CHANGE の反映の材料になる（§6）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 印の行の書式（`internal/service/appupdate/highlight.go`）

```
<!-- highlight-ja: 新キャラ アルジュンに対応 -->
<!-- highlight-en: Adds support for the new character Arjun -->
```

| 規則 | 根拠 |
|---|---|
| 1 行ずつ `^\s*<!--\s*highlight-(ja\|en)\s*:(.*?)-->\s*$` を当てる（`\r` は落とす）。**行全体が印のときだけ**採る。文の途中のコメントは採らない | `highlight.go:43` ・`:54` ／ `TestParseHighlights`「文の途中のコメントは印ではない」 |
| 言語の名前は小文字の `ja` ／ `en` だけ。`JA` ・`fr` 等は印ではない | 同「大文字の言語名・知らない言語は印ではない」 |
| 同じ言語が複数あれば**最初の行**を採る。**ただし一言が空の印は無いものと同じで、後ろの行を採る** | 同「同じ言語が 2 行なら最初の行」「空の印の後ろの行を採る」 |
| **コードフェンス（```` ``` ```` ・`~~~`）の中の行**は採らない。取り込んだ一言が `-->` を含む行（1 行にコメントが 2 つ）も採らない | 同「コードフェンスの中の印は採らない」「1 行に --> が 2 つある行は採らない」（レビュー低-1 の取り込み） |

⇒ `DES-002` §11（リリースの本文）に、原稿の先頭に置ける**印の行の書式**を明文化してほしい。

### §1-2 本文に運ばれる形（§3.3-2）

- `scripts/generate-release-notes.sh` の `generate_with_changes` は原稿を `cat -- "$f"` でそのまま先頭に置く（フィルタなし）。`release.yml` は `gh release create --notes-file` で渡す。⇒ **HTML のコメントは API の `body` に生のまま残る**（ページでは描かれない）。
- 実走: `bash scripts/generate-release-notes.sh --changes <原稿> v0.0.0-m4903` で EXIT=0。出力の先頭 2 行が印の行のまま。**スクリプトは変えていない。**
- 注意: **印の行だけの原稿は `check_changes` を通る**（空白ではない）が、ページの「変更点」が空に見える。runbook に書いた。

### §1-3 API の応答（`GET /api/notices/app-update` ・`POST …/check`）

**足したフィールド**（`internal/api/notice/app_update.go:41-42`）: `highlightJa` ・`highlightEn`（string ・`omitempty`）。

**実 DTO**（`POST /api/notices/app-update/check` の実行結果を `json.MarshalIndent` したもの。キーは map のため辞書順。偽の GitHub に一言 2 つを含む本文を返させた）:

```json
{
  "checkedAt": "2026-10-14T01:56:18.578472287Z",
  "currentVersion": "0.2.0",
  "enabled": true,
  "highlightEn": "Adds support for Arjun",
  "highlightJa": "新キャラ アルジュンに対応",
  "latestVersion": "0.3.0",
  "releaseUrl": "https://github.com/plexiblinp/tacpendium/releases/tag/v0.3.0",
  "updateAvailable": true
}
```

**エラー契約の全行**: **変わらない**（`CHANGE-261` のまま）。
- GET: 200 ／ 告知ファイルの IO 失敗は 500。
- check: 200（失敗も 200 ＋ `checkError`）／ 切られていれば 409 ／ それ以外は 500。

**一言が読めないことは新しいエラーにならない。** 本文が無い ・`null` ・数値 ・空 ・印なし ・空の印のどれでも 200 で、通知は今のまま（`TestCheckNow_HighlightMissingOrUnreadableKeepsNotice` の 6 通り）。

**母集団の述語**: 一言は、**`updateAvailable` が true のとき**に限り、**本文に書かれた言語だけ**出る。
- 最新である（版が同じ）ときは、本文に一言があっても出さない（`TestCheckNow_HighlightFollowsVersion`）。
- 確かめ直すたびに丸ごと入れ替わる。印の無い新しい版では消える。
- 失敗した確かめ直しは、前の一言を消さない（`TestCheckNow_FailureKeepsLastHighlight`）。

**持たせなかった分岐**:
- **一言だけを取る経路は無い。**
- **一言を「読めなかった」ことを示すフィールドも無い**（`checkError` にも出さない）。
- **本文の全文は応答に載らない**（サーバも持たない。`release.Body` は取り出しの後に捨てる）。

**`body` の受け方**（`service.go:286` ・`:290`）: `json.RawMessage` で受け、文字列として読めなければ一言なしにする。`string` で受けると、型違いの本文で応答全体の解釈が失敗し、`bad_response` で通知まで止まるため。

⇒ `DES-002` §4.2 の GET ・check の行の「応答＝…」に、`highlightJa` ・`highlightEn`（`updateAvailable` のときだけ、書かれた言語だけ）を足してほしい。

### §1-4 検証（`sanitizeHighlight` ・`highlight.go:91`）

1. 壊れた UTF-8 を落とす。
2. 制御文字（`unicode.IsControl`。改行 ・C1 を含む）と、双方向の書式制御を除く。書式制御は次のもの（`isBidiControl` ・`:111`）。
   - 埋め込み ・上書き: U+202A–202E
   - 分離: U+2066–2069
   - マーク: LRM U+200E ・RLM U+200F ・ALM U+061C
3. 前後の空白を落とす。
4. **60 rune**（`HighlightMaxRunes` ・`:37`）を超えたら **59 rune ＋ `…`** に切る。

- **HTML ・Markdown は解釈しない**（`<b>太字</b>` ・`**強調**` は文字のまま）。
- **限界**: rune で数えるため、絵文字の ZWJ 連結 ・結合文字の途中で切れうる（godoc に明記。レビュー低-2）。

⇒ `DES-002` §10.1 の表に「本文から読むもの＝印の行の一言だけ（上の検証つき）」の行を足してほしい。

### §1-5 保持（告知ファイルは変えていない）

- 一言は**メモリの結果**（`result.highlights`）に持ち、`Status()` が `UpdateAvailable` のときだけ写す（`service.go:246` ・`:319`）。
- **`.app-update-notice.json` の形は変えていない**（`{collapsedVersion, at}` のまま。一言は書かない）。
- `TestStatus_LegacyNoticeFileStillWorks` が次を固定している。
  - 旧い形のファイルで畳みが効き、一言も載る。
  - 畳み直しても、一言はファイルに書かれない。
- 再起動の後は、最初の確認まで一言は無い（版の結果と同じ）。

⇒ `DES-002` §6.1 は**変更不要**（「一言は持たない」と書くかは設計卓の判断）。

### §1-6 表示の面と文言（`DES-005` §5.2 ・§5.4 ・§5.16）

| 面 | 置き場 | 文言 |
|---|---|---|
| 大きいバナー（ホーム ・コンボ一覧） | 見出しの下の 1 段落 | 「主な変更: 〈一言〉」（en「Highlights: 〈一言〉」） |
| 畳んだ灰色の 1 行 | 「新しい版 x.y.z があります」の後ろ（`gap-x-2` の間） | 〈一言〉だけ |
| 設定画面の版の横 | 「新しい版 x.y.z があります」の後ろ（畳んでいれば灰色） | 〈一言〉だけ |

- 言語は画面の言語の一言を選び、無ければもう一方を出す（`pickAppUpdateHighlight`。`en` で始まれば英語、それ以外は日本語を先に見る）。**どちらも無ければ要素を出さない**（空の枠 ・余白なし）。
- **React のテキストとして描く**（`dangerouslySetInnerHTML` なし）。**一言は i18n の補間に通さない**（`escapeValue: false` のため）。ラベルだけをキー `appUpdate.highlightLabel` にした（`ja.json:139` ・`en.json:139`）。
- 文言の正本は `web/src/locales/*.json`。

⇒ `DES-005` §5.2 の更新通知のバナーの注記と、§5.16 の版の行の注記に、一言の置き場と言語の選び方を足してほしい。

### §1-7 E2E の偽の GitHub

`web/e2e/support/fake-github.mjs` の `POST /__control` に `body` を任意で足せるようにした。渡したときだけ `body` を返し、渡さなければ M49-02 と同じ応答を返す。⇒ `SUPP-001` に偽の GitHub の操作が書かれていれば、そこに 1 語足す（無ければ不要）。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 確定 |
|---|---|
| §9.4-1 印の行の形 | (a) HTML のコメント（AskUserQuestion で開発者が選択 ・2026-10-14） |
| §9.4-2 言語 | (a) 日本語と英語の両方 |
| §9.4-3 上限 | 60 文字 |
| ブランチ | 開発者の指示「claude/ブランチはあなたの方で用意して進めてもらえますか？」。`switch` は deny のため、`git branch` でラベル → detached HEAD にコミット → `git branch -f` で進めて単一形で push（§4-1） |

### 3-2 推測で進めた点（指示書 §9.2）

- フィールド名 `highlightJa` ・`highlightEn`、ラベル「主な変更:」・「Highlights:」、省略の印「…」、testid（`app-update-banner-highlight` ・`app-update-compact-highlight` ・`app-update-settings-highlight`）。
- `body` を `json.RawMessage` で受けた（§1-3）。
- 双方向の書式制御 ・マークも除いた（`unicode.IsControl` の外）。ZWJ 等のほかの書式文字は残した（絵文字を壊さないため）。
- 空の印は無いものと同じに扱う。コードフェンスの中 ・`-->` が 2 つある行は採らない。
- **畳んだ 1 行と設定画面の一言にはラベルを付けていない**（Plan に置き場を逐語で書いて承認された。レビュー質問-1）。**区切りの記号やラベルを足すかは好みの決め手**であるため、開発者が実画面で見て判断する点とした。**⇒ 2026-10-15、開発者が実画面で確かめ「見た目問題なし」と回答した（このままで確定）。**

## §4 設計担当が未把握の残課題・申し送り

### §4-1 （既存の候補と同型）`cloud-session-starts-on-main-without-claude-branch`

- 本セッションは **detached HEAD**（`HEAD detached from refs/heads/main` ・`597f937`）で始まり、`claude/` ブランチが無かった。
- `M52-04` ・`M52-05` は「`main` のまま」で始まったが、本件は detached。型は同じ（クローン直後に作業ブランチが無い）。
- 経過:
  - `git switch -c` は settings の deny で拒否された。
  - `git push -u origin HEAD:refs/heads/…` は `pre-push-guard.sh` が拒否した（refspec 形）。
  - `git push … | tail` も拒否された（複合コマンド）。
  - 単一形 `git push origin claude/m49-03-update-notice-highlight` は通った。
- **更新**: M52-05 の §4-1 で候補に挙がった行へ「detached HEAD の形でも起きる（M49-03）」を足してほしい。新規登録なら M52-05 §4-1 の内容と合わせて 1 行でよい。

### §4-2 （新規の候補）`write-tool-unescapes-unicode-escapes-in-source`

- **何が起きたか**: Go のソースに `'\u202A'` ・テスト入力に `"\u202E"` とエスケープで書いたつもりが、**生の双方向制御文字**としてファイルに入っていた（`highlight.go` 96 行 ・`highlight_test.go` 79 行）。
  - Trojan Source の型であり、範囲の境界を目で確かめられない。
  - **`go test` ・`gofmt` ・`go vet` はすべて緑だった。** レビュアーが検出した（中-1）。
- **根拠**: レビュー `docs/progress/m49-03-review.md` 中-1。取り込み `2508086`（範囲は数値 `0x202A` 等で、テスト入力は `\u` エスケープで書き直した。Python で 1 文字ずつ確かめ、0 件）。
- **割付の候補**: 改善レーン。リポの `*.go` ・`*.ts(x)` に、生の双方向制御文字（U+202A–202E ・U+2066–2069）が無いことを見る検査は安い（`grep -P` または Python）。
- **新規登録**。

### §4-3 （申し送り）表示の確かめは次のリリース

- 一言が画面に出るのは、本サブを載せたリリースより**後の版**の原稿に一言を書いたときである（指示書 §10）。
- 本物の GitHub の `releases/latest` の `body` に印の行が生で残ることも、そのときに確かめる（チェックリスト N-3）。
- **新規登録は不要**。既存の `update-notice-highlight-line` を閉じる手番で、「表示の確かめは次の次のリリース」と注記すれば足りる。

### §4-4 レビュー指摘の繰越

- **低-2（不採用）**: 書記素の途中で切れうる。直すには依存を足すか、自前で書記素を分割する必要がある。60 文字を超えたときだけ起きる。godoc ・runbook に上限を明記した。**登録は不要**と判断する。

## §5 参考（触れていない＝不変の証跡）

- `git diff 597f937 -- migrations/ docs/design/ docs/handover/followup-backlog.md go.mod go.sum web/package.json` は空。
- `scripts/generate-release-notes.sh` ・`.github/workflows/release.yml` は不変（運ばれる形を実走で確かめただけ）。
- `internal/infra/datadir/app_update_notice.go` は不変（告知ファイルの形）。
- 送るものの不変は、`TestRequest_SendsOnlyTheVersionQuery`（Go）と M49-02 E2E test 3（ヘッダ）が緑のまま固定している。
- 問い合わせの回数は `TestCheckNow_HighlightsFromSameResponse` が固定している（1 回のまま ・`Status` は外へ出ない）。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

**番号は起票時に registry で採番。** マイグレの新規作成は無い。

- [ ] **`DES-002` §4.2** の GET `/api/notices/app-update` ・POST `…/check` の「応答＝」に `highlightJa` ・`highlightEn` を足す。
  - 意味: 最新の版の目玉の一言。`updateAvailable` のときだけ、書かれた言語だけ出る。プレーンテキストで 60 文字まで。
  - エラー契約は不変。一言が読めなくても 200 で、通知は今のまま（§1-3）。
- [ ] **`DES-002` §10.1** の表に「本文から読むもの」の行を足す。
  - 同じ 1 回の応答の `body` から印の行だけを読む。本文は持たない。
  - 検証は §1-4 のとおり。
  - 「送るもの」「いつ」は不変と明記する。
- [ ] **`DES-002` §11.2**（リリースページの本文＝原稿 ＋ 生成物）に、原稿の印の行の書式を足す（§1-1）。runbook §3 が手順の正本。
- [ ] **`DES-002` §6.1** は不変（任意で「一言は告知ファイルに持たない＝メモリ」の 1 文）。
- [ ] **`DES-005` §5.2 ・§5.4** の更新通知のバナーの注記に足す。
  - 大きいバナー: 見出しの下に「主な変更: 〈一言〉」。
  - 畳んだ 1 行: 版の文の後ろに〈一言〉。
  - 言語の選び方と、無ければ出さないこと。
  - React のテキストで描くこと。
- [ ] **`DES-005` §5.16** の版の行（(1)）に足す。「新しい版 x.y.z があります」の後ろに〈一言〉（畳んでいれば灰色）。
- [ ] **`SUPP-001`**: 偽の GitHub の `POST /__control` が `body` を受けることを足す（記述があれば。§1-7）。
- [ ] 出典＝本レポート §1。as-built の根拠は実装 ・テスト（指示書からの転記ではない）。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **ソースに Unicode のエスケープ（`\u202A` 等）を書くとき、書き込みの道具が生の文字へ戻すことがある。見えない文字は、テスト ・`gofmt` ・`go vet` のどれも見ない。** ⇒ 制御文字 ・双方向文字の範囲を書くときは数値（`0x202A`）で書き、書いた後に 1 文字ずつ調べて生の文字が 0 件であることを確かめる。機構化するなら §4-2 の検査。
- **外から取った文字列を、言語ごとの表示の補間（i18n）に通さない。** このプロジェクトの i18n は `escapeValue: false` であり、補間に入れた時点で「React のテキスト」という保証の外へ出る。ラベルだけをキーにし、外の文字列は別の子テキストにする。
- **E2E の全数を回している最中に `web/src/` を編集しない。** Vite の開発サーバが生のソースを配っているため、走っている全数の結果に混ざる。新規の未参照ファイル ・テスト ・spec ・型だけの変更は安全で、部品の編集は全数の後に適用した（編集の内容は、先にスクリプトとして用意しておくと待ち時間を使える）。
