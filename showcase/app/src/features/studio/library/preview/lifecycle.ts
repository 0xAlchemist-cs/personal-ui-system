import type { EffectId, PreviewMessage } from '../contracts';

// A committed effect runs before paint; the second frame confirms a painted mount.
export function afterFirstPaint(callback: () => void): () => void {
  let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(callback); });
  return () => cancelAnimationFrame(frame);
}

export function readPreviewMessage(
  event: Pick<MessageEvent, 'origin' | 'source' | 'data'>,
  id: EffectId,
  source: MessageEventSource | null,
  origin: string,
): PreviewMessage | undefined {
  if (!source || event.origin !== origin || event.source !== source) return;
  const data: unknown = event.data;
  if (!data || typeof data !== 'object' || !('id' in data) || data.id !== id || !('type' in data)) return;
  if (data.type === 'library-preview-ready' || data.type === 'library-preview-escape') return { type: data.type, id };
  if (data.type === 'library-preview-error' && 'message' in data && typeof data.message === 'string') return { type: data.type, id, message: data.message };
}
