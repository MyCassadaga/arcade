export interface RenderQuality { pixelRatio: number; shadowSize: 1024 | 2048; }

/** Sustained RAF pressure lowers fill cost; isolated warm-up hitches do not. */
export function createRenderBudget(maxPixelRatio: number) {
  let level = 0, frames = 0, total = 0, slow = 0, fastWindows = 0;
  const quality = (): RenderQuality => ({ pixelRatio: Math.min(maxPixelRatio, Math.max(.75, maxPixelRatio * [1, .85, .7][level]!)), shadowSize: level === 0 ? 2048 : 1024 });
  return {
    quality,
    observe(frameMs: number): RenderQuality | null {
      frames++; total += frameMs; if (frameMs > 24) slow++;
      if (frames < 60) return null;
      const average = total / frames, previous = level;
      if (average > 24 && slow >= 40) { level = Math.min(2, level + 1); fastWindows = 0; }
      else if (average < 18) { fastWindows++; if (fastWindows >= 3) { level = Math.max(0, level - 1); fastWindows = 0; } }
      else fastWindows = 0;
      frames = total = slow = 0;
      return level === previous ? null : quality();
    }
  };
}
