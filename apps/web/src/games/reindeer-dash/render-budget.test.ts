import { describe, expect, it } from "vitest";
import { createRenderBudget } from "./render-budget";

function frames(budget: ReturnType<typeof createRenderBudget>, count: number, ms: number) {
  for (let index = 0; index < count; index++) budget.observe(ms);
}

describe("sustained rendering budget", () => {
  it("retains full detail on healthy high-DPI rendering and isolated warm-up hitches", () => {
    const budget = createRenderBudget(1.6);
    budget.observe(500);
    frames(budget, 599, 1000 / 60);
    expect(budget.quality()).toEqual({ pixelRatio: 1.6, shadowSize: 2048 });
  });

  it("bounds sustained pressure then restores full resolution after sustained recovery", () => {
    const budget = createRenderBudget(1.6);
    frames(budget, 59, 32);
    expect(budget.quality().pixelRatio).toBe(1.6);
    expect(budget.observe(32)).toEqual({ pixelRatio: 1.36, shadowSize: 1024 });
    frames(budget, 600, 32);
    expect(budget.quality().pixelRatio).toBeCloseTo(1.12);
    frames(budget, 179, 16);
    expect(budget.quality().pixelRatio).toBeCloseTo(1.12);
    budget.observe(16);
    expect(budget.quality().pixelRatio).toBeCloseTo(1.36);
    frames(budget, 180, 16);
    expect(budget.quality()).toEqual({ pixelRatio: 1.6, shadowSize: 2048 });
  });

  it.each([.6, 1, 1.6])("never exceeds the supported device ratio %s or reduces below its bounded minimum", ratio => {
    const budget = createRenderBudget(ratio);
    frames(budget, 1200, 40);
    expect(budget.quality().pixelRatio).toBeLessThanOrEqual(ratio);
    expect(budget.quality().pixelRatio).toBeGreaterThanOrEqual(Math.min(ratio, .75));
  });
});
