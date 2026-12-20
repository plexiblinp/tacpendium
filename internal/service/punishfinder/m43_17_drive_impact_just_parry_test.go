package punishfinder

// M43-17(D-1438 #4): ドライブインパクトをジャストパリィタブから外す(2026-12-17 の調整)。
//
// ★主張は m31_04 のドライブリバーサルと同じ形 ——「ブロックタブには出る／ジャストパリィタブには一切出ない」。
//   成立レーンと手動確認レーンの両方を見る(片方だけでは壊れ方を取り落とす＝m31_04 の冒頭)。
// ★値は CSV の drive_impact の行(全キャラ startup 26 ・recovery 35 ・on_block -3 ・damage 800)と同じ形。

import (
	"context"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	"github.com/plexiblinp/tacpendium/internal/repository/punish"
)

func m4317DriveImpactOpp() []punish.ScanMove {
	return []punish.ScanMove{{
		ID:          20,
		CharacterID: oppC,
		Code:        model.MoveCodeDriveImpact,
		Category:    model.MoveCategoryDriveImpact,
		Damage:      ip(800),
		Startup:     ip(26),
		OnBlock:     ip(-3),
		Recovery:    ip(35),
	}}
}

// TestScan_DriveImpact_JustParryTab_Excluded は JP タブに出ないことを見る(除外が外れると recovery 35 で成立レーンに出る)。
func TestScan_DriveImpact_JustParryTab_Excluded(t *testing.T) {
	svc, _ := baseSvc(m4317DriveImpactOpp(), punish.MovementTotals{})
	tree, err := svc.Scan(context.Background(), ScanParams{self, oppC, model.PunishGuardTypeJustParry})
	if err != nil {
		t.Fatal(err)
	}
	if shownInAccepted(tree, 20) {
		t.Error("ジャストパリィタブの成立レーンにドライブインパクトが出ている(justParryExcludedCodes が効いていない)")
	}
	if reason, ok := manualReason(tree, 20); ok {
		t.Errorf("ジャストパリィタブの手動確認レーンに出ている(reason=%s)", reason)
	}
}

// TestScan_DriveImpact_BlockTab_Unchanged はブロックタブからは外していないことを見る(除外は JP タブだけ)。
//
// ★実データの on_block -3 では、baseSvc の自技(startup 5)が届かず始動技が付かないため、成立レーンに出ない。
// ⇒ ここでは on_block を -6 にして(有利 6 ≥ startup 5)、ブロックタブの走査に出ることだけを見る。
// 除外が code で効く JP タブとの対照である(値の妥当性は見ない)。
func TestScan_DriveImpact_BlockTab_Unchanged(t *testing.T) {
	opp := m4317DriveImpactOpp()
	opp[0].OnBlock = ip(-6)
	svc, _ := baseSvc(opp, punish.MovementTotals{})
	tree, err := svc.Scan(context.Background(), ScanParams{self, oppC, model.PunishGuardTypeBlock})
	if err != nil {
		t.Fatal(err)
	}
	found := false
	for _, om := range tree.Nodes {
		if om.MoveID != 20 {
			continue
		}
		found = true
		if om.Advantage != 6 {
			t.Errorf("ブロックタブの有利フレーム = %d, want 6", om.Advantage)
		}
	}
	if !found {
		reason, ok := manualReason(tree, 20)
		t.Fatalf("ブロックタブにドライブインパクトが出ていない(手動確認レーン=%q, ok=%v)", reason, ok)
	}
}
