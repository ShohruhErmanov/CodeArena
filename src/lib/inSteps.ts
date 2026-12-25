/** Milliseconds of work before the page gets its turn again. */
const SLICE = 6;

/** Runs work that is written as a generator to its end. */
export function atOnce<T>(steps: Generator<unknown, T, void>): T {
  for (;;) {
    const { done, value } = steps.next();
    if (done) return value as T;
  }
}

/** The same work without holding up the page: spread over small slices, with frames in between. Every `yield` is a place to stop. */
export function inSteps<T>(steps: Generator<unknown, T, void>): Promise<T> {
  return new Promise((resolve, reject) => {
    const work = () => {
      try {
        const until = performance.now() + SLICE;
        do {
          const { done, value } = steps.next();
          if (done) return resolve(value as T);
        } while (performance.now() < until);
        setTimeout(work, 4);
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    };
    work();
  });
}
