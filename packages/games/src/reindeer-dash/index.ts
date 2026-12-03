import { GameRuleError } from "@team-arcade/game-core";
import type { GameContext, GameResult } from "@team-arcade/game-core";
import {
  DEFAULT_REINDEER_SETTINGS,
  planReindeerTeams,
  REINDEER_CHARACTERS,
  REINDEER_MOUNTS,
} from "@team-arcade/shared";
import type {
  PlayerView,
  ReindeerCommand,
  ReindeerPublicView,
  ReindeerTeam,
} from "@team-arcade/shared";
import {
  NORTH_POLE_COURSE,
  REINDEER_JUMP,
  reindeerJumpHeight,
  REINDEER_DIFFICULTIES,
  reindeerObstacles,
} from "./course";
export * from "./course";
export const REINDEER_STEP_MS = 50;
interface Input {
  seq: number;
  steer: number;
  jump: boolean;
  until: number;
  leg: number;
}
export interface ReindeerState extends ReindeerPublicView {
  inputs: Record<string, Input>;
  lastObstacle: Record<number, number>;
}
function fail(
  message: string,
  code:
    | "INVALID_PHASE"
    | "INVALID_COMMAND"
    | "NOT_HOST"
    | "PLAYER_NOT_ACTIVE"
    | "STALE_PHASE" = "INVALID_COMMAND",
): never {
  throw new GameRuleError(code, message);
}
export function createReindeerState(
  context: GameContext,
  gameInstanceId: string,
  settings = DEFAULT_REINDEER_SETTINGS,
): ReindeerState {
  return {
    gameInstanceId,
    rulesVersion: "v1",
    courseId: NORTH_POLE_COURSE.id,
    phase: "selection",
    race: 0,
    settings: { ...settings },
    riders: context.players.map((p, i) => ({
      id: p.id,
      name: p.displayName,
      character: REINDEER_CHARACTERS[i % 4]!,
      mount: REINDEER_MOUNTS[i % 4]!,
      ready: false,
      spectator: false,
      bot: false,
    })),
    teams: [],
    serverTime: context.now,
    startedAt: null,
    courseLength: NORTH_POLE_COURSE.length,
    winner: null,
    inputs: {},
    lastObstacle: {},
  };
}
export function syncReindeerRoster(
  state: ReindeerState,
  players: readonly PlayerView[],
): ReindeerState {
  if (state.phase !== "selection") return state;
  const next = structuredClone(state);
  for (const player of players)
    if (!next.riders.some((r) => r.id === player.id))
      next.riders.push({
        id: player.id,
        name: player.displayName,
        character: "Lily",
        mount: "Peppermint Bark",
        ready: false,
        spectator: false,
        bot: false,
      });
  return next;
}
export function reindeerActiveRider(team: ReindeerTeam): string {
  return team.members[team.leg]!;
}
export function handleReindeerCommand(
  previous: ReindeerState,
  command: ReindeerCommand,
  actor: string,
  now: number,
  _random: () => number,
  isHost: boolean,
  players: readonly PlayerView[],
): GameResult<ReindeerState> {
  if (command.gameInstanceId !== previous.gameInstanceId)
    fail("That race has ended.", "STALE_PHASE");
  const state = advanceReindeer(previous, now, players).state;
  if (command.type === "reindeer.input") {
    if (state.phase !== "racing" || command.race !== state.race)
      fail("Wait for the race.", "STALE_PHASE");
    const team = state.teams.find(
      (t) => t.finishedAt === null && reindeerActiveRider(t) === actor,
    );
    if (!team || team.leg !== command.leg)
      fail("Only the current rider can steer.", "PLAYER_NOT_ACTIVE");
    const old = state.inputs[actor];
    if (
      old &&
      old.leg === command.leg &&
      (command.seq <= old.seq || now < old.until - 180)
    )
      fail("Input is stale or too frequent.", "STALE_PHASE");
    state.inputs[actor] = {
      seq: command.seq,
      steer: command.steer,
      jump: command.jump,
      until: now + 250,
      leg: command.leg,
    };
    return { state };
  }
  if (state.phase !== "selection")
    fail("Selections are locked for this race.", "INVALID_PHASE");
  if (command.type === "reindeer.select") {
    const rider = state.riders.find((r) => r.id === actor);
    if (!rider) fail("Join the waiting room first.", "PLAYER_NOT_ACTIVE");
    Object.assign(rider, {
      character: command.character,
      mount: command.mount,
      spectator: command.spectator,
      ready: command.ready,
    });
  } else {
    if (!isHost) fail("Only the host changes race settings.", "NOT_HOST");
    if (command.type === "reindeer.settings") {
      state.settings = { ...command.settings };
      state.riders.forEach((r) => {
        r.ready = false;
      });
    } else {
      const humans = state.riders.filter((r) => !r.bot && !r.spectator);
      if (!humans.length || humans.some((r) => !r.ready))
        fail("Every racing rider must be ready.");
      const allocation = planReindeerTeams(state.riders, state.settings);
      state.riders = allocation.riders;
      state.startedAt =
        Math.floor(now / REINDEER_STEP_MS) * REINDEER_STEP_MS + 4000;
      state.serverTime = state.startedAt - 4000;
      state.teams = allocation.teams.map((t) => ({
        ...t,
        progress: 0,
        lane: 0,
        jumpUntil: 0,
        fallUntil: 0,
        leg: 0,
        legStartedAt: state.startedAt!,
        splits: [],
        finishedAt: null,
        handoffAt: null,
        previousRider: null,
        jumpPresentUntil: 0,
      }));
      state.phase = "countdown";
      state.race++;
      state.inputs = {};
      state.lastObstacle = {};
    }
  }
  return { state };
}
// Fixed-step authority. Recovery reconstructs the same neutral auto-run as an unattended client.
// Work is bounded by the complete course (< 180 s of simulation), never wall-clock downtime.
export function advanceReindeer(
  previous: ReindeerState,
  now: number,
  players: readonly PlayerView[] = [],
): GameResult<ReindeerState> {
  if (previous.phase === "selection" || previous.phase === "gameResults")
    return { state: previous };
  const state = structuredClone(previous);
  const target = Math.floor(now / REINDEER_STEP_MS) * REINDEER_STEP_MS;
  const obstacles = reindeerObstacles(state.settings.difficulty);
  const config = REINDEER_DIFFICULTIES[state.settings.difficulty];
  const disconnected = new Set(
    players.filter((p) => !p.connected).map((p) => p.id),
  );
  for (
    let count = 0;
    state.serverTime + REINDEER_STEP_MS <= target &&
    state.phase !== "gameResults" &&
    count < 12000;
    count++
  ) {
    state.serverTime += REINDEER_STEP_MS;
    if (state.serverTime < state.startedAt!) continue;
    state.phase = "racing";
    for (const team of state.teams) {
      if (team.finishedAt !== null || state.serverTime < team.fallUntil)
        continue;
      const id = reindeerActiveRider(team);
      const rider = state.riders.find((r) => r.id === id)!;
      const input = state.inputs[id];
      const valid =
        input &&
        input.until >= state.serverTime &&
        input.leg === team.leg &&
        !disconnected.has(id);
      let steer = valid ? input.steer : 0;
      let jump = valid ? input.jump : false;
      if (rider.bot) {
        const ahead = obstacles.find(
          (o) =>
            o.distance > team.progress &&
            o.distance < team.progress + config.speed * 0.65 &&
            Math.abs(o.lane - team.lane) < 1.4,
        );
        jump = Boolean(ahead);
        steer = 0;
      }
      const previousLane = team.lane;
      team.lane = Math.max(-3.4, Math.min(3.4, team.lane + steer * 0.24));
      if (jump && team.jumpUntil <= state.serverTime)
        team.jumpUntil = state.serverTime + REINDEER_JUMP.durationMs;
      const next = Math.min(
        state.courseLength,
        team.progress + (config.speed * REINDEER_STEP_MS) / 1000,
      );
      for (const obstacle of obstacles) {
        if (
          obstacle.distance <= team.progress ||
          obstacle.distance > next ||
          obstacle.id <= (state.lastObstacle[team.id] ?? -1)
        )
          continue;
        state.lastObstacle[team.id] = obstacle.id;
        const fraction = (obstacle.distance - team.progress) / (next - team.progress);
        const laneAtCrossing = previousLane + (team.lane - previousLane) * fraction;
        const crossingTime = state.serverTime - REINDEER_STEP_MS + fraction * REINDEER_STEP_MS;
        if (Math.abs(obstacle.lane - laneAtCrossing) < obstacle.width / 2 + REINDEER_JUMP.mountHalfWidth) {
          if (reindeerJumpHeight(team.jumpUntil, crossingTime) < obstacle.height + REINDEER_JUMP.clearance)
            team.fallUntil = state.serverTime + config.recoveryMs;
          else team.jumpPresentUntil = team.jumpUntil;
        }
      }
      team.progress = next;
      const boundary =
        (state.courseLength * (team.leg + 1)) / team.members.length;
      if (team.progress >= boundary) {
        team.splits.push(state.serverTime - team.legStartedAt);
        if (team.leg === team.members.length - 1) {
          team.finishedAt = state.serverTime;
          if (state.winner === null) state.winner = team.id;
        } else {
          team.previousRider = id;
          team.handoffAt = state.serverTime;
          team.leg++;
          team.legStartedAt = state.serverTime;
          // No progress reset or delay: the next rider moves at exactly the same speed.
        }
      }
    }
    if (state.teams.every((t) => t.finishedAt !== null))
      state.phase = "gameResults";
  }
  return { state };
}
export function getReindeerPublicView(
  state: ReindeerState,
): ReindeerPublicView {
  const {
    gameInstanceId,
    rulesVersion,
    courseId,
    phase,
    race,
    settings,
    riders,
    teams,
    serverTime,
    startedAt,
    courseLength,
    winner,
  } = state;
  return {
    gameInstanceId,
    rulesVersion,
    courseId,
    phase,
    race,
    settings,
    riders,
    teams,
    serverTime,
    startedAt,
    courseLength,
    winner,
  };
}
