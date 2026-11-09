package punishfinder

import (
	"context"
	"fmt"
	"sort"
	"strings"

	"github.com/plexiblinp/tacpendium/internal/model"
	"github.com/plexiblinp/tacpendium/internal/repository/combo"
	"github.com/plexiblinp/tacpendium/internal/repository/punish"
)

type verdictKey struct {
	opponentMoveID int64
	starterMoveID  int64
}

type comboPunishKey struct {
	comboID        int64
	opponentMoveID int64
}

// Scan は 3 階層ツリー(成立レーン)と手動確認レーンを算出して返す。
// 未 seed・不存在 ID は空ツリー(ListMovesForScan が空を返すため自然に空になる＝200+空)。
func (s *service) Scan(ctx context.Context, p ScanParams) (*Tree, error) {
	if !guardTypeWhitelist[p.GuardType] {
		return nil, ErrInvalidGuardType
	}
	tree := &Tree{
		SelfCharacterID:     p.SelfCharacterID,
		OpponentCharacterID: p.OpponentCharacterID,
		GuardType:           p.GuardType,
		Nodes:               []OpponentMoveNode{},
		ManualReviewNodes:   []ManualReviewNode{},
	}

	in, err := s.loadScanInputs(ctx, p)
	if err != nil {
		return nil, err
	}

	// pass 1: 相手技を分類し、成立レーンの始動技ノード骨格を組む。
	accepted, starterIDSet := s.classifyOpponentMoves(p.GuardType, in, tree)

	// pass 2: 孫コンボ(と、レーンの照合に使うそのレシピ)を 2 回のクエリで取得し、始動技ノードへ割り当てる。
	if len(starterIDSet) > 0 {
		if err := s.attachCombos(ctx, p, accepted, starterIDSet); err != nil {
			return nil, err
		}
	}

	for _, node := range accepted {
		tree.Nodes = append(tree.Nodes, *node)
	}
	return tree, nil
}

// scanInputs は走査の前に読み取る材料(相手技 ・自技 ・移動の合計 ・隠した相手技 ・始動技の検証結果 ・
// 登録済みの確定反撃)をまとめたものである。
type scanInputs struct {
	oppMoves      []punish.ScanMove
	selfMoves     []punish.ScanMove
	totals        punish.MovementTotals
	pruned        map[int64]bool
	verdictIdx    map[verdictKey]punish.StarterVerdict
	registeredIdx map[int64][]RegisteredComboNode
}

// loadScanInputs は走査の材料を読み取る。読み取りの順と誤りの文言は golden が凍結しており、変えると赤になる
// (意図した変更なら期待値を更新する)。
func (s *service) loadScanInputs(ctx context.Context, p ScanParams) (scanInputs, error) {
	var in scanInputs
	oppMoves, err := s.repo.ListMovesForScan(ctx, p.OpponentCharacterID)
	if err != nil {
		return in, fmt.Errorf("list opponent moves: %w", err)
	}
	selfMoves, err := s.repo.ListMovesForScan(ctx, p.SelfCharacterID)
	if err != nil {
		return in, fmt.Errorf("list self moves: %w", err)
	}
	totals, err := s.repo.GetMovementTotals(ctx, p.SelfCharacterID)
	if err != nil {
		return in, fmt.Errorf("get movement totals: %w", err)
	}
	pruned, err := s.repo.ListPrunedMoveIDs(ctx, p.SelfCharacterID)
	if err != nil {
		return in, fmt.Errorf("list pruned: %w", err)
	}
	verdicts, err := s.repo.ListStarterVerdicts(ctx, p.SelfCharacterID)
	if err != nil {
		return in, fmt.Errorf("list starter verdicts: %w", err)
	}
	verdictIdx := make(map[verdictKey]punish.StarterVerdict, len(verdicts))
	for _, v := range verdicts {
		verdictIdx[verdictKey{v.OpponentMoveID, v.StarterMoveID}] = v
	}
	// 手動確認レーンに載せる既登録の確定反撃(§4.5)。
	// curation では絞らない(curation は「使う」画面の表示制御であり、探す画面では
	// 登録済みの事実をそのまま見せる)。hit_type でも絞らない(タブは走査の判定根拠であって、
	// 手動登録された反撃の区分ではないため。絞ると登録済みが黙って消える)。
	registered, err := s.repo.ListPunishEntries(ctx, punish.PunishEntryFilter{
		SelfCharacterID:     p.SelfCharacterID,
		OpponentCharacterID: &p.OpponentCharacterID,
	})
	if err != nil {
		return in, fmt.Errorf("list registered punishes: %w", err)
	}
	return scanInputs{
		oppMoves:      oppMoves,
		selfMoves:     selfMoves,
		totals:        totals,
		pruned:        pruned,
		verdictIdx:    verdictIdx,
		registeredIdx: s.registeredByOpponentMove(registered),
	}, nil
}

// registeredByOpponentMove は登録済みの確定反撃を相手技 id ごとに、手動確認レーンのノードの形で束ねる。
// 束の中の順は読み取った順のままである。
func (s *service) registeredByOpponentMove(registered []punish.PunishEntry) map[int64][]RegisteredComboNode {
	registeredIdx := make(map[int64][]RegisteredComboNode)
	for _, e := range registered {
		registeredIdx[e.OpponentMoveID] = append(registeredIdx[e.OpponentMoveID], RegisteredComboNode{
			ComboID:           e.ComboID,
			Damage:            e.Damage,
			StepCount:         e.StepCount,
			HitType:           e.HitType,
			StarterMoveCode:   e.StarterMoveCode,
			StarterMoveNameJa: e.StarterMoveNameJa,
			Note:              e.Note,
			Recipe:            s.defaultRecipe(e.RecipeCache),
		})
	}
	return registeredIdx
}

// classifyOpponentMoves は pass 1 である。相手技を順に分類し、手動確認レーンに回すものは tree へ足し、
// 始動技が成立するものは成立レーンのノード骨格として返す。あわせて、成立した始動技の id 集合を返す。
func (s *service) classifyOpponentMoves(guardType string, in scanInputs, tree *Tree) ([]*OpponentMoveNode, map[int64]bool) {
	starterIDSet := make(map[int64]bool)
	accepted := make([]*OpponentMoveNode, 0)
	for _, om := range in.oppMoves {
		adv, reason, candidate := classifyOpponentMove(om, guardType, in.pruned)
		if reason != "" {
			tree.ManualReviewNodes = append(tree.ManualReviewNodes, manualNode(om, reason, in.registeredIdx[om.ID]))
			continue
		}
		if !candidate {
			continue
		}

		starters := s.buildStarters(in.selfMoves, adv, in.totals, om.ID, in.verdictIdx)
		if len(starters) == 0 {
			continue // 候補なし(正常)
		}
		for i := range starters {
			starterIDSet[starters[i].MoveID] = true
		}
		accepted = append(accepted, &OpponentMoveNode{
			MoveID:    om.ID,
			Code:      om.Code,
			NameJa:    om.NameJa,
			Advantage: adv,
			Starters:  starters,
		})
	}
	return accepted, starterIDSet
}

// classifyOpponentMove は相手技 1 つを除外規則(a〜h)で分類する。戻り値は 3 通りのどれかである。
//   - reason が空でない: 手動確認レーンに回す(reason はその理由コード)
//   - candidate が true: 有利 adv で始動技を探す
//   - どちらでもない: 画面に出さない
//
// ★規則を見る順に意味がある(同じ技が複数の規則に当たると、先に見た規則が勝つ)。並べ替えないこと。
func classifyOpponentMove(om punish.ScanMove, guardType string, pruned map[int64]bool) (adv int, reason string, candidate bool) {
	// 反撃対象外(移動 system move・空中攻撃)は完全除外(手動確認レーンにも出さない)。
	// 前入力・後ろ入力・微歩き・ダッシュ・ジャンプ・ジャンプ攻撃はガード/ジャストパリィ後の
	// 確定反撃の対象にならない(開発者確定 2026-07-24)。
	if isNonPunishableTarget(om) {
		return 0, "", false
	}
	// a: damage=0 は完全除外(画面に出さない)。
	if om.Damage != nil && *om.Damage == 0 {
		return 0, "", false
	}
	// g: pruning 済みは候補から除外(解除で復帰)。
	if pruned[om.ID] {
		return 0, "", false
	}
	// b: damage IS NULL は手動確認(0 と NULL は意味が違う＝黙って落とさない)。
	if om.Damage == nil {
		return 0, model.PunishReasonUnknownDamage, false
	}
	// c: 飛び道具は手動確認(距離依存)。
	if om.IsProjectile {
		return 0, model.PunishReasonDistanceDependent, false
	}
	// d/e/f: 有利フレームの算出。算出不能・不定は手動確認。
	switch guardType {
	case model.PunishGuardTypeBlock:
		if om.OnBlock == nil { // d
			return 0, model.PunishReasonDataMissing, false
		}
		adv = -(*om.OnBlock)
	case model.PunishGuardTypeJustParry:
		// ★JP タブからだけ外す技(M31-04)。手動確認レーンにも出さない ——
		//   「取り扱わなくてもいい」であって「判断を人に回す」ではないため。
		//   ブロックタブでは通常どおり走査される(上の case を通る)。
		if justParryExcludedCodes[om.Code] {
			return 0, "", false
		}
		if om.Recovery == nil { // e
			return 0, model.PunishReasonDataMissing, false
		}
		if *om.Recovery == 0 { // f(is_projectile は上で除外済み)
			return 0, model.PunishReasonZeroRecovery, false
		}
		adv = *om.Recovery
	}
	// h: 有利 <= 0 は候補なし(正常・出さない)。
	if adv <= 0 {
		return 0, "", false
	}
	return adv, "", true
}

// comboIndex は pass 2 が孫コンボを始動技ノードへ割り当てるのに使う索引である。
type comboIndex struct {
	byStarter           map[int64][]*model.Combo
	stepsByCombo        map[int64][]model.ComboStep
	adoptedSet          map[comboPunishKey]bool
	materializedBaseIDs map[int64]bool
	otherTab            map[string]bool
}

// attachCombos は pass 2 である。孫コンボの索引を読み取り、成立レーンの各始動技ノードへ孫コンボを付ける。
func (s *service) attachCombos(ctx context.Context, p ScanParams, accepted []*OpponentMoveNode, starterIDSet map[int64]bool) error {
	idx, err := s.loadComboIndex(ctx, p, starterIDSet)
	if err != nil {
		return err
	}
	for _, node := range accepted {
		for si := range node.Starters {
			st := &node.Starters[si]
			st.Combos = append(st.Combos, s.comboNodesFor(st, node.MoveID, idx)...)
		}
	}
	return nil
}

// loadComboIndex は孫コンボと、そのレシピ ・採用済みの組 ・作成済みの基底を読み取る。
// 読み取りの順と誤りの文言は golden が凍結しており、変えると赤になる(意図した変更なら期待値を更新する)。
func (s *service) loadComboIndex(ctx context.Context, p ScanParams, starterIDSet map[int64]bool) (comboIndex, error) {
	var idx comboIndex
	ids := sortedInt64Keys(starterIDSet)
	combos, err := s.combos.List(ctx, combo.ListFilter{CharacterID: &p.SelfCharacterID, StarterMoveIDs: ids})
	if err != nil {
		return idx, fmt.Errorf("list combos by starter: %w", err)
	}
	byStarter := make(map[int64][]*model.Combo)
	comboIDs := make([]int64, 0, len(combos))
	for _, c := range combos {
		if c.StarterMoveID != nil {
			byStarter[*c.StarterMoveID] = append(byStarter[*c.StarterMoveID], c)
			comboIDs = append(comboIDs, c.ID)
		}
	}
	stepsByCombo, err := s.combos.FindStepsForCombos(ctx, comboIDs)
	if err != nil {
		return idx, fmt.Errorf("find steps for combos: %w", err)
	}
	adopted, err := s.repo.ListAdoptedComboPunishes(ctx, p.SelfCharacterID)
	if err != nil {
		return idx, fmt.Errorf("list adopted: %w", err)
	}
	adoptedSet := make(map[comboPunishKey]bool, len(adopted))
	for _, k := range adopted {
		adoptedSet[comboPunishKey{k.ComboID, k.OpponentMoveID}] = true
	}
	// ★M43-09: このタブの区分の PC 版だけを「作成済み」に数える。⇒ ガード版しか無い基底でも、
	//   ジャストパリィのタブでは変換ボタンが出る(逆も同じ)。guard は走査の入口(Scan の冒頭)で許容値を確かめ済み。
	// ★M43-12: タブの区分は 2 値(通常始動 ／ インパクト始動)。どちらの PC 版でも「作成済み」に数える。
	materializedBaseIDs, err := s.repo.ListMaterializedBaseComboIDs(ctx, p.SelfCharacterID, model.PunishHitTypesForGuardType(p.GuardType))
	if err != nil {
		return idx, fmt.Errorf("list materialized base combos: %w", err)
	}
	return comboIndex{
		byStarter:           byStarter,
		stepsByCombo:        stepsByCombo,
		adoptedSet:          adoptedSet,
		materializedBaseIDs: materializedBaseIDs,
		otherTab:            otherTabPunishHitTypes(p.GuardType),
	}, nil
}

// comboNodesFor は始動技ノード st(相手技 oppMoveID の下)に付ける孫コンボを、読み取った順のまま返す。
func (s *service) comboNodesFor(st *StarterNode, oppMoveID int64, idx comboIndex) []ComboNode {
	out := make([]ComboNode, 0)
	for _, c := range idx.byStarter[st.MoveID] {
		// ★M43-15: 始動技のノード(レーン付き)の下には、そのレーンの形のレシピを持つコンボだけを
		//   付ける(CHANGE-274 a の表)。始動技の id だけで引くと ground と dash の両方に同じ行が出た。
		//   ★jump のノードは移動を持たないレシピも受ける(空中技の飛び込みコンボ。laneMatches)。
		if !laneMatches(comboLane(idx.stepsByCombo[c.ID], st.MoveID), st.Lane) {
			continue
		}
		adoptedHere := idx.adoptedSet[comboPunishKey{c.ID, oppMoveID}]
		// ★M43-15: もう一方のタブの PC 版は、未採用なら押せるものが無いため載せない。
		//   この相手技に採用済みなら載せる(解除の手段を画面から消さない＝DES-005 §5.21 の別枠と同じ考え方)。
		if c.HitType != nil && idx.otherTab[*c.HitType] && !adoptedHere {
			continue
		}
		out = append(out, ComboNode{
			ComboID:                c.ID,
			Damage:                 c.Damage,
			StepCount:              c.StepCount,
			HitType:                c.HitType,
			Adopted:                adoptedHere,
			HasMaterializedVersion: idx.materializedBaseIDs[c.ID],
			// combo リポジトリの List が recipe_cache を投影済みのため追加クエリは不要。
			Recipe: s.defaultRecipe(c.RecipeCache),
		})
	}
	return out
}

// usesFirstHitStartup は「格納されている startup が初段の値とは限らない行」を判定する。
//
// 対象＝category='target_combo' ∧ is_derived ∧ startup_basis='standalone'(実測 106 行)。
// これらはターゲットコンボの 2 段目以降を 1 行で表しており、startup には*その段*を単独で
// 出したときの発生が入っている。実例: ryu fuwa_triple_strike_2hits は startup=5 だが、
// 実際にはその初段(立中P=6F)から始まる。⇒ 有利 5F で 5 <= 5 が成立して候補に出るが入らない。
//
// ★★startup_basis を述語へ含める理由(指示書 §4.3・開発者裁定 2026-09-13)。
//
//	target_combo ∧ is_derived は 118 行あるが、うち through 4 行 / unknown 8 行は上の 106 の
//	外にある。through は「連携の頭から数えた通し値」であり既に初段分を含むため、そのまま
//	判定して偽陽性にならない。⇒ basis を落として 3 条件にすると、この 12 行まで候補から
//	消えて偽陰性が増える(§5-4 の確認対象そのものである)。
//	★M39-01 で 109/117/(through 4・unknown 4) -> 106/118/(through 4・unknown 8) へ動いた ——
//	  D-187 の是正でフレームを持たない空中限定 4 行が standalone から unknown へ移ったためである。
//	  ⇒ 同 4 行は startup も first_hit_startup も NULL であり、candidateStartup の戻り値は
//	    是正の前後とも nil である(挙動は変わっていない)。
//
// ★データは誤っていない(開発者確認・D-857)。誤っているのは判定側の読み方であった。
// ★初段を機械的に同定しようとしないこと(指示書 §3-3)。実測で target_combo 126 行のうち
// 59 行が判定不能であり、そもそも command 列は DB moves に無い(M37-RESEARCH-01 §6-2)。
func usesFirstHitStartup(sm punish.ScanMove) bool {
	return sm.Category == model.MoveCategoryTargetCombo &&
		sm.IsDerived &&
		sm.StartupBasis == model.MoveStartupBasisStandalone
}

// candidateStartup は候補判定に使う発生フレームを返す。nil なら判定する材料が無い
// ＝この行は候補にしない。
//
// 対象行(usesFirstHitStartup)では first_hit_startup を使い、NULL ならそのまま nil を返す ——
// 判定する材料が無いためである(M37-04 §0.5・D-857)。偽陽性(入らない反撃を信じて練習する)は
// 偽陰性より害が大きく、いま実際に出ている。⇒ 外せば今すぐ改善し、開発者が 106 行を
// 埋めた行から順に正しく戻る。
//
// 対象外の行は startup をそのまま返す(現状どおり・挙動を変えない)。
func candidateStartup(sm punish.ScanMove) *int {
	if usesFirstHitStartup(sm) {
		return sm.FirstHitStartup
	}
	return sm.Startup
}

// buildStarters は 1 相手技(有利 adv)に対する始動技候補を 3 レーンで組む。
// 共通条件 damage>0。同一始動技が複数レーンに載る場合はレーン別ノードとして別々に出す。
func (s *service) buildStarters(selfMoves []punish.ScanMove, adv int, totals punish.MovementTotals, oppMoveID int64, verdictIdx map[verdictKey]punish.StarterVerdict) []StarterNode {
	out := make([]StarterNode, 0)
	for _, sm := range selfMoves {
		if sm.Damage == nil || *sm.Damage <= 0 {
			continue // ダッシュ・構え等は始動になり得ない
		}
		// 地上・ダッシュ経由は接地始動レーン＝空中技は対象外(跳び込みはジャンプ経由レーンで扱う。
		// 地上/ダッシュに空中技を混ぜると 3 レーンの判定根拠区別が崩れる＝偽陽性)。
		grounded := !sm.IsAerial
		// ★M37-04(B06): 判定に使う発生は Startup そのものとは限らない。candidateStartup を見ること。
		//   nil は「判定する材料が無い」＝この行は候補にしない、を意味する。
		startup := candidateStartup(sm)
		// 地上レーン: 初段の発生 <= 有利。
		if grounded && startup != nil && *startup <= adv {
			out = append(out, s.starterNode(sm, model.PunishLaneGround, nil, oppMoveID, verdictIdx, startup))
		}
		// ダッシュ経由レーン: dash_forward.total が非 NULL のキャラのみ。
		if grounded && totals.DashForward != nil {
			slack := adv - *totals.DashForward
			if slack >= DashMinSlack && startup != nil && *startup <= slack {
				sl := slack
				out = append(out, s.starterNode(sm, model.PunishLaneDash, &sl, oppMoveID, verdictIdx, startup))
			}
		}
		// ジャンプ経由レーン: jump_forward.total が非 NULL のキャラのみ・強攻撃
		// (is_aerial=1・category=normal・code に jumping_heavy_ を含む)。
		// 判定に使うのはキャラのジャンプ全体(jump_forward.total)であり、空中技自身の total ではない。
		if totals.JumpForward != nil {
			if sm.IsAerial && sm.Category == model.MoveCategoryNormal &&
				strings.Contains(sm.Code, jumpHeavyCodePart) &&
				adv >= *totals.JumpForward-JumpSlack {
				// ★ジャンプレーンは startup を判定に使わない(キャラのジャンプ全体で決まる)。
				//   応答へ載せる発生だけを上の startup から渡す(再計算しない)。
				//   ★本レーンは category=normal を要求するため target_combo は到達しない。
				//     ⇒ startup は常に sm.Startup そのものであり、M37-04 で挙動を変えていない。
				out = append(out, s.starterNode(sm, model.PunishLaneJump, nil, oppMoveID, verdictIdx, startup))
			}
		}
	}
	return out
}

// starterNode は始動技ノードを組み、(相手技, 始動技) キーの verdict/note を付与する。
//
// ★M37-04: startup は candidateStartup が返した「判定に使った値」である。
//
//	⇒ 判定を 6F で行いながら画面へ 5F を出すと読めないため、応答にも判定値を載せる。
//	★着地時点では first_hit_startup が全行 NULL のため応答は 1 バイトも変わらない。
//	対象行は候補に出ず、対象外の行は Startup がそのまま渡る。埋めた行から順に正しくなる。
func (s *service) starterNode(sm punish.ScanMove, lane string, slack *int, oppMoveID int64, verdictIdx map[verdictKey]punish.StarterVerdict, startup *int) StarterNode {
	n := StarterNode{
		MoveID:   sm.ID,
		Code:     sm.Code,
		NameJa:   sm.NameJa,
		Lane:     lane,
		Category: sm.Category,
		Startup:  startup,
		Slack:    slack,
		Combos:   []ComboNode{},
	}
	if v, ok := verdictIdx[verdictKey{oppMoveID, sm.ID}]; ok {
		verdict := v.Verdict
		n.Verdict = &verdict
		n.Note = v.Note
	}
	return n
}

// manualNode は手動確認レーンのノードを組む。registered はこの相手技に登録済みの確定反撃
// (§4.5)で、0 件なら空スライスにする(JSON で null にせず FE が length を引けるように)。
func manualNode(om punish.ScanMove, reason string, registered []RegisteredComboNode) ManualReviewNode {
	if registered == nil {
		registered = []RegisteredComboNode{}
	}
	return ManualReviewNode{
		MoveID:           om.ID,
		Code:             om.Code,
		NameJa:           om.NameJa,
		ReasonCode:       reason,
		RegisteredCombos: registered,
	}
}

// isNonPunishableTarget は相手技のうち反撃対象にならないもの(移動 system move・空中攻撃)を判定する。
// 該当技は走査から完全除外する(成立レーンにも手動確認レーンにも出さない)。
func isNonPunishableTarget(m punish.ScanMove) bool {
	if m.IsAerial {
		return true // 相手の空中攻撃(跳び込み)は確定反撃の対象にしない
	}
	return m.Category == model.MoveCategorySystem && movementSystemCodes[m.Code]
}

func sortedInt64Keys(set map[int64]bool) []int64 {
	ids := make([]int64, 0, len(set))
	for id := range set {
		ids = append(ids, id)
	}
	sort.Slice(ids, func(i, j int) bool { return ids[i] < ids[j] })
	return ids
}
