# 設計伝達レポート（例外レポート） — `M48-04`（設定画面の整理）

| 項目 | 内容 |
|---|---|
| **対象** | **親チャット（設計卓）** |
| **発信** | 製造担当 Claude Code（2026-09-27。`/ipf M48-04` と同じセッションの中で作成 ／ **改訂①（2026-09-27）＝開発者の手動確認の結果を受けて、プリセット管理へのリンクを消した**（§1-2・§3-1・§4-6） ／ **改訂②（2026-09-27）＝開発者が追補を確認した。初回案内は据え置きと裁定された**（§3-1・§4-6）） |
| **指示書** | `docs/instructions/M48-04-settings-screen-tidy.md` **v1.0.0** ／ `docs/change-notes/CHANGE-251-notification.md` v1.0.0 |
| **実装コミット** | ブランチ `claude/admiring-bohr-0u9kzh` ／ 着手基点 `bab3ca8`。本レポートの前までのコミットは 5 本（`b5030a0` 〜 `3ec06cc`）。改訂①の追補は `a35d606`。**push 済み**（本レポートのコミットも push する） |
| **関連** | 完了報告 `docs/progress/M48-04-completion-report.md` ／ レビュー `docs/progress/m48-04-review.md` |
| **レビュー集計** | **高 0 / 中 0 / 低 5 ＝ 全 5 件 ・ 採用 2 / 不採用 3（低-3・低-4・低-5）・「高」の不採用 0 件・再レビューの往復 0 回（上限 2）** |
| **CHANGE / マイグレ / 依存** | **CHANGE 0 本（`CHANGE-251` は起票済みを使った）／ マイグレ 0 本 ／ 新規依存 0 件** ／ `docs/design/`・`followup-backlog.md`・`docs-map.md` の差分 0 |
| **Plan の承認** | 開発者が 2026-09-27 に承認。§9.4 の 2 点は AskUserQuestion で選ばれた。**§9.4-1＝「隣へ移す（推奨）」**、**§9.4-2＝「2 行に分ける（推奨）」**。最初の問いを英語で出してしまい、日本語で出し直して得た回答である。**★§9.4-1 は手動確認の後に開発者が「消す」へ変えた（改訂①・§3-1）** |

本書は **①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題** に絞る。指示書どおりに実装した部分は割愛する。

- **★§2 は 0 件。**
- **★最重要は次の 2 つである。**
  - §1-1：応答の欄 `logging.resolvedFile`。`DES-002` §4.2 の as-built である。
  - §1-2：画面の節は 6 から 4 になった。`DES-005` §5.16 の as-built である。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 `GET /api/config` ・`PUT /api/config` の `logging.resolvedFile`（CHANGE-251 d）

- **欄**：`logging.resolvedFile`（string・常に出る）。
  - `logging.file` を、ログの書き込み側（`internal/infra/log/log.go:54` の `Init`）と**同じ `config.ResolveAppPath`** で解決した絶対パスである。
  - 基準は実行ファイルの置き場で、`go run` と `go test` のときだけ作業ディレクトリになる。
  - 実装：`internal/api/config/handler.go` の `resolveLogFile`。`toConfigResponse` から呼ぶため、GET と PUT の両方の応答に載る。
- **応答の実 DTO**（`json.MarshalIndent(toConfigResponse(appconfig.Default(), …).Logging)` の出力。`go test` の中で出したため基準は作業ディレクトリである）：

```json
{
  "level": "info",
  "file": "logs/tacpendium.log",
  "resolvedFile": "/home/user/combomgr/internal/api/config/logs/tacpendium.log",
  "maxSizeMb": 10,
  "maxBackups": 5,
  "maxAgeDays": 30
}
```

  設定の値が空のとき：

```json
{
  "level": "info",
  "file": "",
  "resolvedFile": "",
  "maxSizeMb": 10,
  "maxBackups": 5,
  "maxAgeDays": 30
}
```

- **解決に失敗したとき**：絶対パスにならなければ `""` を返し、画面は `logging.file` へ戻す。
- **エラー契約**：**変えていない**。欄を足しただけで、状況とステータスの対応は着手前と同じである。
- **持たせなかった分岐**：
  - **PUT の本文では受け取らない**：`UpdateConfigRequest` に欄が無く、捨てられる。`TestHandler_Update_LoggingResolvedFile_NotWrittenBack` が、本文に `resolvedFile` を書いてもサービスへ渡る `logging.file` が nil であることを固定している。
  - **`cfg` と `config.toml` へは書き戻さない**（`D-1014`・`basedir.go:58-61` の注記）。
  - **起動時の値は覚えない**。ログの書き込み先は起動時に一度だけ決まる。`logging.file` を PUT で変えた直後の再起動待ち（`restartRequired`）の間は、本欄は新しい設定の値が指す先を返し、実際の書き込み先と一致しない。画面にこの欄を変える操作は無いので、API を直接叩いたときだけ起きる（レビュー 低-1。godoc と注記にこの幅を書いた）。
- 根拠：`handler_test.go` の `TestHandler_Get_LoggingResolvedFile_RelativeBecomesAbsolute` ／ `_AbsoluteIsVerbatim` ／ `_EmptyWhenUnresolvable` ／ `TestHandler_Update_LoggingResolvedFile_NotWrittenBack`。
  - 破壊確認：解決せずに設定の値を返すよう壊すと、赤は狙った 2 本だけになる（完了報告 §5.2）。
  - E2E：`web/e2e/m48-04-settings-tidy.spec.ts` の 1 本目が、画面のパスのファイルが実在し、リクエストで書き足されることを見る（指示書 §7.1-2）。
- ⇒ **`DES-002` §4.2** の設定の API の行に、`logging.resolvedFile`（表示専用・解決できないときは空・PUT では受け取らない・再起動待ちの間は実際の書き込み先と一致しない）を明文化してほしい。

### §1-2 設定画面の as-built（CHANGE-251 a・b・c）

- **節の並び**：基本 ／ ユーザー ／ ネットワーク ／ データ の **4 つ**。
  - 「5. プリセット管理へのリンク」と「6. 詳細」は無くなった。
  - 消した部品：`SettingsSectionPresetLink` ・`SettingsSectionDetails` ・`OnboardingGuideDialog`。
- **先頭の表示**（節の前・新部品 `SettingsHeaderInfo`）：小さい灰色の文字で 2 行を出す。
  - 1 行目「バージョン: x.y.z」。値は今までどおり `GET /api/health` から取る。
  - 2 行目「ログファイル: <resolvedFile。空なら file>」。パスは `break-all` で折り返し、選択できる通常の文字である。
  - testid は `settings-info` ・`settings-info-version` ・`settings-info-log-file`。
- **プリセット管理への導線**：**設定画面には置かない**（改訂①）。「1. 基本」のデフォルトプリセットの行は M48-04 の前の形（見出しだけ）に戻った。testid `settings-goto-presets` は無くなった。
  - **★画面外への `Link` は 0 件になった。⇒ §5.16 冒頭の注記「画面外への `Link` は `/presets` の 1 件のみ」（`M38-02` の走査）は失効する。**
  - プリセット管理へは、ヘッダのナビ（PC のナビ ・スマホのシート）とホームのボタンから行く。E2E `m48-04-settings-tidy.spec.ts` の 2 本目がヘッダから `/presets` へ移れることを見る。
  - 経緯：Plan では「隣へ移す」を選び、一度そう実装した。手動確認の後に開発者が「ちょっとスクロールすればすぐプリセット管理をヘッダから選べるのでやっぱりいらない」と判断し、消した。
- **初回ガイド**：設定画面から消した。ホームの `OnboardingBanner` と既読の印 `onboarding-seen-v1` は変えていない。
- **i18n**：キーを次のとおり入れ替えた。`ja` と `en` のキー数はどちらも 982 で一致している（改訂①の後）。
  - 消したもの：`settings.presetLink.*` と `settings.details.*`
  - 足したもの：`settings.info.version` ・`settings.info.logFile`（`settings.basic.goToPresets` は一度足したが、改訂①で消した）
- ⇒ **`DES-005` §5.16** の項目一覧を上の 4 節と先頭の 2 行へ直し、冒頭の `Link` の注記を「0 件」へ直してほしい。「6. 詳細」の `CHANGE-059` / `M15-06`（「初回ガイドを見る」はいつでも呼び出し可）は、設定の側だけが撤回された。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 開発者の回答 | 実装 |
|---|---|---|
| §9.4-1 プリセット管理のボタン | 「隣へ移す（推奨）」 | §1-2 |
| §9.4-2 先頭の表示の置き方 | 「2 行に分ける（推奨）」 | §1-2 |
| **§9.4-1 の変更（改訂①・手動確認の後）** | 「プリセット管理へ遷移するボタンですが、やはり削除してください。ちょっとスクロールすればすぐプリセット管理をヘッダから選べるのでやっぱりいらないです。」 | リンクを消した（`a35d606`）。**§9.4-1 は「消す」が最終の選択である** |
| **手動確認のその他（改訂①）** | 「他は問題ない挙動でした。」 | ログのパスは、配布物の置き方（実行ファイルの置き場を基準にする経路。E2E では通らない）でも一致した |
| **追補の確認（改訂②）** | 「修正確認も取れました。」 | プリセット管理へのリンクを消した後の画面を、開発者が確かめた。手動確認の範囲で未解消の項目は無い |
| **初回案内（改訂②）** | 「そのままで大丈夫です。」 | **据え置き**。PC では出ないままとし、コードには触れない（§4-6） |

### 3-2 推測で進めた点（指示書 §9.2 の範囲）

- 欄の名前 `resolvedFile`、i18n のキーの名前、先頭の表示の語（「バージョン」「ログファイル」）。
- 解決に失敗したときの形（空文字を返し、画面は設定の値へ戻す）。指示書 §4.1 の例の 2 つ目である。

## §4 設計担当が未把握の残課題・申し送り

- **§4-1 操作説明書の失効**：`docs/usermanual/tacpendium-readme.html:1031` の「読み返したいときは 設定 の「初回ガイドを見る」からいつでも開けます」は、本サブで失効した。
  - 設定画面の節の並び（「プリセット管理」「詳細情報」の節が無くなった）と、先頭の 2 行も説明書へ反映が要る。
  - 本サブは `docs/usermanual/` を書き換えていない（指示書 §4.5）。
  - **新規登録の候補**：スラッグ `usermanual-settings-onboarding-guide-stale`。割付の候補は、操作説明書を次に直すサブ。
- **§4-2 `DES-005` §5.16 の「スマホはアコーディオン折りたたみ」は実体と違う**：本サブの前から、実装にアコーディオンは無い（節は縦に積んだ `section`）。
  - 本サブの先頭の表示は、幅 375 で横のはみ出しが 0 であることを E2E で確かめた。
  - ⇒ 設計書の記述を実体へ合わせるか、アコーディオンを作るかは設計卓の判断である。
- **§4-3 DB のパスの表示も、解決する前の設定の値である**（指示書 §3.3-3 の事実。直していない）。
  - 画面は `database.path` を出し、既定では空なので `(default)` と出る。
  - 実際の置き場は `internal/infra/db/db.go` の `ResolveDBPath` と `main` の `prepareDataDir` が決める。空なら OS のデータフォルダを使い、値が書いてあればそのまま使う。
  - `ResolveAppPath` を通らないため、相対の値は作業ディレクトリを基準に開かれる。ログと同じ型の表示の問題である。
  - 新規登録の候補：スラッグ `settings-db-path-shows-unresolved-value`。割付の候補は未定（開発者は「直す」と言っていない）。
- **§4-4 自動生成の文書に消した部品が残っている**：`docs/handover/code-facts.md:120` に `SettingsSectionDetails` の行がある。次の再生成（`/rcf`）で消える。
- **§4-5 `docs/design/testid-convention.md`**：本サブで足した testid は `settings-info` ・`settings-info-version` ・`settings-info-log-file` である。`settings-goto-presets` は改訂①で無くなった（同書の一覧には元から載っていない）。載せるかどうかは設計卓の判断である。
- **§4-6 ホームの初回案内は PC では一度も出ない（改訂①・M48-04 の変更によるものではない）**：開発者の手動確認で「シークレットウィンドウでも出ない ／ `onboarding-seen-v1` が見当たらない」と報告された。
  - 何が起きるか：`OnboardingBanner` はホーム画面 `HomePage`（`pages/HomePage.tsx:36`）にしか無い。`App.tsx:33-34` は幅 640px 以上で `/` を `/combos` へ転送する。**⇒ PC ではホームが描かれず、案内は出ない。** スマホの幅でだけ出る。
  - `onboarding-seen-v1` は閉じたときに初めて書かれるキーであり、未読のときに無いのは正常である。
  - `OnboardingBanner.tsx` ・`HomePage.tsx` ・`App.tsx` の差分は `bab3ca8` から 0 である。
  - 開発者の言葉：「そもそもあんまり役に立たない案内だったのでこのまま消えているならそれでもいいです」。**⇒ 消す指示ではないため、本サブでは触れていない**（指示書 §1.3 でホームの自動表示は範囲外）。
  - **★改訂②＝開発者の裁定は「そのままで大丈夫です」（据え置き）。⇒ 対応は不要である。**
  - **記録の候補**：スラッグ `home-onboarding-banner-hidden-on-pc`。状態は「開発者が据え置きと裁定・対応不要」とする。起票するかどうかは設計卓に任せる。案内をスマホでも消す、あるいは PC でも出すと後で決めたときは、`onboarding-seen-v1` の台帳の行と `CHANGE-059` に触れることになる。
- **レビュー低指摘の繰越**（不採用 3 件）：
  - 低-3：着手時の E2E の基準値が無い。着手直後に裏で回した `make e2e` が、編集中の Go のファイルでコンパイルに落ちた。取り直すには許可されていない git 操作が要る。完了時の全数（418 passed ／ 失敗 0）で代えた。
  - 低-4：上の §4-4 と同じ。
  - 低-5：§9.4 の撮影の代わりに、文字の見取り図で選んでもらった。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat bab3ca8 -- migrations/ docs/design/ docs/handover/followup-backlog.md go.mod web/package.json` は空である。
- `web/src/features/onboarding/OnboardingBanner.tsx` ・`onboarding-storage.ts` ・`pages/HomePage.tsx` の差分は 0。`OnboardingBanner.test.tsx` ・`HomePage.test.tsx` は無変更で緑。
- `web/src/features/config/SettingsSectionData.tsx`（バックアップ ・リストア）の差分は 0。`web/src/App.tsx` の差分は 0。`m42-03-backup-restore.spec.ts` は緑。
- `internal/service/config/`（設定ファイルの読み書き）の差分は 0。

## §6 CHANGE 起票のたたき台

- 新しい CHANGE は要らない見込み。`CHANGE-251` の反映の際に、§1-1（`DES-002` §4.2）と §1-2（`DES-005` §5.16）を as-built として取り込めば足りる。
- マイグレは作っていない。
- 番号は起票時に registry で採番する。

## §7 教訓（retrospective 行き）

親はこの節を読まなくてよい。宛先は設計担当による `retrospective-log` へのバッチ反映である。

- **着手時の E2E の基準値を裏で回している間は、Go のファイルを編集しない。** E2E のバックエンドは `go run` で起動するため、編集中のファイルがコンパイルに入り、基準値が取れなくなる。基準値は前景で回し終えてから編集に入る。取れなかった基準値は、許可された git 操作だけでは取り直せない。

---

*以上。*
