package validation

// CodeReferenceMissing は、確定反撃の操作(始動技の検証 ・使わない反撃 ・確定反撃のない技 ・採用)が
// 受け取った id(キャラ ・技 ・コンボ)が存在しないことを表す(M57-01 F-05・ERROR)。
// 番号は DES-006 1.65.0 の VAL-C21(CHANGE-302。M57-02 で仮の名前から差し替えた)。
// ★着手前は FK 違反で 500 だった(監査 2026-11-10 §3)。API(internal/api/punish)が
//
//	punish.RefMissingError を本コードの issue へ写し、400 validation_failed で返す。
const CodeReferenceMissing = "VAL-C21"
