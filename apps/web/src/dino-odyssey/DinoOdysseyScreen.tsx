import * as T from "three";
import { dinosaur } from "./models";
import { useEffect, useRef, useState } from "react";
import type {
  DinoCommand,
  DinoPublicView,
  DinoPrivateView,
  DinoForm,
  PlayerView,
} from "@team-arcade/shared";
import { DINO_FORMS, DINO_ITEMS } from "@team-arcade/shared";
import {
  CREATURES,
  SITES,
  RECIPES,
  terrainHeight,
  dinoDistance,
} from "@team-arcade/games/dino-odyssey";
import { createDinoScene } from "./scene";
import "./dino-odyssey.css";
type Action = DinoCommand extends infer C
  ? C extends DinoCommand
    ? Omit<C, "gameInstanceId" | "sequence">
    : never
  : never;
export interface DinoProps {
  public: DinoPublicView;
  private: DinoPrivateView;
  selfId: string;
  players: readonly PlayerView[];
  send: (command: DinoCommand) => boolean;
  connected: boolean;
  pending: boolean;
  back: () => void;
  lab?: ((action: string, value?: string) => void) | undefined;
  saveMessage?: string | undefined;
}
export function DinoOdysseyScreen(props: DinoProps) {
  const p = props.private.player;
  const [panel, setPanel] = useState("journal");
  const [firstPerson, setFirstPerson] = useState(false);
  const [yaw, setYaw] = useState(0);
  const [pitch, setPitch] = useState(0.15);
  const [material, setMaterial] = useState<
    "wood" | "stone" | "glass" | "lamp" | "cage"
  >("wood");
  const [buildY, setBuildY] = useState(0);
  const [error, setError] = useState("");
  const [target, setTarget] = useState("");
  const host = useRef<HTMLDivElement>(null);
  const keys = useRef(new Set<string>());
  const touch = useRef({ x: 0, z: 0, rise: 0, run: false });
  const latest = useRef(props);
  latest.current = props;
  const camera = useRef({ yaw, pitch, firstPerson });
  camera.current = { yaw, pitch, firstPerson };
  const [renderError, setRenderError] = useState("");
  const moving = useRef(false);
  const intent = () => {
    const k = keys.current,
      c = camera.current;
    const sx =
        touch.current.x +
        (k.has("d") || k.has("arrowright") ? 1 : 0) -
        (k.has("a") || k.has("arrowleft") ? 1 : 0),
      sz =
        touch.current.z +
        (k.has("s") || k.has("arrowdown") ? 1 : 0) -
        (k.has("w") || k.has("arrowup") ? 1 : 0);
    return {
      x: Math.max(-1, Math.min(1, sx * Math.cos(c.yaw) + sz * Math.sin(c.yaw))),
      z: Math.max(-1, Math.min(1, sz * Math.cos(c.yaw) - sx * Math.sin(c.yaw))),
      rise: Math.max(
        -1,
        Math.min(
          1,
          touch.current.rise + (k.has(" ") ? 1 : 0) - (k.has("q") ? 1 : 0),
        ),
      ),
      yaw: c.yaw,
      run: k.has("shift") || touch.current.run,
      jump: k.has(" "),
    };
  };

  const act = (action: Action) => {
    setError("");
    const current = latest.current;
    return current.send({
      ...action,
      gameInstanceId: current.public.gameInstanceId,
      sequence: current.private.player.sequence + 1,
    });
  };
  const actionRef = useRef(act);
  actionRef.current = act;
  useEffect(() => {
    if (!host.current) return;
    try {
      const scene = createDinoScene(host.current, () => ({
        ...latest.current,
        ...camera.current,
        moving: moving.current,
        intent: intent(),
      }));
      return () => scene.dispose();
    } catch (caught) {
      setRenderError(
        caught instanceof Error
          ? caught.message
          : "3D graphics could not start.",
      );
    }
  }, []);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).matches("input,textarea,select,button"))
        return;
      const k = e.key.toLowerCase();
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k))
        e.preventDefault();
      keys.current.add(k);
      if (e.repeat) return;
      if (k === "e")
        actionRef.current({ type: "dino.act", action: "interact" });
      if (k === "f") actionRef.current({ type: "dino.act", action: "attack" });
      if (k === "v") setFirstPerson((v) => !v);
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    const clear = () => {
      keys.current.clear();
      touch.current = { x: 0, z: 0, rise: 0, run: false };
      moving.current = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", clear);
    const timer = window.setInterval(() => {
      const props = latest.current;
      if (!props.connected || props.pending || document.hidden) return;
      const k = keys.current,
        c = camera.current;
      let x =
        touch.current.x +
        (k.has("d") || k.has("arrowright") ? 1 : 0) -
        (k.has("a") || k.has("arrowleft") ? 1 : 0);
      let z =
        touch.current.z +
        (k.has("s") || k.has("arrowdown") ? 1 : 0) -
        (k.has("w") || k.has("arrowup") ? 1 : 0);
      const rise =
        touch.current.rise + (k.has(" ") ? 1 : 0) - (k.has("q") ? 1 : 0);
      const ox = x;
      x = x * Math.cos(c.yaw) + z * Math.sin(c.yaw);
      z = z * Math.cos(c.yaw) - ox * Math.sin(c.yaw);
      moving.current = !!(x || z || rise);
      const p = props.private.player;
      const safeCamp = !p.planet && Math.hypot(p.x, p.z - 4) < 6;
      const falling =
        p.form !== "pteranodon" &&
        p.vehicle !== "spaceship" &&
        !(p.x > 12 && !p.planet) &&
        (p.y > terrainHeight(p.x, p.z, p.planet) + 0.01 || p.vy !== 0);
      const simulationNeeded =
        falling ||
        p.health < 100 ||
        p.planet ||
        p.recharge > 0 ||
        p.buoyStarted !== null ||
        props.public.time < props.public.freezeUntil ||
        (p.race && !p.race.result) ||
        (!safeCamp &&
          props.public.enemies.some(
            (e) => e.hp > 0 && e.planet === p.planet && dinoDistance(e, p) < 8,
          ));
      if (moving.current || simulationNeeded)
        actionRef.current({
          type: "dino.input",
          x: Math.max(-1, Math.min(1, x)),
          z: Math.max(-1, Math.min(1, z)),
          rise: Math.max(-1, Math.min(1, rise)),
          yaw: c.yaw,
          run: k.has("shift") || touch.current.run,
          jump: k.has(" "),
          duration: 200,
        });
    }, 200);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", clear);
    };
  }, []);
  const nearSites = SITES.filter(
    (s) => !p.planet && dinoDistance(p, s) < 4.5,
  ).sort((a, b) => dinoDistance(p, a) - dinoDistance(p, b));
  const selected = nearSites.find((s) => s.id === target) ?? nearSites[0];
  const button = (label: string, x: number, z: number, rise = 0) => (
    <button
      aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        touch.current.x = x;
        touch.current.z = z;
        touch.current.rise = rise;
      }}
      onPointerUp={() => {
        touch.current.x = 0;
        touch.current.z = 0;
        touch.current.rise = 0;
      }}
      onPointerCancel={() => {
        touch.current.x = 0;
        touch.current.z = 0;
        touch.current.rise = 0;
      }}
    >
      {label}
    </button>
  );
  const build = (remove: boolean) => {
    const x = Math.round(p.x - Math.sin(yaw) * 3),
      z = Math.round(p.z - Math.cos(yaw) * 3);
    act({
      type: "dino.build",
      x,
      y: terrainHeight(x, z, p.planet) + buildY,
      z,
      material,
      remove,
    });
  };
  return (
    <main className="do-shell">
      <header className="do-header">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            props.back();
          }}
        >
          ← Arcade
        </a>
        <div>
          <p>AN EXPLORER'S TALE</p>
          <h1>Dino Odyssey</h1>
        </div>
        <span className="do-edition">
          {props.lab
            ? "DESIGNER LAB"
            : props.players.length > 1
              ? "ROOM EXPEDITION"
              : "ISLAND ADVENTURE"}
        </span>
      </header>
      <div className="do-game">
        <div
          className="do-viewport"
          ref={host}
          onPointerDown={(e) => {
            if (e.button === 0) e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (e.buttons === 1) {
              setYaw((v) =>
                Math.atan2(
                  Math.sin(v - e.movementX * 0.008),
                  Math.cos(v - e.movementX * 0.008),
                ),
              );
              setPitch((v) =>
                Math.max(-0.7, Math.min(1, v + e.movementY * 0.005)),
              );
            }
          }}
        >
          {renderError && (
            <p role="alert">
              3D graphics unavailable: {renderError}. Enable WebGL and reload.
            </p>
          )}
        </div>
        <div className="do-top-hud">
          <div>
            <span className="do-location">
              {p.planet ? "VIRIDIA · ALIEN EXPEDITION" : "DINOSAUR ISLAND"}
            </span>
            <strong>
              {p.form === "human" ? "Human explorer" : CREATURES[p.form].name}
              {p.vehicle && ` · ${p.vehicle}`}
            </strong>
            <span>
              ♥ {Math.ceil(p.health)}{" "}
              <progress aria-label="Health" value={p.health} max={100} />
            </span>
          </div>
          <button onClick={() => setFirstPerson((v) => !v)}>
            {firstPerson ? "Third person" : "First person"} · V
          </button>
        </div>
        <div className="do-reticle" aria-hidden="true">
          +
        </div>
        <div className="do-notice" role="status">
          {p.message}
          {props.saveMessage && <small>{props.saveMessage}</small>}
          {!props.connected && <strong>Disconnected · movement paused</strong>}
        </div>
        {p.planet && (
          <div className="do-biome" role="status">
            <b>
              {p.vehicle === "spaceship"
                ? "SEALED CABIN · SAFE AIR"
                : "POISON AIR · −1.5 HP / SEC"}
            </b>
            <small>
              Coral = Titan · Amber = moving rock
              <br />
              Mint = ship / safe cabin
            </small>
            <small>
              {props.public.time < props.public.freezeUntil
                ? "Weather and danger suspended"
                : Math.sin(props.public.time / 3) > 0.6
                  ? "STORM ACTIVE · seek your ship or freeze"
                  : "Storm approaching · crystals ready"}
            </small>
          </div>
        )}
        {p.buoyStarted !== null && !p.unlocks.includes("mosasaurus") && (
          <div className="do-trial">
            BUOY SPRINT ·{" "}
            {Math.max(0, 20 - (props.public.time - p.buoyStarted)).toFixed(1)}s
            · {p.quests.mosasaurus ?? 0}/3
            <br />
            Reach buoy 3 before time runs out.
          </div>
        )}
        {props.public.time < props.public.freezeUntil && (
          <div className="do-freeze">
            TIME FROZEN ·{" "}
            {(props.public.freezeUntil - props.public.time).toFixed(1)}s
          </div>
        )}
        {p.race && (
          <div className="do-race">
            {p.race.kind.toUpperCase()} RACE · {p.race.checkpoint}/5 rings ·{" "}
            {p.race.elapsed.toFixed(1)}s · Rival{" "}
            {(p.race.rival * 100).toFixed(0)}% {p.race.result}
            <br />
            {p.race.best && `Best ${p.race.best.toFixed(1)}s`}
          </div>
        )}
        <div className="do-map">
          <span>{p.planet ? "VIRIDIA SURVEY" : "ISLAND FIELD MAP"}</span>
          <svg
            viewBox="-30 -30 60 60"
            aria-label={p.planet ? "Viridia map" : "Island map"}
          >
            {p.planet ? (
              <>
                <rect
                  x="-24"
                  y="-24"
                  width="48"
                  height="48"
                  rx="7"
                  fill="#786882"
                />
                <path
                  d="M-24-9H-8V-24"
                  fill="none"
                  stroke="#c796c5"
                  strokeWidth="2"
                />
                <path d="M-8-1H8" stroke="#f4bf63" strokeWidth="2" />
                <circle
                  cx={p.parked?.planet ? p.parked.x : 3}
                  cy={p.parked?.planet ? p.parked.z : 8}
                  r="2"
                  fill="#9de9dc"
                />
                {props.public.enemies
                  .filter((e) => e.planet && e.hp > 0)
                  .map((e) => (
                    <circle key={e.id} cx={e.x} cy={e.z} r="2" fill="#f5a37d" />
                  ))}
              </>
            ) : (
              <>
                <path
                  d="M-22 14Q-30-10-6-24Q10-27 13-4L14 18Q-7 30-22 14"
                  fill="#678e53"
                />
                {SITES.map((s) => (
                  <circle
                    key={s.id}
                    cx={s.x}
                    cy={s.z}
                    r=".65"
                    fill={s.id === target ? "#fff" : "#e0c993"}
                  />
                ))}
              </>
            )}
            <path d={`M${p.x} ${p.z - 1.5}l-1.3 3h2.6z`} fill="#fff" />
          </svg>
          <small>
            {p.x.toFixed(0)}, {p.y.toFixed(0)}, {p.z.toFixed(0)}
          </small>
        </div>
        <div className="do-touch">
          <div>
            {button("↖", -1, -1)}
            {button("↑", 0, -1)}
            {button("↗", 1, -1)}
            {button("←", -1, 0)}
            <button
              onPointerLeave={() => {
                touch.current.run = false;
              }}
              onPointerCancel={() => {
                touch.current.run = false;
              }}
              onPointerDown={() => {
                touch.current.run = true;
              }}
              onPointerUp={() => {
                touch.current.run = false;
              }}
            >
              Run
            </button>
            {button("→", 1, 0)}
            {button("↙", -1, 1)}
            {button("↓", 0, 1)}
            {button("↘", 1, 1)}
          </div>
          <div className="do-vertical">
            {button("Rise / Jump", 0, 0, 1)}
            {button("Dive", 0, 0, -1)}
          </div>
        </div>
        <div className="do-context">
          <button
            disabled={props.pending || !props.connected}
            onClick={() =>
              act({
                type: "dino.act",
                action: "interact",
                ...(selected ? { target: selected.id } : {}),
              })
            }
          >
            {selected ? `Interact · ${selected.name}` : "Interact · E"}
          </button>
          <button onClick={() => act({ type: "dino.act", action: "attack" })}>
            Defend · F
          </button>
        </div>
      </div>
      <nav className="do-tabs" aria-label="Adventure tools">
        {[
          "journal",
          "craft",
          "morph",
          "build",
          "magic",
          "travel",
          ...(props.lab ? ["designer"] : []),
        ].map((t) => (
          <button
            className={panel === t ? "active" : ""}
            key={t}
            onClick={() => setPanel(t)}
          >
            {t}
          </button>
        ))}
      </nav>
      <section className="do-panel">
        <div className="do-panel-title">
          <h2>
            {panel === "journal"
              ? "Your field journal"
              : panel === "morph"
                ? "Morphing tool"
                : panel === "build"
                  ? "Build your island"
                  : panel === "designer"
                    ? "Designer laboratory"
                    : panel}
          </h2>
          <span>{p.unlocks.length}/6 CREATURES DISCOVERED</span>
        </div>
        {panel === "journal" && (
          <>
            <p className="do-help">
              WASD / arrows move · Shift run · Space jump / rise · Q dive · drag
              to look · E interact · F defend · V camera. Touch controls support
              the same adventure.
            </p>
            <div className="do-quest-grid">
              {DINO_FORMS.map((f) => (
                <article key={f}>
                  <b>
                    {p.unlocks.includes(f) ? "✓ " : "◇ "}
                    {CREATURES[f].name}
                  </b>
                  <p>{CREATURES[f].quest}</p>
                  <small>
                    {p.unlocks.includes(f)
                      ? p.challenge.includes(f)
                        ? "Transformation challenge complete"
                        : "Unlocked · try its power to earn a crystal"
                      : `Progress: ${p.quests[f] ?? 0}`}
                  </small>
                </article>
              ))}
            </div>
            <label>
              Track a destination{" "}
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              >
                <option value="">Nearest place</option>
                {SITES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.x}, {s.z})
                  </option>
                ))}
              </select>
            </label>
            <p>
              Save at the glowing camp waystone. Solo saves stay on this device;
              room adventures persist for the room's 12-hour lifetime. Friends
              join the room lobby before starting.
            </p>
          </>
        )}
        {panel === "craft" && (
          <>
            <p>
              Gather Lucky Sticks, wood and stone. A Crafting Jewel makes every
              catalog recipe free. Tools work in human form.
            </p>
            <div className="do-catalog">
              {DINO_ITEMS.map((item) => (
                <button
                  key={item}
                  onClick={() => act({ type: "dino.craft", item })}
                >
                  <b>{item}</b>
                  <small>
                    {Object.entries(RECIPES[item])
                      .map(
                        ([k, n]) =>
                          `${n * props.public.settings.craftCost} ${k}`,
                      )
                      .join(" + ")}
                  </small>
                  <span>In pack: {p.inventory[item] ?? 0}</span>
                </button>
              ))}
            </div>
            <p>
              Sword: defend · Pickaxe: quarry · Shovel: dig sand and buried
              crystals · Hoe: till and grow food · Axe: rescue hatchling and
              harvest wood.
            </p>
            <button onClick={() => act({ type: "dino.act", action: "plant" })}>
              Use hoe · grow fruit
            </button>
          </>
        )}
        {panel === "morph" && (
          <>
            <p>
              Craft your morphing tool, finish a creature's introductory quest,
              then activate its cage. You may return to human at any time.
            </p>
            <button onClick={() => act({ type: "dino.morph", form: "human" })}>
              Return to human
            </button>
            <div className="do-cages">
              {DINO_FORMS.map((f) => (
                <button
                  className={p.unlocks.includes(f) ? "unlocked" : "locked"}
                  key={f}
                  onClick={() => act({ type: "dino.morph", form: f })}
                >
                  <DinoPortrait form={f} />
                  <b>{CREATURES[f].name}</b>
                  <small>
                    {p.unlocks.includes(f)
                      ? CREATURES[f].power
                      : "LOCKED · complete quest"}
                  </small>
                </button>
              ))}
            </div>
          </>
        )}
        {panel === "build" && (
          <>
            <p>
              Place in front of your explorer. Every block is a real obstacle.
              Stack walls, a shelter, cage, habitat or race course. Remove your
              own blocks to reuse materials. 96 shared blocks maximum.
            </p>
            <label>
              Material{" "}
              <select
                value={material}
                onChange={(e) => setMaterial(e.target.value as typeof material)}
              >
                {["wood", "stone", "glass", "lamp", "cage"].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label>
              Layer above ground{" "}
              <input
                type="number"
                min={0}
                max={10}
                value={buildY}
                onChange={(e) => setBuildY(Number(e.target.value))}
              />
            </label>
            <button onClick={() => build(false)}>Place block</button>
            <button onClick={() => build(true)}>Remove block</button>
            <p>
              In pack: {p.inventory[material] ?? 0} {material} ·{" "}
              {props.public.blocks.length}/96 placed
            </p>
          </>
        )}
        {panel === "magic" && (
          <>
            <p>
              Explore the luminous cave, dig underground, search the mountain
              chest, defeat the jungle guardian and dive into the deepwater
              cave. Crystals and the Crafting Jewel are real inventory items.
            </p>
            <button onClick={() => act({ type: "dino.act", action: "heal" })}>
              Healing Crystal · {p.inventory.healing ?? 0} · +35 health
            </button>
            <button onClick={() => act({ type: "dino.act", action: "freeze" })}>
              Freeze time · {p.inventory.freeze ?? 0} ·{" "}
              {p.recharge > 0 ? `${p.recharge.toFixed(0)}s recharge` : "Ready"}
            </button>
            <p>
              Duration {props.public.settings.freezeDuration}s · Recharge{" "}
              {props.public.settings.freezeRecharge}s. Freeze also pauses alien
              weather, poison damage and dinosaur race opponents.
            </p>
          </>
        )}
        {panel === "travel" && (
          <>
            <p>
              Board the boat at Shell Beach, dive with the research submarine,
              or ride the friendly Triceratops. Bring the submarine toward Star
              Launch and interact there with a Crafting Jewel to convert it.
              Space travel requires all six unlocks.
            </p>
            <button
              onClick={() => act({ type: "dino.act", action: "exitVehicle" })}
            >
              Dismount / leave vehicle
            </button>
            <button onClick={() => act({ type: "dino.act", action: "travel" })}>
              Travel to Viridia
            </button>
            <button onClick={() => act({ type: "dino.act", action: "return" })}>
              Return to Dinosaur Island
            </button>
            <h3>Racing league</h3>
            <p>
              Begin near the first glowing ring: land (-2, 8), air (0, 3,
              altitude 5), sea (17, 7). Use the corresponding dinosaur form.
              Checkpoints must be visited in order.
            </p>
            {(["land", "air", "sea"] as const).map((kind) => (
              <button
                key={kind}
                onClick={() => act({ type: "dino.race", kind })}
              >
                Start {kind} race
              </button>
            ))}
          </>
        )}
        {panel === "designer" && props.lab && (
          <>
            <p>
              Isolated local test adventure. Changes here never enter normal
              saves or room commands.
            </p>
            {[
              "all",
              "morpher",
              "sticks",
              "magic",
              "health",
              "boat",
              "submarine",
              "spaceship",
              "planet",
              "reset",
            ].map((a) => (
              <button key={a} onClick={() => props.lab!(a)}>
                {a}
              </button>
            ))}
            <div>
              {DINO_FORMS.map((f) => (
                <button key={f} onClick={() => props.lab!("unlock", f)}>
                  Unlock {CREATURES[f].name}
                </button>
              ))}
            </div>
            <label>
              Teleport{" "}
              <select
                defaultValue=""
                onChange={(e) => props.lab!("teleport", e.target.value)}
              >
                <option value="">Choose destination</option>
                {SITES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            {(["land", "air", "sea"] as const).map((kind) => (
              <button key={kind} onClick={() => props.lab!("race", kind)}>
                Test {kind} race
              </button>
            ))}
            {[
              "freezeDuration",
              "freezeRecharge",
              "craftCost",
              "maxPlayers",
            ].map((s) => (
              <label key={s}>
                {s}
                <input
                  type="number"
                  min={s === "craftCost" ? 1 : 0}
                  max={s === "maxPlayers" ? 4 : 120}
                  value={
                    props.public.settings[
                      s as keyof typeof props.public.settings
                    ]
                  }
                  onChange={(e) =>
                    props.lab!("setting", `${s}:${e.target.value}`)
                  }
                />
              </label>
            ))}
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </section>
      <footer className="do-footer">
        A miniature world. A great big adventure.{" "}
        <a href="/?play=dino-odyssey&lab=1">Open isolated Designer Lab</a>
      </footer>
    </main>
  );
}
function DinoPortrait({ form }: { form: DinoForm }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!host.current) return;
    const element = host.current;
    let renderer: T.WebGLRenderer | undefined;
    try {
      renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setSize(150, 105);
      renderer.setPixelRatio(1);
      element.appendChild(renderer.domElement);
      const scene = new T.Scene();
      scene.add(new T.HemisphereLight("#ffffff", "#544d41", 3));
      const model = dinosaur(form);
      model.rotation.y = 0;
      scene.add(model);
      const camera = new T.PerspectiveCamera(40, 150 / 105, 0.1, 30);
      const bounds = new T.Box3().setFromObject(model),
        sphere = bounds.getBoundingSphere(new T.Sphere());
      const distance =
        (sphere.radius / Math.sin(T.MathUtils.degToRad(camera.fov / 2))) * 1.13;
      camera.position
        .copy(sphere.center)
        .add(new T.Vector3(1, 0.55, -1.3).normalize().multiplyScalar(distance));
      camera.lookAt(sphere.center);
      renderer.render(scene, camera);
    } catch {
      element.textContent = CREATURES[form].name;
    }
    return () => {
      renderer?.dispose();
      renderer?.forceContextLoss();
      renderer?.domElement.remove();
    };
  }, [form]);
  return (
    <div
      className="do-portrait"
      ref={host}
      aria-label={`${CREATURES[form].name} picture`}
    />
  );
}
