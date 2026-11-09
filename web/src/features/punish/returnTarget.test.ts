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

  it("目印を持たない戻り先(node なし ・他の画面)には id を足さない", () => {
    const plain = buildPunishReturnUrl(1, 2, "block");
    expect(withRegisteredCombo(plain, 321)).toBe(plain);
    expect(withRegisteredCombo("/combos/5", 321)).toBe("/combos/5");
  });

  // ★M43-15: 手動確認レーンの目印(focusLane=manual ・相手技だけ)。
  it("手動確認ノードの戻り先は相手技と manual だけを持ち、読み戻せる", () => {
    const url = buildPunishReturnUrl(1, 2, "block", { opponentMoveId: 20, lane: "manual" });
    expect(url).toBe("/punish/search?self=1&opp=2&guard=block&focusOpp=20&focusLane=manual");
    const params = new URLSearchParams(url.split("?")[1]);
    expect(parsePunishReturnTarget(params)).toEqual({
      opponentMoveId: 20,
      lane: "manual",
      registeredComboId: null,
    });
  });

  it("手動確認ノードの戻り先にも保存したコンボの id を足せる", () => {
    const url = withRegisteredCombo(
      buildPunishReturnUrl(1, 2, "block", { opponentMoveId: 20, lane: "manual" }),
      77,
    );
    expect(url.endsWith("&registered=77")).toBe(true);
    expect(parsePunishReturnTarget(new URLSearchParams(url.split("?")[1]))).toEqual({
      opponentMoveId: 20,
      lane: "manual",
      registeredComboId: 77,
    });
  });

  it("manual のときは始動技を見ない(付いていても読まない)", () => {
    expect(
      parsePunishReturnTarget(new URLSearchParams("focusOpp=20&focusStarter=100&focusLane=manual")),
    ).toEqual({ opponentMoveId: 20, lane: "manual", registeredComboId: null });
  });

  it.each([
    ["相手技が無い", "focusStarter=100&focusLane=dash"],
    ["始動技が数でない", "focusOpp=10&focusStarter=abc&focusLane=dash"],
    ["0 以下の id", "focusOpp=0&focusStarter=100&focusLane=dash"],
    ["知らないレーン", "focusOpp=10&focusStarter=100&focusLane=air"],
    ["小数", "focusOpp=1.5&focusStarter=100&focusLane=dash"],
    ["成立ツリーのレーンで始動技が無い", "focusOpp=10&focusLane=dash"],
    ["manual で相手技が無い", "focusLane=manual"],
    ["manual で相手技が壊れている", "focusOpp=x&focusLane=manual"],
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
