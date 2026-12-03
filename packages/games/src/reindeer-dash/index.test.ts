import { describe, expect, it } from "vitest";
import {
  advanceReindeer,
  createReindeerState,
  handleReindeerCommand,
  reindeerObstacles,
  reindeerJumpHeight,
} from "./index";
import type { ReindeerState } from "./index";
import {
  DEFAULT_REINDEER_SETTINGS,
  reindeerCommandSchema,
  reindeerSettingsSchema,
} from "@team-arcade/shared";
import type { PlayerView } from "@team-arcade/shared";
const players = (count: number): PlayerView[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `p${i}`,
    displayName: `Rider ${i}`,
    connected: true,
    isHost: i === 0,
    score: 0,
  }));
const instance = "00000000-0000-4000-8000-000000000001";
function race(count = 1, teams = 1, bots = false) {
  const roster = players(count);
  let state = createReindeerState(
    { players: roster, now: 10000, random: () => 0.5 },
    instance,
    { ...DEFAULT_REINDEER_SETTINGS, teams, allowBots: bots, fillBots: bots },
  );
  state.riders.forEach((r) => {
    r.ready = true;
  });
  state = handleReindeerCommand(
    state,
    { type: "reindeer.begin", gameInstanceId: instance },
    "p0",
    10000,
    () => 0.5,
    true,
    roster,
  ).state;
  return { state, roster };
}
describe("Reindeer Dash authoritative race", () => {
  it("shares a versioned deterministic difficulty-specific course", () => {
    expect(reindeerObstacles("easy")).toEqual(reindeerObstacles("easy"));
    expect(reindeerObstacles("hard").length).toBeGreaterThan(
      reindeerObstacles("easy").length,
    );
  });
  it.each([
    ["takeoff on the crossing tick", 0, true, true],
    ["apex", 17500, false, false],
    ["landing", 17100, false, true],
  ] as const)("uses physical obstacle clearance at %s", (_name, jumpUntil, jump, falls) => {
    const { state, roster } = race();
    state.phase = "racing"; state.serverTime = 17000; state.teams[0]!.progress = 49.2; state.teams[0]!.jumpUntil = jumpUntil;
    state.inputs.p0 = { seq: 1, steer: 0, jump, until: 18000, leg: 0 };
    const next = advanceReindeer(state, 17050, roster).state;
    expect(next.teams[0]!.fallUntil > 17050).toBe(falls);
    if (!falls) { expect(reindeerJumpHeight(jumpUntil, 17050)).toBeCloseTo(1.6); expect(next.teams[0]!.jumpPresentUntil).toBe(jumpUntil); }
  });
  it("interpolates lane at the obstacle crossing instead of using the end-of-tick position", () => {
    const { state, roster } = race(); state.phase = "racing"; state.serverTime = 17000;
    Object.assign(state.teams[0]!, { progress: 49.92, lane: 1.3 });
    state.inputs.p0 = { seq: 1, steer: -1, jump: false, until: 18000, leg: 0 };
    const next = advanceReindeer(state, 17050, roster).state;
    expect(next.teams[0]!.lane).toBeCloseTo(1.06); expect(next.teams[0]!.fallUntil).toBe(0);
  });

  it("balances humans, caps teams and draws only ten team race states at 100 riders", () => {
    const { state, roster } = race(100, 10);
    expect(state.teams).toHaveLength(10);
    expect(state.teams.every((t) => t.members.length === 10)).toBe(true);
    const done = advanceReindeer(state, 300000, roster).state;
    expect(done.phase).toBe("gameResults");
    expect(
      done.teams.every((t) => t.progress === 1200 && t.splits.length === 10),
    ).toBe(true);
  });
  it("unequal teams cover identical distances and handoffs preserve progress without time penalty", () => {
    const { state, roster } = race(5, 2);
    expect(state.teams.map((t) => t.members.length)).toEqual([3, 2]);
    const done = advanceReindeer(state, 300000, roster).state;
    expect(done.teams[0]!.finishedAt).toBe(done.teams[1]!.finishedAt);
    expect(done.teams.map((t) => t.progress)).toEqual([1200, 1200]);
    expect(done.teams[0]!.splits.reduce((a, b) => a + b, 0)).toBe(
      done.teams[0]!.finishedAt! - done.startedAt!,
    );
  });
  it("recovers the identical unattended race across eviction, including falls only once", () => {
    const { state, roster } = race();
    const once = advanceReindeer(state, 200000, roster).state;
    let chunked = state;
    for (let now = 10100; now <= 200000; now += 100)
      chunked = advanceReindeer(
        JSON.parse(JSON.stringify(chunked)) as ReindeerState,
        now,
        roster,
      ).state;
    expect(chunked).toEqual(once);
    const disconnected = advanceReindeer(
      state,
      200000,
      roster.map((p) => ({ ...p, connected: false })),
    ).state;
    expect(disconnected).toEqual(once);
  });
  it("accepts sequenced active-leg inputs and rejects observers, stale legs, future races and floods", () => {
    const { state: initial, roster } = race(2);
    const state = advanceReindeer(initial, 14500, roster).state;
    const command = {
      type: "reindeer.input" as const,
      gameInstanceId: instance,
      race: 1,
      leg: 0,
      seq: 1,
      steer: 1,
      jump: true,
    };
    const next = handleReindeerCommand(
      state,
      command,
      "p0",
      14500,
      () => 0.5,
      true,
      roster,
    ).state;
    expect(next.inputs.p0!.jump).toBe(true);
    expect(() =>
      handleReindeerCommand(
        next,
        command,
        "p0",
        14600,
        () => 0.5,
        true,
        roster,
      ),
    ).toThrow();
    expect(() =>
      handleReindeerCommand(
        next,
        { ...command, seq: 2 },
        "p1",
        14600,
        () => 0.5,
        false,
        roster,
      ),
    ).toThrow();
    expect(() =>
      handleReindeerCommand(
        next,
        { ...command, seq: 2, leg: 1 },
        "p0",
        14600,
        () => 0.5,
        true,
        roster,
      ),
    ).toThrow();
    expect(() =>
      handleReindeerCommand(
        next,
        { ...command, seq: 2, race: 2 },
        "p0",
        14600,
        () => 0.5,
        true,
        roster,
      ),
    ).toThrow();
    expect(() =>
      handleReindeerCommand(
        next,
        { ...command, seq: 2 },
        "p0",
        14501,
        () => 0.5,
        true,
        roster,
      ),
    ).toThrow();
  });
  it("bounds bot fill by the configured total capacity including watchers", () => {
    const roster = players(6);
    let state = createReindeerState(
      { players: roster, now: 10000, random: () => 0.5 },
      instance,
      {
        ...DEFAULT_REINDEER_SETTINGS,
        maxPlayers: 10,
        teams: 2,
        allowBots: true,
        fillBots: true,
      },
    );
    state.riders.forEach((r) => {
      r.ready = true;
      r.spectator = r.id !== "p0";
    });
    state = handleReindeerCommand(
      state,
      { type: "reindeer.begin", gameInstanceId: instance },
      "p0",
      10000,
      () => 0.5,
      true,
      roster,
    ).state;
    expect(state.riders.length).toBe(10);
    expect(state.teams.flatMap((t) => t.members)).toHaveLength(5);
  });
  it("requires readiness, host authority and bounded strict protocol", () => {
    const { state, roster } = race();
    const initial = createReindeerState(
      { players: roster, now: 0, random: () => 0.5 },
      instance,
    );
    expect(() =>
      handleReindeerCommand(
        initial,
        { type: "reindeer.begin", gameInstanceId: instance },
        "p0",
        0,
        () => 0.5,
        true,
        roster,
      ),
    ).toThrow();
    expect(() =>
      handleReindeerCommand(
        initial,
        {
          type: "reindeer.settings",
          gameInstanceId: instance,
          settings: DEFAULT_REINDEER_SETTINGS,
        },
        "p0",
        0,
        () => 0.5,
        false,
        roster,
      ),
    ).toThrow();
    expect(
      reindeerSettingsSchema.safeParse({
        ...DEFAULT_REINDEER_SETTINGS,
        maxPlayers: 101,
      }).success,
    ).toBe(false);
    expect(
      reindeerCommandSchema.safeParse({
        type: "reindeer.input",
        gameInstanceId: instance,
        race: state.race,
        leg: 0,
        seq: 1,
        steer: 2,
        jump: false,
      }).success,
    ).toBe(false);
  });
});
