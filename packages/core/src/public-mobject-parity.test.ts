import { describe, expect, it } from "vitest";
import { ConvexHull, ManimBanner, MathTex, Scene, SingleStringMathTex } from "./index.js";

describe("remaining public educational mobjects", () => {
  it("constructs a deterministic convex hull while removing interior and duplicate points", () => {
    const hull = new ConvexHull(
      [-2, -1, 0],
      [2, -1, 0],
      [2, 1, 0],
      [-2, 1, 0],
      [0, 0, 0],
      [-2, -1, 0],
      { tolerance: 1e-6, fill: "#123456" }
    );

    expect(hull.get_vertices()).toEqual([
      [-2, -1, 0],
      [2, -1, 0],
      [2, 1, 0],
      [-2, 1, 0]
    ]);
    expect(hull.get_source_points()).toHaveLength(6);
    expect(hull.get_tolerance()).toBe(1e-6);
    expect(hull.fill).toBe("#123456");
  });

  it("handles collinear and tolerance-equivalent convex-hull inputs", () => {
    const hull = new ConvexHull([0, 0, 0], [1e-7, 1e-7, 0], [1, 0, 0], [2, 0, 0], { tolerance: 1e-5 });

    expect(hull.getVertices()).toEqual([[0, 0, 0], [2, 0, 0]]);
  });

  it("exposes SingleStringMathTex compatibility hooks and repairs common partial TeX", () => {
    const math = new SingleStringMathTex(String.raw`\left(x^{2}`);

    expect(math).toBeInstanceOf(SingleStringMathTex);
    expect(math.get_tex_string()).toBe(String.raw`\big(x^{2}`);
    expect(math.get_modified_expression("x_{1")).toBe("x_{1}");
    expect(math.get_tex_file_body("x")).toContain(String.raw`\begin{align*}`);
    expect(new MathTex("x+y")).toBeInstanceOf(SingleStringMathTex);
  });

  it("builds and expands the native Manim banner deterministically", () => {
    const banner = new ManimBanner({ dark_theme: false });
    const scene = new Scene().play(banner.create(1)).play(banner.expand(1, "center"));

    expect(banner.darkTheme).toBe(false);
    expect(banner.shapes.submobjects).toHaveLength(3);
    expect(banner.submobjects).toContain(banner.anim);
    expect(scene.frameAt(0.5)).toEqual(scene.frameAt(0.5));
    expect(scene.frameAt(1.5).commands.length).toBeGreaterThan(3);
  });

  it("rejects unsupported banner expansion directions", () => {
    expect(() => new ManimBanner().expand(1, "up" as "center")).toThrow("direction");
  });
});
