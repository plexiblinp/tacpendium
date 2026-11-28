# M49-03 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M49-03-update-notice-highlight.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M49-03-review-checklist.md` v1.0.0 |
| 着手基点 ・対象 | `597f937` → `7d65ecc`（7 コミット。detached HEAD） |
| レビュー日 | 2026-10-14 |
| 判定 | **§6 の重大はゼロ。** 完了承認を妨げる指摘は無い（中 2 件 ・低 5 件 ・質問 1 件） |

## 総評

最重要ゲートの 4 点はすべて満たしている。(1) 通信は増えていない。`fetch` の HTTP 呼び出しは 1 回のまま、ヘッダも変わらず、`release` 構造体に `body` を足しただけである。(2) 一言は React のテキストとして描かれ、`dangerouslySetInnerHTML` も i18n の補間も通らない。(3) `body` が無い ・`null` ・数値 ・空 ・印なしの 6 通りで、エラーにならず通知はそのまま出る。(4) 告知ファイルの形を変えずに一言をメモリに持たせたので、旧いファイルとの互換が構造の上で保証され、テストでも固定されている。`json.RawMessage` で受ける判断は、本文が文字列でないときに通知ごと止まるという §9.1 違反を先回りして防いでおり、的確である。指摘は 2 点に集まる。ソースに双方向の書式制御文字（RLO 等）が生のまま入っていること（中-1）と、完了報告 §5.5 に常設の検査の出力が貼られていないこと（中-2）である。

## 設計準拠性レビュー結果

### 項目別評価

| 項目 | 評価 | 所見 |
|---|---|---|
| §1.2-1 一言の書き方（印の行） | ◎ | Plan で選ばれた (a) の HTML コメントで実装した。`<!-- highlight-ja: … -->` ／ `<!-- highlight-en: … -->`。行全体が印のときだけ当たる |
| §1.2-2 取り出し（新しい通信なし） | ◎ | `check()` の中で、同じ `rel` の `bodyText()` を `ParseHighlights` に渡している。`TestCheckNow_HighlightsFromSameResponse` は問い合わせの回数を 1 と assert し、`Status()` が外へ出ないことも確かめている |
| §1.2-3 検証と保持 | ○ | 壊れた UTF-8 ・制御文字 ・双方向の埋め込みと上書き（U+202A–202E）と分離（U+2066–2069）を除き、TrimSpace してから 60 rune で切る（59 ＋「…」）。中-1（ソース表記）と低-2・低-3（端のケース）がある |
| §1.2-4 表示（言語の選び方） | ◎ | `pickAppUpdateHighlight` は画面の言語 → もう一方 → undefined の順に選ぶ。一言が無いときは要素ごと出さない |
| §1.2-5 リリースの手順 | ◎ | `public-release-runbook.md` §3 に、書式 ・例 ・上限 ・効き始める版 ・「印の行だけの原稿にしない」を 1 か所にまとめて書いた |
| §4.4 破壊確認 | ◎ | 取り出しの 1 行をコメントアウトし、Go の 5 テストが狙ったアサーションで赤くなった。代表 1 件を逐語で貼り、戻した後の `git status --short`（出力なし）と緑も貼ってある |
| §5 テスト要件 | ○ | 表の全行がそろっている。E2E は 2 本で、偽の GitHub を使う。低-5（部分一致のマッチャ）がある |
| §7.2 段 (ii) | ○ | Go ・Vitest ・E2E の全数は EXIT と件数がそろい、基準値 ＋ 足した本数と一致する。常設の検査だけ出力が無い（中-2） |
| §2.2 変更しないもの | ◎ | スキーマ ・マイグレ ・`docs/design/` ・`docs/handover/` ・`go.mod` ・`web/package.json` は差分 0。通信の先 ・`User-Agent` ・認証も変わっていない |

### チェックリスト §1 取り出し ・検証 ・保持

| 項目 | 判定 | 根拠 |
|---|---|---|
| 通信の先 ・回数 ・送るもの | **OK** | 差分にある HTTP の呼び出しは 0 件である（`service.go` の `fetch` は無変更）。既存の `TestRequest_SendsOnlyTheVersionQuery` と M49-02 の E2E test 3 は緑のまま |
| 印の行の形が §9.4-1 の選択どおりか ・§3.3-2 と合うか | **OK** | (a) を選んだ逐語が完了報告 §1.1 にある。`generate-release-notes.sh` の L246 は `cat -- "$f"` で原稿をそのまま運ぶことを確かめた。HTML のコメントは本文に残る |
| 制御文字 ・改行 ・上限 ・前後の空白 ・HTML のタグ | **OK**（ただし中-1・低-2・低-3） | `sanitizeHighlight` が担う。`TestParseHighlights` の 16 通りが、`<script>` ・`**` が文字のまま残ること、`\x00` ・`\x1b` ・`\u0085` ・RLO ・LRI が除かれることを固定している |
| 無い ・空 ・読めないときにエラーにならない | **OK** | `TestCheckNow_HighlightMissingOrUnreadableKeepsNotice` の 6 通り（`body` のキーが無い ・`null` ・数値 ・空文字 ・印なし ・空の印） |
| 旧い告知ファイル ・版で入れ替わる | **OK** | `TestStatus_LegacyNoticeFileStillWorks`（M49-02 の形のファイルで畳みが効き、一言が載り、畳み直してもファイルに一言が書かれない）。`TestCheckNow_HighlightFollowsVersion`（0.3.0 → 0.4.0 で入れ替わり、印の無い 0.5.0 で消え、最新の版では載らない） |

### チェックリスト §2 表示

| 項目 | 判定 | 根拠 |
|---|---|---|
| React のテキストとして描かれるか | **OK** | 3 か所とも `{highlight}` の子テキストである。`dangerouslySetInnerHTML` は差分にも `features/app-update/` にも無い。i18n は `escapeValue: false` だが、一言は補間に渡していない（ラベルのキーを別に足した）ので影響しない。Vitest と E2E の両方で `<b>` 要素が 0 であることを assert している |
| 言語の選び方 ・一言なしで今の表示 | **OK**（質問-1） | `highlight.test.ts` の 4 件と `AppUpdate.test.tsx` の 4 件。一言が無いときは `{highlight && …}` で要素も余白も出ない。畳んだ 1 行と設定画面にはラベルも区切りも無い（質問-1） |

### チェックリスト §3 テスト ・破壊確認 ・文書

| 項目 | 判定 | 根拠 |
|---|---|---|
| §5 の表のテスト ・E2E 1 本以上 ・本物の外へ出ない | **OK**（低-5） | E2E は `fake-github.mjs` が `body` を返す形に広げた。`body` を渡さなければ応答は M49-02 と同じ形のままである。`playwright.config.ts` は `workers: 1` なので、M49-02 の spec と状態を取り合わない |
| §4.4 の破壊確認と `git status --short` | **OK** | 完了報告 §4 |
| `public-release-runbook.md` の書式と例 | **OK** | §3 の原稿の段に足した |

### チェックリスト §4 全数 ・ドキュメント ・進捗ログ

| 項目 | 判定 | 根拠 |
|---|---|---|
| 段 (ii) の全数がコマンド自身の出力で貼られ、件数が基準値 ＋ 足した本数か | **軽微**（中-2） | Go は `make test-go-debug` で EXIT=0、FAIL 0、ok 71（基準値と同じ）。Vitest は 256 ファイル ・3357 件（＝255 ＋ 1 ・3349 ＋ 8）。E2E は 465 passed（＝463 ＋ 2）、✘ 0。いずれも合う。ただし **常設の検査は「19 本すべて EXIT=0」としか書かれておらず、出力が無い**（中-2） |
| スキーマ ・マイグレ ・`docs/design/` ・`followup-backlog.md` を変えていない | **OK** | `git diff --stat 597f937` は 19 ファイルで、その範囲に触れていない |
| 設計伝達レポート §6 に CHANGE の原稿があるか | **保留（Phase D）** | `docs/handover/design-reports/` に M49-03 のレポートはまだ無い。完了報告 §10 は手順どおりのプレースホルダなので、指摘しない。Phase D で作るときは、指示書 §7.4 の 6 項目（印の行の書式 ／ 本文に運ばれる形 ／ API のフィールド ／ 告知ファイルの形 ／ 表示の面と文言 ／ 上限）を §1 に書くこと |
| Plan の承認（§9.4）の引用 ・`progress-log.md` の索引行 | **OK** ／ **保留（Phase D）** | 3 点の選択の逐語が §1.1 にある。索引行はまだ無い。`check-progress-log-index.sh` は EXIT=1 で `m49-03` が無いと出る。§9 に「Phase D で追記する」とあるので工程どおりである |

### `git diff --stat 597f937` の確認（E-225）

新しく足した 5 ファイル（`highlight.go` ・`highlight_test.go` ・`highlight.ts` ・`highlight.test.ts` ・`m49-03-…spec.ts`）は、すべて `+` だけである。deletions の 9 行は既存ファイルの置き換え行で、中身は完了報告 §6 の説明（`release` 構造体 ・`useTranslation` の分割代入 ・import 行 ・`fake-github.mjs` の state ・`setFakeLatestRelease` の型）と一致する。消えたテストは無い。

### 段 (ii) の充足（`rules-work-map.md` §1.1 ・§2.4）

触った面は、Go のサービス層 ・API ・画面 ・E2E spec ・docs である。⇒ 段 (ii) として要るのは Go 全数（debug）・Vitest 全数 ・E2E 全数 ・常設の検査の全数（リリース系 5 本を除く）・`pnpm typecheck:e2e` である。最初の 3 つは EXIT と件数がそろっている。`typecheck:e2e` は EXIT=0 が貼られている。常設の検査だけ、コマンドごとの EXIT が無い（中-2）。

本レビューで自分でも回した（作業ツリーは変えていない。終わった後の `git status --short` は空である）。

```
go test -count=1 ./internal/service/appupdate/ ./internal/api/notice/  → ok / ok（GO EXIT=0）
go vet ./internal/service/appupdate/ ./internal/api/notice/            → VET=0
pnpm exec vitest run src/features/app-update                            → EXIT=0 / Test Files 2 passed (2) / Tests 21 passed (21)
check-artifact-integrity EXIT=0 / check-code-doc-refs EXIT=0 / check-import-order EXIT=0
check-enum-sync EXIT=0 / check-browser-storage-keys EXIT=0 / check-doc-refs EXIT=0
check-doc-inventory EXIT=0 / check-stop-discipline EXIT=0 / check-followup-backlog EXIT=0
check-derived-docs EXIT=0 / check-instruction-format EXIT=0 / check-playbook-index EXIT=0
check-public-snapshot EXIT=0 / check-third-party-attribution EXIT=0 / check-migration-license EXIT=0
check-go-test-count1 EXIT=0 / check-completion-report-md-emphasis EXIT=0 / check-md-emphasis EXIT=0
check-progress-log-index EXIT=1（NG: 作業 ID m49-03 が progress-log.md に現れない ＝ Phase D 待ち）
gofmt -l internal/service/appupdate internal/api/notice → 出力なし
```

## 設計準拠性以外の指摘事項

### 中-1 双方向の書式制御文字がソースに生のまま入っている（Trojan Source 型）

`internal/service/appupdate/highlight.go` L96 の `isBidiControl` は、rune リテラルの中に U+202A ・U+202E ・U+2066 ・U+2069 を**見えない文字のまま**書いている（`od -c` で `' 342 200 252 '` ・`' 342 200 256 '` ・`' 342 201 246 '` ・`' 342 201 251 '` を確かめた）。人が読むと `(r >= '' && r <= '') || (r >= '' && r <= '')` にしか見えない。`highlight_test.go` の「制御文字と双方向の書式制御を除く」のケースも、`"a\tb\x00c\x1bd\u202Ee\u2066f\u0085g"` に RLO（U+202E）と LRI（U+2066）を生で書いている。RLO は、それを含む行の残りをエディタやレビュー画面の上で逆向きに描かせる。

- **なぜ問題か**: このサブは「表示の並びを崩す文字を除く」ことを目的にしているのに、自分のソースへ同じ文字を持ち込んでいる。GitHub は PR の差分に「This file contains bidirectional Unicode text」の警告を出す。CVE-2021-42574 の型であり、レビューでは範囲の境界値を目で確かめられない（たとえば上端が U+202E なのか U+202D なのかが見えない）。リポジトリのソースツリー（`internal` ・`web/src` ・`web/e2e` ・`cmd`）で、生の双方向制御文字を持つのはこの 2 ファイルだけである（生成物 `web/e2e/.tmp/bin/` を除く）。
- **直し方**: `'\u202A'` ・`'\u202E'` ・`'\u2066'` ・`'\u2069'` のエスケープで書く。テストの入力も `\u202E` ・`\u2066` で書く。あわせて、範囲の両端（U+202A ・U+2069）もテストのケースに入れるとよい。今は U+202E と U+2066 しか通していない。

### 中-2 完了報告 §5.5 に常設の検査の出力が無い

§5.5 には `go vet` の EXIT しか貼られておらず、常設の検査は「1 回目（19 本すべて EXIT=0）」と書いてあるだけである。`rules-work-map.md` §2.4 は「緑とだけ書いて出力が無いものは、確かめていないものとして扱う」と定めている。指示書 §7.3 が名指しした `check-code-doc-refs.sh` も個別の行が無い。

- 本レビューで回し直したところ、`check-progress-log-index.sh`（Phase D 待ち）を除いてすべて EXIT=0 だった。⇒ 実害は確認されていない。ただし、報告の記録としては欠けている。
- **直し方**: Phase D で 2 回目を回すときに、`<検査名> EXIT=<n>` を 1 行ずつ（最低でも 1 本目の `check-artifact-integrity.sh` と `check-code-doc-refs.sh` は個別に）完了報告へ逐語で貼る。

### 低-1 印の行の正規表現は、同じ行にある後ろの `-->` まで一言として取り込む

`^\s*<!--\s*highlight-(ja|en)\s*:(.*?)-->\s*$` は非貪欲だが、末尾を `$` で固定しているため、`<!-- highlight-ja: A --> B -->` は `A --> B` を一言として採る。リリースページの側では最初の `-->` でコメントが閉じるので、` B -->` がページに見えてしまう。また、原稿のコードフェンスの中に書いた印の行の例も印として拾う（runbook の例を原稿へ写したときに起きうる）。どちらも原稿を書く人の誤りでしか起きず、出るのはプレーンテキストなので、安全上の問題は無い。

- **直し方の例**: 一言の部分に `-->` を許さない（`((?:[^-]|-[^-]|--[^>])*?)` のような形にするか、取り出した後に `strings.Contains(text, "-->")` なら捨てる）。それと、runbook に「コードフェンスの中の印も拾う」と 1 行書く。

### 低-2 60 rune で切るため、書記素の途中で切れうる

`runes[:HighlightMaxRunes-1]` は rune 単位で切る。結合文字や ZWJ でつないだ絵文字が 59 rune 目をまたぐと、崩れたグリフの後ろに「…」が付く。一言は 60 文字以内で書く運用（runbook）なので起きにくく、表示が崩れるだけで済む。持ち越してよい。

### 低-3 godoc と runbook が「同じ言語が複数あれば最初の行」の例外を書いていない

`highlight.go` のパッケージ側の注記（L21）と runbook は「同じ言語の行が複数あれば最初の行を採る」と書いている。実装は**空の印を飛ばし、次の空でない行を採る**（L58 のインライン注記と完了報告 §2.1 にはある）。新しく書いた記述どうしの不一致であり、失効した記述ではないので「低」に置く。godoc の箇条に「（空の印は無いものと同じ）」と足せば揃う。

### 低-4 双方向の「マーク」（U+200E ・U+200F ・U+061C）は残る

除くのは埋め込み ・上書き ・分離だけで、LRM ・RLM ・ALM は残る。マークは隣の中立文字の向きを変えるだけで、範囲を持たない。しかも一言は独立した `<span>` に入っている。⇒ 並びを崩す力は小さい。持ち越してよい。除くなら `isBidiControl` に 3 点足す。

### 低-5 E2E の大きいバナーの一言は部分一致で見ている（E-285）

`m49-03-update-notice-highlight.spec.ts` L58 は `toContainText(HIGHLIGHT_JA)` である。畳んだ 1 行と設定画面は `toHaveText` で完全一致を見ているが、大きいバナーだけが部分一致なので、末尾に何かが付いても緑のまま通る。`toHaveText(\`主な変更: ${HIGHLIGHT_JA}\`)` にすれば揃う（Vitest の側は `textContent` の完全一致で見ている）。

### 質問-1 畳んだ 1 行と設定画面に、ラベルも区切りも無い

完了報告 §2.5 によると、大きいバナーは「主な変更: 〈一言〉」と出るのに対し、畳んだ 1 行と設定画面は「新しい版 9.9.9 があります 新キャラ アルジュンに対応 [リンク]」と、版の文の直後に一言を並べるだけである（`gap-x-2` の空白しかない）。一言が文の続きに読める、あるいはリンクの説明に読める可能性がある。指示書 §3.3-4 は「一言の置き場の案（文言の例つき）」を Plan で示すよう求めている。**この 2 面にラベルを付けないことまで Plan で開発者に示して承認を得たのか**、完了報告からは判断できない（不明: Plan 本文を参照できないため）。示していないなら、ユーザー体験に関わるハード列（`roles-and-routing.md`）なので、開発者に確かめること。

### コーディング規約（`AGENTS.md` §4）

- Go: 公開シンボル（`Highlights` ・`ParseHighlights` ・`HighlightMaxRunes`）には godoc がある。`gofmt` も `go vet` も出力なし。エラーを wrap する対象は無い（取り出しはエラーを返さない設計である）。
- JSON タグは camelCase（`highlightJa` ・`highlightEn`）で、TS の型と揃っている。
- TS: `any` は使っていない。import 順の検査は EXIT=0。新しい列挙値は無いので、enum-sync の対象外である。
- ブラウザストレージは使っていない（`check-browser-storage-keys` は EXIT=0）。
- 新規依存は無い（`fake-github.mjs` は node の標準ライブラリだけを使う）。

### セキュリティ

- XSS: 一言は 3 面とも React のテキストノードなので、問題ない。サーバは HTML をエスケープせず生の文字列を返す。これは DTO の注記どおりであり、描画側がテキストとして扱うので正しい分担である。
- 外からの入力の大きさ: 応答は従来どおり `maxResponseBytes`（1 MiB）で打ち切られる。本文は `strings.Split` で 1 回走査するだけで、保持するのは 60 rune 以下の 2 本だけである。
- 送るもの: 変わっていない（README の「送るのは版の問い合わせだけ」は今も事実である）。

## 推奨修正（優先度別）

- 高（M49完了前に修正必須）:
  - なし（撤回済み ・失効した記述が残っていないかを、`appupdate` ・`api/notice` ・`features/app-update` ・`fake-github.mjs` ・README の注記について走査した。該当は無かった）
- 中（M50着手と並行可）:
  - **中-1**: `highlight.go` L96 と `highlight_test.go` の双方向制御文字を、`\u` エスケープで書き直す（Trojan Source 型。リポのソースで唯一の生の双方向制御文字）
  - **中-2**: 完了報告に、常設の検査のコマンドごとの `EXIT=` を逐語で貼る（`rules-work-map.md` §2.4。Phase D の 2 回目と同時でよい）
- 低（将来対応）:
  - **低-1**: 印の正規表現が、同じ行にある後ろの `-->` まで一言に取り込む ・コードフェンスの中の印も拾う（`-->` を含む一言を捨てるか、runbook に注記する）
  - **低-2**: 60 rune で切るとき、書記素の途中で切れうる
  - **低-3**: godoc と runbook の「最初の行を採る」に、空の印の例外が書かれていない
  - **低-4**: 双方向のマーク（LRM ・RLM ・ALM）が残る
  - **低-5**: E2E の大きいバナーの一言を、`toHaveText` の完全一致にする（E-285）
  - **質問-1**: 畳んだ 1 行と設定画面にラベルも区切りも無い形を、開発者に示したか（ハード列＝ユーザー体験）

## 良かった点

- **`body` を `json.RawMessage` で受け、文字列として読めなければ一言なしにした。** `string` で受けると、`"body": null` 以外の型違い（数値等）で応答全体のデコードが失敗し、`bad_response` で通知まで止まる。§9.1 の「一言が読めないときに通知を止めない」を、テスト（`body` が数値のケース）まで含めて先回りして守っている。
- **一言をメモリの結果に持ち、告知ファイルの形を変えなかった。** 旧いファイルとの互換、版との紐づけ、再起動後に古い一言が残らないことの 3 点を、1 つの判断でまとめて満たした。理由は完了報告 §7 に書かれている。
- **破壊確認で、狙った 5 テストが狙ったアサーションで赤くなった。** 代表 1 件の逐語、戻した後の `git status --short`、戻した後の緑までそろっている（E-230 の型を踏まえた形）。
- **段 (ii) の件数の照合が正確である。** 基準値（Vitest 255 ・3349 ／ E2E 463）＋ 足した本数（1 ファイル ・8 件 ／ 2 本）＝ 実測と、式で示している。
- **E2E の偽の GitHub を後方互換に広げた。** `body` を渡さなければ M49-02 と同じ応答を返すので、既存の spec は無変更のまま緑である。
- **i18n の補間に一言を通さなかった。** このプロジェクトの i18n は `escapeValue: false` なので、補間に入れると React の外で解釈される余地が生まれる。ラベルだけをキーにして一言を別の子テキストにした判断は、注記どおり正しい。
- **Prettier の整形範囲を基点で整形済みのファイルに限り、無関係な差分を混ぜなかった。** その判断も完了報告 §7 に残っている。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 本物の GitHub での表示（HTML のコメントがリリースページに見えないこと、`releases/latest` の `body` に印の行が生で残ること）は、チェックリスト N-3 のとおり次のリリースで確かめる事項であり、本レビューの対象外とした。
- 60 文字の一言がバナーの 1 行に収まるかは、画面を描画していないため確かめていない。
- 不明: Plan で開発者に示した表示の文言例の範囲（質問-1）。Plan の本文を参照できないため、判断できない。

## 取り込み結果（自動トリアージ）

取り込みは `/implement_plan_full` Phase C（製造）。2026-10-14。取り込みのコミット＝`2508086`。

| ID | 採否 | 理由 ・対応 |
|---|---|---|
| 中-1 | **採用** | 実査で確かめた。`Write` の段階で `\u202A` 等のエスケープが生の文字になっていた（`highlight.go` 96 行 ・`highlight_test.go` 79 行）。範囲は数値（`0x202A` 等）で、テスト入力は `\u` のエスケープで書き直した。生の文字が 0 件であることを Python で 1 文字ずつ確かめた |
| 中-2 | **採用** | Phase D で、完了報告を書き終えた後に常設の検査を回し直す。その出力をコマンドごとの `EXIT=` の逐語で完了報告 §5.5 に貼る |
| 低-1 | **採用** | コードフェンス（```` ``` ```` ・`~~~`）の中の行と、取り込んだ一言が `-->` を含む行（1 行にコメントが 2 つ）を採らないようにした。テストを 2 通り足した |
| 低-2 | **不採用**（持ち越し） | 書記素単位で切るには依存を足すか、自前で書記素の分割を持つ必要がある（`AGENTS.md` §6）。60 文字で切れるのは原稿の書き手が上限を超えたときだけで、runbook が上限を示している。限界を godoc に 1 行書いた |
| 低-3 | **採用** | godoc と runbook に「一言が空の印は飛ばす」を書いた |
| 低-4 | **採用** | LRM（U+200E）・RLM（U+200F）・ALM（U+061C）も除く。テストを 1 通り足した |
| 低-5 | **採用** | E2E の大きいバナーの一言を `toHaveText(\`主な変更: ${HIGHLIGHT_JA}\`)` の完全一致にした |
| 質問-1 | **回答（変更なし）** | 承認された計画（ExitPlanMode）に、置き場を逐語で書いて示していた。「畳んだ 1 行: 版の文の後ろに `<span data-testid="app-update-compact-highlight">{highlight}</span>`」「`AppUpdateVersionNote`: 版の文の後ろに `<span data-testid="app-update-settings-highlight">`」。⇒ 開発者に示した形のとおりである。見た目の間は、既存の `gap-x-2`（どちらの面も flex）が取っている。区切りの記号やラベルを足すかは好みの決め手であり、設計伝達レポート §3 に「開発者が見て判断する点」として載せる |

- **「高」の不採用は 0 件**（「高」の指摘が 0 件）。
- 取り込み後の段 (ii)：
  - Go 全数（debug タグ）と、Go のサービス層 ・E2E spec に触れたので E2E 全数を回し直した。
  - `web/src/` には触れていないので、Vitest は取り込み前の全数（完了報告 §5.3）を正とする。
  - 結果は完了報告 §10.2。
- 再レビューは行っていない（往復 1 回＝上限 2 回の内）。
- 補記（製造・Phase D）：本報告書の 93 ・96 ・183 行は中-1 の引用で、生の双方向制御文字を含んでいた。その文字だけを、見える `\uXXXX` の表記に置き換えた（文意は不変）。全体を同じ走査にかけ、生の文字は 0 件であることを確かめた。
