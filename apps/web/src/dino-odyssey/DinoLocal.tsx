import { DINO_SAVE_KEY, readDinoSave, loadDinoSave } from "./storage";
import { useState } from "react";
import type { DinoCommand, DinoWorld, DinoForm } from "@team-arcade/shared";
import { DINO_FORMS } from "@team-arcade/shared";
import {
  createDinoState,
  getDinoPublicView,
  handleDinoCommand,
  SITES,
  RACE_POINTS,
} from "@team-arcade/games/dino-odyssey";
import { DinoOdysseyScreen } from "./DinoOdysseyScreen";
const SELF = "local-explorer";
const player = {
  id: SELF,
  displayName: "Explorer",
  connected: true,
  isHost: true,
  score: 0,
};
function fresh() {
  return createDinoState(
    { players: [player], now: Date.now(), random: () => 0.5 },
    crypto.randomUUID(),
  );
}
const SAVE = DINO_SAVE_KEY;
export function DinoLocal() {
  const lab = new URLSearchParams(location.search).get("lab") === "1";
  const key = lab ? `${SAVE}:lab` : SAVE;
  const [loaded] = useState(() => {
    try {
      return loadDinoSave(localStorage, key);
    } catch {
      return {
        world: null,
        message: "Storage unavailable. Progress cannot be saved.",
      };
    }
  });
  const [saveMessage, setSaveMessage] = useState(loaded.message);
  const [error, setError] = useState("");
  const [world, setWorld] = useState(() => loaded.world ?? fresh());
  const persist = (next: DinoWorld) => {
    setWorld(next);
    try {
      const previous = localStorage.getItem(key);
      if (previous && readDinoSave(previous))
        localStorage.setItem(`${key}:backup`, previous);
      localStorage.setItem(key, JSON.stringify(next));
      setSaveMessage(
        lab ? "Designer Lab saved separately" : "Saved on this device",
      );
    } catch {
      setSaveMessage(
        "Save failed: browser storage is unavailable or full. Keep this page open.",
      );
    }
  };
  const send = (c: DinoCommand) => {
    try {
      const next = handleDinoCommand(world, c, SELF, Date.now()).state;
      persist(next);
      setError("");
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action unavailable.");
      return false;
    }
  };
  const cheat = (action: string, value?: string) => {
    if (!lab) return;
    let next = structuredClone(world);
    const p = next.players[SELF]!;
    if (action === "reset") next = fresh();
    if (action === "all") p.unlocks = [...DINO_FORMS];
    if (
      action === "unlock" &&
      DINO_FORMS.includes(value as DinoForm) &&
      !p.unlocks.includes(value as DinoForm)
    )
      p.unlocks.push(value as DinoForm);
    if (action === "morpher") p.inventory.morpher = 1;
    if (action === "sticks")
      for (const k of ["sticks", "wood", "stone", "sand", "food"] as const)
        p.inventory[k] = 99;
    if (action === "magic")
      for (const k of ["healing", "freeze", "jewel"] as const)
        p.inventory[k] = 9;
    if (action === "health") p.health = 100;
    if (["boat", "submarine", "spaceship"].includes(action)) {
      p.form = "human";
      p.vehicle = action as "boat" | "submarine" | "spaceship";
      p.x = 18;
      p.z = 9;
      p.y = action === "boat" ? 0 : -1;
    }
    if (action === "planet") {
      p.planet = true;
      p.vehicle = "spaceship";
      p.x = 3;
      p.y = 2;
      p.z = 8;
    }
    if (action === "teleport") {
      const site = SITES.find((s) => s.id === value);
      if (site) {
        p.planet = false;
        Object.assign(p, { x: site.x, y: site.y, z: site.z });
      }
    }
    if (action === "race" && value && value in RACE_POINTS) {
      const kind = value as keyof typeof RACE_POINTS;
      p.form =
        kind === "land"
          ? "velociraptor"
          : kind === "air"
            ? "pteranodon"
            : "mosasaurus";
      p.unlocks = [...DINO_FORMS];
      p.inventory.morpher = 1;
      p.vehicle = null;
      p.planet = false;
      Object.assign(p, RACE_POINTS[kind][0]);
      p.race = {
        kind,
        checkpoint: 0,
        elapsed: 0,
        rival: 0,
        best: null,
        result: null,
      };
    }
    if (action === "setting" && value) {
      const [k, v] = value.split(":");
      if (k && k in next.settings)
        next.settings[k as keyof typeof next.settings] = Math.max(
          k === "maxPlayers" || k === "craftCost" ? 1 : 0,
          Math.min(
            k === "maxPlayers" ? 4 : 120,
            k === "craftCost" || k === "maxPlayers"
              ? Math.round(Number(v) || 0)
              : Number(v) || 0,
          ),
        );
    }
    p.message = "Designer test state updated. Normal progress is untouched.";
    persist(next);
  };
  return (
    <>
      <DinoOdysseyScreen
        public={getDinoPublicView(world)}
        private={{ player: world.players[SELF]! }}
        selfId={SELF}
        players={[player]}
        send={send}
        connected
        pending={false}
        back={() => location.assign("/")}
        lab={lab ? cheat : undefined}
        saveMessage={saveMessage}
      />
      {error && (
        <div role="alert" className="do-screen-error">
          {error}
        </div>
      )}
    </>
  );
}
