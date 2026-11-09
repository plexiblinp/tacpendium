# 投入プロンプト: 通知領域のアイコンがエクスプローラーの再起動で消えて戻らない不具合を直す（改善レーン・単発）

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-11-01・`D-1234`） |
| 宛先 | **武装しない** Claude Code セッション（`main` から起こす。`internal/` が見える作業ツリー） |
| 題 | Windows で `explorer.exe` が再起動すると、Tacpendium の通知領域のアイコンが消えて戻らない（`internal/desktop`） |
| 目的 | **再起動の後もアイコンを貼り直し、トレイの「終了」を使える状態に保つ**（今はアイコンが消えると、止めるのにタスク マネージャーが要る） |
| 前提 | (1) 開発者の連絡（2026-11-01）＝同じコードを移植した開発者の別アプリ（plexiblinpToDo の `internal/tray`）で Windows の実機で再現し、下の直し方で直ることを実機で確かめた。**本リポジトリでの再現 ・原因の行は未確認**（設計卓は実装ソースを読めない）。(2) 設計書に HWND ・`TaskbarCreated` の記述は無い＝CHANGE は見込みなし。(3) followup `tray-icon-lost-after-explorer-restart` |
| 並列 | 走行中の `M53-08`（`web/` の依存と zod）・`M51-02a`（`web/src` の文言）と並列で可。**`internal/desktop` は本セッションだけが触る** |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。Windows の通知領域のアイコンが、エクスプローラーの再起動で消えて戻らない不具合を直します。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. **`git branch --show-current` を単独で打つ。** `main` か空なら、開発者へ「claude/ ブランチがありません。`claude/tray-taskbar-created-fix` を作ってよいですか」と聞く。許されたら `git branch claude/tray-taskbar-created-fix` を 1 回だけ打つ（切り替えはしない。コミットのたびに別の呼び出しで `git branch -f claude/tray-taskbar-created-fix HEAD`）。push は `git push origin <ブランチ名>` の単一形だけ。
2. **設計卓のブランチが main に入っていることを確かめる**＝`grep -n 'D-1234' docs/process/parallel-board.md` が 1 行以上。無ければ開発者へ「設計卓のブランチのマージが届いていません」と伝えて待つ。
3. `bash scripts/check-artifact-integrity.sh` を回す。

## 立ち位置

- **`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` を編集しない。** 番号を自分で振らない。
- **新規依存を足さない。** 触るのは `internal/desktop` だけの見込み（ほかを触るなら理由を報告に書く）。
- 出力は**完了報告 1 本**＝`docs/progress/20261101-tray-taskbar-created-fix-completion-report.md`。`docs/progress/progress-log.md` に索引の行を 1 行足す。**レビュー**は `/review_plan` 相当の独立したレビューを 1 回通し、`docs/progress/20261101-tray-taskbar-created-fix-review.md` に残す（「高」の不採用は開発者に確かめる）。

## 起きること（開発者が別アプリの実機で再現 ・本リポジトリは未確認）

- `Stop-Process -Name explorer -Force` などでエクスプローラーが再起動すると、タスクバーは戻るのに、Tacpendium のアイコンだけが戻らない。
- アプリそのものは動き続ける。トレイの「終了」が使えなくなる。

## 見立てられている原因（★まず本リポジトリで実査する）

- 場所＝`internal/desktop/tray_windows.go` の `createMessageWindow`。`CreateWindowExW` の親に `hwndMessage`（`HWND_MESSAGE`）を渡し、メッセージ専用のウィンドウを作っている。
- エクスプローラーの再起動の知らせ `"TaskbarCreated"`（`RegisterWindowMessage` の値）は、一斉送信（ブロードキャスト）で届く。**メッセージ専用のウィンドウは、Win32 の仕様でブロードキャストを受け取らない。**
- そのため `wndProc` の `case taskbarCreatedMsg != 0 && message == taskbarCreatedMsg:`（アイコンを貼り直す処理）が一度も呼ばれない。変数 `taskbarCreatedMsg` のコメントには「貼り直さないと消える」と書かれていて、意図はあったのに働いていない。

**★実査すること**（報告 §1 に行番号つきで書く）：(1) 上の 3 点が本リポジトリのコードでも同じか ／ (2) `hwndMessage` を使う箇所の全数 ／ (3) ウィンドウを作る ・クラスを登録する経路の全数（`M42-03` の同じプロセスでの再起動＝`ResetTray` → `RunTray` を含む）／ (4) `tray_sizes_windows_amd64.go` の構造体の大きさの検査と、`make check-windows` が今緑であること。**見立てと違えば、直す前に止めて開発者に報告する。**

## 直し方（別アプリで実機確認済みの形）

`CreateWindowExW` を、**見えないトップレベルのウィンドウ**として作る。

```go
// 親を HWND_MESSAGE にしない。メッセージ専用のウィンドウはブロードキャストを受け取らないので、
// TaskbarCreated が届かず、エクスプローラーの再起動の後にアイコンを貼り直せない。
// 見えないトップレベルのウィンドウなら届く（WS_VISIBLE が無いので画面には出ない）。
hwnd, _, callErr := procCreateWindowExW.Call(
	wsExToolWindow, // 0x00000080 = WS_EX_TOOLWINDOW（タスクバー・Alt+Tab に出さない）
	uintptr(unsafe.Pointer(className)),
	uintptr(unsafe.Pointer(mustUTF16("tacpendium"))),
	0, 0, 0, 0, 0,
	0, 0, hinst, 0, // 親は 0（トップレベル）
)
```

- 定数 `hwndMessage` を消し、`wsExToolWindow = 0x00000080` を足す。
- ファイル冒頭の説明（"a message-only window (HWND_MESSAGE) is created" など）を、実態に合わせて直す。関数名 `createMessageWindow` を変えるかは任せる（変えるなら呼び手の全数を直す）。
- `M42-03` の同じプロセスでの再起動（`ResetTray` → `RunTray`）は、毎回ウィンドウを作り直す。クラスの二度目の登録の失敗は今までどおり無視してよい（実査 (3) で確かめる）。
- **副作用**＝トップレベルになるので `WM_QUERYENDSESSION` ・`WM_ENDSESSION` も届くようになる。`DefWindowProc` に任せるかぎり挙動は変わらない。**これらを使うかどうかは範囲外**（報告 §4 に書くだけ）。

## 手順（★まず赤くなるテストを足してから直す）

1. **Linux の CI でも回るテストを `internal/desktop` に足す**（Windows の挙動は Linux で実行できないので、`tray_windows.go` をソースとして読む）。見るもの＝(a) `hwndMessage` を親に渡していない ／ (b) `procCreateWindowExW.Call` の第 1 引数が `wsExToolWindow` で、親の引数が `0` ／ (c) `taskbarCreatedMsg != 0 && message == taskbarCreatedMsg` の分岐が在る。別アプリの例（**正規表現の空白 ・タブの扱いは本リポジトリの `gofmt` の形に合わせてよい**。合わせたら報告に書く）：

```go
func TestTrayWindowReceivesBroadcast(t *testing.T) {
	b, err := os.ReadFile("tray_windows.go")
	if err != nil {
		t.Fatal(err)
	}
	if regexp.MustCompile(`(?m)^\s*hwndMessage\b|^\s*hwndMessage,`).Match(b) {
		t.Fatal("HWND_MESSAGE の親でウィンドウを作っている（TaskbarCreated が届かない）")
	}
	call := regexp.MustCompile(`procCreateWindowExW\.Call\(\n\t\twsExToolWindow,\n(?:\t\t[^\n]*\n){3}\t\t0, 0, hinst, 0,\n\t\)`)
	if !call.Match(b) {
		t.Fatal("CreateWindowExW の親が 0（トップレベル）でない、か形が変わった")
	}
	if !regexp.MustCompile(`taskbarCreatedMsg != 0 && message == taskbarCreatedMsg`).Match(b) {
		t.Fatal("TaskbarCreated でアイコンを貼り直す処理が無い")
	}
}
```

2. **直す前の版でテストを回し、赤になる出力を貼る**（赤の理由が (a) か (b) であること）。
3. 直す。**テストを書き換えずに**緑になる出力を貼る。
4. **陽性対照**＝親を `hwndMessage` に戻すと赤になる出力 ／ 貼り直しの分岐を消すと赤になる出力（**1 か所ずつ壊す**）。必ず戻し、`git status --short` を貼る。
5. **全数**＝`go test -count=1 ./...` ・`go test -count=1 -tags=debug ./...` ・`make check-windows`（Windows 向けのコンパイルと構造体の大きさの検査）・`check-*.sh` の全数（`check-artifact-integrity.sh` を最初に）。**`web/` は触らないので Vitest ・E2E は回さなくてよい**（回さなかったと報告に書く）。

## 開発者に頼む実機の確認（報告 §5 に手順として書く）

1. 新しい exe（`make build-windows` ほか）を起動し、通知領域にアイコンが出ることを確かめる。
2. PowerShell で `Stop-Process -Name explorer -Force` を打つ。
3. タスクバーが戻ったあともアイコンが残り、右クリックのメニュー（ブラウザで開く ・終了など）が使えることを確かめる。
4. （`M42-03` の経路）アプリ内のリストアなど、同じプロセスでトレイを作り直す操作の後にも、1〜3 が成り立つこと。

## 報告の形（完了報告）

- **§1 実査**（上の (1)〜(4)。行番号つき）。
- **§2 直したこと**（差分の要約 ・テストの正規表現を本リポジトリの形に合わせたか）。
- **§3 テスト**（赤 → 緑 ・陽性対照 ・全数の出力を逐語で。コマンドはコードブロックへ）。
- **§4 申し送り**（`WM_QUERYENDSESSION` ・`WM_ENDSESSION` が届くようになった件 ・ほかに気づいたこと。followup の原稿の形で）。
- **§5 開発者の実機の確認の手順と結果**（結果は開発者の返事を受けて追記）。
- `git diff --stat` を貼る（`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`web/` ・`go.mod` ・`go.sum` は 0 行のはず）。
- コミットして push する（最初にすることの 1 のとおり）。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
