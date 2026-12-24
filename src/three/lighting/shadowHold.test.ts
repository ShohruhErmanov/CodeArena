import { DirectionalLight } from "three";
import { describe, expect, it } from "vitest";
import { QUALITY_PROFILES } from "@/features/world/config/quality";
import { holdShadow } from "./shadowHold";

describe("held sun shadows", () => {
  it("draw the map once when holding starts, then not again until the sun changes or the hold ends", () => {
    const light = new DirectionalLight();
    expect(holdShadow(light, false, "day")).toBe("follow");
    expect(light.shadow.autoUpdate).toBe(true);

    light.shadow.needsUpdate = false;
    expect(holdShadow(light, true, "day")).toBe("refresh");
    expect([light.shadow.autoUpdate, light.shadow.needsUpdate]).toEqual([false, true]);
    light.shadow.needsUpdate = false; // the renderer drew it
    expect(holdShadow(light, true, "day")).toBe("held");
    expect(light.shadow.needsUpdate).toBe(false);

    expect(holdShadow(light, true, "golden")).toBe("refresh");
    expect(light.shadow.needsUpdate).toBe(true);

    expect(holdShadow(light, false, "golden")).toBe("follow");
    expect(light.shadow.autoUpdate).toBe(true);
  });

  it("are held indoors on Medium and stay live on High", () => {
    expect(QUALITY_PROFILES.medium.liveIndoorShadows).toBe(false);
    expect(QUALITY_PROFILES.high.liveIndoorShadows).toBe(true);
  });
});
