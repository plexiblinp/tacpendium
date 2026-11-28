# 投入プロンプト: 設計卓の交代（2026-11-17 作成・`D-1364`）

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（**★指示書ではない**） |
| バージョン | 1.0.0（2026-11-17・`D-1364`） |
| 出す理由 | **前任（フェーズ5 の 8 代目）のブランチは、整理のセッションの移動（`phase5/`）・改善レーン 束 8a ・8b ・版の更新が入る前の main から切られていて、武装中は取り込めない**（`fetch` ・`pull` ・`merge` をガードが止める）。⇒ docs-map ・`phase5-overview` ・`rules-machine-checks.md` を前任は直せない（`M-291`）。あわせて前任のセッションは長くなった。開発者の承認＝「区切ります。進めてください」（2026-11-17） |
| 前任のブランチ | **`claude/phase5-design-desk-8-rerlgk`**（最後の commit は本書を含む手番） |
| 起動元 | **★前任のブランチを `main` へマージしてから、`main` から新しいセッションを起こす** |
| 使い方 | **★下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る**（モード B＝完全な交代） |

---

## 0. 開発者向けの説明（**貼る対象ではない**）

- **マージしてほしいもの**＝前任のブランチ `claude/phase5-design-desk-8-rerlgk`。前任は `phase5-overview.md` ・`docs-map.md` を `D-1355` 以降触っていない（衝突を作らないため）。**衝突が出たら、board ・followup ・設計書 ・change-notes は前任の側、`docs-map.md` はどちらでもよい**（新しい卓が再生成する）。
- **`M58-01` は前任が受理した**（`D-1363`・`CHANGE-312`）。
- **すぐ投入できるもの**＝痕跡の確かめ（`docs/handover/session-prompts/20261116-sec-wfx-loot-trace-check.md`。読むだけ）。報告は新しい卓へ渡す。
- **開発者の手番で残っているもの**＝(1) devContainer の再ビルド（go1.26.11 ・node v22.23.5 を確かめる）／ (2) **配布物を Go 1.26.11 で作り直してリリース**（CVE-2026-97054 の修正は組み直したバイナリにだけ効く）／ (3) 調査の撮影のフォルダ `docs/audits/20261115-combo-detail-research/` は要らなくなったら消す（開発者の承認の置き場・今回限り）。
- 設計卓のモック（コンボ詳細 ・その場の編集の案）＝Artifact `https://claude.ai/artifact/T3rhPYps83B2d9qsbW8ckh`（非公開。前任のセッションの持ち物）。

---

## 1. そのまま貼るブロック

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の **設計卓 Claude Code** です。フェーズ5 の 8 代目の設計卓から交代しました（モード B＝完全な交代。**`docs/handover/followup-backlog.md` と `docs/process/parallel-board.md` はあなたの持ち物**）。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 手順 −1: 作業ブランチを用意する（★武装より先）

1. **`git status -sb` を単独で打つ。** 先頭が `## claude/…` なら、そのブランチを使う。
2. **`## main…` か `## HEAD (no branch)` なら**、`git switch -c claude/phase5-design-desk-9` を単独で 1 回だけ打つ（`docs/process/remote-ops.md` §6.1.1）。
3. **push は単一形だけ**＝`git push origin <作業ブランチ名>`（`&&` ・`;` ・パイプとつながない。`pre-push-guard.sh` がコマンドごと止める）。
4. **最初の報告に**「どの状態で始まり、どのブランチを使うか」と、**前任のブランチが main に入っているか**（`grep -n 'D-1364' docs/process/parallel-board.md` が 1 行以上）を書く。入っていなければ開発者に伝えて待つ。

## 手順 0: 武装の前にやること（★武装すると実装ソースを読む生成器が回せない）

| # | やること | 理由 |
|---|---|---|
| 1 | **`bash scripts/generate-docs-map.sh` を回し、`docs/handover/docs-map.md` をコミット** | 前任のブランチは `phase5/` の移動を持たず、main の docs-map は移した文書を元の場所で載せたまま（元のパス 176 件）。**`check-derived-docs.sh` の判定は当てにせず、中身で確かめる**（`docs/instructions/M47-overview.md` のような元のパスが消え、`docs/instructions/phase5/…` が載る）。followup `docs-map-regen-after-phase5-merge` を閉じる |
| 2 | **`/regen_code_facts`**（`docs/handover/code-facts.md`） | `M55-02` ほかで古くなった疑い（followup `code-facts-stale-after-m55-02`）。生成器は実装ソースを読む |
| 3 | **武装する**＝`bash scripts/design-desk-arm.sh` | 以後、実装ソースは読まない。実装の事実は code-facts ／ 指示書 §3.3 の実査 ／ RESEARCH ／ 設計伝達レポートから |

- **武装中は `fetch` ・`pull` ・`merge` ・`stash` ・`switch` を打たない**（ガードが止める）。**Bash のコマンドの文字列に git の許可されていないサブコマンドの名前（`fetch` ・`stash` ・`tag` ほか）が入ると、heredoc の中でもガードが止める** ⇒ スクリプトはファイルに書いて（Write の道具で）から `python3 <path>` で回す。
- **★前任の誤り `M-291`**＝取り込めない設計卓が、走っている ・マージ待ちのセッションが触るファイル（とくに `docs-map.md` ・overview ・`docs/process/rules-*.md`）を、そのマージより先に触った。⇒ **それらを触る手番は、そのセッションのマージの後に main から起こした卓で行う。**

## 手順 1: 現在地を実査する

```
bash scripts/check-artifact-integrity.sh           ← 1 本目に回す
bash scripts/check-change-number-sync.sh           ← CHANGE の番号の 4 か所 ・registry の版の 3 か所
docs/process/parallel-board.md                     ← 冒頭のメタ表 ・「採番の現在地」・§3.4 の降順ブロック先頭（D-1364）・§6 の末尾（M-292）
docs/instructions/phase5-overview.md               ← §3 の MS 表（M54〜M58 の行）
docs/instructions/M54-overview.md ・M55-overview.md ・M56-overview.md ・M58-overview.md
docs/handover/followup-backlog.md                  ← 末尾の §IK〜§JJ
docs/handover/session-prompts/20261117-design-desk-handover.md   ← 本書
```

**`parallel-board.md` ・`followup-backlog.md` は 1 行が数千文字ある。`grep -n '^## '` で節を出し、行は Python で切って読む。**

**次に払い出す番号**（2026-11-17 時点。**★着手時にボードで実査する**）:

```
裁定      D-1365
計測点    M-293
CHANGE    313（registry 1.387.0）
マイグレ  000017
教訓      E-974（retrospective-log 1.0.129）
followup  次の新しい節＝§JL
```

## 手順 2: 最初にやること＝前任のブランチで直せなかった 3 つ ＋ 整理

| # | やること | 材料 |
|---|---|---|
| 1 | **`docs/process/rules-machine-checks.md` に `stop-checks.sh` の 1 行**（停止のたびに常に 9 本 ＋ web の変更時 4 本 ＋ migrations の変更時 2 本を回し `tmp/stop-checks-result.md` に結果 ・手元の仕事があるときだけ赤で差し戻す ・連続 3 回で打ち切り ・新しいターンで数え直す。開発者が settings に当てて実機で確かめ済み） | followup `rules-machine-checks-stop-checks-row` ・束 8b 報告 `docs/progress/20261115-improvement-lane-bundle-8b-completion-report.md` §B #4 |
| 2 | **`phase5-overview.md` の更新**＝`M56` の行に「`M56-06` を受理＝`D-1362`・`CHANGE-311`」・`M55` の行は `M55-04` まで済み ・`M57` は完了 ・`M58` の行（`M58-01` を受理＝`D-1363`・`CHANGE-312`。残りは `M58-02`）・**束 8a ・8b ・版の更新**（`D-1358` ・`D-1360` ・`D-1361`）を必要な行へ | board §3.4 の `D-1355`〜`D-1363` |
| 3 | **`progress-summary` の更新**（`/update_progress_summary`）＝前回は §53（1.24.0）。`M54`〜`M58` ・改善レーン 束 7 ・8a ・8b ・整理のセッション ・版の更新 ・独立監査の取り込み | `progress-log.md` |
| 4 | **`retrospective-digest` の再蒸留**（`/retrospective-digest-update`）＝前回は `E-930` まで。`E-931`〜`E-969` が前任の追加 | `retrospective-log` |

**整理が済んだら、開発者に次の順を聞く**（手順 4）。

## 手順 3: すぐ受けるもの（`M58-01` は前任が受理した＝`D-1363`）

- **痕跡の確かめ（wfx-loot）**＝`docs/handover/session-prompts/20261116-sec-wfx-loot-trace-check.md`（読むだけ）。報告 `docs/audits/20261116-sec-wfx-loot-trace-check.md`。**当たったら**＝ワークフローに届く秘密情報をすべて再発行 ・その期間に `release.yml` が作った配布物を疑う（開発者の手番）。開発者の画面の確かめ 3 つ（PR の一覧 ・Actions の実行番号の欠番 ・Deploy keys ／ Webhooks ／ 秘密情報）も報告に載る。followup `sec-wfx-loot-trace-check`。
- **リリース**（開発者）＝Go 1.26.11 で配布物を作り直す（followup `release-after-go-1-26-11`）。**リリースノートの原稿をまとめるのは設計卓**＝followup の `release-notes-m57-01-drafts` ・`release-notes-m57-02-drafts` ・`release-notes-m54-02-drafts` ・`release-notes-m54-03-drafts` ＋ Go 1.26.11 の 1 行 ＋ その後の受理（`M55` ・`M56` の画面の変化）。**上限を超える既存のデータは保存し直すときに誤りになる**（`M57-02`）は必ず書く。

## 手順 4: 次に書くもの（開発者と順を決める）

| 候補 | 中身 | 先に決めること |
|---|---|---|
| **`M58-02`** 登録 ・編集画面のレシピの欄を右へ（followup `combo-editor-recipe-panel-to-right`） | `M56-06` の後（済み） | 狭い幅での置き場 ・仮想コントローラを縮めてよいか ・セットプレイの編集画面も揃えるか ・その場の編集との関係（4 点を開発者に問う）。ついで＝followup `combo-editor-basic-field-order-marker`（タブ 1 の欄に目印）・`setup-editor-step-row-390-unmeasured` ・`combo-detail-action-row-wraps-on-mobile` |
| **`M56-03`** 一覧からの簡易登録（`M56-overview` §2 #7＝キャラ ＋ レシピで仮登録） | `M56-06` の形を使えるか（followup `combo-editor-inline-new-copy-shape`＝inline の新規 ・コピーは今は全項目） | 最低限の形 |
| **`M55-03`** 特徴検索の画面 ＋ followup `punish-move-filter-silent-drop-on-self-change`（自キャラの切り替えで外して知らせる） | 特徴のデータが入ってから | 入口（技一覧 ・確定反撃サーチ ・専用の画面） |
| **特徴の訳の段の投入プロンプト**（followup `feature-translation-session-prompt`） | 開発者が特徴を入れ始めたら | — |
| **`M54-04` 以降**（消費 ・重ねのバリエーション ①③④ ・ジャンプ攻撃 ・構え） | 再計測の値の一覧を設計卓が先に出す | `M54-overview` |
| **改善レーンの次の束** | `knip-continue-decision`（決着の条件＝`knip.json` を書き当たり 12 件を直して回し直す ⇒ 誤検出 1 割以下 ・10 秒以内なら CI に情報提供 ／ 2 割を超えたらやめる）・`checks-ci-one-stage` ・`stop-test-grep-q-sigpipe` ・`combolistpage-tests-timeout-under-load` ・`setplay-e2e-helpers-duplicated` ほか | 束の中身を開発者と |
| **製造卓に PR を見張る権限**（followup `manufacturing-pr-watch-permission`・開発者の要望 2026-11-17） | `mcp__*` の一括 deny を、見張り ・読むものの allow ＋ main へ書くものの名指し deny へ | allow する道具 ・コメントの返信 ・設計卓 ・Codex への揃え ・名指しの漏れの確かめ方（followup の (1)〜(5)。権限の変更なので開発者の承認） |
| **AGENTS.md を軽くするセッション**（監査 C3 ・C4 ・C5＝経緯を分冊へ ・§7 と §10 の Git をまとめる ・★と太字を減らす。節番号は不変） | 束 8 の後（済み） | — |
| **`SUPP-001` の同じ番号の節の付け替え**（§5.5.9 が 2 つ＝board §6 `M-288`） | 次の `SUPP-001` の改訂で | — |
| **`tacpendium-setplay` へ移すもの**（`m54-sp-port-safe-jump-mode` ・`m54-03-sp-port-upper-prune` ・`m54-02-sp-port-ui-diff`） | SP の手番（公開版のリリースの後） | — |

## 守ること（前任までが積んだ規則。**正本はボード §3.4 の各裁定**）

- **番号は自分で振らない**（`D-293`）。CHANGE は registry から順に採番（`D-951`）。**払い出したら**、ボードの「次に採番する CHANGE」・§2.1「次に採番する番号」・§2.4 の registry の行 ・§2.3 の DES の行 ・registry の §1 の行 ・「236 以降」の行 ・§4 の履歴を同じ手番で（`check-change-number-sync.sh`）。
- **ボードを更新したら**＝版のセル ・§9 の履歴の行 ・「次の裁定番号」の行を同じ手番で。
- **`followup-backlog.md` を書けるのは設計卓だけ**（`D-838`）。**`docs/design/` は受理の手番で as-built を見て改訂する**（CHANGE の「起票＋同時反映」＝通知書 ・change-report ・registry ・board）。
- **受理の手番**＝設計伝達レポートの §2（契約に反する判断）・レビューの「高」・教訓 ・撤回を見て、ボード §6 に 1 行足すか、裁定に「§6 なし」と書く。教訓は `retrospective-log` §6.6.44 に `E-xxx` で足す。
- **followup の注記は状態欄の末尾へ**＝`【日付 状態語＝…・D-xxxx】`。閉じるときは「閉じた」。新しい行は末尾の新しい節へ。
- **成果物を作ったら検査を回す**＝`check-artifact-integrity` を最初に、`check-md-emphasis`（ベースライン型）・`check-instruction-format` ・`check-doc-inventory` ・`check-doc-refs` ・`check-change-number-sync`。その後 `bash scripts/generate-docs-map.sh`、コミット、push。
- **強調（`**`）の落とし穴**＝閉じる `**` の直前が約物（`）` ・`」` など）で直後が文字だと閉じない ⇒ 約物を強調の外へ出す。
- **禁則表現**＝あれば ・必要に応じて ・実装時に決定 ・任意で ・適切に ・していれば不要 ・動作するはず ・副次効果として ・自動的に ・可能であれば。
- **指示書を書くとき**＝ヘッダの表 ・§1〜§11 ・§3.3 着手前の確認 ・§4 の破壊確認 ・§9.3 撤退条件 ・§9.4 Plan で開発者が決めること（推しつき）・対のチェックリスト（`docs/instructions/reviews/`）。**検証コードは指示書の時点で番号を振る**（`M57-02` で効いた）。**「Plan Mode：不要」はセルに 1 語だけ**（playbook §8.2a）。**検査を足す束と並列で走らせる束には「マージの前にその検査を手元で回す」を書く**（`E-965`）。**表の部品を触る指示書には幅の検査を段 (i) で回させる**（`E-957` ・`E-962`）。
- **開発者への問いは対話式**（AskUserQuestion。**1 回 4 問以内**・背景を問いに書く ・推しは「推し。ただし指定ではない」）。見た目の決めごとは**モック**（HTML の Artifact）を作って見せると早い（前任の `D-1352`）。
- **個人のメールアドレスは記録に書かない。**
- **開発者の運用**＝製造は **`/ipf` だけで投入する**（RESEARCH は `/rsch`）／ セッション投入プロンプトは `docs/handover/session-prompts/` ／ **`CLAUDE.md` は消さない** ／ **セキュリティは完全に無料**（有料の機能 ・ブランチ保護を前提にしない）／ **devContainer に betterleaks を入れない** ／ 版の更新の PR では `vuln scan` の WAIT だけの赤は無視してマージすることがある。
- **`AGENTS.md` §10.Y**＝「消す」は開発者の手番。型に無い恒久ファイルの新設は開発者の承認が要る。**新しいサブ ・サブ番号 ・MS も開発者の承認が要る**（`M58` は開発者が置き場を任せた）。
- **文脈が重くなったら、区切りのよい所で交代を打診し、引き継ぎを本書と同じ置き場に書く。**

## 最初の一手

**手順 −1 ・手順 0 ・手順 1 を済ませ、上の「次に払い出す番号」をボードで実査して食い違いが無いかを確かめ、開発者へ 1 画面で報告してください。** そのうえで手順 2 を進め、手順 3 のレポートが届いたものから受理します。

---- ここまで ----

---

## 2. 渡すもの

| # | もの | どうする |
|---|---|---|
| 1 | §1 の貼るブロック | `---- ここから ----` から `---- ここまで ----` までをそのまま貼る |
| 2 | 痕跡の確かめの報告 | 届いたら新しい卓へ渡す |

**それ以外の添付は不要である。`main` から起動すれば、必要なファイルはツリーに在る。**

---

*以上、投入プロンプト 1.0.0。*
