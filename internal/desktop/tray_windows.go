//go:build windows

// Notification-area (system tray) residency for Windows, written directly
// against the Win32 API through syscall.NewLazyDLL (M34).
//
// Shape of a tray app in Win32: you need a window to receive the icon's
// callbacks, but you do not want a visible one — so an invisible top-level
// window (no WS_VISIBLE, WS_EX_TOOLWINDOW so it stays off the taskbar and
// Alt+Tab) is created, the icon is registered against it with
// Shell_NotifyIconW, and a normal GetMessage/DispatchMessage loop runs on a
// locked OS thread. It is deliberately NOT a message-only window
// (HWND_MESSAGE): those do not receive broadcasts, so the "TaskbarCreated"
// message sent when Explorer restarts would never arrive and the icon could
// not be re-added. The right-click menu is a plain popup menu shown with
// TPM_RETURNCMD so the selection comes back inline instead of via WM_COMMAND.
package desktop

import (
	"errors"
	"fmt"
	"runtime"
	"sync"
	"syscall"
	"time"
	"unsafe"
)

var (
	procRegisterClassExW         = user32.NewProc("RegisterClassExW")
	procCreateWindowExW          = user32.NewProc("CreateWindowExW")
	procDefWindowProcW           = user32.NewProc("DefWindowProcW")
	procDestroyWindow            = user32.NewProc("DestroyWindow")
	procGetMessageW              = user32.NewProc("GetMessageW")
	procPeekMessageW             = user32.NewProc("PeekMessageW")
	procTranslateMessage         = user32.NewProc("TranslateMessage")
	procDispatchMessageW         = user32.NewProc("DispatchMessageW")
	procPostMessageW             = user32.NewProc("PostMessageW")
	procPostQuitMessage          = user32.NewProc("PostQuitMessage")
	procRegisterWindowMessageW   = user32.NewProc("RegisterWindowMessageW")
	procCreatePopupMenu          = user32.NewProc("CreatePopupMenu")
	procDestroyMenu              = user32.NewProc("DestroyMenu")
	procAppendMenuW              = user32.NewProc("AppendMenuW")
	procTrackPopupMenu           = user32.NewProc("TrackPopupMenu")
	procSetForegroundWindow      = user32.NewProc("SetForegroundWindow")
	procGetCursorPos             = user32.NewProc("GetCursorPos")
	procLoadIconW                = user32.NewProc("LoadIconW")
	procCreateIconFromResourceEx = user32.NewProc("CreateIconFromResourceEx")
	procDestroyIcon              = user32.NewProc("DestroyIcon")
	procGetSystemMetrics         = user32.NewProc("GetSystemMetrics")

	procShellNotifyIconW = shell32.NewProc("Shell_NotifyIconW")

	procGetModuleHandleW = kernel32.NewProc("GetModuleHandleW")
)

const (
	wmNull          = 0x0000
	wmDestroy       = 0x0002
	wmQuit          = 0x0012
	wmRButtonUp     = 0x0205
	wmLButtonDblClk = 0x0203
	wmApp           = 0x8000

	// Icon callbacks land on wmTrayCallback; StopTray posts wmTrayQuit.
	wmTrayCallback = wmApp + 1
	wmTrayQuit     = wmApp + 2

	pmRemove = 0x0001

	nimAdd    = 0x0
	nimDelete = 0x2

	nifMessage = 0x01
	nifIcon    = 0x02
	nifTip     = 0x04

	mfString = 0x0000

	tpmRightButton = 0x0002
	tpmNoNotify    = 0x0080
	tpmReturnCmd   = 0x0100

	idiApplication = 32512

	// CreateIconFromResourceEx の引数(winuser.h)。
	iconFIcon    = 1          // fIcon = TRUE(カーソルではなくアイコンとして作る)
	iconVersion3 = 0x00030000 // dwVersion。.ico のリソースはバージョン 3 である
	smCXSmIcon   = 49
	smCYSmIcon   = 50

	// WS_EX_TOOLWINDOW: keeps the (invisible) tray window off the taskbar and Alt+Tab.
	wsExToolWindow = 0x00000080
)

type wndClassExW struct {
	cbSize        uint32
	style         uint32
	lpfnWndProc   uintptr
	cbClsExtra    int32
	cbWndExtra    int32
	hInstance     syscall.Handle
	hIcon         syscall.Handle
	hCursor       syscall.Handle
	hbrBackground syscall.Handle
	lpszMenuName  *uint16
	lpszClassName *uint16
	hIconSm       syscall.Handle
}

type notifyIconDataW struct {
	cbSize           uint32
	hWnd             syscall.Handle
	uID              uint32
	uFlags           uint32
	uCallbackMessage uint32
	hIcon            syscall.Handle
	szTip            [128]uint16
	dwState          uint32
	dwStateMask      uint32
	szInfo           [256]uint16
	uVersion         uint32
	szInfoTitle      [64]uint16
	dwInfoFlags      uint32
	guidItem         [16]byte
	hBalloonIcon     syscall.Handle
}

type point struct{ x, y int32 }

type msgW struct {
	hwnd    syscall.Handle
	message uint32
	wParam  uintptr
	lParam  uintptr
	time    uint32
	pt      point
}

// tray holds the single live icon. One resident icon per process is all the
// app needs, so the state is package-level rather than threaded
// through the Win32 callback via SetWindowLongPtr.
var tray struct {
	mu      sync.Mutex
	hwnd    syscall.Handle
	hicon   syscall.Handle
	menu    TrayMenu
	stopped bool // StopTray called before the window existed
}

var (
	wndProcOnce sync.Once
	wndProcPtr  uintptr
	// TaskbarCreated is broadcast when Explorer restarts; the icon must be
	// re-added or it silently disappears for the rest of the session.
	taskbarCreatedMsg uint32
)

// RunTray shows the notification-area icon and pumps its message loop until
// StopTray is called (or the user picks an entry that stops the tool). It
// blocks, and must be called from the goroutine that owns the main thread.
func RunTray(m TrayMenu) error {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()

	tray.mu.Lock()
	if tray.stopped {
		tray.mu.Unlock()
		return nil // 起動より先に停止が要求されていた
	}
	tray.menu = m
	tray.mu.Unlock()

	hwnd, err := createTrayWindow()
	if err != nil {
		return err
	}
	hicon := loadTrayIcon()

	tray.mu.Lock()
	tray.hwnd, tray.hicon = hwnd, hicon
	stopped := tray.stopped
	tray.mu.Unlock()

	if err := addIcon(hwnd, hicon, m.Tooltip); err != nil {
		destroyTrayOnThisThread()
		return err
	}
	if stopped { // RunTray とほぼ同時に StopTray が来た場合
		destroyTrayOnThisThread()
		return nil
	}
	defer destroyTrayOnThisThread()

	var msg msgW
	for {
		r, _, _ := procGetMessageW.Call(uintptr(unsafe.Pointer(&msg)), 0, 0, 0)
		if r == 0 { // WM_QUIT
			return nil
		}
		if int32(r) == -1 {
			return fmt.Errorf("メッセージループが異常終了しました / The message loop ended abnormally")
		}
		procTranslateMessage.Call(uintptr(unsafe.Pointer(&msg)))
		procDispatchMessageW.Call(uintptr(unsafe.Pointer(&msg)))
	}
}

// ResetTray lets RunTray be called again after StopTray (M42-03: the app restarts
// in the same process after an in-app restore). Call it only after RunTray has returned.
func ResetTray() {
	tray.mu.Lock()
	defer tray.mu.Unlock()
	tray.stopped = false
	tray.menu = TrayMenu{}
}

// destroyTrayOnThisThread tears the icon down and then drops the WM_QUIT that
// DestroyWindow leaves behind (wndProc answers WM_DESTROY with PostQuitMessage).
// ★Must run on the thread that pumped the loop. Without the drain, a later
// RunTray on the same OS thread (M42-03 restart) would see the stale WM_QUIT
// at once and stop the restarted app.
func destroyTrayOnThisThread() {
	destroyTray()
	var msg msgW
	for {
		r, _, _ := procPeekMessageW.Call(uintptr(unsafe.Pointer(&msg)), 0, wmQuit, wmQuit, pmRemove)
		if r == 0 {
			return
		}
	}
}

// StopTray tears the icon down and lets RunTray return. Safe to call from any
// goroutine, more than once, and before RunTray ever started.
func StopTray() {
	tray.mu.Lock()
	tray.stopped = true
	hwnd := tray.hwnd
	tray.mu.Unlock()
	if hwnd != 0 {
		procPostMessageW.Call(uintptr(hwnd), wmTrayQuit, 0, 0)
	}
}

// createTrayWindow creates the invisible top-level window that owns the icon.
// It is called on every RunTray, so the M42-03 in-process restart gets a fresh
// window; the class registration is shared and only succeeds the first time.
func createTrayWindow() (syscall.Handle, error) {
	hinst, _, _ := procGetModuleHandleW.Call(0)
	className, err := syscall.UTF16PtrFromString("TacpendiumTrayWindow")
	if err != nil {
		return 0, err
	}
	wndProcOnce.Do(func() {
		wndProcPtr = syscall.NewCallback(wndProc)
		if n, _, _ := procRegisterWindowMessageW.Call(uintptr(unsafe.Pointer(mustUTF16("TaskbarCreated")))); n != 0 {
			taskbarCreatedMsg = uint32(n)
		}
	})
	wc := wndClassExW{
		cbSize:        uint32(unsafe.Sizeof(wndClassExW{})),
		lpfnWndProc:   wndProcPtr,
		hInstance:     syscall.Handle(hinst),
		lpszClassName: className,
	}
	// クラス名は同一プロセス内で使い回される。二度目の登録失敗は無視してよい
	// (ERROR_CLASS_ALREADY_EXISTS)。
	procRegisterClassExW.Call(uintptr(unsafe.Pointer(&wc)))

	// 親を HWND_MESSAGE にしない。メッセージ専用のウィンドウはブロードキャストを受け取らないので、
	// TaskbarCreated が届かず、エクスプローラーの再起動の後にアイコンを貼り直せない。
	// 見えないトップレベルのウィンドウなら届く(WS_VISIBLE が無いので画面には出ない)。
	// 拡張スタイルは WS_EX_TOOLWINDOW(タスクバー・Alt+Tab に出さない)、親は 0(トップレベル)。
	// ★形は tray_source_test.go が固定している。
	hwnd, _, callErr := procCreateWindowExW.Call(
		wsExToolWindow,
		uintptr(unsafe.Pointer(className)),
		uintptr(unsafe.Pointer(mustUTF16("tacpendium"))),
		0, 0, 0, 0, 0,
		0, 0, hinst, 0,
	)
	if hwnd == 0 {
		return 0, fmt.Errorf("常駐用ウィンドウを作成できません / Cannot create the resident window: %w", callErr)
	}
	return syscall.Handle(hwnd), nil
}

// loadTrayIcon turns the embedded .ico into an HICON. On any failure it falls
// back to the generic application icon: a missing icon means the user cannot
// see that the tool is running, which is the whole feature.
func loadTrayIcon() syscall.Handle {
	if img, err := iconImage(iconICO); err == nil {
		cx, _, _ := procGetSystemMetrics.Call(smCXSmIcon)
		cy, _, _ := procGetSystemMetrics.Call(smCYSmIcon)
		h, _, _ := procCreateIconFromResourceEx.Call(
			uintptr(unsafe.Pointer(&img[0])), uintptr(len(img)),
			iconFIcon,
			iconVersion3,
			cx, cy, 0,
		)
		if h != 0 {
			return syscall.Handle(h)
		}
	}
	h, _, _ := procLoadIconW.Call(0, idiApplication)
	return syscall.Handle(h)
}

func newNotifyData(hwnd, hicon syscall.Handle, tooltip string) notifyIconDataW {
	nid := notifyIconDataW{
		cbSize:           uint32(unsafe.Sizeof(notifyIconDataW{})),
		hWnd:             hwnd,
		uID:              1,
		uFlags:           nifMessage | nifIcon | nifTip,
		uCallbackMessage: wmTrayCallback,
		hIcon:            hicon,
	}
	copyUTF16(nid.szTip[:], tooltip)
	return nid
}

// addIcon registers the icon, retrying briefly: Shell_NotifyIcon can fail while
// Explorer is still coming up (login / restart).
func addIcon(hwnd, hicon syscall.Handle, tooltip string) error {
	nid := newNotifyData(hwnd, hicon, tooltip)
	for attempt := 0; attempt < 3; attempt++ {
		if r, _, _ := procShellNotifyIconW.Call(nimAdd, uintptr(unsafe.Pointer(&nid))); r != 0 {
			return nil
		}
		time.Sleep(500 * time.Millisecond)
	}
	return errors.New("通知領域にアイコンを登録できません / Cannot add the icon to the notification area")
}

func destroyTray() {
	tray.mu.Lock()
	hwnd, hicon := tray.hwnd, tray.hicon
	tray.hwnd, tray.hicon = 0, 0
	tray.mu.Unlock()
	if hwnd == 0 {
		return
	}
	nid := newNotifyData(hwnd, hicon, "")
	procShellNotifyIconW.Call(nimDelete, uintptr(unsafe.Pointer(&nid)))
	if hicon != 0 {
		procDestroyIcon.Call(uintptr(hicon))
	}
	procDestroyWindow.Call(uintptr(hwnd))
}

func wndProc(hwnd syscall.Handle, message uint32, wParam, lParam uintptr) uintptr {
	switch {
	case message == wmTrayQuit:
		procPostQuitMessage.Call(0)
		return 0
	case message == wmDestroy:
		procPostQuitMessage.Call(0)
		return 0
	case taskbarCreatedMsg != 0 && message == taskbarCreatedMsg:
		// Explorer が再起動した。アイコンを貼り直さないと以後見えなくなる。
		tray.mu.Lock()
		h, icon, tip := tray.hwnd, tray.hicon, tray.menu.Tooltip
		tray.mu.Unlock()
		if h != 0 {
			nid := newNotifyData(h, icon, tip)
			procShellNotifyIconW.Call(nimAdd, uintptr(unsafe.Pointer(&nid)))
		}
		return 0
	case message == wmTrayCallback:
		// 既定バージョンの通知では lParam の LOWORD がマウスメッセージ。
		switch uint32(lParam) & 0xffff {
		case wmRButtonUp:
			showMenu(hwnd)
		case wmLButtonDblClk:
			invokeDefaultItem()
		}
		return 0
	}
	r, _, _ := procDefWindowProcW.Call(uintptr(hwnd), uintptr(message), wParam, lParam)
	return r
}

// showMenu pops the right-click menu at the cursor. The SetForegroundWindow
// call before and the WM_NULL post after are the documented workaround for the
// menu refusing to dismiss when the owner has no visible window.
func showMenu(hwnd syscall.Handle) {
	tray.mu.Lock()
	items := tray.menu.Items
	tray.mu.Unlock()
	if len(items) == 0 {
		return
	}

	hmenu, _, _ := procCreatePopupMenu.Call()
	if hmenu == 0 {
		return
	}
	defer procDestroyMenu.Call(hmenu)
	for i, it := range items {
		procAppendMenuW.Call(hmenu, mfString, uintptr(i+1),
			uintptr(unsafe.Pointer(mustUTF16(it.Label))))
	}

	var pt point
	procGetCursorPos.Call(uintptr(unsafe.Pointer(&pt)))
	procSetForegroundWindow.Call(uintptr(hwnd))
	cmd, _, _ := procTrackPopupMenu.Call(hmenu,
		tpmRightButton|tpmReturnCmd|tpmNoNotify,
		uintptr(pt.x), uintptr(pt.y), 0, uintptr(hwnd), 0)
	procPostMessageW.Call(uintptr(hwnd), wmNull, 0, 0)

	if cmd >= 1 && int(cmd) <= len(items) {
		invoke(items[cmd-1])
	}
}

func invokeDefaultItem() {
	tray.mu.Lock()
	items := tray.menu.Items
	tray.mu.Unlock()
	for _, it := range items {
		if it.Default {
			invoke(it)
			return
		}
	}
}

// invoke runs a menu action off the message-loop thread so a confirmation
// dialog (or a graceful HTTP shutdown) never freezes the icon.
func invoke(it TrayItem) {
	if it.OnClick == nil {
		return
	}
	go it.OnClick()
}

func mustUTF16(s string) *uint16 {
	p, err := syscall.UTF16PtrFromString(s)
	if err != nil {
		// NUL を含む文字列だけが失敗する。ここに来る値は全てリテラル/自前生成。
		p, _ = syscall.UTF16PtrFromString("")
	}
	return p
}

// copyUTF16 writes s into a fixed-size UTF-16 field, always NUL-terminated.
//
// ★deprecated な syscall.StringToUTF16 は使わない: 同関数は NUL を含む文字列で
// panic する(CLAUDE.md §4「パニックは原則使わない」)。現在の呼び出し元は
// リテラル由来の Tooltip だけだが、M34-02 でツールチップを設定値から組み立てると
// panic 経路になる。UTF16FromString はエラーを返すので、その場合は空文字を書く。
func copyUTF16(dst []uint16, s string) {
	src, err := syscall.UTF16FromString(s)
	if err != nil {
		// NUL を含むなど変換できない文字列。空文字(NUL 終端のみ)を書いて続行する。
		src = []uint16{0}
	}
	if len(src) > len(dst) {
		src = src[:len(dst)]
		src[len(src)-1] = 0
	}
	copy(dst, src)
}
