import * as T from "three";
import { describe, it, expect, vi } from "vitest";
import type { DinoBlock } from "@team-arcade/shared";
vi.mock("./models", async () => {
  const three = await import("three");
  return {
    voxel: (
      parent: T.Object3D,
      _color: string,
      x: number,
      y: number,
      z: number,
    ) => {
      const mesh = new three.Mesh(
        new three.BoxGeometry(),
        new three.MeshLambertMaterial(),
      );
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    },
  };
});
import { DinoBuildLayer } from "./build-layer";
describe("Dino destination build rendering", () => {
  it("restores actual destination geometry both ways with the identical persisted block array", () => {
    const blocks: DinoBlock[] = [
      [2, 1, 3, "wood", "local-explorer", false],
      [9, 1, 8, "stone", "local-explorer", true],
    ];
    const layer = new DinoBuildLayer();
    layer.update(blocks, false);
    expect(layer.group.children).toHaveLength(1);
    expect(layer.group.children[0]!.position.x).toBe(2);
    layer.update(blocks, true);
    expect(layer.group.children).toHaveLength(1);
    expect(layer.group.children[0]!.position.x).toBe(9);
    expect(layer.group.children[0]).toBeInstanceOf(T.Mesh);
    layer.update(blocks, false);
    expect(layer.group.children[0]!.position.x).toBe(2);
  });
});
