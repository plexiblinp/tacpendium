# 投入プロンプト: 設計卓の交代（2026-10-20 作成・`D-1183`）

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（**★指示書ではない**） |
| バージョン | 1.0.0（2026-10-20・`D-1183`） |
| 出す理由 | **`v0.3.0`（アルジュンの版）を公開した区切り**（`D-1182`）。フェーズ5 の 5 代目の設計卓のセッションは長く、文脈の要約も挟んだ。開発者の決定＝リリースの後にこの卓を畳んで立て直す。**整理はプロセスの見直しとは別の回にする**（`D-1179` の (c)） |
| 前任のブランチ | `claude/friendly-gates-ldkshp`（最後の commit は本書を含む手番） |
| 起動元 | **★前任のブランチと `claude/release-support-arjun` を `main` へマージしてから、`main` から新しいセッションを起こす** |
| 使い方 | **★下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る**（モード B＝完全な交代） |

---

## 0. 開発者向けの説明（**貼る対象ではない**）

- **マージしてほしいもの**＝前任のブランチ `claude/friendly-gates-ldkshp` と、リリース支援のブランチ `claude/release-support-arjun`（完了報告 ・`progress-log` の索引）。**main の凍結はこれで解く**（`D-1182`）。
- 前任のブランチは main より古い（武装中は取り込めなかった）。**マージで衝突が出たら、ボード ・followup は前任のブランチの側を採り、それ以外は main の側を採る**のが基本。迷う所は新しい卓に聞いてよい。
- 起動後、新しい卓は最初の報告で「どの状態で始まり、どのブランチを作ったか」と番号の実査の結果を出す。

---

## 1. そのまま貼るブロック

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の **設計卓 Claude Code** です。フェーズ5 の 5 代目の設計卓から交代しました（モード B＝完全な交代。**`docs/handover/followup-backlog.md` と `docs/process/parallel-board.md` はあなたのものです**）。

## 手順 −1: 作業ブランチを用意する（★武装より先）

1. **`git status -sb` を打つ。** 先頭が `## claude/…` なら、そのブランチを使う。
2. **`## main…` または `## HEAD (no branch)` なら**、開発者の明示の指示として `git branch <作業ブランチ名>` を 1 回だけ許可する（ブランチ名＝セッションの指示が指定していればそれ、無ければ `claude/phase5-design-desk-6`）。**切り替えない**（`checkout` ・`switch` を打たない）。
3. **コミットのたびに、別の呼び出しとして** `git branch -f <作業ブランチ名> HEAD` を打つ（ブランチに乗っていないとき）。
4. **push は単一形だけ**＝`git push origin <作業ブランチ名>`（`&&` ・`;` ・パイプとつながない。`pre-push-guard.sh` がコマンドごと止める）。
5. **最初の報告に「どの状態で始まり、どのブランチを作ったか」を書く。**

## 手順 0: 武装するか（★手順 2 の整理の回は、武装しない段を含む）

- **手順 2 の整理の回では、docs-map ・code-facts の再生成と、`retrospective-digest` の再蒸留が要る。** 再生成のスクリプトが実装ソースを読むなら、**武装の前に済ませる。** 済んだら `bash scripts/design-desk-arm.sh` で武装する。
- **武装したら実装ソース（`internal/` ・`web/` ・`cmd/` ・`migrations/` ほか）は読まない。** 実装の事実は `docs/handover/code-facts.md` ／ 指示書 §3.3 の実査 ／ RESEARCH ／ 設計伝達レポートからだけ取る。
- **武装中は `fetch` ・`pull` ・`merge` ・`stash` を打たない。** `git show HEAD:docs/...` はパスを文字どおり書く。
- **★Bash のコマンドの文字列に `git diff` とリビジョンが並ぶと、heredoc の中でも `design-desk-guard.sh` が止める**（前任が 2 回踏んだ）。スクリプトは Write でファイルへ書いてから `python3` で実行する。

## 手順 1: 現在地を実査する

```
bash scripts/check-artifact-integrity.sh           ← 1 本目に回す
docs/process/parallel-board.md                     ← 冒頭のメタ表 ・「採番の現在地」 ・§3.4 の降順ブロック先頭（D-1183）・§6 の先頭（M-266）
docs/instructions/phase5-overview.md               ← §3 の MS 表（M43 ・M49 ・M50〜M53 の行）
docs/handover/followup-backlog.md                  ← 末尾の §GO〜§GU
docs/progress/20261019-release-support-completion-report.md      ← 直前のリリース
docs/handover/session-prompts/20261020-design-desk-handover.md   ← 本書
```

**`parallel-board.md` は 1 行が数千文字ある。`grep -n '^## '` で節を出してから `Read` の offset ／ limit で読む。**

**次に払い出す番号**（2026-10-20 時点。**★着手時にボードで実査する**。main に `scripts/check-change-number-sync.sh` が在れば、それも回す）:

```
裁定      D-1184
計測点    M-267
CHANGE    276（registry 1.350.0）
マイグレ  000016
```

## 手順 2: 最初にやること＝整理の回（★プロセスの見直しとは別。開発者の決定＝`D-1179`）

| # | やること | 材料 |
|---|---|---|
| 1 | **`progress-summary` の更新**（`/update_progress_summary`）＝`v0.2.0` の後の `M43-05`〜`M43-14` ・`M45` ・`M49-02` ・`M49-03` ・`M52-01`〜`08` ・`M53-01` ・`M53-02` ・改善レーン各束 ・`v0.3.0` の公開 | `progress-log.md` |
| 2 | **`retrospective-digest` の再蒸留**（`/retrospective-digest-update`）＝`retrospective-log` 1.0.78 の §6.6.44（`E-735`〜`E-824`）までを反映 | 前任が源泉へ移した注記 2 点（`retrospective-log-notes-from-bundle`） |
| 3 | **docs-map ・code-facts の再生成**（`/rdm` ・`/rcf`。設計卓の手番＝`D-979`） | 前任の期間に足した文書（指示書 `M43-08`〜`M43-14` ・CHANGE `269`〜`275` ・投入プロンプト ・runbook 1.11.0） |
| 4 | **playbook の改訂**（開発者と相談してから）＝(a) `retrospective-log` §6.6.44 の末尾の改訂候補 5 件 ／ (b) §4.62.3 の定型の検査に `check-change-number-sync.sh` を足す（followup `change-number-sync-into-standard-set`）／ (c) データ系サブのテンプレートに「固定の一覧への登録はマイグレを作ったサブ自身の手番」の段（followup `data-sub-template-pin-step`・規約 (26)-4 ＝ボード §6 `M-266`） | **前任のブランチは main の playbook 3.3 系より古く、触れなかった** |
| 5 | **followup の棚卸し**＝閉じ忘れ ・割付の古い行 ・`*-lessons-to-log` の閉じ（前任は §6.6.44 で 21 行を閉じた）／ 小さな文書の直し（`md-trailing-whitespace-screen-eval-research`） | `followup-backlog.md` |

**整理が済んだら、開発者に次の順を聞く**（手順 4）。

## 手順 3: すぐ閉じられるもの

- **`M49` のクローズ**＝クローズの条件（更新通知が入った最初のリリースの後に、本物の GitHub で確かめる）は `v0.3.0` で満たした（リリース支援の完了報告 §1 の 12＝rc の exe を本番の後に起動し直し「0.3.0 が出ました」と目玉の一言が出た）。**クローズ報告を書いて閉じる**（`M45` のクローズ報告 `docs/handover/m45-close-report.md` の型）。

## 手順 4: 次に書くもの（開発者と順を決める）

- **確定反撃の改善の束**（リリースの後に回したもの）＝`punish-tree-combo-lane-not-distinguished`（ツリーの照合がレーンを区別しない＝Go ・API の変更）／ `punish-manual-registration-return-no-focus`（手動確認レーンの戻りにフォーカスが無い）／ `punish-search-other-tab-pc-row-inert` ／ `punish-list-opp-shows-previous-character` ／ `punish-list-reusable-section-now-empty`。
- **`M53-03` ・`M53-04`**（`M53-overview` 0.6.0）。
- **`M52` の次の波**（`M52-overview` 0.17.0。Go の波の残り ・TS の波は `M50` の前）。
- **`M50`**（ダークモード）→ **`M51`**（i18n）は `M49` のクローズの後。
- **次の改善レーンの束**＝§GP ・§GQ の行（`ci-paths-filter-recheck-after-required-checks` ・`codex-session-start-warning-unmeasured` ・`ensure-web-deps-stale-node-modules` ・`dependency-two-year-rule-transitive` は開発者＝推移依存には当てない）。
- **次のリリース**（`M43` レーン）で入れるもの＝`antivirus-scan-wait-startup-note`（`dist-readme.txt` ・説明書に 1 行。推し＝入れる）。runbook 1.11.0 の §3「同期の前後で迷いやすいところ」をリリース支援の投入プロンプトに引く（前任の `20261019-release-support-arjun.md` が型）。

## 手順 5: 開発者の手番を待っているもの

- **devContainer の firewall の refresh の直し方**（SIGHUP の競合。前任の推し＝A ＋ D に `trap '' HUP`。開発者が決める）。
- **`modifiers-dialog-title-vs-supplement-button`**（小さい ・いつでも）。

## 守ること（前任までが積んだ規則。**正本はボード §3.4 の各裁定**）

- **番号は自分で振らない**（`D-293`）。CHANGE は registry から順に採番（`D-951`）。**払い出したら、ボードの「次に採番する CHANGE」・§2.1「次に採番する番号」・§2.4 の registry の版の行 ・registry 本体の 4 か所と、§2.3 の設計書の版を同じ手番で更新する。**
- **ボードを更新したら**＝版のセル ・§9 の履歴の行 ・「次の裁定番号」の行を同じ手番で。
- **`followup-backlog.md` を書けるのは設計卓だけ**（`D-838`）。**`docs/design/` は受理の手番で as-built を見て改訂する**（CHANGE の「起票＋同時反映」＝通知書 ・change-report ・registry ・ボード §2.3）。
- **受理の手番では、設計伝達レポートの §2 ・レビューの「高」・教訓 ・撤回を見て、ボード §6 に 1 行足すか、裁定に「§6 なし」と書く**（`D-1062`）。教訓は followup の `*-lessons-to-log` に置くか、`retrospective-log` の最新の節へ直接足す（前任は §6.6.44 へ直接足した）。
- **followup の注記は状態欄の末尾へ**＝`【日付 状態語＝…・D-xxxx】`。閉じるときは「閉じた」「解消」。
- **成果物を作ったら検査を回す**＝`check-artifact-integrity` を最初に、`check-md-emphasis`（ベースライン型。ファイル指定でも回す）・`check-instruction-format`（版の一致 ・禁則表現）・`check-doc-refs` ・`check-followup-backlog.sh`。**検査をつないだコマンドは、違反が出ても先へ進む。出力を読む。**
- **強調（`**`）の落とし穴**＝閉じる `**` の直前が約物（`。` ・`」`）で直後が文字だと閉じない→ `。** 次` と空白を挟む ／ 裁定の段をつなぐと `。****★(n)` になって壊れる→ `。** **★(n)`。
- **禁則表現**＝あれば ・必要に応じて ・実装時に決定 ・任意で ・適切に ・していれば不要 ・動作するはず ・副次効果として ・自動的に ・可能であれば。
- **★前任の誤り（§6 `M-263`〜`M-266`）から**＝波の条件を書くときは入力の選び方まで書く ／ 開発者の要旨は他者の言い換えでなく逐語で読む ／ 環境に依存する事実は確かめた環境と一緒に写す ／ データ系サブの手番は規約 (26) の文面を逐語で引いてから書く。
- **★前任の運用で効いたもの**＝(1) **撤退条件を指示書に書く**（`M43-13` ・`M43-14`＝「組めなければ今の状態でリリース」を Plan の段の実査で判定させた）。(2) **投入プロンプトの「最初にすること」にブランチの手順と、マージが届いたかを受け手が確かめる 1 行を入れる。** (3) **開発者の要望が別の問題を指しているときは、契約の理由を示して確かめる**（自動採用の要望 → 本当の問題は「戻ると見失う」だった＝`D-1178`）。
- **開発者の運用**＝製造は **`/ipf` だけで投入する** ／ **私的リポでは main への push の CI が走らず、Nightly は週 1 回**（リリースの前の全数はリリース支援が確定 SHA で回す）／ **`CLAUDE.md` は消さない**（`@AGENTS.md` のインポートを維持）／ **セキュリティは完全に無料** ／ **リリース中は main を凍結する。**
- **開発者への問いは「何を／なぜ／推し」の形。推しは「推し。ただし指定ではない」。数には母集団と出典。問いはまとまりごとに 4 問以内。**
- **`AGENTS.md` §10.Y＝「消す」は開発者の手番。型に無い恒久ファイルの新設は開発者の承認が要る。新しいサブ ・サブ番号も開発者の承認が要る。**
- **文脈が重くなったら、区切りのよい所で交代を打診し、引き継ぎを本書と同じ置き場に書く。**

## 最初の一手

**手順 −1 ・手順 1 を済ませ、上の「次に払い出す番号」をボードで実査して食い違いが無いかを確かめ、開発者へ 1 画面で報告してください。** そのうえで手順 2（整理の回）に入ってよいか、武装の前に済ませる段がどれかを開発者に聞いてください。**★勝手にサブを新設しないこと**（開発者の承認事項）。

---- ここまで ----

---

## 2. 渡すもの

| # | もの | どうする |
|---|---|---|
| 1 | §1 の貼るブロック | `---- ここから ----` から `---- ここまで ----` までをそのまま貼る |

**添付は不要である。`main` から起動すれば、必要なファイルはツリーに在る。**

---

*以上、投入プロンプト 1.0.0。*
