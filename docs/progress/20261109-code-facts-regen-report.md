# code-facts の生成器の直し（§4 の直登録ルート）と再生成 — 報告

- 日付: 2026-11-09
- 担当: 改善レーン（Claude Code）
- ブランチ: `claude/code-facts-regen`（セッションは `main` で始まったため、`git switch -c claude/code-facts-regen` を単独で打って作った）
- 変えたファイル: `scripts/generate-code-facts.sh` ・`docs/handover/code-facts.md` ・本報告 ・`docs/progress/progress-log.md`（索引の 1 行）
- 生成器と code-facts のコミット: `d557bc0f`

## 0. 前提の確認

```
$ git branch --show-current
main
$ git switch -c claude/code-facts-regen
Switched to a new branch 'claude/code-facts-regen'
$ grep -c 'D-1304' docs/process/parallel-board.md
2
$ ls docs/progress/20261108-release-support-v0-4-0-completion-report.md
docs/progress/20261108-release-support-v0-4-0-completion-report.md
$ bash scripts/check-artifact-integrity.sh   # 着手時（対象 commit d0d16247）
結果: 違反なし
```

## 1. 直す前に、消えることを確かめる

### 1-1. `/api/health` を登録している行（`cmd/tacpendium/` の下）

```
$ grep -nE 'e\.(GET|POST|PUT|PATCH|DELETE)\(' cmd/tacpendium/*.go
cmd/tacpendium/http_entry_test.go:120:	e.GET("/", func(c *echo.Context) error { return c.String(http.StatusOK, "ok") })
cmd/tacpendium/http_entry_test.go:161:	e.POST("/", func(c *echo.Context) error {
cmd/tacpendium/instance_test.go:97:	e.GET("/api/health", healthapi.Handler)
cmd/tacpendium/routes.go:44:	e.GET("/api/health", healthapi.Handler)
```

本番の登録は `cmd/tacpendium/routes.go:44` だけである。`main.go` には登録が無い（残っているのは 11 行目のコメント「8. Echo 起動、/api/health のみ登録」だけ）。

### 1-2. 生成器が読むファイル（直す前）

```
$ grep -n 'main.go\|routes.go' scripts/generate-code-facts.sh
270:#   対象: internal/api/*/routes.go(g.METHOD)+ cmd/tacpendium/main.go(e.METHOD 直登録)
274:  echo '## 4. Go ルート ↔ ハンドラ(source: `internal/api/*/routes.go`, `cmd/tacpendium/main.go`)'
278:  for rf in internal/api/*/routes.go; do
284:  # main.go 直登録(health 等)
286:    cmd/tacpendium/main.go 2>/dev/null \
287:    | awk -F'\t' '{ print "| " $1 " " $2 " | `" $3 "` | (main.go 直登録) |" }' || true
295:    rf="${hdir}routes.go"
304:        echo "- \`${domain}.Handler.${m}\`(routes.go に未登録)"
765:  "$(cat internal/api/*/routes.go cmd/tacpendium/main.go 2>/dev/null \
```

行番号は followup に書かれていたもの（270 ・274 ・284 ・286 ・287 ・765）と同じであった。

### 1-3. 直さないまま作り直した結果（作り直した後、元の code-facts.md へ戻した）

```
$ bash scripts/generate-code-facts.sh
✅ 生成しました: docs/handover/code-facts.md (2026-11-09, commit d0d16247)
$ grep -c 'GET /api/health' docs/handover/code-facts.md
0
```

`GET /api/health` の行が消え、生成器は rc=0 で終わった。件数の検査（`need_count`）も分母を同じ `main.go` から数えるため 0 対 0 で一致してしまい、赤にならなかった。followup の記述どおりである。

## 2. 生成器の直し

`main.go` を名指していた箇所を 1 行ずつ判断した。いま `main.go` には `e.METHOD(` の登録が 1 行も無いので、どこも「`main.go` も読む」形にはせず、`routes.go` に置き換えた。

| 行 | 何の箇所か | 判断 | 理由 |
|---|---|---|---|
| 270 | 節の頭のコメント（対象の説明） | routes.go へ | 読む先を変えるので説明も合わせる。M52-09 で移ったことを書き添えた |
| 274 | §4 の見出しの `source:` | routes.go へ | 生成物に出る出典の表記。実物と違う名前を出さない |
| 284 | 直登録の抽出の前のコメント | routes.go へ | 270 と同じ |
| 286 | 直登録の抽出が読むファイル | routes.go へ | 本体の直し。ここが main.go のままだと行が消える |
| 287 | 生成物のドメイン列「(main.go 直登録)」 | 「(routes.go 直登録)」へ | 生成物に出る表記。登録している実物のファイル名に合わせる |
| 765 | `need_count` の分母が数えるファイル | routes.go へ | 分母を抽出と同じファイルから数える点は変えていないが、数える先を実物に合わせないと、取りこぼしても赤にならない |

直さなかった所: 278 ・295 ・304 行の `routes.go` は `internal/api/*/routes.go` を指していて、今回の経路とは関係が無い。

```
$ grep -n 'main.go' scripts/generate-code-facts.sh   # 直した後
270:#   対象: internal/api/*/routes.go(g.METHOD)+ cmd/tacpendium/routes.go(e.METHOD 直登録。M52-09 で main.go から移った)
284:  # cmd/tacpendium/routes.go の直登録(health 等。M52-09 の分割で main.go から移った)
```

残っている 2 行はどちらも、移った経緯を書いたコメントである。

## 3. 再生成（/rcf の手順）

```
$ ls scripts/generate-code-facts.sh
scripts/generate-code-facts.sh
$ bash scripts/generate-code-facts.sh
✅ 生成しました: docs/handover/code-facts.md (2026-11-09, commit d0d16247)
```

## 4. 確かめ

### (a) `GET /api/health` の行

```
$ grep -n 'GET /api/health' docs/handover/code-facts.md
557:| GET /api/health | `healthapi.Handler` | (routes.go 直登録) |
```

### (b) ルートの件数と、登録の実数

```
$ awk '/^## 4\./{f=1;next} /^### 4-1/{f=0} f' docs/handover/code-facts.md | grep -cE '^\| (GET|POST|PUT|PATCH|DELETE) '
93
$ cat internal/api/*/routes.go cmd/tacpendium/routes.go | grep -cE '^[[:space:]]*[a-z]+\.(GET|POST|PUT|PATCH|DELETE)\('
93
$ grep -nE '^[[:space:]]*[a-z]+\.(GET|POST|PUT|PATCH|DELETE)\(' cmd/tacpendium/*.go internal/api/*/*.go | grep -v _test.go | wc -l
94
$ grep -nE '^[[:space:]]*[a-z]+\.(GET|POST|PUT|PATCH|DELETE)\(' cmd/tacpendium/*.go internal/api/*/*.go | grep -v _test.go | grep -v '/routes.go:'
internal/api/static/handler.go:41:	e.GET("/*", h.serve)
```

§4 の 93 行は、`routes.go` での登録 93 行と一致する。`cmd/tacpendium/` ・`internal/api/` の全ファイル（テストを除く）で数えると 94 行で、差の 1 行は静的配信の `GET /*`（`internal/api/static/handler.go:41`）である。これは直す前から §4 の対象外で、今回の経路とは関係が無い（§6 申し送り 2）。

### (c) 差分の大きさと、主な増減

```
$ git diff --stat docs/handover/code-facts.md
 docs/handover/code-facts.md | 83 +++++++++++++++++++++++++++++++++++----------
 1 file changed, 66 insertions(+), 17 deletions(-)
```

前回の生成は 2026-10-31（commit `9a1b3c2`）。群ごとに分けると次のとおり。

| 群 | 増 / 減 | 中身 | どこで動いたか |
|---|---|---|---|
| 生成行 | 1 / 1 | 日付と commit | — |
| §1 Props: ComboEditor | +5 | `ComboEditorDialogs` ・`ComboEditorFieldsPanel` ・`ComboEditorRecipePanel` ・`ComboEditorSaveRow` ・`ComboEditorTabList`、ほかに `SaveWarningConfirmDialog` が +1 | M52-18（`ComboEditor.tsx` を分ける） |
| §1 Props: setplay | +5 / −1 | `SetplayAdoptPanel` ・`SetplayConditionPanel` ・`SetplayRangeFields` ・`SetplaySuggestionResults` ・`SetplaySuggestionRow` が増え、`SetplaySuggestionSection` の `RowProps` 行が消えた（同じ `RowProps` が `SetplaySuggestionRow.tsx` へ移った） | M52-16（`SetplaySuggestionSection.tsx` を分ける） |
| §1 Props: setup | +5 | `SetupEditorActions` ・`SetupEditorDialogs` ・`SetupEditorFields` ・`SetupEditorHeader` ・`SetupSaveRejectionNotice` | M52-20（`SetupEditorPage.tsx` を分ける） |
| §2 フック: combo | +13 | `useComboEditor*` 8 本（M52-18）と、`useBasicFieldsSections` ・`useMyComboStatusField` ・`useOkiFieldHandlers` ・`useStartPositionInput`（M52-17） | M52-17 ・M52-18 |
| §2 フック: physical-input | +11 / −2 | `useCommandMode` ・`useCommandModeSample` ・`useInputLifecycle` ・`useInputSources` ・`useKeyboardCapturing` ・`useMergedInput` ・`usePhysicalInputValue` ・`useShortcutPrefix` ・`useStepDelivery` ・`useSurfaceRouting` が増えた。`usePhysicalInputContext` ・`usePhysicalInputSurfaceId` は定義の場所が `PhysicalInputProvider.tsx` から `physicalInputContext.ts` へ移った（2 行が消えて 2 行が増えた） | M52-19（`PhysicalInputProvider.tsx` を分ける） |
| §2 フック: punish | +2 | `usePunishReturnFocus` ・`usePunishTreeActions` | M52-21（`PunishTree.tsx` を分ける） |
| §2 フック: setplay ・setup | +3 ・+6 | `useSetplaySuggestion*` 3 本（M52-16）、`useSetupCreate` ・`useSetupEditorForm` ・`useSetupEditorTarget` ・`useSetupPreSaveTrash` ・`useSetupSave` ・`useSetupSaveRejection`（M52-20） | M52-16 ・M52-20 |
| §2 フック: その他 | +1 | `useTheme`（`web/src/hooks/useTheme.ts`） | M52 ではなく M50（ダークモード）。前回の生成より後に入った |
| §4 Go ルート | 2 / 2 | 見出しの `source:` と、`GET /api/health` のドメイン列（main.go → routes.go）。行は残った | 本件の直し（M52-09 の分割に追いついた） |
| ナビリンク（Header） | 11 / 11 | 11 行とも「label / 抜粋」の列が空になった | M52 ではなく M51（i18n）。`Header.tsx` が `label: "コンボ一覧"` から `labelKey: "header.nav.combos"` に変わり、生成器の awk が `label:` しか見ないため。今回は直さない（§6 申し送り 1） |

Go 側の M52-09〜15（`runOnce` ・`api/combo` の `List` ・`punishfinder` ・`config` ・`seedgen`）は関数の中を分けたもので、ルート ・DTO ・構造体の形は変わっていない。そのため code-facts に差分は出ない。M52-09 で `/api/health` が `routes.go` へ移ったことだけが §4 に効き、本件の直しで行が保たれた。

### (d) 派生資料の鮮度（`check-derived-docs.sh`）

直す前（着手時）:

```
| docs/handover/code-facts.md | c86d8b3c 2026-10-31 | c3a07011 2026-11-08 | **501** / 1486 件(34%) | ⚠ **陳腐化疑い**(源泉が新しい) | /regen_code_facts |
```

生成器と code-facts.md をコミット（`d557bc0f`）した後:

```
$ bash scripts/check-derived-docs.sh 2>&1 | grep 'code-facts.md |'
| docs/handover/code-facts.md | d557bc0f 2026-11-09 | d557bc0f 2026-11-09 | 0 / 1486 件 | ✅ 最新 | - |
```

判定は ✅ 最新である。ほかの派生物（docs-map ・retrospective-digest 群）は ⚠ のままだが、本件の範囲外である。

## 5. 常設の検査

本報告と progress-log の行を足した後の作業ツリーで回した。

各検査の末尾と rc（対象 commit は `d557bc0f`。本報告と progress-log の行は未コミットの作業ツリーにある）:

```
=== bash scripts/check-artifact-integrity.sh
OK  docs/handover/retrospective-digest-writing-instructions.md
OK  docs/handover/retrospective-digest-writing-instructions.md
OK  docs/handover/retrospective-digest-verify-and-report.md
OK  docs/human-notes/custom-commands.md

結果: 違反なし
rc=0
=== bash scripts/check-md-emphasis.sh docs/progress/20261109-code-facts-regen-report.md
対象 commit: `d557bc0f` / 対象 1 ファイル
判定: CommonMark 実装で描画し(フェンス内は除外 ・行をまたぐ強調は段落で判定)、コードスパンを除いた出力にリテラルの `**` が残る行
描画の部品: markdown-it-py 4.2.0 / Python 3.11.2(ベースラインの測定: markdown-it-py 4.2.0)


検出: 0 行(ファイル指定のためベースライン比較を行わない)
rc=0
=== bash scripts/check-doc-refs.sh

対象 commit: `d557bc0f` / 対象 57 ファイル
対象範囲: CLAUDE.md ／ AGENTS.md ／ ルートの *.md ／ docs/process/rules-*.md ／ web/CLAUDE.md ／ .claude/rules/*.md ＋ .claude/commands/*.md(ルール面)


結果: dead reference なし(例示 9 件は ALLOW 表で除外。--list-allow で一覧)
rc=0
=== bash scripts/check-doc-inventory.sh
対象 commit: `d557bc0f`
対象範囲: docs/handover docs/process docs/progress docs/instructions docs/audits docs/legal docs/release-notes の **直下のみ**(phase*/ archive/ reviews/ templates/ design-reports/ session-prompts/ は対象外)
型 26 件 ／ 既知の例外 22 件(--list-allow で一覧)


結果: 型に無いファイルなし
rc=0
```

ほかに、索引の検査も回した（`bash scripts/check-progress-log-index.sh`）:

```
OK  検査した 242 件すべてが progress-log に現れる(ALLOW 除外 22 件)

結果: 違反なし
```

## 6. 申し送り（生成器のほかの節で気づいたこと。直していない。設計卓が followup にする）

1. **ナビリンクの節の label 列が空になる。** `Header.tsx` が i18n で `labelKey: "header.nav.*"` に変わった（M51）。生成器の awk（`scripts/generate-code-facts.sh` 695 行目あたり）は `label:` しか拾わないため、11 行とも列が空になる。`labelKey` も拾うか、列の名前を「label / labelKey」に変えるのがよさそうである。行数は変わらないので、件数の検査では見つからない。
2. **§4 は静的配信の `GET /*`（`internal/api/static/handler.go:41`）を拾わない。** §4 が読むのは `routes.go` だけである。前からこの形で、`need_count` の分母も同じファイルを数えるので赤にならない。§4 に入れるか、「対象外」と書き添えるかは設計卓が判断する。
3. **（アプリのソースなので触らない）`cmd/tacpendium/main.go:11` のコメント「8. Echo 起動、/api/health のみ登録」が古い。** 登録は `routes.go` へ移っている。M52-09 の流れの中で直すのが筋である。
4. **件数の検査（`need_count`）は分母を抽出と同じファイルから数える。** そのため「読む先が古い」という種類の取りこぼしは原理的に見えない（今回の件）。たとえば分母を `grep -rlE 'e\.(GET|...)\(' cmd/tacpendium internal/api --include='*.go' | grep -v _test` のようにファイルを決めずに数えれば見える。ただし 2 の `static` の扱いを先に決める必要がある。

## 7. 完了条件の照合

- 報告に 1〜5 があり、確かめのコマンドの出力を逐語で貼った。
- `git diff --stat`（`main` との差）は生成器 ・code-facts.md ・本報告 ・progress-log.md の 4 ファイルだけである。本報告を書く前の時点の出力は次のとおりで、本報告はこの時点では未追跡だった。コミットした後の 4 ファイルの stat は push の報告に書く。

```
$ git diff --stat main
 docs/handover/code-facts.md    | 83 +++++++++++++++++++++++++++++++++---------
 docs/progress/progress-log.md  |  6 +++
 scripts/generate-code-facts.sh | 12 +++---
 3 files changed, 78 insertions(+), 23 deletions(-)
```
- followup の行は閉じていない。番号は振っていない。
