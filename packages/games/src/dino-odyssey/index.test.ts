import { describe, it, expect } from "vitest";
import { DINO_FORMS, dinoCommandSchema } from "@team-arcade/shared";
import type { DinoCommand } from "@team-arcade/shared";
import {
  createDinoState,
  handleDinoCommand,
  getDinoPublicView,
  getDinoPrivateView,
  SITES,
  RACE_POINTS,
} from "./index";
const ID = "11111111-1111-4111-8111-111111111111";
const players = ["a", "b"].map((id) => ({
  id,
  displayName: id,
  isHost: id === "a",
  score: 0,
  connected: true,
}));
type Action = DinoCommand extends infer C
  ? C extends DinoCommand
    ? Omit<C, "gameInstanceId" | "sequence">
    : never
  : never;
function harness(two = false) {
  let world = createDinoState(
    { players: two ? players : [players[0]!], now: 0, random: () => 0.5 },
    ID,
  );
  let now = 0;
  const send = (action: Action, actor = "a", elapsed = 200) => {
    now += elapsed;
    world = handleDinoCommand(
      world,
      {
        ...action,
        gameInstanceId: ID,
        sequence: world.players[actor]!.sequence + 1,
      },
      actor,
      now,
    ).state;
    return world.players[actor]!;
  };
  const site = (id: string, actor = "a") => {
    Object.assign(
      world.players[actor]!,
      SITES.find((s) => s.id === id)!,
    );
  };
  const tick = (
    actor = "a",
    extra: Partial<Extract<DinoCommand, { type: "dino.input" }>> = {},
  ) =>
    send(
      {
        type: "dino.input",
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
    );
  return {
    get world() {
      return world;
    },
    send,
    site,
    tick,
    get now() {
      return now;
    },
  };
}
describe("Dino Odyssey adventure systems", () => {
  it("starts human, rejects stale/foreign/unknown commands, bounds movement and preserves failed state", () => {
    const h = harness();
    expect(h.world.players.a!.form).toBe("human");
    const state = structuredClone(h.world);
    expect(() => h.send({ type: "dino.morph", form: "trex" })).toThrow(
      /morpher/,
    );
    expect(h.world).toEqual(state);
    expect(
      dinoCommandSchema.safeParse({
        type: "dino.input",
        gameInstanceId: ID,
        sequence: 1,
        x: 99,
      }).success,
    ).toBe(false);
    expect(() =>
      handleDinoCommand(
        h.world,
        { type: "dino.craft", item: "sticks", sequence: 0, gameInstanceId: ID },
        "a",
        200,
      ),
    ).toThrow(/old action/);
    expect(() =>
      handleDinoCommand(
        h.world,
        {
          type: "dino.craft",
          item: "sticks",
          sequence: 1,
          gameInstanceId: crypto.randomUUID(),
        },
        "a",
        200,
      ),
    ).toThrow(/ended/);
    expect(() =>
      handleDinoCommand(
        h.world,
        { type: "dino.craft", item: "sticks", sequence: 1, gameInstanceId: ID },
        "intruder",
        200,
      ),
    ).toThrow(/active explorer/);
    h.tick("a", { x: 1, run: true });
    expect(h.world.players.a!.x).toBeCloseTo(1.2);
    const previous = h.world.players.a!.x;
    const immediate = handleDinoCommand(
      h.world,
      {
        type: "dino.input",
        x: 1,
        z: 0,
        rise: 0,
        yaw: 0,
        run: true,
        jump: false,
        duration: 250,
        sequence: 2,
        gameInstanceId: ID,
      },
      "a",
      h.now,
    );
    expect(immediate.state.players.a!.x).toBe(previous);
  });
  it("lets a human earn every introductory form with authored systems and no matching form prerequisite", () => {
    const h = harness();
    h.site("sticks");
    h.send({ type: "dino.act", action: "gather", target: "sticks" });
    h.site("quarry");
    h.send({ type: "dino.act", action: "gather", target: "quarry" });
    h.send({ type: "dino.craft", item: "axe" });
    h.site("log");
    h.send({ type: "dino.act", action: "interact", target: "log" });
    h.site("nest");
    h.send({ type: "dino.act", action: "interact", target: "nest" });
    h.site("fruit");
    h.send({ type: "dino.act", action: "gather", target: "fruit" });
    h.site("feed");
    h.send({ type: "dino.act", action: "interact", target: "feed" });
    h.site("egg");
    h.send({ type: "dino.act", action: "interact", target: "egg" });
    h.site("habitat");
    h.send({ type: "dino.act", action: "interact", target: "habitat" });
    for (let i = 0; i < 3; i++) {
      h.site(`trail${i}`);
      h.tick("a", { jump: i === 1 });
    }
    for (let i = 0; i < 3; i++) {
      h.site(`buoy${i}`);
      h.tick();
    }
    h.world.players.a!.inventory.sword = 1;
    Object.assign(h.world.players.a!, h.world.enemies[0]);
    h.send({ type: "dino.act", action: "attack" });
    h.send({ type: "dino.act", action: "attack" });
    expect(h.world.players.a!.unlocks).toEqual(
      expect.arrayContaining([...DINO_FORMS]),
    );
    expect(h.world.players.a!.form).toBe("human");
    h.world.players.a!.inventory.morpher = 1;
    h.send({ type: "dino.morph", form: "pteranodon" });
    h.tick("a", { rise: 1 });
    expect(h.world.players.a!.y).toBeGreaterThan(1);
    h.send({ type: "dino.morph", form: "human" });
    expect(h.world.players.a!.form).toBe("human");
  });
  it("uses distinct tools, resource costs, Jewel catalog crafting and bounded owner-removable construction", () => {
    const h = harness(true);
    const p = h.world.players.a!;
    p.inventory = { sticks: 20, stone: 20, sand: 20, wood: 20 };
    for (const item of [
      "sword",
      "pickaxe",
      "shovel",
      "hoe",
      "axe",
      "morpher",
    ] as const)
      h.send({ type: "dino.craft", item });
    h.send({ type: "dino.act", action: "plant" });
    expect(h.world.players.a!.inventory.food).toBe(2);
    h.site("underground");
    h.send({ type: "dino.act", action: "interact", target: "underground" });
    expect(h.world.players.a!.inventory.freeze).toBe(1);
    h.world.players.a!.inventory = { jewel: 1 };
    h.send({ type: "dino.craft", item: "cage" });
    expect(h.world.players.a!.inventory.cage).toBe(1);
    h.site("camp");
    h.send({
      type: "dino.build",
      x: 3,
      y: 1,
      z: 4,
      material: "cage",
      remove: false,
    });
    expect(h.world.blocks).toHaveLength(1);
    Object.assign(h.world.players.b!, { x: 0, y: 1, z: 4 });
    expect(() =>
      h.send(
        {
          type: "dino.build",
          x: 3,
          y: 1,
          z: 4,
          material: "cage",
          remove: true,
        },
        "b",
      ),
    ).toThrow(/builder/);
    h.send({
      type: "dino.build",
      x: 3,
      y: 1,
      z: 4,
      material: "cage",
      remove: true,
    });
    expect(h.world.blocks).toHaveLength(0);
    expect(h.world.players.a!.inventory.cage).toBe(1);
  });
  it("applies species abilities, aquatic depth, obstacle gates and safe camp before damage/respawn", () => {
    const h = harness();
    h.world.players.a!.inventory.morpher = 1;
    h.world.players.a!.unlocks = [...DINO_FORMS];
    h.site("boulder");
    expect(() =>
      h.send({ type: "dino.act", action: "ability", target: "boulder" }),
    ).toThrow(/T. rex/);
    h.send({ type: "dino.morph", form: "trex" });
    h.send({ type: "dino.act", action: "ability", target: "boulder" });
    expect(h.world.removed).toContain("boulder");
    h.site("barrier");
    h.send({ type: "dino.morph", form: "triceratops" });
    h.send({ type: "dino.act", action: "ability", target: "barrier" });
    expect(h.world.removed).toContain("barrier");
    h.site("deep");
    h.send({ type: "dino.morph", form: "mosasaurus" });
    h.send({ type: "dino.act", action: "interact", target: "deep" });
    expect(h.world.players.a!.inventory.jewel).toBe(1);
    h.site("camp");
    h.send({ type: "dino.morph", form: "human" });
    Object.assign(h.world.enemies[0]!, { x: 0, y: 1, z: 4 });
    for (let i = 0; i < 20; i++) h.tick();
    expect(h.world.players.a!.health).toBe(100);
    h.world.players.a!.health = 0.1;
    Object.assign(h.world.players.a!, {
      planet: true,
      vehicle: null,
      x: 0,
      z: 0,
    });
    h.tick();
    expect(h.world.players.a!).toMatchObject({
      health: 100,
      planet: false,
      x: 0,
      z: 4,
    });
  });
  it("freezes hazards and NPCs for simulation time with two senders and keeps private progress independent", () => {
    const h = harness(true);
    h.world.players.a!.inventory.freeze = 1;
    h.send({ type: "dino.act", action: "freeze" });
    const enemy = structuredClone(h.world.enemies);
    for (let i = 0; i < 5; i++) {
      h.tick("a");
      h.tick("b");
    }
    expect(h.world.enemies).toEqual(enemy);
    expect(h.world.time).toBeGreaterThanOrEqual(2);
    expect(h.world.time).toBeLessThanOrEqual(2.2);
    expect(getDinoPublicView(h.world).players[0]).not.toHaveProperty(
      "inventory",
    );
    expect(getDinoPrivateView(h.world, "b").player.inventory).toEqual({});
    expect(() => h.send({ type: "dino.act", action: "freeze" })).toThrow(
      /recharging/,
    );
  });
  it("allows each room member to earn the combat form after the raider returns", () => {
    const h = harness(true);
    for (const id of ["a", "b"]) {
      h.world.players[id]!.inventory.sword = 1;
      Object.assign(h.world.players[id]!, { x: -2, y: 1, z: -5 });
      if (id === "b") for (let i = 0; i < 32; i++) h.tick("b");
      h.send({ type: "dino.act", action: "attack" }, id);
      h.send({ type: "dino.act", action: "attack" }, id);
      expect(h.world.players[id]!.unlocks).toContain("trex");
    }
  });
  it("steers vehicles, converts at coastal launch, gates space, walks/reboards on planet and returns", () => {
    const h = harness();
    h.site("boat");
    h.send({ type: "dino.act", action: "interact", target: "boat" });
    h.tick("a", { x: 1 });
    expect(h.world.players.a!.x).toBeGreaterThan(14);
    h.send({ type: "dino.act", action: "exitVehicle" });
    h.site("submarine");
    h.send({ type: "dino.act", action: "interact", target: "submarine" });
    h.tick("a", { rise: -1 });
    expect(h.world.players.a!.y).toBeLessThan(-1);
    Object.assign(h.world.players.a!, { x: 14, y: 0, z: 10 });
    h.world.players.a!.inventory.jewel = 1;
    h.send({ type: "dino.act", action: "interact", target: "launch" });
    expect(h.world.players.a!.vehicle).toBe("spaceship");
    expect(() => h.send({ type: "dino.act", action: "travel" })).toThrow(/six/);
    h.world.players.a!.unlocks = [...DINO_FORMS];
    h.send({ type: "dino.act", action: "travel" });
    h.send({ type: "dino.act", action: "exitVehicle" });
    const before = h.world.players.a!.health;
    h.tick();
    expect(h.world.players.a!.health).toBeLessThan(before);
    h.send({ type: "dino.act", action: "interact" });
    h.send({ type: "dino.act", action: "return" });
    expect(h.world.players.a!).toMatchObject({
      planet: false,
      vehicle: "spaceship",
    });
  });
  it.each(["land", "air", "sea"] as const)(
    "shares an ordered %s race with matching form, opponent and completion",
    (kind) => {
      const h = harness();
      Object.assign(h.world.players.a!, RACE_POINTS[kind][0]);
      expect(() => h.send({ type: "dino.race", kind })).toThrow(/matching/);
      h.world.players.a!.form = (
        { land: "velociraptor", air: "pteranodon", sea: "mosasaurus" } as const
      )[kind];
      h.send({ type: "dino.race", kind });
      Object.assign(h.world.players.a!, RACE_POINTS[kind][2]);
      h.tick();
      expect(h.world.players.a!.race!.checkpoint).toBe(0);
      for (const point of RACE_POINTS[kind]) {
        Object.assign(h.world.players.a!, point);
        h.tick();
      }
      expect(h.world.players.a!.race!).toMatchObject({
        checkpoint: 5,
        result: "You won!",
      });
    },
  );
});

describe("Dino introductory challenges and clock boundaries", () => {
  it("requires a real jump at the amber hurdle and allows retrying the timed human buoy sprint", () => {
    const h = harness();
    h.site("trail0");
    h.tick();
    h.site("trail1");
    h.tick();
    expect(h.world.players.a!.quests.velociraptor).toBe(1);
    h.tick("a", { jump: true });
    expect(h.world.players.a!.quests.velociraptor).toBe(2);
    h.site("trail2");
    h.tick();
    expect(h.world.players.a!.unlocks).toContain("velociraptor");
    h.site("buoy0");
    h.tick();
    expect(h.world.players.a!.buoyStarted).not.toBeNull();
    h.site("buoy1");
    h.tick();
    expect(h.world.players.a!.quests.mosasaurus).toBe(2);
    Object.assign(h.world.players.a!, { x: 25, y: 0, z: 10 });
    for (let i = 0; i < 105; i++) h.tick();
    expect(h.world.players.a!.quests.mosasaurus).toBe(0);
    expect(h.world.players.a!.buoyStarted).toBeNull();
    expect(h.world.players.a!.message).toContain("time up");
    for (let i = 0; i < 3; i++) {
      h.site(`buoy${i}`);
      h.tick();
    }
    expect(h.world.players.a!.unlocks).toContain("mosasaurus");
    expect(h.world.players.a!.buoyStarted).toBeNull();
  });
  it("does not double advance shared hazards when two seats send at the same timestamp", () => {
    const h = harness(true);
    const input = (id: string): DinoCommand => ({
      type: "dino.input",
      x: 0,
      z: 0,
      rise: 0,
      yaw: 0,
      run: false,
      jump: false,
      duration: 200,
      gameInstanceId: ID,
      sequence: h.world.players[id]!.sequence + 1,
    });
    const one = handleDinoCommand(h.world, input("a"), "a", 200).state;
    const two = handleDinoCommand(one, input("b"), "b", 200).state;
    expect(two.time).toBe(one.time);
    expect(two.time).toBeCloseTo(0.2);
  });
});

describe("Dino authored cave geometry", () => {
  it("aligns below-grade discovery, descending floor and physical ceilings", async () => {
    const { terrainHeight, dinoCeiling, dinoCaveWallAt } =
      await import("./content");
    const cave = SITES.find((s) => s.id === "cave")!;
    expect(cave).toMatchObject({ x: -5, y: -2, z: -16 });
    expect(terrainHeight(cave.x, cave.z)).toBe(cave.y);
    expect(terrainHeight(-5, -10)).toBeGreaterThan(terrainHeight(-5, -14));
    expect(dinoCeiling(-5, -16) - terrainHeight(-5, -16)).toBeGreaterThan(3);
    expect(dinoCaveWallAt(21, -1.5, -6)).toBe(true);
    expect(dinoCaveWallAt(21, -5, -6)).toBe(false);
    expect(dinoCaveWallAt(23, -5, -8.5)).toBe(true);
    const h = harness();
    h.site("cave");
    h.send({ type: "dino.act", action: "interact", target: "cave" });
    expect(h.world.players.a!.inventory.healing).toBe(1);
    h.world.players.a!.form = "pteranodon";
    for (let i = 0; i < 20; i++) h.tick("a", { rise: 1 });
    expect(h.world.players.a!.y + 1.7).toBeLessThanOrEqual(
      dinoCeiling(-5, -16) + 0.01,
    );
  });
});

describe("Dino supporting build and hurdle surfaces", () => {
  it("lands on a placed platform, runs off and retains roof underside collision", () => {
    const h = harness();
    h.world.blocks = [[0, 1, 0, "wood", "a", false]];
    Object.assign(h.world.players.a!, {
      x: 0,
      y: 3,
      z: 0,
      vy: -1,
      grounded: false,
    });
    for (let i = 0; i < 6; i++) h.tick();
    expect(h.world.players.a!).toMatchObject({ y: 2, grounded: true });
    for (let i = 0; i < 5; i++) h.tick("a", { x: 1 });
    expect(h.world.players.a!.x).toBeGreaterThan(0.75);
    expect(h.world.players.a!.y).toBe(1);
    Object.assign(h.world.players.a!, {
      x: 0,
      y: 1,
      z: 0,
      vy: 0,
      grounded: true,
    });
    h.world.blocks = [[0, 3, 0, "wood", "a", false]];
    for (let i = 0; i < 2; i++) h.tick("a", { jump: i === 0 });
    expect(h.world.players.a!.y + 1.7).toBeLessThanOrEqual(3.001);
  });
  it("can land on the low hurdle, retry a jump and walk off instead of entering its collision slab", () => {
    const h = harness();
    Object.assign(h.world.players.a!, {
      x: 0,
      y: 3,
      z: -6,
      vy: -1,
      grounded: false,
    });
    for (let i = 0; i < 4; i++) h.tick();
    expect(h.world.players.a!).toMatchObject({ y: 2.6, grounded: true });
    h.tick("a", { jump: true });
    expect(h.world.players.a!.y).toBeGreaterThan(2.6);
    for (let i = 0; i < 5; i++) h.tick("a", { z: -1 });
    expect(h.world.players.a!.z).toBeLessThan(-6.4);
  });
});
