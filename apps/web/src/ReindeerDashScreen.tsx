import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import type {
  GameCommand,
  ReindeerPublicView,
  ReindeerSettings,
  TypedGameViewerState,
} from "@team-arcade/shared";
import {
  REINDEER_CHARACTERS,
  REINDEER_MOUNTS,
  planReindeerTeams,
} from "@team-arcade/shared";
const ReindeerPreview = lazy(() =>
  import("./games/reindeer-dash/ReindeerScene").then((module) => ({
    default: module.ReindeerPreview,
  })),
);
const ReindeerScene = lazy(() =>
  import("./games/reindeer-dash/ReindeerScene").then((module) => ({
    default: module.ReindeerScene,
  })),
);
import "./reindeer-dash.css";
export function ReindeerSettingsForm({
  value,
  onChange,
  capacity = false,
}: {
  value: ReindeerSettings;
  onChange: (v: ReindeerSettings) => void;
  capacity?: boolean;
}) {
  return (
    <fieldset className="rd-settings">
      <legend>Race settings</legend>
      {capacity && (
        <label>
          Room limit, including spectators
          <input
            type="number"
            min="1"
            max="100"
            value={value.maxPlayers}
            onChange={(e) =>
              onChange({
                ...value,
                maxPlayers: Math.max(1, Math.min(100, Number(e.target.value))),
              })
            }
          />
        </label>
      )}
      <label>
        Difficulty
        <select
          value={value.difficulty}
          onChange={(e) =>
            onChange({
              ...value,
              difficulty: e.target.value as ReindeerSettings["difficulty"],
            })
          }
        >
          <option value="easy">Easy · gentle trail</option>
          <option value="medium">Medium · lively trail</option>
          <option value="hard">Hard · mountain dash</option>
        </select>
      </label>
      <label>
        Teams
        <input
          type="number"
          min="1"
          max="10"
          value={value.teams}
          onChange={(e) =>
            onChange({
              ...value,
              teams: Math.max(1, Math.min(10, Number(e.target.value))),
            })
          }
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={value.allowBots}
          onChange={(e) =>
            onChange({
              ...value,
              allowBots: e.target.checked,
              fillBots: e.target.checked && value.fillBots,
            })
          }
        />{" "}
        Allow computer riders
      </label>
      <label>
        <input
          type="checkbox"
          checked={value.fillBots}
          disabled={!value.allowBots}
          onChange={(e) => onChange({ ...value, fillBots: e.target.checked })}
        />{" "}
        Fill teams with computer riders
      </label>
      {value.fillBots && (
        <label>
          Riders per team
          <input
            type="number"
            min="1"
            max="10"
            value={value.teamSize}
            onChange={(e) =>
              onChange({
                ...value,
                teamSize: Math.max(1, Math.min(10, Number(e.target.value))),
              })
            }
          />
        </label>
      )}
    </fieldset>
  );
}
export function ReindeerDashScreen({
  game,
  selfId,
  isHost,
  connected,
  sendGame,
  playAgain,
  backToArcade,
  leaveRoom,
}: {
  game: Extract<TypedGameViewerState, { gameId: "reindeer-dash" }>;
  selfId: string;
  isHost: boolean;
  connected: boolean;
  sendGame: (command: GameCommand) => boolean;
  playAgain: () => boolean;
  backToArcade: () => boolean;
  leaveRoom?: (() => void) | undefined;
}) {
  const view = game.public;
  const me = view.riders.find((r) => r.id === selfId);
  const [watch, setWatch] = useState<number | null>(null);
  const team = view.teams.find((t) => t.members.includes(selfId));
  const watched =
    view.teams.find((t) => t.id === watch) ?? team ?? view.teams[0];
  const active =
    view.phase === "racing" &&
    !!team &&
    team.members[team.leg] === selfId &&
    team.finishedAt === null &&
    connected;
  const latest = useRef({ view, active, sendGame });
  latest.current = { view, active, sendGame };
  const controls = useRef({
    left: false,
    right: false,
    jump: false,
  });
  const jumpEdge = useRef<{ expiresAt: number; leg: number; baseline: number } | null>(null);
  const queueJump = () => {
    const { view: v, active: canDrive } = latest.current;
    const rider = v.teams.find(t => t.members[t.leg] === selfId && t.finishedAt === null);
    if (!canDrive || !rider || rider.jumpUntil > v.serverTime || rider.fallUntil > v.serverTime) return;
    jumpEdge.current = { expiresAt: performance.now() + 280, leg: rider.leg, baseline: rider.jumpUntil };
  };
  const sequence = useRef(Date.now() % 2147480000);
  useEffect(() => {
    const clear = () => {
      jumpEdge.current = null;
      controls.current = {
        left: false,
        right: false,
        jump: false,
          };
    };
    const key = (event: KeyboardEvent, pressed: boolean) => {
      if (
        !latest.current.active ||
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLSelectElement
      )
        return;
      const k = event.key.toLowerCase();
      if (["arrowleft", "a", "arrowright", "d", " ", "arrowup"].includes(k))
        event.preventDefault();
      if (k === "arrowleft" || k === "a") controls.current.left = pressed;
      if (k === "arrowright" || k === "d") controls.current.right = pressed;
      if (k === " " || k === "arrowup") {
        controls.current.jump = pressed;
        if (pressed && !event.repeat) queueJump();
      }
    };
    const down = (e: KeyboardEvent) => key(e, true);
    const up = (e: KeyboardEvent) => key(e, false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    const timer = window.setInterval(() => {
      const { view: v, active: canDrive, sendGame: send } = latest.current;
      const t = v.teams.find(
        (t) => t.members[t.leg] === selfId && t.finishedAt === null,
      );
      if (!canDrive || !t) {
        clear();
        return;
      }
      const edge = jumpEdge.current;
      if (edge && (edge.leg !== t.leg || performance.now() >= edge.expiresAt || t.jumpUntil > edge.baseline || t.jumpUntil > v.serverTime || t.fallUntil > v.serverTime)) jumpEdge.current = null;
      send({
        type: "reindeer.input",
        gameInstanceId: v.gameInstanceId,
        race: v.race,
        leg: t.leg,
        seq: ++sequence.current,
        steer: Number(controls.current.right) - Number(controls.current.left),
        jump: controls.current.jump || jumpEdge.current !== null,
      });
    }, 100);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, [selfId]);
  const select = (changes: Partial<NonNullable<typeof me>>) => {
    if (me)
      sendGame({
        type: "reindeer.select",
        gameInstanceId: view.gameInstanceId,
        character: me.character,
        mount: me.mount,
        spectator: me.spectator,
        ready: me.ready,
        ...changes,
      });
  };
  const [settings, setSettings] = useState(view.settings);
  const confirmedSettings = useRef(view.settings);
  const previousHost = useRef(isHost);
  useEffect(() => {
    const previous = confirmedSettings.current, promoted = isHost && !previousHost.current;
    confirmedSettings.current = view.settings; previousHost.current = isHost;
    setSettings(draft => {
      if (!isHost || promoted) return { ...view.settings };
      const next = { ...draft };
      const merge = <K extends keyof ReindeerSettings>(key: K) => {
        if (view.settings[key] !== previous[key] || draft[key] === previous[key]) next[key] = view.settings[key];
      };
      (Object.keys(view.settings) as Array<keyof ReindeerSettings>).forEach(merge);
      return next;
    });
  }, [isHost, view.settings]);
  const pairKey = me ? `${me.id}:${me.character}:${me.mount}` : "";
  const [loadedPair, setLoadedPair] = useState<string | null>(null);
  const previewReady = loadedPair === pairKey;
  const handlePreviewReady = useCallback((ready: boolean) => { if (ready) setLoadedPair(pairKey); }, [pairKey]);
  const myIndex = team?.members.indexOf(selfId) ?? -1;
  const planned = planReindeerTeams(view.riders, view.settings);
  const myPlan = planned.teams.find((t) => t.members.includes(selfId));
  return (
    <section className="rd-game" aria-label="Reindeer Dash">
      <header className="rd-title">
        <div>
          <p>North Pole relay</p>
          <h1>Reindeer Dash</h1>
        </div>
        <div className="rd-room-actions">{isHost && <button onClick={backToArcade}>Return room to arcade</button>}{leaveRoom && <button onClick={leaveRoom}>Leave room</button>}</div>
      </header>
      {view.phase === "selection" ? (
        <div className="rd-selection">
          <div>
            <h2>Choose your Christmas rider</h2>
            <p>
              All riders and reindeer race with equal speed and jumping ability.
            </p>
            {me && (
              <>
                <label>
                  Rider
                  <select
                    value={me.character}
                    onChange={(e) =>
                      select({
                        character: e.target.value as typeof me.character,
                        ready: false,
                      })
                    }
                  >
                    {REINDEER_CHARACTERS.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <Suspense fallback={<p>Loading your mounted rider…</p>}>
                  <ReindeerPreview rider={me} onReady={handlePreviewReady} />
                </Suspense>
                <p className="rd-traits">
                  {
                    {
                      Lily: "Long blond hair · blue eyes",
                      Audrey: "Brown hair · brown eyes",
                      John: "Brown hair · brown eyes",
                      Bob: "Blond hair · blue eyes",
                    }[me.character]
                  }
                </p>
                <label>
                  Reindeer
                  <select
                    value={me.mount}
                    onChange={(e) =>
                      select({
                        mount: e.target.value as typeof me.mount,
                        ready: false,
                      })
                    }
                  >
                    {REINDEER_MOUNTS.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={me.spectator}
                    onChange={(e) =>
                      select({ spectator: e.target.checked, ready: false })
                    }
                  />{" "}
                  Watch this race
                </label>
                <button
                  className="rd-primary"
                  disabled={!connected || (!me.spectator && !previewReady)}
                  onClick={() => select({ ready: !me.ready })}
                >
                  {me.ready ? "Ready ✓ · change" : "I’m ready"}
                </button>
              </>
            )}
            <a
              href="/reindeer-dash/credits.txt"
              target="_blank"
              rel="noreferrer"
            >
              Art and asset credits
            </a>
            <h3>Waiting room</h3>
            {myPlan && (
              <p className="rd-assignment">
                <strong>
                  {myPlan.name} · Team {myPlan.id}
                </strong>
                <br />
                You ride leg {myPlan.members.indexOf(selfId) + 1} of{" "}
                {myPlan.members.length}, in{" "}
                {myPlan.members.indexOf(selfId) % 2 ? "red" : "green"}.
                Assignments update as players join or change selections.
              </p>
            )}
            <ul className="rd-roster">
              {view.riders
                .filter((r) => !r.bot)
                .map((r) => (
                  <li key={r.id}>
                    <strong>{r.name}</strong>
                    <span>
                      {r.spectator ? "Watching" : `${r.character} · ${r.mount}`}{" "}
                      · {r.ready ? "Ready" : "Choosing"}
                    </span>
                  </li>
                ))}
            </ul>
            <div className="rd-planned-teams">
              {planned.teams.map((t) => (
                <div key={t.id}>
                  <h4>
                    {t.name} · Team {t.id}
                  </h4>
                  <ol>
                    {t.members.map((id, i) => (
                      <li
                        key={id}
                        style={{ color: i % 2 ? "#b63244" : "#285b41" }}
                      >
                        {planned.riders.find((r) => r.id === id)?.name}
                        {id === selfId ? " (you)" : ""} ·{" "}
                        {i % 2 ? "Red" : "Green"}
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
            {isHost && (
              <button
                className="rd-primary"
                disabled={
                  !connected ||
                  view.riders.filter((r) => !r.spectator).some((r) => !r.ready)
                }
                onClick={() =>
                  sendGame({
                    type: "reindeer.begin",
                    gameInstanceId: view.gameInstanceId,
                  })
                }
              >
                Start the countdown
              </button>
            )}
            <p>
              Steer with ← → or A / D. Jump with Space. On a phone, hold a
              direction and tap Jump together. Dodge or jump the presents. A
              fall costs recovery time. Pass the single candy cane as your next
              teammate rides alongside.
            </p>
          </div>
          {isHost && (
            <div>
              <ReindeerSettingsForm value={settings} onChange={setSettings} />
              <button
                onClick={() =>
                  sendGame({
                    type: "reindeer.settings",
                    gameInstanceId: view.gameInstanceId,
                    settings,
                  })
                }
              >
                Apply settings
              </button>
              <p>
                Changing settings clears readiness. Room limit:{" "}
                {view.settings.maxPlayers} including watchers.
              </p>
            </div>
          )}
          <img
            className="rd-reference"
            src="/reindeer-dash/lily-peppermint-bark.png"
            alt="Lily riding Peppermint Bark along the North Pole mountain lake trail"
          />
        </div>
      ) : (
        <>
          <div className="rd-hud">
            <strong>
              {view.phase === "countdown"
                ? (view.startedAt ?? 0) - view.serverTime > 3000
                  ? "Get ready…"
                  : `Ready… ${Math.max(1, Math.ceil(((view.startedAt ?? 0) - view.serverTime) / 1000))}`
                : active
                  ? "Your turn — ride!"
                  : team?.finishedAt
                    ? "Your team finished!"
                    : myIndex > (team?.leg ?? -1)
                      ? `${myIndex === (team?.leg ?? 0) + 1 ? "You’re next!" : "Your turn is coming"} · watching your team`
                      : "Spectating the race"}
            </strong>
            {view.winner !== null && (
              <span className="rd-medal">
                ✶ Golden snowflake · Team {view.winner}
              </span>
            )}
            <label>
              Watch team
              <select
                value={watched?.id ?? 1}
                onChange={(e) => setWatch(Number(e.target.value))}
              >
                {view.teams.map((t) => (
                  <option value={t.id} key={t.id}>
                    {t.name} · Team {t.id}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <Suspense fallback={<p>Preparing the snowy course…</p>}>
            <ReindeerScene
              view={view}
              focusTeam={active ? team.id : (watched?.id ?? 1)}
            />
          </Suspense>
          <div className="rd-controls">
            {(
              [
                ["left", "← Left"],
                ["jump", "Jump ↑"],
                ["right", "Right →"],
              ] as const
            ).map(([action, text]) => (
              <button
                key={action}
                disabled={!active}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  controls.current[action] = true;
                  if (action === "jump") queueJump();
                }}
                onPointerUp={() => {
                  controls.current[action] = false;
                }}
                onPointerCancel={() => {
                  controls.current[action] = false;
                }}
                onLostPointerCapture={() => {
                  controls.current[action] = false;
                }}
              >
                {text}
              </button>
            ))}
          </div>
          {team?.finishedAt !== null &&
            team?.finishedAt !== undefined &&
            view.phase !== "gameResults" && (
              <div className="rd-team-medal">
                <img
                  src="/reindeer-dash/gold-medal.webp"
                  alt="Golden snowflake medal on a chain"
                />
                <h2>{team.name} finished!</h2>
                <p>Your team is home. Watch the other teams cross the line.</p>
              </div>
            )}
          <Standings view={view} />
          {view.phase === "gameResults" && (
            <div className="rd-results">
              <h2>Every team is home!</h2>
              {isHost ? (
                <button className="rd-primary" onClick={playAgain}>
                  Rematch in this room
                </button>
              ) : (
                <p>The host can start a rematch.</p>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
function Standings({ view }: { view: ReindeerPublicView }) {
  const sorted = [...view.teams].sort(
    (a, b) =>
      (a.finishedAt ?? Infinity) - (b.finishedAt ?? Infinity) ||
      b.progress - a.progress ||
      a.id - b.id,
  );
  return (
    <ol className="rd-standings">
      {sorted.map((t) => (
        <li key={t.id}>
          <strong>
            {t.name} · Team {t.id}
          </strong>
          <progress
            max={view.courseLength}
            value={t.progress}
            aria-label={`Team ${t.id} progress`}
          />
          <span>
            {Math.floor((100 * t.progress) / view.courseLength)}% ·{" "}
            {view.riders.find((r) => r.id === t.members[t.leg])?.name} · leg{" "}
            {t.leg + 1}/{t.members.length}
          </span>
          <div className="rd-team-order">
            {t.members.map((id, n) => (
              <span
                key={id}
                className={n === t.leg ? "current" : ""}
                style={{ color: n % 2 === 0 ? "#387c50" : "#bb3540" }}
              >
                {n + 1}. {view.riders.find((r) => r.id === id)?.name}
                {t.splits[n] !== undefined
                  ? ` ${(t.splits[n] / 1000).toFixed(2)}s`
                  : ""}
              </span>
            ))}
          </div>
          {t.finishedAt !== null && (
            <b>{((t.finishedAt - (view.startedAt ?? 0)) / 1000).toFixed(2)}s</b>
          )}
        </li>
      ))}
    </ol>
  );
}
