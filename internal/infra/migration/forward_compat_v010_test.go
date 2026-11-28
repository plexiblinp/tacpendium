package migration_test

// 本ファイルは「v0.1.0 の利用者の DB を HEAD まで前進させても、利用者の行が残る」ことを守る(M42-04)。
//
// ★★本ファイルの終端は HEAD である(SUPP-001 §5.5.2 規約 (2))。⇒ 始端は v0.1.0 の最大版(v9)で
// 固定し、終端は常に HEAD の m.Up() である。後続サブが 000010 以降を足すたびに、その変更が
// 本ファイルの検査を通る。★名前に M42-04 の区間を閉じる意味は無い。
//
// ★なぜ要るか——既存のマイグレのテストは、すべて空の DB から始まる(M42-01 報告 §4.3)。
// ⇒ 「既存の古い DB を前進させる」経路は、本ファイルまで 1 本もテストされていなかった。
// v0.1.0 の利用者の DB には、次のリリースで 000010 以降が初めて当たる。
//
// ★fixture は置かない(開発者の決定＝M42-overview §4.1 問 7・8／D-966)。⇒ v9 の DB は
// テストの中で HEAD の埋め込みマイグレを Migrate(9) して作る。★これが「v0.1.0 の DB」と同じで
// あることは、000001〜000009 の 18 ファイルの sha256 を固定して守る
// (TestForwardCompat_V010Migrations_SHA256Pinned)。
//
// ★破壊確認は常設である(TestForwardCompat_DetectsUserRowLoss)。⇒ HEAD の migrations/ に
// fstest.MapFS で「利用者の行を消すマイグレ」を重ねたソースを渡し、検査が赤くなることを主張する。
// ★migrations/ そのものは変えない。
//
// ★★足場について——newMigrator(helpers_test.go)はソースが埋め込みに固定されており fs.FS を
// 取れない。migrate.go の Run() は M42-02 が「判定」と「実行」に分ける。⇒ どちらにも依らず、
// golang-migrate を直接使う(openMigratorFS)。利用者の行の INSERT だけは、アプリと同じ DSN
// (foreign_keys ON)を持つ db.Open を通す。
//
// ★★正当な変更で赤くなったときの直し方(M42-04 レビュー 中-4)——後続のマイグレが列の改名・
// 型の変更・表の分割のように「利用者の行を残したまま形を変える」とき、本ファイルは赤くなる。
// ⇒ 直すのは、その表の userRowTable へ after(前進後＝HEAD の形で同じ値を読むクエリ)を足すことである。
//   fingerprint は始端(v9)の形のまま残す。前と後で同じ文字列の並びが返れば緑になる。
// ★★表を userRowTables から外す・列を指紋から外す・destroyCases を減らす、は検査を弱める変更であり、
// 開発者の承認なしに行わない(指紋を外すと、その表の利用者の行の消失は二度と検出されない)。
// ★赤の原因が「利用者の行が本当に消える／値が変わる」なら、直すのはテストではなくマイグレである。
//
// ────────────────────────────────────────────────────────────────
// ★★次の始端の手順(v0.2.0 を公開したら行うこと。M42-04 指示書 §4.4)
//
//  1. v0.2.0 時点の最大版 N を、forwardCompatStarts へ足す。
//     ⇒ v0.1.0(9)→HEAD と v0.2.0(N)→HEAD の 2 本が走る。★9 は消さない
//     (v0.1.0 の利用者が v0.2.0 を飛ばして来ることがある)。
//  2. v0.2.0 で増えた 000010〜N の up / down の sha256 を v020MigrationSHA256 のような
//     別の表として足し、同じ形のテストで固定する。★v010MigrationSHA256 には足さない
//     (表の名前がそのまま「どのリリースと同じであることの守りか」を表すため)。
//  3. 版 N のスキーマに合わない利用者の行の INSERT があれば、始端ごとに分ける
//     (insertUserRows に始端の版を渡す)。★v9 用の行は v9 のスキーマのまま残す。
//  4. 000010〜N で利用者が行を作る表が増えていれば、userRowTables と
//     TestForwardCompat_DetectsUserRowLoss の表へ足す。
// ────────────────────────────────────────────────────────────────

import (
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"errors"
	"fmt"
	"io/fs"
	"path"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"testing"
	"testing/fstest"

	tacpendium "github.com/plexiblinp/tacpendium"
	"github.com/plexiblinp/tacpendium/internal/infra/db"

	"github.com/golang-migrate/migrate/v4"
	sqlitemig "github.com/golang-migrate/migrate/v4/database/sqlite"
	"github.com/golang-migrate/migrate/v4/source/iofs"
	_ "modernc.org/sqlite"
)

// v010MaxVersion は v0.1.0 で配布したマイグレの最大版。
const v010MaxVersion = 9

// forwardCompatStarts は前進の検査の始端(配布したリリースの最大版)。次の始端の手順はファイル冒頭。
var forwardCompatStarts = []uint{v010MaxVersion}

// v010MigrationSHA256 は v0.1.0 と同じであるはずの 18 ファイルの sha256。
// 値は M42-01 報告 §0.2-2 の 18 行と同一(2026-09-23 に HEAD db5b1d8 で再計算して一致を確認)。
var v010MigrationSHA256 = map[string]string{
	"000001_init_schema.down.sql":                "a832a3715482c7b1a4403331df1f77c5ebb0d34888842d13d4d3dd054ad609ec",
	"000001_init_schema.up.sql":                  "0071d831ed47fbfba72bc3435e3ec6c6df927f1e8011ee2a4093f18470add83e",
	"000002_seed_games.down.sql":                 "561b31dcf530703001ef125d66e427c4d7c968fd986316fa91a93353c8bfb819",
	"000002_seed_games.up.sql":                   "89e6c554d367d4ddd116a8dd7f2a27b0d92d8aa3687c7f6b0e6f2b48e1f74ff3",
	"000003_data_seed_characters.down.sql":       "719fb75bd80597bd5aeae941d23e7062b10cd2d5b275eaaaaa30eba5fbfd4eb0",
	"000003_data_seed_characters.up.sql":         "1f7c62797d288c704c28e0c850503969d8b96a58f3370bc2aee568dbcb0aa3a1",
	"000004_data_seed_moves.down.sql":            "20618b8e363e8c987310f25f82468787f477d2d61af01e9dee59bfc0094f59f1",
	"000004_data_seed_moves.up.sql":              "a8080e5878addde42a5c556730711a059fd2f3baedc1c652fbe924a6f9bfcf53",
	"000005_data_seed_move_commands.down.sql":    "b0c62350ec482bd7c175b0595fe68e7cd23afd6cd4e78a9530464299208141f6",
	"000005_data_seed_move_commands.up.sql":      "69d64c9d31e3acc129676a9bf0898e36286eca1c577a97d95296600e7f7a439e",
	"000006_data_seed_move_derivations.down.sql": "acd5a09d3370be2d0a156dccc0783f024e98b449d197965a68e4e574ed4d48de",
	"000006_data_seed_move_derivations.up.sql":   "90adf50a8290b7bcd2c743ab4dd6ebbc4a2e71f8030b974cb701b95cdb29bae1",
	"000007_seed_presets.down.sql":               "2df7615932f1aca87634fc56f6b91a4827673bc4e5ce3df2d5acbcaac4cfebe6",
	"000007_seed_presets.up.sql":                 "1e500ab56f40ee4e74c502c91d113fdb75587ae94d1384b0143336197c61628c",
	"000008_data_seed_preset_aliases.down.sql":   "5fca3b2a64d935ef3c6fd397e327ef23c35d5300098ca9acae9136de841018df",
	"000008_data_seed_preset_aliases.up.sql":     "e93624464b2cb14ce630cd869734924f9e4d3338aca15b2414a520e0b4e9a64d",
	"000009_seed_initial_users_tags.down.sql":    "9eef57217a4993eab2f705b9745af6bc1e9b6f875221bee715b8f7b013c0d9bc",
	"000009_seed_initial_users_tags.up.sql":      "9cc7b97e98865847aaec739105b502d48f9241a09b9566d571c28517b9578f1e",
}

// seedRefs は利用者の行が参照する seed の行(キャラ code, 技 code。技 code が空ならキャラのみ)。
//
// ★★準備の前に、すべてが seed に在ることを確かめる(checkForwardCompat)。mv / ch は id を
// サブクエリで引くため、見本が seed から消えると NULL が入る。NOT NULL の列なら INSERT が落ちるが、
// NULL を許す列(combos.starter_move_id ／ combo_steps.move_id ／ setup_steps.move_id ／
// users.main_character_id)では黙って NULL が入り、前後の指紋が「NULL == NULL」で一致して緑になる。
// ⇒ 見本を足したら、ここにも足すこと(M42-04 レビュー 高-2)。
var seedRefs = [][2]string{
	{"ryu", ""},
	{"ken", ""},
	{"ryu", "standing_light_punch"},
	{"ryu", "standing_medium_punch"},
	{"ken", "standing_medium_kick"},
}

// mv は「キャラ code ＋ 技 code」から moves.id を引くサブクエリを返す。
// ★id を直書きしない(seed の id は振り直されうる)。★引数の組は seedRefs に載せること。
func mv(charCode, moveCode string) string {
	return fmt.Sprintf("(SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id"+
		" WHERE c.code = '%s' AND m.code = '%s')", charCode, moveCode)
}

// ch はキャラ code から characters.id を引くサブクエリを返す。★引数は seedRefs に載せること。
func ch(code string) string {
	return fmt.Sprintf("(SELECT id FROM characters WHERE code = '%s')", code)
}

// userRowTable は利用者が行を作る表 1 つ分の定義。
//
// fingerprint は、その表の利用者の行を「主な値」で並べるクエリである(行の順序は比較の前に
// Go 側で整列する)。
//   - ★利用者の行だけを持つ表(combos ／ setups とその子)は、目印で絞らず表の全行を取る。
//     ⇒ 目印の列(memo 等)が NULL の利用者の行も見える(M42-04 レビュー 中-2)。
//   - ★seed と利用者が混ざる表は、構造の述語で seed の行を外す(presets.is_builtin=0 等)。
//     users ／ tags は seed の行も利用者が編集できるため、全行を取る(同 中-3)。
//   - ★seed の表への参照は code を JOIN して比べる(id で比べると、seed の id の振り直しで偽の赤が出る)。
//
// after は前進後(HEAD)に使うクエリ。空なら fingerprint を使う。★後続のマイグレが列の改名等で
// 形を変えたときにだけ足す(ファイル冒頭「正当な変更で赤くなったときの直し方」)。
type userRowTable struct {
	name        string
	fingerprint string
	after       string
}

// comboRef は combos の自己参照を「参照先の memo」で表す式を返す(id は振り直されうるため)。
func comboRef(col string) string {
	return fmt.Sprintf("IFNULL((SELECT r.memo FROM combos r WHERE r.id = co.%s), '')", col)
}

// userRowTables は利用者が行を作る 17 表(スキーマ 22 表から、ゲームデータだけを持ち利用者が
// 行を足す経路の無い 5 表＝games / characters / move_commands / move_derivations / move_features を除いたもの)。
// ★move_features は M55-02(000016)で増えた。行を入れるのは seed の投入マイグレだけである。
//
// ★moves は seed と利用者が混ざる表である——POST /api/moves/:id/rush-variant が利用者の操作で
// rush_variant の行を INSERT する(M42-04 レビュー 高-1)。⇒ 利用者が作った rush 行を含める。
// ★PATCH /api/moves/:id による seed の技の値の編集は含めない(開発者裁定 2026-09-23＝残さない)。
// 同画面 /moves/edit は URL 直打ちでしか開けず、どこにも記載していない。seed の値は後続の seed 更新が
// 正当に上書きする対象である。
// ★将来、同画面で編集できるのは「セットプレイに出すだけの特殊な技」だけになる。その値は利用者が
// 個別に埋める利用者データであり、ゲームのアップデートでも上書きされない。⇒ その編集を実装する
// サブで、その行を本検査(moves の指紋)へ足すこと。
//
// ★表を足したら TestForwardCompat_DetectsUserRowLoss の destroyCases にも足すこと
// (足し忘れは同テスト冒頭の網羅検査で赤くなる)。
var userRowTables = []userRowTable{
	{name: "users", fingerprint: `SELECT u.name, IFNULL(u.password_hash, ''), IFNULL(c.code, ''), u.created_at FROM users u
		LEFT JOIN characters c ON c.id = u.main_character_id`},
	{name: "tags", fingerprint: `SELECT t.name, u.name, IFNULL(t.category, ''), IFNULL(t.color, '') FROM tags t
		JOIN users u ON u.id = t.user_id`},
	{name: "presets", fingerprint: `SELECT p.code, p.name, IFNULL(p.base_preset_code, ''), p.is_builtin, IFNULL(u.name, '') FROM presets p
		LEFT JOIN users u ON u.id = p.user_id
		WHERE p.is_builtin = 0`},
	{name: "preset_aliases", fingerprint: `SELECT a.alias_text, IFNULL(a.alias_text_en, ''), p.code, IFNULL(c.code, ''), m.code FROM preset_aliases a
		JOIN presets p ON p.id = a.preset_id
		JOIN moves m ON m.id = a.move_id
		LEFT JOIN characters c ON c.id = a.character_id
		WHERE p.is_builtin = 0`},
	{name: "moves", fingerprint: `SELECT c.code, m.code, m.category, IFNULL(o.code, ''), IFNULL(m.damage, ''), IFNULL(m.startup, ''),
			IFNULL(m.active, ''), IFNULL(m.total, ''), IFNULL(m.on_hit, ''), IFNULL(m.on_block, ''),
			IFNULL(m.recovery, ''), m.is_aerial, m.setup_only, IFNULL(m.raw_data, ''), m.is_derived, m.startup_basis
		FROM moves m
		JOIN characters c ON c.id = m.character_id
		LEFT JOIN moves o ON o.id = m.original_move_id
		WHERE m.raw_data LIKE '%m42_04%'`},
	{name: "setups", fingerprint: `SELECT IFNULL(s.name, ''), IFNULL(s.description, ''), c.code, s.step_count, IFNULL(s.recipe_cache, ''),
			s.version, s.created_at, s.updated_at, IFNULL(s.deleted_at, '') FROM setups s
		JOIN characters c ON c.id = s.character_id`},
	{name: "setup_steps", fingerprint: `SELECT IFNULL(s.name, ''), st.step_order, IFNULL(m.code, ''), IFNULL(st.modifiers, '') FROM setup_steps st
		JOIN setups s ON s.id = st.setup_id
		LEFT JOIN moves m ON m.id = st.move_id`},
	// ★combos は 32 列すべてを持つ(M42-04 レビュー 中-1＝表の作り直しで列の写し落としを拾うため)。
	{name: "combos", fingerprint: `SELECT IFNULL(co.memo, ''), c.code, co.is_draft, IFNULL(co.damage, ''),
			IFNULL(co.drive_available_at_start, ''), IFNULL(co.sa_available_at_start, ''), IFNULL(co.drive_damage, ''),
			IFNULL(m.code, ''), IFNULL(co.position, ''), IFNULL(co.opponent_stance, ''), IFNULL(co.hit_type, ''),
			IFNULL(co.opponent_size, ''), IFNULL(co.situation, ''), IFNULL(co.knockdown_advantage, ''),
			co.step_count, IFNULL(co.recipe_cache, ''), co.version, co.created_at, co.updated_at,
			IFNULL(co.deleted_at, ''), IFNULL(co.sa_gauge_consumed, ''), IFNULL(co.drive_gauge_consumed, ''),
			IFNULL(co.link, ''), IFNULL(co.video_path, ''), IFNULL(co.image_path, ''),
			` + comboRef("materialized_from_combo_id") + `, ` + comboRef("superseded_by_combo_id") + `,
			co.oki_verified, IFNULL(co.baseline_version, ''), IFNULL(co.start_position_mass, ''),
			IFNULL(co.carry_distance_mass, ''), co.starter_meaty FROM combos co
		JOIN characters c ON c.id = co.character_id
		LEFT JOIN moves m ON m.id = co.starter_move_id`},
	{name: "combo_steps", fingerprint: `SELECT IFNULL(co.memo, ''), s.step_order, IFNULL(m.code, ''), IFNULL(s.modifiers, '') FROM combo_steps s
		JOIN combos co ON co.id = s.combo_id
		LEFT JOIN moves m ON m.id = s.move_id`},
	{name: "combo_tags", fingerprint: `SELECT IFNULL(co.memo, ''), t.name FROM combo_tags ct
		JOIN combos co ON co.id = ct.combo_id
		JOIN tags t ON t.id = ct.tag_id`},
	{name: "combo_setups", fingerprint: `SELECT IFNULL(co.memo, ''), IFNULL(s.name, '') FROM combo_setups cs
		JOIN combos co ON co.id = cs.combo_id
		JOIN setups s ON s.id = cs.setup_id`},
	{name: "combo_setup_results", fingerprint: `SELECT IFNULL(co.memo, ''), IFNULL(s.name, ''), r.tech_type, r.in_corner, r.result, IFNULL(r.note, '') FROM combo_setup_results r
		JOIN combos co ON co.id = r.combo_id
		JOIN setups s ON s.id = r.setup_id`},
	{name: "combo_oki_options", fingerprint: `SELECT IFNULL(co.memo, ''), o.attack_type, o.tech_type, o.uses_dr FROM combo_oki_options o
		JOIN combos co ON co.id = o.combo_id`},
	{name: "combo_punishes", fingerprint: `SELECT IFNULL(co.memo, ''), oc.code, om.code, IFNULL(p.note, ''), p.created_at, p.updated_at FROM combo_punishes p
		JOIN combos co ON co.id = p.combo_id
		JOIN moves om ON om.id = p.opponent_move_id
		JOIN characters oc ON oc.id = om.character_id`},
	{name: "combo_punish_curations", fingerprint: `SELECT IFNULL(co.memo, ''), oc.code, om.code, IFNULL(p.note, ''), p.created_at, p.updated_at FROM combo_punish_curations p
		JOIN combos co ON co.id = p.combo_id
		JOIN moves om ON om.id = p.opponent_move_id
		JOIN characters oc ON oc.id = om.character_id`},
	{name: "combo_punish_prunings", fingerprint: `SELECT sc.code, oc.code, om.code, IFNULL(p.note, ''), p.created_at, p.updated_at FROM combo_punish_prunings p
		JOIN characters sc ON sc.id = p.self_character_id
		JOIN moves om ON om.id = p.opponent_move_id
		JOIN characters oc ON oc.id = om.character_id`},
	{name: "combo_punish_starters", fingerprint: `SELECT sc.code, oc.code, om.code, stm.code, p.verdict, IFNULL(p.note, ''), p.created_at, p.updated_at FROM combo_punish_starters p
		JOIN characters sc ON sc.id = p.self_character_id
		JOIN moves om ON om.id = p.opponent_move_id
		JOIN characters oc ON oc.id = om.character_id
		JOIN moves stm ON stm.id = p.starter_move_id`},
}

// userRush は利用者が作った rush 行を引くサブクエリ(raw_data の目印で見分ける)。
const userRush = `(SELECT id FROM moves WHERE raw_data LIKE '%m42_04%')`

// userRowInserts は v9 のスキーマへ利用者の行を足す SQL(アプリと同じ DSN＝foreign_keys ON で流す)。
// ★値は見本である(指示書 §9.2)。形は「利用者が画面から作れる行」に合わせた:
// ゴミ箱の行(deleted_at あり)・下書き・memo の無いコンボ・seed のタグ(id 1)への付与・
// seed のタグの改名と削除・seed の利用者 1 の設定変更・利用者が生成した rush 行を含む。
var userRowInserts = []string{
	// users: seed の利用者 1 の設定(メインキャラ)を変える ＋ 利用者を 1 人足す。
	`UPDATE users SET main_character_id = ` + ch("ken") + ` WHERE name = 'default'`,
	`INSERT INTO users (name, password_hash, main_character_id) VALUES ('M42-04:player2', '$2a$10$m42x04', ` + ch("ryu") + `)`,
	// tags: 利用者 1 と利用者 2 のタグ ＋ seed のタグの改名(id 2)と削除(id 3)。
	`INSERT INTO tags (user_id, name, category, color) VALUES
		((SELECT id FROM users WHERE name = 'default'), 'M42-04:tag-mine', NULL, '#FF0000'),
		((SELECT id FROM users WHERE name = 'M42-04:player2'), 'M42-04:tag-p2', 'mycombo_status', '#00FF00')`,
	`UPDATE tags SET name = 'M42-04:練習中(改名)', color = '#123456' WHERE id = 2`,
	`DELETE FROM tags WHERE id = 3`,
	// presets / preset_aliases: 利用者のカスタムプリセットとその別名。
	`INSERT INTO presets (user_id, code, name, base_preset_code, is_builtin) VALUES
		((SELECT id FROM users WHERE name = 'default'), 'M42-04:my-preset', 'M42-04 マイ記法', 'numeric', 0)`,
	`INSERT INTO preset_aliases (preset_id, move_id, alias_text, alias_text_en, character_id) VALUES
		((SELECT id FROM presets WHERE code = 'M42-04:my-preset'), ` + mv("ryu", "standing_light_punch") + `,
		 'M42-04:小P', 'M42-04:jab', ` + ch("ryu") + `)`,
	// moves: 利用者が生成した rush 行(internal/repository/move/rush.go の insertRushVariantSQL と同じ列)。
	// ★元技は「rush 行をまだ持たない地上の normal / unique」の先頭(キャラ code・技 code 順)を選ぶ
	// (seed の rush と衝突させない)。★ryu は seed で全対象に rush 行を持つため、キャラで絞らない。
	`INSERT INTO moves (character_id, code, category, original_move_id, startup, active, total, on_hit, on_block,
			damage, recovery, is_aerial, setup_only, raw_data, is_derived, startup_basis)
		SELECT m.character_id, 'rush_' || m.code, 'rush_variant', m.id, m.startup, m.active, m.total, m.on_hit,
			m.on_block, m.damage, m.recovery, m.is_aerial, m.setup_only, '{"m42_04":"user-rush"}', 1,
			CASE WHEN m.startup IS NULL THEN 'unknown' ELSE 'through' END
		FROM moves m JOIN characters c ON c.id = m.character_id
		WHERE m.category IN ('normal', 'unique') AND m.is_aerial = 0
			AND NOT EXISTS (SELECT 1 FROM moves r WHERE r.character_id = m.character_id AND r.code = 'rush_' || m.code)
		ORDER BY c.code, m.code LIMIT 1`,
	// setups / setup_steps: 通常の行 ＋ ゴミ箱の行 ＋ 名前の無い行。
	`INSERT INTO setups (character_id, name, description, step_count, recipe_cache, version, deleted_at) VALUES
		(` + ch("ryu") + `, 'M42-04:setup-a', 'M42-04 起き攻め', 1, '{"1":"M42-04"}', 2, NULL),
		(` + ch("ryu") + `, 'M42-04:setup-trashed', NULL, 0, NULL, 1, '2026-09-01 00:00:00'),
		(` + ch("ken") + `, NULL, NULL, 0, NULL, 1, NULL)`,
	`INSERT INTO setup_steps (setup_id, step_order, move_id, modifiers) VALUES
		((SELECT id FROM setups WHERE name = 'M42-04:setup-a'), 1, ` + mv("ryu", "standing_medium_punch") + `, '{"flags":[]}')`,
	// combos: 通常(全列) ＋ 下書き ＋ ゴミ箱 ＋ memo の無い行 ＋ 旧版(superseded)。
	`INSERT INTO combos (character_id, is_draft, damage, drive_available_at_start, sa_available_at_start, drive_damage,
			starter_move_id, position, opponent_stance, hit_type, opponent_size, situation, knockdown_advantage,
			memo, step_count, recipe_cache, version, deleted_at, sa_gauge_consumed, drive_gauge_consumed, link,
			video_path, image_path, oki_verified, baseline_version, start_position_mass, carry_distance_mass,
			starter_meaty) VALUES
		(` + ch("ryu") + `, 0, 2150, 5.5, 2, -1.5, ` + mv("ryu", "standing_light_punch") + `, 'corner', 'standing',
			'normal', 'standard', '{"k":"v"}', 31, 'M42-04:combo-a', 3, '{"1":"M42-04 表示"}', 3, NULL, 1, 2.5,
			'https://example.invalid/m42-04', 'videos/m42-04.mp4', 'images/m42-04.png', 1, '2026.08.03.01', 40, 120, 1),
		(` + ch("ryu") + `, 1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL,
			'M42-04:combo-draft', 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, 0),
		(` + ch("ryu") + `, 0, 900, NULL, NULL, NULL, ` + mv("ryu", "standing_medium_punch") + `, 'mid', NULL, 'counter',
			NULL, NULL, NULL, 'M42-04:combo-trashed', 0, NULL, 1, '2026-09-01 00:00:00', NULL, NULL, NULL, NULL, NULL,
			0, NULL, NULL, NULL, 0),
		(` + ch("ken") + `, 0, 1200, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL,
			NULL, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, 0),
		(` + ch("ryu") + `, 0, 2000, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL,
			'M42-04:combo-old', 0, NULL, 1, '2026-09-02 00:00:00', NULL, NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, 0)`,
	`UPDATE combos SET superseded_by_combo_id = (SELECT id FROM combos WHERE memo = 'M42-04:combo-a')
		WHERE memo = 'M42-04:combo-old'`,
	`UPDATE combos SET materialized_from_combo_id = (SELECT id FROM combos WHERE memo = 'M42-04:combo-draft')
		WHERE memo = 'M42-04:combo-a'`,
	`INSERT INTO combo_steps (combo_id, step_order, move_id, modifiers) VALUES
		((SELECT id FROM combos WHERE memo = 'M42-04:combo-a'), 1, ` + mv("ryu", "standing_light_punch") + `, NULL),
		((SELECT id FROM combos WHERE memo = 'M42-04:combo-a'), 2, ` + mv("ryu", "standing_medium_punch") + `, '{"flags":["M42-04"]}'),
		((SELECT id FROM combos WHERE memo = 'M42-04:combo-a'), 3, ` + userRush + `, NULL)`,
	// combo_tags: 利用者のタグ ＋ seed のタグ(id 1＝使用中 ／ 改名した id 2)への付与。
	`INSERT INTO combo_tags (combo_id, tag_id) VALUES
		((SELECT id FROM combos WHERE memo = 'M42-04:combo-a'), (SELECT id FROM tags WHERE name = 'M42-04:tag-mine')),
		((SELECT id FROM combos WHERE memo = 'M42-04:combo-a'), 1),
		((SELECT id FROM combos WHERE memo = 'M42-04:combo-a'), 2),
		((SELECT id FROM combos WHERE memo = 'M42-04:combo-trashed'), (SELECT id FROM tags WHERE name = 'M42-04:tag-mine'))`,
	`INSERT INTO combo_setups (combo_id, setup_id) VALUES
		((SELECT id FROM combos WHERE memo = 'M42-04:combo-a'), (SELECT id FROM setups WHERE name = 'M42-04:setup-a'))`,
	`INSERT INTO combo_setup_results (combo_id, setup_id, tech_type, in_corner, result, note) VALUES
		((SELECT id FROM combos WHERE memo = 'M42-04:combo-a'), (SELECT id FROM setups WHERE name = 'M42-04:setup-a'),
		 'neutral_tech', 1, 'ok', 'M42-04:成立'),
		((SELECT id FROM combos WHERE memo = 'M42-04:combo-a'), (SELECT id FROM setups WHERE name = 'M42-04:setup-a'),
		 'back_tech', 0, 'ng', NULL)`,
	`INSERT INTO combo_oki_options (combo_id, attack_type, tech_type, uses_dr) VALUES
		((SELECT id FROM combos WHERE memo = 'M42-04:combo-a'), 'throw_meaty', 'neutral_tech', 0),
		((SELECT id FROM combos WHERE memo = 'M42-04:combo-a'), 'shimmy', 'back_tech', 1)`,
	`INSERT INTO combo_punishes (combo_id, opponent_move_id, note) VALUES
		((SELECT id FROM combos WHERE memo = 'M42-04:combo-a'), ` + mv("ken", "standing_medium_kick") + `, 'M42-04:確反')`,
	`INSERT INTO combo_punish_curations (combo_id, opponent_move_id, note) VALUES
		((SELECT id FROM combos WHERE memo = 'M42-04:combo-a'), ` + mv("ken", "standing_medium_kick") + `, NULL)`,
	`INSERT INTO combo_punish_prunings (self_character_id, opponent_move_id, note) VALUES
		(` + ch("ryu") + `, ` + mv("ken", "standing_medium_kick") + `, 'M42-04:剪定')`,
	`INSERT INTO combo_punish_starters (self_character_id, opponent_move_id, starter_move_id, verdict, note) VALUES
		(` + ch("ryu") + `, ` + mv("ken", "standing_medium_kick") + `, ` + mv("ryu", "standing_light_punch") + `,
		 'adopted', 'M42-04:始動')`,
}

// openMigratorFS は src(migrations/ をルートに含む fs.FS)と dbPath から golang-migrate を作る。
// ★migrate.go(Run)にも newMigrator にも依らない(ファイル冒頭の「足場について」)。
// ★接続は FK=OFF(マイグレ接続と同じ)。
func openMigratorFS(t *testing.T, src fs.FS, dbPath string) *migrate.Migrate {
	t.Helper()
	source, err := iofs.New(src, "migrations")
	if err != nil {
		t.Fatalf("iofs.New: %v", err)
	}
	conn, err := sql.Open("sqlite", dbPath)
	if err != nil {
		t.Fatalf("sql.Open: %v", err)
	}
	drv, err := sqlitemig.WithInstance(conn, &sqlitemig.Config{})
	if err != nil {
		t.Fatalf("WithInstance: %v", err)
	}
	m, err := migrate.NewWithInstance("iofs", source, "sqlite", drv)
	if err != nil {
		t.Fatalf("NewWithInstance: %v", err)
	}
	return m
}

func closeMigrator(t *testing.T, m *migrate.Migrate) {
	t.Helper()
	if srcErr, dbErr := m.Close(); srcErr != nil || dbErr != nil {
		t.Fatalf("migrator close: source=%v db=%v", srcErr, dbErr)
	}
}

// fingerprintRows はクエリの結果を 1 行 1 文字列に畳んで返す(値は quote 済みの文字列比較)。
func fingerprintRows(conn *sql.DB, q string) ([]string, error) {
	rows, err := conn.Query(q)
	if err != nil {
		return nil, fmt.Errorf("query: %w", err)
	}
	defer rows.Close()
	cols, err := rows.Columns()
	if err != nil {
		return nil, fmt.Errorf("columns: %w", err)
	}
	var out []string
	for rows.Next() {
		vals := make([]sql.NullString, len(cols))
		ptrs := make([]any, len(cols))
		for i := range vals {
			ptrs[i] = &vals[i]
		}
		if err := rows.Scan(ptrs...); err != nil {
			return nil, fmt.Errorf("scan: %w", err)
		}
		parts := make([]string, len(vals))
		for i, v := range vals {
			if v.Valid {
				parts[i] = strconv.Quote(v.String)
			} else {
				parts[i] = "NULL"
			}
		}
		out = append(out, strings.Join(parts, "|"))
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate: %w", err)
	}
	// ★順序は SQL に任せず、ここで整列する(前後で並びが変わると偽の赤になるため)。
	sort.Strings(out)
	return out, nil
}

// foreignKeyViolations は PRAGMA foreign_key_check の違反件数を返す
// (TestRun_HEAD_NoDanglingForeignKeys の fkCheck と同じ判定。★件数を返す形にしたのは、
// 破壊確認で「赤くなること」を t を汚さずに観測するため)。
func foreignKeyViolations(conn *sql.DB) (int, error) {
	rows, err := conn.Query("PRAGMA foreign_key_check")
	if err != nil {
		return 0, fmt.Errorf("foreign_key_check: %w", err)
	}
	defer rows.Close()
	n := 0
	for rows.Next() {
		n++
	}
	if err := rows.Err(); err != nil {
		return 0, fmt.Errorf("foreign_key_check の走査中にエラー: %w", err)
	}
	return n, nil
}

// checkForwardCompat は src のマイグレで start 版の DB を作り、利用者の行を足してから HEAD
// (src の最大版)まで前進させ、見つけた問題を返す。問題が無ければ空。
//
// 主張は 3 つ(指示書 §4.1):
//
//	(1) m.Up() がエラーにならない
//	(2) 利用者の行が、表ごとに件数と主な値で残っている
//	(3) 孤立参照が 0(PRAGMA foreign_key_check)
//
// ★t は準備(v9 の構築・利用者の行の INSERT)の失敗にだけ使う。検査の結果は戻り値で返す
// ——破壊確認がこの関数を呼び、「問題が返ること」を主張するため。
func checkForwardCompat(t *testing.T, src fs.FS, start uint) []string {
	t.Helper()
	dbPath := filepath.Join(t.TempDir(), "forward-compat.db")

	m := openMigratorFS(t, src, dbPath)
	if err := m.Migrate(start); err != nil {
		t.Fatalf("migrate to v%d: %v", start, err)
	}
	closeMigrator(t, m)

	app, err := db.Open(dbPath)
	if err != nil {
		t.Fatalf("db.Open: %v", err)
	}
	// ★見本の seed の行が在ることを先に確かめる(seedRefs の godoc＝NULL が黙って入る型を止める)。
	for _, r := range seedRefs {
		q := "SELECT COUNT(*) FROM characters WHERE code = ?"
		args := []any{r[0]}
		if r[1] != "" {
			q = "SELECT COUNT(*) FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = ? AND m.code = ?"
			args = append(args, r[1])
		}
		var n int
		if err := app.QueryRow(q, args...).Scan(&n); err != nil {
			app.Close()
			t.Fatalf("seed の見本 %v の確認: %v", r, err)
		}
		if n != 1 {
			app.Close()
			t.Fatalf("seed の見本 %v が %d 件(1 件のはず)。見本を差し替えること(検査の前提が崩れている)", r, n)
		}
	}
	for _, q := range userRowInserts {
		if _, err := app.Exec(q); err != nil {
			app.Close()
			t.Fatalf("利用者の行の INSERT に失敗: %v\n%s", err, q)
		}
	}
	before := make(map[string][]string, len(userRowTables))
	for _, tb := range userRowTables {
		got, err := fingerprintRows(app, tb.fingerprint)
		if err != nil {
			app.Close()
			t.Fatalf("%s の指紋(前): %v", tb.name, err)
		}
		// ★前提の確認。0 件のまま比べると「0 == 0」で黙って緑になる。
		if len(got) == 0 {
			app.Close()
			t.Fatalf("%s: 足したはずの利用者の行が 0 件(検査の前提が崩れている)", tb.name)
		}
		before[tb.name] = got
	}
	if err := app.Close(); err != nil {
		t.Fatalf("app close: %v", err)
	}

	var problems []string

	m = openMigratorFS(t, src, dbPath)
	upErr := m.Up()
	closeMigrator(t, m)
	if upErr != nil && !errors.Is(upErr, migrate.ErrNoChange) {
		problems = append(problems, fmt.Sprintf("(1) v%d → HEAD の m.Up() がエラー: %v", start, upErr))
		return problems
	}

	app, err = db.Open(dbPath)
	if err != nil {
		t.Fatalf("db.Open(後): %v", err)
	}
	defer app.Close()

	for _, tb := range userRowTables {
		q := tb.fingerprint
		if tb.after != "" {
			q = tb.after
		}
		after, err := fingerprintRows(app, q)
		if err != nil {
			problems = append(problems, fmt.Sprintf("(2) %s: 前進後に利用者の行を読めない: %v", tb.name, err))
			continue
		}
		if want := before[tb.name]; !equalStrings(want, after) {
			problems = append(problems, fmt.Sprintf(
				"(2) %s: 利用者の行が件数か値で一致しない(前 %d 件 / 後 %d 件)\n  前=%v\n  後=%v",
				tb.name, len(want), len(after), want, after))
		}
	}

	n, err := foreignKeyViolations(app)
	if err != nil {
		problems = append(problems, fmt.Sprintf("(3) %v", err))
	} else if n > 0 {
		problems = append(problems, fmt.Sprintf("(3) foreign_key_check の違反が %d 件(宙吊りの参照)", n))
	}
	return problems
}

func equalStrings(a, b []string) bool {
	if len(a) != len(b) {
		return false
	}
	for i := range a {
		if a[i] != b[i] {
			return false
		}
	}
	return true
}

// migrationVersion はファイル名の先頭の連番を返す。
func migrationVersion(name string) (uint, bool) {
	head, _, ok := strings.Cut(name, "_")
	if !ok {
		return 0, false
	}
	v, err := strconv.ParseUint(head, 10, 64)
	if err != nil {
		return 0, false
	}
	return uint(v), true
}

// embeddedMigrationFiles は埋め込みの migrations/ のファイル名と中身を返す。
func embeddedMigrationFiles(t *testing.T) map[string][]byte {
	t.Helper()
	entries, err := fs.ReadDir(tacpendium.MigrationsFS, "migrations")
	if err != nil {
		t.Fatalf("read embedded migrations: %v", err)
	}
	out := make(map[string][]byte, len(entries))
	for _, e := range entries {
		if e.IsDir() {
			continue
		}
		b, err := fs.ReadFile(tacpendium.MigrationsFS, path.Join("migrations", e.Name()))
		if err != nil {
			t.Fatalf("read %s: %v", e.Name(), err)
		}
		out[e.Name()] = b
	}
	if len(out) == 0 {
		t.Fatalf("埋め込みの migrations/ が空")
	}
	return out
}

// overlayMigration は HEAD の migrations/ に「HEAD の最大版 + 1」の up を重ねた fs.FS を返す。
// ★版を動的に決めるので、000010 以降が足されても衝突しない。★migrations/ は変えない。
func overlayMigration(t *testing.T, upSQL string) fs.FS {
	t.Helper()
	files := embeddedMigrationFiles(t)
	mfs := fstest.MapFS{}
	var maxV uint
	for name, b := range files {
		mfs[path.Join("migrations", name)] = &fstest.MapFile{Data: b}
		if v, ok := migrationVersion(name); ok && v > maxV {
			maxV = v
		}
	}
	next := fmt.Sprintf("%06d_m42_04_destroy", maxV+1)
	mfs[path.Join("migrations", next+".up.sql")] = &fstest.MapFile{Data: []byte(upSQL)}
	mfs[path.Join("migrations", next+".down.sql")] = &fstest.MapFile{Data: []byte("SELECT 1;")}
	return mfs
}

// TestForwardCompat_V010ToHEAD_KeepsUserRows は v0.1.0 の DB(v9)に利用者の行を足し、
// HEAD まで前進させても利用者の行が残ることを主張する(指示書 §4.1)。
//
// ★HEAD が v9 のままなら前進は「何もしない」であり、そのとおり緑になる。
// 000010 以降が足されたときに効く。
func TestForwardCompat_V010ToHEAD_KeepsUserRows(t *testing.T) {
	t.Parallel()
	for _, start := range forwardCompatStarts {
		t.Run(fmt.Sprintf("from_v%d", start), func(t *testing.T) {
			t.Parallel()
			if problems := checkForwardCompat(t, tacpendium.MigrationsFS, start); len(problems) > 0 {
				t.Errorf("v%d → HEAD の前進で利用者の行が守られていない(%d 件):\n%s",
					start, len(problems), strings.Join(problems, "\n"))
			}
		})
	}
}

// TestForwardCompat_V010Migrations_SHA256Pinned は 000001〜000009 の 18 ファイルが
// v0.1.0 と同じであることを守る(指示書 §4.2)。
func TestForwardCompat_V010Migrations_SHA256Pinned(t *testing.T) {
	t.Parallel()
	const guard = "★これは「v9 まで当てた DB が v0.1.0 の利用者の DB と同じである」ことの守りである。" +
		"000001〜000009 を書き換えてよいのは、開発者が承認した場合だけ(M42-04・D-966)。" +
		"承認を得て書き換えたなら、本表の値も同じ手番で直すこと"

	files := embeddedMigrationFiles(t)
	var names []string
	for name := range files {
		if v, ok := migrationVersion(name); ok && v <= v010MaxVersion {
			names = append(names, name)
		}
	}
	sort.Strings(names)

	for _, name := range names {
		want, ok := v010MigrationSHA256[name]
		if !ok {
			t.Errorf("%s: v0.1.0 の版(≦%d)に、固定表に無いファイルがある\n%s", name, v010MaxVersion, guard)
			continue
		}
		sum := sha256.Sum256(files[name])
		if got := hex.EncodeToString(sum[:]); got != want {
			t.Errorf("%s: sha256 = %s, want %s\n%s", name, got, want, guard)
		}
	}
	for name := range v010MigrationSHA256 {
		if _, ok := files[name]; !ok {
			t.Errorf("%s: v0.1.0 のファイルが埋め込みから消えている\n%s", name, guard)
		}
	}
	if len(v010MigrationSHA256) != 18 {
		t.Fatalf("固定表の件数 = %d, want 18(000001〜000009 の up / down)", len(v010MigrationSHA256))
	}
}

// TestForwardCompat_DetectsUserRowLoss は、利用者の行を消す(または値を変える)マイグレを
// HEAD に重ねると、検査の主張 (2) が当該の表を名指しで赤くすることを主張する(指示書 §4.3・破壊確認)。
//
// ★どの表の消失も見逃さないことを示すため、userRowTables の全表について 1 本ずつ並べる。
// ★利用者と seed が混ざる表(users / tags / presets / preset_aliases)は「利用者の行だけ」を消す
// ——seed を消すのは別の事故であり、ここで示したいのは利用者の行だけが静かに消える型である。
// ★マイグレ接続は FK=OFF のため、親を消しても消えたマイグレ自体はエラーにならない(実際の事故と同じ)。
func TestForwardCompat_DetectsUserRowLoss(t *testing.T) {
	t.Parallel()
	destroyCases := []struct {
		name  string
		table string // 主張 (2) が名指しするはずの表
		upSQL string
	}{
		{"users", "users", `DELETE FROM users WHERE name <> 'default';`},
		{"tags", "tags", `DELETE FROM tags WHERE id > 3;`},
		{"presets", "presets", `DELETE FROM presets WHERE is_builtin = 0;`},
		{"preset_aliases", "preset_aliases", `DELETE FROM preset_aliases WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0);`},
		{"setups", "setups", `DELETE FROM setups;`},
		{"setup_steps", "setup_steps", `DELETE FROM setup_steps;`},
		{"combos", "combos", `DELETE FROM combos;`},
		{"combo_steps", "combo_steps", `DELETE FROM combo_steps;`},
		{"combo_tags", "combo_tags", `DELETE FROM combo_tags;`},
		{"combo_setups", "combo_setups", `DELETE FROM combo_setups;`},
		{"combo_setup_results", "combo_setup_results", `DELETE FROM combo_setup_results;`},
		{"combo_oki_options", "combo_oki_options", `DELETE FROM combo_oki_options;`},
		{"combo_punishes", "combo_punishes", `DELETE FROM combo_punishes;`},
		{"combo_punish_curations", "combo_punish_curations", `DELETE FROM combo_punish_curations;`},
		{"combo_punish_prunings", "combo_punish_prunings", `DELETE FROM combo_punish_prunings;`},
		{"combo_punish_starters", "combo_punish_starters", `DELETE FROM combo_punish_starters;`},
		// seed の再生成が rush 行をまとめて消す型(利用者が生成した rush 行も巻き込む)。
		{"moves", "moves", `DELETE FROM moves WHERE category = 'rush_variant';`},
		// memo の無いコンボだけが消える型(目印で絞っていたら見逃す＝レビュー 中-2)。
		{"combos_memo_null", "combos", `DELETE FROM combos WHERE memo IS NULL;`},
		// 表の作り直しで列を写し落とす型(レビュー 中-1)。
		{"combos_column_dropped", "combos", `UPDATE combos SET video_path = NULL, carry_distance_mass = NULL;`},
		// seed のタグへの利用者の編集を、seed の「正しい値」へ戻してしまう型(レビュー 中-3)。
		{"tags_seed_reset", "tags", `UPDATE tags SET name = '練習中', color = '#3B82F6' WHERE id = 2;`},
		// 行は残るが値が変わる型(件数だけ見ていたら見逃す)。
		{"combos_value_rewritten", "combos", `UPDATE combos SET damage = NULL;`},
		// ゴミ箱の行だけが消える型(deleted_at を持つ行を「消してよいもの」と誤読したマイグレ)。
		{"combos_trash_purged", "combos", `DELETE FROM combos WHERE deleted_at IS NOT NULL;`},
	}

	// ★userRowTables の全表が destroyCases に 1 本以上あること(表を足して破壊確認を足し忘れる型を止める)。
	covered := map[string]bool{}
	for _, c := range destroyCases {
		covered[c.table] = true
	}
	for _, tb := range userRowTables {
		if !covered[tb.name] {
			t.Errorf("%s: 破壊確認が無い(destroyCases へ足すこと)", tb.name)
		}
	}

	for _, c := range destroyCases {
		t.Run(c.name, func(t *testing.T) {
			t.Parallel()
			src := overlayMigration(t, c.upSQL)
			problems := checkForwardCompat(t, src, v010MaxVersion)
			prefix := "(2) " + c.table + ":"
			for _, p := range problems {
				if strings.HasPrefix(p, prefix) {
					return
				}
			}
			t.Errorf("利用者の行を壊すマイグレ %q を重ねたのに、主張 (2) が %s を名指ししなかった(検査が黙って緑になる)\n  返った問題=%v",
				c.upSQL, c.table, problems)
		})
	}
}
