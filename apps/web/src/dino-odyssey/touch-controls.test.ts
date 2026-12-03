import { describe, it, expect } from "vitest";
import { DinoTouchControls } from "./touch-controls";
const forward = { x: 0, z: -1, rise: 0, run: false };
describe("Dino independent touch controls", () => {
  it("keeps movement, vertical and run fingers independent when each is released", () => {
    const touch = new DinoTouchControls();
    touch.press(1, forward);
    touch.press(2, { x: 0, z: 0, rise: 1, run: false });
    touch.press(3, { x: 0, z: 0, rise: 0, run: true });
    expect(touch.read()).toEqual({
      x: 0,
      z: -1,
      rise: 1,
      run: true,
      jump: true,
    });
    touch.consumeJump();
    touch.release(2);
    expect(touch.read()).toEqual({
      x: 0,
      z: -1,
      rise: 0,
      run: true,
      jump: false,
    });
    touch.release(1);
    expect(touch.read().run).toBe(true);
    touch.release(3);
    expect(touch.read()).toEqual({
      x: 0,
      z: 0,
      rise: 0,
      run: false,
      jump: false,
    });
  });
  it("latches a short jump tap until the accepted movement command, without repeating while held", () => {
    const touch = new DinoTouchControls();
    touch.press(5, { x: 0, z: 0, rise: 1, run: false });
    touch.release(5);
    expect(touch.read().jump).toBe(true);
    touch.consumeJump();
    expect(touch.read().jump).toBe(false);
    touch.press(6, { x: 0, z: 0, rise: 1, run: false });
    touch.consumeJump();
    expect(touch.read()).toMatchObject({ rise: 1, jump: false });
    touch.clear();
    expect(touch.read()).toEqual({
      x: 0,
      z: 0,
      rise: 0,
      run: false,
      jump: false,
    });
  });
});
