package desktop

import (
	"path/filepath"
	"strings"
	"testing"
)

// M51-01 §4.6: OpenURL ・OpenFolder のエラーはトレイの失敗通知(MessageBox)の本文に出る。
// ⇒ 日英併記である(「日本語 / English」)。

func TestDisplayedErrors_AreBilingual(t *testing.T) {
	errs := map[string]error{
		"ftp URL":     ValidateURL("ftp://example.com/"),
		"hostless":    ValidateURL("http:///x"),
		"empty dir":   func() error { _, err := folderCommand("linux", ""); return err }(),
		"missing dir": OpenFolder(filepath.Join(t.TempDir(), "missing")),
	}
	for name, err := range errs {
		if err == nil {
			t.Fatalf("%s: エラーにならなかった", name)
		}
		if ja, en, ok := strings.Cut(err.Error(), " / "); !ok || ja == "" || en == "" {
			t.Errorf("%s のエラーが「日本語 / English」でない: %v", name, err)
		}
	}
}
