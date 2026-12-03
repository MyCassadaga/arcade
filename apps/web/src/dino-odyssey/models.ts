import * as T from "three";
import type { DinoBody } from "@team-arcade/shared";
let surface: T.CanvasTexture | undefined;
function voxelTexture() {
  if (surface) return surface;
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 16;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#ffffff";
  c.fillRect(0, 0, 16, 16);
  for (let i = 0; i < 35; i++) {
    c.fillStyle = i % 3 ? "#eeeadd" : "#e2dfd4";
    c.fillRect((i * 7) % 16, (i * 13) % 16, 1, 1);
  }
  surface = new T.CanvasTexture(canvas);
  surface.magFilter = T.NearestFilter;
  surface.colorSpace = T.SRGBColorSpace;
  return surface;
}
let simpleLighting = false;
export function configureVoxelLighting(software: boolean): void {
  simpleLighting = software;
}
const mats = new Map<string, T.MeshStandardMaterial | T.MeshLambertMaterial>();
export function material(color: string, glow = false) {
  const key = color + glow + simpleLighting;
  if (!mats.has(key))
    mats.set(
      key,
      simpleLighting
        ? new T.MeshLambertMaterial({
            color,
            ...(!glow ? { map: voxelTexture() } : {}),
            ...(glow ? { emissive: color, emissiveIntensity: 1.1 } : {}),
          })
        : new T.MeshStandardMaterial({
            color,
            ...(!glow ? { map: voxelTexture() } : {}),
            roughness: 0.82,
            flatShading: true,
            ...(glow ? { emissive: color, emissiveIntensity: 1.1 } : {}),
          }),
    );
  return mats.get(key)!;
}
const box = new T.BoxGeometry(1, 1, 1);
export function voxel(
  parent: T.Object3D,
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  glow = false,
) {
  const mesh = new T.Mesh(box, material(color, glow));
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
interface DinoBatch {
  instances: T.InstancedMesh;
  sources: T.Mesh<T.BoxGeometry, T.Material>[];
}
const rigs = new WeakMap<T.Object3D, DinoBatch[]>();
const inverseRoot = new T.Matrix4(),
  partMatrix = new T.Matrix4();
function synchronizeDinosaur(root: T.Object3D): void {
  const batches = rigs.get(root);
  if (!batches) return;
  root.updateWorldMatrix(true, true);
  inverseRoot.copy(root.matrixWorld).invert();
  for (const batch of batches) {
    batch.sources.forEach((mesh, index) => {
      partMatrix.multiplyMatrices(inverseRoot, mesh.matrixWorld);
      batch.instances.setMatrixAt(index, partMatrix);
    });
    batch.instances.instanceMatrix.needsUpdate = true;
  }
}
function instanceDinosaur(root: T.Group): T.Group {
  const groups = new Map<T.Material, T.Mesh<T.BoxGeometry, T.Material>[]>();
  root.traverse((object) => {
    if (
      object instanceof T.Mesh &&
      object.geometry instanceof T.BoxGeometry &&
      object.material instanceof T.Material
    ) {
      const surface = object.material as T.Material;
      const meshes = groups.get(surface) ?? [];
      meshes.push(object as T.Mesh<T.BoxGeometry, T.Material>);
      groups.set(surface, meshes);
      object.visible = false;
    }
  });
  const batches: DinoBatch[] = [];
  for (const [surface, sources] of groups) {
    const instances = new T.InstancedMesh(box, surface, sources.length);
    instances.castShadow = true;
    instances.receiveShadow = true;
    instances.frustumCulled = false;
    root.add(instances);
    batches.push({ instances, sources });
  }
  rigs.set(root, batches);
  synchronizeDinosaur(root);
  return root;
}
export function dinosaur(form: DinoBody, hostile = false): T.Group {
  const g = new T.Group();
  g.userData.dinosaur = true;
  const color = hostile
    ? "#ce775c"
    : {
        human: "#e3ba89",
        pteranodon: "#d9914e",
        velociraptor: "#48a49c",
        trex: "#9ba94d",
        triceratops: "#b48970",
        spinosaurus: "#5b9ca3",
        mosasaurus: "#5b7fae",
      }[form];
  const belly = "#ead6a4",
    dark = "#283a34";
  if (form === "human") {
    voxel(g, "#e6a653", 0, 0.95, 0, 0.48, 0.65, 0.3);
    voxel(g, color, 0, 1.5, 0, 0.42, 0.42, 0.38);
    voxel(g, "#284c45", 0, 1.72, 0, 0.53, 0.12, 0.48);
    voxel(g, "#b59457", 0, 1.71, 0, 0.63, 0.1, 0.57);
    voxel(g, "#d0b978", 0, 1.82, 0, 0.4, 0.18, 0.37);
    voxel(g, "#716d43", 0, 1.02, 0.25, 0.36, 0.48, 0.2);
    voxel(g, "#705944", 0, 0.7, 0, 0.5, 0.1, 0.34);
    for (const x of [-0.16, 0.16]) {
      voxel(g, "#655140", x, 0.08, -0.05, 0.22, 0.16, 0.35);
      const leg = voxel(g, "#334e61", x, 0.35, 0, 0.19, 0.65, 0.22);
      leg.name = "leg";
      const arm = voxel(g, color, x * 2, 0.95, 0, 0.16, 0.6, 0.18);
      arm.name = "arm";
    }
    return instanceDinosaur(g);
  }
  const aquatic = form === "mosasaurus",
    fly = form === "pteranodon",
    quad = form === "triceratops";
  const scale =
    form === "trex" ? 1.3 : form === "spinosaurus" ? 1.25 : quad ? 1.15 : 1;
  voxel(g, color, 0, 1.1, 0, quad ? 1.1 : 0.75, 0.7, aquatic ? 2 : 1.35);
  voxel(g, belly, 0, 0.88, -0.1, 0.58, 0.25, 1.05);
  // Articulated tapered tails preserve silhouettes rather than a single cube avatar.
  const tail = new T.Group();
  tail.position.set(0, 1, 0.6);
  tail.name = "tail";
  g.add(tail);
  for (let i = 0; i < 4; i++)
    voxel(
      tail,
      color,
      0,
      -i * 0.06,
      i * 0.37,
      0.55 - i * 0.1,
      0.36 - i * 0.06,
      0.5,
    );
  const head = new T.Group();
  head.position.set(0, quad ? 1.15 : fly ? 1.45 : 1.7, -0.75);
  g.add(head);
  voxel(
    head,
    color,
    0,
    0.1,
    -0.1,
    quad ? 0.8 : form === "trex" ? 0.9 : 0.5,
    form === "trex" ? 0.7 : 0.44,
    fly ? 0.55 : form === "trex" ? 1.12 : 0.7,
  );
  voxel(
    head,
    belly,
    0,
    -0.15,
    -0.22,
    form === "trex" ? 0.85 : 0.5,
    0.13,
    form === "trex" ? 1 : 0.65,
  );
  for (const x of form === "trex"
    ? [-0.46, 0.46]
    : quad
      ? [-0.41, 0.41]
      : [-0.27, 0.27]) {
    voxel(head, "#f9efbb", x, 0.22, -0.27, 0.06, 0.14, 0.17);
    voxel(head, dark, x * 1.02, 0.23, -0.32, 0.07, 0.08, 0.08);
  }
  if (quad) {
    voxel(head, color, 0, 0.3, 0.25, 1.15, 1, 0.19);
    for (const x of [-0.29, 0.29])
      voxel(head, "#fff1cb", x, 0.36, -0.62, 0.12, 0.13, 0.55);
    voxel(head, "#fff1cb", 0, 0.08, -0.77, 0.12, 0.22, 0.2);
  }
  if (form === "spinosaurus")
    for (let i = 0; i < 6; i++)
      voxel(
        g,
        "#d49e64",
        0,
        1.65 + Math.sin((i / 5) * Math.PI) * 0.4,
        -0.5 + i * 0.21,
        0.12,
        0.65,
        0.16,
      );
  if (fly) {
    voxel(head, "#f2bf63", 0, 0.06, -0.76, 0.2, 0.18, 0.8);
    voxel(head, color, 0, 0.34, 0.32, 0.2, 0.4, 0.55);
  }
  if (fly || aquatic) {
    for (const side of [-1, 1]) {
      const wing = new T.Group();
      wing.position.set(side * 0.3, 1.1, 0);
      wing.name = side < 0 ? "wingL" : "wingR";
      g.add(wing);
      voxel(
        wing,
        color,
        side * (fly ? 0.9 : 0.5),
        0,
        0,
        fly ? 1.9 : 1,
        0.12,
        fly ? 0.95 : 0.52,
      );
      voxel(
        wing,
        fly ? "#a96742" : color,
        side * (fly ? 1.35 : 0.65),
        -0.02,
        0.28,
        fly ? 1.1 : 0.6,
        0.09,
        0.6,
      );
    }
  } else
    for (const side of [-1, 1])
      for (const back of quad ? [-0.4, 0.45] : [0.35]) {
        const leg = new T.Group();
        leg.position.set(side * 0.45, 0.75, back);
        leg.name = "leg";
        g.add(leg);
        voxel(
          leg,
          color,
          0,
          -0.25,
          0,
          form === "trex" ? 0.42 : 0.25,
          0.6,
          form === "trex" ? 0.45 : 0.3,
        );
        voxel(leg, dark, 0, -0.55, -0.1, 0.32, 0.16, 0.5);
      }
  if (!quad && !aquatic && !fly)
    for (const side of [-1, 1]) {
      const arm = voxel(g, color, side * 0.45, 1.15, -0.65, 0.16, 0.4, 0.2);
      arm.name = "arm";
    }
  g.scale.setScalar(scale);
  return instanceDinosaur(g);
}
export function animateDino(g: T.Object3D, time: number, moving: boolean) {
  g.traverse((o) => {
    if (o.name === "leg")
      o.rotation.x = moving ? Math.sin(time * 10 + o.position.x * 8) * 0.55 : 0;
    if (o.name === "tail") o.rotation.y = Math.sin(time * 2) * 0.13;
    if (o.name === "wingL" || o.name === "wingR")
      o.rotation.z = Math.sin(time * 5) * 0.25 * (o.name === "wingL" ? 1 : -1);
  });
  synchronizeDinosaur(g);
}
