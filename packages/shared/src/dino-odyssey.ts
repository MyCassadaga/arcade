import { z } from "zod";
export const DINO_FORMS = [
  "pteranodon",
  "velociraptor",
  "trex",
  "triceratops",
  "spinosaurus",
  "mosasaurus",
] as const;
export type DinoForm = (typeof DINO_FORMS)[number];
export type DinoBody = "human" | DinoForm;
export type DinoVehicle = "boat" | "submarine" | "spaceship";
export const DINO_ITEMS = [
  "sticks",
  "wood",
  "stone",
  "sand",
  "food",
  "sword",
  "pickaxe",
  "shovel",
  "hoe",
  "axe",
  "morpher",
  "healing",
  "freeze",
  "jewel",
  "glass",
  "lamp",
  "cage",
] as const;
export type DinoItem = (typeof DINO_ITEMS)[number];
export interface DinoPosition {
  x: number;
  y: number;
  z: number;
}
export interface DinoRace {
  kind: "land" | "air" | "sea";
  checkpoint: number;
  elapsed: number;
  rival: number;
  best: number | null;
  result: string | null;
}
export interface DinoPlayer extends DinoPosition {
  yaw: number;
  form: DinoBody;
  health: number;
  inventory: Partial<Record<DinoItem, number>>;
  unlocks: DinoForm[];
  quests: Partial<Record<DinoForm, number>>;
  checkpoint: DinoPosition;
  planet: boolean;
  vehicle: DinoVehicle | "ride" | null;
  parked: {
    kind: DinoVehicle | "ride";
    x: number;
    y: number;
    z: number;
    planet: boolean;
  } | null;
  sequence: number;
  lastAt: number;
  vy: number;
  grounded: boolean;
  race: DinoRace | null;
  freeze: number;
  recharge: number;
  message: string;
  crops: number;
  discoveries: string[];
  challenge: DinoForm[];
  buoyStarted: number | null;
}
export type DinoBlock = [
  number,
  number,
  number,
  "wood" | "stone" | "glass" | "lamp" | "cage",
  string,
  boolean,
];
export interface DinoEnemy extends DinoPosition {
  id: string;
  hp: number;
  cooldown: number;
  planet: boolean;
  respawnAt?: number;
}
export interface DinoWorld {
  gameInstanceId: string;
  phase: "playing";
  version: 1;
  players: Record<string, DinoPlayer>;
  blocks: DinoBlock[];
  removed: string[];
  enemies: DinoEnemy[];
  time: number;
  lastAt: number;
  freezeUntil: number;
  settings: DinoSettings;
}
export interface DinoSettings {
  maxPlayers: number;
  freezeDuration: number;
  freezeRecharge: number;
  craftCost: number;
}
export interface DinoPublicView {
  gameInstanceId: string;
  players: Array<{
    id: string;
    x: number;
    y: number;
    z: number;
    yaw: number;
    form: DinoBody;
    planet: boolean;
    vehicle: DinoPlayer["vehicle"];
  }>;
  blocks: DinoBlock[];
  removed: string[];
  enemies: DinoEnemy[];
  time: number;
  freezeUntil: number;
  settings: DinoSettings;
}
export interface DinoPrivateView {
  player: DinoPlayer;
}
const identity = z.object({
  gameInstanceId: z.string().uuid(),
  sequence: z.number().int().nonnegative().max(2147483647),
});
export const dinoCommandSchema = z.discriminatedUnion("type", [
  identity
    .extend({
      type: z.literal("dino.input"),
      x: z.number().min(-1).max(1),
      z: z.number().min(-1).max(1),
      rise: z.number().min(-1).max(1),
      yaw: z.number().min(-100).max(100),
      run: z.boolean(),
      jump: z.boolean(),
      duration: z.number().int().min(0).max(250),
    })
    .strict(),
  identity
    .extend({
      type: z.literal("dino.act"),
      action: z.enum([
        "interact",
        "attack",
        "ability",
        "gather",
        "save",
        "heal",
        "freeze",
        "exitVehicle",
        "travel",
        "return",
        "plant",
      ]),
      target: z.string().max(40).optional(),
      tool: z.enum(DINO_ITEMS).optional(),
    })
    .strict(),
  identity
    .extend({
      type: z.literal("dino.morph"),
      form: z.enum(["human", ...DINO_FORMS]),
    })
    .strict(),
  identity
    .extend({ type: z.literal("dino.craft"), item: z.enum(DINO_ITEMS) })
    .strict(),
  identity
    .extend({
      type: z.literal("dino.build"),
      x: z.number().int().min(-30).max(30),
      y: z.number().int().min(-8).max(20),
      z: z.number().int().min(-30).max(30),
      material: z.enum(["wood", "stone", "glass", "lamp", "cage"]),
      remove: z.boolean(),
    })
    .strict(),
  identity
    .extend({
      type: z.literal("dino.race"),
      kind: z.enum(["land", "air", "sea"]),
    })
    .strict(),
]);
export type DinoCommand = z.infer<typeof dinoCommandSchema>;

/** Zero-input encounter steps are simulation, not a player activity heartbeat. */
export function isPassiveDinoInput(command: {
  type: string;
  x?: number;
  z?: number;
  rise?: number;
  jump?: boolean;
}): boolean {
  return (
    command.type === "dino.input" &&
    command.x === 0 &&
    command.z === 0 &&
    command.rise === 0 &&
    command.jump === false
  );
}
