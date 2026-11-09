package main

import (
	"bytes"
	"context"
	"errors"
	"log/slog"
	"net"
	"strings"
	"sync"
	"testing"
	"unicode/utf16"

	"github.com/plexiblinp/tacpendium/internal/desktop"
)

// M51-01 §4.6: 起動時の案内(トレイ ・MessageBox の表題と本文 ・コンソールの起動案内)は日英併記である。
// ★起動時はフロントの言語を読めない(言語はブラウザごとに保存され、サーバは知らない)。

// hasASCIIWord は英語の語(ASCII の英字 3 字以上の並び)を含むかを返す。
func hasASCIIWord(s string) bool {
	run := 0
	for _, r := range s {
		if (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') {
			run++
			if run >= 3 {
				return true
			}
		} else {
			run = 0
		}
	}
	return false
}

// hasJapanese は仮名か漢字を含むかを返す(containsJapanese は仮名だけを見るため「終了」に当たらない)。
func hasJapanese(s string) bool {
	for _, r := range s {
		if (r >= 0x3040 && r <= 0x30ff) || (r >= 0x4e00 && r <= 0x9fff) {
			return true
		}
	}
	return false
}

func assertBilingual(t *testing.T, name, s string) {
	t.Helper()
	if !hasJapanese(s) {
		t.Errorf("%s に日本語が無い: %q", name, s)
	}
	ja, en, ok := strings.Cut(s, titleSeparator)
	if !ok {
		ja, en, ok = strings.Cut(s, "\n\n")
	}
	if !ok || !hasASCIIWord(en) || !hasJapanese(ja) {
		t.Errorf("%s が「日本語 / English」の形でない: %q", name, s)
	}
}

func TestStartupTexts_AreBilingual(t *testing.T) {
	for name, s := range map[string]string{
		"notifyTitleStartupFailed":  notifyTitleStartupFailed,
		"notifyTitleTrayFailed":     notifyTitleTrayFailed,
		"notifyTitleAlreadyRunning": notifyTitleAlreadyRunning,
		"trayLabelOpenApp":          trayLabelOpenApp,
		"trayLabelOpenSettings":     trayLabelOpenSettings,
		"trayLabelOpenConfigDir":    trayLabelOpenConfigDir,
		"trayLabelOpenLogDir":       trayLabelOpenLogDir,
		"trayLabelOpenDBDir":        trayLabelOpenDBDir,
		"trayLabelQuit":             trayLabelQuit,
		"trayQuitPrompt":            trayQuitPrompt,
		"argUsage":                  argUsage,
	} {
		assertBilingual(t, name, s)
	}
}

// ★★ログのメッセージは変えない(M51-01 §4.6)。表題 ・項目名は slog のメッセージを兼ねるため、
// logTitle が着手前の日本語の値を返すことを逐語で固定する。
func TestLogTitle_KeepsLogMessagesUnchanged(t *testing.T) {
	// ★表(スライス)で持つ——map のキーに logTitle の結果を使うと、値が衝突したとき行が黙って消える。
	cases := []struct{ title, want string }{
		{notifyTitleStartupFailed, "Tacpendium を起動できませんでした"},
		{notifyTitleTrayFailed, "Tacpendium: 通知領域にアイコンを表示できませんでした"},
		{notifyTitleAlreadyRunning, "Tacpendium は既に起動しています"},
		{trayLabelOpenApp, "ブラウザで開く"},
		{trayLabelOpenSettings, "設定画面をブラウザで開く"},
		{trayLabelOpenConfigDir, "設定ファイルのフォルダを開く"},
		{trayLabelOpenLogDir, "ログフォルダを開く"},
		{trayLabelOpenDBDir, "DB のフォルダを開く"},
		{trayLabelQuit, "終了"},
		{"区切りの無い表題", "区切りの無い表題"},
	}
	for _, c := range cases {
		if got := logTitle(c.title); got != c.want {
			t.Errorf("logTitle(%q) = %q, want %q", c.title, got, c.want)
		}
	}
}

// swapSlog は slog の既定の出力を差し替えて、書かれたメッセージを返す。
func swapSlog(t *testing.T) *bytes.Buffer {
	t.Helper()
	var buf bytes.Buffer
	prev := slog.Default()
	slog.SetDefault(slog.New(slog.NewTextHandler(&buf, nil)))
	t.Cleanup(func() { slog.SetDefault(prev) })
	return &buf
}

func TestReportFatal_LogsJapaneseTitleOnly(t *testing.T) {
	swapAlert(t)
	swapOpenFolder(t)
	setConfigPathForReport(t, "")
	buf := swapSlog(t)

	reportFatal(errors.New("boom"))

	if !strings.Contains(buf.String(), `msg="Tacpendium を起動できませんでした"`) {
		t.Errorf("ログのメッセージが変わった: %s", buf.String())
	}
	if strings.Contains(buf.String(), "could not start") {
		t.Errorf("ログのメッセージに英語の表題が混ざった: %s", buf.String())
	}
}

func TestNotifyProblem_LogsJapaneseLabelOnly(t *testing.T) {
	captured := swapAlert(t)
	buf := swapSlog(t)

	notifyProblem(trayLabelOpenLogDir, errors.New("x"))

	if !strings.Contains(buf.String(), `msg=ログフォルダを開く`) {
		t.Errorf("ログのメッセージが変わった: %s", buf.String())
	}
	// ★MessageBox の表題は併記のまま。
	if len(*captured) != 1 || !strings.HasPrefix((*captured)[0], trayLabelOpenLogDir+"|") {
		t.Errorf("通知 = %v", *captured)
	}
}

func TestFatalMessage_ConfigPathIsBilingual(t *testing.T) {
	got := fatalMessage(errors.New("e"), "/x/config.toml", true)
	for _, want := range []string{"設定ファイル: /x/config.toml", "このフォルダを開きます", "Config file: /x/config.toml", "Press OK to open this folder."} {
		if !strings.Contains(got, want) {
			t.Errorf("本文に %q が無い: %q", want, got)
		}
	}
	got = fatalMessage(errors.New("e"), "/x/config.toml", false)
	for _, want := range []string{"(参考) 設定ファイル: /x/config.toml", "(Reference) Config file: /x/config.toml"} {
		if !strings.Contains(got, want) {
			t.Errorf("本文に %q が無い: %q", want, got)
		}
	}
}

func TestPrintStartupNotice_IsBilingual(t *testing.T) {
	cases := []struct {
		name string
		mode string
		ips  []net.IP
		tray bool
		want []string
	}{
		{"local", "local", nil, false, []string{"Tacpendium が起動しました", "Tacpendium has started", "Open on this PC", "To quit, close this window."}},
		{"lan", "lan", []net.IP{net.ParseIP("192.168.1.2")}, true, []string{"Open from a phone", "Windows Firewall", "right-click the notification-area icon"}},
		{"lan-noip", "lan", nil, false, []string{"no network IP address was found"}},
	}
	for _, c := range cases {
		var buf bytes.Buffer
		printStartupNotice(&buf, c.mode, 47318, c.ips, c.tray)
		for _, w := range c.want {
			if !strings.Contains(buf.String(), w) {
				t.Errorf("%s: 起動案内に %q が無い:\n%s", c.name, w, buf.String())
			}
		}
	}
}

// ★ツールチップは 128 要素の UTF-16 に入れる(tray_windows.go の szTip)。超えると黙って切れる。
// ⇒ 併記にしても、長い LAN の URL と合わせて 127 以内であること。
func TestTrayTooltip_FitsInTheWindowsLimit(t *testing.T) {
	d, _ := testDeps()
	d.AppURL = "http://255.255.255.255:65535/"
	m := buildTrayMenu(d)
	if n := len(utf16.Encode([]rune(m.Tooltip))); n > 127 {
		t.Errorf("ツールチップが %d 要素(127 を超える): %q", n, m.Tooltip)
	}
	assertBilingual(t, "tooltip", strings.SplitN(m.Tooltip, "\n", 2)[0])
}

func TestRunResident_TrayFailureBodyIsBilingual(t *testing.T) {
	srv := newFakeServer(nil)
	tray := newFakeTray(errors.New("Shell_NotifyIconW failed"))

	var mu sync.Mutex
	var body string
	errCh := make(chan error, 1)
	go func() {
		errCh <- runResident(srv, "127.0.0.1:0", "http://localhost:47318/", tray, func(_ string, err error) {
			mu.Lock()
			body = err.Error()
			mu.Unlock()
		}, func(quit func()) desktop.TrayMenu { return desktop.TrayMenu{} })
	}()

	srv.waitStarted(t)
	if err := srv.Shutdown(context.Background()); err != nil {
		t.Fatal(err)
	}
	if err := <-errCh; err != nil {
		t.Fatalf("runResident: %v", err)
	}
	mu.Lock()
	defer mu.Unlock()
	for _, w := range []string{"タスク マネージャー", "Task Manager", "http://localhost:47318/"} {
		if !strings.Contains(body, w) {
			t.Errorf("本文に %q が無い: %q", w, body)
		}
	}
}
