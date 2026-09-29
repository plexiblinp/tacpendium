import { describe, expect, it } from "vitest";

import { isRestarted, waitForRestart, type PollResult } from "./restart-wait";

describe("isRestarted", () => {
  it("bootId が変わったら済んだ", () => {
    expect(isRestarted("a", { kind: "ok", bootId: "b" })).toBe(true);
  });
  it("同じ bootId・空の bootId はまだ", () => {
    expect(isRestarted("a", { kind: "ok", bootId: "a" })).toBe(false);
    expect(isRestarted("a", { kind: "ok", bootId: "" })).toBe(false);
  });
  it("★401 は済んだとみなす(セッションは再起動で消える)", () => {
    expect(isRestarted("a", { kind: "unauthorized" })).toBe(true);
  });
  it("つながらない間は待つ", () => {
    expect(isRestarted("a", { kind: "unreachable" })).toBe(false);
  });
});

describe("waitForRestart", () => {
  function deps(results: PollResult[]) {
    let t = 0;
    let i = 0;
    return {
      poll: async () => results[Math.min(i++, results.length - 1)],
      sleep: async (ms: number) => {
        t += ms;
      },
      now: () => t,
      calls: () => i,
    };
  }

  it("落ちる → つながらない → 新しい bootId で済む", async () => {
    const d = deps([
      { kind: "ok", bootId: "a" },
      { kind: "unreachable" },
      { kind: "ok", bootId: "b" },
    ]);
    await expect(waitForRestart("a", d, 10_000, 1_000)).resolves.toBe("restarted");
    expect(d.calls()).toBe(3);
  });

  it("上限までに済まなければ timeout", async () => {
    const d = deps([{ kind: "unreachable" }]);
    await expect(waitForRestart("a", d, 5_000, 1_000)).resolves.toBe("timeout");
  });
});
