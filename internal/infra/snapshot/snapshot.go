package snapshot

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"log/slog"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"runtime"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/plexiblinp/tacpendium/internal/infra/fsperm"
	_ "modernc.org/sqlite" // sql.Open("sqlite", ...) 用にドライバを登録
)

const (
	// DirName はスナップショットの置き場(DB と同じディレクトリの直下)。
	DirName = "snapshots"
	// Generations は残す自動スナップショットの世代数(開発者の決定＝D-966・CHANGE-238 §2b)。
	Generations = 3
	// ManualGenerations は残す手動バックアップの世代数(開発者の決定＝D-974・M42-03 §3.3-6)。
	// ★数を変えるときはここ 1 か所を直す(開発者の要望)。自動の世代とは別に数える。
	ManualGenerations = 5

	autoPrefix       = "v"
	manualPrefix     = "manual-v"
	preRestorePrefix = "pre-restore-"
	setAsidePrefix   = "set-aside-v"
	fileExt          = ".db"
	// timeLayout はファイル名の日時(UTC)。
	timeLayout = "20060102-150405"
	// busyTimeoutMS は元の DB を読む接続の busy_timeout(datadir.openSource と同じ値)。
	busyTimeoutMS = 5000
	// integrityOK は PRAGMA integrity_check が健全なときに返す 1 行。
	integrityOK = "ok"
)

// nameRe は snapshots/ に置くファイルの名前(4 種類)。接頭辞で種類を見分ける。
// 末尾の -<n> は同じ秒に 2 つ目以降を作ったときの連番。
// ★世代の整理は種類ごとに行う ⇒ 自動の整理は手動・戻す前・脇へ移したものを消さない(M42-02 §4.2 / M42-03 §4.1)。
var nameRe = regexp.MustCompile(`^(v|manual-v|pre-restore-v|set-aside-v)(\d+)-(\d{8}-\d{6})(?:-(\d+))?\.db$`)

// Kind はファイルの種類。
type Kind int

const (
	// KindAuto はマイグレ前の自動スナップショット(v<版>-…)。Generations 世代を残す。
	KindAuto Kind = iota
	// KindManual は設定画面から取った手動バックアップ(manual-v<版>-…)。ManualGenerations 世代を残す。
	KindManual
	// KindPreRestore は戻す直前の DB(pre-restore-v<版>-…)。★自動では消さない。
	KindPreRestore
	// KindSetAside は版の記録が無い DB を起動時に脇へ移したもの(set-aside-v<版>-…)。★自動では消さない。
	KindSetAside
)

// String は API とログで使う名前を返す。
func (k Kind) String() string {
	switch k {
	case KindAuto:
		return "auto"
	case KindManual:
		return "manual"
	case KindPreRestore:
		return "preRestore"
	case KindSetAside:
		return "setAside"
	default:
		return fmt.Sprintf("unknown(%d)", int(k))
	}
}

func kindOfPrefix(prefix string) (Kind, bool) {
	switch prefix {
	case autoPrefix:
		return KindAuto, true
	case manualPrefix:
		return KindManual, true
	case preRestorePrefix + autoPrefix:
		return KindPreRestore, true
	case setAsidePrefix:
		return KindSetAside, true
	default:
		return 0, false
	}
}

// nowFunc は日時の出どころ。★テストで差し替えるための変数である。
var nowFunc = time.Now

// ErrRollbackFailed は、Restore が途中で失敗し、退避した元の DB を元の場所へ戻すことにも
// 失敗したことを示す。★このとき元の DB は snapshots/pre-restore-* に在り、DB の場所には無い。
// ⇒ 呼び手は「データは元のまま」と言ってはならない。
var ErrRollbackFailed = errors.New("could not move the previous db back into place")

// Info はスナップショット 1 つの情報(ファイル名から読む。開かない)。
type Info struct {
	Path          string
	Kind          Kind
	SchemaVersion uint
	// TakenAt はファイル名の日時(UTC)。
	TakenAt time.Time
	Size    int64
	seq     int
}

// Dir は dbPath に対するスナップショットの置き場を返す。
func Dir(dbPath string) string {
	return filepath.Join(filepath.Dir(dbPath), DirName)
}

// Take は dbPath の DB を VACUUM INTO で snapshots/v<版>-<日時>.db へ複製し、
// integrity_check で検証してから、自動スナップショットを Generations 世代に整理する。
//
// ★失敗は *Error(Cause 付き)で返す。呼び手は失敗したらマイグレを当ててはならない
// (M42-02 §4.3)。★元の DB へは読み取りの接続しか張らず、論理的な内容は変えない
// (WAL の DB では接続を閉じるときの自動チェックポイントで -wal が本体へ畳まれうるが、
// これは SQLite の保守動作である)。
//
// ★★VACUUM INTO を使う理由は datadir.vacuumInto の注記と同じ(裂けない・-wal / -shm を
// 連れ回さない・壊れた元はその場でエラーになる)。★WAL にしか無いコミット済みの変更も
// 接続を通して読むため、複製に載る。
func Take(ctx context.Context, dbPath string, schemaVersion uint) (Info, error) {
	return take(ctx, dbPath, schemaVersion, KindAuto)
}

// TakeManual は設定画面の「手動バックアップ」を取る(M42-03 §4.1)。
// 手順は Take と同じ(VACUUM INTO → integrity_check)で、名前は manual-v<版>-<日時>.db、
// 整理は手動の分だけを ManualGenerations 世代に保つ。★自動の世代とは互いに消し合わない。
//
// ★稼働中に呼んでよい —— 元の DB へは自前の読み取りの接続を 1 本張るだけで、
// アプリのプールの書き込みを止めない(WAL。M42-01 報告 §0.2-5)。
func TakeManual(ctx context.Context, dbPath string, schemaVersion uint) (Info, error) {
	return take(ctx, dbPath, schemaVersion, KindManual)
}

// take は Take / TakeManual の本体。kind は KindAuto か KindManual。
func take(ctx context.Context, dbPath string, schemaVersion uint, kind Kind) (Info, error) {
	prefix, keep := autoPrefix, Generations
	if kind == KindManual {
		prefix, keep = manualPrefix, ManualGenerations
	}
	if _, err := os.Stat(dbPath); err != nil {
		return Info{}, wrapErr("stat source db", err)
	}
	dir := Dir(dbPath)
	if err := fsperm.MkdirAll(dir); err != nil {
		return Info{}, wrapErr("create snapshot dir", err)
	}
	// ★書き込み試験 —— VACUUM INTO が書けないときに返す SQLITE_CANTOPEN は、権限と
	// 不在を区別できない。⇒ 先に OS の呼び出しで書いてみて、権限を OS のエラーで見分ける。
	if err := probeWritable(dir); err != nil {
		return Info{}, wrapErr("write test in snapshot dir", err)
	}

	takenAt := nowFunc().UTC()
	dst, err := uniquePath(dir, fmt.Sprintf("%s%d-%s", prefix, schemaVersion, takenAt.Format(timeLayout)))
	if err != nil {
		return Info{}, wrapErr("choose snapshot name", err)
	}

	start := time.Now()
	if err := vacuumInto(ctx, dbPath, dst); err != nil {
		removeQuietly(ctx, dst)
		return Info{}, err
	}
	tightenOutput(ctx, dst)
	if err := verifyIntegrity(ctx, dst); err != nil {
		removeQuietly(ctx, dst)
		return Info{}, err
	}
	fi, err := os.Stat(dst)
	if err != nil {
		removeQuietly(ctx, dst)
		return Info{}, wrapErr("stat snapshot", err)
	}

	info, ok := parseName(dst)
	if !ok || info.Kind != kind {
		// uniquePath が作る名前は必ず当たる。ここに来たら名前の組み立てと正規表現がずれている。
		return Info{}, &Error{Op: "parse snapshot name", Cause: CauseOther, Err: fmt.Errorf("unexpected snapshot name %q", filepath.Base(dst))}
	}
	info.Size = fi.Size()

	slog.InfoContext(ctx, "snapshot taken",
		slog.String("kind", kind.String()),
		slog.String("path", dst),
		slog.Uint64("schema_version", uint64(schemaVersion)),
		slog.Int64("size_bytes", info.Size),
		slog.Int64("duration_ms", time.Since(start).Milliseconds()),
	)

	pruneKind(ctx, dir, kind, keep)
	return info, nil
}

// Prune は dir の自動スナップショットを新しい順に keep 個残し、それより古いものを消す。
// 消したファイルのパスを返す。
//
// ★自動(v<版>-…)だけが対象である。手動・戻す前(pre-restore-)・脇へ移したもの(set-aside-)は消さない。
// ★★削除の失敗は起動を止めない(M42-02 §4.2)——ログに残して続ける。
func Prune(ctx context.Context, dir string, keep int) []string {
	return pruneKind(ctx, dir, KindAuto, keep)
}

// pruneKind は dir の kind のファイルを新しい順に keep 個残し、それより古いものを消す。
// ★KindPreRestore / KindSetAside を渡してはならない(消す経路を作らない＝M42-03 §4.2)。
func pruneKind(ctx context.Context, dir string, kind Kind, keep int) []string {
	if kind != KindAuto && kind != KindManual {
		return nil
	}
	list, err := listDir(dir, kind)
	if err != nil {
		slog.WarnContext(ctx, "snapshot prune: list failed", slog.String("dir", dir), slog.String("err", err.Error()))
		return nil
	}
	var removed []string
	for i := keep; i < len(list); i++ {
		if rmErr := os.Remove(list[i].Path); rmErr != nil {
			slog.WarnContext(ctx, "snapshot prune: remove failed",
				slog.String("path", list[i].Path), slog.String("err", rmErr.Error()))
			continue
		}
		slog.InfoContext(ctx, "snapshot pruned", slog.String("path", list[i].Path))
		removed = append(removed, list[i].Path)
	}
	return removed
}

// List は dbPath に対する自動スナップショットを新しい順に返す(置き場が無ければ空)。
// ★起動時に戻す候補を選ぶ経路(M42-02)が使う。手動・戻す前は含めない。
func List(dbPath string) ([]Info, error) {
	return listDir(Dir(dbPath), KindAuto)
}

// ListAll は dbPath に対するスナップショット(自動・手動・戻す前・脇へ移したもの)を新しい順に返す
// (M42-03 のリストアの一覧)。置き場が無ければ空。
func ListAll(dbPath string) ([]Info, error) {
	return listAllDir(Dir(dbPath))
}

// listDir は dir の kind のファイルだけを新しい順に返す。
func listDir(dir string, kind Kind) ([]Info, error) {
	all, err := listAllDir(dir)
	if err != nil {
		return nil, err
	}
	var list []Info
	for _, info := range all {
		if info.Kind == kind {
			list = append(list, info)
		}
	}
	return list, nil
}

// listAllDir は dir の名前が nameRe に当たる通常ファイルを新しい順に返す。
func listAllDir(dir string) ([]Info, error) {
	entries, err := os.ReadDir(dir)
	if errors.Is(err, fs.ErrNotExist) {
		return nil, nil
	}
	if err != nil {
		return nil, wrapErr("list snapshots", err)
	}
	var list []Info
	for _, e := range entries {
		if !e.Type().IsRegular() {
			continue
		}
		info, ok := parseName(filepath.Join(dir, e.Name()))
		if !ok {
			continue
		}
		if fi, statErr := e.Info(); statErr == nil {
			info.Size = fi.Size()
		}
		list = append(list, info)
	}
	sort.Slice(list, func(i, j int) bool {
		if !list[i].TakenAt.Equal(list[j].TakenAt) {
			return list[i].TakenAt.After(list[j].TakenAt)
		}
		if list[i].seq != list[j].seq {
			return list[i].seq > list[j].seq
		}
		return list[i].Path < list[j].Path
	})
	return list, nil
}

// Find は dbPath の置き場にある name(ファイル名だけ)のスナップショットを返す。
// ★name にディレクトリ区切りや「..」を含むもの、nameRe に当たらないものは受けない ——
// 利用者が任意のファイルを指す経路を作らない(VAL-B01＝M42-03 §4.2)。
func Find(dbPath, name string) (Info, bool) {
	if name == "" || name != filepath.Base(name) || strings.ContainsAny(name, `/\`) {
		return Info{}, false
	}
	p := filepath.Join(Dir(dbPath), name)
	info, ok := parseName(p)
	if !ok {
		return Info{}, false
	}
	fi, err := os.Lstat(p)
	if err != nil || !fi.Mode().IsRegular() {
		return Info{}, false
	}
	info.Size = fi.Size()
	return info, true
}

// LatestAtMost は list(新しい順)のうち、スキーマ版が maxVersion 以下で最も新しいものを返す。
//
// ★DB が実行ファイルより新しいとき＝maxVersion に実行ファイルの最大版を渡す(M42-02 §4.4)。
// ★dirty のとき＝さらに dirty の版より前のものに絞る(呼び手が min(最大版, dirty 版−1) を渡す＝§4.5)。
func LatestAtMost(list []Info, maxVersion uint) (Info, bool) {
	for _, s := range list {
		if s.SchemaVersion <= maxVersion {
			return s, true
		}
	}
	return Info{}, false
}

// Restore は DB を開く前に、dbPath をスナップショット snap の中身へ置き換える(M42-02 §4.6)。
// 戻す前の DB を退避した先(pre-restore-v<currentVersion>-<日時>.db)を返す。
//
// ★★戻す前の DB を捨てない ————————————————————————————————————————————
// dbPath・-wal・-shm の 3 つを組のまま snapshots/pre-restore-….db{,-wal,-shm} へ rename する。
// ⇒ WAL にしか無いコミット済みの変更も失わず、名前が揃っているので SQLite がそのまま開ける。
// ★手順は「スナップショットを一時ファイルへ複製 → fsync」→「3 つ組を退避」→「一時ファイルを
// dbPath へ rename」。★退避の後に失敗したら、退避したファイルを元の名前へ戻す。戻すことにも
// 失敗したときは ErrRollbackFailed を連ねて返す(元の DB は snapshots/ に在る)。
//
// ★戻す元が -wal を伴う(pre-restore- を選んだとき。M42-03。★set-aside- は常に版 0 のため
// 画面からは選べない)なら、.db だけを複製すると WAL にしか無い変更を落とす。⇒ そのときは
// VACUUM INTO で一時ファイルへ畳み、fsync してから置く(copyToTemp と同じく、置く前に必ず fsync する)。
// ★畳むために戻す元を読み書きの接続で開くので、その -wal は戻す元の本体へ畳まれうる
// (論理的な内容は変わらない。Verify も同じ)。
//
// ★呼び手は DB への接続をすべて閉じてから呼ぶこと(Windows では開いているファイルを rename できない)。
func Restore(ctx context.Context, dbPath string, snap Info, currentVersion uint) (string, error) {
	dir := Dir(dbPath)
	if err := fsperm.MkdirAll(dir); err != nil {
		return "", wrapErr("create snapshot dir", err)
	}
	if _, err := os.Stat(snap.Path); err != nil {
		return "", wrapErr("stat snapshot", err)
	}
	preRestore, err := uniquePath(dir, fmt.Sprintf("%sv%d-%s", preRestorePrefix, currentVersion, nowFunc().UTC().Format(timeLayout)), "-wal", "-shm")
	if err != nil {
		return "", wrapErr("choose pre-restore name", err)
	}

	// ★★複製は、元の DB を退避するより前に済ませる(レビュー中-1) ——————————————
	// 退避してから複製すると、複製の間(DB の大きさに比例する)に強制終了・電源断が起きたとき、
	// DB の場所が空のまま残る。次の起動はそれを「新規」と見て空の DB を作ってしまう。
	// ⇒ 危ない区間を rename 2 回分(退避 → 置く)まで縮める。複製の失敗は退避前の失敗になる。
	var tmp string
	if hasWAL(snap.Path) {
		tmp, err = vacuumToTemp(ctx, snap.Path, filepath.Dir(dbPath))
	} else {
		tmp, err = copyToTemp(snap.Path, filepath.Dir(dbPath))
	}
	if err != nil {
		return "", wrapErr("copy snapshot", err)
	}

	moved, err := moveTrio(dbPath, preRestore)
	if err != nil {
		removeQuietly(ctx, tmp)
		return "", rollbackFailure(ctx, "move current db aside", err, moved, preRestore)
	}
	if mvErr := os.Rename(tmp, dbPath); mvErr != nil {
		removeQuietly(ctx, tmp)
		return "", rollbackFailure(ctx, "put snapshot in place", mvErr, moved, preRestore)
	}
	if syncErr := syncDir(filepath.Dir(dbPath)); syncErr != nil {
		slog.WarnContext(ctx, "snapshot restore: sync dir failed", slog.String("err", syncErr.Error()))
	}

	slog.InfoContext(ctx, "snapshot restored",
		slog.String("db", dbPath),
		slog.String("from_snapshot", snap.Path),
		slog.String("from_kind", snap.Kind.String()),
		slog.Uint64("snapshot_schema_version", uint64(snap.SchemaVersion)),
		slog.String("previous_db_kept_as", preRestore),
		slog.Uint64("previous_schema_version", uint64(currentVersion)),
	)
	return preRestore, nil
}

// SetAside は dbPath の DB を 3 つ組のまま snapshots/set-aside-v<version>-<日時>.db{,-wal,-shm} へ
// rename し、移した先を返す(M42-03 §3.3-8＝版の記録が無い DB を脇へ移して空のデータで起動する)。
//
// ★1 バイトも書き換えない(rename だけ)。★世代に数えず、自動では消さない。
// ★途中で失敗したら、移したファイルを元の名前へ戻す(戻すことにも失敗したら ErrRollbackFailed)。
// ★呼び手は DB への接続をすべて閉じてから呼ぶこと。
func SetAside(ctx context.Context, dbPath string, version uint) (string, error) {
	dir := Dir(dbPath)
	if err := fsperm.MkdirAll(dir); err != nil {
		return "", wrapErr("create snapshot dir", err)
	}
	dst, err := uniquePath(dir, fmt.Sprintf("%s%d-%s", setAsidePrefix, version, nowFunc().UTC().Format(timeLayout)), "-wal", "-shm")
	if err != nil {
		return "", wrapErr("choose set-aside name", err)
	}
	moved, err := moveTrio(dbPath, dst)
	if err != nil {
		return "", rollbackFailure(ctx, "move db aside", err, moved, dst)
	}
	if syncErr := syncDir(filepath.Dir(dbPath)); syncErr != nil {
		slog.WarnContext(ctx, "snapshot set-aside: sync dir failed", slog.String("err", syncErr.Error()))
	}
	slog.InfoContext(ctx, "db set aside", slog.String("db", dbPath), slog.String("kept_as", dst))
	return dst, nil
}

// Verify は path を開き、SQLite として読めて PRAGMA integrity_check が "ok" かを確かめる
// (VAL-B01＝M42-03 §4.2。差し替える前に呼ぶ)。
// ★-wal を伴うファイルは読み取り専用では開けないことがあるため、通常の接続で開く
// (WAL が本体へ畳まれうるが、論理的な内容は変わらない)。
func Verify(ctx context.Context, path string) error {
	if hasWAL(path) {
		return verifyIntegrityWith(ctx, path, fmt.Sprintf("_pragma=busy_timeout(%d)", busyTimeoutMS))
	}
	return verifyIntegrity(ctx, path)
}

type move struct{ from, to string }

// moveTrio は src・-wal・-shm のうち在るものを dst・dst-wal・dst-shm へ rename する。
// 失敗したら、それまでに移した分を返す(呼び手が rollbackFailure で戻す)。
func moveTrio(src, dst string) ([]move, error) {
	var moved []move
	for _, suffix := range []string{"", "-wal", "-shm"} {
		from := src + suffix
		if _, statErr := os.Lstat(from); errors.Is(statErr, fs.ErrNotExist) {
			continue
		}
		to := dst + suffix
		if mvErr := os.Rename(from, to); mvErr != nil {
			return moved, mvErr
		}
		moved = append(moved, move{from: from, to: to})
	}
	return moved, nil
}

// rollbackFailure は moved を逆順に元の名前へ戻し、op の失敗を返す。
// ★戻せなくても、移したファイルは snapshots/ に在る(消していない)。そのときは ErrRollbackFailed を連ねる。
func rollbackFailure(ctx context.Context, op string, cause error, moved []move, keptAs string) error {
	var errs []error
	for i := len(moved) - 1; i >= 0; i-- {
		if rbErr := os.Rename(moved[i].to, moved[i].from); rbErr != nil {
			errs = append(errs, fmt.Errorf("rename %q back to %q: %w", moved[i].to, moved[i].from, rbErr))
		}
	}
	if rbErr := errors.Join(errs...); rbErr != nil {
		slog.ErrorContext(ctx, "snapshot restore: rollback failed; the previous db is kept in the snapshot dir",
			slog.String("pre_restore", keptAs), slog.String("err", rbErr.Error()))
		return wrapErr(op, errors.Join(cause, rbErr, ErrRollbackFailed))
	}
	return wrapErr(op, cause)
}

// hasWAL は path-wal が在るかを返す。
func hasWAL(path string) bool {
	_, err := os.Lstat(path + "-wal")
	return err == nil
}

// vacuumToTemp は src を dir 内の一時ファイルへ VACUUM INTO で書き出し、そのパスを返す。
// ★-wal を伴う src を畳むため(WAL にしか無い変更も載る)。
func vacuumToTemp(ctx context.Context, src, dir string) (string, error) {
	f, err := os.CreateTemp(dir, ".restore-*"+fileExt)
	if err != nil {
		return "", err
	}
	name := f.Name()
	// ★VACUUM INTO は出力先が在ると失敗する ⇒ 名前だけ確保して消す。
	_ = f.Close()
	if err := os.Remove(name); err != nil {
		return "", err
	}
	if err := vacuumInto(ctx, src, name); err != nil {
		removeQuietly(ctx, name)
		return "", err
	}
	tightenOutput(ctx, name)
	// ★置く前に fsync する(copyToTemp と同じ。レビュー高-1)。VACUUM INTO の出力が
	// 永続化されている保証を SQLite の既定に頼らない。
	if err := syncFile(name); err != nil {
		removeQuietly(ctx, name)
		return "", err
	}
	return name, nil
}

// syncFile は path を開いて fsync する。
func syncFile(path string) error {
	f, err := os.OpenFile(path, os.O_RDWR, 0)
	if err != nil {
		return err
	}
	syncErr := f.Sync()
	closeErr := f.Close()
	return errors.Join(syncErr, closeErr)
}

// parseName は snapshots/ のファイル名から種類・版・日時・連番を読む。
func parseName(path string) (Info, bool) {
	m := nameRe.FindStringSubmatch(filepath.Base(path))
	if m == nil {
		return Info{}, false
	}
	kind, ok := kindOfPrefix(m[1])
	if !ok {
		return Info{}, false
	}
	v, err := strconv.ParseUint(m[2], 10, 0)
	if err != nil {
		return Info{}, false
	}
	t, err := time.ParseInLocation(timeLayout, m[3], time.UTC)
	if err != nil {
		return Info{}, false
	}
	seq := 1
	if m[4] != "" {
		n, convErr := strconv.Atoi(m[4])
		if convErr != nil {
			return Info{}, false
		}
		seq = n
	}
	return Info{Path: path, Kind: kind, SchemaVersion: uint(v), TakenAt: t, seq: seq}, true
}

// parseAutoName は自動スナップショットのファイル名だけを読む(他の種類は false)。
func parseAutoName(path string) (Info, bool) {
	info, ok := parseName(path)
	if !ok || info.Kind != KindAuto {
		return Info{}, false
	}
	return info, true
}

// uniquePath は dir/<stem>.db を返す。在れば dir/<stem>-2.db, -3.db … と進める。
// ★VACUUM INTO は出力先が在ると失敗し、rename は上書きしうるため、必ず無い名前を選ぶ。
// ★extraSuffixes を渡すと、<名前>.db<接尾辞> もすべて無い名前を選ぶ(退避で -wal / -shm を
// 上書きしないため)。
func uniquePath(dir, stem string, extraSuffixes ...string) (string, error) {
	const maxTries = 1000
	suffixes := append([]string{""}, extraSuffixes...)
	for i := 1; i <= maxTries; i++ {
		name := stem
		if i > 1 {
			name += "-" + strconv.Itoa(i)
		}
		p := filepath.Join(dir, name+fileExt)
		free := true
		for _, suf := range suffixes {
			_, err := os.Lstat(p + suf)
			if err == nil {
				free = false
				break
			}
			if !errors.Is(err, fs.ErrNotExist) {
				return "", err
			}
		}
		if free {
			return p, nil
		}
	}
	return "", fmt.Errorf("no free name for %q in %q", stem, dir)
}

// probeWritable は dir に一時ファイルを作って消す。書けなければ OS のエラーを返す。
func probeWritable(dir string) error {
	f, err := os.CreateTemp(dir, ".write-test-*")
	if err != nil {
		return err
	}
	name := f.Name()
	if _, err := f.Write([]byte{0}); err != nil {
		_ = f.Close()
		_ = os.Remove(name)
		return err
	}
	if err := f.Close(); err != nil {
		_ = os.Remove(name)
		return err
	}
	return os.Remove(name)
}

// fileURI は SQLite の file: URI を組み立てる(datadir.openSource と同じエスケープ)。
func fileURI(path, query string) string {
	return "file:" + (&url.URL{Path: path}).EscapedPath() + "?" + query
}

// vacuumInto は dbPath を dst へ VACUUM INTO で書き出す。
//
// ★元の DB は PRAGMA を当てない素の接続で開く(datadir.openSource の注記と同じ理由＝
// 動かさないはずのファイルのヘッダを書き換えない)。接続は 1 本に絞る。
func vacuumInto(ctx context.Context, dbPath, dst string) error {
	conn, err := sql.Open("sqlite", fileURI(dbPath, fmt.Sprintf("_pragma=busy_timeout(%d)", busyTimeoutMS)))
	if err != nil {
		return wrapErr("open source db", err)
	}
	defer func() { _ = conn.Close() }()
	conn.SetMaxOpenConns(1)
	// VACUUM INTO はパラメータバインドを受け付けないためリテラルで渡す
	// (datadir.vacuumInto と同じエスケープ)。dst は本パッケージが組み立てたパスであり利用者入力ではない。
	if _, err := conn.ExecContext(ctx, `VACUUM INTO '`+strings.ReplaceAll(dst, "'", "''")+`'`); err != nil {
		return wrapErr("vacuum into", err)
	}
	return nil
}

// tightenOutput は VACUUM INTO の出力を fsperm.File へ寄せる(M53-04)。
// ★SQLite は出力を既定の 0644 で作る(umask 022 ではそのまま残る)。置き場は 0700 で守られているが、
// ファイルそのものも本人だけにする。★寄せられなくても取る ・戻すは止めない(警告を 1 行出す)。
func tightenOutput(ctx context.Context, path string) {
	if err := fsperm.TightenSQLite(path); err != nil {
		slog.WarnContext(ctx, "snapshot: could not restrict file permissions; continuing", slog.String("err", err.Error()))
	}
}

// TightenExisting は dbPath に対する既にある snapshots/ を fsperm.Dir へ、その直下の通常ファイルを
// fsperm.File へ寄せ、寄せられなかった分のエラーを返す(M53-04 §9.4-1 (b)。起動時に 1 回呼ぶ)。
//
// ★置き場が無ければ何もしない(作らない)。★中身 ・名前は変えない(消さない ・移さない)。
// ★snapshots/ はアプリだけが書く置き場である(スナップショット ・戻す前の退避 ・一時ファイル)。
// ⇒ 直下の通常ファイルはすべてアプリのものとして寄せる。シンボリックリンクは辿らない。
// ★呼び手は返ったエラーを警告に出して続けること(起動を止めない。M53-04 §4.3)。
func TightenExisting(dbPath string) []error {
	dir := Dir(dbPath)
	var errs []error
	if _, err := fsperm.Tighten(dir, fsperm.Dir); err != nil {
		errs = append(errs, err)
	}
	entries, err := os.ReadDir(dir)
	if errors.Is(err, fs.ErrNotExist) {
		return errs
	}
	if err != nil {
		return append(errs, wrapErr("list snapshots", err))
	}
	for _, e := range entries {
		if !e.Type().IsRegular() {
			continue
		}
		if _, err := fsperm.Tighten(filepath.Join(dir, e.Name()), fsperm.File); err != nil {
			errs = append(errs, err)
		}
	}
	return errs
}

// verifyIntegrity は path を読み取り専用で開き、PRAGMA integrity_check が "ok" かを確かめる。
// ★壊れた複製を「取れた」と扱わないため(M42-02 §4.2)。
func verifyIntegrity(ctx context.Context, path string) error {
	return verifyIntegrityWith(ctx, path, "mode=ro")
}

// verifyIntegrityWith は query で path を開いて integrity_check を掛ける。
func verifyIntegrityWith(ctx context.Context, path, query string) error {
	conn, err := sql.Open("sqlite", fileURI(path, query))
	if err != nil {
		return wrapErr("open snapshot", err)
	}
	defer func() { _ = conn.Close() }()
	var result string
	if err := conn.QueryRowContext(ctx, `PRAGMA integrity_check`).Scan(&result); err != nil {
		return wrapErr("integrity check", err)
	}
	if result != integrityOK {
		return &Error{Op: "integrity check", Cause: CauseOther, Err: fmt.Errorf("integrity_check returned %q", result)}
	}
	return nil
}

// copyToTemp は src を dir 内の一時ファイルへ複製し、fsync してからそのパスを返す。
func copyToTemp(src, dir string) (string, error) {
	in, err := os.Open(src)
	if err != nil {
		return "", err
	}
	defer func() { _ = in.Close() }()
	out, err := os.CreateTemp(dir, ".restore-*"+fileExt)
	if err != nil {
		return "", err
	}
	name := out.Name()
	if _, err := io.Copy(out, in); err != nil {
		_ = out.Close()
		_ = os.Remove(name)
		return "", err
	}
	if err := out.Sync(); err != nil {
		_ = out.Close()
		_ = os.Remove(name)
		return "", err
	}
	if err := out.Close(); err != nil {
		_ = os.Remove(name)
		return "", err
	}
	return name, nil
}

// syncDir はディレクトリエントリを永続化する。Windows ではディレクトリを開けないため何もしない
// (datadir.syncDir と同じ)。
func syncDir(path string) error {
	if runtime.GOOS == windowsGOOS {
		return nil
	}
	f, err := os.Open(path)
	if err != nil {
		return err
	}
	syncErr := f.Sync()
	closeErr := f.Close()
	return errors.Join(syncErr, closeErr)
}

// removeQuietly は作りかけのファイルを消す。★消せなくても失敗の本筋は変えない(ログのみ)。
func removeQuietly(ctx context.Context, path string) {
	if err := os.Remove(path); err != nil && !errors.Is(err, fs.ErrNotExist) {
		slog.WarnContext(ctx, "snapshot: could not remove incomplete file",
			slog.String("path", path), slog.String("err", err.Error()))
	}
}

// HasPreRestore は dbPath の置き場に「戻す前」の退避(pre-restore-*.db)が 1 つでも在るかを返す。
// ★DB の場所が空なのに退避が在るのは、戻す処理が途中で止まった跡である(レビュー中-1)。
// 呼び手はこのとき「新規」として空の DB を作ってはならない。
func HasPreRestore(dbPath string) bool {
	entries, err := os.ReadDir(Dir(dbPath))
	if err != nil {
		return false
	}
	for _, e := range entries {
		if strings.HasPrefix(e.Name(), preRestorePrefix) && strings.HasSuffix(e.Name(), fileExt) {
			return true
		}
	}
	return false
}
