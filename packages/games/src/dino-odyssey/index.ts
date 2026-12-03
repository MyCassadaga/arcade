import type { GameResult } from "@team-arcade/game-core";
import { dinoCommandSchema } from "@team-arcade/shared";
import type {
  DinoCommand,
  DinoWorld,
  DinoPublicView,
  DinoItem,
} from "@team-arcade/shared";
import { CREATURES, RECIPES, terrainHeight, RACE_POINTS } from "./content";
import { fail, has, count, add, near } from "./helpers";
import { step } from "./movement";
import { act } from "./interactions";
export * from "./content";
export * from "./state";
export { dinoDistance } from "./helpers";
export function handleDinoCommand(
  state: DinoWorld,
  raw: DinoCommand,
  actor: string,
  now: number,
): GameResult<DinoWorld> {
  const command = dinoCommandSchema.parse(raw);
  if (command.gameInstanceId !== state.gameInstanceId)
    fail("That adventure has ended.");
  const old = state.players[actor];
  if (!old) fail("You are not an active explorer.");
  if (command.sequence !== old.sequence + 1)
    fail("An old action was ignored. Use the current adventure state.");
  const world = structuredClone(state);
  const p = world.players[actor]!;
  if (command.type === "dino.input") {
    // Server elapsed time is a budget, never a client position. Long idle periods do not cause offline damage.
    const sharedDuration = Math.min(
      0.25,
      Math.max(0, (now - world.lastAt) / 1000),
    );
    world.time += sharedDuration;
    world.lastAt = now;
    const duration = Math.min(
      command.duration / 1000,
      Math.max(0, (now - p.lastAt) / 1000),
      0.25,
    );
    for (let remaining = duration; remaining > 0.0001;) {
      const dt = Math.min(0.025, remaining);
      step(
        world,
        p,
        dt,
        command,
        duration > 0 ? (dt * sharedDuration) / duration : 0,
      );
      remaining -= dt;
    }
  } else if (command.type === "dino.morph") {
    if (command.form !== "human") {
      has(p, "morpher");
      if (!p.unlocks.includes(command.form))
        fail("Finish this creature's introductory quest first.");
    }
    if (p.vehicle)
      p.parked = { kind: p.vehicle, x: p.x, y: p.y, z: p.z, planet: p.planet };
    p.race = null;
    p.grounded = false;
    p.form = command.form;
    p.vehicle = null;
    p.message =
      command.form === "human"
        ? "Human form restored."
        : CREATURES[command.form].power;
  } else if (command.type === "dino.craft") {
    if (p.form !== "human") fail("Return to human form to craft.");
    const recipe = RECIPES[command.item];
    if (!count(p, "jewel"))
      for (const [item, amount] of Object.entries(recipe))
        if (count(p, item as DinoItem) < amount * world.settings.craftCost)
          fail(`Need ${amount * world.settings.craftCost} ${item}.`);
    if (!count(p, "jewel"))
      for (const [item, amount] of Object.entries(recipe))
        p.inventory[item as DinoItem] =
          count(p, item as DinoItem) - amount * world.settings.craftCost;
    add(p, command.item);
    p.message = `${command.item} crafted${count(p, "jewel") ? " with the Crafting Jewel" : ""}.`;
  } else if (command.type === "dino.build") {
    if (p.form !== "human" || p.vehicle) fail("Build as a human on foot.");
    near(p, command, 6);
    if (command.y < terrainHeight(command.x, command.z, p.planet))
      fail("Place blocks above the ground.");
    const i = world.blocks.findIndex(
      (b) =>
        b[0] === command.x &&
        b[1] === command.y &&
        b[2] === command.z &&
        b[5] === p.planet,
    );
    if (command.remove) {
      if (i < 0) fail("There is no placed block there.");
      if (world.blocks[i]![4] !== actor)
        fail("Only the builder can remove this block.");
      add(p, world.blocks[i]![3]);
      world.blocks.splice(i, 1);
    } else {
      if (i >= 0) fail("That space is occupied.");
      if (world.blocks.length >= 96)
        fail("This miniature world supports 96 placed blocks.");
      if (
        Math.hypot(command.x - p.x, command.z - p.z) < 1 &&
        command.y < p.y + 2
      )
        fail("Move away before placing this block.");
      has(p, command.material);
      p.inventory[command.material] = count(p, command.material) - 1;
      world.blocks.push([
        command.x,
        command.y,
        command.z,
        command.material,
        actor,
        p.planet,
      ]);
    }
    p.message = command.remove
      ? "Block returned to your pack."
      : "Block placed. Stack walls, shelters, cages or a race course.";
  } else if (command.type === "dino.race") {
    if (p.planet || p.vehicle)
      fail("Race on Dinosaur Island in dinosaur form.");
    if (
      command.kind === "air"
        ? p.form !== "pteranodon"
        : command.kind === "sea"
          ? p.form !== "mosasaurus"
          : !["velociraptor", "trex", "triceratops", "spinosaurus"].includes(
              p.form,
            )
    )
      fail("Choose the matching dinosaur form for this race.");
    near(p, RACE_POINTS[command.kind][0]!, 5);
    p.race = {
      kind: command.kind,
      checkpoint: 0,
      elapsed: 0,
      rival: 0,
      best: p.race?.kind === command.kind ? p.race.best : null,
      result: null,
    };
    p.message =
      "Race started! Follow the glowing rings in order. Your dinosaur rival is on the course.";
  } else act(world, p, command);
  p.sequence = command.sequence;
  p.lastAt = now;
  return { state: world };
}
export function getDinoPublicView(world: DinoWorld): DinoPublicView {
  return {
    gameInstanceId: world.gameInstanceId,
    players: Object.entries(world.players).map(([id, p]) => ({
      id,
      x: p.x,
      y: p.y,
      z: p.z,
      yaw: p.yaw,
      form: p.form,
      planet: p.planet,
      vehicle: p.vehicle,
    })),
    blocks: world.blocks,
    removed: world.removed,
    enemies: world.enemies,
    time: world.time,
    freezeUntil: world.freezeUntil,
    settings: world.settings,
  };
}
export function getDinoPrivateView(world: DinoWorld, id: string) {
  return { player: world.players[id]! };
}

export { predictDinoPlayer, type DinoMovementInput } from "./movement";
