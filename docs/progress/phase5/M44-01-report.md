# M44-01 決定材料：画面モックと照合（開発者の画面の不満 `02` / `04`〜`10`）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M44-01-screen-quality-mock.md` v1.0.0 |
| 型 | 決定材料サブ。本番コードの差分 0。CHANGE は起票しない |
| 成果物 | 本書 ／ モック `docs/progress/M44-01-mock/`（`index.html` から全モックを開ける） ／ 完了報告 `docs/progress/M44-01-completion-report.md` |
| 作成 | 製造担当（Claude Code）／ 2026-09-23 |

> **本書は「現況の事実」「実測値」「案」「製造の推し」を書き分けている。**
> - 現況と実測値は、HEAD を使い捨ての DB で起動して測った値である（§0.2）。
> - 見積りには「見積り」と書いた。測っていない値は `確認不能` とした。
> - 推しには「推し」と書いた。**決めるのは開発者である。**

---

## §0 前提

### §0.1 baseline

- baseline commit：`d440b4444e00cfc5fcbb91fb3d5851fc66871eb8`（`git rev-parse HEAD`、着手時）
- 実施日：2026-09-23

### §0.2 使い捨ての DB で開発サーバを起動した手順（逐語）と、撮った幅

**開発者の実 DB は開いていない。**

- バックエンドはリポジトリの外（セッションの scratchpad、以下 `$S`）でビルドし、`$S` を起動ディレクトリにして起動した。
- DB・設定・ログはすべて `$S` の中にできる。`ValidateDataPath` が起動ディレクトリの配下を許しているためである。
- ポートは、E2E（47390 / 5273）と開発の既定（47318 / 5173）の両方を避けて、47360 / 5181 にした。

```bash
S=/tmp/claude-0/-home-user-combomgr/735134cd-79d9-56ea-94be-4b71e9c96e19/scratchpad/shots
mkdir -p $S
go build -o $S/tacpendium ./cmd/tacpendium        # リポジトリのルートで実行
cd $S && cp /home/user/combomgr/config.toml.example shots.toml
(TACPENDIUM_DB_PATH=shots2.db TACPENDIUM_CONFIG_PATH=shots.toml TACPENDIUM_PORT=47360 nohup ./tacpendium > backend.log 2>&1 &)
curl -s localhost:47360/api/health     # → {"status":"ok","version":"0.1.0"}
cd /home/user/combomgr/web && (VITE_API_PORT=47360 nohup pnpm exec vite --port 5181 --strictPort > $S/vite.log 2>&1 &)
curl -s localhost:5181/api/health      # → {"status":"ok","version":"0.1.0"}（Vite のプロキシ経由）
node $S/seed.mjs                       # 見本データの投入（下記）
```

**経緯（1 回やり直した）**

- 1 回目は `shots.db` で起動した。コンボに `starterMoveId` を渡し忘れて、比較表の始動技が `?` になった。
- そのためバックエンドを止め、**新しいファイル名 `shots2.db`** でもう一度起動した。
- `*.db` を直接消すことは `AGENTS.md` §10 が禁じているため、古い DB は消さずに別名で作り直した。
- **本書の実測値は、すべて 2 回目（`shots2.db`）で取った。**

**起動直後の状態**

- `TACPENDIUM_CONFIG_PATH` の設定ファイルが在るため、初期化済み（`isInitialized:true`）として起動した。
- マイグレーションが seed を入れるので、31 キャラ・3,057 技が入った。利用者は `default` の 1 人である。

**見本データ**（`seed.mjs`・全文は §A.1。すべてキャラ＝リュウ `character_id=1`）

- 本登録のコンボ 6 件（id 1〜6）
- セットプレイ 1 件（コンボ 1 に紐付け）
- 仮登録を 1 件作ってゴミ箱へ移したもの 1 件（id 7）
- タグ・マイコンボ・確定反撃のデータは投入していない。**これらの画面は空の状態で測った。**
- 送った `driveGaugeStart` / `saGaugeStart` は API の名前（`driveAvailableAtStart` / `saAvailableAtStart`）と違い、黙って無視された。ゲージの値は未設定である。

**撮った幅**

| 幅 × 高さ | 用途 |
|---|---|
| 1920×1080 ／ 1280×1080 | 全ページ |
| 390×844 | 全ページ（ブラウザは Chromium `/opt/pw-browsers/chromium`、Playwright 1.63.0 を scratchpad のスクリプトから呼んだ） |
| 1024 ／ 800 ／ 640 | 補足の測定だけ |

- スクリプトは scratchpad に置き、**コミットしていない**（全文は §A）。
- モックの PNG は、要る範囲だけを切り出して撮った。1920 幅と縦に長い画面は縮尺 1/2 で撮った。**PNG の合計は 964 KB**（`du -ch docs/progress/M44-01-mock/*.png`）。

### §0.3 §3.3 の実査結果（1〜6）

| # | 問い | 結果（HEAD・識別子で確認） |
|---|---|---|
| 1 | 不満 8 件がどの画面・部品に当たるか | §1 の各節の「現況」を参照。本文の例は、「ダメー（改行）ジ」「ソートと順序」「相手画面端」の 3 つを**再現した**。「備（改行）考」は**本データでは再現しなかった**（§1.2） |
| 2 | 全ページの一覧 | `web/src/router.tsx` の `<Route>` は 24 行ある。catch-all `*` を除くと **23 ルート**、ページ部品は **21 個**（`ComboEditorPage` と `SetupEditorPage` がそれぞれ 2 ルートを持つ）。表は §1.7。ほかにルートを持たない画面が 2 つある：ログイン `LoginScreen`（`AuthGate` が描く）と利用者選択 `UserSelectScreen`（`CurrentUserProvider` が描く） |
| 3 | レイアウトの外枠 | **共通のレイアウト部品は無い**。各ページが自前で `max-w-*` と `px-4` を持つ。最大幅は **8 種類**ある（`max-w-7xl` / `6xl` / `5xl` / `4xl` / `3xl` / `screen-2xl` / `lg` / `md`）。`Header` は `max-w-7xl mx-auto px-4`。`tailwind.config.js` に `container` の設定は無い。3 幅の実測は §1.4 |
| 4 | 仮想コントローラのプリセットの適用範囲 | **プリセットは、どのタブの技ボタンにも効いていない**（§1.1）。**プリセットが効いているのはレシピ文字列の方である**。設定の「既定のプリセット」（`SettingsSectionBasic.tsx` の `defaults.presetId`）を変えると、`internal/service/config/service.go` の `onDefaultPresetChanged` が `recipe_cache` を作り直す。一覧・マイコンボ・比較などのレシピ文字列は `combo.defaultRecipe` としてその値を出す。コンボ詳細では、`PresetSwitcher` で画面上だけ一時的に切り替えられる（**レビュー 高-3 で是正。初版は「詳細の文字列だけ」と誤って書いていた**） |
| 5 | 依存に在るアイコン | `lucide-react` 0.460.0（`web/node_modules/lucide-react/package.json` の `"license": "ISC"`）だけ。SVG・PNG の素材はリポジトリに 0 件（`web/public` は `.gitkeep` だけ、`web/src` にも無い）。`ArrowDown` / `ArrowDownRight` / `ArrowRight` / `ArrowUpRight` 等は `dist/esm/icons/` に在る。**新規の素材は取り込んでいない** |
| 6 | i18n の器 | `web/src/locales/ja.json` と `en.json` は、ともに葉が 927 キー。案ごとのキーの増減は §1 の各表の「副作用」列に書いた（**見積り**） |

### §0.4 モックの一覧と寿命

**寿命＝`M44` のクローズまで。消すのは開発者の手番である（`D-196`）。**

| モック | 扱う不満 | 画面（ルート） | 案の数 |
|---|---|---|---|
| `M44-01-mock/index.html` | （目次） | — | — |
| `M44-01-mock/vc-buttons.html` | 02 | コンボ登録・編集のレシピタブ（仮想コントローラ） | 3 |
| `M44-01-mock/combo-list.html` | 04 ／ 05 ／ 07 | `/combos` | 04：2 ／ 05：2 ／ 07：3 |
| `M44-01-mock/combo-editor.html` | 05 ／ 08 | `/combos/new` ・ `/combos/:id/edit` | 05：2 ／ 08：3 |
| `M44-01-mock/layout-width.html` | 06 | 全ページ（外枠の幅） | 3 |
| `M44-01-mock/page-title.html` | 09 | 全 23 ルート | 3 |
| `M44-01-mock/mobile.html` | 10 | 全ページの表 ＋ 3 画面（一覧 ／ 比較 ／ コンボ登録） | 一覧 2 ／ 比較 2 ／ 登録 1 |

PNG は 22 枚、合計 964 KB。

---

## §1 不満ごと

### §1.1 不満 `02`：特殊技〜キャラ固有状態の技ボタンにプリセット ／ アイコンでコマンドを示す

**現況（HEAD）**

- **技ボタンの表示名は、すべて公式の日本語名で固定されている。**
  - 特殊技・TC・SA・未分類・キャラ固有状態・共通技は `m.nameJa ?? m.code`（`DirectSpecPanel`）、必殺技は系統名 `fam.nameJa ?? fam.family`（`SpecialMovePanel`）である。
  - `nameJa` は、`official_ja_move` プリセットの別名をバックエンドが固定で結合した値である（`internal/repository/move/queries.go` の結合）。
  - `web/src/features/combo/components/VirtualController/` 配下を `preset` で grep すると 0 件である。
- **⇒ プリセットは、どのタブにも効いていない。**
  - 通常技タブは「方向 ＋ ボタン」の 2 段入力であり、技名のボタンを持たない。方向は i18n のテキストとテンキーの数字、攻撃ボタンは `LP` 等の ASCII で出している。
  - 開発者の言う範囲「特殊技〜キャラ固有状態」は、タブの並び（`VirtualController.tsx` の `TabsTrigger`）で言えば、特殊技 → ターゲットコンボ → 必殺技 → SA → 未分類 → キャラ固有状態 の 6 タブに当たる。
- **アイコン**
  - 素材は 0 件である（§0.3-5）。
  - `HitBoxLayout.tsx` の注記は「指摘6 の経緯により矢印記号(↖↑↗ 等)は使わず日本語テキスト主ラベル」と述べている。**矢印は意図的に外したものである。**
  - `DES-004` §3.2（`04-notation-spec.md` L425）は、**ゲームの公式アイコン**について「このアイコンは借用できない」と定め、代替として「自前のアイコンを用意する」か言葉で置き換えるとしている。
- **示せる技と示せない技の境目**（全 31 キャラ・3,057 技。`move_commands.token_key` で分類。コマンドと出力は §A.3）

| 技の種類 | 技数 | 方向＋ボタンで示せる | 溜め・hold・360・連打・派生を含む | コマンドが無い |
|---|---|---|---|---|
| special | 1024 | 538 | 97 | 389 |
| normal | 579 | 564 | 10 | 5 |
| rush_variant | 514 | 0 | 0 | 514 |
| system | 341 | 31 | 0 | 310 |
| unique | 193 | 126 | 5 | 62 |
| super_art | 138 | 100 | 15 | 23 |
| target_combo | 126 | 0 | 8 | 118 |
| throw | 79 | 77 | 0 | 2 |
| critical_art | 32 | 29 | 3 | 0 |
| drive_impact | 31 | 31 | 0 | 0 |
| **計** | **3057** | **1496** | **138** | **1423** |

- `token_key` は 179 種類ある。そのうち 59 種類が単純な形（方向の数字 ＋ ボタン）から外れる（`(hold)` ／ `[4]6` の溜め ／ `360` ／ `>` による連続入力 ／ `|` による選択入力）。
- 表との食い違いが 1 つある。`cmdcount.py` は `|` で分けてから判定したため、選択入力の `214MP|214HP`（special の 3 技）を、表では「方向＋ボタンで示せる」に数えている。**選択入力を「示せない」に寄せるなら、special の 538 は 535、97 は 100 になる。**
  - 1 技が複数のコマンドを持つ例は 0 件である（`move_commands` を `move_id` ごとに数えて確かめた）。したがって、`|` で分けて影響を受けるのはこの 3 技だけである。
- リュウでは、特殊技・TC・必殺技・SA・CA の 45 技のうち、`numeric` の別名が無いのは 16 技である。内訳は `[電刃錬気]` 付き 8 ／ SA2 Lv1〜3 の 3 ／ OD 竜巻 2 ／ TC 3。
- ボタンが実際に出す名前はモックの現況 PNG で確かめた（`02-now-vc-*.png`）。

| 案 | 何をするか | 触る面（ファイル ＋ 部品） | 副作用（他の画面・i18n のキー・テスト） | モック | 製造の推し（任意・根拠つき） |
|---|---|---|---|---|---|
| A | 技名の下に、**設定の既定のプリセット**（`defaults.presetId`）の表記を小さく添える（アイコンなし） | `DirectSpecPanel.tsx` ／ `SpecialMovePanel.tsx`（ラベルの描画）。技一覧 API に表記を足すなら `internal/repository/move/queries.go` と `Move` 型（`features/moves/types.ts`） | ・i18n キーの増減 0（見積り）<br>・必殺技タブは系統ボタンのため、系統の代表表記の規則が要る<br>・`m30-*` の E2E はボタン名で技を引いているため、アクセシブルネームが変わると追随が要る（見積り） | `vc-buttons.html` 案 A | **推し**。素材が要らず、別名がある技だけに出せば「示せるものだけ」（逐語）に合う。ただし別名の有無とコマンドの有無は一致しない（例：リュウの SA2 Lv1〜3 は `numeric` の別名が無いが、コマンド `214214P` はある） |
| B | 技名に、コマンドのアイコン列（矢印 ＋ ボタン名）を添える。示せる技だけ | 案 A の面 ＋ アイコン描画部品の新設（`token_key` を読む） | ・アイコンは lucide（ISC・依存に在る。`REUSE.toml` の層に入らない）か、自作 SVG（既定の層 AGPL）<br>・`M15-03` 指摘6（矢印を外した判断）の反転になる<br>・コマンドは `move_commands` にしか無い（index-only）。API に載せる変更が要る | `vc-buttons.html` 案 B | — |
| C | ボタンのラベルそのものを、**設定の既定のプリセット**（`defaults.presetId`）の表記に置き換える | 案 A と同じ | 設定の既定を組み込みの `official_ja_move`（初期値）のまま使っている利用者には、何も変わらない。別のプリセットを既定に選んだ利用者だけに効く | `vc-buttons.html` 案 C | — |

### §1.2 不満 `04`：不自然な折り返し

**再現した箇所**（コンボ一覧 `/combos`。表の部品は `ComboTable` / `ComboTableRow` で、マイコンボ・ゲーム更新と共有している）

| 幅 | 表示列 | 2 行以上に折れた見出し |
|---|---|---|
| 1920 ／ 1280 | 既定（備考・セットプレイ数は OFF） | 「ダメー／ジ」「ヒッ／ト種別」「相手の／状態」「タ／グ」「登録状／態」の **5** |
| 1920 ／ 1280 ／ 1024 ／ 390 | 全列 ON | ダメージ 2 行・ヒット種別 5 行・始動位置 4 行・相手の状態 5 行・タグ 2 行・登録状態 4 行・セットプレイ数 7 行の **7** |
| 1024 ／ 390 | 既定 | **6** 見出し（ダメージ 2・ヒット種別 5・始動位置 4・相手の状態 5・タグ 2・登録状態 4 行。**レビュー 中-1 で是正。初版は 7 と誤記**） |

- **「備（改行）考」は再現しなかった**。備考列を ON にしても 1 行で、列幅は 320px だった。本データのメモには長いもの（30 字超）を含めてある。**どの条件で折れるのかは確かめていない（`確認不能`）。**
- セルでも語の途中で折れている：「相手画面／端」（始動位置）と、「本登／録」のバッジ（`04-now-list-table-1280.png`）。
- 一覧以外で見出しに `nowrap` を持たない表：`TrashList.tsx` ／ `TrashSetupList.tsx` ／ `TagListTable.tsx` ／ `ComboImportPage.tsx` ／ `IntakeHelperPage.tsx`。**これらで折れるかは測っていない（`確認不能`）。**

**折り返しを決めている値**

- 見出しの基底 `TableHead`（`web/src/components/ui/table.tsx`）は `h-12 px-4 text-left align-middle font-medium`。`whitespace-nowrap` は無い。`index.css` にも、折り返しを決める全体の規則は無い。
- ルート列は **352px で固定**されている。`MemoFirstLine className="max-w-xs"` と `RecipeText compactClassName="max-w-xs"`（どちらも 320px。`ComboTableRow.tsx`）に、左右の余白 32px が足された値である。
- 表の幅は外枠の `max-w-7xl`（1280px）で頭打ちになり、1246px である。

**CSS を差し込んで測った値**（コードは変えていない。出力は §A.4）

| 条件（幅 1280。1920 も同じ値） | 折れる見出し | 表の幅 | 表の中の横スクロール |
|---|---|---|---|
| 現況（既定の列） | 5 | 1246 | なし |
| 見出しだけ `white-space:nowrap`（既定の列） | 0 | 1246 | なし |
| 見出しとセルを `nowrap`（既定の列） | 0 | 1315 | **あり** |
| ルート列の上限 320→192px（既定の列） | 0 | 1246 | なし |
| 同（全列 ON） | 7 | 1291 | あり |
| 縦表示に切り替えただけ（既定の列。**見本は 6 行すべてにメモがある**） | 5 | 1246 | なし |
| メモの 1 行目を非表示にした場合・省略表示（既定の列） | 5 | 1246 | なし |
| **メモの 1 行目を非表示にした場合・縦表示**（既定の列） | **0**（ルート列 352→172px） | 1246 | なし |
| 幅 1920 で `.max-w-7xl{max-width:none}`（既定の列 ／ 全列） | 0 ／ 0 | 1886 | なし |

| 案 | 何をするか | 触る面（ファイル ＋ 部品） | 副作用（他の画面・i18n のキー・テスト） | モック | 製造の推し（任意・根拠つき） |
|---|---|---|---|---|---|
| A | 見出しを語の途中で折らない（`nowrap`） | `ComboTable.tsx` の `TableHead` 群（部品の基底 `ui/table.tsx` を変えるなら全表に及ぶ） | ・既定の列では表の幅は変わらない（実測）<br>・全列 ON では表が 1419→1684px になり、横スクロールが長くなる<br>・i18n の増減 0 | `combo-list.html` 04 案 A | **推し**。既定の列では副作用なしに 5→0 になった（実測）。セルの「相手画面／端」は残るため、案 B か 07 と組む余地がある |
| B | 列幅の配分を変える（ルート列を細くする） | `ComboTableRow.tsx` の `MemoFirstLine` と `RecipeText` の `max-w-xs` | ・省略表示で見えるレシピが短くなる<br>・全列 ON では効かない（7→7）<br>・`m24-03` 系 E2E の省略表示の検査に触れうる（見積り） | `combo-list.html` 04 案 B | — |

### §1.3 不満 `05`：選択肢の並びの改行位置

**本文の例①：一覧フィルタ（再現した）**

- 幅 1280 と 1920 では、1 行目に 8 項目、2 行目に「セットプレイの画面端」「ソート」「順序」の 3 項目が並ぶ。2 行目の右端に「フィルタを解除」「表示列」が寄る（`ml-auto`）。
- 開発者の逐語は「ソートと順序だけ改行」である。本データでは、2 行目にもう 1 項目「セットプレイの画面端」がある。
- **ただし並びはデータで変わる**（レビュー 中-5）。タグのフィルタは `availableTags.length > 0` のときだけ出る（`ComboListFilters.tsx`）。見本データにはタグが 0 件のため、本測定には出ていない。タグがある環境では項目が 1 つ増え、折り返しの位置もずれる。**開発者の環境での並びは `確認不能`。**
- 幅 1024 では 2 行目が 4 項目、幅 390 では全 11 項目が縦 1 列になる。出力は §A.5。
- 原因：`ComboListFilters.tsx` の外枠 `flex flex-col md:flex-row flex-wrap gap-4` の中で、絞り込みの項目と `ComboSortControls` が同じ流れに並んでいる。
- `ComboSortControls` は `MyComboPage.tsx` でも使われている。

**本文の例②：新規画面の始動位置（再現した）**

- 帯の選び方は 8 ボタンある（不問 ＋ 7 帯）。幅 1280 と 1920 では、**2 行目に「相手画面端」1 つだけ**が落ちる。幅 390 では 4 行になる。
- 部品は `OptionButtonGroup`。`columns` を指定しないときは `flex flex-wrap` で並ぶ。

**同じ部品を使う他の箇所**

- `OptionButtonGroup` を使う箇所は **13 か所で、すべて `ComboEditorBasicFields.tsx`** にある。
- 幅 1280 で 2 行以上になったもの：
  - 始動位置：8 ボタン・2 行
  - ヒット種別：新規は 8 ボタン・2 行（4＋4）、編集は 9 ボタン・3 行（最終行＝「(未指定)」1 つ）
  - 起き攻め 3 群：各 4 ボタン・2 行。これは `columns={2}` による**意図した 2 行**である（コードの注記「受け身種別ごとに行を分ける(2026-08-28 開発者指示)」）
- 出力は §A.6。

| 案 | 何をするか | 触る面（ファイル ＋ 部品） | 副作用（他の画面・i18n のキー・テスト） | モック | 製造の推し（任意・根拠つき） |
|---|---|---|---|---|---|
| 一覧 A | 「絞り込み」と「並び・表示」を 2 段に分ける | `ComboListFilters.tsx`（JSX の並び） | `MyComboPage.tsx` と揃えるかを決める必要がある。i18n は見出しを足すなら各 1〜2 キー（見積り） | `combo-list.html` 05 案 A | **推し**。項目の数がキャラで変わっても、並びの行が意味で決まる |
| 一覧 B | 格子（6 列）にして行ごとの項目数を揃える | 同上 | 出るフィルタの数が変わると、格子の行が不揃いになる | `combo-list.html` 05 案 B | — |
| 登録 A | 始動位置に既存の `columns={4}` を付ける | `ComboEditorBasicFields.tsx` の始動位置の呼び出し 1 か所 | 幅 390 で 4 列は収まらない（`columns` は数値 1 つで、幅で切り替えられない） | `combo-editor.html` 05 案 A | **推し**（PC 幅に限る）。部品に手を入れずに済む |
| 登録 B | 「不問」を分け、7 帯を「自分 ←→ 相手」の 1 列に並べる | 同上 ＋ 表示名 | 短い表示名の i18n キーが `ja` ／ `en` に各 6〜7 増える（見積り）。数字キーのショートカットの対応が見えにくくなる | `combo-editor.html` 05 案 B | — |

### §1.4 不満 `06`：左右の余白

**開発者の問い「なぜ余白が広いのか。いろいろな画面環境に対応させるとそうなるのか」への事実の答え**

- **余白は、いろいろな画面環境に対応させた結果ではない。**
  - 各ページが自分で決めた最大幅（`max-w-*`。8 種類）で中身を中央に寄せている。画面がその幅より広いと、差がそのまま左右の余白になる。
  - 共通のレイアウト部品は無い（§0.3-3）。
- **幅 1280 では、`max-w-7xl` のページは画面いっぱいで、余白は 0 である。**
  - 余白が出るのは、画面がページの最大幅より広いとき（幅 1920 等）だけである。
  - 最大幅が小さいページ（設定 `max-w-3xl` 等）は、幅 1280 でも左右に 256px の余白が出る。
- **設計書は余白を決めていない。**
  - `DES-005` §8「実装時に決定する項目」に「具体的なビジュアルデザイン、色、フォント、余白」とある。
  - `05-screen-design.md` を `max-w` で grep すると 2 行だけで、どちらも部品の幅である（L426 のレシピ省略の `max-w-xs`、L1178 の追加モーダルの `max-w-2xl`）。

**実測**（中身＝最大幅の要素の `getBoundingClientRect().width`、左＝同じ要素の `left`。単位 px。スクリプトは §A.2）

| ルート（測った URL） | ページ部品 | 最大幅 | 1920 中身/左 | 1280 中身/左 | 390 中身/左 |
|---|---|---|---|---|---|
| `/` | HomePage | `max-w-7xl`（1920 ・1280＝転送先の一覧）／ `max-w-lg`（390＝`HomePage.tsx`） | 1280 / 320 | 1280 / 0 | 390 / 0 |
| `/combos?character_id=1` | ComboListPage | `max-w-7xl` | 1280 / 320 | 1280 / 0 | 390 / 0 |
| `/combos/new` | ComboEditorPage(new) | `max-w-6xl` | 1152 / 384 | 1152 / 64 | 390 / 0 |
| `/combos/1/edit` | ComboEditorPage(edit) | `max-w-6xl` | 1152 / 384 | 1152 / 64 | 390 / 0 |
| `/combos/1/setups/new` | SetupEditorPage(new) | `max-w-3xl` | 768 / 576 | 768 / 256 | 390 / 0 |
| `/combos/1` | ComboDetailPage | `max-w-7xl` | 1280 / 320 | 1280 / 0 | 390 / 0 |
| `/setups/1` | SetupEditorPage(edit) | `max-w-3xl` | 768 / 576 | 768 / 256 | 390 / 0 |
| `/trash` | TrashPage | `max-w-5xl` | 1024 / 448 | 1024 / 128 | 390 / 0 |
| `/trash/combos/7` | TrashComboDetailPage | `max-w-7xl` | 1280 / 320 | 1280 / 0 | 390 / 0 |
| `/tags/manage` | TagManagementPage | `max-w-7xl` | 1280 / 320 | 1280 / 0 | 390 / 0 |
| `/mycombo` | MyComboPage | `max-w-7xl` | 1280 / 320 | 1280 / 0 | 390 / 0 |
| `/compare?ids=1,2,3` | ComparePage | `max-w-7xl` | 1280 / 320 | 1280 / 0 | 390 / 0 |
| `/health` | HealthCheckPage | `max-w-md` | 448 / 736 | 448 / 416 | 390 / 0 |
| `/wizard` | WizardPage | `max-w-lg` | 512 / 704 | 512 / 384 | 358 / 16 |
| `/settings` | SettingsPage | `max-w-3xl` | 768 / 576 | 768 / 256 | 390 / 0 |
| `/moves/edit` | MovesEditGridPage | `max-w-screen-2xl` | 1536 / 192 | 1280 / 0 | 390 / 0 |
| `/import/combo` | ComboImportPage | `max-w-7xl` | 1280 / 320 | 1280 / 0 | 390 / 0 |
| `/import/combo/helper` | IntakeHelperPage | `max-w-7xl` | 1280 / 320 | 1280 / 0 | 390 / 0 |
| `/punish/search` | PunishSearchPage | `max-w-4xl` | 896 / 512 | 896 / 192 | 390 / 0 |
| `/punish/list` | PunishListPage | `max-w-4xl` | 896 / 512 | 896 / 192 | 390 / 0 |
| `/presets` | PresetListPage | `max-w-5xl` | 1024 / 448 | 1024 / 128 | 390 / 0 |
| `/presets/3/edit` | PresetEditPage | `max-w-5xl` | 1024 / 448 | 1024 / 128 | 390 / 0 |
| `/game-update/combos` | GameUpdateCombosPage | `max-w-6xl` | 1152 / 384 | 1152 / 64 | 390 / 0 |

- 幅 1920 と 1280 の `/` は、PC 幅では `App.tsx` が `/combos` へ転送するため、一覧の値である。幅 390 は `HomePage.tsx` の `max-w-lg` の外枠である（レビュー 低-1）。
- 「ページ部品」列の `TagManagementPage` ／ `MyComboPage` は中身の部品名である。ルートが直接描くのは、ラッパの `TagManagementPageRoute` ／ `MyComboPageRoute` である（レビュー 低-1）。
- **左余白は外枠の要素の `left` であり、外枠の内側の `px-4`（16px）を含まない**（レビュー 低-7）。したがって「幅 1280 で余白 0」の画面でも、中身は画面の端から 16px 内側から始まる。
- 初期設定（`/wizard`）の幅 390 の値は、カードの外枠を拾った値である。

| 案 | 何をするか | 触る面（ファイル ＋ 部品） | 副作用（他の画面・i18n のキー・テスト） | モック | 製造の推し（任意・根拠つき） |
|---|---|---|---|---|---|
| A | デスクトップでは、表のページだけ画面いっぱいを使う（`max-w-none`） | 表を持つページ部品の外枠 1 か所ずつ ＋ `Header.tsx` | ・フォーム類は今の幅のまま<br>・一覧は幅 1920 で見出しの折れが 0 になる（実測）<br>・i18n の増減 0 | `layout-width.html` 案 A | **推し**。開発者の問い「画面いっぱいを使ってもいいのでは」に直接応え、04 も幅 1920 で解ける（実測） |
| B | 共通のレイアウト部品を作り、上限を 1 つにする（例 1536px） | 新しい部品 1 つ ＋ 全 21 ページ部品の外枠 | ・フォームも広がるため、入力欄の幅を別に抑える必要がある<br>・09 と同じ部品で揃えられる | `layout-width.html` 案 B | — |
| C | 8 種類を 3 種類へ揃えるだけ | 各ページ部品の外枠 | 余白の広さは変わらない | `layout-width.html` 案 C | — |

### §1.5 不満 `07`：一覧のレシピを縦表示の既定に ／ 縦表示ボタン相当を要約表示に

**現況**

- 既定は省略表示（横 1 行）である。
  - 一覧は `ComboListPage.tsx` の `RecipeViewToggle surfaceDefault={false}`。
  - 表の行も `ComboTableRow` の `useRecipeFullView(false)` である。
- 切り替えの在処は `RecipeViewToggle`（文言 `comboCommon.recipeView.label`「レシピを縦に表示」）と `useRecipeFullView`。
- **既定を保存する仕組みはある。**
  - localStorage の `recipe-full-view-v1` に保存され、`web/CLAUDE.md` §1 の台帳 #11（実装済）に載っている。
  - 値が `null`（一度も切り替えていない）のときは、面ごとの既定が効く。
  - **値は 5 面で共有される**（一覧 ／ マイコンボ ／ 詳細 ／ 比較 ／ 比較の追加ダイアログ）。

**`04` との関係（実測）**

- **結果はメモの有無で分かれる**（**レビュー 高-1 で是正。初版は条件を書かずに「1 つも減らない」と断定していた**）。
  - 見本データ（6 行すべてにメモがあり、うち 1 行は 30 字超）では、縦表示へ切り替えても折れる見出しは **5 のまま**だった。`MemoFirstLine` の `max-w-xs`（320px）が、縦表示でもルート列の幅を 352px に保つためである。
  - メモの 1 行目を CSS で非表示にして測り直すと、縦表示では **5 → 0** になった（幅 1280 ・1920 とも。ルート列 352→172px）。省略表示では 5 のままだった（§A.10）。
- **⇒ 開発者の認識「これがヘッダ列の折り返しの不自然さの対応にもなる」は、条件つきで成り立つ**。画面に出ている行に、メモの 1 行目が長いものが 1 行でもあれば成り立たない。メモの 1 行目がルート列を押し広げない形（メモ行の幅をレシピに従わせる）と組めば、メモの有無によらず成り立つ見込みである（**見積り。その形では測っていない**）。
- **`04` の再現箇所のうち、`07` で消えるもの**：メモが無い（または短い）行だけが画面に出ているとき 5 件すべて。長いメモの行があるとき 0 件。

| 案 | 何をするか | 触る面（ファイル ＋ 部品） | 副作用（他の画面・i18n のキー・テスト） | モック | 製造の推し（任意・根拠つき） |
|---|---|---|---|---|---|
| A | 縦表示を既定にし、トグルを「要約表示」（始動技 … 締め技 ＋ 手数）に替える | `RecipeViewToggle.tsx` ／ `useRecipeFullView.ts` ／ `RecipeText.tsx`（要約の描画） ／ `ComboListPage.tsx` | ・要約の i18n キーが `ja` ／ `en` に各 2 増える（見積り）<br>・`surfaceDefault` を変えるだけでは、一度でも切り替えた利用者には効かない。全員に効かせるなら保存キーの版上げ（`-v2`）と台帳 #11 の addendum が要る<br>・5 面共有の値の意味が変わる | `combo-list.html` 07 案 A | — |
| B | 縦表示を既定にし、要約＝いまの省略表示（横 1 行）を残す | `ComboListPage.tsx` ／ `RecipeViewToggle.tsx`（トグル名） | i18n はトグル名 1 キーの文言が変わる（増減 0） | `combo-list.html` 07 案 B | **推し**。新しい表示を作らずに済む。`04` 案 B と組めば見出しの折れも解ける（実測 5→0） |
| C | 縦表示を既定にし、要約＝始動技と締め技の 2 行 | 案 A と同じ | 行の高さが揃う。i18n は案 A と同程度（見積り） | `combo-list.html` 07 案 C | — |

### §1.6 不満 `08`：登録・編集の縦スクロールを減らす ／ タブをさらに分ける

**現況**

- タブは `features/combo/editorTabs.ts` の **2 つ**（「基本情報」「レシピ」。表示名は i18n ではなくハードコード）である。
- 基本情報タブの中に `CollapsibleFieldset` が 4 つある：基本情報 ／ キャラ固有状態 ／ 起き攻め ／ その他情報（リンク・動画パス・画像パス・マイコンボ・タグ・メモ）。

**縦の長さ**（`document.documentElement.scrollHeight`・ビューポートの高さ 1080。出力は §A.6・§A.7）

| 画面 × タブ | 幅 1920 | 幅 1280 |
|---|---|---|
| 新規・基本情報 | 2317px（2.15 画面） | 2317px（2.15 画面） |
| 新規・レシピ | 1080px（スクロールなし） | 1080px |
| 編集・基本情報 | 2289px（2.12 画面） | 2289px |
| 編集・レシピ | 1080px | 1080px |

- 節ごとの高さ（新規・幅 1280。1920 も同じ）：
  - タブの上端 204
  - 基本情報 856
  - キャラ固有状態 124
  - 起き攻め 374
  - その他情報 530。このうちリンク系 3 欄が約 199（リンクの行 1718 から、マイコンボの行 1917 までの差）
- 1920 と 1280 で同じ値になるのは、外枠 `max-w-6xl`（1152px）で中身の幅が同じになるためである。
- 幅 390 では、新規・基本情報が 3483px（4.13 画面）になる。

| 案 | 何をするか | 触る面（ファイル ＋ 部品） | 副作用（他の画面・i18n のキー・テスト） | モック | 製造の推し（任意・根拠つき） |
|---|---|---|---|---|---|
| A | 開発者の例どおり：基本情報 ／ 起き攻め ／ リンク・メディア ／ レシピ | `editorTabs.ts`（タブ定義と `countErrorsByTab` の振り分け）／ `ComboEditor.tsx`（タブ列と中身）／ `ComboEditorBasicFields.tsx`（節の切り出し） | ・基本情報タブは約 1728px（1.6 画面。**見積り**：2317−390−199）<br>・タブ名はハードコード（i18n へ寄せるなら各 4 キー）<br>・`m24-12-editor-rebuild` 等の E2E がタブ名を引いている（見積り） | `combo-editor.html` 08 案 A | — |
| B | 基本情報 ／ 状態・起き攻め ／ その他 ／ レシピ | 案 A と同じ | ・基本情報タブは約 1241px（1.15 画面。**見積り**：2317−140−390−546）<br>・メモだけ書くときもタブを 1 回切り替えることになる | `combo-editor.html` 08 案 B | **推し**。見積りで最も縦が減り、節の境目がいまの `CollapsibleFieldset` の境目と一致するため、切り出しが節単位で済む |
| C | タブは増やさず、幅 1280 以上で欄を 2 段組にする | `ComboEditorBasicFields.tsx`（`Field` のレイアウト） | どれだけ減るかは測っていない（`確認不能`）。06 と組む前提になる | `combo-editor.html` 08 案 C | — |

### §1.7 不満 `09`：画面名のヘッダの不統一

**全ページの表**（23 ルート。実測の `h1` と共通ヘッダ `header` の有無。スクリプトは §A.2）

| ルート | ページ部品 | 共通ヘッダ | 画面名の `h1` | 文言の出所 |
|---|---|---|---|---|
| `/`（スマホ幅のみ。PC 幅は `/combos` へ転送） | HomePage | 無 | 「Tacpendium」（アプリ名） | i18n `app.title` |
| `/combos` | ComboListPage | 有 | **無**（コード注記：キャラ名の大見出しは置かない＝2026-08-25 開発者判断） | — |
| `/combos/new` | ComboEditorPage | **無** | 「コンボ新規登録」 | i18n |
| `/combos/:id/edit` | ComboEditorPage | **無** | 「コンボ編集」 | i18n |
| `/combos/:comboId/setups/new` | SetupEditorPage | **無** | 「セットプレイ登録」 | i18n |
| `/combos/:id` | ComboDetailPage | 有 | **無**（キャラ名は `div`） | — |
| `/setups/:setupId` | SetupEditorPage | **無** | 「セットプレイ編集」 | i18n |
| `/trash` | TrashPage | 有（sticky） | 「ゴミ箱」 | i18n |
| `/trash/combos/:id` | TrashComboDetailPage | 有 | **無** | — |
| `/tags/manage` | TagManagementPage | 有 | 「タグ管理」 | i18n |
| `/mycombo` | MyComboPage | 有 | **無** | — |
| `/compare` | ComparePage | 有 | 「コンボ比較」 | i18n |
| `/health` | HealthCheckPage | **無** | 「Tacpendium」（アプリ名） | i18n |
| `/wizard` | WizardPage | **無** | 「初期設定」 | i18n |
| `/settings` | SettingsPage | 有 | **無**（節の `h2` のみ） | — |
| `/moves/edit` | MovesEditGridPage | 有 | 「技マスタ編集」 | **ハードコード** |
| `/import/combo` | ComboImportPage | 有 | 「取込(CSV)」 | **ハードコード** |
| `/import/combo/helper` | IntakeHelperPage | 有 | 「他から引っ越し(他のアプリ・メモ・表計算から)」 | **ハードコード** |
| `/punish/search` | PunishSearchPage | 有 | 「確定反撃サーチ」 | **ハードコード** |
| `/punish/list` | PunishListPage | 有 | 「確定反撃マイリスト」 | **ハードコード** |
| `/presets` | PresetListPage | 有 | 「プリセット管理」 | **ハードコード** |
| `/presets/:id/edit` | PresetEditPage | 有 | 「プリセット編集」 | **ハードコード** |
| `/game-update/combos` | GameUpdateCombosPage | 有 | 「ゲーム更新の影響コンボ」 | i18n |

**集計**

- `h1` が無いルート：5 本
- 共通ヘッダが無いルート：7 本
- `h1` の文言がハードコードのルート：7 本
- `h1` のクラスは **5 種類**が混在している（`text-xl font-semibold` ／ `text-xl font-bold` ／ `text-lg font-bold` ／ `text-2xl font-bold`（`HomePage.tsx`）／ `text-lg font-semibold`（`WizardPage.tsx`）。**レビュー 中-2 で是正。初版は 3 種類と誤記**）

**ナビの現在地**（`Header.tsx`）

- 現在地の判定は `pathname === link.to` の**完全一致**である。下位ルート（`/combos/:id` 等）では、どのリンクも光らない。
- **幅 640〜1100 では、ナビが横にはみ出す**（ナビの中の横スクロールになる）。`header nav` の `scrollWidth` / `clientWidth` は、640 で 954 / 487、800 で 954 / 647、1024 で 954 / 871、1100 で 954 / 947 だった。1110 以上（1200 ・1279 ・1280 を含む）では 954 / 954 で、はみ出さない。10px 刻みで測った（§A.8 ・§A.10）。**レビュー 高-2 で是正。初版は 3 点から「640〜1279」と外挿していた**

| 案 | 何をするか | 触る面（ファイル ＋ 部品） | 副作用（他の画面・i18n のキー・テスト） | モック | 製造の推し（任意・根拠つき） |
|---|---|---|---|---|---|
| A | 全ページに画面名を付ける（共通部品で同じ位置・大きさ） | 新しい見出し部品 ＋ 21 ページ部品 | ・`h1` の無い 5 ルートで縦に約 1 行増える（見積り 36〜44px）<br>・ハードコードの 7 ルートを i18n へ寄せるなら `ja` ／ `en` に各 7 キー（見積り）<br>・E2E が `h1` の文言を引いている箇所の追随（見積り） | `page-title.html` 案 A | — |
| B | 全ページで画面名を外し、ナビの現在地で示す | 21 ページ部品 ＋ `Header.tsx`（判定を前方一致へ） | ・ナビに無いページ（技マスタ編集・プリセット編集・セットプレイ・コンボ登録/編集）の現在地の示し方を決める必要がある<br>・共通ヘッダの無い 7 ルートは、画面名を外すと現在地の手がかりが無くなる | `page-title.html` 案 B | — |
| C | 画面名をヘッダの帯の中へ小さく入れる（縦は増やさない） | `Header.tsx`（画面名を受ける口）＋ 21 ページ部品 | 共通ヘッダの無い 7 ルートにヘッダを出すかを決める必要がある | `page-title.html` 案 C | **推し**。開発者の逐語「縦スクロールも減らせるし」と「不自然（統一されていない）」の両方に応える。06 案 B の共通部品と同じ手番で作れる |

### §1.8 不満 `10`：スマホ対応

**全ページを幅 390 で開いた表**（390×844・Chromium。スクリプトは §A.2）

- 「全体の横スクロール」は指示書の基準（`document.documentElement` の `scrollWidth > clientWidth`）で判定した。
- 「中の横スクロール」は `overflow-x: auto/scroll` の要素のうち `scrollWidth > clientWidth` のもので、手がかりとして足した測り方である。
- 「はみ出した操作部品」は `button,a,input,select,textarea,[role=tab],[role=radio]` のうち、左右の外へはみ出し、かつ横スクロールの中に無いものの数である。

| ルート（測った URL） | ページ部品 | 全体 scrollWidth/clientWidth | 全体の横スクロール | 中の横スクロール | はみ出した操作部品 | scrollHeight |
|---|---|---|---|---|---|---|
| `/` | HomePage | 390 / 390 | 出ない | なし | 0 | 1185 |
| `/combos?character_id=1` | ComboListPage | 390 / 390 | 出ない | `div.relative.w-full.overflow-auto(1054>356)` | 0 | 2100 |
| `/combos/new` | ComboEditorPage(new) | 390 / 390 | 出ない | なし | 0 | 3483 |
| `/combos/1/edit` | ComboEditorPage(edit) | 390 / 390 | 出ない | なし | 0 | 3401 |
| `/combos/1/setups/new` | SetupEditorPage(new) | 390 / 390 | 出ない | なし | 0 | 1678 |
| `/combos/1` | ComboDetailPage | 390 / 390 | 出ない | なし | 0 | 2299 |
| `/setups/1` | SetupEditorPage(edit) | 390 / 390 | 出ない | なし | 0 | 1479 |
| `/trash` | TrashPage | 390 / 390 | 出ない | `div.relative.w-full.overflow-auto(379>358)` | 0 | 908 |
| `/trash/combos/7` | TrashComboDetailPage | 390 / 390 | 出ない | なし | 0 | 1198 |
| `/tags/manage` | TagManagementPage | 390 / 390 | 出ない | `div.relative.w-full.overflow-auto(386>358)` | 0 | 908 |
| `/mycombo` | MyComboPage | 390 / 390 | 出ない | なし | 0 | 908 |
| `/compare?ids=1,2,3` | ComparePage | 390 / 390 | 出ない | `div.relative.w-full.overflow-auto(1163>356)` | 0 | 1643 |
| `/health` | HealthCheckPage | 390 / 390 | 出ない | なし | 0 | 908 |
| `/wizard` | WizardPage | 390 / 390 | 出ない | なし | 0 | 844 |
| `/settings` | SettingsPage | 390 / 390 | 出ない | なし | 0 | 1749 |
| `/moves/edit` | MovesEditGridPage | 390 / 390 | 出ない | なし | 0 | 844 |
| `/import/combo` | ComboImportPage | 390 / 390 | 出ない | なし | 0 | 908 |
| `/import/combo/helper` | IntakeHelperPage | 390 / 390 | 出ない | `pre.overflow-x-auto.whitespace-pre.rounded(623>332)` | 0 | 1574 |
| `/punish/search` | PunishSearchPage | 390 / 390 | 出ない | なし | 0 | 908 |
| `/punish/list` | PunishListPage | 390 / 390 | 出ない | なし | 0 | 908 |
| `/presets` | PresetListPage | 390 / 390 | 出ない | なし | 0 | 908 |
| `/presets/3/edit` | PresetEditPage | 390 / 390 | 出ない | `div.overflow-x-auto.rounded.border(512>356)`<br>`div.overflow-x-auto.rounded.border(512>356)`<br>`div.overflow-x-auto.rounded.border(512>356)`<br>`div.overflow-x-auto.rounded.border(512>356)`<br>`div.overflow-x-auto.rounded.border(512>356)`<br>`div.overflow-x-auto.rounded.border(512>356)`<br>`div.overflow-x-auto.rounded.border(512>356)`<br>`div.overflow-x-auto.rounded.border(512>356)`<br>`div.overflow-x-auto.rounded.border(512>356)` | 0 | 5507 |
| `/game-update/combos` | GameUpdateCombosPage | 390 / 390 | 出ない | なし | 0 | 908 |

**集計と補足**

- **全体の横スクロールは 23 ルートのすべてで「出ない」。はみ出した操作部品も 0 件。**
- ⇒ 崩れの中身は「操作できない」ではない。「表の中の横スクロールで読みにくい」と「縦に長い」である。
- **マイコンボは 0 件のデータで測った**ため、表が描かれていない。`/moves/edit` は、キャラを選ぶ前の初期表示で測った。**この 2 画面にデータがある状態は `確認不能`。**
- 比較表：左端の固定された行見出し列が 267px ある（`CompareTable.tsx` の `labelCellClass` は `sticky left-0 … whitespace-nowrap`）。横スクロールの枠 356px のうち、コンボの列に使えるのは約 89px である（§A.8）。
- 仮想コントローラ（新規・レシピタブ）の入力ボタンの高さ（§A.10。**レビュー 中-4 で是正。初版は、タブ・設定ボタンを含む「44px 未満 12 個」を示していた**）：
  - 通常技タブ：方向・攻撃の 15 個はすべて 46px。
  - 特殊技タブ：技ボタン 5 個がすべて 40px。
  - 必殺技タブ：系統ボタンのうち 3 個（波動拳・昇龍拳・竜巻旋風脚）が 40px、ほかの 6 個は 46px。強度の 4 個（弱・中・強・OD）は 34px。
  - SA タブ：9 個が 46px、1 個（CA）が 40px。
  - ほかに、ラッシュ版のトグル（24px）と「OD 強度組合せ」（26px）がある。

**モックを作った画面（推測で選んだ）**

- **推測：利用が多いのは、一覧（入口）・コンボ登録（入力）・比較（開発者報告 `compare-table-sticky-column-on-mobile` が既に挙げた画面）の 3 つと仮定した。**
- 一覧と比較は中の横スクロールが最も長く（1054px、1163px）、コンボ登録は最も縦に長い（3483px）。
- 詳細は中の横スクロールが無く、1 段組で読めるため選ばなかった。
- 実行前の計画では「一覧・詳細・比較」としていた。実測の結果、詳細は崩れが小さく、登録は縦に最も長いと分かったため、詳細を登録に替えた。

| 案 | 何をするか | 触る面（ファイル ＋ 部品） | 副作用（他の画面・i18n のキー・テスト） | モック | 製造の推し（任意・根拠つき） |
|---|---|---|---|---|---|
| 一覧 A | 〜639px でカードにする | `ComboTable.tsx` ／ `ComboTableRow.tsx`（マイコンボ・ゲーム更新と共有） | 3 画面に同時に及ぶ。i18n の増減はほぼ 0（見積り） | `mobile.html` 一覧 案 A | **推し**。表のまま列を絞る案 B は保存値（台帳 #1）が 1 つで、幅ごとに持てない |
| 一覧 B | 表のまま、列を 2 つに絞る | `useColumnVisibility.ts`（既定を幅で分ける） | 保存値 `combo-list-columns-v1` は 1 つ（台帳 #1）で、幅ごとに別の値を持てない | `mobile.html` 一覧 案 B | — |
| 比較 A | 行見出しの列を細くし、狭い幅だけ折り返しを許す | `CompareTable.tsx` の `labelCellClass` | コンボの列の幅が約 89px → 約 290px（見積り） | `mobile.html` 比較 案 A | **推し**。変更が 1 か所で済み、比較表の「横に並べて比べる」性質を保てる |
| 比較 B | スマホではコンボごとの縦のカードにする | `CompareTable.tsx`（幅で切り替え） | 横に並べて比べる性質が、スマホでは失われる | `mobile.html` 比較 案 B | — |
| 登録 A | 08 のタブ分け ＋ 選択肢を 2 列の格子に | 08 の面 ＋ `OptionButtonGroup.tsx`（幅で列数を変える口） | `columns` は数値 1 つで、幅で切り替えられない（部品側の変更が要る） | `mobile.html` 登録 案 A | — |

---

## §2 既存行 4 件との照合

| 行 | 重なる不満 | 照合の結果 | 根拠の事実 |
|---|---|---|---|
| `virtual-controller-move-labels-follow-preset`（§BJ） | 02 | **一部が重なる** | ・行の中身は開発者の心当たり「プリセットの名前で必殺技・特殊技・SA 等は出せるようにする」である。これは `02` の前半（技ボタンにプリセット）と同じ内容である<br>・`02` の後半（アイコンでコマンドを示す）はこの行に無い<br>・HEAD ではプリセットがどの技ボタンにも効いていない（§1.1） |
| `command-icon-annotation`（§K） | 02 | **一部が重なる** | ・行の中身は「コマンドのアイコン併記。プリセットとは別機能。技名の横へ併記。全画面ではなく一部へ」（`D-298`）である。これは `02` の後半（アイコン）と同じである<br>・この行は出し先を仮想コントローラに限っていない（「どこへ出すかは今後決める」）<br>・アイコンの素材は HEAD に 0 件（§0.3-5） |
| `compare-table-sticky-column-on-mobile`（§DX） | 10 | **一部が重なる**（`10` の一画面にあたる） | ・幅 390 で、固定された行見出し列が 267px あり、コンボの列に使えるのは約 89px だった（§1.8）<br>・行の記述「行見出し列が固定のため比較対象の列が見にくい」は HEAD でも成り立つ |
| `virtual-controller-narrow-width-unverified-on-device`（§DF） | 10 | **一部が重なる**（`10` の一画面の、実機の論点） | ・本サブの測定は Chromium のビューポートであり、**実機ではない**<br>・行が挙げた未確認の 3 点のうち、(a) タップ領域については、ビューポート上で 44px 未満の技ボタンが在った（特殊技 40px ×5 ／ 必殺技の系統 40px ×3 ／ 強度 34px ×4 ／ CA 40px。§1.8）。方向・攻撃のボタンは 46px<br>・(b) 慣性スクロール、(c) sticky 行の実機での見え方は `確認不能`<br>・**★割付欄は「リリース後・開発者が注視」である。扱いは開発者に問う（§4 問 10）** |

---

## §3 §DK の 25 件の当て込み

**モックとの関係の凡例**

- (a) 本サブのモックが、同じ画面の同じ部品を扱っている
- (b) 同じ画面だが、別の部品
- (c) 本サブのモックの外

**当て込みの規則**

- 全ページに掛かるモック（06 `layout-width.html`・09 `page-title.html`）は、外枠と画面名の部品についてだけ当て込む。その部品に掛かる行は (a) とする。
- それ以外の部品に掛かる行は、画面別のモック（`vc-buttons` ／ `combo-list` ／ `combo-editor` ／ `mobile` の 3 画面）が同じ画面を扱っていれば (b)、扱っていなければ (c) とする。
- `mobile.html` の全ページの表は測定であり、モックではないため数えない。

HEAD での現況は、`M32-02` の記録が HEAD でも成り立つかどうかである。根拠を書けない行は `確認不能` とする。**直すべきかどうかは書かない。**

| # | スラッグ | 画面（ルート） | モックとの関係 | HEAD での現況 |
|---|---|---|---|---|
| 1 | `combo-list-column-default-invisible-after-first-touch` | `/combos`（同じフックを `/mycombo` も使う） | (b)（`combo-list.html` は表とフィルタを扱う。表示列メニュー `ColumnVisibilityMenu` は扱っていない） | **成り立つ**。`useColumnVisibility` は保存値を既定より優先する。`ColumnVisibilityMenu` にはチェックと「リセット」しか無く、「既定のままか」を示す表示は無い |
| 2 | `combo-list-filter-retention-scope-unreadable` | `/combos` ／ `/mycombo` | (a)（フィルタ欄。`combo-list.html` 05） | **成り立つ**。`useComboListFilters`（`combo-list-filters-v1`）は URL にクエリが無いときだけ復元する。`MyComboPage` は `useSearchParams` だけで、sessionStorage へ保存しない。画面に説明文は無い（`ComboListPage`・`ComboListFilters`・`ja.json` を「保持」「戻った」で検索して 0 件） |
| 3 | `setup-condition-tristate-reads-as-exclusive` | `/combos` | (a)（フィルタ欄の成立条件 `<select>`） | **成り立つ**。単一の select に「全て／成立／不成立／未検証」が並ぶ。非排他の説明は JSX のコメントにしか無い |
| 4 | `combo-detail-three-destructive-actions-indistinguishable` | `/combos/:id` | (c) | **成り立つ**。`ComboDetailPage` の「削除」と、`SetupAccordionItem` の「紐付け解除」「ゴミ箱へ移動」が同じ画面にある。手がかりは文言・色・配置だけである |
| 5 | `combo-editor-key-change-save-has-no-visible-cue` | `/combos/:id/edit` | (b)（`combo-editor.html` は基本情報タブの並びと縦の長さを扱う。保存の流れは扱っていない） | **成り立たない**。`ComboEditor.tsx` は、キー項目が変わると `setShowPutConfirm(true)` で `PutConfirmDialog` を出す。文面は「この編集はコンボの再登録となります（古いコンボはゴミ箱へ移動）。続行しますか?」で、保存の前に知らせる。ただし入力中にキー項目を示す印は無い。**`M32-02` の記録の時点で既にあった**：`M32-02` 自身のコミット `8df45ab`（2026-09-12）の `PutConfirmDialog.tsx` に同じ文面がある（`git show 8df45ab:web/src/features/combo/components/PutConfirmDialog.tsx`）。**⇒ 記録は書いた時点で誤っていた。あとから直ったのではない**（レビュー 中-3 で是正） |
| 6 | `import-parent-resolution-mark-contradicts-result` | `/import/combo` | (c) | **成り立つ**。`ComboImportPage.tsx` のプレビューは `parentResolvable ? "○" : "×"`。`internal/service/comboio/import.go` の `ParentResolvable` は、重複でスキップされるかを見ない |
| 7 | `trash-mixes-two-origins-with-time-asymmetry` | `/trash` | (c) | **成り立つ**。ゴミ箱は `superseded_by_combo_id IS NULL` の行だけを出す（`internal/repository/combo/repository.go` の `OnlyDeleted` の分岐）。旧行を埋め戻すマイグレーションは無い。由来の表示は無い |
| 8 | `game-update-two-edit-entrances-behave-differently` | `/game-update/combos` → `/combos/:id/edit` ／ `/combos/:id` 経由 | (c) | **成り立つ**。`returnTo` を渡すのは `ComboTableRow` の［編集］だけで、`ComboDetailPage` の編集リンクは渡さない。見た目の差は無い |
| 9 | `punish-absent-move-has-two-different-causes` | `/punish/search` | (c) | **成り立つ**。`internal/service/punishfinder/service.go` は、damage=0 を `continue` で除外し、NULL を `ManualReviewNodes` へ回す。画面で区別が付かない |
| 10 | `punish-two-registration-paths-differ-in-auto-adopt` | `/punish/search` → `/combos/new` | (c) | **成り立つ**。`PunishTree.tsx` の 2 つのボタンは、どちらも自動採用の有無を示さない。差が出るのは保存後のトーストだけである |
| 11 | `punish-list-third-section-nesting-unreadable` | `/punish/list` | (c) | **成り立つ（一部緩和）**。入れ子は 3 段のままである。別枠には「採用を解除したい場合はこちらから操作できます」の一文がある（`PunishList.tsx`） |
| 12 | `mycombo-status-not-switchable-on-its-own-screen` | `/mycombo` | (c)（`/mycombo` の画面別モックは無い。状態の select は `combo-list.html` が扱う表部品 `ComboTableRow` の中にあるが、モックでは扱っていない） | **成り立たない**。`MyComboPage.tsx` の `handleStatusChange` → `ComboTable onStatusChange` → `ComboTableRow` の `MyComboStatusSelect` で、マイコンボ画面の各行から状態を切り替えられる。**`M32-02` のコミット `8df45ab` の時点で既に `onStatusChange` があった**（`git show 8df45ab:web/src/features/mycombo/components/MyComboPage.tsx`）。**⇒ 記録は書いた時点で誤っていた**（レビュー 中-3 で是正） |
| 13 | `setup-conditions-editable-only-from-parent-combo` | `/combos/:comboId/setups/new` ／ `/setups/:setupId` ／ `/combos/:id` | (c) | **成り立つ（根拠の一部が古い）**。`SetupEditorPage.tsx` は、成立条件を `mode === "create"` のときだけ出す。行の根拠「`/setups/:setupId` を実装しない」は HEAD では当たらない（ルートは `router.tsx` にある）。この旧い書き方は、`DES-005` §5.9（`05-screen-design.md` L650）が `CHANGE-140`（2026-08-30）で是正済みである：「旧記述は『実装しない』であり、画面そのものを作らないと読めた」 |
| 14 | `preset-vs-moves-grid-role-split-not-discoverable` | `/presets` ／ `/moves/edit` | (c) | **成り立つ（前提が変化）**。画面から `/moves/edit` へのリンクは 0 件。`M38-02`（`D-892`）がナビから外し、技データはマイグレーションで直す方針になっている |
| 15 | `punish-unknown-damage-fix-requires-moves-grid` | `/punish/search` | (c) | **成り立つ（前提が変化）**。確定反撃サーチから `/moves/edit` への導線は 0 件。`D-892` で技編集画面は是正の手段ではなくなっている |
| 16 | `password-recovery-notice-duplicated-in-two-screens` | `/settings` ＋ ログイン画面（ルートなし） | (c) | **成り立つ**。`PasswordForgotHelp` を `SettingsSectionUser.tsx` と `LoginScreen.tsx` の 2 か所で描いている（`DES-005` §5.16 が理由を明記した、意図した配置） |
| 17 | `game-update-badge-only-on-detail` | `/combos/:id`（一覧はバナーだけ） | (c) | **成り立つ**。`gameUpdate.detailUnconfirmed` を使うのは `ComboDetailMetadata.tsx` だけである |
| 18 | `import-screen-has-two-names` | `/import/combo` ／ `/import/combo/helper` | (a)（`page-title.html` の全ページ表と `h1` の案） | **成り立つ**（意図された非対称）。ナビ「取込」「他から引っ越し」に対し、`h1` は「取込(CSV)」「他から引っ越し(他のアプリ・メモ・表計算から)」 |
| 19 | `intake-japanese-export-katakana-asymmetry` | `/combos` ／ `/mycombo`（エクスポート）／ `/import/combo` | (c) | **成り立つ**。`ja.json` に「エクスポート」が 11 件あり、「書き出し」は 0 件。ナビと `h1` は「取込」 |
| 20 | `settings-screen-has-six-sections` | `/settings` | (c)（`/settings` の画面別モックは無い。外枠と見出しは 06・09 のモックが扱うが、節の構成は扱っていない） | **成り立つ**。`SettingsPage.tsx` に `SettingsSection*` が 6 つある |
| 21 | `combo-list-carries-too-many-roles` | `/combos` | (a)（`combo-list.html` がフィルタ・並び・縦表示トグルを扱う） | **成り立つ**。落とした 5 役割（表示列・セットプレイの展開・ソート・縦表示・行の操作）はすべて HEAD にある |
| 22 | `combo-editor-has-fourteen-display-items` | `/combos/new` ／ `/combos/:id/edit` | (a)（`combo-editor.html` 08 のタブ分け） | **成り立つ**。2 タブと 4 つの `CollapsibleFieldset` に分かれているが、項目の数は変わっていない |
| 23 | `punish-search-has-two-kinds-of-reject` | `/punish/search` | (c) | **成り立つ**。`PunishTree.tsx` の同じ行に、「一時非表示」（保存しない）と、保存される「不採用」トグルの両方がある |
| 24 | `user-select-not-persisted-reads-as-bug` | ルートなし（`CurrentUserProvider` が `UserSelectScreen` を描く） | (c) | **成り立つ**。選んだ人は `useState` にだけ持つ。画面の文言は `user.select.description` だけで、再読み込みで戻ることは画面に出ない |
| 25 | `tag-category-color-one-way-only` | `/tags/manage` | (c) | **成り立つ**。`useTagFormDialog.ts` は、空欄を `undefined` にして送信から外す。バックエンドは nil を「変更なし」として扱う。画面に「戻せない」の表示は無い |

**集計**

- 成り立つ 23（うち注記つき 4＝#11 / #13 / #14 / #15）／ 成り立たない 2（#5 / #12）／ `確認不能` 0
- モックとの関係：(a) 5 件（#2 / #3 / #18 / #21 / #22）／ (b) 2 件（#1 / #5）／ (c) 18 件
- `M44-overview` §2.1 (c) が除いた 3 件（`settings-backup-restore-buttons-disabled-in-release` ／ `des005-section-name-uses-retired-word-import` ／ `retired-words-guard-does-not-scan-docs`）は含めていない。

**調べ方**

- 各行を HEAD のコードで突き合わせた。
- 「成り立たない」の 2 件（#5 / #12）は、製造がコードを直接読んで確かめ直した（`PutConfirmDialog.tsx` の文面 ／ `MyComboPage.tsx` の `onStatusChange={handleStatusChange}`）。

---

## §4 開発者が決める問い

**各問いに「何を決めるか ／ 決めないと何が止まるか ／ 製造の推し」を添えた。推しは「推し」であり、決めるのは開発者である。**

1. **`02` 技ボタンに何を足すか**（案 A＝プリセットの表記を小さく添える ／ B＝アイコン列を添える ／ C＝ラベルをプリセットに置き換える）
   - 決めないと：仮想コントローラの実装サブを起票できない。
   - 推し：**A**。素材が要らず、別名の在る技だけに出せば「示せるものだけ」に合う（§1.1）。
2. **`02` で B（アイコン）を選ぶ場合、矢印を戻してよいか。素材の出所を lucide（ISC・依存に在る）と自作 SVG（AGPL）のどちらにするか**
   - 決めないと：`M15-03` 指摘6 の判断の反転に当たるため、実装サブが止まる。
   - 推し：A を選ぶなら不要。B を選ぶなら lucide（新規の依存・新規の素材が 0 になる）。
3. **`04` 見出しの折り返しを、見出しの `nowrap`（A）と列幅の配分（B）のどちらで直すか**（組み合わせも可）
   - 決めないと：一覧の実装サブの面が決まらない。
   - 推し：**A**（既定の列で 5→0、表の幅は不変＝実測）。
4. **`04` 「備（改行）考」は本データで再現しなかった。再現した画面の状態（表示列・データ・幅）を教えてほしい**
   - 決めないと：その箇所を直したかどうかを確かめられない。
   - 推し：なし（事実の確認である）。
5. **`05` 一覧フィルタの並びを、2 段に分ける（A）か、格子にする（B）か。マイコンボの並びも揃えるか**
   - 決めないと：`ComboListFilters.tsx` の形が決まらない。
   - 推し：**A**。
6. **`05` 登録画面の始動位置を、`columns={4}`（A）にするか、7 帯の 1 列（B）にするか。ヒット種別（編集で「(未指定)」だけが 3 行目）も対象に含めるか**
   - 決めないと：`ComboEditorBasicFields.tsx` の変更の範囲が決まらない。
   - 推し：**A**。ヒット種別も含める。
7. **`06` 左右の余白を、表のページだけ画面いっぱい（A）／ 共通部品で上限 1 つ（B）／ 3 段階に揃えるだけ（C）のどれにするか**
   - 決めないと：全ページの外枠に触るかどうかが決まらない。`09` の形にも影響する（B と `09` 案 C は同じ部品で作れる）。
   - 推し：**A**。
8. **`07` 既定を縦表示に替えるとき、「要約表示」をどの形にするか（A＝始動 … 締め＋手数 ／ B＝いまの横 1 行 ／ C＝始動と締めの 2 行）。既定の変更を、一度切り替えた利用者にも効かせるか（保存キーの版上げ＝台帳 #11 の addendum）**
   - 決めないと：`recipe-full-view-v1` を版上げするかどうかが決まらない。5 面共有の値の意味にも関わる。
   - 推し：**B**、版上げはしない。
   - あわせて知ってほしい事実：縦表示にすると `04` の見出しの折れは消える（実測 5→0）が、**画面に長いメモの行が 1 行でもあると消えない**（見本データで 5→5）。メモ行の幅の扱い（`04` 案 B、またはメモ行をルート列の幅に従わせる形）と組むかを、あわせて決めてほしい。
9. **`08` タブをどう分けるか**（A＝開発者の例 ／ B＝状態・起き攻めとその他 ／ C＝タブを増やさず 2 段組）
   - 決めないと：`editorTabs.ts` の定義とエラー件数の振り分けが決まらない。
   - 推し：**B**（見積りで基本情報タブが 2.15 画面から約 1.15 画面になる）。
10. **`10` `virtual-controller-narrow-width-unverified-on-device`（割付＝リリース後・開発者が注視）を、`M44` の実装サブの射程に入れるか**
    - 決めないと：スマホの実装サブに仮想コントローラを含めるかが決まらない。
    - 推し：なし。開発者の「注視する」の判断を尊重して、据え置きの選択肢を残す。
11. **`10` スマホで直す画面を、モックの 3 画面（一覧・比較・登録）でよいか。それぞれの案（一覧 A/B ／ 比較 A/B ／ 登録 A）**
    - 決めないと：スマホの実装サブの本数が決まらない。
    - 推し：一覧 **A**、比較 **A**。
12. **`09` 画面名の扱い**（A＝全ページに付ける ／ B＝全ページで外す ／ C＝ヘッダの帯の中へ）。共通ヘッダの無い 7 ルート（コンボ・セットプレイの登録・編集ほか）にもヘッダを出すか
    - 決めないと：`Header.tsx` の口と全ページの見出しが決まらない。
    - 推し：**C**。

---

## §5 実装サブの見込み

開発者の選び方ごとに、実装サブの本数と触る面を並べる。**見積りである。**

| 候補サブ | 扱う不満 | 触る面 | 並列性 |
|---|---|---|---|
| S1 一覧の表 | 04 ／ 07（＋ 10 一覧） | `ComboTable.tsx` ／ `ComboTableRow.tsx` ／ `RecipeViewToggle.tsx` ／ `useRecipeFullView.ts` ／ `RecipeText.tsx` ／ `ComboListPage.tsx` | S2 と `ComboListPage.tsx` を共有する。**同じサブにまとめるか、S2 の後に回す** |
| S2 一覧のフィルタ | 05（一覧） | `ComboListFilters.tsx` ／ `ComboSortControls.tsx` ／ `MyComboPage.tsx` | S1 と上記 1 ファイルを共有 |
| S3 登録・編集 | 05（登録）／ 08（＋ 10 登録） | `editorTabs.ts` ／ `ComboEditor.tsx` ／ `ComboEditorBasicFields.tsx` ／ `OptionButtonGroup.tsx` | S1・S2 と**互いに素**（並列可） |
| S4 仮想コントローラ | 02 | `VirtualController/` 配下（`DirectSpecPanel.tsx` ／ `SpecialMovePanel.tsx`）／ `internal/repository/move/queries.go`（表記を API に載せる場合）／ `features/moves/types.ts` | S1〜S3 と**互いに素**（並列可）。バックエンドに触る場合は Go のテストが要る |
| S5 外枠と画面名 | 06 ／ 09 | 21 ページ部品の外枠 ／ `Header.tsx` ／ 共通部品の新設（06 案 B・09 案 C を選んだ場合） | **全ページに触るため、S1〜S4 の外枠の行と競合する。最後に回すか、先に済ませて他を後にする** |
| S6 比較のスマホ | 10（比較） | `CompareTable.tsx` | S1 と `RecipeText` の利用で接するが、ファイルは互いに素 |

- **本数の見込み**
  - 推しどおりに選んだ場合：4〜5 本（S1＋S2 を 1 本にまとめる ／ S3 ／ S4 ／ S5 ／ S6 は S1 に含めてもよい）
  - 06・09 を今回見送る場合：3 本
- **`DES-005` を as-built へ揃える CHANGE は、要る見込みである。**
  - §5.4（一覧：縦表示の既定・フィルタの並び）
  - §5.7（登録・編集のタブ構成）
  - §4.3 共通要素（06 案 A/B・09 を選んだ場合）
  - §6（仮想コントローラのラベル。02）
  - ほかに、`07` で保存キーを版上げする場合は、`web/CLAUDE.md` §1 台帳 #11 の addendum が要る。

---

## §6 想定外の発見・矛盾の事実指摘

1. **§DK の 2 行が HEAD で成り立たない**（§3 #5 `combo-editor-key-change-save-has-no-visible-cue` ／ #12 `mycombo-status-not-switchable-on-its-own-screen`）。
   - #5：保存前の確認ダイアログ `PutConfirmDialog` がある。
   - #12：マイコンボ画面の各行に状態の select がある。
   - どちらも `M32-02` のコミット `8df45ab`（2026-09-12）の時点で既にあった。**記録は書いた時点で誤っていた**（あとから直ったのではない）。
   - followup の状態欄（未着手）と食い違っている。
2. **§DK #13 の根拠の一部が古い**。「`/setups/:setupId` を実装しない」とあるが、このルートは `router.tsx` に在る。`DES-005` §5.9（L650）は `CHANGE-140` でこの書き方を是正済みであり、§DK の行が旧い書き方を引き継いでいる。
7. **followup §G-3（仮想コントローラのアイコン化）が `02` と直接重なる**。照合の必須 4 行の外だが、案 B は §G-3 の論点（矢印を戻すのは `M15-03` 指摘6 の反転）を引き継ぐ（§7 に原稿。レビュー 低-3）。
3. **§DK #14 / #15 の前提が変わっている**。`M38-02`（`D-892`）で `/moves/edit` がナビから外され、技データはマイグレーションで直す方針になった。
4. **開発者の認識（`07` で `04` も解ける）は、条件つきで成り立つ**（§1.5）。メモの 1 行目が長い行が画面にあると、`MemoFirstLine` の `max-w-xs` が縦表示でもルート列の幅を保つため、成り立たない。
5. **開発者の例「ソートと順序だけ改行」は、本データでは 3 項目の改行だった**（「セットプレイの画面端」も 2 行目。§1.3）。タグが 0 件のデータで測ったため、タグのフィルタは出ていない。開発者の環境との違いは、この差で説明できる可能性がある（**推測**）。
6. **比較の追加ダイアログ等も共有する `recipe-full-view-v1` の値は 5 面で共有されている**（台帳 #11）。`07` で一覧の既定だけを替えるつもりでも、一度切り替えた後の値は詳細・比較に及ぶ。

---

## §7 設計卓への原稿（followup の状態更新・新しい起票の依頼）

**`followup-backlog.md` は 1 文字も編集していない（`D-838`）**。以下は原稿である。

| 対象行 | 原稿 |
|---|---|
| §EE の 8 行（`screen-req-02`・`04`〜`10`） | 状態欄へ「**`M44-01` でモック済み**（`docs/progress/M44-01-report.md` §1 ／ `M44-01-mock/`）。開発者の選択待ち」と追記する |
| `virtual-controller-move-labels-follow-preset` ／ `command-icon-annotation` | 「**`M44-01` で照合＝`02` と一部が重なる**（前者は前半＝プリセット、後者は後半＝アイコン）。報告 §2」 |
| `compare-table-sticky-column-on-mobile` | 「**`M44-01` で照合＝`10` の一画面**。幅 390 で行見出し列 267px、コンボの列に使えるのは約 89px（実測）。報告 §1.8 / §2」 |
| `virtual-controller-narrow-width-unverified-on-device` | 「**`M44-01` で照合＝`10` と一部が重なる**（Chromium のビューポート測定のみ。実機は `確認不能`）。扱いは報告 §4 問 10 で開発者に問う」 |
| §DK #5 `combo-editor-key-change-save-has-no-visible-cue` | 「**HEAD（`d440b44`）では成り立たない**：保存前に `PutConfirmDialog` が『この編集はコンボの再登録となります（古いコンボはゴミ箱へ移動）』を出す。入力中の印は無い。**`M32-02` のコミット `8df45ab` の時点で既にあった＝記録は書いた時点で誤っていた**。報告 §3 #5」 |
| §DK #12 `mycombo-status-not-switchable-on-its-own-screen` | 「**HEAD では成り立たない**：`MyComboPage` の各行に `MyComboStatusSelect` がある。**`M32-02` のコミット `8df45ab` の時点で既にあった＝記録は書いた時点で誤っていた**。報告 §3 #12」 |
| §DK #13 / #14 / #15 | 注記の追記：#13＝`/setups/:setupId` は HEAD に在る ／ #14・#15＝`D-892` で `/moves/edit` の位置づけが変わった。報告 §3 |
| §DK #13 （追記） | 「行の根拠『`/setups/:setupId` を実装しない』は、`DES-005` §5.9（L650）が `CHANGE-140` で是正済みの旧い書き方である」 |
| §G-3（仮想コントローラのアイコン化） | 「**`02` と直接重なる**（アイコンで示す案 B は、§G-3 の論点『矢印は `M15-03` 指摘6 で外した＝戻すのは過去判断の反転』を引き継ぐ）。`M44-01` 報告 §1.1 ・`vc-buttons.html` 案 B。照合の必須 4 行の外であり、割付で落ちないよう登録を依頼する」（レビュー 低-3） |
| §DK の残り 20 行 | 「`M44-01` で画面へ当て込み済み（報告 §3）。HEAD でも成り立つ」 |

**停止時記録（§J の原稿）は無い**。再レビューの上限・タイムボックスに達して停止した項目は無い。

---

## §8 教訓（`retrospective-log` 行き。設計卓は読まなくてよい）

1. **見本データの性質が結論を決めていた**。見本の 6 行すべてにメモを入れたため、「縦表示にしても見出しの折れは減らない」と条件なしで書いてしまった（レビュー 高-1）。列の幅を決めていたのはメモの 1 行目（`MemoFirstLine`）の `max-w-xs` であり、メモの無い状態で測れば結果は逆だった。**幅を決めている要素を突き止めたら、その要素が無い条件でも測る。**
2. **CSS をブラウザ上で差し込んで測ると、案の効果を本番コードに触らずに数字で出せる**（`page.addStyleTag`）。決定材料サブでは「見積り」を減らす手段になる。
3. **使い捨ての DB を「リポジトリの外」に置くには、起動ディレクトリをそこへ移せばよい。**`ValidateDataPath` は起動ディレクトリの配下を許すため、`/tmp` の直指定は拒まれても、`cd` した先の相対パスは通る。
4. **API の未知のキーは黙って無視される**（`driveGaugeStart` を送っても 201 が返る）。見本データを作るときは、応答の本文で値が入ったかを確かめる。

---

## §A 付録：実測のスクリプトと出力（逐語）

### §A.1 見本データの投入

スクリプト（`$S/seed.mjs`）

```js
const B="http://localhost:47360";
const mk=(ids)=>ids.map((id,i)=>({stepOrder:i+1,moveId:id}));
const combos=[
 {steps:[1043,1048,1082,1105],damage:4230,position:"mid_screen",memo:"中足ラッシュからの基本コンボ。SA3で締める",frameAdvantage:null},
 {steps:[1046,1046,1080],damage:1450,position:"corner_opponent",memo:"小技確認"},
 {steps:[1044,1067,1076],damage:2980,position:"corner_self",memo:"強P始動。端付近で運び重視。長めのメモを書いてみて表示の折り返しを確認する"},
 {steps:[1057,1044,1062,1081,1097],damage:3890,position:"mid_opponent",memo:"ジャンプ強K始動のSA1"},
 {steps:[1049,1070],damage:1100,position:"mid_screen",memo:"中足波動"},
 {steps:[1050,1082,1106],damage:5210,position:"corner_opponent",memo:"CA 締め"},
];
for (const c of combos){
 const body={characterId:1,starterMoveId:c.steps[0],driveGaugeStart:6,saGaugeStart:3,isDraft:false,position:c.position,damage:c.damage,memo:c.memo,knockdownAdvantage:c.kd??30,steps:mk(c.steps)};
 const r=await fetch(B+"/api/combos",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
 console.log(r.status,(await r.text()).slice(0,200));
}
const B2="http://localhost:47360";
let r=await fetch(B2+"/api/combos/1/setups",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({characterId:1,name:"中足波動からの詐欺飛び",steps:[{moveId:1049},{moveId:1070}]})});console.log("setup",r.status);
r=await fetch(B2+"/api/combos",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({characterId:1,isDraft:true,memo:"ゴミ箱用",steps:[{stepOrder:1,moveId:1040}]})});const t=await r.json();console.log("trash",t.id);
r=await fetch(B2+"/api/combos/"+t.id,{method:"DELETE"});console.log("del",r.status);
```

### §A.2 全ページの実測（§1.4 ／ §1.7 ／ §1.8）

スクリプト（`S=$S node $S/measure.mjs > $S/pages.json`）（`$S/measure.mjs`）

```js
import { chromium } from "/home/user/combomgr/web/node_modules/@playwright/test/index.mjs";
const BASE="http://localhost:5181";
const S=process.env.S;
const routes=[
 ["/","HomePage"],["/combos?character_id=1","ComboListPage"],["/combos/new","ComboEditorPage(new)"],["/combos/1/edit","ComboEditorPage(edit)"],
 ["/combos/1/setups/new","SetupEditorPage(new)"],["/combos/1","ComboDetailPage"],["/setups/1","SetupEditorPage(edit)"],["/trash","TrashPage"],
 ["/trash/combos/7","TrashComboDetailPage"],["/tags/manage","TagManagementPage"],["/mycombo","MyComboPage"],["/compare?ids=1,2,3","ComparePage"],
 ["/health","HealthCheckPage"],["/wizard","WizardPage"],["/settings","SettingsPage"],["/moves/edit","MovesEditGridPage"],
 ["/import/combo","ComboImportPage"],["/import/combo/helper","IntakeHelperPage"],["/punish/search","PunishSearchPage"],["/punish/list","PunishListPage"],
 ["/presets","PresetListPage"],["/presets/3/edit","PresetEditPage"],["/game-update/combos","GameUpdateCombosPage"],
];
const widths=(process.env.W||"1920,1280,390").split(",").map(Number);
const browser=await chromium.launch({executablePath:"/opt/pw-browsers/chromium"});
const out=[];
for (const w of widths){
 const ctx=await browser.newContext({viewport:{width:w,height:w===390?844:1080},locale:"ja-JP"});
 const page=await ctx.newPage();
 for (const [path,name] of routes){
  await page.goto(BASE+path,{waitUntil:"networkidle"}).catch(()=>{});
  await page.waitForTimeout(400);
  const r=await page.evaluate(()=>{
   const de=document.documentElement;
   // widest max-w-* container that is not header's
   const cands=[...document.querySelectorAll('[class*="max-w-"]')].filter(e=>!e.closest("header")&&e.getBoundingClientRect().width>200);
   let top=null; for(const e of cands){ if(!top|| e.getBoundingClientRect().width>top.getBoundingClientRect().width) top=e; }
   let cw=null, cls=null, left=null, padL=null;
   if(top){const b=top.getBoundingClientRect(); cw=Math.round(b.width); left=Math.round(b.left); cls=(top.className.match(/max-w-\S+/)||[""])[0]; padL=getComputedStyle(top).paddingLeft;}
   const h1=[...document.querySelectorAll("h1")].map(h=>h.textContent.trim()).join(" / ");
   const hasHeader=!!document.querySelector("header");
   const vw=de.clientWidth;
   const scrollers=[...document.querySelectorAll("*")].filter(e=>{const cs=getComputedStyle(e);return (cs.overflowX==="auto"||cs.overflowX==="scroll")&&e.scrollWidth>e.clientWidth+1&&e.getBoundingClientRect().width>0;}).map(e=>e.tagName.toLowerCase()+"."+(typeof e.className==="string"?e.className.split(" ").slice(0,3).join("."):"")+"("+e.scrollWidth+">"+e.clientWidth+")");
   const inScroller=(e)=>{let p=e.parentElement;while(p){const cs=getComputedStyle(p);if(cs.overflowX==="auto"||cs.overflowX==="scroll")return true;p=p.parentElement;}return false;};
   const clipped=[...document.querySelectorAll("button,a,input,select,textarea,[role=tab],[role=radio]")].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&(b.right>vw+1||b.left<-1)&&!inScroller(e);}).map(e=>(e.getAttribute("aria-label")||e.textContent||e.tagName).trim().slice(0,20));
   return {scrollers,clipped,url:location.pathname+location.search, sw:de.scrollWidth, cw_doc:de.clientWidth, overflow:de.scrollWidth>de.clientWidth, contentWidth:cw, contentLeft:left, maxw:cls, padL, h1, hasHeader, sh:de.scrollHeight};
  });
  out.push({w,name,path,...r});
  if (w===390 || process.env.SHOTALL || ["ComboListPage","ComboDetailPage","ComparePage","ComboEditorPage(new)","SettingsPage"].includes(name)) await page.screenshot({path:`${S}/png/w${w}-${name.replace(/[()]/g,"_")}.png`,fullPage:w!==390});
 }
 await ctx.close();
}
await browser.close();
console.log(JSON.stringify(out));
```

§1.4 と §1.8 の表は、`pages.json` を整形して載せた。§1.7 の `h1` の有無も同じ出力の `h1` と `hasHeader` による。

### §A.3 コマンドの分類（§1.1）

スクリプト（`python3 $S/cmdcount.py $S/shots2.db`。DB は読み取り専用 `mode=ro` で開く）（`$S/cmdcount.py`）

```python
import sqlite3,re,sys
c=sqlite3.connect(f"file:{sys.argv[1]}?mode=ro",uri=True)
simple=re.compile(r'^([1-9]+|[1-9]/[1-9])?((LP|MP|HP|LK|MK|HK|P|K)(\+(LP|MP|HP|LK|MK|HK|P|K))*)$')
rows=c.execute("select m.id,m.category,(select group_concat(token_key,'|') from move_commands mc where mc.move_id=m.id) from moves m").fetchall()
agg={}
for mid,cat,k in rows:
  a=agg.setdefault(cat,[0,0,0,0])
  a[0]+=1
  if k is None: a[3]+=1
  elif all(simple.match(x) for x in k.split('|')): a[1]+=1
  else: a[2]+=1
print("category | total | simple(方向+ボタン) | extended(溜め/hold/360/連打/派生) | no command")
for cat,(t,s,e,n) in sorted(agg.items(),key=lambda x:-x[1][0]): print(cat,t,s,e,n,sep=" | ")
tot=[sum(v[i] for v in agg.values()) for i in range(4)]; print("TOTAL",*tot,sep=" | ")
```

出力（`$S/cmdcount.txt`）

```text
category | total | simple(方向+ボタン) | extended(溜め/hold/360/連打/派生) | no command
special | 1024 | 538 | 97 | 389
normal | 579 | 564 | 10 | 5
rush_variant | 514 | 0 | 0 | 514
system | 341 | 31 | 0 | 310
unique | 193 | 126 | 5 | 62
super_art | 138 | 100 | 15 | 23
target_combo | 126 | 0 | 8 | 118
throw | 79 | 77 | 0 | 2
critical_art | 32 | 29 | 3 | 0
drive_impact | 31 | 31 | 0 | 0
TOTAL | 3057 | 1496 | 138 | 1423
```

単純な形から外れる token_key の列挙（`python3 $S/keys.py $S/shots2.db`）（`$S/keys.py`）

```python
import sqlite3,re,sys
c=sqlite3.connect(f"file:{sys.argv[1]}?mode=ro",uri=True)
keys=[r[0] for r in c.execute("select distinct token_key from move_commands")]
simple=re.compile(r'^([1-9]+|[1-9]/[1-9])?((LP|MP|HP|LK|MK|HK|P|K)(\+(LP|MP|HP|LK|MK|HK|P|K))*)$')
bad=[k for k in keys if not simple.match(k)]
print(len(keys),len(bad)); print(bad)
```

出力（`$S/keys.txt`）

```text
179 59
['214214P(hold)', '214MP|214HP', '236236K(hold)', '236HP(hold)', '214K(hold)', '214K+K(hold)', '28', '214214K(hold)', '236LP(hold)', '236MP(hold)', '[2]8HK', '[2]8K+K', '[2]8LK', '[2]8MK', '[4]646HP', '[4]646K', '[4]646LP/MP', '[4]6HP', '[4]6LP', '[4]6MP', '[4]6P+P', '360HP', '360LP', '360MP', '360P+P', '236P+P(hold)', '22MK>MK', '22MK>MK>MK', '360360P', '360K', '360K+K', 'HK(hold)', 'HP(hold)', 'MP>MP', 'MP>MP>MP', '236HK(hold)', '236K+K(hold)', '236LK(hold)', '236MK(hold)', '214HP(hold)', '214LP(hold)', '214MP(hold)', '214P(hold)', '236236P(hold)', '2HK(hold)', '2HP(hold)', '3HP(hold)', '4HP(hold)', '6HK(hold)', 'HP>HP', 'LP>LP', 'LP>LP>6>LK>HP', '214P+P(hold)', 'LP>MP', 'MP>3HK', '214214K>2', '214214K>4', '214214K>6', '623HP(hold)']
```

### §A.4 CSS を差し込んだ測定（§1.2 ／ §1.5）

スクリプト（`S=$S node $S/sim.mjs`）（`$S/sim.mjs`）

```js
import { chromium } from "/home/user/combomgr/web/node_modules/@playwright/test/index.mjs";
const BASE="http://localhost:5181"; const S=process.env.S;
const ALL={hitType:true,position:true,opponentStance:true,damage:true,recipe:true,tags:true,draftStatus:true,memo:true,setupCount:true};
const sims={
 none:"",
 nowrapHead:"table thead th{white-space:nowrap}",
 nowrapHeadCells:"table thead th, table tbody td{white-space:nowrap}",
 narrowRecipe:"table tbody td .max-w-xs{max-width:12rem}",
 fullWidth:".max-w-7xl{max-width:none}",
};
const browser=await chromium.launch({executablePath:"/opt/pw-browsers/chromium"});
const res=[];
for (const w of [1920,1280]) for (const cols of ["default","all"]) for (const full of [false,true]) for (const [sn,css] of Object.entries(sims)) {
 const ctx=await browser.newContext({viewport:{width:w,height:1080},locale:"ja-JP"});
 await ctx.addInitScript(([cols,full,ALL])=>{ try{ localStorage.clear(); if(cols==="all") localStorage.setItem("combo-list-columns-v1",JSON.stringify(ALL)); localStorage.setItem("recipe-full-view-v1",JSON.stringify(full)); }catch{} },[cols,full,ALL]);
 const page=await ctx.newPage();
 await page.goto(BASE+"/combos?character_id=1",{waitUntil:"networkidle"}); await page.waitForTimeout(400);
 if(css) await page.addStyleTag({content:css}); await page.waitForTimeout(150);
 const r=await page.evaluate(()=>{
  const lines=(el)=>{const rg=document.createRange();rg.selectNodeContents(el);return new Set([...rg.getClientRects()].filter(x=>x.width>0).map(x=>Math.round(x.top))).size;};
  const ths=[...document.querySelectorAll("table thead th")].filter(th=>th.textContent.trim()).map(th=>th.textContent.trim()+":"+lines(th));
  const wrapped=ths.filter(x=>!x.endsWith(":1"));
  const sc=document.querySelector("table").parentElement; 
  return {wrapped, tableW:Math.round(document.querySelector("table").getBoundingClientRect().width), hscroll: sc.scrollWidth>sc.clientWidth};
 });
 res.push({w,cols,full,sn,...r});
 await ctx.close();
}
await browser.close();
for(const r of res) console.log(`w${r.w} ${r.cols} ${r.full?"full":"compact"} ${r.sn}: table=${r.tableW} hscroll=${r.hscroll} wrappedHeaders=${r.wrapped.length} [${r.wrapped.join(" ")}]`);
```

出力（`$S/sim.txt`）

```text
w1920 default compact none: table=1246 hscroll=false wrappedHeaders=5 [ダメージ:2 ヒット種別:2 相手の状態:2 タグ:2 登録状態:2]
w1920 default compact nowrapHead: table=1246 hscroll=false wrappedHeaders=0 []
w1920 default compact nowrapHeadCells: table=1315 hscroll=true wrappedHeaders=0 []
w1920 default compact narrowRecipe: table=1246 hscroll=false wrappedHeaders=0 []
w1920 default compact fullWidth: table=1886 hscroll=false wrappedHeaders=0 []
w1920 default full none: table=1246 hscroll=false wrappedHeaders=5 [ダメージ:2 ヒット種別:2 相手の状態:2 タグ:2 登録状態:2]
w1920 default full nowrapHead: table=1246 hscroll=false wrappedHeaders=0 []
w1920 default full nowrapHeadCells: table=1315 hscroll=true wrappedHeaders=0 []
w1920 default full narrowRecipe: table=1246 hscroll=false wrappedHeaders=0 []
w1920 default full fullWidth: table=1886 hscroll=false wrappedHeaders=0 []
w1920 all compact none: table=1419 hscroll=true wrappedHeaders=7 [ダメージ:2 ヒット種別:5 始動位置:4 相手の状態:5 タグ:2 登録状態:4 セットプレイ数:7]
w1920 all compact nowrapHead: table=1684 hscroll=true wrappedHeaders=0 []
w1920 all compact nowrapHeadCells: table=1754 hscroll=true wrappedHeaders=0 []
w1920 all compact narrowRecipe: table=1291 hscroll=true wrappedHeaders=7 [ダメージ:2 ヒット種別:5 始動位置:4 相手の状態:5 タグ:2 登録状態:4 セットプレイ数:7]
w1920 all compact fullWidth: table=1886 hscroll=false wrappedHeaders=0 []
w1920 all full none: table=1419 hscroll=true wrappedHeaders=7 [ダメージ:2 ヒット種別:5 始動位置:4 相手の状態:5 タグ:2 登録状態:4 セットプレイ数:7]
w1920 all full nowrapHead: table=1684 hscroll=true wrappedHeaders=0 []
w1920 all full nowrapHeadCells: table=1754 hscroll=true wrappedHeaders=0 []
w1920 all full narrowRecipe: table=1291 hscroll=true wrappedHeaders=7 [ダメージ:2 ヒット種別:5 始動位置:4 相手の状態:5 タグ:2 登録状態:4 セットプレイ数:7]
w1920 all full fullWidth: table=1886 hscroll=false wrappedHeaders=0 []
w1280 default compact none: table=1246 hscroll=false wrappedHeaders=5 [ダメージ:2 ヒット種別:2 相手の状態:2 タグ:2 登録状態:2]
w1280 default compact nowrapHead: table=1246 hscroll=false wrappedHeaders=0 []
w1280 default compact nowrapHeadCells: table=1315 hscroll=true wrappedHeaders=0 []
w1280 default compact narrowRecipe: table=1246 hscroll=false wrappedHeaders=0 []
w1280 default compact fullWidth: table=1246 hscroll=false wrappedHeaders=5 [ダメージ:2 ヒット種別:2 相手の状態:2 タグ:2 登録状態:2]
w1280 default full none: table=1246 hscroll=false wrappedHeaders=5 [ダメージ:2 ヒット種別:2 相手の状態:2 タグ:2 登録状態:2]
w1280 default full nowrapHead: table=1246 hscroll=false wrappedHeaders=0 []
w1280 default full nowrapHeadCells: table=1315 hscroll=true wrappedHeaders=0 []
w1280 default full narrowRecipe: table=1246 hscroll=false wrappedHeaders=0 []
w1280 default full fullWidth: table=1246 hscroll=false wrappedHeaders=5 [ダメージ:2 ヒット種別:2 相手の状態:2 タグ:2 登録状態:2]
w1280 all compact none: table=1419 hscroll=true wrappedHeaders=7 [ダメージ:2 ヒット種別:5 始動位置:4 相手の状態:5 タグ:2 登録状態:4 セットプレイ数:7]
w1280 all compact nowrapHead: table=1684 hscroll=true wrappedHeaders=0 []
w1280 all compact nowrapHeadCells: table=1754 hscroll=true wrappedHeaders=0 []
w1280 all compact narrowRecipe: table=1291 hscroll=true wrappedHeaders=7 [ダメージ:2 ヒット種別:5 始動位置:4 相手の状態:5 タグ:2 登録状態:4 セットプレイ数:7]
w1280 all compact fullWidth: table=1419 hscroll=true wrappedHeaders=7 [ダメージ:2 ヒット種別:5 始動位置:4 相手の状態:5 タグ:2 登録状態:4 セットプレイ数:7]
w1280 all full none: table=1419 hscroll=true wrappedHeaders=7 [ダメージ:2 ヒット種別:5 始動位置:4 相手の状態:5 タグ:2 登録状態:4 セットプレイ数:7]
w1280 all full nowrapHead: table=1684 hscroll=true wrappedHeaders=0 []
w1280 all full nowrapHeadCells: table=1754 hscroll=true wrappedHeaders=0 []
w1280 all full narrowRecipe: table=1291 hscroll=true wrappedHeaders=7 [ダメージ:2 ヒット種別:5 始動位置:4 相手の状態:5 タグ:2 登録状態:4 セットプレイ数:7]
w1280 all full fullWidth: table=1419 hscroll=true wrappedHeaders=7 [ダメージ:2 ヒット種別:5 始動位置:4 相手の状態:5 タグ:2 登録状態:4 セットプレイ数:7]
```

### §A.5 一覧の見出しとフィルタ（§1.2 ／ §1.3）

スクリプト（`S=$S node $S/list.mjs > $S/list.json`）（`$S/list.mjs`）

```js
import { chromium } from "/home/user/combomgr/web/node_modules/@playwright/test/index.mjs";
const BASE="http://localhost:5181"; const S=process.env.S;
const ALL={hitType:true,position:true,opponentStance:true,damage:true,recipe:true,tags:true,draftStatus:true,memo:true,setupCount:true};
const browser=await chromium.launch({executablePath:"/opt/pw-browsers/chromium"});
const res=[];
for (const w of [1920,1280,1024,390]) for (const cols of ["default","all"]) for (const full of [false,true]) {
 const ctx=await browser.newContext({viewport:{width:w,height:w===390?844:1080},locale:"ja-JP"});
 await ctx.addInitScript(([cols,full,ALL])=>{ try{ localStorage.clear(); if(cols==="all") localStorage.setItem("combo-list-columns-v1",JSON.stringify(ALL)); localStorage.setItem("recipe-full-view-v1",JSON.stringify(full)); }catch{} },[cols,full,ALL]);
 const page=await ctx.newPage();
 await page.goto(BASE+"/combos?character_id=1",{waitUntil:"networkidle"}); await page.waitForTimeout(500);
 const r=await page.evaluate(()=>{
  const lines=(el)=>{const rg=document.createRange();rg.selectNodeContents(el);const tops=new Set([...rg.getClientRects()].filter(x=>x.width>0).map(x=>Math.round(x.top)));return tops.size;};
  const ths=[...document.querySelectorAll("table thead th")].map(th=>({t:th.textContent.trim(),lines:lines(th),w:Math.round(th.getBoundingClientRect().width)}));
  const panel=document.querySelector('[data-testid="combo-list-filter-panel"]');
  const fields=panel?[...panel.querySelectorAll("label")].map(l=>{const b=l.getBoundingClientRect();return {t:l.textContent.trim(),top:Math.round(b.top+scrollY),left:Math.round(b.left)};}):[];
  const panelW=panel?Math.round(panel.getBoundingClientRect().width):null;
  const rowH=[...document.querySelectorAll("table tbody tr")].slice(0,3).map(tr=>Math.round(tr.getBoundingClientRect().height));
  const tableW=document.querySelector("table")?Math.round(document.querySelector("table").getBoundingClientRect().width):null;
  return {ths,fields,panelW,rowH,tableW};
 });
 res.push({w,cols,full,...r});
 if ((w===1280||w===1920) ) await page.screenshot({path:`${S}/png/list-w${w}-${cols}-${full?"full":"compact"}.png`,fullPage:true});
 await ctx.close();
}
await browser.close(); console.log(JSON.stringify(res));
```

見出しの出力（`L`＝行数、`/`の後＝列幅 px）（`$S/listhead.txt`）

```text
== w1920 cols=default full=false table=1246 rowH=73,73,73
  th: [0L/56] ルート[1L/352] ダメージ[2L/78] ヒット種別[2L/81] 始動位置[1L/98] 相手の状態[2L/81] タグ[2L/54] 登録状態[2L/76] ステータス[1L/176] 操作[1L/195]
== w1920 cols=default full=true table=1246 rowH=117,95,163
  th: [0L/56] ルート[1L/352] ダメージ[2L/78] ヒット種別[2L/81] 始動位置[1L/98] 相手の状態[2L/81] タグ[2L/54] 登録状態[2L/76] ステータス[1L/176] 操作[1L/195]
== w1920 cols=all full=false table=1419 rowH=133,113,153
  th: [0L/56] ルート[1L/352] ダメージ[2L/68] ヒット種別[5L/45] 始動位置[4L/46] 相手の状態[5L/45] タグ[2L/45] 登録状態[4L/52] 備考[1L/320] セットプレイ数[7L/45] ステータス[1L/152] 操作[1L/195]
== w1920 cols=all full=true table=1419 rowH=133,113,163
  th: [0L/56] ルート[1L/352] ダメージ[2L/68] ヒット種別[5L/45] 始動位置[4L/46] 相手の状態[5L/45] タグ[2L/45] 登録状態[4L/52] 備考[1L/320] セットプレイ数[7L/45] ステータス[1L/152] 操作[1L/195]
== w1280 cols=default full=false table=1246 rowH=73,73,73
  th: [0L/56] ルート[1L/352] ダメージ[2L/78] ヒット種別[2L/81] 始動位置[1L/98] 相手の状態[2L/81] タグ[2L/54] 登録状態[2L/76] ステータス[1L/176] 操作[1L/195]
== w1280 cols=default full=true table=1246 rowH=117,95,163
  th: [0L/56] ルート[1L/352] ダメージ[2L/78] ヒット種別[2L/81] 始動位置[1L/98] 相手の状態[2L/81] タグ[2L/54] 登録状態[2L/76] ステータス[1L/176] 操作[1L/195]
== w1280 cols=all full=false table=1419 rowH=133,113,153
  th: [0L/56] ルート[1L/352] ダメージ[2L/68] ヒット種別[5L/45] 始動位置[4L/46] 相手の状態[5L/45] タグ[2L/45] 登録状態[4L/52] 備考[1L/320] セットプレイ数[7L/45] ステータス[1L/152] 操作[1L/195]
== w1280 cols=all full=true table=1419 rowH=133,113,163
  th: [0L/56] ルート[1L/352] ダメージ[2L/68] ヒット種別[5L/45] 始動位置[4L/46] 相手の状態[5L/45] タグ[2L/45] 登録状態[4L/52] 備考[1L/320] セットプレイ数[7L/45] ステータス[1L/152] 操作[1L/195]
== w1024 cols=default full=false table=1054 rowH=133,113,153
  th: [0L/56] ルート[1L/352] ダメージ[2L/68] ヒット種別[5L/45] 始動位置[4L/46] 相手の状態[5L/45] タグ[2L/45] 登録状態[4L/52] ステータス[1L/152] 操作[1L/195]
== w1024 cols=default full=true table=1054 rowH=133,113,163
  th: [0L/56] ルート[1L/352] ダメージ[2L/68] ヒット種別[5L/45] 始動位置[4L/46] 相手の状態[5L/45] タグ[2L/45] 登録状態[4L/52] ステータス[1L/152] 操作[1L/195]
== w1024 cols=all full=false table=1419 rowH=133,113,153
  th: [0L/56] ルート[1L/352] ダメージ[2L/68] ヒット種別[5L/45] 始動位置[4L/46] 相手の状態[5L/45] タグ[2L/45] 登録状態[4L/52] 備考[1L/320] セットプレイ数[7L/45] ステータス[1L/152] 操作[1L/195]
== w1024 cols=all full=true table=1419 rowH=133,113,163
  th: [0L/56] ルート[1L/352] ダメージ[2L/68] ヒット種別[5L/45] 始動位置[4L/46] 相手の状態[5L/45] タグ[2L/45] 登録状態[4L/52] 備考[1L/320] セットプレイ数[7L/45] ステータス[1L/152] 操作[1L/195]
== w390 cols=default full=false table=1054 rowH=133,113,153
  th: [0L/56] ルート[1L/352] ダメージ[2L/68] ヒット種別[5L/45] 始動位置[4L/46] 相手の状態[5L/45] タグ[2L/45] 登録状態[4L/52] ステータス[1L/152] 操作[1L/195]
== w390 cols=default full=true table=1054 rowH=133,113,163
  th: [0L/56] ルート[1L/352] ダメージ[2L/68] ヒット種別[5L/45] 始動位置[4L/46] 相手の状態[5L/45] タグ[2L/45] 登録状態[4L/52] ステータス[1L/152] 操作[1L/195]
== w390 cols=all full=false table=1419 rowH=133,113,153
  th: [0L/56] ルート[1L/352] ダメージ[2L/68] ヒット種別[5L/45] 始動位置[4L/46] 相手の状態[5L/45] タグ[2L/45] 登録状態[4L/52] 備考[1L/320] セットプレイ数[7L/45] ステータス[1L/152] 操作[1L/195]
== w390 cols=all full=true table=1419 rowH=133,113,163
  th: [0L/56] ルート[1L/352] ダメージ[2L/68] ヒット種別[5L/45] 始動位置[4L/46] 相手の状態[5L/45] タグ[2L/45] 登録状態[4L/52] 備考[1L/320] セットプレイ数[7L/45] ステータス[1L/152] 操作[1L/195]
```

フィルタの出力（ラベル@上端,左端）（`$S/filters.txt`）

```text
filters w1920 panel 1248: 登録状態@261,353 | 始動位置@261,478 | ヒット種別@259,631 | 始動技@259,767 | 相手の状態@261,911 | 持続当て（始動技）@261,1023 | セットプレイの成立条件@261,1147 | セットプレイの受け身種別@261,1297 | セットプレイの画面端@325,353 | ソート@325,492 | 順序@325,616
filters w1280 panel 1248: 登録状態@261,33 | 始動位置@261,158 | ヒット種別@259,311 | 始動技@259,447 | 相手の状態@261,591 | 持続当て（始動技）@261,703 | セットプレイの成立条件@261,827 | セットプレイの受け身種別@261,977 | セットプレイの画面端@325,33 | ソート@325,172 | 順序@325,296
filters w1024 panel 992: 登録状態@309,33 | 始動位置@309,158 | ヒット種別@307,311 | 始動技@307,447 | 相手の状態@309,591 | 持続当て（始動技）@309,703 | セットプレイの成立条件@309,827 | セットプレイの受け身種別@373,33 | セットプレイの画面端@373,195 | ソート@373,334 | 順序@373,458
filters w390 panel 358: 登録状態@383,33 | 始動位置@447,33 | ヒット種別@511,33 | 始動技@577,33 | 相手の状態@643,33 | 持続当て（始動技）@707,33 | セットプレイの成立条件@771,33 | セットプレイの受け身種別@835,33 | セットプレイの画面端@899,33 | ソート@963,33 | 順序@1027,33
```

### §A.6 登録・編集のタブと選択肢の群（§1.3 ／ §1.6）

スクリプト（`S=$S node $S/editor.mjs > $S/editor.jsonl`）（`$S/editor.mjs`）

```js
import { chromium } from "/home/user/combomgr/web/node_modules/@playwright/test/index.mjs";
const BASE="http://localhost:5181"; const S=process.env.S;
const browser=await chromium.launch({executablePath:"/opt/pw-browsers/chromium"});
for (const path of ["/combos/new?character_id=1","/combos/1/edit"]) for (const w of [1920,1280,390]) {
 const ctx=await browser.newContext({viewport:{width:w,height:w===390?844:1080},locale:"ja-JP"});
 await ctx.addInitScript(()=>{try{localStorage.clear()}catch{}});
 const page=await ctx.newPage();
 await page.goto(BASE+path,{waitUntil:"networkidle"}); await page.waitForTimeout(600);
 const tabs=await page.locator('[role=tab]').allTextContents();
 const out={path,w,tabs:tabs.map(t=>t.trim())};
 for (const tab of await page.locator('[role=tablist] [role=tab]').all()) {
  const name=(await tab.textContent()).trim();
  await tab.click(); await page.waitForTimeout(400);
  const m=await page.evaluate(()=>{
   const de=document.documentElement;
   const sections=[...document.querySelectorAll("fieldset")].filter(f=>f.offsetParent!==null).map(f=>{const lg=f.querySelector("legend,button,h2,h3");return {t:(lg?lg.textContent:"").trim().slice(0,20),h:Math.round(f.getBoundingClientRect().height)};});
   const groups=[...document.querySelectorAll('[role=radiogroup],[role=group]')].filter(g=>g.offsetParent!==null).map(g=>{const bs=[...g.querySelectorAll('button')];const tops=[...new Set(bs.map(b=>Math.round(b.getBoundingClientRect().top)))];return {label:(g.getAttribute("aria-label")||"").slice(0,20),n:bs.length,rows:tops.length,last:bs.length?bs[bs.length-1].textContent.trim():"" ,lastRowItems: bs.filter(b=>Math.round(b.getBoundingClientRect().top)===Math.max(...tops)).map(b=>b.textContent.trim())};});
   return {scrollH:de.scrollHeight, viewH:innerHeight, sections, groups};
  });
  out[name]=m;
  await page.screenshot({path:`${S}/png/editor-${path.includes("new")?"new":"edit"}-w${w}-${name}.png`,fullPage:true});
 }
 console.log(JSON.stringify(out));
 await ctx.close();
}
await browser.close();
```

出力（要約）（`$S/editor.txt`）

```text
/combos/new?character_id=1 w1920: 基本情報 scrollH=2317 ／ レシピ scrollH=1080 ／ groups(2行以上): 始動位置[8btn/2rows 最終行=8相手画面端] ; ヒット種別[8btn/2rows 最終行=5インパクト壁やられ(ヒット)・6インパクト壁やられ(ガード)・7パニッシュカウンター(インパクト)・8スタン] ; 起き攻め: 投げ重ね[4btn/2rows 最終行=3☐後ろ受け身・ノーゲージ・4☐後ろ受け身・ドライブラッシュ] ; 起き攻め: シミー[4btn/2rows 最終行=3☐後ろ受け身・ノーゲージ・4☐後ろ受け身・ドライブラッシュ] ; 起き攻め: 打撃重ね[4btn/2rows 最終行=3☐後ろ受け身・ノーゲージ・4☐後ろ受け身・ドライブラッシュ]
/combos/new?character_id=1 w1280: 基本情報 scrollH=2317 ／ レシピ scrollH=1080 ／ groups(2行以上): 始動位置[8btn/2rows 最終行=8相手画面端] ; ヒット種別[8btn/2rows 最終行=5インパクト壁やられ(ヒット)・6インパクト壁やられ(ガード)・7パニッシュカウンター(インパクト)・8スタン] ; 起き攻め: 投げ重ね[4btn/2rows 最終行=3☐後ろ受け身・ノーゲージ・4☐後ろ受け身・ドライブラッシュ] ; 起き攻め: シミー[4btn/2rows 最終行=3☐後ろ受け身・ノーゲージ・4☐後ろ受け身・ドライブラッシュ] ; 起き攻め: 打撃重ね[4btn/2rows 最終行=3☐後ろ受け身・ノーゲージ・4☐後ろ受け身・ドライブラッシュ]
/combos/new?character_id=1 w390: 基本情報 scrollH=3483 ／ レシピ scrollH=1444 ／ groups(2行以上): 始動位置[8btn/4rows 最終行=7相手画面端寄り・8相手画面端] ; 相手の状態[4btn/2rows 最終行=4空中] ; ヒット種別[8btn/7rows 最終行=8スタン] ; 相手の大きさ[5btn/3rows 最終行=5大2(マリーザ等)] ; 起き攻め: 投げ重ね[4btn/2rows 最終行=3☐後ろ受け身・ノーゲージ・4☐後ろ受け身・ドライブラッシュ] ; 起き攻め: シミー[4btn/2rows 最終行=3☐後ろ受け身・ノーゲージ・4☐後ろ受け身・ドライブラッシュ] ; 起き攻め: 打撃重ね[4btn/2rows 最終行=3☐後ろ受け身・ノーゲージ・4☐後ろ受け身・ドライブラッシュ] ; マイコンボ[4btn/2rows 最終行=4マイコンボから外す]
/combos/1/edit w1920: 基本情報 scrollH=2289 ／ レシピ scrollH=1080 ／ groups(2行以上): 始動位置[8btn/2rows 最終行=8相手画面端] ; ヒット種別[9btn/3rows 最終行=9(未指定)] ; 起き攻め: 投げ重ね[4btn/2rows 最終行=3☐後ろ受け身・ノーゲージ・4☐後ろ受け身・ドライブラッシュ] ; 起き攻め: シミー[4btn/2rows 最終行=3☐後ろ受け身・ノーゲージ・4☐後ろ受け身・ドライブラッシュ] ; 起き攻め: 打撃重ね[4btn/2rows 最終行=3☐後ろ受け身・ノーゲージ・4☐後ろ受け身・ドライブラッシュ]
/combos/1/edit w1280: 基本情報 scrollH=2289 ／ レシピ scrollH=1080 ／ groups(2行以上): 始動位置[8btn/2rows 最終行=8相手画面端] ; ヒット種別[9btn/3rows 最終行=9(未指定)] ; 起き攻め: 投げ重ね[4btn/2rows 最終行=3☐後ろ受け身・ノーゲージ・4☐後ろ受け身・ドライブラッシュ] ; 起き攻め: シミー[4btn/2rows 最終行=3☐後ろ受け身・ノーゲージ・4☐後ろ受け身・ドライブラッシュ] ; 起き攻め: 打撃重ね[4btn/2rows 最終行=3☐後ろ受け身・ノーゲージ・4☐後ろ受け身・ドライブラッシュ]
/combos/1/edit w390: 基本情報 scrollH=3401 ／ レシピ scrollH=1368 ／ groups(2行以上): 始動位置[8btn/4rows 最終行=7相手画面端寄り・8相手画面端] ; 相手の状態[5btn/2rows 最終行=4空中・5(未指定)] ; ヒット種別[9btn/7rows 最終行=8スタン・9(未指定)] ; 相手の大きさ[5btn/3rows 最終行=5大2(マリーザ等)] ; 起き攻め: 投げ重ね[4btn/2rows 最終行=3☐後ろ受け身・ノーゲージ・4☐後ろ受け身・ドライブラッシュ] ; 起き攻め: シミー[4btn/2rows 最終行=3☐後ろ受け身・ノーゲージ・4☐後ろ受け身・ドライブラッシュ] ; 起き攻め: 打撃重ね[4btn/2rows 最終行=3☐後ろ受け身・ノーゲージ・4☐後ろ受け身・ドライブラッシュ] ; マイコンボ[4btn/2rows 最終行=4マイコンボから外す]
```

※ `editor.mjs` は `[role=tab]` を順に押すため、仮想コントローラのタブ（通常技〜共通技）の `scrollHeight` も取れている。本書が使うのは「基本情報」「レシピ」の 2 つだけである。

### §A.7 登録・編集の節ごとの高さ（§1.6）

スクリプト（`node $S/editor2.mjs`）（`$S/editor2.mjs`）

```js
import { chromium } from "/home/user/combomgr/web/node_modules/@playwright/test/index.mjs";
const BASE="http://localhost:5181";
const browser=await chromium.launch({executablePath:"/opt/pw-browsers/chromium"});
for (const path of ["/combos/new?character_id=1","/combos/1/edit"]) for (const w of [1920,1280]) {
 const ctx=await browser.newContext({viewport:{width:w,height:1080},locale:"ja-JP"});
 await ctx.addInitScript(()=>{try{localStorage.clear()}catch{}});
 const page=await ctx.newPage();
 await page.goto(BASE+path,{waitUntil:"networkidle"}); await page.waitForTimeout(600);
 const m=await page.evaluate(()=>{
  const secs=[...document.querySelectorAll("section")].filter(s=>s.offsetParent!==null).map(s=>{const b=s.getBoundingClientRect();return {t:(s.querySelector("button,h2,h3,legend")?.textContent||"").trim().slice(0,24),top:Math.round(b.top+scrollY),h:Math.round(b.height),tid:s.getAttribute("data-testid")};});
  const tablist=document.querySelector('[role=tablist]'); const tb=tablist.getBoundingClientRect();
  // fields in other section: rows labels
  const other=document.querySelector('[data-testid=combo-editor-other-section]');
  const rows=other?[...other.querySelectorAll("label")].map(l=>{const b=l.getBoundingClientRect();return l.textContent.trim().slice(0,12)+"@"+Math.round(b.top+scrollY);}):[];
  const save=[...document.querySelectorAll("button")].find(b=>/保存|登録する/.test(b.textContent));
  return {scrollH:document.documentElement.scrollHeight,tabTop:Math.round(tb.top+scrollY),secs,rows,saveTop:save?Math.round(save.getBoundingClientRect().top+scrollY):null};
 });
 console.log(path,w,JSON.stringify(m));
 await ctx.close();
}
await browser.close();
```

出力（`$S/editor2.txt`）

```text
/combos/new?character_id=1 1920 {"scrollH":2317,"tabTop":204,"secs":[{"t":"基本情報隠す","top":253,"h":856,"tid":"combo-editor-basic-section"},{"t":"キャラ固有状態隠す","top":1125,"h":124,"tid":"combo-editor-custom-states-section"},{"t":"隠す","top":1265,"h":374,"tid":"combo-editor-oki-section"},{"t":"その他情報隠す","top":1655,"h":530,"tid":"combo-editor-other-section"},{"t":"","top":2317,"h":0,"tid":null}],"rows":["リンク@1718","動画パス@1786","画像パス@1854","マイコンボ@1917","タグ@1978","メモ@2064"],"saveTop":0}
/combos/new?character_id=1 1280 {"scrollH":2317,"tabTop":204,"secs":[{"t":"基本情報隠す","top":253,"h":856,"tid":"combo-editor-basic-section"},{"t":"キャラ固有状態隠す","top":1125,"h":124,"tid":"combo-editor-custom-states-section"},{"t":"隠す","top":1265,"h":374,"tid":"combo-editor-oki-section"},{"t":"その他情報隠す","top":1655,"h":530,"tid":"combo-editor-other-section"},{"t":"","top":2317,"h":0,"tid":null}],"rows":["リンク@1718","動画パス@1786","画像パス@1854","マイコンボ@1917","タグ@1978","メモ@2064"],"saveTop":0}
/combos/1/edit 1920 {"scrollH":2289,"tabTop":196,"secs":[{"t":"基本情報隠す","top":245,"h":890,"tid":"combo-editor-basic-section"},{"t":"キャラ固有状態隠す","top":1151,"h":124,"tid":"combo-editor-custom-states-section"},{"t":"隠す","top":1291,"h":374,"tid":"combo-editor-oki-section"},{"t":"その他情報隠す","top":1681,"h":530,"tid":"combo-editor-other-section"},{"t":"","top":2289,"h":0,"tid":null}],"rows":["リンク@1744","動画パス@1812","画像パス@1880","マイコンボ@1943","タグ@2004","メモ@2090"],"saveTop":0}
/combos/1/edit 1280 {"scrollH":2289,"tabTop":196,"secs":[{"t":"基本情報隠す","top":245,"h":890,"tid":"combo-editor-basic-section"},{"t":"キャラ固有状態隠す","top":1151,"h":124,"tid":"combo-editor-custom-states-section"},{"t":"隠す","top":1291,"h":374,"tid":"combo-editor-oki-section"},{"t":"その他情報隠す","top":1681,"h":530,"tid":"combo-editor-other-section"},{"t":"","top":2289,"h":0,"tid":null}],"rows":["リンク@1744","動画パス@1812","画像パス@1880","マイコンボ@1943","タグ@2004","メモ@2090"],"saveTop":0}
```

### §A.8 比較表・仮想コントローラ・ナビ（§1.7 ／ §1.8）

スクリプト（`S=$S node $S/misc.mjs`）（`$S/misc.mjs`）

```js
import { chromium } from "/home/user/combomgr/web/node_modules/@playwright/test/index.mjs";
const BASE="http://localhost:5181"; const S=process.env.S;
const browser=await chromium.launch({executablePath:"/opt/pw-browsers/chromium"});
let ctx=await browser.newContext({viewport:{width:390,height:844},locale:"ja-JP"}); let page=await ctx.newPage();
await page.goto(BASE+"/compare?ids=1,2,3",{waitUntil:"networkidle"}); await page.waitForTimeout(500);
console.log("compare390",JSON.stringify(await page.evaluate(()=>{const t=document.querySelector("table");const sc=t.parentElement;const th=t.querySelector("th");const cols=[...t.querySelector("tr").children].map(c=>Math.round(c.getBoundingClientRect().width));return {scW:sc.clientWidth,tableW:Math.round(t.getBoundingClientRect().width),cols,sticky:getComputedStyle(th).position};})));
await page.goto(BASE+"/combos/new?character_id=1",{waitUntil:"networkidle"}); await page.waitForTimeout(400);
await page.getByRole("tab",{name:"レシピ"}).first().click(); await page.waitForTimeout(300);
console.log("vc390",JSON.stringify(await page.evaluate(()=>{const r=document.querySelector('[data-testid=recipe-controller-root]');const bs=[...r.querySelectorAll("button")].filter(b=>b.offsetParent);const hs=bs.map(b=>Math.round(b.getBoundingClientRect().height));const ws=bs.map(b=>Math.round(b.getBoundingClientRect().width));return {n:bs.length,minH:Math.min(...hs),under44:hs.filter(h=>h<44).length,minW:Math.min(...ws)};})));
await page.screenshot({path:`${S}/png/w390-editor-recipe.png`});
await ctx.close();
for (const w of [1024,800,640]) { ctx=await browser.newContext({viewport:{width:w,height:900},locale:"ja-JP"}); page=await ctx.newPage();
 await page.goto(BASE+"/combos?character_id=1",{waitUntil:"networkidle"}); await page.waitForTimeout(300);
 console.log("nav",w,JSON.stringify(await page.evaluate(()=>{const n=document.querySelector("header nav");if(!n)return null;return {sw:n.scrollWidth,cw:n.clientWidth,visible:getComputedStyle(n).display};})));
 await ctx.close(); }
await browser.close();
```

出力（`$S/misc.txt`）

```text
compare390 {"scW":356,"tableW":1163,"cols":[267,345,309,242],"sticky":"sticky"}
vc390 {"n":27,"minH":22,"under44":12,"minW":43}
nav 1024 {"sw":954,"cw":871,"visible":"flex"}
nav 800 {"sw":954,"cw":647,"visible":"flex"}
nav 640 {"sw":954,"cw":487,"visible":"flex"}
```

### §A.9 仮想コントローラのボタン名とモックの画像

スクリプト（`S=$S node $S/vc.mjs`）（`$S/vc.mjs`）

```js
import { chromium } from "/home/user/combomgr/web/node_modules/@playwright/test/index.mjs";
const BASE="http://localhost:5181"; const S=process.env.S;
const browser=await chromium.launch({executablePath:"/opt/pw-browsers/chromium"});
const ctx=await browser.newContext({viewport:{width:1280,height:1080},locale:"ja-JP"});
await ctx.addInitScript(()=>{try{localStorage.clear()}catch{}});
const page=await ctx.newPage();
await page.goto(BASE+"/combos/new?character_id=1",{waitUntil:"networkidle"}); await page.waitForTimeout(500);
await page.getByRole("tab",{name:"レシピ"}).first().click(); await page.waitForTimeout(400);
const root=page.getByTestId("recipe-controller-root");
for (const t of ["normal","unique","target-combo","special","super-art","character-state","unclassified"]) {
 await page.getByTestId("recipe-tab-"+t).click(); await page.waitForTimeout(300);
 const labels=await root.locator("button").allTextContents();
 console.log(t, labels.map(s=>s.trim()).filter(Boolean).join(" | ").slice(0,600));
 await root.screenshot({path:`${S}/png/vc-${t}.png`});
}
await browser.close();
```

出力（`$S/vc.txt`）

```text
normal コントローラ設定 | キーを登録する | 通常技 | 特殊技 | ターゲットコンボ | 必殺技 | SA | 未分類 | キャラ固有状態 | 共通技 | 後ジャンプ7 | ジャンプ8 | 前ジャンプ9 | 後ろ4 | 立ち5 | 前6 | 下後ろ1 | しゃがみ2 | 下前3 | LP弱P | MP中P | HP強P | LK弱K | MK中K | HK強K | 削除
unique コントローラ設定 | キーを登録する | 通常技 | 特殊技 | ターゲットコンボ | 必殺技 | SA | 未分類 | キャラ固有状態 | 共通技 | 鎖骨割り | 鳩尾砕き | 上げ突き | かかと落とし | 旋風脚 | 削除
target-combo コントローラ設定 | キーを登録する | 通常技 | 特殊技 | ターゲットコンボ | 必殺技 | SA | 未分類 | キャラ固有状態 | 共通技 | 上段二連撃 | 不破三連撃(2発止め) | 不破三連撃 | 削除
special コントローラ設定 | キーを登録する | 通常技 | 特殊技 | ターゲットコンボ | 必殺技 | SA | 未分類 | キャラ固有状態 | 共通技 | 波動拳 | 昇龍拳 | 竜巻旋風脚 | 空中竜巻旋風脚 | 上段足刀蹴り | 波掌撃 | 電刃錬気 | [電刃錬気]波動拳 | [電刃錬気]波掌撃 | 弱 | 中 | 強 | OD | ▶ OD 強度組合せ | 削除
super-art コントローラ設定 | キーを登録する | 通常技 | 特殊技 | ターゲットコンボ | 必殺技 | SA | 未分類 | キャラ固有状態 | 共通技 | SA1 真空波動拳 | [電刃錬気]SA1 真空波動拳 | SA2 真波掌撃(Lv1) | SA2 真波掌撃(Lv2) | SA2 真波掌撃(Lv3) | [電刃錬気]SA2 真波掌撃(Lv1) | [電刃錬気]SA2 真波掌撃(Lv2) | [電刃錬気]SA2 真波掌撃(Lv3) | SA3 真・昇龍拳 | CA 真・昇龍拳 | 削除
character-state コントローラ設定 | キーを登録する | 通常技 | 特殊技 | ターゲットコンボ | 必殺技 | SA | 未分類 | キャラ固有状態 | 共通技 | [電刃錬気]波動拳 | [電刃錬気]OD波動拳 | [電刃錬気]波掌撃 | [電刃錬気]OD波掌撃 | 電刃錬気 | [電刃錬気]SA1 真空波動拳 | [電刃錬気]SA2 真波掌撃(Lv1) | [電刃錬気]SA2 真波掌撃(Lv2) | [電刃錬気]SA2 真波掌撃(Lv3) | 削除
unclassified コントローラ設定 | キーを登録する | 通常技 | 特殊技 | ターゲットコンボ | 必殺技 | SA | 未分類 | キャラ固有状態 | 共通技 | 削除
```

モックの PNG を撮ったスクリプト（`S=$S node $S/shots.mjs`）（`$S/shots.mjs`）

```js
import { chromium } from "/home/user/combomgr/web/node_modules/@playwright/test/index.mjs";
const BASE="http://localhost:5181"; const O=process.env.S+"/mock";
const browser=await chromium.launch({executablePath:"/opt/pw-browsers/chromium"});
async function ctxp(w,h,dsf=1){const c=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:dsf,locale:"ja-JP"});await c.addInitScript(()=>{try{localStorage.clear()}catch{}});return [c,await c.newPage()];}
async function go(p,u){await p.goto(BASE+u,{waitUntil:"networkidle"});await p.waitForTimeout(500);}
let [c,p]=await ctxp(1280,1080);
// 02 VC
await go(p,"/combos/new?character_id=1"); await p.getByRole("tab",{name:"レシピ"}).first().click(); await p.waitForTimeout(300);
const root=p.getByTestId("recipe-controller-root");
for (const t of ["unique","special","super-art"]) { await p.getByTestId("recipe-tab-"+t).click(); await p.waitForTimeout(300); await root.screenshot({path:`${O}/02-now-vc-${t}.png`}); }
// 05 editor position
await p.getByRole("tab",{name:"基本情報"}).first().click(); await p.waitForTimeout(300);
const pos=p.getByTestId("combo-editor-position"); const box=await pos.boundingBox();
await p.screenshot({path:`${O}/05-now-editor-position-1280.png`,clip:{x:0,y:box.y-60,width:1280,height:box.height+80}});
const hit=p.getByRole("radiogroup",{name:"ヒット種別",exact:true}); const hb=await hit.boundingBox();
await p.screenshot({path:`${O}/05-now-editor-hittype-1280.png`,clip:{x:0,y:hb.y-10,width:1280,height:hb.height+20}});
// 04/05/07 list
await go(p,"/combos?character_id=1");
const fp=p.getByTestId("combo-list-filter-panel"); const fb=await fp.boundingBox();
await p.screenshot({path:`${O}/05-now-list-filter-1280.png`,clip:{x:0,y:fb.y-4,width:1280,height:fb.height+8}});
const tb=await p.locator("table").first().boundingBox();
await p.screenshot({path:`${O}/04-now-list-table-1280.png`,clip:{x:0,y:tb.y-4,width:1280,height:Math.min(tb.height,300)}});
await c.close();
// 09 titles
[c,p]=await ctxp(1280,260);
for (const [u,n] of [["/combos?character_id=1","list"],["/mycombo","mycombo"],["/compare?ids=1,2","compare"],["/trash","trash"],["/settings","settings"],["/combos/new?character_id=1","editor"],["/combos/1","detail"],["/presets","presets"]]) { await go(p,u); await p.screenshot({path:`${O}/09-now-${n}.png`}); }
await c.close();
// 06 layout at 1920 (half scale)
[c,p]=await ctxp(1920,1080,0.5);
for (const [u,n] of [["/combos?character_id=1","list"],["/settings","settings"],["/combos/new?character_id=1","editor"]]) { await go(p,u); await p.screenshot({path:`${O}/06-now-1920-${n}.png`}); }
await c.close();
// 08 editor full page at 1280 half scale
[c,p]=await ctxp(1280,1080,0.5); await go(p,"/combos/new?character_id=1"); await p.screenshot({path:`${O}/08-now-editor-basic-1280.png`,fullPage:true}); await c.close();
// 10 mobile
[c,p]=await ctxp(390,844,0.75);
for (const [u,n] of [["/combos?character_id=1","list"],["/compare?ids=1,2,3","compare"],["/combos/new?character_id=1","editor"]]) { await go(p,u); await p.screenshot({path:`${O}/10-now-390-${n}.png`}); }
await c.close();
await browser.close();
```

### §A.10 レビュー後の追加測定（高-1 ・高-2 ・中-4 ・低-2）

スクリプト（`$S/verify2.mjs`。GET とページ閲覧だけ）

```js
import { chromium } from "/home/user/combomgr/web/node_modules/@playwright/test/index.mjs";
const BASE="http://localhost:5181";
const browser=await chromium.launch({executablePath:"/opt/pw-browsers/chromium"});
// 高-1: memo hidden
for (const w of [1920,1280]) for (const full of [false,true]) {
 const ctx=await browser.newContext({viewport:{width:w,height:1080},locale:"ja-JP"});
 await ctx.addInitScript((full)=>{try{localStorage.clear();localStorage.setItem("recipe-full-view-v1",JSON.stringify(full));}catch{}},full);
 const p=await ctx.newPage(); await p.goto(BASE+"/combos?character_id=1",{waitUntil:"networkidle"}); await p.waitForTimeout(400);
 await p.addStyleTag({content:"[data-testid=memo-first-line]{display:none}"}); await p.waitForTimeout(150);
 const r=await p.evaluate(()=>{const lines=(el)=>{const rg=document.createRange();rg.selectNodeContents(el);return new Set([...rg.getClientRects()].filter(x=>x.width>0).map(x=>Math.round(x.top))).size;};const ths=[...document.querySelectorAll("table thead th")].filter(t=>t.textContent.trim());return {wrapped:ths.filter(t=>lines(t)>1).map(t=>t.textContent.trim()),route:Math.round(ths[0].getBoundingClientRect().width), memoEls:document.querySelectorAll("[data-testid=memo-first-line]").length};});
 console.log(`nomemo w${w} ${full?"full":"compact"} wrapped=${r.wrapped.length} [${r.wrapped.join(" ")}] routeCol=${r.route} memoEls=${r.memoEls}`);
 await ctx.close();
}
// 高-2: nav overflow sweep
let last=null;
for (let w=640; w<=1280; w+=10) { const ctx=await browser.newContext({viewport:{width:w,height:800},locale:"ja-JP"}); const p=await ctx.newPage(); await p.goto(BASE+"/combos?character_id=1",{waitUntil:"networkidle"});
 const r=await p.evaluate(()=>{const n=document.querySelector("header nav");return n?{sw:n.scrollWidth,cw:n.clientWidth}:null;}); if(r&&r.sw>r.cw) last=w; if([640,1000,1090,1100,1110,1120,1200,1279,1280].includes(w)||w%100===0) console.log("nav",w,JSON.stringify(r)); await ctx.close(); }
console.log("nav overflow max width (step10):",last);
// 中-4: VC button heights by tab
const ctx=await browser.newContext({viewport:{width:390,height:844},locale:"ja-JP"}); const p=await ctx.newPage();
await p.goto(BASE+"/combos/new?character_id=1",{waitUntil:"networkidle"}); await p.getByRole("tab",{name:"レシピ"}).first().click(); await p.waitForTimeout(300);
for (const t of ["normal","unique","special","super-art"]) { await p.getByTestId("recipe-tab-"+t).click(); await p.waitForTimeout(250);
 const r=await p.evaluate(()=>{const root=document.querySelector('[data-testid=recipe-controller-root]');const panel=root.querySelector('[role=tabpanel]:not([hidden])')||root;const bs=[...panel.querySelectorAll("button")].filter(b=>b.offsetParent);return bs.map(b=>(b.textContent.trim().slice(0,8)||b.getAttribute("aria-label")||"?")+":"+Math.round(b.getBoundingClientRect().height));});
 console.log("vc390",t,r.join(" ")); }
await browser.close();
```

出力

```text
nomemo w1920 compact wrapped=5 [ダメージ ヒット種別 相手の状態 タグ 登録状態] routeCol=352 memoEls=6
nomemo w1920 full wrapped=0 [] routeCol=172 memoEls=6
nomemo w1280 compact wrapped=5 [ダメージ ヒット種別 相手の状態 タグ 登録状態] routeCol=352 memoEls=6
nomemo w1280 full wrapped=0 [] routeCol=172 memoEls=6
nav 640 {"sw":954,"cw":487}
nav 700 {"sw":954,"cw":547}
nav 800 {"sw":954,"cw":647}
nav 900 {"sw":954,"cw":747}
nav 1000 {"sw":954,"cw":847}
nav 1090 {"sw":954,"cw":937}
nav 1100 {"sw":954,"cw":947}
nav 1110 {"sw":954,"cw":954}
nav 1120 {"sw":954,"cw":954}
nav 1200 {"sw":954,"cw":954}
nav 1280 {"sw":954,"cw":954}
nav overflow max width (step10): 1100
vc390 normal 後ジャンプ7:46 ジャンプ8:46 前ジャンプ9:46 後ろ4:46 立ち5:46 前6:46 下後ろ1:46 しゃがみ2:46 下前3:46 LP弱P:46 MP中P:46 HP強P:46 LK弱K:46 MK中K:46 HK強K:46 ラッシュ版トグル:24
vc390 unique 鎖骨割り:40 鳩尾砕き:40 上げ突き:40 かかと落とし:40 旋風脚:40 特殊技ラッシュ版トグル:24
vc390 special 波動拳:40 昇龍拳:40 竜巻旋風脚:40 空中竜巻旋風脚:46 上段足刀蹴り:46 波掌撃:46 電刃錬気:46 [電刃錬気]波動:46 [電刃錬気]波掌:46 弱:34 中:34 強:34 OD:34 ▶ OD 強度組:26
vc390 super-art SA1 真空波動:46 [電刃錬気]SA:46 SA2 真波掌撃:46 SA2 真波掌撃:46 SA2 真波掌撃:46 [電刃錬気]SA:46 [電刃錬気]SA:46 [電刃錬気]SA:46 SA3 真・昇龍:46 CA 真・昇龍拳:40
```

リュウの別名の数（§1.1 の「45 技中 16 技」。`python3 $S/alias16.py $S/shots2.db`）

```python
import sqlite3,sys
c=sqlite3.connect(f"file:{sys.argv[1]}?mode=ro",uri=True)
q="""select m.code,m.category from moves m where m.character_id=1 and m.category in ('unique','target_combo','special','super_art','critical_art')
 and not exists(select 1 from preset_aliases pa join presets p on p.id=pa.preset_id where pa.move_id=m.id and p.code='numeric') order by m.category,m.id"""
tot=c.execute("select count(*) from moves where character_id=1 and category in ('unique','target_combo','special','super_art','critical_art')").fetchone()[0]
rows=c.execute(q).fetchall(); print("total",tot,"no_numeric_alias",len(rows))
for r in rows: print(*r)
```

出力

```text
total 45 no_numeric_alias 16
denjin_charge_hadoken special
denjin_charge_od_hadoken special
tatsumaki_senpu_kyaku_od special
aerial_tatsumaki_senpu_kyaku_od special
denjin_charge_hashogeki special
denjin_charge_od_hashogeki special
denjin_charge_sa1_shinku_hadoken super_art
sa2_shin_hashogeki_lv1 super_art
sa2_shin_hashogeki_lv2 super_art
sa2_shin_hashogeki_lv3 super_art
denjin_charge_sa2_shin_hashogeki_lv1 super_art
denjin_charge_sa2_shin_hashogeki_lv2 super_art
denjin_charge_sa2_shin_hashogeki_lv3 super_art
high_double_strike target_combo
fuwa_triple_strike_2hits target_combo
fuwa_triple_strike target_combo
```
