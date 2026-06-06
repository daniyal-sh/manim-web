import { describe, expect, it } from "vitest";
import { Axes, ComplexPlane, CoordinateSystem, NumberPlane, PolarPlane, Scene, ThreeDAxes } from "./index.js";

describe("CoordinateSystem hierarchy", () => {
  it("provides a shared public base for 2D and 3D coordinate systems", () => {
    const systems = [new Axes(), new NumberPlane(), new PolarPlane(), new ComplexPlane(), new ThreeDAxes()];

    expect(systems.every((system) => system instanceof CoordinateSystem)).toBe(true);
    expect(systems.map((system) => system.get_dimension())).toEqual([2, 2, 2, 2, 3]);
    expect(systems[0]?.get_ranges()).toHaveLength(2);
    expect(systems[4]?.get_ranges()).toHaveLength(3);
  });

  it("maps coordinates through shifted, scaled, and rotated 2D systems", () => {
    const axes = new Axes([-2, 2, 1], [-2, 2, 1], { x_length: 4, y_length: 4 })
      .scale(2)
      .rotate(Math.PI / 2)
      .shift([3, -1, 0]);

    const point = axes.c2p(1, 0);

    expect(point[0]).toBeCloseTo(3);
    expect(point[1]).toBeCloseTo(1);
    expect(axes.p2c(point)).toEqual([1, 0]);
    expect(axes.get_origin()).toEqual([3, -1, 0]);
  });

  it("keeps NumberPlane graph helpers aligned after transformations", () => {
    const plane = new NumberPlane([-2, 2, 1], [-2, 2, 1]).shift([2, 1, 0]);
    const graph = plane.plot((x) => x * x);

    expect(plane.input_to_graph_point(1, graph)).toEqual(plane.c2p(1, 1));
    expect(plane.point_to_coords(plane.c2p(-1, 2))).toEqual([-1, 2]);
  });

  it("renders transformed coordinate systems deterministically", () => {
    const axes = new Axes().rotate(Math.PI / 6).shift([1, 0, 0]);
    const scene = new Scene().add(axes, axes.plot(Math.sin));

    expect(scene.currentFrame()).toEqual(scene.currentFrame());
    expect(scene.currentFrame().commands.length).toBeGreaterThan(2);
  });
});
