package appupdate

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// M49-02 レビュー 低-5: FailureKind の値と、画面の定数(web/src/constants/app-update.ts)の同期。
//
// ★FailureKind は internal/model に居ないため check-enum-sync.sh の対象外である
// (先例 = constants/backup.ts)。⇒ 片側だけ値を変えると、画面は知らない原因として
// 「応答がおかしい」を出し続け、テストも型検査も緑のままになる。ここで突き合わせる。
func TestFailureKindsAreMirroredInWebConstants(t *testing.T) {
	src, err := os.ReadFile(filepath.Join("..", "..", "..", "web", "src", "constants", "app-update.ts"))
	if err != nil {
		t.Fatalf("read web constants: %v", err)
	}
	for _, k := range []FailureKind{FailureUnreachable, FailureRateLimited, FailureBadResponse} {
		if !strings.Contains(string(src), `"`+string(k)+`"`) {
			t.Errorf("web/src/constants/app-update.ts に %q が無い", k)
		}
	}
	if !strings.Contains(string(src), `"`+ReleasesPageURL+`"`) {
		t.Errorf("web/src/constants/app-update.ts の APP_RELEASES_PAGE_URL が ReleasesPageURL(%q)と違う", ReleasesPageURL)
	}
}
