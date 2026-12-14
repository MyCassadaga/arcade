import { env } from "cloudflare:workers";
import { abortAllDurableObjects, evictDurableObject, runDurableObjectAlarm, runInDurableObject } from "cloudflare:test";
import { afterEach, describe, expect, it } from "vitest";
import type { PenguinState } from "@team-arcade/games";
import type { ClientMessage, HolidayCommand, PenguinPrivateView, PenguinPublicView, RoomSessionResponse, ServerMessage } from "@team-arcade/shared";
import worker from "../src/index";
import type { Env } from "../src/types";

const testEnv = env as unknown as Env;
const stub = (code: string) => testEnv.ROOMS.get(testEnv.ROOMS.idFromName(code));
const allow = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
type View = Extract<ServerMessage, { type: "holiday.state" }>;
type Identity = Pick<PenguinPublicView, "instance" | "segment">;
type Action = HolidayCommand extends infer Command ? Command extends Identity ? Omit<Command, keyof Identity> : never : never;

afterEach(async () => { await abortAllDurableObjects(); });

function post(path: string, body?: unknown) {
  return worker.fetch(new Request(`https://example.test${path}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body)
  }), testEnv);
}

async function launch() {
  const created = await post("/api/holiday/rooms");
  expect(created.status).toBe(201);
  return created.json<RoomSessionResponse>();
}

function join(room: RoomSessionResponse, displayName: string) {
  return post(`/api/holiday/rooms/${room.roomCode}/join`, { displayName });
}

async function connect(session: RoomSessionResponse) {
  const upgraded = await worker.fetch(new Request(`https://example.test/api/rooms/${session.roomCode}/socket`, { headers: { Upgrade: "websocket" } }), testEnv);
  expect(upgraded.status).toBe(101);
  const socket = upgraded.webSocket!;
  socket.accept();
  const messages: ServerMessage[] = [];
  let maxBytes = 0;
  socket.addEventListener("message", (event) => {
    const json = String(event.data);
    maxBytes = Math.max(maxBytes, new TextEncoder().encode(json).byteLength);
    messages.push(JSON.parse(json) as ServerMessage);
  });
  async function wait(predicate: (message: ServerMessage) => boolean, after = 0): Promise<ServerMessage> {
    for (let index = 0; index < 600; index++) {
      const found = messages.slice(after).reverse().find(predicate);
      if (found) return found;
      await allow(5);
    }
    throw new Error(`No matching frame. Recent frames: ${messages.slice(-16).map((message) => message.type).join(", ")}`);
  }
  function send(message: ClientMessage) {
    const after = messages.length;
    socket.send(JSON.stringify(message));
    return wait((candidate) => "requestId" in candidate && candidate.requestId === message.requestId, after);
  }
  const hello = await send({ type: "room.reconnect", requestId: crypto.randomUUID(), payload: { sessionToken: session.sessionToken } });
  function view() {
    return [...messages].reverse().find((message): message is View => message.type === "holiday.state")!.payload;
  }
  async function phase(phase: PenguinPublicView["phase"]) {
    const message = await wait((candidate) => candidate.type === "holiday.state" && candidate.payload.public.phase === phase) as View;
    return message.payload;
  }
  function command(action: Action, identity: Identity = view().public, requestId: string = crypto.randomUUID()) {
    return send({ type: "holiday.command", requestId, payload: { ...action, instance: identity.instance, segment: identity.segment } });
  }
  return { socket, hello, messages, view, command, send, wait, phase, maxBytes: () => maxBytes };
}

async function fixtureDeadline(code: string) {
  await runInDurableObject(stub(code), (_instance, ctx) => {
    const row = ctx.storage.sql.exec<{ json_value: string }>("SELECT json_value FROM room_state WHERE key = 'penguin'").one();
    const state = JSON.parse(row.json_value) as PenguinState;
    expect(state.deadline).not.toBeNull();
    ctx.storage.sql.exec("UPDATE room_state SET json_value = ? WHERE key = 'penguin'", JSON.stringify({ ...state, deadline: Date.now() - 1 }));
  });
}

async function advance(code: string) {
  await fixtureDeadline(code);
  expect(await runDurableObjectAlarm(stub(code))).toBe(true);
}

async function completePractice(code: string) {
  for (let index = 0; index < 3; index++) await advance(code);
}

function onlyPrivate(view: PenguinPrivateView) {
  return { role: view.role, pick: view.pick, sequence: view.sequence };
}

describe("Penguin Panic Worker", () => {
  it("rehearses 100 real socket seats plus a reserved stage, replacement burst, full-room resume, exact totals and a single winner", async () => {
    const stageSession = await launch();
    const { roomCode } = stageSession;
    const stage = await connect(stageSession);
    const entries = await Promise.all(Array.from({ length: 101 }, (_, index) =>
      join(stageSession, `𠮷漢字北風の雪氷雪祭参加者名侍東南冬空光${String(index).padStart(3, "0")}`)));
    expect(entries.filter((response) => response.status === 201)).toHaveLength(100);
    expect(entries.filter((response) => response.status === 409)).toHaveLength(1);
    expect(await entries.find((response) => response.status === 409)!.json()).toMatchObject({ error: { code: "ROOM_FULL" } });
    const sessions = await Promise.all(entries.filter((response) => response.status === 201).map((response) => response.json<RoomSessionResponse>()));
    const clients = await Promise.all(sessions.map(connect));
    await stage.wait((message) => message.type === "holiday.roster" && message.payload.batch === 4 && message.payload.members.every((member) => member.connected));
    const batches = stage.messages.filter((message) => message.type === "holiday.roster").slice(-5);
    const roster = batches.flatMap((batch) => batch.payload.members);
    expect(roster).toHaveLength(100);
    expect(new Set(roster.map((member) => member.id)).size).toBe(100);
    expect(roster.some((member) => member.id === stageSession.playerId)).toBe(false);

    expect(await clients[0]!.command({ action: "practice" })).toMatchObject({ type: "error", payload: { code: "NOT_HOST" } });
    expect(await stage.command({ action: "practice" })).toMatchObject({ type: "command.ack" });
    const practicing = (await stage.phase("pick")).public;
    expect(practicing.deadline! - practicing.serverTime).toBeGreaterThan(14_900);
    expect(await stage.command({ action: "pick", island: 1, sequence: 1 }, practicing)).toMatchObject({ type: "error", payload: { code: "PLAYER_NOT_ACTIVE" } });
    await completePractice(roomCode);
    const ready = await stage.phase("practiceComplete");
    expect(ready.public.remaining).toBe(100);
    expect(await stage.command({ action: "start" }, ready.public)).toMatchObject({ type: "command.ack" });
    const picking = (await stage.wait((message) => message.type === "holiday.state" && !message.payload.public.practice && message.payload.public.phase === "pick") as View).payload.public;
    const publicStreams = stage.messages.length;
    const receipts = await Promise.all(clients.map((client, index) => client.command({
      action: "pick", island: (index % 4 + 1) as 1 | 2 | 3 | 4, sequence: 1
    }, picking)));
    expect(receipts.every((message) => message.type === "holiday.pickSaved")).toBe(true);
    const lastClients = clients.slice(1);
    const replayId = crypto.randomUUID();
    const first = clients[0]!;
    expect(await first.command({ action: "pick", island: 2, sequence: 2 }, picking, replayId)).toMatchObject({ type: "holiday.pickSaved" });
    const replacement = await Promise.all(clients.map((client, index) =>
      client.command({ action: "pick", island: index === 0 ? 2 : 1, sequence: 3 }, picking)));
    expect(replacement.every((message) => message.type === "holiday.pickSaved")).toBe(true);
    expect(await first.command({ action: "pick", island: 2, sequence: 2 }, picking, replayId))
      .toMatchObject({ type: "holiday.pickSaved", payload: { pick: 2, sequence: 3 } });
    expect(stage.messages.slice(publicStreams).filter((message) => message.type === "holiday.state" || message.type === "holiday.pickSaved")).toEqual([]);
    expect(onlyPrivate(stage.view().private)).toEqual({ role: "stage", pick: null, sequence: 0 });
    expect(first.messages.filter((message) => message.type === "holiday.pickSaved").at(-1)).toMatchObject({ payload: { pick: 2, sequence: 3 } });

    first.socket.close();
    const resumed = await connect(sessions[0]!);
    expect(onlyPrivate(resumed.view().private)).toEqual({ role: "player", pick: 2, sequence: 3 });
    await fixtureDeadline(roomCode);
    expect(await resumed.command({ action: "pick", island: 1, sequence: 4 }, picking)).toMatchObject({ type: "error", payload: { code: "STALE_PHASE" } });
    const reveal = (await stage.wait((message) =>
      message.type === "holiday.state" && !message.payload.public.practice && message.payload.public.phase === "reveal") as View).payload;
    expect(reveal.public.outcome).toMatchObject({ counts: { 1: 99, 2: 1, 3: 0, 4: 0 }, sunk: 1, remaining: 1 });
    expect(reveal.public.winner).toBeNull();
    const restoredReveal = await connect(sessions[0]!);
    expect(restoredReveal.view().private.pick).toBe(2);
    await advance(roomCode);
    await advance(roomCode);
    const winner = await stage.phase("winner");
    expect(winner.public.winner).toBe(sessions[0]!.playerId);
    const all = await Promise.all([resumed, restoredReveal, ...lastClients].map((client) => client.phase("winner")));
    expect(all.every((view) => view.public.winner === winner.public.winner)).toBe(true);
    expect(Math.max(stage.maxBytes(), ...clients.map((client) => client.maxBytes()), resumed.maxBytes())).toBeLessThan(4096);
    await evictDurableObject(stub(roomCode));
    const stageAgain = await connect(stageSession);
    expect(stageAgain.view().public.winner).toBe(winner.public.winner);
    expect(await stageAgain.command({ action: "replay" })).toMatchObject({ type: "command.ack" });
    await stageAgain.wait((message) => message.type === "holiday.state" && message.payload.public.phase === "lobby" && message.payload.public.instance !== winner.public.instance);
    [stage.socket, stageAgain.socket, resumed.socket, restoredReveal.socket, ...lastClients.map((client) => client.socket)].forEach((socket) => socket.close());
  }, 20_000);

  it("denies cross-mode entry and protects stage authority, connected roster, replay and removed tokens", async () => {
    const session = await launch();
    const code = session.roomCode;
    const ordinary = await (await post("/api/rooms", { displayName: "Host" })).json<RoomSessionResponse>();
    expect((await join(ordinary, "Only ordinary")).status).toBe(404);
    expect((await post(`/api/rooms/${code}/join`, { displayName: "Bypass" })).status).toBe(404);
    for (let index = 1; index < 12; index++) expect((await post(`/api/rooms/${ordinary.roomCode}/join`, { displayName: `Guest ${index}` })).status).toBe(201);
    expect(await (await post(`/api/rooms/${ordinary.roomCode}/join`, { displayName: "Guest 12" })).json()).toMatchObject({ error: { code: "ROOM_FULL" } });
    const stage = await connect(session);
    const hostTab = await connect(session);
    const playerA = await (await join(session, "Organizer's phone")).json<RoomSessionResponse>();
    const playerB = await (await join(session, "Second player")).json<RoomSessionResponse>();
    const playerC = await (await join(session, "Third player")).json<RoomSessionResponse>();
    const unclaimed = await (await join(session, "Disconnected seat")).json<RoomSessionResponse>();
    const guests = await Promise.all([playerA, playerB, playerC].map(connect));
    expect(await stage.send({ type: "host.backToArcade", requestId: crypto.randomUUID(), payload: {} })).toMatchObject({ type: "error", payload: { code: "GAME_NOT_AVAILABLE" } });
    expect((await post(`/api/rooms/${code}/two-truths/deck`, {})).status).toBe(404);
    expect(await stage.command({ action: "remove", playerId: playerA.playerId, confirmed: true })).toMatchObject({ type: "error" });
    expect(await stage.command({ action: "remove", playerId: unclaimed.playerId, confirmed: true })).toMatchObject({ type: "command.ack" });
    expect((await connect(unclaimed)).hello).toMatchObject({ type: "error", payload: { code: "INVALID_SESSION" } });
    await stage.command({ action: "practice" });
    await completePractice(code);
    const ready = await stage.phase("practiceComplete");
    await stage.command({ action: "start" }, ready.public);
    const playing = (await stage.wait((message) => message.type === "holiday.state" && !message.payload.public.practice && message.payload.public.phase === "pick") as View).payload.public;
    expect((await join(session, "Late")).status).toBe(409);
    expect(await guests[0]!.command({ action: "end", confirmed: true }, playing)).toMatchObject({ type: "error", payload: { code: "NOT_HOST" } });
    await guests[0]!.command({ action: "pick", island: 1, sequence: 1 }, playing);
    await guests[1]!.command({ action: "pick", island: 2, sequence: 1 }, playing);
    await guests[2]!.command({ action: "pick", island: 1, sequence: 1 }, playing);
    stage.socket.close();
    expect(hostTab.view().public.stageConnected).toBe(true);
    hostTab.socket.close();
    const lost = await guests[0]!.wait((message) => message.type === "holiday.state" && !message.payload.public.stageConnected && message.payload.public.pauseQueued);
    expect(lost).toMatchObject({ type: "holiday.state", payload: { public: { phase: "pick", remaining: 3 } } });
    expect(await guests[1]!.command({ action: "resume" }, playing)).toMatchObject({ type: "error", payload: { code: "NOT_HOST" } });
    await completePractice(code);
    const result = await guests[1]!.phase("winner");
    expect(result.public.winner).toBe(playerB.playerId);
    const stageAgain = await connect(session);
    expect(stageAgain.view().public.winner).toBe(playerB.playerId);
    await stageAgain.command({ action: "replay" });
    const lobby = (await stageAgain.wait((message) =>
      message.type === "holiday.state" && message.payload.public.phase === "lobby" && message.payload.public.instance !== result.public.instance) as View).payload;
    await stageAgain.command({ action: "practice" }, lobby.public);
    const practice = await stageAgain.phase("pick");
    expect(await stageAgain.command({ action: "end", confirmed: true }, practice.public)).toMatchObject({ type: "command.ack" });
    const ended = await stageAgain.wait((message) =>
      message.type === "holiday.state" && message.payload.public.phase === "lobby" && message.payload.public.instance !== practice.public.instance);
    expect(ended).toMatchObject({ payload: { public: { phase: "lobby", winner: null } } });
    stageAgain.socket.close();
    guests.forEach((guest) => guest.socket.close());
  });
});
