import { type BoundingBox, Mobject } from "./mobject.js";
import type { RenderCommand } from "./render-command.js";
import { Camera } from "./scene.js";
import { Rectangle } from "./shapes.js";
import type { Point3 } from "./vector.js";

export interface ImageMobjectOptions {
  width?: number;
  height?: number;
  pixelWidth?: number;
  pixel_width?: number;
  pixelHeight?: number;
  pixel_height?: number;
  imageMode?: string;
  image_mode?: string;
  invert?: boolean;
  shouldInvert?: boolean;
  should_invert?: boolean;
  smoothing?: boolean;
  resamplingAlgorithm?: ImageResamplingAlgorithm;
  resampling_algorithm?: ImageResamplingAlgorithm;
  opacity?: number;
}

export type ImageResamplingAlgorithm = "nearest" | "linear" | "auto" | "box" | "lanczos";

export interface ImagePixelSource {
  data: ArrayLike<number>;
  width: number;
  height: number;
  channels?: 1 | 2 | 3 | 4;
}

export type NestedImagePixelArray = readonly (readonly number[] | readonly (readonly number[])[])[];
export type ImageSource = string | ImagePixelSource | NestedImagePixelArray;

export abstract class AbstractImageMobject extends Mobject {
  readonly src: string;
  readonly source: ImageSource;
  private pixelData: Uint8ClampedArray | undefined;
  private imageWidth: number;
  private imageHeight: number;
  private pixelWidth: number;
  private pixelHeight: number;
  private imageMode: string;
  private shouldInvert: boolean;
  smoothing: boolean;
  resamplingAlgorithm: ImageResamplingAlgorithm = "auto";

  constructor(source: ImageSource, widthOrOptions: number | ImageMobjectOptions = 2, height = 2) {
    super();
    this.source = source;
    const pixels = typeof source === "string" ? undefined : normalizePixelSource(source);
    this.src = typeof source === "string" ? source : `pixel-array://${this.id}`;
    this.pixelData = pixels?.data;
    if (typeof widthOrOptions === "number") {
      this.imageWidth = widthOrOptions;
      this.imageHeight = height;
      this.pixelWidth = pixels?.width ?? Math.round(widthOrOptions);
      this.pixelHeight = pixels?.height ?? Math.round(height);
      this.imageMode = "RGBA";
      this.shouldInvert = false;
      this.smoothing = true;
    } else {
      this.imageWidth = widthOrOptions.width ?? 2;
      this.imageHeight = widthOrOptions.height ?? 2;
      this.pixelWidth = Math.round(widthOrOptions.pixelWidth ?? widthOrOptions.pixel_width ?? pixels?.width ?? this.imageWidth);
      this.pixelHeight = Math.round(widthOrOptions.pixelHeight ?? widthOrOptions.pixel_height ?? pixels?.height ?? this.imageHeight);
      this.imageMode = widthOrOptions.imageMode ?? widthOrOptions.image_mode ?? "RGBA";
      this.shouldInvert = widthOrOptions.invert ?? widthOrOptions.shouldInvert ?? widthOrOptions.should_invert ?? false;
      this.smoothing = widthOrOptions.smoothing ?? true;
      this.resamplingAlgorithm = widthOrOptions.resamplingAlgorithm ?? widthOrOptions.resampling_algorithm ?? (this.smoothing ? "auto" : "nearest");
      this.smoothing = this.resamplingAlgorithm === "auto" ? this.smoothing : this.resamplingAlgorithm !== "nearest";
      this.opacity = widthOrOptions.opacity ?? this.opacity;
    }
  }

  override get width(): number {
    return this.getWidth();
  }

  override set width(value: number) {
    this.setImageWidth(value, true);
  }

  override get height(): number {
    return this.getHeight();
  }

  override set height(value: number) {
    this.setImageHeight(value, true);
  }

  setImageSize(width: number, height = (width / this.imageWidth) * this.imageHeight): this {
    this.imageWidth = width;
    this.imageHeight = height;
    return this;
  }

  set_image_size(width: number, height = (width / this.imageWidth) * this.imageHeight): this {
    return this.setImageSize(width, height);
  }

  getImageSize(): readonly [number, number] {
    return [this.imageWidth, this.imageHeight];
  }

  get_image_size(): readonly [number, number] {
    return this.getImageSize();
  }

  setImageWidth(width: number, preserveAspectRatio = true): this {
    return this.setImageSize(width, preserveAspectRatio ? (width / Math.max(this.imageWidth, 1e-12)) * this.imageHeight : this.imageHeight);
  }

  set_image_width(width: number, preserveAspectRatio = true): this {
    return this.setImageWidth(width, preserveAspectRatio);
  }

  setImageHeight(height: number, preserveAspectRatio = true): this {
    return this.setImageSize(preserveAspectRatio ? (height / Math.max(this.imageHeight, 1e-12)) * this.imageWidth : this.imageWidth, height);
  }

  set_image_height(height: number, preserveAspectRatio = true): this {
    return this.setImageHeight(height, preserveAspectRatio);
  }

  getImageWidth(): number {
    return this.imageWidth;
  }

  get_image_width(): number {
    return this.getImageWidth();
  }

  getImageHeight(): number {
    return this.imageHeight;
  }

  get_image_height(): number {
    return this.getImageHeight();
  }

  getPixelWidth(): number {
    return this.pixelWidth;
  }

  get_pixel_width(): number {
    return this.getPixelWidth();
  }

  getPixelHeight(): number {
    return this.pixelHeight;
  }

  get_pixel_height(): number {
    return this.getPixelHeight();
  }

  setPixelSize(width: number, height = width): this {
    this.pixelWidth = Math.round(width);
    this.pixelHeight = Math.round(height);
    return this;
  }

  set_pixel_size(width: number, height = width): this {
    return this.setPixelSize(width, height);
  }

  getPixelSize(): readonly [number, number] {
    return [this.pixelWidth, this.pixelHeight];
  }

  get_pixel_size(): readonly [number, number] {
    return this.getPixelSize();
  }

  getSource(): ImageSource {
    return this.source;
  }

  get_source(): ImageSource {
    return this.getSource();
  }

  getPixelArray(): Uint8ClampedArray | undefined {
    return this.pixelData ? new Uint8ClampedArray(this.pixelData) : undefined;
  }

  get_pixel_array(): Uint8ClampedArray | undefined {
    return this.getPixelArray();
  }

  setPixelArray(source: ImagePixelSource | NestedImagePixelArray): this {
    const normalized = normalizePixelSource(source);
    this.pixelData = normalized.data;
    this.pixelWidth = normalized.width;
    this.pixelHeight = normalized.height;
    return this;
  }

  set_pixel_array(source: ImagePixelSource | NestedImagePixelArray): this {
    return this.setPixelArray(source);
  }

  setImageMode(mode: string): this {
    this.imageMode = mode;
    return this;
  }

  set_image_mode(mode: string): this {
    return this.setImageMode(mode);
  }

  getImageMode(): string {
    return this.imageMode;
  }

  get_image_mode(): string {
    return this.getImageMode();
  }

  setInvert(invert = true): this {
    this.shouldInvert = invert;
    return this;
  }

  set_invert(invert = true): this {
    return this.setInvert(invert);
  }

  getInvert(): boolean {
    return this.shouldInvert;
  }

  get_invert(): boolean {
    return this.getInvert();
  }

  setShouldInvert(invert = true): this {
    return this.setInvert(invert);
  }

  set_should_invert(invert = true): this {
    return this.setInvert(invert);
  }

  getShouldInvert(): boolean {
    return this.getInvert();
  }

  get_should_invert(): boolean {
    return this.getInvert();
  }

  setSmoothing(smoothing: boolean): this {
    this.smoothing = smoothing;
    this.resamplingAlgorithm = smoothing ? "linear" : "nearest";
    return this;
  }

  set_smoothing(smoothing: boolean): this {
    return this.setSmoothing(smoothing);
  }

  getSmoothing(): boolean {
    return this.smoothing;
  }

  get_smoothing(): boolean {
    return this.getSmoothing();
  }

  setResamplingAlgorithm(algorithm: ImageResamplingAlgorithm): this {
    this.resamplingAlgorithm = algorithm;
    this.smoothing = algorithm !== "nearest";
    return this;
  }

  set_resampling_algorithm(algorithm: ImageResamplingAlgorithm): this {
    return this.setResamplingAlgorithm(algorithm);
  }

  getResamplingAlgorithm(): ImageResamplingAlgorithm {
    return this.resamplingAlgorithm;
  }

  get_resampling_algorithm(): ImageResamplingAlgorithm {
    return this.getResamplingAlgorithm();
  }

  override become(other: Mobject): this {
    super.become(other);
    if (other instanceof AbstractImageMobject) {
      (this as unknown as { src: string }).src = other.src;
      (this as unknown as { source: ImageSource }).source = other.source;
      this.pixelData = other.pixelData ? new Uint8ClampedArray(other.pixelData) : undefined;
      this.imageWidth = other.imageWidth;
      this.imageHeight = other.imageHeight;
      this.pixelWidth = other.pixelWidth;
      this.pixelHeight = other.pixelHeight;
      this.imageMode = other.imageMode;
      this.shouldInvert = other.shouldInvert;
      this.smoothing = other.smoothing;
      this.resamplingAlgorithm = other.resamplingAlgorithm;
    }
    return this;
  }

  override setWidth(width: number, stretch = false): this {
    if (stretch) return this.setImageWidth(width, false);
    return this.setImageWidth(width, true);
  }

  override setHeight(height: number, stretch = false): this {
    if (stretch) return this.setImageHeight(height, false);
    return this.setImageHeight(height, true);
  }

  override getBoundingBox(): BoundingBox {
    const localCorners: Point3[] = [
      [-this.imageWidth / 2, -this.imageHeight / 2, 0],
      [this.imageWidth / 2, -this.imageHeight / 2, 0],
      [this.imageWidth / 2, this.imageHeight / 2, 0],
      [-this.imageWidth / 2, this.imageHeight / 2, 0]
    ];
    const corners = localCorners.map((corner) => this.transformPoint(corner));
    const xs = corners.map((corner) => corner[0]);
    const ys = corners.map((corner) => corner[1]);
    const zs = corners.map((corner) => corner[2]);
    const min: Point3 = [Math.min(...xs), Math.min(...ys), Math.min(...zs)];
    const max: Point3 = [Math.max(...xs), Math.max(...ys), Math.max(...zs)];
    return {
      min,
      max,
      width: max[0] - min[0],
      height: max[1] - min[1],
      depth: max[2] - min[2],
      center: this.position
    };
  }

  override toRenderCommands(): RenderCommand[] {
    return [
      {
        type: "image",
        id: this.id,
        src: this.src,
        position: this.position,
        width: this.imageWidth * this.scaleFactors[0],
        height: this.imageHeight * this.scaleFactors[1],
        rotation: this.rotation,
        opacity: this.opacity,
        zIndex: this.zIndex,
        smoothing: this.smoothing,
        resamplingAlgorithm: this.resamplingAlgorithm,
        imageMode: this.imageMode,
        invert: this.shouldInvert,
        pixelWidth: this.pixelWidth,
        pixelHeight: this.pixelHeight,
        ...(this.pixelData ? { pixelData: Array.from(this.pixelData) } : {})
      },
      ...super.toRenderCommands()
    ];
  }
}

function normalizePixelSource(source: ImagePixelSource | NestedImagePixelArray): { data: Uint8ClampedArray; width: number; height: number } {
  if (isImagePixelSource(source)) {
    const width = Math.max(1, Math.floor(source.width));
    const height = Math.max(1, Math.floor(source.height));
    const channels = source.channels ?? inferChannels(source.data.length, width, height);
    return { data: rgbaPixels(source.data, width, height, channels), width, height };
  }
  const height = source.length;
  const width = source[0]?.length ?? 0;
  if (width <= 0 || height <= 0 || source.some((row) => row.length !== width)) throw new Error("Pixel arrays must be non-empty rectangular arrays.");
  const first = source[0]?.[0];
  const channels = Array.isArray(first) ? Math.min(4, Math.max(1, first.length)) as 1 | 2 | 3 | 4 : 1;
  const values: number[] = [];
  for (const row of source) {
    for (const pixel of row) {
      if (Array.isArray(pixel)) values.push(...pixel);
      else values.push(pixel as number);
    }
  }
  return { data: rgbaPixels(values, width, height, channels), width, height };
}

function isImagePixelSource(source: ImagePixelSource | NestedImagePixelArray): source is ImagePixelSource {
  return !Array.isArray(source) && "data" in source && "width" in source && "height" in source;
}

function inferChannels(length: number, width: number, height: number): 1 | 2 | 3 | 4 {
  const channels = length / (width * height);
  if (channels === 1 || channels === 2 || channels === 3 || channels === 4) return channels;
  throw new Error(`Pixel buffer length ${length} does not match ${width}x${height} image dimensions.`);
}

function rgbaPixels(values: ArrayLike<number>, width: number, height: number, channels: 1 | 2 | 3 | 4): Uint8ClampedArray {
  const expected = width * height * channels;
  if (values.length !== expected) throw new Error(`Pixel buffer length ${values.length} does not match expected length ${expected}.`);
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    const sourceIndex = pixel * channels;
    const targetIndex = pixel * 4;
    const first = values[sourceIndex] ?? 0;
    rgba[targetIndex] = first;
    rgba[targetIndex + 1] = channels === 1 || channels === 2 ? first : values[sourceIndex + 1] ?? 0;
    rgba[targetIndex + 2] = channels === 1 || channels === 2 ? first : values[sourceIndex + 2] ?? 0;
    rgba[targetIndex + 3] = channels === 2 ? values[sourceIndex + 1] ?? 255 : channels === 4 ? values[sourceIndex + 3] ?? 255 : 255;
  }
  return rgba;
}

export class ImageMobject extends AbstractImageMobject {}

export interface ImageMobjectFromCameraOptions {
  width?: number;
  height?: number;
  defaultDisplayFrameConfig?: {
    stroke?: string;
    strokeWidth?: number;
    stroke_width?: number;
  };
  default_display_frame_config?: {
    stroke?: string;
    strokeWidth?: number;
    stroke_width?: number;
  };
}

export class ImageMobjectFromCamera extends Mobject {
  camera!: Camera;
  private capturedCommands: RenderCommand[] = [];
  private displayFrameAdded = false;

  constructor(camera: Camera, options: ImageMobjectFromCameraOptions = {}) {
    super();
    Object.defineProperty(this, "camera", { value: camera, writable: true, enumerable: false });
    const frameConfig = options.defaultDisplayFrameConfig ?? options.default_display_frame_config ?? {};
    this.add(new Rectangle(options.width ?? 3, options.height ?? 3, {
      fill: null,
      stroke: frameConfig.stroke ?? "#ffffff",
      strokeWidth: frameConfig.strokeWidth ?? frameConfig.stroke_width ?? 3
    }));
  }

  get displayFrame(): Rectangle {
    return this.submobjects[0] as Rectangle;
  }

  addDisplayFrame(): this {
    this.displayFrameAdded = true;
    return this;
  }

  add_display_frame(): this {
    return this.addDisplayFrame();
  }

  getDisplayFrame(): Rectangle {
    return this.displayFrame;
  }

  get_display_frame(): Rectangle {
    return this.getDisplayFrame();
  }

  getPixelArray(): RenderCommand[] {
    return structuredClone(this.capturedCommands);
  }

  get_pixel_array(): RenderCommand[] {
    return this.getPixelArray();
  }

  captureMobjects(mobjects: readonly Mobject[]): RenderCommand[] {
    const excluded = new Set(this.getFamily().map((mobject) => mobject.id));
    const commands = this.camera.captureMobjects(mobjects.filter((mobject) => !excluded.has(mobject.id)));
    this.capturedCommands = commands.map((command, index) => mapCameraCommandToDisplay(command, this.displayFrame, index));
    return this.getPixelArray();
  }

  capture_mobjects(mobjects: readonly Mobject[]): RenderCommand[] {
    return this.captureMobjects(mobjects);
  }

  override getBoundingBox(): BoundingBox {
    return this.displayFrame.getBoundingBox();
  }

  override toRenderCommands(): RenderCommand[] {
    return this.displayFrameAdded ? this.displayFrame.toRenderCommands() : [];
  }

  override copy(): this {
    const clone = super.copy();
    clone.camera = this.camera.copy();
    return clone;
  }
}

function mapCameraCommandToDisplay(command: RenderCommand, display: Rectangle, index: number): RenderCommand {
  const box = display.getBoundingBox();
  const mapPoint = ([x, y, z]: Point3): Point3 => [
    box.min[0] + ((x + 14.2222222222 / 2) / 14.2222222222) * box.width,
    box.min[1] + ((y + 8 / 2) / 8) * box.height,
    z
  ];
  const scale = Math.min(box.width / 14.2222222222, box.height / 8);
  const shared = { id: `${command.id}:camera-image:${index}`, zIndex: display.zIndex + index * 1e-6 };
  if (command.type === "path") {
    return {
      ...command,
      ...shared,
      points: command.points.map(mapPoint),
      ...(command.holes ? { holes: command.holes.map((hole) => hole.map(mapPoint)) } : {}),
      strokeWidth: command.strokeWidth * scale
    };
  }
  if (command.type === "text") return { ...command, ...shared, position: mapPoint(command.position), fontSize: command.fontSize * scale };
  if (command.type === "image") return { ...command, ...shared, position: mapPoint(command.position), width: command.width * scale, height: command.height * scale };
  if (command.type === "surface") return { ...command, ...shared, vertices: command.vertices.map(mapPoint) };
  return { ...command, ...shared, points: command.points.map(mapPoint), pointSize: command.pointSize * scale };
}
