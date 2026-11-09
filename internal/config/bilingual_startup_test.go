package config

import (
	"path/filepath"
	"strings"
	"testing"
)

// M51-01 §4.6: 起動時に出る設定の検証エラーは日英併記である。
// ★★ただし ValidateDataPath の戻り値そのものは PUT /api/config の message でもあるため、
// 文面を変えない(サーバの文面は変えない＝指示書 §1.3)。⇒ 併記は起動の経路(validate)だけで行う。

func TestValidateDataPath_APIMessageUnchanged(t *testing.T) {
	if got := ValidateDataPath(filepath.Join("a", "..", "..", "b")); got != `パスに ".." を含めることはできません(アプリ管轄外への書き込み防止)` {
		t.Errorf("ValidateDataPath の文面が変わった: %q", got)
	}
	if strings.Contains(ValidateDataPath(filepath.Join("a", "..", "..", "b")), " / ") {
		t.Error("API の文面に英語を足してはならない")
	}
}

func TestBilingualDataPathMessage(t *testing.T) {
	for _, msg := range []string{msgDataPathParentRef, msgDataPathRootUnresolved, msgDataPathOutsideRoots} {
		got := bilingualDataPathMessage(msg)
		if !strings.HasPrefix(got, msg+" / ") || len(got) <= len(msg)+3 {
			t.Errorf("併記になっていない: %q", got)
		}
	}
	if got := bilingualDataPathMessage("未知の文面"); got != "未知の文面" {
		t.Errorf("英語の無い文面は消さずにそのまま返す: %q", got)
	}
}

func TestValidate_DataPathErrorIsBilingual(t *testing.T) {
	c := Default()
	c.Database.Path = filepath.Join("a", "..", "..", "b")
	err := c.validate()
	if err == nil {
		t.Fatal("validate が .. を通した")
	}
	for _, w := range []string{"含めることはできません", `cannot contain ".."`} {
		if !strings.Contains(err.Error(), w) {
			t.Errorf("起動時のエラーに %q が無い: %v", w, err)
		}
	}
}

func TestParseAllowedHost_ErrorsAreBilingual(t *testing.T) {
	for _, raw := range []string{"", "*.com", "[1.2.3.4]", "http://x"} {
		_, _, err := ParseAllowedHost(raw)
		if err == nil {
			t.Fatalf("%q が通った", raw)
		}
		ja, en, ok := strings.Cut(err.Error(), " / ")
		if !ok || ja == "" || en == "" {
			t.Errorf("%q のエラーが「日本語 / English」でない: %v", raw, err)
		}
	}
}
