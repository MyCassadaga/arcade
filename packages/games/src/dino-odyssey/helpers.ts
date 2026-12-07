import { GameRuleError } from "@team-arcade/game-core";
import type {
  DinoPlayer,
  DinoPosition,
  DinoItem,
  DinoForm,
} from "@team-arcade/shared";
import { CREATURES } from "./content";
export function fail(message: string): never {
  throw new GameRuleError("INVALID_COMMAND", message);
}
export const dinoDistance = (a: DinoPosition, b: DinoPosition) =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export function count(p: DinoPlayer, item: DinoItem) {
  return p.inventory[item] ?? 0;
}
export function add(p: DinoPlayer, item: DinoItem, n = 1) {
  p.inventory[item] = Math.min(999, count(p, item) + n);
}
export function has(p: DinoPlayer, item: DinoItem) {
  if (!count(p, item)) fail(`Craft or discover ${item} first.`);
}
export function unlock(p: DinoPlayer, form: DinoForm) {
  if (!p.unlocks.includes(form)) {
    p.unlocks.push(form);
    p.quests[form] = 10;
    add(p, "sticks", 3);
    p.message = `${CREATURES[form].name} unlocked! Craft the morphing tool to transform. +3 Lucky Sticks`;
  }
}
export function near(p: DinoPosition, target: DinoPosition, distance = 3) {
  if (dinoDistance(p, target) > distance) fail("Move closer to interact.");
}
