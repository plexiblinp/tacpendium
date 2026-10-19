# M49-02 レビュー報告書

| 項目 | 内容 |
|------|------|
| 対象 | M49-02（更新通知。アプリが初めて外へ通信する） |
| 指示書 | `docs/instructions/M49-02-update-notification.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M49-02-review-checklist.md` v1.0.0 |
| 差分 | `git diff ffe92bd HEAD`（HEAD＝`b49b228`。7 コミット・49 ファイル・+2871 / -9） |
| レビュー日 | 2026-10-02 |

## 総評

最重要ゲートの 5 点はすべてコードとテストの両方で満たされている。(1) 外へ送るのは本文もクエリも無い GET だけで、`Authorization` と Cookie は送らず、User-Agent に版も載せない。(2) 問い合わせるのはサーバだけである。(3) 起動時の失敗はログだけに残し、手動の失敗は原因を返す。(4) 切ると問い合わせは 0 回。(5) Go のテストも E2E も偽の GitHub に向いている。§6 の重大な問題は 0 件である。サービス・API・告知ファイル・画面はゲーム更新の型によく揃っている。破壊確認（D1・D2）もあり、テストの設計は堅い。

指摘の中心は、文書とコメントが実装と食い違っている点である。E2E の webServer の注記は「debug ビルドとの差分はルートの登録だけ」と書いたまま残っているが、本サブが問い合わせ先の差し替えの口を足したため、もう正しくない。また README の見出しの差し込み位置が、ダウンロード手順の段落を分断している。

## 設計準拠性レビュー結果

### §1 サーバの確認

| 項目 | 評価 | 所見 |
|---|---|---|
| 問い合わせるのがサーバだけで、画面のコードに外部のホストへの要求が無い | ◎ | `web/src/features/app-update/api.ts` が呼ぶのは自分のサーバの `/api/notices/app-update` 系だけ。外部の URL は `ReleasePageLink` の `<a href>` にしか無い（利用者がクリックしたときに開くページへのリンクであり、アプリからの要求ではない） |
| 取得先が `plexiblinp/tacpendium` の `releases/latest`・User-Agent が在る・認証の情報を送らない | ◎ | `service.go:36` の `DefaultEndpoint`、`:300-302` のヘッダ 3 つ。Jar は持たない。`TestRequest_SendsOnlyTheVersionQuery` がヘッダを許可リストで固定している（想定外のヘッダを検出する形）。E2E test 3 も実際の要求で確かめている |
| 起動を待たせない・タイムアウト・プロキシは環境変数に従う | ◎ | `main.go` で待ち受けの直前に goroutine を起こし、周回の終わりで cancel する。`http.Client.Timeout` は 10 秒。Transport は `http.DefaultTransport` の複製（`ProxyFromEnvironment`）。応答は 1 MiB で打ち切る |
| 比べ方（`v` を外す・SemVer の順・新しいときだけ・読めない文字列はログ）がテストで固定されている | ◎ | `TestIsNewer`（`0.10.0`/`0.9.0`・rc・dev・ビルドメタデータ）と `TestIsNewer_Unreadable`。緩さが少しある（低-4） |
| 自動の確認の失敗は画面向けの状態に出ずログに残る・手動の失敗は理由が出る | ◎ | `TestCheckOnStartup_FailureGoesOnlyToLog`（状態に出ないこと、ログに `rate_limited` が残ること、呼ばれた回数 1）と、API 層の `TestAppUpdate_CheckFailureReturnsReason`。バナーは状態の取得に失敗したときも何も出さない |

### §2 この版は知らせない・切る

| 項目 | 評価 | 所見 |
|---|---|---|
| 告知ファイルに版を持ち、同じ版のあいだは出ず、新しい版で出る（在る条件・無い条件の両方） | ◎ | `TestDismiss_HiddenWhileSameVersion_ShownOnNewer` が、同じ版・新しい版・再起動の後（別のサービスのインスタンス）の 3 つを確かめている。版はクライアントから受けない（postpone と同じ型） |
| 切ると問い合わせが 0 回（偽の GitHub が呼ばれない）・`config.toml.example` に項目と説明 | ◎ | `TestDisabled_NoRequests`（`calls == 0`）と `TestAppUpdate_Disabled`。`config.toml.example` に `[update_check]` と説明を足している。項目の無い既存の `config.toml` が既定の true になることは `TestLoad_UpdateCheck` が固定している |
| ブラウザの保存・DB を使っていない | ◎ | どちらも使っていない。`check-browser-storage-keys.sh` は EXIT=0（自分で実行して確かめた） |

### §3 画面・文言

| 項目 | 評価 | 所見 |
|---|---|---|
| 設定画面の版の横と、§9.4-1 で選んだ面のバナーに出て、公式のページを別のタブで開ける | ◎ | `AppUpdateVersionNote` は版の行の中に入る。`AppUpdateBanner` は `HomePage` と `ComboListPage` の 2 か所で、並びは 移行告知 → ゲーム更新 → 更新通知（承認された内容どおり）。リンクは `target="_blank" rel="noopener noreferrer"` で、E2E が属性まで確かめている |
| 文言が §9.4-2 で開発者が選んだものである・`ja.json`/`en.json` の両方にある | ○ | 両言語にキー 15 個がそろっている。ただし完了報告 §1 は回答「案のとおり (推奨)」を引いているだけで、**承認された案の文面を載せていない**。⇒ 実装した文言が承認された案と同じかを照合できない（中-4。**不明: 承認された文言と実装の一致は判断できない**） |
| 利用者向けの文言が M42 の条件に合う | ○ | 原因ごとの手順（接続を確かめる・1 時間待つ・公式ページ）があり、問い合わせを促していない。README で `config.toml` の編集を求めているのは、指示書 §4.4（切り方）が求める記述なので許容範囲。ただし再起動が要ることが README に書かれていない（中-3） |

### §4 文書・否定形確認

| 項目 | 評価 | 所見 |
|---|---|---|
| README（日英）・`dist-readme.txt`・操作説明書に、知らせること・GitHub へ問い合わせること・切り方・この版から知らせることがある | ○ | 4 点ともある。ただし README の見出しの差し込み位置が、既存の段落の指す先を壊している（中-1）。README・説明書には再起動の要否の記述が無い（中-3） |
| 指示書 §4.5 の走査結果があり、残したものに理由がある | ◎ | 完了報告 §6 に grep の式・当たり・残す理由がある。「インターネットへ直接公開しない」を入ってくる通信の話として残したのは、指示書のとおり |

### §5 テスト・ドキュメント・進捗ログ

| 項目 | 評価 | 所見 |
|---|---|---|
| 指示書 §5 の表の全行にテストがある・本物の GitHub へ通信するテストが無い | ◎ | 完了報告 §5.2 の対応表をコードで確かめた。実バイナリを起こすテスト 2 本と `check-release-version.sh` は確認を切っている。本番ビルドには差し替えの口が無いことも、`updatecheck_endpoint_release_test.go` が固定している |
| 段 (ii) の全数の結果がコマンド自身の出力で貼られている・E2E の基準値が前景で採られている | ○ | §5.4 に `make test-go-debug`・`make test-go`（`!debug` を触ったため）・`make test-web`・`make e2e` があり、それぞれ `EXIT=` と失敗件数がある。基準値（456 passed）は前景で採っている（§5.1）。ただし最後のコミット `0681600` は段 (ii) の後に足したもので、§5.6 で回し直すと本人が明記している。レビュー側では `go test ./cmd/tacpendium/`（非 debug と debug の両方）・`./internal/service/appupdate/`・`./internal/api/notice/`・`./internal/infra/datadir/`・`./internal/config/` と、関係する Vitest 2 ファイル（18 件）を回し、すべて ok / passed を確かめた |
| 完了報告に Plan の承認（§9.4 の 2 点）が引用されている | ○ | 2 点の回答は逐語で引かれている。文言の案の中身は引かれていない（中-4） |
| `progress-log.md` へ索引行が追記され、`followup-backlog.md`・`docs/design/` を編集していない | 判定保留 / ◎ | `git diff --stat ffe92bd -- docs/handover docs/design go.mod go.sum web/package.json migrations .github` の出力は空（禁止されている面に変更は無い）。`progress-log.md` の M49-02 の行は**まだ無い**が、完了報告 §8 が Phase D で行うと書いているため、本レビューの時点では判定しない |
| 設計伝達レポートの §1 と §4 | 判定保留 | まだ作られていない（Phase D）。**§1 には、高-1 で挙げた SUPP-001 の「debug ルートの登録だけ」の記述の扱いも載せること** |

**§6 重大の判定**: 0 件である。外へ送るのは版の問い合わせだけで、画面から外へ出る経路は無い。切ると 0 回で、失敗の出し分けは決定 #9 のとおり。本物の GitHub へ通信するテストは無い。新規依存・スキーマ・`docs/design/`・`followup-backlog.md`・`go.mod`・`web/package.json` に変更は無く、Plan の決定（2 か所・並び）とも一致している。

**`git diff --stat ffe92bd` の deletions の点検（E-225）**: 新規ファイルに deletions は無い。deletions を持つのは既存ファイル 5 本（`signal_unix_test.go`・`version_ldflags_test.go`・`check-release-version.sh`・`SettingsHeaderInfo.test.tsx`・`ComboListPage.tsx`）で、diff を読んだところ、すべて行の置き換えである。消えたテストケースは無い（`SettingsHeaderInfo.test.tsx` の「2 行」の主張は「3 行」に改められ、先頭が版で最後がログであることは保たれている）。

## 設計準拠性以外の指摘事項

- **コメントが古いまま（高-1）**: `web/playwright.config.ts:150-151`「差分は internal/api/debug の 5 ルートの登録だけであり、本番コードの経路は同一である」。本サブが `cmd/tacpendium/updatecheck_endpoint_debug.go`（debug ビルドでだけ問い合わせ先を環境変数で差し替える口）を足したため、E2E のバックエンドは**ルートの登録ではない点でも**本番と違う経路を通るようになった。しかも本サブは同じ webServer のブロック（14 行下）に `TACPENDIUM_UPDATE_CHECK_URL` を書き足しており、注記を直す機会があった。ルートの数も今は 8 本である。同じ主張は `docs/design/supp-001-detailed-design.md:803`（「debug ルート 6 本の登録だけ」）にもある。
- **コメントが実装と違う（中-2）**: `web/src/constants/api-error.ts:104`「本コードを受け取るのは設定を変えた直後の再起動待ちの間だけである」。`enabled` は `appupdate.New` で起動時の config から固定される（`runOnce` が周回ごとに `config.Load` し直す）。⇒ 再起動待ちの間、サーバは古い値のまま `enabled` を返すため 409 は出ない。409 が出るのは、**再起動の後**に、画面が古いキャッシュ（enabled=true）を持ったまま押したとき（または API を直接呼んだとき）である。
- **セキュリティ（低-1）**: `releasePage`（`internal/service/appupdate/service.go:331-336`）は前方一致だけで判定しており、パスを正規化していない。`https://github.com/plexiblinp/tacpendium/releases/../../other/repo` は通り、ブラウザは別のリポとして開く。取得元は TLS 越しの api.github.com なので実際のリスクは低いが、`:41-42` の注記が言う「別のリポを指していたら使わず」は実装より強い主張になっている。
- **外への通信の量（低-2）**: `POST /api/notices/app-update/check` には、サーバ側に同時実行の抑止も間隔の下限も無い。ボタンは押している間 disabled になるが、LAN の複数の端末や複数のタブからは並行に何度でも外へ出られる。認証なしの上限（IP ごとに 60 回／時）を使い切ると、以降の手動の確認と、アプリ内リストアの再起動のたびに回る起動時の確認が `rate_limited` になる。決定 #1 の理由（「上限に数えられるのが 1 か所」）からすると、サーバ側で 1 本にまとめる余地がある。
- **列挙の同期（低-5）**: `FailureKind` は `internal/service/appupdate` に定義されているため、`check-enum-sync.sh` の対象（`internal/model`）から外れる。`web/src/constants/app-update.ts` の注記は先例（`constants/backup.ts`）を挙げて自覚しているが、Go と TS の値のずれを機械で検出する手段が無い。
- 規約の検査: `check-artifact-integrity`・`check-import-order`・`check-enum-sync`・`check-browser-storage-keys`・`check-md-emphasis` はいずれも EXIT=0（レビュー側で実行した）。`check-enum-sync` の (3) は WARN 29 件（ベースライン 28 件）だが、29 件の中に本サブの値（`update_check_disabled`・`unreachable` 等）は無い。完了報告の「着手基点でも 29 件」という主張と矛盾しない（着手基点での再実行は、`git archive` の展開先が git リポジトリではないため検査が EXIT=2 で止まり、レビュー側では再現できなかった）。`tsc --noEmit` は出力なしで終了した。

## 推奨修正（優先度別）

- 高（M49完了前に修正必須）:
  - **高-1** `web/playwright.config.ts:150-151` — 「差分は internal/api/debug の 5 ルートの登録だけであり、本番コードの経路は同一である」が、本サブの差し替えの口（`cmd/tacpendium/updatecheck_endpoint_debug.go`）で正しくなくなった。数を持たない形に書き直す。例:「差分は (1) `internal/api/debug` のルートの登録と、(2) 更新通知の問い合わせ先を `TACPENDIUM_UPDATE_CHECK_URL` で差し替える口（M49-02）の 2 つであり、それ以外の本番コードの経路は同一である」。あわせて、`docs/design/supp-001-detailed-design.md:803` の同じ主張（「debug ルート 6 本の登録だけ」）を設計伝達レポート §1 に載せ、`CHANGE-261` の反映で設計卓が直せるようにする（設計書は製造が直さない）。
- 中（M50着手と並行可）:
  - **中-1** `README.md:70-74`・`README.en.md:70-74` — 「### 更新のお知らせ」を、ダウンロード手順と「macOS 版…も同じ欄にあります」の段落の**間**に差し込んだため、「同じ欄」（Assets の欄）の段落が更新通知の見出しの下に入り、指す先を失っている。新しい節を macOS/Linux の段落の後ろ（「### 警告が出たとき」の直前）へ移す。
  - **中-2** `web/src/constants/api-error.ts:102-104` — 「本コードを受け取るのは設定を変えた直後の再起動待ちの間だけ」は誤り（上の「設計準拠性以外」を参照）。「`config.toml` で切って起動し直した後に、画面が古い状態のまま押したとき（または API を直接呼んだとき）だけである」と直す。※最初から誤っていた記述なので、今回の較正の対象（失効した記述）には当たらない。そのため中に置いたが、検出できる経路が人の目だけという性質は同じである。
  - **中-3** `README.md:72`・`README.en.md:72`・`README.txt:226-230`・`docs/usermanual/dist-readme.txt:226-230` — 切り方の記述に「書いてアプリを起動し直してください」が無い。`enabled` は起動時にだけ読まれるので、起動したまま書き換えた利用者には、再起動するまで「今すぐ確かめる」が見え、押せば問い合わせる。操作説明書（`tacpendium-readme.html`）には「起動し直します」があり、文書の間でも食い違っている。4 つの文書にそろえて足す（`check-dist-readme.sh` の都合で、`README.txt` と `dist-readme.txt` は同じ文面にする）。
  - **中-4** `docs/progress/M49-02-completion-report.md` §1 — §9.4-2 の回答「案のとおり (推奨)」だけを引いており、**承認された案の文面（設定画面の横・バナー・結果・失敗ごと・オフの表示・README の段落）が載っていない**。そのため、実装した i18n の文言と承認された内容を照合できない。Phase C の取り込みのときに、Plan で示した文言の表を §1 に逐語で載せる（または Plan の該当部分を引く）。
- 低（将来対応）:
  - **低-1** `internal/service/appupdate/service.go:331-336`（`releasePage`）— `url.Parse` で解析し、`Scheme == "https"`・`Host == "github.com"`・`path.Clean(u.Path)` が `/plexiblinp/tacpendium/releases/` で始まること、で判定する。`TestCheckNow_ForeignReleaseURLIsReplaced` に `…/releases/../../other/repo` のケースを足す。
  - **低-2** `internal/service/appupdate/service.go:204-217`（`CheckNow`）— 実行中の問い合わせを共有する（singleflight 相当を sync で自前に書く）か、直前の結果から数十秒以内なら再利用する。新規依存は足さない。
  - **低-3** `internal/service/appupdate/service.go:279` — 「読めない版は『新しい版は無い』と同じに扱う」と「前の結果も上書きしない」が並んでいるが、前の結果が「新しい版がある」なら、それが残る。「今回の結果は採らない（前に成功した結果があればそれを保つ）」と書き分ける。
  - **低-4** `internal/service/appupdate/semver.go:26`・`:51-56` — `vV1.2.3` を受け付ける（`TrimPrefix` を 2 段で掛けている）。前リリースの識別子について、数字の先頭の 0 も、`[0-9A-Za-z-]` 以外の文字も拒まない。害は無いが SemVer 2.0 より緩い。あわせて、**今の版**が読めない（独自の `APP_VERSION`）ときも手動の確認が `bad_response`（「応答がおかしい」）になり、原因が手元にあるのに外の事情として出る。ログの文言で区別しておくと調べやすい。
  - **低-5** `web/src/constants/app-update.ts:1-6` と `internal/service/appupdate/service.go:59-68` — `FailureKind` の 3 値を両側で固定するテストを置く（例: Go 側で値の一覧を golden として持つ、または Vitest 側でサーバの値を書き写したリテラルと突き合わせる）。もしくは `internal/model` に移して `check-enum-sync.sh` の対象にする。

## 良かった点

- **「送るもの」を許可リストで固定している**（`TestRequest_SendsOnlyTheVersionQuery`）。禁止するヘッダを並べるのではなく、許したヘッダの外に出たら赤くなる形なので、将来ヘッダを足した変更も検出できる。さらに、破壊確認 D2（`Authorization` を足すと赤くなる）で実際に効くことを示している。
- **本番のバイナリから問い合わせ先を変えられない**ことを、build タグで分けたうえでテストでも固定した（`updatecheck_endpoint_release_test.go`）。E2E のために作った口が本番に漏れる経路を、構造で閉じている。
- **実バイナリを起こすテスト・スクリプトを洗い出し、確認を切った**（`version_ldflags_test.go`・`signal_unix_test.go`・`check-release-version.sh`）。「テストが本物の GitHub へ通信しない」を、新規のテストだけでなく既存の経路まで当てはめている。
- **失敗で前の成功を消さない**こと、**「知らせない」の版をクライアントから受けない**こと、**応答の `html_url` を固定の範囲でだけ使う**こと。いずれも外から来たものを信用しすぎない判断であり、それぞれにテストがある。
- **E2E の後片付け**（偽を今の版に戻して確かめ直し、記録を消し、最後に 404 へ戻す）で、共有のサーバの状態が他の spec に漏れないようにしている。偽の既定を 404（静かな失敗）にしたのも、他の spec にバナーを出さない工夫として的確である。
- 「推測で決めたこと」（§9）を表にして理由を添えており、Plan の承認で確定したことも明記している。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 本物の GitHub への問い合わせ（Windows の配布物・社内のネットワーク・オフライン）は確かめていない（チェックリスト N-6。開発者の手動確認）。
- E2E の全数と `make test-web` の全数は、レビュー側では回していない（完了報告 §5.4 の記録に依る）。レビュー側で回したのは、関係する Go のパッケージ（非 debug と debug）と、関係する Vitest 2 ファイルだけである。
- `progress-log.md` の索引行と設計伝達レポートは Phase D の手番であり、本レビューの時点では存在しないため判定を保留した。
- 不明: 承認された文言の案（§9.4-2）と実装した文言が一致しているかは、完了報告に案の文面が無いため判断できない（中-4）。

## 取り込み結果（自動トリアージ）

取り込みのコミット＝`724dd81`（中-4 は完了報告の更新で対応）。**「高」の不採用は 0 件。**

| ID | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 | **採用** | `web/playwright.config.ts` の注記を「(1) debug ルートの登録 ＋ (2) 問い合わせ先の差し替えの口（M49-02）の 2 つ」へ直した（数を持たない形）。**`SUPP-001` §4.4 付近（`:803`）の「debug ルート 6 本の登録だけ」は設計書なので製造は直さない**。設計伝達レポート §1 に載せた |
| 中-1 | **採用** | `README.md` ・`README.en.md` の「更新のお知らせ」の節を macOS/Linux の段落の後ろ（「警告が出たとき」の直前）へ移した |
| 中-2 | **採用** | `web/src/constants/api-error.ts` の注記を「切って起動し直した後に、古い状態のままの画面から押したとき（または API を直接呼んだとき）だけ」へ直した |
| 中-3 | **採用** | `README.md` ・`README.en.md` ・`dist-readme.txt`（→ `README.txt` を `check-dist-readme.sh --write` で再生成）に「書いて、アプリを起動し直してください」を足した。**承認された文言からの変更はこの 1 句だけ**（事実の補い。操作説明書と揃えた） |
| 中-4 | **採用** | 完了報告 §1 に、Plan で示し承認された文言の表を逐語で載せた |
| 低-1 | **採用** | `releasePage` を `url.Parse` ＋ `https` ・`github.com` ・`path.Clean` 済みのパスが `/plexiblinp/tacpendium/releases/` で始まる、で判定。`TestCheckNow_ForeignReleaseURLIsReplaced` に `../` ・`%2e%2e` ・http ・userinfo ・似たホスト ・`javascript:` の 7 例 |
| 低-2 | **不採用** | 「今すぐ確かめる」は押している間ボタンが押せない（`disabled={check.isPending}`）。手で押す速さでは GitHub の認証なしの上限（IP ごとに 1 時間 60 回）にほぼ届かない。届いても「回数の上限」の文言で原因と待ち時間を出す。⇒ 抑止の仕組み（共有 ・時間窓）を足す複雑さに見合わない。将来、定期の確認を足すときに見直す |
| 低-3 | **採用** | コメントを「読めない版は知らせない ／ 今回の結果は採らない（前に成功した結果があれば、それを保つ）」へ書き分けた |
| 低-4 | **採用** | `vV` の 2 段剥がしをやめ（`trimV`）、前リリースの識別子を SemVer 2.0 §9 どおりに締めた（`[0-9A-Za-z-]` ・数字だけなら先頭の 0 を拒む）。テストに `vV1.2.3` ・`1.2.3-01` ・`1.2.3-rc_1` を足した。**今の版が読めないとき**はエラーの文言を `current app version is unreadable` とし、ログで外の事情（`latest release tag is unreadable`）と区別できるようにした |
| 低-5 | **採用** | `failurekind_sync_test.go` が `web/src/constants/app-update.ts` を読み、`FailureKind` の 3 値と `ReleasesPageURL` が在ることを突き合わせる |

**取り込み後の段 (ii)**（HEAD `724dd81`）: `make test-go-debug` EXIT=0 ／ FAIL 0 件 ／ ok 71、`make test-go` EXIT=0 ／ FAIL 0 件 ／ ok 70、`make test-web` EXIT=0 ／ 253 files ・3328 tests passed、`make e2e` EXIT=0 ／ 459 passed ／ ✘ 0 件。逐語は完了報告 §5.6。

## 再レビュー（2 往復目・`5272c9c`「小さく表示する」への変更）

### 総評

変更の芯は正しい。`Status()` は `newer` のとき先に `UpdateAvailable = true` を立て、告知ファイルの `collapsedVersion` が `last.latest` と一致するときだけ `CollapsedVersion` を載せる（`internal/service/appupdate/service.go:240-250`）。もっと新しい版では一致しないので外れ、Go・Vitest・E2E の 3 層で「畳む前は大きいバナー／畳んだ後は小さな 1 行／新しい版で大きく戻る」が固定されている。API・エラーコード・Go の識別子・i18n・E2E の補助関数の改名は揃っており、旧名の `/dismiss` が 404/405 になることもテストで押さえた（`internal/api/notice/app_update_test.go:108-112`）。テストの本数は Go・Vitest・E2E のどれも減っていない。最重要ゲート（送るのは版の問い合わせだけ、GET は外へ出ない、自動の失敗は画面に出さない、切ると 0 回、テストは本物の GitHub へ出ない）に関わるコードは、この差分では触れておらず崩れていない。

残っているのは次の 2 点である。(1) 改名の取りこぼしが 2 か所あり、旧挙動を述べたコメントが残っている（高）。(2)「今すぐ確かめる」を押しても畳んだ版なら結果の行を重ねない、というテストが確認の完了を待っておらず、空振りしうる（中）。

### 指摘（優先度別）

- 高:
  - **再高-1** `web/src/features/config/SettingsHeaderInfo.tsx:21` —「次の行に『今すぐ確かめる』『この版は知らせない』を出す(AppUpdateSettingsInfo)」。ボタンは「小さく表示する」に改まっており、しかも畳んでいないときだけ出る。経緯の注記ではなく、今の挙動を述べる記述として失効している。直し方:「次の行に『今すぐ確かめる』と『小さく表示する』（畳んでいないときだけ）を出す(AppUpdateSettingsInfo)」。
  - **再高-2** `web/src/lib/query-keys.ts:217` —「『今すぐ確かめる』の結果で上書きし、『この版は知らせない』で無効化する」。無効化しているのは `useCollapseAppUpdate`（`web/src/features/app-update/api.ts`）であり、記述が旧名のままである。直し方:「『小さく表示する』（`/collapse`）で無効化する」。
  - ※この 2 か所は `grep -rn "ismiss\|知らせない" internal cmd web/src web/e2e docs/usermanual README*` で見つかる。同じ grep に出るほかの行（`api.ts:47`・`AppUpdateBanner.tsx:17`・`app_update_notice.go:21`・`service_test.go:349` の「当初の…から改めた」、`service.go:289` の「読めない版は知らせない」＝別の意味、`app_update_test.go:109-111` の旧経路の不在の確認、ほかの機能の dismiss）は、意図的な記述か無関係なものである。
- 中:
  - **再中-1** `web/src/features/app-update/AppUpdate.test.tsx:190-198`（「今すぐ確かめる: 畳んだ版のままなら…結果の行は重ねない」）と `web/e2e/m49-02-update-notification.spec.ts:97-99`。どちらも、ボタンの文言が「今すぐ確かめる」であることを待ったあとで「結果の行が無い」ことや「`data-collapsed="true"` のまま」であることを確かめている。しかしボタンは押す前から同じ文言なので、確認が始まる前（pending の描画より前）に待ちが通ってしまう可能性がある。その場合、検査はクリック前の状態を見るだけになり、空振りする。旧テストは結果の行が現れるのを `findByTestId` で待っていたので完了を待てていたが、「無い」ことの確認に変えたことで待つ対象が無くなった。⇒ 将来、畳んだ版のときに結果の行（例: 旧 `dismissedNotice` のような行）を出す退行が入っても、このテストは赤くならないおそれがある。直し方: Vitest は、`await waitFor(() => expect(server.calls).toContain("POST /api/notices/app-update/check"))` で POST の到達を待ち、さらに check の応答の `checkedAt` を変えるなどして、確認の完了が画面で分かる印を待ってから不在を確かめる（または check の応答を deferred にして、「確かめています…」→「今すぐ確かめる」の遷移を待つ）。E2E は、クリックを `page.waitForResponse("**/api/notices/app-update/check")` と組にし、あわせて `app-update-result` が `toHaveCount(0)` であることも確かめる（今の E2E はこれを確かめていない）。未検証: 実際に空振りしているかは、コードを変えられないため変異を入れて確かめていない。
- 低:
  - **再低-1** `internal/service/appupdate/service_test.go:21` —「M49-02 指示書 §5『サーバの確認』『この版は知らせない』『切る』『送るもの』の表」。今の指示書の見出しを指しているので、この時点では誤りではない。ただ、この下のテストはもう「知らせない」を確かめていない。CHANGE-261 で指示書の見出しが改まったら追随が要る。今のうちに「（2026-10-03 に『小さく表示する』へ改めた。`TestCollapse_*`）」と添えておくと、設計卓の反映を待たずに済む。
  - **再低-2** `web/src/features/app-update/AppUpdate.test.tsx:143`（「畳んでいない版は大きいバナーで出る(もっと新しい版が出たら戻る＝…)」）。中身は「`collapsedVersion` が無ければ大きいバナー」を描くだけで、「戻る」という遷移は確かめていない（遷移は Go の `TestCollapse_KeepsNoticeWhileSameVersion_ExpandsOnNewer` と E2E の test 1 が固定している）。名前が中身より強いので、「collapsedVersion が無い（＝新しい版）なら大きいバナーと［小さく表示する］が出る」へ改名する。
  - **再低-3** `internal/api/notice/app_update_test.go:146-165`（`TestAppUpdate_Disabled`）。切っているときの `POST /collapse` → 409 `no_update_to_collapse` を、ハンドラ層では確かめていない。サービス層の `TestDisabled_NoRequests`（`service_test.go:296`）は `ErrNothingToCollapse` を確かめているので、穴は小さい。ハンドラのテストにも 1 行足せば、409 の契約が 2 本（未確認／切っている）とも HTTP で固定される。

### 確かめたこと（回したコマンドと結果）

- `git diff --stat 726b9c4 5272c9c`: 21 ファイル、+254/−187。全体の diff を読んだ。
- テストの本数を比べた（`726b9c4` → `5272c9c`）: `service_test.go` は Test 関数 13 → 13、`app_update_test.go` は 5 → 5、`app_update_notice_test.go` は 2 → 2、`AppUpdate.test.tsx` は it 10 → 10、E2E の `m49-02-update-notification.spec.ts` は test 3 → 3。⇒ 消えたテストは無い。旧テスト「知らせない版なら、その旨を出す」は、結果の行を重ねないテストに置き換わった（再中-1）。
- `grep -rn "ismiss\|知らせない" internal cmd web/src web/e2e docs/usermanual README* scripts`: 再高-1・再高-2 が残っていた。ほかは意図的な記述か無関係なもの。`grep -rln "app-update/dismiss\|no_update_to_dismiss\|dismissedVersion\|DismissAppUpdate\|この版は知らせない" .` のコード側のヒットは、上の 2 か所と、意図的な経緯の注記・旧経路の不在の確認だけ。docs 側のヒットは指示書・CHANGE・ボード・既存の報告・設計伝達レポート・完了報告で、依頼のとおり対象外とした。`logs/*.log` にもヒットがあるが、実行ログなので対象外。
- 挙動をコードで確かめた: `Status()`（`service.go:226-251`）で `UpdateAvailable` は畳んでも true のまま、`CollapsedVersion` は `n.CollapsedVersion == last.latest` のときだけ載る。`Collapse()` は `last == nil || !last.newer` のとき `ErrNothingToCollapse` を返す（未確認・最新・切っている＝`last` が nil、のいずれも 409）。データディレクトリが未設定なら `ErrNoDataDir`（500）。`CheckNow` は `Status()` を通して返すので、確認の結果にも `collapsedVersion` が載る。GET（`Get` → `Status()`）は外へ出ない。
- 画面をコードで確かめた: `AppUpdateBanner` は `collapsedVersion` があると青いバナーの代わりに `app-update-compact`（`text-xs text-gray-500`・ⓘ・`ReleasePageLink`＝`target="_blank" rel="noopener noreferrer"`、案内先は http(s) でなければ公式の固定の URL）を出す。`AppUpdateVersionNote` は畳んでいても出し、`data-collapsed` と灰色に切り替える。［小さく表示する］は `updateAvailable && !collapsedVersion` のときだけ出る。`CheckResultMessage` は `updateAvailable` なら結果の行を出さない（畳んでいても同じ）。旧キー `dismissedNotice` の参照は残っていない。`ja.json`・`en.json` とも `collapse`・`compact`・`compactOpen` が揃っている。
- 告知ファイルのキーが `dismissedVersion` → `collapsedVersion` に変わった。改名前の開発用ファイルは「畳んでいない」と読まれる（`ReadAppUpdateNotice` は空の版を ok=false にする）。これは安全側であり、未リリースなので移行は要らない。
- `go test ./internal/service/appupdate/ ./internal/api/notice/ ./internal/infra/datadir/` → 3 つとも ok。
- `go test -tags debug ./internal/api/debug/ ./cmd/tacpendium/ -run 'Update|AppUpdate|Endpoint'` → ok。
- `cd web && pnpm exec vitest run src/features/app-update` → 1 file、13 tests passed（it.each の展開を含む）。
- `pnpm exec tsc --noEmit -p .`（web）→ 出力なし、EXIT=0。
- `scripts/check-artifact-integrity.sh`・`check-import-order.sh`・`check-enum-sync.sh`・`check-browser-storage-keys.sh` → いずれも EXIT=0。
- 回していないもの: `make e2e` と `make test-web` の全数（製造の段 (ii) の記録 459 passed／3328 passed に依る）。
- 不明: 再中-1 が実際に空振りしているか（変異を入れて確かめていない）。

**件数: 高 2 ／ 中 1 ／ 低 3**

### 取り込み結果（自動トリアージ・2 往復目）

取り込みのコミット＝`4534a7b`。**「高」の不採用は 0 件。全 6 件を採用。** 再レビューの往復はこれで 2 回（上限 2）。

| ID | 採否 | 理由 ・対応 |
|---|---|---|
| 再高-1 | **採用** | `web/src/features/config/SettingsHeaderInfo.tsx` の注記を「『今すぐ確かめる』と『小さく表示する』（畳んでいないときだけ）」へ。製造の改名の走査が `features/app-update` に限られていたための取りこぼし |
| 再高-2 | **採用** | `web/src/lib/query-keys.ts` の注記を「『小さく表示する』（POST …/collapse）で無効化する」へ |
| 再中-1 | **採用** | Vitest は POST が届いたこととボタンが押せる状態へ戻ったことを待ってから見る。E2E は `page.waitForResponse` と組にし、`app-update-result` が 0 件であることも見る |
| 再低-1 | **採用** | `service_test.go` の見出しの注記に「（2026-10-03 に『小さく表示する』へ改めた）」を添えた |
| 再低-2 | **採用** | テスト名を「畳んでいない版（collapsedVersion が無い）は大きいバナーで出て、小さな 1 行は出ない」へ |
| 再低-3 | **採用** | `TestAppUpdate_Disabled` に、切っているときの `POST /collapse` → 409 `no_update_to_collapse` を足した |

**取り込み後の段 (ii)**（HEAD `4534a7b`）: `make test-go-debug` EXIT=0 ／ FAIL 0 件 ／ ok 71、`make test-go` EXIT=0 ／ FAIL 0 件 ／ ok 70、`make test-web` EXIT=0 ／ 253 files ・3328 tests passed、`make e2e` EXIT=0 ／ 459 passed ／ ✘ 0 件。
