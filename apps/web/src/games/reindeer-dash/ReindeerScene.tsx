import { createPresentImpacts, presentImpactPose } from "./present-impact";
import { createRenderBudget } from "./render-budget";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import type { ReindeerPublicView, ReindeerRider } from "@team-arcade/shared";
import { candyCaneTransfer, fitRiderPreview, visibleRiderBounds, riderFramingPoints, fitRiderChase, courseBend, fallRecoveryPose, sampleOneShot, nearTreeIndices } from "./presentation";
import { reindeerObstacles, reindeerJumpHeight, REINDEER_STEP_MS, REINDEER_DIFFICULTIES } from "@team-arcade/games";
interface Actor {
  group: THREE.Group;
  mixers: THREE.AnimationMixer[];
  clips: THREE.AnimationClip[][];
  clip: string;
  baton: THREE.Object3D;
  medal: THREE.Object3D;
  trail: THREE.Object3D;
  riderId: string;
  riderRoot: THREE.Object3D;
  framingPoints?: readonly THREE.Vector3[];
  chaseFrame?: { courseBucket: number; laneBucket: number; aspect: number; position: THREE.Vector3; target: THREE.Vector3 };
}
const modelFiles: Record<string, string> = {
  "Peppermint Bark": "peppermint-bark",
  Snowball: "snowball",
  Smores: "smores",
  Rainbow: "rainbow",
  Lily: "lily",
  Audrey: "audrey",
  John: "john",
  Bob: "bob",
};
const assetPromises = new Map<string, Promise<GLTF>>();
function loadReindeerModel(key: string): Promise<GLTF> {
  let pending = assetPromises.get(key);
  if (!pending) {
    pending = new GLTFLoader().loadAsync(
      `/reindeer-dash/models/${modelFiles[key] ?? key}.glb`,
    );
    assetPromises.set(key, pending);
    void pending.catch(() => {
      assetPromises.delete(key);
    });
  }
  return pending;
}
function tintModel(
  object: THREE.Object3D,
  materialName: RegExp,
  color: string,
) {
  object.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = true;
    o.receiveShadow = true;
    const tint = (material: THREE.Material) => {
      const result = material.clone();
      if (
        result instanceof THREE.MeshStandardMaterial &&
        materialName.test(result.name)
      )
        result.color.set(color);
      return result;
    };
    o.material = Array.isArray(o.material)
      ? (o.material as THREE.Material[]).map(tint)
      : tint(o.material as THREE.Material);
  });
}
function noise(x: number, z: number) {
  return (
    Math.sin(x * 0.091 + z * 0.013) * Math.cos(z * 0.071) +
    0.5 * Math.sin(x * 0.21 + z * 0.045)
  );
}
function snowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(256, 256);
  let seed = 19;
  for (let i = 0; i < image.data.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const n = 225 + (seed % 30);
    image.data[i] = n;
    image.data[i + 1] = n;
    image.data[i + 2] = n;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(18, 180);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function baton(): THREE.Group {
  const group = new THREE.Group();
  const points = [];
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    points.push(
      t < 0.72
        ? new THREE.Vector3(0, t * 0.95, 0)
        : new THREE.Vector3(
            0.12 - 0.12 * Math.cos(((t - 0.72) / 0.28) * Math.PI),
            0.684 + 0.12 * Math.sin(((t - 0.72) / 0.28) * Math.PI),
            0,
          ),
    );
  }
  const curve = new THREE.CatmullRomCurve3(points);
  const geometry = new THREE.TubeGeometry(curve, 80, 0.026, 8, false);
  const colors = [];
  for (let i = 0; i < geometry.getAttribute("position").count; i++) {
    const c = new THREE.Color(
      Math.floor(i / 9 / 5) % 2 ? "#c82836" : "#fff8ee",
    );
    colors.push(c.r, c.g, c.b);
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  group.add(
    new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.27 }),
    ),
  );
  group.scale.setScalar(.65);
  group.rotation.set(-.12, 0, -.38);
  return group;
}
function makeActor(
  mount: GLTF,
  rider: GLTF,
  identity: ReindeerRider,
  color: string,
  captureChase = false,
): Actor {
  const group = new THREE.Group();
  const animal = clone(mount.scene);
  const elf = clone(rider.scene);
  tintModel(animal, /SaddleBlanket/i, color);
  tintModel(elf, /Outfit/i, color);
  group.add(animal);
  const seat = animal.getObjectByName("SaddleSeat");
  if (seat) seat.add(elf);
  else {
    elf.position.y = 1.45;
    group.add(elf);
  }
  const cane = baton();
  const grip = elf.getObjectByName("BatonGrip");
  if (grip) grip.add(cane);
  else {
    cane.position.set(0.43, 2.2, -0.5);
    group.add(cane);
  }
  const medal = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({
    color: "#f6ca60",
    metalness: 0.85,
    roughness: 0.24,
  });
  const chain = new THREE.Mesh(
    new THREE.TorusGeometry(0.19, 0.009, 5, 36),
    gold,
  );
  chain.scale.y = 1.5;
  medal.add(chain);
  for (let i = 0; i < 6; i++) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.18, 0.025), gold);
    arm.position.set(
      Math.sin((i * Math.PI) / 3) * 0.07,
      -0.28 + Math.cos((i * Math.PI) / 3) * 0.07,
      0,
    );
    arm.rotation.z = (-i * Math.PI) / 3;
    medal.add(arm);
  }
  medal.position.set(0, 0.55, -0.29);
  elf.add(medal);
  medal.visible = false;
  const trail = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const ribbon = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.018, 3),
      new THREE.MeshBasicMaterial({
        color: [
          "#ed3b45",
          "#ef932f",
          "#ffda4b",
          "#4dbc66",
          "#4789e6",
          "#7357b5",
          "#b063bb",
        ][i]!,
        transparent: true,
        opacity: 0.55,
      }),
    );
    ribbon.position.set((i - 3) * 0.1, 0.4, 2);
    trail.add(ribbon);
  }
  group.add(trail);
  trail.visible = false;
  const mixers = [
    new THREE.AnimationMixer(animal),
    new THREE.AnimationMixer(elf),
  ];
  const framingPoints = captureChase ? (() => { cane.visible=false;const points=riderFramingPoints(group);cane.visible=true;return points; })() : undefined;
  return {
    ...(framingPoints ? { framingPoints } : {}),
    group,
    mixers,
    clips: [mount.animations, rider.animations],
    clip: "",
    baton: cane,
    medal,
    trail,
    riderId: identity.id,
    riderRoot: elf,
  };
}
function play(actor: Actor, name: string) {
  if (actor.clip === name) return;
  actor.clip = name;
  actor.mixers.forEach((m, i) => {
    m.stopAllAction();
    const clip =
      actor.clips[i]!.find(
        (c) => c.name.toLowerCase() === name.toLowerCase(),
      ) ??
      actor.clips[i]!.find((c) => /run/i.test(c.name)) ??
      actor.clips[i]![0];
    if (clip) {
      const action = m.clipAction(clip).reset();
      if (name === "Fall" || name === "Recover") { action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true; }
      action.play();
    }
  });
}
export function ReindeerScene({
  view,
  focusTeam,
}: {
  view: ReindeerPublicView;
  focusTeam: number;
}) {
  const container = useRef<HTMLDivElement>(null);
  const latest = useRef({ view, focusTeam, received: performance.now() });
  latest.current = { view, focusTeam, received: performance.now() };
  const [assetStatus, setAssetStatus] = useState(
    "Preparing the snowy trail and mounted riders…",
  );
  useEffect(() => {
    const host = container.current;
    if (!host) return;
    let disposed = false;
    let frame = 0;
    const actors = new Map<string, Actor>();
    const models = new Map<string, GLTF>();
    const transferCanes = new Map<number, THREE.Group>();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#cfbac6");
    scene.fog = new THREE.FogExp2("#b6c8d5", 0.0016);
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    const renderBudget=createRenderBudget(Math.min(window.devicePixelRatio,1.6));
    renderer.setPixelRatio(renderBudget.quality().pixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    host.appendChild(renderer.domElement);
    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 1800);
    camera.position.set(2.9, 2.3, 4.7);
    const skyUniform = { value: null as THREE.Texture | null };
    const horizonUniform = { value: .6 };
    const coverUniform = { value: 1 };
    const skyMaterial = new THREE.ShaderMaterial({
      uniforms: { photo: skyUniform, horizon: horizonUniform, coverX: coverUniform },
      depthTest: false, depthWrite: false,
      vertexShader: `varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,1.0,1.0);}`,
      fragmentShader: `uniform sampler2D photo;uniform float horizon;uniform float coverX;varying vec2 vUv;
        void main(){float sourceY=.1+(vUv.y-horizon)/max(.1,1.0-horizon)*.9;bool water=sourceY<.1;
        if(water)sourceY=.2-sourceY;vec2 uv=vec2((1.0-coverX)*.64+vUv.x*coverX,clamp(sourceY,0.0,1.0));
        vec3 color=texture2D(photo,uv).rgb;if(water)color=mix(color,vec3(.27,.43,.59),.26);gl_FragColor=vec4(color,1.0);
        #include <colorspace_fragment>
        }`,
    });
    const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(2,2), skyMaterial);backdrop.frustumCulled=false;backdrop.renderOrder=-1000;backdrop.visible=false;scene.add(backdrop);
    const coverSky=()=>{const image=skyUniform.value?.image as {width:number;height:number}|undefined;if(image)coverUniform.value=Math.min(1,camera.aspect/(image.width/image.height));};
    const applySky=(texture:THREE.Texture)=>{if(disposed){texture.dispose();return;}texture.colorSpace=THREE.SRGBColorSpace;skyUniform.value=texture;backdrop.visible=true;const environment=texture.clone();environment.mapping=THREE.EquirectangularReflectionMapping;scene.environment=environment;coverSky();};
    const skyLoader = new THREE.TextureLoader();
    skyLoader.load(
      "/reindeer-dash/winter-valley.jpg",
      applySky,
      undefined,
      () => {
        if (!disposed)
          skyLoader.load("/reindeer-dash/alpine-horizon.jpg", applySky);
      },
    );
    scene.add(new THREE.HemisphereLight("#dce8ff", "#615f73", 1.7));
    const sun = new THREE.DirectionalLight("#ffdbb1", 2.9);
    sun.position.set(-35, 35, -65);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {
      left: -28,
      right: 28,
      top: 40,
      bottom: -40,
      near: 1,
      far: 220,
    });
    sun.shadow.bias = -0.0002;
    scene.add(sun);
    scene.add(sun.target);
    const snow = snowTexture();
    const snowy = new THREE.MeshStandardMaterial({
      color: "#eef3ff",
      map: snow,
      roughness: 0.91,
    });
    const textureLoader = new THREE.TextureLoader();
    const snowNormal = textureLoader.load("/reindeer-dash/snow-normal.jpg");
    snowNormal.wrapS = snowNormal.wrapT = THREE.RepeatWrapping;
    snowNormal.repeat.set(30, 160);
    snowy.normalMap = snowNormal;
    snowy.normalScale.set(0.3, 0.3);
    textureLoader.load("/reindeer-dash/snow-diffuse.jpg", (texture) => {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(30, 160);
      texture.colorSpace = THREE.SRGBColorSpace;
      snowy.map = texture;
      snowy.needsUpdate = true;
    });
    const groundGeometry = new THREE.PlaneGeometry(240, 1600, 256, 240);
    groundGeometry.rotateX(-Math.PI / 2);
    const positions = groundGeometry.getAttribute("position");
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i),
        distance = 600 - positions.getZ(i),
        center = courseBend(distance),
        edge = Math.abs(x - center);
      positions.setZ(i, -distance);
      const bank = THREE.MathUtils.smoothstep(edge, 3.9, 6.9);
      let y = -0.035 + bank * (0.2 + noise(x, distance) * 0.08);
      if (x > center && edge > 7)
        y = THREE.MathUtils.lerp(
          y,
          -1.25,
          THREE.MathUtils.smoothstep(edge, 7, 12),
        );
      if (x < center && edge > 7)
        y =
          0.17 +
          THREE.MathUtils.smoothstep(edge, 7, 13) *
            (0.22 + noise(x, distance) * 0.25);
      positions.setY(i, y);
    }
    groundGeometry.computeVertexNormals();
    const ground = new THREE.Mesh(groundGeometry, snowy);
    ground.receiveShadow = true;
    scene.add(ground);
    // A real reflected sky/mountain/forest surface lies below the snowy right bank.
    // The physical ice plane projects the photographed far shore across the
    // same horizon as the backdrop. No extra reflection render or WebGL context.
    const lakeMaterial=new THREE.ShaderMaterial({
      uniforms:{photo:skyUniform,horizon:horizonUniform,coverX:coverUniform},
      vertexShader:`varying vec4 vProjected;varying vec3 vWorld;void main(){vWorld=(modelMatrix*vec4(position,1.0)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);vProjected=gl_Position;}`,
      fragmentShader:`uniform sampler2D photo;uniform float horizon;uniform float coverX;varying vec4 vProjected;varying vec3 vWorld;
        void main(){vec2 screen=vProjected.xy/vProjected.w*.5+.5;float mirroredY=2.0*horizon-screen.y;
        float ripple=sin(vWorld.z*.31+vWorld.x*.71)*.0018+sin(vWorld.x*1.13-vWorld.z*.09)*.001;
        vec2 uv=vec2((1.0-coverX)*.64+screen.x*coverX+ripple,clamp(.1+(mirroredY-horizon)/max(.1,1.0-horizon)*.9,0.0,1.0));
        vec3 reflection=texture2D(photo,uv).rgb*.5+texture2D(photo,uv+vec2(.0025,0.0)).rgb*.25+texture2D(photo,uv-vec2(.0025,0.0)).rgb*.25;
        float crack=pow(abs(sin(vWorld.x*.71+sin(vWorld.z*.16)*.8)*sin(vWorld.z*.093)),36.0);
        vec3 color=mix(reflection,vec3(.24,.40,.57),.14)+crack*.09;
        gl_FragColor=vec4(color,1.0);
        #include <colorspace_fragment>
        }`,
    });
    const lake=new THREE.Mesh(new THREE.PlaneGeometry(300,1600),lakeMaterial);lake.rotation.x=-Math.PI/2;lake.position.set(157,-.18,-600);scene.add(lake);
    const ice = new THREE.Mesh(
      new THREE.PlaneGeometry(300, 1600),
      new THREE.MeshPhysicalMaterial({
        color: "#a7bed4",
        roughness: 0.38,
        metalness: 0.2,
        transparent: true,
        opacity: .18,
        clearcoat: 0.3,
        normalMap: snowNormal,
        normalScale: new THREE.Vector2(0.035, 0.035),
      }),
    );
    ice.rotation.x = -Math.PI / 2;
    ice.position.copy(lake.position).add(new THREE.Vector3(0, 0.005, 0));
    scene.add(ice);
    const anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    const groomed=textureLoader.load("/reindeer-dash/groomed-snow.jpg");groomed.wrapS=groomed.wrapT=THREE.RepeatWrapping;groomed.repeat.set(1,160);groomed.colorSpace=THREE.SRGBColorSpace;groomed.anisotropy=anisotropy;
    const trackGeometry = new THREE.PlaneGeometry(9, 1600, 24, 800);
    trackGeometry.rotateX(-Math.PI / 2);
    const tp = trackGeometry.getAttribute("position");
    for (let i = 0; i < tp.count; i++) {
      const distance = 600 - tp.getZ(i);
      tp.setX(i, tp.getX(i) + courseBend(distance));
      tp.setZ(i, -distance);
    }
    trackGeometry.computeVertexNormals();
    const edgeCanvas = document.createElement("canvas");
    edgeCanvas.width = 256;
    edgeCanvas.height = 4;
    const edgeContext = edgeCanvas.getContext("2d")!;
    const fade = edgeContext.createLinearGradient(0, 0, 256, 0);
    fade.addColorStop(0, "black");
    fade.addColorStop(0.13, "white");
    fade.addColorStop(0.87, "white");
    fade.addColorStop(1, "black");
    edgeContext.fillStyle = fade;
    edgeContext.fillRect(0, 0, 256, 4);
    const edgeMap = new THREE.CanvasTexture(edgeCanvas);
    const roadNormal=textureLoader.load("/reindeer-dash/groomed-normal.jpg");roadNormal.wrapS=roadNormal.wrapT=THREE.RepeatWrapping;roadNormal.repeat.set(1,160);roadNormal.anisotropy=anisotropy;
    const track = new THREE.Mesh(
      trackGeometry,
      new THREE.MeshStandardMaterial({
        map: groomed,
        color: "#f3f5f6",
        normalMap: roadNormal,
        normalScale: new THREE.Vector2(.45,.45),
        alphaMap: edgeMap,
        transparent: true,
        depthWrite: false,
        roughness: 0.98,
      }),
    );
    track.position.y = 0.035;
    track.receiveShadow = true;
    scene.add(track);
    const trees = new THREE.Group();
    scene.add(trees);
    const nearTreeMeshes: THREE.InstancedMesh[] = [], farTreeMeshes: THREE.InstancedMesh[] = [];
    let treeBucket=-Infinity,treeAspect=0;
    const treeViewPosition=new THREE.Vector3(1e9,1e9,1e9),treeViewRotation=new THREE.Quaternion();
    let nearTreeSphere=new THREE.Sphere(new THREE.Vector3(0,4.5,0),9),farTreeSphere=nearTreeSphere.clone();
    const loadForest=(name:string,pool:THREE.InstancedMesh[],limit:number)=>{void loadReindeerModel(name).then(model=>{if(disposed)return;model.scene.updateMatrixWorld(true);const sphere=new THREE.Box3().setFromObject(model.scene).getBoundingSphere(new THREE.Sphere());if(pool===nearTreeMeshes)nearTreeSphere=sphere;else farTreeSphere=sphere;model.scene.traverse(object=>{if(!(object instanceof THREE.Mesh))return;const mesh=new THREE.InstancedMesh(object.geometry as THREE.BufferGeometry,object.material as THREE.Material|THREE.Material[],limit);mesh.count=0;mesh.userData.sourceTransform=object.matrixWorld.clone();mesh.castShadow=pool===nearTreeMeshes;mesh.receiveShadow=true;mesh.frustumCulled=false;trees.add(mesh);pool.push(mesh);});treeBucket=-Infinity;}).catch(()=>{/* Await the supplied matching forest LOD; no substitute locations. */});};
    loadForest("snow-spruce",nearTreeMeshes,12);loadForest("snow-spruce-distant",farTreeMeshes,72);
    const outcrops=new THREE.Group();scene.add(outcrops);const rockMeshes: THREE.InstancedMesh[]=[];let rockBucket=-Infinity;
    void loadReindeerModel("snowy-outcrop").then(model=>{if(disposed)return;model.scene.updateMatrixWorld(true);model.scene.traverse(o=>{if(!(o instanceof THREE.Mesh))return;const mesh=new THREE.InstancedMesh(o.geometry as THREE.BufferGeometry,o.material as THREE.Material|THREE.Material[],24);mesh.userData.sourceTransform=o.matrixWorld.clone();mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;outcrops.add(mesh);rockMeshes.push(mesh);});}).catch(()=>{/* Await supplied natural rocks; never place substitutes on the playable trail. */});
    const presents = new Map<number, { group: THREE.Group; model: THREE.Group; shadow: THREE.Mesh }>();
    const presentImpacts=createPresentImpacts();
    const contactCanvas=document.createElement("canvas");contactCanvas.width=contactCanvas.height=64;const contactContext=contactCanvas.getContext("2d")!;const contactGradient=contactContext.createRadialGradient(32,32,3,32,32,32);contactGradient.addColorStop(0,"rgba(0,0,0,.32)");contactGradient.addColorStop(.5,"rgba(0,0,0,.16)");contactGradient.addColorStop(1,"rgba(0,0,0,0)");contactContext.fillStyle=contactGradient;contactContext.fillRect(0,0,64,64);
    const contactTexture=new THREE.CanvasTexture(contactCanvas),contactGeometry=new THREE.PlaneGeometry(2,1.6),contactMaterial=new THREE.MeshBasicMaterial({map:contactTexture,transparent:true,opacity:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});

    const finish = new THREE.Group();
    const poleMat = new THREE.MeshStandardMaterial({ color: "#b23240" });
    for (const x of [-4.5, 4.5]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 6, 12),
        poleMat,
      );
      pole.position.set(x, 3, 0);
      finish.add(pole);
    }
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(9.3, 1, 0.12),
      new THREE.MeshStandardMaterial({ color: "#f1e3ba" }),
    );
    banner.position.y = 5.6;
    finish.add(banner);
    scene.add(finish);
    const requested = new Set<string>();
    const retryAt = new Map<string, number>();
    const requestModel = (key: string) => {
      if (
        models.has(key) ||
        requested.has(key) ||
        (retryAt.get(key) ?? 0) > performance.now()
      )
        return;
      requested.add(key);
      void loadReindeerModel(key)
        .then((model) => {
          if (!disposed) models.set(key, model);
          requested.delete(key);
        })
        .catch(() => {
          requested.delete(key);
          retryAt.set(key, performance.now() + 5000);
        });
    };
    let currentStatus = "Preparing the snowy trail and mounted riders…";
    const resize = () => {
      camera.aspect = host.clientWidth / host.clientHeight;
      coverSky();
      camera.updateProjectionMatrix();
      renderer.setSize(host.clientWidth, host.clientHeight);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    const clock = new THREE.Clock();
    const animate = () => {
      if (disposed) return;
      frame = requestAnimationFrame(animate);
      const frameMs=clock.getDelta()*1000;const dt=Math.min(.05,frameMs/1000);
      const { view: v, focusTeam: focus, received } = latest.current;
      const focused = v.teams.find((t) => t.id === focus) ?? v.teams[0];
      if (!focused) return;
      const focusRider = v.riders.find(
        (r) => r.id === focused.members[focused.leg],
      );
      requestModel("wrapped-present");
      const nextStatus =
        models.has("wrapped-present") &&
        focusRider &&
        models.has(focusRider.mount) &&
        models.has(focusRider.character)
          ? ""
          : "Preparing your mounted rider…";
      if (nextStatus !== currentStatus) {
        currentStatus = nextStatus;
        setAssetStatus(nextStatus);
      }
      const extra =
        v.phase === "racing" ? Math.min(150, performance.now() - received) : 0;
      const time = v.serverTime + extra;
      const speed = REINDEER_DIFFICULTIES[v.settings.difficulty].speed;
      const focusProgress =
        focused.progress +
        (focused.finishedAt === null && focused.fallUntil < time
          ? (extra * speed) / 1000
          : 0);
      // Five visible teams can each have one exchange partner: at most ten mounted actors.
      const visible = [
        focused,
        ...v.teams
          .filter(
            (t) =>
              t.id !== focus &&
              Math.abs(t.progress - focusProgress) > 8 &&
              Math.abs(t.progress - focusProgress) < 160,
          )
          .sort(
            (a, b) =>
              Math.abs(a.progress - focusProgress) -
              Math.abs(b.progress - focusProgress),
          ),
      ].slice(0, 5);
      for (const cane of transferCanes.values()) cane.visible = false;
      const needed = new Set<string>();
      for (const team of visible) {
        const id = team.members[team.leg]!;
        const rider = v.riders.find((r) => r.id === id);
        if (!rider) continue;
        // Begin loading the next two actual pairs while the current leg runs.
        for (const nextId of team.members.slice(team.leg + 1, team.leg + 3)) {
          const next = v.riders.find(r => r.id === nextId);
          if (next) { requestModel(next.mount); requestModel(next.character); }
        }
        const key = `${team.id}-active`;
        needed.add(key);
        requestModel(rider.mount);
        requestModel(rider.character);
        const model = models.get(rider.mount),
          elf = models.get(rider.character);
        let actor = actors.get(key);
        if (actor?.riderId !== id && actor && model && elf) {
          actors.delete(key);
          if (team.handoffAt !== null && time - team.handoffAt < 900 && team.previousRider === actor.riderId) {
            actors.set(`${team.id}-exchange`, actor);
          } else scene.remove(actor.group);
          actor = undefined;
        }
        if (!actor && model && elf && actors.size < 10) {
          actor = makeActor(
            model,
            elf,
            rider,
            team.leg % 2 ? "#af263b" : "#1e5739",
            true,
          );
          actors.set(key, actor);
          scene.add(actor.group);
        }
        if (!actor) continue;
        const progress =
          team.progress +
          (team.finishedAt === null && team.fallUntil < time
            ? (extra * speed) / 1000
            : 0);
        const exchange = team.handoffAt !== null && time - team.handoffAt < 900;
        const jump = reindeerJumpHeight(team.jumpUntil,time);
        actor.group.position.set(
          team.lane + courseBend(progress) - courseBend(focusProgress),
          jump,
          -(progress - focusProgress),
        );
        actor.group.rotation.z = 0;
        if (team.fallUntil >= time && team.fallUntil > 0) {
          const duration = (name: string) => Math.max(...actor.clips.map(clips => clips.find(clip => clip.name === name)?.duration ?? .001));
          const pose = fallRecoveryPose(time, team.fallUntil, REINDEER_DIFFICULTIES[v.settings.difficulty].recoveryMs, duration("Fall"), duration("Recover"));
          play(actor, pose.clip);
          actor.mixers.forEach((mixer,index) => {
            const clip = actor.clips[index]!.find(clip => clip.name === pose.clip);
            if (clip) sampleOneShot(mixer,clip,pose.progress);
          });
        } else {
          play(actor, team.finishedAt !== null ? "Finish" : jump > .1 ? "Jump" : exchange ? "Handoff" : v.phase === "countdown" ? "Idle" : "Run");
          actor.mixers.forEach(mixer => mixer.update(dt));
        }
        actor.medal.visible = team.finishedAt !== null;
        actor.trail.visible =
          rider.mount === "Rainbow" && team.jumpPresentUntil > time;
        actor.baton.visible = true;
        if (exchange && team.previousRider && actor.riderId === id) {
          const old = v.riders.find((r) => r.id === team.previousRider)!;
          requestModel(old.mount);
          requestModel(old.character);
          const k = `${team.id}-exchange`;
          needed.add(k);
          let previous = actors.get(k);
          const mount = models.get(old.mount),
            human = models.get(old.character);
          if (!previous && mount && human && actors.size < 10) {
            previous = makeActor(
              mount,
              human,
              old,
              (team.leg - 1) % 2 ? "#af263b" : "#1e5739",
            );
            actors.set(k, previous);
            scene.add(previous.group);
          }
          if (previous) {
            previous.group.position
              .copy(actor.group.position)
              .add(new THREE.Vector3(-1.4, 0, 0.4));
            play(previous, "Handoff");
            previous.mixers.forEach((m) => m.update(dt));
            previous.baton.visible = false;
            actor.baton.visible = false;
            previous.group.updateMatrixWorld(true);
            actor.group.updateMatrixWorld(true);
            let cane = transferCanes.get(team.id);
            if (!cane) { cane = baton(); transferCanes.set(team.id, cane); scene.add(cane); }
            const pose = candyCaneTransfer(previous.baton, actor.baton, (time - team.handoffAt!) / 900);
            cane.position.copy(pose.position); cane.quaternion.copy(pose.quaternion); cane.visible = true;
          }
        }
      }
      for (const [key, a] of actors)
        if (!needed.has(key)) {
          scene.remove(a.group);
          actors.delete(key);
        }
      const obstacles=reindeerObstacles(v.settings.difficulty);
      const hits=presentImpacts.observe(v.gameInstanceId,focused,obstacles,time,REINDEER_DIFFICULTIES[v.settings.difficulty].recoveryMs,speed*REINDEER_STEP_MS/1000);
      for(const obstacle of obstacles){
        const z=-(obstacle.distance-focusProgress);
        if(z>12||z< -180){const old=presents.get(obstacle.id);if(old){scene.remove(old.group);presents.delete(obstacle.id);}continue;}
        let gift=presents.get(obstacle.id);
        if(!gift){const asset=models.get("wrapped-present");if(!asset)continue;const group=new THREE.Group(),model=new THREE.Group(),wrapped=clone(asset.scene);tintModel(wrapped,/GiftWrap/i,["#a52e3f","#2d6447","#b59452"][obstacle.id%3]!);model.add(wrapped);const shadow=new THREE.Mesh(contactGeometry,contactMaterial);shadow.rotation.x=-Math.PI/2;shadow.position.y=.042;shadow.renderOrder=1;group.add(model,shadow);gift={group,model,shadow};presents.set(obstacle.id,gift);scene.add(group);}
        gift.group.position.set(obstacle.lane+courseBend(obstacle.distance)-courseBend(focusProgress),0,z);
        const pose=presentImpactPose(hits.get(obstacle.id),time,obstacle.width,obstacle.height);
        gift.model.position.set(pose.offsetX,pose.lift,0);gift.model.rotation.set(0,0,pose.roll);gift.shadow.position.x=pose.shadowX;
      }
      const bend = courseBend(focusProgress);
      trees.position.set(-bend, 0, focusProgress);
      ground.position.set(-bend, 0, focusProgress);
      track.position.set(-bend, 0.035, focusProgress);
      lake.position.set(157 - bend, -0.18, focusProgress - 600);
      ice.position.set(157 - bend, -0.175, focusProgress - 600);
      outcrops.position.set(-bend,0,focusProgress);const nextRockBucket=Math.floor(focusProgress/12);
      if(nextRockBucket!==rockBucket&&rockMeshes.length){rockBucket=nextRockBucket;const transform=new THREE.Object3D();for(let i=0;i<24;i++){const index=rockBucket+i-2,distance=index*12+Math.sin(index*7.1)*3,side=index%3?-1:1;transform.position.set(courseBend(distance)+side*(6.9+Math.abs(Math.sin(index*3.4))*2),.02,-distance);transform.scale.setScalar(.6+Math.abs(Math.sin(index*1.7))*.5);transform.rotation.y=index*1.13;transform.updateMatrix();for(const mesh of rockMeshes)mesh.setMatrixAt(i,new THREE.Matrix4().multiplyMatrices(transform.matrix,mesh.userData.sourceTransform as THREE.Matrix4));}for(const mesh of rockMeshes)mesh.instanceMatrix.needsUpdate=true;}
      finish.position.set(
        courseBend(v.courseLength) - bend,
        0,
        -(v.courseLength - focusProgress),
      );
      const hero = actors.get(`${focused.id}-active`);
      if (hero) {
        if (!hero.chaseFrame || hero.chaseFrame.aspect !== camera.aspect || (camera.aspect < 1.6 && (hero.chaseFrame.courseBucket !== Math.floor(focusProgress / 2) || hero.chaseFrame.laneBucket !== Math.round(focused.lane / .2)))) {
          const caneVisible=hero.baton.visible;hero.baton.visible=false;
          const frame=fitRiderChase(camera,hero.framingPoints ?? riderFramingPoints(hero.group),focusProgress,focused.lane);hero.baton.visible=caneVisible;
          hero.chaseFrame={...frame,aspect:camera.aspect,courseBucket:Math.floor(focusProgress/2),laneBucket:Math.round(focused.lane/.2)};
        }
        camera.position.copy(hero.group.position).add(hero.chaseFrame.position);
        camera.lookAt(hero.group.position.clone().add(hero.chaseFrame.target));camera.updateMatrixWorld(true);
      }
      const physicalHorizon=new THREE.Vector3(camera.position.x,-.18,-10000).project(camera);horizonUniform.value=THREE.MathUtils.clamp((physicalHorizon.y+1)/2,.25,.8);
      const bucket=Math.floor(focusProgress/7.5);
      if((bucket!==treeBucket||treeAspect!==camera.aspect||treeViewPosition.distanceToSquared(camera.position)>.25||Math.abs(treeViewRotation.dot(camera.quaternion))<.9995)&&(nearTreeMeshes.length||farTreeMeshes.length)){
        treeBucket=bucket;treeAspect=camera.aspect;treeViewPosition.copy(camera.position);treeViewRotation.copy(camera.quaternion);
        const transform=new THREE.Object3D(),matrices:THREE.Matrix4[]=[],positions:THREE.Vector3[]=[];
        for(let i=0;i<72;i++){const row=Math.floor(i/24),index=bucket+i%24-4,distance=index*7.5+Math.sin(index*13.1+row*3.1)*3.2;const side=row===0&&index%13===0?1:-1;const offset=side>0?9+Math.abs(Math.sin(index*4))*4:7.6+row*10+(Math.sin(index*2.4+row)*.5+.5)*6;transform.position.set(courseBend(distance)+side*offset,-.2,-distance);transform.scale.setScalar(.7+Math.abs(Math.sin(index*2.7+row*1.2))*(row===0?.8:.6));transform.rotation.y=index*1.72;transform.updateMatrix();positions.push(transform.position.clone());matrices.push(transform.matrix.clone());}
        const near=nearTreeIndices(positions,new THREE.Vector3(bend+focused.lane,0,-focusProgress));
        const visibleFrustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));sun.updateMatrixWorld(true);sun.target.updateMatrixWorld(true);sun.shadow.updateMatrices(sun);const shadowFrustum=sun.shadow.getFrustum();trees.updateMatrixWorld(true);
        const full:THREE.Matrix4[]=[],distant:THREE.Matrix4[]=[];
        for(let i=0;i<matrices.length;i++){const isNear=near.has(i),sphere=(isNear?nearTreeSphere:farTreeSphere).clone().applyMatrix4(matrices[i]!).applyMatrix4(trees.matrixWorld);sphere.radius+=7.5;if(visibleFrustum.intersectsSphere(sphere)||(isNear&&shadowFrustum.intersectsSphere(sphere)))(isNear?full:distant).push(matrices[i]!);}
        for(const [pool,visible] of [[nearTreeMeshes,full],[farTreeMeshes,distant]] as const)for(const mesh of pool){for(let i=0;i<visible.length;i++)mesh.setMatrixAt(i,new THREE.Matrix4().multiplyMatrices(visible[i]!,mesh.userData.sourceTransform as THREE.Matrix4));mesh.count=visible.length;mesh.instanceMatrix.needsUpdate=true;}
      }
      renderer.render(scene, camera);
      if(!document.hidden&&currentStatus===""){const quality=renderBudget.observe(frameMs);if(quality){renderer.setPixelRatio(quality.pixelRatio);renderer.setSize(host.clientWidth,host.clientHeight);if(sun.shadow.mapSize.x!==quality.shadowSize){sun.shadow.mapSize.set(quality.shadowSize,quality.shadowSize);sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.needsUpdate=true;}}}

    };
    animate();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.dispose();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          (o.geometry as THREE.BufferGeometry).dispose();
          const materials: THREE.Material[] = Array.isArray(o.material)
            ? (o.material as THREE.Material[])
            : [o.material as THREE.Material];
          materials.forEach((m) => m.dispose());
        }
      });
      snow.dispose();contactTexture.dispose();contactGeometry.dispose();contactMaterial.dispose();
      if (renderer.domElement.parentNode === host)
        host.removeChild(renderer.domElement);
    };
  }, []);
  return (
    <div
      className="rd-scene"
      aria-label="Behind-the-rider view of the snowy mountain lake course"
    >
      <div className="rd-canvas" ref={container} />
      {view.phase === "countdown" && !assetStatus && (
        <div className="rd-countdown" aria-live="polite">
          {(view.startedAt ?? 0) - view.serverTime > 3000
            ? "Get ready"
            : Math.max(
                1,
                Math.ceil(((view.startedAt ?? 0) - view.serverTime) / 1000),
              )}
        </div>
      )}
      {assetStatus ? (
        <div className="rd-assets" role="status">
          {assetStatus}
        </div>
      ) : null}
    </div>
  );
}

export function ReindeerPreview({
  rider,
  onReady,
}: {
  rider: ReindeerRider;
  onReady?: (ready: boolean) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const host = container.current;
    if (!host) return;
    let disposed = false,
      frame = 0;
    setLoading(true);
    setFailed(false);
    onReady?.(false);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    host.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    scene.add(new THREE.HemisphereLight("#edf3ff", "#6b5951", 2.8));
    const key = new THREE.DirectionalLight("#ffe2ba", 3.5);
    key.position.set(-3, 5, -4);
    scene.add(key);
    const faceCamera = new THREE.PerspectiveCamera(32,1,.05,20);faceCamera.layers.set(1);
    scene.traverse(object=>{if(object instanceof THREE.Light)object.layers.enable(1);});
    let mainWidth=1,portraitWidth=1;
    let actor: Actor | undefined;
    void Promise.all([
      loadReindeerModel(rider.mount),
      loadReindeerModel(rider.character),
    ])
      .then(([mount, elf]) => {
        if (disposed) return;
        actor = makeActor(mount, elf, rider, "#235d3e");
        actor.baton.visible = false;
        actor.riderRoot.traverse(object=>object.layers.enable(1));
        play(actor, "Idle");
        scene.add(actor.group);
        actor.mixers.forEach(m => m.update(0));
        fitRiderPreview(camera, visibleRiderBounds(actor.group));
        setLoading(false);
        onReady?.(true);
      })
      .catch(() => {
        if (!disposed) {
          setFailed(true);
          setLoading(false);
        }
      });
    const resize = () => {
      portraitWidth=Math.round(host.clientWidth*(host.clientWidth<520?.38:.32));mainWidth=host.clientWidth-portraitWidth-2;
      camera.aspect=mainWidth/host.clientHeight;faceCamera.aspect=portraitWidth/host.clientHeight;faceCamera.updateProjectionMatrix();
      if(actor)fitRiderPreview(camera,visibleRiderBounds(actor.group));else camera.updateProjectionMatrix();
      renderer.setSize(host.clientWidth,host.clientHeight);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    const clock = new THREE.Clock();
    const animate = () => {
      if (disposed) return;
      frame = requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      actor?.mixers.forEach(m=>m.update(dt));
      renderer.setScissorTest(true);renderer.setViewport(0,0,mainWidth,host.clientHeight);renderer.setScissor(0,0,mainWidth,host.clientHeight);renderer.render(scene,camera);
      if(actor){actor.group.updateMatrixWorld(true);const head=actor.riderRoot.getObjectByName("head")??actor.riderRoot;const center=head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,.08,0));faceCamera.position.copy(center).add(new THREE.Vector3(.17,.04,-1.45));faceCamera.lookAt(center);renderer.setViewport(mainWidth+2,0,portraitWidth,host.clientHeight);renderer.setScissor(mainWidth+2,0,portraitWidth,host.clientHeight);renderer.render(scene,faceCamera);}
      renderer.setScissorTest(false);
    };
    animate();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.dispose();
      if (renderer.domElement.parentNode === host)
        host.removeChild(renderer.domElement);
    };
  }, [rider.character, rider.mount, rider.id, onReady]);
  return (
    <div
      className="rd-preview"
      aria-label={`${rider.character} riding ${rider.mount}`}
    >
      <div className="rd-canvas" ref={container} />
      <span className="rd-preview-label">Mount + rider</span><span className="rd-portrait-label">Rider portrait</span>
      {loading && (
        <p role="status">
          Preparing {rider.character} and {rider.mount}…
        </p>
      )}
      {failed && (
        <p role="status">
          This rider preview is still loading. Choose another rider or try again
          shortly.
        </p>
      )}
    </div>
  );
}
