import * as T from "three";
import type { DinoBlock } from "@team-arcade/shared";
import { voxel } from "./models";
/** Destination is a geometry dependency even when the persisted edit array is unchanged. */
export class DinoBuildLayer {
  readonly group = new T.Group();
  private key = "";
  update(blocks: readonly DinoBlock[], planet: boolean): void {
    const key = `${planet}:${JSON.stringify(blocks)}`;
    if (key === this.key) return;
    this.key = key;
    this.group.clear();
    for (const block of blocks)
      if (block[5] === planet)
        voxel(
          this.group,
          {
            wood: "#be925d",
            stone: "#9aabac",
            glass: "#8fd4d5",
            lamp: "#ffe8a1",
            cage: "#727e70",
          }[block[3]],
          block[0],
          block[1] + 0.5,
          block[2],
          0.98,
          0.98,
          0.98,
          block[3] === "lamp",
        );
  }
}
