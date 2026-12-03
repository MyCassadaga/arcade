import type { DinoPlayer, DinoWorld } from "@team-arcade/shared";
import { terrainHeight } from "./content";
import { dinoDistance } from "./helpers";
/** A seat must keep sending gameplay intents to remain exposed; no offline simulation debt. */
const ACTIVE_INTENT_WINDOW_MS = 750;
export function isDinoSafeCamp(
  player: Pick<DinoPlayer, "planet" | "x" | "z">,
): boolean {
  return !player.planet && Math.hypot(player.x, player.z - 4) < 6;
}
export function respawnDinoPlayer(player: DinoPlayer): void {
  if (player.health > 0) return;
  Object.assign(player, player.checkpoint, {
    health: 100,
    planet: false,
    form: "human",
    vehicle: null,
    race: null,
    vy: 0,
    grounded: true,
  });
  player.message =
    "You woke safely at your latest waystone. Your discoveries are safe.";
}
/** Advance each enemy once against a stable population, never against the command sender. */
export function advanceDinoShared(
  world: DinoWorld,
  now: number,
  connectedIds: readonly string[] = Object.keys(world.players),
): void {
  const duration = Math.min(0.25, Math.max(0, (now - world.lastAt) / 1000));
  world.lastAt = now;
  const connected = new Set(connectedIds);
  const eligible = Object.entries(world.players)
    .filter(
      ([id, p]) =>
        connected.has(id) &&
        now - p.lastAt <= ACTIVE_INTENT_WINDOW_MS &&
        p.health > 0,
    )
    .sort(([a], [b]) => a.localeCompare(b));
  for (let remaining = duration; remaining > 0.0001;) {
    const dt = Math.min(0.025, remaining);
    world.time += dt;
    remaining -= dt;
    if (world.time < world.freezeUntil) continue;
    for (const enemy of world.enemies) {
      if (
        enemy.hp <= 0 &&
        enemy.respawnAt !== undefined &&
        world.time >= enemy.respawnAt
      ) {
        enemy.hp =
          enemy.id === "titan" ? 300 : enemy.id === "guardian" ? 70 : 40;
        delete enemy.respawnAt;
      }
      if (enemy.hp <= 0) continue;
      enemy.cooldown = Math.max(0, enemy.cooldown - dt);
      const target = eligible
        .filter(
          ([, p]) =>
            p.planet === enemy.planet && !isDinoSafeCamp(p) && p.health > 0,
        )
        .map(([id, p]) => ({ id, p, distance: dinoDistance(enemy, p) }))
        .filter((t) => t.distance < (enemy.id === "titan" ? 14 : 7))
        .sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id))[0];
      if (!target) continue;
      if (target.distance > 1.4) {
        enemy.x += ((target.p.x - enemy.x) / target.distance) * dt * 1.5;
        enemy.z += ((target.p.z - enemy.z) / target.distance) * dt * 1.5;
        enemy.y = terrainHeight(enemy.x, enemy.z, enemy.planet);
      }
      if (
        dinoDistance(enemy, target.p) < (enemy.id === "titan" ? 3.5 : 1.9) &&
        enemy.cooldown === 0
      ) {
        target.p.health -= enemy.id === "titan" ? 20 : 8;
        enemy.cooldown = 1.5;
        target.p.message =
          "A dinosaur bumped you! Defend with your sword, or escape.";
        respawnDinoPlayer(target.p);
      }
    }
  }
}
