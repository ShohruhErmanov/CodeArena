/** Heavy work in a Web Worker as a plain promise. The worker starts with the first call and stops when it has been idle for a while. */
export interface WorkerClient<Request, Result> {
  run(request: Request, transfer?: Transferable[]): Promise<Result>;
}

interface Answer<Result> {
  id: number;
  result?: Result;
  error?: string;
}

/** Milliseconds without work before the worker and its memory are given back. */
const IDLE = 10_000;

export function workerClient<Request, Result>(create: () => Worker): WorkerClient<Request, Result> {
  let worker: Worker | null = null;
  let lastId = 0;
  let resting: ReturnType<typeof setTimeout> | null = null;
  const pending = new Map<number, { resolve: (result: Result) => void; reject: (error: Error) => void }>();

  const stop = () => {
    worker?.terminate();
    worker = null;
  };
  const start = () => {
    const next = create();
    next.onmessage = ({ data }: MessageEvent<Answer<Result>>) => {
      const call = pending.get(data.id);
      pending.delete(data.id);
      if (data.error !== undefined) call?.reject(new Error(data.error));
      else call?.resolve(data.result as Result);
      if (pending.size === 0) resting = setTimeout(stop, IDLE);
    };
    // The script did not load or crashed: everybody who waits is told, and the next call tries a new worker.
    next.onerror = () => {
      stop();
      for (const { reject } of pending.values()) reject(new Error("The worker is not available"));
      pending.clear();
    };
    return next;
  };

  return {
    run(request, transfer = []) {
      if (resting) clearTimeout(resting);
      resting = null;
      const id = ++lastId;
      return new Promise<Result>((resolve, reject) => {
        pending.set(id, { resolve, reject });
        try {
          worker ??= start();
          worker.postMessage({ id, request }, transfer);
        } catch (error) {
          pending.delete(id);
          reject(error instanceof Error ? error : new Error(String(error)));
        }
      });
    },
  };
}

/** The other end: answers the calls of one client, in order. */
export function serveWorker<Request, Result>(work: (request: Request) => Promise<{ result: Result; transfer?: Transferable[] }> | { result: Result; transfer?: Transferable[] }): void {
  const scope = self as unknown as { onmessage: ((event: MessageEvent<{ id: number; request: Request }>) => void) | null; postMessage(message: Answer<Result>, transfer: Transferable[]): void };
  scope.onmessage = ({ data: { id, request } }) => {
    void (async () => {
      try {
        const { result, transfer = [] } = await work(request);
        scope.postMessage({ id, result }, transfer);
      } catch (error) {
        scope.postMessage({ id, error: error instanceof Error ? error.message : String(error) }, []);
      }
    })();
  };
}
