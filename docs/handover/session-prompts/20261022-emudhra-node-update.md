# 投入プロンプト: eMudhra の件の続き——Node.js の修正版へ上げる（作業 5）と、依存の凍結の解除の材料

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-10-22・`D-1194`） |
| 宛先 | **武装しない** Claude Code セッション。**`20261021-emudhra-go-1-26-10.md` のセッションが走っていればそこへ続けて貼る**（同じブランチ ・同じ完了報告に §5 を足す）。終わっていれば新しいセッションで（`main` から起こす） |
| 題 | 開発者の追加連絡（2026-10-22）の作業 5 ＝ Node.js を修正版へ。作業 3（依存の凍結）の解除の条件を満たすための材料 |
| 目的 | **Node.js は自分の証明書の一覧を持つため、OS の更新では守れない**（npm ・pnpm がレジストリと通信するとき、偽の証明書を受け入れうる）。修正版＝2026-10-21 のセキュリティリリース（22.23.4 ・24.22.1 ・26.12.1。eMudhra の鍵を含む鎖を拒み、同梱の証明書を更新） |
| 前提 | (1) **系列はまたがない。** 20 系以前は修正が出ないため、上げずに報告して開発者の判断を仰ぐ。(2) **Node の版の上げは開発者の依頼による承認済み。** (3) **凍結（`D-1193`）はまだ効いている**＝本作業でも依存を足さない ・更新しない。`pnpm install --frozen-lockfile` だけ |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを貼る |

---

## 投入プロンプト

---- ここから ----

eMudhra の件の続きです（開発者の追加連絡・2026-10-22）。Node.js の修正版が 2026-10-21 のセキュリティリリースで出ました。**作業 5** を行います。

## 最初にすること

1. **前の作業（`20261021-emudhra-go-1-26-10.md`）のセッションの続きなら**、同じブランチ `claude/emudhra-go-1-26-10` で続け、同じ完了報告 `docs/progress/20261021-emudhra-response-completion-report.md` に **§5** を足す。**新しいセッションなら**、`git branch --show-current` を単独で打ち、`main` か空なら開発者へ「`claude/emudhra-node-update` を作ってよいですか」と聞く。許されたら `git branch claude/emudhra-node-update` を 1 回だけ打ち（切り替えない）、コミットのたびに別の呼び出しとして `git branch -f claude/emudhra-node-update HEAD`、push は `git push origin claude/emudhra-node-update` の単一形。完了報告は `docs/progress/20261022-emudhra-node-update-completion-report.md`。
2. **設計卓のブランチが main に入っていることを確かめる**＝`grep -n 'D-1194' docs/process/parallel-board.md` が 1 行以上。無ければ開発者へ伝えて待つ。
3. `bash scripts/check-artifact-integrity.sh` を回す。

## 立ち位置

- **凍結は解けていない**（`D-1193`）。`pnpm add` ・`pnpm update` ・`npm install <pkg>` ・`go get` ・Python のパッケージの追加をしない。依存の導入は `pnpm install --frozen-lockfile` だけ。**凍結を解くのは設計卓が本作業の完了を受理したとき**（開発者の連絡の条件）。
- `docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` を編集しない。番号を自分で振らない。

## 作業 5：Node.js を修正版へ

1. **今の Node.js の系列と、版を書いている箇所を全数で実査する**＝`.nvmrc` ・`.node-version` ・`web/package.json` の `engines` ・`packageManager` ・`.github/workflows/*.yml` の `setup-node`（`node-version` ・`node-version-file`）・`.devcontainer/`（ベースのイメージ ・`Dockerfile` の ARG ・features ・`devcontainer.json`）・`Makefile` ・`scripts/` ・`AGENTS.md` ・`DEVELOPMENT.md` ・`docs/process/rules-commands-and-env.md` ・`docs/process/public-release-runbook.md`。**走査の語は `node` ・`NODE_VERSION` ・`node-version` ・`engines` ・版の数字（例＝`22.` ・`24.`）で引く**（playbook §4.78）。**各箇所の今の版を表にする。歴史の記録（`docs/progress/` ・裁定）は直さない。**
2. **系列ごとに上げる。系列はまたがない。**
   - 22 系 → **22.23.4** 以上 ／ 24 系 → **24.22.1** 以上 ／ 26 系 → **26.12.1** 以上
   - **20 系以前なら上げずに、その旨を報告して止める**（開発者の判断を仰ぐ）。
   - **箇所によって系列が違えば**（CI と devContainer で別の系列等）、その事実を表に書き、それぞれの系列の修正版へ上げる。系列をそろえるかは開発者の判断として報告に書く。
3. **全箇所を同じ手番で同期する。** 1 か所だけ上げて残りが古いままにしない。
4. **確かめる**（出力はコマンド自身のものを逐語で貼る。確かめた環境〔クラウド ／ devContainer〕を一緒に書く＝playbook §4.82）：
   - `node --version` ・`pnpm --version`
   - `cd web && pnpm install --frozen-lockfile`
   - `cd web && pnpm run build` ・`pnpm typecheck` ・`pnpm typecheck:e2e` ・`CI=true pnpm test`
   - `make e2e`
   - **この環境の Node を修正版にできない**（devContainer のイメージの再ビルドが要る等）なら、入れる手順を開発者向けに書く（再ビルドは開発者の手番）。CI の側は、ワークフローの版を上げた PR の run で確かめる。

## 凍結の解除の材料（§5 の末尾に書く）

開発者の連絡の条件＝**作業 5 の完了を確かめたら Node（`pnpm add` ・`update`）と Go モジュールの凍結を解除。Python のパッケージは pip ≥ 26.2.2 の環境でだけ解除。** ⇒ 次を事実として並べる（解除の判断は設計卓）：

- **Node**＝作業 5 で上げた全箇所と、各環境（CI ・devContainer ・クラウドのセッション）の `node --version`。
- **Go**＝作業 1 の結果（Go 1.26.10 の全箇所の同期）。**前の作業が未了なら「未了」と書く。**
- **Python**＝作業 2 の結果（pip ・uv ・certifi を使う環境の有無と、それぞれの pip の版）。

## 報告の形（完了報告の §5）

- 変更前 → 変更後の版（箇所ごとの表）・変更したファイルの一覧 ・install ／ build ／ test ／ E2E の結果。
- 凍結の解除の材料（Node ／ Go ／ Python）。
- 判断に迷った点。
- `git diff --stat` を貼る（`web/pnpm-lock.yaml` ・`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` は 0 行のはず。lockfile が変わったら理由を書く）。
- コミットして push する。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
