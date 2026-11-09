// Package health はヘルスチェックエンドポイント GET /api/health を提供する。
package health

import (
	"net/http"

	"github.com/labstack/echo/v5"
)

// DefaultVersion は版を渡さないビルド(go run / go test / APP_VERSION を指定しない make)が
// 名乗る版(M49-01・開発者決定)。
//
// ★空にしないこと —— cmd/tacpendium/instance.go の二重起動の判定は「version が空でない」を
// 条件にしている。SemVer として読める値にしてあるのは、更新通知(M49-02)が比べる元になるため
// であり、どのリリースより古いので開発中のビルドで通知が出ても害が無い。
const DefaultVersion = "0.0.0-dev"

// Version はバイナリの版。ビルド時に -ldflags "-X <本パッケージ>.Version=X.Y.Z" で上書きする。
//
// ★★版の正本はタグである(M49-01)。リリースの CI(.github/workflows/release.yml)がタグ vX.Y.Z
// から X.Y.Z を作り、Makefile の APP_VERSION 経由でここへ埋め込み、作った配布物が名乗る版と
// タグを照合する(scripts/check-release-version.sh)。⇒ 版を上げるために本ファイルを手で直さない。
// web/package.json も版を持たない(欄を外した)。
//
// ★-X は string の var にしか効かないため const にしない。
var Version = DefaultVersion

// Response はヘルスチェック応答。
type Response struct {
	Status  string `json:"status"`
	Version string `json:"version"`
}

// Handler は GET /api/health を処理し {"status":"ok","version":"<v>"} を返す。
func Handler(c *echo.Context) error {
	return c.JSON(http.StatusOK, Response{
		Status:  "ok",
		Version: Version,
	})
}
