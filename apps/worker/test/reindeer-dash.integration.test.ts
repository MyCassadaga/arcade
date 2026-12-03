import { env } from "cloudflare:workers";
import {
  abortAllDurableObjects,
  evictDurableObject,
  runDurableObjectAlarm,
  runInDurableObject,
} from "cloudflare:test";
import { afterEach, describe, expect, it } from "vitest";
import worker from "../src/index";
import type { Env } from "../src/types";
import type {
  ClientMessage,
  ReindeerCommand,
  ReindeerPublicView,
  RoomSessionResponse,
  ServerMessage,
} from "@team-arcade/shared";
import { DEFAULT_REINDEER_SETTINGS } from "@team-arcade/shared";
import type { ReindeerState } from "@team-arcade/games";
const testEnv = env as unknown as Env;
afterEach(async () => {
  await abortAllDurableObjects();
});
async function call(path: string, body: unknown) {
  return worker.fetch(
    new Request(`https://example.test${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
    testEnv,
  );
}
async function create(cap = 100) {
  return (
    await call("/api/rooms", {
      displayName: "Host",
      reindeerSettings: {
        ...DEFAULT_REINDEER_SETTINGS,
        maxPlayers: cap,
        teams: 10,
      },
    })
  ).json<RoomSessionResponse>();
}
const stubFor = (s: RoomSessionResponse) =>
  testEnv.ROOMS.get(testEnv.ROOMS.idFromName(s.roomCode));
async function stored(s: RoomSessionResponse) {
  return runInDurableObject(stubFor(s), (_instance, ctx) => {
    const row = [
      ...ctx.storage.sql.exec(
        "SELECT json_value FROM room_state WHERE key = 'game'",
      ),
    ][0] as { json_value: string };
    return (JSON.parse(row.json_value) as { state: ReindeerState }).state;
  });
}
async function fixture(
  s: RoomSessionResponse,
  mutate: (state: ReindeerState) => void,
) {
  await runInDurableObject(stubFor(s), (_instance, ctx) => {
    const row = [
      ...ctx.storage.sql.exec(
        "SELECT json_value FROM room_state WHERE key = 'game'",
      ),
    ][0] as { json_value: string };
    const game = JSON.parse(row.json_value) as { state: ReindeerState };
    mutate(game.state);
    ctx.storage.sql.exec(
      "UPDATE room_state SET json_value = ? WHERE key = 'game'",
      JSON.stringify(game),
    );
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
  socket.addEventListener("message", (event) => {
    messages.push(JSON.parse(String(event.data)) as ServerMessage);
  });
  async function wait(predicate: (m: ServerMessage) => boolean) {
    for (let n = 0; n < 400; n++) {
      const result = messages.find(predicate);
      if (result) return result;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    throw Error(`Missing WS message: ${messages.map((m) => m.type).join(",")}`);
  }
  async function send(m: ClientMessage) {
    socket.send(JSON.stringify(m));
    return wait(
      (r) =>
        (r.type === "command.ack" || r.type === "error") &&
        r.requestId === m.requestId,
    );
  }
  await send({
    type: "room.reconnect",
    requestId: crypto.randomUUID(),
    payload: { sessionToken: s.sessionToken },
  });
  return { socket, messages, send, wait };
}
const cmd = (command: ReindeerCommand): ClientMessage => ({
  type: "game.command",
  requestId: crypto.randomUUID(),
  payload: { command },
});
const start: ClientMessage = {
  type: "host.startGame",
  requestId: "start",
  payload: {},
};
describe("Reindeer Dash room authority and transport", () => {
  it("preserves legacy twelve-player capacity and validates race room settings before joins", async () => {
    const regular = await (
      await call("/api/rooms", { displayName: "Host" })
    ).json<RoomSessionResponse>();
    for (let i = 0; i < 11; i++)
      expect(
        (
          await call(`/api/rooms/${regular.roomCode}/join`, {
            displayName: `Guest ${i}`,
          })
        ).status,
      ).toBe(201);
    expect(
      (
        await call(`/api/rooms/${regular.roomCode}/join`, {
          displayName: "Overflow",
        })
      ).status,
    ).toBe(409);
    const small = await create(2);
    expect(
      (await call(`/api/rooms/${small.roomCode}/join`, { displayName: "One" }))
        .status,
    ).toBe(201);
    expect(
      (await call(`/api/rooms/${small.roomCode}/join`, { displayName: "Two" }))
        .status,
    ).toBe(409);
    expect(
      (
        await call("/api/rooms", {
          displayName: "Bad",
          reindeerSettings: { ...DEFAULT_REINDEER_SETTINGS, maxPlayers: 101 },
        })
      ).status,
    ).toBe(400);
  });
  it("does not turn a regular arcade room into an exclusive race room or allow watchers into other games", async () => {
    const host = await (await call("/api/rooms", { displayName: "Host" })).json<RoomSessionResponse>();
    const client = await connect(host);
    await client.send({ type: "host.selectGame", requestId: crypto.randomUUID(), payload: { gameId: "reindeer-dash" } });
    expect(await client.send({ ...start, requestId: crypto.randomUUID() })).toMatchObject({ type: "command.ack" });
    expect((await stored(host)).settings.maxPlayers).toBe(12);
    expect(await client.send({ type: "host.backToArcade", requestId: crypto.randomUUID(), payload: {} })).toMatchObject({ type: "command.ack" });
    expect(await client.send({ type: "host.selectGame", requestId: crypto.randomUUID(), payload: { gameId: "afterprint" } })).toMatchObject({ type: "command.ack" });
    expect(await client.send({ ...start, requestId: crypto.randomUUID() })).toMatchObject({ type: "command.ack" });
    expect((await call(`/api/rooms/${host.roomCode}/join`, { displayName: "Late watcher" })).status).toBe(409);
    client.socket.close();
    const dedicated = await create(12), raceClient = await connect(dedicated);
    expect(await raceClient.send({ type: "host.selectGame", requestId: crypto.randomUUID(), payload: { gameId: "afterprint" } })).toMatchObject({ type: "error", payload: { code: "GAME_NOT_AVAILABLE" } });
    raceClient.socket.close();
  });

  it("broadcasts the committed selection roster before a new client selects", async () => {
    const host=await create(3),h=await connect(host);await h.send(start);const initial=await stored(host);
    await h.send(cmd({type:"reindeer.select",gameInstanceId:initial.gameInstanceId,character:"Lily",mount:"Peppermint Bark",spectator:false,ready:true}));
    const guest=await(await call(`/api/rooms/${host.roomCode}/join`,{displayName:"New rider"})).json<RoomSessionResponse>();
    const update=await h.wait(message=>message.type==="game.state"&&(message.payload.public as ReindeerPublicView).riders.some(rider=>rider.id===guest.playerId));
    const g=await connect(guest);await g.wait(message=>message.type==="game.state");
    if(update.type!=="game.state")throw Error("Missing game projection");const view=update.payload.public as ReindeerPublicView;
    expect(view.riders.find(rider=>rider.id===host.playerId)?.ready).toBe(true);expect(view.riders.find(rider=>rider.id===guest.playerId)?.ready).toBe(false);
    expect(await h.send(cmd({type:"reindeer.begin",gameInstanceId:initial.gameInstanceId}))).toMatchObject({type:"error",payload:{code:"INVALID_COMMAND"}});
    h.socket.close();g.socket.close();
  });
  it("keeps the remaining riders racing when a guest disconnects locally", async () => {
    const host=await create(3),guest=await(await call(`/api/rooms/${host.roomCode}/join`,{displayName:"Guest"})).json<RoomSessionResponse>();
    const h=await connect(host),g=await connect(guest);await h.send(start);const initial=await stored(host);
    await fixture(host,state=>{state.riders.forEach(rider=>{rider.ready=true;});});await h.send(cmd({type:"reindeer.begin",gameInstanceId:initial.gameInstanceId}));
    await fixture(host,state=>{state.startedAt=Date.now()-5000;state.serverTime=Date.now()-200;});await runDurableObjectAlarm(stubFor(host));
    h.messages.splice(0);g.socket.close();await h.wait(message=>message.type==="room.presence"&&message.payload.players.some(player=>player.id===guest.playerId&&!player.connected));
    const before=await stored(host);await fixture(host,state=>{state.serverTime-=200;});await runDurableObjectAlarm(stubFor(host));const after=await stored(host);
    expect(after.gameInstanceId).toBe(before.gameInstanceId);expect(after.phase).toBe("racing");expect(after.teams[0]!.progress).toBeGreaterThan(before.teams[0]!.progress);h.socket.close();
  });

  it("accepts 100 socket seats, balances ten teams and fans compact race frames to watchers", async () => {
    const host = await create();
    const responses = await Promise.all(
      Array.from({ length: 99 }, (_, i) =>
        call(`/api/rooms/${host.roomCode}/join`, { displayName: `Guest ${i}` }),
      ),
    );
    expect(responses.every((r) => r.status === 201)).toBe(true);
    const sessions = [
      host,
      ...(await Promise.all(
        responses.map((r) => r.json<RoomSessionResponse>()),
      )),
    ];
    expect(
      (
        await call(`/api/rooms/${host.roomCode}/join`, {
          displayName: "Overflow",
        })
      ).status,
    ).toBe(409);
    const clients = await Promise.all(sessions.map(connect));
    expect(clients).toHaveLength(100);
    expect(await clients[0]!.send(start)).toMatchObject({
      type: "command.ack",
    });
    const state = await stored(host);
    await fixture(host, (s) =>
      s.riders.forEach((r) => {
        r.ready = true;
      }),
    );
    expect(
      await clients[0]!.send(
        cmd({ type: "reindeer.begin", gameInstanceId: state.gameInstanceId }),
      ),
    ).toMatchObject({ type: "command.ack" });
    await fixture(host, (s) => {
      s.startedAt = Date.now() - 5000;
      s.serverTime = Date.now() - 200;
    });
    await runDurableObjectAlarm(stubFor(host));
    await Promise.all(
      clients.map((c) =>
        c.wait(
          (m) => m.type === "reindeer.frame" && m.payload.phase === "racing",
        ),
      ),
    );
    const racing = await stored(host);
    expect(racing.teams).toHaveLength(10);
    expect(racing.teams.every((t) => t.members.length === 10)).toBe(true);
    // Exercise all ten active riders while the hundred seats receive frames.
    for (let seq = 1; seq <= 3; seq++) {
      await new Promise(resolve => setTimeout(resolve, 110));
      const results = await Promise.all(racing.teams.map(team => {
        const actor = team.members[0]!;
        const client = clients[sessions.findIndex(session => session.playerId === actor)]!;
        return client.send(cmd({ type: "reindeer.input", gameInstanceId: racing.gameInstanceId, race: racing.race, leg: 0, seq, steer: 0, jump: true }));
      }));
      expect(results.every(result => result.type === "command.ack")).toBe(true);
    }
    const frame = clients[99]!.messages.find(
      (m) => m.type === "reindeer.frame",
    )!;
    expect(JSON.stringify(frame).length).toBeLessThan(4096);
    expect(frame).not.toHaveProperty("payload.riders");
    expect(frame).not.toHaveProperty("payload.inputs");
    clients.forEach((c) => c.socket.close());
  }, 30000);
  it("publishes terminal scoreboards when quiet reconciliation finishes before the next timer", async () => {
    const host = await create(2);
    const guest = await (await call(`/api/rooms/${host.roomCode}/join`, { displayName: "Quiet watcher" })).json<RoomSessionResponse>();
    const h = await connect(host), g = await connect(guest);
    await h.send(start);
    const initial = await stored(host);
    await fixture(host, state => { state.riders.forEach(r => { r.ready = true; }); });
    await h.send(cmd({ type: "reindeer.begin", gameInstanceId: initial.gameInstanceId }));
    await runInDurableObject(stubFor(host), (instance, ctx) => {
      const row = [...ctx.storage.sql.exec("SELECT json_value FROM room_state WHERE key = 'game'")][0] as { json_value: string };
      const game = JSON.parse(row.json_value) as { state: ReindeerState };
      const now = Date.now(); game.state.startedAt = now - 10000; game.state.serverTime = now - 200; game.state.phase = "racing";
      game.state.teams.forEach(team => { team.progress = 1199.8; team.fallUntil = 0; team.legStartedAt = now - 10000; });
      ctx.storage.sql.exec("UPDATE room_state SET json_value = ? WHERE key = 'game'", JSON.stringify(game));
      const room = instance as unknown as { reconcileReindeer(now: number, broadcast: boolean): void };
      room.reconcileReindeer(now, false);
    });
    await Promise.all([h, g].map(client => client.wait(message => message.type === "reindeer.frame" && message.payload.phase === "gameResults")));
    const done = await stored(host); expect(done.phase).toBe("gameResults"); expect(done.teams.every(team => team.progress === 1200)).toBe(true);
    await runDurableObjectAlarm(stubFor(host)); expect((await stored(host)).teams).toEqual(done.teams);
    expect(await h.send({ ...start, requestId: crypto.randomUUID() })).toMatchObject({ type: "command.ack" });
    h.socket.close(); g.socket.close();
  });

  it("keeps settings host-only, input active-leg-only, elapsed recovery durable, and rematches in the same room", async () => {
    const host = await create(4);
    const guest = await (
      await call(`/api/rooms/${host.roomCode}/join`, { displayName: "Guest" })
    ).json<RoomSessionResponse>();
    const h = await connect(host),
      g = await connect(guest);
    await h.send(start);
    const initial = await stored(host);
    const identity = { gameInstanceId: initial.gameInstanceId };
    expect(
      await g.send(
        cmd({
          type: "reindeer.settings",
          ...identity,
          settings: initial.settings,
        }),
      ),
    ).toMatchObject({ type: "error", payload: { code: "NOT_HOST" } });
    expect(
      await h.send(
        cmd({
          type: "reindeer.settings",
          ...identity,
          settings: { ...initial.settings, maxPlayers: 100 },
        }),
      ),
    ).toMatchObject({ type: "error", payload: { code: "INVALID_COMMAND" } });
    await h.send(
      cmd({
        type: "reindeer.settings",
        ...identity,
        settings: { ...initial.settings, teams: 1 },
      }),
    );
    await fixture(host, (s) =>
      s.riders.forEach((r) => {
        r.ready = true;
      }),
    );
    await h.send(cmd({ type: "reindeer.begin", ...identity }));
    await fixture(host, (s) => {
      s.startedAt = Date.now() - 5000;
      s.serverTime = Date.now() - 100;
    });
    await runDurableObjectAlarm(stubFor(host));
    const race = await stored(host);
    const input = {
      type: "reindeer.input" as const,
      ...identity,
      race: race.race,
      leg: 0,
      seq: 1,
      steer: 0,
      jump: true,
    };
    expect(await g.send(cmd(input))).toMatchObject({
      type: "error",
      payload: { code: "PLAYER_NOT_ACTIVE" },
    });
    expect(await h.send(cmd(input))).toMatchObject({ type: "command.ack" });
    expect(await h.send(cmd(input))).toMatchObject({
      type: "error",
      payload: { code: "STALE_PHASE" },
    });
    h.socket.close();
    g.socket.close();
    await evictDurableObject(stubFor(host));
    await fixture(host, (s) => {
      s.serverTime -= 200000;
      s.startedAt! -= 200000;
    });
    const reconnected = await connect(host);
    const done = await stored(host);
    expect(done.phase).toBe("gameResults");
    expect(done.teams.every((t) => t.progress === 1200)).toBe(true);
    expect(
      await reconnected.send({ ...start, requestId: crypto.randomUUID() }),
    ).toMatchObject({ type: "command.ack" });
    const rematch = await stored(host);
    expect(rematch.phase).toBe("selection");
    expect(rematch.gameInstanceId).not.toBe(identity.gameInstanceId);
    expect(rematch.riders.map((r) => r.id)).toContain(guest.playerId);
    expect(rematch.settings.teams).toBe(1);
    reconnected.socket.close();
  });
});
