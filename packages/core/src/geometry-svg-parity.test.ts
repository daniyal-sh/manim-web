import { describe, expect, it } from "vitest";
import {
  Arc,
  ArcBrace,
  Brace,
  BraceBetweenPoints,
  LabeledPolygram,
  Line,
  Scene,
  TangentialArc,
  Text,
  Transform,
  VMobjectFromSVGPath
} from "./index.js";

describe("geometry and SVG public-class parity", () => {
  it("constructs tangent arcs for all four line corners", () => {
    const horizontal = new Line([-3, 0, 0], [3, 0, 0]);
    const vertical = new Line([0, -3, 0], [0, 3, 0]);
    const arcs = [
      new TangentialArc(horizontal, vertical, 1, [1, 1]),
      new TangentialArc(horizontal, vertical, 1, [1, -1]),
      new TangentialArc(horizontal, vertical, 1, [-1, 1]),
      new TangentialArc(horizontal, vertical, 1, [-1, -1])
    ];

    expect(arcs.map((arc) => arc.get_intersection())).toEqual(Array(4).fill([0, 0, 0]));
    for (const arc of arcs) {
      const [first, second] = arc.get_tangent_points();
      expect(Math.hypot(first[0], first[1])).toBeCloseTo(1);
      expect(Math.hypot(second[0], second[1])).toBeCloseTo(1);
      expect(arc.getRadius()).toBeCloseTo(1);
    }
    expect(new Set(arcs.map((arc) => arc.getStart().join(","))).size).toBe(2);
    expect(() => new TangentialArc(horizontal, new Line([-3, 1, 0], [3, 1, 0]), 1)).toThrow("intersecting");
  });

  it("wraps braces around arc midpoints on either side", () => {
    const brace = new Brace(3, 0.4);
    const arc = new Arc(2, 0, Math.PI / 2);
    const outside = new ArcBrace(arc, 1);
    const inside = new ArcBrace(arc, -1);

    expect(brace.get_brace_path().getNumPoints()).toBe(5);
    expect(brace.get_tip()).toEqual([0, 0, 0]);
    expect(brace.get_width_value()).toBe(3);
    expect(brace.get_height_value()).toBe(0.4);
    expect(outside.get_arc()).toBe(arc);
    expect(outside.get_direction()).toBe(1);
    expect(inside.getDirection()).toBe(-1);
    expect(outside.get_arc_midpoint()).toEqual(arc.pointFromProportion(0.5));
    expect(outside.getCenter()).not.toEqual(inside.getCenter());
    expect(outside.getBracePath().getNumPoints()).toBeGreaterThan(3);
  });

  it("creates braces between arbitrary points with Python-Manim accessors", () => {
    const brace = new BraceBetweenPoints([-1, -1, 0], [2, 1, 0]);

    expect(brace.getStart()).toEqual([-1, -1, 0]);
    expect(brace.get_start()).toEqual([-1, -1, 0]);
    expect(brace.getEnd()).toEqual([2, 1, 0]);
    expect(brace.get_end()).toEqual([2, 1, 0]);
    expect(brace.getLength()).toBeCloseTo(Math.sqrt(13));
    expect(brace.get_length()).toBeCloseTo(Math.sqrt(13));
    expect(brace.getAngle()).toBeCloseTo(Math.atan2(2, 3));
    expect(brace.get_angle()).toBeCloseTo(Math.atan2(2, 3));
    expect(brace.get_vector()).toEqual([3, 2, 0]);
    expect(brace.get_midpoint()).toEqual([0.5, 0, 0]);
  });

  it("parses standalone SVG path strings with public options", () => {
    const path = new VMobjectFromSVGPath("M 0 0 L 2 0 L 2 2 Z", {
      should_subdivide_sharp_curves: false,
      should_remove_null_curves: true,
      stroke: "#ff0000"
    });

    expect(path.get_path_string()).toBe("M 0 0 L 2 0 L 2 2 Z");
    expect(path.closed).toBe(true);
    expect(path.getNumPoints()).toBe(3);
    expect(path.stroke).toBe("#ff0000");
    expect(path.shouldRemoveNullCurves).toBe(true);
  });

  it("places labeled polygrams at an interior pole away from holes", () => {
    const outer = [[-3, -2, 0], [3, -2, 0], [3, 2, 0], [-3, 2, 0]] as const;
    const hole = [[-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0]] as const;
    const labeled = new LabeledPolygram([outer, hole], new Text("Region"), {
      precision: 0.15,
      fill: "#123456",
      box_config: { buff: 0.12 },
      frame_config: { stroke: "#ffff00" }
    });

    expect(labeled.radius).toBeGreaterThan(0);
    expect(Math.abs(labeled.pole[0]) > 0.5 || Math.abs(labeled.pole[1]) > 0.5).toBe(true);
    expect(labeled.get_label().getCenter()).toEqual(labeled.get_pole());
    expect(labeled.get_label_box()).toBeDefined();
    expect(labeled.get_label_frame()).toBe(labeled.labelFrame);
    expect(labeled.get_radius()).toBe(labeled.radius);
    expect(labeled.get_precision()).toBe(0.15);
    expect(labeled.labelFrame.stroke).toBe("#ffff00");
  });

  it("renders and transforms the new classes deterministically", () => {
    const path = new VMobjectFromSVGPath("M 0 0 C 1 0 1 1 2 1");
    const target = path.copy().shift([2, 1, 0]);
    const scene = new Scene()
      .add(path, new ArcBrace(new Arc(1, 0, Math.PI)))
      .play(new Transform(path, target), { run_time: 1 });

    expect(scene.frameAt(0.5)).toEqual(scene.frameAt(0.5));
    expect(scene.frameAt(0.5).commands.length).toBeGreaterThan(1);
  });
});
