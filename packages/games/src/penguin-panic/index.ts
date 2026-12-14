import { GameRuleError } from "@team-arcade/game-core";
import {
  PENGUIN_ISLANDS, type HolidayCommand, type PenguinHold, type PenguinIsland,
  type PenguinOutcome, type PenguinPhase, type PenguinPrivateView, type PenguinPublicView
} from "@team-arcade/shared";

export const PENGUIN_TIMES = { pick: 15_000, reveal: 3_000, splash: 3_000, duel: 3_000, fish: 2_000 };

interface Pick {
  island: PenguinIsland;
  sequence: number;
}

export interface PenguinState {
  version: 1;
  instance: string;
  segment: number;
  phase: PenguinPhase;
  practice: boolean;
  round: number;
  active: string[];
  priorActive: string[];
  islands: PenguinIsland[];
  deadline: number | null;
  picks: Record<string, Pick>;
  misses: Record<string, number>;
  automatic: Record<string, PenguinIsland>;
  departures: string[];
  swimming: string[];
  outcome: PenguinOutcome | null;
  pauseQueued: "host" | "stage" | null;
  hold: PenguinHold | null;
  finalists: string[];
  swimmer: string | null;
  winner: string | null;
}

interface RoundContext {
  now: number;
  random: () => number;
  stageConnected: boolean;
}

export function createPenguinGame(instance: string): PenguinState {
  return {
    version: 1, instance, segment: 0, phase: "lobby", practice: true, round: 0,
    active: [], priorActive: [], islands: [], deadline: null, picks: {}, misses: {},
    automatic: {}, departures: [], swimming: [], outcome: null,
    pauseQueued: null, hold: null, finalists: [], swimmer: null, winner: null
  };
}

export function penguinIcebergs(players: number): PenguinIsland[] {
  return PENGUIN_ISLANDS.slice(0, players >= 9 ? 4 : players >= 4 ? 3 : 2);
}

export function penguinCanJoin(state: PenguinState): boolean {
  return state.practice || state.phase === "lobby";
}

function enterPick(state: PenguinState, now: number, repeat = false): PenguinState {
  return {
    ...state, phase: "pick", segment: state.segment + 1, round: state.round + (repeat ? 0 : 1),
    islands: penguinIcebergs(state.active.length), deadline: now + PENGUIN_TIMES.pick,
    priorActive: state.active, picks: {}, automatic: {}, departures: [], swimming: [], outcome: null,
    hold: null, pauseQueued: null
  };
}

function draw<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)]!;
}

function hold(state: PenguinState, reason: PenguinHold): PenguinState {
  return { ...state, phase: "held", segment: state.segment + 1, hold: reason, deadline: null, pauseQueued: null };
}

function finish(state: PenguinState, winner: string): PenguinState {
  return { ...state, phase: "winner", segment: state.segment + 1, winner, deadline: null, hold: null, pauseQueued: null };
}

function nextRound(state: PenguinState, context: RoundContext): PenguinState {
  if (state.active.length === 1) return finish(state, state.active[0]!);
  if (state.pauseQueued || !context.stageConnected) return hold(state, state.pauseQueued ?? "stage");
  if (state.active.length === 2) {
    const swimmer = draw(state.active, context.random);
    return {
      ...state, phase: "duel", segment: state.segment + 1, islands: [1, 2], finalists: state.active,
      swimmer, winner: state.active.find((id) => id !== swimmer)!, outcome: null,
      deadline: context.now + PENGUIN_TIMES.duel, hold: null
    };
  }
  return enterPick(state, context.now, state.hold === "noPicks" || state.hold === "allMissed");
}

export function penguinStageLost(state: PenguinState): PenguinState {
  if (state.phase !== "pick" && state.phase !== "reveal" && state.phase !== "splash") return state;
  return { ...state, pauseQueued: state.pauseQueued ?? "stage" };
}

export function penguinHostAction(
  state: PenguinState,
  action: Exclude<HolidayCommand["action"], "pick" | "remove">,
  connectedIds: string[],
  context: RoundContext,
  newInstance: () => string
): PenguinState {
  switch (action) {
    case "practice":
    case "start": {
      const practice = action === "practice";
      if (state.phase !== (practice ? "lobby" : "practiceComplete")) break;
      if (connectedIds.length < 2) throw new GameRuleError("TOO_FEW_PLAYERS", "At least two players must be connected.");
      const start = { ...createPenguinGame(state.instance), segment: state.segment, active: connectedIds, practice };
      return practice ? enterPick(start, context.now) : nextRound(start, context);
    }
    case "pause":
      if (state.phase === "pick" || state.phase === "reveal" || state.phase === "splash") {
        return { ...state, pauseQueued: "host" };
      }
      break;
    case "resume":
      if (state.phase === "held") return nextRound(state, context);
      break;
    case "end":
      if (state.phase !== "lobby" && state.phase !== "winner") return createPenguinGame(newInstance());
      break;
    case "replay":
      if (state.phase === "winner") return createPenguinGame(newInstance());
      break;
  }
  throw new GameRuleError("INVALID_PHASE", "That control is unavailable right now.");
}

export function penguinPick(state: PenguinState, playerId: string, command: Extract<HolidayCommand, { action: "pick" }>, now: number): PenguinState {
  if (state.phase !== "pick" || state.deadline === null || now >= state.deadline) {
    throw new GameRuleError("INVALID_PHASE", "Picks are closed for this round.");
  }
  if (!state.active.includes(playerId)) throw new GameRuleError("PLAYER_NOT_ACTIVE", "This seat is watching the round.");
  if (!state.islands.includes(command.island)) throw new GameRuleError("INVALID_COMMAND", "That iceberg is unavailable.");
  if (command.sequence <= (state.picks[playerId]?.sequence ?? 0)) throw new GameRuleError("STALE_PHASE", "A newer pick is already saved.");
  return { ...state, picks: { ...state.picks, [playerId]: { island: command.island, sequence: command.sequence } } };
}

function lock(state: PenguinState, context: RoundContext): PenguinState {
  const submitted = Object.keys(state.picks).length;
  if (submitted === 0 && !state.practice) return hold(state, "noPicks");

  const misses = { ...state.misses };
  const departures = state.practice ? [] : state.active.filter((id) => !state.picks[id] && (misses[id] ?? 0) >= 1);
  const eligible = state.active.filter((id) => !departures.includes(id));
  if (!eligible.length) return hold({ ...state, misses: {} }, "allMissed");

  const groups = new Map(state.islands.map((island) => [island, [] as string[]]));
  const automatic: PenguinState["automatic"] = {};
  for (const id of eligible) {
    const pick = state.picks[id];
    if (!state.practice) misses[id] = pick ? 0 : (misses[id] ?? 0) + 1;
    if (!pick && (state.practice || eligible.length <= 2)) continue;
    const island = pick?.island ?? draw(state.islands, context.random);
    if (!pick) automatic[id] = island;
    groups.get(island)!.push(id);
  }
  const counts = Object.fromEntries([...groups].map(([island, group]) => [island, group.length]));
  const maximum = Math.max(...Object.values(counts));
  const tied = state.islands.filter((island) => counts[island] === maximum);
  let outcome: PenguinOutcome = { kind: "departure", counts, sunk: null, departures: departures.length, remaining: eligible.length };
  let swimming: string[] = [];
  if (state.practice && !maximum) {
    outcome = { ...outcome, kind: "practiceEmpty" };
  } else if (state.practice || eligible.length > 2) {
    const sunk = tied.length === 1 ? tied[0]! : draw(tied, context.random);
    const onIce = groups.get(sunk)!;
    swimming = onIce;
    const fragmented = onIce.length === eligible.length;
    if (fragmented && !state.practice) {
      const survivor = draw(onIce, context.random);
      swimming = onIce.filter((id) => id !== survivor);
    }
    outcome = {
      ...outcome, sunk, kind: fragmented && !state.practice ? "fragment" : tied.length > 1 ? "tie" : "sink",
      remaining: state.practice ? state.active.length : eligible.length - swimming.length
    };
  }
  return {
    ...state, phase: "reveal", segment: state.segment + 1, deadline: context.now + PENGUIN_TIMES.reveal,
    misses, automatic, departures, swimming, outcome
  };
}

export function advancePenguinDue(state: PenguinState, context: RoundContext): PenguinState {
  if (state.deadline === null || context.now < state.deadline) return state;
  switch (state.phase) {
    case "pick":
      return lock(state, context);
    case "reveal": {
      const gone = new Set([...state.departures, ...state.swimming]);
      return {
        ...state, phase: "splash", segment: state.segment + 1, deadline: context.now + PENGUIN_TIMES.splash,
        active: state.practice ? state.active : state.active.filter((id) => !gone.has(id))
      };
    }
    case "splash":
      if (state.practice) {
        return { ...state, phase: "practiceComplete", segment: state.segment + 1, pauseQueued: null, deadline: null };
      }
      return nextRound(state, context);
    case "duel":
      return {
        ...state, phase: "fish", segment: state.segment + 1, active: [state.winner!],
        deadline: context.now + PENGUIN_TIMES.fish
      };
    case "fish":
      return finish(state, state.winner!);
    default:
      return state;
  }
}

export function projectPenguinPublic(state: PenguinState, roomCode: string, stageConnected: boolean, now: number): PenguinPublicView {
  const completedDuel = state.phase === "fish" || state.phase === "winner";
  return {
    roomCode, instance: state.instance, segment: state.segment, phase: state.phase, practice: state.practice,
    round: state.round, islands: state.islands, serverTime: now, deadline: state.deadline,
    remaining: state.active.length, pauseQueued: state.pauseQueued !== null, stageConnected, hold: state.hold,
    outcome: state.outcome, finalists: state.finalists, swimmer: completedDuel ? state.swimmer : null,
    winner: completedDuel ? state.winner : null
  };
}

export function projectPenguinPrivate(state: PenguinState, id: string, stage: boolean): PenguinPrivateView {
  const active = state.active.includes(id);
  const resultPhase = state.phase === "splash" || state.phase === "practiceComplete" || state.phase === "winner";
  let result: PenguinPrivateView["result"] = null;
  if (resultPhase && state.priorActive.includes(id)) {
    if (state.departures.includes(id)) result = "missed";
    else if (state.swimming.includes(id)) result = state.practice ? "wouldSwim" : "swimming";
    else if (active) result = "safe";
  }
  if ((state.phase === "fish" || state.phase === "winner") && state.swimmer === id) result = "swimming";
  return {
    role: stage ? "stage" : "player", status: active ? "active" : state.practice ? "waiting" : "watching",
    pick: state.phase === "pick" || state.phase === "reveal" ? state.picks[id]?.island ?? null : null,
    sequence: state.phase === "pick" ? state.picks[id]?.sequence ?? 0 : 0,
    automatic: state.automatic[id] ?? null, result
  };
}
