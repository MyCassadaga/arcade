import { describe, expect, it } from "vitest";
import { createPresentImpacts, presentImpactPose } from "./present-impact";

const obstacles = [{ id: 0, distance: 50, lane: 0, width: 1.5, height: .95 }, { id: 1, distance: 80, lane: 2.7, width: 1.5, height: .95 }];
const fallen = { id: 0, progress: 50.4, lane: 0, fallUntil: 2500 };

describe("struck present presentation", () => {
  it("keeps only the struck gift tipped for its watched team, across focus changes", () => {
    const tracker = createPresentImpacts();
    const source = JSON.stringify({ fallen, obstacles });
    const own = tracker.observe("race-a", fallen, obstacles, 1100, 1500, 1);
    expect([...own.keys()]).toEqual([0]);
    expect(own.get(0)).toEqual({ at: 1000, side: 1 });
    expect(tracker.observe("race-a", { ...fallen, id: 1, fallUntil: 0 }, obstacles, 1300, 1500, 1).size).toBe(0);
    expect(tracker.observe("race-a", { ...fallen, fallUntil: 0 }, obstacles, 3000, 1500, 1)).toBe(own);
    expect(presentImpactPose(own.get(1), 3000, 1.5, .95)).toEqual({ offsetX: 0, roll: -0, lift: 0, shadowX: 0 });
    expect(JSON.stringify({ fallen, obstacles })).toBe(source);
    expect(tracker.observe("race-b", { ...fallen, fallUntil: 0 }, obstacles, 0, 1500, 1).size).toBe(0);
  });

  it("tips and slides smoothly away from the rider, keeping its lower edge grounded", () => {
    const hit = { at: 1000, side: -1 as const };
    const start = presentImpactPose(hit, 1000, 1.5, .95);
    const midway = presentImpactPose(hit, 1090, 1.5, .95);
    const end = presentImpactPose(hit, 1180, 1.5, .95);
    expect(start.offsetX).toBeCloseTo(0); expect(midway.offsetX).toBeCloseTo(-.9);
    expect(end.offsetX).toBe(-1.8); expect(end.roll).toBeCloseTo(Math.PI / 2);
    for (let time = 1000; time <= 1180; time += 10) {
      const pose = presentImpactPose(hit, time, 1.5, .95);
      const bottomEdge = pose.lift - .75 * Math.abs(Math.sin(pose.roll));
      expect(bottomEdge).toBeCloseTo(0);
    }
    expect(presentImpactPose(hit, 9000, 1.5, .95)).toEqual(end);
  });

  it("does not tip an unstruck or already passed obstacle", () => {
    const tracker = createPresentImpacts();
    expect(tracker.observe("a", { ...fallen, lane: 3.4 }, obstacles, 1100, 1500, 1).size).toBe(0);
    expect(tracker.observe("a", { ...fallen, progress: 52 }, obstacles, 1100, 1500, 1).size).toBe(0);
  });
});
