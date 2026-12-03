import type { DinoCommand, DinoWorld, DinoPlayer } from "@team-arcade/shared";
import {
  CREATURES,
  SITES,
  terrainHeight,
  RACE_POINTS,
  dinoHazardPosition,
  dinoCeiling,
  dinoCaveWallAt,
} from "./content";
import { dinoDistance, unlock, add } from "./helpers";
function obstacle(
  world: Pick<DinoWorld, "blocks" | "removed">,
  x: number,
  y: number,
  z: number,
  planet: boolean,
) {
  return (
    dinoCaveWallAt(x, y, z, planet) ||
    (!planet && Math.abs(x) < 1.7 && Math.abs(z + 6) < 0.4 && y < 2.6) ||
    world.blocks.some(
      (b) =>
        b[5] === planet &&
        Math.abs(b[0] - x) < 0.75 &&
        Math.abs(b[2] - z) < 0.75 &&
        y < b[1] + 1 &&
        y + 1.7 > b[1],
    ) ||
    (!planet &&
      SITES.some(
        (s) =>
          ["log", "tree", "boulder", "barrier"].includes(s.id) &&
          !world.removed.includes(s.id) &&
          Math.hypot(s.x - x, s.z - z) < 1.3 &&
          y < s.y + (s.id === "tree" ? 4 : s.id === "boulder" ? 3 : 1.4),
      ))
  );
}
export function step(
  world: DinoWorld,
  p: DinoPlayer,
  dt: number,
  input: Extract<DinoCommand, { type: "dino.input" }>,
  worldDt: number,
) {
  moveDinoPlayer(world, p, dt, input);
  const swim = p.x > 12 && !p.planet;
  if (p.form === "mosasaurus" && !swim && !p.planet) p.health -= dt * 2;
  const frozen = world.time < world.freezeUntil;
  const safeCamp = !p.planet && Math.hypot(p.x, p.z - 4) < 6;
  if (!frozen) {
    for (const enemy of world.enemies)
      if (
        enemy.hp <= 0 &&
        enemy.respawnAt !== undefined &&
        world.time >= enemy.respawnAt
      ) {
        enemy.hp =
          enemy.id === "titan" ? 300 : enemy.id === "guardian" ? 70 : 40;
        delete enemy.respawnAt;
      }
    for (const enemy of world.enemies.filter(
      (e) => e.planet === p.planet && e.hp > 0,
    )) {
      const d = dinoDistance(enemy, p);
      enemy.cooldown = Math.max(0, enemy.cooldown - worldDt);
      if (!safeCamp && d < (enemy.id === "titan" ? 14 : 7) && d > 1.4) {
        enemy.x += ((p.x - enemy.x) / d) * worldDt * 1.5;
        enemy.z += ((p.z - enemy.z) / d) * worldDt * 1.5;
        enemy.y = terrainHeight(enemy.x, enemy.z, enemy.planet);
      }
      if (
        !safeCamp &&
        d < (enemy.id === "titan" ? 3.5 : 1.9) &&
        enemy.cooldown === 0
      ) {
        p.health -= enemy.id === "titan" ? 20 : 8;
        enemy.cooldown = 1.5;
        p.message = "A dinosaur bumped you! Defend with your sword, or escape.";
      }
    }
    if (dinoDistance(p, dinoHazardPosition(world.time, p.planet)) < 1.5) {
      p.health -= dt * 12;
      p.message = "Watch the moving rock hazard! Dodge, jump or freeze time.";
    }
    if (p.planet && p.vehicle !== "spaceship") {
      p.health -= dt * 1.8;
      if (Math.sin(world.time / 3) > 0.6) p.health -= dt * 5;
    }
    const sheltered =
      Number.isFinite(dinoCeiling(p.x, p.z, p.planet)) ||
      world.blocks.some(
        (b) =>
          b[5] === p.planet &&
          Math.abs(b[0] - p.x) < 1 &&
          Math.abs(b[2] - p.z) < 1 &&
          b[1] > p.y + 1.7,
      );
    if (!p.planet && !sheltered && Math.sin(world.time / 6) > 0.85 && p.z < -10)
      p.health -= dt * 3;
  }
  p.health = Math.min(100, p.health + dt * (p.planet ? 0.3 : 1.2));
  p.freeze = Math.max(0, world.freezeUntil - world.time);
  p.recharge = Math.max(0, p.recharge - dt);
  if (p.health <= 0) {
    Object.assign(p, p.checkpoint, {
      health: 100,
      planet: false,
      form: "human",
      vehicle: null,
      race: null,
      vy: 0,
    });
    p.message =
      "You woke safely at your latest waystone. Your discoveries are safe.";
  }
  if (p.form === "human" && !p.planet) {
    const trail = p.quests.velociraptor ?? 0;
    const marker = SITES.find((s) => s.id === `trail${trail}`);
    if (
      marker &&
      dinoDistance(p, marker) < 1.8 &&
      (trail !== 1 || p.y >= 2.75)
    ) {
      p.quests.velociraptor = trail + 1;
      p.message = `Amber trail ${trail + 1}/3`;
      if (trail === 2) unlock(p, "velociraptor");
    }
    if (
      p.buoyStarted !== null &&
      world.time - p.buoyStarted > 20 &&
      !p.unlocks.includes("mosasaurus")
    ) {
      p.quests.mosasaurus = 0;
      p.buoyStarted = null;
      p.message =
        "Buoy sprint time up! Return to Blue Buoy 1 to retry the 20-second swim.";
    }
    const buoy = p.quests.mosasaurus ?? 0;
    const mark = SITES.find((s) => s.id === `buoy${buoy}`);
    if (mark && dinoDistance(p, mark) < 2) {
      if (buoy === 0) {
        p.buoyStarted = world.time;
        p.message =
          "Buoy sprint started! Reach the next two buoys within 20 seconds.";
      }
      p.quests.mosasaurus = buoy + 1;
      p.message = `Blue buoy course ${buoy + 1}/3`;
      if (buoy === 2) {
        unlock(p, "mosasaurus");
        p.buoyStarted = null;
      }
    }
  }
  if (p.race && !p.race.result) {
    const race = p.race;
    race.elapsed += dt;
    if (!frozen) race.rival += dt / (race.kind === "air" ? 20 : 25);
    const target = RACE_POINTS[race.kind][race.checkpoint];
    if (target && dinoDistance(p, target) < 2.5) {
      race.checkpoint++;
      p.message = `Checkpoint ${race.checkpoint}/${RACE_POINTS[race.kind].length}`;
    }
    if (race.checkpoint === RACE_POINTS[race.kind].length) {
      race.result =
        race.rival < 1 ? "You won!" : "Finished! Try to beat your rival.";
      race.best = Math.min(race.best ?? Infinity, race.elapsed);
      add(p, "sticks", 3);
    } else if (race.elapsed > 150)
      race.result = "Time up. Restart to try again.";
  }
  if (
    p.form !== "human" &&
    !p.challenge.includes(p.form) &&
    (p.form === "pteranodon"
      ? p.y > 9
      : p.form === "mosasaurus"
        ? p.y < -4
        : p.form === "velociraptor"
          ? p.y > 3
          : p.form === "spinosaurus"
            ? p.y < -2
            : false)
  ) {
    p.challenge.push(p.form);
    add(p, "freeze");
    p.message =
      "Transformation challenge complete! A Time-Freeze Crystal is yours.";
  }
}

export type DinoMovementInput = Pick<
  Extract<DinoCommand, { type: "dino.input" }>,
  "x" | "z" | "rise" | "yaw" | "run" | "jump"
>;
export function moveDinoPlayer(
  world: Pick<DinoWorld, "blocks" | "removed">,
  p: DinoPlayer,
  dt: number,
  input: DinoMovementInput,
): void {
  if (input.jump && p.grounded && p.x <= 12) {
    p.vy = p.form === "human" ? 6.5 : CREATURES[p.form].jump;
    p.grounded = false;
  }
  const previousY = p.y;
  const swim = p.x > 12 && !p.planet;
  const flying = p.form === "pteranodon" || p.vehicle === "spaceship";
  const diving =
    p.form === "mosasaurus" ||
    p.form === "spinosaurus" ||
    p.vehicle === "submarine";
  let speed =
    p.vehicle === "boat"
      ? 8
      : p.vehicle === "spaceship"
        ? 12
        : p.vehicle === "submarine"
          ? 7
          : p.vehicle === "ride"
            ? 7
            : p.form === "human"
              ? input.run
                ? 6
                : 3.5
              : CREATURES[p.form].speed * (input.run ? 1.3 : 1);
  if (swim && !diving && !flying && p.vehicle !== "boat")
    speed = Math.min(speed, 3);
  const length = Math.max(1, Math.hypot(input.x, input.z));
  const nx = Math.max(-28, Math.min(28, p.x + (input.x / length) * speed * dt));
  const nz = Math.max(-28, Math.min(28, p.z + (input.z / length) * speed * dt));
  if (
    !p.vehicle ||
    !["boat", "submarine"].includes(p.vehicle) ||
    (nx > 12 && !p.planet)
  ) {
    if (!obstacle(world, nx, p.y, p.z, p.planet)) p.x = nx;
    if (!obstacle(world, p.x, p.y, nz, p.planet)) p.z = nz;
  }
  const terrain = terrainHeight(p.x, p.z, p.planet);
  let ground = terrain;
  if (p.vy - 18 * dt <= 0) {
    if (
      !p.planet &&
      Math.abs(p.x) < 1.7 &&
      Math.abs(p.z + 6) < 0.4 &&
      previousY >= 2.6 - 0.001
    )
      ground = Math.max(ground, 2.6);
    for (const block of world.blocks)
      if (
        block[5] === p.planet &&
        Math.abs(block[0] - p.x) < 0.75 &&
        Math.abs(block[2] - p.z) < 0.75 &&
        previousY >= block[1] + 1 - 0.001
      )
        ground = Math.max(ground, block[1] + 1);
  }
  if (flying) {
    p.y = Math.min(19, Math.max(ground, p.y + input.rise * speed * dt));
    p.vy = 0;
    p.grounded = p.y <= ground + 0.001;
  } else if (swim) {
    p.y =
      p.vehicle === "boat"
        ? 0
        : Math.min(
            0,
            Math.max(diving ? ground : -0.7, p.y + input.rise * speed * dt),
          );
    p.vy = 0;
  } else {
    p.grounded = false;
    p.vy -= 18 * dt;
    p.y += p.vy * dt;
    if (p.y <= ground) {
      p.y = ground;
      p.vy = 0;
      p.grounded = true;
    }
  }
  let roof = dinoCeiling(p.x, p.z, p.planet);
  for (const block of world.blocks)
    if (
      block[5] === p.planet &&
      Math.abs(block[0] - p.x) < 0.75 &&
      Math.abs(block[2] - p.z) < 0.75 &&
      previousY + 1.7 <= block[1] + 0.001
    )
      roof = Math.min(roof, block[1]);
  if (previousY + 1.7 <= roof && p.y + 1.7 > roof) {
    p.y = roof - 1.7;
    p.vy = Math.min(0, p.vy);
  }
  if (previousY >= roof + 1 && p.y < roof + 1) {
    p.y = roof + 1;
    p.vy = 0;
    p.grounded = true;
  }
  p.yaw = input.yaw;
}
/** Presentation-only bounded prediction; this result is never sent as authority. */
export function predictDinoPlayer(
  world: Pick<DinoWorld, "blocks" | "removed">,
  player: DinoPlayer,
  input: DinoMovementInput,
  duration: number,
): DinoPlayer {
  const predicted = { ...player };
  for (let t = 0; t < Math.min(0.2, duration); t += 0.025)
    moveDinoPlayer(world, predicted, Math.min(0.025, duration - t), input);
  return predicted;
}
