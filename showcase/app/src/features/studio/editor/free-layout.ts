/** Rects are measured/resolved CSS px in one parent's local coordinate space. */
export type FreeRect = { nodeId: string; x: number; y: number; width: number; height: number };
export type FreeLayoutIssue = { type: 'clipped' | 'overlap'; nodeIds: string[] };

/** Diagnose the saved geometry; only an explicit edit may correct coordinates. */
export function projectFreeLayout(bounds: { width: number; height: number }, rects: readonly FreeRect[]): {
  rects: FreeRect[]; issues: FreeLayoutIssue[];
} {
  const issues: FreeLayoutIssue[] = [];
  const projected = rects.map(rect => {
    if (rect.x < 0 || rect.y < 0 || rect.x + rect.width > bounds.width || rect.y + rect.height > bounds.height) issues.push({ type: 'clipped', nodeIds: [rect.nodeId] });
    return { ...rect };
  });
  for (const [i, a] of projected.entries()) {
    for (const b of projected.slice(i + 1)) {
      if (a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y) issues.push({ type: 'overlap', nodeIds: [a.nodeId, b.nodeId] });
    }
  }
  return { rects: projected, issues };
}
