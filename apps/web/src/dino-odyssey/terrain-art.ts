import * as T from "three";
import { terrainHeight } from "@team-arcade/games/dino-odyssey";
import { material } from "./models";
/** The authored heightfield emits only visible tops and cliffs, never enclosed voxel faces. */
export function exposedTerrain(planet: boolean): T.Mesh {
  const positions: number[] = [],
    colors: number[] = [],
    uvs: number[] = [];
  const quad = (points: number[][], color: T.Color) => {
    for (const index of [0, 1, 2, 0, 2, 3]) {
      positions.push(...points[index]!);
      colors.push(color.r, color.g, color.b);
      uvs.push(
        ...[
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ][index]!,
      );
    }
  };
  for (let x = -30; x <= 30; x++)
    for (let z = -30; z <= 30; z++) {
      const h = terrainHeight(x, z, planet),
        a = x - 0.5,
        b = x + 0.5,
        c = z - 0.5,
        d = z + 0.5;
      const tint = new T.Color(
        planet
          ? "#717a89"
          : h <= 0
            ? "#d9c394"
            : z < -12
              ? "#8f9982"
              : "#8cab66",
      );
      const noise = (Math.sin(x * 39.7 + z * 71.3) + 1) * 0.035;
      tint.offsetHSL(0, -noise, noise - 0.03);
      quad(
        [
          [a, h, c],
          [a, h, d],
          [b, h, d],
          [b, h, c],
        ],
        tint,
      );
      const side = new T.Color(
        planet ? "#5f6675" : z < -12 ? "#858b7a" : "#b6956b",
      );
      const low = (nx: number, nz: number) =>
        Math.abs(nx) > 30 || Math.abs(nz) > 30
          ? -8
          : terrainHeight(nx, nz, planet);
      let y = low(x - 1, z);
      if (y < h)
        quad(
          [
            [a, y, c],
            [a, y, d],
            [a, h, d],
            [a, h, c],
          ],
          side,
        );
      y = low(x + 1, z);
      if (y < h)
        quad(
          [
            [b, y, d],
            [b, y, c],
            [b, h, c],
            [b, h, d],
          ],
          side,
        );
      y = low(x, z - 1);
      if (y < h)
        quad(
          [
            [b, y, c],
            [a, y, c],
            [a, h, c],
            [b, h, c],
          ],
          side,
        );
      y = low(x, z + 1);
      if (y < h)
        quad(
          [
            [a, y, d],
            [b, y, d],
            [b, h, d],
            [a, h, d],
          ],
          side,
        );
    }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  const surface = material("#ffffff").clone();
  surface.vertexColors = true;
  const mesh = new T.Mesh(geometry, surface);
  mesh.receiveShadow = true;
  mesh.userData.ownedGeometry = true;
  return mesh;
}
/** Static props retain their geometry/materials while sharing one draw per material. */
export function instanceStaticVoxels(world: T.Group): void {
  world.updateMatrixWorld(true);
  const batches = new Map<
    T.Material,
    { geometry: T.BoxGeometry; meshes: T.Mesh<T.BoxGeometry, T.Material>[] }
  >();
  world.traverse((object) => {
    if (
      !(object instanceof T.Mesh) ||
      !(object.geometry instanceof T.BoxGeometry) ||
      !(object.material instanceof T.Material)
    )
      return;
    for (
      let parent: T.Object3D | null = object.parent;
      parent && parent !== world;
      parent = parent.parent
    )
      if (parent.userData.dinosaur === true || parent.name === "chest-lid")
        return;
    const surface = object.material as T.Material;
    const batch = batches.get(surface) ?? {
      geometry: object.geometry,
      meshes: [],
    };
    batch.meshes.push(object as T.Mesh<T.BoxGeometry, T.Material>);
    batches.set(surface, batch);
  });
  for (const [surface, batch] of batches) {
    const instances = new T.InstancedMesh(
      batch.geometry,
      surface,
      batch.meshes.length,
    );
    instances.castShadow = true;
    instances.receiveShadow = true;
    batch.meshes.forEach((mesh, index) => {
      instances.setMatrixAt(index, mesh.matrixWorld);
      mesh.removeFromParent();
    });
    instances.computeBoundingSphere();
    world.add(instances);
  }
}
