import { workerClient } from "@/lib/workerClient";
import { adoptLayout, type OpenLayout } from "./layout";

let preparing: Promise<void> | null = null;

/**
 * Lays the open world out in a worker (about 0.7 s of arithmetic), so that the loading screen stays alive meanwhile. The
 * result is the same as openLayout() would give; without a worker the first caller of openLayout() works it out itself.
 */
export function prepareOpenLayout(): Promise<void> {
  preparing ??= typeof Worker === "undefined"
    ? Promise.resolve()
    : workerClient<null, OpenLayout>(() => new Worker(new URL("./layout.worker.ts", import.meta.url), { type: "module" }))
        .run(null)
        .then(adoptLayout, (error: unknown) => console.warn("The open world is laid out on the page itself", error));
  return preparing;
}
