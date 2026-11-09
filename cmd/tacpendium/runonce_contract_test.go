package main

import (
	"bufio"
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"log/slog"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"reflect"
	"sort"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/plexiblinp/tacpendium/internal/config"
)

// M52-09 段 0: runOnce(起動から停止まで)を分ける前に、今の外形をプロセスの中で固めるテスト。
//
// ★★期待値は分ける前の実装で採った(指示書 §4.1)。分けた後もこのファイルを書き換えずに緑であること。
// ★M52-10(波の後の是正)で 1 か所だけ期待を改めた＝FallbackFromEnvPort の empty env(空の TACPENDIUM_PORT は
// 未設定と同じ)。それ以外は書き換えていない(改めた前後は M52-10 完了報告の表)。
// ★本番と同じ runOnce ／ run を使い捨ての設定 ・DB ・空きポートで起動し、HTTP ・ログ ・設定ファイル ・DB の
// ファイルだけを見る(関数の名前や引数の形を見ない＝分け方に依らない)。
// ★停止(シグナル ・トレイの「終了」の待ち時間)は既存のテストが固めている——signal_unix_test.go ・
// http_binary_unix_test.go ・http_contract_test.go(処遇の表は完了報告)。

// roundLogFile は既定のログの出先(config の logging.file の既定。go test では AppBaseDir＝カレントディレクトリ)。
const roundLogFile = "logs/tacpendium.log"

// roundDBFile は使い捨ての DB のファイル名(設定ファイルからの相対)。
const roundDBFile = "round.db"

// roundEnv は runOnce を使い捨ての場所で起動するための入力。
type roundEnv struct {
	dir        string
	configPath string
	logPath    string
	dbPath     string
	port       int
}

// isolateRoundProcess は runOnce が読むプロセスの状態(引数 ・環境変数 ・既定のロガー ・カレントディレクトリ)を
// テストの間だけ使い捨てのものに替える。
func isolateRoundProcess(t *testing.T, dir string) {
	t.Helper()
	// ★相対パスの基準(go test では AppBaseDir = カレントディレクトリ)を使い捨ての場所へ寄せる。
	t.Chdir(dir)
	t.Setenv(config.EnvDBPath, "")
	t.Setenv(config.EnvPort, "")
	t.Setenv(config.EnvLogLevel, "")
	// runOnce は os.Args を検査する。go test のフラグを見せない。
	prevArgs := os.Args
	os.Args = []string{"tacpendium"}
	t.Cleanup(func() { os.Args = prevArgs })
	// applog.Init が既定のロガーを差し替える。後続のテストへ漏らさない。
	prevLogger := slog.Default()
	t.Cleanup(func() { slog.SetDefault(prevLogger) })
}

// newRoundEnv は使い捨ての設定ファイルを書き、プロセスの状態を切り替える。port が 0 なら空きポートを使う。
// ★[update_check] を切る(本物の GitHub へ通信しない)。★ログは JSON(info)で logs/ へ出す。
func newRoundEnv(t *testing.T, port int, extraTOML string) *roundEnv {
	t.Helper()
	dir := t.TempDir()
	isolateRoundProcess(t, dir)
	if port == 0 {
		port = contractFreePort(t)
	}
	env := &roundEnv{
		dir:        dir,
		configPath: filepath.Join(dir, "config.toml"),
		logPath:    filepath.Join(dir, roundLogFile),
		dbPath:     filepath.Join(dir, roundDBFile),
		port:       port,
	}
	body := fmt.Sprintf("[server]\nmode = \"local\"\nport = %d\n\n[database]\npath = %q\n\n[logging]\nlevel = \"info\"\n\n[update_check]\nenabled = false\n%s", port, roundDBFile, extraTOML)
	if err := os.WriteFile(env.configPath, []byte(body), 0o600); err != nil {
		t.Fatal(err)
	}
	t.Setenv(config.EnvConfigPath, env.configPath)
	return env
}

// round は起動した runOnce の 1 周回。
type round struct {
	rs     *restarter
	result chan error

	mu       sync.Mutex
	finished bool
	err      error
}

// startRound は runOnce を別 goroutine で起動する(待たない)。テストの終わりに、まだ動いていれば quit で止める。
func startRound(t *testing.T, boot bootState) *round {
	t.Helper()
	r := &round{rs: newRestarter(), result: make(chan error, 1)}
	go func() { r.result <- runOnce(boot, r.rs) }()
	t.Cleanup(func() {
		if r.isFinished() {
			return
		}
		if quit := r.quitFunc(); quit != nil {
			quit()
		}
		if _, ok := r.wait(2*shutdownTimeout + 5*time.Second); !ok {
			t.Error("quit の後も runOnce が返らない")
		}
	})
	return r
}

func (r *round) quitFunc() func() {
	r.rs.mu.Lock()
	defer r.rs.mu.Unlock()
	return r.rs.quit
}

func (r *round) isFinished() bool {
	r.mu.Lock()
	defer r.mu.Unlock()
	return r.finished
}

// wait は runOnce が返るのを within まで待つ。
func (r *round) wait(within time.Duration) (error, bool) {
	r.mu.Lock()
	if r.finished {
		defer r.mu.Unlock()
		return r.err, true
	}
	r.mu.Unlock()
	select {
	case err := <-r.result:
		r.mu.Lock()
		defer r.mu.Unlock()
		r.finished, r.err = true, err
		return err, true
	case <-time.After(within):
		return nil, false
	}
}

// stop はトレイの「終了」と同じ quit で止め、runOnce の戻り値を返す。
func (r *round) stop(t *testing.T) error {
	t.Helper()
	quit := r.quitFunc()
	if quit == nil {
		t.Fatal("quit がまだ結ばれていない")
	}
	quit()
	err, ok := r.wait(2*shutdownTimeout + 5*time.Second)
	if !ok {
		t.Fatal("quit の後も runOnce が返らない")
	}
	return err
}

// waitRoundHealthy は port の /api/health が 200 を返すまで待つ。runOnce が先に返ったら、その理由で落とす。
func waitRoundHealthy(t *testing.T, r *round, port int) {
	t.Helper()
	url := fmt.Sprintf("http://127.0.0.1:%d/api/health", port)
	client := &http.Client{Timeout: time.Second}
	deadline := time.Now().Add(60 * time.Second)
	for time.Now().Before(deadline) {
		if err, done := r.wait(0); done {
			t.Fatalf("起動の途中で runOnce が返った: %v", err)
		}
		if resp, err := client.Get(url); err == nil {
			resp.Body.Close()
			if resp.StatusCode == http.StatusOK {
				return
			}
		}
		time.Sleep(100 * time.Millisecond)
	}
	t.Fatal("起動しない(/api/health が応答しない)")
}

// logRecord はログの 1 行(JSON)。
type logRecord map[string]any

func (r logRecord) msg() string { s, _ := r["msg"].(string); return s }

func (r logRecord) sourceFunction() string {
	src, _ := r["source"].(map[string]any)
	s, _ := src["function"].(string)
	return s
}

// readLogRecords はログファイルの全行を読む(JSON でない行は飛ばす)。
func readLogRecords(t *testing.T, path string) []logRecord {
	t.Helper()
	data, err := os.ReadFile(path)
	if err != nil && !errors.Is(err, fs.ErrNotExist) {
		t.Fatal(err)
	}
	var out []logRecord
	sc := bufio.NewScanner(bytes.NewReader(data))
	sc.Buffer(make([]byte, 0, 64*1024), 1<<20)
	for sc.Scan() {
		var rec logRecord
		if json.Unmarshal(sc.Bytes(), &rec) == nil {
			out = append(out, rec)
		}
	}
	return out
}

// waitLogRecord は msg のログが出るまで待って返す。
func waitLogRecord(t *testing.T, path, msg string) logRecord {
	t.Helper()
	deadline := time.Now().Add(30 * time.Second)
	for {
		for _, rec := range readLogRecords(t, path) {
			if rec.msg() == msg {
				return rec
			}
		}
		if time.Now().After(deadline) {
			t.Fatalf("ログ %q が %s に出ない", msg, path)
		}
		time.Sleep(50 * time.Millisecond)
	}
}

// startupLogShape はログの 1 行の「形」＝レベル ・メッセージ ・属性のキー(時刻 ・出所 ・値を除く)。
func startupLogShape(rec logRecord) string {
	keys := make([]string, 0, len(rec))
	for k := range rec {
		switch k {
		case "time", "source", "level", "msg":
			continue
		}
		keys = append(keys, k)
	}
	sort.Strings(keys)
	return fmt.Sprintf("%v %s %v", rec["level"], rec.msg(), keys)
}

// startupLogShapes は起動から停止までのログの形の並びを返す。
// ★除くもの——マイグレの 1 本ごとの行(本数はマイグレを足すたびに増える。中身は internal/infra/migration のテストが見る)・
// 別 goroutine から出る行(更新の確認＝並びが揺れる)・アクセスログ(要求ごと)。
func startupLogShapes(recs []logRecord) []string {
	var out []string
	for _, rec := range recs {
		fn := rec.sourceFunction()
		switch {
		case strings.Contains(fn, "/internal/infra/migration.(*slogLogger)"):
			continue
		case strings.Contains(fn, "/internal/service/appupdate."):
			continue
		case rec.msg() == "http.request":
			continue
		}
		out = append(out, startupLogShape(rec))
	}
	return out
}

// §4.1 (1)(2)(4): 起動して /api/health に応答し、起動から停止までのログの並びと文言が今のとおりで、
// トレイの「終了」と同じ quit で正常に抜けて DB を閉じる。
//
// ★標準出力の起動案内(printStartupNotice)は embed 配信のビルドでだけ出る(go test のビルドには無い)。
// 文言は main_test.go ・bilingual_startup_test.go が関数の単位で固め、embed の経路は E2E の全数が通る。
func TestRunOnceContract_StartsServesAndLogsTheStartupSequence(t *testing.T) {
	env := newRoundEnv(t, 0, "")
	r := startRound(t, bootState{})
	waitRoundHealthy(t, r, env.port)

	resp, err := http.Get(fmt.Sprintf("http://127.0.0.1:%d/api/health", env.port))
	if err != nil {
		t.Fatal(err)
	}
	var health struct {
		Status  string `json:"status"`
		Version string `json:"version"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&health); err != nil {
		t.Fatal(err)
	}
	resp.Body.Close()
	if health.Status != "ok" || health.Version == "" {
		t.Errorf("/api/health = %+v, want status ok と空でない version", health)
	}

	if err := r.stop(t); err != nil {
		t.Fatalf("runOnce returned %v, want nil", err)
	}
	if req := r.rs.pending(); req != nil {
		t.Errorf("再起動の要求が残っている: %+v", req)
	}
	// DB が閉じている ⇒ 最後の接続が閉じると SQLite は WAL を書き戻して -wal を消す。
	if _, err := os.Stat(env.dbPath + "-wal"); !errors.Is(err, fs.ErrNotExist) {
		t.Errorf("%s-wal が残っている(err=%v)。DB が閉じられていない", roundDBFile, err)
	}

	recs := readLogRecords(t, env.logPath)
	got := startupLogShapes(recs)
	want := []string{
		"INFO db path resolved [path]",
		"INFO schema state [after_restore binary_max_version db_version state]",
		"INFO migration starting [db from_version]",
		"INFO migration completed [dirty version]",
		"INFO server starting [addr allowed_origins mode port version]",
		"INFO host allowlist [exact wildcard_suffixes]",
		"INFO no notification-area icon on this platform; continuing without one []",
		"INFO shutting down [reason]",
	}
	if !reflect.DeepEqual(got, want) {
		t.Errorf("起動から停止までのログの並び:\n got  %q\n want %q", got, want)
	}

	// 値の決まっている属性。
	for _, rec := range recs {
		switch rec.msg() {
		case "db path resolved":
			// ★設定の相対値のまま出る(今の振る舞い。開くときはカレントディレクトリ基準)。
			if rec["path"] != roundDBFile {
				t.Errorf("db path resolved の path = %v, want %s", rec["path"], roundDBFile)
			}
		case "server starting":
			wantOrigins := []any{fmt.Sprintf("http://localhost:%d", env.port), fmt.Sprintf("http://127.0.0.1:%d", env.port)}
			if rec["mode"] != "local" || rec["addr"] != fmt.Sprintf("127.0.0.1:%d", env.port) ||
				rec["port"] != float64(env.port) || !reflect.DeepEqual(rec["allowed_origins"], wantOrigins) {
				t.Errorf("server starting = %v", rec)
			}
		case "host allowlist":
			if !reflect.DeepEqual(rec["exact"], []any{"localhost", "127.0.0.1", "::1"}) || rec["wildcard_suffixes"] != nil {
				t.Errorf("host allowlist = %v", rec)
			}
		case "shutting down":
			if rec["reason"] != "quit requested" {
				t.Errorf("shutting down の reason = %v", rec["reason"])
			}
		}
	}
}

// occupyPort は IPv4 の loopback でポートを 1 つ握る(受け付けない＝二重起動の判別は 700ms で諦める)。
func occupyPort(t *testing.T) int {
	t.Helper()
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { ln.Close() })
	return ln.Addr().(*net.TCPAddr).Port
}

// §4.1 (3): 設定のポートが埋まっていると、次の空きポートへ移り、移った先を config.toml へ記録する。
//
// ★TACPENDIUM_PORT は「未設定」にする(os.Unsetenv。E-859)。★M52-10 §4.3 から、空の値は未設定と同じ扱いになった
// (下の FallbackFromEnvPort の empty env が固める)。ここは未設定の側を見る。
func TestRunOnceContract_OccupiedPortFallsBackAndIsPersisted(t *testing.T) {
	occupied := occupyPort(t)
	env := newRoundEnv(t, occupied, "")
	unsetEnvForTest(t, config.EnvPort)
	r := startRound(t, bootState{})

	rec := waitLogRecord(t, env.logPath, "configured port is in use; using fallback port")
	if rec["level"] != "WARN" || rec["configured_port"] != float64(occupied) {
		t.Fatalf("フォールバックのログ = %v", rec)
	}
	actual := int(rec["actual_port"].(float64))
	if actual <= occupied || actual >= occupied+20 {
		t.Fatalf("actual_port = %d, want %d より大きく 20 以内(連番の探索)", actual, occupied)
	}
	waitRoundHealthy(t, r, actual)

	// 移った先が config.toml に記録されている(案内用途)。
	cfg, err := config.Load(env.configPath)
	if err != nil {
		t.Fatal(err)
	}
	if cfg.Server.Port != actual {
		t.Errorf("config.toml の port = %d, want %d(移った先)", cfg.Server.Port, actual)
	}
	// 移った先で CORS の許可 Origin が組まれている(実ポートに追従する)。
	start := waitLogRecord(t, env.logPath, "server starting")
	if start["port"] != float64(actual) || start["addr"] != fmt.Sprintf("127.0.0.1:%d", actual) ||
		!reflect.DeepEqual(start["allowed_origins"], []any{fmt.Sprintf("http://localhost:%d", actual), fmt.Sprintf("http://127.0.0.1:%d", actual)}) {
		t.Errorf("server starting = %v", start)
	}
	// 再起動の周回が取り直すポートとして、移った先を控えている。
	r.rs.mu.Lock()
	gotPort := r.rs.port
	r.rs.mu.Unlock()
	if gotPort != actual {
		t.Errorf("restarter の port = %d, want %d", gotPort, actual)
	}
	if err := r.stop(t); err != nil {
		t.Fatalf("runOnce returned %v", err)
	}
}

// §4.1 (3): ポートが環境変数(TACPENDIUM_PORT)から来たときは、移った先を config.toml へ書かない。
//
// ★★M52-10 §4.3(開発者決定 §9.4-1 (a))で empty env の期待を改めた —— 空の値は「未設定」と同じに扱い、
// 移った先を記録する(ポートを決める config.Load が空を無視するのと揃えた)。
// ★着手前の期待は「空でも環境変数から来たと見なし、記録しない」だった。改めた前後は M52-10 完了報告の表。
func TestRunOnceContract_FallbackFromEnvPortIsNotPersisted(t *testing.T) {
	t.Run("port in env", func(t *testing.T) {
		testFallbackNotPersisted(t)
	})
	t.Run("empty env", func(t *testing.T) {
		testFallbackFromEmptyEnvIsPersisted(t)
	})
}

// testFallbackFromEmptyEnvIsPersisted は TACPENDIUM_PORT が空で設定されているとき、未設定と同じく
// 移った先を config.toml へ記録することを見る(M52-10 §4.3)。
func testFallbackFromEmptyEnvIsPersisted(t *testing.T) {
	occupied := occupyPort(t)
	env := newRoundEnv(t, occupied, "")
	t.Setenv(config.EnvPort, "")
	r := startRound(t, bootState{})

	rec := waitLogRecord(t, env.logPath, "configured port is in use; using fallback port")
	actual := int(rec["actual_port"].(float64))
	waitRoundHealthy(t, r, actual)
	cfg, err := config.Load(env.configPath)
	if err != nil {
		t.Fatal(err)
	}
	if cfg.Server.Port != actual {
		t.Errorf("config.toml の port = %d, want %d(空の TACPENDIUM_PORT は未設定と同じ＝移った先を記録する)", cfg.Server.Port, actual)
	}
	if err := r.stop(t); err != nil {
		t.Fatalf("runOnce returned %v", err)
	}
}

func testFallbackNotPersisted(t *testing.T) {
	occupied := occupyPort(t)
	env := newRoundEnv(t, 0, "")
	t.Setenv(config.EnvPort, fmt.Sprint(occupied))
	before, err := os.ReadFile(env.configPath)
	if err != nil {
		t.Fatal(err)
	}
	r := startRound(t, bootState{})

	rec := waitLogRecord(t, env.logPath, "configured port is in use; using fallback port")
	actual := int(rec["actual_port"].(float64))
	waitRoundHealthy(t, r, actual)
	if skip := waitLogRecord(t, env.logPath, "port came from env override; skip persisting fallback port"); skip["level"] != "WARN" {
		t.Errorf("記録しない旨のログ = %v", skip)
	}
	after, err := os.ReadFile(env.configPath)
	if err != nil {
		t.Fatal(err)
	}
	if !bytes.Equal(before, after) {
		t.Errorf("config.toml が書き換わった:\n before %s\n after  %s", before, after)
	}
	if err := r.stop(t); err != nil {
		t.Fatalf("runOnce returned %v", err)
	}
}

// 二重起動: 同じポートで本アプリが応答していれば、既存の窓(URL)を開いて何もせずに抜ける。
func TestRunOnceContract_SecondInstanceOpensTheExistingOne(t *testing.T) {
	env := newRoundEnv(t, 0, "")
	first := startRound(t, bootState{})
	waitRoundHealthy(t, first, env.port)

	var mu sync.Mutex
	var opened []string
	prev := desktopOpenURL
	desktopOpenURL = func(url string) error {
		mu.Lock()
		defer mu.Unlock()
		opened = append(opened, url)
		return nil
	}
	t.Cleanup(func() { desktopOpenURL = prev })

	if err := runOnce(bootState{}, newRestarter()); err != nil {
		t.Fatalf("2 つ目の runOnce returned %v, want nil", err)
	}
	mu.Lock()
	got := append([]string(nil), opened...)
	mu.Unlock()
	if want := []string{fmt.Sprintf("http://localhost:%d/", env.port)}; !reflect.DeepEqual(got, want) {
		t.Errorf("開いた URL = %v, want %v", got, want)
	}
	// 1 つ目は動き続けている。
	waitRoundHealthy(t, first, env.port)
	if err := first.stop(t); err != nil {
		t.Fatalf("runOnce returned %v", err)
	}
}

// 引数を 1 つでも渡すと、設定を読む前に止まる(設定の問題ではない)。
func TestRunOnceContract_ArgumentsStopBeforeReadingConfig(t *testing.T) {
	env := newRoundEnv(t, 0, "")
	os.Args = []string{"tacpendium", "--port", "1"}

	err := runOnce(bootState{}, newRestarter())
	if err == nil {
		t.Fatal("runOnce returned nil, want 引数のエラー")
	}
	if want := argUsage + " (flag provided but not defined: -port)"; err.Error() != want {
		t.Errorf("err = %q, want %q", err.Error(), want)
	}
	if isConfigProblem(err) {
		t.Error("引数のエラーが設定の問題として扱われた")
	}
	assertNothingWritten(t, env)
}

// 設定ファイルを読めないと、設定の問題として止まる(DB にもログにも触れない)。
func TestRunOnceContract_BrokenConfigIsAConfigProblem(t *testing.T) {
	env := newRoundEnv(t, 0, "")
	if err := os.WriteFile(env.configPath, []byte("[server\nport = = 1\n"), 0o600); err != nil {
		t.Fatal(err)
	}

	err := runOnce(bootState{}, newRestarter())
	if err == nil {
		t.Fatal("runOnce returned nil, want 設定の読み込みのエラー")
	}
	if !strings.HasPrefix(err.Error(), "load config: ") {
		t.Errorf("err = %q, want load config: で始まる", err.Error())
	}
	if !isConfigProblem(err) {
		t.Error("設定の読み込みのエラーが設定の問題として扱われていない")
	}
	assertNothingWritten(t, env)
}

// ログの設定が不正だと、設定の問題として止まる(DB には触れない)。
func TestRunOnceContract_BadLoggingIsAConfigProblem(t *testing.T) {
	env := newRoundEnv(t, 0, "")
	body, err := os.ReadFile(env.configPath)
	if err != nil {
		t.Fatal(err)
	}
	body = bytes.Replace(body, []byte(`level = "info"`), []byte(`level = "verbose"`), 1)
	if err := os.WriteFile(env.configPath, body, 0o600); err != nil {
		t.Fatal(err)
	}

	err = runOnce(bootState{}, newRestarter())
	if err == nil {
		t.Fatal("runOnce returned nil, want ログの初期化のエラー")
	}
	if !strings.HasPrefix(err.Error(), "init log: ") {
		t.Errorf("err = %q, want init log: で始まる", err.Error())
	}
	if !isConfigProblem(err) {
		t.Error("ログの初期化のエラーが設定の問題として扱われていない")
	}
	if _, statErr := os.Stat(env.dbPath); !errors.Is(statErr, fs.ErrNotExist) {
		t.Errorf("DB に触れた(err=%v)", statErr)
	}
}

// DB が読めないと、マイグレを当てる前に止まり、ログに残す(待ち受けを始めない)。
func TestRunOnceContract_UnreadableDBStopsBeforeListening(t *testing.T) {
	env := newRoundEnv(t, 0, "")
	if err := os.WriteFile(env.dbPath, []byte("this is not a sqlite database, just text to be rejected"), 0o600); err != nil {
		t.Fatal(err)
	}

	err := runOnce(bootState{}, newRestarter())
	if err == nil {
		t.Fatal("runOnce returned nil, want マイグレの前のエラー")
	}
	if !strings.HasPrefix(err.Error(), "migration: ") {
		t.Errorf("err = %q, want migration: で始まる", err.Error())
	}
	if isConfigProblem(err) {
		t.Error("DB のエラーが設定の問題として扱われた")
	}
	rec := waitLogRecord(t, env.logPath, "migration failed")
	if rec["level"] != "ERROR" || !strings.Contains(err.Error(), rec["err"].(string)) {
		t.Errorf("migration failed のログ = %v(err=%q)", rec, err)
	}
	for _, rec := range readLogRecords(t, env.logPath) {
		if rec.msg() == "server starting" {
			t.Error("待ち受けを始めた")
		}
	}
	if c, dialErr := net.DialTimeout("tcp", fmt.Sprintf("127.0.0.1:%d", env.port), 300*time.Millisecond); dialErr == nil {
		c.Close()
		t.Error("ポートで待ち受けている")
	}
}

// unsetEnvForTest は key を未設定にし、テストの終わりに元へ戻す。
func unsetEnvForTest(t *testing.T, key string) {
	t.Helper()
	t.Setenv(key, "") // 元の値を戻す後始末を登録させる
	if err := os.Unsetenv(key); err != nil {
		t.Fatal(err)
	}
}

// assertNothingWritten は DB ・ログのどちらも作られていないことを確かめる。
func assertNothingWritten(t *testing.T, env *roundEnv) {
	t.Helper()
	for _, p := range []string{env.dbPath, env.logPath} {
		if _, err := os.Stat(p); !errors.Is(err, fs.ErrNotExist) {
			t.Errorf("%s が作られた(err=%v)", p, err)
		}
	}
}

// postJSON は本文つきの POST を送り、状態と本文を返す。
func postJSON(t *testing.T, url, body string) (int, []byte) {
	t.Helper()
	resp, err := http.Post(url, "application/json", strings.NewReader(body))
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	b, err := io.ReadAll(resp.Body)
	if err != nil {
		t.Fatal(err)
	}
	return resp.StatusCode, b
}

// backupsState は GET /api/backups のうち、本テストが見る部分。
type backupsState struct {
	BootID      string `json:"bootId"`
	LastRestore *struct {
		Succeeded bool `json:"succeeded"`
		Backup    *struct {
			ID string `json:"id"`
		} `json:"backup"`
	} `json:"lastRestore"`
}

func getBackupsState(t *testing.T, port int) backupsState {
	t.Helper()
	resp, err := http.Get(fmt.Sprintf("http://127.0.0.1:%d/api/backups", port))
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		b, _ := io.ReadAll(resp.Body)
		t.Fatalf("GET /api/backups = %d %s", resp.StatusCode, b)
	}
	var s backupsState
	if err := json.NewDecoder(resp.Body).Decode(&s); err != nil {
		t.Fatal(err)
	}
	return s
}

// §4.1 (5): 同じプロセスでの再起動の経路。run の周回でアプリ内リストアを要求すると、run は要求(戻す先 ・
// 使っていたポート)を返して抜ける。その要求で次の周回を起こすと、DB を戻してから同じポートで待ち受ける。
func TestRunContract_InAppRestoreRestartsOnTheSamePort(t *testing.T) {
	env := newRoundEnv(t, 0, "")

	type runResult struct {
		req *restartRequest
		err error
	}
	first := make(chan runResult, 1)
	go func() {
		req, err := run(bootState{})
		first <- runResult{req, err}
	}()
	// run は restarter を内に持つため、待つのは /api/health だけにする。
	deadline := time.Now().Add(60 * time.Second)
	for {
		if resp, err := http.Get(fmt.Sprintf("http://127.0.0.1:%d/api/health", env.port)); err == nil {
			resp.Body.Close()
			if resp.StatusCode == http.StatusOK {
				break
			}
		}
		if time.Now().After(deadline) {
			t.Fatal("1 周目が起動しない")
		}
		time.Sleep(100 * time.Millisecond)
	}
	firstBoot := getBackupsState(t, env.port)
	if firstBoot.LastRestore != nil {
		t.Fatalf("1 周目に lastRestore がある: %+v", firstBoot.LastRestore)
	}

	status, body := postJSON(t, fmt.Sprintf("http://127.0.0.1:%d/api/backups", env.port), "")
	if status != http.StatusCreated {
		t.Fatalf("POST /api/backups = %d %s", status, body)
	}
	var created struct {
		Backup struct {
			ID string `json:"id"`
		} `json:"backup"`
	}
	if err := json.Unmarshal(body, &created); err != nil || created.Backup.ID == "" {
		t.Fatalf("バックアップの応答 = %s (err=%v)", body, err)
	}
	status, body = postJSON(t, fmt.Sprintf("http://127.0.0.1:%d/api/backups/restore", env.port), fmt.Sprintf(`{"id":%q}`, created.Backup.ID))
	if status != http.StatusAccepted {
		t.Fatalf("POST /api/backups/restore = %d %s", status, body)
	}

	var res runResult
	select {
	case res = <-first:
	case <-time.After(2*shutdownTimeout + 10*time.Second):
		t.Fatal("リストアを要求しても 1 周目の run が返らない")
	}
	if res.err != nil {
		t.Fatalf("1 周目の run returned %v", res.err)
	}
	if res.req == nil || res.req.restoreName != created.Backup.ID || res.req.port != env.port {
		t.Fatalf("run が返した要求 = %+v, want restoreName %q ・port %d", res.req, created.Backup.ID, env.port)
	}

	second := startRound(t, bootState{restart: res.req})
	waitRoundHealthy(t, second, env.port)
	secondBoot := getBackupsState(t, env.port)
	if secondBoot.BootID == "" || secondBoot.BootID == firstBoot.BootID {
		t.Errorf("bootId が周回で変わっていない: %q → %q", firstBoot.BootID, secondBoot.BootID)
	}
	if secondBoot.LastRestore == nil || !secondBoot.LastRestore.Succeeded ||
		secondBoot.LastRestore.Backup == nil || secondBoot.LastRestore.Backup.ID != created.Backup.ID {
		t.Errorf("2 周目の lastRestore = %+v, want 成功 ・%s", secondBoot.LastRestore, created.Backup.ID)
	}
	// 二重起動の判別は再起動の周回では行わない(自分が今閉じたポートである)＝同じポートで起動できている。
	if err := second.stop(t); err != nil {
		t.Fatalf("2 周目の runOnce returned %v", err)
	}
	if req := second.rs.pending(); req != nil {
		t.Errorf("2 周目に再起動の要求が残っている: %+v", req)
	}
}
