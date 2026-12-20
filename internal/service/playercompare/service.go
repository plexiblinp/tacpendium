// Package playercompare は他プレイヤー比較の記録(M67-01)のビジネスロジックを提供する。
//
// ★記録は利用者ごと(タグと同じ型)。どのメソッドも userID を取り、他の利用者の記録は
// ErrNotFound になる(存在を漏らさない)。
// ★保存は丸ごと(POST ・PUT で中身を一度に送る ・後の保存が勝つ ・版は持たない＝M67-01 §9.4-1)。
// ★保存は生(名前 ・ID をサーバーで隠さない＝D-1425)。
package playercompare

import (
	"context"
	"errors"
	"fmt"
	"sort"
	"strings"
	"unicode/utf8"

	"github.com/plexiblinp/tacpendium/internal/model"
	pcrepo "github.com/plexiblinp/tacpendium/internal/repository/playercompare"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// ErrNotFound は記録が無い(他の利用者の記録を含む)ことを表す。API は 404 not_found へ写す。
var ErrNotFound = errors.New("playercompare: not found")

// 検証コード(M67-01 で設計卓が予約した番号。DES-006 へは設計卓が受理の手番で足す)。
// ★上限の値の正本は internal/model/input_limits.go。字数はコードポイント数で数える。
const (
	// CodePC01Enum は tier(相手ごとに必須)・groupKind(項目ごとに必須)が値域の外であることを表す。
	// ★groupKind は指示書 §4.3 の表に無いが、値域の検査として同じ番号に入れた(M67-01 の as-built。
	//   別の番号を使わない＝指示書 §9.1)。
	CodePC01Enum = "VAL-PC01"
	// CodePC02TextLength は自由入力の欄が 2000 字を超えることを表す。
	CodePC02TextLength = "VAL-PC02"
	// CodePC03Character は自キャラ ・相手キャラが存在しないことを表す。
	CodePC03Character = "VAL-PC03"
	// CodePC04Empty は項目の文 ・軸の名前が空(空白だけを含む)であることを表す。
	CodePC04Empty = "VAL-PC04"
	// CodePC05Count は相手 ・項目 ・軸の数が上限を超えることを表す。
	CodePC05Count = "VAL-PC05"
	// CodePC06AxisValueTarget は評価の targetIndex が無い ・同じ本文の相手の範囲の外 ・同じ軸で重複であることを表す。
	CodePC06AxisValueTarget = "VAL-PC06"
)

// ValidationFailedError は検証の結果を error として返す。API は 400 validation_failed へ写す。
type ValidationFailedError struct {
	Result validation.ValidationResult
}

func (e *ValidationFailedError) Error() string {
	return "playercompare: validation failed"
}

// CharacterReader は VAL-PC03 用のキャラ存在確認インタフェース。
type CharacterReader interface {
	ExistsByID(ctx context.Context, id int64) (bool, error)
}

// Service は他プレイヤー比較の記録の操作を提供する。
type Service interface {
	// List は利用者の記録の一覧(新しい順)と全件数を返す。
	List(ctx context.Context, userID int64, f pcrepo.ListFilter) (*model.PlayerCompareSessionList, error)
	// Get は記録 1 件の全部を返す。
	Get(ctx context.Context, userID, id int64) (*model.PlayerCompareSession, error)
	// Create は記録を作り、作った記録の全部を返す。
	Create(ctx context.Context, userID int64, in model.PlayerCompareSessionInput) (*model.PlayerCompareSession, error)
	// Replace は記録の中身を丸ごと置き換え、置き換えた後の全部を返す。
	Replace(ctx context.Context, userID, id int64, in model.PlayerCompareSessionInput) (*model.PlayerCompareSession, error)
	// Delete は記録を物理削除する。
	Delete(ctx context.Context, userID, id int64) error
}

type service struct {
	repo       pcrepo.Repository
	characters CharacterReader
}

// New はサービスを構築する。characters は VAL-PC03 に使う(nil なら作る ・保存する操作が誤りを返す)。
func New(repo pcrepo.Repository, characters CharacterReader) Service {
	return &service{repo: repo, characters: characters}
}

func (s *service) List(ctx context.Context, userID int64, f pcrepo.ListFilter) (*model.PlayerCompareSessionList, error) {
	items, err := s.repo.List(ctx, userID, f)
	if err != nil {
		return nil, fmt.Errorf("list player compare sessions: %w", err)
	}
	total, err := s.repo.Count(ctx, userID, f)
	if err != nil {
		return nil, fmt.Errorf("count player compare sessions: %w", err)
	}
	return &model.PlayerCompareSessionList{Items: items, Count: len(items), Total: total}, nil
}

func (s *service) Get(ctx context.Context, userID, id int64) (*model.PlayerCompareSession, error) {
	sess, err := s.repo.Get(ctx, userID, id)
	if errors.Is(err, pcrepo.ErrNotFound) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, fmt.Errorf("get player compare session: %w", err)
	}
	return sess, nil
}

func (s *service) Create(ctx context.Context, userID int64, in model.PlayerCompareSessionInput) (*model.PlayerCompareSession, error) {
	norm, err := s.prepare(ctx, in)
	if err != nil {
		return nil, err
	}
	id, err := s.repo.Create(ctx, userID, norm)
	if err != nil {
		return nil, fmt.Errorf("create player compare session: %w", err)
	}
	return s.Get(ctx, userID, id)
}

func (s *service) Replace(ctx context.Context, userID, id int64, in model.PlayerCompareSessionInput) (*model.PlayerCompareSession, error) {
	norm, err := s.prepare(ctx, in)
	if err != nil {
		return nil, err
	}
	if err := s.repo.Replace(ctx, userID, id, norm); err != nil {
		if errors.Is(err, pcrepo.ErrNotFound) {
			return nil, ErrNotFound
		}
		return nil, fmt.Errorf("replace player compare session: %w", err)
	}
	return s.Get(ctx, userID, id)
}

func (s *service) Delete(ctx context.Context, userID, id int64) error {
	if err := s.repo.Delete(ctx, userID, id); err != nil {
		if errors.Is(err, pcrepo.ErrNotFound) {
			return ErrNotFound
		}
		return fmt.Errorf("delete player compare session: %w", err)
	}
	return nil
}

// prepare は本文を検査し(VAL-PC01〜06)、保存の形へ正規化して返す。
// 検査で ERROR があれば *ValidationFailedError を返す。
func (s *service) prepare(ctx context.Context, in model.PlayerCompareSessionInput) (model.PlayerCompareSessionInput, error) {
	var result validation.ValidationResult
	if err := s.validate(ctx, &result, in); err != nil {
		return model.PlayerCompareSessionInput{}, err
	}
	if result.HasError() {
		return model.PlayerCompareSessionInput{}, &ValidationFailedError{Result: result}
	}
	return normalize(in), nil
}

// validate は本文を検査する。戻り値の error は検査そのものの失敗(キャラの存在確認の失敗等)だけ。
//
// ★件数(VAL-PC05)を先に見て、超えていればほかを見ずに返す(大きすぎる本文を走査しない＝DoS 避け)。
func (s *service) validate(ctx context.Context, result *validation.ValidationResult, in model.PlayerCompareSessionInput) error {
	validateCounts(result, in)
	if result.HasError() {
		return nil
	}

	for _, f := range []struct {
		field string
		value *string
		label string
	}{
		{"title", in.Title, "題"},
		{"opponentCategory", in.OpponentCategory, "相手のカテゴリ"},
		{"selfState", in.SelfState, "当時の自分の状態"},
	} {
		checkLength(result, f.field, f.label, f.value)
	}

	if err := s.validateCharacter(ctx, result, "selfCharacterId", "自キャラ", in.SelfCharacterID); err != nil {
		return err
	}
	if err := s.validateCharacter(ctx, result, "opponentCharacterId", "相手キャラ", in.OpponentCharacterID); err != nil {
		return err
	}

	for i, t := range in.Targets {
		prefix := fmt.Sprintf("targets[%d]", i)
		if _, ok := model.PlayerCompareTierRank(t.Tier); !ok {
			result.AddError(CodePC01Enum, prefix+".tier",
				fmt.Sprintf("Tier は %s のいずれかである必要があります(現在: %q)", strings.Join(model.PlayerCompareTiers, " ・"), t.Tier))
		}
		checkLength(result, prefix+".name", "相手の名前", t.Name)
		checkLength(result, prefix+".externalId", "相手の ID", t.ExternalID)
		checkLength(result, prefix+".state", "相手の状態", t.State)
		for j, it := range t.Items {
			ip := fmt.Sprintf("%s.items[%d]", prefix, j)
			if _, ok := model.PlayerCompareGroupRank(it.GroupKind); !ok {
				result.AddError(CodePC01Enum, ip+".groupKind",
					fmt.Sprintf("項目のグループは %s のいずれかである必要があります(現在: %q)", strings.Join(model.PlayerCompareGroups, " ・"), it.GroupKind))
			}
			if strings.TrimSpace(it.Text) == "" {
				result.AddError(CodePC04Empty, ip+".text", "項目の文は空にできません")
			} else {
				text := it.Text
				checkLength(result, ip+".text", "項目の文", &text)
			}
		}
	}

	for i, a := range in.Axes {
		ap := fmt.Sprintf("axes[%d]", i)
		if strings.TrimSpace(a.Name) == "" {
			result.AddError(CodePC04Empty, ap+".name", "軸の名前は空にできません")
		} else {
			name := a.Name
			checkLength(result, ap+".name", "軸の名前", &name)
		}
		seen := map[int]bool{}
		for j, v := range a.Values {
			vp := fmt.Sprintf("%s.values[%d]", ap, j)
			switch {
			case v.TargetIndex == nil:
				result.AddError(CodePC06AxisValueTarget, vp+".targetIndex", "評価の targetIndex は必須です")
			case *v.TargetIndex < 0 || *v.TargetIndex >= len(in.Targets):
				result.AddError(CodePC06AxisValueTarget, vp+".targetIndex",
					fmt.Sprintf("評価の targetIndex は同じ記録の相手(0〜%d)を指す必要があります(現在: %d)", len(in.Targets)-1, *v.TargetIndex))
			case seen[*v.TargetIndex]:
				result.AddError(CodePC06AxisValueTarget, vp+".targetIndex",
					fmt.Sprintf("同じ軸で同じ相手(targetIndex=%d)の評価が重複しています", *v.TargetIndex))
			default:
				seen[*v.TargetIndex] = true
			}
			checkLength(result, vp+".text", "評価の文", v.Text)
		}
	}
	return nil
}

// validateCounts は VAL-PC05(相手 ・1 人の 1 グループの項目 ・軸の数)を見る。
func validateCounts(result *validation.ValidationResult, in model.PlayerCompareSessionInput) {
	if n := len(in.Targets); n > model.MaxPlayerCompareTargets {
		result.AddError(CodePC05Count, "targets",
			fmt.Sprintf("相手は %d 人以内である必要があります(現在: %d)", model.MaxPlayerCompareTargets, n))
	}
	if n := len(in.Axes); n > model.MaxPlayerCompareAxes {
		result.AddError(CodePC05Count, "axes",
			fmt.Sprintf("軸は %d 本以内である必要があります(現在: %d)", model.MaxPlayerCompareAxes, n))
	}
	if result.HasError() {
		return
	}
	for i, t := range in.Targets {
		perGroup := map[string]int{}
		for _, it := range t.Items {
			perGroup[it.GroupKind]++
		}
		// ★値域の外のグループも数える(数え漏れで上限を素通りさせない)。表示の順は正典の順 → それ以外。
		for _, g := range append(append([]string{}, model.PlayerCompareGroups...), otherGroups(perGroup)...) {
			if n := perGroup[g]; n > model.MaxPlayerCompareItemsPerGroup {
				result.AddError(CodePC05Count, fmt.Sprintf("targets[%d].items", i),
					fmt.Sprintf("項目は 1 グループにつき %d 件以内である必要があります(グループ %q: %d 件)", model.MaxPlayerCompareItemsPerGroup, g, n))
			}
		}
	}
}

// otherGroups は値域の外のグループの名前を、決まった順(辞書順)で返す。
// ★map の走査順のままにすると issues[] の順が実行ごとに揺れる(レビュー 中-2)。
func otherGroups(perGroup map[string]int) []string {
	var out []string
	for g := range perGroup {
		if _, ok := model.PlayerCompareGroupRank(g); !ok {
			out = append(out, g)
		}
	}
	sort.Strings(out)
	return out
}

func (s *service) validateCharacter(ctx context.Context, result *validation.ValidationResult, field, label string, id *int64) error {
	if id == nil {
		return nil
	}
	if *id <= 0 {
		result.AddError(CodePC03Character, field, fmt.Sprintf("%sが存在しません(id=%d)", label, *id))
		return nil
	}
	if s.characters == nil {
		return errors.New("playercompare: no character reader")
	}
	ok, err := s.characters.ExistsByID(ctx, *id)
	if err != nil {
		return fmt.Errorf("check character %d: %w", *id, err)
	}
	if !ok {
		result.AddError(CodePC03Character, field, fmt.Sprintf("%sが存在しません(id=%d)", label, *id))
	}
	return nil
}

// checkLength は VAL-PC02(2000 字)を見る。nil は見ない。
func checkLength(result *validation.ValidationResult, field, label string, v *string) {
	if v == nil {
		return
	}
	if n := utf8.RuneCountInString(*v); n > model.MaxPlayerCompareTextLength {
		result.AddError(CodePC02TextLength, field,
			fmt.Sprintf("%sは %d 字以内である必要があります(現在: %d)", label, model.MaxPlayerCompareTextLength, n))
	}
}

// normalize は検査の済んだ本文を保存の形へ整える。
//
//   - 任意の文字列の欄(題 ・カテゴリ ・状態 ・相手の名前 ・ID ・状態)の空文字は NULL にする(推測：M67-01 の Plan)
//   - 評価の文が NULL ・空文字なら行を持たない(空のセル＝行が無い)
//   - 項目の文 ・軸の名前はそのまま(空白の剥がしもしない＝保存は生)
func normalize(in model.PlayerCompareSessionInput) model.PlayerCompareSessionInput {
	out := model.PlayerCompareSessionInput{
		Title:               emptyToNil(in.Title),
		SelfCharacterID:     in.SelfCharacterID,
		OpponentCharacterID: in.OpponentCharacterID,
		OpponentCategory:    emptyToNil(in.OpponentCategory),
		SelfState:           emptyToNil(in.SelfState),
		Targets:             make([]model.PlayerCompareTargetInput, 0, len(in.Targets)),
		Axes:                make([]model.PlayerCompareAxisInput, 0, len(in.Axes)),
	}
	for _, t := range in.Targets {
		items := make([]model.PlayerCompareItemInput, len(t.Items))
		copy(items, t.Items)
		out.Targets = append(out.Targets, model.PlayerCompareTargetInput{
			Tier:       t.Tier,
			Name:       emptyToNil(t.Name),
			ExternalID: emptyToNil(t.ExternalID),
			State:      emptyToNil(t.State),
			Items:      items,
		})
	}
	for _, a := range in.Axes {
		values := []model.PlayerCompareAxisValueInput{}
		for _, v := range a.Values {
			if v.Text == nil || *v.Text == "" {
				continue
			}
			values = append(values, v)
		}
		out.Axes = append(out.Axes, model.PlayerCompareAxisInput{Name: a.Name, Values: values})
	}
	return out
}

func emptyToNil(v *string) *string {
	if v == nil || *v == "" {
		return nil
	}
	return v
}
