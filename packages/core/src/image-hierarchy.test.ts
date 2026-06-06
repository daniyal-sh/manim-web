import { describe, expect, it } from "vitest";
import { AbstractImageMobject, ImageMobject, Scene } from "./index.js";

describe("image mobject hierarchy", () => {
  it("exposes ImageMobject through the AbstractImageMobject public base", () => {
    const image = new ImageMobject("/diagram.png", {
      width: 4,
      height: 2,
      pixel_width: 800,
      pixel_height: 400,
      resampling_algorithm: "nearest"
    });

    expect(image).toBeInstanceOf(AbstractImageMobject);
    expect(image.get_image_size()).toEqual([4, 2]);
    expect(image.get_pixel_size()).toEqual([800, 400]);
    expect(image.get_resampling_algorithm()).toBe("nearest");
  });

  it("retains deterministic image commands through the abstract hierarchy", () => {
    const scene = new Scene().add(new ImageMobject("/diagram.png", 3, 2).set_should_invert().rotate(Math.PI / 4));

    expect(scene.currentFrame()).toEqual(scene.currentFrame());
    expect(scene.currentFrame().commands[0]).toMatchObject({ type: "image", src: "/diagram.png", invert: true });
  });

  it("accepts nested grayscale and RGB pixel arrays", () => {
    const grayscale = new ImageMobject([[0, 255], [128, 64]], { width: 2, height: 2 });
    const rgb = new ImageMobject([[[255, 0, 0], [0, 255, 0]]], { width: 2, height: 1 });

    expect(grayscale.get_pixel_size()).toEqual([2, 2]);
    expect(grayscale.get_pixel_array()).toEqual(new Uint8ClampedArray([
      0, 0, 0, 255,
      255, 255, 255, 255,
      128, 128, 128, 255,
      64, 64, 64, 255
    ]));
    expect(rgb.get_pixel_array()).toEqual(new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255]));
    expect(rgb.toRenderCommands()[0]).toMatchObject({ type: "image", pixelWidth: 2, pixelHeight: 1, pixelData: [255, 0, 0, 255, 0, 255, 0, 255] });
  });

  it("accepts structured pixel buffers and replaces them with snake-case helpers", () => {
    const image = new ImageMobject({ data: new Uint8Array([255, 0, 0, 128]), width: 1, height: 1, channels: 4 });

    expect(image.get_pixel_array()).toEqual(new Uint8ClampedArray([255, 0, 0, 128]));
    image.set_pixel_array({ data: [10, 20], width: 1, height: 1, channels: 2 });
    expect(image.get_pixel_array()).toEqual(new Uint8ClampedArray([10, 10, 10, 20]));
    expect(image.get_pixel_size()).toEqual([1, 1]);
  });

  it("rejects malformed pixel arrays", () => {
    expect(() => new ImageMobject([[0], [0, 1]])).toThrow("rectangular");
    expect(() => new ImageMobject({ data: [1, 2, 3], width: 2, height: 2 })).toThrow("does not match");
  });
});
