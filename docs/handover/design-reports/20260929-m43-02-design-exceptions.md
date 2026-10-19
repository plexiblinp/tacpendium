# 設計伝達レポート（例外レポート） — `M43-02`（次の公開の準備）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-09-29。`/ipf M43-02` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M43-02-release-prep-readme-and-manual-note.md` v1.0.4 |
| 実装コミット | ブランチ `claude/brave-franklin-9bem96` ／ 着手基点 `3df09de`。`ab86c88` ベースライン ／ `575d0ea` コマンド 4 本 ／ `f6375bc` README ・説明書 ／ `6258486` リリースノート原稿 ／ `414adc7` docs-map ／ `3c24c67` 完了報告 ／ `28532db` レビュー取り込み。本レポートと同じ手番で `claude/` ブランチへ push する |
| 関連 | 完了報告 `docs/progress/M43-02-completion-report.md` ／ レビュー `docs/progress/m43-02-review.md` |
| レビュー集計 | 高 2 / 中 3 / 低 4 ＝ 全 9 件 ・採用 5 / 不採用 3（高-2 ・中-1 ・中-2）/ 記録のみ 1（低-4）・「高」の不採用 1 件（高-2＝**開発者の決定**）・再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE 0 本 ／ マイグレ 0 本 ／ 新規依存 0 件 ／ `internal/` ・`web/` ・`cmd/` ・`migrations/` ・`docs/design/` ・`followup-backlog.md` の差分 0 |
| Plan の承認 | 2026-09-29。1 回目に開発者が「主な改善をもっと端的に。キャラデータの訂正と、GitHub トップの README などの資料の更新にも触れる」と指摘 → 1 行 6 項目に改稿した 2 回目を承認（言葉なし） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- 最重要は §4-1（リリースノートの原稿を足す手順＝開発者の手番）と §4-2（ベースラインの経緯コメント＝別の担当が直す）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 リリースノート「変更点」の置き場と足し方（as-built）

- `scripts/generate-release-notes.sh` には「変更点」を受け取る入口が無い（引数はタグだけ。入力は `dist-readme.txt` と `release-targets.sh`）。`.github/workflows/release.yml` L385 ・L416〜421 は `--notes-file` にその出力だけを渡し、`--generate-notes` も使わない。
- ⇒ 本サブはスクリプトを変えず、原稿を `docs/process/archive/20260929-release-notes-draft.md` に置いた（`check-doc-inventory.sh` の既存の型「日付つきの運用調査・裁定」）。原稿は「変更点」だけで、署名 ・検証手順は写していない（正本は 1 つ＝`DES-002` §11 ／ E-76）。
- ⇒ `DES-002` §11 に「リリースページの本文＝CI の生成物 ＋（公開の後に）開発者が先頭へ足す変更点」を書くかは設計卓の判断。入口をスクリプトへ足す案は §4-1。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### §3-1 開発者へ確認して確定した点

| 事項 | 決定 |
|---|---|
| README の節（§9.4-1） | 「この版の主な改善」1 行 6 項目（セットプレイ自動提案 ／ 確定反撃 ／ 画面 ／ データの安全網 ／ キャラデータの訂正 ／ README などの資料）。位置＝クラシック操作の注記の後、「ダウンロードと使い方」の前。日英 |
| リリースノートの骨子（§9.4-2） | 更新の前に（マイグレ ・自動の控え 3 世代 ・設定のリストア）／ 主な改善 6 点 ／ その他 ／ データの訂正（指示書 §4.2 の 5 点＋安全飛び ・派生技の表記 ・空中投げ） |
| 説明書（§9.4-3） | 冒頭の注記は指示書の例文どおり。直す 6 件＝ch03（プリセットへのリンク）・ch06（その他情報）・ch08（上のキャンセル）・ch09（設定からタグへ）・ch12（設定の中のリンク）・ch21（初回ガイドを見る）。語が変わっただけのものは直さない |
| README の節の統合と版番号（追補・2026-09-29） | 開発者の指示で「この版の主な改善」を「最近の更新」へ統合し、「**0.2.0**(2026-09-29) — 主な改善」の下へ 6 行。「開発中の機能」からセットプレイの自動提案を消した。**版番号は 0.2.0**（タグは `v0.2.0` の想定）。リリースノートの原稿にも版と日付を足した |
| ベースラインの経緯コメント（レビュー 高-2） | 開発者＝「直さず記録だけ。問題箇所を修正した上で、偽陽性なども見てから、別の担当が治す」（§4-2） |

### §3-2 推測で進めた点

- README ・リリースノートの言い回しの細部（指示書 §9.2 が推測を許す範囲）。
- リリースノートに「以前の版へ戻すときは控えから戻す」を書かなかった（Plan の骨子にはあった）。新しい版で古い控えへ戻すと、再起動で再び更新が当たるため、案内として正しくない。
- 一度は「以前の版は起動時に案内を出して止まる」と足したが、v0.1.0 にその案内は無い（M42-02 で入った）ため、レビュー 高-1 で外した。**v0.1.0 は DB が新しいとき生のエラーで止まる**（followup `db-schema-newer-than-binary-raw-error`）。

## §4 設計担当が未把握の残課題・申し送り

### §4-1 リリースの実走で開発者が行う手順のうち、本サブの成果物に関わるもの（指示書 §7.4）

1. タグを打つ → CI（`release.yml`）がリリースを作る（本文は `generate-release-notes.sh` の生成物だけ）。
2. **リリースページの本文の先頭へ、`docs/process/archive/20260929-release-notes-draft.md` の「原稿」節（コードフェンスの中身）を足す**（GitHub の画面で編集、または CI の本文と連結したファイルを `gh release edit <tag> --notes-file` で渡す）。
3. 公開リポへの同期（`public-release-runbook.md`）。README の「この版の主な改善」・注記 ・説明書 ・`README.txt` はこの同期で公開側に出る。
4. README「最近の更新」の 0.2.0 の行は本サブで足した（日付 2026-09-29）。**公開日がずれたら日付を直す**（README 日英 ・リリースノートの原稿の 3 か所）。
5. 配布物の検査（`check-release-archive.sh` ・`check-release-extraneous.sh` ・`check-manual-images.sh` ・`check-dist-readme.sh`）は `make release-archives` の後に回す（rules-work-map §1.2 のリリースの行）。

- **followup 候補（新規登録）** スラッグ案 `release-notes-changes-input` ／ 何が起きるか＝「変更点」を CI の本文へ入れる入口が無く、毎回手で足す ／ 根拠＝`scripts/generate-release-notes.sh`（引数はタグだけ）・`release.yml` L385 ／ 割付の候補＝M43 のリリースレーン（`scripts/` と `DES-002` §11 の変更。例＝原稿ファイルの引数を足し、無ければ従来どおり）。

### §4-2 ベースラインの経緯コメントが古い値のまま（レビュー 高-2・開発者の決定で不採用）

- **何が起きるか**：3 つのベースラインを下げた（`check-instruction-format.sh` の `BASELINE_FORBIDDEN` 78→0 ・`BASELINE_CHECKLIST_MISMATCH` 14→0、`check-md-emphasis.sh` の `BASELINE_BROKEN` 149→110）が、数値の直上の経緯コメントは「78 へ戻した」「2026-08-30 実測 = 14 件」「246 -> 149」のまま。`check-md-emphasis.sh` の規則「床を動かすときは測定環境も併記」も満たしていない（測定環境＝markdown-it-py 4.2.0 / Python 3.11.15）。あわせて `check-instruction-format.sh` の L47〜53（アーカイブ 155 件のうち 51 件が不一致 ／ ALLOW は直下の 9 件）も失効。
- **なぜ直さなかったか**：指示書 §2.3 の例外は「数値 3 つとコメント 2 行だけ」。開発者の決定（2026-09-29 逐語）＝「直さず記録だけ。ベースラインの経緯コメントは、問題箇所を修正した上で、偽陽性なども見てから、別の担当が治す。」
- **followup 候補（新規登録）** スラッグ案 `check-baseline-history-comments-stale` ／ 根拠＝`scripts/check-instruction-format.sh` の `BASELINE_FORBIDDEN` ・`BASELINE_CHECKLIST_MISMATCH` の直上と L47〜53、`scripts/check-md-emphasis.sh` の `BASELINE_BROKEN` の直上 ／ 割付の候補＝改善レーン（開発者の言う「問題箇所の修正と偽陽性の確認」と同じ手番）。

### §4-3 README の節に版番号が無い（レビュー 中-1・不採用 → 追補で解消）

- **【追補・2026-09-29】開発者の指示で「最近の更新」へ統合し、0.2.0 の行にしたため解消した。** 以下は当時の記録。

- 「この版の主な改善」は版番号を持たないため、次の公開で古くなる。`public-release-runbook.md` §3「リリースのたびに見直す文書」に載っていない。
- **既存行の更新候補**：runbook §3 に「README の『この版の主な改善』（日英）」を足すか、見出しに版番号を入れるかは公開時に開発者が決める。スラッグ案 `readme-highlights-per-release`。

### §4-4 `SCREENSHOT-RULES.md` の規則と暫定方針のずれ（レビュー 中-2・不採用）

- `docs/usermanual/images/SCREENSHOT-RULES.md` L43 は「撮影が済むまでは `todo`」。今回の暫定方針（`D-1038`）は「撮り直さずに枠を外し、古い画像に『参考（以前の画面）』」。
- **既存行の更新候補**：`m42-05-manual-screenshots` ・`usermanual-provisional-policy` を閉じる手番で、規則に暫定方針の例外を 1 行足すか、`usermanual-final-edition` へ送るかを決める。

### §4-5 説明書で直さなかった記述（指示書 §4.4 の「語が変わっただけ」）

- タブの枚数（ch08）・「エクスポート」→「書き出し」・削除系ボタンの名前 ・マイコンボの絞り込みの記憶 ・取込プレビューの「○」・ゲーム更新の戻り先 ・確定反撃一覧の区分 ・仮想コントローラのプリセット表記（ch12 への追記の不足）・M44-05 の見出しと幅。一覧と行番号は完了報告 §3。
- **既存行の更新候補**：`manual-combo-editor-tabs-follow` ・`manual-preset-labels-in-editor-follow` ・`manual-follow-m44-05-layout-and-titles` ・`m48-02-usermanual-and-lessons` ・`m48-03-usermanual-and-lessons` ・`usermanual-settings-screen-follow` は、誤操作を招く分だけ本サブで直した。残りは `usermanual-final-edition` へ寄せるかを設計卓が決める。

### §4-6 そのほか

- `check-enum-sync.sh`（既定は warning）が「WARN 29 件（ベースライン 28 件）」を出す。本サブは `internal/` ・`web/` に 0 行のため、本サブ由来ではない。いつ増えたかは確かめていない（要確認）。
- `check-doc-inventory.sh` が `docs/progress/M48-08-alias-collisions-report.md` を型に無いファイルとして出す（既存。本サブ由来ではない）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 3df09de -- web/ internal/ cmd/ migrations/ docs/design/ docs/handover/followup-backlog.md` ＝ 空。
- `git diff 3df09de --numstat -- README.md README.en.md` ＝ 各 `10 0`（削除 0＝足しただけ）。
- `scripts/generate-release-notes.sh` ・`.github/workflows/release.yml` は不変。`dist-readme.txt` の SHA-256 の節は `3df09de` と差分なし。
- `docs/usermanual/images/*.png` は不変（撮影は開発者）。
- `.codex/` ・`.agents/skills/tacpendium-manufacturing-workflow/` に、直した列挙と同じ記述は無い（Codex の同期は不要）。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- なし（`DES-002` §11 の追記は §1-1 ・§4-1 の判断次第。起票するなら番号は registry で採番）。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **「どの版の振る舞いか」を確かめてから利用者向けの文に書く。** 利用者向けの文（リリースノート ・README）で「以前の版は〜する」と書くときは、その振る舞いが入った日付と前回の公開日を突き合わせる。コードを読むと今の版の振る舞いしか見えず、「以前の版」も同じだと思い込みやすい（本サブ 高-1。M42-02 の案内を v0.1.0 にあると書いた）。
- **ベースラインを下げる例外を切るときは、経緯コメントの 1 行も例外に含める。** ベースライン固定型の検査は、数値の直上に経緯を書き連ねる家風である。数値だけを許すと経緯が古いまま残り、レビューで「高」として検出される（本サブ 高-2）。
