import { describe, expect, it } from "vitest";
import {
  averageColor,
  average_color,
  BLUE,
  BLUE_B,
  BLUE_C,
  colorGradient,
  colorToFloatRgb,
  colorToHex,
  colorToHsl,
  colorToRgb,
  color_gradient,
  color_to_hex,
  color_to_rgb,
  DARK_GRAY,
  DARK_GREY,
  darkenColor,
  darken_color,
  Group,
  hexToRgb,
  hslToHex,
  interpolateColor,
  interpolate_color,
  invertColor,
  invert_color,
  lightenColor,
  lighten_color,
  PURE_BLUE,
  PURE_GREEN,
  PURE_RED,
  RED,
  RED_C,
  rgbToColor,
  rgb_to_hex,
  Square,
  Transform,
  VMobject
} from "./index.js";

describe("color utilities", () => {
  it("normalizes named, short hex, rgb, and hsl colors", () => {
    expect(colorToHex("red")).toBe(RED);
    expect(colorToHex("RED_C")).toBe(RED_C);
    expect(colorToHex("blue_b")).toBe(BLUE_B);
    expect(colorToHex("blueb")).toBe(BLUE_B);
    expect(colorToHex("dark_gray")).toBe(DARK_GRAY);
    expect(colorToHex("darkgrey")).toBe(DARK_GREY);
    expect(colorToHex("pure_red")).toBe(PURE_RED);
    expect(colorToHex("pure_green")).toBe(PURE_GREEN);
    expect(colorToHex("pure_blue")).toBe(PURE_BLUE);
    expect(colorToHex("#0f0")).toBe("#00ff00");
    expect(colorToHex("rgb(10, 20, 30)")).toBe("#0a141e");
    expect(colorToHex("hsl(240, 100%, 50%)")).toBe("#0000ff");
    expect(colorToRgb(BLUE)).toEqual([88, 196, 221]);
    expect(color_to_hex("red")).toBe(RED);
    expect(color_to_rgb("#0f0")).toEqual([0, 255, 0]);
    expect(hexToRgb("#0a141e")).toEqual([10, 20, 30]);
    expect(colorToFloatRgb("#808080")).toEqual([128 / 255, 128 / 255, 128 / 255]);
    expect(rgbToColor([10, 20, 30])).toBe("#0a141e");
    expect(rgb_to_hex([10, 20, 30])).toBe("#0a141e");
    expect(BLUE_C).toBe(BLUE);
  });

  it("interpolates, averages, inverts, and creates multi-stop gradients", () => {
    expect(interpolateColor("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(interpolate_color("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(averageColor("#000000", "#ffffff")).toBe("#808080");
    expect(average_color("#000000", "#ffffff")).toBe("#808080");
    expect(invertColor("#123456")).toBe("#edcba9");
    expect(invert_color("#123456")).toBe("#edcba9");
    expect(colorGradient(["#000000", "#ffffff", "#ff0000"], 5)).toEqual(["#000000", "#808080", "#ffffff", "#ff8080", "#ff0000"]);
    expect(color_gradient(["#000000", "#ffffff"], 3)).toEqual(["#000000", "#808080", "#ffffff"]);
    expect(colorToHsl("#ff0000")[0]).toBeCloseTo(0);
    expect(colorToHsl("#ff0000")[1]).toBeCloseTo(1);
    expect(hslToHex(120, 1, 0.5)).toBe("#00ff00");
    expect(lightenColor("#000000", 0.5)).toBe("#808080");
    expect(lighten_color("#000000", 0.5)).toBe("#808080");
    expect(darkenColor("#ffffff", 0.5)).toBe("#808080");
    expect(darken_color("#ffffff", 0.5)).toBe("#808080");
  });
});

describe("mobject color styling", () => {
  it("applies gradients across family members with points", () => {
    const a = new Square();
    const b = new Square();
    const c = new Square();
    const group = new Group(a, b, c).setColorByGradient("#000000", "#ffffff");
    const radial = new Group(new Square().shift([-1, 0, 0]), new Square(), new Square().shift([1, 0, 0])).setColorsByRadialGradient([0, 0, 0], 1, "#000000", "#ffffff");
    const alias = new Group(new Square(), new Square()).setSubmobjectColorsByGradient("#ff0000", "#0000ff");

    expect(group.color).toBe("#000000");
    expect(a.color).toBe("#000000");
    expect(b.color).toBe("#808080");
    expect(c.color).toBe("#ffffff");
    expect(radial.submobjects[0]!.color).toBe("#ffffff");
    expect(radial.submobjects[1]!.color).toBe("#000000");
    expect(radial.submobjects[2]!.color).toBe("#ffffff");
    expect(alias.submobjects[0]!.color).toBe("#ff0000");
    expect(alias.submobjects[1]!.color).toBe("#0000ff");
  });

  it("sets vector styles and interpolates fill and stroke colors", () => {
    const start = new VMobject({ fill: "#000000", stroke: "#ffffff", strokeWidth: 2 }).setPoints([
      [0, 0, 0],
      [1, 0, 0]
    ]);
    const end = new VMobject().setPoints([
      [0, 0, 0],
      [0, 1, 0]
    ]);
    end.setStyle({ fill: "#ffffff", stroke: "#000000", strokeWidth: 6, opacity: 0.5 });

    const animation = new Transform(start, end);
    animation.begin({ add: () => {}, remove: () => {} });
    animation.update(0.5);

    expect(start.fill).toBe("#808080");
    expect(start.stroke).toBe("#808080");
    expect(start.strokeWidth).toBe(4);
    expect(start.opacity).toBeCloseTo(0.75);
  });

  it("exposes vector style getters", () => {
    const shape = new VMobject({ fill: "#111111", stroke: "#eeeeee", strokeWidth: 7, opacity: 0.4 });

    shape.setZIndex(4);

    expect(shape.getColor()).toBe(BLUE);
    expect(shape.getOpacity()).toBeCloseTo(0.4);
    expect(shape.getZIndex()).toBe(4);
    expect(shape.getFillColor()).toBe("#111111");
    expect(shape.getStrokeColor()).toBe("#eeeeee");
    expect(shape.getStrokeWidth()).toBe(7);
    expect(shape.getFillOpacity()).toBeCloseTo(0.4);
    expect(shape.getStrokeOpacity()).toBeCloseTo(0.4);
    expect(shape.getStyle()).toMatchObject({
      fill: "#111111",
      stroke: "#eeeeee",
      strokeWidth: 7,
      opacity: 0.4,
      fillOpacity: 0.4,
      strokeOpacity: 0.4
    });
    expect(shape.get_style()).toMatchObject({ color: BLUE, zIndex: 4 });
  });

  it("matches generic and vector-specific styles", () => {
    const source = new VMobject({
      fill: "#123456",
      stroke: "#abcdef",
      strokeWidth: 6,
      opacity: 0.5,
      strokeLineCap: "round",
      strokeLineJoin: "bevel",
      strokeDashArray: [1, 2, 3]
    });
    const target = new VMobject({ fill: "#000000", stroke: "#ffffff", strokeWidth: 1 }).setZIndex(8);
    const plain = new Square().setColor("#ff0000").setOpacity(0.25).setZIndex(3);

    target.match_fill(source);
    expect(target.getFillColor()).toBe("#123456");
    expect(target.getFillOpacity()).toBeCloseTo(0.5);

    target.match_stroke(source);
    expect(target.getStrokeColor()).toBe("#abcdef");
    expect(target.getStrokeWidth()).toBe(6);
    expect(target.getStrokeOpacity()).toBeCloseTo(0.5);
    expect(target.getStrokeLineCap()).toBe("round");
    expect(target.getStrokeLineJoin()).toBe("bevel");
    expect(target.getStrokeDashArray()).toEqual([1, 2, 3]);

    const copiedDash = target.getStyle().strokeDashArray!;
    copiedDash.push(99);
    expect(target.getStrokeDashArray()).toEqual([1, 2, 3]);

    target.match_color(plain).match_opacity(plain).match_z_index(plain);
    expect(target.color).toBe("#ff0000");
    expect(target.opacity).toBeCloseTo(0.25);
    expect(target.zIndex).toBe(3);
    expect(plain.get_style()).toMatchObject({ color: "#ff0000", opacity: 0.25, zIndex: 3 });
  });

  it("propagates fill and stroke style helpers across vector families", () => {
    const a = new Square();
    const b = new Square();
    const group = new VMobject().add(a, b);

    group.setFill("#123456", 0.25).setStroke("#abcdef", 3, 0.5);

    expect(a.getFillColor()).toBe("#123456");
    expect(b.getStrokeColor()).toBe("#abcdef");
    expect(a.getFillOpacity()).toBeCloseTo(0.25);
    expect(b.getStrokeWidth()).toBe(3);

    group.setFillByGradient("#000000", "#ffffff").setStrokeByGradient("#ffffff", "#000000");

    expect(group.getFillColors()).toEqual(["#000000", "#ffffff"]);
    expect(group.getStrokeColors()).toEqual(["#ffffff", "#000000"]);
  });

  it("exposes fill and stroke color, width, and opacity aliases", () => {
    const shape = new VMobject({ fill: "#111111", stroke: "#222222", strokeWidth: 2 });

    shape.setFillColor("#333333").setFillOpacity(0.6).setStrokeColor("#444444").setStrokeWidth(9).setStrokeOpacity(0.7);

    expect(shape.getFillColor()).toBe("#333333");
    expect(shape.getStrokeColor()).toBe("#444444");
    expect(shape.getStrokeWidth()).toBe(9);
    expect(shape.getStrokeOpacity()).toBeCloseTo(0.7);
  });

  it("supports fade-to and inversion color helpers", () => {
    const mobject = new Square().setColor("#000000").fadeTo("#ffffff", 0.5);
    const vector = new VMobject({ fill: "#000000", stroke: "#ffffff" }).setColor("#123456");
    const child = new VMobject({ fill: "#101010", stroke: "#202020" });

    vector.add(child).fadeTo("#ffffff", 0.5);

    expect(mobject.color).toBe("#808080");
    expect(vector.color).toBe("#899aab");
    expect(vector.fill).toBe("#899aab");
    expect(vector.stroke).toBe("#899aab");
    expect(child.fill).toBe("#888888");

    vector.invert(false);
    expect(vector.color).toBe("#766554");
    expect(vector.fill).toBe("#766554");
    expect(vector.stroke).toBe("#766554");
    expect(child.fill).toBe("#888888");

    vector.invert(true);
    expect(child.fill).toBe("#777777");
  });
});
