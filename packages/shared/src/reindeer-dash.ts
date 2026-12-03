import { z } from "zod";
export const REINDEER_CHARACTERS = ["Lily", "Audrey", "John", "Bob"] as const;
export const REINDEER_MOUNTS = [
  "Peppermint Bark",
  "Snowball",
  "Smores",
  "Rainbow",
] as const;
export const reindeerSettingsSchema = z
  .object({
    maxPlayers: z.number().int().min(1).max(100),
    difficulty: z.enum(["easy", "medium", "hard"]),
    teams: z.number().int().min(1).max(10),
    teamSize: z.number().int().min(1).max(10),
    allowBots: z.boolean(),
    fillBots: z.boolean(),
  })
  .strict()
  .refine(
    (s) => !s.fillBots || s.allowBots,
    "Allow bots before filling teams.",
  );
export type ReindeerSettings = z.infer<typeof reindeerSettingsSchema>;
export const DEFAULT_REINDEER_SETTINGS: ReindeerSettings = {
  maxPlayers: 100,
  difficulty: "easy",
  teams: 1,
  teamSize: 10,
  allowBots: false,
  fillBots: false,
};
const identity = { gameInstanceId: z.string().uuid() };
export const reindeerCommandSchema = z.discriminatedUnion("type", [
  z
    .object({
      type: z.literal("reindeer.select"),
      ...identity,
      character: z.enum(REINDEER_CHARACTERS),
      mount: z.enum(REINDEER_MOUNTS),
      spectator: z.boolean(),
      ready: z.boolean(),
    })
    .strict(),
  z
    .object({
      type: z.literal("reindeer.settings"),
      ...identity,
      settings: reindeerSettingsSchema,
    })
    .strict(),
  z.object({ type: z.literal("reindeer.begin"), ...identity }).strict(),
  z
    .object({
      type: z.literal("reindeer.input"),
      ...identity,
      race: z.number().int().nonnegative(),
      leg: z.number().int().min(0).max(9),
      seq: z.number().int().min(0).max(2147483647),
      steer: z.number().min(-1).max(1),
      jump: z.boolean(),
    })
    .strict(),
]);
export type ReindeerCommand = z.infer<typeof reindeerCommandSchema>;
export type ReindeerPhase =
  "selection" | "countdown" | "racing" | "gameResults";
export interface ReindeerRider {
  id: string;
  name: string;
  character: (typeof REINDEER_CHARACTERS)[number];
  mount: (typeof REINDEER_MOUNTS)[number];
  ready: boolean;
  spectator: boolean;
  bot: boolean;
}
export interface ReindeerTeam {
  id: number;
  name: string;
  members: string[];
  progress: number;
  lane: number;
  jumpUntil: number;
  fallUntil: number;
  leg: number;
  legStartedAt: number;
  splits: number[];
  finishedAt: number | null;
  handoffAt: number | null;
  previousRider: string | null;
  jumpPresentUntil: number;
}
export interface ReindeerPublicView {
  gameInstanceId: string;
  rulesVersion: "v1";
  courseId: "north-pole-v1";
  phase: ReindeerPhase;
  race: number;
  settings: ReindeerSettings;
  riders: ReindeerRider[];
  teams: ReindeerTeam[];
  serverTime: number;
  startedAt: number | null;
  courseLength: number;
  winner: number | null;
}

export const REINDEER_TEAM_NAMES = [
  "Peppermint Pioneers",
  "Snowflake Sprinters",
  "Merry Mountaineers",
  "Jingle Riders",
  "Aurora Dashers",
  "Cocoa Comets",
  "Evergreen Express",
  "Frostlight Flyers",
  "Holly Hooves",
  "North Star Racers",
] as const;
// Setup preview and authoritative begin use this exact allocation, including bounded bot fill.
export function planReindeerTeams(
  roster: readonly ReindeerRider[],
  settings: ReindeerSettings,
) {
  const riders = roster.filter((r) => !r.bot).map((r) => ({ ...r }));
  const humans = riders.filter((r) => !r.spectator);
  if (!humans.length)
    return {
      riders,
      teams: [] as Array<{ id: number; name: string; members: string[] }>,
    };
  const count = Math.min(
    10,
    Math.max(settings.teams, Math.ceil(humans.length / 10)),
    settings.fillBots ? 10 : humans.length,
  );
  const members: string[][] = Array.from({ length: count }, () => []);
  humans.forEach((r, i) => members[i % members.length]!.push(r.id));
  if (settings.allowBots && settings.fillBots)
    while (riders.length < settings.maxPlayers) {
      const team = [...members]
        .sort((a, b) => a.length - b.length)
        .find((m) => m.length < settings.teamSize);
      if (!team) break;
      const i = members.indexOf(team),
        index = team.length,
        id = `bot-${i}-${index}`;
      riders.push({
        id,
        name: `Bot ${i + 1}.${index + 1}`,
        character: REINDEER_CHARACTERS[index % 4]!,
        mount: REINDEER_MOUNTS[index % 4]!,
        ready: true,
        spectator: false,
        bot: true,
      });
      team.push(id);
    }
  return {
    riders,
    teams: members
      .filter((m) => m.length > 0)
      .map((m, i) => ({
        id: i + 1,
        name: REINDEER_TEAM_NAMES[i]!,
        members: m,
      })),
  };
}
