import { REINDEER_JUMP } from "@team-arcade/games";
import type { ReindeerObstacle } from "@team-arcade/games";
import type { ReindeerTeam } from "@team-arcade/shared";

export interface PresentImpact { at: number; side: -1 | 1; }

/** Presentation history belongs to the watched team, never to shared race rules. */
export function createPresentImpacts() {
  let instance = "";
  const teams = new Map<number, Map<number, PresentImpact>>();
  return {
    observe(instanceId: string, team: Pick<ReindeerTeam, "id" | "progress" | "lane" | "fallUntil">, obstacles: readonly ReindeerObstacle[], now: number, recoveryMs: number, stepDistance: number): ReadonlyMap<number, PresentImpact> {
      if (instance !== instanceId) { teams.clear(); instance = instanceId; }
      let hits = teams.get(team.id);
      if (!hits) { hits = new Map(); teams.set(team.id, hits); }
      // A confirmed stop lies at most one fixed step past the struck obstacle.
      if (team.fallUntil > 0 && team.fallUntil + 250 > now) {
        const obstacle = obstacles.find(item => team.progress >= item.distance && team.progress - item.distance <= stepDistance + .001 && Math.abs(team.lane - item.lane) < item.width / 2 + REINDEER_JUMP.mountHalfWidth);
        if (obstacle && !hits.has(obstacle.id)) hits.set(obstacle.id, { at: team.fallUntil - recoveryMs, side: obstacle.lane < team.lane ? -1 : 1 });
      }
      return hits;
    }
  };
}

export function presentImpactPose(impact: PresentImpact | undefined, now: number, width: number, height: number) {
  const elapsed = impact ? Math.max(0, Math.min(1, (now - impact.at) / 180)) : 0;
  const eased = elapsed * elapsed * (3 - 2 * elapsed), side = impact?.side ?? 1;
  const offsetX = side * 1.8 * eased, roll = -side * Math.PI / 2 * eased;
  return { offsetX, roll, lift: width / 2 * Math.abs(Math.sin(roll)), shadowX: offsetX + side * height / 2 * eased };
}
