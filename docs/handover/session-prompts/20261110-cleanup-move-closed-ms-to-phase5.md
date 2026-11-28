# 投入プロンプト: 整理のセッション——クローズした MS の文書を `phase5/` へ移す

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | **1.1.0**（2026-11-15・`D-1351`。**`M57` のクローズを受けて対象に足した ・実施時期の前提を今に合わせた**）／ 1.0.0（2026-11-10・`D-1316`） |
| 宛先 | **武装しない** Claude Code セッション（整理の担当。`main` から起こす。Claude Code on the web でよい） |
| 題 | フェーズ5 でクローズした MS（`M42` ・`M44`〜`M53` ・`M57`）の指示書 ・チェックリスト ・完了報告 ・レビュー ・RESEARCH の報告 ・設計伝達レポート ・撮影の置き場を、`phase5/` のフォルダへ移す |
| 目的 | **`docs/instructions/` ・`docs/progress/` ・`docs/handover/design-reports/` の直下を、動いている MS の文書だけにする**（開発者＝「スクロールが大変になってきた」。`docs/instructions/` は直下だけで 126 本） |
| 前提 | (1) 開発者の選択＝整理のセッションを立てる（2026-11-10・`D-1315`）。(2) **先例＝`docs/*/phase4/`**（フェーズの境で移した形）。(3) 新しい道具 ・依存は入れない |
| 追跡 | 裁定 `D-1315` ・`D-1316` |
| 実施時期 | **他の製造と並列にしない**（移す文書を走行中のサブが読むため）。**【1.1.0】2026-11-15 の時点で走る製造は無い**（`M56-05` まで受理済み）。読むだけのコンボ詳細の調査（`20261115-combo-detail-redesign-research.md`）とは並列でよい。改善レーン 束 8a ・8b は本セッションのマージの後 |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

## 補足（プロンプトには含めない）

- **移さないもの**＝動いている MS（`M41` ・`M43` レーン ・`M54`〜`M56`）の文書 ・`phase5-overview.md` ・各 MS のクローズ報告（`docs/handover/m*-close-report.md`。設計卓が MS の要約の源泉として引く）・`progress-log.md` ・`progress-summary.md`。
- **`docs/handover/followup-backlog.md` ・`docs/process/parallel-board.md` の中のパスは整理のセッションが直さない**（設計卓だけが書く＝`D-838`）。報告に「直す要る行」の一覧を出させ、設計卓が受理の手番で直す。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の整理の担当です。クローズした MS の文書を `phase5/` のフォルダへ移します。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. **`git status -sb` を単独で打つ。** 先頭が `## main…` か `## HEAD (no branch)` なら、`git switch -c claude/cleanup-phase5-closed-ms` を単独で 1 回だけ打つ（`docs/process/remote-ops.md` §6.1.1）。push は `git push origin claude/cleanup-phase5-closed-ms` の単一形だけ。
2. **設計卓のブランチが main に入っていることを確かめる**＝`grep -n 'D-1316' docs/process/parallel-board.md` が 1 行以上。無ければ開発者へ「設計卓のブランチのマージが届いていません」と伝えて待つ。
3. **走っている製造が無いことを開発者に確かめる**（読むだけの調査のセッションは除く）。走っているなら待つ。
4. `bash scripts/check-artifact-integrity.sh` を回す。

## 立ち位置

- **`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` を編集しない。** 番号を自分で振らない。
- **移すだけ。中身は変えない**（直すのは §「参照を直す」の対象の行だけ）。**消さない**（`AGENTS.md` §10.Y＝消すのは開発者）。
- **Plan Mode で始める。** 移すファイルの全数の一覧（元 → 先）・直す参照の一覧 ・直さない参照の一覧（歴史の記録）を示し、開発者の承認を得てから移す。
- 出力は**完了報告 1 本**＝`docs/progress/20261110-cleanup-phase5-closed-ms-completion-report.md`（**直下に置く**）。`docs/progress/progress-log.md` に索引の行を 1 行足す。レビューは要らない（中身を変えない移動。代わりに §「確かめ」の検査をすべて回す）。

## 移すもの

対象の MS＝**`M42` ・`M44` ・`M45` ・`M46` ・`M47` ・`M48` ・`M49` ・`M50` ・`M51` ・`M52` ・`M53` ・`M57`**（`phase5-overview` §3 で「完了」の行。**着手時に §3 を読んで実査し、食い違えば止めて報告する**）。

| 元 | 先 | 中身 |
|---|---|---|
| `docs/instructions/<MS>-*.md`（overview ・指示書 ・RESEARCH の指示書） | `docs/instructions/phase5/` | |
| `docs/instructions/reviews/<MS>-*` | `docs/instructions/phase5/reviews/`（先例の形を確かめて合わせる） | |
| `docs/progress/<MS>-*`（完了報告 ・レビュー ・RESEARCH の報告 ・撮影 ・モックのフォルダ） | `docs/progress/phase5/` | |
| `docs/handover/design-reports/` のうち対象の MS のもの | 先例の形を確かめて合わせる（`docs/handover/phase4/` ほか） | |

- **先例の形**＝`docs/instructions/phase4/` ・`docs/progress/phase4/` ・`docs/handover/phase4/` の中の並び方を見て、同じ形にする。違う形にするなら Plan で理由を示す。
- **移さない**＝動いている MS（`M41` ・`M43` ・`M54`〜`M56`）・`phase5-overview.md` ・日付で始まる文書（`2026xxxx-*`。改善レーン ・リリース支援ほか）・クローズ報告（`docs/handover/m*-close-report.md`）・`progress-log.md` ・`progress-summary.md`。
- **移し方**＝`mv` で移し、`git add -A` で記録する（`git mv` が通るならそれでもよい）。**`git rm` は使わない**（deny）。

## 参照を直す

移したファイルのパスを引いている箇所を、**全部**数える（`grep -rn` で、移した各ファイルの元のパスを語にする）。

- **直す**＝(1) `scripts/` ・`.claude/hooks/` ・`.claude/commands/` ・`.codex/` ・`.github/` の中の参照 ／ (2) 規約の面（`AGENTS.md` ・`CLAUDE.md` ・`web/CLAUDE.md` ・`docs/process/rules-*.md` ・`.claude/rules/`）／ (3) 動いている文書（`phase5-overview.md` ・動いている MS の overview ・指示書 ・`progress-summary.md` の本文の参照）／ (4) コードのコメントの中の文書のパス（**`internal/` ・`web/src` ・`cmd/` に在るなら、直す前に一覧を Plan で示し、開発者の承認を得る**）。
- **直さない**＝歴史の記録（完了報告 ・レビュー ・設計伝達レポート ・裁定の文 ・CHANGE の通知書 ・`progress-log.md` の過去の行）。読み手は `docs/handover/docs-map.md` で引ける。
- **`followup-backlog.md` ・`parallel-board.md` の中の参照**は直さず、**報告に「直す要る行」の一覧**（ファイル ・行 ・元のパス ・新しいパス）を出す（設計卓が直す）。
- **`docs/handover/docs-map.md` を再生成する**（`bash scripts/generate-docs-map.sh`。本作業で生成器の対象のフォルダが変わるなら、生成器の設定も直す）。

## 確かめ

- `check-*.sh` の全数（`check-artifact-integrity.sh` を最初に）。とくに `check-doc-refs.sh` ・`check-doc-inventory.sh` ・`check-progress-log-index.sh` ・`check-instruction-format.sh` ・`check-code-doc-refs.sh` ・`check-derived-docs.sh`。**移す前と後の出力を並べる。** 赤になったら、検査が元のパスを決め打ちしていないかを見る（決め打ちなら検査の側を直し、直したことを報告に書く）。
- 段 (ii) は**コードのコメントを直したときだけ**（`go test -count=1 ./...` ・`cd web && pnpm test --run`。前に `pnpm install --frozen-lockfile`）。直さないなら、直さなかったことと理由を書く。
- **`git status --short` と `git diff --stat -M`**（移動として数えられていること＝rename の行）を貼る。移したファイルの数と、Plan の一覧の数が一致すること。

## 完了条件

- Plan の承認が引用されている。移した数 ・直した参照の数 ・直さなかった参照の数（歴史の記録）・設計卓が直す行の一覧が報告にある。
- 検査がすべて緑（または、赤の理由と直した内容）。
- コミットして push する（最初にすることの 1 のとおり）。

## やらないこと

- 中身の書き換え ・削除 ・ファイル名の変更（フォルダを移すだけ）。
- `followup-backlog.md` ・`parallel-board.md` ・`docs/design/` の編集。
- 報告に書く「申し送り」は followup の原稿の形で（設計卓が畳む）。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
