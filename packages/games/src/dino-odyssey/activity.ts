import type {
  DinoPlayer,
  DinoPublicView,
  DinoWorld,
} from "@team-arcade/shared";
import { dinoCeiling } from "./content";
import { dinoDistance } from "./helpers";
import { isDinoSafeCamp } from "./shared-simulation";
export function dinoSheltered(
  world: Pick<DinoWorld, "blocks">,
  player: DinoPlayer,
): boolean {
  const roof = dinoCeiling(player.x, player.z, player.planet);
  return (
    (Number.isFinite(roof) && player.y + 1.7 <= roof + 0.001) ||
    world.blocks.some(
      (block) =>
        block[5] === player.planet &&
        Math.abs(block[0] - player.x) < 1 &&
        Math.abs(block[2] - player.z) < 1 &&
        block[1] > player.y + 1.7,
    )
  );
}
/** Evolving exposure requires simulation even while directional intent is zero. */
export function dinoNeedsSimulation(
  world: Pick<DinoPublicView, "blocks" | "enemies" | "time" | "freezeUntil">,
  player: DinoPlayer,
): boolean {
  const falling =
    player.form !== "pteranodon" &&
    player.vehicle !== "spaceship" &&
    !(player.x > 12 && !player.planet) &&
    (!player.grounded || player.vy !== 0);
  const amplitude = player.planet ? 7 : 3,
    hazardZ = player.planet ? -1 : -11,
    hazardY = player.planet ? 1.4 : 1.5;
  const inMovingHazardPath =
    Math.hypot(
      player.x - Math.max(-amplitude, Math.min(amplitude, player.x)),
      player.y - hazardY,
      player.z - hazardZ,
    ) < 1.5;
  const weatherExposure =
    !player.planet && player.z < -10 && !dinoSheltered(world, player);
  return !!(
    falling ||
    player.health < 100 ||
    player.planet ||
    player.recharge > 0 ||
    player.buoyStarted !== null ||
    world.time < world.freezeUntil ||
    (player.race && !player.race.result) ||
    weatherExposure ||
    inMovingHazardPath ||
    (!isDinoSafeCamp(player) &&
      world.enemies.some(
        (enemy) =>
          enemy.hp > 0 &&
          enemy.planet === player.planet &&
          dinoDistance(enemy, player) < 8,
      ))
  );
}
