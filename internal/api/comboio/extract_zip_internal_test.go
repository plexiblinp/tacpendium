package comboio

import (
	"archive/zip"
	"bytes"
	"strings"
	"testing"
)

// M45-04: zip の中のファイル名は service/comboio の ComboCSVName / SetupCSVName を正とし、
// 取り込み側(extractZip)もそれを参照する。
//
// ★本テストは期待値をリテラルで持つ。⇒ 定数へ寄せた前後でファイル名が変わっていないこと
// (書き出し側は service/comboio/service_test.go の unzip(...)["combos.csv"] が固定する)と、
// 取り込み側が同じ名前を読むことを、両側から固定する。

func buildZip(t *testing.T, entries map[string]string) []byte {
	t.Helper()
	var buf bytes.Buffer
	zw := zip.NewWriter(&buf)
	for name, body := range entries {
		w, err := zw.Create(name)
		if err != nil {
			t.Fatalf("zip create %s: %v", name, err)
		}
		if _, err := w.Write([]byte(body)); err != nil {
			t.Fatalf("zip write %s: %v", name, err)
		}
	}
	if err := zw.Close(); err != nil {
		t.Fatalf("zip close: %v", err)
	}
	return buf.Bytes()
}

func TestExtractZip_ReadsLiteralEntryNames(t *testing.T) {
	data := buildZip(t, map[string]string{
		"combos.csv": "combo-body",
		"setups.csv": "setup-body",
	})
	combo, setup, err := extractZip(data)
	if err != nil {
		t.Fatalf("extractZip: %v", err)
	}
	if combo != "combo-body" || setup != "setup-body" {
		t.Errorf("got combo=%q setup=%q", combo, setup)
	}
}

func TestExtractZip_MissingComboEntryNamesTheFile(t *testing.T) {
	data := buildZip(t, map[string]string{"setups.csv": "setup-body"})
	_, _, err := extractZip(data)
	if err == nil {
		t.Fatal("combos.csv の無い zip が通った")
	}
	if !strings.Contains(err.Error(), "combos.csv") {
		t.Errorf("エラー文がファイル名を名指していない: %v", err)
	}
}
