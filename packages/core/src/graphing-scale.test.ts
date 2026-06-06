import { describe, expect, it } from "vitest";
import { LinearBase, LogBase, MathTex, NumberLine, Scene } from "./index.js";

describe("graphing scales", () => {
  it("implements the ManimCE LinearBase contract", () => {
    const scaling = new LinearBase(2.5);

    expect(scaling.scale_factor).toBe(2.5);
    expect(scaling.custom_labels).toBe(false);
    expect(scaling.function(4)).toBe(10);
    expect(scaling.inverse_function(10)).toBe(4);
  });

  it("implements the ManimCE LogBase direction and domain contract", () => {
    const scaling = new LogBase(2, false);

    expect(scaling.custom_labels).toBe(false);
    expect(scaling.function(5)).toBe(32);
    expect(scaling.inverse_function(32)).toBe(5);
    expect(() => scaling.inverse_function(0)).toThrow("undefined");
  });

  it("maps general NumberLine scaling through inverse coordinates", () => {
    const line = new NumberLine([0, 3, 1], 6, { scaling: new LogBase(10, false) });

    expect(line.get_tick_range()).toEqual([1, 10, 100, 1000]);
    expect(line.number_to_point(1)).toEqual([0, 0, 0]);
    expect(line.number_to_point(10)).toEqual([2, 0, 0]);
    expect(line.number_to_point(1000)[0]).toBeCloseTo(6);
    expect(line.point_to_number([4, 0, 0])).toBeCloseTo(100);
    expect(line.getStart()).toEqual([0, 0, 0]);
    expect(line.getEnd()[0]).toBeCloseTo(6);
  });

  it("builds logarithmic custom labels and scaled number-line labels", () => {
    const scaling = new LogBase(10);
    const labels = scaling.get_custom_labels([1, 10, 100], 0, { font_size: 20 });
    const line = new NumberLine([0, 2, 1], 4, {
      scaling,
      include_numbers: true
    });

    expect(labels).toHaveLength(3);
    expect(labels.every((label) => label instanceof MathTex)).toBe(true);
    expect(labels.map((label) => label.get_tex_string())).toEqual(["10^{0}", "10^{1}", "10^{2}"]);
    expect(line.getSubmobjects().filter((mobject) => mobject instanceof MathTex)).toHaveLength(3);
  });

  it("keeps scaled number lines deterministic in scene rendering", () => {
    const scene = new Scene().add(new NumberLine([0, 3, 1], 6, {
      scaling: new LogBase(10),
      include_numbers: true
    })).wait(1);

    expect(scene.frameAt(0.5)).toEqual(scene.frameAt(0.5));
  });
});
