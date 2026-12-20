# リリース支援 完了報告：v0.5.0（コンボ一覧のその場の編集 ・簡易登録 ほか）を公開リポ `tacpendium` へ出す

| 項目 | 内容 |
|------|------|
| 状態 | **完了（2026-11-28）**——本番 `v0.5.0` を公開した（rc `v0.5.0-rc.1` で 1 巡 → 本番。Release の run は 2 回とも緑）。2026-11-26 に同期の前で一度中断し、11-28 に再開した |
| 投入プロンプト | `docs/handover/session-prompts/20261120-release-support-v0-5-0.md` 1.0.0（`D-1399`） |
| 手順の正本 | `docs/process/public-release-runbook.md` 1.14.0 |
| 版 | **`0.5.0`** |
| 確定 SHA（`combomgr`） | **`6f0730b36e88acef2a011eff2fafd3588fda674e`**（PR #519 のマージ。本作業のコミット `267565e2` とツリーの差は 0）。**以後、`main` を変えない** |
| rc を通すか | **通す**（開発者の決定） |
| タグ | `v0.5.0-rc.1` → 本番 **`v0.5.0`**（同じ公開側 commit「Release 0.5.0」・SSH 署名の annotated タグ ・`verify-tag` は Good ＝開発者の確認） |
| リリースページの URL | **本番＝`https://github.com/plexiblinp/tacpendium/releases/tag/v0.5.0`**（Latest）／ rc＝`https://github.com/plexiblinp/tacpendium/releases/tag/v0.5.0-rc.1`（Pre-release） |
| 作業ブランチ | `claude/release-support-v0-5-`（セッション開始時から在ったブランチ）。本報告と progress-log の行は**リリースの後にマージする**（確定 SHA の後に `main` を変えないため） |

---

## 1. やること 1〜13 の結果

| # | 結果 |
|---|---|
| 0 着手前 | `git branch --show-current`＝`claude/release-support-v0-5-`（そのまま使った）。`grep -c 'D-1399' docs/process/parallel-board.md`＝4 ・`CHANGE-317-notification.md` 在り。`check-artifact-integrity.sh`＝違反なし |
| 1 一覧 | v0.4.0 の確定 SHA `12e179bf` の後の完了報告 31 本 ・CHANGE-298〜317 を原稿と突き合わせた（§1.1）。原稿に無く利用者に見えるもの＝マイコンボのページ送り ・選択がページをまたいで残る ・選ばずに書き出すと絞り込み全体（1000 件まで）・［全部の項目を編集］・編集画面の読み込み直しの失敗で入力が消えない ・詳細の日時の形 ・自動提案の技の表記 ・スマホ幅のステップの行 ほか。**開発者の判断＝「ページ送りの範囲と書き出し」だけ足す**。食い違いの訂正＝確定反撃サーチの既定（選び場の中は「種類で選ぶ」が既定＝M55-04 §1 決定 B）・セキュリティの節（ライブラリの版は上がっていない。`go.mod` は toolchain の 1 行 ・`web/package.json` は未使用の `@radix-ui/react-accordion` を外した 1 行だけ） |
| 2 更新の前に | (a) **マイグレが増えた**＝`000016_create_move_features`（`M55-02`。DDL だけ）。起動時に控えを取ってから更新する（`cmd/tacpendium/startup_schema.go` の `StatePending`）⇒ v0.3.0 と同じ 1 行を残した ／ (b) 入力の上限＝原稿どおり（2000 字 ・200 手）／ (c) 設定の API（`validateLogging`＝VAL-G01〜G04）は**画面からは当たらない**（設定画面にログの欄が無い）⇒ 外した。例外＝`config.toml` を手で書いて `logging.file` を DB か `config.toml` のパスにしている場合だけ、ほかの設定の保存も 422 になる ／ (d) `config.toml` の項目＝増減 ・意味の変更なし（`config.toml.example` ・`internal/config/` の差なし） |
| 3 原稿 | `docs/release-notes/v0.5.0.md` を新設（開発者が確定。一言は原稿のまま＝ja 17 字 ・en 43 字）。出力は §1.2 |
| 4 見直す文書 | (a) README 2 本の「最近の更新」に 0.5.0（案 A）を足し、0.2.0 を外した ／ (b) `SECURITY.md` §3＝公開リポの開いている警告（開発者の確認）＝`337j` ・`rj75` ・`6jcc`×2 ・`wrjc`。**`vfj7`（braces）を外し、`rj75` と `6jcc`（i18next・2026-11-23 公開 ・medium ・CVSS 5.9）を足した**。`6jcc` は開発者の判断で容認し、`scripts/vuln-exclusions.tsv` にも 1 行足した（`addResourceBundle` を呼ばない）。picomatch `fc5q` は 2026-11-18 に勧告が取り下げられ、公開リポにも出ていない ⇒ 表に足さない ／ (c) `NOTICE` の連絡先は伏せ字でない |
| 5 確定 SHA | `267565e2` → push → PR #519 → 開発者がマージ → **`6f0730b3`**（`git diff --stat 267565e2 origin/main` が空） |
| 6 テスト | §2。Go 2 種は緑。**Vitest は既定の並列で 2 回とも赤（`ComboListPage.pagination.test.tsx` の 5 秒の時間切れ）・`--maxWorkers=8` で緑**。**E2E は 649 passed ・2 failed ・1 flaky**（開発者の判断＝進める ・申し送る） |
| 7 CI の新しい段 | PR #519 の checks は緑（開発者の確認）。「呼ばれない検査 9 本」は **9 行とも `EXIT=0`**（`check-code-doc-refs` ・`check-doc-refs` ・`check-public-snapshot` ・`check-import-order` ・`check-browser-storage-keys` ・`check-ui-japanese-literals` ・`check-migration-license` ・`check-third-party-attribution` ・`check-e2e-watch`。「9 本とも EXIT=0」の行あり）。**knip の summary は未確認** |
| 8 rc の材料 | §1.3 |
| 9 同期 | §3。dry-run の件数は見込みと完全一致（削除 573 ・追加 989 ・上書き 358 ・必須ファイル 10 件）→ 開発者が `-Apply` → `git diff --cached --name-status --no-renames` が 1920 行 ・`D` が 573 行 → `git log --format='%ae %ce' origin/main..HEAD` が noreply だけ → commit「Release 0.5.0」→ 公開リポへ反映。`.ps1` は最初 Mark of the Web で止まった（runbook §4 の 1 行目）⇒ ハッシュ（CRLF の作業ツリーの `585d8beb…`）の一致を確かめて `Unblock-File` |
| 10 公開リポの検査 | 同期の後、**`PR checks` の「呼ばれない検査 9 本」で 2 本が赤**（`check-doc-refs` ・`check-third-party-attribution`。§4 の 8）。ほかの job ・secret scan ・`Security` はすべて緑（開発者の確認）。赤の 2 本は `docs/seed-data/**` が在ることを前提にした検査で、公開スナップショットが同フォルダを DENY で外した結果である（`check-public-snapshot` は緑＝公開の止めは効いている）。`release.yml` は `PR checks` に依存しない（`needs:` は `vuln-gate` だけ）⇒ **開発者の判断＝このまま rc へ** |
| 11 タグ | rc `v0.5.0-rc.1`＝開発者が打刻 ・`verify-tag` ・公開リポへ反映。Release の run はすべて緑（署名の検証 ・門 ・vuln gate ・クロスビルド ・照合 ・SBOM ・attestation ・作成。**除外の一覧の期限の列を vuln gate が読んだ初めての版**）。リリースページは Pre-release ・変更点が先頭 ・配布物あり。本番 `v0.5.0`＝同じ commit に打刻。Release の run は緑 ・リリースページは Latest。**D-3**＝本番の `tacpendium-windows-amd64.zip` の SHA-256 が `.sha256` と一致（`True`）・`gh attestation verify` が `✓ Verification succeeded!`（開発者の確認） |
| 12 配布物の起動 | rc の Windows 版（v0.4.0 のデータで起動）＝(a) 起動 ・データの形の更新 ・控え ／ (b) その場の編集 ・簡易登録 ・［詳細登録］の引き継ぎ ・ページ送り ／ (c) 詳細が PC で 2 段 ／ 一覧の横のはみ出し＝**問題なし**（開発者）。**(d) は投入プロンプトの手順（アプリを止めて読み込み直す）では「このサイトにアクセスできません」＝ブラウザ自身の表示**。配布物は 1 つの exe が画面と API の両方を出すため、止めると画面そのものが取れない（M60-01 の確認は Vite が画面を出す開発の環境だった）。**画面を開いたままアプリを止め、画面の中で操作すると「サーバーに接続できません。アプリが停止している可能性があります。」が出る**ことを確かめた（開発者）。⇒ リリースノートの該当の 1 行を、**公開の後にリリースページの本文で直し**（開発者が画面で編集 ・印の行は残す）、`docs/release-notes/v0.5.0.md` も同じ文へ直した（本 PR）。(e) v0.4.0 から本番を見たときの更新のお知らせと一言＝**出た**（開発者） |
| 13 リリースの後 | 公開リポの Dependabot alerts＝同期の前 5 件（`337j` ・`rj75` ・`6jcc`×2 ・`wrjc`）。**同期の後の件数は開発者の確認待ち**（ライブラリの版は変えていないため同じ 5 件の見込み） |

### 1.1 v0.4.0 の後に足された完了報告（要約）

| 報告 | 利用者に見えるか |
|---|---|
| M54-01 ・02 ・03（自動提案：安全飛び ・条件パネル ・枝刈り） | 見える（原稿の自動提案） |
| M55-01 ・04（確定反撃サーチ） | 見える |
| M55-02 ・02a（技の特徴の受け口 ・seed の列） | 画面なし（M55-02 はマイグレ） |
| M56-01〜06（その場の編集 ・簡易登録 ・ページ送り） | 見える（M56-01 は振る舞い不変） |
| M57-01 ・02（書き込みの正しさ ・入力の上限） | 見える（不具合の修正 ・更新の前に） |
| M58-01 ・02（詳細の組み替え ・レシピ 2 段） | 見える |
| M59-01 ・02（詳細登録へ引き継ぐ ・比較のページ送り ・書き出しの失敗） | 見える |
| M60-01（届かないときの入口） | 見える |
| 改善レーン 束 7 ・8a ・8b ・9 ・10 ・11 ・sec-node-go-update ・agents-md-slimming ・manufacturing-pr-watch ・cleanup ・v0.4.0 のリリース支援 | 見えない（sec は Go の toolchain） |

### 1.2 原稿の出力

```
$ bash scripts/generate-release-notes.sh --resolve-changes v0.5.0
docs/release-notes/v0.5.0.md
rc=0
$ bash scripts/generate-release-notes.sh --resolve-changes v0.5.0-rc.1
docs/release-notes/v0.5.0.md
rc=0
$ bash scripts/generate-release-notes.sh --changes docs/release-notes/v0.5.0.md v0.5.0
rc=0（120 行。先頭 2 行が印の行）
```

### 1.3 rc の材料（`git log --oneline 12e179bf..6f0730b3 -- .github/workflows/ scripts/release-* scripts/check-release-* scripts/app-build-supplychain-check.sh scripts/vuln-exclusions.tsv`）

```
267565e2 docs(release): v0.5.0 のリリースノートの原稿と、リリースのたびに見直す文書   ← vuln-exclusions.tsv に i18next の 1 行
52a45e3b fix(improvement-lane/bundle-10-A): 追補 A のレビュー(高 1 ・中 1 ・低 4)を取り込む
ec5dfbe9 chore(improvement-lane/bundle-10-A): picomatch の GHSA-fc5q-39xc-vjpf を期限つき(2026-12-18)で除外の一覧へ
f9bc2d76 ci(improvement-lane/bundle-10-A): check-e2e-watch を CI の段(9 本)と Stop フックの web/ の組につなぐ
ac0b7056 fix(improvement-lane/bundle-9): レビュー(高 0 ・中 4 ・低 8)を取り込み・完了報告とレビューを置いた
5b289d31 fix(improvement-lane/bundle-9): 前提の step が python3 の不在で説明を出さずに落ちていた
bfed474c chore(improvement-lane/bundle-9): knip の決着 ・CI の 1 段 ・フックと小物
67d62a97 docs(progress): レビューの取り込み（低 5 件）と diff --stat（D-1357）
1de80fde fix(sec): Node 22.23.5 ・Go 1.26.11 へ上げる（devContainer ・CI ・toolchain 行）
59958bb9 docs(improvement/8a): レビューの取り込み ・完了報告 ・レビュー報告 ・progress-log の索引
db0115e9 chore(improvement/8a): shellcheck ・actionlint ・zizmor を CI に入れ、指摘を 0 件へ
67051376 feat(improve/bundle-7): Actions の SHA 固定の形の常設の検査を足し、PR checks に結線(#7)
72c08a61 chore(improve/bundle-7): 不要になった除外の行を外し、自己検査用の環境変数を本体で無効化
```

手元の `bash scripts/app-build-supplychain-check.sh`（2026-11-26・確定 SHA と同じツリー）＝**SAFE**（除外の一覧＝有効 5 件 ・期限切れ 0 件。`337j` ・`6jcc` ・`rj75` ・`wrjc` を容認。`fc5q` は「一覧に在るが出ていない」）。

---

## 2. 確定 SHA での全数のテスト（2026-11-26・devContainer 24 コア）

`git ls-files tmp` が 0 件（`tmp/` の下に別作業の `.go` が在る）⇒ runbook §3 の 1 に従い `tmp/` を除いて回した。

```
$ go test -count=1 $(go list ./... | grep -v /tmp/)                       → ok 72 ・FAIL 0 ・EXIT=0
$ go test -count=1 -tags=debug $(go list -tags=debug ./... | grep -v /tmp/) → ok 73 ・FAIL 0 ・EXIT=0
$ (cd web && CI=true pnpm test)   # 1 回目
 Test Files  1 failed | 334 passed (335)
      Tests  1 failed | 4903 passed (4904)
 FAIL  src/pages/ComboListPage.pagination.test.tsx > … > 選択はページを移っても外れず、いまのページに無い件数を出す
 Error: Test timed out in 5000ms.
$ (cd web && CI=true pnpm test)   # 2 回目（load average 17）
 Test Files  1 failed | 334 passed (335)
      Tests  2 failed | 4902 passed (4904)
 FAIL  … > 選択はページを移っても外れず、いまのページに無い件数を出す        （5000ms）
 FAIL  … > 展開は id で持ち、ページを移って戻っても開いたまま(§1.2-5)      （5000ms）
$ (cd web && CI=true pnpm exec vitest run src/pages/ComboListPage.pagination.test.tsx)  ×3 → 10 passed ×3（落ちた本は 1253ms）
$ (cd web && CI=true pnpm exec vitest run --maxWorkers=8)
 Test Files  335 passed (335)
      Tests  4904 passed (4904)
$ make e2e   # 単独
  2 failed
    [chromium] › e2e/m56-03-quick-register.spec.ts:70:5 › M56-03 簡易登録(幅 390) › ［＋ 簡易登録］→ 技を足す → 保存 → 札とフォーカス → ［続けて登録］で次の面
    [chromium] › e2e/m56-05-inline-edit-compact.spec.ts:198:3 › M56-05 その場の編集＝最小の項目の形 › 幅 1280: セットプレイを持つ行でも、一覧 ・マイコンボの表は枠に収まる
  1 flaky
    [chromium] › e2e/m37-03-list-and-trash.spec.ts:52:3 › B01: ゴミ箱が削除日時の降順で並ぶ › 後から消したコンボが上に来る(画面で判定)
  649 passed (12.5m)
$ make e2e-only P="m56-03-quick-register m56-05-inline-edit-compact"
  ✘ m56-05 … 幅 1280 …（retry も）   1 failed ・6 passed   ← m56-03 は単独で緑
```

- **m56-05 の幅 1280**＝「一覧(閉じた)」で `scrollWidth - clientWidth` が **40**（期待 ≤ 0）。単独でも毎回。**M60-01 の先端 `3b8f230a`（M60-01 の報告で `make e2e` 652 passed ・✘ 0 ＝ 2026-11-19）を `git archive` で取り出して同じ spec を回しても同じく赤** ⇒ 確定 SHA で入ったコードが原因ではなく、環境か日付で変わると推測（原因は未特定）。開発者の判断＝進めて申し送る。
- m56-03（幅 390）は単独で緑＝負荷の揺れ。m37-03 は retry で緑。

---

## 3. 同期

```
$ bash scripts/make-public-snapshot.sh --ref 6f0730b36e88acef2a011eff2fafd3588fda674e --out tmp/public-snapshot --force --zip tmp/public-snapshot.zip
4. ZIP: tmp/public-snapshot.zip (4928 件)
   SHA-256: 8014485467ed7afcf97dedd49f9e4d5fddce6fea3eee8775bae280fffff6977f
```

**見込み**（v0.4.0 の確定 SHA `12e179bf` で同じスクリプトを回した `tmp/public-snapshot-v040`〔4512 件〕との集合比較）＝**削除 573 ・追加 989**。削除のうち 572 件は `docs/`（progress 327 ・instructions 171 ・handover 73 ・human-notes 1）で、**すべて同じ名前のファイルが追加の側に在る＝phase5 への移動**。本当に消えるのは **`web/src/components/ui/accordion.tsx` の 1 件だけ**（束 9＝想定内）。束 11 の `pngToPdf` は関数の削除でファイルは残る。上書きの件数は dry-run で見る。

---

## 4. 設計卓への申し送り

1. **【followup の原稿】`m56-05-width-1280-overflow-40px`**＝`e2e/m56-05-inline-edit-compact.spec.ts:198`（幅 1280・セットプレイを持つ行）が 2026-11-26 の devContainer で毎回 40px はみ出して赤。11-19 に緑だった `3b8f230a` でも再現する ⇒ 環境（フォント ・ブラウザ）か日付に依存する疑い。Nightly の E2E の結果と突き合わせて原因を見る。PC 幅の一覧が実際に横にはみ出すかは、やること 12 で見る。担当＝改善レーン ・状態＝未着手。
2. **【followup の原稿】picomatch の除外の行**＝`GHSA-fc5q-39xc-vjpf` は **2026-11-18 に勧告が取り下げられ**（`withdrawn_at`）、`app-build-supplychain-check.sh` は「一覧に在るが出ていない」と出す。**行の期限 2026-12-18 を過ぎると、出ていなくても WAIT になる**（自己検査 8d）⇒ 次の版より前に行を外す（行を消すことは判定を変える＝PR で `security-vuln.yml` を通す）。
3. **【followup の原稿】`rj75` の容認の理由が古い**＝`vuln-exclusions.tsv` の理由は「override で 7.1.6 へ上げると壊れうる」だが、**6 系の修正版 6.1.5（2026-10-19）・6.1.6 が出ている**（`^6.1.2` の範囲内）。開発者の判断＝この版は上げない ⇒ 次の版で lockfile を上げて行を外す。
4. **【followup の原稿】i18next `GHSA-6jcc-5g8w-32mx`**（2026-11-23 公開 ・medium）を容認で足した。直った版は 26.3.4 以上（23 → 26）。見直す契機＝i18next を上げるとき ／ `addResourceBundle` ・backend を使い始めたとき。公開リポでは 2 件並んで出ていた（manifest ごとと推測）。
5. **【runbook に足す候補】Vitest の既定の並列で時間切れ**＝followup `combolistpage-tests-timeout-under-load` は「既定の並列では緑」としているが、24 コアの devContainer では**既定の並列で 2 回とも赤**（`ComboListPage.pagination.test.tsx`）・`--maxWorkers=8` で緑。runbook §3 の 1 に「赤が既知の時間切れだけなら `--maxWorkers=8` で回し直して緑を見る」を足すか、followup の状態を上げる。
6. **【詰まったところ】** 最初の commit と push を 1 つのコマンドにまとめたら `pre-push-guard` に止められ、commit が走らずに push だけが別に通った（中身は `main` と同じ `a793d764`。害はない）。commit と push は別のコマンドで打つ。
7. **【報告】** v0.4.0 のときにずれたまま出した `SECURITY.md` の表（`vfj7` ⇄ `rj75`）は、今回直した。
8. **【followup の原稿】`public-repo-pr-checks-seed-data-red`**＝束 9 ・10 で足した「呼ばれない検査 9 本」のうち `check-doc-refs`（`.claude/commands/precheck_seed_data.md` → `docs/seed-data/` の 5 件）と `check-third-party-attribution`（R3 ・R8＝`REUSE.toml` の `docs/seed-data/**` に当たるファイルが 0 件）が、**公開リポの `main` で赤**（`docs/seed-data/**` は `public-snapshot-manifest.txt` で DENY）。公開リポで走ったのは今回が初めて（`bundle-9-ci-run-unverified` ・`bundle-10-addendum-ci-run-unverified` の実物で見つかった）。⇒ **次の同期までに**、2 本を「DENY した範囲は在らなくてよい」と読むようにするか、公開リポの run でだけ 2 本を外す（`.github/` の変更＝設計卓 ・改善レーン）。公開の止めは効いている（`check-public-snapshot` は緑）。公開リポの `main` の `PR checks` は次の同期まで赤のまま。担当＝改善レーン ・状態＝未着手。
9. **【followup の原稿】knip の summary の実物**＝PR #519 の `web test (Vitest)` の knip の summary は、本作業では見ていない。`bundle-9-ci-run-unverified` の knip の側は、次の PR の checks で見る。「9 行」の側は PR #519（開発リポ ・9 本とも `EXIT=0`）と公開リポ（上の 8＝7 本緑 ・2 本赤）で見た。
10. **【投入プロンプト ・runbook に足す候補】配布物の確認は配布物の作りで書く**＝投入プロンプトのやること 12 (d)「アプリを止めた状態で読み込み直すと…」は開発の環境（Vite が画面を出す）での見え方で、配布物では起こりえない（§1 の 12）。リリースノートの原稿も同じ前提で書かれていた。⇒ サブの「開発者の確認」をリリースノートや配布物の確認へ写すときは、**配布物（1 つの exe が画面と API を出す）でも同じに見えるか**を一度確かめる。今回は公開の後にリリースページの本文を画面で編集した（印の行は残した）。
11. **【runbook に足す候補】rc では更新のお知らせを確かめられない**＝アプリは `releases/latest` を見るため Pre-release は入らない。⇒ やること 12 の (e) は本番のタグの後に回す、と runbook §4 か投入プロンプトの型に書く。

---

*以上（2026-11-28）。*
