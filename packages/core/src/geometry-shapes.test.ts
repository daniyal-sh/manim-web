import { describe, expect, it } from "vitest";
import {
  Angle,
  AnnotationDot,
  AnnularSector,
  Annulus,
  Arc,
  ArcBetweenPoints,
  ArcPolygon,
  ArcPolygonFromArcs,
  Arrow,
  Circle,
  CubicBezier,
  CurvedArrow,
  CurvedDoubleArrow,
  CurveTangentLine,
  DashedLine,
  DoubleArrow,
  Elbow,
  Ellipse,
  Line,
  LabeledDot,
  NormalLine,
  Polygon,
  Point,
  Polygram,
  RegularPolygon,
  RegularPolygram,
  RightAngle,
  RoundedRectangle,
  Sector,
  Star,
  Vector
} from "./index.js";

describe("expanded geometry primitives", () => {
  it("provides line accessors and mutators", () => {
    const line = new Line([0, 0, 0], [3, 4, 0]);

    expect(line.getStart()).toEqual([0, 0, 0]);
    expect(line.getEnd()).toEqual([3, 4, 0]);
    expect(line.getStartAndEnd()).toEqual([
      [0, 0, 0],
      [3, 4, 0]
    ]);
    expect(line.getMidpoint()).toEqual([1.5, 2, 0]);
    expect(line.getVector()).toEqual([3, 4, 0]);
    expect(line.getLength()).toBeCloseTo(5);
    expect(line.getSlope()).toBeCloseTo(4 / 3);
    expect(line.pointFromProportion(0.5)).toEqual([1.5, 2, 0]);
    expect(line.getUnitVector()[0]).toBeCloseTo(0.6);
    expect(line.getUnitVector()[1]).toBeCloseTo(0.8);
    expect(line.getProjection([3, 0, 0])[0]).toBeCloseTo(1.08);

    line.setLength(10);
    expect(line.getLength()).toBeCloseTo(10);

    line.setAngle(0);
    expect(line.getEnd()[1]).toBeCloseTo(0);
    expect(line.getLength()).toBeCloseTo(10);

    line.setStart([1, 1, 0]).setEnd([4, 1, 0]);
    expect(line.getLength()).toBeCloseTo(3);

    line.putStartAndEndOn([0, 0, 0], [0, 2, 0]);
    expect(line.getAngle()).toBeCloseTo(Math.PI / 2);
    expect(line.getAngleOfTangent(0.25)).toBeCloseTo(Math.PI / 2);
    expect(line.getSlope()).toBe(Infinity);

    line.setPointsByEnds([1, 0, 0], [3, 0, 0]);
    expect(line.getStart()).toEqual([1, 0, 0]);
    expect(line.getEnd()).toEqual([3, 0, 0]);

    line.shift([2, 1, 0]);
    expect(line.getStart()).toEqual([3, 1, 0]);
    expect(line.getEnd()).toEqual([5, 1, 0]);

    line.putStartAndEndOn([-1, -1, 0], [1, -1, 0]);
    expect(line.getStart()).toEqual([-1, -1, 0]);
    expect(line.getEnd()).toEqual([1, -1, 0]);
  });

  it("exposes Manim-style snake_case geometry aliases", () => {
    const line = new Line([0, 0, 0], [3, 4, 0]);

    expect(line.get_start()).toEqual(line.getStart());
    expect(line.get_end()).toEqual(line.getEnd());
    expect(line.get_start_and_end()).toEqual(line.getStartAndEnd());
    expect(line.get_midpoint()).toEqual([1.5, 2, 0]);
    expect(line.get_vector()).toEqual([3, 4, 0]);
    expect(line.get_length()).toBeCloseTo(5);
    expect(line.get_angle()).toBeCloseTo(line.getAngle());
    expect(line.get_slope()).toBeCloseTo(4 / 3);
    expect(line.point_from_proportion(0.25)).toEqual([0.75, 1, 0]);
    expect(line.get_unit_vector()[0]).toBeCloseTo(0.6);
    expect(line.get_projection([3, 0, 0])[0]).toBeCloseTo(1.08);
    expect(line.get_angle_of_tangent(0.4)).toBeCloseTo(line.getAngle());
    expect(line.set_length(10).get_length()).toBeCloseTo(10);
    expect(line.set_angle(0).get_end()[1]).toBeCloseTo(0);
    expect(line.set_start([1, 0, 0]).get_start()).toEqual([1, 0, 0]);
    expect(line.set_end([4, 0, 0]).get_end()).toEqual([4, 0, 0]);
    expect(line.put_start_and_end_on([0, 0, 0], [0, 2, 0]).get_angle()).toBeCloseTo(Math.PI / 2);
    expect(line.set_points_by_ends([1, 1, 0], [2, 1, 0]).get_start_and_end()).toEqual([
      [1, 1, 0],
      [2, 1, 0]
    ]);

    const bezier = new CubicBezier([0, 0, 0], [1, 2, 0], [2, 2, 0], [3, 0, 0], { samples: 8 });
    expect(bezier.get_start()).toEqual(bezier.getStart());
    expect(bezier.get_end()).toEqual(bezier.getEnd());
    expect(bezier.get_control_points()).toEqual(bezier.getControlPoints());

    const arrow = new Arrow([0, 0, 0], [2, 0, 0]);
    expect(arrow.get_shaft()).toBe(arrow.getShaft());
    expect(arrow.get_tip()).toBe(arrow.getTip());
    expect(arrow.get_start()).toEqual([0, 0, 0]);
    expect(arrow.get_end()).toEqual([2, 0, 0]);
    expect(arrow.get_vector()).toEqual([2, 0, 0]);
    expect(arrow.get_unit_vector()).toEqual([1, 0, 0]);
    expect(arrow.get_length()).toBeCloseTo(2);
    expect(arrow.get_angle()).toBeCloseTo(0);
    expect(arrow.get_slope()).toBeCloseTo(0);
    expect(arrow.point_from_proportion(0.5)).toEqual([1, 0, 0]);
    expect(arrow.get_projection([1, 2, 0])).toEqual([1, 0, 0]);
    expect(arrow.set_length(3).get_length()).toBeCloseTo(3);
    expect(arrow.set_angle(Math.PI / 2).get_end()[1]).toBeCloseTo(3);
    expect(arrow.set_start([1, 1, 0]).get_start()).toEqual([1, 1, 0]);
    expect(arrow.set_end([1, 4, 0]).get_end()).toEqual([1, 4, 0]);
    expect(arrow.put_start_and_end_on([-1, 0, 0], [1, 0, 0]).get_start()).toEqual([-1, 0, 0]);

    const doubleArrow = new DoubleArrow([-1, 0, 0], [1, 0, 0]);
    expect(doubleArrow.get_start()).toEqual([-1, 0, 0]);
    expect(doubleArrow.get_end()).toEqual([1, 0, 0]);
    expect(doubleArrow.get_vector()).toEqual([2, 0, 0]);
    expect(doubleArrow.get_unit_vector()).toEqual([1, 0, 0]);
    expect(doubleArrow.get_length()).toBeCloseTo(2);
    expect(doubleArrow.get_angle()).toBeCloseTo(0);
    expect(doubleArrow.get_slope()).toBeCloseTo(0);
    expect(doubleArrow.point_from_proportion(0.75)).toEqual([0.5, 0, 0]);
    expect(doubleArrow.get_projection([0.5, 2, 0])).toEqual([0.5, 0, 0]);
    expect(doubleArrow.set_start([0, 0, 0]).get_start()).toEqual([0, 0, 0]);
    expect(doubleArrow.set_end([0, 3, 0]).get_end()).toEqual([0, 3, 0]);
    expect(doubleArrow.put_start_and_end_on([2, 0, 0], [2, 2, 0]).get_angle()).toBeCloseTo(Math.PI / 2);

    const polygon = new Polygon([
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0]
    ]).shift([1, 0, 0]);
    expect(polygon.get_vertices()).toEqual(polygon.getVertices());

    const polygram = new Polygram([
      [
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0]
      ],
      [
        [2, 0, 0],
        [3, 0, 0],
        [2, 1, 0]
      ]
    ]);
    expect(polygram.get_vertices()).toEqual(polygram.getVertices());
    expect(polygram.get_vertex_groups()).toEqual(polygram.getVertexGroups());

    const circle = new Circle(2).shift([1, 1, 0]);
    expect(circle.get_radius()).toBeCloseTo(2);
    expect(circle.get_diameter()).toBeCloseTo(4);
    expect(circle.point_at_angle(0)).toEqual(circle.pointAtAngle(0));
    expect(circle.point_from_angle(Math.PI / 2)).toEqual(circle.pointFromAngle(Math.PI / 2));

    const arc = new Arc(2, 0.25, Math.PI / 2).rotate(0.5);
    expect(arc.get_radius()).toBeCloseTo(2);
    expect(arc.get_start_angle()).toBeCloseTo(0.75);
    expect(arc.get_angle()).toBeCloseTo(Math.PI / 2);
    expect(arc.get_arc_center()).toEqual(arc.getArcCenter());

    const angle = new Angle(new Line([0, 0, 0], [1, 0, 0]), new Line([0, 0, 0], [0, 1, 0]));
    expect(angle.get_value()).toBeCloseTo(Math.PI / 2);
  });

  it("creates vector, double-arrow, dashed, angle, and tangent helpers", () => {
    const vector = new Vector([2, 0, 0]);
    const doubleArrow = new DoubleArrow([-1, 0, 0], [1, 0, 0]);
    const dashed = new DashedLine([0, 0, 0], [2, 0, 0], { dashLength: 0.4, dashedRatio: 0.5 });
    const snakeDashed = new DashedLine([0, 0, 0], [2, 0, 0], { dash_length: 0.5, dashed_ratio: 0.25, stroke_width: 6 });
    const horizontal = new Line([0, 0, 0], [2, 0, 0]);
    const vertical = new Line([0, 0, 0], [0, 2, 0]);
    const angle = new Angle(horizontal, vertical);
    const rightAngle = new RightAngle(horizontal, vertical);
    const curve = new Arc(1, 0, Math.PI);
    const tangent = new CurveTangentLine(curve, 0.5, 2);
    const normal = new NormalLine(curve, 0.5, 2);

    expect(vector.submobjects).toHaveLength(2);
    expect(vector.getStart()).toEqual([0, 0, 0]);
    expect(vector.getEnd()).toEqual([2, 0, 0]);
    expect(vector.getVector()).toEqual([2, 0, 0]);
    expect(vector.getLength()).toBeCloseTo(2);
    expect(vector.getUnitVector()).toEqual([1, 0, 0]);
    expect(vector.getProjection([1, 2, 0])).toEqual([1, 0, 0]);
    expect(vector.getSlope()).toBeCloseTo(0);
    expect(vector.pointFromProportion(0.25)).toEqual([0.5, 0, 0]);
    vector.setAngle(Math.PI / 2).setLength(3);
    expect(vector.getEnd()[0]).toBeCloseTo(0);
    expect(vector.getEnd()[1]).toBeCloseTo(3);
    expect(vector.getSlope()).toBe(Infinity);

    expect(doubleArrow.submobjects).toHaveLength(2);
    expect(doubleArrow.getStart()).toEqual([-1, 0, 0]);
    expect(doubleArrow.getEnd()).toEqual([1, 0, 0]);
    expect(doubleArrow.getLength()).toBeCloseTo(2);
    doubleArrow.putStartAndEndOn([0, 0, 0], [0, 4, 0]);
    expect(doubleArrow.getStart()).toEqual([0, 0, 0]);
    expect(doubleArrow.getEnd()).toEqual([0, 4, 0]);
    expect(doubleArrow.getAngle()).toBeCloseTo(Math.PI / 2);
    expect(doubleArrow.getUnitVector()[1]).toBeCloseTo(1);
    expect(doubleArrow.pointFromProportion(0.5)).toEqual([0, 2, 0]);
    expect(doubleArrow.getProjection([2, 3, 0])).toEqual([0, 3, 0]);
    expect(dashed.submobjects.length).toBeGreaterThan(2);
    expect(snakeDashed.submobjects).toHaveLength(4);
    expect(snakeDashed.submobjects[0]).toMatchObject({ strokeWidth: 6 });
    expect(angle.getValue()).toBeCloseTo(Math.PI / 2);
    expect(rightAngle.submobjects).toHaveLength(1);
    expect(tangent.getLength()).toBeCloseTo(2);
    expect(Math.abs(Math.sin(normal.getAngle() - tangent.getAngle()))).toBeCloseTo(1);
  });

  it("samples arcs and curved polygons", () => {
    const arc = new Arc(2, 0, Math.PI);
    const between = new ArcBetweenPoints([-1, 0, 0], [1, 0, 0], Math.PI / 2);
    const sector = new Sector(2, 0, Math.PI / 2);
    const annular = new AnnularSector(1, 2, 0, Math.PI / 2);
    const annulus = new Annulus(1, 2);

    expect(arc.points[0]).toEqual([2, 0, 0]);
    expect(arc.points.at(-1)?.[0]).toBeCloseTo(-2);
    expect(arc.getRadius()).toBeCloseTo(2);
    expect(arc.getStartAngle()).toBeCloseTo(0);
    expect(arc.getAngle()).toBeCloseTo(Math.PI);
    expect(arc.getArcCenter()[0]).toBeCloseTo(0);
    expect(between.points.length).toBeGreaterThan(2);
    expect(between.getStart()[0]).toBeCloseTo(-1);
    expect(between.getStart()[1]).toBeCloseTo(0);
    expect(between.getEnd()[0]).toBeCloseTo(1);
    expect(between.getEnd()[1]).toBeCloseTo(0);
    expect(sector.closed).toBe(true);
    expect(annular.closed).toBe(true);
    expect(annulus.closed).toBe(true);
    expect(sector.get_inner_radius()).toBe(0);
    expect(sector.get_outer_radius()).toBe(2);
    expect(sector.get_start_angle()).toBeCloseTo(0);
    expect(sector.get_angle()).toBeCloseTo(Math.PI / 2);
    expect(sector.get_area()).toBeCloseTo(Math.PI);
    expect(annular.getInnerRadius()).toBe(1);
    expect(annular.getOuterRadius()).toBe(2);
    expect(annular.getArea()).toBeCloseTo((3 * Math.PI) / 4);
    expect(annulus.get_inner_radius()).toBe(1);
    expect(annulus.get_outer_radius()).toBe(2);
    expect(annulus.get_area()).toBeCloseTo(3 * Math.PI);
    expect(annulus.points.length).toBeGreaterThan(100);
  });

  it("creates arc polygons from vertices and existing arcs", () => {
    const polygon = new ArcPolygon([0, 0, 0], [2, 0, 0], [1, 2, 0], { angle: Math.PI / 3, fill: "#58c4dd" });
    const radiusPolygon = new ArcPolygon([0, 0, 0], [2, 0, 0], [1, 2, 0], { radius: 2 });
    const arcs = [
      new ArcBetweenPoints([0, 0, 0], [2, 0, 0], Math.PI / 3),
      new ArcBetweenPoints([2, 0, 0], [1, 2, 0], Math.PI / 3),
      new ArcBetweenPoints([1, 2, 0], [0, 0, 0], Math.PI / 3)
    ];
    const fromArcs = new ArcPolygonFromArcs(...arcs, { stroke: "#ffca28" });

    expect(polygon.closed).toBe(true);
    expect(polygon.get_arcs()).toHaveLength(3);
    expect(polygon.get_vertices()).toHaveLength(3);
    expect(polygon.points.length).toBeGreaterThan(30);
    expect(radiusPolygon.get_arcs().every((arc) => arc.get_radius() >= 1.99)).toBe(true);
    expect(fromArcs.closed).toBe(true);
    expect(fromArcs.get_arcs()).toHaveLength(3);
    expect(fromArcs.stroke).toBe("#ffca28");

    polygon.scale(2).shift([1, -1, 0]);
    expect(polygon.get_vertices()[0]).toEqual(polygon.getStart());
    expect(polygon.get_arcs()[0]?.getStart()[0]).toBeCloseTo(polygon.getStart()[0]);
    expect(polygon.get_arcs()[0]?.getStart()[1]).toBeCloseTo(polygon.getStart()[1]);
  });

  it("creates tangent-aligned curved arrows and double arrows", () => {
    const arrow = new CurvedArrow([-2, 0, 0], [2, 0, 0], { angle: Math.PI / 2, tip_size: 0.25, stroke: "#58c4dd" });
    const doubleArrow = new CurvedDoubleArrow([-2, 0, 0], [2, 0, 0], { angle: -Math.PI / 2 });

    expect(arrow.submobjects).toHaveLength(2);
    expect(arrow.get_arc()).toBe(arrow.arc);
    expect(arrow.get_tip()).toBe(arrow.tip);
    expect(arrow.get_start()[0]).toBeCloseTo(-2);
    expect(arrow.get_end()[0]).toBeCloseTo(2);
    expect(arrow.tip.fill).toBe("#58c4dd");
    expect(doubleArrow.submobjects).toHaveLength(3);
    expect(doubleArrow.get_start_tip()).toBe(doubleArrow.startTip);
    expect(doubleArrow.get_start_tip().points[0]).toEqual(doubleArrow.arc.getStart());

    arrow.shift([1, 2, 0]).scale(0.5);
    expect(arrow.get_start()[1]).toBeCloseTo(arrow.get_end()[1]);
    expect(arrow.get_end()[0] - arrow.get_start()[0]).toBeCloseTo(2);
  });

  it("creates rounded rectangles and ellipses", () => {
    const rounded = new RoundedRectangle(4, 2, 0.4);
    const ellipse = new Ellipse(6, 2);
    const circle = new Circle(3).shift([1, 2, 0]);
    const polygon = new Polygon([
      [0, 0, 0],
      [1, 0, 0],
      [1, 1, 0]
    ]).shift([1, 0, 0]);

    expect(rounded.closed).toBe(true);
    expect(rounded.points.length).toBeGreaterThan(16);
    expect(rounded.get_corner_radius()).toBeCloseTo(0.4);
    expect(rounded.get_rectangle_width()).toBeCloseTo(4);
    expect(rounded.get_rectangle_height()).toBeCloseTo(2);
    expect(ellipse.getWidth()).toBeCloseTo(6);
    expect(ellipse.getHeight()).toBeCloseTo(2);
    expect(ellipse.get_x_radius()).toBeCloseTo(3);
    expect(ellipse.get_y_radius()).toBeCloseTo(1);
    expect(ellipse.get_area()).toBeCloseTo(3 * Math.PI);
    expect(circle.getRadius()).toBeCloseTo(3);
    expect(circle.getDiameter()).toBeCloseTo(6);
    expect(circle.get_circumference()).toBeCloseTo(6 * Math.PI);
    expect(circle.get_area()).toBeCloseTo(9 * Math.PI);
    expect(circle.pointAtAngle(0)[0]).toBeCloseTo(4);
    expect(circle.pointAtAngle(0)[1]).toBeCloseTo(2);
    expect(circle.pointFromAngle(Math.PI / 2)[1]).toBeCloseTo(5);
    expect(polygon.getVertices()[0]).toEqual([1, 0, 0]);
  });

  it("creates point, annotation-dot, and auto-sized labeled-dot mobjects", () => {
    const location = new Point([2, 3, 0]);
    const annotation = new AnnotationDot([1, -1, 0], 0.2, { fill: "#ff0000", stroke: "#ffffff" });
    const short = new LabeledDot("A", { point: [-2, 0, 0], color: "#58c4dd", label_color: "#000000", font_size: 24 });
    const long = new LabeledDot("velocity", { point: [2, 0, 0], fill: "#83c167", buff: 0.15 });

    expect(location.get_location()).toEqual([2, 3, 0]);
    location.shift([1, -1, 0]);
    expect(location.getLocation()).toEqual([3, 2, 0]);
    expect(annotation.getCenter()[0]).toBeCloseTo(1);
    expect(annotation.getCenter()[1]).toBeCloseTo(-1);
    expect(annotation.getRadius()).toBeCloseTo(0.2);
    expect(annotation.strokeWidth).toBe(5);
    expect(annotation.fill).toBe("#ff0000");
    expect(short.get_dot().getCenter()).toEqual([-2, 0, 0]);
    expect(short.get_label().getCenter()).toEqual([-2, 0, 0]);
    expect(short.get_label().color).toBe("#000000");
    expect(short.get_dot().fill).toBe("#58c4dd");
    expect(short.get_buff()).toBe(0.1);
    expect(short.get_radius()).toBeCloseTo(short.get_dot().getRadius());
    expect(long.get_dot().getRadius()).toBeGreaterThan(short.get_dot().getRadius());
    expect(long.getBuff()).toBe(0.15);

    long.shift([0, 2, 0]).scale(1.5);
    expect(long.get_label().getCenter()[0]).toBeCloseTo(long.get_dot().getCenter()[0]);
    expect(long.get_label().getCenter()[1]).toBeCloseTo(long.get_dot().getCenter()[1]);
  });

  it("creates Manim-style polygon and curve convenience mobjects", () => {
    const pentagon = new RegularPolygon(5, 2);
    const pentagram = new RegularPolygram(5, 2, 2);
    const star = new Star(6, 2, 0.75);
    const polygram = new Polygram([
      [
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0]
      ],
      [
        [2, 0, 0],
        [3, 0, 0],
        [2, 1, 0]
      ]
    ]);
    const elbow = new Elbow(0.4, Math.PI / 2);
    const bezier = new CubicBezier([0, 0, 0], [1, 2, 0], [2, 2, 0], [3, 0, 0], { samples: 8 });

    expect(pentagon.closed).toBe(true);
    expect(pentagon.points).toHaveLength(5);
    expect(pentagon.get_num_sides()).toBe(5);
    expect(pentagon.get_radius()).toBeCloseTo(2);
    expect(pentagon.get_start_angle()).toBeCloseTo(Math.PI / 2);
    expect(pentagon.getVertices()[0]?.[1]).toBeCloseTo(2);
    expect(pentagram.closed).toBe(true);
    expect(pentagram.get_num_vertices()).toBe(5);
    expect(pentagram.get_density()).toBe(2);
    expect(pentagram.get_radius()).toBeCloseTo(2);
    expect(pentagram.points.map((p) => p[0]).some((x) => x < 0)).toBe(true);
    expect(star.points).toHaveLength(12);
    expect(star.get_num_tips()).toBe(6);
    expect(star.get_outer_radius()).toBeCloseTo(2);
    expect(star.get_inner_radius()).toBeCloseTo(0.75);
    expect(star.getBoundingBox().width).toBeGreaterThan(3);
    expect(polygram.getVertexGroups()).toHaveLength(2);
    expect(polygram.getVertices()).toHaveLength(6);
    expect(elbow.points).toHaveLength(3);
    expect(elbow.getBoundingBox().height).toBeCloseTo(0.4);
    expect(bezier.getStart()).toEqual([0, 0, 0]);
    expect(bezier.getEnd()).toEqual([3, 0, 0]);
    expect(bezier.getControlPoints()[1]).toEqual([1, 2, 0]);
    expect(bezier.points).toHaveLength(9);
    expect(bezier.pointFromProportion(0.5)[1]).toBeGreaterThan(1);
  });
});
