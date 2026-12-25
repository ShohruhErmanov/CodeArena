import { serveWorker } from "@/lib/workerClient";
import { searchRoute, type Route, type RouteGrid } from "./routeSearch";

serveWorker<{ grid: RouteGrid; goals: number[] }, Route[]>(({ grid, goals }) => {
  const result = goals.map((goal) => searchRoute(grid, goal));
  return { result, transfer: result.map((r) => r.buffer) as Transferable[] };
});
