import type { DinoForm, DinoItem, DinoPosition } from "@team-arcade/shared";
export const CREATURES: Record<
  DinoForm,
  {
    name: string;
    color: string;
    speed: number;
    jump: number;
    power: string;
    quest: string;
  }
> = {
  pteranodon: {
    name: "Pteranodon",
    color: "#e4a050",
    speed: 7,
    jump: 4,
    power: "Fly · Space / Rise, Q / Dive",
    quest:
      "Rescue the hatchling: use an axe on the fallen log, then approach its nest.",
  },
  velociraptor: {
    name: "Velociraptor",
    color: "#5caaa2",
    speed: 11,
    jump: 9,
    power: "Sprint and high jump",
    quest:
      "Run the amber obstacle course in order. Jump the low hurdle at marker 2.",
  },
  trex: {
    name: "T. rex",
    color: "#b1bf66",
    speed: 5,
    jump: 4,
    power: "Smash trees and boulders",
    quest:
      "Defend the camp: defeat the little red raider with your crafted sword.",
  },
  triceratops: {
    name: "Triceratops",
    color: "#ba9277",
    speed: 6,
    jump: 4,
    power: "Charge through thorn barriers",
    quest: "Feed the hungry Triceratops three jungle fruits.",
  },
  spinosaurus: {
    name: "Spinosaurus",
    color: "#699fa9",
    speed: 6,
    jump: 4,
    power: "Walk or swim beneath the waves",
    quest:
      "Find the striped egg in the shallow tidal pool, then return it to the habitat.",
  },
  mosasaurus: {
    name: "Mosasaurus",
    color: "#6784b8",
    speed: 8,
    jump: 2,
    power: "Deep dive into the underwater cave",
    quest:
      "Race the 20-second blue-buoy sprint as a human. Return to buoy 1 to retry.",
  },
};
export const RECIPES: Record<DinoItem, Partial<Record<DinoItem, number>>> = {
  sticks: { wood: 1 },
  wood: { sticks: 1 },
  stone: { sticks: 1 },
  sand: { sticks: 1 },
  food: { sticks: 1 },
  sword: { sticks: 2, stone: 2 },
  pickaxe: { sticks: 2, stone: 2 },
  shovel: { sticks: 1, stone: 1 },
  hoe: { sticks: 1, stone: 1 },
  axe: { sticks: 2, stone: 1 },
  morpher: { sticks: 3, stone: 2 },
  healing: { stone: 3, food: 2 },
  freeze: { stone: 4, sand: 2 },
  jewel: { stone: 6, sand: 4 },
  glass: { sand: 1 },
  lamp: { stone: 1, sticks: 1 },
  cage: { wood: 2, stone: 1 },
};
export const SITES = [
  { id: "tree", name: "Ancient Cedar", x: -5, y: 1, z: -1, kind: "tree" },
  { id: "camp", name: "Waystone Camp", x: 0, y: 1, z: 4, kind: "save" },
  {
    id: "sticks",
    name: "Lucky Stick Grove",
    x: -4,
    y: 1,
    z: 3,
    kind: "sticks",
  },
  { id: "fruit", name: "Jungle Fruit", x: -9, y: 1, z: 0, kind: "food" },
  { id: "quarry", name: "Sunstone Quarry", x: 4, y: 1, z: 1, kind: "stone" },
  { id: "sand", name: "Shell Beach", x: 10, y: 0, z: 7, kind: "sand" },
  { id: "log", name: "Fallen Log", x: -7, y: 1, z: -6, kind: "log" },
  { id: "nest", name: "Rescue Nest", x: -9, y: 1, z: -8, kind: "quest" },
  {
    id: "feed",
    name: "Triceratops Habitat",
    x: -12,
    y: 1,
    z: 5,
    kind: "quest",
  },
  { id: "egg", name: "Striped Egg", x: 13, y: -0.5, z: 0, kind: "quest" },
  {
    id: "habitat",
    name: "Spinosaurus Habitat",
    x: 8,
    y: 1,
    z: -4,
    kind: "quest",
  },
  { id: "trail0", name: "Amber Trail 1", x: -3, y: 1, z: -2, kind: "trail" },
  { id: "trail1", name: "Amber Trail 2", x: 0, y: 2, z: -6, kind: "trail" },
  { id: "trail2", name: "Amber Trail 3", x: 4, y: 1, z: -4, kind: "trail" },
  { id: "buoy0", name: "Blue Buoy 1", x: 16, y: -0.5, z: 5, kind: "buoy" },
  { id: "buoy1", name: "Blue Buoy 2", x: 18, y: -0.5, z: 0, kind: "buoy" },
  { id: "buoy2", name: "Blue Buoy 3", x: 15, y: -0.5, z: -4, kind: "buoy" },
  { id: "cave", name: "Luminous Cave", x: -5, y: -2, z: -16, kind: "healing" },
  {
    id: "underground",
    name: "Buried Crystal",
    x: 5,
    y: 1,
    z: 5,
    kind: "freeze",
  },
  { id: "deep", name: "Deepwater Jewel", x: 22, y: -5, z: -6, kind: "jewel" },
  { id: "chest", name: "Mountain Chest", x: 1, y: 4, z: -17, kind: "freeze" },
  { id: "guarded", name: "Guarded Jewel", x: -14, y: 1, z: -8, kind: "jewel" },
  { id: "boat", name: "Cedar Boat", x: 14, y: 0, z: 9, kind: "vehicle" },
  {
    id: "submarine",
    name: "Research Submarine",
    x: 19,
    y: -1,
    z: 9,
    kind: "vehicle",
  },
  {
    id: "ride",
    name: "Friendly Triceratops",
    x: -8,
    y: 1,
    z: 9,
    kind: "vehicle",
  },
  { id: "launch", name: "Star Launch", x: 12, y: 1, z: 10, kind: "launch" },
  { id: "barrier", name: "Thorn Gate", x: -15, y: 1, z: -3, kind: "barrier" },
  {
    id: "boulder",
    name: "Ancient Boulder",
    x: 3,
    y: 1,
    z: -10,
    kind: "boulder",
  },
] as const;
export function terrainHeight(x: number, z: number, planet = false): number {
  if (planet)
    return Math.abs(x) > 24 || Math.abs(z) > 24
      ? -2
      : 1 + (x < -8 && z < -7 ? 2 : 0);
  if (x > -7 && x < -3 && z < -9 && z > -18)
    return Math.max(-2, 1 - Math.floor((-z - 9) / 2));
  if (x > 14 || x * x + z * z > 27 * 27) return -6;
  if (x > 11) return -1;
  if (z < -12 && Math.abs(x) < 7)
    return Math.min(7, 2 + Math.floor((-z - 12) / 2));
  if (x > -2 && x < 2 && z < -4 && z > -8) return 2;
  return 1;
}
export const RACE_POINTS: Record<"land" | "air" | "sea", DinoPosition[]> = {
  land: [
    { x: -2, y: 1, z: 8 },
    { x: -8, y: 1, z: 3 },
    { x: -4, y: 1, z: -4 },
    { x: 5, y: 1, z: -3 },
    { x: 5, y: 1, z: 8 },
  ],
  air: [
    { x: 0, y: 5, z: 3 },
    { x: -9, y: 8, z: -6 },
    { x: 0, y: 11, z: -17 },
    { x: 11, y: 7, z: -5 },
    { x: 5, y: 5, z: 7 },
  ],
  sea: [
    { x: 17, y: -1, z: 7 },
    { x: 21, y: -3, z: 0 },
    { x: 22, y: -5, z: -6 },
    { x: 25, y: -3, z: 1 },
    { x: 20, y: -1, z: 8 },
  ],
};
/** One moving hazard per biome; time is the shared, bounded adventure clock. */
export function dinoHazardPosition(
  time: number,
  planet: boolean,
): DinoPosition {
  return planet
    ? { x: Math.sin(time * 0.8) * 7, y: 1.4, z: -1 }
    : { x: Math.sin(time * 0.7) * 3, y: 1.5, z: -11 };
}
export function dinoWeatherDangerous(time: number, planet: boolean): boolean {
  return Math.sin(time / (planet ? 3 : 6)) > (planet ? 0.6 : 0.85);
}

/** Authored roof volumes supplement the heightfield for traversable cave interiors. */
export function dinoCeiling(x: number, z: number, planet = false): number {
  if (planet) return Infinity;
  if (x > -7 && x < -3 && z < -9 && z > -18) return terrainHeight(x, z) + 3.5;
  if (x > 20 && x < 26 && z > -8 && z < -4) return -2;
  return Infinity;
}

export function dinoCaveWallAt(
  x: number,
  y: number,
  z: number,
  planet = false,
): boolean {
  if (planet) return false;
  const roof = dinoCeiling(x, z);
  if (Number.isFinite(roof) && y + 1.7 > roof && y < roof + 1) return true;
  if (
    z < -9 &&
    z > -18 &&
    Math.abs(x + 5) > 1.6 &&
    Math.abs(x + 5) < 2.65 &&
    y < terrainHeight(-5, z) + 3.5
  )
    return true;
  if (
    x > 19.3 &&
    x < 27 &&
    y < -1.8 &&
    ((z > -9 && z < -8) || (z > -4 && z < -3) || (x > 26 && z > -8 && z < -4))
  )
    return true;
  return false;
}
