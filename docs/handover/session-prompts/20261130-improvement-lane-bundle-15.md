# 投入プロンプト: 改善レーン 束 15——検査の後始末 ・脆弱性の件数の差 ・E2E の後片付けと ryu の引き方の残り

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-11-30・`D-1420`） |
| 宛先 | **武装しない** Claude Code セッション（改善レーン。`main` から起こす。Claude Code on the web でよい。#2 だけ開発者が GitHub の画面の写しを渡す） |
| 題 | (1) `check-code-doc-refs.sh` の ALLOW から `VAL-C26` ・`VAL-C27` を消す ／ (2) Dependabot の moderate 4 件とローカルの容認 3 件の差 1 を突き合わせる ／ (3) 後片付けが finally の外にあるか無い本登録の E2E の下ごしらえ ／ (4) spec の中で自前に ryu を引く 18 本 ／ (5) `check-ui-japanese-literals.sh` の除外に `.fixture.tsx` |
| 目的 | `M65-01` ・束 14 ・相乗りの片づけの受理で残った小物を閉じる |
| 前提 | **prod のコードの振る舞いは変えない。** (1) ・(5) は検査の表 ・正規表現だけ、(2) は調べるのが主、(3) ・(4) はテストの中だけ |
| 追跡 | 裁定 `D-1420` ・followup `code-doc-refs-allow-val-c26-c27` ・`dependabot-moderate-count-vs-local-exclusions` ・`e2e-published-fixture-cleanup-outside-finally` ・`e2e-spec-local-ryu-lookup` ・`ui-japanese-literals-fixture-tsx-not-excluded` |
| 並列 | 今は製造のサブが走っていない。来週の `M54` の残り（seed ・提案）と `web/e2e/` で重なりうる ⇒ 後にマージする側が取り込みの後に数え直す。**本束は CI に検査を足さない** |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

## 補足（プロンプトには含めない）

- 出所＝`M65-01` 設計伝達レポート §4-2 ／ 束 14 の完了報告 §8 原稿 1 ・2 ・4 ／ 相乗りの片づけの報告 C（`D-1419`）。
- #2 の Dependabot の一覧は、セッションから読めない（`gh api` ・`mcp__*` の Dependabot は使えない）⇒ 開発者が画面の 4 件の名前（パッケージ ・勧告の ID）を貼る手順にした。
- `tmp-go-files-break-dotdotdot`（開発者の手番）・`combo-table-select-mode-width-1280` ・`combo-list-width-1280-zero-margin`（画面）は本束に入れない。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。束を 1 つ行います（束 15＝検査の後始末 ・脆弱性の件数の差 ・E2E の後片付けと ryu の引き方の残り）。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. **`git status -sb` を単独で打つ。** 先頭が `## main…` か `## HEAD (no branch)` なら、`git switch -c claude/improvement-lane-bundle-15` を単独で 1 回だけ打つ（`docs/process/remote-ops.md` §6.1.1）。先頭が `## claude/…` ならそのブランチを使う。**commit と push は別のコマンドで打つ。** push は `git push origin <作業ブランチ名>` の単一形だけ。
2. **前提のブランチが main に入っていることを確かめる**（どれか 1 つでも当たらなければ、開発者へ「〜のマージが届いていません」と伝えて待つ）：
   - 設計卓＝`grep -n 'D-1420' docs/process/parallel-board.md` が 1 行以上
   - `M65-01`＝`grep -n 'VAL-C27' docs/design/06-validation.md` と `grep -n 'VAL-C26' scripts/check-code-doc-refs.sh` がどちらも 1 行以上
   - 束 14＝`grep -n 'ryuCharacterId' web/e2e/support/character.ts` が 1 行以上
3. `bash scripts/check-artifact-integrity.sh` を回す。
4. 読む＝followup の追跡の 5 行（`grep -n '<スラッグ>' docs/handover/followup-backlog.md` で引く）／ 束 14 の完了報告 `docs/progress/20261129-improvement-lane-bundle-14-completion-report.md` §2 ・§3 ・§8 ／ `docs/process/rules-machine-checks.md` の `check-code-doc-refs` ・`check-ui-japanese-literals` の行 ／ `scripts/vuln-exclusions.tsv`。

## 立ち位置

- **`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・playbook を編集しない。** 番号を自分で振らない。
- **触ってよいもの**＝`scripts/check-code-doc-refs.sh`（#1）・`scripts/check-ui-japanese-literals.sh`（#5）・`web/e2e/`（#3 ・#4）・`docs/process/`（記述を足すなら）。#2 は調べるだけ（容認の表 `scripts/vuln-exclusions.tsv` を変えるなら Plan で開発者の承認を得る）。**`internal/` ・`web/src` ・`migrations/` ・`.github/` ・`.claude/` ・`go.mod` ・`web/package.json` には触らない。** 新しい依存は足さない。
- **Plan Mode で始める。** Plan に次を並べ、開発者の承認を得てから実装に入る：(a) #1 で消す 2 行 ／ (b) #2 の突き合わせの結果（下の手順で開発者から 4 件の名前を受け取ってから）／ (c) #3 で直す箇所の一覧 ／ (d) #4 で置き換える 18 本の一覧 ／ (e) #5 の正規表現。**どれも、今も在るかをまず確かめ、無ければ「既に直っていた」と書いて閉じる。**

## やること

### #1 `check-code-doc-refs.sh` の ALLOW から 2 行を消す（`code-doc-refs-allow-val-c26-c27`）

`M65-01` の製造ブランチが、`DES-006` に行が無かった間の一時の措置として ALLOW 表に `VAL-C26` ・`VAL-C27` の 2 行を足した（理由に「DES-006 に足したらこの行を消す」）。`CHANGE-322` で `DES-006` に両行が入ったので消す。消した後に `bash scripts/check-code-doc-refs.sh` が緑のまま（指す先が在る）であることを示す。

### #2 Dependabot の moderate 4 件とローカルの容認 3 件の差（`dependabot-moderate-count-vs-local-exclusions`）

push のとき GitHub は main の依存に moderate の脆弱性 4 件を表示する。ローカルの `scripts/app-build-supplychain-check.sh` が容認しているのは 3 件（`scripts/vuln-exclusions.tsv`）。

1. `bash scripts/app-build-supplychain-check.sh` を回し、容認した 3 件の ID ・パッケージ ・経路（本番の依存か開発用か）を表にする。
2. **開発者に、GitHub の Security → Dependabot の画面の 4 件（パッケージ ・勧告の ID ・manifest のファイル）を貼ってもらう**（セッションからは読めない）。
3. 突き合わせて、差の 1 件が何か（Go 側 ・別の manifest〔`_sidecar` は無関係のはず〕・開発用の依存 ・容認の表の漏れ ・ローカルの audit が拾わない種類）を書く。
4. **直すのは Plan で開発者が決める**（容認の表に足す ／ 版を上げる＝`AGENTS.md` §6 で開発者に提案 ／ そのまま）。版の更新は本束ではしない（提案だけ）。

### #3 後片付けが finally の外にあるか無い本登録の下ごしらえ（`e2e-published-fixture-cleanup-outside-finally`）

束 14 の洗い出し §2.1 の「この型ではないが同じ結果になるもの」＝`m38-01`（4 か所 ・後片付け無し）・`m27-02b`（5 か所）・`m21-05:146` ・`m12-06-draft-promotion:26`。途中で落ちると自身の retry が `VAL-C02` で必ず落ち、本来の失敗が読めなくなる。

- 束 14 と同じ形で直す＝作った id を積み、afterEach で `purgeCombos`（`web/e2e/support/combo-api.ts`）。画面から作るものは `completeNewComboSave` の `onCreated` か保存の応答の直後に積む。**expect ・テストの意図は変えない。** テスト本体の後始末は残す。
- 確かめ＝直した spec を `make e2e-only P='<spec> --repeat-each=2 --retries=0'` で緑。

### #4 spec の中で自前に ryu を引く 18 本（`e2e-spec-local-ryu-lookup`）

`cs.find((x) => x.code === "ryu")` 等で ryu を自前に引く spec を、`web/e2e/support/character.ts` の `ryuCharacterId` ／ `characterIdOf` へ置き換える。**送る要求は同じ 1 本**（`GET /api/games/1/characters`）であることを示す。エラー文は `characterOf` の文に揃ってよい（束 14 と同じ＝`D-1410`）。ryu 以外のキャラを引く所は、同じ形で置き換えられるなら一緒に置き換えてよい（Plan に並べる）。

### #5 `check-ui-japanese-literals.sh` の除外（`ui-japanese-literals-fixture-tsx-not-excluded`）

除外は `\.fixture\.ts$` だけで、`.fixture.tsx`（`web/src/features/config/SettingsSectionNetwork.fixture.tsx`）が prod として走査される。除外を `\.fixture\.tsx?$` へ広げる。自己検査があれば `.fixture.tsx` の陽性 ・陰性を 1 本ずつ足す。**検査を緩める向きの変更**なので、`.fixture.tsx` が実行時のコードから import されていないこと（テスト ・足場だけ）を `grep` で示す。

## テスト

- `check-*.sh` の全数（`check-artifact-integrity.sh` を最初に。**終了コードは打った直後に変数へ取ってから出す**＝`E-1014`）・#5 の自己検査。リリースの検査 3 本（`dist/release` が要る）は `--self-test` で代えてよい。
- **段 (ii)**＝`go test -count=1 ./...` ・`go test -count=1 -tags=debug ./...` ・`cd web && pnpm test --run` ・`make e2e`（全数。**他の検査と並べずに単独で、時間の上限を長くとる**）。型検査（`pnpm lint` ・`pnpm typecheck:e2e`）。**基準値は編集を始める前に取り終える**（`E-934`）。
- **破壊確認**＝(1) #3 で直した spec の 1 つで、`purgeCombos` を外して `--repeat-each=2 --retries=0` で回すと 2 回目が `VAL-C02` で赤になる ／ (2) #5 の正規表現を元に戻すと、足した `.fixture.tsx` の陽性の自己検査が赤になる。**必ず戻し、`git status --short` を貼る。**

## 完了条件

- #1〜#5 が報告にあり、Plan の承認が引用されている。#2 は差の 1 件が何か（または開発者の画面の写しが届かず分からなかったこと）がはっきり書いてある。
- `check-*.sh` ・段 (ii) ・型検査が緑。
- `git diff --stat` を貼る（`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・playbook ・`internal/` ・`web/src` ・`migrations/` ・`.github/` ・`.claude/` ・`go.mod` ・`web/package.json` は 0 行のはず）。
- 申し送りは followup の原稿の形で（設計卓が畳む）。
- 完了報告＝`docs/progress/20261130-improvement-lane-bundle-15-completion-report.md`。`progress-log.md` に索引の 1 行。レビューは独立したレビューを 1 回通し `docs/progress/20261130-improvement-lane-bundle-15-review.md` に置く。
- コミットして push する（commit と push は別のコマンド）。

## やらないこと

- prod のコードの振る舞いの変更。依存の版の更新（#2 は提案だけ）。`tmp/` の証拠フォルダの消去（開発者の手番）。表の幅（`combo-table-select-mode-width-1280` ・`combo-list-width-1280-zero-margin`）。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
