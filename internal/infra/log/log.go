// Package log は slog の既定ロガーを設定する初期化関数を提供する。
//
// 設計参照: SUPP-001 §5.6(ロギング戦略)。
// - debug 時: テキスト形式、標準出力 + ファイル
// - それ以外: JSON 形式、ファイルのみ
// - lumberjack によるローテーション(MaxSize/MaxBackups/MaxAge は config 由来、Compress=false)
package log

import (
	"fmt"
	"io"
	"log/slog"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"github.com/plexiblinp/tacpendium/internal/config"
	"github.com/plexiblinp/tacpendium/internal/infra/fsperm"
	"gopkg.in/natefinch/lumberjack.v2"
)

// current は Init が最後に作ったローテーション付きの出力先。
// ★M42-03: アプリ内リストアの再起動は同じプロセスの中で Init を呼び直す。前の出力先を
// 閉じないとファイルハンドルが漏れ、Windows ではローテーション(rename)を妨げる。
var (
	currentMu sync.Mutex
	current   *lumberjack.Logger
)

// Init は config を元に slog の既定ロガーをセットアップする。
//
// ローテーションを伴うファイル出力が必須のため、ログディレクトリが無ければ作成する。
func Init(cfg *config.LoggingConfig) error {
	if cfg == nil {
		return fmt.Errorf("log: nil config")
	}

	level, err := parseLevel(cfg.Level)
	if err != nil {
		return err
	}

	if cfg.File == "" {
		return fmt.Errorf("log: empty file path")
	}
	// ★★相対パスは AppBaseDir() 基準へ解決する(M34-02 段 1) ————————————————
	// 既定値 logs/tacpendium.log は相対パスであり、M34-01 の実査までは lumberjack へ
	// verbatim で渡していた。⇒ プロセスのカレントディレクトリ基準で解決されるため、
	// 常駐化して起動経路が増えると(ダブルクリック / ショートカットの作業フォルダ /
	// 将来のスタートアップ登録)ログの出先が起動ごとに動く。
	// ★★トレイの「ログフォルダを開く」は同じ関数で解決した先を開く。⇒ 両者がずれない。
	// ★cfg を書き換えないこと —— PUT /api/config が実行時 Config を config.toml へ
	// 書き戻すため、解決済みの絶対パスを入れると利用者のファイルへ焼き付く。
	file := config.ResolveAppPath(cfg.File)
	if dir := filepath.Dir(file); dir != "" && dir != "." {
		if mkErr := fsperm.MkdirAll(dir); mkErr != nil {
			return fmt.Errorf("log: mkdir %q: %w", dir, mkErr)
		}
	}
	// ★★M53-04: ログも本人だけが読める権限にする(§9.4-2 (a))。ログには利用者の操作 ・パスが出る。
	// ★既存のログディレクトリそのものは寄せない —— logging.file 次第で実行ファイルの置き場そのものになりうる。
	// ⇒ 寄せるのはログのファイル(今のものとローテーション済みのもの)だけである。
	permErrs := prepareLogFiles(file)

	rotator := &lumberjack.Logger{
		Filename:   file,
		MaxSize:    cfg.MaxSizeMB,
		MaxBackups: cfg.MaxBackups,
		MaxAge:     cfg.MaxAgeDays,
		Compress:   false,
	}

	var writer io.Writer = rotator
	var handler slog.Handler
	opts := &slog.HandlerOptions{Level: level, AddSource: true}

	if level == slog.LevelDebug {
		writer = io.MultiWriter(os.Stdout, rotator)
		handler = slog.NewTextHandler(writer, opts)
	} else {
		handler = slog.NewJSONHandler(writer, opts)
	}

	slog.SetDefault(slog.New(handler))
	// ★寄せられなかったことは、ロガーを切り替えた後に 1 件 1 行で出す(起動は止めない。M53-04 §4.3)。
	for _, permErr := range permErrs {
		slog.Warn("log: could not restrict log file permissions; continuing", slog.String("err", permErr.Error()))
	}

	currentMu.Lock()
	prev := current
	current = rotator
	currentMu.Unlock()
	if prev != nil && prev != rotator {
		// 新しい既定ロガーへ切り替えた後に閉じる(閉じた出力先へ書く経路を残さない)。
		_ = prev.Close()
	}
	return nil
}

// rotatedTimeLayout は lumberjack v2.2.1 がローテーション済みの名前に付ける時刻の書式(backupTimeFormat)。
const rotatedTimeLayout = "2006-01-02T15-04-05.000"

// prepareLogFiles は file を fsperm.File で用意し(無ければ空で作る)、既にある file と
// ローテーション済みのファイルを fsperm.File へ寄せる。寄せられなかった分のエラーを返す。
//
// ★★なぜ先に作るのか —— lumberjack v2.2.1 は、ファイルが在れば開いて追記するだけであり、
// ローテーションでは旧ファイルの mode を新ファイルへ引き継ぐ(openNew)。⇒ 先に 0600 で
// 用意しておけば、以後のローテーションも 0600 のまま続く。
// ★ローテーション済みの名前は lumberjack の backupName(<名前>-<時刻><拡張子>)に合わせて引く。
// 時刻の書式(rotatedTimeLayout)まで照合し、利用者が置いた似た名前のファイルは拾わない(レビュー 低-2)。
func prepareLogFiles(file string) []error {
	var errs []error
	f, err := os.OpenFile(file, os.O_CREATE|os.O_WRONLY|os.O_APPEND, fsperm.File)
	if err != nil {
		errs = append(errs, fmt.Errorf("log: prepare %q: %w", file, err))
	} else if closeErr := f.Close(); closeErr != nil {
		errs = append(errs, fmt.Errorf("log: prepare %q: %w", file, closeErr))
	}
	var targets []string
	if fi, statErr := os.Lstat(file); statErr == nil && fi.Mode().IsRegular() {
		targets = append(targets, file)
	}
	// ★Glob ではなく ReadDir で引く(パスに [ ] 等が含まれても取りこぼさない)。読めなければ今のファイルだけ寄せる。
	dir, base := filepath.Split(file)
	ext := filepath.Ext(base)
	prefix := strings.TrimSuffix(base, ext) + "-"
	if entries, readErr := os.ReadDir(filepath.Clean(dir)); readErr == nil {
		for _, e := range entries {
			n := e.Name()
			if !e.Type().IsRegular() || !strings.HasPrefix(n, prefix) || !strings.HasSuffix(n, ext) {
				continue
			}
			if _, parseErr := time.Parse(rotatedTimeLayout, strings.TrimSuffix(strings.TrimPrefix(n, prefix), ext)); parseErr == nil {
				targets = append(targets, filepath.Join(dir, n))
			}
		}
	}
	for _, p := range targets {
		if _, tErr := fsperm.Tighten(p, fsperm.File); tErr != nil {
			errs = append(errs, tErr)
		}
	}
	return errs
}

// ValidLevel は s がログの初期化(Init)の受けるレベルかを返す(M57-02・VAL-G01)。
//
// ★値域の正本は parseLevel である(大小 ・前後の空白を問わない。空は info)。設定の API
// (internal/service/config)は本関数で書き込みの入口を守る——別に値の一覧を書くと、
// parseLevel だけが変わったときに静かにずれる。
func ValidLevel(s string) bool {
	_, err := parseLevel(s)
	return err == nil
}

func parseLevel(s string) (slog.Level, error) {
	switch strings.ToLower(strings.TrimSpace(s)) {
	case "debug":
		return slog.LevelDebug, nil
	case "info", "":
		return slog.LevelInfo, nil
	case "warn", "warning":
		return slog.LevelWarn, nil
	case "error":
		return slog.LevelError, nil
	default:
		return 0, fmt.Errorf("log: unknown level %q", s)
	}
}
