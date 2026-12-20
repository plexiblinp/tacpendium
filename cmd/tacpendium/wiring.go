package main

import (
	"context"
	"database/sql"
	"errors"
	"fmt"

	charhandler "github.com/plexiblinp/tacpendium/internal/api/character"
	combohandler "github.com/plexiblinp/tacpendium/internal/api/combo"
	comboiohandler "github.com/plexiblinp/tacpendium/internal/api/comboio"
	inputresolvehandler "github.com/plexiblinp/tacpendium/internal/api/inputresolve"
	intakehandler "github.com/plexiblinp/tacpendium/internal/api/intake"
	movehandler "github.com/plexiblinp/tacpendium/internal/api/move"
	playercomparehandler "github.com/plexiblinp/tacpendium/internal/api/playercompare"
	presethandler "github.com/plexiblinp/tacpendium/internal/api/preset"
	punishhandler "github.com/plexiblinp/tacpendium/internal/api/punish"
	setplayhandler "github.com/plexiblinp/tacpendium/internal/api/setplay"
	setuphandler "github.com/plexiblinp/tacpendium/internal/api/setup"
	taghandler "github.com/plexiblinp/tacpendium/internal/api/tag"
	userhandler "github.com/plexiblinp/tacpendium/internal/api/user"
	"github.com/plexiblinp/tacpendium/internal/config"
	"github.com/plexiblinp/tacpendium/internal/infra/netutil"
	charrepo "github.com/plexiblinp/tacpendium/internal/repository/character"
	comborepo "github.com/plexiblinp/tacpendium/internal/repository/combo"
	moverepo "github.com/plexiblinp/tacpendium/internal/repository/move"
	movecommandrepo "github.com/plexiblinp/tacpendium/internal/repository/movecommand"
	playercomparerepo "github.com/plexiblinp/tacpendium/internal/repository/playercompare"
	presetrepo "github.com/plexiblinp/tacpendium/internal/repository/preset"
	punishrepo "github.com/plexiblinp/tacpendium/internal/repository/punish"
	setplayrepo "github.com/plexiblinp/tacpendium/internal/repository/setplay"
	setuprepo "github.com/plexiblinp/tacpendium/internal/repository/setup"
	tagrepo "github.com/plexiblinp/tacpendium/internal/repository/tag"
	userrepo "github.com/plexiblinp/tacpendium/internal/repository/user"
	backupsvc "github.com/plexiblinp/tacpendium/internal/service/backup"
	charsvc "github.com/plexiblinp/tacpendium/internal/service/character"
	combosvc "github.com/plexiblinp/tacpendium/internal/service/combo"
	comboiosvc "github.com/plexiblinp/tacpendium/internal/service/comboio"
	configsvc "github.com/plexiblinp/tacpendium/internal/service/config"
	inputresolvesvc "github.com/plexiblinp/tacpendium/internal/service/inputresolve"
	intakesvc "github.com/plexiblinp/tacpendium/internal/service/intake"
	movesvc "github.com/plexiblinp/tacpendium/internal/service/move"
	"github.com/plexiblinp/tacpendium/internal/service/notation"
	playercomparesvc "github.com/plexiblinp/tacpendium/internal/service/playercompare"
	presetsvc "github.com/plexiblinp/tacpendium/internal/service/preset"
	punishfindersvc "github.com/plexiblinp/tacpendium/internal/service/punishfinder"
	punishlistsvc "github.com/plexiblinp/tacpendium/internal/service/punishlist"
	setplaysvc "github.com/plexiblinp/tacpendium/internal/service/setplay"
	setupsvc "github.com/plexiblinp/tacpendium/internal/service/setup"
	tagsvc "github.com/plexiblinp/tacpendium/internal/service/tag"
	usersvc "github.com/plexiblinp/tacpendium/internal/service/user"
	usersessionsvc "github.com/plexiblinp/tacpendium/internal/service/usersession"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// appServices は runOnce が組み立てる依存(リポジトリ ・サービス ・ハンドラ)の束である(M45-01)。
//
// ★ハンドラ群は routes.go がルートへ登録する。validDeps / setupValidDeps / defaultPresetID は
// 本番の配線を起動のスモークテスト(wiring_test.go)が観測するために持つ。
type appServices struct {
	comboRepo comborepo.Repository

	// 観測用(本番の配線で何が渡ったか)。
	validDeps       validation.Dependencies
	setupValidDeps  setupsvc.ValidationDeps
	defaultPresetID func() int64

	configService      configsvc.Service
	userSessionService *usersessionsvc.Service
	// backupService は /api/backups の経路と利用者の削除のスナップショットが共有する(M61-01)。
	backupService backupsvc.Service

	comboHandler        *combohandler.Handler
	presetHandler       *presethandler.Handler
	moveHandler         *movehandler.Handler
	tagHandler          *taghandler.Handler
	userHandler         *userhandler.Handler
	charHandler         *charhandler.Handler
	inputResolveHandler *inputresolvehandler.Handler
	intakeHandler       *intakehandler.Handler
	punishHandler       *punishhandler.Handler
	comboIOHandler      *comboiohandler.Handler
	setupHandler        *setuphandler.Handler
	setplayHandler      *setplayhandler.Handler
	// playerCompareHandler は他プレイヤー比較の記録の API(M67-01)。
	playerCompareHandler *playercomparehandler.Handler
}

// wireServices は DB を開いた後の DI 配線を組み立てる(M45-01 §3.3-2 で runOnce から切り出した)。
//
// ★★切り出した理由は、本番の配線をテストから通すためだけである(指示書 §1.1 の共通の根＝
// 本番の DI を通すテストが無く、配線の 1 行が抜けても・型が変わっても、どのテストも赤に
// ならなかった)。★中身は runOnce に在ったものの移設であり、振る舞いは変えていない。
// 唯一の差は configService の生成位置が前へ動いたことである(既定プリセット ID の読み口を
// 持たせるため。NewService は副作用を持たない)。
//
// ★cfg は config.Load の結果を渡す。本関数を抜けた後に cfg を書いてよいのは、HTTP の
// 待ち受けを始める前の単一 goroutine の間だけである(listen.go の L-04 ポート書き換え)。
// 配信が始まった後の読み書きは configService を通すこと(followup preset-config-unsynchronized-read)。
//
// ★backupService は手動バックアップ ・アプリ内リストアのサービス(M61-01 で生成を runOnce へ前倒しし、
// 引数で受けるようにした)。利用者の削除が消す直前のスナップショットに使い、/api/backups の経路も
// 同じ値を使う(同時に 2 つ取らない mutex を共有するため、2 つ作らない)。
func wireServices(ctx context.Context, sqlDB *sql.DB, cfg *config.Config, configPath string, backupService backupsvc.Service) (*appServices, error) {
	// M1-03: コンボ CRUD のレイヤーを DI 配線する。
	repo := comborepo.New(sqlDB)
	validDeps := validation.Dependencies{
		CharacterRepo: &combosvc.CharacterAdapter{DB: sqlDB},
		MoveRepo:      &combosvc.MoveAdapter{DB: sqlDB},
		ComboRepo:     &combosvc.ComboDuplicateAdapter{Repo: repo},
	}
	// M1-04: notation サービスと preset リポジトリを DI 配線。
	presetRepo := presetrepo.New(sqlDB)
	sRepo := setuprepo.New(sqlDB)
	notationSvc := notation.New(sqlDB, presetRepo, repo, sRepo)
	// M20-05 §4.3-2/-3: config の [defaults] preset_id が実在しないプリセットを
	// 指している状態を起動時に検出し、組み込みの既定へ倒してログへ残す(D-358)。起動は止めない。
	//
	// ★§4.2 の追随と不可分である——読み出しキーを config へ追随させたため、実在しない ID を
	// 指したままだとレシピ行が黙って消える(キー不在は空文字を返しエラーにならない)。
	// ★config.toml へは書き戻さない(推測: env 上書き値の焼き付き followup
	// `config-toml-write-back-env-asymmetry` に触れないため。倒すのはメモリ上の値だけ)。
	// ★configService の生成より前に置く(生成順を元の main.go から変えないため)。
	// ★cfg を直接書くのはここだけではない——listen.go の L-04 も、本関数の後で
	// cfg.Server.Port を書く。どちらも HTTP の待ち受けを始める前の単一 goroutine である
	// (上の godoc)。
	if err := ensureDefaultPresetExists(ctx, presetRepo, cfg); err != nil {
		return nil, fmt.Errorf("resolve default preset: %w", err)
	}

	// M6-01: 設定 API のサービス生成。
	// M20-05 §4.3-1 / §4.2-3: 実在検査と、既定プリセット切替時の再計算を関数で注入する。
	// ★config サービスへ preset ドメイン・DB・notation への直接依存を持ち込まない
	// (M20-04 が「config へ DB 依存を持たせる変更になる」として止めた形を、依存の向きを
	// 増やさずに引き取る＝followup `preset-config-preset-id-existence`)。
	// ★M22-01: 認証ミドルウェアが [security] を読むため、ルート登録より前へ移した。
	// ★M45-01: さらに各サービスの生成より前へ移した。既定プリセット ID の読み口
	// (configService.DefaultPresetID)を各サービスへ渡すためである。引数・注入する関数は不変。
	configService := configsvc.NewService(
		cfg, configPath, netutil.SelectPrimaryLANIP,
		func(presetID int64) (bool, error) {
			if _, findErr := presetRepo.FindPresetByID(ctx, presetID); findErr != nil {
				if errors.Is(findErr, presetrepo.ErrNotFound) {
					return false, nil
				}
				return false, findErr
			}
			return true, nil
		},
		func(presetID int64) error { return notationSvc.RecomputePresetCache(ctx, presetID) },
	)

	// M20-05 §4.2-1: 既定プリセット ID の出どころはここ 1 か所である(D-360)。
	// 各サービスへは固定値ではなく本関数を注入する——固定値で持つと config を
	// 変えても表示が追随しない(D-313)。ensureDefaultPresetExists と PUT /api/config の
	// 実在検査により、本関数は常に実在する ID を返す。
	// ★M45-01: cfg を直接読むクロージャから、configService の読み口へ置き換えた。
	// configsvc.Update は同じ *config.Config を mutex の下で差し替えるため、mutex の外から
	// 読むと競合する(followup preset-config-unsynchronized-read)。読み口は同じ mutex を取る。
	defaultPresetID := configService.DefaultPresetID
	// M20-04: プリセットのサービス層を DI 配線(CRUD・保護・上限検査・
	// コピー時のエイリアス実体化・削除時の子行削除)。
	// 第 3 引数は config の [defaults] preset_id の現在値を読む関数。
	// 削除対象が config から参照されている場合に拒否するために要る(D-313)。
	// M20-05: 第 4 引数の notation サービスが再計算の配線先(§4.4)。
	presetService := presetsvc.New(sqlDB, presetRepo, defaultPresetID, notationSvc)
	presetHandler := presethandler.NewHandler(
		presetService,
		// M24-08 第 2 部 B: recipe_cache の作り直し。api 層へ notation の直接依存を
		// 増やさないよう、config サービスと同じく関数で渡す。
		func(ctx context.Context, presetID int64) error {
			return notationSvc.RecomputePresetCache(ctx, presetID)
		},
	)
	// M1-06: 技マスタ読み取り API(技セレクタ用)/ M9-03: 編集・ラッシュ版生成 API(FR703)
	moveRepo := moverepo.New(sqlDB)
	moveHandler := movehandler.NewHandler(moveRepo, movesvc.New(moveRepo))
	// M17-02: 段階2 解決表配信 API(command 索引→畳み済み解決表)の DI 配線
	inputResolveHandler := inputresolvehandler.NewHandler(inputresolvesvc.New(movecommandrepo.New(sqlDB)))
	// M17-04: 「他から引っ越し」API(候補トークン列 → move_code の厳密照合＋取込 CSV 生成)の DI 配線。
	// 索引 IF は段階2 と共通の movecommandrepo だが、取込側はフォールバックを持たない別の消費者。
	intakeHandler := intakehandler.NewHandler(intakesvc.New(movecommandrepo.New(sqlDB), presetRepo))
	// M3-01: タグ CRUD API の DI 配線
	tagRepo := tagrepo.New(sqlDB)
	tagService := tagsvc.New(tagRepo)
	tagHandler := taghandler.NewHandler(tagService)

	// M22-02: 利用者の面。★認証ではない——「誰として操作するか」の札である
	// (DES-002 §8)。利用者を作ると既定タグ(mycombo_status の 3 件)も同時に生成する。
	userRepo := userrepo.New(sqlDB)
	// M67-01: 他プレイヤー比較の記録(利用者ごと)。利用者の削除も同じリポジトリで数える ・消す(§4.4)。
	playerCompareRepo := playercomparerepo.New(sqlDB)
	playerCompareHandler := playercomparehandler.NewHandler(
		playercomparesvc.New(playerCompareRepo, &combosvc.CharacterAdapter{DB: sqlDB}))
	// M61-01: 利用者の完全削除。消す直前にスナップショット(手動バックアップ)を取る(§9.4-2 の決定)。
	// ★「変わっていないので取らなかった」(Created=false)は成功として扱う＝同じ中身の写しが既にある。
	var userSnapshot func(context.Context) error
	if backupService != nil {
		userSnapshot = func(ctx context.Context) error {
			_, err := backupService.Create(ctx)
			return err
		}
	}
	userService := usersvc.New(usersvc.Deps{
		DB:              sqlDB,
		Repo:            userRepo,
		TagRepo:         tagRepo,
		PresetRepo:      presetRepo,
		Notation:        notationSvc,
		DefaultPresetID: defaultPresetID,
		Snapshot:        userSnapshot,
		// M67-01 §4.4: その人の他プレイヤー比較の記録を数える ・消す。
		PlayerCompareRepo: playerCompareRepo,
	})
	userHandler := userhandler.NewHandler(userService)
	// M48-05 / CHANGE-249: 選んだ利用者をサーバのメモリに持つ。
	// ★runOnce の中で(本関数経由で)作る⇒再起動・アプリ内リストアで消え、画面は選択の画面へ戻る
	// (戻した DB に同じ利用者が居るとは限らないため、持ち越さない)。
	userSessionService := usersessionsvc.New(userRepo)
	// M3-04: キャラクターマスタ読み取り API の DI 配線
	charRepo := charrepo.New(sqlDB)
	charHandler := charhandler.NewHandler(charsvc.New(charRepo))
	// M4-01: セットプレイ CRUD API の DI 配線
	setupValidDeps := setupsvc.ValidationDeps{
		CharacterRepo: &combosvc.CharacterAdapter{DB: sqlDB},
		MoveRepo:      &combosvc.MoveAdapter{DB: sqlDB},
		// ★★M24-13 §4.6: VAL-S04 の判定を書き込み tx の内側で行うためアダプタを挟む。
		//   sRepo を直に渡すと txScopedValidDeps が tx を束ねられず、判定が
		//   *sql.DB 直読みへ落ちる(その場合は起動後に WARN が出る)。
		SetupRepo: &setupsvc.SetupDuplicateAdapter{Repo: sRepo},
	}
	setupService := setupsvc.New(sqlDB, sRepo, setupValidDeps, notationSvc, repo, defaultPresetID)
	setupHandler := setuphandler.NewHandler(setupService)
	// M19-01: セットプレイ自動提案(combo=KA→提案。副作用なし)。
	// comboReader=repo(combo), moveReader=setplayMoveRepo(is_derived 参照), dupChecker=sRepo(VAL-S04 基準)。
	setplayMoveRepo := setplayrepo.New(sqlDB)
	setplayService := setplaysvc.NewService(repo, setplayMoveRepo, sRepo)
	setplayHandler := setplayhandler.NewHandler(setplayService)
	// M4-04: comboService は setupService に依存（同時登録用）
	comboService := combosvc.New(sqlDB, repo, validDeps, notationSvc, setupService, defaultPresetID)
	// M4-02: comboHandler は setupService の DI 後に構築(setup 一覧埋め込み対応、案 B1)
	comboHandler := combohandler.NewHandler(comboService, notationSvc, setupService)
	// M13-01: コンボ CSV export/import API の DI 配線(comboService/setupService/tagService 依存)
	comboIOService := comboiosvc.New(sqlDB, repo, charRepo, moveRepo, comboService, setupService, tagService)
	comboIOHandler := comboiohandler.NewHandler(comboIOService)
	// M18-02: 確定反撃サーチ API の DI 配線(走査規則は BE service に一元化・DES-002 §4.2)。
	// 孫コンボの逆引きは既存 comborepo(repo)の List(ListFilter.StarterMoveIDs)を流用する。
	// M18-03a: マイリスト(使う画面)は走査ではなく取得のため別サービス。リポジトリは共用する。
	punishRepo := punishrepo.New(sqlDB)
	punishHandler := punishhandler.NewHandler(
		punishfindersvc.New(punishRepo, repo, defaultPresetID),
		punishlistsvc.New(punishRepo, defaultPresetID),
	)

	return &appServices{
		comboRepo:            repo,
		validDeps:            validDeps,
		setupValidDeps:       setupValidDeps,
		defaultPresetID:      defaultPresetID,
		configService:        configService,
		backupService:        backupService,
		userSessionService:   userSessionService,
		comboHandler:         comboHandler,
		presetHandler:        presetHandler,
		moveHandler:          moveHandler,
		tagHandler:           tagHandler,
		userHandler:          userHandler,
		charHandler:          charHandler,
		inputResolveHandler:  inputResolveHandler,
		intakeHandler:        intakeHandler,
		punishHandler:        punishHandler,
		comboIOHandler:       comboIOHandler,
		setupHandler:         setupHandler,
		setplayHandler:       setplayHandler,
		playerCompareHandler: playerCompareHandler,
	}, nil
}
