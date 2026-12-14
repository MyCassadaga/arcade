import { z } from "zod";

export const HOLIDAY_MAX_PLAYERS = 100;
export const HOLIDAY_ROSTER_BATCH = 20;
export const PENGUIN_ISLANDS = [1, 2, 3, 4] as const;
export type PenguinIsland = (typeof PENGUIN_ISLANDS)[number];

const islandSchema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]);
const identity = { instance: z.uuid(), segment: z.number().int().nonnegative() };

export const holidayCommandSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("pick"), ...identity, island: islandSchema, sequence: z.number().int().min(1).max(256) }).strict(),
  z.object({
    action: z.enum(["practice", "start", "pause", "resume", "replay"]),
    ...identity
  }).strict(),
  z.object({ action: z.literal("end"), ...identity, confirmed: z.literal(true) }).strict(),
  z.object({ action: z.literal("remove"), ...identity, playerId: z.uuid(), confirmed: z.literal(true) }).strict()
]);
export type HolidayCommand = z.infer<typeof holidayCommandSchema>;

export type PenguinPhase = "lobby" | "pick" | "reveal" | "splash" | "practiceComplete" | "held" | "duel" | "fish" | "winner";
export type PenguinHold = "host" | "stage" | "noPicks" | "allMissed";

export interface PenguinOutcome {
  kind: "sink" | "tie" | "fragment" | "departure" | "practiceEmpty";
  counts: Partial<Record<PenguinIsland, number>>;
  sunk: PenguinIsland | null;
  departures: number;
  remaining: number;
}

export interface PenguinPublicView {
  roomCode: string;
  instance: string;
  segment: number;
  phase: PenguinPhase;
  practice: boolean;
  round: number;
  islands: PenguinIsland[];
  serverTime: number;
  deadline: number | null;
  remaining: number;
  pauseQueued: boolean;
  stageConnected: boolean;
  hold: PenguinHold | null;
  outcome: PenguinOutcome | null;
  finalists: string[];
  swimmer: string | null;
  winner: string | null;
}

export interface PenguinPrivateView {
  role: "stage" | "player";
  status: "waiting" | "active" | "watching";
  pick: PenguinIsland | null;
  sequence: number;
  automatic: PenguinIsland | null;
  result: "safe" | "swimming" | "wouldSwim" | "missed" | null;
}

export interface PenguinRosterMember {
  id: string;
  name: string;
  connected: boolean;
  active: boolean;
}

export interface PenguinRosterBatch {
  batch: number;
  batches: number;
  members: PenguinRosterMember[];
}
