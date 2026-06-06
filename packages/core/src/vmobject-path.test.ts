import { describe, expect, it } from "vitest";
import { AnnularSector, Circle, CurvesAsSubmobjects, DashedVMobject, Elbow, Line, Transform, VMobject } from "./index.js";

describe("VMobject path utilities", () => {
  it("exposes Manim-style point accessors and corner builders", () => {
    const path = new VMobject()
      .setPointsAsCorners([
        [0, 0, 0],
        [1, 0, 0]
      ])
      .addPointsAsCorners([
        [1, 1, 0],
        [0, 1, 0]
      ]);
    const extra = new VMobject().setPointsAsCorners([
      [0, 2, 0],
      [1, 2, 0]
    ]);

    path.appendVectorizedMobject(extra);

    expect(path.getPoints()).toEqual([
      [0, 0, 0],
      [1, 0, 0],
      [1, 1, 0],
      [0, 1, 0],
      [0, 2, 0],
      [1, 2, 0]
    ]);
    expect(path.shift([1, 0, 0]).getTransformedPoints()[0]).toEqual([1, 0, 0]);
    path.shift([-1, 0, 0]);
    expect(path.getStart()).toEqual([0, 0, 0]);
    expect(path.getEnd()).toEqual([1, 2, 0]);
    expect(path.getFirstPoint()).toEqual([0, 0, 0]);
    expect(path.getLastPoint()).toEqual([1, 2, 0]);
    expect(path.getNthCurvePoints(0)).toHaveLength(4);
    expect(path.getCurvePoints(0)).toEqual(path.getNthCurvePoints(0));
    expect(path.getNumCurves()).toBe(2);

    path.clearPoints();
    expect(path.points).toHaveLength(0);
    expect(path.closed).toBe(false);
  });

  it("builds sampled cubic, quadratic, and smooth curves", () => {
    const path = new VMobject()
      .startNewPath([0, 0, 0])
      .addCubicBezierCurveTo([0, 1, 0], [1, 1, 0], [1, 0, 0], 4)
      .addQuadraticBezierCurveTo([2, -1, 0], [3, 0, 0], 4)
      .addSmoothCubicCurveTo([4, 1, 0], [5, 0, 0], 4);

    expect(path.points).toHaveLength(13);
    expect(path.points.at(-1)).toEqual([5, 0, 0]);
    expect(path.getArcLength()).toBeGreaterThan(5);
  });

  it("samples points and partial subcurves by arc-length proportion", () => {
    const line = new Line([0, 0, 0], [4, 0, 0]);
    const partial = line.getSubcurve(0.25, 0.75);
    const shifted = new VMobject()
      .setPoints([
        [0, 0, 0],
        [4, 0, 0]
      ])
      .shift([1, 2, 0]);
    const shiftedPartial = shifted.getSubcurve(0.25, 0.75);

    expect(line.pointFromProportion(0.5)).toEqual([2, 0, 0]);
    expect(partial.points[0]).toEqual([1, 0, 0]);
    expect(partial.points.at(-1)).toEqual([3, 0, 0]);
    expect(partial.getArcLength()).toBeCloseTo(2);
    expect(shifted.pointFromProportion(0.5)).toEqual([3, 2, 0]);
    expect(shifted.getPointFromProportion(0.25)).toEqual([2, 2, 0]);
    expect(shifted.getLocalPointFromProportion(0.5)).toEqual([2, 0, 0]);
    expect(shiftedPartial.points).toEqual([
      [1, 0, 0],
      [3, 0, 0]
    ]);
  });

  it("exposes anchor, segment, boundary, and point mobject helpers", () => {
    const path = new VMobject({ fill: "#112233", stroke: "#abcdef", strokeWidth: 3, opacity: 0.75 }).setPointsAsCorners([
      [0, 0, 0],
      [2, 0, 0],
      [2, 1, 0]
    ]);
    const closed = path.copy().closePath();
    const shifted = path.copy().shift([1, 1, 0]);
    const pointMobject = path.getPointMobject([5, 6, 0]);

    expect(path.getAnchors()).toEqual(path.getPoints());
    expect(path.getStartAnchors()).toEqual([
      [0, 0, 0],
      [2, 0, 0]
    ]);
    expect(path.getEndAnchors()).toEqual([
      [2, 0, 0],
      [2, 1, 0]
    ]);
    expect(path.getSegments()).toEqual([
      [
        [0, 0, 0],
        [2, 0, 0]
      ],
      [
        [2, 0, 0],
        [2, 1, 0]
      ]
    ]);
    expect(closed.getSegments().at(-1)).toEqual([
      [2, 1, 0],
      [0, 0, 0]
    ]);
    expect(shifted.getPointsDefiningBoundary()[0]).toEqual([1, 1, 0]);
    expect(pointMobject.points).toEqual([[5, 6, 0]]);
    expect(pointMobject.fill).toBe("#112233");
    expect(pointMobject.stroke).toBe("#abcdef");
    expect(pointMobject.strokeWidth).toBe(3);
    expect(pointMobject.opacity).toBeCloseTo(0.75);
  });

  it("supports reverse partials and pointwise partial mutation", () => {
    const line = new Line([0, 0, 0], [4, 0, 0]);
    const reversed = line.getSubcurve(0.75, 0.25);
    const target = new VMobject().pointwiseBecomePartial(line, 0.25, 0.5);

    expect(reversed.points[0]).toEqual([3, 0, 0]);
    expect(reversed.points.at(-1)).toEqual([1, 0, 0]);
    expect(target.points[0]).toEqual([1, 0, 0]);
    expect(target.points.at(-1)).toEqual([2, 0, 0]);
  });

  it("resamples and aligns paths for smoother transforms", () => {
    const short = new VMobject().setPoints([
      [0, 0, 0],
      [1, 0, 0]
    ]);
    const long = new VMobject().setPoints([
      [0, 0, 0],
      [1, 0, 0],
      [1, 1, 0],
      [0, 1, 0]
    ]);

    short.alignPointsWith(long);

    expect(short.points).toHaveLength(4);
    expect(long.points).toHaveLength(4);

    const transform = new Transform(short, long);
    transform.begin();
    transform.interpolate(0.5);

    expect(short.points).toHaveLength(4);
  });

  it("offers smoothing and jagged compatibility hooks", () => {
    const path = new VMobject().setPointsAsCorners([
      [0, 0, 0],
      [1, 3, 0],
      [2, 0, 0]
    ]);

    path.makeSmooth();

    expect(path.points[1]?.[1]).toBeCloseTo(1);
    expect(path.makeJagged()).toBe(path);
  });

  it("splits vector paths into curve and dash submobjects", () => {
    const path = new VMobject({ stroke: "#ff0000", strokeWidth: 3 })
      .setPointsAsCorners([
        [0, 0, 0],
        [2, 0, 0],
        [2, 2, 0]
      ])
      .shift([1, 0, 0]);
    const curves = new CurvesAsSubmobjects(path);
    const dashed = new DashedVMobject(path, { num_dashes: 4, dashed_ratio: 0.5 });

    expect(curves.submobjects).toHaveLength(2);
    expect((curves.submobjects[0] as VMobject).points[0]).toEqual([1, 0, 0]);
    expect((curves.submobjects[0] as VMobject).stroke).toBe("#ff0000");
    expect((curves.submobjects[0] as VMobject).strokeWidth).toBe(3);
    expect(dashed.submobjects).toHaveLength(4);
    expect((dashed.submobjects[0] as VMobject).getArcLength()).toBeGreaterThan(0);
    expect((dashed.submobjects[0] as VMobject).points[0]).toEqual([1, 0, 0]);
  });

  it("exposes Python-Manim snake_case aliases for vector paths and styles", () => {
    const path = new VMobject()
      .set_points_as_corners([
        [0, 0, 0],
        [2, 0, 0]
      ])
      .add_points_as_corners([[2, 2, 0]])
      .set_fill("#123456", 0.25)
      .set_stroke("#abcdef", 5, 0.75);
    const extra = new VMobject().start_new_path([3, 0, 0]).add_line_to([4, 0, 0]);
    const partial = new VMobject().pointwise_become_partial(path, 0, 0.5);

    path.append_vectorized_mobject(extra);

    expect(path.get_points()).toHaveLength(5);
    expect(path.get_anchors()).toEqual(path.get_points());
    expect(path.get_start()).toEqual([0, 0, 0]);
    expect(path.get_end()).toEqual([4, 0, 0]);
    expect(path.get_first_point()).toEqual(path.get_start());
    expect(path.get_last_point()).toEqual(path.get_end());
    expect(path.get_nth_curve_points(0)).toHaveLength(4);
    expect(path.get_curve_points(0)).toEqual(path.get_nth_curve_points(0));
    expect(path.get_num_curves()).toBeGreaterThan(0);
    expect(path.get_arc_length()).toBeGreaterThan(4);
    expect(path.point_from_proportion(0.5)[0]).toBeGreaterThan(1);
    expect(path.get_point_from_proportion(0.5)).toEqual(path.point_from_proportion(0.5));
    expect(path.get_local_point_from_proportion(0)[0]).toBe(0);
    expect(path.get_subcurve(0, 0.5).points.length).toBeGreaterThan(0);
    expect(partial.points.length).toBeGreaterThan(0);

    path.close_path().make_jagged().make_smooth();
    expect(path.closed).toBe(true);
    expect(path.get_fill_color()).toBe("#123456");
    expect(path.get_fill_opacity()).toBeCloseTo(0.25);
    expect(path.get_stroke_color()).toBe("#abcdef");
    expect(path.get_stroke_width()).toBe(5);
    expect(path.get_stroke_opacity()).toBeCloseTo(0.75);
    expect(path.get_style()).toMatchObject({ fill: "#123456", stroke: "#abcdef", strokeWidth: 5 });

    path.set_fill_color("#111111").set_fill_opacity(0.5).set_stroke_color("#222222").set_stroke_width(2).set_stroke_opacity(0.4);
    expect(path.get_fill_color()).toBe("#111111");
    expect(path.get_stroke_color()).toBe("#222222");
    expect(path.get_stroke_width()).toBe(2);
    expect(path.get_stroke_opacity()).toBeCloseTo(0.4);

    path.set_style({ fill: "#333333", stroke: "#444444", strokeWidth: 6, opacity: 0.6 });
    expect(path.get_fill_color()).toBe("#333333");
    expect(path.get_stroke_color()).toBe("#444444");
    expect(path.get_stroke_width()).toBe(6);

    const styled = new VMobject({ fill: "#101010", stroke: "#202020", stroke_width: 7, fill_opacity: 0.35, stroke_opacity: 0.65 });
    expect(styled.get_fill_color()).toBe("#101010");
    expect(styled.get_fill_opacity()).toBeCloseTo(0.35);
    expect(styled.get_stroke_color()).toBe("#202020");
    expect(styled.get_stroke_width()).toBe(7);
    expect(styled.get_stroke_opacity()).toBeCloseTo(0.65);

    styled.set_style({ stroke_width: 3, fill_opacity: 0.2, stroke_opacity: 0.4 });
    expect(styled.get_fill_opacity()).toBeCloseTo(0.2);
    expect(styled.get_stroke_width()).toBe(3);
    expect(styled.get_stroke_opacity()).toBeCloseTo(0.4);

    const circle = new Circle(1, { stroke_width: 9, stroke_opacity: 0.55 });
    const elbow = new Elbow(0.4, 0, { stroke_width: 8, stroke_opacity: 0.45 });
    const sector = new AnnularSector(0.2, 0.8, 0, Math.PI / 2, { fill: "#334455", fill_opacity: 0.3, stroke_width: 2, stroke_opacity: 0.7 });
    expect(circle.get_stroke_width()).toBe(9);
    expect(circle.get_stroke_opacity()).toBeCloseTo(0.55);
    expect(elbow.get_stroke_width()).toBe(8);
    expect(elbow.get_stroke_opacity()).toBeCloseTo(0.45);
    expect(sector.get_fill_color()).toBe("#334455");
    expect(sector.get_fill_opacity()).toBeCloseTo(0.3);
    expect(sector.get_stroke_width()).toBe(2);
    expect(sector.get_stroke_opacity()).toBeCloseTo(0.7);

    const a = new VMobject().set_points([[0, 0, 0], [1, 0, 0]]);
    const b = new VMobject().set_points([[0, 0, 0], [0, 1, 0], [1, 1, 0]]);
    a.align_points_with(b);
    expect(a.points).toHaveLength(b.points.length);
    a.resample_points(5);
    expect(a.points).toHaveLength(5);
  });
});
