import * as T from "three";
import { describe, it, expect, vi } from "vitest";
vi.mock("./models", async () => {
  const three = await import("three");
  return { material: () => new three.MeshLambertMaterial() };
});
import { exposedTerrain, instanceStaticVoxels } from "./terrain-art";
describe("Dino visible terrain and static draw batching", () => {
  it("keeps authored terrain while emitting far fewer triangles than enclosed voxel cubes", () => {
    for (const planet of [false, true]) {
      const mesh = exposedTerrain(planet);
      expect(mesh.geometry.getAttribute("position").count / 3).toBeLessThan(
        15000,
      );
      expect(mesh.geometry.getAttribute("color").count).toBe(
        mesh.geometry.getAttribute("position").count,
      );
      mesh.geometry.dispose();
    }
  });
  it("batches shared material props without absorbing articulated dinosaurs or chest lids", () => {
    const world = new T.Group(),
      geometry = new T.BoxGeometry(),
      surface = new T.MeshLambertMaterial();
    for (const x of [1, 3]) {
      const mesh = new T.Mesh(geometry, surface);
      mesh.position.x = x;
      world.add(mesh);
    }
    const dinosaur = new T.Group();
    dinosaur.userData.dinosaur = true;
    dinosaur.add(new T.Mesh(geometry, surface));
    world.add(dinosaur);
    const lid = new T.Group();
    lid.name = "chest-lid";
    lid.add(new T.Mesh(geometry, surface));
    world.add(lid);
    instanceStaticVoxels(world);
    const batch = world.children.find((o) => o instanceof T.InstancedMesh);
    expect(batch).toBeInstanceOf(T.InstancedMesh);
    if (!(batch instanceof T.InstancedMesh))
      throw Error("Missing static batch");
    expect(batch.count).toBe(2);
    const matrix = new T.Matrix4();
    batch.getMatrixAt(1, matrix);
    expect(matrix.elements[12]).toBe(3);
    expect(dinosaur.children).toHaveLength(1);
    expect(lid.children).toHaveLength(1);
  });
});
