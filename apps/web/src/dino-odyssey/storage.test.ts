import { describe, it, expect } from "vitest";
import { createDinoState } from "@team-arcade/games/dino-odyssey";
import { DINO_LOCAL_ID, loadDinoSave, readDinoSave } from "./storage";
function saved() {
  return createDinoState(
    {
      players: [
        {
          id: DINO_LOCAL_ID,
          displayName: "Explorer",
          isHost: true,
          connected: true,
          score: 0,
        },
      ],
      now: 100,
      random: () => 0.5,
    },
    "11111111-1111-4111-8111-111111111111",
  );
}
describe("Dino durable solo save", () => {
  it("restores all progress and rebases clocks without offline damage", () => {
    const w = saved(),
      p = w.players[DINO_LOCAL_ID]!;
    p.unlocks = ["trex"];
    p.inventory = { sword: 1, wood: 4 };
    p.health = 48;
    p.quests = { trex: 10 };
    p.planet = true;
    p.parked = { kind: "spaceship", planet: true, x: 1, y: 1, z: 2 };
    w.blocks = [[2, 1, 3, "wood", DINO_LOCAL_ID, false]];
    const result = readDinoSave(JSON.stringify(w), 1000000)!;
    expect(result.players[DINO_LOCAL_ID]).toMatchObject({
      ...p,
      lastAt: 1000000,
    });
    expect(result.lastAt).toBe(1000000);
    expect(result.blocks).toEqual(w.blocks);
  });
  it("rejects unknown versions, malformed nested state, invalid bounds and oversized files", () => {
    for (const mutate of [
      (w: ReturnType<typeof saved>) => {
        w.version = 2 as 1;
      },
      (w: ReturnType<typeof saved>) => {
        w.players[DINO_LOCAL_ID]!.form = "dragon" as "human";
      },
      (w: ReturnType<typeof saved>) => {
        w.players[DINO_LOCAL_ID]!.inventory = { sticks: -1 };
      },
      (w: ReturnType<typeof saved>) => {
        w.players[DINO_LOCAL_ID]!.race = {
          kind: "sea",
          checkpoint: 999,
          elapsed: 1,
          rival: 0,
          best: null,
          result: null,
        };
      },
      (w: ReturnType<typeof saved>) => {
        w.blocks = [[2, 1, 3, "wood", "other-user", false]];
      },
    ]) {
      const w = saved();
      mutate(w);
      expect(readDinoSave(JSON.stringify(w))).toBeNull();
    }
    expect(readDinoSave("x".repeat(120001))).toBeNull();
  });
  it("recovers a validated backup and reports damaged or denied saves", () => {
    const good = JSON.stringify(saved());
    const storage = {
      getItem: (key: string) => (key.endsWith(":backup") ? good : "{bad"),
    };
    const recovered = loadDinoSave(storage, "solo");
    expect(recovered.message).toContain("backup");
    expect(recovered.world?.version).toBe(1);
    const damaged = loadDinoSave({ getItem: () => "bad" }, "solo");
    expect(damaged.world).toBeNull();
    expect(damaged.message).toContain("could not be read");
    const denied = loadDinoSave(
      {
        getItem: () => {
          throw Error("Denied");
        },
      },
      "solo",
    );
    expect(denied.world).toBeNull();
    expect(denied.message).toContain("unavailable");
  });
});
