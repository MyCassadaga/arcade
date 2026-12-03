export interface ReindeerObstacle {
  id: number;
  distance: number;
  lane: number;
  width: number;
  height: number;
}
export const NORTH_POLE_COURSE = {
  id: "north-pole-v1",
  version: 1,
  length: 1200,
  width: 9,
} as const;
export const REINDEER_JUMP = { durationMs: 900, height: 1.6, mountHalfWidth: .45, clearance: .12 } as const;
export function reindeerJumpHeight(jumpUntil: number, time: number): number {
  const elapsed = time - (jumpUntil - REINDEER_JUMP.durationMs);
  if (jumpUntil <= 0 || elapsed <= 0 || elapsed >= REINDEER_JUMP.durationMs) return 0;
  return Math.sin(Math.PI * elapsed / REINDEER_JUMP.durationMs) * REINDEER_JUMP.height;
}
export const REINDEER_DIFFICULTIES = {
  easy: { speed: 16, spacing: 30, pattern: 1, recoveryMs: 1200 },
  medium: { speed: 20, spacing: 22, pattern: 2, recoveryMs: 1500 },
  hard: { speed: 24, spacing: 17, pattern: 3, recoveryMs: 1800 },
} as const;
// Identical, versioned obstacle stream for every team; no client or per-team randomness.
export function reindeerObstacles(
  difficulty: keyof typeof REINDEER_DIFFICULTIES,
): ReindeerObstacle[] {
  const { spacing, pattern } = REINDEER_DIFFICULTIES[difficulty];
  const obstacles: ReindeerObstacle[] = [];
  for (
    let distance = 50, index = 0;
    distance < NORTH_POLE_COURSE.length - 25;
    distance += spacing, index++
  ) {
    const lane = (((index * 7 + 1) % 3) - 1) * 2.7;
    obstacles.push({ id: index * 2, distance, lane, width: 1.5, height: 0.95 });
    if (pattern > 1 && index % (pattern === 3 ? 2 : 4) === 0)
      obstacles.push({
        id: index * 2 + 1,
        distance,
        lane: lane === 0 ? 2.7 : 0,
        width: 1.5,
        height: 0.95,
      });
  }
  return obstacles;
}
