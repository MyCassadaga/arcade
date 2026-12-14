import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  displayNameSchema, roomCodeSchema, HOLIDAY_MAX_PLAYERS,
  type HolidayCommand, type PenguinIsland, type PenguinPrivateView,
  type PenguinPublicView, type PenguinRosterMember, type RoomSessionResponse
} from "@team-arcade/shared";
import { createHolidayRoom, joinHolidayRoom } from "./api";
import { useRoomSocket } from "./useRoomSocket";
import penguin from "../../../docs/spec/penguin-panic/visuals/penguin.png";
import floe from "../../../docs/spec/penguin-panic/visuals/floe.png";
import "./holiday.css";

type Role = PenguinPrivateView["role"];
type HostAction = Exclude<HolidayCommand["action"], "pick" | "remove" | "end">;
type Confirmation = { action: "remove"; member: PenguinRosterMember } | { action: "end" };

function storageKey(room: string, role: Role) {
  return `team-arcade:holiday:${role}:${room}`;
}

function readHolidaySession(code: string, role: Role): RoomSessionResponse | null {
  try {
    const saved = localStorage.getItem(storageKey(code, role));
    const session = saved ? JSON.parse(saved) as RoomSessionResponse : null;
    if (session?.roomCode === code && typeof session.sessionToken === "string" && typeof session.playerId === "string") {
      return session;
    }
  } catch { /* The current tab remains usable if browser storage is unavailable. */ }
  return null;
}

function initialSession(): { session: RoomSessionResponse | null; role: Role; code: string } {
  const search = new URLSearchParams(window.location.search);
  const role = search.has("stage") ? "stage" : "player";
  const parsed = roomCodeSchema.safeParse(search.get(role === "stage" ? "stage" : "room"));
  if (!parsed.success) return { role, code: "", session: null };
  return { role, code: parsed.data, session: readHolidaySession(parsed.data, role) };
}

export default function Holiday() {
  const [initial] = useState(initialSession);
  const [session, setSession] = useState(initial.session);
  const [role, setRole] = useState(initial.role);
  const [code, setCode] = useState(initial.code);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [entryError, setEntryError] = useState(initial.role === "stage" && !initial.session
    ? "This browser no longer has the stage session. Create a fresh room to host again."
    : "");
  const [storageWarning, setStorageWarning] = useState(false);
  const room = roomCodeSchema.safeParse(code);
  const savedPlayer = room.success ? readHolidaySession(room.data, "player") : null;

  function openSeat(next: RoomSessionResponse, nextRole: Role) {
    window.history.replaceState(null, "", `/holiday?${nextRole === "stage" ? "stage" : "room"}=${next.roomCode}`);
    setEntryError("");
    setCode(next.roomCode);
    setRole(nextRole);
    setSession(next);
  }

  async function enter(nextRole: Role, event?: FormEvent) {
    event?.preventDefault();
    if (busy) return;
    if (nextRole === "player" && savedPlayer) {
      openSeat(savedPlayer, "player");
      return;
    }
    const displayName = displayNameSchema.safeParse(name);
    if (nextRole === "player" && (!room.success || !displayName.success)) {
      setEntryError(room.error?.issues[0]?.message ?? displayName.error?.issues[0]?.message ?? "Enter a room code and name.");
      return;
    }
    setBusy(true);
    setEntryError("");
    try {
      const joined = nextRole === "stage" ? await createHolidayRoom() : await joinHolidayRoom(room.data!, displayName.data!);
      try {
        localStorage.setItem(storageKey(joined.roomCode, nextRole), JSON.stringify(joined));
      } catch { setStorageWarning(true); }
      openSeat(joined, nextRole);
    } catch (error) {
      setEntryError(error instanceof Error ? error.message : "The room could not be opened.");
    } finally {
      setBusy(false);
    }
  }

  if (session) {
    return <HolidayRoom key={session.playerId} session={session} storageWarning={storageWarning} forget={() => {
      try { localStorage.removeItem(storageKey(session.roomCode, role)); } catch { /* Storage is optional. */ }
      setSession(null);
      if (role === "stage") setEntryError("The saved stage session ended. Create a fresh room to host again.");
    }} />;
  }

  return <main className="holiday holiday-entry">
    <header className="holiday-header"><Brand /></header>
    <div className="holiday-entry-content">
      <div className="holiday-entry-art"><img src={floe} alt="" /><img src={penguin} alt="" /></div>
      <h2>Pick an iceberg. The busiest one sinks.</h2>
      <button type="button" disabled={busy} onClick={() => void enter("stage")}>Host Penguin Panic</button>
      <form onSubmit={(event) => void enter("player", event)}>
        <h2>Join a game</h2>
        <label>Room code<input required value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} maxLength={6} autoCapitalize="characters" autoComplete="off" /></label>
        {!savedPlayer && <label>Your name<input required value={name} onChange={(event) => setName(event.target.value)} maxLength={24} autoComplete="nickname" /></label>}
        <button disabled={busy}>{savedPlayer ? "Resume saved seat" : "Join game"}</button>
      </form>
      {entryError && <p className="holiday-error" role="alert">{entryError}</p>}
    </div>
  </main>;
}

function Brand() {
  return <div className="holiday-brand"><img src={penguin} alt="" /><h1>Penguin Panic</h1></div>;
}

function HolidayRoom({ session, forget, storageWarning }: { session: RoomSessionResponse; forget: () => void; storageWarning: boolean }) {
  const socket = useRoomSocket(session.roomCode, session.sessionToken, true, true);
  const room = socket.holidayState?.public;
  const seat = socket.holidayState?.private;
  const stage = seat?.role === "stage";
  const choosing = room?.phase === "pick";
  const clock = useClock(room);
  const canPick = choosing && seat?.status === "active" && !stage && socket.status === "connected" && clock > 0 && !socket.commandPending;
  const pick = useCallback((island: PenguinIsland) => {
    if (!canPick || !room || !seat || !room.islands.includes(island)) return;
    socket.send({
      type: "holiday.command", requestId: crypto.randomUUID(),
      payload: { action: "pick", instance: room.instance, segment: room.segment, island, sequence: seat.sequence + 1 }
    });
  }, [canPick, room, seat, socket.send]);

  useEffect(() => {
    if (!canPick) return;
    const keys = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || !/^[1-4]$/u.test(event.key)) return;
      event.preventDefault();
      pick(Number(event.key) as PenguinIsland);
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [canPick, pick]);

  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [copied, setCopied] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const invite = new URL(`/holiday?room=${session.roomCode}`, window.location.origin).href;
  const send = (action: HostAction | "end" | "remove", playerId?: string) => {
    if (!room || socket.status !== "connected") return;
    const identity = { instance: room.instance, segment: room.segment };
    const payload: HolidayCommand = action === "remove"
      ? { ...identity, action, playerId: playerId!, confirmed: true }
      : action === "end" ? { ...identity, action, confirmed: true } : { ...identity, action };
    socket.send({ type: "holiday.command", requestId: crypto.randomUUID(), payload });
  };

  if (!room || !seat || socket.fatalSession) {
    return <main className="holiday">
      <header className="holiday-header"><Brand /></header>
      <div className="holiday-entry-content">
        <p role="status">{socket.message ?? (socket.status === "connecting" ? "Connecting…" : "Reconnecting…")}</p>
        {socket.fatalSession ? <button onClick={forget}>Return to Penguin Panic</button> : <button onClick={socket.reconnect}>Retry</button>}
      </div>
    </main>;
  }

  const lobby = room.phase === "lobby" || room.phase === "practiceComplete";
  const winner = room.phase === "winner";
  const showRoster = lobby || stage;
  const layout = stage ? "stage" : "player";
  const names = new Map(socket.holidayRoster.map((member) => [member.id, member.name]));
  const self = names.get(session.playerId) ?? "You";
  const connected = socket.holidayRoster.filter((member) => member.connected).length;
  const title = phaseTitle(room, names, stage, seat.status);
  const phaseLabel = room.practice ? "Practice" : room.round > 0 ? `Round ${String(room.round).padStart(2, "0")}` : "Final";
  const clockLabel = `0:${String(clock).padStart(2, "0")}`;

  return <main className={`holiday holiday-${layout}`}>
    <header className="holiday-header">
      <Brand />
      {!lobby && <span className="holiday-phase">{phaseLabel}</span>}
      {stage && !lobby && <div className="holiday-stage-heading">{choosing ? <>{title} <strong className="holiday-clock">{clockLabel}</strong></> : title}</div>}
    </header>

    {(socket.status !== "connected" || socket.message || storageWarning) && <div className="holiday-connection" role="status">
      {socket.status !== "connected" && <>Reconnecting… <button onClick={socket.reconnect}>Retry</button></>}
      {socket.message && <span>{socket.message}</span>}
      {storageWarning && <span>This browser could not save this session. Keep this tab open.</span>}
    </div>}

    {lobby ? <div className="holiday-play">
      <section className="holiday-lobby-panel">
        <h2>{room.phase === "lobby" ? "Get ready to pick" : "Practice complete"}</h2>
        {stage ? <>
          <p>Room code <strong className="holiday-code">{session.roomCode}</strong></p>
          <button onClick={() => {
            if (!navigator.clipboard) { setShowInvite(true); return; }
            void navigator.clipboard.writeText(invite).then(() => setCopied(true), () => setShowInvite(true));
          }}>{copied ? "Link copied" : "Copy player link"}</button>
          {showInvite && <p><label>Player link<input readOnly value={invite} onFocus={(event) => event.target.select()} /></label></p>}
          <p>Share this tab on Zoom. Send the player link to guests. Join from your phone to play.</p>
          <p>Keep this browser’s stage session. If it is lost, create a fresh room.</p>
          {room.phase === "practiceComplete" && <p>Only connected players will start. Seats marked disconnected will sit out.</p>}
        </> : <p>{self}, wait here for the stage to {room.phase === "lobby" ? "start practice" : "start the game"}.</p>}
      </section>
      <Roster members={socket.holidayRoster} lobby connected={connected} fitStage={stage} onRemove={stage ? (member) => setConfirmation({ action: "remove", member }) : undefined} />
    </div> : <div className="holiday-play">
      <section className="holiday-play-panel" aria-label="Game">
        {!stage && <div className="holiday-prompt">
          <h2 aria-live="polite">{title}</h2>
          {choosing && <strong className="holiday-clock" aria-label={`${clock} seconds left`}>{clockLabel}</strong>}
          {room.phase === "duel" && <p>One fish. Two hungry penguins.</p>}
          {choosing && <p>{seat.status === "active" ? "The busiest one sinks!" : room.practice ? "Practice is underway. You’ll join at live start." : "Watch the reveal here."}</p>}
        </div>}
        {winner ? <div className="holiday-board holiday-winner">
          <img src={penguin} alt="" /><h2>{names.get(room.winner ?? "") ?? "A penguin"} wins!</h2>
        </div> : room.phase === "held" ? <div className="holiday-board holiday-winner"><img src={penguin} alt="" /><p>{holdText(room)}</p></div>
          : <Board room={room} selected={choosing ? seat.pick : null} stage={stage} canPick={canPick} onPick={pick} names={names} />}
        {!stage && <div className="holiday-personal" aria-live="polite">
          {choosing && seat.status === "active" && <><strong>{socket.commandPending ? "Saving…" : seat.pick ? `✓ Iceberg ${seat.pick} saved` : clock > 0 ? "Choose an iceberg" : "Picks are closing"}</strong>
            <p>Tap another iceberg to change your pick before time runs out.</p></>}
          {room.phase === "reveal" && seat.pick && <p>Your saved pick was #{seat.pick}.</p>}
          {seat.automatic && <p>We picked #{seat.automatic} for you.</p>}
          {seat.result === "safe" && <strong>{room.practice ? "You would be safe!" : "You’re safe!"}</strong>}
          {seat.result === "wouldSwim" && <strong>You would have gone swimming. Everyone is still in!</strong>}
          {seat.result === "swimming" && <strong>{winner ? "You went swimming." : "You went swimming. Watch the rest here."}</strong>}
          {seat.result === "missed" && <strong>You missed two picks. Watch the rest here.</strong>}
        </div>}
      </section>
      {showRoster && <Roster members={socket.holidayRoster} lobby={false} connected={connected} fitStage />}
    </div>}

    <footer className="holiday-footer">
      {stage ? <>
        {!lobby && <p aria-live="polite">{stageSummary(room, names)}</p>}
        <div className="holiday-controls">
          {room.phase === "lobby" && <button disabled={connected < 2 || socket.commandPending} onClick={() => send("practice")}>Start practice</button>}
          {room.phase === "practiceComplete" && <button disabled={connected < 2 || socket.commandPending} onClick={() => send("start")}>Start game</button>}
          {room.phase === "held" && <button disabled={socket.commandPending} onClick={() => send("resume")}>Resume</button>}
          {winner && <button disabled={socket.commandPending} onClick={() => send("replay")}>Play again</button>}
          {["pick", "reveal", "splash"].includes(room.phase) && <button disabled={room.pauseQueued || socket.commandPending} onClick={() => send("pause")}>{room.pauseQueued ? "Pause queued" : "Pause after round"}</button>}
          {room.phase !== "lobby" && !winner && <button disabled={socket.commandPending} onClick={() => setConfirmation({ action: "end" })}>End game</button>}
        </div>
      </> : <>
        <span>{self} · {lobby ? "Waiting" : seat.status === "active" ? "Still in" : seat.status === "waiting" ? "Waiting" : "Watching"}</span>
        <span>{lobby ? `${connected} connected` : `${room.remaining} left`}</span>
      </>}
    </footer>
    {!stage && !lobby && <details className="holiday-roster-details"><summary>Remaining players</summary><Roster members={socket.holidayRoster} lobby={false} connected={connected} /></details>}
    {confirmation && stage && <section className="holiday-confirmation" aria-label="Confirm action">
      <h2>{confirmation.action === "end" ? "End this game without a winner?" : `Remove ${confirmation.member.name}’s saved seat?`}</h2>
      <button onClick={() => {
        send(confirmation.action, confirmation.action === "remove" ? confirmation.member.id : undefined);
        setConfirmation(null);
      }}>{confirmation.action === "end" ? "Confirm end game" : "Confirm remove seat"}</button>
      <button onClick={() => setConfirmation(null)}>Cancel</button>
    </section>}
  </main>;
}

function useClock(room: PenguinPublicView | undefined) {
  const deadline = useMemo(() => room?.deadline == null ? null : Date.now() + room.deadline - room.serverTime, [room]);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (deadline === null) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(timer);
  }, [deadline]);
  return deadline === null ? 0 : Math.max(0, Math.min(15, Math.ceil((deadline - now) / 1000)));
}

function Board({ room, selected, stage, canPick, onPick, names }: {
  room: PenguinPublicView;
  selected: PenguinIsland | null;
  stage: boolean;
  canPick: boolean;
  onPick: (island: PenguinIsland) => void;
  names: Map<string, string>;
}) {
  const revealed = room.phase === "reveal" || room.phase === "splash";
  const duel = room.phase === "duel" || room.phase === "fish";
  return <div className={`holiday-board holiday-islands${room.islands.length === 2 ? " holiday-two" : ""}${revealed || duel ? " holiday-revealed" : ""}`} aria-label="Icebergs">
    {room.islands.map((island) => {
      const sunk = room.outcome?.sunk === island;
      if (room.phase === "splash" && sunk) return <div key={island} aria-hidden="true" />;
      const count = revealed ? room.outcome?.counts[island] ?? 0 : undefined;
      const finalist = duel ? room.finalists[island - 1] : undefined;
      const hasFinalist = finalist && room.swimmer !== finalist;
      const pickable = !stage && room.phase === "pick";
      const content = <>
        <img className="holiday-floe" src={floe} alt="" />
        <span className="holiday-island-number">{island}</span>
        {count !== undefined && <>
          <div className="holiday-crowd" aria-hidden="true">
            {Array.from({ length: Math.ceil(Math.min(count, 10) / 5) }, (_, row) =>
              <div key={row}>{Array.from({ length: Math.min(5, count - row * 5) }, (_, index) => <img key={index} src={penguin} alt="" />)}</div>)}
          </div>
          <span className={`holiday-island-count${count > 10 ? " holiday-large-count" : ""}`} aria-label={`${count} penguins`}>{count}{count > 10 && <small>+{count - 10} more</small>}</span>
        </>}
        {hasFinalist && <div className="holiday-finalist"><img src={penguin} alt="" /><strong>{names.get(finalist)}</strong></div>}
      </>;
      const className = `holiday-island${sunk ? " holiday-sinking" : ""}${selected === island ? " holiday-picked" : ""}`;
      return pickable ? <button key={island} type="button" className={className} aria-label={`Iceberg ${island}`} aria-pressed={selected === island} disabled={!canPick} onClick={() => onPick(island)}>{content}</button>
        : <div key={island} className={className}>{content}</div>;
    })}
  </div>;
}

function Roster({ members, lobby, connected, fitStage = false, onRemove }: {
  members: PenguinRosterMember[];
  lobby: boolean;
  connected: number;
  fitStage?: boolean;
  onRemove?: ((member: PenguinRosterMember) => void) | undefined;
}) {
  const visible = useMemo(() => members.filter((member) => lobby || member.active)
    .sort((a, b) => a.name.localeCompare(b.name)), [members, lobby]);
  const viewport = useRef<HTMLDivElement>(null);
  const measurement = useRef<HTMLUListElement>(null);
  const [fittedSize, setFittedSize] = useState(2);

  useLayoutEffect(() => {
    const area = viewport.current;
    const list = measurement.current;
    if (!fitStage || !area || !list || !list.firstElementChild) return;
    const fit = () => {
      const first = list.firstElementChild!;
      const line = Number.parseFloat(getComputedStyle(first).lineHeight);
      const gap = Number.parseFloat(getComputedStyle(list).rowGap);
      const tallest = Math.max(...Array.from(list.children, (item) => item.getBoundingClientRect().height));
      const rows = Math.max(1, Math.floor((area.clientHeight + gap) / (tallest + gap)));
      setFittedSize(Math.min(rows * 2, tallest > line * 1.5 ? 12 : 24));
    };
    const observer = new ResizeObserver(fit);
    observer.observe(area);
    observer.observe(list);
    fit();
    return () => observer.disconnect();
  }, [fitStage, visible]);

  const pageSize = fitStage ? fittedSize : visible.some((member) => member.name.length > 14 || (lobby && !member.connected)) ? 12 : 24;
  const pages = Math.max(1, Math.ceil(visible.length / pageSize));
  const [page, setPage] = useState(0);
  const shown = page % pages;
  useEffect(() => {
    if (pages <= 1) return;
    const timer = window.setInterval(() => setPage((index) => (index + 1) % pages), 5000);
    return () => window.clearInterval(timer);
  }, [pages]);

  const names = (entries: PenguinRosterMember[], measuring = false) => entries.map((member) => <li key={member.id}>
    {member.name}{lobby && !member.connected && <small>Disconnected {onRemove && <button disabled={measuring} onClick={() => onRemove(member)}>Remove</button>}</small>}
  </li>);
  return <aside className={`holiday-roster${fitStage ? " holiday-roster-stage" : ""}`} aria-label={lobby ? "Player roster" : "Survivors"}>
    <h2 className={lobby ? "holiday-roster-lobby-heading" : undefined}>{lobby ? "Connected" : "Still in"} <strong>{lobby ? `${connected} / ${HOLIDAY_MAX_PLAYERS}` : visible.length}</strong></h2>
    {visible.length === 0 && <p>{lobby ? "Waiting for players" : "Waiting for the next round"}</p>}
    <div className="holiday-roster-list" ref={viewport}>
      <ul>{names(visible.slice(shown * pageSize, (shown + 1) * pageSize))}</ul>
      {fitStage && <ul ref={measurement} className="holiday-roster-measure" aria-hidden="true" inert>{names(visible, true)}</ul>}
    </div>
    {pages > 1 ? <nav aria-label="Roster pages">
      <button onClick={() => setPage((shown + pages - 1) % pages)} aria-label="Previous roster page">‹</button>
      <span>{shown + 1} / {pages}</span>
      <button onClick={() => setPage((shown + 1) % pages)} aria-label="Next roster page">›</button>
    </nav> : fitStage && <div className="holiday-roster-nav-space" />}
  </aside>;
}

function phaseTitle(room: PenguinPublicView, names: Map<string, string>, stage: boolean, status: PenguinPrivateView["status"]): string {
  switch (room.phase) {
    case "pick": return stage || status === "active" ? "Pick an iceberg" : "Watch this round";
    case "reveal":
      if (room.outcome?.kind === "tie") return `Thin ice! #${room.outcome.sunk} sinks!`;
      if (room.outcome?.kind === "fragment") return "One tiny piece of ice survived!";
      if (room.outcome?.kind === "departure") return "Some penguins missed two picks";
      if (room.outcome?.kind === "practiceEmpty") return "Nobody picked an iceberg";
      return `Iceberg ${room.outcome?.sunk} is going under!`;
    case "splash": return room.outcome?.sunk ? `#${room.outcome.sunk} sank!` : room.practice ? "Practice results" : "The field is set";
    case "held": return "Game on hold";
    case "duel": return "The Last Fish";
    case "fish": return `${names.get(room.swimmer ?? "") ?? "A finalist"} chased the fish. ${names.get(room.winner ?? "") ?? "The other finalist"} wins!`;
    case "winner": return "Last penguin standing";
    default: return "";
  }
}

function holdText(room: PenguinPublicView): string {
  if (room.hold === "noPicks") return "No picks came in. Check your connection and get ready to try this round again.";
  if (room.hold === "allMissed") return "The round was voided. Get ready to try again.";
  if (room.hold === "stage") return "Waiting for the stage to resume.";
  return "The stage paused the game.";
}

function stageSummary(room: PenguinPublicView, names: Map<string, string>): string {
  if (room.phase === "duel") return "One fish. Two hungry penguins.";
  if (room.phase === "fish") return phaseTitle(room, names, true, "active");
  if (room.phase === "reveal" && room.outcome) {
    const { sunk, counts, remaining, departures } = room.outcome;
    if (sunk) return room.practice ? `${counts[sunk]} would swim · Everyone stays in` : `${counts[sunk]} penguins on #${sunk} · ${remaining} will survive`;
    if (departures) return `${departures} watching after two missed picks · ${remaining} still in`;
  }
  if (room.phase === "splash") return room.practice ? "Everyone stays in" : `${room.remaining} penguins still in`;
  return "";
}
