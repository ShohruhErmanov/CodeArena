import { describe, expect, it } from "vitest";
import { roadNetwork } from "../network/network";
import { SignalSystem } from "../signals/signals";
import { LightWatch } from "./redLight";

const net = roadNetwork();
const ARM = "market-street+south-avenue/n";
const LENGTH = 4.8;

/** A watch with the light of the arm just turned red, and a car whose bumper is `from` metres before its line. */
function atRed(from: number, turned = 0) {
  const signals = new SignalSystem(net);
  for (let i = 0; i < 4000 && signals.lightAt(ARM) !== "RED"; i += 1) signals.step(1 / 30, () => false);
  const arm = [...net.junctions.values()].flatMap((j) => j.arms).find((a) => a.id === ARM)!;
  const away = from + LENGTH / 2;
  const car = { x: arm.pose.x + Math.sin(arm.pose.yaw) * away, z: arm.pose.z + Math.cos(arm.pose.yaw) * away, yaw: arm.pose.yaw + Math.PI + turned };
  return { watch: new LightWatch(net, signals), car };
}

describe("the light ahead of the player's car", () => {
  it("is shown with its distance", () => {
    const { watch, car } = atRed(20);
    watch.look(car, LENGTH);
    expect(watch.ahead).toMatchObject({ arm: ARM, light: "RED" });
    expect(watch.ahead!.distance).toBeCloseTo(20);
  });

  it("is only looked at: the car is left as it is, so the driver may pass at red", () => {
    const { watch, car } = atRed(5);
    const before = { ...car };
    watch.look(car, LENGTH);
    expect(car).toEqual(before);
  });

  it("is not the one the car has passed or drives away from", () => {
    const passed = atRed(-1);
    passed.watch.look(passed.car, LENGTH);
    expect(passed.watch.ahead?.arm).not.toBe(ARM);
    const leaving = atRed(20, Math.PI);
    leaving.watch.look(leaving.car, LENGTH);
    expect(leaving.watch.ahead?.arm).not.toBe(ARM);
  });
});
