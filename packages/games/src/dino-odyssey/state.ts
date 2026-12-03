import type { GameContext } from "@team-arcade/game-core";
import type { DinoWorld, DinoPlayer } from "@team-arcade/shared";
import { fail } from "./helpers";
export const DINO_DEFAULTS = {
  maxPlayers: 4,
  freezeDuration: 8,
  freezeRecharge: 25,
  craftCost: 1,
};
export function newDinoPlayer(now: number): DinoPlayer {
  return {
    x: 0,
    y: 1,
    z: 5,
    yaw: 0,
    form: "human",
    health: 100,
    inventory: {},
    unlocks: [],
    quests: {},
    checkpoint: { x: 0, y: 1, z: 4 },
    planet: false,
    vehicle: null,
    parked: null,
    sequence: 0,
    lastAt: now,
    vy: 0,
    grounded: true,
    race: null,
    freeze: 0,
    recharge: 0,
    message:
      "Welcome to Dinosaur Island. Gather Lucky Sticks beside the camp, then craft your tools.",
    crops: 0,
    discoveries: [],
    challenge: [],
    buoyStarted: null,
  };
}
export function createDinoState(
  context: GameContext,
  gameInstanceId: string,
): DinoWorld {
  if (context.players.length > DINO_DEFAULTS.maxPlayers)
    fail(
      "Dino Odyssey supports up to four explorers. Start with a smaller party.",
    );
  return {
    gameInstanceId,
    phase: "playing",
    version: 1,
    players: Object.fromEntries(
      context.players.map((p) => [p.id, newDinoPlayer(context.now)]),
    ),
    blocks: [],
    removed: [],
    enemies: [
      { id: "raider", x: -2, y: 1, z: -5, hp: 40, cooldown: 0, planet: false },
      {
        id: "guardian",
        x: -14,
        y: 1,
        z: -9,
        hp: 70,
        cooldown: 0,
        planet: false,
      },
      { id: "titan", x: -7, y: 1, z: -4, hp: 300, cooldown: 0, planet: true },
    ],
    time: 0,
    lastAt: context.now,
    freezeUntil: 0,
    settings: { ...DINO_DEFAULTS },
  };
}
