// Preview builds coexist on the same origin without writing to the original project library.
const mode = import.meta.env.MODE;
export const isolatedEffectWorkspace = mode === 'effect-workbench' || mode === 'effect-insert' || mode === 'effect-placement' || mode === 'knowledge-task' || mode === 'knowledge-navigation' || mode === 'ui-studio' || mode === 'candidate-copy';
export const DATABASE_NAME = isolatedEffectWorkspace ? `personal-ui-studio-${mode}-v1` : 'personal-ui-studio-v1';

/** One transaction per operation; resolve only after the durable transaction completes. */
export async function transaction<T>(storeName: 'projects' | 'preferences', mode: IDBTransactionMode,
  run: (store: IDBObjectStore, result: (value: T) => void) => void): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('projects', { keyPath: 'id' });
      request.result.createObjectStore('preferences');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    let value: T;
    tx.oncomplete = () => { db.close(); resolve(value); };
    tx.onabort = () => { db.close(); reject(tx.error ?? new Error('本机存储事务已取消。')); };
    try { run(tx.objectStore(storeName), next => { value = next; }); }
    catch (error) { tx.abort(); db.close(); reject(error); }
  });
}

// Serializes invocation order, not revision numbers (undo and replacement may lower revision).
const pending = new Map<string, Promise<unknown>>();
export function ordered<T>(id: string, action: () => Promise<T>): Promise<T> {
  const next = (pending.get(id) ?? Promise.resolve()).catch(() => {}).then(action);
  pending.set(id, next);
  void next.finally(() => { if (pending.get(id) === next) pending.delete(id); }).catch(() => {});
  return next;
}
