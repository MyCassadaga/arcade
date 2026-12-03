export interface DinoTouchIntent {
  x: number;
  z: number;
  rise: number;
  run: boolean;
}
/** Each captured finger owns its own contribution; releases never cancel another finger. */
export class DinoTouchControls {
  private readonly contacts = new Map<number, DinoTouchIntent>();
  private jumpPending = false;
  press(pointerId: number, input: DinoTouchIntent): void {
    if (input.rise > 0 && (this.contacts.get(pointerId)?.rise ?? 0) <= 0)
      this.jumpPending = true;
    this.contacts.set(pointerId, input);
  }
  release(pointerId: number): void {
    this.contacts.delete(pointerId);
  }
  clear(): void {
    this.contacts.clear();
    this.jumpPending = false;
  }
  consumeJump(): void {
    this.jumpPending = false;
  }
  read(): DinoTouchIntent & { jump: boolean } {
    let x = 0,
      z = 0,
      rise = 0,
      run = false;
    for (const input of this.contacts.values()) {
      x += input.x;
      z += input.z;
      rise += input.rise;
      run ||= input.run;
    }
    return {
      x: Math.max(-1, Math.min(1, x)),
      z: Math.max(-1, Math.min(1, z)),
      rise: Math.max(-1, Math.min(1, rise)),
      run,
      jump: this.jumpPending,
    };
  }
}
