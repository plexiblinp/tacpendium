# 投入プロンプト: 設計卓の交代（9 代目 → 10 代目。2026-11-17 作成・`D-1379`）

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（指示書ではない） |
| バージョン | 1.0.0（2026-11-17・`D-1379`） |
| 出す理由 | 9 代目の卓は武装中で取り込めないため、作業ツリーが 2026-11-17 朝の main で止まっている。ほかのブランチで main に入ったファイル（`M58-02` ・`M56-03` ・AGENTS.md を軽くした報告 ・痕跡の確かめの報告）を作業ツリーで見られず、docs-map を作り直すと main より古い形を戻してしまう（前任の誤り `M-291` と同じ型）。⇒ main から起こした卓で docs-map ・code-facts を作り直す |
| 前任のブランチ | **`claude/phase5-design-desk-9-m17lm4`**（最後の commit は本書を含む手番） |
| 起動元 | **前任のブランチを `main` へマージしてから、`main` から新しいセッションを起こす** |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る（モード B＝完全な交代） |

---

## 0. 開発者向けの説明（貼る対象ではない）

- **マージしてほしいもの**＝前任のブランチ `claude/phase5-design-desk-9-m17lm4`（`f9da215` 以降の未マージ分＝`D-1375`〜`D-1379`）。**前任の docs-map は古い作業ツリーから作ったもの**。衝突したら main 側を取ってよい（次の卓が作り直す）。
- **投入待ち（開発者の予定）**＝改善レーン 束 9（`docs/handover/session-prompts/20261117-improvement-lane-bundle-9.md`）と PR を見張る権限（`docs/handover/session-prompts/20261117-manufacturing-pr-watch-permission.md`）。どちらも main から起こす。
- **開発者の手番で残っているもの**＝(1) 1 週間ほど後（11-24 ごろ）に Actions の一覧で、14 日より古くなった実行が消えているかを見る（痕跡の確かめの仕上げ）／ (2) 期限切れの fine-grained トークンを消す ／ (3) 痕跡の確かめの続報（Codex）に個人のメールアドレスが 2 つある＝コミットするなら伏せる ／ (4) リリースは急がない（機能を足してから）。
- 前任のモック（非公開。前任のセッションの持ち物）＝`M58-02`：`https://claude.ai/artifact/2JDTVmJAAHQVnhhrsc734c` ／ `M56-03`：`https://claude.ai/artifact/VCBRskCAMPFqvb9qiA9Ddx`。

---

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の **設計卓 Claude Code** です。フェーズ5 の 9 代目の設計卓から交代しました（モード B＝完全な交代。**`docs/handover/followup-backlog.md` と `docs/process/parallel-board.md` はあなたの持ち物**）。本リポジトリの規約（`AGENTS.md`）に従ってください。**`AGENTS.md` は 2026-11-17 に軽くした**（Git の正本は §7 ・§10 は禁止の一覧。規則の中身は不変＝`D-1377`）。

## 手順 −1: 作業ブランチを用意する（武装より先）

1. **`git status -sb` を単独で打つ。** 先頭が `## claude/…` なら、そのブランチを使う。
2. **`## main…` か `## HEAD (no branch)` なら**、`git switch -c claude/phase5-design-desk-10` を単独で 1 回だけ打つ（`docs/process/remote-ops.md` §6.1.1）。
3. **push は単一形だけ**＝`git push origin <作業ブランチ名>`（`&&` ・`;` ・パイプとつながない）。
4. **最初の報告に**「どの状態で始まり、どのブランチを使うか」と、**前任のブランチが main に入っているか**（`grep -n 'D-1379' docs/process/parallel-board.md` が 1 行以上）を書く。入っていなければ開発者に伝えて待つ。

## 手順 0: 武装の前にやること（武装すると実装ソースを読む生成器が回せない）

| # | やること | 理由 |
|---|---|---|
| 1 | **`bash scripts/generate-docs-map.sh` を回し、`docs/handover/docs-map.md` をコミット** | 前任は取り込めない卓だったので、docs-map が `M58-02` ・`M56-03` ・AGENTS.md を軽くした報告 ・痕跡の確かめの報告などを載せていない見込み。**中身で確かめる**（`docs/progress/M58-02-completion-report.md` ・`docs/progress/M56-03-completion-report.md` ・`docs/progress/20261117-agents-md-slimming-completion-report.md` ・`docs/audits/20261116-sec-wfx-loot-trace-check.md` が載る） |
| 2 | **`/regen_code_facts`**（`docs/handover/code-facts.md`） | `M58-02`（`RecipeSplitLayout` ・`SetupRecipeEditor` の `layout`）・`M56-03`（簡易登録）で部品 ・Props が増えた |
| 3 | **武装する**＝`bash scripts/design-desk-arm.sh` | 以後、実装ソースは読まない |

- 武装中は `fetch` ・`pull` ・`merge` ・`stash` ・`switch` を打たない。**Bash のコマンドの文字列に git の許可されていないサブコマンドの名前が入ると、heredoc の中でもガードが止める** ⇒ スクリプトは Write の道具でファイルに書いてから `python3 <path>` で回す。

## 手順 1: 現在地を実査する

```
bash scripts/check-artifact-integrity.sh           ← 1 本目
bash scripts/check-change-number-sync.sh
docs/process/parallel-board.md                     ← 冒頭のメタ表 ・【採番の現在地】・§3.4 の先頭（D-1379）・§6 の末尾（M-293）
docs/instructions/phase5-overview.md               ← §3 の M54〜M58 の行
docs/instructions/M56-overview.md                  ← サブはすべて受理＝クローズの候補
docs/handover/followup-backlog.md                  ← 末尾の §JK〜§JN
docs/handover/session-prompts/20261117-design-desk-handover-10.md   ← 本書
```

`parallel-board.md` ・`followup-backlog.md` は 1 行が数千文字ある。`grep -n '^## '` で節を出し、行は Python で切って読む。

**次に払い出す番号**（2026-11-17 時点。着手時にボードで実査する）:

```
裁定      D-1380
計測点    M-294
CHANGE    315（registry 1.389.0）
マイグレ  000017
教訓      E-982（retrospective-log 1.0.132）
followup  次の新しい節＝§JO
```

## 手順 2: 最初にやること

| # | やること | 材料 |
|---|---|---|
| 1 | **`M56` のクローズを開発者に問う**（サブ 01〜06 と 03 はすべて受理。クローズ報告は `docs/handover/m58-close-report.md` の型） | `M56-overview` 0.13.0 ・board `D-1378` |
| 2 | **`retrospective-digest` の再蒸留**（`/retrospective-digest-update`）＝前回は `E-973` まで（`D-1365`）。`E-974`〜`E-981` が前任の追加。**あわせて accept §8 の `E-965` の行を機構化済みへ移す**（playbook 3.8.0 §4.80 規約 3 に落ちた＝`D-1372`） | `retrospective-log` §6.6.44 |

## 手順 3: 受けるもの（報告が届いたら受理）

- **改善レーン 束 9**（knip の決着 ・CI の 1 段 ・フックと小物）。knip は「誤検出 1 割以下 ・10 秒以内⇒CI に情報提供 ／ 2 割超⇒やめる ／ その間⇒開発者の判断」。依存 `@radix-ui/react-accordion` を外すのは承認済み。CI の段は赤で止める。
- **PR を見張る権限**。settings の差分は開発者が当てる。受理で `AGENTS.md` §7 ・§10 と `remote-ops.md` §6 の「`mcp__*` は deny」の直しを決める（原稿は完了報告）。
- **痕跡の確かめの仕上げ**（開発者が 11-24 ごろに Actions を見る）。消えていれば followup `sec-wfx-loot-trace-check` を閉じる。消えずに説明がつかなければ再評価（秘密情報の再発行 ・配布物）。

## 手順 4: 次に書くもの（開発者と順を決める）

| 候補 | 中身 | 先に決めること |
|---|---|---|
| **簡易登録の入力を［詳細登録］へ引き継ぐ**（followup `quick-register-carry-input-to-full-create`。開発者の要望） | `M56` の後続サブ（**新しいサブ番号は開発者の承認**） | 渡し方（遷移の state ／ ブラウザストレージ＝台帳 ・CHANGE）・離脱ガードの基準値 |
| **`table-width-specs-in-stage-i`**（表の部品に触れたら段 (i) で幅の spec を選ぶ。開発者の決定＝規則でなく機械に） | 改善レーンの次の束（束 9 の後） | — |
| **`M55-03`** 特徴検索の画面 ＋ `punish-move-filter-silent-drop-on-self-change` | 特徴のデータが入ってから | 入口 |
| **`M54-04` 以降**（消費 ・重ねのバリエーション ・ジャンプ攻撃 ・構え） | 再計測の値の一覧を設計卓が先に出す | `M54-overview` |
| **リリース**（Go 1.26.11 で作り直す） | 急がない（開発者＝機能を足してから） | 出す時期が決まったらリリースノートの原稿をまとめる（`release-notes-*-drafts` ＋ M55 ・M56 ・M58 の画面の変化 ＋「上限を超える既存のデータは保存し直すときに誤りになる」＝`M57-02`） |
| **`go-sha256-unfetched-from-sandbox`** | Go の照合を固定値へ変えるか | 開発者の判断 |
| **`cloud-clone-shallow-history-scan`**（§JL） | 履歴を遡る調べの投入プロンプトに「浅いときは見られた範囲を書き、完全なクローンのコマンドを渡す」を定型で書く ／ 深くする取り込みを許すか | (b) は開発者の判断 |
| **`SUPP-001` の同じ番号の節**（§5.5.9 が 2 つ＝board §6 `M-288`） | 次の `SUPP-001` の改訂で | — |

## 守ること（正本はボード §3.4 の各裁定と playbook）

- **番号は自分で振らない**（`D-293`）。CHANGE は registry から順に採番（`D-951`）。払い出したら、ボードの【採番の現在地】・§2.1・§2.4 の registry の行 ・§2.3 の DES の行 ・registry の §1 の行 ・「236 以降」の行 ・§4 の履歴を同じ手番で（`check-change-number-sync.sh`）。
- **ボードを更新したら**＝版のセル ・§9 の履歴の行 ・「次の裁定番号」の行を同じ手番で。
- **`followup-backlog.md` を書けるのは設計卓だけ**（`D-838`）。`docs/design/` は受理の手番で as-built を見て改訂する（CHANGE の起票＋同時反映）。
- **受理の手番**＝設計伝達レポートの §2・レビューの「高」・教訓 ・撤回を見て、ボード §6 に 1 行足すか「§6 なし」と書く。教訓は `retrospective-log` §6.6.44 に `E-xxx` で足す。**指示書の「〜のとき」の分岐は、その状態を作る経路が実在するかを先に引く**（`M-292` ・`M-293`）。
- **並列の投入**＝検査を CI に足す束と並べるときは、並列の全セッションの指示書 ・プロンプトに「先に入っていたらマージの前にその検査を回す」を書く（playbook §4.80 規約 3）。
- **成果物を作ったら検査を回す**＝`check-artifact-integrity` を最初に、`check-md-emphasis`（ベースライン型）・`check-instruction-format` ・`check-doc-inventory` ・`check-doc-refs` ・`check-change-number-sync`。その後 `bash scripts/generate-docs-map.sh`、コミット、push。
- **強調の落とし穴**＝閉じる `**` の直前が約物（`）` ・`」` ・`］`）で直後が文字だと閉じない ⇒ 約物を強調の外へ出す。
- **禁則表現**＝あれば ・必要に応じて ・実装時に決定 ・任意で ・適切に ・していれば不要 ・動作するはず ・副次効果として ・自動的に ・可能であれば。
- **指示書を書くとき**＝ヘッダの表 ・§1〜§11 ・§3.3 着手前の確認 ・§9.3 撤退条件 ・§9.4 Plan で開発者が決めること（推しつき）・対のチェックリスト。**見た目の決めごとは HTML のモック（Artifact）を作って見せ、AskUserQuestion で 4 問以内に**（前任の `M58-02` ・`M56-03` で 1 回で決まった）。数で決めにくいもの（盤の大きさ等）は「確定は手動確認で」と分ける。
- **開発者への問いは対話式**（AskUserQuestion。背景を問いに書く ・推しは「推し。ただし指定ではない」）。
- **個人のメールアドレスは記録に書かない。**
- **開発者の運用**＝製造は `/ipf` だけで投入 ／ セッション投入プロンプトは `docs/handover/session-prompts/` ／ `CLAUDE.md` は消さない ／ セキュリティは完全に無料 ／ devContainer に betterleaks を入れない。
- **`AGENTS.md` §10.Y**＝「消す」は開発者の手番。型に無い恒久ファイルの新設 ・新しいサブ ・サブ番号 ・MS は開発者の承認。
- **武装した卓は取り込めない。** ほかのブランチが main に入れたファイルは作業ツリーに無い ⇒ 受理はアップロードされた報告で行い、docs-map は main から起こした卓で作り直す。文脈ではなく**作業ツリーの古さ**が交代の理由になる。

## 最初の一手

**手順 −1 ・手順 0 ・手順 1 を済ませ、上の「次に払い出す番号」をボードで実査して食い違いが無いかを確かめ、開発者へ 1 画面で報告してください。** そのうえで手順 2 を進め、手順 3 の報告が届いたものから受理します。

---- ここまで ----
