import { describe, expect, it } from "vitest";
import { createPixiProjection, manimPointToPixi } from "./index.js";

describe("Pixi renderer projection helpers", () => {
  it("projects Manim coordinates into centered Pixi canvas space", () => {
    const projection = createPixiProjection({ width: 1280, height: 720 }, 640, 360);

    expect(projection).toEqual({ scale: 0.5, pixelsPerUnit: 90, offsetX: 320, offsetY: 180 });
    expect(manimPointToPixi([0, 0, 0], projection)).toEqual({ x: 320, y: 180 });
    expect(manimPointToPixi([1, 1, 0], projection)).toEqual({ x: 365, y: 135 });
    expect(manimPointToPixi([-2, -1, 0], projection)).toEqual({ x: 230, y: 225 });
  });

  it("supports explicit preview scale and pixels-per-unit overrides", () => {
    const projection = createPixiProjection({ width: 100, height: 50 }, 1000, 500, { scale: 2, pixelsPerUnit: 10 });

    expect(projection).toEqual({ scale: 2, pixelsPerUnit: 10, offsetX: 100, offsetY: 50 });
    expect(manimPointToPixi([3, -2], projection)).toEqual({ x: 160, y: 90 });
  });
});
