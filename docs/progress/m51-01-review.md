# M51-01 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M51-01-language-foundation.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M51-01-review-checklist.md` v1.0.0 |
| 対象 | `git log 9a674f6..HEAD`（`bcc3bed` 〜 `460f33a` の 7 コミット）＋ 未コミットの完了報告 `docs/progress/M51-01-completion-report.md` |
| レビュー日 | 2026-10-24 |
| レビュー担当 | 品質レビュー担当（コードは変更していない。作成したのは本ファイルだけ） |

## 総評

指示書 §1.2-1〜6 の 6 項目は、どれも Plan で開発者が選んだ形のとおりに実装されている（保存先＝localStorage `ui-language-v1`、撤退条件 §9.3-1 に当たったので「仕組み＋共通部品への適用」、検査＝`scripts/` に置いた Python の字句解析）。言語の決まり方（保存 → `navigator.languages` → `en`）・`fallbackLng = en`・`<html lang>` の追随は、純関数として分けたうえでテストされている。訳文を引く関数は「訳文が無ければサーバの `message`」の一本道で、文面が消える経路は無い。`ja` の訳文 51 件はサーバの文面と一致した（レビュー側でも Go のソースと突き合わせて確かめた）。起動時の文言は `logTitle` でログのメッセージを変えずに日英併記にしてあり、`ValidateDataPath` の API 文面を変えないための定数化も丁寧である。

完了承認の前に要るものは 3 つ。(1) 段 (ii) の全数（§5.1・§6）。(2) 開発者の手動確認（§7）。(3) 完了報告 §1.1 の変更統計を最後のコミット（`460f33a`）に合わせて直すこと。(3) は失効した記述であり、優先度は高に置く。コードの側に、完了を止める欠陥は見つからなかった。

## 設計準拠性レビュー結果

| # | 項目（チェックリスト） | 評価 | 所見 |
|---|---|---|---|
| 1-1 | §3.3-3・§3.3-4 の実査と、§9.4-1 の置き場 | ◎ | 報告 §0 に開発者の回答が逐語で引かれている。台帳 #14 と採否の脚注も足されている。`changeLanguage` を本番で呼ぶ 3 箇所（設定の select・ウィザードの 2 ボタン）は、どれも `selectLanguage` を通るようになった（grep で確認。ほかに本番の呼び出しは無い）。 |
| 1-2 | 壊れた値 → §4.2、推定の 4 例、`fallbackLng = en` | ◎ | `language.test.ts` に推定の 4 例（`ja-JP`・`en-US`・`zh-CN`・空）、壊れた JSON・対応しない値・文字列でない値・`navigator.language` へ落ちる場合がある。`i18n.test.ts` が `fallbackLng` を `["en"]` で確かめている。 |
| 1-3 | `<html lang>` の初期値と切り替え | ○ | `i18n.test.ts` と E2E (1)(2) で確かめている。`index.html` の静的な `lang="ja"` は残してある（報告 §8-6 に理由がある。JS が動く前の値なので許容）。 |
| 2-1 | 検査（数え方・床・減ったときの案内・自己検査・置き場・`rules-machine-checks.md`） | ○ | 床 994。増えたら exit 1、減ったときは「少ない」と出すだけで床を下げよとは言わない。`--self-test` は陽性 4・陰性 4・印 1・選別 1。表にも載った。レビュー側で走らせた結果も EXIT=0（`994 / 994・印 7`）と self-test 合格だった。弱い点は 2 つ。印 `i18n-allow:` の件数を出力するだけで床を持たないこと（中-1）。`git ls-files` が基準なので、追跡していない新規ファイルを数えないこと（低-2）。 |
| 2-2 | §3.3-5 の全数・共通の経路・訳文の範囲・訳さなかった `code` の一覧・`ja` = サーバの文面 | ◎ | 共通の経路が無い（撤退条件）ことと、案を並べて開発者が選んだことが §0・§3.3-5 にある。訳さなかったコードの一覧（複数の文面・動的な文面・英語の文面・値を埋め込む `VAL-*`）は §2.2 にあり、`M51-02` の材料として十分である。レビュー側で `ja.json` の `errors.val` 8 件と `errors.api` 43 件の文面を Go の本番ソースと突き合わせ、全件が存在することを確かめた（`host_not_allowed` は文字列を連結した定数であり、連結すれば一致する）。いくつかのコード（`invalid_combo_id`・`user_not_found`・`invalid_setup_id` 等）は、どの呼び出しも同じ文面であることも確かめた。 |
| 2-3 | §3.3-6 の全数を日英併記にしたか（表題・本文）・ログを変えていないか | ○ | `cmd/tacpendium`・`internal/desktop`・`internal/config`・`internal/infra/datadir` の非テストのコードで、コメントの外にあって ` / ` を含まない日本語を grep した。残っていたのは、併記にした文の日本語の側、`bilingual()` の第 1 引数、報告 §2.4 末尾で「表示されない」と明示されたもの（`ErrUnsupported`・ico・`copy.go`）、移行の告知の API の文面（報告 §2.2 末尾で次のサブへ送ると明示）だけだった。`ParseAllowedHost` と `desktop.*` のエラーが API の `message` に届かないことも確かめた（`config.Load` を呼ぶのは `cmd/tacpendium/main.go` の 2 箇所だけ。API 側は `ValidateDataPath` だけを使い、その文面は変わっていない）。ログは `logTitle` で日本語の側だけを渡しており、`err` 属性が併記になることは報告 §8-4 に明記されている。ユーザーマニュアルが古い表記のまま残っている（中-2）。 |
| 3-1 | §5 のテスト（E2E 1 本以上）・§4.7 の破壊確認 3 つ・戻した後の `git status --short` | ○ | E2E は 3 本。破壊確認 3 つは赤の出力が貼られている。ただし、戻した後の `git status --short` は「3 回とも出力は空だった」と文章で書かれているだけで、コマンドと出力のブロックが無い（中-3）。 |
| 3-2 | 開発者の手動確認（§7.1-4） | △（依頼中） | 報告 §7 で依頼中になっている。製造の不備ではないが、チェックリスト §6 の判定では完了承認の前に要る。 |
| 4-1 | 段 (ii) の全数（`E-125`）・型検査のコマンド | △（走行中） | §5.1・§6 は Phase D-0 で埋めるプレースホルダ（指摘の対象外と前置きされている）。レビュー側で走らせた結果を下の「参考の実測」に載せる。ただし、最後のコミット `460f33a` は段 (ii) の Vitest で実際に赤を踏んで直したものである（コミットの本文とコードのコメントに書いてある）。そのため、§5.1 は `460f33a` の後に走らせた出力でなければならない。 |
| 4-2 | `migrations/`・`docs/design/`・`followup-backlog.md`・`web/package.json` が不変か／設計伝達レポート §6・§4 | ○ | 4 つとも差分は 0 だった（`git diff --stat` で確認）。`go.mod` も不変。設計伝達レポートはまだ無い（Phase D。§7.4 の中身は ■ 併せて更新が要るもの に予告されている）。 |
| 4-3 | 報告での Plan の承認の引用・`progress-log.md` の索引行 | ○ | 引用は §0 にある。索引行は未追記（Phase D の手番。`check-progress-log-index.sh` で確かめること）。 |

**参考の実測（レビュー側。HEAD `460f33a`。段 (ii) の代わりではない）**

```
$ go vet ./cmd/... ./internal/config/... ./internal/desktop/... ./internal/infra/datadir/...   → VET=0
$ go test -count=1 ./cmd/... ./internal/config/... ./internal/desktop/... ./internal/infra/datadir/... ./internal/service/config/...
ok  .../cmd/tacpendium 17.640s ／ ok .../internal/config ／ ok .../internal/desktop ／ ok .../internal/infra/datadir ／ ok .../internal/service/config   → GO=0
$ GOOS=windows GOARCH=amd64 go vet ./internal/desktop/ ./cmd/tacpendium/   → WINVET=0
$ cd web && pnpm test
 Test Files  268 passed (268)
      Tests  3581 passed (3581)      → WEB=0（基準 265 / 3549 ＋ 3 ファイル / ＋32 件＝language 22・i18n 3・api-error-message 7 と一致）
$ cd web && pnpm lint → LINT=0 ／ pnpm typecheck:e2e → TCE2E=0
$ bash scripts/check-ui-japanese-literals.sh → 現在 994 行 / ベースライン 994 行(印 7)  EXIT=0 ／ --self-test → 合格 EXIT=0
$ bash scripts/check-import-order.sh / check-browser-storage-keys.sh / check-enum-sync.sh / check-code-doc-refs.sh / check-artifact-integrity.sh / check-dist-readme.sh → いずれも EXIT=0
```

`make test-go-debug`（全数）と `make e2e` は回していない（後者は指示により回していない）。

## 設計準拠性以外の指摘事項

1. **完了報告 §1.1 の変更統計が失効している**（高-1）。報告は `api-error-message.ts | 60` と `42 files changed, 1560 insertions(+)` を貼っている。今の `git diff --stat 9a674f6 -- . ':!docs'` は `64` と `1564 insertions(+)` である。`460f33a`（`api-error-message.ts` +8/−4）の前に採った出力のまま残っている。§2.2 も、`460f33a` で決めた「`@/lib/i18n` を import せず、i18next の既定のインスタンスを直接使う」という構造を書いていない。
2. **印 `i18n-allow:` に床が無い**（中-1）。印の付いた行は件数だけが出力され、増えても赤にならない。ヘッダの注記（「画面に出る文言を床から外すために使わない」）はお願いにとどまり、機械の側では止まらない。指示書 §4.4 が求めるのは「件数で出す」なので、違反ではない。
3. **ユーザーマニュアルの表記が実装と合っていない**（中-2）。`docs/usermanual/dist-readme.txt:93-98` はトレイの 6 項目を日本語だけで並べている。実装の項目名は「ブラウザで開く / Open in browser」等になった。`check-dist-readme.sh` は README と源泉の一致しか見ないので、緑のままである。逆に `tacpendium-readme.html:219` の「ブラウザの言語から推測したほうが最初から選ばれています」は、本サブで初めて正しくなった（これまで実装は ja 固定だった）。
4. **破壊確認の後の `git status --short` が逐語で貼られていない**（中-3）。「3 回とも空だった」は文章での申告である。教訓 `E-125`・`E-126` と指示書 §4.7「`git status --short` を貼る」の趣旨では、コマンドと出力をコードブロックで残すべきである。なお、完了報告そのものが今も `??`（未追跡）なので、報告を書いた後に採った出力なら空にはならない。いつ採ったかも添えること。
5. **ウィザードで選んだ言語が保存されることを、自動のテストが見ていない**（中-4）。保存は `selectLanguage` の単体テストと、設定画面の E2E (1) が見ている。`Step02Language` が `selectLanguage` を呼ぶことは、どのテストも見ていない（grep で `wizard-language-*` を使う test・spec は 0 件）。`data-testid` は付いているので、部品テストか E2E に 1 本足すのは安い。手動確認 #2 が残っているので重大ではない。
6. **段 (i) の結果がコードブロックになっていない**（低-1）。報告 §5.2 は「→ EXIT=0 ・3 passed (59.5s)」のように文中に要約している（`E-126`）。§5.1 を埋めるときに同じ形にしないこと。
7. **検査のヘッダに、サブ ID の名指しが 1 つ残っている**（中-5）。`scripts/check-ui-japanese-literals.sh:13`「減らすのは `M51-02` の手番である」。`5e54fd6` は `web/src` のコメントから `M51-02`・`M51-03` の名指しを外した。理由は、`M51-overview.md` の中で `M51-02` の意味が 2 つあるため（表 45 行目＝「言語の受け皿」、`D-1209` の段落＝「ハードコードを直す」）。`scripts/` は `check-code-doc-refs.sh` の対象外なので、この 1 行が漏れた。後任が「`M51-02`＝言語の受け皿」と読めば、床を下げる手番を取り違える。
8. **`TestLogTitle_KeepsLogMessagesUnchanged` のマップの組み方**（低-3）。マップのキーに `logTitle(...)` の結果（got）を使っている。2 つの表題が同じ値になると、片方の行が黙って上書きされる。それでも検出は失敗側に倒れるので実害は小さいが、`[]struct{got, want string}` にすれば迷いが無い。
9. **`SettingsSectionBasic.tsx:48` のコメント「(i18n.language は en-US 等もとりうる)」**（低-4）。初期値（`resolveInitialLanguage`）も切り替え（`selectLanguage`）も正規化した値を渡すので、本番で `en-US` になる経路は今は無い。防御のための正規化として残すのは構わないが、「とりうる」は言い過ぎである（「念のため寄せる」程度が正確）。

セキュリティ・依存の観点の問題は無い。新規依存なし、localStorage は台帳の手続きを踏んでいる。保存するのは言語コード 1 つで、禁止用途に当たらない。`logTitle` は ` / ` で切るだけなので、併記でない表題（`startup_schema.go` の問い合わせの表題）が `notifyProblem` や `reportFatal` を通らないことも確かめた（slog へ渡す呼び出しは 2 箇所だけ）。

## 推奨修正（優先度別）

- 高（M51完了前に修正必須）:
  - **高-1**: 完了報告 §1.1 の `git diff --stat` を HEAD（`460f33a` 以降）で採り直して貼り直す（`api-error-message.ts | 64`、`1564 insertions(+)`）。§2.2 に、`460f33a` の構造（`@/lib/i18n` を読まず、i18next の既定のインスタンスで引く。その理由＝react-i18next をモックするテストが落ちた）を 1 行足す。**理由**: 失効した記述であり、後任がそのまま写す。
  - （完了承認の前提。製造の不備ではない）§5.1・§6 の段 (ii) を `460f33a` の後に走らせて逐語で貼ること。§7 の開発者の手動確認。
- 中（M52着手と並行可）:
  - **中-1**: `check-ui-japanese-literals.sh` に、印の件数のベースライン（今は 7）を持たせ、増えたら赤にする（または警告を出す）。少なくとも設計伝達レポートに候補として載せる。
  - **中-2**: `docs/usermanual/dist-readme.txt` のトレイの項目一覧を実装の表記（日英併記）に合わせる。本サブで直さないなら、設計伝達レポート §4 に残課題として書く（README の生成物も同時に直す必要がある）。
  - **中-3**: 破壊確認の後の `git status --short` を、コマンドと出力（と、採った時点）のコードブロックで貼る。
  - **中-4**: ウィザードで英語を選ぶ → 保存される、を部品テストか E2E に 1 本足す（`wizard-language-en` を使う）。
  - **中-5**: `scripts/check-ui-japanese-literals.sh:13` の「`M51-02` の手番」を、`5e54fd6` と同じ言い方（「ハードコードを直すサブ（`M51-overview` §3）」）にそろえる。
- 低（将来対応）:
  - **低-1**: 報告 §5.2 の段 (i) の結果をコードブロックにする。
  - **低-2**: 検査が `git ls-files` を基準にしているので、追跡していない新規ファイルを数えないことをヘッダの「限界」に 1 行足す。
  - **低-3**: `TestLogTitle_KeepsLogMessagesUnchanged` を、キーが衝突しない表の形にする。
  - **低-4**: `SettingsSectionBasic.tsx:48` のコメントを今の実態に合わせる。

## 良かった点

- **撤退条件 §9.3-1 を、正しく Plan の段で当てた。** 共通の経路が無いことを `http-interceptor.ts` の自己記述まで含めて示し、案を並べて開発者に選ばせた。実装の途中で黙って範囲を広げたり狭めたりしていない。
- **サーバの文面を変えない制約を、構造で守った。** `ValidateDataPath` の文面を定数へ移し、英語は起動の経路だけで足した（`TestValidateDataPath_APIMessageUnchanged`）。表題が slog のメッセージを兼ねている事実を見つけ、`logTitle` と、着手前の 9 つの値を逐語で固定するテストで守った。どちらも、テストが緑のまま挙動が変わる種類の落とし穴である。
- **検査の数え方を、独立した方法で検証した。** TypeScript の AST で数えた行の集合と完全に一致させた（1001 = 1001）。RESEARCH の数（879）との差の理由も説明している。
- **テスト環境の言語を明示的に固定した**（`setup-language.ts`・`playwright.config.ts` の `locale`）。既定がブラウザから決まるようになると、既存テストが英語で走る。その影響を着手前の確認（§3.3-9）で予見していた。
- **ツールチップの 128 要素の制限**を計画の段で拾い、テストで固定した。
- **ビルドの生成物を誤ってコミットしたことを、自分から報告した**（push の前。開発者の判断を仰いだうえで外した）。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- `make e2e`（全数）と `make test-go-debug`（全数）はレビュー側では回していない。E2E は指示により回していない。上の「参考の実測」は、触られたパッケージの Go テスト・Vitest 全数・型検査・常設の検査の一部だけである。
- Windows の実機での MessageBox・トレイの見た目（項目名が長くなったこと＝報告 §8-5）は判定できない。手動確認 #5 に委ねる。
- 不明: `errors.api` 43 件が「1 コード 1 文面」であることは、報告の AST による全数の照合を前提にしている。レビュー側で確かめたのは、全件の文面が Go に存在することと、代表 6 コードの呼び出しがすべて同じ文面であることまでである。

## 取り込み結果（自動トリアージ）

製造（`/ipf` の Phase C）が全件を採否した。**採用 10 ／ 不採用 0。「高」の不採用は 0 件。** 再レビューの往復は 0 回（初回のみ）。

| 指摘 | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 完了報告 §1.1 の変更統計と §2.2 が `460f33a` より前のまま | 採用 | 最終の HEAD で `git diff --stat` を採り直して貼り替え、§2.2 に `@/lib/i18n` を読まない構造とその理由を足した（完了報告の更新） |
| 中-1 印 `i18n-allow:` の行に床が無い | 採用 | `ALLOW_BASELINE=7` を足し、増えたら exit 1 にした（`9899cc5`）。ヘッダの「行の印」に注記 |
| 中-2 `dist-readme.txt` のトレイの項目名が日本語だけ | 採用 | 実装と同じ併記にし、`check-dist-readme.sh --write` で `README.txt` を生成し直した（`9899cc5`）。同検査は EXIT=0 |
| 中-3 破壊確認の後の `git status --short` が文章だけ | 採用 | 完了報告 §4.4 にコマンドと出力をコードブロックで貼り、採った時点を添えた |
| 中-4 ウィザードで選んだ言語の保存を自動のテストが見ていない | 採用 | `web/src/features/wizard/Step02Language.test.tsx` を足した（English → `ui-language-v1` に保存 ・`aria-pressed`、日本語も保存）（`9899cc5`） |
| 中-5 `check-ui-japanese-literals.sh:13` に「`M51-02` の手番」 | 採用 | 「ハードコードを直すサブ（`M51-overview` §3）」にそろえた（`9899cc5`） |
| 低-1 §5.2 の段 (i) がコードブロックでない | 採用 | 完了報告で直した |
| 低-2 `git ls-files` 基準で追跡外の新規ファイルを数えない | 採用 | 検査のヘッダの「限界」に 1 行足した（`9899cc5`） |
| 低-3 `TestLogTitle_KeepsLogMessagesUnchanged` の map のキーの衝突 | 採用 | スライスの表に替えた（`9899cc5`） |
| 低-4 `SettingsSectionBasic.tsx:48` のコメントが言い過ぎ | 採用 | 「地域つきの値や未対応の値が来ても select と合わせるための守り」へ直した（`9899cc5`） |

- 取り込みの後、段 (ii)（Go の debug ・Windows のビルド ・Vitest ・E2E の全数）を最終の HEAD `9899cc5` で回し直した（結果は完了報告 §5.1）。
- 手動確認（§7.1-4）は開発者の手番として完了報告 §7 に残した（指摘ではない）。
