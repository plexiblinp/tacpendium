package punishfinder

import (
	"context"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	"github.com/plexiblinp/tacpendium/internal/repository/punish"
)

// ★M43-12: 始動技ノードは moves.category を載せる。⇒ 画面はドライブインパクトの始動技の下で
// 「登録して採用」の事前入力をインパクトの値にし、変換ボタンの説明を変える(materialize と同じ判定)。
func TestM4312_Scan_StarterNodeCarriesCategory(t *testing.T) {
	opp := []punish.ScanMove{{ID: 10, CharacterID: oppC, Code: "hp", Category: "normal", Damage: ip(80), OnBlock: ip(-30)}}
	svc, repo := baseSvc(opp, punish.MovementTotals{})
	repo.moves[self] = append(repo.moves[self], punish.ScanMove{
		ID: 101, CharacterID: self, Code: "drive_impact", Category: model.MoveCategoryDriveImpact, Startup: ip(26), Damage: ip(800),
	})
	tree, err := svc.Scan(context.Background(), ScanParams{self, oppC, model.PunishGuardTypeBlock})
	if err != nil {
		t.Fatal(err)
	}
	got := map[int64]string{}
	for _, n := range tree.Nodes {
		for _, st := range n.Starters {
			got[st.MoveID] = st.Category
		}
	}
	if got[100] != "normal" || got[101] != model.MoveCategoryDriveImpact {
		t.Errorf("始動技の category = %v, want 100=normal / 101=drive_impact", got)
	}
}
