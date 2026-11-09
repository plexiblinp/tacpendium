package main

import (
	"fmt"
	"log/slog"
	"net"

	"github.com/plexiblinp/tacpendium/internal/config"
	"github.com/plexiblinp/tacpendium/internal/infra/netutil"
)

// listenForRound は今の周回の待ち受けを確保し、実際に使うポートを返す。
//
// 再起動の周回なら直前と同じポートを少し待って取り直し、取れなければ(最初の起動と同じく)
// 設定のポートから空きを探す。実際に使うポートは常に restarter へ控える。設定のポートから移ったときは
// cfg へも書き、条件を満たせば設定ファイルへも記録する。
func listenForRound(boot bootState, cfg *config.Config, configPath string, rs *restarter) (net.Listener, int, error) {
	restarting := boot.restart != nil
	// L-04: ポート競合フォールバック。既定ポートが使用中なら次の空きポートを連番探索する
	// (DES-002 §3.3)。先にリスナを確保してから bind アドレス・CORS Origin を実ポートで構築する。
	host := determineBindHost(cfg.Server.Mode)
	var listener net.Listener
	var actualPort int
	if restarting && boot.restart.port > 0 {
		// ★M42-03: 再起動の周回は、直前と同じポートを少し待って取り直す(ポートが変わると
		// ブラウザが迷子になる)。取れなければ通常の探索へ落とす。
		var rerr error
		listener, actualPort, rerr = listenForRestart(host, boot.restart.port, restartPortWait, restartPortInterval)
		if rerr != nil {
			slog.Warn("could not take the same port again after restart", slog.Int("port", boot.restart.port), slog.String("err", rerr.Error()))
		}
	}
	if listener == nil {
		var err error
		listener, actualPort, err = netutil.ListenAvailable(host, cfg.Server.Port, netutil.DefaultPortScanRange)
		if err != nil {
			return nil, 0, fmt.Errorf("listen: %w", err)
		}
	}
	rs.setPort(actualPort)
	if actualPort != cfg.Server.Port {
		slog.Warn("configured port is in use; using fallback port",
			slog.Int("configured_port", cfg.Server.Port),
			slog.Int("actual_port", actualPort),
		)
		// ★M45-01: cfg を直接書いてよいのは、HTTP の待ち受けを始める前のこの区間だけである
		// (configService も同じ構造体を握るが、まだ並行する読み書きが無い)。
		cfg.Server.Port = actualPort
		// 採用ポートを config.toml に記録(案内用途)。記録失敗は起動を妨げない。
		// ディスク内容を起点に port のみ更新し、env override(ログレベル等)は焼き付けない。
		// TACPENDIUM_PORT による一時上書き中(E2E 等)は、フォールバック先を config.toml に
		// 書くと通常運用のポートを汚すため記録しない。
		// ★M52-10: 「上書き中」は config.PortFromEnv が真のとき＝前後の空白を除いて空でなく、整数として読める
		// とき(config.Load が環境変数の値を採るのと同じ条件。値が設定ファイルと同じでも上書き中と見なす)。
		// 空 ・空白だけ ・数値でない値は未設定と同じ。
		if _, portOverridden := config.PortFromEnv(); portOverridden {
			slog.Warn("port came from env override; skip persisting fallback port")
		} else if saveErr := config.PersistPort(configPath, actualPort); saveErr != nil {
			slog.Warn("failed to persist fallback port to config", slog.String("err", saveErr.Error()))
		}
	}
	return listener, actualPort, nil
}
