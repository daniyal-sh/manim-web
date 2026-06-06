import { describe, expect, it } from "vitest";
import {
  Camera,
  BackgroundColoredVMobjectDisplayer,
  Group,
  ImageMobjectFromCamera,
  MappingCamera,
  MovingCamera,
  MultiCamera,
  OldMultiCamera,
  Scene,
  SplitScreenCamera,
  Square
} from "./index.js";

describe("browser-native camera hierarchy", () => {
  it("captures projected commands and exposes camera configuration aliases", () => {
    const camera = new Camera({
      frame_width: 10,
      frame_height: 6,
      frame_center: [2, 1, 0],
      pixel_width: 800,
      pixel_height: 600,
      background_opacity: 0.5
    });
    const square = new Square(1).moveTo([2, 1, 0]);
    const commands = camera.capture_mobject(square);

    expect(camera.frame_width).toBeCloseTo(10);
    expect(camera.frame_height).toBeCloseTo(6);
    expect(camera.frame_center).toEqual([2, 1, 0]);
    expect(camera.pixelWidth).toBe(800);
    expect(camera.pixelHeight).toBe(600);
    expect(camera.backgroundOpacity).toBe(0.5);
    expect(commands[0]?.type).toBe("path");
    expect(camera.is_in_frame(square)).toBe(true);
  });

  it("supports moving-camera frame movement and auto zoom builders", () => {
    const camera = new MovingCamera({ fixed_dimension: 1 });
    const left = new Square(1).moveTo([-3, 0, 0]);
    const right = new Square(1).moveTo([3, 0, 0]);
    const builder = camera.auto_zoom([left, right], 1, false, true);

    expect(camera.fixedDimension).toBe(1);
    expect(camera.get_mobjects_indicating_movement()).toContain(camera.frame);
    expect(builder).toHaveProperty("build");
    camera.auto_zoom_mobjects([left, right], 1, false, false);
    expect(camera.frameWidth).toBeGreaterThan(6);
  });

  it("maps geometry before camera projection", () => {
    const camera = new MappingCamera({ mapping_func: ([x, y, z]) => [x + y, y * 2, z] });
    const square = new Square(2);
    const command = camera.captureMobject(square)[0];
    const scene = new Scene({ camera }).add(square).wait(1);

    expect(camera.points_to_pixel_coords(square, [[1, 2, 0]])).toEqual([[1365, 0]]);
    expect(command?.type).toBe("path");
    if (command?.type === "path") {
      expect(command.points.some((point) => point[1] === 2)).toBe(true);
    }
    expect(scene.frameAt(0.5)).toEqual(scene.frameAt(0.5));
  });

  it("provides display selection and world-to-pixel camera utilities", () => {
    const camera = new Camera({ frame_width: 4, frame_height: 2, pixel_width: 4, pixel_height: 2 });
    const left = new Square(1).shift([-1, 0, 0]).setZIndex(2);
    const right = new Square(1).shift([1, 0, 0]).setZIndex(1);
    const group = new Group(left, right);

    expect(camera.get_mobjects_to_display([group], true, [left])).toEqual([right]);
    expect(camera.points_to_subpixel_coords(right, [[-2, 1, 0], [2, -1, 0]])).toEqual([[0, 0], [4, 2]]);
    expect(camera.points_to_pixel_coords(right, [[0, 0, 0]])).toEqual([[2, 1]]);
    expect(camera.on_screen_pixels([[0, 0], [3, 1], [4, 1]])).toEqual([true, true, false]);
    expect(camera.get_coords_of_all_pixels()).toHaveLength(8);
    expect(camera.adjusted_thickness(2)).toBeCloseTo(7.1111111111);
    expect(camera.type_or_raise(right)).toBeDefined();
  });

  it("creates, overlays, resizes, and resets browser-native RGBA camera buffers", () => {
    const camera = new Camera({ pixel_width: 2, pixel_height: 1, background_color: "#000000", background_opacity: 1 });
    const background = camera.make_background_from_func(([x]) => x < 0 ? "#ff0000" : [0, 1, 0, 1]);

    camera.set_background(background);
    expect(camera.pixelArray?.data).toEqual(new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255]));

    const overlay = { width: 1, height: 1, data: new Uint8ClampedArray([0, 0, 255, 128]) };
    camera.overlay_rgba_array(camera.pixelArray!, overlay);
    expect(camera.pixelArray?.data[2]).toBe(128);

    const displayer = camera.get_background_colored_vmobject_displayer();
    expect(displayer).toBeInstanceOf(BackgroundColoredVMobjectDisplayer);
    expect(displayer.resize_background_array_to_match(overlay, background)).toMatchObject({ width: 2, height: 1 });
    expect(displayer.display(new Square()).commands.length).toBeGreaterThan(0);
    expect(displayer.reset_pixel_array().pixelArray.data.every((value) => value === 0)).toBe(true);
  });

  it("captures reusable camera images with optional display frames", () => {
    const sourceCamera = new Camera({ frame_width: 4, frame_height: 4 });
    const image = new ImageMobjectFromCamera(sourceCamera, { width: 4, height: 2 }).add_display_frame().shift([3, 1, 0]);
    const square = new Square(1);
    const commands = image.capture_mobjects([square]);

    expect(image.get_display_frame().getCenter()).toEqual([3, 1, 0]);
    expect(image.get_pixel_array()).toEqual(commands);
    expect(commands[0]?.id).toContain("camera-image");
    expect(image.toRenderCommands()).toHaveLength(1);
  });

  it("composes subcamera displays through MultiCamera deterministically", () => {
    const subCamera = new Camera({ frame_width: 4, frame_height: 4 });
    const image = new ImageMobjectFromCamera(subCamera, { width: 3, height: 3 }).addDisplayFrame().shift([4, 2, 0]);
    const camera = new MultiCamera({ image_mobjects_from_cameras: [image] });
    const square = new Square(1);
    const scene = new Scene({ camera }).add(square, image).wait(1);
    scene.play(subCamera.frame.animate.shift([1, 0, 0]), { run_time: 1 });

    const frame = scene.frameAt(1.5);

    expect(camera.getMobjectsIndicatingMovement()).toContain(subCamera.frame);
    expect(frame.commands.some((command) => command.id.includes("camera-image"))).toBe(true);
    expect(scene.frameAt(1.5)).toEqual(frame);
  });

  it("supports old multi-camera regions and split-screen cameras", () => {
    const left = new Camera({ frame_center: [-2, 0, 0] });
    const right = new Camera({ frame_center: [2, 0, 0] });
    const oldMulti = new OldMultiCamera([[left, [0, 0]], [right, [0, 960]]], { pixel_width: 1920, pixel_height: 1080 });
    const split = new SplitScreenCamera(left, right, { pixel_width: 1000, pixel_height: 500 });
    const square = new Square(1);

    expect(oldMulti.captureMobject(square)).toHaveLength(2);
    expect(split.leftCamera.pixelWidth).toBe(500);
    expect(split.rightCamera.pixelWidth).toBe(500);
    expect(split.captureMobject(square)).toHaveLength(2);
    expect(new Scene({ camera: split }).add(square).frameAt(0)).toEqual(new Scene({ camera: split.copy() }).add(square.copy()).frameAt(0));
  });
});
