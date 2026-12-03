import * as T from "three";
import { SITES, terrainHeight } from "@team-arcade/games/dino-odyssey";
import { dinosaur, voxel, material } from "./models";
export function buildWorldArt(
  world: T.Group,
  planet: boolean,
  geo: T.BoxGeometry,
) {
  world.traverse((o) => {
    if (o instanceof T.Mesh && o.userData.ownedGeometry === true) {
      if (o.geometry instanceof T.BufferGeometry) o.geometry.dispose();
      if (o.material instanceof T.Material) o.material.dispose();
    }
  });
  world.clear();
  const ground = new T.InstancedMesh(geo, material("#ffffff"), 61 * 61);
  const sides = new T.InstancedMesh(
    geo,
    material(planet ? "#4c5661" : "#b6956b"),
    61 * 61,
  );
  let n = 0;
  const matrix = new T.Matrix4();
  for (let x = -30; x <= 30; x++)
    for (let z = -30; z <= 30; z++) {
      const h = terrainHeight(x, z, planet);
      matrix.compose(
        new T.Vector3(x, h - 0.25, z),
        new T.Quaternion(),
        new T.Vector3(1, 0.5, 1),
      );
      ground.setMatrixAt(n, matrix);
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
      ground.setColorAt(n, tint);
      matrix.compose(
        new T.Vector3(x, (h - 8) / 2 - 0.5, z),
        new T.Quaternion(),
        new T.Vector3(1, h + 8, 1),
      );
      sides.setMatrixAt(n++, matrix);
    }
  ground.receiveShadow = true;
  world.add(ground, sides);
  if (!planet) {
    const waterVertices: number[] = [];
    for (let x = -80; x < 80; x += 2)
      for (let z = -80; z < 80; z += 2) {
        if (x < 12 && Math.hypot(x + 1, z + 1) < 27) continue;
        waterVertices.push(
          x,
          -0.15,
          z,
          x,
          -0.15,
          z + 2,
          x + 2,
          -0.15,
          z,
          x + 2,
          -0.15,
          z,
          x,
          -0.15,
          z + 2,
          x + 2,
          -0.15,
          z + 2,
        );
      }
    const waterGeometry = new T.BufferGeometry();
    waterGeometry.setAttribute(
      "position",
      new T.Float32BufferAttribute(waterVertices, 3),
    );
    waterGeometry.computeVertexNormals();
    const water = new T.Mesh(
      waterGeometry,
      new T.MeshStandardMaterial({
        color: "#3fabb5",
        transparent: true,
        opacity: 0.64,
        roughness: 0.26,
        metalness: 0.25,
      }),
    );
    water.userData.ownedGeometry = true;
    world.add(water);
    for (let i = 0; i < 45; i++) {
      const x = Math.sin(i * 8.2) * 22,
        z = Math.cos(i * 4.7) * 23;
      if (x > 10 || Math.hypot(x, z) < 6 || z < -13) continue;
      const h = terrainHeight(x, z);
      voxel(world, "#896746", x, h + 1.2, z, 0.5, 2.4, 0.5);
      const crown = voxel(
        world,
        i % 2 ? "#3f7754" : "#508655",
        x,
        h + 3,
        z,
        2.6,
        1.9,
        2.4,
      );
      crown.rotation.y = i;
      voxel(world, "#6f9e58", x - 0.7, h + 3.8, z, 1.9, 0.8, 1.8);
    }
    // A descending below-grade passage, not a freestanding cave prop.
    for (let i = 0; i < 4; i++) {
      const z = -10.5 - i * 2,
        h = terrainHeight(-5, z);
      for (const side of [-1, 1])
        voxel(world, "#697769", -5 + side * 2.1, h + 1.6, z, 1.1, 3.5, 2.1);
      voxel(world, "#7b8773", -5, h + 3.9, z, 5.3, 0.8, 2.1);
    }
    // Submerged swim-through chamber; its low roof excludes surface swimmers.
    for (const z of [-8.5, -3.5]) voxel(world, "#597b77", 23, -4, z, 7.3, 4, 1);
    voxel(world, "#6e8580", 23, -1.5, -6, 7.3, 1, 5.7);
    voxel(world, "#54736f", 26.5, -4, -6, 1, 4, 5.7);
    // Layered rock strata, ferns, flowers and root clusters break the flat board silhouette.
    for (let i = 0; i < 95; i++) {
      const x = Math.sin(i * 17.13) * 24,
        z = Math.cos(i * 8.77) * 24;
      if (
        x > 11 ||
        Math.hypot(x, z) < 3 ||
        SITES.some((site) => Math.hypot(site.x - x, site.z - z) < 1.3)
      )
        continue;
      const h = terrainHeight(x, z);
      if (i % 4 === 0) {
        const rock = voxel(world, "#8f9c88", x, h + 0.22, z, 0.7, 0.45, 0.6);
        rock.rotation.y = i;
      } else {
        for (let j = 0; j < 3; j++) {
          const fern = voxel(
            world,
            i % 2 ? "#709655" : "#537c46",
            x + Math.cos(j * 2) * 0.2,
            h + 0.3,
            z + Math.sin(j * 2) * 0.2,
            0.1,
            0.6,
            0.65,
          );
          fern.rotation.y = j * 2;
          fern.rotation.z = 0.5;
        }
      }
    }
    for (let i = 0; i < 16; i++) {
      const x = -6 + (i % 4) * 3,
        z = -17 - Math.floor(i / 4) * 2,
        h = terrainHeight(x, z);
      if (x > 6) continue;
      voxel(world, i % 2 ? "#8c9380" : "#737e71", x, h + 0.5, z, 2.4, 1.2, 1.7);
    }
    for (let i = 0; i < 12; i++) {
      const x = 11.5 + (i % 3) * 0.6,
        z = -9 + i * 1.6;
      voxel(world, "#eee0b5", x, -0.05, z, 0.9, 0.15, 0.6);
    }
    for (const x of [-1.6, 1.6])
      voxel(world, "#a88750", x, 2.35, -6, 0.18, 0.7, 0.18);
    voxel(world, "#d8b771", 0, 2.7, -6, 3.4, 0.18, 0.18);
    for (const site of SITES) {
      if (site.kind === "save") {
        voxel(world, "#dfc9a2", site.x, site.y + 0.2, site.z, 2, 0.4, 2);
        voxel(
          world,
          "#77edcc",
          site.x,
          site.y + 1,
          site.z,
          0.35,
          1.3,
          0.35,
          true,
        );
      } else if (site.kind === "vehicle" && site.id !== "ride")
        vehicle(world, site.id, site.x, site.y, site.z);
      else if (
        site.kind === "quest" ||
        site.kind === "trail" ||
        site.kind === "buoy"
      ) {
        if (site.kind === "buoy") {
          voxel(world, "#d1ae61", site.x, site.y + 0.6, site.z, 0.6, 0.35, 0.6);
          voxel(
            world,
            "#77d9ee",
            site.x,
            site.y + 1,
            site.z,
            0.2,
            0.5,
            0.2,
            true,
          );
        } else if (site.id === "egg") {
          voxel(
            world,
            "#e8d7b2",
            site.x,
            site.y + 0.35,
            site.z,
            0.5,
            0.65,
            0.5,
          );
          voxel(
            world,
            "#6b9b99",
            site.x,
            site.y + 0.4,
            site.z,
            0.52,
            0.12,
            0.52,
          );
        } else if (site.id === "nest") {
          for (let i = 0; i < 6; i++) {
            const stick = voxel(
              world,
              "#a9834b",
              site.x + Math.cos(i) * 0.7,
              site.y + 0.1,
              site.z + Math.sin(i) * 0.7,
              0.13,
              0.18,
              1,
            );
            stick.rotation.y = -i;
          }
        } else if (site.kind === "trail") {
          voxel(
            world,
            "#afac8c",
            site.x,
            site.y + 0.15,
            site.z,
            0.7,
            0.3,
            0.65,
          );
          voxel(
            world,
            "#e2b95e",
            site.x,
            site.y + 0.4,
            site.z,
            0.2,
            0.22,
            0.2,
            true,
          );
        } else {
          for (const side of [-1, 1])
            voxel(
              world,
              "#a78c61",
              site.x + side * 1.3,
              site.y + 0.45,
              site.z,
              0.15,
              0.9,
              0.15,
            );
          voxel(
            world,
            "#c4ad7a",
            site.x,
            site.y + 0.8,
            site.z,
            2.8,
            0.12,
            0.12,
          );
        }
      } else if (site.id === "chest") {
        voxel(world, "#98764b", site.x, site.y + 0.35, site.z, 1.2, 0.7, 0.85);
        for (const x of [-0.45, 0.45])
          voxel(
            world,
            "#d6b976",
            site.x + x,
            site.y + 0.36,
            site.z,
            0.1,
            0.72,
            0.88,
          );
        const lid = new T.Group();
        lid.name = "chest-lid";
        lid.position.set(site.x, site.y + 0.7, site.z + 0.4);
        world.add(lid);
        voxel(lid, "#b18a52", 0, 0.1, -0.4, 1.25, 0.2, 0.9);
        voxel(lid, "#e3c980", 0, -0.05, -0.85, 0.18, 0.3, 0.1);
      } else if (["healing", "jewel", "freeze"].includes(site.kind)) {
        const crystal = voxel(
          world,
          site.kind === "jewel"
            ? "#dd9bf4"
            : site.kind === "freeze"
              ? "#85d9fe"
              : "#8cf4c8",
          site.x,
          site.y + 0.8,
          site.z,
          0.55,
          1.2,
          0.55,
          true,
        );
        crystal.rotation.z = 0.18;
        for (let i = 0; i < 4; i++) {
          const shard = voxel(
            world,
            site.kind === "jewel"
              ? "#bb93dc"
              : site.kind === "freeze"
                ? "#81d4df"
                : "#9fddb6",
            site.x + Math.cos(i * 2) * 0.55,
            site.y + 0.3,
            site.z + Math.sin(i * 2) * 0.5,
            0.25,
            0.55 + i * 0.08,
            0.25,
            true,
          );
          shard.rotation.z = Math.sin(i) * 0.35;
        }
        voxel(world, "#798179", site.x, site.y + 0.05, site.z, 1.5, 0.18, 1.2);
      } else if (site.id === "quarry")
        for (let i = 0; i < 4; i++)
          voxel(
            world,
            "#9b9e90",
            site.x + (i % 2),
            site.y + 0.3,
            site.z + Math.floor(i / 2),
            0.9,
            0.8,
            0.8,
          );
      else if (site.id === "sticks")
        for (let i = 0; i < 5; i++) {
          const stick = voxel(
            world,
            "#dec888",
            site.x + (i % 3) * 0.4,
            site.y + 0.16,
            site.z + Math.floor(i / 3) * 0.5,
            0.15,
            0.15,
            1.2,
          );
          stick.rotation.y = i;
        }
      else if (site.id === "fruit") {
        voxel(world, "#8c704b", site.x, site.y + 1, site.z, 0.35, 2, 0.35);
        voxel(world, "#527a43", site.x, site.y + 2.1, site.z, 1.7, 1.1, 1.7);
        for (let i = 0; i < 3; i++)
          voxel(
            world,
            "#f3b569",
            site.x + i * 0.4,
            site.y + 1.7,
            site.z - 0.8,
            0.35,
            0.5,
            0.35,
          );
      }
    }
    for (const [form, x, z] of [
      ["triceratops", -12, 5],
      ["triceratops", -1.5, 1.5],
      ["spinosaurus", 8, -4],
      ["pteranodon", -9, -8],
      ["triceratops", -8, 9],
    ] as const) {
      const d = dinosaur(form);
      d.position.set(x, terrainHeight(x, z), z);
      if (x === -1.5) {
        d.rotation.y = 2.25;
        d.scale.multiplyScalar(1.25);
      }
      world.add(d);
    }
    // Camp shelter, material bench and launch gantry establish a coherent inhabited island.
    for (const x of [-8, -4]) {
      voxel(world, "#96734c", x, 2.5, 8, 0.25, 3, 0.25);
    }
    const roof = voxel(world, "#d7bc84", -6, 4, 8, 5, 0.3, 3);
    roof.rotation.z = 0.08;
    voxel(world, "#93653e", 3, 1.6, 5, 2, 0.9, 1);
    voxel(world, "#d0c0a0", 12, 0.2, 10, 4, 0.3, 4);
    for (const x of [10.5, 13.5])
      voxel(world, "#5f7a79", x, 3, 10, 0.3, 4, 0.3);
  } else {
    for (let i = 0; i < 25; i++) {
      const x = Math.sin(i * 7.2) * 24,
        z = Math.cos(i * 4.2) * 24;
      voxel(world, i % 2 ? "#ba8aba" : "#7dc6ab", x, 2, z, 0.5, 3, 0.5, true);
    }
  }
}
export function vehicle(
  parent: T.Group,
  kind: string,
  x: number,
  y: number,
  z: number,
): T.Group {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  if (kind === "ride") {
    g.add(dinosaur("triceratops"));
    return g;
  }
  if (kind === "boat") {
    voxel(g, "#986a40", 0, 0.2, 0, 1.7, 0.45, 3);
    voxel(g, "#dbc28e", 0, 0.5, 0, 1.5, 0.15, 2.6);
    voxel(g, "#6e513b", 0, 1.2, 0, 0.12, 1.6, 0.12);
    voxel(g, "#f0e4bc", 0.45, 1.4, 0, 0.9, 1, 0.12);
  } else {
    voxel(g, "#e6b34c", 0, 0.65, 0, 1.8, 1.2, 3);
    voxel(g, "#76e3ec", 0, 0.85, -1.1, 1.2, 0.7, 0.4, true);
    voxel(g, "#596d72", 0, 1.4, 0, 0.7, 0.5, 1);
    if (kind === "spaceship")
      for (const side of [-1, 1]) {
        voxel(g, "#d5e3da", side * 1.6, 0.4, 0.5, 2, 0.15, 1.5);
        voxel(g, "#b0afff", side * 0.6, 0.5, 1.7, 0.45, 0.45, 0.6, true);
      }
  }
  return g;
}
