import { describe, expect, it } from "vitest";
import { Dot, Rectangle, Transform, ZoomedScene } from "./index.js";

describe("ZoomedScene", () => {
  it("configures the zoom camera and display with snake_case options", () => {
    const scene = new ZoomedScene({
      zoomed_display_height: 2,
      zoomed_display_width: 4,
      zoom_factor: 0.25,
      zoomed_camera_frame_starting_position: [1, 2, 0],
      image_frame_stroke_width: 7,
      zoomed_display_center: [-2, 1, 0]
    });

    expect(scene.zoomedCamera.frame.getFrameSize()).toEqual([1, 0.5]);
    expect(scene.zoomedCamera.frame.getCenter()).toEqual([1, 2, 0]);
    expect(scene.zoomedDisplay.getWidth()).toBeCloseTo(4);
    expect(scene.zoomedDisplay.getHeight()).toBeCloseTo(2);
    expect(scene.zoomedDisplay.getCenter()).toEqual([-2, 1, 0]);
    expect(scene.get_zoom_factor()).toBeCloseTo(0.25);
  });

  it("activates only from the activation time and emits clipped inset commands", () => {
    const scene = new ZoomedScene({ zoomed_display_center: [4, 2, 0] });
    const dot = new Dot([0, 0, 0]);
    scene.add(dot).wait(1);
    scene.activate_zooming(false);
    scene.wait(1);

    const before = scene.frameAt(0.5);
    const after = scene.frameAt(1.5);
    const inset = after.commands.find((command) => command.id.startsWith(`${dot.id}:zoom:`));

    expect(before.commands.some((command) => command.id.includes(":zoom:"))).toBe(false);
    expect(inset).toBeDefined();
    expect(inset?.clipRect).toBeDefined();
    expect(after.commands.some((command) => command.id === scene.zoomedCamera.frame.id)).toBe(true);
    expect(after.commands.some((command) => command.id === scene.zoomedDisplay.id)).toBe(true);
  });

  it("tracks animated source objects and zoom camera frames deterministically", () => {
    const scene = new ZoomedScene({ zoomed_display_center: [4, 2, 0], zoom_factor: 0.2 });
    const dot = new Dot([0, 0, 0]);
    scene.add(dot);
    scene.activate_zooming(false);
    scene.play(dot.animate.shift([1, 0, 0]), scene.zoomedCamera.frame.animate.shift([1, 0, 0]), { run_time: 1 });

    const startInset = scene.frameAt(0).commands.find((command) => command.id.startsWith(`${dot.id}:zoom:`));
    const endFrame = scene.frameAt(1);
    const endInset = endFrame.commands.find((command) => command.id.startsWith(`${dot.id}:zoom:`));

    expect(startInset).toBeDefined();
    expect(endInset).toBeDefined();
    expect(endInset).not.toEqual(startInset);
    expect(scene.frameAt(1)).toEqual(endFrame);
  });

  it("provides zoom-in and display pop-out transform animations", () => {
    const scene = new ZoomedScene({ zoomed_display_center: [3, 2, 0] });
    const zoomIn = scene.get_zoom_in_animation(1.5);
    const popOut = scene.get_zoomed_display_pop_out_animation({ run_time: 0.75 });

    expect(zoomIn).toBeInstanceOf(Transform);
    expect(zoomIn.runTime).toBe(1.5);
    expect(popOut).toBeInstanceOf(Transform);
    expect(popOut.runTime).toBe(0.75);
  });

  it("supports animated activation and keeps the display in the foreground", () => {
    const scene = new ZoomedScene();
    scene.add(new Rectangle(1, 1));
    scene.activate_zooming(true);

    expect(scene.zoomActivated).toBe(true);
    expect(scene.timeline).toHaveLength(2);
    expect(scene.foregroundMobjects).toContain(scene.zoomedCamera.frame);
    expect(scene.foregroundMobjects).toContain(scene.zoomedDisplay);
    expect(scene.frameAt(scene.duration)).toEqual(scene.frameAt(scene.duration));
  });
});
