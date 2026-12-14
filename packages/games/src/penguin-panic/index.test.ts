import { describe, expect, it } from "vitest";
import type { PenguinIsland } from "@team-arcade/shared";
import {
  advancePenguinDue, createPenguinGame, penguinHostAction, penguinIcebergs, penguinPick,
  penguinStageLost, projectPenguinPrivate, projectPenguinPublic, type PenguinState
} from "./index";

const instance = "96d492de-288b-431c-876f-16f064bdfe9e";
const context = (now: number, random = () => 0, stageConnected = true) => ({ now, random, stageConnected });
const ids = (count: number) => Array.from({ length: count }, (_, index) => `player-${index + 1}`);
const game = (count: number, practice = false) => {
  const lobby = createPenguinGame(instance);
  return penguinHostAction(practice ? lobby : { ...lobby, phase: "practiceComplete" },
    practice ? "practice" : "start", ids(count), context(1), () => instance);
};
const pick = (state: PenguinState, player: string, island: PenguinIsland, sequence = 1) =>
  penguinPick(state, player, { action: "pick", instance, segment: state.segment, island, sequence }, state.deadline! - 1);
const due = (state: PenguinState, random?: () => number, stageConnected = true) =>
  advancePenguinDue(state, context(state.deadline!, random, stageConnected));

describe("Penguin Panic rounds", () => {
  it.each([[2, 2], [3, 2], [4, 3], [8, 3], [9, 4], [100, 4]])("uses the expected board for %i players", (players, islands) => {
    expect(penguinIcebergs(players)).toHaveLength(islands);
  });

  it("runs a 15-second practice without forcing choices, charging misses or removing players", () => {
    const state = game(2, true);
    expect(state.deadline).toBe(15_001);
    expect(advancePenguinDue(state, context(15_000))).toBe(state);
    const reveal = due(state);
    expect(reveal.outcome).toMatchObject({ kind: "practiceEmpty", counts: { 1: 0, 2: 0 } });
    const done = due(due(reveal));
    expect(done.phase).toBe("practiceComplete");
    expect(done.active).toEqual(ids(2));
    expect(done.misses).toEqual({});
  });

  it("keeps saved choices private until lock, shows complete counts together and commits survivors at splash", () => {
    let state = game(4);
    state = pick(pick(pick(pick(state, "player-1", 3), "player-2", 2), "player-3", 1), "player-4", 1);
    state = pick(state, "player-1", 2, 3);
    expect(() => pick(state, "player-1", 1, 2)).toThrow("A newer pick");
    expect(projectPenguinPublic(state, "HELLO", true, 0)).not.toHaveProperty("picks");
    expect(projectPenguinPublic(state, "HELLO", true, 0).outcome).toBeNull();
    expect(projectPenguinPrivate(state, "player-1", false).pick).toBe(2);
    expect(projectPenguinPrivate(state, "stage", true).pick).toBeNull();
    const reveal = due(state, () => 0.99);
    expect(reveal.outcome).toEqual({ kind: "tie", sunk: 2, counts: { 1: 2, 2: 2, 3: 0 }, departures: 0, remaining: 2 });
    expect(reveal.active).toHaveLength(4);
    const splash = due(reveal);
    expect(splash.active).toEqual(["player-3", "player-4"]);
    expect(projectPenguinPrivate(splash, "player-2", false).result).toBe("swimming");
    expect(due(splash).phase).toBe("duel");
  });

  it("keeps exactly one randomly drawn survivor after unanimity and resolves ahead of pause", () => {
    const state = ids(4).reduce((round, id) => pick(round, id, 2), game(4));
    const reveal = due(penguinStageLost(state), () => 0.51, false);
    expect(reveal.outcome).toMatchObject({ kind: "fragment", sunk: 2, remaining: 1 });
    const winner = due(due(reveal), () => 0, false);
    expect(winner).toMatchObject({ phase: "winner", winner: "player-3", deadline: null });
  });

  it("lets three penguins finish on a 2–1 split", () => {
    const state = pick(pick(pick(game(3), "player-1", 1), "player-2", 1), "player-3", 2);
    expect(due(due(due(state))).winner).toBe("player-3");
  });

  it("draws a two-player duel result once and conceals the result for the first three seconds", () => {
    const state = game(2);
    const view = projectPenguinPublic(state, "HELLO", true, 1);
    expect(view).toMatchObject({ phase: "duel", swimmer: null, winner: null, deadline: 3001 });
    const fish = due(state, () => { throw new Error("A loaded duel cannot redraw"); });
    expect(projectPenguinPublic(fish, "HELLO", true, 3001)).toMatchObject({ swimmer: "player-1", winner: "player-2" });
    expect(due(fish)).toMatchObject({ phase: "winner", winner: "player-2" });
  });

  it("holds after zero responses without incurring misses or drawing, then repeats with a full clock", () => {
    const state = { ...game(4), misses: { "player-3": 1 } };
    const held = due(state, () => { throw new Error("An empty round cannot draw"); });
    expect(held).toMatchObject({ hold: "noPicks", misses: state.misses, deadline: null });
    const resumed = penguinHostAction(held, "resume", [], context(50_000), () => instance);
    expect(resumed).toMatchObject({ phase: "pick", round: state.round, deadline: 65_000 });
  });

  it("uses a private automatic first pick, resets on submission, and forfeits a second miss before counting", () => {
    let state: PenguinState = { ...game(5), misses: { "player-2": 1, "player-3": 1 } };
    state = pick(pick(pick(state, "player-1", 2), "player-3", 1), "player-5", 1);
    const reveal = due(state);
    expect(reveal.departures).toEqual(["player-2"]);
    expect(reveal.misses["player-3"]).toBe(0);
    expect(projectPenguinPrivate(reveal, "player-4", false).automatic).toBe(1);
    expect(projectPenguinPrivate(reveal, "player-3", false).automatic).toBeNull();
    expect(reveal.outcome).toMatchObject({ counts: { 1: 3, 2: 1, 3: 0 }, remaining: 1 });
  });

  it("holds a queued pause before a duel starts and gives the duel its whole timer on resume", () => {
    const state = pick(pick(pick(pick(game(4), "player-1", 1), "player-2", 1), "player-3", 2), "player-4", 3);
    const held = due(due(due(penguinStageLost(state), undefined, false), undefined, false), undefined, false);
    expect(held).toMatchObject({ phase: "held", hold: "stage", finalists: [], winner: null });
    const duel = penguinHostAction(held, "resume", [], context(80_000), () => instance);
    expect(duel).toMatchObject({ phase: "duel", finalists: ["player-3", "player-4"], deadline: 83_000 });
  });
});
