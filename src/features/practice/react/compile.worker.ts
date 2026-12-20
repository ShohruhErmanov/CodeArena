import { compileJsx } from "./compileJsx";

/** Compiles in its own thread: the TypeScript compiler is large, and typing must stay smooth. */
self.onmessage = (event: MessageEvent<{ id: number; code: string }>) => {
  self.postMessage({ id: event.data.id, result: compileJsx(event.data.code) });
};
