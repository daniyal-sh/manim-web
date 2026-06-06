import { describe, expect, it } from "vitest";
import { Camera, MovingCameraScene, Square, Text, ThreeDScene } from "./index.js";

describe("2D camera frame scene behavior", () => {
  it("transforms render commands through the camera frame", () => {
    const square = new Square(2).shift([4, 0, 0]);
    const scene = new MovingCameraScene().add(square);

    scene.camera.frame.moveTo([2, 0, 0]).setFrameWidth(7.1111111111);

    const command = scene.currentFrame().commands.find((item) => item.type === "path");
    expect(command?.type).toBe("path");
    if (command?.type === "path") {
      const centerX = command.points.reduce((sum, point) => sum + point[0], 0) / command.points.length;
      expect(centerX).toBeCloseTo(4);
    }
  });

  it("keeps fixed-in-frame mobjects out of camera transforms", () => {
    const world = new Square(1).shift([2, 0, 0]);
    const label = new Text("HUD").moveTo([2, 0, 0]);
    const scene = new MovingCameraScene().add(world).addFixedInFrameMobjects(label);

    scene.camera.frame.moveTo([2, 0, 0]).setFrameWidth(7.1111111111);

    const text = scene.currentFrame().commands.find((item) => item.type === "text");
    expect(text?.type).toBe("text");
    if (text?.type === "text") expect(text.position).toEqual([2, 0, 0]);
  });

  it("evaluates foreground mobject updaters during deterministic frame sampling", () => {
    const square = new Square(1).addUpdater((mobject, dt) => mobject.shift([dt, 0, 0]));
    const scene = new MovingCameraScene().addForegroundMobjects(square).wait(1);
    const command = scene.frameAt(1).commands.find((item) => item.type === "path");

    expect(command?.type).toBe("path");
    if (command?.type === "path") {
      const centerX = command.points.reduce((sum, value) => sum + value[0], 0) / command.points.length;
      expect(centerX).toBeCloseTo(1);
    }
  });

  it("can animate the camera frame through the normal Scene.play API", () => {
    const square = new Square(1).shift([2, 0, 0]);
    const scene = new MovingCameraScene().add(square);

    scene.play(scene.camera.frame.animate.shift([2, 0, 0]).scale(0.5));

    const midpoint = scene.frameAt(0.5);
    const midpointAgain = scene.frameAt(0.5);
    expect(midpoint).toEqual(midpointAgain);
    expect(midpoint.commands.length).toBeGreaterThan(0);
  });

  it("exposes Manim-like camera frame sizing and auto-zoom helpers", () => {
    const left = new Square(1).shift([-2, 0, 0]);
    const right = new Square(1).shift([2, 0, 0]);
    const scene = new MovingCameraScene().add(left, right);

    scene.camera.setFrameCenter([1, 2, 0]).setFrameSize(10, 5).autoZoom([left, right], 0.5, true);
    scene.camera.set_frame_center([1, 2, 0]).set_frame_size(10, 5).auto_zoom([left, right], 0.5, true);

    expect(scene.camera.getFrameCenter()).toEqual([0, 0, 0]);
    expect(scene.camera.get_frame_center()).toEqual([0, 0, 0]);
    expect(scene.camera.getFrameSize()[0]).toBeCloseTo(6);
    expect(scene.camera.get_frame_size()[0]).toBeCloseTo(6);
    expect(scene.camera.getFrameSize()[1]).toBeCloseTo(2);
    expect(scene.camera.frame.getCenterPoint()).toEqual([0, 0, 0]);
    expect(scene.camera.frame.get_center_point()).toEqual([0, 0, 0]);

    scene.camera.frame.saveState().set_center([3, 0, 0]).set_frame_width(4).set_frame_height(3).restore();

    expect(scene.camera.frame.getFrameSize()[0]).toBeCloseTo(6);
    expect(scene.camera.frame.get_frame_size()[1]).toBeCloseTo(2);
    expect(scene.camera.frame.getCenter()).toEqual([0, 0, 0]);

    scene.camera.frame.match_mobject(left, 0.25, true);

    expect(scene.camera.frame.get_frame_width()).toBeCloseTo(1.5);
    expect(scene.camera.frame.get_frame_height()).toBeCloseTo(1.5);
  });

  it("exposes Manim-like camera pixel and display helpers", () => {
    const camera = new Camera({ pixelWidth: 400, pixelHeight: 200, backgroundColor: "#112233", frameWidth: 8, frameHeight: 8 });
    const square = new Square(2).shift([2, 0, 0]);

    expect(camera.getPixelShape()).toEqual([200, 400]);
    expect(camera.get_pixel_shape()).toEqual([200, 400]);
    expect(camera.getFrameShape()).toEqual([8, 8]);

    camera.resizeFrameShape(0);
    expect(camera.getFrameShape()[0]).toBeCloseTo(4);
    expect(camera.getFrameShape()[1]).toBeCloseTo(8);

    camera.set_pixel_shape(300, 300).resize_frame_shape(1);
    expect(camera.get_pixel_shape()).toEqual([300, 300]);
    expect(camera.get_frame_shape()[0]).toBeCloseTo(camera.get_frame_shape()[1]);

    const pixelArray = camera.getPixelArray();
    pixelArray.data[0] = 255;
    expect(camera.get_pixel_array().data[0]).toBe(255);

    const copiedPixelArray = camera.getPixelArray(true);
    copiedPixelArray.data[0] = 0;
    expect(camera.getPixelArray().data[0]).toBe(255);

    const displayed = camera.displayMultipleMobjects([square]);
    const displayedViaAlias = camera.display_multiple_mobjects([square]);
    expect(displayed.background).not.toBe(camera.getPixelArray());
    expect(displayed.background.width).toBe(300);
    expect(displayed.background.height).toBe(300);
    expect(displayed.commands.some((command) => command.id === square.id)).toBe(true);
    expect(displayedViaAlias.commands).toEqual(displayed.commands);
  });

  it("exposes snake_case fixed-in-frame camera helpers", () => {
    const scene = new MovingCameraScene();
    const label = new Text("HUD");

    scene.camera.add_fixed_in_frame_mobjects(label);
    expect(scene.camera.fixedInFrameMobjects.has(label.id)).toBe(true);

    scene.camera.remove_fixed_in_frame_mobjects(label);
    expect(scene.camera.fixedInFrameMobjects.has(label.id)).toBe(false);

    scene.add_fixed_in_frame_mobjects(label);
    expect(scene.foregroundMobjects).toContain(label);
    expect(scene.camera.fixedInFrameMobjects.has(label.id)).toBe(true);

    scene.remove_fixed_in_frame_mobjects(label);
    expect(scene.camera.fixedInFrameMobjects.has(label.id)).toBe(false);
  });

  it("keeps 3D camera orientation state separate from the 2D camera frame", () => {
    const scene = new ThreeDScene().setCameraOrientation({ theta: 1 });

    expect(scene.threeDCamera.theta).toBe(1);
    expect(scene.camera.frame.getFrameWidth()).toBeGreaterThan(0);
  });
});
