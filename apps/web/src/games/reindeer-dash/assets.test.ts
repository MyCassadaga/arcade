import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

interface Asset {
  nodes: Array<{ name?: string; mesh?: number; skin?: number }>;
  meshes: Array<{ primitives: Array<{ attributes: Record<string, number> }> }>;
  skins: Array<{ joints: number[] }>;
  animations: Array<{ name?: string; channels: Array<{ target: { node: number; path: string } }> }>;
  accessors: Array<{ bufferView: number; byteOffset?: number; componentType: number; count: number; type: string }>;
  bufferViews: Array<{ byteOffset?: number; byteStride?: number }>;
}
function load(name: string) {
  const bytes = readFileSync(resolve(`apps/web/public/reindeer-dash/models/${name}.glb`));
  expect(bytes.readUInt32LE(0)).toBe(0x46546c67); expect(bytes.readUInt32LE(4)).toBe(2);
  let document: Asset | undefined, binary = Buffer.alloc(0);
  for (let offset = 12; offset < bytes.length;) {
    const length = bytes.readUInt32LE(offset), type = bytes.readUInt32LE(offset + 4);
    const chunk = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === 0x4e4f534a) document = JSON.parse(chunk.toString("utf8")) as Asset;
    if (type === 0x004e4942) binary = chunk;
    offset += 8 + length;
  }
  if (!document) throw Error("The GLB has no document chunk.");
  return { document, binary };
}
function component(binary: Buffer, type: number, offset: number): number {
  if (type === 5121) return binary.readUInt8(offset);
  if (type === 5123) return binary.readUInt16LE(offset);
  if (type === 5126) return binary.readFloatLE(offset);
  throw Error(`Unexpected rig accessor component ${type}.`);
}
function weightedJoints(asset: ReturnType<typeof load>, node: Asset["nodes"][number]): Set<number> {
  expect(node.skin).toBeDefined(); expect(node.mesh).toBeDefined();
  const skin = asset.document.skins[node.skin!]!, mesh = asset.document.meshes[node.mesh!]!;
  const weighted = new Set<number>();
  for (const primitive of mesh.primitives) {
    expect(primitive.attributes.JOINTS_0).toBeDefined(); expect(primitive.attributes.WEIGHTS_0).toBeDefined();
    const joints = asset.document.accessors[primitive.attributes.JOINTS_0!]!, weights = asset.document.accessors[primitive.attributes.WEIGHTS_0!]!;
    expect(joints.type).toBe("VEC4"); expect(weights.type).toBe("VEC4"); expect(joints.count).toBe(weights.count);
    const jointView = asset.document.bufferViews[joints.bufferView]!, weightView = asset.document.bufferViews[weights.bufferView]!;
    const jointSize = joints.componentType === 5121 ? 1 : 2, weightSize = weights.componentType === 5126 ? 4 : weights.componentType === 5123 ? 2 : 1;
    for (let vertex = 0; vertex < joints.count; vertex++) for (let index = 0; index < 4; index++) {
      const weight = component(asset.binary, weights.componentType, (weightView.byteOffset ?? 0) + (weights.byteOffset ?? 0) + vertex * (weightView.byteStride ?? weightSize * 4) + index * weightSize);
      if (weight <= 1e-5) continue;
      const joint = component(asset.binary, joints.componentType, (jointView.byteOffset ?? 0) + (joints.byteOffset ?? 0) + vertex * (jointView.byteStride ?? jointSize * 4) + index * jointSize);
      const target = skin.joints[joint]; expect(target).toBeDefined(); weighted.add(target!);
    }
  }
  return weighted;
}
function animatedJoints(document: Asset) {
  for (const name of ["Idle", "Run", "Jump", "Fall", "Recover", "Handoff", "Finish"]) expect(document.animations.some(clip => clip.name === name)).toBe(true);
  return new Set(document.animations.flatMap(clip => clip.channels.map(channel => channel.target.node)));
}
describe("mounted asset rig contract", () => {
  it.each(["peppermint-bark", "snowball", "smores", "rainbow"])("binds %s coat vertices to all four animated legs", name => {
    const asset = load(name), coat = asset.document.nodes.find(node => node.name === "Winter coat");
    expect(coat).toBeDefined();
    const weighted = weightedJoints(asset, coat!), animated = animatedJoints(asset.document);
    for (const limb of ["ForeL", "ForeR", "HindL", "HindR"]) expect([...weighted].some(index => asset.document.nodes[index]!.name?.startsWith(limb) && animated.has(index))).toBe(true);
    expect([...weighted].some(index => asset.document.nodes[index]!.name === "Head" && animated.has(index))).toBe(true);
  });
  it.each(["lily", "audrey", "john", "bob"])("binds %s body to its own animated human skeleton", name => {
    const asset = load(name), body = asset.document.nodes.find(node => node.name === "Human");
    expect(body).toBeDefined();
    const weighted = weightedJoints(asset, body!), animated = animatedJoints(asset.document);
    for (const limb of ["upperarm_l", "upperarm_r", "head"]) expect([...weighted].some(index => asset.document.nodes[index]!.name === limb && animated.has(index))).toBe(true);
    // The body proxy omits the thighs covered by the separately skinned pants.
    // Validate those actual visible leg meshes against the same skeleton too.
    const dressed = new Set(asset.document.nodes.filter(node => node.mesh !== undefined && node.skin === body!.skin).flatMap(node => [...weightedJoints(asset,node)]));
    for (const limb of ["thigh_l", "thigh_r", "foot_l", "foot_r"]) expect([...dressed].some(index => asset.document.nodes[index]!.name === limb && animated.has(index))).toBe(true);
  });
});
