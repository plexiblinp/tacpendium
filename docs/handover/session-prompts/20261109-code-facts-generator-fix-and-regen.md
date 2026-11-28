# 投入プロンプト: code-facts の生成器の直しと再生成（設計卓の交代の前）

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-11-09・`D-1304`） |
| 宛先 | **武装しない** Claude Code セッション（`main` から起こす。Claude Code on the web でよい） |
| 題 | `scripts/generate-code-facts.sh` が拾う `/api/health` の置き場を `routes.go` へ直し、`docs/handover/code-facts.md` を作り直す |
| 目的 | **8 代目の設計卓が、新しい code-facts を前提に、起きてすぐ武装できるようにする。** 今の code-facts は陳腐化 34%（定点観測 第10回。警報線 15%）。生成器を直さずに作り直すと `GET /api/health` の 1 行が黙って消える |
| 性質 | **書くのは `scripts/generate-code-facts.sh` ・`docs/handover/code-facts.md` ・報告 1 本 ・`progress-log.md` の索引行だけ**（アプリのソース ・テスト ・設計書は変えない） |
| 追跡 | followup `code-facts-health-route-moved-out-of-main-go`（§HL。`M52-09` 設計伝達レポート §4-2）。**閉じるのは設計卓**（本セッションは閉じない） |
| 実施時期 | **リリース支援のブランチと 7 代目の設計卓のブランチを `main` へマージした後、8 代目の設計卓を起こす前** |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。生成器の小さな直しと、派生資料の再生成を 1 つ行います。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. `git branch --show-current` を単独で打つ。`main` ／ 空なら `git switch -c claude/code-facts-regen` を単独で打ち、打ったことを報告に書く。
2. 前提を確かめる＝`grep -c 'D-1304' docs/process/parallel-board.md` が 1 以上 ・`docs/progress/20261108-release-support-v0-4-0-completion-report.md` が在る。どちらかが欠けたら止めて報告する。
3. `bash scripts/check-artifact-integrity.sh` を回す。

## 立ち位置

- **変えてよいのは `scripts/generate-code-facts.sh` と、その出力の `docs/handover/code-facts.md` だけ。** アプリのソース（`cmd/` ・`internal/` ・`web/` ・`migrations/`）・テスト ・設計書 ・`followup-backlog.md` ・`parallel-board.md` は変えない。番号を振らない。
- 出力の報告＝`docs/progress/20261109-code-facts-regen-report.md`。`docs/progress/progress-log.md` に索引の行を 1 行足す。報告を `bash scripts/check-md-emphasis.sh <報告>` へ渡す。

## 事実（followup の写し。★行番号は書いた時点のもの＝着手時に `grep -n 'main.go' scripts/generate-code-facts.sh` で実査する）

- 生成器の §4 は、`e.GET` で直に登録したルート（`/api/health`）を `cmd/tacpendium/main.go` から拾う。
- `/api/health` は `M52-09` の分割で `cmd/tacpendium/routes.go` へ移った。
- ⇒ そのまま作り直すと `GET /api/health` の 1 行が消え、件数の検査も同じファイルを数えるため赤にならない。
- 直す所＝読む先（書いた時点で 286 行 ・765 行）を `routes.go` へ ・表記（270 ・274 ・284 ・287 行）も合わせる。

## やること

1. **直す前に、今の生成器で消えることを確かめる**＝`cmd/tacpendium/` の下で `/api/health` を登録している行を `grep` で示す ・生成器が読むファイルの名前を示す。
2. **生成器を直す**（上の直す所。`main.go` を名指す箇所は 1 行ずつ、`routes.go` を読むべきか `main.go` のままでよいかを判断して報告に表で書く。**直すのは `/api/health` を拾う経路に関わる所だけ**）。
3. **`/rcf`（`regen_code_facts`）の手順で `docs/handover/code-facts.md` を作り直す。**
4. **確かめ**＝(a) 新しい `code-facts.md` に `GET /api/health` の行が在る ／ (b) ルートの件数が、`cmd/tacpendium/` ・`internal/api/` の登録の実数と合う（数えたコマンドを書く）／ (c) 差分の大きさ（`git diff --stat docs/handover/code-facts.md`）と、消えた行 ・増えた行の主なものを群ごとに書く（`M52-09`〜`21` の分割で動いた所が説明できるか）／ (d) `bash scripts/check-derived-docs.sh` を回し、code-facts の鮮度の判定を書く。
5. 常設の検査＝`check-artifact-integrity.sh` ・`check-md-emphasis.sh` ・`check-doc-refs.sh` ・`check-doc-inventory.sh` を回し、結果を書く。

## 完了条件

- 報告に 1〜5 があり、確かめのコマンドの出力を逐語で貼っている。
- `git diff --stat` が生成器 ・`code-facts.md` ・報告 ・`progress-log.md` だけ。
- コミットして push する（`git push origin <ブランチ名>` の単一形）。開発者が PR を出してマージする。

## やらないこと

- 生成器の他の節の改良（気づいたら報告の「申し送り」に書くだけ。設計卓が followup にする）。
- followup の行を閉じること（設計卓が受理の手番で閉じる）。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
