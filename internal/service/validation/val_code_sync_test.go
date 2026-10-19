package validation_test

import (
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// M45-04: 重複コンボの issue コードを、画面の定数(web/src/constants/api-error.ts の
// VAL_C02_DUPLICATE_COMBO)と突き合わせる。
//
// ★画面は本コードで重複を拾い分け、専用ダイアログ・取込の専用バッジへ回す。
// ⇒ 片側だけ値を変えると重複が汎用のエラーとして出るだけで、テストも型検査も緑のままになる。
// 先例 = internal/service/appupdate/failurekind_sync_test.go。
func TestCodeC02DuplicateIsMirroredInWebConstants(t *testing.T) {
	src, err := os.ReadFile(filepath.Join("..", "..", "..", "web", "src", "constants", "api-error.ts"))
	if err != nil {
		t.Fatalf("read web constants: %v", err)
	}
	want := `export const VAL_C02_DUPLICATE_COMBO = "` + validation.CodeC02Duplicate + `";`
	if !strings.Contains(string(src), want) {
		t.Errorf("web/src/constants/api-error.ts に %s が無い", want)
	}
}
