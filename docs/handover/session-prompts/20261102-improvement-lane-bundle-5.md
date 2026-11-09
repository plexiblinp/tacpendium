# 投入プロンプト: 改善レーン 束 5——依存と検査の小物（vitest の上げ ・Actions の SHA 固定 ・依存の方針の古い注記）

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-11-02・`D-1241`） |
| 宛先 | **武装しない** Claude Code セッション（改善レーン。`main` から起こす。Claude Code on the web でよい） |
| 題 | `M53`（セキュリティ強化）のクローズ（`D-1238`）と `M53-07` の受理（`D-1233`）で次へ送った、依存と検査の小さな直しを片付ける |
| 目的 | **開発だけの依存の moderate 2 件を塞ぐ ・`contents: write` を持つワークフローの Actions を版の付け替えから守る ・依存の方針の文書を今の実測へ直す** |
| 前提 | (1) 開発者は「推しのまま進めてよい」とした（`D-1240` (6)）。(2) vitest の上げは同じメジャーの中の更新だが、**依存の更新は開発者の承認を Plan で得る**（`AGENTS.md` §6 の運用＝`D-1218` の先例）。(3) Actions の SHA 固定は**新しい道具を入れない**（zizmor ・grype ・osv-scanner などは本束に入れない） |
| 追跡 | followup `vitest-mocker-ghsa-qxg6-xp26` ・`security-actions-sha-pin-and-sbom-scan`（SHA 固定の部分だけ）・`rules-dependency-policy-dependabot-note-stale` |
| 実施時期 | すぐ（`M51-02b` ・`M43-16` ・改善レーンの通知領域のアイコンと並列可。**本束は `web/src` ・`internal/` に触らない**） |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

## 補足（プロンプトには含めない）

- **SBOM の走査 ・ワークフローの静的検査**（`security-actions-sha-pin-and-sbom-scan` の残り）は新しい道具＝`AGENTS.md` §6 の提案が要る。本束に入れない（followup に残す）。
- **braces の除外の行**（`GHSA-vfj7`）は開発者が Dependabot の画面を見てから決める＝本束に入れない。
- 並列の `M51-02b` ・`M43-16` は `web/package.json` を触らない見込み。lockfile で衝突したら、後にマージする側が `pnpm install` で解き直す。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。束を 1 つ行います（束 5）。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. **`git branch --show-current` を単独で打つ。** `main` か空なら、開発者へ「claude/ ブランチがありません。`claude/improvement-lane-bundle-5` を作ってよいですか」と聞く。許されたら `git branch claude/improvement-lane-bundle-5` を 1 回だけ打つ（切り替えはしない。コミットのたびに別の呼び出しで `git branch -f claude/improvement-lane-bundle-5 HEAD`）。push は `git push origin <ブランチ名>` の単一形だけ。
2. **設計卓のブランチが main に入っていることを確かめる**＝`grep -n 'D-1241' docs/process/parallel-board.md` が 1 行以上。無ければ開発者へ「設計卓のブランチのマージが届いていません」と伝えて待つ。
3. `bash scripts/check-artifact-integrity.sh` を回す。

## 立ち位置

- **`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` を編集しない。** 番号を自分で振らない。
- **新しい道具 ・新しい依存を入れない。** 上げるのは vitest（と、その解決に要る間接の依存）だけ。
- **Plan Mode で始める。** 下の #1 の上げる版と #2 の固定する Actions の一覧を示し、開発者の承認を得てから実装に入る。
- 出力は**完了報告 1 本**＝`docs/progress/20261102-improvement-lane-bundle-5-completion-report.md`。`docs/progress/progress-log.md` に索引の行を 1 行足す。**レビュー**は独立したレビューを 1 回通し、`docs/progress/20261102-improvement-lane-bundle-5-review.md` に残す（「高」の不採用は開発者に確かめる）。

## やること

### #1 vitest を 4.1.12 以上へ（@vitest/mocker の moderate 2 件）

- 事実（`M53-07` の棚卸し）＝`@vitest/mocker` 4.1.11 に moderate 2 件（`GHSA-qxg6-89mg-rqv8` ・`GHSA-xp26-3454-mjgp`。修正 4.1.12）。開発だけで配布物に入らない。公開リポの Dependabot にも出ている。
- **実査**＝勧告の一次情報（影響する版 ・修正の版）・今の `vitest` と `@vitest/*` の版（`web/package.json` ・lockfile）・上げる版（4 系の中で 4.1.12 以上）。
- **上げ方**＝`web/` の中で vitest と `@vitest/*` だけを上げる。**全体への `pnpm update` は打たない。** `pnpm update <pkg>@<版>` は `package.json` の範囲も書き換える（`E-845`）＝範囲を変えたかを報告に書く。lockfile の差分が vitest とその間接の依存だけであること（それ以外が動いたら理由を書く）。
- **確かめ**＝`pnpm audit` の前と後の表（2 件が消える）・Vitest の全数（件数が前と同じ）。

### #2 Actions を SHA で固定する（`contents: write` を持つワークフローを優先）

- **実査**＝`.github/workflows/*.yml` の `uses:` の全数（ワークフロー ・Action ・今の参照〔タグ ／ ブランチ ／ SHA〕・そのワークフローの `permissions`）。
- **固定する範囲**＝少なくとも `contents: write` ほか書き込みの権限を持つワークフロー（`release.yml` ほか）の `uses:`。**全部を固定するか、書き込みの権限のあるものだけにするかは Plan で示す**（推し＝全部。ただし指定ではない）。
- **書き方**＝`uses: owner/repo@<40 桁の SHA> # vX.Y.Z`（コメントに元のタグ）。SHA は**そのタグが今指している commit** を一次情報で確かめて書く（推測で書かない）。
- **私的リポでは main への push の CI が走らない**＝確かめは PR の CI（開発者が PR を作る）。`release.yml` はタグでしか走らない＝構文の検査（`actionlint` は入れない。YAML として読めること ・`uses:` の形の検査を手元のスクリプトで）と、次のリリースで確かめる旨を報告に書く。

### #3 依存の方針の古い注記を直す

- `docs/process/rules-dependency-policy.md` の「Dependabot alerts との関係」の注記（`GHSA-82fw` は Dependabot にだけ ・`GHSA-vfj7` ・`GHSA-rj75` は `pnpm audit` にだけ＝2026-10-12 の実査）を、**2026-10-31 の実測**へ直す＝82fw は公開リポの警告に無い ・vfj7 は手元の `pnpm audit` に出ず公開リポの Dependabot に出る（`M53-07` 設計伝達レポート §4-3 ・§4-3a）。**一般形＝「npm の監査 API と GitHub の勧告 DB は 1 対 1 ではない。`pnpm audit` に出ないことを勧告が消えたと読まない」**（`E-844`）を 1 行添える。版のセルを上げる。

## テスト

- **段 (ii)**＝`go test -count=1 ./...` ・`go test -count=1 -tags=debug ./...` ・`make test-web`（または `cd web && pnpm test --run`）・`make e2e`。**段 (ii) の前に `cd web && pnpm install --frozen-lockfile`**。テストの成否はコマンド自身の出力で判定し、出力を逐語で貼る（コマンドはコードブロックへ）。
- `bash scripts/app-build-supplychain-check.sh`（前と後）・`check-*.sh` の全数（`check-artifact-integrity.sh` を最初に）。
- **破壊確認**＝#2 の固定を 1 つタグへ戻すと、#2 で足した形の検査（作ったなら）が赤になる出力。作らないなら、固定した `uses:` の一覧を `grep` の出力で貼る。

## 完了条件

- #1 ・#2 ・#3 が報告にあり、Plan の承認（上げた版 ・固定の範囲）が引用されている。
- `pnpm audit` の 2 件が消え、段 (ii) が緑。PR の CI（開発者が PR を作る）の結果を報告に追記する。
- `git diff --stat` を貼る（`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`web/src` ・`internal/` ・`go.mod` は 0 行のはず）。
- コミットして push する（最初にすることの 1 のとおり）。

## やらないこと

- 新しい道具の導入（zizmor ・grype ・osv-scanner ・actionlint ほか）・SBOM の走査。
- vitest 以外の依存の上げ。メジャーの上げ。
- 除外の一覧（`scripts/vuln-exclusions.tsv`）の行の追加 ・削除（vfj7 は開発者の判断待ち）。
- 報告に書く「申し送り」は followup の原稿の形で（設計卓が畳む）。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
