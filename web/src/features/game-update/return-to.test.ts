import { describe, expect, it } from "vitest";

import {
  GAME_UPDATE_COMBOS_PATH,
  gameUpdateReturnState,
  readGameUpdateReturnState,
} from "./return-to";

describe("gameUpdateReturnState", () => {
  it("専用画面から開いたときだけ戻り先を返す", () => {
    expect(gameUpdateReturnState(true)).toEqual({ returnTo: GAME_UPDATE_COMBOS_PATH });
    expect(gameUpdateReturnState(false)).toBeUndefined();
  });
});

describe("readGameUpdateReturnState", () => {
  it("専用画面のパスだけを通す", () => {
    expect(readGameUpdateReturnState({ returnTo: "/game-update/combos" })).toEqual({
      returnTo: "/game-update/combos",
    });
  });

  it("state が無い・別のパス・fromSave だけのときは引き継がない", () => {
    expect(readGameUpdateReturnState(null)).toBeUndefined();
    expect(readGameUpdateReturnState(undefined)).toBeUndefined();
    expect(readGameUpdateReturnState({ returnTo: "https://example.com" })).toBeUndefined();
    expect(readGameUpdateReturnState({ returnTo: "/combos" })).toBeUndefined();
    expect(readGameUpdateReturnState({ fromSave: true })).toBeUndefined();
  });
});
