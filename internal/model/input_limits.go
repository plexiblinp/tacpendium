package model

// 入力の上限(M57-02・監査 F-06。VAL-C22〜C25 ・VAL-S10 ・VAL-S11 ／ M67-01・VAL-PC02 ・VAL-PC05)。
//
// ★★値の正本は本定数である(値は開発者が決めた＝2026-11-12)。サービス層(validation の
// VAL-C22〜C25 ・setup の VAL-S10 ・S11)・CSV の取り込み(csvcore)・画面
// (web/src/constants/input-limits.ts)が同じ値を使う。一致は input_limits_sync_test.go が
// TS を読んで確かめる(片側だけ変えると赤)。
//
// ★字数はコードポイント数で数える(Go は utf8.RuneCountInString)。画面の zod 4 の
// string().max() もコードポイント数で数えるため、保存の判定は一致する(M57-02 §9.4-1)。
// ★ただし入力欄の HTML の maxLength は UTF-16 の単位で数える(絵文字などの 1 字が 2)。⇒ 画面の
// 入力欄はサーバより少し厳しく止まることがある(緩む向きには割れない)。
// ★DB の CHECK 制約は付けない(DES-006 §1＝サービス層が主たる検証の責任者)。
// ★既存の行は書き換えない。上限を超える既存の行は、保存し直すときに ERROR で止まる(M57-02 §9.4-2)。
const (
	// MaxComboMemoLength はコンボのメモ(combos.memo)の字数の上限(VAL-C22)。
	MaxComboMemoLength = 2000
	// MaxComboStepCount はコンボのレシピのステップ数の上限(VAL-C23)。
	MaxComboStepCount = 200
	// MaxComboMediaLength はメディア 3 列(link ・video_path ・image_path)それぞれの字数の上限(VAL-C24)。
	MaxComboMediaLength = 2000
	// MaxStepNotesLength はステップの修飾の自由文(modifiers.notes)の字数の上限
	// (コンボ＝VAL-C25 ・セットプレイ＝VAL-S11)。
	// ★画面の入力欄はこれより厳しい 200 字(web/src/features/combo/schema.ts)。サーバは
	//   API ・CSV の入口の上限であり、画面より緩い側で矛盾しない。
	MaxStepNotesLength = 2000
	// MaxSetupStepCount はセットプレイのレシピのステップ数の上限(VAL-S10)。
	MaxSetupStepCount = 200
	// MaxSetupTextLength はセットプレイの自由文の列(name ・description)の字数の上限(VAL-S11)。
	MaxSetupTextLength = 2000
)

// 他プレイヤー比較の入力の上限(M67-01・VAL-PC02 ・VAL-PC05。値は開発者が決めた＝2026-12-02 の Plan の回答)。
// ★件数の上限は DoS 避け(丸ごと保存の本文の大きさに天井を置く)。字数は上と同じくコードポイント数で数える。
const (
	// MaxPlayerCompareTextLength は自由入力の欄(題 ・相手のカテゴリ ・当時の自分の状態 ・相手の名前 ・ID ・状態 ・
	// 項目の文 ・軸の名前 ・評価の文)それぞれの字数の上限(VAL-PC02)。
	MaxPlayerCompareTextLength = 2000
	// MaxPlayerCompareTargets は 1 つの記録に置ける相手(列)の数の上限(VAL-PC05)。
	MaxPlayerCompareTargets = 20
	// MaxPlayerCompareItemsPerGroup は相手 1 人の 1 グループ(can ／ cannot)に置ける項目の数の上限(VAL-PC05)。
	MaxPlayerCompareItemsPerGroup = 50
	// MaxPlayerCompareAxes は 1 つの記録に置けるカスタム軸の数の上限(VAL-PC05)。
	MaxPlayerCompareAxes = 20
)
