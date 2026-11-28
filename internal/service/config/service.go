// Package config は設定 API のビジネスロジックを提供する。
//
// 設計参照: M6-01 指示書 §4.3、SUPP-001 §5.8 / §5.9。
package config

import (
	"fmt"
	"log/slog"
	"net"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"sync"

	"github.com/BurntSushi/toml"
	appconfig "github.com/plexiblinp/tacpendium/internal/config"
	dbinfra "github.com/plexiblinp/tacpendium/internal/infra/db"
	logpkg "github.com/plexiblinp/tacpendium/internal/infra/log"
	"github.com/plexiblinp/tacpendium/internal/service/depcheck"
)

// NetworkInfo は LAN 接続情報を表す。
type NetworkInfo struct {
	PrimaryLanIp string
	LanUrl       string
}

// LanIpResolver は LAN IP アドレスを解決する関数型。
type LanIpResolver func() (net.IP, error)

// ValidationIssue はバリデーション失敗の 1 件分を表す。
type ValidationIssue struct {
	Field   string `json:"field"`
	Message string `json:"message"`
}

// UpdateRequest は PUT /api/config のサービス層入力型。
// 各フィールドが nil の場合は変更なし(SUPP-001 §5.9 部分更新ポリシー)。
type UpdateRequest struct {
	Server   *ServerUpdate
	Database *DatabaseUpdate
	Logging  *LoggingUpdate
	Security *SecurityUpdate
	Defaults *DefaultsUpdate
}

// DefaultsUpdate は Defaults 設定の部分更新入力。
type DefaultsUpdate struct {
	CharacterID *int64
	PresetID    *int64
}

// ServerUpdate は Server 設定の部分更新入力。
type ServerUpdate struct {
	Mode *string
	Port *int
}

// DatabaseUpdate は Database 設定の部分更新入力。
type DatabaseUpdate struct {
	Path *string
}

// LoggingUpdate は Logging 設定の部分更新入力。
type LoggingUpdate struct {
	Level      *string
	File       *string
	MaxSizeMB  *int
	MaxBackups *int
	MaxAgeDays *int
}

// SecurityUpdate は Security 設定の部分更新入力。
type SecurityUpdate struct {
	PasswordEnabled *bool
}

// Service は設定 API のビジネスロジックを提供するインターフェース。
type Service interface {
	Get() (cfg *appconfig.Config, network NetworkInfo, isInitialized bool, err error)
	Update(req UpdateRequest) (updated *appconfig.Config, network NetworkInfo, issues []ValidationIssue, restartRequired bool, err error)
	// Security は [security] のスナップショットを返す(M22-01)。
	//
	// ★Get() ではなく本メソッドを使う理由が 2 つある。
	//  1. Get() は resolveNetwork() を呼ぶため、lan モードでは毎回 NIC を解決する。
	//     認証ミドルウェアはリクエストごとに呼ぶので、その代償を払えない。
	//  2. 読み出しを s.mu の保護下に閉じ込める。cfg を直接読む形にすると
	//     Update の `*s.cfg = next` と競合する(followup preset-config-unsynchronized-read)。
	Security() appconfig.SecurityConfig
	// DefaultPresetID は [defaults] preset_id の現在値を s.mu の保護下で返す(M45-01)。
	//
	// ★既定プリセット ID を読む口はこれ 1 つである。cmd/tacpendium/wiring.go は本メソッドを
	// そのまま各サービスへ注入する。cfg を直接読む形にすると Update の `*s.cfg = next`
	// と競合する(followup preset-config-unsynchronized-read。`go test -race` で検出される)。
	DefaultPresetID() int64
	// SetPasswordHash は password_hash のみを更新し config.toml へ書き戻す(M22-01)。
	//
	// ★Update と同じ mutex・同じ書き戻し経路を通す。cfg を外から書くと
	// Update の構造体ごとの差し替えに黙って消される。
	SetPasswordHash(hash string) error
}

// PresetExistsFunc は指定 ID のプリセットが実在するかを返す(M20-05 §4.3-1)。
//
// ★config サービスへ preset ドメイン(および DB)への直接依存を持ち込まないための関数注入
// である。preset.New が config を関数で受けるのと対称の形にしてある。
// M20-04 が「config サービスへ DB 依存を持たせる変更になる」として止めた場所を、
// 依存の向きを増やさない形で引き取る(followup `preset-config-preset-id-existence`)。
//
// ★context.Context を取らないのは意図的である。Service.Update が ctx を持たず、
// 公開インタフェースの組み替えは M20-05 §9.4 停止条件 2 で範囲外とされているため、
// 呼出側(cmd/tacpendium)が起動時の ctx をクロージャへ閉じ込める。
// ⇒ 帰結として PUT /api/config のクライアント切断では検査も再計算もキャンセルされない
// (望ましい方向だが、将来 ctx を通すときの判断材料として明記しておく)。
type PresetExistsFunc func(presetID int64) (bool, error)

// DefaultPresetChangedFunc は [defaults] preset_id が変わったときに呼ばれる(M20-05 §4.2-3)。
//
// ★切替先のプリセット分の recipe_cache を再計算するために要る。追随させると
// 「一度もエイリアスを触っていないプリセットへ切り替えるとキーが存在しない」という
// 新しい状態が生まれるため、同じ手番で塞ぐ(D-313)。
type DefaultPresetChangedFunc func(presetID int64) error

// service は Service の実装。
type service struct {
	mu            sync.Mutex
	cfg           *appconfig.Config
	configPath    string
	lanIpResolver LanIpResolver
	// presetExists / onDefaultPresetChanged はいずれも nil 可(テスト用)。
	// nil の場合は実在検査・切替時の再計算を行わない。本番配線では必ず渡すこと。
	presetExists           PresetExistsFunc
	onDefaultPresetChanged DefaultPresetChangedFunc
}

// NewService は Service を生成する。
// cfg は cmd/tacpendium/boot_steps.go で config.Load により生成済みの値を渡す。
//
// presetExists / onDefaultPresetChanged は M20-05 で追加した(§4.3-1 / §4.2-3)。
// nil を渡すと当該機能が無効になる(テスト用)。
func NewService(
	cfg *appconfig.Config,
	configPath string,
	lanIpResolver LanIpResolver,
	presetExists PresetExistsFunc,
	onDefaultPresetChanged DefaultPresetChangedFunc,
) Service {
	// ★M45-01(§9.4-1 = 警告して続行): nil は「テスト用」の扱いであり、本番配線で
	// nil のまま起動すると実在検査・切替時の再計算が黙って無効になる。⇒ 生成時に 1 度だけ
	// 警告する。本番配線に警告が出ないことは cmd/tacpendium の起動のスモークテストが固定する。
	depcheck.WarnIfNil("config", "presetExists", presetExists == nil)
	depcheck.WarnIfNil("config", "onDefaultPresetChanged", onDefaultPresetChanged == nil)
	return &service{
		cfg:                    cfg,
		configPath:             configPath,
		lanIpResolver:          lanIpResolver,
		presetExists:           presetExists,
		onDefaultPresetChanged: onDefaultPresetChanged,
	}
}

// Get は現在の設定値のコピーと isInitialized を返す。
// isInitialized は configPath ファイルの存在有無で判定する。
func (s *service) Get() (cfg *appconfig.Config, network NetworkInfo, isInitialized bool, err error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	cfgCopy := *s.cfg
	return &cfgCopy, s.resolveNetwork(), fileExists(s.configPath), nil
}

// Update は設定を部分更新し、config.toml にアトミック書き戻しする。
// バリデーション失敗時は issues を返し、config.toml への書き込みは行わない。
// 成功時は更新後の Config と restartRequired フラグを返す。
func (s *service) Update(req UpdateRequest) (updated *appconfig.Config, network NetworkInfo, issues []ValidationIssue, restartRequired bool, err error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	next := *s.cfg

	// 部分更新: nil でないフィールドのみ上書き
	applyUpdateRequest(&next, req)

	issues, err = s.collectUpdateIssues(req, &next)
	if err != nil {
		return nil, NetworkInfo{}, nil, false, err
	}
	if len(issues) > 0 {
		return nil, NetworkInfo{}, issues, false, nil
	}

	presetSwitched := next.Defaults.PresetID != s.cfg.Defaults.PresetID
	restart := s.updateRequiresRestart(&next)

	if err := s.persistUpdate(&next); err != nil {
		return nil, NetworkInfo{}, nil, false, err
	}

	// メモリ上の cfg を更新
	*s.cfg = next

	// M20-05 §4.2-3: 既定プリセットが切り替わったら、切替先のプリセット分を再計算する。
	// ★メモリ上の cfg を更新したあとに呼ぶ——再計算そのものは読み出しキーに依存しないが、
	// 「切り替わった状態で再計算されている」ことを呼び出し順で保証しておく。
	// ★失敗は握り潰さない(§4.4-2)。設定の書き込み自体は成功しているため、利用者には
	// 「設定は変わったが表記の作り直しに失敗した」ことがエラーとして伝わる。
	if presetSwitched && s.onDefaultPresetChanged != nil {
		if cbErr := s.onDefaultPresetChanged(next.Defaults.PresetID); cbErr != nil {
			return nil, NetworkInfo{}, nil, false, fmt.Errorf("config: recompute recipe cache for preset %d: %w", next.Defaults.PresetID, cbErr)
		}
	}

	nextCopy := *s.cfg
	return &nextCopy, s.resolveNetwork(), nil, restart, nil
}

// applyUpdateRequest は要求のうち nil でない項目だけを next へ上書きする。
func applyUpdateRequest(next *appconfig.Config, req UpdateRequest) {
	if req.Server != nil {
		if req.Server.Mode != nil {
			next.Server.Mode = *req.Server.Mode
		}
		if req.Server.Port != nil {
			next.Server.Port = *req.Server.Port
		}
	}
	if req.Database != nil {
		if req.Database.Path != nil {
			next.Database.Path = *req.Database.Path
		}
	}
	if req.Logging != nil {
		if req.Logging.Level != nil {
			next.Logging.Level = *req.Logging.Level
		}
		if req.Logging.File != nil {
			next.Logging.File = *req.Logging.File
		}
		if req.Logging.MaxSizeMB != nil {
			next.Logging.MaxSizeMB = *req.Logging.MaxSizeMB
		}
		if req.Logging.MaxBackups != nil {
			next.Logging.MaxBackups = *req.Logging.MaxBackups
		}
		if req.Logging.MaxAgeDays != nil {
			next.Logging.MaxAgeDays = *req.Logging.MaxAgeDays
		}
	}
	if req.Security != nil {
		if req.Security.PasswordEnabled != nil {
			next.Security.PasswordEnabled = *req.Security.PasswordEnabled
		}
	}
	if req.Defaults != nil {
		if req.Defaults.CharacterID != nil {
			next.Defaults.CharacterID = *req.Defaults.CharacterID
		}
		if req.Defaults.PresetID != nil {
			next.Defaults.PresetID = *req.Defaults.PresetID
		}
	}
}

// collectUpdateIssues は更新後の値の検証の課題を、値域 → プリセットの実在 → 入場ゲートの順に集める。
// 実在の確かめ自体が失敗したときは課題ではなく誤りを返す。s.mu を握った状態で呼ぶ。
func (s *service) collectUpdateIssues(req UpdateRequest, next *appconfig.Config) ([]ValidationIssue, error) {
	// バリデーション(既存 internal/config.validate() と同等のロジック ＋ M57-02 の VAL-G01〜G04。
	// ★G01〜G04 は書き込みの入口だけの検証であり、起動時の validate() には無い)
	issues := validateConfig(next, s.configPath)

	// M20-05 §4.3-1: 値域だけでなく DB 上の実在も見る。
	// ★値域だけで通すと、実在しないプリセットを指した状態が config に入る。
	// 読み出しキーが config へ追随する(§4.2)ため、そのままではレシピ行が黙って消える。
	// 検証コード(DES-006)の番号は設計卓が反映時に確定する。製造は採番しない(§4.3-5)。
	if s.presetExists != nil && next.Defaults.PresetID != s.cfg.Defaults.PresetID {
		exists, existsErr := s.presetExists(next.Defaults.PresetID)
		if existsErr != nil {
			return nil, fmt.Errorf("config: check preset exists: %w", existsErr)
		}
		if !exists {
			issues = append(issues, ValidationIssue{
				Field:   "defaults.presetId",
				Message: fmt.Sprintf("preset %d does not exist", next.Defaults.PresetID),
			})
		}
	}

	// M22-01 §4.1-3: パスワード未設定のまま入場ゲートを ON にはできない。
	// ★「ON にしようとした要求」だけを弾く。既に ON かつハッシュ空(config.toml を手で
	// 書いた状態)のときに、無関係な設定変更まで巻き添えで 422 にしないための条件である。
	// ⇒ アプリからは不整合状態を作れない。手で作られた分は OFF 扱いで受け、
	// 起動時に authsvc.Service.WarnIfMisconfigured が 1 度だけ警告する(cmd/tacpendium/http_chain.go で呼ぶ)。
	// 検証コード(DES-006)の番号は設計卓が反映時に確定する。製造は採番しない。
	if req.Security != nil && req.Security.PasswordEnabled != nil && *req.Security.PasswordEnabled &&
		next.Security.PasswordHash == "" {
		issues = append(issues, ValidationIssue{
			Field:   "security.passwordEnabled",
			Message: "password is not set; set a password before enabling password protection",
		})
	}

	return issues, nil
}

// updateRequiresRestart は今の設定から next への変更に再起動が要るかを返す。s.mu を握った状態で呼ぶ。
func (s *service) updateRequiresRestart(next *appconfig.Config) bool {
	// 再起動が必要な変更の検知。mode に加え、database.path / logging.file は
	// 起動時にのみ反映される(DB オープン・ロガー初期化が済んでいる)ため再起動が要る。
	return s.cfg.Server.Mode != next.Server.Mode ||
		s.cfg.Database.Path != next.Database.Path ||
		s.cfg.Logging.File != next.Logging.File
}

// persistUpdate は next を永続化用に整えてから config.toml へ書き戻す。s.mu を握った状態で呼ぶ。
func (s *service) persistUpdate(next *appconfig.Config) error {
	// env override は実行時だけの一時値なので、永続化用のコピーから除外する。
	// ディスク上の値を起点に戻すことで、E2E 用の DB path / port 等が
	// config.toml に焼き付くのを防ぐ。
	persisted, err := s.configForPersistence(next)
	if err != nil {
		return err
	}
	// ★書き戻しは appconfig.Save ただ 1 つを通す。同じ処理をここに書かないこと
	// (M24-09b 以前は本パッケージが独立の writeAtomic を持っていた＝followup `CO-012`)。
	return appconfig.Save(s.configPath, persisted)
}

// Security は [security] のスナップショットを s.mu の保護下で返す(M22-01)。
func (s *service) Security() appconfig.SecurityConfig {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.cfg.Security
}

// DefaultPresetID は [defaults] preset_id の現在値を s.mu の保護下で返す(M45-01)。
func (s *service) DefaultPresetID() int64 {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.cfg.Defaults.PresetID
}

// SetPasswordHash は password_hash のみを更新し config.toml へ書き戻す(M22-01)。
//
// hash が空文字なら未設定へ戻す。書き戻しに失敗した場合はメモリ上の cfg も更新しない
// (ファイルとメモリが食い違ったまま「設定できた」と見えるのを防ぐ)。
func (s *service) SetPasswordHash(hash string) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	next := *s.cfg
	next.Security.PasswordHash = hash

	persisted, err := s.configForPersistence(&next)
	if err != nil {
		return err
	}
	if err := appconfig.Save(s.configPath, persisted); err != nil {
		return err
	}

	*s.cfg = next
	return nil
}

// configForPersistence は実行時 Config から config.toml 書き戻し用のコピーを作る。
// env override が有効な項目はディスク上の値（ファイル不在時は既定値）を維持する。
func (s *service) configForPersistence(runtime *appconfig.Config) (*appconfig.Config, error) {
	logLevelOverridden := nonEmptyEnv(appconfig.EnvLogLevel)
	dbPathOverridden := nonEmptyEnv(appconfig.EnvDBPath)
	portOverridden := validPortEnv()
	if !logLevelOverridden && !dbPathOverridden && !portOverridden {
		return runtime, nil
	}

	disk := appconfig.Default()
	data, err := os.ReadFile(s.configPath)
	switch {
	case err == nil:
		if _, decodeErr := toml.Decode(string(data), disk); decodeErr != nil {
			return nil, fmt.Errorf("config: decode %q: %w", s.configPath, decodeErr)
		}
	case os.IsNotExist(err):
		// 初回起動は既定値を土台に、env override 以外の更新だけを永続化する。
	default:
		return nil, fmt.Errorf("config: read %q: %w", s.configPath, err)
	}

	persisted := *runtime
	if logLevelOverridden {
		persisted.Logging.Level = disk.Logging.Level
	}
	if dbPathOverridden {
		persisted.Database.Path = disk.Database.Path
	}
	if portOverridden {
		persisted.Server.Port = disk.Server.Port
	}
	return &persisted, nil
}

func nonEmptyEnv(name string) bool {
	value, ok := os.LookupEnv(name)
	return ok && strings.TrimSpace(value) != ""
}

// validPortEnv は TACPENDIUM_PORT がポートを上書きしているかを返す(判定は config.PortFromEnv に一本化。M52-10)。
func validPortEnv() bool {
	_, ok := appconfig.PortFromEnv()
	return ok
}

// resolveNetwork は現在の設定から NetworkInfo を解決する。
// ローカルモード時は空文字、LAN モードで IP 取得失敗時も空文字 + ログ出力。
func (s *service) resolveNetwork() NetworkInfo {
	if s.cfg.Server.Mode != "lan" {
		return NetworkInfo{}
	}
	ip, err := s.lanIpResolver()
	if err != nil {
		slog.Warn("config: failed to resolve LAN IP", "error", err)
		return NetworkInfo{}
	}
	ipStr := ip.String()
	return NetworkInfo{
		PrimaryLanIp: ipStr,
		LanUrl:       fmt.Sprintf("http://%s:%d", ipStr, s.cfg.Server.Port),
	}
}

// validateConfig は Config の内容を検証し、ValidationIssue のスライスを返す。
// 既存 internal/config/config.go の validate() と同等のロジックを実装する(非エクスポートのため再実装)。
// ★ただし M57-02 の VAL-G01〜G04(validateLogging)は本関数にだけ在り、起動時の validate() には無い
// (起動の側は変えない＝指示書 §1.3)。⇒ 「両者は同等」とは読まないこと。
//
// ★M57-02(監査 F-04): ログの項目の検証 VAL-G01〜G04 を足した。着手前は、次の起動を止める値
// (level の誤り ・file が空 ・サイズ類が負)と、ログを DB ファイル ・config.toml へ書かせる値を
// 受理していた。★応答の形は VAL-P08 と同じ {field, message}(code を持たない＝開発者の決定)。
// ★起動の側(config.Load ・log.Init)は変えない。直すのは書き込みの入口だけである。
// configPath は config.toml のパス(VAL-G03 の比較に使う。空なら比べない)。
func validateConfig(cfg *appconfig.Config, configPath string) []ValidationIssue {
	var issues []ValidationIssue

	switch cfg.Server.Mode {
	case "local", "lan":
		// ok
	default:
		issues = append(issues, ValidationIssue{
			Field:   "server.mode",
			Message: fmt.Sprintf("invalid server.mode %q (want \"local\" or \"lan\")", cfg.Server.Mode),
		})
	}

	if cfg.Server.Port < 1 || cfg.Server.Port > 65535 {
		issues = append(issues, ValidationIssue{
			Field:   "server.port",
			Message: fmt.Sprintf("invalid server.port %d (want 1-65535)", cfg.Server.Port),
		})
	}

	if cfg.Defaults.CharacterID < 1 {
		issues = append(issues, ValidationIssue{
			Field:   "defaults.characterId",
			Message: fmt.Sprintf("invalid defaults.characterId %d (want >= 1)", cfg.Defaults.CharacterID),
		})
	}
	if cfg.Defaults.PresetID < 1 {
		issues = append(issues, ValidationIssue{
			Field:   "defaults.presetId",
			Message: fmt.Sprintf("invalid defaults.presetId %d (want >= 1)", cfg.Defaults.PresetID),
		})
	}

	// database.path / logging.file がアプリ管轄ディレクトリ外へ脱出しないことを検証する
	// (CHANGE-048)。検証ロジックは appconfig.ValidateDataPath に集約し、config.toml
	// ロード経路(internal/config.validate())と本 API 経路で同一規則を共有する。
	if msg := appconfig.ValidateDataPath(cfg.Database.Path); msg != "" {
		issues = append(issues, ValidationIssue{
			Field:   "database.path",
			Message: msg,
		})
	}
	if msg := appconfig.ValidateDataPath(cfg.Logging.File); msg != "" {
		issues = append(issues, ValidationIssue{
			Field:   "logging.file",
			Message: msg,
		})
	}

	issues = append(issues, validateLogging(cfg, configPath)...)

	return issues
}

// validateLogging は VAL-G01〜G04(M57-02・ERROR)を見る。
//
//   - VAL-G01: logging.level がログの初期化の受ける値か(正本＝logpkg.ValidLevel)
//   - VAL-G02: logging.file が空(空白だけを含む)でないか
//   - VAL-G03: logging.file が DB ファイル(と SQLite の付随ファイル)・config.toml と同じパスでないか
//     (正規化した絶対パスで比べる)
//   - VAL-G04: サイズ類(max_size_mb ・max_backups ・max_age_days)が 0 以上か
//
// ★番号は M57-02 指示書 §4.1 が振った。DES-006 に節を立てるのは設計卓(受理の手番)。
func validateLogging(cfg *appconfig.Config, configPath string) []ValidationIssue {
	var issues []ValidationIssue

	if !logpkg.ValidLevel(cfg.Logging.Level) {
		issues = append(issues, ValidationIssue{
			Field:   "logging.level",
			Message: fmt.Sprintf("invalid logging.level %q (want \"debug\", \"info\", \"warn\" or \"error\")", cfg.Logging.Level),
		})
	}

	if strings.TrimSpace(cfg.Logging.File) == "" {
		issues = append(issues, ValidationIssue{
			Field:   "logging.file",
			Message: "logging.file must not be empty",
		})
	} else if target := logFileCollision(cfg, configPath); target != "" {
		issues = append(issues, ValidationIssue{
			Field:   "logging.file",
			Message: fmt.Sprintf("logging.file must not point to the %s", target),
		})
	}

	for _, f := range []struct {
		field string
		value int
	}{
		{"logging.maxSizeMb", cfg.Logging.MaxSizeMB},
		{"logging.maxBackups", cfg.Logging.MaxBackups},
		{"logging.maxAgeDays", cfg.Logging.MaxAgeDays},
	} {
		if f.value < 0 {
			issues = append(issues, ValidationIssue{
				Field:   f.field,
				Message: fmt.Sprintf("invalid %s %d (want >= 0)", f.field, f.value),
			})
		}
	}

	return issues
}

// logFileCollision は logging.file が DB ファイル ・config.toml と同じパスなら、その対象の名前
// ("database file" / "config file")を返す。重ならなければ空を返す(VAL-G03)。
//
// ★ログのパスは書き込み側と同じ規則(appconfig.ResolveAppPath。基準は実行ファイルの置き場)で解決する。
// ★DB のパスは起動時と同じ規則(dbinfra.ResolveDBPath。空は OS 既定、相対はそのまま＝作業ディレクトリ
// 基準)で解決する。環境変数 TACPENDIUM_DB_PATH があれば、次の起動で効くのはそちらなので両方と比べる。
// ★SQLite の付随ファイル(-wal ・-shm ・-journal)へ書かせても DB を壊すため、同じ扱いにする。
// ★解決に失敗したパスは比べない(その場合の誤りは他の検証 ・起動の側が出す)。
func logFileCollision(cfg *appconfig.Config, configPath string) string {
	logPath := normalizePath(appconfig.ResolveAppPath(cfg.Logging.File))
	if logPath == "" {
		return ""
	}
	dbRaws := []string{cfg.Database.Path}
	if v, ok := os.LookupEnv(appconfig.EnvDBPath); ok && strings.TrimSpace(v) != "" {
		dbRaws = append(dbRaws, v)
	}
	for _, raw := range dbRaws {
		resolved, err := dbinfra.ResolveDBPath(raw)
		if err != nil {
			continue
		}
		db := normalizePath(resolved)
		if db == "" {
			continue
		}
		for _, suffix := range []string{"", "-wal", "-shm", "-journal"} {
			if samePath(logPath, db+suffix) {
				return "database file"
			}
		}
	}
	if cp := normalizePath(configPath); cp != "" && samePath(logPath, cp) {
		return "config file"
	}
	return ""
}

// normalizePath は p を絶対パスへ正規化する(Clean 込み)。空 ・解決できないときは空を返す。
func normalizePath(p string) string {
	if strings.TrimSpace(p) == "" {
		return ""
	}
	abs, err := filepath.Abs(p)
	if err != nil {
		return ""
	}
	return abs
}

// samePath は正規化済みの 2 つのパスが同じファイルを指すかを返す。
// ★Windows ・macOS の既定のファイルシステムは大小を区別しないため、大小を無視して比べる。
func samePath(a, b string) bool {
	if runtime.GOOS == "windows" || runtime.GOOS == "darwin" {
		return strings.EqualFold(a, b)
	}
	return a == b
}

// fileExists は path が存在するファイルかを返す。
func fileExists(path string) bool {
	_, err := os.Stat(path)
	return err == nil
}
