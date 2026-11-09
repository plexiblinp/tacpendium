# 20261101-tray-taskbar-created-fix レビュー報告書

- 対象: コミット `8b6cab8`（`internal/desktop/tray_windows.go` の修正と、新規の `internal/desktop/tray_source_test.go`）
- レビュアー: 独立した fresh subagent（`/review_plan` 相当・read-only・1 回）。製造側の結論は渡さず、依頼の内容と差分だけを渡した。本書はその報告の本文を製造側が保存したもの（本文は無改変。末尾の「取り込みの結果」だけ製造側が足した）
- ブランチ: レビュー時点の `git branch --show-current` は空（detached HEAD・HEAD = `8b6cab8`）。読むだけのレビューなので、そのまま進めた。完了報告 §0 には `claude/tray-taskbar-created-fix` を作成済みと書かれている。
- 受け入れ条件: 依頼文（指示書の代わり）。完了報告は `docs/progress/20261101-tray-taskbar-created-fix-completion-report.md`。

## 総評

依頼された修正は最小限で正確です。`HWND_MESSAGE` の親をやめて、見えないトップレベルのウィンドウ（`WS_EX_TOOLWINDOW`・親 0・`WS_VISIBLE` なし）に変えています。定数の入れ替え、ファイル冒頭の説明、関数の改名（呼び手 1 か所）も漏れなく済んでいます。トップレベル化で新たに届くようになるメッセージ（`WM_CLOSE`・`WM_QUERYENDSESSION`/`WM_ENDSESSION`・各種ブロードキャスト）と既存の終了経路を突き合わせました。`WM_CLOSE` は `DefWindowProc` → `DestroyWindow` → `WM_DESTROY` → `PostQuitMessage` → `RunTray` が nil を返す → `runResident` の `quit()`（冪等）と流れ、穏やかに終了します。退行は見つかりませんでした。テストは旧版で赤、新版で緑になることを自分で確かめました。高・中の指摘はありません。低の指摘として、テストの正規表現の過少一致と、今回の範囲外の Win32 上の残余リスクを挙げます。

## 設計準拠性レビュー結果

| 項目 | 評価 | 所見 |
|---|---|---|
| トップレベル化（`CreateWindowExW` の拡張スタイル `wsExToolWindow`・親 0・style 0） | ◎ | `tray_windows.go:275-281`。引数の並び（dwExStyle, class, name, style, x, y, w, h, parent, menu, hinst, param）を数えて確認した。親は 0、メニューも 0 |
| 定数 `hwndMessage` の削除・`wsExToolWindow = 0x00000080` の追加 | ◎ | `tray_windows.go:91-92`。`grep` で `hwndMessage`/`HWND_MESSAGE`/`createMessageWindow` の残りは、コード中では説明コメント（`:12`・`:270`）だけ。文書では session-prompt・完了報告などの歴史記録にしか残っていない |
| ファイル冒頭の説明の更新 | ◎ | `tray_windows.go:6-15`。実態と一致している |
| 関数の改名と呼び手の全数 | ◎ | `createTrayWindow`（`:248`）。呼び手は `RunTray`（`:173`）の 1 か所だけ |
| `M42-03` の再起動で毎回作り直す・クラスの二重登録の失敗を無視する | ◎ | 従来どおり（`:173`・`:268`）。godoc（`:245-247`）にも明記されている。前の周回のウィンドウは `destroyTrayOnThisThread` で壊され、残った `WM_QUIT` も捨てているので、再起動との相互作用も変わらない |
| テスト (a)(b)(c) | ○ | 旧版で赤・新版で緑。ただし過少一致がある（低-1〜低-3） |
| 範囲外（`WM_QUERYENDSESSION`/`WM_ENDSESSION`）に手を入れていない | ◎ | 手を入れていない |
| 新規依存なし | ◎ | `go.mod`・`go.sum` は差分なし |
| 完了報告の段 (ii) | ◎ | `go test -count=1 ./...`・`-tags=debug`・`make check-windows`・検査の全数が出力付きで貼られている。E2E は不要（`internal/desktop` は rules-work-map の E2E 対象面ではない） |

### レビュアーが自分で回したもの

- `go test -count=1 ./internal/desktop/` → `ok`
- `make check-windows`（`GOOS=windows` の build / vet / build -tags=debug）→ エラーなし
- `GOOS=windows GOARCH=amd64 go test -c ./internal/desktop/` → コンパイル成功（タグなしのテストファイルは Windows でもビルドできる）
- `gofmt -l internal/desktop/` → 出力なし
- テストと同じ 3 つの正規表現を、scratchpad に置いた写しに当てた（リポジトリは変更していない）

| 写し | 結果 | 所見 |
|---|---|---|
| 旧版（`8b6cab8^`） | 赤 | (a) も (b) も当たる |
| 新版 | 緑 | 期待どおり |
| 親を `hwndMessage` にして 1 行に詰める | 赤 | (b) で検出。(a) は当たらない |
| 拡張スタイルを `0` に戻す | 赤 | 期待どおり |
| 分岐の条件を `message == taskbarCreatedMsg` に変える | 赤 | 期待どおり |
| CRLF に変換 | 赤 | (b) が `\n\t\t` 固定のため。低-4 |
| 親を別名の定数（値 `^uintptr(2)`）にする | 赤 | (b) で検出 |
| 定数 `wsExToolWindow` の値を 0 に変える | 緑のまま | 過少一致（低-2） |
| 分岐を `case false:` にし、条件の文字列をコメントに残す | 緑のまま | 過少一致（低-3） |
| 同じ関数にもう 1 つ `CreateWindowExW(..., ^uintptr(2), ...)` を足す | 緑のまま | 過少一致（低-1） |

## 設計準拠性以外の指摘事項

### Win32 の仕様に照らした挙動の変化（検討した結果）

- `WM_CLOSE` が届くようになる。`taskkill /IM tacpendium.exe`（/F なし）や Restart Manager がトップレベルのウィンドウへ送るので、これまで届かなかった。`wndProc` は `WM_CLOSE` を扱わないため `DefWindowProc` が `DestroyWindow` し、`WM_DESTROY`（`:356-358`）が `PostQuitMessage` → `RunTray` が nil を返す → `cmd/tacpendium/tray.go:190-198` の `quit()` で HTTP サーバを穏やかに止める。`destroyTray` は既に壊れた hwnd に対して `NIM_DELETE` と `DestroyWindow` を呼ぶが、失敗しても無害。退行ではなく、穏やかに終了できる経路が増える改善になる（低-6 で記録だけ勧める）。
- `WM_QUERYENDSESSION`/`WM_ENDSESSION` が届くようになる。`DefWindowProc` は前者に TRUE を返し、後者では何もしない。後者が返った時点でプロセスは終了させられ、`quit()` は走らない。ただ、修正前（トップレベルのウィンドウを持たない GUI プロセス）もログオフ時に後片付けなしで終了していたので、退行ではない。依頼の範囲外。
- ブロードキャスト（`WM_SETTINGCHANGE`・`WM_DISPLAYCHANGE`・`WM_DEVICECHANGE` など）は `DefWindowProc` に流れるので問題ない。`SendMessage(HWND_BROADCAST)` の送り手は受け手のスレッドの処理を待つ。しかしメニューの処理は `go it.OnClick()`（`:431-436`）で別 goroutine に逃がしており、`TrackPopupMenu` も中でメッセージを回すため、ループが長く止まる経路はない。例外は低-5。
- `SetForegroundWindow` と `WM_NULL` の組（`:404-410`）。この回避策は「見えない所有ウィンドウ」を前提にした文書化済みの形で、トップレベルにしたことで本来の前提に合うようになった。`showMenu` のコメント（`:383-385`、"when the owner has no visible window"）は今も正確。
- `WS_EX_TOOLWINDOW` について。表示されていないウィンドウはもともとタスクバーにも Alt+Tab にも出ない。なので `WS_EX_TOOLWINDOW` は誤って表示されたときの保険にあたる。コメントの書き方（"keeps ... off the taskbar and Alt+Tab"）は誤りではない。

### コメント・godoc の正確さ

- `tray_windows.go:6-15`・`:91`・`:245-247`・`:270-274` と、`tray_source_test.go:9-25` は、いずれも実装と一致している。撤回済み・失効した記述は見つからなかった（重要度「高」に該当するものなし）。
- テストの godoc が指す「完了報告 §5」は実在する（完了報告の §5「開発者の実機の確認」）。

## 推奨修正（優先度別）

- 高（完了前に修正必須）: なし
- 中（後続と並行で可）: なし
- 低（将来対応）:
  - 低-1（`tray_source_test.go:31`）: (a) の正規表現は「行頭が `hwndMessage`」しか見ない。同じ行の途中に置いた場合や別名の定数は (a) では捕まらず、(b) が「その 1 つの呼び出しの形」を固定しているので間接的に守られているだけ。2 つ目の `CreateWindowExW` 呼び出しが足された場合は検出できない。後半の選択肢 `|^\s*hwndMessage,` は前半に包含されていて意味がない。推奨: `procCreateWindowExW.Call(` の出現数が 1 であることを足す。冗長な選択肢を消す（依頼の例をそのまま使った経緯は完了報告 §2 にあるので、任意）。
  - 低-2（`tray_source_test.go:34` と `tray_windows.go:92`）: (b) は識別子 `wsExToolWindow` だけを見ていて、値 `0x00000080` は固定していない。ブロードキャストの受信に効くのは親 0 の方なので実害は小さい。推奨: `wsExToolWindow\s*=\s*0x0*80\b` も合わせて見る。
  - 低-3（`tray_source_test.go:38`）: (c) はファイルのどこかに文字列があれば緑になる。コメントに残しても通る。推奨: `case taskbarCreatedMsg != 0 && message == taskbarCreatedMsg:` のように `case` と `:` を含めて固定する。
  - 低-4（`tray_source_test.go:34`）: (b) は LF とタブを前提にしている。`.gitattributes` が `*.go text eol=lf` を指定しているので、チェックアウト経由では問題にならない。ただ Windows のエディタが CRLF で保存すると「形が変わった」と赤になり、原因が分かりにくい。推奨（任意）: 読み込み後に `\r\n` を `\n` に置き換える。
  - 低-5（`tray_windows.go:173-187` の `addIcon`）: ウィンドウを作ってからメッセージループに入るまでに、最大 1.5 秒の `time.Sleep` 再試行がある。この間に `SendMessage(HWND_BROADCAST)` を使う他のアプリは待たされる（修正前は届かなかったので、この待ちは今回から生じる）。起動直後の Explorer が不調なときだけ起こり、`SendMessageTimeout` を使う送り手には影響しないので、記録だけでよい。推奨: followup の原稿に 1 行残す。
  - 低-6（記録だけ・範囲外）: 今回で `TaskbarCreated` の分岐（`:359-368`）が初めて実際に動くので、この分岐にもともとある限界も表に出る。(i) アプリを管理者権限で動かすと、UIPI のため権限のない Explorer からの `TaskbarCreated` は届かない（Shell_NotifyIcon の文書は `ChangeWindowMessageFilterEx` での許可を勧めている）。(ii) DPI の変更などでアイコンが残っているのに `TaskbarCreated` が来た場合、`NIM_ADD` は失敗し、古いアイコンのまま残る。(iii) 貼り直しの `NIM_ADD` は 1 回だけで再試行しない。どれも修正前より悪くはならない。あわせて `WM_CLOSE` による穏やかな終了経路が増えたこと（上記）と、`cmd/tacpendium/tray.go:194-197` のコメント（WM_QUIT がどこから来るか）には `WM_CLOSE` → `WM_DESTROY` の経路が書かれていないこと（このコミットの変更外で、記述が誤っているわけではない）も、followup の原稿に残すことを勧める。

## 良かった点

- 着手前に、見立てを本リポジトリのコードで行番号付きで確かめている（完了報告 §1）。ウィンドウを作る経路・クラスを登録する経路の全数（`M42-03` を含む）も洗い出している。
- 陽性対照を 1 か所ずつ壊す形で 3 種類（親・分岐・拡張スタイル）回し、元に戻したことを `cmp` で確かめている。
- `wsExToolWindow,` の行に行末コメントを付けず、理由を呼び出しの上に書いた。テストの形と可読性を両立している。
- コメントがそれぞれ「なぜ」（ブロードキャストが届かない）を書いており、後任が `HWND_MESSAGE` に戻す退行を防げる。

## 未解消のまま停止した項目

なし

## 制約事項

- 本レビューは、コード上で判定できる範囲と Linux 上で回せるコマンド（`go test`・`make check-windows`・正規表現の当てはめ）だけが対象。Windows 実機での挙動（`Stop-Process -Name explorer -Force` の後にアイコンが戻ること・`taskkill` での終了・ログオフ時の挙動）は確かめていない。完了報告 §5 の手順で開発者が確かめる必要がある。
- Win32 の仕様に関する所見は、公開されている仕様の知識に基づく。実機では確かめていない。

---

## 取り込みの結果（製造側が追記）

| 指摘 | 判断 | 内容 |
|---|---|---|
| 低-1 | 採用 | `procCreateWindowExW.Call(` の出現数が 1 であることを足した（(a) の正規表現は依頼の例のまま残した） |
| 低-2 | 採用 | `wsExToolWindow\s*=\s*0x0*80\b` を足した |
| 低-3 | 採用 | (c) を `case taskbarCreatedMsg != 0 && message == taskbarCreatedMsg:` に強めた |
| 低-4 | 採用 | 読み込み後に `\r\n` を `\n` に置き換える |
| 低-5 | 記録のみ | 完了報告 §4 の followup 原稿へ |
| 低-6 | 記録のみ | 完了報告 §4 の followup 原稿へ |

「高」の不採用は 0 件（「高」の指摘自体が無い）。強めたテストの陽性対照は完了報告 §3.5。
