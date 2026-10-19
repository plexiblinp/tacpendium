# 改善レーン M45 束 2 完了報告（playbook ・digest ・テンプレート ・運用の文書 ・code-facts）

| 項目 | 内容 |
|------|------|
| 投入プロンプト | `docs/handover/session-prompts/20261001-improvement-lane-m45-bundle-2.md`（D-1104 の行を含む版） |
| 着手日 | 2026-10-04 |
| 起点 | `295fbfe`（Merge PR #337） |
| 作業ブランチ | `claude/ecstatic-goodall-sf6r95` |
| コミット | `6347eff`（P-1〜P-7 ・data テンプレート）／ `0aa694f`（版セル ・測定環境 ・見直しの手番の案）／ `87f8f4a`（playbook §4.60 ・失効記述 ・退役節）／ `e1b05f1`（依存 ・法務 ・ledger ・runbook）／ `0d20508`（code-facts）／ `059e445`（digest）／ 本報告のコミット |

## 0. ブランチ（投入プロンプト §0）

- 開始時の `git status -sb` は **`## claude/ecstatic-goodall-sf6r95`**（このセッションのシステムの指示が指定したブランチ。クリーン）。**⇒ §0-2 に当たり、そのまま使った。ブランチは作っていない。** `git branch -f` は不要だった（作業ブランチ自体を checkout している）。
- push は `git push origin claude/ecstatic-goodall-sf6r95` の単一形だけ。**2 度、commit と push を 1 回の呼び出しにつないで `pre-push-guard.sh` に止められた**（単一形で打ち直した）。**1 度、検査のコマンドに git の退避系のサブコマンドの一覧を混ぜて権限で拒否された**（外して打ち直した。退避は行っていない）。
- 取り込み系の git 操作は打っていない。

## 1. 一覧（§2 の全行）

**★各行は `docs/handover/followup-backlog.md` の行（状態欄の最後の注記）と、名指しされたファイルの今の中身を突き合わせてから直した。**

### 1.1 playbook ・digest ・テンプレート

| スラッグ | 台帳 | 結果 | 触ったファイル |
|---|---|---|---|
| `meta-version-cell-accumulates-history` | L273 | **部分**。名指しの 2 本（`M19-overview` ・`phase4-overview`）はアーカイブ ・設計卓の文書のため触っていない。**`M{N}-overview` テンプレートは既に「本セルは現行版と日付だけ」と §改訂履歴を持っていた。欠けていたのは `phase{N}-overview` テンプレートだけ**だったので、版セルの注記と §改訂履歴（記入指針に「版を検査で拾うときは逐語アンカーを `grep -m1`」＝playbook §4.22(3)）を足した。台帳が名指しした `parallel-board.md` ・`m19-desk-status.md` は既に解消（`M45-RESEARCH-01` の観測どおり） | `docs/instructions/templates/phase{N}-overview.template.md` |
| `instruction-change-column-lacks-subject` | L282 | 直した。data テンプレートの CHANGE 欄に「起票するのは設計担当（設計卓）。製造は通知書を書かず、要否の判定と材料を完了報告 ・設計伝達レポートへ」＝playbook §16.1。標準テンプレートは CHANGE 行を持たず §7.4 の記入指針に主語が在るため触っていない | `M{N}-{NN}-data.template.md` |
| `data-template-dod-go-test-stale` | L2876 | 直した。DoD を `make test-go-debug`（`rules-work-map` §2.2・`!debug` を触ったら `make test-go` も）へ | `M{N}-{NN}-data.template.md` |
| `e2e-measurement-env-not-representative` | L830 | 直した。**置き場を名指しの playbook ・digest ではなく `rules-verify-and-report.md` §4.37 にした**（理由＝測るのは製造であり、§4.37「計測器と母数」の段落の続きが最も近い。playbook §18.7 の「製造が守る規則は `rules-*.md`」に従った）。コア数と worker 数を値に添え、添えていない倍率を一般化しない | `docs/process/rules-verify-and-report.md` |
| `no-periodic-lesson-lint-review` | L1101 | `no-periodic-lesson-lint-review` | **閉じる**（同じ手順の §2 の 5 ・7 ・9） |
| `design-desk-artifacts-are-all-advance-deliverables` | L2031 | 直した。§4.60 に手順 5（投入可の判定に「このサブが読む設計卓の資料はすべて main にマージ済みか」）と実例 `M32-01` | `playbook-change-and-design-docs.md` |
| `playbook-common-12b1-model-allocation-stale` | L2875 | 直した。§12.B-1 の表から `model-allocation` を外し、退役と現行（`model-upgrade-ops.md` §0）を注記 | `playbook-common.md` |
| `playbook-retired-sections-still-referenced` | L2877 | 直した。退役した §6 ・§9 を番号で指す本文 4 か所（writing L24 ・L72 ・L76、common L126）を「退役＝`D-969`。現行はテンプレート §N」へ。**「§9.1」「§9.2」「§9.4」は指示書の §9 を指すため触っていない** | `playbook-writing-instructions.md` ／ `playbook-common.md` |
| `digest-e620-desk-side-phrase` | L2902 | 直した（**移さずに解消**）。`E-620` の設計卓の側の句は **playbook §4.75 規約 2（3.1.0）に既に在る**。⇒ writing へ移すと写しになるため、機構化済み一覧に「§4.75 規約 2 に在る」と 1 行書き、verify §5 の行は製造の側として残した | `retrospective-digest-mechanized.md` |
| （`D-1104`）P-1〜P-7 | 行なし | **直した。文言は案のまま**（変えたのは下の 3 点）。P-1＝§4.78 新設（本文 ＋ 索引）・P-2＝§4.75 規約 4・P-3＝`rules-work-map` §4.46・P-4＝data テンプレ §3 ＋ data チェックリスト §1・P-5＝チェックリスト §0.3・P-6＝指示書テンプレ §7.2・P-7＝§13.3。索引 3.1.1 → **3.2.0**、更新履歴に P-1〜P-7 と同じ手番の台帳の行を書いた | 下の注 |

**P-1〜P-7 で案から変えた点（理由）**:

1. **P-1 のテンプレートの 1 行**——案は「`M{N}-{NN}-review-checklist.template.md` の『テスト ・ドキュメント』の記入指針へ」だったが、**同テンプレートに「テスト ・ドキュメント」という節は無かった。** 否定形確認の項目が並ぶ §8「ドキュメント ・進捗ログ」へ**記入指針ではなくチェック項目として**置いた（規約 4 の文言が「チェックリストに置く」のため）。
2. **P-1 の本文**——案の前置き（実例 5 サブ ・§4.63 との違い）を節の冒頭の 1 段に畳んだ。表と規約は逐語。
3. **P-4 の置き場**——data テンプレートには §3.3 が無い（§3 が「Plan Mode 着手前確認」）。**§3 の記入指針の末尾**に置いた。対の 1 行は data-review-checklist の §1（着手前）へ。
4. **P-3**——`rules-work-map.md` のメタ表の版（1.1.1）は上げていない。**§1.2-8 で触ってよいのは §4.46 だけ**のため（`M45-02` が同書を直す）。版を上げるかは `M45-02` の後に設計卓へ。

### 1.2 運用の文書

| スラッグ | 台帳 | 結果 | 触ったファイル |
|---|---|---|---|
| `license-allowlist-missing-categories` | L625 | **部分**（事実と提案）。**規約の列は変えていない**（開発者が持つ規約）。2026-10-04 に再走査（321 件）。**新しく `MIT-0`（`@csstools/color-helpers`・jsdom 経由のテスト時のみ）が現れていた。** 区分ごとの提案（`0BSD` ・`MIT-0` ・`Zlib` は許可列へ、`CC-BY-4.0` は個別の例外）を「開発者の判断待ち」節に | `docs/process/rules-dependency-policy.md`（1.0.0 → 1.1.0） |
| `deps-upstream-stale-5` | L626 | **部分**（事実と提案）。5 件の上流の最新の公開日を registry ・module proxy で再確認（変化なし）。提案＝「既存は容認、新規にだけ 2 年の基準」。**`go.mod` ・`web/package.json` は触っていない** | 同上 |
| `instruction-ledger-stale-counts-m24-07` | L1032 | 直した（**追記の注**）。`M24-RESEARCH-01` §5 の実測の段落の直後に注を 1 段（`M24-07` 着手時は 607 ／ 26）。**本文は書き換えていない。** **★作成時点で既に違っていたのかは確かめられなかった**（作業ツリーが浅い clone で、最古のコミットが 2026-09-26） | `docs/progress/phase3/M24-RESEARCH-01-report.md` |
| `repo-folder-structure-cleanup` | L1121 | **直さなかった**（移す ・消すは開発者の手番）。**事実の更新**：`D-746` が挙げた「ルート直下 `human-notes/codex/README.md` と役割が重なる」は**解消済み**（ルートの `human-notes/` は不在。`M26` の `D-660` で `docs/human-notes/codex/` へ移した）。残るのは「`docs/human-notes/codex/` という階層が不自然か」だけで、**`D-660` はその置き場を開発者案として採った経緯がある**。候補は §5 | なし |
| `process-review-cadence-undefined` | L1437 | `process-review-cadence-undefined` | **閉じる**（手順が決まった＝`docs/process/20261004-process-review-cadence.md`。初回の時期は設計卓が決める） |
| `process-weight-observation` | L1728 | **部分**（方法と初回の試し）。同じ案の文書 §3 に方法（差分の行数の 3 区分の比・黄信号 3 つの測り方・記録先）と、直近 4 サブの初回の試し。**トークンの実数はリポジトリに残らないため行数で代用した**（推測：比の傾向は行数でも追えると仮定した） | 同上 ／ `progress-log.md`（索引行のみ） |
| `legal-decision-docs-have-no-decision-date` | L1909 | **部分**。2 本のヘッダに「判断日：未記入（開発者が記入する）」「前提を最後に再点検した日：2026-09-11（`M26-03`）」「記録から言えること」を 1 行ずつ。**判断日は §4 で開発者に確かめる** | `docs/legal/combmgr-framedata-legal-decision.html` ／ `docs/legal/combmgr-battlelog-source-decision.md` |
| `field-test-blocked-by-devcontainer-port-forward` | L1965 | 直した。§4「詰まったときの見どころ」に 1 行（二重起動の判別が devContainer を見つけて `exit 0`・回避 2 つ）。**メタ表の版は上げていない**（版セルに履歴を積む形のため。§5 候補） | `docs/process/public-release-runbook.md` |

### 1.3 code-facts ・digest

| スラッグ | 台帳 | 結果 | 触ったファイル |
|---|---|---|---|
| `code-facts-stale-17-percent` | L1612 | 直した。再生成の前の `check-derived-docs.sh` は **316 / 1217 件（26%）**、後は **0 / 1217 件・✅ 最新**。差分の要旨は §6 | `docs/handover/code-facts.md` |
| `code-facts-stale-after-m44-05` | L2922 | **部分**。`CharacterInfoBar` は消え `PageTitle` が載った。**`lib/nav-current.ts` は載らない**——生成器は `web/src/lib/` の関数 ・型を抽出しない（射程外）。束 1 の見込みどおり §4 に `/api/auth/*` 4 行が増え、§4-1 の誤った 4 件が消えた | 同上 |
| （`D-1095`）digest の再蒸留 | 行なし | 直した。**範囲を `E-646`〜`E-734`（§6.6.42 ・§6.6.43 の 89 件）に広げた**——依頼は §6.6.43（`E-709`〜`E-727`）だったが、前回の再蒸留の記録が `E-645` までで、§6.6.42 の 63 件が一度も収載されていなかったため（§6.6.43 も `E-734` まで伸びていた）。本文 57 ・機構化済み 19 ・記録 13。詳細は §7 | `docs/handover/retrospective-digest*.md`（索引 ＋ 5 本） |

## 2. `AGENTS.md` の直しの案（§1.2-4。直していない）

1. **§9「停止規律」の後か §10.Y の後に 1 行**（`process-review-cadence-undefined` の問 1 が「採る」になったら）：
   > **プロセスの見直し**（陳腐化したルール ・フック ・検査 ・教訓の棚卸し）は**フェーズ境界の境界セッションで 1 回**回す。見る先と出力の形は `docs/process/20261004-process-review-cadence.md`。**消す判断は開発者**。
2. **§13 冒頭の「運用の正本は `docs/human-notes/codex/README.md`」と §0 の位置づけ**——`repo-folder-structure-cleanup` で置き場を移すなら 2 か所とも直す（他に `.claude/commands/sync_codex_config.md` ・`rules-work-map.md` ・`phase5-kickoff-startup-kit.md` が名指ししている）。**移さないなら直しは要らない。**

## 3. 開発者に確かめること（§1.2-6）

| # | こと | 背景 |
|---|---|---|
| 1 | **法務の決定 2 本の判断日** | 文書にも、この clone の履歴（2026-09-26 より前が無い）にも無い。記録から言えるのは framedata＝遅くとも 2026-06-28（`M14-RESEARCH-01` が旧置き場の本書を名指し）、battlelog＝遅くとも 2026-09-11（`M26-03`）。**2 本のヘッダの「判断日：未記入」へ書き込む** |
| 2 | **許可ライセンスの列へ `0BSD` ・`MIT-0` ・`Zlib` を足すか。`CC-BY-4.0` を個別の例外にするか** | `rules-dependency-policy.md` の「開発者の判断待ち」(1) |
| 3 | **2 年の基準に当たる既存 5 件を容認するか** | 同 (2) |
| 4 | **プロセス見直しの案の 3 問**（手順として採るか ・「同じ型の計測点が 3 回で規約を見直す」を足すか ・重さの比を行数で代用してよいか） | `docs/process/20261004-process-review-cadence.md` §4 |

### 3.1 開発者の回答（2026-10-04）と反映

| # | 回答 | 反映 |
|---|---|---|
| 1 | 正確な日は不明。そもそも判断日を持つ必要はあるのか。7 月ごろの記載でもよい | **判断日は「おおよそ」で足りる**——`A4` の比較の基準になるのは判断日ではなく**前提を最後に再点検した日**（2026-09-11）であり、それを 2 本のヘッダに明記した。判断日は framedata＝「2026 年 6 月ごろまで（遅くとも 06-28）」（**記録上 06-28 に在ったため「7 月ごろ」とは書かなかった**）、battlelog＝「2026 年 7 月ごろ（開発者の記憶）」 |
| 2 | 推し | `rules-dependency-policy.md` 1.2.0：許可列へ `MIT-0` ・`0BSD` ・`Zlib`、`CC-BY-4.0`（`caniuse-lite`）を個別の例外の表へ |
| 3 | 推し。更新不要なのか放置なのかも観点にしたい（放置なら脆弱性のとき本体側の対処が要る） | 同 1.2.0：2 年の基準は新規にだけ当てる。既存は「更新不要（完成）」か「放置」かで判定し、放置なら対処の手段を表に持つ。5 件の判定＝更新不要 3（`lumberjack` ・`tailwindcss-animate` ・`clsx`）／ 放置 ・放置寄り 2（`pdf-lib` ・`pkg/browser`）。**判定は推測を含む**（§11-1） |
| 4 | 推し。ただし 4-1 は未決、さらに詳しく | 案の文書のメタ表に問 2 ・問 3 の決定を書いた。問 1 は未決のまま |
| 1（追加・10-05） | 判断日は再点検をした日にする | 2 本のヘッダの判断日を **2026-09-11**（`M26-03`）にし、「再点検したら書き換える」を添えた。おおよその日付の記載は外した |
| 4-1（10-05） | 案 (a)。ただしフェーズ5 は境界があいまいで終わりを待てないので、どこかのタイミングで実行したい | 案の文書を手順にした（§2 の 9 つをすべて見る）。契機を「開発者が指定する手番（境界が決まっていればその境界）」へ改め、**初回は `M45` のクローズの直後を推した**。**時期は設計卓に任せる**（2026-10-05 開発者） |


## 4. 候補（直さなかったもの。広げたほうがよいと思ったもの）

1. **playbook §4.60 の機序の段落が失効している**——「製造は取り込み系の git 操作も `mcp__*` もすべて `deny`」とあるが、取り込み系は 2026-09-21 に allow へ移った（`D-929`・`AGENTS.md` §7）。本束の行の射程外のため触っていない。
2. **`rules-work-map.md` のメタ表の版**（1.1.1）——P-3 の追記を版に載せるか。`M45-02` の直しの後に設計卓が上げるのが衝突しない。
3. **`public-release-runbook.md` のメタ表の版**——セルが「1.9.0（…）／ 1.8.0（…）」と履歴を積む形である（`meta-version-cell-accumulates-history` と同じ型）。版を上げずに行を足した。
4. **`retrospective-digest-change-and-design-docs.md` が `check-derived-docs.sh` で「陳腐化疑い」**——今回の範囲に §6（CHANGE 起票）へ行く教訓が無かったため触っていない。源泉の更新日で判定する検査のため、次の再蒸留でも §6 に足すものが無ければ出続ける。
5. **`playbook-writing-instructions.md` §2.2 の旧骨格の行**（「§3 前提条件」〜「§9 注意事項」）——退役節以外にも旧番号（§3.4 等）で書かれている。冒頭の注記が「読み替えること」と言っているため直していない。

## 5. 消す ・移す候補（開発者の手番）

| 候補 | 根拠 |
|---|---|
| **`docs/human-notes/codex/README.md` を `docs/process/` へ移す**（例＝`docs/process/codex-ops.md`） | 本文は「人間向け運用メモ」と名乗るが、`AGENTS.md` §13 は「運用の正本」と呼び、`/sync_codex_config` が正本表として読む。**運用の正本の置き場は `docs/process/`**（`AGENTS.md` §10.Y）。移すなら参照元 5 か所（§2 の 2）を同じ手番で直す。**移さない判断も成り立つ**（`D-660` は現在の置き場を開発者案として採った） |
| `docs/process/20261002-playbook-revision-proposal.md` | 本束で反映を終えた。本書の §寿命は **反映の後は残す** であり、消さない（記録のみ） |

## 6. code-facts の再生成の差分の要旨（`e1b05f1` で生成）

- **§1 Props**：追加 7（`PageTitle` ・`ReleasePageLink` ・`RestoreBackupDialog` ・`ComboCard` ・`ComboSortDisplayRow` ・`EditorTabNav` ・`SettingsHeaderInfo`）／ 削除 2（`CharacterInfoBar` ・`SettingsSectionDetails`）／ Props 変更（`ComboEditor` に `modeLabel`、`ComboEditorBasicFields` に `sections`、`SpecialMovePanel` に `aliasLookup` 等）。
- **§2 フック ・queryKey**：フック 11 追加（app-update ・backup ・user-session ・`useMoveAliasLookup` ・`useMyComboViewRetention` ・`useOrderedMoves` 等）、queryKey 3 追加（`backups` ・`session.user` ・`notices.appUpdate`）。
- **§3 ルート**：注記の文言だけ（`/presets` の例を外した）。
- **§4 ハンドラ**：14 ルート追加（`/api/auth/*` 4 ・`/api/backups*` 3 ・`/api/notices/app-update*` 3 ・`/api/session/user` 2 ・debug 2）。**§4-1「未登録」の 4 件（auth）が消えて「なし」へ**。
- **§5 config**：`[update_check]` を追加。
- **§7 ・§7-2 DTO**：backup の 3 応答 ・`AppUpdateResponse` ・`SessionUserResponse` ・要求 2 を追加、`MaterializeResponse` に `adoptedExisting`。
- **§9 repository**：`MoveCandidate` の列の変更。
- **§10 マイグレ**：`000010`〜`000014` の 5 本（データ投入 ・訂正）を追加。
- 日付行（2026-09-22 / `6e1ea56` → 2026-10-04 / `e1b05f1`）。**実体の変更が主**。

## 7. digest の再蒸留（`/retrospective-digest-update`）

**基点 `0d20508`。範囲 `E-646`〜`E-734`（89 件）。** 本文 57（新しい行 15 本＝verify §5 に 5・verify §7 に 2・writing §3 に 2・writing §7 に 3・accept §8 に 1・kits §2 に 2）／ 機構化済み一覧 19（playbook 3.2.0 で実物へ落ちた 17 ＋ `E-710` ＋ `E-659`）＋ `E-620` の設計卓の側の句の所在 ／ 記録に留める 13（理由は索引冒頭の記録）。**ファイル ・節は足していない（docs-map の再生成は要らない）。**

**落とさない検査**（スクリプト全文は下。基点と範囲は冒頭で宣言）:

```python
# 2026-10-04 改善レーン 束 2 の再蒸留の落とさない検査。基点＝0d20508。今回の範囲＝E-646〜E-734
import subprocess,re,glob
BASE='0d20508'; LO,HI=646,734
files=sorted(glob.glob('docs/handover/retrospective-digest*.md'))
def base(f): return subprocess.run(['git','show',f'{BASE}:{f}'],capture_output=True,text=True).stdout
def body(f,t):
    if f.endswith('retrospective-digest.md'):
        i=t.find('\n## '); return t[i:] if i>=0 else t
    return t
old={f:base(f) for f in files}; new={f:open(f,encoding='utf-8').read() for f in files}
# (a)
newlines=set(l for f in files for l in new[f].split('\n'))
miss=[(f,l) for f in files for l in old[f].split('\n') if l.strip() and l not in newlines]
print('(a) 基点の非空行で編集後に無いもの:',len(miss))
for f,l in miss: print('   ',f,l[:100])
# (b)
idre=re.compile(r'E-\d+|M\d+-E\d+')
ob=set(x for f in files for x in idre.findall(body(f,old[f])))
nb=set(x for f in files for x in idre.findall(body(f,new[f])))
print('(b) 本文の ID で消えたもの:',sorted(ob-nb))
# (c)
rec=new['docs/handover/retrospective-digest.md']; rec=rec[:rec.find('\n## ')]
where={}
for f in files:
    for x in set(re.findall(r'E-(\d+)',body(f,new[f]))):
        if LO<=int(x)<=HI: where.setdefault(int(x),[]).append(f.split('digest')[-1])
recorded=set(int(x) for x in re.findall(r'`E-(\d+)`（',rec.split('記録に留めた 13 件と理由')[-1]))
for x in re.findall(r'`E-(\d+)`・`E-(\d+)`（',rec.split('記録に留めた 13 件と理由')[-1]):
    recorded|=set(map(int,x))
none=[i for i in range(LO,HI+1) if i not in where and i not in recorded]
print('(c) 範囲内で行き先の無い ID:',none)
mech=[i for i in where if any('mechanized' in w for w in where[i])]
bodyonly=[i for i in where if not any('mechanized' in w for w in where[i])]
print('    本文:',len(bodyonly),' 一覧:',len(mech),' 記録:',len(recorded),' 重複(一覧と本文):',[i for i in mech if len(where[i])>1])
# (d)
idx=new['docs/handover/retrospective-digest.md']
for m in re.finditer(r'^## (\d)\..*?\n\n\*\*本文\*\* → (.*)$',idx,re.M):
    for fm in re.finditer(r'`(retrospective-digest-[a-z-]+\.md)` §(\d)',m.group(2)):
        ok=re.search(rf'^## {fm.group(2)}\.',new['docs/handover/'+fm.group(1)],re.M)
        print('(d)',m.group(1),fm.group(1),'OK' if ok else 'NG')
# (e)
old_ids=[x for f in files for x in re.findall(r'M\d+-E\d+(?![\d＝])',body(f,new[f]))]
print('(e) E-NNN 併記の無い旧形式:',old_ids)
```

```
(a) 基点の非空行で編集後に無いもの: 0
(b) 本文の ID で消えたもの: []
(c) 範囲内で行き先の無い ID: []
    本文: 57  一覧: 19  記録: 13  重複(一覧と本文): []
(d) 2 retrospective-digest-kits-and-handover.md OK
(d) 3 retrospective-digest-writing-instructions.md OK
(d) 4 retrospective-digest-writing-instructions.md OK
(d) 5 retrospective-digest-writing-instructions.md OK
(d) 5 retrospective-digest-verify-and-report.md OK
(d) 6 retrospective-digest-change-and-design-docs.md OK
(d) 7 retrospective-digest-writing-instructions.md OK
(d) 7 retrospective-digest-verify-and-report.md OK
(d) 8 retrospective-digest-acceptance-and-ledgers.md OK
(e) E-NNN 併記の無い旧形式: []
```

**(e) は初回のスクリプトの正規表現が `M17-E11＝E-11` の途中（`M17-E1`）で当たる誤りを持っていた**（28 件の偽陽性）。否定先読みに数字を足して直し、0 件を確かめた。`check-md-emphasis.sh` を digest の群へ回した結果は 6 行で、**基点の同じ 7 ファイルに回した結果（6 行）と同じ**（増えていない）。

**提案**（`/retrospective-digest-update` 手順 4。適用していない）：
- **retrospective-log 本体**：§6.6.42 の末尾の「playbook の改訂候補」4 件と §6.6.43 の 4 件の各行へ「反映した（3.2.0・`D-1104`）」を書く（提案書 §1 の手順 3。**設計卓が受理で行う**）。§1 への昇格・§8 圧縮は提案なし。
- **playbook**：提案なし（本束で 3.2.0 を反映済み）。
- **code-facts**：`web/src/lib/` の公開関数（`nav-current.ts` 等）を抽出の射程へ入れる改修案（`code-facts-stale-after-m44-05` の残り）。生成器は `scripts/` のため本束は触れない。

## 8. `followup-backlog.md` の更新の候補（**台帳は書いていない**）

| 行 | スラッグ | 候補 |
|---|---|---|
| L273 | `meta-version-cell-accumulates-history` | **閉じる**（テンプレート 2 本とも版セルの規則 ・改訂履歴を持った。アーカイブの 2 本は書き換えない） |
| L282 | `instruction-change-column-lacks-subject` | **閉じる** |
| L2876 | `data-template-dod-go-test-stale` | **閉じる** |
| L830 | `e2e-measurement-env-not-representative` | **閉じる**（`rules-verify-and-report` §4.37） |
| L1101 | `no-periodic-lesson-lint-review` | **部分**（案の文書・開発者の問い 1 待ち） |
| L2031 | `design-desk-artifacts-are-all-advance-deliverables` | **閉じる**（§4.60 手順 5） |
| L2875 | `playbook-common-12b1-model-allocation-stale` | **閉じる** |
| L2877 | `playbook-retired-sections-still-referenced` | **閉じる** |
| L2902 | `digest-e620-desk-side-phrase` | **閉じる**（移さず、§4.75 規約 2 に在ると一覧へ） |
| L625 | `license-allowlist-missing-categories` | **閉じる**（2026-10-04 開発者の決定を `rules-dependency-policy.md` 1.2.0 へ反映。許可列へ `0BSD` ・`MIT-0` ・`Zlib`、`CC-BY-4.0` は個別の例外） |
| L626 | `deps-upstream-stale-5` | **閉じる**（同 1.2.0。2 年の基準は新規にだけ当てる ・既存は「更新不要」か「放置」かで判定し、放置の 2 件〔`pdf-lib` ・`pkg/browser`〕は脆弱性が出たら本体側で対処する。**★Go の 2 件の脆弱性は未確認**＝§11-2） |
| L1032 | `instruction-ledger-stale-counts-m24-07` | **閉じる**（追記の注） |
| L1121 | `repo-folder-structure-cleanup` | **そのまま**（`D-746` の重なりは解消済みと注記。移すかは開発者） |
| L1437 | `process-review-cadence-undefined` | **部分**（問 2 ・問 3 は決定。**問 1 が未決**） |
| L1728 | `process-weight-observation` | **閉じる候補**（方法が決まった＝問 3。初回の試しあり。2 回目は次のフェーズ境界） |
| L1909 | `legal-decision-docs-have-no-decision-date` | **閉じる**（2 本のヘッダに判断日〔おおよそ〕と、比較の基準になる「前提を最後に再点検した日」を書いた） |
| L1965 | `field-test-blocked-by-devcontainer-port-forward` | **閉じる** |
| L1612 | `code-facts-stale-17-percent` | **閉じる**（0 / 1217） |
| L2922 | `code-facts-stale-after-m44-05` | **部分**（`nav-current.ts` は生成器の射程外。改修案は §7） |
| — | `playbook-candidates-20260929` | **閉じる**（P-1〜P-7 を反映。設計卓の受理の手番） |

## 9. 検査の出力（完了時・本報告を書く前に `059e445` で回した。各 `EXIT=0`）

```
### check-artifact-integrity        EXIT=0  結果: 違反なし
### check-md-emphasis               EXIT=0  現在 49 行 / ベースライン 110 行 ／ 結果: 違反なし
### check-instruction-format        EXIT=0  OK  ベースラインどおり(増加なし) ／ 結果: 違反なし
### check-doc-refs                  EXIT=0  結果: dead reference なし(例示 10 件は ALLOW 表で除外)
### check-stop-discipline           EXIT=0  結果: 違反なし
### check-progress-log-index        EXIT=0  OK  検査した 175 件すべてが progress-log に現れる(ALLOW 除外 22 件) ／ 結果: 違反なし
### check-doc-inventory             EXIT=0  ?   docs/progress/M48-08-alias-collisions-report.md ／ 結果: 型に無いファイル 1 件（本束の前から在る）
### check-derived-docs              EXIT=0  code-facts ✅ 最新(0 / 1217) ／ docs-map ⚠ 127 / 2241 件(6%)（設計卓が再生成）／ digest 6 本 ✅ ／ change-and-design-docs ⚠（§4-4）
```

（各検査の末尾を逐語で 1 行にまとめた。全文はセッションの出力にある。）

## 10. 本報告を書いた後の検査

本報告と progress-log の索引行を書いた後に回した（各 `EXIT=0`）。

```
check-artifact-integrity EXIT=0 :: 結果: 違反なし
check-md-emphasis EXIT=0 :: 結果: 違反なし
check-progress-log-index EXIT=0 :: 結果: 違反なし
check-doc-inventory EXIT=0 :: 結果: 型に無いファイル 1 件（本束の前から在る M48-08-alias-collisions-report.md）
check-md-emphasis docs/progress/<本報告> :: 検出 0 行（初回は 1 行＝§5 の表。強調の閉じの直前の約物を外へ出して直した）
```


## 11. 回答の反映で残ったこと（2026-10-05）

1. **5 件の「更新不要 ／ 放置」の判定は推測を含む**——このセッションから GitHub（リポジトリの活動 ・issue ・アーカイブの有無）と deps.dev ・OSV に届かなかった（ネットワークの方針）。判定の根拠は npm レジストリ ・Go の module proxy の版と公開日だけである。開発者の環境で各リポジトリを 1 度見ると確定する。
2. **Go の 2 件（`lumberjack` ・`pkg/browser`）の既知の脆弱性は未確認**——`vuln.go.dev` に届かなかった。開発者の環境で `APP_CHECK_GO_VULN=1` 付きの `/app_build_check` を回すと確かめられる。npm 側（`pdf-lib` ・`tailwindcss-animate` ・`clsx` ・`pako` 1.0.11）は npm の監査 API で 0 件（2026-10-05）。

---

*以上。配置 `docs/progress/20261001-improvement-lane-m45-bundle-2-completion-report.md`。ブランチ `claude/ecstatic-goodall-sf6r95`。*
