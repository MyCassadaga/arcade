import { env } from "cloudflare:workers";
import {
  abortAllDurableObjects,
  evictDurableObject,
  runInDurableObject,
} from "cloudflare:test";
import { afterEach, describe, expect, it } from "vitest";
import worker from "../src/index";
import type { Env } from "../src/types";
import type {
  ClientMessage,
  RoomSessionResponse,
  ServerMessage,
  DinoWorld,
  DinoCommand,
} from "@team-arcade/shared";
const testEnv = env as unknown as Env;
afterEach(async () => {
  await abortAllDurableObjects();
});
async function post(path: string, body: unknown) {
  return worker.fetch(
    new Request(`https://example.test${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
    testEnv,
  );
}
const stub = (s: RoomSessionResponse) =>
  testEnv.ROOMS.get(testEnv.ROOMS.idFromName(s.roomCode));
async function stored(s: RoomSessionResponse) {
  return runInDurableObject(stub(s), (_instance, ctx) => {
    const row = [
      ...ctx.storage.sql.exec(
        "SELECT json_value FROM room_state WHERE key='game'",
      ),
    ][0] as { json_value: string };
    return (JSON.parse(row.json_value) as { state: DinoWorld }).state;
  });
}
async function connect(s: RoomSessionResponse) {
  const response = await worker.fetch(
    new Request(`https://example.test/api/rooms/${s.roomCode}/socket`, {
      headers: { Upgrade: "websocket" },
    }),
    testEnv,
  );
  const socket = response.webSocket!;
  socket.accept();
  const messages: ServerMessage[] = [];
  socket.addEventListener("message", (e) => {
    messages.push(JSON.parse(String(e.data)) as ServerMessage);
  });
  const wait = async (predicate: (m: ServerMessage) => boolean) => {
    for (let i = 0; i < 200; i++) {
      const found = messages.find(predicate);
      if (found) return found;
      await new Promise((r) => setTimeout(r, 5));
    }
    throw Error("Missing socket message");
  };
  const send = async (message: ClientMessage) => {
    messages.splice(0);
    socket.send(JSON.stringify(message));
    return wait(
      (m) =>
        (m.type === "command.ack" || m.type === "error") &&
        m.requestId === message.requestId,
    );
  };
  await send({
    type: "room.reconnect",
    requestId: crypto.randomUUID(),
    payload: { sessionToken: s.sessionToken },
  });
  return { socket, messages, wait, send };
}
const command = (
  c: DinoCommand,
  requestId = crypto.randomUUID(),
): ClientMessage => ({
  type: "game.command",
  requestId,
  payload: { command: c },
});
describe("Dino Odyssey existing-room integration", () => {
  it("authenticates seats, projects private progress, persists once, recovers and rejects stale/lab commands", async () => {
    const host = await (
      await post("/api/rooms", { displayName: "Host" })
    ).json<RoomSessionResponse>();
    const guest = await (
      await post(`/api/rooms/${host.roomCode}/join`, { displayName: "Guest" })
    ).json<RoomSessionResponse>();
    const h = await connect(host),
      g = await connect(guest);
    expect(
      await g.send({
        type: "host.selectGame",
        requestId: crypto.randomUUID(),
        payload: { gameId: "dino-odyssey" },
      }),
    ).toMatchObject({ type: "error", payload: { code: "NOT_HOST" } });
    await h.send({
      type: "host.selectGame",
      requestId: crypto.randomUUID(),
      payload: { gameId: "dino-odyssey" },
    });
    expect(
      await h.send({
        type: "host.startGame",
        requestId: crypto.randomUUID(),
        payload: {},
      }),
    ).toMatchObject({ type: "command.ack" });
    const initial = await stored(host);
    expect(Object.keys(initial.players)).toHaveLength(2);
    await new Promise((r) => setTimeout(r, 210));
    const move: DinoCommand = {
      type: "dino.input",
      gameInstanceId: initial.gameInstanceId,
      sequence: 1,
      x: -1,
      z: 0,
      rise: 0,
      yaw: 0,
      run: false,
      jump: false,
      duration: 200,
    };
    const request = command(move);
    expect(await h.send(request)).toMatchObject({ type: "command.ack" });
    const moved = await stored(host);
    expect(moved.players[host.playerId]!.x).toBeLessThan(0);
    expect(moved.players[guest.playerId]!.x).toBe(0);
    expect(await h.send(request)).toMatchObject({ type: "command.ack" });
    expect(await stored(host)).toEqual(moved);
    await g.wait((m) => m.type === "game.state");
    const projection = [...g.messages]
      .reverse()
      .find((m) => m.type === "game.state")!;
    expect(projection.payload).toMatchObject({
      private: { player: { sequence: 0 } },
    });
    expect(projection.payload).not.toHaveProperty(`public.players.0.inventory`);
    expect(await h.send(command({ ...move, sequence: 1 }))).toMatchObject({
      type: "error",
      payload: { code: "INVALID_COMMAND" },
    });
    const lab = { ...move, type: "dino.designer", action: "all" };
    h.messages.splice(0);
    h.socket.send(
      JSON.stringify({
        type: "game.command",
        requestId: "lab-reject",
        payload: { command: lab },
      }),
    );
    expect(await h.wait((m) => m.type === "error")).toMatchObject({
      type: "error",
    });
    expect(await stored(host)).toEqual(moved);
    h.socket.close();
    g.socket.close();
    await evictDurableObject(stub(host));
    const recovered = await connect(host);
    await recovered.wait((m) => m.type === "game.state");
    expect(await stored(host)).toEqual(moved);
    const wrong = { ...move, gameInstanceId: crypto.randomUUID(), sequence: 2 };
    expect(await recovered.send(command(wrong))).toMatchObject({
      type: "error",
    });
    expect(await stored(host)).toEqual(moved);
  });
  it("rejects more than the configured four explorers without starting an adventure", async () => {
    const host = await (
      await post("/api/rooms", { displayName: "Host" })
    ).json<RoomSessionResponse>();
    for (let i = 0; i < 4; i++)
      await post(`/api/rooms/${host.roomCode}/join`, {
        displayName: `Guest ${i}`,
      });
    const client = await connect(host);
    await client.send({
      type: "host.selectGame",
      requestId: crypto.randomUUID(),
      payload: { gameId: "dino-odyssey" },
    });
    expect(
      await client.send({
        type: "host.startGame",
        requestId: crypto.randomUUID(),
        payload: {},
      }),
    ).toMatchObject({ type: "error", payload: { code: "INVALID_COMMAND" } });
  });
});

describe("Dino server idle activity accounting", () => {
  it("persists passive encounter steps without renewing player or room lifetime", async () => {
    const host = await (
      await post("/api/rooms", { displayName: "Host" })
    ).json<RoomSessionResponse>();
    const client = await connect(host);
    await client.send({
      type: "host.selectGame",
      requestId: crypto.randomUUID(),
      payload: { gameId: "dino-odyssey" },
    });
    await client.send({
      type: "host.startGame",
      requestId: crypto.randomUUID(),
      payload: {},
    });
    const clocks = () =>
      runInDurableObject(stub(host), (_instance, ctx) => {
        const metadata = [
          ...ctx.storage.sql.exec(
            "SELECT json_value FROM room_state WHERE key='metadata'",
          ),
        ][0] as { json_value: string };
        const seat = [
          ...ctx.storage.sql.exec(
            "SELECT last_seen_at FROM players WHERE id=?",
            host.playerId,
          ),
        ][0] as { last_seen_at: number };
        return {
          room: (JSON.parse(metadata.json_value) as { lastActivityAt: number })
            .lastActivityAt,
          player: seat.last_seen_at,
        };
      });
    const before = await clocks(),
      initial = await stored(host);
    await new Promise((r) => setTimeout(r, 20));
    const input: DinoCommand = {
      type: "dino.input",
      gameInstanceId: initial.gameInstanceId,
      sequence: 1,
      x: 0,
      z: 0,
      rise: 0,
      yaw: 0,
      run: false,
      jump: false,
      duration: 200,
    };
    expect(await client.send(command(input))).toMatchObject({
      type: "command.ack",
    });
    expect(await clocks()).toEqual(before);
    expect((await stored(host)).players[host.playerId]!.sequence).toBe(1);
    await new Promise((r) => setTimeout(r, 20));
    expect(
      await client.send(command({ ...input, x: 1, sequence: 2 })),
    ).toMatchObject({ type: "command.ack" });
    const active = await clocks();
    expect(active.room).toBeGreaterThan(before.room);
    expect(active.player).toBeGreaterThan(before.player);
  });
});
