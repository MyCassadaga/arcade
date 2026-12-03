import { z } from "zod";
import { DINO_FORMS, DINO_ITEMS } from "@team-arcade/shared";
import type { DinoWorld } from "@team-arcade/shared";
export const DINO_SAVE_KEY = "team-arcade:dino-odyssey:save:v1";
export const DINO_LOCAL_ID = "local-explorer";
const finite = z.number().finite();
const counter = finite.int().nonnegative().max(2147483647);
const position = z.object({
  x: finite.min(-30).max(30),
  y: finite.min(-8).max(25),
  z: finite.min(-30).max(30),
});
const vehicle = z.enum(["boat", "submarine", "spaceship", "ride"]);
const race = z.object({
  kind: z.enum(["land", "air", "sea"]),
  checkpoint: counter.max(5),
  elapsed: finite.nonnegative().max(151),
  rival: finite.nonnegative().max(10),
  best: finite.nonnegative().nullable(),
  result: z.string().max(100).nullable(),
});
const player = position
  .extend({
    yaw: finite.min(-100).max(100),
    form: z.enum(["human", ...DINO_FORMS]),
    health: finite.min(0).max(100),
    inventory: z.partialRecord(z.enum(DINO_ITEMS), counter.max(999)),
    unlocks: z.array(z.enum(DINO_FORMS)).max(6),
    quests: z.partialRecord(z.enum(DINO_FORMS), counter.max(10)),
    checkpoint: position,
    planet: z.boolean(),
    vehicle: vehicle.nullable(),
    parked: position.extend({ kind: vehicle, planet: z.boolean() }).nullable(),
    sequence: counter,
    lastAt: finite.nonnegative(),
    vy: finite.min(-100).max(100),
    grounded: z.boolean(),
    race: race.nullable(),
    freeze: finite.nonnegative().max(120),
    recharge: finite.nonnegative().max(120),
    message: z.string().max(400),
    crops: counter,
    discoveries: z.array(z.string().max(40)).max(16),
    challenge: z.array(z.enum(DINO_FORMS)).max(6),
    buoyStarted: finite.nonnegative().nullable().default(null),
  })
  .strict();
const world = z
  .object({
    gameInstanceId: z.string().uuid(),
    phase: z.literal("playing"),
    version: z.literal(1),
    players: z.object({ [DINO_LOCAL_ID]: player }).strict(),
    blocks: z
      .array(
        z.tuple([
          finite.int().min(-30).max(30),
          finite.int().min(-8).max(20),
          finite.int().min(-30).max(30),
          z.enum(["wood", "stone", "glass", "lamp", "cage"]),
          z.literal(DINO_LOCAL_ID),
          z.boolean(),
        ]),
      )
      .max(96),
    removed: z.array(z.enum(["log", "tree", "boulder", "barrier"])).max(4),
    enemies: z
      .array(
        position.extend({
          id: z.enum(["raider", "guardian", "titan"]),
          hp: finite.min(0).max(300),
          cooldown: finite.min(0).max(2),
          planet: z.boolean(),
          respawnAt: finite.nonnegative().optional(),
        }),
      )
      .max(3),
    time: finite.nonnegative(),
    lastAt: finite.nonnegative(),
    freezeUntil: finite.nonnegative(),
    settings: z.object({
      maxPlayers: counter.min(1).max(4),
      freezeDuration: finite.min(0).max(120),
      freezeRecharge: finite.min(0).max(120),
      craftCost: finite.int().min(1).max(120),
    }),
  })
  .strict();
export function readDinoSave(text: string, now = Date.now()): DinoWorld | null {
  try {
    if (text.length > 120000) return null;
    const parsed = world.safeParse(JSON.parse(text));
    if (!parsed.success) return null;
    const result = parsed.data as DinoWorld;
    const p = result.players[DINO_LOCAL_ID]!;
    if (
      new Set(p.unlocks).size !== p.unlocks.length ||
      new Set(p.challenge).size !== p.challenge.length
    )
      return null;
    // Resume in simulation time: closed tabs never accumulate movement, damage or weather.
    p.lastAt = now;
    result.lastAt = now;
    return result;
  } catch {
    return null;
  }
}
export function loadDinoSave(
  storage: Pick<Storage, "getItem">,
  key: string,
  now = Date.now(),
): { world: DinoWorld | null; message: string } {
  try {
    const primary = storage.getItem(key);
    const backup = storage.getItem(`${key}:backup`);
    if (!primary && !backup) return { world: null, message: "" };
    const saved = primary ? readDinoSave(primary, now) : null;
    if (saved)
      return { world: saved, message: "Adventure recovered on this device" };
    const recovered = backup ? readDinoSave(backup, now) : null;
    return {
      world: recovered,
      message: recovered
        ? "Recovered your backup after a damaged save."
        : "Saved adventure could not be read. A new island is open; the old save remains until your next accepted action.",
    };
  } catch {
    return {
      world: null,
      message:
        "Browser storage is unavailable. Keep this page open; progress cannot be saved.",
    };
  }
}
