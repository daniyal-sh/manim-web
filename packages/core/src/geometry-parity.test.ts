import { describe, expect, it } from "vitest";
import { Difference, Exclusion, Intersection, Polygon, Scene, Square, SVGMobject, Union } from "./index.js";

describe("boolean geometry mobjects", () => {
  it("keeps boolean operands available through Manim-style accessors", () => {
    const a = new Square(2);
    const b = new Square(2).shift([1, 0, 0]);
    const union = new Union(a, b);
    const difference = new Difference(a, b);
    const exclusion = new Exclusion(a, b);

    expect(union.get_input_mobjects()).toHaveLength(2);
    expect(difference.get_subject().points).toEqual(a.points);
    expect(difference.get_subtractors()).toHaveLength(1);
    expect(exclusion.get_input_mobjects()).toHaveLength(2);
    expect(exclusion.get_parts()).toHaveLength(2);
  });

  it("computes union outlines and areas for overlapping polygon operands", () => {
    const a = new Square(2, { fill: "#58c4dd", stroke: "#ffffff" });
    const b = new Square(2).shift([1, 0, 0]);
    const union = new Union(a, b, { fill: "#83c167", stroke: "#ffd166", strokeWidth: 2 });
    const outline = union.get_outline();

    expect(union.get_parts()).toHaveLength(1);
    expect(outline.closed).toBe(true);
    expect(outline.fill).toBe("#83c167");
    expect(outline.stroke).toBe("#ffd166");
    expect(outline.strokeWidth).toBe(2);
    expect(outline.getBoundingBox().width).toBeCloseTo(3);
    expect(outline.getBoundingBox().height).toBeCloseTo(2);
    expect(union.get_area()).toBeCloseTo(6);

    outline.shift([10, 0, 0]);
    expect(union.getOutline().getBoundingBox().width).toBeCloseTo(3);
  });

  it("clips convex polygon intersections and reports area", () => {
    const a = new Square(2);
    const b = new Square(2).shift([1, 0, 0]);
    const intersection = new Intersection(a, b);

    expect(intersection.closed).toBe(true);
    expect(intersection.points.length).toBeGreaterThanOrEqual(4);
    expect(intersection.getBoundingBox().width).toBeCloseTo(1);
    expect(intersection.get_area()).toBeCloseTo(2);
    expect(intersection.get_input_mobjects()).toHaveLength(2);
  });

  it("clips intersections through multiple convex operands", () => {
    const a = new Square(2);
    const b = new Square(2).shift([0.5, 0, 0]);
    const c = new Square(2).shift([0, 0.5, 0]);
    const intersection = new Intersection(a, b, c, { fill: "#58c4dd", stroke: "#ffffff" });

    expect(intersection.closed).toBe(true);
    expect(intersection.fill).toBe("#58c4dd");
    expect(intersection.getBoundingBox().width).toBeCloseTo(1.5);
    expect(intersection.getBoundingBox().height).toBeCloseTo(1.5);
    expect(intersection.getArea()).toBeCloseTo(2.25);
  });

  it("preserves concave union boundaries instead of replacing them with a convex hull", () => {
    const horizontal = new Square(2).scale([2, 0.5, 1]);
    const vertical = new Square(2).scale([0.5, 2, 1]);
    const union = new Union(horizontal, vertical);

    expect(union.get_area()).toBeCloseTo(7);
    expect(union.points.length).toBeGreaterThan(4);
    expect(union.get_outline().points.length).toBeGreaterThan(4);
  });

  it("represents difference holes and emits them in renderer-neutral path commands", () => {
    const outer = new Square(4, { fill: "#58c4dd" });
    const inner = new Square(2);
    const difference = new Difference(outer, inner);
    const command = difference.toRenderCommands().find((item) => item.type === "path" && item.id === difference.id);

    expect(difference.get_area()).toBeCloseTo(12);
    expect(difference.get_holes()).toHaveLength(1);
    expect(command?.type === "path" ? command.holes : []).toHaveLength(1);
  });

  it("preserves disconnected boolean result components", () => {
    const left = new Square(1).shift([-2, 0, 0]);
    const right = new Square(1).shift([2, 0, 0]);
    const union = new Union(left, right);

    expect(union.get_parts()).toHaveLength(2);
    expect(union.submobjects).toHaveLength(1);
    expect(union.get_area()).toBeCloseTo(2);
    expect(union.toRenderCommands().filter((command) => command.type === "path")).toHaveLength(2);
  });

  it("keeps boolean result accessors and areas aligned after transforms", () => {
    const union = new Union(new Square(1).shift([-2, 0, 0]), new Square(1).shift([2, 0, 0]));
    union.scale(2).shift([1, 3, 0]);
    const parts = union.get_parts();

    expect(union.get_area()).toBeCloseTo(8);
    expect(parts).toHaveLength(2);
    expect(parts[0]!.getCenter()[1]).toBeCloseTo(3);
    expect(parts[1]!.getCenter()[1]).toBeCloseTo(3);
    expect(Math.abs(parts[0]!.getCenter()[0] - parts[1]!.getCenter()[0])).toBeCloseTo(8);
  });

  it("clips concave polygon intersections and keeps holes camera-transformable", () => {
    const concave = new Polygon([[-2, -2, 0], [2, -2, 0], [2, -1, 0], [-1, -1, 0], [-1, 2, 0], [-2, 2, 0]]);
    const clip = new Square(3);
    const intersection = new Intersection(concave, clip);
    const ring = new Difference(new Square(4), new Square(2));
    const scene = new Scene().add(ring);
    scene.camera.frame.scale(0.5);
    const command = scene.currentFrame().commands.find((item) => item.type === "path" && item.id === ring.id);

    expect(intersection.get_area()).toBeCloseTo(2.75);
    expect(intersection.points.length).toBeGreaterThan(4);
    expect(command?.type === "path" ? command.holes : []).toHaveLength(1);
  });
});

describe("SVG elliptical arcs", () => {
  it("samples A/a path commands into VMobject points", () => {
    const svg = new SVGMobject(`<svg><path d="M 0 0 A 1 1 0 0 1 2 0" stroke="#fff" fill="none" /></svg>`);
    const path = svg.submobjects[0];

    expect(path?.toRenderCommands()[0]?.type).toBe("path");
    expect(path && "points" in path ? path.points.length : 0).toBeGreaterThan(8);
  });
});
