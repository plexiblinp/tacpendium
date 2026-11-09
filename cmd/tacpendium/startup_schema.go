package main

import (
	"context"
	"errors"
	"fmt"
	"io/fs"
	"log/slog"
	"os"
	"runtime"
	"time"

	tacpendium "github.com/plexiblinp/tacpendium"
	"github.com/plexiblinp/tacpendium/internal/desktop"
	"github.com/plexiblinp/tacpendium/internal/infra/migration"
	"github.com/plexiblinp/tacpendium/internal/infra/snapshot"
)

// schemaDeps は prepareSchema が使う部品。★テストで差し替えるために束ねてある。
// 本番は defaultSchemaDeps() の値を使う。
type schemaDeps struct {
	inspect func(ctx context.Context, dbPath string) (migration.State, error)
	migrate func(ctx context.Context, dbPath string) error
	take    func(ctx context.Context, dbPath string, schemaVersion uint) (snapshot.Info, error)
	list    func(dbPath string) ([]snapshot.Info, error)
	restore func(ctx context.Context, dbPath string, snap snapshot.Info, currentVersion uint) (string, error)
	// setAside は DB を snapshots/ へ脇へ移す(版の記録が無い DB で空のデータから起動するとき＝M42-03 §3.3-8)。
	setAside func(ctx context.Context, dbPath string, version uint) (string, error)
	// confirm は Yes/No を問う。★canConfirm が false のときは呼ばない。
	confirm func(title, text string) bool
	// canConfirm は確認のダイアログを出せるか。★desktop.Confirm は Windows のみ実装で、
	// 他 OS では常に false を返しつつ stderr に「中止」と出す。⇒ 問えない環境では呼ばずに
	// 案内だけを出す(M42-02 §4.4)。
	canConfirm bool
}

func defaultSchemaDeps() schemaDeps {
	return schemaDeps{
		inspect: func(ctx context.Context, dbPath string) (migration.State, error) {
			return migration.Inspect(ctx, dbPath, tacpendium.MigrationsFS)
		},
		migrate: func(ctx context.Context, dbPath string) error {
			return migration.Run(ctx, dbPath, tacpendium.MigrationsFS)
		},
		take:       snapshot.Take,
		list:       snapshot.List,
		restore:    snapshot.Restore,
		setAside:   snapshot.SetAside,
		confirm:    desktop.Confirm,
		canConfirm: runtime.GOOS == "windows",
	}
}

// prepareSchema は DB を開く前に、スキーマ版を判定してから必要なことだけをする
// (M42-02 §4 / CHANGE-238 §2a・§2c)。
//
//	新規        → スナップショットを取らずにマイグレ
//	同じ        → 何もしない(★普段の起動でスナップショットを取らない)
//	未適用あり  → スナップショット → 取れたときだけマイグレ
//	DB が新しい → マイグレしない。互換のスナップショットへ戻すかを問う(問えなければ案内のみ)
//	dirty       → マイグレしない。直前のスナップショットへ戻すかを問う(同上)
//	版の記録なし → マイグレしない。戻せるバックアップへ戻すか → 脇へ移して空のデータで起動するか、を
//	              順に問う(問えなければ案内のみ。M42-03 §3.3-8)
//
// ★★スナップショットが取れないのにマイグレへ進む経路は無い(取れなければ return する)。
// ★★戻すのは 1 回の起動で 1 回まで —— restored を立てた後に再び「新しい / dirty / 版の記録なし」
// なら問わずに止まる。⇒ 戻す処理が繰り返される経路は無い。
// ★版の記録なしで［空のデータで起動］を選んだときは、判定をやり直さずに新規としてマイグレする
// (スナップショットは取らない。脇へ移した DB が snapshots/set-aside-* に残るため＝M42-03 §3.3-8)。
func prepareSchema(ctx context.Context, dbPath string, d schemaDeps) error {
	restored := false
	for {
		st, err := d.inspect(ctx, dbPath)
		if err != nil {
			return fmt.Errorf("inspect schema: %w", err)
		}
		slog.InfoContext(ctx, "schema state",
			slog.String("state", st.Kind.String()),
			slog.Uint64("db_version", uint64(st.DBVersion)),
			slog.Uint64("binary_max_version", uint64(st.SourceMax)),
			slog.Bool("after_restore", restored),
		)

		switch st.Kind {
		case migration.StateFresh:
			// ★★DB の場所が空なのに「戻す前」の退避が在る＝戻す処理が途中で止まった跡である
			// (レビュー中-1)。ここで空の DB を作って起動すると、利用者のデータは snapshots/ に
			// 在るのにアプリからは二度と見えなくなる。⇒ 作らずに止まる。
			if _, statErr := os.Stat(dbPath); errors.Is(statErr, fs.ErrNotExist) && snapshot.HasPreRestore(dbPath) {
				return startupGuidance{
					message: interruptedRestoreMessage(dbPath),
					err:     fmt.Errorf("db %q is missing but a pre-restore copy exists in %q", dbPath, snapshot.Dir(dbPath)),
				}
			}
			return d.migrate(ctx, dbPath)
		case migration.StateUpToDate:
			return nil
		case migration.StatePending:
			info, takeErr := d.take(ctx, dbPath, st.DBVersion)
			if takeErr != nil {
				slog.ErrorContext(ctx, "snapshot before migration failed; migration was not applied",
					slog.String("cause", snapshot.CauseOf(takeErr).String()),
					slog.String("err", takeErr.Error()))
				return startupGuidance{message: snapshotFailedMessage(dbPath, takeErr), err: takeErr}
			}
			if runErr := d.migrate(ctx, dbPath); runErr != nil {
				return rollBackFailedMigration(ctx, dbPath, d, info, runErr)
			}
			return nil
		case migration.StateNewer, migration.StateDirty:
			if restored {
				return startupGuidance{
					message: stillIncompatibleMessage(dbPath),
					err:     fmt.Errorf("schema is %s (db version %d) even after restoring a snapshot", st.Kind, st.DBVersion),
				}
			}
			snap, found := pickRestoreCandidate(ctx, dbPath, st, d.list)
			stateErr := fmt.Errorf("schema is %s (db version %d, binary max %d)", st.Kind, st.DBVersion, st.SourceMax)
			if !found {
				return startupGuidance{message: incompatibleMessage(st, nil, false, false), err: stateErr}
			}
			if !d.canConfirm {
				return startupGuidance{message: incompatibleMessage(st, &snap, true, false), err: stateErr}
			}
			if !d.confirm(notifyTitleRestoreQuestion, restoreQuestion(st, snap)) {
				slog.InfoContext(ctx, "restore declined by user", slog.String("snapshot", snap.Path))
				return startupGuidance{message: incompatibleMessage(st, &snap, false, true), err: stateErr}
			}
			if _, restoreErr := d.restore(ctx, dbPath, snap, st.DBVersion); restoreErr != nil {
				slog.ErrorContext(ctx, "restore from snapshot failed",
					slog.String("cause", snapshot.CauseOf(restoreErr).String()),
					slog.String("err", restoreErr.Error()))
				return startupGuidance{message: restoreFailedMessage(dbPath, snap, restoreErr), err: restoreErr}
			}
			restored = true
			// ★判定をやり直す。戻したスナップショットの版が最大版より小さければ、
			// 次の周回で「未適用あり」としてスナップショット → マイグレへ進む(§4.6)。
		case migration.StateUnversioned:
			if restored {
				return startupGuidance{
					message: stillIncompatibleMessage(dbPath),
					err:     fmt.Errorf("schema is %s even after restoring a snapshot", st.Kind),
				}
			}
			next, err := handleUnversioned(ctx, dbPath, st, d)
			if err != nil || !next {
				return err
			}
			restored = true
		default:
			return fmt.Errorf("unknown schema state %v", st.Kind)
		}
	}
}

// rollBackFailedMigration は、スナップショットを取った後にマイグレが失敗したときの後始末をする。
//
// ★★その場で直前のスナップショットへ戻す(M42-02 手動確認のフィードバック・開発者裁定) ————
// 旧実装は dirty のまま止め、次の起動で「戻すか」を問うていた。ところがマイグレが利用者の
// データに対して毎回必ず失敗する場合、「戻す → やり直す → 同じところで失敗」が起動のたびに
// 繰り返され、しかも DB は dirty のまま残るため前の版の Tacpendium でも開けなかった。
// ⇒ スナップショットは数秒前に取ったもので、その間に利用者の操作は挟まっていない。
// 問わずに戻しても失うものは無い。戻した DB は更新前の版のままなので、前の版で開ける。
// ★「途中で止まっています。戻しますか？」の問いは、アプリが自分で戻せなかった場合
// (更新の途中の電源断・強制終了、または本関数の戻しが失敗した場合)だけに残る。
//
// ★dirty の印が立つのは個々のマイグレを始めた後である。それより前に失敗したとき
// (開けない・ロックの競合等)は DB が変わっていないので、戻さない(レビュー中-4)。
func rollBackFailedMigration(ctx context.Context, dbPath string, d schemaDeps, info snapshot.Info, runErr error) error {
	after, inspErr := d.inspect(ctx, dbPath)
	if inspErr == nil && after.Kind != migration.StateDirty {
		return startupGuidance{message: migrateFailedMessage(info, failBeforeChange, d.canConfirm), err: runErr}
	}
	if _, rbErr := d.restore(ctx, dbPath, info, after.DBVersion); rbErr != nil {
		slog.ErrorContext(ctx, "could not roll back to the snapshot taken before the failed migration",
			slog.String("snapshot", info.Path), slog.String("err", rbErr.Error()))
		if errors.Is(rbErr, snapshot.ErrRollbackFailed) {
			return startupGuidance{message: interruptedRestoreMessage(dbPath), err: errors.Join(runErr, rbErr)}
		}
		return startupGuidance{message: migrateFailedMessage(info, failLeftDirty, d.canConfirm), err: errors.Join(runErr, rbErr)}
	}
	slog.InfoContext(ctx, "rolled back to the snapshot taken before the failed migration",
		slog.String("snapshot", info.Path))
	return startupGuidance{message: migrateFailedMessage(info, failRolledBack, d.canConfirm), err: runErr}
}

// handleUnversioned は版の記録が無い DB(StateUnversioned)を扱う(M42-03 §3.3-8・開発者の決定 2026-09-26)。
//
// ★★この DB へはマイグレを当てない —— 000001 の CREATE TABLE が既存の表と衝突して必ず失敗し、
// M42-02 の「その場で戻す」と合わさって、起動のたびに「スナップショット → 失敗 → 戻す」を繰り返し、
// pre-restore-* が 1 つずつ増えていた(D-986。着手前に HEAD で 3 回起動して 1 → 2 → 3 を確かめた)。
//
// ★★開発者の要望＝「データは消えてもいいので、とりあえず新しい版を起動できる。後から直せる余地は残す」。
//
//  1. 戻せるバックアップ(自動・版 1 以上)があれば、それに戻して起動するかを問う。
//     ［はい］→ 戻す(今の DB は pre-restore-* へ)→ next=true を返し、呼び手が判定をやり直す。
//  2. 無い、または［いいえ］なら、今のデータを脇へ移して空のデータで起動するかを問う。
//     ［はい］→ 3 つ組を snapshots/set-aside-v0-* へ rename(1 バイトも書き換えない・自動では消さない)
//     → その場で新規としてマイグレする。［いいえ］→ 何も変えずに止まる。
//  3. 問えない環境では何も書かずに止まる(M42-02 と同じ方針)。
//
// ★脇へ移した後に判定をやり直さない —— 以前のリストアの pre-restore-* が在ると、既存の
// 「DB が無く pre-restore-* が在れば止まる」ガードに当たってしまうため。★途中で強制終了しても、
// 次の起動は「DB が無い・set-aside は pre-restore に数えない」＝利用者が選んだ空のデータでの起動になる。
func handleUnversioned(ctx context.Context, dbPath string, st migration.State, d schemaDeps) (next bool, err error) {
	snap, found := pickRestoreCandidate(ctx, dbPath, st, d.list)
	stateErr := fmt.Errorf("schema is %s (no version record, binary max %d)", st.Kind, st.SourceMax)
	if !d.canConfirm {
		var cand *snapshot.Info
		if found {
			cand = &snap
		}
		return false, startupGuidance{message: unversionedMessage(cand, true, false), err: stateErr}
	}
	if found && d.confirm(notifyTitleRestoreQuestion, unversionedRestoreQuestion(snap)) {
		if _, restoreErr := d.restore(ctx, dbPath, snap, 0); restoreErr != nil {
			slog.ErrorContext(ctx, "restore from snapshot failed",
				slog.String("cause", snapshot.CauseOf(restoreErr).String()),
				slog.String("err", restoreErr.Error()))
			return false, startupGuidance{message: restoreFailedMessage(dbPath, snap, restoreErr), err: restoreErr}
		}
		return true, nil
	}
	if !d.confirm(notifyTitleSetAsideQuestion, setAsideQuestion()) {
		slog.InfoContext(ctx, "starting with empty data declined by user")
		return false, startupGuidance{message: unversionedMessage(nil, false, true), err: stateErr}
	}
	kept, setErr := d.setAside(ctx, dbPath, 0)
	if setErr != nil {
		slog.ErrorContext(ctx, "could not set the unversioned db aside",
			slog.String("cause", snapshot.CauseOf(setErr).String()),
			slog.String("err", setErr.Error()))
		return false, startupGuidance{message: setAsideFailedMessage(dbPath, setErr), err: setErr}
	}
	slog.InfoContext(ctx, "unversioned db set aside; starting with empty data", slog.String("kept_as", kept))
	if migErr := d.migrate(ctx, dbPath); migErr != nil {
		// ★生のエラーで止めない(レビュー中-5)。脇へ移したデータは残っている。
		slog.ErrorContext(ctx, "migration of the empty db failed after setting the unversioned db aside",
			slog.String("err", migErr.Error()))
		return false, startupGuidance{message: freshAfterSetAsideFailedMessage(dbPath), err: migErr}
	}
	return false, nil
}

// migrateFailure は、マイグレが失敗した後に DB がどうなっているか。
type migrateFailure int

const (
	// failBeforeChange は dirty の印が立つ前に失敗した(DB は更新前のまま)。
	failBeforeChange migrateFailure = iota
	// failRolledBack はその場で直前のスナップショットへ戻した。
	failRolledBack
	// failLeftDirty は戻すことにも失敗し、dirty のまま残った(次の起動で問う)。
	failLeftDirty
)

// pickRestoreCandidate は戻す先の候補を選ぶ。
// DB が新しい・版の記録なし＝版が実行ファイルの最大版以下のうち最新 ／ dirty＝さらに dirty の版より前のもの。
// ★版 0 のスナップショット(版の記録が無い DB から取ったもの)は候補にしない —— 戻すと
// 次の判定が StateUnversioned になり、戻した意味が無い(M42-03 §3.3-8)。
// ★一覧を読めないときは「候補なし」として扱う(ログには残す)。
func pickRestoreCandidate(ctx context.Context, dbPath string, st migration.State, list func(string) ([]snapshot.Info, error)) (snapshot.Info, bool) {
	all, err := list(dbPath)
	if err != nil {
		slog.WarnContext(ctx, "could not list snapshots", slog.String("err", err.Error()))
		return snapshot.Info{}, false
	}
	limit := st.SourceMax
	if st.Kind == migration.StateDirty {
		if st.DBVersion == 0 {
			return snapshot.Info{}, false
		}
		limit = min(limit, st.DBVersion-1)
	}
	versioned := make([]snapshot.Info, 0, len(all))
	for _, s := range all {
		if s.SchemaVersion > 0 {
			versioned = append(versioned, s)
		}
	}
	return snapshot.LatestAtMost(versioned, limit)
}

// ─── 利用者へ出す文面 ──────────────────────────────────────────────────────
//
// ★★開発者の制約(M42-overview §4.1＝D-966 / D-967) ——
// (1) 利用者にファイル操作をさせない ／ (2) 原因ごとに利用者が自分でできる手順を出す。
// ⇒ 各文面は「何が起きたか ／ データは無事か ／ 自分でできること」を持つ。
// ★「ファイルをコピーして…」「置き場を移して…」の類は書かない。
// ★「管理者として実行」は案内しない —— UAC で別の管理者アカウントの資格情報を入れて
// 昇格すると %APPDATA% がその管理者のものに変わり、データが見えなくなったと誤解させるため
// (指示書 §4.3)。
// ★起動時は UI の言語を読めない(言語はフロントの i18next だけが持ち、config.toml に無い。
// M51-01 から言語はブラウザごとに保存される〔web/CLAUDE.md §1 の #14〕が、サーバは知らない)。
// ⇒ 日本語と英語を併記する(§3.3-3)。★トレイ ・通知の表題も同じ扱いにした(M51-01・notify.go)。

// notifyTitleRestoreQuestion は「戻すか」を問うダイアログの表題。
const notifyTitleRestoreQuestion = "Tacpendium: 更新前のバックアップに戻しますか？ / Restore a backup?"

// notifyTitleSetAsideQuestion は「空のデータで起動するか」を問うダイアログの表題(M42-03 §3.3-8)。
const notifyTitleSetAsideQuestion = "Tacpendium: 空のデータで起動しますか？ / Start with empty data?"

const (
	bytesPerMB = 1 << 20
	// minFreeSpaceHintMB は空き容量の目安の下限(DB が小さくても 1 MB 未満を案内しない)。
	minFreeSpaceHintMB = 1
	displayTimeLayout  = "2006-01-02 15:04"
)

func bilingual(ja, en string) string {
	return ja + "\n\n" + en
}

// displayTime はスナップショットの日時を利用者の時刻で表す。
func displayTime(t time.Time) string {
	return t.Local().Format(displayTimeLayout)
}

// sizeHintMB は path のサイズを空き容量の目安(MB)で返す。読めなければ 0。
func sizeHintMB(path string) int64 {
	fi, err := os.Stat(path)
	if err != nil {
		return 0
	}
	return bytesToHintMB(fi.Size())
}

// bytesToHintMB はバイト数を MB へ切り上げる(下限 minFreeSpaceHintMB)。★目安の計算はここ 1 か所。
func bytesToHintMB(n int64) int64 {
	mb := (n + bytesPerMB - 1) / bytesPerMB
	return max(mb, minFreeSpaceHintMB)
}

// causeAction は原因ごとの「自分でできること」を返す(ja, en)。
// needMB は空き容量の目安、dir は空きを作るドライブの目印にする場所。
func causeAction(err error, dir string, needMB int64) (string, string) {
	switch snapshot.CauseOf(err) {
	case snapshot.CauseDiskFull:
		needJa, needEn := "空きを増やして", "Free up space"
		if needMB > 0 {
			needJa = fmt.Sprintf("空きを %d MB 以上にして", needMB)
			needEn = fmt.Sprintf("Free up at least %d MB", needMB)
		}
		return fmt.Sprintf("ディスクの空きが足りません。次の場所があるドライブの%sから、もう一度起動してください。\n場所: %s", needJa, dir),
			fmt.Sprintf("There is not enough free disk space. %s on the drive that contains the folder below, then start Tacpendium again.\nFolder: %s", needEn, dir)
	case snapshot.CausePermission:
		return "データの置き場に書き込めません。セキュリティソフト（Windows の「コントロールされたフォルダー アクセス」など）が Tacpendium を止めていないか確かめ、許可してから、もう一度起動してください。PC を再起動すると直ることもあります。",
			"Tacpendium cannot write to its data folder. Check whether security software (such as Windows \"Controlled folder access\") is blocking Tacpendium, allow it, then start Tacpendium again. Restarting the PC may also help."
	case snapshot.CauseInUse:
		return "データのファイルを他のプログラムが使っています。ウイルス対策ソフトの検査や、同期ソフト（OneDrive など）の処理が終わるのを待ってから、もう一度起動してください。",
			"Another program is using the data file. Wait until virus scans or sync software (such as OneDrive) have finished, then start Tacpendium again."
	default:
		return "原因を特定できませんでした（下の「詳細」）。しばらく待ってから、もう一度起動してください。",
			"The cause could not be identified (see \"Details\" below). Wait a while, then start Tacpendium again."
	}
}

// snapshotFailedMessage は「更新前のスナップショットが取れなかった」ときの文面(§4.3)。
func snapshotFailedMessage(dbPath string, err error) string {
	actJa, actEn := causeAction(err, snapshot.Dir(dbPath), sizeHintMB(dbPath))
	return bilingual(
		"データを新しい版の形式へ更新する前に、更新前のバックアップを保存できなかったため、起動を中止しました。\nデータは変更していません。前の版の Tacpendium なら、今のデータをそのまま使えます。\n\n"+actJa,
		"Tacpendium stopped before updating your data to the new version, because it could not save a backup first.\nYour data has not been changed. The previous version of Tacpendium can still use it as is.\n\n"+actEn,
	)
}

// migrateFailedMessage はスナップショットを取った後にマイグレが失敗したときの文面。
func migrateFailedMessage(info snapshot.Info, outcome migrateFailure, canConfirm bool) string {
	when := displayTime(info.TakenAt)
	const headJa = "データを新しい版の形式へ更新している途中で失敗したため、起動を中止しました。"
	const headEn = "Updating your data to the new version failed, so Tacpendium stopped."
	switch {
	case outcome == failBeforeChange:
		return bilingual(
			headJa+"\n\nデータは更新前のままです。もう一度起動すると、更新をやり直します。何度も失敗する場合は、前の版の Tacpendium に戻せば、今のデータをそのまま使えます。",
			headEn+"\n\nYour data is still as it was before the update. Start Tacpendium again and it will retry the update. If it keeps failing, the previous version of Tacpendium can still use your data as is.",
		)
	case outcome == failRolledBack:
		return bilingual(
			fmt.Sprintf("%s\nデータは更新前の状態（%s に保存したバックアップ）に戻しました。\n\nこの版を起動し直しても、同じところで失敗する可能性が高いです。前の版の Tacpendium なら、今のデータをそのまま使えます。", headJa, when),
			fmt.Sprintf("%s\nYour data has been put back to its state before the update (the backup saved on %s).\n\nStarting this version again is likely to fail at the same point. The previous version of Tacpendium can still use your data as is.", headEn, when),
		)
	case canConfirm:
		return bilingual(
			fmt.Sprintf("%s\n更新前のバックアップ（%s）は保存してあります。\n\nもう一度起動すると、そのバックアップに戻して起動するかを尋ねます。", headJa, when),
			fmt.Sprintf("%s\nA backup from before the update (%s) has been saved.\n\nStart Tacpendium again and it will ask whether to restore that backup.", headEn, when),
		)
	default:
		return bilingual(
			fmt.Sprintf("%s\n更新前のバックアップ（%s）は保存してあります。\n\nこの環境では確認の画面を出せないため、アプリがバックアップへ自動で戻すことはできません。", headJa, when),
			fmt.Sprintf("%s\nA backup from before the update (%s) has been saved.\n\nThis environment cannot show a confirmation dialog, so Tacpendium cannot restore the backup automatically.", headEn, when),
		)
	}
}

// restoreQuestion は「戻すか」を問う文面(§4.4 / §4.5)。
func restoreQuestion(st migration.State, snap snapshot.Info) string {
	when := displayTime(snap.TakenAt)
	if st.Kind == migration.StateDirty {
		return bilingual(
			fmt.Sprintf("前回、データを新しい版の形式へ更新している途中で止まっています。このままでは開けません。\n\n%s に保存した更新前のバックアップに戻して起動しますか？\n・戻すと、%s より後の変更は失われます（更新を始める直前の状態に戻ります）。\n・今のデータは消さずに、データの置き場の「%s」フォルダに残します。\n\n［いいえ］を選ぶと、何も変えずに終了します。", when, when, snapshot.DirName),
			fmt.Sprintf("Last time, updating your data to the new version stopped partway. Tacpendium cannot open it as it is.\n\nRestore the backup saved on %s and start?\n- Restoring discards changes made after %s (it returns to the state just before the update began).\n- Your current data is not deleted; it is kept in the \"%s\" folder next to your data.\n\nChoose [No] to quit without changing anything.", when, when, snapshot.DirName),
		)
	}
	// ★DB が新しい＝以前に新しい版へ上げた後、古い版へ戻した状況である(手動確認のフィードバックで
	// 言い回しを改めた)。★まず「新しい版を使えばそのまま使える」を示し、その後に「この版で使う」を示す。
	return bilingual(
		fmt.Sprintf("このデータは、より新しい版の Tacpendium で更新されています。いまお使いの版では開けません。\n\n・そのまま使うには：［いいえ］を選び、新しい版の Tacpendium を起動してください（データはそのまま使えます）。\n・この版で使うには：［はい］を選ぶと、新しい版へ更新する直前（%s）のデータに戻して起動します。それより後に追加・変更した内容は、この版には出てきません。今のデータは消さずに「%s」フォルダに残します。\n\nこの版で起動しますか？", when, snapshot.DirName),
		fmt.Sprintf("This data has been updated by a newer version of Tacpendium. The version you are using cannot open it.\n\n- To keep using it as is: choose [No] and start the newer version of Tacpendium (your data can be used as is).\n- To use this version: choose [Yes] to go back to your data from just before it was updated to the newer version (%s) and start. Anything you added or changed after that will not appear in this version. Your current data is not deleted; it is kept in the \"%s\" folder.\n\nStart with this version?", when, snapshot.DirName),
	)
}

// incompatibleMessage は DB が新しい / dirty で起動しないときの文面。
// snap は候補(無ければ nil)、noDialog は問えない環境、declined は［いいえ］が選ばれた。
func incompatibleMessage(st migration.State, snap *snapshot.Info, noDialog, declined bool) string {
	var ja, en string
	if st.Kind == migration.StateDirty {
		ja = "前回、データを新しい版の形式へ更新している途中で止まっているため、起動を中止しました。データはこれ以上変更していません。"
		en = "Last time, updating your data to the new version stopped partway, so Tacpendium stopped. Your data has not been changed any further."
		switch {
		case declined:
			ja += "\n\nもう一度起動すると、更新前のバックアップに戻すかを改めて尋ねます。"
			en += "\n\nStart Tacpendium again and it will ask once more whether to restore the backup from before the update."
		case snap == nil:
			ja += "\n\n更新前のバックアップが見つからないため、アプリでは自動で直せません。データのファイルは消さずにそのまま残しています。"
			en += "\n\nNo backup from before the update was found, so Tacpendium cannot fix this automatically. Your data file has been left as it is."
		}
	} else {
		ja = "このデータは、新しい版の Tacpendium で使われています。この版では開けないため、起動を中止しました。データは変更していません。\n\n新しい版の Tacpendium を使ってください。"
		en = "This data has been used by a newer version of Tacpendium. This version cannot open it, so it stopped. Your data has not been changed.\n\nPlease use the newer version of Tacpendium."
	}
	if noDialog && snap != nil {
		when := displayTime(snap.TakenAt)
		ja += fmt.Sprintf("\n\n（%s に保存した更新前のバックアップがありますが、この環境では確認の画面を出せないため、アプリが自動で戻すことはできません。）", when)
		en += fmt.Sprintf("\n\n(A backup saved on %s exists, but this environment cannot show a confirmation dialog, so Tacpendium cannot restore it automatically.)", when)
	}
	return bilingual(ja, en)
}

// restoreFailedMessage はバックアップへ戻せなかったときの文面(§4.6)。
// ★退避した元の DB を元の場所へ戻すことにも失敗したとき(snapshot.ErrRollbackFailed)は、
// 「データは元のまま」と言わない(レビュー中-1)。
func restoreFailedMessage(dbPath string, snap snapshot.Info, err error) string {
	if errors.Is(err, snapshot.ErrRollbackFailed) {
		return interruptedRestoreMessage(dbPath)
	}
	actJa, actEn := causeAction(err, snapshot.Dir(dbPath), bytesToHintMB(snap.Size))
	return bilingual(
		"更新前のバックアップに戻せなかったため、起動を中止しました。\nデータは戻す前の状態のまま残しています。\n\n"+actJa,
		"Tacpendium could not restore the backup, so it stopped.\nYour data has been left as it was before the restore.\n\n"+actEn,
	)
}

// interruptedRestoreMessage は、戻す処理が途中で止まり、元の DB が snapshots/ の
// 「戻す前」の退避としてだけ残っているときの文面。★空の DB で始めないことを伝える。
func interruptedRestoreMessage(dbPath string) string {
	dir := snapshot.Dir(dbPath)
	return bilingual(
		fmt.Sprintf("更新前のバックアップに戻す処理が途中で止まったため、起動を中止しました。\nデータは消えていません。戻す前のデータは「%s」フォルダに残しています。空のデータで始めてしまわないよう、このまま起動はしません。", dir),
		fmt.Sprintf("Restoring a backup stopped partway, so Tacpendium stopped.\nYour data has not been lost. The data from before the restore is kept in \"%s\". Tacpendium will not start with empty data.", dir),
	)
}

// stillIncompatibleMessage は戻した後もなお開けないときの文面(1 回の起動で戻すのは 1 回まで)。
func stillIncompatibleMessage(dbPath string) string {
	return bilingual(
		fmt.Sprintf("更新前のバックアップに戻しましたが、この版ではまだ開けないため、起動を中止しました。\n戻す前のデータは消さずに「%s」フォルダに残しています。", snapshot.Dir(dbPath)),
		fmt.Sprintf("Tacpendium restored a backup, but this version still cannot open it, so it stopped.\nThe data from before the restore has not been deleted; it is kept in \"%s\".", snapshot.Dir(dbPath)),
	)
}

// ─── 版の記録が無い DB(M42-03 §3.3-8) ─────────────────────────────────────

const (
	unversionedHeadJa = "このデータには、Tacpendium の版の記録がありません。このまま新しい版の形式へ更新すると失敗するため、このままでは開けません。"
	unversionedHeadEn = "This data has no Tacpendium version record. Updating it to the new version would fail, so Tacpendium cannot open it as it is."
)

// unversionedRestoreQuestion は版の記録が無い DB で「戻せるバックアップへ戻すか」を問う文面。
func unversionedRestoreQuestion(snap snapshot.Info) string {
	when := displayTime(snap.TakenAt)
	return bilingual(
		fmt.Sprintf("%s\n\n%s に保存したバックアップに戻して起動しますか？\n・戻すと、%s より後の変更は失われます。\n・今のデータは消さずに「%s」フォルダに残します。\n\n［いいえ］を選ぶと、次に「空のデータで起動するか」を尋ねます。", unversionedHeadJa, when, when, snapshot.DirName),
		fmt.Sprintf("%s\n\nRestore the backup saved on %s and start?\n- Restoring discards changes made after %s.\n- Your current data is not deleted; it is kept in the \"%s\" folder.\n\nChoose [No] to be asked next whether to start with empty data.", unversionedHeadEn, when, when, snapshot.DirName),
	)
}

// setAsideQuestion は「今のデータを脇へ移して空のデータで起動するか」を問う文面。
func setAsideQuestion() string {
	return bilingual(
		fmt.Sprintf("%s\n\n今のデータを脇へ移して、空のデータで起動しますか？\n・今のデータは消さずに、データの置き場の「%s」フォルダに残します。\n・起動後は、登録したコンボなどが空の状態から始まります。\n\n［いいえ］を選ぶと、何も変えずに終了します。", unversionedHeadJa, snapshot.DirName),
		fmt.Sprintf("%s\n\nMove your current data aside and start with empty data?\n- Your current data is not deleted; it is kept in the \"%s\" folder next to your data.\n- After starting, your combos and other entries start out empty.\n\nChoose [No] to quit without changing anything.", unversionedHeadEn, snapshot.DirName),
	)
}

// unversionedMessage は版の記録が無い DB で起動しないときの文面。
// snap は戻せるバックアップ(無ければ nil)、noDialog は問えない環境、declined は［いいえ］が選ばれた。
func unversionedMessage(snap *snapshot.Info, noDialog, declined bool) string {
	ja := "このデータには、Tacpendium の版の記録がありません。このまま新しい版の形式へ更新すると失敗するため、起動を中止しました。データは変更していません。"
	en := "This data has no Tacpendium version record. Updating it to the new version would fail, so Tacpendium stopped. Your data has not been changed."
	switch {
	case declined:
		ja += "\n\nもう一度起動すると、改めて尋ねます。"
		en += "\n\nStart Tacpendium again and it will ask again."
	case noDialog && snap != nil:
		when := displayTime(snap.TakenAt)
		ja += fmt.Sprintf("\n\n（%s に保存したバックアップがありますが、この環境では確認の画面を出せないため、アプリがバックアップへ戻したり、空のデータで起動したりすることはできません。）", when)
		en += fmt.Sprintf("\n\n(A backup saved on %s exists, but this environment cannot show a confirmation dialog, so Tacpendium cannot restore it or start with empty data.)", when)
	case noDialog:
		ja += "\n\n（この環境では確認の画面を出せないため、アプリが空のデータで起動することはできません。）"
		en += "\n\n(This environment cannot show a confirmation dialog, so Tacpendium cannot start with empty data.)"
	}
	return bilingual(ja, en)
}

// setAsideFailedMessage は今のデータを脇へ移せなかったときの文面。
// ★移したファイルを元へ戻すことにも失敗したとき(snapshot.ErrRollbackFailed)は「データは元のまま」と言わない。
func setAsideFailedMessage(dbPath string, err error) string {
	dir := snapshot.Dir(dbPath)
	if errors.Is(err, snapshot.ErrRollbackFailed) {
		return bilingual(
			fmt.Sprintf("今のデータを脇へ移す途中で止まったため、起動を中止しました。\nデータは消えていません。「%s」フォルダに残しています。", dir),
			fmt.Sprintf("Moving your current data aside stopped partway, so Tacpendium stopped.\nYour data has not been lost. It is kept in \"%s\".", dir),
		)
	}
	actJa, actEn := causeAction(err, dir, sizeHintMB(dbPath))
	return bilingual(
		"今のデータを脇へ移せなかったため、起動を中止しました。\nデータは移す前の状態のまま残しています。\n\n"+actJa,
		"Tacpendium could not move your current data aside, so it stopped.\nYour data has been left as it was.\n\n"+actEn,
	)
}

// freshAfterSetAsideFailedMessage は、脇へ移した後に空のデータの準備(マイグレ)に失敗したときの文面。
func freshAfterSetAsideFailedMessage(dbPath string) string {
	dir := snapshot.Dir(dbPath)
	return bilingual(
		fmt.Sprintf("空のデータを準備している途中で失敗したため、起動を中止しました。\n元のデータは消えていません。「%s」フォルダに残しています。\n\nしばらく待ってから、もう一度起動してください。", dir),
		fmt.Sprintf("Preparing empty data failed, so Tacpendium stopped.\nYour original data has not been lost. It is kept in \"%s\".\n\nWait a while, then start Tacpendium again.", dir),
	)
}
