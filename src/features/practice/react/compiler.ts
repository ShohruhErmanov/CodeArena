import CompileWorker from "./compile.worker?worker";
import type { CompileResult } from "./compileJsx";

type Pending = { resolve: (result: CompileResult) => void; reject: (error: Error) => void };

let worker: Worker | null = null;
let lastId = 0;
const pending = new Map<number, Pending>();

function start(): Worker {
  const next = new CompileWorker();
  next.onmessage = (event: MessageEvent<{ id: number; result: CompileResult }>) => {
    pending.get(event.data.id)?.resolve(event.data.result);
    pending.delete(event.data.id);
  };
  next.onerror = () => {
    // The compiler did not load (offline) or crashed: the next run tries a new worker.
    worker = null;
    next.terminate();
    for (const { reject } of pending.values()) reject(new Error("The compiler is not available"));
    pending.clear();
  };
  return next;
}

/** Compiles App.jsx in the shared worker, which starts with the first React challenge. */
export function compileInWorker(code: string): Promise<CompileResult> {
  worker ??= start();
  const id = ++lastId;
  worker.postMessage({ id, code });
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}
