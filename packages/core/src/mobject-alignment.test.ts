import { describe, expect, it } from "vitest";
import { Circle, Group, Mobject, Scene, Square, Transform, VGroup, VMobject } from "./index.js";

describe("Mobject structural alignment", () => {
  it("aligns submobject counts with transparent copies", () => {
    const source = new Group(new Square());
    const target = new Group(new Circle(), new Circle(), new Circle());

    source.align_submobjects(target);

    expect(source.submobjects).toHaveLength(3);
    expect(target.submobjects).toHaveLength(3);
    expect(source.submobjects.slice(1).every((mobject) => mobject.opacity === 0)).toBe(true);
  });

  it("aligns VMobject point counts recursively", () => {
    const source = new VGroup(new VMobject().setPoints([[0, 0, 0], [1, 0, 0]]));
    const target = new VGroup(new VMobject().setPoints([[0, 0, 0], [1, 1, 0], [2, 0, 0], [3, 1, 0]]));

    source.align_data(target);

    expect(source.submobjects[0]?.get_num_points()).toBe(4);
    expect(target.submobjects[0]?.get_num_points()).toBe(4);
  });

  it("pushes point-bearing parents into their own submobject family for null alignment", () => {
    const source = new VMobject().setPoints([[0, 0, 0], [1, 0, 0]]);
    const target = new VGroup(new Circle(), new Square());

    source.null_point_align(target);

    expect(source.hasPoints()).toBe(false);
    expect(source.submobjects).toHaveLength(1);
    expect(source.submobjects[0]?.hasPoints()).toBe(true);
  });

  it("transforms across unequal family structures without dropping target parts", () => {
    const source = new VGroup(new Square());
    const target = new VGroup(new Circle().shift([-1, 0, 0]), new Circle().shift([1, 0, 0]));
    const scene = new Scene().add(source).play(new Transform(source, target), { run_time: 1 });

    expect(scene.frameAt(0.5)).toEqual(scene.frameAt(0.5));
    expect(scene.frameAt(0.5).commands).toHaveLength(2);
    expect(scene.frameAt(1).commands).toHaveLength(2);
  });

  it("exposes missing-submobject and push aliases", () => {
    const group = new Mobject().add_missing_submobjects(2);
    const vmobject = new VMobject().setPoints([[0, 0, 0]]).push_self_into_submobjects();

    expect(group.submobjects).toHaveLength(2);
    expect(vmobject.hasPoints()).toBe(false);
    expect(vmobject.submobjects).toHaveLength(1);
  });

  it("matches points and family structures while preserving style", () => {
    const source = new Square(2, { fill: "#ff0000", stroke: "#ff0000" }).shift([-2, 0, 0]);
    const target = new Circle(2, { fill: "#00ff00", stroke: "#00ff00" }).shift([3, 1, 0]).add(new Square());

    source.match_points(target);

    expect(source.getCenter()).toEqual(target.getCenter());
    expect(source.getNumPoints()).toBe(target.getNumPoints());
    expect(source.submobjects).toHaveLength(1);
    expect(source.fill).toBe("#ff0000");
    expect(source.stroke).toBe("#ff0000");
  });

  it("provides current-Manim family point and boundary queries", () => {
    const square = new Square(2).shift([2, 1, 0]);
    const group = new VGroup(square, new Circle().shift([-2, 0, 0]), new Mobject());

    expect(group.get_merged_array("points").length).toBe(square.getNumPoints() + 80);
    expect(group.get_points_defining_boundary()).toEqual(group.get_all_points());
    expect(group.get_boundary_point([1, 0, 0])[0]).toBeCloseTo(3);
    expect(group.get_extremum_along_dim(undefined, 1, 1)).toBeCloseTo(2);
    expect(group.get_center_of_mass()[0]).toBeGreaterThanOrEqual(-3);
    expect(group.get_center_of_mass()[0]).toBeLessThanOrEqual(3);
    expect(group.nonempty_submobjects()).toHaveLength(2);
    expect(new Mobject().has_no_points()).toBe(true);
  });

  it("resets points and extracts partial pieces", () => {
    const circle = new Circle();
    const pieces = circle.get_pieces(4);

    expect(pieces).toHaveLength(4);
    expect(pieces.every((piece) => piece.getNumPoints() > 0)).toBe(true);
    circle.reset_points();
    expect(circle.has_no_points()).toBe(true);
  });

  it("provides generic start/end/proportion and dimension helpers", () => {
    const source = new Group(new Square(2).shift([-2, 0, 0]), new Square(2).shift([2, 0, 0]));
    const target = new Square(4);
    const [start, end] = source.get_start_and_end();

    expect(start).toEqual(source.get_all_points()[0]);
    expect(end).toEqual(source.get_all_points().at(-1));
    expect(source.proportion_from_point(end)).toBe(1);
    expect(source.point_from_proportion(0)).toEqual(start);
    expect(source.get_zenith()[2]).toBe(0);
    source.match_dim_size(target, 1);
    expect(source.getHeight()).toBeCloseTo(target.getHeight());
  });
});
