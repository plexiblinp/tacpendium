# 投入プロンプト: 改善レーン 束 11——小物の片づけ（減少時の出力 ・`mcp__*` の文言の追随 ・settings の注記 ・knip の残り ・E2E のヘルパ）

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-11-19・`D-1394`） |
| 宛先 | **武装しない** Claude Code セッション（改善レーン。`main` から起こす。Claude Code on the web でよい） |
| 題 | (1) `check-code-doc-refs.sh` の減少時の出力 ／ (2) 「`mcp__*` は deny」の古い文言の追随 ／ (3) settings の冒頭の注記の「branch protection」／ (4) knip の残りの当たり 11 件 ／ (5) ほかの spec の `ryuCharacterId` ・`createCombo` の共通化 |
| 目的 | 束 9 ・束 10 ・PR を見張る権限の受理で残った低優先の小物を 1 束で閉じる |
| 前提 | (1) knip の当たりの直しは使われない再 export ・export の削除だけ（振る舞いは変えない）／ (2) **settings（`.claude/settings.json`）は差分を作るだけで、当てるのは開発者**（権限の設定のため）／ (3) **playbook の 2 か所の文言は本束で直さない**（設計卓が次の playbook の改訂で直す）／ (4) `.codex/` は変えない（開発者の決定＝Codex は使ってみてから） |
| 追跡 | 裁定 `D-1394` ・followup `baseline-lower-message-code-doc-refs` ・`mcp-deny-wording-followers` ・`settings-branch-protection-note-stale` ・`knip-leftover-reexports` ・`ryu-character-id-other-specs` |
| 並列 | **`M60-01`（サーバーに届かないときの表示）と並列可**＝向こうは入口 ・`api-error-message.ts` ・ヘルスチェック ・ロケール。本束が `web/src` で触るのは #4 の当たりのファイルだけ（重なれば後にマージする側が数え直す）。利用者の削除 ・ページ送りの調べるセッション（読むだけ）と並列可。**本束は CI に検査を足さない** |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

## 補足（プロンプトには含めない）

- #2 の出所＝PR を見張る権限の完了報告 §7.4（`docs/progress/20261117-manufacturing-pr-watch-completion-report.md`）。#4 の出所＝束 9 の完了報告 §2-3（残り 12 件のうち当たり 11）。#5 の出所＝束 10 の完了報告 §3.1 ・§8-3。
- #2 は PR を見張る権限のブランチ（`mcp-allowlist-guard.sh`）が main に入っていることが前提。入っていなければ #2 を飛ばして報告する。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。束を 1 つ行います（束 11＝小物の片づけ）。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. **`git status -sb` を単独で打つ。** 先頭が `## main…` か `## HEAD (no branch)` なら、`git switch -c claude/improvement-lane-bundle-11` を単独で 1 回だけ打つ（`docs/process/remote-ops.md` §6.1.1）。先頭が `## claude/…` ならそのブランチを使う。push は `git push origin <作業ブランチ名>` の単一形だけ。
2. **設計卓のブランチが main に入っていることを確かめる**＝`grep -n 'D-1394' docs/process/parallel-board.md` が 1 行以上。無ければ開発者へ「設計卓のブランチのマージが届いていません」と伝えて待つ。
3. **PR を見張る権限のブランチが main に入っているかを確かめる**＝`ls .claude/hooks/mcp-allowlist-guard.sh`。無ければ #2 を飛ばし、報告にそう書く。
4. `bash scripts/check-artifact-integrity.sh` を回す。
5. 読む＝`docs/process/rules-machine-checks.md` ・`docs/process/rules-dependency-policy.md`（knip の行）・`docs/process/remote-ops.md` §6 ・束 9 の完了報告 §2-3（knip の残り）・束 10 の完了報告 §3.1（ヘルパ）・PR を見張る権限の完了報告 §7.4（文言の箇所）・followup の追跡の 5 行（`grep -n` で引く）。

## 立ち位置

- **`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・playbook（`docs/handover/design-instruction-playbook.md` ・`docs/handover/playbook-*.md`）を編集しない。** 番号を自分で振らない。
- **触ってよいもの**＝`scripts/` ・`docs/process/` ・`.claude/commands/`（#2 の 2 本）・`web/src`（#4 の当たりの削除だけ）・`web/e2e/`（#5）。**`.claude/settings.json` は編集しない**（#3 は差分を報告に書くだけ）。`internal/` ・`cmd/` ・`migrations/` ・`.codex/` には触らない。新しい依存は足さない。
- **Plan Mode で始める。** Plan に次を並べ、開発者の承認を得てから実装に入る：(a) #2 の直す箇所の全数（`grep -rn 'mcp__\*' --include='*.md' --include='*.sh' .` の結果から、歴史の記録〔監査 ・アーカイブ ・完了報告〕を除いた一覧）／ (b) #4 の 11 件の直し方（消す前に、本当に使われていないかを `grep`〔テスト ・E2E ・`scripts/` を含む〕で確かめた結果）／ (c) #5 の共通化の範囲（数えた定義と置き換える数）。
- 出力は**完了報告 1 本**＝`docs/progress/20261119-improvement-lane-bundle-11-completion-report.md`。`docs/progress/progress-log.md` に索引の行を 1 行。**レビュー**は独立したレビューを 1 回通し、`docs/progress/20261119-improvement-lane-bundle-11-review.md` に置く。

## やること

### #1 `check-code-doc-refs.sh` の減少時の出力（`baseline-lower-message-code-doc-refs`）

`scripts/check-code-doc-refs.sh` の冒頭コメントと減少時の出力にある「…BASELINE を下げること」を、`check-import-order.sh`（束 4）・`check-md-emphasis.sh`（束 9）・`check-enum-sync.sh` ・`check-instruction-format.sh`（束 10 の追補 A）と同じ形の 4 行 ・同じ但し書きにする。減少の分岐を実際に通した出力を貼る（定数を一時的に上げて回し、すぐ戻す）。`--self-test` を持つなら合格を貼る。

### #2 「`mcp__*` は deny」の古い文言の追随（`mcp-deny-wording-followers`）

PR を見張る権限（`mcp-allowlist-guard.sh`）で、`mcp__*` は一括 deny から「許可リストの 6 つだけ通す」へ変わった（2026-11-18）。古い文言が残る箇所を直す：

| 箇所 | 直し方 |
|---|---|
| `.claude/commands/implement_plan_full.md` ・`.claude/commands/incorporate_plan.md` の「`mcp__*` は今も deny」 | 「`mcp__*` は許可リストの 6 つ（PR の見張り ・PR と CI を読む）だけ通す」へ。**直したら `/sync_codex_config to-codex` を回し、製造 Skill へ派生させる**（`AGENTS.md` §13） |
| `docs/process/deny-rules-inventory.md`（表の `mcp__*` の行 ・多層防御の表） | 「2026-11-18 に許可リストのフック（`mcp-allowlist-guard.sh`）へ移った ・main へ届く 7 つは名指しで deny」を添える |
| `docs/process/design-desk-isolation.md` ・`docs/process/remote-ops.md` の歴史の説明（「MCP を一括 deny した理由」）・`scripts/design-desk-arm.sh` の注記 | 時点を付ける（「2026-07-20 に…。2026-11-18 から許可リストのフック」） |
| 上の (a) の全数で見つかったほかの箇所 | 現在形の誤りなら直す ／ 歴史の記録なら残す（どちらにしたかを表にする） |

**playbook の 2 か所（`playbook-change-and-design-docs.md` ・`playbook-writing-instructions.md`）・`.codex/rules/default.rules`・監査 ・アーカイブは変えない。**

### #3 settings の冒頭の注記（`settings-branch-protection-note-stale`）

`.claude/settings.json` の `_comment` の「正史 main の真の担保はサーバ側の branch protection」は、今は branch protection を使っていない（`remote-ops.md` §6 第 0 層「見送り」・セキュリティは無料の範囲）。**実態に合う文の差分を作り、完了報告に逐語で貼る**（`jq empty` が通ることを確かめる）。**settings は編集せず、当てるのは開発者。**

### #4 knip の残りの当たり（`knip-leftover-reexports`）

束 9 の完了報告 §2-3 の残り 12 件のうち、当たりの 11 件（使われない再 export 9 ・`pngToPdf` ・`MaterializeRequest`）を直す。**消す前に、それぞれ本当に使われていないかを `grep`（テスト ・E2E ・`scripts/` を含む）で確かめ、表にする。** 使われていたら消さずに報告する。誤検出の `KeyboardTargetsAreDisjoint` は消さない。直した後に `cd web && pnpm dlx knip@6.44.0 --no-progress --reporter compact` を回し、残りが誤検出 1 件だけになったことを貼る。

### #5 ほかの spec の E2E のヘルパ（`ryu-character-id-other-specs`）

束 10 で共通化しなかった `ryuCharacterId`（m12-06 ・m23-01〜09 の本体が違う型）と、ほかの spec の `createCombo`（14 種）を、束 10 と同じやり方（本体を空白を畳んだハッシュで組に分ける ・同じものだけを `web/e2e/support/` へ）で共通化する。**振る舞いは 1 つも変えない。** 本体が違うものは無理に揃えず、残した理由を表に書く。数えた数と置き換えた数を表にする。

## テスト

- `check-*.sh` の全数（`check-artifact-integrity.sh` を最初に）・`check-e2e-watch.sh`。
- **段 (ii)**＝`go test -count=1 ./...` ・`go test -count=1 -tags=debug ./...` ・`cd web && pnpm test --run` ・`make e2e`（全数。`web/src` ・`web/e2e` を触るため。**他の検査と並べずに単独で、時間の上限を長くとる**＝`E-976` ・`E-990`）。型検査（`pnpm exec tsc --noEmit -p tsconfig.json` ・`pnpm typecheck:e2e` ・`pnpm lint`）。**基準値は編集を始める前に取り終える**（`E-934`）。
- **破壊確認**＝(1) #1 の減少の分岐を通す（上）／ (2) #5 の共通のヘルパの値を一時的に変えると、置き換えた spec がすべて赤になる。**必ず戻し、`git status --short` を貼る。**

## 完了条件

- #1〜#5 が報告にあり、Plan の承認が引用されている（#2 を飛ばしたならその理由）。
- `check-*.sh` ・段 (ii) ・型検査が緑。knip の残りが誤検出 1 件だけ。
- `git diff --stat` を貼る（`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・playbook ・`.claude/settings.json` ・`internal/` ・`cmd/` ・`migrations/` ・`.codex/` ・`go.mod` ・`web/package.json` は 0 行のはず）。
- `.claude/commands/` を変えたので `/sync_codex_config to-codex` の結果を報告に書く。
- 申し送りは followup の原稿の形で（設計卓が畳む）。
- コミットして push する（最初にすることの 1 のとおり）。

## やらないこと

- playbook ・`.codex/` ・settings の編集。knip の当たり 11 件の外のコードの整理。テストの数 ・振る舞いを変えること。`table-width-locale-changes-unwatched`（判断が要る）。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
