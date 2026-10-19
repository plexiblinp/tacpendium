import { describe, expect, it } from "vitest";

import {
  buildPunishReturnUrl,
  hasPunishReturnParams,
  parsePunishReturnTarget,
  stripPunishReturnParams,
  withRegisteredCombo,
} from "./returnTarget";

// ★M43-14: 確定反撃サーチの戻り先の目印(組み立て ・読み取り ・消去)。
describe("returnTarget", () => {
  const node = { opponentMoveId: 10, starterMoveId: 100, lane: "dash" };

  it("目印なしの戻り先は今までと同じ形", () => {
    expect(buildPunishReturnUrl(1, 2, "block")).toBe("/punish/search?self=1&opp=2&guard=block");
  });

  it("成立ツリーの戻り先は開くノードの目印を持ち、読み戻せる", () => {
    const url = buildPunishReturnUrl(1, 2, "just_parry", node);
    expect(url).toBe(
      "/punish/search?self=1&opp=2&guard=just_parry&focusOpp=10&focusStarter=100&focusLane=dash",
    );
    const params = new URLSearchParams(url.split("?")[1]);
    expect(parsePunishReturnTarget(params)).toEqual({ ...node, registeredComboId: null });
  });

  it("保存したコンボの id を足すと registeredComboId として読める", () => {
    const url = withRegisteredCombo(buildPunishReturnUrl(1, 2, "block", node), 321);
    expect(url.endsWith("&registered=321")).toBe(true);
    const params = new URLSearchParams(url.split("?")[1]);
    expect(parsePunishReturnTarget(params)?.registeredComboId).toBe(321);
  });

  it("目印を持たない戻り先(手動確認レーン ・他の画面)には id を足さない", () => {
    const manual = buildPunishReturnUrl(1, 2, "block");
    expect(withRegisteredCombo(manual, 321)).toBe(manual);
    expect(withRegisteredCombo("/combos/5", 321)).toBe("/combos/5");
  });

  it.each([
    ["相手技が無い", "focusStarter=100&focusLane=dash"],
    ["始動技が数でない", "focusOpp=10&focusStarter=abc&focusLane=dash"],
    ["0 以下の id", "focusOpp=0&focusStarter=100&focusLane=dash"],
    ["知らないレーン", "focusOpp=10&focusStarter=100&focusLane=air"],
    ["小数", "focusOpp=1.5&focusStarter=100&focusLane=dash"],
  ])("壊れた目印は null(今までどおりの表示): %s", (_name, query) => {
    expect(parsePunishReturnTarget(new URLSearchParams(query))).toBeNull();
  });

  it("registered だけ壊れているときはキャンセル扱い(ノードは開く)", () => {
    const params = new URLSearchParams(
      "focusOpp=10&focusStarter=100&focusLane=ground&registered=x",
    );
    expect(parsePunishReturnTarget(params)).toEqual({
      opponentMoveId: 10,
      starterMoveId: 100,
      lane: "ground",
      registeredComboId: null,
    });
  });

  it("消去は目印だけを落とし、検索の条件は残す", () => {
    const params = new URLSearchParams(
      "self=1&opp=2&guard=block&focusOpp=10&focusStarter=100&focusLane=dash&registered=3",
    );
    expect(hasPunishReturnParams(params)).toBe(true);
    const stripped = stripPunishReturnParams(params);
    expect(stripped.toString()).toBe("self=1&opp=2&guard=block");
    expect(hasPunishReturnParams(stripped)).toBe(false);
  });
});
