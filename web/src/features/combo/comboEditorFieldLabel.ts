// 検証の課題の field を、画面の欄の呼び名へ写す(エラーの一覧が使う)。
import { STARTER_MEATY_LABEL_KEY } from "@/constants/combo-list";
import type { Translate } from "@/lib/translate";

import {
  GAUGE_AT_START_LABEL_KEYS,
  GAUGE_CONSUMED_LABEL_KEYS,
} from "./labels";

// ★★M29-01: 始動側 2 件が短縮形「ドライブゲージ」「SAゲージ」だった。
//   ⇒ 正典(GAUGE_AT_START_LABEL_KEYS)へ寄せた。**同じ欄がエラー表示のときだけ
//     別の呼び名になる**状態だったためである。★語は 2 か所に書かない(E-76)。
// ★M51-02a: 表は欄名の i18n キーを持ち、fieldLabel が t で引く(旧: 日本語の直書きと
//   GAUGE_*_LABEL_JA ／ STARTER_MEATY_LABEL の日本語の写し)。ゲージ・持続当ては
//   欄の正典のキー(注記の括弧を含まない語幹)をそのまま指す。
const FIELD_LABEL_KEYS: Record<string, string> = {
  damage: "comboEditor.fieldLabel.damage",
  driveAvailableAtStart: GAUGE_AT_START_LABEL_KEYS.drive,
  saAvailableAtStart: GAUGE_AT_START_LABEL_KEYS.sa,
  driveDamage: "comboEditor.fieldLabel.driveDamage",
  saGaugeConsumed: GAUGE_CONSUMED_LABEL_KEYS.sa,
  driveGaugeConsumed: GAUGE_CONSUMED_LABEL_KEYS.drive,
  knockdownAdvantage: "comboEditor.fieldLabel.knockdownAdvantage",
  memo: "comboEditor.fieldLabel.memo",
  link: "comboEditor.fieldLabel.link",
  videoPath: "comboEditor.fieldLabel.videoPath",
  imagePath: "comboEditor.fieldLabel.imagePath",
  characterId: "comboEditor.fieldLabel.characterId",
  starterMoveId: "comboEditor.fieldLabel.starterMoveId",
  // ★M24-04: レシピのエラー(VAL-C09 等)が「steps: …」と出ていた。タブの見出しが
  //   「レシピ」を名乗る以上、リスト側も同じ呼び名にする。
  steps: "comboEditor.fieldLabel.steps",
  position: "comboEditor.fieldLabel.position",
  // ★M37-01: position と同じラベルにしないこと —— ValidationDisplay は field で
  //   引くため、同名だと 2 つのエラーが見分けられなくなる。
  startPositionMass: "comboEditor.fieldLabel.startPositionMass",
  carryDistanceMass: "comboEditor.fieldLabel.carryDistanceMass",
  opponentStance: "comboEditor.fieldLabel.opponentStance",
  hitType: "comboEditor.fieldLabel.hitType",
  opponentSize: "comboEditor.fieldLabel.opponentSize",
  starterMeaty: STARTER_MEATY_LABEL_KEY,
};

export function fieldLabel(path: string, t: Translate): string {
  const direct = FIELD_LABEL_KEYS[path];
  if (direct) return t(direct);
  // ★★ステップ配下は添字付きで来る。そのまま出すと利用者に「steps[0].moveId」と見える。
  //   - バックエンド: `steps[1].moveId`（`stepOrder` は 1 始まり）
  //   - フロント zod: `steps.0.moveId`（配列の添字なので 0 始まり）
  //   ★★何ステップ目かは出さない——2 つの経路で基点が違い、片方に合わせると
  //     もう片方が 1 つずれた番号を表示する。誤った番号を出すより出さない方がよい。
  if (/^steps[[.]\d+[\].]/.test(path)) return t(FIELD_LABEL_KEYS.steps);
  // ★★M27-02a: 同梱セットプレイも同じ形で来る(`setups[1].steps` / `setups[1]`)。
  //   足すまでは「setups[0].steps: レシピは 1 ステップ以上必要です」と生のまま出ていた。
  //   ★★何件目かを出さない理由は steps とは違う。steps は BE(1 始まり)と
  //     FE zod(0 始まり)で基点が食い違うためだが、setups は FE zod が検証しないので
  //     基点が 2 つ無い(BE の添字は setupsToCreate の添字とそのまま一致する)。
  //   ⇒ setups で出さないのは「同時に 2 件以上出ないため要らない」からである
  //     (BE は最初のエラー setup で打ち切る＝internal/service/combo/service.go)。
  if (/^setups[[.]\d+/.test(path)) return t("comboEditor.fieldLabel.setups");
  return path;
}
