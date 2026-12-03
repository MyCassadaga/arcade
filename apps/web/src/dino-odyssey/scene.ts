import * as T from "three";
import type {
  DinoPrivateView,
  DinoPublicView,
  DinoBody,
} from "@team-arcade/shared";
import {
  RACE_POINTS,
  SITES,
  dinoHazardPosition,
  dinoWeatherDangerous,
  dinoCeiling,
  predictDinoPlayer,
  type DinoMovementInput,
} from "@team-arcade/games/dino-odyssey";
import { buildWorldArt, vehicle } from "./world-art";
import {
  dinosaur,
  animateDino,
  voxel,
  material,
  configureVoxelLighting,
} from "./models";
export interface SceneState {
  public: DinoPublicView;
  private: DinoPrivateView;
  selfId: string;
  firstPerson: boolean;
  yaw: number;
  pitch: number;
  moving: boolean;
  intent: DinoMovementInput;
}
export function createDinoScene(host: HTMLElement, get: () => SceneState) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
  const gl = renderer.getContext(),
    debug = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = debug
    ? String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
    : "";
  const software = /swiftshader|llvmpipe|software|softpipe/i.test(gpu);
  configureVoxelLighting(software);
  let pixelRatio = Math.min(devicePixelRatio, software ? 0.85 : 1.5);
  renderer.setPixelRatio(pixelRatio);
  renderer.shadowMap.enabled = !software;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.setClearColor("#a4d9dc");
  renderer.domElement.setAttribute(
    "aria-label",
    "Dinosaur Island 3D adventure",
  );
  renderer.domElement.tabIndex = 0;
  host.appendChild(renderer.domElement);
  const scene = new T.Scene();
  scene.fog = new T.Fog("#a4d9dc", 35, 85);
  const camera = new T.PerspectiveCamera(55, 1, 0.1, 140);
  scene.add(new T.HemisphereLight("#d9fbff", "#516840", 2.8));
  const sun = new T.DirectionalLight("#fff0c3", 3);
  sun.position.set(-10, 24, 12);
  sun.castShadow = !software;
  sun.shadow.mapSize.set(512, 512);
  sun.shadow.camera.left = -32;
  sun.shadow.camera.right = 32;
  sun.shadow.camera.top = 32;
  sun.shadow.camera.bottom = -32;
  scene.add(sun);
  const world = new T.Group();
  scene.add(world);
  let lastPlanet: boolean | undefined;
  let lastEdits = "";
  let lastRemoved = "";

  const actors = new Map<
    string,
    { group: T.Group; form: DinoBody; last: T.Vector3 }
  >();
  const rings = new T.Group();
  scene.add(rings);
  const edits = new T.Group();
  scene.add(edits);
  const obstacles = new T.Group();
  scene.add(obstacles);
  const npcModels = new Map<string, T.Group>();
  const vehicleModels = new Map<string, { kind: string; group: T.Group }>();
  const npcs = new T.Group();
  scene.add(npcs);
  const hazard = new T.Group();
  voxel(hazard, "#938c78", 0, 0, 0, 1.5, 1.5, 1.5);
  voxel(hazard, "#e2b76e", 0, 0.6, 0, 0.3, 0.3, 0.3, true);
  scene.add(hazard);
  const weather = new T.Group();
  scene.add(weather);
  for (let i = 0; i < 45; i++)
    voxel(
      weather,
      "#cae9dc",
      Math.sin(i * 31) * 14,
      0,
      Math.cos(i * 19) * 14,
      0.05,
      0.7,
      0.05,
      true,
    );
  let raceKey = "";
  const resize = () => {
    const w = host.clientWidth,
      h = host.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  let visible = true,
    lastRender = 0,
    slowFrames = 0;
  const visibility = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
  });
  visibility.observe(host);
  let elapsed = 0;
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  let lastSequence = -1,
    receiptAt = performance.now();
  let frame = 0;
  function render(now = performance.now()) {
    frame = requestAnimationFrame(render);
    if (!visible || document.hidden || now - lastRender < 1000 / 30) return;
    const gap = lastRender ? now - lastRender : 33,
      dt = Math.min(gap / 1000, 0.05);
    lastRender = now;
    elapsed += dt;
    const t = elapsed;
    if (gap > 65) slowFrames++;
    else slowFrames = Math.max(0, slowFrames - 1);
    if (slowFrames > 10 && pixelRatio > 0.65) {
      pixelRatio = Math.max(0.65, pixelRatio * 0.8);
      renderer.setPixelRatio(pixelRatio);
      resize();
      slowFrames = 0;
    }

    const state = get(),
      p = state.private.player,
      v = state.public;
    if (p.sequence !== lastSequence) {
      lastSequence = p.sequence;
      receiptAt = performance.now();
    }
    const visualP = state.moving
      ? predictDinoPlayer(
          v,
          p,
          state.intent,
          (performance.now() - receiptAt) / 1000,
        )
      : p;
    if (lastPlanet !== p.planet) {
      lastPlanet = p.planet;
      buildWorldArt(world, p.planet);
      scene.fog = new T.Fog(p.planet ? "#827299" : "#a4d9dc", 35, 85);
      renderer.setClearColor(p.planet ? "#827299" : "#a4d9dc");
    }
    const editKey = JSON.stringify(v.blocks);
    if (editKey !== lastEdits) {
      lastEdits = editKey;
      edits.clear();
      for (const b of v.blocks)
        if (b[5] === p.planet)
          voxel(
            edits,
            {
              wood: "#be925d",
              stone: "#9aabac",
              glass: "#8fd4d5",
              lamp: "#ffe8a1",
              cage: "#727e70",
            }[b[3]],
            b[0],
            b[1] + 0.5,
            b[2],
            0.98,
            0.98,
            0.98,
            b[3] === "lamp",
          );
    }
    const removedKey = JSON.stringify(v.removed) + p.planet;
    if (removedKey !== lastRemoved) {
      lastRemoved = removedKey;
      obstacles.clear();
      if (!p.planet)
        for (const s of SITES.filter(
          (s) =>
            ["log", "tree", "boulder", "barrier"].includes(s.id) &&
            !v.removed.includes(s.id),
        ))
          voxel(
            obstacles,
            s.id === "tree"
              ? "#7c633e"
              : s.id === "log"
                ? "#876141"
                : s.id === "barrier"
                  ? "#587342"
                  : "#7c8580",
            s.x,
            s.y + 0.8,
            s.z,
            s.id === "log" ? 3 : 2,
            s.id === "tree" ? 4 : s.id === "boulder" ? 3 : 1.5,
            1.8,
          );
    }
    for (const a of v.players) {
      if (a.planet !== p.planet) continue;
      let entry = actors.get(a.id);
      if (!entry || entry.form !== a.form) {
        if (entry) scene.remove(entry.group);
        entry = {
          group: dinosaur(a.form),
          form: a.form,
          last: new T.Vector3(a.x, a.y, a.z),
        };
        actors.set(a.id, entry);
        scene.add(entry.group);
      }
      const self = a.id === state.selfId;
      const target = new T.Vector3(
        self ? visualP.x : a.x,
        self ? visualP.y : a.y,
        self ? visualP.z : a.z,
      );
      const moving =
        target.distanceTo(entry.last) > 0.005 || (self && state.moving);
      entry.group.position.lerp(target, Math.min(1, dt * 15));
      entry.last.copy(target);
      entry.group.rotation.y = self ? state.yaw : a.yaw;
      entry.group.visible = !(self && state.firstPerson);
      if (moving || !reducedMotion) animateDino(entry.group, t, moving);
    }
    for (const [id, a] of actors)
      if (!v.players.some((q) => q.id === id && q.planet === p.planet)) {
        a.group.visible = false;
      }
    for (const npc of npcModels.values()) npc.visible = false;
    for (const vehicle of vehicleModels.values()) vehicle.group.visible = false;
    world.traverse((o) => {
      if (
        o instanceof T.Group &&
        o.userData.dinosaur === true &&
        !reducedMotion &&
        v.time >= v.freezeUntil
      )
        animateDino(o, t, false);
    });
    for (const enemy of v.enemies.filter(
      (e) => e.planet === p.planet && e.hp > 0,
    )) {
      let d = npcModels.get(enemy.id);
      if (!d) {
        d = dinosaur(enemy.id === "titan" ? "trex" : "velociraptor", true);
        if (enemy.id === "titan") d.scale.multiplyScalar(3);
        npcModels.set(enemy.id, d);
        npcs.add(d);
      }
      d.visible = true;
      d.position.set(enemy.x, enemy.y, enemy.z);

      if (v.time >= v.freezeUntil) animateDino(d, t, true);
      npcs.add(d);
    }
    const drawVehicle = (
      id: string,
      kind: string,
      x: number,
      y: number,
      z: number,
      yaw: number,
    ) => {
      let entry = vehicleModels.get(id);
      if (!entry || entry.kind !== kind) {
        if (entry) npcs.remove(entry.group);
        entry = { kind, group: vehicle(npcs, kind, x, y, z) };
        vehicleModels.set(id, entry);
      }
      entry.group.visible = true;
      entry.group.position.set(x, y, z);
      entry.group.rotation.y = yaw;
    };
    for (const a of v.players)
      if (a.planet === p.planet && a.vehicle)
        drawVehicle(a.id, a.vehicle, a.x, a.y, a.z, a.yaw);
    if (p.parked && p.parked.planet === p.planet)
      drawVehicle(
        "parked",
        p.parked.kind,
        p.parked.x,
        p.parked.y,
        p.parked.z,
        0,
      );
    const nextKey = p.race
      ? `${p.race.kind}:${p.race.checkpoint}:${p.planet}`
      : "";
    if (nextKey !== raceKey) {
      raceKey = nextKey;
      rings.clear();
      if (p.race && !p.planet)
        RACE_POINTS[p.race.kind].forEach((point, i) => {
          const ring = new T.Mesh(
            new T.TorusGeometry(1.3, 0.12, 4, 16),
            material(i === p.race!.checkpoint ? "#ffe596" : "#75c9cd", true),
          );
          ring.position.set(point.x, point.y + 1, point.z);
          ring.rotation.y = Math.PI / 2;
          rings.add(ring);
        });
    }
    if (p.race && !p.planet) {
      const points = RACE_POINTS[p.race.kind],
        f = Math.min(0.999, p.race.rival) * (points.length - 1),
        i = Math.floor(f),
        a = points[i]!,
        b = points[Math.min(i + 1, points.length - 1)]!;
      let rival = npcModels.get(`race-${p.race.kind}`);
      if (!rival) {
        rival = dinosaur(
          p.race.kind === "air"
            ? "pteranodon"
            : p.race.kind === "sea"
              ? "mosasaurus"
              : "velociraptor",
        );
        npcModels.set(`race-${p.race.kind}`, rival);
        npcs.add(rival);
      }
      rival.visible = true;
      rival.position.set(
        T.MathUtils.lerp(a.x, b.x, f - i),
        T.MathUtils.lerp(a.y, b.y, f - i),
        T.MathUtils.lerp(a.z, b.z, f - i),
      );
      rival.rotation.y = Math.atan2(a.x - b.x, a.z - b.z);
      if (v.time >= v.freezeUntil) animateDino(rival, t, true);
      npcs.add(rival);
    }
    const focus = new T.Vector3(visualP.x, visualP.y + 1.4, visualP.z);
    const caveRoof = dinoCeiling(p.x, p.z, p.planet);
    world.traverse((o) => {
      if (o.name === "chest-lid")
        o.rotation.x = p.discoveries.includes("chest") ? -1.2 : 0;
    });
    const offset = new T.Vector3(
      Math.sin(state.yaw),
      0.42 + state.pitch,
      Math.cos(state.yaw),
    );
    if (state.firstPerson) {
      camera.position.copy(focus);
      camera.lookAt(
        focus
          .clone()
          .add(
            new T.Vector3(
              -Math.sin(state.yaw) * 8,
              state.pitch * 5,
              -Math.cos(state.yaw) * 8,
            ),
          ),
      );
    } else {
      camera.position.lerp(
        focus
          .clone()
          .add(offset.multiplyScalar(Number.isFinite(caveRoof) ? 2.5 : 8)),
        Math.min(1, dt * 12),
      );
      camera.position.y = Math.min(camera.position.y, caveRoof - 0.25);
      camera.lookAt(focus);
    }
    const effectTime =
      v.time < v.freezeUntil
        ? v.freezeUntil - v.settings.freezeDuration
        : v.time;
    const hazardPosition = dinoHazardPosition(effectTime, p.planet);
    hazard.position.set(hazardPosition.x, hazardPosition.y, hazardPosition.z);
    hazard.rotation.x = effectTime;
    hazard.rotation.z = effectTime * 0.7;
    weather.visible = dinoWeatherDangerous(effectTime, p.planet);
    weather.position.set(p.x, 0, p.z);
    weather.children.forEach((drop, i) => {
      drop.position.y = 2 + ((i * 0.37 - effectTime * 4) % 9) + 9;
    });
    renderer.render(scene, camera);
  }
  render();
  return {
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      visibility.disconnect();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      scene.traverse((o) => {
        if (o instanceof T.Mesh && o.geometry instanceof T.TorusGeometry)
          o.geometry.dispose();
      });
    },
  };
}
