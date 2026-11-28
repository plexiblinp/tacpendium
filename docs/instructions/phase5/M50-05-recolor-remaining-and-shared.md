# 指示書 M50-05: ダークモードの画面の置き換え 4——設定 ・ウィザード ・認証ほか残りの群と共通の部品

| 項目 | 内容 |
|------|------|
| 文書ID | M50-05 |
| バージョン | 1.0.0 |
| 推奨モデル | 高精度実装（生の色のクラス約 400 件の置き換え ＋ 全画面に出る共通の部品。実モデルはセッション起動時に開発者が選ぶ＝`docs/process/model-upgrade-ops.md` §0） |
| Plan Mode | **必須**（§3.3 の実査結果と §9.4 の 1 点を示し、開発者の承認を得てから実装に入る） |
| 型 | 通常（フロントのクラスの置き換え ＋ テスト）。**スキーマ変更なし ・マイグレなし ・API の変更なし ・新規依存なし** |
| CHANGE | **なし**（`CHANGE-290` ・`CHANGE-292` で決めた規則〔`DES-005` §8.1〕に従って置き換えるだけ） |
| 機械レビュー | 必須。チェックリスト＝`docs/instructions/reviews/M50-05-review-checklist.md` |
| 参照してよい先行資料 | `docs/progress/M50-03-completion-report.md` ・`docs/progress/M50-02-completion-report.md`（置き換えの進め方 ・見張り ・暗い配色の E2E の判定）／ `docs/instructions/M50-overview.md`（§5.3〜§5.6）（**★他サブの指示書・チェックリストは含めない**） |
| 並列性 | **`M50-04` と並列で可**（群が別。共有のファイル＝`theme-color-map.ts` の `overrides` ・`theme-recolored-scope.test.ts` の `RECOLORED_SCOPE` ・`theme-color-map.test.ts` の下限は §4.4 の書き方を守る＝後にマージする側が解く）。**本サブの群と `components/` を触る他のサブとは並列にしない** |
| 依存 | **`M50-03` のマージ**（`D-1274`）。`M51-03` はマージ済み（設定画面 ・ヘッダの重なりは解けている） |
| 想定所要時間 | 360〜600 分 |
| 作成者・作成日 | 設計担当 Claude（設計卓・フェーズ5 の 7 代目）/ 2026-11-06 |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.0.0 | 2026-11-06 | 初版（`D-1276`）。上位＝`M50-overview` §3 の切り方 5 本（`D-1262`）・§5.6 の割付（`D-1274`） |

---

## 1. 背景と目的

### 1.1 背景

- `M50-01`〜`M50-03` を受理した。残りは 706 件（`M50-overview` §5.6-4）。**切り替えはリリースのビルドでは閉じている**（`M50-06` で開ける）。
- **本サブの群**＝`features/wizard` 69 ・`config` 63 ・`components`（`components/ui/` 以外）38 ・`auth` 30 ・`app-update` 23 ・`game-update` 16 ・`backup` 12 ・`data-migration` 11 ・`user` 10 ・`onboarding` 6 ・`combo-io` 6 ・`navigation-guard` 1 と、それらを主に描くページ（設定 ・初回ウィザード ・ログイン ・ユーザー選択 ・他から引っ越し ・取込 ・ゲーム更新のコンボ ・ホームほか。§3.3-2 で確定）。**`M50-04` の群（`features/gamepad` ・`keyboard` ・`preset` ・`tag` とそのページ）は除く。**
- **開発者の手動確認で暗い配色の読みにくさの報告があった本サブの群の画面**（`M50-overview` §5.5-5 ・§5.6-2）：
  - **キャラ選択のプルダウン**（`components/SearchableSelect.tsx`＝生の `bg-white` で文字色を持たず、選んだ値が白地に白）＝followup `searchable-select-white-on-white-dark`
  - **インフォメーションボタンの中身**（`components/InfoMark.tsx`＝ポップオーバーの文字が生の `text-slate-700` で暗い地に暗い文字）＝followup `info-mark-popover-dark-text`
  - **ユーザー選択画面が真っ白でほぼ文字が見えない**（`features/user/UserSelectScreen.tsx`）＝followup `user-select-screen-white-dark`
  - **設定**（カードが白いまま ・文字が白で見えにくい）・**他から引っ越し**（`IntakeHelperPage`）・**取込**（`ComboImportPage` ・`features/combo-io`）
- **前のサブの申し送り**（`M50-overview` §5.5-4 ・§5.6-3）＝見張りは `RECOLORED_SCOPE` に群を足す ／ 地と文字は同じ要素で同時に ／ `hover-same-step`（地が親の要素にある形も）／ 文字の hover の段 ／ **部品が既定の文字色を持つ所（`AlertDialogAction` 等）へ地だけを渡すと組の `-foreground` が働かない** ／ 暗い配色の E2E は `m50-02` の判定を写し、見る要素を中身で絞る ／ 未発行のサブを ID でコメントに書かない。

### 1.2 目的（本サブで作るもの）

| # | 作るもの |
|---|---|
| 1 | **本サブの群の生の色のクラスを 0 件にする**（対応表どおり。例外は `overrides`）・`RECOLORED_SCOPE` に群を足す |
| 2 | **上の 3 つの followup の部品を直す**（`SearchableSelect` ・`InfoMark` ・`UserSelectScreen`） |
| 3 | **暗い配色の E2E**（§5。上の報告のあった画面を名指す） |
| 4 | **`web/public/theme-init.js` の冒頭のコメントの 1 行を直す**（「`check-browser-storage-keys.sh` の走査の外」は改善レーン 束 6 で古くなった＝followup `theme-init-comment-says-outside-storage-check`。**コメントだけ。振る舞いは変えない**） |

### 1.3 このサブで作らないもの（スコープ外）

- **`M50-04` の群**（`features/gamepad` ・`keyboard` ・`preset` ・`tag` とそのページ）。
- **`components/ui/`（shadcn/ui の部品）の色の既定**（トークンで書かれている）。
- **トークンの追加 ・値の変更 ・対応表の既定の行き先の変更**（`index.css` ・`tailwind.config.js`）。
- **`web/src/lib/` のコメントの例示の生の色**（3 件。`M50-06` の手番で残してよい出現として扱う）。
- **ゲートを開けること**（`M50-06`）・書き出しの色 ・タグの色。

---

## 2. 成果物

### 2.1 作成・変更するファイル（見込み）

| 面 | 見込み |
|---|---|
| 画面 | 本サブの群の `features/` ・`components/`（`components/ui/` 以外）・本サブの群のページ（§3.3-2） |
| 対応表 ・検査 | `theme-color-map.ts` の `overrides`（§4.4 の書き方）・`theme-recolored-scope.test.ts` の `RECOLORED_SCOPE` ・`theme-color-map.test.ts` の下限 |
| コメント | `web/public/theme-init.js` の冒頭のコメント 1 行（§1.2-4） |
| テスト | E2E（§5）・既存の部品のテストのクラス名の追随 |

### 2.2 変更しないもの（原則）

`web/src/index.css` ・`web/tailwind.config.js` ・ロケール ・`components/ui/` ／ `M50-04` の群 ／ `web/public/theme-init.js` のコメントの外 ／ `internal/` ・`cmd/` ・`migrations/` ／ `docs/design/` ／ `docs/handover/`（**★`followup-backlog.md` は 1 文字も編集しない**＝`D-838`）。

---

## 3. 前提条件

> 文書ID ⇄ 実パスの正は `docs/handover/docs-map.md`（自動生成）。

### 3.1 必読ドキュメント

| 文書 | 節 | なぜ |
|---|---|---|
| `AGENTS.md` | §4 ・§5 | 規約 ・テスト |
| `docs/design/05-screen-design.md` | §8.1（配色）・§5.1（ウィザード）・§5.3（ユーザー選択）・§5.16（設定） | 規則 ・画面 |
| `web/src/lib/theme-color-map.ts` | 冒頭のコメント ・表 ・`overrides` ・注記 | 対応表の正本 |
| `docs/instructions/M50-overview.md` | §5.3〜§5.6 | 決定 ・申し送り |
| `docs/process/rules-work-map.md` | §1.1 の製造の行 ／ §2 | 回すテストの段 |

### 3.2 参照不要

**本書と §3.1 ・ヘッダの先行資料以外の指示書 ・チェックリストを参照しないこと**（**D-217**）。

### 3.3 着手前の確認（Plan Mode 必須）

1. **作業ブランチ**（製造 CLI の入口のとおり）・`M50-03` がマージ済みであること。
2. **本サブの群のページの一覧**（`pages` の残りのうち `M50-04` の群のページを除いたもの）。複数の群を描くページは `D-1263` の形で振り分けの案を並べる。
3. **本サブの群の生の色のクラスの件数**（ファイルごと。`M50-01` 完了報告 §3.1 と同じ取り方）。
4. **`components/`（ui 以外）の部品の一覧と、使われている画面**（共通の部品は全画面に出る＝直すと他の群の画面の見え方も変わる。どの画面に出るかを並べる）。
5. **場所によって行き先が合わない箇所の案**（警告 ・エラー ・LAN の警告 ・バックアップの状態 ・更新のお知らせ ほか）と `overrides` の案。**`hover-same-step`**（同じ文字列 ・親の要素の地）・**文字の hover の段**・**部品が既定の文字色を持つ所へ地だけを渡す所**の一覧。
6. **地と文字が別の要素に分かれている箇所**の一覧と直し方（`SearchableSelect` ・`UserSelectScreen` を含む）。
7. **段 (ii) の基準値**（E2E の件数を含む）。

---

## 4. 詳細仕様

### 4.1 置き換え

- `M50-02` ・`M50-03` と同じ進め方（対応表どおり ・地と文字を同じ要素で同時に ・接頭辞と動的に組み立てるクラスも対象 ・削除ボタンは `bg-destructive` ＋ `text-destructive-foreground`）。**`RECOLORED_SCOPE` に本サブの群を足す。**
- 場所で行き先が合わない所は `overrides`（場所 ・理由の鍵）。hover の差が消える所は `hover-same-step`（**地が親の要素にある形も目で拾う**）。**塗りの地があって組の `-foreground` の無い文字列**を置き換えの後に走査する（`E-896`）。

### 4.2 共通の部品

- `components/`（ui 以外）の部品は**全画面に出る**。直した後に、その部品が出る画面（§3.3-4 の一覧）で明るい配色の見え方が変わっていないことを確かめる。
- **`SearchableSelect`**＝地 ・文字 ・選ばれた行 ・候補の hover ・枠を同じ要素の組で。**`InfoMark`**＝ポップオーバーの文字を `popover-foreground` 系へ。**`UserSelectScreen`**＝箱の地と文字を同じ要素で。

### 4.3 `theme-init.js` のコメント

- `web/public/theme-init.js` の冒頭のコメントのうち「`scripts/check-browser-storage-keys.sh` の走査の外」の旨の 1 文を、今の扱い（走査に入っており、`DIRECT_ALLOW` で直の読み取りを許している）へ直す。**コードは変えない。** `theme-init.test.ts` が緑のまま。

### 4.4 共有のファイルの書き方（`M50-04` と並列のため）

- `overrides` ・`RECOLORED_SCOPE` は、**本サブの群の行をまとめて 1 か所（配列の末尾）に足す**（既存の行を並べ替えない）。
- `theme-color-map.test.ts` の下限は、**本サブの後の件数の下の切りのよい数**へ下げる。**後にマージする側（`M50-04` かもしれない）は、マージの後の件数で下げ直してから受理に出す**（`M52-overview` §4-9 と同じ型）。

### 4.5 破壊確認

1. 本サブの群の 1 ファイルに生の色のクラスを 1 つ戻すと、見張りが赤になる出力。
2. 暗い配色の E2E（§5）で、`SearchableSelect` の地を生の `bg-white` に戻すと赤になる出力（**`--- FAIL` の件数と `build failed` が無いことを両方見る**＝`E-884`）。
3. **必ず戻し、`git status --short` を貼る。** 壊すのは 1 か所ずつ。

---

## 5. テスト要件

| 対象 | テスト |
|---|---|
| 見張り | `RECOLORED_SCOPE` に群 ・下限（§4.4） |
| 部品 | 既存の部品のテストがクラス名を見ているなら追随する（**期待を変えたら理由を報告に書く**）・`theme-init.test.ts` が緑 |
| E2E | **暗い配色**で、**ユーザー選択画面 ・設定（各節のカード）・初回ウィザード ・他から引っ越し ・取込 ・コンボ一覧のキャラ選択のプルダウン（選んだ値）・インフォメーションボタンのポップオーバー**を開き、主な領域の背景の暗さと文字との比（AA）を計算後の色で確かめる（`web/e2e/m50-02-combo-dark.spec.ts` の判定を写す。**見る要素を中身で絞り、壊すと赤になるかを確かめる**＝`E-887`）。既存の spec は明るい配色のまま緑 |
| 床 | `check-ui-japanese-literals.sh` の印の無い行は 0 のまま |
| 全数 | **段 (ii)**（Go の全数 ・debug タグ ・Vitest ・E2E） |

---

## 6. レビュー観点（別ファイル参照）

機械レビューは `docs/instructions/reviews/M50-05-review-checklist.md` に従う。

---

## 7. 完了条件（Definition of Done）

### 7.1 機能要件

1. **§1.2-1〜4。** 本サブの群の生の色のクラスが 0 件（数えたコマンドの出力を貼る＝`E-873`）。
2. **§4.1 で足した例外の一覧**（場所 ・クラス ・行き先 ・理由）が報告にある。
3. **§4.5 の破壊確認がある。**
4. **開発者の手動確認**（開発のビルド＝`pnpm run dev`。ゲートが開く）＝(a) **明るい配色**で本サブの群の画面と、共通の部品が出る他の画面の見え方が大きく変わっていないこと ／ (b) **暗い配色**でユーザー選択 ・設定 ・ウィザード ・他から引っ越し ・取込 ・キャラ選択 ・インフォメーションボタンが読めること（白地に白 ・暗い地に暗い文字が無い。警告 ・エラーが見分けられる）。**製造は手動確認の前に、明るい ・暗いの両方の画面写真を開発者へ渡す**（撮り方は `M50-02` と同じ。リポジトリにはコミットしない）。結果を完了報告に記録する。

### 7.2 自己テスト結果（製造担当の責任範囲）

**段 (ii)**。**★テストの成否はコマンド自身の出力で判定し、出力を逐語で貼る**（`E-125`）。**貼って実行するコマンドは表ではなくコードブロックへ**（`E-126`）。**`go test` は `-count=1` を付ける。** **vitest の 1 回の実行は `pnpm test --run`（または `make test-web`）。** **段 (ii) の前に `pnpm install --frozen-lockfile`**（`E-849`）。

### 7.3 品質チェック

- `bash scripts/check-artifact-integrity.sh` を最初に、`check-*.sh` の全数（`check-ui-japanese-literals.sh` ・`check-browser-storage-keys.sh` ・`check-import-order.sh` ・`check-code-doc-refs.sh` を含む）。**未発行のサブを ID でコメントに書かない**（`E-889`）。

### 7.4 ドキュメント

- **`docs/progress/progress-log.md` への追記**（`AGENTS.md` §8）。
- **本サブで `docs/progress/` へ新規に作った報告書を `bash scripts/check-md-emphasis.sh <path>...` へ渡す**（`D-761`）。
- **設計伝達レポート**（`/design_handover_report`）を作る。**★§1 に＝前後の件数（群 ・全体）・§4.1 の例外の一覧 ・3 つの followup の部品の直し方 ・共通の部品が出る画面の一覧。§4 に＝ゲートを開けるサブの材料（残る生の色の出現〔ファイル ・クラス ・理由〕を今の HEAD で全数）。**
- **`docs-map.md` は再生成しない**（設計卓が行う＝`D-979`）。

### 7.5 完了報告

`docs/progress/M50-05-completion-report.md`。

---

## 8. 参照ドキュメント

| 文書（実パス） | 節 | 用途 |
|------|-----|------|
| `AGENTS.md` | §4 ・§5 | 規約 |
| `docs/design/05-screen-design.md` | §8.1 ・§5.1 ・§5.3 ・§5.16 | 配色 ・画面 |
| `docs/instructions/M50-overview.md` | §5.3〜§5.6 | 決定 ・申し送り |

---

## 9. 注意事項・判断に迷ったら

### 9.1 推測で進めてはいけない事項

- **`index.css` ・`tailwind.config.js` ・対応表の既定の行き先 ・`components/ui/` を変えること。**
- **`M50-04` の群を触ること。** `web/public/theme-init.js` のコメントの外を触ること。
- **ゲートを開けること ・書き出しの色 ・タグの色を変えること ・画面の文言を直書きすること。**

### 9.2 推測で進めてよい事項（その旨を明示）

- **`overrides` の鍵の名前 ・テストの名前。** **★「推測」と書く。**

### 9.3 不明事項発見時の対応 ・撤退条件

**原則は「進めて報告する」**（`roles-and-routing` 共通原則 1）。**★ただし §9.4 は開発者が決める**（Plan の承認で）。

**★撤退条件**（当たったら、実装を進めずに報告して止める）：

1. **意味の色が足りない**（既存のトークンのどれでも、明るい配色の見え方か暗い配色の AA が保てない所がある）。⇒ 箇所 ・案を報告に並べる（トークンの追加は設計卓が順を決める）。
2. **明るい配色の見え方が、手動確認 (a) で「大きく変わった」とされる箇所がある**（共通の部品が出る他の画面を含む）。⇒ 箇所 ・前後の写真 ・案を報告に並べる。

### 9.4 ★Plan で開発者に示し、決めてもらう点

1. **境界のページの振り分け**——§3.3-2 の一覧を示し、`D-1263` の形（(a) ページのファイルは主に描く群のサブ、中の部品はそれぞれの群）で振り分ける。**設計卓の推し＝(a)**。本サブは残りの群をすべて受け持つので、どの群にも入らないページ（ホーム ・ヘルスチェック等）は本サブに入れる。ただし指定ではない。

---

## 10. 完了後の次ステップ

- **設計卓が受理し**、followup `searchable-select-white-on-white-dark` ・`info-mark-popover-dark-text` ・`user-select-screen-white-dark` ・`theme-init-comment-says-outside-storage-check` を閉じる。`M50-04` と合わせて **`M50-06`（ゲートを開ける）を発行する**。

---

## 11. 開発者への確認事項

**§9.4 の 1 点**（Plan の承認で決める）・§9.3 の撤退条件に当たったときの判断 ・§7.1-4 の手動確認。

---

*以上、M50-05 製造指示書 v1.0.0。配置 `docs/instructions/M50-05-recolor-remaining-and-shared.md`。設定 ・ウィザード ・認証ほか残りの群と共通の部品の生の色のクラスを意味の色へ置き換える。*
