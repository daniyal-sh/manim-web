import { describe, expect, it } from "vitest";
import {
  Mobject1D,
  Mobject2D,
  PGroup,
  PMobject,
  Point,
  PointCloudDot,
  Scene,
  Square,
  Transform,
  VectorizedPoint
} from "./index.js";

describe("point-cloud mobjects", () => {
  it("adds, colors, filters, sorts, and thins points with aligned attributes", () => {
    const cloud = new PMobject({ color: "#ff0000", stroke_width: 6 })
      .add_points([[2, 0, 0], [-1, 0, 0], [1, 0, 0], [0, 0, 0]])
      .setColorByGradient("#ff0000", "#0000ff")
      .sort_points()
      .filter_out((point) => point[0] < 0)
      .thin_out(2);

    expect(cloud.get_stroke_width()).toBe(6);
    expect(cloud.points).toEqual([[0, 0, 0], [2, 0, 0]]);
    expect(cloud.pointColors).toHaveLength(2);
    expect(cloud.pointAlphas).toHaveLength(2);
    expect(cloud.get_all_rgbas()).toHaveLength(2);
  });

  it("supports one-dimensional lines, point objects, and vectorized points", () => {
    const line = new Mobject1D(4).add_line([0, 0, 0], [1, 0, 0], "#00ff00");
    const point = new Point([2, 3, 0], { color: "#ffffff" });
    const vectorized = new VectorizedPoint([1, -1, 0]);

    expect(line.points).toHaveLength(4);
    expect(line.pointColors.every((color) => color === "#00ff00")).toBe(true);
    expect(point.get_location()).toEqual([2, 3, 0]);
    point.shift([1, -1, 0]);
    expect(point.getLocation()).toEqual([3, 2, 0]);
    expect(vectorized.get_location()).toEqual([1, -1, 0]);
    expect(new Mobject2D(20).epsilon).toBeCloseTo(0.05);
  });

  it("generates discs, partial clouds, and validates point groups", () => {
    const cloud = new PointCloudDot({ radius: 0.5, density: 10, color: "#ffff00" });
    const partial = new PMobject().pointwise_become_partial(cloud, 0.25, 0.75);
    const group = new PGroup(cloud, partial);

    expect(cloud.points.length).toBeGreaterThan(20);
    expect(partial.points.length).toBeGreaterThan(0);
    expect(partial.points.length).toBeLessThan(cloud.points.length);
    expect(group.getSubmobjects()).toHaveLength(2);
    expect(() => group.add(new Square())).toThrow("PMobject");
  });

  it("ingests submobjects and emits renderer-neutral point commands", () => {
    const left = new PMobject({ color: "#ff0000" }).addPoints([[-1, 0, 0]]);
    const right = new PMobject({ color: "#0000ff" }).addPoints([[1, 0, 0]], undefined, "#0000ff", 0.5);
    const group = new PGroup(left, right).ingest_submobjects();
    const command = group.toRenderCommands()[0];

    expect(group.getSubmobjects()).toHaveLength(0);
    expect(group.points).toHaveLength(2);
    expect(command).toMatchObject({
      type: "points",
      colors: ["#ff0000", "#0000ff"],
      alphas: [1, 0.5]
    });
  });

  it("interpolates point positions, colors, alpha, and size through transforms", () => {
    const source = new PMobject({ strokeWidth: 2 }).addPoints([[0, 0, 0]], undefined, "#ff0000", 0.2);
    const target = new PMobject({ strokeWidth: 10 }).addPoints([[2, 4, 0]], undefined, "#0000ff", 1);
    const animated = source.copy();

    animated.interpolate(source, target, 0.5);

    expect(animated.points[0]).toEqual([1, 2, 0]);
    expect(animated.pointAlphas[0]).toBeCloseTo(0.6);
    expect(animated.strokeWidth).toBeCloseTo(6);
    expect(animated.pointColors[0]).not.toBe("#ff0000");
    expect(animated.pointColors[0]).not.toBe("#0000ff");
  });

  it("applies pointwise functions to every point after existing transforms", () => {
    const cloud = new PMobject().addPoints([[0, 0, 0], [1, 0, 0]]).shift([2, 1, 0]).scale(2);

    cloud.apply_function(([x, y, z]) => [x + y, y * 3, z]);

    expect(cloud.points).toEqual([[3, 3, 0], [5, 3, 0]]);
    expect(cloud.position).toEqual([0, 0, 0]);
    expect(cloud.scaleFactors).toEqual([1, 1, 1]);
  });

  it("renders point-cloud transforms deterministically in scenes", () => {
    const scene = new Scene();
    const source = new PMobject({ color: "#ff0000" }).addPoints([[-1, 0, 0], [0, 0, 0]]);
    const target = new PMobject({ color: "#0000ff" }).addPoints([[1, 1, 0], [2, 1, 0]]);
    scene.add(source).play(new Transform(source, target), { run_time: 1 });

    const frame = scene.frameAt(0.5);
    expect(frame.commands[0]?.type).toBe("points");
    expect(scene.frameAt(0.5)).toEqual(frame);
  });
});
