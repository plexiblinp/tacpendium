package desktop

import (
	"bytes"
	"os"
	"regexp"
	"testing"
)

// TestTrayWindowReceivesBroadcast は、トレイ用ウィンドウが "TaskbarCreated" の
// ブロードキャストを受け取れる形で作られていることを固定する。
//
// ★★なぜ要るか —— エクスプローラーが再起動すると "TaskbarCreated"
// (RegisterWindowMessage の値)が一斉送信される。受け取ったら wndProc が
// Shell_NotifyIcon(NIM_ADD) でアイコンを貼り直す。★しかしメッセージ専用の
// ウィンドウ(親 = HWND_MESSAGE)は Win32 の仕様でブロードキャストを受け取らない。
// ⇒ 貼り直しの分岐が在っても一度も呼ばれず、アイコンが消えたまま戻らない
// (トレイの「終了」も使えなくなる)。
//
// ★★なぜソースを読むか —— Windows の挙動は Linux の CI で実行できない。
// tray_windows.go は //go:build windows なので Linux ではコンパイルもされない。
// ⇒ 形(親の引数・拡張スタイル・貼り直しの分岐)だけを文字列として固定する。
// 実機での挙動は完了報告 §5 の手順で開発者が確かめる。
//
// 限界: gofmt の形に依存する。呼び出しの書き方を変えたら、本テストも合わせて直す
// (そのとき「親が 0 ・拡張スタイルが WS_EX_TOOLWINDOW」の意味は保つこと)。
func TestTrayWindowReceivesBroadcast(t *testing.T) {
	raw, err := os.ReadFile("tray_windows.go")
	if err != nil {
		t.Fatal(err)
	}
	// Windows のエディタが CRLF で保存しても「形が変わった」と誤って赤にしない
	// (.gitattributes は *.go を LF にするが、作業ツリーの保存までは縛れない)。
	b := bytes.ReplaceAll(raw, []byte("\r\n"), []byte("\n"))

	if regexp.MustCompile(`(?m)^\s*hwndMessage\b|^\s*hwndMessage,`).Match(b) {
		t.Fatal("HWND_MESSAGE の親でウィンドウを作っている（TaskbarCreated が届かない）")
	}
	// 下の形の検査は「1 つの呼び出し」しか見ないので、呼び出しが 1 か所であることも固定する
	// (2 つ目の CreateWindowExW を HWND_MESSAGE の親で足されると、形の検査は緑のままになる)。
	if n := bytes.Count(b, []byte("procCreateWindowExW.Call(")); n != 1 {
		t.Fatalf("procCreateWindowExW.Call( が %d か所ある（1 か所のはず。増やすなら本テストも直す）", n)
	}
	call := regexp.MustCompile(`procCreateWindowExW\.Call\(\n\t\twsExToolWindow,\n(?:\t\t[^\n]*\n){3}\t\t0, 0, hinst, 0,\n\t\)`)
	if !call.Match(b) {
		t.Fatal("CreateWindowExW の親が 0（トップレベル）でない、か形が変わった")
	}
	if !regexp.MustCompile(`(?m)^\s*wsExToolWindow\s*=\s*0x0*80\b`).Match(b) {
		t.Fatal("wsExToolWindow の値が WS_EX_TOOLWINDOW（0x00000080）でない")
	}
	if !regexp.MustCompile(`(?m)^\s*case taskbarCreatedMsg != 0 && message == taskbarCreatedMsg:`).Match(b) {
		t.Fatal("TaskbarCreated でアイコンを貼り直す処理が無い")
	}
}
