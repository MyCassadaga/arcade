import { describe, it, expect } from "vitest";
import type { DinoCommand, DinoWorld } from "@team-arcade/shared";
import {
  createDinoState,
  handleDinoCommand,
  getDinoPublicView,
  dinoNeedsSimulation,
} from "./index";
const ID = "11111111-1111-4111-8111-111111111111";
function fresh(): DinoWorld {
  return createDinoState(
    {
      players: ["a", "b"].map((id) => ({
        id,
        displayName: id,
        isHost: id === "a",
        score: 0,
        connected: true,
      })),
      now: 0,
      random: () => 0.5,
    },
    ID,
  );
}
function input(
  world: DinoWorld,
  actor: string,
  now: number,
  extra: Partial<Extract<DinoCommand, { type: "dino.input" }>> = {},
  connected?: readonly string[],
): DinoWorld {
  return handleDinoCommand(
    world,
    {
      type: "dino.input",
      gameInstanceId: ID,
      sequence: world.players[actor]!.sequence + 1,
      x: 0,
      z: 0,
      rise: 0,
      run: false,
      jump: false,
      yaw: 0,
      duration: 200,
      ...extra,
    },
    actor,
    now,
    connected,
  ).state;
}
function run(
  order: readonly string[],
  stagger = 0,
  planet = false,
  count = 30,
) {
  let world = fresh();
  Object.assign(world.players.b!, { x: 2, y: 1, z: -5 });
  if (planet)
    Object.assign(world.players.a!, { x: -3, y: 1, z: -4, planet: true });
  for (let tick = 1; tick <= count; tick++)
    for (const [index, id] of order.entries())
      world = input(world, id, tick * 200 + index * stagger);
  return world;
}
describe("Dino shared NPC clock", () => {
  it.each([0, 5, 37])(
    "advances the same NPCs and health under reversed send order with %ims stagger",
    (stagger) => {
      const first = run(["a", "b"], stagger),
        reverse = run(["b", "a"], stagger);
      expect(reverse.enemies).toEqual(first.enemies);
      expect(reverse.players.a!.health).toBeCloseTo(first.players.a!.health);
      expect(reverse.players.b!.health).toBeCloseTo(first.players.b!.health);
      expect(first.enemies[0]!.x).toBeGreaterThan(-2);
      expect(first.players.b!.health).toBeLessThan(100);
      expect(first.players.a!.health).toBe(100);
    },
  );
  it("advances encounters on both destinations independently of sender", () => {
    const first = run(["a", "b"], 5, true, 10),
      reverse = run(["b", "a"], 5, true, 10);
    expect(reverse.enemies).toEqual(first.enemies);
    for (const id of ["a", "b"]) {
      expect(reverse.players[id]!.health).toBeCloseTo(
        first.players[id]!.health,
      );
      expect(first.players[id]!.health).toBeLessThan(100);
    }
    expect(first.enemies.find((e) => e.id === "titan")!.x).toBeGreaterThan(-7);
  });
  it("does not expose stale/disconnected seats or catch up offline time", () => {
    const base = fresh();
    Object.assign(base.players.b!, { x: 2, y: 1, z: -5 });
    const stale = input(base, "a", 5000);
    expect(stale.time).toBeCloseTo(0.25);
    expect(stale.enemies[0]!.x).toBe(-2);
    expect(stale.players.b!.health).toBe(100);
    const disconnected = input(base, "a", 200, {}, ["a"]);
    expect(disconnected.enemies[0]!.x).toBe(-2);
    expect(disconnected.players.b!.health).toBe(100);
  });
});
describe("Dino destination and evolving exposure", () => {
  it.each(["human", "velociraptor"] as const)(
    "allows grounded %s jumps at Viridia x13 without enabling water jumps",
    (form) => {
      const world = fresh();
      Object.assign(world.players.a!, {
        form,
        planet: true,
        x: 13,
        y: 1,
        z: 8,
        grounded: true,
      });
      const jumped = input(world, "a", 200, { jump: true });
      expect(jumped.players.a!.y).toBeGreaterThan(1.5);
      Object.assign(world.players.a!, {
        planet: false,
        x: 13,
        y: -0.7,
        grounded: true,
      });
      const water = input(world, "a", 200, { jump: true });
      expect(water.players.a!.y).toBeLessThanOrEqual(0);
      expect(water.players.a!.vy).toBe(0);
    },
  );
  it("keeps stationary future weather/hazard exposure active while healthy camp stays silent", () => {
    let world = fresh();
    const player = world.players.a!;
    expect(dinoNeedsSimulation(getDinoPublicView(world), player)).toBe(false);
    Object.assign(player, { x: 8, y: 1, z: -15 });
    expect(dinoNeedsSimulation(getDinoPublicView(world), player)).toBe(true);
    for (let tick = 1; tick <= 40; tick++)
      world = input(world, "a", tick * 200);
    expect(world.players.a!.health).toBeLessThan(99);
    expect(world.players.a!).toMatchObject({ x: 8, z: -15 });
    Object.assign(world.players.a!, { x: 0, y: 1, z: -11, health: 100 });
    expect(
      dinoNeedsSimulation(getDinoPublicView(world), world.players.a!),
    ).toBe(true);
  });
});
