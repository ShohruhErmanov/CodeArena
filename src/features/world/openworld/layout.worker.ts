import { serveWorker } from "@/lib/workerClient";
import { openLayout, type OpenLayout } from "./layout";

serveWorker<null, OpenLayout>(() => ({ result: openLayout() }));
