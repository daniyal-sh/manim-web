import { describe, expect, it } from "vitest";
import { ArrowCircleFilledTip, ArrowTip, Line, Scene, TipableVMobject, Transform } from "./index.js";

describe("TipableVMobject", () => {
  it("makes line-like mobjects tip-capable with default and custom tips", () => {
    const line = new Line([-2, 0, 0], [2, 0, 0]).add_tip();

    expect(line).toBeInstanceOf(TipableVMobject);
    expect(line.has_tip()).toBe(true);
    expect(line.get_tip().getAllPoints()[0]).toEqual([2, 0, 0]);

    const startTip = new ArrowCircleFilledTip({ length: 0.4, stroke: "#ff0000" });
    line.add_tip(startTip, true);

    expect(line.has_start_tip()).toBe(true);
    expect(startTip.get_tip_point()).toEqual([-2, 0, 0]);
  });

  it("repositions attached tips when endpoints change", () => {
    const line = new Line([0, 0, 0], [1, 0, 0]).addTip(new ArrowTip()).addTip(new ArrowTip(), true);

    line.put_start_and_end_on([-1, -1, 0], [2, 2, 0]);

    expect((line.get_tip() as ArrowTip).get_tip_point()).toEqual([2, 2, 0]);
    expect((line.get_start_tip() as ArrowTip).get_tip_point()).toEqual([-1, -1, 0]);
  });

  it("pops both tips into a reusable group", () => {
    const line = new Line().add_tip().add_tip(undefined, true);
    const tips = line.pop_tips();

    expect(tips.submobjects).toHaveLength(2);
    expect(line.has_tip()).toBe(false);
    expect(line.has_start_tip()).toBe(false);
  });

  it("renders tipable line transforms deterministically", () => {
    const line = new Line([-1, 0, 0], [1, 0, 0]).add_tip();
    const target = line.copy().put_start_and_end_on([-2, -1, 0], [2, 1, 0]);
    const scene = new Scene().add(line).play(new Transform(line, target), { run_time: 1 });

    expect(scene.frameAt(0.5)).toEqual(scene.frameAt(0.5));
    expect(scene.frameAt(0.5).commands.length).toBeGreaterThan(1);
  });
});
