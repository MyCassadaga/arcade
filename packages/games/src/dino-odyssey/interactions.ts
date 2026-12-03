import type {
  DinoCommand,
  DinoWorld,
  DinoPlayer,
  DinoItem,
} from "@team-arcade/shared";
import { SITES, terrainHeight } from "./content";
import { fail, has, count, add, unlock, near, dinoDistance } from "./helpers";
export function act(
  world: DinoWorld,
  p: DinoPlayer,
  command: Extract<DinoCommand, { type: "dino.act" }>,
) {
  const { action } = command;
  if (action === "heal") {
    has(p, "healing");
    p.health = Math.min(100, p.health + 35);
    p.inventory.healing = count(p, "healing") - 1;
    p.message = "Healing Crystal restored 35 health.";
    return;
  }
  if (action === "freeze") {
    has(p, "freeze");
    if (p.recharge > 0) fail("Time-Freeze Crystal is recharging.");
    world.freezeUntil = world.time + world.settings.freezeDuration;
    p.freeze = world.settings.freezeDuration;
    p.recharge = world.settings.freezeRecharge;
    p.message =
      "Time frozen! Dinosaurs, attacks, moving hazards and dangerous weather paused.";
    return;
  }
  if (action === "exitVehicle") {
    if (p.vehicle)
      p.parked = { kind: p.vehicle, x: p.x, y: p.y, z: p.z, planet: p.planet };
    p.vehicle = null;
    p.message = "On foot again.";
    return;
  }
  if (action === "return") {
    if (!p.planet || p.vehicle !== "spaceship")
      fail("Board your spaceship to return.");
    p.planet = false;
    Object.assign(p, { x: 8, y: 2, z: 10 });
    p.message = "Welcome back to Dinosaur Island.";
    return;
  }
  if (action === "travel") {
    if (p.vehicle !== "spaceship")
      fail("Convert and board the submarine first.");
    if (p.unlocks.length !== 6)
      fail("Unlock all six original creatures before space travel.");
    p.planet = true;
    Object.assign(p, { x: 3, y: 2, z: 8 });
    p.message =
      "Arrived at Viridia. Poison air and storm fronts are dangerous. Time freeze buys precious seconds.";
    return;
  }
  if (action === "attack") {
    if (p.form === "human") has(p, "sword");
    const enemy = world.enemies.find(
      (e) =>
        e.planet === p.planet &&
        e.hp > 0 &&
        dinoDistance(e, p) < (e.id === "titan" ? 5 : 3),
    );
    if (!enemy) fail("Move within reach of a hostile dinosaur.");
    enemy.hp = Math.max(
      0,
      enemy.hp - (p.form === "trex" ? 40 : p.form === "human" ? 20 : 15),
    );
    p.message = "A gentle knockback!";
    if (!enemy.hp) {
      enemy.respawnAt = world.time + 6;
      p.message = "The dinosaur retreated safely. +3 stone";
      add(p, "stone", 3);
      if (enemy.id === "raider") unlock(p, "trex");
      if (enemy.id === "titan") {
        add(p, "jewel");
        p.message =
          "The giant retreated! Alien expedition complete. Return to the ship when ready.";
      }
    }
    return;
  }
  if (action === "plant") {
    if (p.form !== "human") fail("Use tools as a human.");
    has(p, "hoe");
    if (p.planet || p.x > 11) fail("Find island soil to plant.");
    p.crops++;
    add(p, "food", 2);
    p.message = "Tilled a miniature garden and harvested two fruits.";
    return;
  }
  if (
    action === "interact" &&
    (!command.target || command.target === "parked") &&
    p.parked &&
    p.parked.planet === p.planet &&
    dinoDistance(p, p.parked) < 4
  ) {
    p.vehicle = p.parked.kind;
    p.parked = null;
    p.form = "human";
    p.message = "Back aboard. Ready to explore.";
    return;
  }
  const site =
    SITES.find((s) => s.id === command.target) ??
    [...SITES].sort((a, b) => dinoDistance(a, p) - dinoDistance(b, p))[0]!;
  if (p.planet) fail("Island resources are back on Dinosaur Island.");
  near(p, site, site.id === "submarine" ? 4 : 3);
  if (site.id === "camp") {
    p.checkpoint = { x: site.x, y: Math.max(1, site.y), z: site.z };
    p.health = 100;
    p.message = "Waystone saved. Respawn point and adventure progress secured.";
    return;
  }
  if (["log", "tree", "boulder", "barrier"].includes(site.id)) {
    if (world.removed.includes(site.id)) fail("This path is already clear.");
    if (site.id === "log" || site.id === "tree") {
      if (p.form !== "trex") {
        if (p.form !== "human") fail("Use a human axe or T. rex smash.");
        has(p, "axe");
      }
      add(p, "wood", 3);
    }
    if (site.id === "boulder" && p.form !== "trex")
      fail("Only T. rex can smash this ancient boulder.");
    if (site.id === "barrier" && p.form !== "triceratops")
      fail("Charge the thorn gate as Triceratops.");
    world.removed.push(site.id);
    if (site.id === "barrier") {
      const dx = site.x - p.x,
        dz = site.z - p.z,
        d = Math.max(0.1, Math.hypot(dx, dz));
      p.x = site.x + (dx / d) * 2;
      p.z = site.z + (dz / d) * 2;
      p.y = terrainHeight(p.x, p.z);
    }
    p.message = "Path cleared!";
    if (p.form !== "human" && !p.challenge.includes(p.form)) {
      p.challenge.push(p.form);
      add(p, "freeze");
    }
    return;
  }
  if (["sticks", "fruit", "quarry", "sand"].includes(site.id)) {
    if (p.form !== "human") fail("Gather with human hands and tools.");
    if (site.id === "quarry" && count(p, "stone") >= 3) has(p, "pickaxe");
    if (site.id === "sand" && count(p, "sand") >= 2) has(p, "shovel");
    const item = site.kind as DinoItem;
    add(p, item, 3);
    if (site.id === "sticks") add(p, "wood", 2);
    p.message = `Gathered 3 ${item}${site.id === "sticks" ? " and 2 wood" : ""}.`;
    return;
  }
  if (site.id === "nest") {
    if (!world.removed.includes("log"))
      fail("Free the hatchling by clearing the fallen log with an axe.");
    unlock(p, "pteranodon");
    return;
  }
  if (site.id === "feed") {
    if (count(p, "food") < 3)
      fail("Gather three jungle fruits for the hungry Triceratops.");
    p.inventory.food = count(p, "food") - 3;
    unlock(p, "triceratops");
    return;
  }
  if (site.id === "egg") {
    p.quests.spinosaurus = 1;
    p.message = "Striped egg found. Bring it to the Spinosaurus habitat.";
    return;
  }
  if (site.id === "habitat") {
    if (p.quests.spinosaurus !== 1)
      fail("Find the striped egg in the tidal pool first.");
    unlock(p, "spinosaurus");
    return;
  }
  if (["boat", "submarine", "ride"].includes(site.id)) {
    if (p.form !== "human") fail("Return to human form to board or ride.");
    p.race = null;
    p.vehicle = site.id as "boat" | "submarine" | "ride";
    Object.assign(p, { x: site.x, y: site.y, z: site.z });
    p.message = `Boarded ${site.name}. Steer with movement; Rise/Dive controls submarine depth.`;
    return;
  }
  if (site.id === "launch") {
    has(p, "jewel");
    if (p.vehicle !== "submarine")
      fail("Bring the submarine close to the launch pad to convert it.");
    p.vehicle = "spaceship";
    p.y = 2;
    p.message =
      "Crafting Jewel converted the submarine to a spaceship! Unlock every form, then Travel.";
    return;
  }
  if (["cave", "underground", "deep", "chest", "guarded"].includes(site.id)) {
    if (p.discoveries.includes(site.id))
      fail("This discovery is already in your pack.");
    if (site.id === "underground") {
      if (p.form !== "human") fail("Dig with human tools.");
      has(p, "shovel");
    }
    if (site.id === "deep" && p.form !== "mosasaurus")
      fail("Only Mosasaurus can reach the deepwater cave treasure.");
    if (
      site.id === "guarded" &&
      world.enemies.some((e) => e.id === "guardian" && e.hp > 0)
    )
      fail("Defeat the guardian first.");
    add(p, site.kind as DinoItem);
    p.discoveries.push(site.id);
    p.message = `Discovered a ${site.kind}!`;
    return;
  }
  fail("Follow the trail markers or use your journal for this quest.");
}
