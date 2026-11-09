# 20261101-tray-taskbar-created-fix 完了報告 — 通知領域のアイコンがエクスプローラーの再起動で戻らない不具合

- **作業 ID**: `20261101-tray-taskbar-created-fix`（改善レーンの単発。設計卓の裁定 `D-1234`）
- **日付**: 2026-11-02
- **ブランチ**: `claude/tray-taskbar-created-fix`（基点 `15d52a5`）
- **触ったもの**: `internal/desktop/tray_windows.go`（修正）／ `internal/desktop/tray_source_test.go`（新規）。**`internal/desktop` の外は触っていない**（文書は本報告・レビュー報告・progress-log の索引行だけ）
- **新規依存**: なし（`go.mod` ・`go.sum` は 0 行）
- **レビュー**: `docs/progress/20261101-tray-taskbar-created-fix-review.md`（独立した fresh subagent による `/review_plan` 相当・1 回）

---

## 0. 出発前の確認

| 項目 | 結果 |
|---|---|
| `git branch --show-current` | 空（detached HEAD・`15d52a5`）⇒ 開発者に確かめ、承認を得て `git branch claude/tray-taskbar-created-fix` を 1 回だけ打った（切り替えなし） |
| `grep -n 'D-1234' docs/process/parallel-board.md` | 4 件（裁定の行は `parallel-board.md:587`）＝設計卓のブランチは main に入っている |
| `bash scripts/check-artifact-integrity.sh`（着手前） | exit 0 ・「結果: 違反なし」 |

---

## 1. 実査（行番号は**修正前**＝`15d52a5` のもの）

### (1) 見立ての 3 点は本リポジトリでも同じだった

| 見立て | 本リポジトリの実態 |
|---|---|
| `createMessageWindow` の `CreateWindowExW` の親が `HWND_MESSAGE` | **同じ**。`tray_windows.go:263-269` の `procCreateWindowExW.Call(0, className, "tacpendium", 0, 0, 0, 0, 0, hwndMessage, 0, hinst, 0)`。定数は `tray_windows.go:87-88`（`hwndMessage = ^uintptr(2)` ＝ `(HWND)-3`） |
| `"TaskbarCreated"` を `RegisterWindowMessage` で得ている | **同じ**。`tray_windows.go:249-251`（`wndProcOnce.Do` の中。値は `taskbarCreatedMsg`） |
| 貼り直しの分岐が在るのに届かない | **同じ**。`tray_windows.go:347-356` の `case taskbarCreatedMsg != 0 && message == taskbarCreatedMsg:` が `NIM_ADD` で貼り直す。変数のコメント `tray_windows.go:149-150` は "the icon must be re-added or it silently disappears" と意図を書いている。**メッセージ専用のウィンドウはブロードキャストを受け取らない（Win32 の仕様）ため、この分岐は一度も呼ばれない** |

⇒ **見立てどおり。止めずに直した。**

### (2) `hwndMessage`（`HWND_MESSAGE`）を使う箇所の全数

`grep -rn 'hwndMessage\|HWND_MESSAGE' --include='*.go' .` の結果は 4 行・すべて `tray_windows.go`：

- `:8` ファイル冒頭の説明（"a message-only window (HWND_MESSAGE) is created"）
- `:87` 定数のコメント
- `:88` 定数の定義
- `:268` `CreateWindowExW` の親の引数（**使う箇所はここ 1 か所だけ**）

### (3) ウィンドウを作る ・クラスを登録する経路の全数

- `RegisterClassExW` ・`CreateWindowExW` の呼び出しは **`createMessageWindow`（`tray_windows.go:241-274`）の中の 1 か所ずつだけ**（`:261` ・`:263`）。
- `createMessageWindow` の呼び手は **`RunTray`（`tray_windows.go:169`）の 1 か所だけ**。
- `RunTray` の呼び手は `cmd/tacpendium/tray.go:142`（`desktopTray.Run`）。`M42-03` の同じプロセスでの再起動は `cmd/tacpendium/main.go:257-271` のループ＝`run()` が再起動の要求を返す → `desktop.ResetTray()`（`main.go:269`）→ 次の周回の `run()` → `runResident` → `RunTray`。
- ⇒ **再起動のたびに `RunTray` が `createMessageWindow` を呼び、ウィンドウを毎回作り直す。** 前の周回のウィンドウは `destroyTrayOnThisThread`（`:188` の defer）→ `destroyTray`（`:336` `DestroyWindow`）で壊れている。
- クラスの登録は毎回呼ばれ、**二度目以降は `ERROR_CLASS_ALREADY_EXISTS` で失敗し、戻り値は見ていない**（`:259-261` のコメントどおり）。同じプロセス・同じ `hInstance` ・同じ `lpfnWndProc`（`wndProcOnce` で 1 回だけ作るコールバック）なので、既存のクラスでそのまま作れる。**トップレベルにしてもクラスの扱いは変わらない**（クラスはウィンドウの親の種類に依存しない）。
- `wndProcOnce`（`:247-252`）はコールバックと `TaskbarCreated` の値を 1 回だけ作る。再起動の周回でも同じ値が使われる。

### (4) 構造体の大きさの検査と `make check-windows`

- `tray_sizes_windows_amd64.go:16-25` が `notifyIconDataW`=976 ・`wndClassExW`=80 ・`msgW`=48 を const overflow で固定している（ファイル名の `_windows_amd64` が構築の制約）。**本件は構造体を触らないので影響しない。**
- `make check-windows`（`Makefile:158-161`＝`GOOS=windows GOARCH=amd64` の `go build` ・`go vet` ・`go build -tags=debug`）は**着手前に緑**（exit 0）。

---

## 2. 直したこと

`git show 8b6cab8` の要約：

- **`CreateWindowExW` を見えないトップレベルのウィンドウとして作る**：第 1 引数（拡張スタイル）を `0` → `wsExToolWindow`（`0x00000080` ＝ `WS_EX_TOOLWINDOW`・タスクバー ・Alt+Tab に出さない）、親を `hwndMessage` → `0`。スタイルは従来どおり `0`（`WS_VISIBLE` なし ⇒ 画面には出ない）。理由のコメントを呼び出しの直前に置いた。
- **定数 `hwndMessage` を削除**し、`wsExToolWindow` を追加。
- **ファイル冒頭の説明を実態に合わせた**（見えないトップレベルのウィンドウであること ・メッセージ専用のウィンドウにしない理由＝ブロードキャストが届かない）。
- **関数名 `createMessageWindow` → `createTrayWindow`**（もうメッセージ専用ではないため。呼び手は `RunTray` の 1 か所＝(3)・直した）。godoc を付け、`M42-03` の再起動で毎回作り直すこと ・クラスの登録は最初の 1 回だけ成功することを書いた。
- **テスト `internal/desktop/tray_source_test.go` を新設**（build タグなし＝Linux の CI でも回る。`tray_windows.go` をソースとして読む）。
  - **正規表現は依頼の例をそのまま使った（変更なし）**。本リポジトリの `gofmt` の形（呼び出しの引数はタブ 2 つ・閉じ括弧はタブ 1 つ）と一致したため、合わせる必要が無かった。
  - そのかわり、**`wsExToolWindow,` の行に行末コメントを付けない形で書いた**（例の正規表現は `wsExToolWindow,\n` を要求する）。理由のコメントは呼び出しの上へ置いた。

---

## 3. テスト

### 3.1 赤（直す前の版＝`15d52a5` の `tray_windows.go` に、テストだけを足した状態）

```console
$ go test -count=1 -run TestTrayWindowReceivesBroadcast ./internal/desktop/
--- FAIL: TestTrayWindowReceivesBroadcast (0.00s)
    tray_source_test.go:32: HWND_MESSAGE の親でウィンドウを作っている（TaskbarCreated が届かない）
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/desktop	0.003s
FAIL
```

赤の理由は **(a)**（`hwndMessage` を親に渡している）。

### 3.2 緑（直した後。テストは書き換えていない）

```console
$ go test -count=1 -run TestTrayWindowReceivesBroadcast -v ./internal/desktop/
=== RUN   TestTrayWindowReceivesBroadcast
--- PASS: TestTrayWindowReceivesBroadcast (0.00s)
PASS
ok  	github.com/plexiblinp/tacpendium/internal/desktop	0.004s
```

### 3.3 陽性対照（1 か所ずつ壊し、そのつど元へ戻した）

元のファイルを退避し、`sed` で 1 か所だけ壊す → テスト → 退避した写しで上書きして戻す（`cmp` で一致を確かめた）。

**対照 1：親を `hwndMessage` に戻す**

```console
$ sed -i 's/^\t\t0, 0, hinst, 0,$/\t\thwndMessage, 0, hinst, 0,/' internal/desktop/tray_windows.go
$ grep -n 'hinst, 0,' internal/desktop/tray_windows.go
280:		hwndMessage, 0, hinst, 0,
$ go test -count=1 -run TestTrayWindowReceivesBroadcast ./internal/desktop/
--- FAIL: TestTrayWindowReceivesBroadcast (0.00s)
    tray_source_test.go:32: HWND_MESSAGE の親でウィンドウを作っている（TaskbarCreated が届かない）
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/desktop	0.003s
FAIL
```

**対照 2：貼り直しの分岐を消す**

```console
$ sed -i 's/case taskbarCreatedMsg != 0 \&\& message == taskbarCreatedMsg:/case false:/' internal/desktop/tray_windows.go
$ grep -n 'case false' internal/desktop/tray_windows.go
359:	case false:
$ go test -count=1 -run TestTrayWindowReceivesBroadcast ./internal/desktop/
--- FAIL: TestTrayWindowReceivesBroadcast (0.00s)
    tray_source_test.go:39: TaskbarCreated でアイコンを貼り直す処理が無い
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/desktop	0.004s
FAIL
```

**対照 3（追加）：拡張スタイルだけを `0` に戻す（親は `0` のまま）**＝(b) が (a) と独立に効くことの確認

```console
$ sed -i 's/^\t\twsExToolWindow,$/\t\t0,/' internal/desktop/tray_windows.go
$ go test -count=1 -run TestTrayWindowReceivesBroadcast ./internal/desktop/
--- FAIL: TestTrayWindowReceivesBroadcast (0.00s)
    tray_source_test.go:36: CreateWindowExW の親が 0（トップレベル）でない、か形が変わった
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/desktop	0.004s
FAIL
```

**戻した後**

```console
$ cmp internal/desktop/tray_windows.go <退避した写し> && echo identical
identical
$ go test -count=1 -run TestTrayWindowReceivesBroadcast ./internal/desktop/
ok  	github.com/plexiblinp/tacpendium/internal/desktop	0.004s
$ git status --short
 M internal/desktop/tray_windows.go
?? internal/desktop/tray_source_test.go
```

（この時点はコミット前。`M` は修正そのもの・`??` は新設のテスト）

### 3.4 全数

```console
$ go test -count=1 ./...
exit=0（ok 72 パッケージ・FAIL 0）

$ go test -count=1 -tags=debug ./...
exit=0（ok 73 パッケージ・FAIL 0）

$ make check-windows
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build ./...
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go vet ./...
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -tags=debug ./...
exit=0
```

`gofmt -l internal/desktop` は出力なし。

**`scripts/check-*.sh` の全数（26 本・`check-artifact-integrity.sh` を最初に）**：

| 結果 | 本数 | 内訳 |
|---|---|---|
| exit 0 | 23 | `check-artifact-integrity.sh`（違反なし）ほか |
| exit 2 | 3 | `check-release-archive.sh` ・`check-release-extraneous.sh` ・`check-release-version.sh` |

exit 2 の 3 本は **前提物が無い**ための実行エラーであり、本件と無関係：`dist/release` が無い（`make release-archives` が先に要る）／ `check-release-version.sh` は引数 `<期待する版>` が要る。**代わりに 3 本の `--self-test` を回し、すべて合格**：

```console
$ bash scripts/check-release-archive.sh --self-test | tail -1
自己検査: 合格(陽性は赤・陰性は緑。陰性 5 / 陽性 6)
$ bash scripts/check-release-extraneous.sh --self-test | tail -1
自己検査: 合格(陽性は赤・陰性は緑。陰性 3 / 陽性 5)
$ bash scripts/check-release-version.sh --self-test | tail -1
自己検査: 合格
```

**Vitest ・E2E は回していない**（`web/` を触っていないため。依頼どおり）。

### 3.5 レビューの取り込みで強めたテストの陽性対照・陰性対照

独立レビュー（`docs/progress/20261101-tray-taskbar-created-fix-review.md`）は**高 0 ・中 0 ・低 6**。テストの過少一致の 4 件（低-1〜4）を採用してテストを強めた（**修正そのもの＝`tray_windows.go` は変えていない**）：

| 指摘 | 足した検査 |
|---|---|
| 低-1 | `procCreateWindowExW.Call(` の出現数が 1（2 つ目の呼び出しを `HWND_MESSAGE` の親で足すと、形の検査だけでは緑のまま） |
| 低-2 | `wsExToolWindow` の値が `0x00000080`（`(?m)^\s*wsExToolWindow\s*=\s*0x0*80\b`） |
| 低-3 | (c) を行頭の `case taskbarCreatedMsg != 0 && message == taskbarCreatedMsg:` に強めた（コメントに文字列を残しても通らない） |
| 低-4 | 読み込み後に `\r\n` を `\n` へ置き換える（CRLF で保存されても誤って赤にしない） |

依頼の例の (a) ・(b) の正規表現はそのまま残した。

```console
# 対照 4：2 つ目の CreateWindowExW を HWND_MESSAGE の親で足す
--- FAIL: TestTrayWindowReceivesBroadcast (0.00s)
    tray_source_test.go:42: procCreateWindowExW.Call( が 2 か所ある（1 か所のはず。増やすなら本テストも直す）

# 対照 5：wsExToolWindow の値を 0 にする
92:	wsExToolWindow = 0
--- FAIL: TestTrayWindowReceivesBroadcast (0.00s)
    tray_source_test.go:49: wsExToolWindow の値が WS_EX_TOOLWINDOW（0x00000080）でない

# 対照 6：分岐を case false: にし、条件の文字列をコメントに残す
359:	case false: // taskbarCreatedMsg != 0 && message == taskbarCreatedMsg
--- FAIL: TestTrayWindowReceivesBroadcast (0.00s)
    tray_source_test.go:52: TaskbarCreated でアイコンを貼り直す処理が無い

# 陰性対照：tray_windows.go を CRLF に変換しても緑
internal/desktop/tray_windows.go: Unicode text, UTF-8 text, with CRLF line terminators
ok  	github.com/plexiblinp/tacpendium/internal/desktop	0.004s

# 対照 1〜3 を強めたテストで回し直した（それぞれ 1 か所ずつ壊して戻した）
    tray_source_test.go:37: HWND_MESSAGE の親でウィンドウを作っている（TaskbarCreated が届かない）
    tray_source_test.go:52: TaskbarCreated でアイコンを貼り直す処理が無い
    tray_source_test.go:46: CreateWindowExW の親が 0（トップレベル）でない、か形が変わった

# 戻した後
identical
ok  	github.com/plexiblinp/tacpendium/internal/desktop	0.004s
```

**強めた後の全数**：`go test -count=1 ./...` exit 0（ok 72 ・FAIL 0）／ `go test -count=1 -tags=debug ./...` exit 0（ok 73 ・FAIL 0）／ `make check-windows` exit 0 ／ `GOOS=windows GOARCH=amd64 go test -c ./internal/desktop/` コンパイル成功（タグなしのテストは Windows でもビルドできる）／ `gofmt -l` ・`go vet ./internal/desktop/` は指摘なし。`check-md-emphasis.sh`（レビュー報告のファイル引数モード）は検出 0 行。

---

## 4. 申し送り（followup の原稿）

いずれも**範囲外であり、本件では手を入れていない**。設計卓が §J へ畳むための原稿（必須 5 フィールド）：

| ID（仮・設計卓が振り直す） | 発生元 | 内容 ・未解消の理由 | 再開に必要な条件 | 記録日 ・状態 |
|---|---|---|---|---|
| tray-endsession-messages | 本件 §2（トップレベル化の副作用） | トレイ用ウィンドウがトップレベルになったので **`WM_QUERYENDSESSION` ・`WM_ENDSESSION` が届くようになった**。`wndProc` は扱わず `DefWindowProc` に任せる（前者は TRUE、後者は何もしない）＝**挙動は変わらない**。ログオフ ・シャットダウンのとき、`WM_ENDSESSION` が返った時点でプロセスは終了させられ、`quit()`（HTTP サーバの穏やかな停止）は走らない。修正前も同じ（後片付けなしで終了）なので退行ではない。**使うか（穏やかな停止を挟むか）は依頼で範囲外とされた** | 開発者が「ログオフ時にも穏やかに止める」を求めたとき | 2026-11-02 ・未着手 |
| tray-wm-close-graceful | 本件のレビュー（低-6） | トップレベルになったので **`WM_CLOSE` も届く**（`taskkill /IM tacpendium.exe`（/F なし）・Restart Manager）。`DefWindowProc` → `DestroyWindow` → `WM_DESTROY` → `PostQuitMessage` → `RunTray` が nil → `runResident` の `quit()` と流れ、**穏やかに終了する（改善）**。修正前は /F なしの taskkill が効かなかった。**`cmd/tacpendium/tray.go:194-197` のコメント（WM_QUIT がどこから来るか）にこの経路が書かれていない**（誤りではない・`internal/desktop` の外なので触っていない） | 次に `cmd/tacpendium/tray.go` を触るとき、コメントに 1 行足す。実機で `taskkill /IM` を確かめるならその結果も | 2026-11-02 ・未着手 |
| tray-taskbarcreated-limits | 本件のレビュー（低-6） | 貼り直しの分岐が今回はじめて実際に動くので、もともとの限界が表に出る：(i) **管理者権限で動かすと、UIPI のため権限のない Explorer からの `TaskbarCreated` が届かない**（`ChangeWindowMessageFilterEx` で許可する手がある）。(ii) DPI の変更などでアイコンが残っているのに `TaskbarCreated` が来ると `NIM_ADD` が失敗し、古いアイコンのまま（`NIM_MODIFY` に落とす手がある）。(iii) 貼り直しの `NIM_ADD` は 1 回だけで再試行しない。**どれも修正前より悪くはならない** | 実機で (i)〜(iii) のどれかが起きたと報告されたとき | 2026-11-02 ・未着手 |
| tray-addicon-sleep-broadcast | 本件のレビュー（低-5） | ウィンドウを作ってからメッセージループに入るまでに `addIcon` の再試行（最大 1.5 秒の `time.Sleep`）がある。トップレベルになったので、この間に `SendMessage(HWND_BROADCAST)` を使う他のアプリは待たされる（`SendMessageTimeout` の送り手は影響なし）。起動直後に Explorer が不調なときだけ起こる。**記録のみ** | 起動時の固まりが報告されたとき | 2026-11-02 ・記録のみ |

**ほかに気づいたこと**：

- `WS_EX_TOOLWINDOW` は、ウィンドウが表示されない限り効き目は無い（見えないウィンドウはもともとタスクバー ・Alt+Tab に出ない）。誤って表示されたときの保険として依頼どおり入れた（レビューも同見解）。
- `showMenu` の `SetForegroundWindow` ＋ `WM_NULL` の回避策は「見えない所有ウィンドウ」を前提とした文書化済みの形で、トップレベルにしたことで本来の前提に合うようになった（レビュー所見）。

---

## 5. 開発者の実機の確認

### 5.1 手順

1. 新しい exe を作る（`make build-windows` ほか）。起動し、通知領域に Tacpendium のアイコンが出ることを確かめる。
2. PowerShell で次を打つ（エクスプローラーを強制的に再起動する。数秒でタスクバーが戻る）。
   ```powershell
   Stop-Process -Name explorer -Force
   ```
3. タスクバーが戻ったあとも **Tacpendium のアイコンが通知領域に残っている**こと、**右クリックのメニュー（ブラウザで開く ・終了など）が出て使える**こと、ダブルクリックで既定の項目（ブラウザで開く）が動くことを確かめる。
4. （`M42-03` の経路）アプリ内のリストアなど、**同じプロセスでトレイを作り直す操作**をしたあとにも、2〜3 が成り立つことを確かめる。
5. （副作用の確認・任意）タスクバー ・Alt+Tab に Tacpendium の窓が**出ない**こと（`WS_EX_TOOLWINDOW`）。

### 5.2 結果

**開発者の返事（2026-11-02）：「動作問題なし」**＝Windows の実機で §5.1 の手順を確かめ、問題は無かった。⇒ 本件は完了。

---

## 6. `git diff --stat`（基点 `15d52a5` から）

本節を書き足す直前（コミット `d26662a`）の値。本節のぶん、完了報告の行数はこれより十数行多い。

```console
$ git diff --stat 15d52a5 HEAD
 ...1-tray-taskbar-created-fix-completion-report.md | 279 +++++++++++++++++++++
 .../20261101-tray-taskbar-created-fix-review.md    | 103 ++++++++
 docs/progress/progress-log.md                      |   6 +
 internal/desktop/tray_source_test.go               |  54 ++++
 internal/desktop/tray_windows.go                   |  30 ++-
 5 files changed, 463 insertions(+), 9 deletions(-)

$ git diff --stat 15d52a5 HEAD -- docs/process/parallel-board.md docs/handover/followup-backlog.md docs/design/ web/ go.mod go.sum | wc -l
0
```

`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`web/` ・`go.mod` ・`go.sum` は **0 行**。
