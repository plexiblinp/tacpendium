# 投入プロンプト: AGENTS.md を軽くする（Git の重複 ・経緯の段落 ・強調の密度）

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-11-17・`D-1371`） |
| 宛先 | **武装しない** Claude Code セッション（改善レーン。`main` から起こす。Claude Code on the web でよい） |
| 題 | 独立監査（2026-11-10）の C3 ・C4 ・C5 を `AGENTS.md` に当てる。**節番号 §1〜§13 は変えない** |
| 目的 | 毎ターン全文が載る `AGENTS.md` を、いまの行動を決める規則だけに絞り、規則が強調の中に埋もれるのを止める |
| 前提 | **開発者の決定（2026-11-17）**＝(1) **並列で投入してよい**（各セッションは別の環境で動くので途中で振る舞いは変わらない）／ (2) **経緯は既存の分冊へ移す**（新しいファイルを作らない）／ (3) **★は機械で守れないが落とせない 5 件ほどだけに残す**（候補はセッションが Plan で出し、開発者が選ぶ）。**強調を減らす対象は `AGENTS.md` だけでなく `docs/process/rules-*.md` ・`.claude/commands/` も含む**（開発者は「`AGENTS.md` だけ減らす」を選ばなかった） |
| 並列 | **PR を見張る権限のセッションが §7 ・§10 の「`mcp__*` は deny」の直しを原稿で出す。** 本セッションが先に main に入ったら、向こうの原稿は縮めた後の §7 に当てて書き直す（後にマージする側が数え直す）。束 9 ・`M58-02` ・`M56-03` とは触る面が違う。**束 9 が CI に検査の段を足す ⇒ 束 9 が先に main に入っていたら、マージの前にその 8 本を手元で回す**（`E-965`） |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

## 補足（プロンプトには含めない）

- 監査の表＝`docs/audits/20261110-independent-process-audit.md` の C3 ・C4 ・C5（いずれも「高」）。
- `CLAUDE.md` は消さない（開発者の運用）。`web/CLAUDE.md` も触らない。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。`AGENTS.md`（全セッションが毎ターン読む規約の正本）を軽くします。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. **`git status -sb` を単独で打つ。** 先頭が `## main…` か `## HEAD (no branch)` なら、`git switch -c claude/agents-md-slimming` を単独で 1 回だけ打つ（`docs/process/remote-ops.md` §6.1.1）。push は `git push origin <作業ブランチ名>` の単一形だけ。
2. **設計卓のブランチが main に入っていることを確かめる**＝`grep -n 'D-1371' docs/process/parallel-board.md` が 1 行以上。無ければ開発者へ「設計卓のブランチのマージが届いていません」と伝えて待つ。
3. `bash scripts/check-artifact-integrity.sh` を回す。
4. 読む＝`AGENTS.md` の全文 ／ `docs/audits/20261110-independent-process-audit.md` の C3 ・C4 ・C5 ／ `docs/process/remote-ops.md` §6 ／ `docs/process/rules-*.md`（すでに「規則 1 行 ＋ ポインタ」の形を採っている分冊）／ `CLAUDE.md` ／ `docs/human-notes/codex/README.md` §2（Codex が `AGENTS.md` を読む）。

## 立ち位置

- **節番号 §1〜§13 と節の見出しの語を変えない。節を消さない。**（リポジトリ中の多くの文書が `CLAUDE.md §N` ・`AGENTS.md §N` で引く）。小節（§10.X ・§10.Y 等）の見出しも変えない。
- **規則の中身を変えない。** 縮めるのは言い方 ・重複 ・経緯だけ。**規則を 1 つでも落としたら、それは誤り**（下の「落とさない検査」で確かめる）。
- **経緯は既存の分冊へ移す。新しいファイルを作らない**（開発者の決定）。移し先の見込み＝Git の経緯（`D-929` の実害 ・`D-1272` ほか）は `docs/process/remote-ops.md` §6 ／ 停止規律の経緯（`D-838` ・`D-828`）は、その裁定を持つ文書を指す 1 行（ボードの裁定は書き換えられない記録なので、`AGENTS.md` に「経緯＝ボード `D-838`」と指すだけにする）／ `CLAUDE.md` の 3 段の説明は `CLAUDE.md` 側にすでに在る。**移し先が無い経緯は Plan で示し、開発者に問う。**
- **`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` を編集しない。** `CLAUDE.md` ・`web/CLAUDE.md` を消さない ・弱めない。
- **Plan Mode で始める。** Plan に次を並べ、開発者の承認を得てから書き換える：(a) 節ごとの今の字数と、縮めた後の見込み ／ (b) C3＝§7 と §10 の Git の重複の対応表（どの文を §7 に残し、§10 は「禁止の一覧 ＋ §7 を見よ」にするか）／ (c) C4＝外す経緯の段落の一覧と移し先 ／ (d) **C5＝★を残す候補 5 件ほど**（機械で守れないが落とせない規則。候補ごとに「なぜ機械で守れないか」を 1 行）。**どれに★を残すかは開発者が選ぶ** ／ (e) `AGENTS.md` の文言を読む機械（下の #4）の一覧と、壊さない手当て。
- 出力は**完了報告 1 本**＝`docs/progress/20261117-agents-md-slimming-completion-report.md`。`docs/progress/progress-log.md` に索引の行を 1 行。**レビュー**は独立したレビューを 1 回通し、`docs/progress/20261117-agents-md-slimming-review.md` に置く。

## やること

1. **C3（Git の重複）**＝§7 を Git の規則の正本にし、§10 の「Git 操作」は禁止の一覧と「§7 を見よ」に縮める。取り込みの 5 つの形 ・`switch -c` の単一形 ・push の単一形 ・武装中の扱いは、§7 に 1 回だけ全文で書く。
2. **C4（経緯）**＝日付 ・裁定番号つきの「なぜ」の段落を移し先へ移し、`AGENTS.md` には規則 1 行と「経緯＝<移し先>」の 1 行を残す。冒頭の位置づけ（`CLAUDE.md` との関係）は 3 行ほどに縮める。
3. **C5（強調）**＝`AGENTS.md` の★は開発者が選んだ 5 件ほどだけ。太字は 1 文の要の語だけ。「必ず」「絶対」は、機械で守っている規則では外し、守る機械（フック ・検査）の名前を書く。**同じ方針を `docs/process/rules-*.md` と `.claude/commands/` にも当てる**（★は外す。分冊 ・コマンドで落とせない規則は `AGENTS.md` の 5 件ほどに含めるか Plan で示す）。**★束 9 が `rules-machine-checks.md` ・`rules-dependency-policy.md` を触る** ⇒ その 2 本は束 9 が main に入った後に当てるか、後にマージする側が数え直す。`.claude/commands/` を変えたら `/sync_codex_config to-codex` で製造の Skill へ写すかを報告に書く。
4. **`AGENTS.md` の文言を読む機械を壊さない**＝`grep -rln 'AGENTS.md' scripts/ .claude/hooks/ .claude/commands/ .codex/` で全数を出し、本文の語 ・見出し ・マーカーを照合しているもの（例＝`check-stop-discipline.sh` が §9 を見る ・`session-start.sh` ほか）を表にする。縮めた後もそれらが緑で、照合している語が残っていることを示す。
5. **Codex の側**＝`AGENTS.md` を正本とする派生（`.codex/` ・製造の Skill）に写しがあれば、`/sync_codex_config to-codex` の要否を報告に書く（`AGENTS.md` §13）。
6. **落とさない検査**（使い捨てのスクリプトでよい。全文と出力を報告に貼る。**直したファイルすべてに当てる**）＝(a) 直す前の `AGENTS.md`（と分冊 ・コマンド）の規則の文（「〜しない」「〜する」「禁止」「許可」を含む文）を全数抜き出し、直した後の `AGENTS.md` か移し先に、同じ意味の文が在ることを 1 件ずつ対応表にする ／ (b) 直す前に出ていたファイルのパス ・スクリプト名 ・裁定番号のうち、直した後の `AGENTS.md` から消えたものを全数並べ、移し先に在るか ・消してよい理由を書く ／ (c) 節の見出し §1〜§13 が全部残っている。

## テスト

- `check-*.sh` の全数（`check-artifact-integrity.sh` を最初に）・各フックの `--self-test`。`bash scripts/check-md-emphasis.sh` を直したファイルすべてに（増えていない）・`check-doc-refs.sh`（`AGENTS.md` から外したパスで dead reference を作っていない）。
- コードは変えないので、段 (ii) は回さなくてよい。回さなかったことを報告に書く。
- **破壊確認**＝落とさない検査のスクリプトに、規則の文を 1 つ一時的に消した `AGENTS.md` を渡すと、その文が「対応なし」で出る。戻して `git status --short` を貼る。

## 完了条件

- 1〜6 が報告にあり、Plan の承認（★の 5 件ほどの選択を含む）が引用されている。直す前後の字数 ・★の数 ・太字の数を表にする。
- `git diff --stat` を貼る（`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・コードは 0 行のはず）。
- 申し送りは followup の原稿の形で（設計卓が畳む）。
- コミットして push する（最初にすることの 1 のとおり）。

## やらないこと

- 規則を足す ・変える ・弱めること。節番号を変えること。`CLAUDE.md` を消すこと。分冊 ・コマンドの規則の中身を変えること（減らすのは強調と経緯だけ）。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
