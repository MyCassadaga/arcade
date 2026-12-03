import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";

// Real loopback HTTP + 100 native WebSockets, with no production target or
// fixture/time acceleration. Run against a fresh local Wrangler server.
const base = new URL(process.argv[2] ?? "http://127.0.0.1:8787");
assert.equal(base.protocol, "http:", "Only a local HTTP preview is permitted.");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(base.hostname), "Only loopback targets are permitted.");
const started = Date.now();
const clients = [];
const sessions = [];
const stats = { clients: 100, teams: 10, inputs: 0, staleInputs: 0, frames: 0, maxFrameBytes: 0, terminalClients: 0 };
const inputActors = new Set();
const visitedLegs = new Set();
let timer;
let fatal;

async function post(path, body) {
  const response = await fetch(new URL(path, base), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  assert.ok(response.ok, `HTTP ${response.status} at ${path}`);
  return response.json();
}
async function until(predicate, description, timeout = 20000) {
  const deadline = Date.now() + timeout;
  while (!predicate()) {
    if (fatal) throw fatal;
    assert.ok(Date.now() < deadline, `Timed out waiting for ${description}`);
    await delay(20);
  }
}
async function connect(session) {
  const url = new URL(`/api/rooms/${session.roomCode}/socket`, base); url.protocol = "ws:";
  const socket = new WebSocket(url);
  const client = { socket, session, game: null, pending: new Map(), drivePending: false, sequence: 0, terminals: 0 };
  clients.push(client);
  socket.addEventListener("error", () => { fatal = Error("A local load-test WebSocket failed."); });
  socket.addEventListener("message", event => {
    try {
      const message = JSON.parse(String(event.data));
      if (message.type === "game.state" && message.payload.gameId === "reindeer-dash") client.game = message.payload.public;
      if (message.type === "reindeer.frame") {
        const frame = message.payload;
        stats.frames++; stats.maxFrameBytes = Math.max(stats.maxFrameBytes, Buffer.byteLength(String(event.data)));
        if (client.game?.gameInstanceId === frame.gameInstanceId && client.game.serverTime <= frame.serverTime) {
          client.game = { ...client.game, ...frame, teams: client.game.teams.map(team => ({ ...team, ...frame.teams.find(t => t.id === team.id) })) };
        }
      }
      if (client.game?.phase === "gameResults" && !client.terminals) { client.terminals++; stats.terminalClients++; }
      if (message.type === "command.ack" || message.type === "error") {
        const pending = client.pending.get(message.requestId);
        if (pending) { client.pending.delete(message.requestId); pending(message); }
      }
    } catch (error) { fatal = error; }
  });
  await until(() => socket.readyState === WebSocket.OPEN, "socket open");
  const response = await send(client, { type: "room.reconnect", payload: { sessionToken: session.sessionToken } });
  assert.equal(response.type, "command.ack");
  return client;
}
function send(client, message) {
  const requestId = crypto.randomUUID();
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => { client.pending.delete(requestId); reject(Error(`Command acknowledgement timed out: ${message.type}`)); }, 20000);
    timeout.unref();
    client.pending.set(requestId, response => { clearTimeout(timeout); resolve(response); });
    client.socket.send(JSON.stringify({ ...message, requestId }));
  });
}
async function command(client, command) {
  const response = await send(client, { type: "game.command", payload: { command } });
  assert.equal(response.type, "command.ack", response.payload?.message);
}

try {
  const host = await post("/api/rooms", { displayName: "Load host", reindeerSettings: { maxPlayers: 100, difficulty: "hard", teams: 10, teamSize: 10, allowBots: false, fillBots: false } });
  sessions.push(host, ...await Promise.all(Array.from({ length: 99 }, (_, i) => post(`/api/rooms/${host.roomCode}/join`, { displayName: `Load rider ${i + 1}` }))));
  await Promise.all(sessions.map(connect));
  const hostClient = clients.find(c => c.session.playerId === host.playerId);
  assert.equal((await send(hostClient, { type: "host.startGame", payload: {} })).type, "command.ack");
  await until(() => clients.every(c => c.game?.phase === "selection"), "all selection projections");
  const instance = hostClient.game.gameInstanceId;
  const characters = ["Lily", "Audrey", "John", "Bob"];
  const mounts = ["Peppermint Bark", "Snowball", "Smores", "Rainbow"];
  await Promise.all(clients.map((client, i) => command(client, { type: "reindeer.select", gameInstanceId: instance, character: characters[i % 4], mount: mounts[i % 4], spectator: false, ready: true })));
  await until(() => hostClient.game.riders.every(r => r.ready), "all ready selections");
  await command(hostClient, { type: "reindeer.begin", gameInstanceId: instance });
  await until(() => clients.every(c => c.game?.phase === "countdown"), "synchronized countdown");
  const byId = new Map(clients.map(c => [c.session.playerId, c]));
  timer = setInterval(() => {
    const game = hostClient.game;
    if (game?.phase !== "racing") return;
    for (const team of game.teams) {
      visitedLegs.add(`${team.id}:${team.leg}`);
      if (team.finishedAt !== null) continue;
      const actor = team.members[team.leg], client = byId.get(actor);
      if (client.drivePending) continue;
      client.drivePending = true; stats.inputs++; inputActors.add(actor);
      void send(client, { type: "game.command", payload: { command: { type: "reindeer.input", gameInstanceId: instance, race: game.race, leg: team.leg, seq: ++client.sequence, steer: 0, jump: true } } }).then(response => {
        client.drivePending = false;
        if (response.type === "error") {
          if (["STALE_PHASE", "PLAYER_NOT_ACTIVE"].includes(response.payload.code)) stats.staleInputs++;
          else fatal = Error(`Unexpected drive rejection: ${response.payload.code}`);
        }
      }).catch(error => { fatal = error; client.drivePending = false; });
    }
  }, 100);
  await until(() => stats.terminalClients === 100, "all hundred terminal scoreboards", 180000);
  clearInterval(timer);
  assert.equal(inputActors.size, 100, "Every roster rider must receive a scheduled leg and send input.");
  assert.equal(visitedLegs.size, 100, "Every one of the ten legs on ten teams must be observed.");
  assert.ok(stats.maxFrameBytes < 4096, "Frames must omit static roster data.");
  for (const client of clients) {
    assert.equal(client.game.phase, "gameResults");
    assert.equal(client.game.teams.length, 10);
    for (const team of client.game.teams) {
      assert.equal(team.progress, client.game.courseLength);
      assert.equal(team.splits.length, 10);
      assert.equal(team.splits.reduce((sum, split) => sum + split, 0), team.finishedAt - client.game.startedAt);
    }
  }
  const placements = [...hostClient.game.teams].sort((a, b) => a.finishedAt - b.finishedAt || a.id - b.id).map(t => ({ team: t.id, timeMs: t.finishedAt - hostClient.game.startedAt }));
  assert.equal((await send(hostClient, { type: "host.startGame", payload: {} })).type, "command.ack");
  await until(() => clients.every(c => c.game?.phase === "selection" && c.game.gameInstanceId !== instance), "same-room rematch on all seats");
  console.log(JSON.stringify({ result: "PASS", elapsedMs: Date.now() - started, ...stats, inputActors: inputActors.size, visitedLegs: visitedLegs.size, rematchClients: clients.length, placements }, null, 2));
} catch (error) {
  console.error(JSON.stringify({ result: "FAIL", elapsedMs: Date.now() - started, ...stats, error: error instanceof Error ? error.message : String(error) }, null, 2));
  process.exitCode = 1;
} finally {
  clearInterval(timer);
  for (const client of clients) client.socket.close();
}
