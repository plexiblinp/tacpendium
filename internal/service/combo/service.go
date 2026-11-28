package combo

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"log/slog"
	"strings"

	dbinfra "github.com/plexiblinp/tacpendium/internal/infra/db"
	"github.com/plexiblinp/tacpendium/internal/model"
	comborepo "github.com/plexiblinp/tacpendium/internal/repository/combo"
	gamerepo "github.com/plexiblinp/tacpendium/internal/repository/game"
	"github.com/plexiblinp/tacpendium/internal/service/depcheck"
	"github.com/plexiblinp/tacpendium/internal/service/notation"
	setupsvc "github.com/plexiblinp/tacpendium/internal/service/setup"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// ===========================================================================
// 公開エラー
// ===========================================================================

// ErrNotFound は対象コンボが見つからない場合のセンチネル(リポジトリ層から伝播)。
var ErrNotFound = comborepo.ErrNotFound

// ErrConflict は楽観的排他衝突のセンチネル(リポジトリ層から伝播)。
var ErrConflict = comborepo.ErrConflict

// ErrDatabaseBusy は write lock を取れずに処理できなかった場合のセンチネル
// (M24-11 / CHANGE-136)。ハンドラは 503 database_busy へ翻訳する。
//
// ★入力の誤り(400)でも版の衝突(409)でもない。⇒ 混ぜないこと。
var ErrDatabaseBusy = errors.New("combo: database busy")

// busyOr は SQLite の busy / locked を ErrDatabaseBusy へ翻訳する。
// それ以外はそのまま返す(500 internal_error のまま)。
//
// ★BEGIN IMMEDIATE は開始時点で write lock を取りにいくため、混雑は BeginTx で出る。
// ⇒ VAL-C02 の適用面の BeginTx を通す。実測 5 か所——Create / UpdateMetadata(昇格) /
// UpdateWithKeyChange / Materialize / drainBasePunish(Materialize の 2 本目)。
//
// ★同じ combo パッケージ内でも Delete / Restore / PermanentDelete は未翻訳である
// (500 internal_error のまま)。★これは退行ではない——DEFERRED でも最初の書き込み文で
// SQLITE_BUSY は出ていた。射程を VAL-C02 の面に切った結果であり、完了報告 §10-4 に記録した。
func busyOr(err error, what string) error {
	if dbinfra.IsBusy(err) {
		return fmt.Errorf("%s: %w", what, ErrDatabaseBusy)
	}
	return fmt.Errorf("%s: %w", what, err)
}

// ErrComboNotInTrash は論理削除されていないコンボへの完全削除要求で返すセンチネル。
var ErrComboNotInTrash = errors.New("combo: not in trash")

// ErrInvalidTagID は、操作する利用者のタグでない ID(存在しない ID ・他の利用者のタグ)が
// tagIds に含まれていた場合のセンチネル(M3-02。★他の利用者のタグは M57-01 F-03 で足した)。
var ErrInvalidTagID = errors.New("combo: invalid tag id")

// ErrInvalidSetupCarryMode は不正な setupCarryOptions.mode が指定された場合のセンチネル。
var ErrInvalidSetupCarryMode = errors.New("combo: invalid setup carry mode")

// ErrMissingSetupCarryOptions は KA 変更時に setupCarryOptions が未指定の場合のセンチネル。
var ErrMissingSetupCarryOptions = errors.New("combo: missing setup carry options")

// ErrMaterializeIneligibleHitType は materialize 対象外の hit_type(punish_counter 系)を
// 基底に持つコンボへ materialize が要求された場合のセンチネル(M18-03b §4.1)。
// ハンドラは 400 + 理由コードへ写像する(FE がボタンを出さないだけでは API 直叩きで
// 二重計上が起こるため BE でも弾く)。
var ErrMaterializeIneligibleHitType = errors.New("combo: materialize ineligible hit type")

// ErrMaterializeInvalidGuardType は materialize のガード種別が block / just_parry / 空の
// いずれでもないことを表す(M43-09)。ハンドラは 400 invalid_request で返す。
var ErrMaterializeInvalidGuardType = errors.New("combo: materialize invalid guard type")

// ===========================================================================
// 入出力 DTO(サービス層)
// ===========================================================================

// CreateInput は POST /api/combos と PUT /api/combos/:id(キー変更編集)で共通に使う入力。
//
// Q4 確定: Name フィールドは持たない(combos スキーマに name カラムなし)。
type CreateInput struct {
	CharacterID   int64
	IsDraft       bool
	Damage        *int
	StarterMoveID *int64
	Position      *string
	// StartPositionMass は始動位置のマス数(0〜160・M28-02a)。
	// ★★マス数と Position は normalizePositionAndMass で必ず整合させる(マス数が勝つ)。
	StartPositionMass *int
	// CarryDistanceMass は運び量(0〜160・M28-02a)。★区分へ丸めない。
	CarryDistanceMass *int
	OpponentStance    *string
	HitType           *string
	OpponentSize      *string
	// StarterMeaty は始動技を持続当てしたか(M37-07・重複判定キーの 8 つ目・D-874)。
	// ★省略は false(通常始動)。列は NOT NULL DEFAULT 0 である。
	StarterMeaty          bool
	DriveAvailableAtStart *float64
	SAAvailableAtStart    *int
	DriveDamage           *float64
	SAGaugeConsumed       *int     // 消費 SA(0〜6・M16-02)。VAL 非連動
	DriveGaugeConsumed    *float64 // 消費 drive(0〜20・0.5 刻み・M16-02)。VAL 非連動
	KnockdownAdvantage    *int
	// OkiVerified は起き攻めを一度でも調べたか(M27-02b)。★省略は false(未検証)。
	OkiVerified bool
	Memo        *string
	Situation   *string // JSON 文字列(API 層で受け取った生 JSON)
	Link        *string // 外部リンク URL(M17-01)。文字列参照のみ・dup/recipe 非対象
	VideoPath   *string // 動画の相対パス(M17-01)。本体は解決・再生しない
	ImagePath   *string // 画像の相対パス(M17-01)。本体は解決・表示読込しない
	Steps       []model.ComboStep
	// OkiOptions は起き攻めオプション(combo_oki_options・M16-03 正規化)。★M27-02b: 空/nil は「未検証」である(「オプションなし」ではない)。
	OkiOptions []model.OkiOption
	// TagIDs は作成と同時に紐付けるタグ ID 列(M3-02)。空/nil はタグなし。
	TagIDs []int64
	// UserID は「誰として保存するか」。コンボ本体の所有者ではない
	// ——コンボは全員で共有する(FR013 前半・契約 F-1)。タグの紐づけを
	// この利用者の分だけ入れ替えるために使う(M22-02 §4.5-14＝D-405)。
	UserID int64
	// SetupCarryOptions は knockdownAdvantage 変更時のセットプレイ引き継ぎ方式(M4-03)。
	// nil = 未指定(PUT パスでは既存挙動の全転写、PATCH パスでは無変更)。
	SetupCarryOptions *comborepo.SetupCarryOptionsInput
	// Setups は同時登録するセットプレイの入力列（M4-04）。nil/空配列は従来動作。
	Setups []setupsvc.CreateSetupInput
}

// UpdateMetadataInput はリポジトリ層と同型を使い回す。
type UpdateMetadataInput = comborepo.UpdateMetadataInput

// ListFilter はリポジトリ層と同型を使い回す。
type ListFilter = comborepo.ListFilter

// CheckDuplicateInput は POST /api/combos/check-duplicate の入力(M2-02)。
type CheckDuplicateInput struct {
	CharacterID    int64
	StarterMoveID  *int64
	Position       *string
	OpponentStance *string
	HitType        *string
	OpponentSize   *string
	StarterMeaty   bool // M37-07: 重複判定キーの 8 つ目。省略は false(通常始動)
	Steps          []model.ComboStep
	ExcludeComboID *int64
}

// CheckDuplicateResult は重複検知の結果。
//
// ★生きた側(Duplicates)と削除済み側(DeletedDuplicates)は別のキーで返す(M23-09 §4.1-1)。
// 混ぜないのは、画面が「生きた重複」と「ゴミ箱の重複」で違う振る舞いをするためである
// ——前者は既に VAL-C02 が ERROR で止めており、ダイアログを出すのは後者だけである(§4.1-4)。
type CheckDuplicateResult struct {
	Duplicates []DuplicateInfo
	// DeletedDuplicates は母集団も判定も VAL-C14 と同一である(M23-09 §4.1-1)。
	// ★findDeletedDuplicateRefsByKey を VAL-C14 と共有しているため、構造的にずれない。
	DeletedDuplicates []model.ComboRef
}

// DuplicateInfo は重複候補の構造化情報(M2-02 v1.1.0)。
type DuplicateInfo struct {
	ID             int64
	CharacterID    int64
	StarterMoveID  *int64
	Position       *string
	OpponentStance *string
	HitType        *string
	OpponentSize   *string
	StarterMeaty   bool // M37-07
	StepCount      int
	// Memo は「どのコンボか」を人が読める形で示す(M23-09 §4.1-3 / §3.3-4)。
	// ★キー項目が要求値のエコーバックであるのに対し、本フィールドは実際の行から来る。
	Memo *string
}

// MaterializeInput は POST /api/combos/{id}/materialize の入力(M18-03b §4.4)。
type MaterializeInput struct {
	BaseComboID    int64
	OpponentMoveID int64   // 必須。裁定7 により combo_punishes を同時作成する
	Note           *string // 任意。combo_punishes.note へ
	// UserID は「誰として保存するか」。コンボ本体の所有者ではない
	// ——コンボは全員で共有する(FR013 前半・契約 F-1)。タグの紐づけを
	// この利用者の分だけ入れ替えるために使う(M22-02 §4.5-14＝D-405)。
	UserID int64
	// GuardType はどちらのタブから変換したか(M43-09)。model.PunishGuardType* の値を取る。
	// 空は block(ガード)と同じ扱い＝M43-09 より前の振る舞いを保つ。
	// ★just_parry なら just_parry_punish_counter を生成し、ダメージは計算しない(D-1143)。
	GuardType string
}

// materialize 時にダメージを加算しなかった理由コード。ガードの生成で加算できなかった縁の扱い
// (§4.3)に加え、ジャストパリィ ・インパクト始動の生成で方針として計算しないこと(M43-09 / M43-12)を表す。
// 内部値と表示ラベルを分離し(L-7)、FE 側で文言へ写像する。空文字は「加算した / counter で不変」。
const (
	MaterializeDamageBaseNull        = "base_damage_null"           // 基底コンボの damage が NULL
	MaterializeDamageStarterNotSet   = "starter_move_not_set"       // 始動技が未設定
	MaterializeDamageStarterDmgNull  = "starter_move_damage_null"   // 始動技の moves.damage が NULL
	MaterializeDamageStarterUnscaled = "starter_move_not_pc_scaled" // SA / CA はパニッシュカウンター補正なし
	// ジャストパリィの生成はダメージを計算せず、生成元の値をそのまま写す(M43-09・D-1143)。
	MaterializeDamageJustParryManual = "just_parry_manual"
	// インパクト始動(始動技が drive_impact)の生成もダメージを計算せず写す(M43-12。ガード ・ジャストパリィとも)。
	MaterializeDamageDriveImpactManual = "drive_impact_manual"
)

// MaterializeResult は materialize の結果(M18-03b §4.4)。
type MaterializeResult struct {
	ComboID        int64 // 生成コンボ or 既存コンボ(FR301 一致時)の id
	AlreadyExisted bool  // FR301 で既存が見つかり生成しなかった
	// AdoptedExisting は FR301 の経路で、既存の PC 版をその相手の技へ新しく採用したか
	// (M48-03 Q6)。既に採用済みだった / 生成経路では false。
	AdoptedExisting  bool
	DamageAdded      bool   // 始動技ダメージ × 0.2 を加算した
	DamageSkipReason string // 加算しなかった理由コード(上記定数。空=加算した or counter で不変)
}

// ===========================================================================
// Service インタフェース
// ===========================================================================

// Service はコンボのビジネスロジックを提供する。
type Service interface {
	Create(ctx context.Context, input CreateInput) (*model.Combo, validation.ValidationResult, error)

	// CheckTrashDuplicate は VAL-C14(ゴミ箱に同じものがある)を判定する(M23-05 §4.1)。
	//
	// ★★POST /api/combos のハンドラからのみ呼ぶこと(M23-05 §4.5-1)。
	//   PUT / PATCH / CSV 取込 / materialize からは呼ばない。
	//   ⇒ PUT は旧行を論理削除して新行を積む方式であり、走らせると自分が積んだ旧行に
	//      当たって編集のたびに警告が出る。キーを変えない編集ではとくに確実に当たる。
	//   ⇒ CSV 取込・materialize は内部呼び出しであり、警告を返す先が無い(§1.4-4)。
	// ★Create の中へ入れないのは、Create 自体が CSV 取込からも呼ばれるためである
	//   (service/comboio/import.go)。ValidateComboForCreate へ入れないのは、同関数を
	//   POST と PUT が共用しているためである。どちらも「経路で絞る」が成立しない。
	//
	// 登録は既に成功している前提であり、判定に失敗しても登録を巻き戻さない。
	// 失敗時はログへ残して空の結果を返す(M23-04 の復元検証と同じ扱い)。
	CheckTrashDuplicate(ctx context.Context, comboID int64) validation.ValidationResult
	Get(ctx context.Context, id, userID int64) (*model.Combo, error)
	// GetDeleted はゴミ箱の行から開く読み取り専用のコンボ詳細を返す(M23-07 §4.2-2)。
	//
	// ★Get とは母集団が違う。Get は deleted_at IS NULL で締め出すため、ゴミ箱の
	// 行を引くと 404 になる。既存経路にフラグを足さず別の入口にしてあるのは、
	// 「求めている集合が違えば入口も別に要る」(M23-06 の教訓)ためである。
	// ⇒ Get にフラグを足すと、通常の詳細表示で削除済みが返る事故の余地が残る。
	//
	// ★削除済み行の recipe_cache は NULL のため、レシピ文字列は combo_steps から
	// 組み立てる。書き戻さない(DES-002 §4.2 の不変)。
	//
	// ★削除済みでない行も返す(M23-07 §5.1-7)。読み取り専用の詳細は生存行にも
	// 意味があり、ゴミ箱と通常詳細を跨いだ遷移で 404 を作らないためである。
	GetDeleted(ctx context.Context, id, userID int64) (*model.Combo, error)
	List(ctx context.Context, filter ListFilter) ([]*model.Combo, error)
	// Count は filter に一致する総数を返す(上限で切り捨てたかの判定に使う)。
	Count(ctx context.Context, filter ListFilter) (int, error)
	UpdateMetadata(ctx context.Context, id int64, version int, input UpdateMetadataInput) (*model.Combo, validation.ValidationResult, error)
	UpdateWithKeyChange(ctx context.Context, oldID int64, version int, input CreateInput) (*model.Combo, validation.ValidationResult, error)
	Delete(ctx context.Context, id int64) error
	// Restore はゴミ箱のコンボを復元する。
	//
	// ★戻り値の ValidationResult は「復元は成功したが注意がある」を表す(M23-04 §4.1)。
	// 復元を中止させる判定ではない——中身が空でなくても復元はコミット済みである。
	Restore(ctx context.Context, id int64) (validation.ValidationResult, error)

	// AcknowledgeGameVersion はコンボの基準を現在のデータバージョンへ進める
	// (FR702 の「確認した」・M28-02a §2.3-4)。更新後のコンボを返す。
	//
	// ★★これは「破綻していない」の断定ではない。利用者が中身を見たという記録である
	// (FR307: アプリは破綻も無事も自動で断定しない)。⇒ 利用者の明示操作でのみ動く。
	// ★1 件ずつ進められることが、基準をコンボ単位に置いた理由そのものである
	// (部分消化 = M28-overview §3.2.7 の軸 3)。
	// ★本サブでは API まで。★【2026-09-13・M37-01 で更新】旧記述「画面は M28-02b」は
	//   失効した —— M28-02b は実装しないまま完了しており(M-137)、画面は M37-01 が作った。
	AcknowledgeGameVersion(ctx context.Context, id int64) (*model.Combo, error)
	PermanentDelete(ctx context.Context, id int64) error
	CheckDuplicate(ctx context.Context, input CheckDuplicateInput) (*CheckDuplicateResult, error)
	// Materialize は基底コンボから確定反撃(パニッシュカウンター版)を別コンボとして生成し、
	// 既存があれば生成せず既存 id を返す(その場合も既存をその相手技へ採用し基底の採用を外す＝M48-03 Q6)。
	// 対象外の hit_type は ErrMaterializeIneligibleHitType。不正なガード種別は
	// ErrMaterializeInvalidGuardType(M43-09)。
	//
	// ★★M31-01: 戻り値に ValidationResult を足した。生成物は本登録になりうるため
	//   VAL-C15(本登録の必須欄。★M38-01 以降は damage / knockdownAdvantage の 2 欄)が掛かる。⇒ 検証エラーは err ではなく結果で返し、
	//   ハンドラが 400 validation_failed へ落とす(Create / UpdateWithKeyChange と同型)。
	// ★★M43-16: VAL-C19(damage の値域 0〜99999)も掛かる。生成物の damage はサーバが計算する
	//   (基底 ＋ 始動技 ÷ 5)ため、上限を超えうる。★VAL-C19 は仮登録の生成物にも掛かる
	//   (VAL-C15 は本登録だけ)。⇒ 仮登録の基底からの生成でも 400 になりうる。
	Materialize(ctx context.Context, input MaterializeInput) (*MaterializeResult, validation.ValidationResult, error)
}

// ===========================================================================
// 実装
// ===========================================================================

type service struct {
	db          *sql.DB
	repo        comborepo.Repository
	validDeps   validation.Dependencies
	notationSvc notation.Service
	setupSvc    setupsvc.Service
	// defaultPresetID は config の [defaults] preset_id の現在値を返す(M20-05・D-360)。
	//
	// ★固定値を持たず注入で受ける。持つと config を変えても表示が追随しない(D-313)。
	// preset サービスと同じ関数注入のイディオムで、config パッケージへ直接依存させない。
	defaultPresetID func() int64
}

// New は Service 実装を構築する。validation.Dependencies はバリデーション層のための
// 外部リポジトリ束(CharacterRepo / MoveRepo / ComboRepo)。
// setupSvc はコンボ同時登録用（M4-04）。nil 可（テスト用）。
//
// defaultPresetID が nil の場合は「既定プリセットが未注入」として扱い、defaultRecipe は
// 空文字になる(preset.New と同じ nil 扱い)。本番配線では必ず渡すこと。
func New(db *sql.DB, repo comborepo.Repository, validDeps validation.Dependencies, notationSvc notation.Service, setupSvc setupsvc.Service, defaultPresetID func() int64) Service {
	// ★M45-01(§9.4-1): nil のまま本番で起動したら気付けるよう、生成時に警告する(動作は不変)。
	depcheck.WarnIfNil("combo", "setupSvc", setupSvc == nil)
	depcheck.WarnIfNil("combo", "defaultPresetID", defaultPresetID == nil)
	depcheck.WarnIfNil("combo", "validDeps.CharacterRepo", validDeps.CharacterRepo == nil)
	depcheck.WarnIfNil("combo", "validDeps.MoveRepo", validDeps.MoveRepo == nil)
	depcheck.WarnIfNil("combo", "validDeps.ComboRepo", validDeps.ComboRepo == nil)
	return &service{
		db:              db,
		repo:            repo,
		validDeps:       validDeps,
		notationSvc:     notationSvc,
		setupSvc:        setupSvc,
		defaultPresetID: defaultPresetID,
	}
}

// ---------------------------------------------------------------------------
// Create(POST /api/combos)
// ---------------------------------------------------------------------------

// txScopedDeps は validDeps の複製を返し、重複判定だけを tx 経由の読みへ差し替える
// (M24-11 / CHANGE-136)。
//
// ★★なぜ ComboRepo だけなのか———————————————————————————————
// tx の内側へ入れる必要があるのは「この tx が書いた行を見なければ判定が成立しない」
// ものだけである。VAL-C02 の候補抽出がそれに当たる。
// CharacterRepo(VAL-C01)と MoveRepo(VAL-C08 / VAL-C12)が読むのは characters /
// moves のマスタであり、コンボの書き込み tx はこれらを 1 行も書かない。
// ⇒ 未コミットの行を見る必要が無く、非 tx のままで判定は成立する。
// ★WAL では読みは writer と競合しないため、開いた書き込み tx の内側から読んでも
// SQLITE_BUSY にはならない(M24-11 §4.3 の実査。TestValidationReadsInsideWriteTx が固定)。
//
// ★★ComboRepo が *ComboDuplicateAdapter でない場合は差し替えない————————
// その場合、判定は従来どおり *sql.DB 直読みへ落ちる。★重複判定そのものは
// それでも成立する——BEGIN IMMEDIATE が書き込み tx を直列化するため、2 本目が
// 判定する時点で 1 本目は既に commit している。失われるのは D-360 の規約
// (「tx を取るならその tx を読みにも使う」)の側であり、tx が今まさに書いた行を
// 判定が取りこぼす形になる。
// ★本リポジトリの配線は全数が *ComboDuplicateAdapter である(実装は 1 つしかない)。
// 束ねが効いているときに未コミットの行が見えることは
// TestTxScopedDeps_BindsTxToDuplicateChecker が固定している。
func (s *service) txScopedDeps(tx *sql.Tx) validation.Dependencies {
	deps := s.validDeps
	a, ok := deps.ComboRepo.(*ComboDuplicateAdapter)
	if !ok {
		// ★★黙って落とさない(レビュー指摘 中-8)——————————————————————
		// 束ねが外れても VAL-C02 の正しさは BEGIN IMMEDIATE の直列化が保つため、
		// テストは緑のままである。⇒ 気づく契機が無い。
		// 「今日は必須でない」ものは、外れても誰も気づかない。だから外れたことを
		// 観測できる形にしておく。
		slog.WarnContext(context.Background(),
			"txScopedDeps: ComboRepo が *ComboDuplicateAdapter ではないため tx を束ねられない。"+
				"重複判定が *sql.DB 直読みへ落ちる(D-360 の規約が失われる)",
			slog.String("type", fmt.Sprintf("%T", deps.ComboRepo)))
		return deps
	}
	deps.ComboRepo = a.WithTx(tx)
	return deps
}

func (s *service) Create(ctx context.Context, input CreateInput) (*model.Combo, validation.ValidationResult, error) {
	// ★マス数と区分を整合させてから進む(重複判定より前であること)。
	normalizePositionAndMass(&input)
	combo, steps := buildComboFromInput(input)

	// 1. recipe_hash を計算(VAL-C02 で使う、SUPP-001 §2.2)
	hash := CalcRecipeHash(steps)

	// 2. ★★トランザクションを先に開く(M24-11 / CHANGE-136)————————————————
	// 旧実装はここでバリデーションを済ませてから BeginTx していた。VAL-C02 の判定と
	// INSERT の間に隙が空き、2 つの要求が両方「重複なし」を見て双方が INSERT できた
	// (M24-09c 設計伝達レポート §4-1 が決定論的な観測を持つ)。
	// DSN の _txlock=immediate により、この BeginTx は開始時点で write lock を取る
	// ⇒ 2 本目はここで 1 本目の commit を待ち、その後の判定は commit 済みの行を見る。
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, validation.ValidationResult{}, busyOr(err, "begin tx")
	}
	defer func() {
		if err != nil {
			_ = tx.Rollback()
		}
	}()

	// 3. ★バリデーションを同じトランザクションの内側で実行する。
	// ★★判定ロジックは 1 文字も変えていない。変えたのは「いつ・どのハンドルで判定するか」
	// だけである(DES-006 §2.3 の 7 項 + recipe_hash / deleted_at IS NULL / is_draft = 0 は不変)。
	// ★M37-07 で列の側が 6 項 → 7 項になった(starter_meaty)。recipe_hash は不変である。
	result := validation.ValidateComboForCreate(ctx, combo, steps, input.IsDraft, hash, s.txScopedDeps(tx))
	if result.HasError() {
		_ = tx.Rollback()
		return nil, result, nil // ハンドラ側で 400 返却
	}

	combo.Version = 1
	combo.StepCount = len(steps)

	newID, err := s.repo.InsertCombo(ctx, tx, combo)
	if err != nil {
		return nil, result, fmt.Errorf("insert combo: %w", err)
	}
	combo.ID = newID

	if err = s.repo.InsertSteps(ctx, tx, newID, steps); err != nil {
		return nil, result, fmt.Errorf("insert steps: %w", err)
	}

	if len(input.OkiOptions) > 0 {
		if err = s.repo.ReplaceOkiOptions(ctx, tx, newID, input.OkiOptions); err != nil {
			return nil, result, fmt.Errorf("replace oki options: %w", err)
		}
	}

	if err = s.notationSvc.RecomputeComboCache(ctx, tx, newID); err != nil {
		return nil, result, fmt.Errorf("recompute cache: %w", err)
	}

	if len(input.TagIDs) > 0 {
		if err = s.repo.ReplaceTagAssociations(ctx, tx, newID, input.UserID, input.TagIDs); err != nil {
			if isInvalidTagIDErr(err) {
				err = ErrInvalidTagID
				return nil, result, err
			}
			return nil, result, fmt.Errorf("replace tag associations: %w", err)
		}
	}

	// M4-04: セットプレイ同時登録
	if len(input.Setups) > 0 && s.setupSvc != nil {
		// ★M57-01 仮説 9: 同梱のセットプレイのキャラは、親(いま作ったコンボ)と同じであること。
		//   親はまだコミットされていないため setup 側では読めない。⇒ ここで要求どうしを比べる。
		for i, setupInput := range input.Setups {
			if setupInput.CharacterID != input.CharacterID {
				result.AddError(setupsvc.CodeSParentCharacter, fmt.Sprintf("setups[%d].characterId", i),
					"セットプレイのキャラクターが親コンボのキャラクターと違います")
			}
		}
		if result.HasError() {
			_ = tx.Rollback()
			return nil, result, nil
		}
		for i, setupInput := range input.Setups {
			_, setupResult, setupErr := s.setupSvc.CreateSetupInTx(ctx, tx, newID, setupInput)
			if setupErr != nil {
				err = fmt.Errorf("create setup setups[%d]: %w", i, setupErr)
				return nil, result, err
			}
			if setupResult.HasError() {
				for _, issue := range setupResult.Issues {
					field := issue.Field
					if field != "" {
						field = fmt.Sprintf("setups[%d].%s", i, field)
					} else {
						field = fmt.Sprintf("setups[%d]", i)
					}
					result.Issues = append(result.Issues, validation.ValidationIssue{
						Code:     issue.Code,
						Severity: issue.Severity,
						Field:    field,
						Message:  issue.Message,
					})
				}
				_ = tx.Rollback()
				return nil, result, nil
			}
		}
	}

	if err = tx.Commit(); err != nil {
		return nil, result, fmt.Errorf("commit: %w", err)
	}

	// 4. 完成形を再取得して返す(タイムスタンプ等を埋めるため)
	saved, getErr := s.repo.FindByID(ctx, newID)
	if getErr != nil {
		// INSERT は成功しているのでここはほぼ来ない
		slog.WarnContext(ctx, "create: post-insert FindByID failed", slog.String("err", getErr.Error()))
		combo.ID = newID
		combo.Steps = steps
		return combo, result, nil
	}
	// ★応答も Get / List と同じ絞り込みを通す。ここだけ他人のタグが載ると、
	// 保存直後と再読込で見え方が変わる(M22-02 §4.5-13)。
	filterTagsByUser(saved, input.UserID)
	return saved, result, nil
}

// ---------------------------------------------------------------------------
// Get(GET /api/combos/:id)
// ---------------------------------------------------------------------------

func (s *service) Get(ctx context.Context, id, userID int64) (*model.Combo, error) {
	combo, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	combo.DefaultRecipe = s.extractDefaultRecipe(combo.RecipeCache)
	filterTagsByUser(combo, userID)
	return combo, nil
}

// ---------------------------------------------------------------------------
// GetDeleted(GET /api/combos/:id/deleted・M23-07 §4.2)
// ---------------------------------------------------------------------------

func (s *service) GetDeleted(ctx context.Context, id, userID int64) (*model.Combo, error) {
	combo, err := s.repo.FindByIDAllowDeletedWithChildren(ctx, id)
	if err != nil {
		return nil, err
	}
	combo.DefaultRecipe = s.resolveRecipeWithoutCache(ctx, combo)
	filterTagsByUser(combo, userID)
	return combo, nil
}

// resolveRecipeWithoutCache は combo_steps からレシピ表示文字列を組み立てる(M23-07 §4.2-4)。
//
// ★recipe_cache を読まない・書かない。論理削除の時点で combos.recipe_cache は NULL に
// なるため(service.Delete → notation.DeleteComboCache)、キャッシュ経由では出せない。
// combo_steps は論理削除で消えない(repository.SoftDelete は combos の 1 行しか触らない)
// ため、ステップからの再構成は構造的に成立する。
// ★書き戻さないのは DES-002 §4.2 の不変である(M23-06 がセットプレイ側で固定した)。
//
// ★解決に失敗しても詳細そのものを落とさない(DES-002 §4.2 の縮退の規則)。
// レシピ欄だけを空にしてログへ残す——完全削除は不可逆であり、中身を確認する
// 画面が開けないことのほうが、レシピ 1 欄が欠けることより悪い。
func (s *service) resolveRecipeWithoutCache(ctx context.Context, combo *model.Combo) string {
	if s.defaultPresetID == nil {
		return ""
	}
	// ★ComputeSingleCache は FindStepsForCombos → resolveRecipe の 2 段であり、
	// DB へ書き込まない(書き戻しは呼び出し元の ResolveComboRecipe 側にある)。
	// M23-06 がセットプレイ側で ResolveDeletedSetupRecipes を新設したのと同じ形を、
	// コンボ側は既存の計算本体を呼ぶだけで満たせる。
	text, err := s.notationSvc.ComputeSingleCache(ctx, combo.ID, s.defaultPresetID())
	if err != nil {
		slog.WarnContext(ctx, "resolve deleted combo recipe failed; falling back to empty",
			slog.Int64("comboId", combo.ID), slog.String("err", err.Error()))
		return ""
	}
	return text
}

// filterTagsByUser はコンボに紐づくタグを、いま見ている利用者のものだけへ絞る。
//
// ★コンボは全員で共有し(FR013 前半)、タグは利用者ごとに閉じている(D-402)。
// combo_tags は利用者の列を持たないため、読み出し(findTagsByComboIDs)は
// そのコンボに紐づく全員のタグを返す。ここで絞らないと 2 つのことが起きる——
//  1. A のタグが B の画面に出る
//  2. ★既定タグは利用者ごとに同名で生成されるため(UNIQUE (user_id, name) により
//     同名の並存は正常)、A の「使用中」が B 自身のステータスとして判定されうる。
//     ⇒ B が設定していない状態が、B のものとして表示される。
//
// ★userID が 0(呼び出し側の誤り。ハンドラは mw.RequireUserID で決まらなければ 428 に
// するため、通常は来ない＝M48-05)なら 1 件も返さない。緩めると「絞り忘れても
// 見た目は動く」形になり、破れても緑のままになるためである。
func filterTagsByUser(combo *model.Combo, userID int64) {
	if combo == nil || combo.Tags == nil {
		return
	}
	own := make([]model.Tag, 0, len(combo.Tags))
	for _, t := range combo.Tags {
		if t.UserID == userID {
			own = append(own, t)
		}
	}
	combo.Tags = own
}

// ---------------------------------------------------------------------------
// List(GET /api/combos)
// ---------------------------------------------------------------------------

func (s *service) List(ctx context.Context, filter ListFilter) ([]*model.Combo, error) {
	combos, err := s.repo.List(ctx, filter)
	if err != nil {
		return nil, err
	}
	for _, c := range combos {
		c.DefaultRecipe = s.extractDefaultRecipe(c.RecipeCache)
		filterTagsByUser(c, filter.UserID)
	}
	return combos, nil
}

// Count は filter に一致するコンボの総数を返す。
//
// ★List と違い LIMIT を掛けない。⇒ 「一覧に載った件数」と「本当は何件あるか」を
// 別々に持てるようにするための経路である(M29-02 §2.1)。上限は 1 つも変えていない。
func (s *service) Count(ctx context.Context, filter ListFilter) (int, error) {
	return s.repo.Count(ctx, filter)
}

// extractDefaultRecipe は既定プリセットのレシピ表示文字列を取り出す。
//
// ★M20-05(D-360)で、同内容の private 複製を廃して model.ExtractDefaultRecipe へ寄せた。
// 既定プリセット ID は注入された config の値から取る(固定値 "1" は撤去済み)。
func (s *service) extractDefaultRecipe(cache *string) string {
	if s.defaultPresetID == nil {
		return ""
	}
	return model.ExtractDefaultRecipe(cache, s.defaultPresetID())
}

// ---------------------------------------------------------------------------
// Delete(DELETE /api/combos/:id、論理削除)
// ---------------------------------------------------------------------------

func (s *service) Delete(ctx context.Context, id int64) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("begin tx: %w", err)
	}
	defer func() {
		if err != nil {
			_ = tx.Rollback()
		}
	}()

	if err = s.repo.SoftDelete(ctx, tx, id); err != nil {
		return err
	}

	if err = s.notationSvc.DeleteComboCache(ctx, tx, id); err != nil {
		return fmt.Errorf("delete cache: %w", err)
	}

	if err = tx.Commit(); err != nil {
		return fmt.Errorf("commit: %w", err)
	}
	return nil
}

// ---------------------------------------------------------------------------
// Restore(POST /api/combos/:id/restore)
// ---------------------------------------------------------------------------

// Restore はゴミ箱のコンボを復元する。
//
// ★M23-04: 復元の直後・同一トランザクション内で検証を走らせ、結果を戻り値へ載せる。
// ★検証の結果で復元を取り消さない(M23-04 §4.1)。VAL-C08 も VAL-R01 も WARNING だが、
// 仮に ERROR 種別が混ざっても中止しない——落とすと利用者は取り返す手段を失い、
// ゴミ箱が安全網でなくなる(D-463)。DES-006 §1.1「例外はブロッキング」に対する
// 明示的な例外である。★後から「ERROR なのに止めていない」を不具合として直さないこと。
//
// ★「削除済みでない行の復元は 404」は従来どおりである。これは検証ではなく前提条件で
// あり、本サブは触っていない(repo.Restore の WHERE deleted_at IS NOT NULL)。
func (s *service) Restore(ctx context.Context, id int64) (validation.ValidationResult, error) {
	var result validation.ValidationResult

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return result, fmt.Errorf("begin tx: %w", err)
	}
	defer func() {
		if err != nil {
			_ = tx.Rollback()
		}
	}()

	if err = s.repo.Restore(ctx, tx, id); err != nil {
		return result, err
	}

	if err = s.notationSvc.RecomputeComboCache(ctx, tx, id); err != nil {
		return result, fmt.Errorf("recompute cache: %w", err)
	}

	// ★検証は Commit の直前・Tx の内側(M23-04 §4.2)。
	// ★戻り値の err へ代入しない——検証の失敗で defer がロールバックしてしまう。
	result = s.validateRestoredCombo(ctx, tx, id)

	if err = tx.Commit(); err != nil {
		return validation.ValidationResult{}, fmt.Errorf("commit: %w", err)
	}
	return result, nil
}

// ---------------------------------------------------------------------------
// AcknowledgeGameVersion(FR702 の「確認した」・M28-02a §2.3-4)
// ---------------------------------------------------------------------------

// AcknowledgeGameVersion は基準を現在のデータバージョンへ進める。
// 呼び出し規約は Service インタフェース側の godoc を参照。
func (s *service) AcknowledgeGameVersion(ctx context.Context, id int64) (*model.Combo, error) {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, busyOr(err, "acknowledge game version begin tx")
	}
	defer func() {
		if err != nil {
			_ = tx.Rollback()
		}
	}()

	if err = s.repo.AdvanceBaselineVersion(ctx, tx, id, gamerepo.CodeSF6); err != nil {
		return nil, err // ErrNotFound はハンドラで 404
	}

	if err = tx.Commit(); err != nil {
		return nil, fmt.Errorf("acknowledge game version commit: %w", err)
	}
	// ★コミット後に読み直す —— 判定(affected_by_game_update)は導出値であり、
	//   進めた結果それが false になったことを応答で返せるようにする。
	return s.repo.FindByID(ctx, id)
}

// ---------------------------------------------------------------------------
// CheckTrashDuplicate(VAL-C14・M23-05 §4.1)
// ---------------------------------------------------------------------------

// CheckTrashDuplicate は M23-05 §4.1 の VAL-C14 を判定する。呼び出し規約は
// Service インタフェース側の godoc を参照(★POST /api/combos の経路専用)。
func (s *service) CheckTrashDuplicate(ctx context.Context, comboID int64) validation.ValidationResult {
	var result validation.ValidationResult

	combo, err := s.repo.FindByID(ctx, comboID)
	if err != nil {
		slog.ErrorContext(ctx, "trash duplicate check: find combo",
			slog.Int64("comboId", comboID), slog.String("err", err.Error()))
		return validation.ValidationResult{}
	}

	// ★仮登録は判定しない。「仮登録と本登録の間では重複判定は行わない」は既定の方針で
	//   あり(DES-006 §2.3 / M23-05 §1.4-5)、VAL-C02 も draft を完全スキップしている。
	//   走らせると、試案を作るたびにゴミ箱の警告が出る形になる。
	// ★推測: 指示書は母集団側の is_draft = 0 しか明示していないため、「draft を作るとき
	//   判定するか」は VAL-C02 の先例に揃えると仮定した(M23-05 §9.2)。
	if combo.IsDraft {
		return result
	}

	candidates, err := s.findDeletedDuplicateCandidates(ctx, combo)
	if err != nil {
		slog.ErrorContext(ctx, "trash duplicate check: find deleted candidates",
			slog.Int64("comboId", comboID), slog.String("err", err.Error()))
		return validation.ValidationResult{}
	}

	steps, err := s.repo.FindStepsForCombos(ctx, []int64{comboID})
	if err != nil {
		slog.ErrorContext(ctx, "trash duplicate check: find own steps",
			slog.Int64("comboId", comboID), slog.String("err", err.Error()))
		return validation.ValidationResult{}
	}
	validation.ValidateC14DuplicateInTrash(&result, CalcRecipeHash(steps[comboID]), candidates)
	return result
}

// findDeletedDuplicateCandidates は VAL-C14 の候補を集め、各候補のレシピハッシュを埋める。
//
// ★VAL-C02 と同じ 2 段である——SQL でキー 7 項を絞り、候補ごとに steps を読んで
// CalcRecipeHash で比較する(M23-05 §4.4)。★SQL の近似で済ませないこと。
func (s *service) findDeletedDuplicateCandidates(ctx context.Context, combo *model.Combo) ([]validation.DuplicateComboRef, error) {
	return s.findDeletedDuplicateRefsByKey(ctx, duplicateKeyOf(combo))
}

// findDeletedDuplicateRefsByKey は判定キーからゴミ箱の候補を集める(M23-09 §4.1-1)。
//
// ★★VAL-C14(CheckTrashDuplicate)と保存前チェック(CheckDuplicate)が、必ずこの 1 本を通る。
// 母集団を 2 か所に書くと片方だけ直されて静かにずれるため、入口だけを分けてある——
// VAL-C14 は保存後なので combos の行から(duplicateKeyOf)、保存前チェックはまだ行が無いので
// 入力からキーを組んで渡す。★どちらも同じ述語・同じレシピ比較を通る。
func (s *service) findDeletedDuplicateRefsByKey(ctx context.Context, key comborepo.DuplicateKey) ([]validation.DuplicateComboRef, error) {
	candidates, err := s.repo.FindDeletedByDuplicateKey(ctx, key)
	if err != nil {
		return nil, fmt.Errorf("find deleted by duplicate key: %w", err)
	}
	return s.withRecipeHashes(ctx, candidates)
}

// withRecipeHashes は候補群の steps をバルク取得して DuplicateComboRef へ詰める。
func (s *service) withRecipeHashes(ctx context.Context, candidates []model.Combo) ([]validation.DuplicateComboRef, error) {
	if len(candidates) == 0 {
		return nil, nil
	}
	ids := make([]int64, len(candidates))
	for i, c := range candidates {
		ids[i] = c.ID
	}
	stepsByID, err := s.repo.FindStepsForCombos(ctx, ids)
	if err != nil {
		return nil, fmt.Errorf("find steps for candidates: %w", err)
	}
	refs := make([]validation.DuplicateComboRef, len(candidates))
	for i, c := range candidates {
		refs[i] = validation.DuplicateComboRef{
			ID:         c.ID,
			Memo:       c.Memo,
			RecipeHash: CalcRecipeHash(stepsByID[c.ID]),
		}
	}
	return refs, nil
}

// duplicateKeyOf は combos の 1 行から重複判定キー 7 項を組む(M23-05 §4.1-2 / M37-07)。
//
// ★validateC02Duplicate が組んでいるものと同じ定義である。別の定義を作らないこと——
// 2 つの「同じ」が並ぶと、片方だけ直されて静かにずれる。
func duplicateKeyOf(combo *model.Combo) comborepo.DuplicateKey {
	return comborepo.DuplicateKey{
		CharacterID:    combo.CharacterID,
		StarterMoveID:  combo.StarterMoveID,
		Position:       combo.Position,
		OpponentStance: combo.OpponentStance,
		HitType:        combo.HitType,
		OpponentSize:   combo.OpponentSize,
		StarterMeaty:   combo.StarterMeaty,
	}
}

// validateR03 は復元直後のコンボに VAL-R03 を適用する(M23-05 §4.1)。
//
// ★検証だけが失敗した場合は、その検証を捨てて復元を成功させる。ログには残す
// (M23-04 §4.2 末尾と同じ扱い)——検証は付加価値であり、それが壊れたことで復元という
// 利用者の主目的を巻き添えにしない。
func (s *service) validateR03(ctx context.Context, tx *sql.Tx, result *validation.ValidationResult, combo *model.Combo) {
	// ★仮登録は判定しない。CheckTrashDuplicate と同じ理由である(DES-006 §2.3)。
	if combo.IsDraft {
		return
	}

	// ★★復元対象自身を除外する。復元は deleted_at を NULL に戻してから検証するため
	//   (M23-04 §4.2)、除外しないと自分が自分の重複相手になり必ず 1 件ヒットする
	//   (M23-05 §4.3)。除外はリポジトリ層の `id <> ?` が担う。
	candidates, err := s.repo.FindActiveByDuplicateKeyExcludingTx(ctx, tx, duplicateKeyOf(combo), combo.ID)
	if err != nil {
		slog.ErrorContext(ctx, "restore validation: find alive duplicates",
			slog.Int64("comboId", combo.ID), slog.String("err", err.Error()))
		return
	}
	refs, err := s.withRecipeHashesTx(ctx, tx, candidates)
	if err != nil {
		slog.ErrorContext(ctx, "restore validation: hash alive duplicates",
			slog.Int64("comboId", combo.ID), slog.String("err", err.Error()))
		return
	}
	ownSteps, err := s.repo.FindStepsByComboIDTx(ctx, tx, combo.ID)
	if err != nil {
		slog.ErrorContext(ctx, "restore validation: find own steps",
			slog.Int64("comboId", combo.ID), slog.String("err", err.Error()))
		return
	}
	validation.ValidateR03DuplicateAliveCombo(result, CalcRecipeHash(ownSteps), refs)
}

// withRecipeHashesTx は withRecipeHashes の tx 版(M23-05)。
//
// ★バルク取得の FindStepsForCombos は tx を取らないため、候補ごとに tx 版を引く。
// 候補は同一の判定キー 7 項に絞られた集合であり、実データでは数件である。
func (s *service) withRecipeHashesTx(ctx context.Context, tx *sql.Tx, candidates []model.Combo) ([]validation.DuplicateComboRef, error) {
	if len(candidates) == 0 {
		return nil, nil
	}
	refs := make([]validation.DuplicateComboRef, len(candidates))
	for i, c := range candidates {
		steps, err := s.repo.FindStepsByComboIDTx(ctx, tx, c.ID)
		if err != nil {
			return nil, fmt.Errorf("find steps for candidate %d: %w", c.ID, err)
		}
		refs[i] = validation.DuplicateComboRef{ID: c.ID, Memo: c.Memo, RecipeHash: CalcRecipeHash(steps)}
	}
	return refs, nil
}

// validateRestoredCombo は復元直後のコンボに VAL-C08 / VAL-R01(M23-04 §4.7)と
// VAL-R03(M23-05 §4.1)を適用する。
//
// ★検証処理自体が失敗した場合は、その検証だけを捨てて空の結果を返す。500 にせず、
// 復元も巻き添えにしない(M23-04 §4.2 末尾)——検証は付加価値であり、それが壊れたことで
// 復元という利用者の主目的を落とさない。★ただしログには残す。
func (s *service) validateRestoredCombo(ctx context.Context, tx *sql.Tx, id int64) validation.ValidationResult {
	var result validation.ValidationResult

	combo, err := s.repo.FindByIDAllowDeletedTx(ctx, tx, id)
	if err != nil {
		slog.ErrorContext(ctx, "restore validation: find combo",
			slog.Int64("comboId", id), slog.String("err", err.Error()))
		return validation.ValidationResult{}
	}

	// VAL-C08: 各ステップの move_id がキャラに存在するか(既存の判定を再利用)。
	steps, err := s.repo.FindStepsByComboIDTx(ctx, tx, id)
	if err != nil {
		slog.ErrorContext(ctx, "restore validation: find combo steps",
			slog.Int64("comboId", id), slog.String("err", err.Error()))
		return validation.ValidationResult{}
	}
	validation.ValidateMoveExistence(ctx, &result, combo, steps, s.validDeps)

	// VAL-R03: 復元したことで、同じ判定キー + 同じレシピの生きたコンボと並んでいないか
	// (M23-05 §4.1)。★VAL-C02 は削除済み行を候補に入れないため、「削除 → 同じものを
	// 再登録 → 復元」の順で重複が成立する(M23-RESEARCH-01 H-2 / H-4)。
	// ★setupSvc を要さないので、下の VAL-R01 の nil ガードより前に置く。
	s.validateR03(ctx, tx, &result, combo)

	// VAL-R01: 紐付いているセットプレイに論理削除されたものが含まれるか。
	// ★setupSvc は nil 可(テスト用の最小構成)。本番配線では必ず入る。
	if s.setupSvc == nil {
		return result
	}
	deleted, err := s.setupSvc.FindDeletedSetupRefsByComboIDInTx(ctx, tx, id)
	if err != nil {
		slog.ErrorContext(ctx, "restore validation: find deleted setup refs",
			slog.Int64("comboId", id), slog.String("err", err.Error()))
		return result
	}
	validation.ValidateR01LinkedSetupsDeleted(&result, deleted)

	return result
}

// ---------------------------------------------------------------------------
// PermanentDelete(DELETE /api/combos/:id/permanent)
// ---------------------------------------------------------------------------

// PermanentDelete はゴミ箱のコンボを物理削除する。
//
// ★M23-08 §4.3: 前チェック(存在するか・ゴミ箱に居るか)をトランザクションの内側で行う。
// 以前は BeginTx の前に FindByIDAllowDeleted を呼んでおり、判定してから Tx を張るまでの
// 間に他の利用者がその行を復元しうる TOCTOU の窓があった(M23-RESEARCH-01 §D-6 が実測)。
// ⇒ 復元されたコンボが完全削除される、というデータの消失につながる。
// セットプレイ側(service/setup/restore.go の PermanentDelete)が M23-02 で採った形へ揃えた。
//
// ★応答は変えていない: 存在しない → ErrNotFound(404) / ゴミ箱に無い →
// ErrComboNotInTrash(409) / 成功 → 204。
func (s *service) PermanentDelete(ctx context.Context, id int64) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("begin tx: %w", err)
	}
	defer func() {
		if err != nil {
			_ = tx.Rollback()
		}
	}()

	// ★述語を持たない Tx 版で読む。完全削除の前チェックは「削除済みの行を引くこと」が
	// 目的であり、deleted_at IS NULL を足すと機能そのものが壊れる
	// (DES-002 §4.2「意図的に除外しない経路が 1 つ在る」)。
	combo, err := s.repo.FindByIDAllowDeletedTx(ctx, tx, id)
	if err != nil {
		return err // ErrNotFound をそのまま伝播
	}
	if combo.DeletedAt == nil {
		// ★センチネルも名前付き err へ代入してから返す。そうしないと defer の
		//   ロールバックが走らない。
		err = ErrComboNotInTrash
		return err
	}

	if err = s.repo.HardDelete(ctx, tx, id); err != nil {
		return fmt.Errorf("hard delete: %w", err)
	}

	if err = tx.Commit(); err != nil {
		return fmt.Errorf("commit: %w", err)
	}
	return nil
}

// ---------------------------------------------------------------------------
// CheckDuplicate(POST /api/combos/check-duplicate、M2-02)
// ---------------------------------------------------------------------------

// CheckDuplicate は入力内容が既存のコンボと重複するかを判定する。保存は行わない。
//
// 生きた側は M2-02 のまま(ComboDuplicateAdapter + CalcRecipeHash)。
// 削除済み側は M23-09 §4.1-1 で足した——★母集団も判定も VAL-C14 と同一であり、
// findDeletedDuplicateRefsByKey を共有している。判定を書き直していない(§2.2)。
//
// ★削除済み側は ExcludeComboID を見ない。同 id は「編集中の自分自身」を除くための
// ものであり、ゴミ箱に居る行は編集対象になりえない(VAL-C14 も除外していない)。
func (s *service) CheckDuplicate(ctx context.Context, input CheckDuplicateInput) (*CheckDuplicateResult, error) {
	hash := CalcRecipeHash(input.Steps)

	key := validation.DuplicateKey{
		CharacterID:    input.CharacterID,
		StarterMoveID:  input.StarterMoveID,
		Position:       input.Position,
		OpponentStance: input.OpponentStance,
		HitType:        input.HitType,
		OpponentSize:   input.OpponentSize,
		StarterMeaty:   input.StarterMeaty,
	}

	candidates, err := s.validDeps.ComboRepo.FindActivePublishedDuplicates(ctx, key)
	if err != nil {
		return nil, fmt.Errorf("find duplicates: %w", err)
	}

	// ★0 件でも nil ではなく空スライスを返す。API 層が JSON の空配列として出すためである
	//   (M23-09 §4.1-1＝画面は length で分岐する。キーの有無で分岐させない)。
	result := &CheckDuplicateResult{
		Duplicates:        make([]DuplicateInfo, 0),
		DeletedDuplicates: make([]model.ComboRef, 0),
	}
	for _, c := range candidates {
		if c.RecipeHash == hash {
			if input.ExcludeComboID != nil && c.ID == *input.ExcludeComboID {
				continue
			}
			result.Duplicates = append(result.Duplicates, DuplicateInfo{
				ID:             c.ID,
				CharacterID:    input.CharacterID,
				StarterMoveID:  input.StarterMoveID,
				Position:       input.Position,
				OpponentStance: input.OpponentStance,
				HitType:        input.HitType,
				OpponentSize:   input.OpponentSize,
				StarterMeaty:   input.StarterMeaty,
				StepCount:      c.StepCount,
				Memo:           c.Memo,
			})
		}
	}

	deletedRefs, err := s.findDeletedDuplicateRefsByKey(ctx, comborepo.DuplicateKey{
		CharacterID:    input.CharacterID,
		StarterMoveID:  input.StarterMoveID,
		Position:       input.Position,
		OpponentStance: input.OpponentStance,
		HitType:        input.HitType,
		OpponentSize:   input.OpponentSize,
		StarterMeaty:   input.StarterMeaty,
	})
	if err != nil {
		return nil, fmt.Errorf("find deleted duplicates: %w", err)
	}
	result.DeletedDuplicates = append(result.DeletedDuplicates,
		validation.ToComboRefs(validation.MatchDuplicatesByRecipeHash(hash, deletedRefs))...)

	return result, nil
}

// ---------------------------------------------------------------------------
// 内部ヘルパ: CreateInput → model.Combo + steps
// ---------------------------------------------------------------------------

// normalizePositionAndMass は始動位置の 2 表現(マス数と区分)を整合させる(M28-02a §2.4)。
//
// ★★保存する正本はマス数だが、区分(combos.position)も列として残っている
// —— 重複判定キーの 1 項であり、6 か所の SQL 述語が直接比較するためである。
// ⇒ 2 つがずれた状態を DB へ入れない。ずれると「一覧に出る区分」と
//
//	「重複判定に使われる区分」が食い違い、しかもエラーにならない。
//
// 規則は 3 つだけである。
//
//	マス数あり            … ★マス数が勝つ。区分を導出して上書きする
//	マス数なし・区分あり  … 区分の代表値をマス数へ入れる
//	                        ★既存のエディタはこの経路を通る ⇒ 現行画面は無改修で動く
//	どちらも無し          … 両方 NULL(不問)
//
// ★値域外のマス数はここでは弾かない。★弾くのは validation 層(validatePositionMassRange・
// ERROR / 400)であり、最後の砦として DB の CHECK が在る。CSV 取込は csvcore 側で見る。
// ⇒ 本関数は「整合させる」だけを持ち、値域は持たない
// (ここで黙って丸めると、利用者の入力ミスが「それらしい値」になって残る)。
// ★★区分が未知の値のときはマス数を入れない —— 代表値が定義できないためである。
// 区分そのものは既存どおり verbatim で通す(position に値域検証は無い＝既存挙動)。
//
// ★★呼ぶのは Create と UpdateWithKeyChange の入口である。重複判定より前に呼ぶこと
// —— 判定は input.Position を直接読む箇所が 3 つあり、正規化前に走ると
// 「マス数から導いた区分」ではなく「送られてきた区分」で重複を見てしまう。
func normalizePositionAndMass(input *CreateInput) {
	if input.StartPositionMass != nil {
		if code, ok := model.PositionFromMass(*input.StartPositionMass); ok {
			input.Position = &code
		}
		return
	}
	// ★補完の半分は representativeMassFor が持つ(M37-05)。ここで規則を書き直さない。
	if mass := representativeMassFor(input.Position, input.StartPositionMass); mass != nil {
		input.StartPositionMass = mass
	}
}

// representativeMassFor は「マス数が無いとき、区分の代表値を返す」半分だけを持つ
// (M37-05 / D-864。normalizePositionAndMass から切り出したもの)。
//
// ★★本関数は値を返すだけで代入しない。⇒ 代入は呼び出し側が行う。
//
// ★★★導出の半分(マス数 → 区分)は持たない —— PATCH 経路が要るのは補完だけだからである
// (指示書 §0.3)。position は重複判定キーであり、PATCH で動かすと
// 「識別キーが変わらない編集」という同経路の契約そのものが嘘になる。
//
// ★目指す不変条件は 1 行である: start_position_mass IS NULL ⇔ position = 不問。
//
// ★★★ただし PATCH で閉じるのは片方向だけである —— 「区分あり ⇒ マス数が入る」は
// 本関数が守るが、「マス数あり ⇒ 区分が決まっている」は守らない。
// ⇒ position が不問の行へ PATCH でマス数だけを送ると、position は NULL のまま値が入る。
// ★逆向きを閉じているのは (a) 画面が positionFromMass で区分を導出すること
// (b) 区分が変われば hasKeyChanges が PUT へ振り分けること —— の 2 つであり、
// API を直接叩く経路は射程外である(指示書 §0.4 / §7-2＝別の裁定が要る)。
//
// ★埋めないときは nil を返す。埋めない場合は 3 つ:
//
//	マス数が既に在る … 上書きしない(利用者の値が勝つ)
//	position が不問  … 代表値が定義されていない(nil。★NULL のままが正しい状態である)
//	未知の区分       … 同上。代表値表に無い
//
// ★★carry_distance_mass には使わない —— 運び量は区分を持たず、代表値という概念が
// 存在しない(D-731 不変条件 2)。★名前が似ているだけである(指示書 §4.3)。
func representativeMassFor(position *string, mass *int) *int {
	if mass != nil || position == nil {
		return nil
	}
	m, ok := model.RepresentativeMassOf(*position)
	if !ok {
		return nil
	}
	return &m
}

// fillStartPositionMassForPatch は PATCH(UpdateMetadata)の結果としてマス数が NULL に
// なるとき、DB 上の区分の代表値で埋める(M37-05 / D-864)。
//
// ★★★position は 1 バイトも書かない —— UpdateMetadataInput は Position 欄を持たない
// (repository.UpdateMetadataInput)。⇒ 構造的に不可能である。
// ★★carry_distance_mass も触らない(指示書 §0.5 / §4.3)。運び量の NULL は正常な状態である。
//
// ★「更新後のマス数」は 2 通りの入力から決まる。両方を含めること(指示書 §2.2-1):
//
//	present + 値   … 送られてきた値       ⇒ 埋めない
//	present + nil  … 明示クリア           ⇒ 埋める対象
//	キー不在       … DB の現在値のまま    ⇒ それが NULL なら埋める対象
//
// ★★帰結を承知して作ってある: メモだけを直す PATCH でも、元が NULL で position が
// 区分なら代表値が入る。⇒ これは意図した形である(D-864)。PUT は着手前からそう
// 振る舞っており(normalizePositionAndMass)、本関数はそこへ寄せるものである。
//
// ★★★呼ぶ位置＝検証より後、repo.UpdateMetadata の直前である。
// ⇒ 埋める値は必ず 0〜160 のため VAL-RANGE には当たらず、start_position_mass は
// requiredPublishedFields に無いため VAL-C15 とも無関係であり、現状は順序が効かない。
// ★★将来 start_position_mass が本登録の必須欄になるか、相関検証の対象になったら
// 順序が効き始める —— そのときは検証より前へ移すこと(検証が「保存される姿」を
// 見ないと、埋めれば通る入力を誤って咎める)。
func fillStartPositionMassForPatch(current *model.Combo, input *UpdateMetadataInput) {
	if current == nil || input == nil {
		return
	}
	after := current.StartPositionMass
	if input.StartPositionMass.Present {
		after = input.StartPositionMass.Value
	}
	if mass := representativeMassFor(current.Position, after); mass != nil {
		input.StartPositionMass = comborepo.Some(*mass)
	}
}

func buildComboFromInput(input CreateInput) (*model.Combo, []model.ComboStep) {
	combo := &model.Combo{
		CharacterID:           input.CharacterID,
		IsDraft:               input.IsDraft,
		Damage:                input.Damage,
		StarterMoveID:         input.StarterMoveID,
		Position:              input.Position,
		StartPositionMass:     input.StartPositionMass,
		CarryDistanceMass:     input.CarryDistanceMass,
		OpponentStance:        input.OpponentStance,
		HitType:               input.HitType,
		OpponentSize:          input.OpponentSize,
		StarterMeaty:          input.StarterMeaty,
		DriveAvailableAtStart: input.DriveAvailableAtStart,
		SAAvailableAtStart:    input.SAAvailableAtStart,
		DriveDamage:           input.DriveDamage,
		SAGaugeConsumed:       input.SAGaugeConsumed,
		DriveGaugeConsumed:    input.DriveGaugeConsumed,
		KnockdownAdvantage:    input.KnockdownAdvantage,
		OkiVerified:           input.OkiVerified,
		Memo:                  input.Memo,
		Situation:             input.Situation,
		Link:                  input.Link,
		VideoPath:             input.VideoPath,
		ImagePath:             input.ImagePath,
		OkiOptions:            input.OkiOptions,
	}
	return combo, input.Steps
}

// ===========================================================================
// バリデーション層 Dependencies の素朴な実装
// ===========================================================================

// 補助: バリデーション層が要求する 3 つのインタフェースを repository 経由で満たすアダプタ群を、
// 本パッケージ外(cmd/tacpendium/wiring.go)で組立てやすいように補助型を提供する。

// ComboDuplicateAdapter は repository.Repository を validation.ComboDuplicateChecker として
// 機能させるアダプタ。FindActivePublishedDuplicates の中で recipe_hash の計算を行う。
type ComboDuplicateAdapter struct {
	Repo comborepo.Repository

	// Tx は判定を行うトランザクション。nil なら *sql.DB 直読み(M24-11 / CHANGE-136)。
	//
	// ★★なぜ構造体に持つのか———————————————————————————————————
	// validation パッケージは database/sql を import しない DB 非依存の層である
	// (Dependencies がインタフェースだけで組まれているのはそのため)。判定の
	// トランザクション境界のためにその層を database/sql へ結び付けるのは、本サブの
	// 射程に対して代償が大きい。⇒ tx はアダプタ側が握り、validation の署名は変えない。
	//
	// ★D-360 の規約(「署名が *sql.Tx を取るなら、その tx を読みにも使うこと。
	// 使わないなら取らないこと」)には抵触しない——同規約が戒めているのは
	// 「tx を受け取りながら読みに使わない」形である。本フィールドは候補抽出と
	// steps 取得の両方に使われる。
	//
	// ★nil のまま使う経路が正当に在る: 保存前チェック(POST /api/combos/check-duplicate)は
	// 何も書かないためトランザクションを開かない。
	Tx *sql.Tx
}

// WithTx は tx を束ねた複製を返す。元のアダプタは変更しない。
//
// ★登録経路は BeginTx のあとにこれを呼び、判定を同じトランザクションの内側で行う。
func (a *ComboDuplicateAdapter) WithTx(tx *sql.Tx) *ComboDuplicateAdapter {
	return &ComboDuplicateAdapter{Repo: a.Repo, Tx: tx}
}

// FindActivePublishedDuplicates は同一キーの published コンボを取得し、各候補の steps を
// バルク取得して recipe_hash を計算した DuplicateCandidate を返す(SUPP-001 §2.2 文字通り解釈)。
//
// 引数の `validation.DuplicateKey` を `comborepo.DuplicateKey` に変換してリポジトリ層へ渡す。
// 両者は同じ 7 フィールド構造体だが、層独立性のため意図的に別パッケージで定義されている
// (M1-03 機械レビュー指摘・高優先の対応)。
func (a *ComboDuplicateAdapter) FindActivePublishedDuplicates(ctx context.Context, key validation.DuplicateKey) ([]validation.DuplicateCandidate, error) {
	repoKey := comborepo.DuplicateKey{
		CharacterID:    key.CharacterID,
		StarterMoveID:  key.StarterMoveID,
		Position:       key.Position,
		OpponentStance: key.OpponentStance,
		HitType:        key.HitType,
		OpponentSize:   key.OpponentSize,
		StarterMeaty:   key.StarterMeaty,
	}
	candidates, err := a.Repo.FindActiveByDuplicateKey(ctx, a.Tx, repoKey)
	if err != nil {
		return nil, err
	}
	if len(candidates) == 0 {
		return nil, nil
	}

	stepsByID, err := a.stepsForCandidates(ctx, candidates)
	if err != nil {
		return nil, err
	}

	results := make([]validation.DuplicateCandidate, 0, len(candidates))
	for _, c := range candidates {
		hash := CalcRecipeHash(stepsByID[c.ID])
		results = append(results, validation.DuplicateCandidate{
			ID:         c.ID,
			RecipeHash: hash,
			StepCount:  c.StepCount,
			Memo:       c.Memo,
		})
	}
	return results, nil
}

// stepsForCandidates は候補の steps を引く。
//
// ★★tx があるときにバルク取得を使わないのは意図である———————————————
// バルク版 FindStepsForCombos は tx を取らない(呼出元が 4 か所あり、いずれも
// トランザクション外である)。ここで *sql.DB 直読みへ落ちると、同じ tx が今まさに
// 書いた行の steps が見えず、判定を tx の内側へ移した意味が消える。
// ⇒ tx があるときは候補ごとに tx 版を引く。候補は判定キー 7 項で絞られた集合であり、
// 実データでは数件である(withRecipeHashesTx が M23-05 で採ったのと同じ判断)。
func (a *ComboDuplicateAdapter) stepsForCandidates(ctx context.Context, candidates []model.Combo) (map[int64][]model.ComboStep, error) {
	if a.Tx == nil {
		ids := make([]int64, len(candidates))
		for i, c := range candidates {
			ids[i] = c.ID
		}
		return a.Repo.FindStepsForCombos(ctx, ids)
	}

	stepsByID := make(map[int64][]model.ComboStep, len(candidates))
	for _, c := range candidates {
		steps, err := a.Repo.FindStepsByComboIDTx(ctx, a.Tx, c.ID)
		if err != nil {
			return nil, fmt.Errorf("find steps for candidate %d: %w", c.ID, err)
		}
		stepsByID[c.ID] = steps
	}
	return stepsByID, nil
}

// isInvalidTagIDErr は ReplaceTagAssociations の誤りが「使えないタグ ID」かを判定する。
//
// ★M57-01 F-03: 主の経路はリポジトリの持ち主の検査(comborepo.ErrTagNotOwned)である。
// 存在しない ID も持ち主の検査で止まるため、FK 制約違反
// (modernc.org/sqlite の "FOREIGN KEY constraint failed"。M3-02 の当初の判定)は
// 検査と挿入の間でタグが消えたときの防壁として残している。
func isInvalidTagIDErr(err error) bool {
	if err == nil {
		return false
	}
	return errors.Is(err, comborepo.ErrTagNotOwned) ||
		strings.Contains(err.Error(), "FOREIGN KEY constraint failed")
}

func intPtrEqual(a, b *int) bool {
	if a == nil && b == nil {
		return true
	}
	if a == nil || b == nil {
		return false
	}
	return *a == *b
}

// 既存のセンチネルが repository 層と同期していることを保証する型チェック
var _ error = ErrNotFound
var _ error = ErrConflict
var _ = errors.Is
