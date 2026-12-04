import { expect, it } from 'vitest';
import { projectFreeLayout } from './free-layout';

it('preserves original saved geometry and diagnoses clipping and intentional overlap by node id', () => {
  const rects = [
    { nodeId: 'a', x: -10, y: 20, width: 80, height: 50 },
    { nodeId: 'b', x: 50, y: 30, width: 60, height: 50 },
    { nodeId: 'c', x: 250, y: 180, width: 100, height: 50 },
  ];
  const before = structuredClone(rects);
  const result = projectFreeLayout({ width: 300, height: 200 }, rects);
  expect(result.rects).toEqual(before);
  expect(result.issues).toEqual([
    { type: 'clipped', nodeIds: ['a'] }, { type: 'clipped', nodeIds: ['c'] },
    { type: 'overlap', nodeIds: ['a', 'b'] },
  ]);
  expect(rects).toEqual(before);
  result.rects[0]!.x = 99;
  expect(rects[0]!.x).toBe(-10);
});

it('does not invent overlap when clipped nodes would collide only after clamping', () => {
  const result = projectFreeLayout({ width: 375, height: 200 }, [
    { nodeId: 'outside', x: 700, y: 0, width: 200, height: 80 },
    { nodeId: 'inside', x: 175, y: 0, width: 200, height: 80 },
  ]);
  expect(result.rects[0]!.x).toBe(700);
  expect(result.issues).toEqual([{ type: 'clipped', nodeIds: ['outside'] }]);
});

it('handles exact edges, no nodes and oversized nodes without hiding true dimensions', () => {
  expect(projectFreeLayout({ width: 100, height: 100 }, [
    { nodeId: 'a', x: 0, y: 0, width: 50, height: 100 },
    { nodeId: 'b', x: 50, y: 0, width: 50, height: 100 },
  ]).issues).toEqual([]);
  expect(projectFreeLayout({ width: 100, height: 100 }, [])).toEqual({ rects: [], issues: [] });
  const wide = { nodeId: 'wide', x: 30, y: -20, width: 500, height: 200 };
  expect(projectFreeLayout({ width: 100, height: 100 }, [wide])).toEqual({ rects: [wide], issues: [{ type: 'clipped', nodeIds: ['wide'] }] });
});
