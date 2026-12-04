import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolvePreviewId } from './preview/loaders';
import { afterFirstPaint, readPreviewMessage } from './preview/lifecycle';

afterEach(() => vi.unstubAllGlobals());

describe('Static preview boundary', () => {
  it('resolves the original preview entries and rejects unknown/prototype/path IDs', () => {
    for (const id of ['magicui/aurora-text', 'magicui/confetti', 'magicui/magic-card']) expect(resolvePreviewId(id)).toBe(id);
    for (const id of ['', '__proto__', 'constructor', '../../main', 'react-bits/aurora', 'https://example.com/x.js']) expect(resolvePreviewId(id)).toBeUndefined();
  });
  it('does not declare ready at document load or before a painted mount', () => {
    const callbacks = new Map<number, FrameRequestCallback>(); let serial = 0;
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { callbacks.set(++serial, cb); return serial; });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => callbacks.delete(id));
    const ready = vi.fn();
    afterFirstPaint(ready);
    expect(ready).not.toHaveBeenCalled();
    callbacks.get(1)!(0);
    expect(ready).not.toHaveBeenCalled();
    callbacks.get(2)!(16);
    expect(ready).toHaveBeenCalledOnce();
  });
  it('cancels a pending ready when the component fails or unmounts', () => {
    const callbacks = new Map<number, FrameRequestCallback>(); let serial = 0;
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { callbacks.set(++serial, cb); return serial; });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => callbacks.delete(id));
    const ready = vi.fn(); const cancel = afterFirstPaint(ready);
    callbacks.get(1)!(0); cancel();
    expect(callbacks.has(2)).toBe(false);
    expect(ready).not.toHaveBeenCalled();
  });
  it('accepts ready, late runtime error and escape only from the current same-origin frame and ID', () => {
    const source = {} as Window;
    const event = { origin: 'http://127.0.0.1:5191', source, data: { type: 'library-preview-ready', id: 'magicui/magic-card' } };
    const read = (input: typeof event | { origin: string; source: Window; data: unknown }) => readPreviewMessage(input, 'magicui/magic-card', source, event.origin);
    expect(read(event)).toEqual(event.data);
    expect(read({ ...event, data: { type: 'library-preview-error', id: 'magicui/magic-card', message: 'canvas failed' } })).toEqual({ type: 'library-preview-error', id: 'magicui/magic-card', message: 'canvas failed' });
    expect(read({ ...event, data: { type: 'library-preview-escape', id: 'magicui/magic-card' } })?.type).toBe('library-preview-escape');
    expect(read({ ...event, origin: 'https://example.com' })).toBeUndefined();
    expect(read({ ...event, source: {} as Window })).toBeUndefined();
    for (const data of [null, {}, { ...event.data, id: 'magicui/confetti' }, { ...event.data, type: 'unknown' }, { type: 'library-preview-error', id: 'magicui/magic-card' }]) expect(read({ ...event, data })).toBeUndefined();
  });
});
