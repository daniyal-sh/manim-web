import { describe, expect, it } from "vitest";
import {
  always,
  always_move_to,
  always_next_to,
  always_redraw,
  always_match_center,
  always_match_color,
  always_match_coordinate,
  always_match_height,
  always_match_opacity,
  always_match_style,
  always_match_width,
  always_match_x,
  always_match_y,
  always_match_z,
  always_match_z_index,
  always_rotate,
  always_scale,
  always_shift,
  alwaysMatchCenter,
  alwaysMatchColor,
  alwaysMatchCoordinate,
  alwaysMatchHeight,
  alwaysMatchOpacity,
  alwaysMatchStyle,
  alwaysMatchWidth,
  alwaysMatchX,
  alwaysMatchY,
  alwaysMatchZ,
  alwaysMatchZIndex,
  alwaysMoveTo,
  alwaysNextTo,
  alwaysRedraw,
  alwaysRotate,
  alwaysScale,
  alwaysShift,
  cycle_animation,
  cycleAnimation,
  DecimalNumber,
  fAlways,
  f_always,
  Graph,
  Group,
  ImageMobject,
  Matrix,
  Mobject,
  RIGHT,
  Square,
  SVGMobject,
  Table,
  Text,
  turn_animation_into_updater,
  UP,
  VMobjectFromSVGPath
} from "./index.js";

describe("mobject updater controls", () => {
  it("suspends and resumes recursive updates", () => {
    const child = new Square();
    const group = new Group(child);
    child.addUpdater((mobject, dt) => mobject.shift([dt, 0, 0]));

    group.suspendUpdating();
    group.update(1);
    expect(child.getCenter()[0]).toBeCloseTo(0);

    group.resumeUpdating();
    group.update(1);
    expect(child.getCenter()[0]).toBeCloseTo(1);
  });

  it("exposes updater state and clears updater lists", () => {
    const square = new Square();
    square.addUpdater((mobject) => mobject.shift(RIGHT));

    expect(square.hasUpdaters()).toBe(true);
    expect(square.getUpdaters()).toHaveLength(1);

    square.clearUpdaters();
    expect(square.hasUpdaters()).toBe(false);
  });

  it("preserves updater functions when copying mobjects", () => {
    const square = new Square().addUpdater((mobject, dt) => mobject.shift([dt, 0, 0]));
    const copy = square.copy();

    copy.update(2);

    expect(copy.hasUpdaters()).toBe(true);
    expect(copy.getCenter()[0]).toBeCloseTo(2);
    expect(square.getCenter()[0]).toBeCloseTo(0);
  });

  it("supports indexed insertion, immediate calls, variadic removal, and recursive controls", () => {
    const calls: string[] = [];
    const square = new Square();
    const child = new Square();
    const group = new Group(square, child);
    const first = () => {
      calls.push("first");
    };
    const second = () => {
      calls.push("second");
    };
    const childUpdater = (mobject: Square, dt: number) => {
      mobject.shift([dt, 0, 0]);
    };

    square.addUpdater(first);
    square.addUpdater(second, { index: 0, callUpdater: true });
    expect(calls).toEqual(["second"]);

    square.update();
    expect(calls).toEqual(["second", "second", "first"]);

    square.removeUpdaters(first, second);
    expect(square.hasUpdaters()).toBe(false);

    child.addUpdater(childUpdater);
    group.update(1, false);
    expect(child.getCenter()[0]).toBeCloseTo(0);
    group.update(1);
    expect(child.getCenter()[0]).toBeCloseTo(1);

    group.suspendUpdating(false);
    expect(group.getUpdatingSuspended()).toBe(true);
    expect(child.getUpdatingSuspended()).toBe(false);
    group.clearUpdaters();
    expect(child.hasUpdaters()).toBe(false);
  });

  it("accepts Python-Manim snake_case updater options", () => {
    const calls: string[] = [];
    const square = new Square();
    const first = () => {
      calls.push("first");
    };
    const second = () => {
      calls.push("second");
    };

    square.add_updater(first);
    square.add_updater(second, { index: 0, call_updater: true });

    expect(calls).toEqual(["second"]);

    square.update();

    expect(calls).toEqual(["second", "second", "first"]);
  });

  it("matches updaters and exposes time-based updater introspection", () => {
    const source = new Square();
    const target = new Square();
    const child = new Square();
    const targetGroup = new Group(target, child);
    const noDtUpdater = (mobject: Square) => {
      mobject.shift(RIGHT);
    };
    const dtUpdater = (mobject: Square, dt: number) => {
      mobject.shift([0, dt, 0]);
    };

    source.addUpdater(noDtUpdater).addUpdater(dtUpdater);
    child.addUpdater(dtUpdater);
    targetGroup.matchUpdaters(source);

    expect(targetGroup.getUpdaters()).toHaveLength(2);
    expect(targetGroup.getTimeBasedUpdaters()).toHaveLength(1);
    expect(targetGroup.hasTimeBasedUpdater()).toBe(true);
    expect(child.hasUpdaters()).toBe(false);

    targetGroup.update(2, false);
    expect(targetGroup.getCenter()[0]).toBeCloseTo(1);
    expect(targetGroup.getCenter()[1]).toBeCloseTo(2);
  });
});

describe("Manim-style updater helpers", () => {
  it("applies always and fAlways method updaters", () => {
    let offset = 0;
    const a = new Square();
    const b = new Square();

    always(a.shift, a, RIGHT);
    fAlways(b.moveTo, b, () => [offset, 2, 0]);

    a.update(1);
    offset = 3;
    b.update(1);

    expect(a.getCenter()[0]).toBeCloseTo(1);
    expect(b.getCenter()).toEqual([3, 2, 0]);
  });

  it("exposes snake_case aliases and position-following updater helpers", () => {
    let offset = 0;
    let width = 1;
    let sampledAlpha = 0;
    const follower = new Square();
    const label = new Text("x");
    const redraw = always_redraw(() => new Mobject().moveTo([width, 0, 0]));
    const shifted = new Square();
    const spun = new Square();
    const scaled = new Square();
    const cycled = new Square();
    const turned = new Square();

    always_move_to(follower, () => [offset, 0, 0]);
    always_next_to(label, follower, UP, 0.5);
    always_shift(shifted, RIGHT, 3);
    always_rotate(spun, Math.PI);
    always_scale(scaled, 2);
    f_always(scaled.moveTo, scaled, () => [offset, offset, 0]);
    cycle_animation(cycled, (_mobject, alpha) => {
      sampledAlpha = alpha;
    }, 4);
    turn_animation_into_updater(turned, (alpha) => {
      turned.setOpacity(alpha);
    });

    offset = 2;
    width = 3;
    follower.update(1);
    label.update(1);
    redraw.update(1);
    shifted.update(0.5);
    spun.update(0.5);
    scaled.update(0.5);
    cycled.update(1);
    turned.update(0.25);

    expect(follower.getCenter()).toEqual([2, 0, 0]);
    expect(label.getCenter()[1]).toBeGreaterThan(follower.getCenter()[1]);
    expect(redraw.getCenter()).toEqual([3, 0, 0]);
    expect(shifted.getCenter()[0]).toBeCloseTo(1.5);
    expect(spun.rotation).toBeCloseTo(Math.PI / 2);
    expect(scaled.getCenter()).toEqual([2, 2, 0]);
    expect(scaled.scaleFactors[0]).toBeCloseTo(2);
    expect(sampledAlpha).toBeCloseTo(0.25);
    expect(turned.opacity).toBeCloseTo(0.25);
  });

  it("supports camelCase alwaysRedraw, alwaysMoveTo, and alwaysNextTo helpers", () => {
    let target: [number, number, number] = [1, 0, 0];
    const anchor = new Square().moveTo([2, 0, 0]);
    const follower = alwaysMoveTo(new Square(), () => target);
    const neighbor = alwaysNextTo(new Square(), anchor, RIGHT, 0.5);
    const redrawn = alwaysRedraw(() => new Text(String(target[0])));

    target = [3, 0, 0];
    follower.update(1);
    neighbor.update(1);
    redrawn.update(1);

    expect(follower.getCenter()).toEqual([3, 0, 0]);
    expect(neighbor.getCenter()[0]).toBeGreaterThan(anchor.getCenter()[0]);
    expect(redrawn).toMatchObject({ text: "3" });
  });

  it("keeps mobjects matched to dynamic targets with always-match helpers", () => {
    const target = new Square(2).moveTo([2, 3, 1]).setColor("#123456").setOpacity(0.4).setZIndex(8);
    const centerFollower = alwaysMatchCenter(new Square(), target);
    const coordinateFollower = alwaysMatchCoordinate(new Square(), () => target, 2);
    const xFollower = alwaysMatchX(new Square(), () => target);
    const yFollower = alwaysMatchY(new Square(), () => target);
    const zFollowerPosition = alwaysMatchZ(new Square(), () => [0, 0, 7]);
    const widthFollower = alwaysMatchWidth(new Square(1), target);
    const heightFollower = alwaysMatchHeight(new Square(1), target);
    const colorFollower = alwaysMatchColor(new Square(), target);
    const opacityFollower = alwaysMatchOpacity(new Square(), target);
    const zFollower = alwaysMatchZIndex(new Square(), target);
    const styleFollower = alwaysMatchStyle(new Square(), target);

    target.moveTo([-1, 4, 0]).setColor("#abcdef").setOpacity(0.25).setZIndex(3).setWidth(3).setHeight(4, true);
    for (const follower of [centerFollower, coordinateFollower, xFollower, yFollower, zFollowerPosition, widthFollower, heightFollower, colorFollower, opacityFollower, zFollower, styleFollower]) follower.update(1);

    expect(centerFollower.getCenter()).toEqual(target.getCenter());
    expect(coordinateFollower.getCenter()[2]).toBeCloseTo(target.getCenter()[2]);
    expect(xFollower.getCenter()[0]).toBeCloseTo(target.getCenter()[0]);
    expect(yFollower.getCenter()[1]).toBeCloseTo(target.getCenter()[1]);
    expect(zFollowerPosition.getCenter()[2]).toBeCloseTo(7);
    expect(widthFollower.getWidth()).toBeCloseTo(target.getWidth());
    expect(heightFollower.getHeight()).toBeCloseTo(target.getHeight());
    expect(colorFollower.getColor()).toBe("#abcdef");
    expect(opacityFollower.getOpacity()).toBeCloseTo(0.25);
    expect(zFollower.getZIndex()).toBe(3);
    expect(styleFollower.getStyle()).toMatchObject({ color: "#abcdef", opacity: 0.25, zIndex: 3 });
  });

  it("exposes snake_case always-match updater aliases", () => {
    const target = new Square(2).moveTo([3, -2, 0]).setColor("#334455").setOpacity(0.6).setZIndex(5);
    const centerFollower = always_match_center(new Square(), () => target);
    const coordinateFollower = always_match_coordinate(new Square(), target, 2);
    const xFollower = always_match_x(new Square(), target);
    const yFollower = always_match_y(new Square(), target);
    const zFollowerPosition = always_match_z(new Square(), () => [0, 0, 4]);
    const widthFollower = always_match_width(new Square(1), target);
    const heightFollower = always_match_height(new Square(1), target);
    const colorFollower = always_match_color(new Square(), target);
    const opacityFollower = always_match_opacity(new Square(), target);
    const zFollower = always_match_z_index(new Square(), target);
    const styleFollower = always_match_style(new Square(), target);

    target.moveTo([5, 6, 0]).setColor("#ff00aa").setOpacity(0.2).setZIndex(9).setWidth(5).setHeight(2, true);
    for (const follower of [centerFollower, coordinateFollower, xFollower, yFollower, zFollowerPosition, widthFollower, heightFollower, colorFollower, opacityFollower, zFollower, styleFollower]) follower.update(1);

    expect(centerFollower.getCenter()).toEqual(target.getCenter());
    expect(coordinateFollower.getCenter()[2]).toBeCloseTo(target.getCenter()[2]);
    expect(xFollower.getCenter()[0]).toBeCloseTo(5);
    expect(yFollower.getCenter()[1]).toBeCloseTo(6);
    expect(zFollowerPosition.getCenter()[2]).toBeCloseTo(4);
    expect(widthFollower.getWidth()).toBeCloseTo(target.getWidth());
    expect(heightFollower.getHeight()).toBeCloseTo(target.getHeight());
    expect(colorFollower.getColor()).toBe("#ff00aa");
    expect(opacityFollower.getOpacity()).toBeCloseTo(0.2);
    expect(zFollower.getZIndex()).toBe(9);
    expect(styleFollower.getStyle()).toMatchObject({ color: "#ff00aa", opacity: 0.2, zIndex: 9 });
  });

  it("keeps structured mobject accessors coherent after always_redraw", () => {
    let value = 1;
    let width = 2;
    const number = always_redraw(() => new DecimalNumber(value, { numDecimalPlaces: value > 1 ? 2 : 0, includeSign: value > 1 }));
    const matrix = always_redraw(() => new Matrix([[value, value + 1], ["w", width]]));
    const table = always_redraw(() => new Table([["n", value], ["w", width]], { colLabels: ["name", "value"] }));

    value = 3;
    width = 5;
    number.update(1);
    matrix.update(1);
    table.update(1);

    expect(number.get_value()).toBe(3);
    expect(number.get_text()).toBe("+3.00");
    expect(number.get_num_decimal_places()).toBe(2);
    expect(matrix.get_text_grid()).toEqual([["3", "4"], ["w", "5"]]);
    expect(matrix.get_entry_text(1, 2)).toBe("4");
    expect(table.get_text_grid()).toEqual([["", "name", "value"], ["n", "3", ""], ["w", "5", ""]]);
    expect(table.get_cell_text(3, 2)).toBe("5");
  });

  it("keeps image, SVG, path, and graph accessors coherent after always_redraw", () => {
    let step = 1;
    const image = always_redraw(() => new ImageMobject({
      width: 1,
      height: 1,
      channels: 1,
      data: [step * 10]
    }, { width: step, height: step + 1, pixelWidth: step, pixelHeight: step, imageMode: "L", invert: step > 1, smoothing: step === 1 }));
    const svg = always_redraw(() => new SVGMobject(`<svg viewBox="0 0 2 2"><circle id="dot-${step}" cx="1" cy="1" r="${step}" /></svg>`));
    const path = always_redraw(() => new VMobjectFromSVGPath(step === 1 ? "M 0 0 L 1 0" : "M 0 0 L 2 0 L 2 1"));
    const graph = always_redraw(() => new Graph(step === 1 ? ["a", "b"] : ["a", "b", "c"], step === 1 ? [["a", "b"]] : [["a", "b"], ["b", "c"]], {
      layout: step === 1 ? { a: [0, 0, 0], b: [1, 0, 0] } : { a: [0, 0, 0], b: [1, 0, 0], c: [2, 0, 0] },
      labels: true
    }));

    step = 2;
    image.update(1);
    svg.update(1);
    path.update(1);
    graph.update(1);

    expect(image.get_image_size()).toEqual([2, 3]);
    expect(image.get_pixel_size()).toEqual([2, 2]);
    expect(image.get_pixel_array()?.[0]).toBe(20);
    expect(image.get_invert()).toBe(true);
    expect(image.get_smoothing()).toBe(false);
    expect(svg.get_svg()).toContain("dot-2");
    expect(svg.get_mobject_by_id("dot-2")).toBeDefined();
    expect(path.get_path_string()).toBe("M 0 0 L 2 0 L 2 1");
    expect(graph.get_vertex_ids()).toEqual(["a", "b", "c"]);
    expect(graph.get_edge_tuples()).toEqual([["a", "b"], ["b", "c"]]);
    expect(graph.get_label_text("c")).toBe("c");
    expect(graph.get_vertex_position("c")).toEqual([2, 0, 0]);
  });

  it("applies continuous shift, rotate, scale, and cyclic updaters", () => {
    const square = new Square();
    const shifted = new Square();
    let sampledAlpha = 0;

    alwaysShift(shifted, UP, 2);
    alwaysRotate(square, Math.PI);
    alwaysScale(square, 1);
    cycleAnimation(square, (_mobject, alpha) => {
      sampledAlpha = alpha;
    }, 2);

    shifted.update(0.5);
    square.update(0.5);

    expect(shifted.getCenter()[1]).toBeCloseTo(1);
    expect(square.rotation).toBeCloseTo(Math.PI / 2);
    expect(square.scaleFactors[0]).toBeCloseTo(1.5);
    expect(sampledAlpha).toBeCloseTo(0.25);
  });
});
