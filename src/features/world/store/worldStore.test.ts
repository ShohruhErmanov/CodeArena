import { beforeEach, describe, expect, it } from "vitest";
import { isRendererUnavailable, useWorldStore } from "./worldStore";

const initial = useWorldStore.getState();

describe("worldStore", () => {
  beforeEach(() => useWorldStore.setState(initial, true));

  it("bumps the navigation nonce even when re-selecting the same location", () => {
    const { goTo } = useWorldStore.getState();
    goTo("tower");
    goTo("tower");
    const state = useWorldStore.getState();
    expect(state.activeLocation).toBe("tower");
    expect(state.navigationNonce).toBe(2);
  });

  it("drops scene readiness when the renderer is lost and keeps it when ready", () => {
    const { setSceneReady, setRenderer } = useWorldStore.getState();
    setSceneReady(true);
    setRenderer("ready", { name: "GPU" });
    expect(useWorldStore.getState().sceneReady).toBe(true);
    setRenderer("context-lost");
    expect(useWorldStore.getState().sceneReady).toBe(false);
    expect(useWorldStore.getState().rendererName).toBe("GPU");
  });

  it("ignores identical renderer stats to avoid needless re-renders", () => {
    const { setStats } = useWorldStore.getState();
    const sample = { drawCalls: 10, triangles: 100, geometries: 5, textures: 1 };
    setStats(sample);
    const first = useWorldStore.getState().stats;
    setStats({ ...sample });
    expect(useWorldStore.getState().stats).toBe(first);
  });

  it("treats unsupported and errored renderers as unavailable", () => {
    expect(isRendererUnavailable("unsupported")).toBe(true);
    expect(isRendererUnavailable("error")).toBe(true);
    expect(isRendererUnavailable("context-lost")).toBe(false);
    expect(isRendererUnavailable("ready")).toBe(false);
  });
});
