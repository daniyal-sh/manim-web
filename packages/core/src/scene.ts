import { Animation, AnimationGroup, ChangeSpeed, MethodAnimation, normalizeAnimationGroupOptions, type AnimationContext, type AnimationGroupOptions } from "./animation.js";
import { BLACK, colorToRgb, type Color } from "./color.js";
import { AnimationBuilder, flattenMobjects, Mobject, type AddUpdaterOptions, type Updater } from "./mobject.js";
import type { RenderCommand, RenderFrame } from "./render-command.js";
import { DefaultSectionType, Section } from "./section.js";
import { Rectangle } from "./shapes.js";
import { ORIGIN, point, rotate2d, type Point3, type VectorLike } from "./vector.js";

export interface SceneConfig {
  width?: number;
  pixelWidth?: number;
  pixel_width?: number;
  height?: number;
  pixelHeight?: number;
  pixel_height?: number;
  frameRate?: number;
  frame_rate?: number;
  background?: string;
  backgroundColor?: string;
  background_color?: string;
  camera?: Camera;
}

export interface CameraOptions {
  frameWidth?: number;
  frame_width?: number;
  frameHeight?: number;
  frame_height?: number;
  frameCenter?: VectorLike;
  frame_center?: VectorLike;
  pixelWidth?: number;
  pixel_width?: number;
  pixelHeight?: number;
  pixel_height?: number;
  frameRate?: number;
  frame_rate?: number;
  backgroundColor?: string;
  background_color?: string;
  backgroundOpacity?: number;
  background_opacity?: number;
  frame?: CameraFrame;
  imageMode?: string;
  image_mode?: string;
  nChannels?: number;
  n_channels?: number;
  useZIndex?: boolean;
  use_z_index?: boolean;
}

export interface BrowserPixelArray {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export interface SectionOptions {
  skipAnimations?: boolean;
  skip_animations?: boolean;
  sectionType?: string;
  section_type?: string;
  type?: string;
  type_?: string;
  video?: string | null;
}

export interface TimelineSegment {
  start: number;
  duration: number;
  animations: Animation[];
  frozenFrame?: boolean;
}

export type SceneSection = Section;

export interface SoundCue {
  src: string;
  time: number;
  gain: number;
}

export interface SubcaptionCue {
  text: string;
  start: number;
  duration: number;
}

export interface SubcaptionOptions {
  duration?: number;
  offset?: number;
  timeOffset?: number;
  time_offset?: number;
}

export interface SceneWaitOptions {
  stopCondition?: () => boolean;
  stop_condition?: () => boolean;
  frozenFrame?: boolean;
  frozen_frame?: boolean;
}

export interface SoundOptions {
  timeOffset?: number;
  time_offset?: number;
  gain?: number;
}

export type ScenePlayItem = Animation<any> | AnimationBuilder;
export interface ScenePlayOptions extends AnimationGroupOptions {
  subcaption?: string;
  subcaptionDuration?: number;
  subcaption_duration?: number;
  subcaptionOffset?: number;
  subcaption_offset?: number;
}

export class CameraFrame extends Rectangle {
  constructor(width = 14.2222222222, height = 8) {
    super(width, height, { fill: null, stroke: "#ffff00", strokeWidth: 1, opacity: 0 });
  }

  getCenterPoint(): Point3 {
    return this.getCenter();
  }

  get_center_point(): Point3 {
    return this.getCenterPoint();
  }

  setCenter(pointLike: VectorLike): this {
    return this.moveTo(pointLike);
  }

  set_center(pointLike: VectorLike): this {
    return this.setCenter(pointLike);
  }

  getFrameWidth(): number {
    return this.getWidth();
  }

  get_frame_width(): number {
    return this.getFrameWidth();
  }

  getFrameHeight(): number {
    return this.getHeight();
  }

  get_frame_height(): number {
    return this.getFrameHeight();
  }

  setFrameWidth(width: number, stretch = true): this {
    return stretch ? this.stretchToFitWidth(width) : this.scaleToFitWidth(width);
  }

  set_frame_width(width: number, stretch = true): this {
    return this.setFrameWidth(width, stretch);
  }

  setFrameHeight(height: number, stretch = true): this {
    return stretch ? this.stretchToFitHeight(height) : this.scaleToFitHeight(height);
  }

  set_frame_height(height: number, stretch = true): this {
    return this.setFrameHeight(height, stretch);
  }

  setFrameSize(width: number, height: number): this {
    return this.setFrameWidth(width).setFrameHeight(height);
  }

  set_frame_size(width: number, height: number): this {
    return this.setFrameSize(width, height);
  }

  getFrameSize(): readonly [number, number] {
    return [this.getFrameWidth(), this.getFrameHeight()];
  }

  get_frame_size(): readonly [number, number] {
    return this.getFrameSize();
  }

  matchMobject(mobject: Mobject, buff = 0, stretch = false): this {
    const box = mobject.getBoundingBox();
    if (stretch) {
      this.setFrameSize(box.width + 2 * buff, box.height + 2 * buff);
    } else {
      const scale = Math.max((box.width + 2 * buff) / Math.max(this.getFrameWidth(), 1e-12), (box.height + 2 * buff) / Math.max(this.getFrameHeight(), 1e-12));
      if (Number.isFinite(scale) && scale > 1e-12) this.scale(scale);
    }
    return this.moveTo(box.center);
  }

  match_mobject(mobject: Mobject, buff = 0, stretch = false): this {
    return this.matchMobject(mobject, buff, stretch);
  }

  autoZoom(mobjects: Mobject | readonly Mobject[], buff = 0.5, stretch = false): this {
    const items = Array.isArray(mobjects) ? mobjects : [mobjects];
    if (items.length === 0) return this;
    const group = new Mobject().add(...items.map((mobject) => mobject.copy()));
    return this.matchMobject(group, buff, stretch);
  }

  auto_zoom(mobjects: Mobject | readonly Mobject[], buff = 0.5, stretch = false): this {
    return this.autoZoom(mobjects, buff, stretch);
  }
}

export class Camera {
  readonly frame: CameraFrame;
  readonly fixedInFrameMobjects = new Set<string>();
  readonly imageMode: string;
  readonly nChannels: number;
  readonly useZIndex: boolean;
  pixelWidth: number;
  pixelHeight: number;
  frameRate: number;
  backgroundColor: string;
  backgroundOpacity: number;
  pixelArray?: BrowserPixelArray;
  background?: BrowserPixelArray;
  private backgroundColoredVMobjectDisplayer?: BackgroundColoredVMobjectDisplayer;

  constructor(widthOrOptions: number | CameraOptions = 14.2222222222, height = 8) {
    const options = typeof widthOrOptions === "number" ? {} : widthOrOptions;
    const width = typeof widthOrOptions === "number" ? widthOrOptions : options.frameWidth ?? options.frame_width ?? 14.2222222222;
    const frameHeight = typeof widthOrOptions === "number" ? height : options.frameHeight ?? options.frame_height ?? 8;
    this.frame = options.frame ?? new CameraFrame(width, frameHeight);
    if (options.frameCenter ?? options.frame_center) this.frame.moveTo(options.frameCenter ?? options.frame_center!);
    this.pixelWidth = options.pixelWidth ?? options.pixel_width ?? 1920;
    this.pixelHeight = options.pixelHeight ?? options.pixel_height ?? 1080;
    this.frameRate = options.frameRate ?? options.frame_rate ?? 60;
    this.backgroundColor = options.backgroundColor ?? options.background_color ?? BLACK;
    this.backgroundOpacity = options.backgroundOpacity ?? options.background_opacity ?? 1;
    this.imageMode = options.imageMode ?? options.image_mode ?? "RGBA";
    this.nChannels = options.nChannels ?? options.n_channels ?? 4;
    this.useZIndex = options.useZIndex ?? options.use_z_index ?? true;
  }

  addFixedInFrameMobjects(...mobjects: Mobject[]): this {
    for (const mobject of mobjects) {
      for (const familyMember of mobject.getFamily()) this.fixedInFrameMobjects.add(familyMember.id);
    }
    return this;
  }

  add_fixed_in_frame_mobjects(...mobjects: Mobject[]): this {
    return this.addFixedInFrameMobjects(...mobjects);
  }

  removeFixedInFrameMobjects(...mobjects: Mobject[]): this {
    for (const mobject of mobjects) {
      for (const familyMember of mobject.getFamily()) this.fixedInFrameMobjects.delete(familyMember.id);
    }
    return this;
  }

  remove_fixed_in_frame_mobjects(...mobjects: Mobject[]): this {
    return this.removeFixedInFrameMobjects(...mobjects);
  }

  setFrameCenter(pointLike: VectorLike): this {
    this.frame.setCenter(pointLike);
    return this;
  }

  set_frame_center(pointLike: VectorLike): this {
    return this.setFrameCenter(pointLike);
  }

  getFrameCenter(): Point3 {
    return this.frame.getCenter();
  }

  get_frame_center(): Point3 {
    return this.getFrameCenter();
  }

  setFrameWidth(width: number, stretch = true): this {
    this.frame.setFrameWidth(width, stretch);
    return this;
  }

  set_frame_width(width: number, stretch = true): this {
    return this.setFrameWidth(width, stretch);
  }

  setFrameHeight(height: number, stretch = true): this {
    this.frame.setFrameHeight(height, stretch);
    return this;
  }

  set_frame_height(height: number, stretch = true): this {
    return this.setFrameHeight(height, stretch);
  }

  setFrameSize(width: number, height: number): this {
    this.frame.setFrameSize(width, height);
    return this;
  }

  set_frame_size(width: number, height: number): this {
    return this.setFrameSize(width, height);
  }

  getFrameSize(): readonly [number, number] {
    return this.frame.getFrameSize();
  }

  get_frame_size(): readonly [number, number] {
    return this.getFrameSize();
  }

  autoZoom(mobjects: Mobject | readonly Mobject[], buff = 0.5, stretch = false): this {
    this.frame.autoZoom(mobjects, buff, stretch);
    return this;
  }

  auto_zoom(mobjects: Mobject | readonly Mobject[], buff = 0.5, stretch = false): Camera | CameraFrame | AnimationBuilder {
    return this.autoZoom(mobjects, buff, stretch);
  }

  captureMobjects(mobjects: readonly Mobject[]): RenderCommand[] {
    return mobjects.flatMap((mobject) => mobject.toRenderCommands()).map((command) => this.transformCommand(command));
  }

  capture_mobjects(mobjects: readonly Mobject[]): RenderCommand[] {
    return this.captureMobjects(mobjects);
  }

  captureMobject(mobject: Mobject): RenderCommand[] {
    return this.captureMobjects([mobject]);
  }

  capture_mobject(mobject: Mobject): RenderCommand[] {
    return this.captureMobject(mobject);
  }

  getMobjectsToDisplay(mobjects: readonly Mobject[], includeSubmobjects = true, excludedMobjects: readonly Mobject[] = []): Mobject[] {
    const excluded = new Set(excludedMobjects.flatMap((mobject) => mobject.getFamily()));
    const candidates = includeSubmobjects ? mobjects.flatMap((mobject) => mobject.getFamily()) : [...mobjects];
    const unique = uniqueMobjects(candidates).filter((mobject) => !excluded.has(mobject) && (mobject.hasPoints() || (mobject.submobjects.length === 0 && mobject.toRenderCommands().length > 0)));
    return this.useZIndex ? unique.sort((left, right) => left.zIndex - right.zIndex) : unique;
  }

  get_mobjects_to_display(mobjects: readonly Mobject[], include_submobjects = true, excluded_mobjects: readonly Mobject[] = []): Mobject[] {
    return this.getMobjectsToDisplay(mobjects, include_submobjects, excluded_mobjects);
  }

  transformPointsPreDisplay(_mobject: Mobject, points: readonly VectorLike[]): Point3[] {
    return points.map((value) => point(value));
  }

  transform_points_pre_display(mobject: Mobject, points: readonly VectorLike[]): Point3[] {
    return this.transformPointsPreDisplay(mobject, points);
  }

  pointsToSubpixelCoords(mobject: Mobject, points: readonly VectorLike[]): Array<readonly [number, number]> {
    const center = this.frameCenter;
    return this.transformPointsPreDisplay(mobject, points).map(([x, y]) => [
      (x - center[0]) * this.pixelWidth / Math.max(this.frameWidth, 1e-12) + this.pixelWidth / 2,
      (y - center[1]) * -this.pixelHeight / Math.max(this.frameHeight, 1e-12) + this.pixelHeight / 2
    ]);
  }

  points_to_subpixel_coords(mobject: Mobject, points: readonly VectorLike[]): Array<readonly [number, number]> {
    return this.pointsToSubpixelCoords(mobject, points);
  }

  pointsToPixelCoords(mobject: Mobject, points: readonly VectorLike[]): Array<readonly [number, number]> {
    return this.pointsToSubpixelCoords(mobject, points).map(([x, y]) => [Math.trunc(x), Math.trunc(y)]);
  }

  points_to_pixel_coords(mobject: Mobject, points: readonly VectorLike[]): Array<readonly [number, number]> {
    return this.pointsToPixelCoords(mobject, points);
  }

  onScreenPixels(pixelCoords: readonly (readonly [number, number])[]): boolean[] {
    return pixelCoords.map(([x, y]) => x >= 0 && x < this.pixelWidth && y >= 0 && y < this.pixelHeight);
  }

  on_screen_pixels(pixel_coords: readonly (readonly [number, number])[]): boolean[] {
    return this.onScreenPixels(pixel_coords);
  }

  adjustedThickness(thickness: number): number {
    return thickness * 14.2222222222 / Math.max(this.frameWidth, 1e-12);
  }

  adjusted_thickness(thickness: number): number {
    return this.adjustedThickness(thickness);
  }

  getCoordsOfAllPixels(): Array<readonly [number, number]> {
    const result: Array<readonly [number, number]> = [];
    for (let y = 0; y < this.pixelHeight; y += 1) {
      for (let x = 0; x < this.pixelWidth; x += 1) {
        result.push([
          this.frameCenter[0] + (x / Math.max(this.pixelWidth - 1, 1) - 0.5) * this.frameWidth,
          this.frameCenter[1] + (0.5 - y / Math.max(this.pixelHeight - 1, 1)) * this.frameHeight
        ]);
      }
    }
    return result;
  }

  get_coords_of_all_pixels(): Array<readonly [number, number]> {
    return this.getCoordsOfAllPixels();
  }

  makeBackgroundFromFunc(coordsToColorsFunc: (coords: readonly [number, number]) => readonly number[] | string): BrowserPixelArray {
    const data = new Uint8ClampedArray(this.pixelWidth * this.pixelHeight * 4);
    this.getCoordsOfAllPixels().forEach((coords, index) => {
      const color = coordsToColorsFunc(coords);
      const rgba = typeof color === "string" ? [...colorToRgb(color), 255] : normalizeRgba(color);
      data.set(rgba, index * 4);
    });
    return { width: this.pixelWidth, height: this.pixelHeight, data };
  }

  make_background_from_func(coords_to_colors_func: (coords: readonly [number, number]) => readonly number[] | string): BrowserPixelArray {
    return this.makeBackgroundFromFunc(coords_to_colors_func);
  }

  setBackground(pixelArray: BrowserPixelArray): this {
    this.background = clonePixelArray(pixelArray);
    return this.reset();
  }

  set_background(pixel_array: BrowserPixelArray): this {
    return this.setBackground(pixel_array);
  }

  setBackgroundFromFunc(coordsToColorsFunc: (coords: readonly [number, number]) => readonly number[] | string): this {
    return this.setBackground(this.makeBackgroundFromFunc(coordsToColorsFunc));
  }

  set_background_from_func(coords_to_colors_func: (coords: readonly [number, number]) => readonly number[] | string): this {
    return this.setBackgroundFromFunc(coords_to_colors_func);
  }

  setPixelArray(pixelArray: BrowserPixelArray): this {
    this.pixelArray = clonePixelArray(pixelArray);
    return this;
  }

  set_pixel_array(pixel_array: BrowserPixelArray): this {
    return this.setPixelArray(pixel_array);
  }

  getPixelArray(copy = false): BrowserPixelArray {
    this.pixelArray ??= solidPixelArray(this.pixelWidth, this.pixelHeight, this.backgroundColor, this.backgroundOpacity);
    return copy ? clonePixelArray(this.pixelArray) : this.pixelArray;
  }

  get_pixel_array(copy = false): BrowserPixelArray {
    return this.getPixelArray(copy);
  }

  getPixelShape(): readonly [number, number] {
    return [this.pixelHeight, this.pixelWidth];
  }

  get_pixel_shape(): readonly [number, number] {
    return this.getPixelShape();
  }

  setPixelShape(pixelHeight: number, pixelWidth: number): this {
    return this.resetPixelShape(pixelHeight, pixelWidth);
  }

  set_pixel_shape(pixel_height: number, pixel_width: number): this {
    return this.setPixelShape(pixel_height, pixel_width);
  }

  reset(): this {
    this.pixelArray = this.background ? clonePixelArray(this.background) : solidPixelArray(this.pixelWidth, this.pixelHeight, this.backgroundColor, this.backgroundOpacity);
    return this;
  }

  overlayRgbaArray(pixelArray: BrowserPixelArray, newArray: BrowserPixelArray): this {
    const overlay = newArray.width === pixelArray.width && newArray.height === pixelArray.height
      ? newArray
      : resizePixelArray(newArray, pixelArray.width, pixelArray.height);
    for (let index = 0; index < pixelArray.data.length; index += 4) {
      const alpha = overlay.data[index + 3]! / 255;
      for (let channel = 0; channel < 3; channel += 1) {
        pixelArray.data[index + channel] = Math.round(overlay.data[index + channel]! * alpha + pixelArray.data[index + channel]! * (1 - alpha));
      }
      pixelArray.data[index + 3] = Math.round(255 * (alpha + pixelArray.data[index + 3]! / 255 * (1 - alpha)));
    }
    return this;
  }

  overlay_rgba_array(pixel_array: BrowserPixelArray, new_array: BrowserPixelArray): this {
    return this.overlayRgbaArray(pixel_array, new_array);
  }

  getBackgroundColoredVMobjectDisplayer(): BackgroundColoredVMobjectDisplayer {
    this.backgroundColoredVMobjectDisplayer ??= new BackgroundColoredVMobjectDisplayer(this);
    return this.backgroundColoredVMobjectDisplayer;
  }

  get_background_colored_vmobject_displayer(): BackgroundColoredVMobjectDisplayer {
    return this.getBackgroundColoredVMobjectDisplayer();
  }

  typeOrRaise(mobject: Mobject): typeof Mobject {
    if (mobject instanceof Mobject) return Mobject;
    throw new TypeError("Camera can only render Mobject instances.");
  }

  type_or_raise(mobject: Mobject): typeof Mobject {
    return this.typeOrRaise(mobject);
  }

  getMobjectsIndicatingMovement(): Mobject[] {
    return [this.frame];
  }

  get_mobjects_indicating_movement(): Mobject[] {
    return this.getMobjectsIndicatingMovement();
  }

  resetPixelShape(pixelHeight: number, pixelWidth: number): this {
    this.pixelHeight = Math.max(1, Math.round(pixelHeight));
    this.pixelWidth = Math.max(1, Math.round(pixelWidth));
    if (this.background) this.background = resizePixelArray(this.background, this.pixelWidth, this.pixelHeight);
    if (this.pixelArray) this.pixelArray = resizePixelArray(this.pixelArray, this.pixelWidth, this.pixelHeight);
    return this;
  }

  reset_pixel_shape(pixelHeight: number, pixelWidth: number): this {
    return this.resetPixelShape(pixelHeight, pixelWidth);
  }

  resizeFrameShape(fixedDimension: 0 | 1 = 0): this {
    if (fixedDimension === 0) {
      this.setFrameHeight(this.frameWidth * this.pixelHeight / Math.max(this.pixelWidth, 1));
    } else {
      this.setFrameWidth(this.frameHeight * this.pixelWidth / Math.max(this.pixelHeight, 1));
    }
    return this;
  }

  resize_frame_shape(fixed_dimension: 0 | 1 = 0): this {
    return this.resizeFrameShape(fixed_dimension);
  }

  getFrameShape(): readonly [number, number] {
    return [this.frameHeight, this.frameWidth];
  }

  get_frame_shape(): readonly [number, number] {
    return this.getFrameShape();
  }

  isInFrame(mobject: Mobject): boolean {
    const box = mobject.getBoundingBox();
    const frame = this.frame.getBoundingBox();
    return box.max[0] >= frame.min[0] && box.min[0] <= frame.max[0] && box.max[1] >= frame.min[1] && box.min[1] <= frame.max[1];
  }

  is_in_frame(mobject: Mobject): boolean {
    return this.isInFrame(mobject);
  }

  get frameWidth(): number {
    return this.frame.getFrameWidth();
  }

  set frameWidth(value: number) {
    this.frame.setFrameWidth(value);
  }

  get frame_width(): number {
    return this.frameWidth;
  }

  set frame_width(value: number) {
    this.frameWidth = value;
  }

  get frameHeight(): number {
    return this.frame.getFrameHeight();
  }

  set frameHeight(value: number) {
    this.frame.setFrameHeight(value);
  }

  get frame_height(): number {
    return this.frameHeight;
  }

  set frame_height(value: number) {
    this.frameHeight = value;
  }

  get frameCenter(): Point3 {
    return this.frame.getCenter();
  }

  set frameCenter(value: VectorLike) {
    this.frame.moveTo(value);
  }

  get frame_center(): Point3 {
    return this.frameCenter;
  }

  set frame_center(value: VectorLike) {
    this.frameCenter = value;
  }

  protected transformCommand(command: RenderCommand): RenderCommand {
    return this.fixedInFrameMobjects.has(command.id) ? command : applyCameraToCommand(command, this.frame);
  }

  display(...mobjects: Mobject[]): { background: BrowserPixelArray; commands: RenderCommand[] } {
    return {
      background: this.getPixelArray(true),
      commands: this.captureMobjects(mobjects)
    };
  }

  display_mobjects(...mobjects: Mobject[]): { background: BrowserPixelArray; commands: RenderCommand[] } {
    return this.display(...mobjects);
  }

  displayMultipleMobjects(mobjects: readonly Mobject[]): { background: BrowserPixelArray; commands: RenderCommand[] } {
    return this.display(...mobjects);
  }

  display_multiple_mobjects(mobjects: readonly Mobject[]): { background: BrowserPixelArray; commands: RenderCommand[] } {
    return this.displayMultipleMobjects(mobjects);
  }

  copy(): Camera {
    const clone = new Camera({
      pixelWidth: this.pixelWidth,
      pixelHeight: this.pixelHeight,
      frameRate: this.frameRate,
      backgroundColor: this.backgroundColor,
      backgroundOpacity: this.backgroundOpacity,
      imageMode: this.imageMode,
      nChannels: this.nChannels,
      useZIndex: this.useZIndex
    });
    clone.frame.become(this.frame);
    for (const id of this.fixedInFrameMobjects) clone.fixedInFrameMobjects.add(id);
    if (this.background) clone.background = clonePixelArray(this.background);
    if (this.pixelArray) clone.pixelArray = clonePixelArray(this.pixelArray);
    return clone;
  }

  cloneForMobjectMap(map: Map<string, Mobject>): Camera {
    const clone = this.copy();
    map.set(this.frame.id, clone.frame);
    return clone;
  }
}

export class BackgroundColoredVMobjectDisplayer {
  pixelArray: BrowserPixelArray;

  constructor(readonly camera: Camera) {
    this.pixelArray = solidPixelArray(camera.pixelWidth, camera.pixelHeight, "#000000", 0);
  }

  resetPixelArray(): this {
    this.pixelArray.data.fill(0);
    return this;
  }

  reset_pixel_array(): this {
    return this.resetPixelArray();
  }

  getBackgroundArray(image: BrowserPixelArray): BrowserPixelArray {
    return clonePixelArray(image);
  }

  get_background_array(image: BrowserPixelArray): BrowserPixelArray {
    return this.getBackgroundArray(image);
  }

  resizeBackgroundArray(backgroundArray: BrowserPixelArray, newWidth: number, newHeight: number): BrowserPixelArray {
    return resizePixelArray(backgroundArray, Math.max(1, Math.round(newWidth)), Math.max(1, Math.round(newHeight)));
  }

  resize_background_array(background_array: BrowserPixelArray, new_width: number, new_height: number): BrowserPixelArray {
    return this.resizeBackgroundArray(background_array, new_width, new_height);
  }

  resizeBackgroundArrayToMatch(backgroundArray: BrowserPixelArray, pixelArray: BrowserPixelArray): BrowserPixelArray {
    return this.resizeBackgroundArray(backgroundArray, pixelArray.width, pixelArray.height);
  }

  resize_background_array_to_match(background_array: BrowserPixelArray, pixel_array: BrowserPixelArray): BrowserPixelArray {
    return this.resizeBackgroundArrayToMatch(background_array, pixel_array);
  }

  display(...mobjects: Mobject[]): { background: BrowserPixelArray; commands: RenderCommand[] } {
    return {
      background: clonePixelArray(this.pixelArray),
      commands: this.camera.captureMobjects(mobjects)
    };
  }
}

export interface MovingCameraOptions extends CameraOptions {
  fixedDimension?: 0 | 1;
  fixed_dimension?: 0 | 1;
  defaultFrameStrokeColor?: string;
  default_frame_stroke_color?: string;
  defaultFrameStrokeWidth?: number;
  default_frame_stroke_width?: number;
}

export class MovingCamera extends Camera {
  readonly fixedDimension: 0 | 1;

  constructor(options: MovingCameraOptions = {}) {
    super(options);
    this.fixedDimension = options.fixedDimension ?? options.fixed_dimension ?? 0;
    this.frame.setStyle({
      stroke: options.defaultFrameStrokeColor ?? options.default_frame_stroke_color ?? "#ffffff",
      strokeWidth: options.defaultFrameStrokeWidth ?? options.default_frame_stroke_width ?? 0
    });
  }

  autoZoomMobjects(mobjects: Mobject | readonly Mobject[], margin = 0, onlyMobjectsInFrame = false, animate = true): CameraFrame | AnimationBuilder {
    const items = (Array.isArray(mobjects) ? mobjects : [mobjects]).filter((mobject) => mobject !== this.frame && (!onlyMobjectsInFrame || this.isInFrame(mobject)));
    if (items.length === 0) throw new Error("Could not determine bounding box of the mobjects given to autoZoom");
    if (animate) return this.frame.animate.autoZoom(items, margin / 2, false);
    return this.frame.autoZoom(items, margin / 2, false);
  }

  auto_zoom_mobjects(mobjects: Mobject | readonly Mobject[], margin = 0, onlyMobjectsInFrame = false, animate = true): CameraFrame | AnimationBuilder {
    return this.autoZoomMobjects(mobjects, margin, onlyMobjectsInFrame, animate);
  }

  override auto_zoom(mobjects: Mobject | readonly Mobject[], margin = 0.5, onlyMobjectsInFrameOrStretch = false, animate?: boolean): MovingCamera | CameraFrame | AnimationBuilder {
    if (animate === undefined) return this.autoZoom(mobjects, margin, onlyMobjectsInFrameOrStretch);
    return this.autoZoomMobjects(mobjects, margin, onlyMobjectsInFrameOrStretch, animate);
  }

  override copy(): MovingCamera {
    const clone = new MovingCamera({
      fixedDimension: this.fixedDimension,
      pixelWidth: this.pixelWidth,
      pixelHeight: this.pixelHeight,
      frameRate: this.frameRate,
      backgroundColor: this.backgroundColor,
      backgroundOpacity: this.backgroundOpacity
    });
    clone.frame.become(this.frame);
    for (const id of this.fixedInFrameMobjects) clone.fixedInFrameMobjects.add(id);
    return clone;
  }
}

export class Scene {
  readonly mobjects: Mobject[] = [];
  readonly foregroundMobjects: Mobject[] = [];
  readonly timeline: TimelineSegment[] = [];
  readonly sections: SceneSection[] = [];
  readonly sounds: SoundCue[] = [];
  readonly subcaptions: SubcaptionCue[] = [];
  width: number;
  height: number;
  frameRate: number;
  background: string;
  camera: Camera;
  time = 0;
  private readonly frameCache = new Map<string, RenderFrame>();

  constructor(config: SceneConfig = {}) {
    this.width = config.width ?? config.pixelWidth ?? config.pixel_width ?? 1920;
    this.height = config.height ?? config.pixelHeight ?? config.pixel_height ?? 1080;
    this.frameRate = config.frameRate ?? config.frame_rate ?? 60;
    this.background = config.background ?? config.backgroundColor ?? config.background_color ?? BLACK;
    this.camera = config.camera ?? new Camera();
  }

  construct(): void {}

  setup(): void {}

  tearDown(): void {}

  tear_down(): void {
    this.tearDown();
  }

  render(): this {
    this.setup();
    this.construct();
    this.tearDown();
    return this;
  }

  renderTimeline(): this {
    return this.render();
  }

  add(...mobjects: Mobject[]): this {
    for (const mobject of mobjects) {
      if (!this.mobjects.includes(mobject) && !this.foregroundMobjects.includes(mobject)) this.mobjects.push(mobject);
    }
    this.clearFrameCache();
    return this;
  }

  remove(...mobjects: Mobject[]): this {
    this.restructureMobjects(mobjects, this.mobjects);
    this.restructureMobjects(mobjects, this.foregroundMobjects);
    for (const mobject of mobjects) {
      this.camera.removeFixedInFrameMobjects(mobject);
    }
    this.clearFrameCache();
    return this;
  }

  removeMobjectsByPredicate(predicate: (mobject: Mobject, index: number) => boolean, includeFamily = true): this {
    return this.remove(...this.filterMobjects(predicate, includeFamily));
  }

  remove_mobjects_by_predicate(predicate: (mobject: Mobject, index: number) => boolean, include_family = true): this {
    return this.removeMobjectsByPredicate(predicate, include_family);
  }

  removeMobjectsByName(name: string, includeFamily = true): this {
    return this.removeMobjectsByPredicate((mobject) => mobject.getName() === name, includeFamily);
  }

  remove_mobjects_by_name(name: string, include_family = true): this {
    return this.removeMobjectsByName(name, include_family);
  }

  removeMobjectsByType(type: new (...args: never[]) => Mobject, includeFamily = true): this {
    return this.removeMobjectsByPredicate((mobject) => mobject instanceof type, includeFamily);
  }

  remove_mobjects_by_type(type: new (...args: never[]) => Mobject, include_family = true): this {
    return this.removeMobjectsByType(type, include_family);
  }

  restructureMobjects(toRemove: readonly Mobject[], mobjectList: Mobject[] = this.mobjects): Mobject[] {
    const removed = new Set(toRemove.flatMap((mobject) => mobject.getFamily()));
    for (let index = mobjectList.length - 1; index >= 0; index -= 1) {
      const mobject = mobjectList[index]!;
      if (removed.has(mobject)) {
        mobjectList.splice(index, 1);
        continue;
      }
      removeFromFamily(mobject, removed);
      if (!mobject.hasPoints() && mobject.submobjects.length === 0) mobjectList.splice(index, 1);
    }
    this.clearFrameCache();
    return mobjectList;
  }

  restructure_mobjects(to_remove: readonly Mobject[], mobject_list: Mobject[] = this.mobjects): Mobject[] {
    return this.restructureMobjects(to_remove, mobject_list);
  }

  clear(): this {
    this.mobjects.length = 0;
    this.foregroundMobjects.length = 0;
    this.camera.fixedInFrameMobjects.clear();
    this.clearFrameCache();
    return this;
  }

  getMobjects(): Mobject[] {
    return [...this.mobjects];
  }

  get_mobjects(): Mobject[] {
    return this.getMobjects();
  }

  getForegroundMobjects(): Mobject[] {
    return [...this.foregroundMobjects];
  }

  get_foreground_mobjects(): Mobject[] {
    return this.getForegroundMobjects();
  }

  isForegroundMobject(mobject: Mobject): boolean {
    return this.foregroundMobjects.includes(mobject);
  }

  is_foreground_mobject(mobject: Mobject): boolean {
    return this.isForegroundMobject(mobject);
  }

  filterForegroundMobjects(predicate: (mobject: Mobject, index: number) => boolean): Mobject[] {
    return this.foregroundMobjects.filter(predicate);
  }

  filter_foreground_mobjects(predicate: (mobject: Mobject, index: number) => boolean): Mobject[] {
    return this.filterForegroundMobjects(predicate);
  }

  getForegroundMobjectByName(name: string): Mobject | undefined {
    return this.filterForegroundMobjects((mobject) => mobject.getName() === name)[0];
  }

  get_foreground_mobject_by_name(name: string): Mobject | undefined {
    return this.getForegroundMobjectByName(name);
  }

  getForegroundMobjectsByName(name: string): Mobject[] {
    return this.filterForegroundMobjects((mobject) => mobject.getName() === name);
  }

  get_foreground_mobjects_by_name(name: string): Mobject[] {
    return this.getForegroundMobjectsByName(name);
  }

  getForegroundMobjectsByType<T extends Mobject>(type: new (...args: never[]) => T): T[] {
    return this.filterForegroundMobjects((mobject) => mobject instanceof type) as T[];
  }

  get_foreground_mobjects_by_type<T extends Mobject>(type: new (...args: never[]) => T): T[] {
    return this.getForegroundMobjectsByType(type);
  }

  isFixedInFrameMobject(mobject: Mobject, includeFamily = true): boolean {
    const candidates = includeFamily ? mobject.getFamily() : [mobject];
    return candidates.some((candidate) => this.camera.fixedInFrameMobjects.has(candidate.id));
  }

  is_fixed_in_frame_mobject(mobject: Mobject, include_family = true): boolean {
    return this.isFixedInFrameMobject(mobject, include_family);
  }

  filterFixedInFrameMobjects(predicate: (mobject: Mobject, index: number) => boolean, includeFamily = true): Mobject[] {
    return this.filterMobjects((mobject, index) => this.camera.fixedInFrameMobjects.has(mobject.id) && predicate(mobject, index), includeFamily);
  }

  filter_fixed_in_frame_mobjects(predicate: (mobject: Mobject, index: number) => boolean, include_family = true): Mobject[] {
    return this.filterFixedInFrameMobjects(predicate, include_family);
  }

  getFixedInFrameMobjects(includeFamily = true): Mobject[] {
    return this.filterFixedInFrameMobjects(() => true, includeFamily);
  }

  get_fixed_in_frame_mobjects(include_family = true): Mobject[] {
    return this.getFixedInFrameMobjects(include_family);
  }

  getFixedInFrameMobjectByName(name: string, includeFamily = true): Mobject | undefined {
    return this.filterFixedInFrameMobjects((mobject) => mobject.getName() === name, includeFamily)[0];
  }

  get_fixed_in_frame_mobject_by_name(name: string, include_family = true): Mobject | undefined {
    return this.getFixedInFrameMobjectByName(name, include_family);
  }

  getFixedInFrameMobjectsByName(name: string, includeFamily = true): Mobject[] {
    return this.filterFixedInFrameMobjects((mobject) => mobject.getName() === name, includeFamily);
  }

  get_fixed_in_frame_mobjects_by_name(name: string, include_family = true): Mobject[] {
    return this.getFixedInFrameMobjectsByName(name, include_family);
  }

  getFixedInFrameMobjectsByType<T extends Mobject>(type: new (...args: never[]) => T, includeFamily = true): T[] {
    return this.filterFixedInFrameMobjects((mobject) => mobject instanceof type, includeFamily) as T[];
  }

  get_fixed_in_frame_mobjects_by_type<T extends Mobject>(type: new (...args: never[]) => T, include_family = true): T[] {
    return this.getFixedInFrameMobjectsByType(type, include_family);
  }

  getTopLevelMobjects(): Mobject[] {
    return [...this.mobjects, ...this.foregroundMobjects];
  }

  get_top_level_mobjects(): Mobject[] {
    return this.getTopLevelMobjects();
  }

  getMobjectFamilyMembers(): Mobject[] {
    return flattenMobjects(this.getTopLevelMobjects());
  }

  get_mobject_family_members(): Mobject[] {
    return this.getMobjectFamilyMembers();
  }

  mapMobjects<T>(mapper: (mobject: Mobject, index: number) => T, includeFamily = true): T[] {
    const mobjects = includeFamily ? this.getMobjectFamilyMembers() : this.getTopLevelMobjects();
    return mobjects.map(mapper);
  }

  map_mobjects<T>(mapper: (mobject: Mobject, index: number) => T, include_family = true): T[] {
    return this.mapMobjects(mapper, include_family);
  }

  filterMobjects(predicate: (mobject: Mobject, index: number) => boolean, includeFamily = true): Mobject[] {
    const mobjects = includeFamily ? this.getMobjectFamilyMembers() : this.getTopLevelMobjects();
    return mobjects.filter(predicate);
  }

  filter_mobjects(predicate: (mobject: Mobject, index: number) => boolean, include_family = true): Mobject[] {
    return this.filterMobjects(predicate, include_family);
  }

  getMobjectByName(name: string, includeFamily = true): Mobject | undefined {
    return this.filterMobjects((mobject) => mobject.getName() === name, includeFamily)[0];
  }

  get_mobject_by_name(name: string, include_family = true): Mobject | undefined {
    return this.getMobjectByName(name, include_family);
  }

  getMobjectsByName(name: string, includeFamily = true): Mobject[] {
    return this.filterMobjects((mobject) => mobject.getName() === name, includeFamily);
  }

  get_mobjects_by_name(name: string, include_family = true): Mobject[] {
    return this.getMobjectsByName(name, include_family);
  }

  getMobjectsByType<T extends Mobject>(type: new (...args: never[]) => T, includeFamily = true): T[] {
    return this.filterMobjects((mobject) => mobject instanceof type, includeFamily) as T[];
  }

  get_mobjects_by_type<T extends Mobject>(type: new (...args: never[]) => T, include_family = true): T[] {
    return this.getMobjectsByType(type, include_family);
  }

  private filterTopLevelNormalMobjects(predicate: (mobject: Mobject, index: number) => boolean, includeFamily: boolean): Mobject[] {
    const topLevel = new Set(this.mobjects);
    return this.filterMobjects(predicate, includeFamily).filter((mobject) => topLevel.has(mobject));
  }

  addUpdaterToMobjectsByPredicate(predicate: (mobject: Mobject, index: number) => boolean, updater: Updater<Mobject>, indexOrOptions?: number | AddUpdaterOptions, callUpdater = false, includeFamily = true): this {
    this.filterMobjects(predicate, includeFamily).forEach((mobject) => mobject.addUpdater(updater, indexOrOptions, callUpdater));
    return this;
  }

  add_updater_to_mobjects_by_predicate(predicate: (mobject: Mobject, index: number) => boolean, updater: Updater<Mobject>, index_or_options?: number | AddUpdaterOptions, call_updater = false, include_family = true): this {
    return this.addUpdaterToMobjectsByPredicate(predicate, updater, index_or_options, call_updater, include_family);
  }

  addUpdaterToMobjectsByName(name: string, updater: Updater<Mobject>, indexOrOptions?: number | AddUpdaterOptions, callUpdater = false, includeFamily = true): this {
    return this.addUpdaterToMobjectsByPredicate((mobject) => mobject.getName() === name, updater, indexOrOptions, callUpdater, includeFamily);
  }

  add_updater_to_mobjects_by_name(name: string, updater: Updater<Mobject>, index_or_options?: number | AddUpdaterOptions, call_updater = false, include_family = true): this {
    return this.addUpdaterToMobjectsByName(name, updater, index_or_options, call_updater, include_family);
  }

  addUpdaterToMobjectsByType(type: new (...args: never[]) => Mobject, updater: Updater<Mobject>, indexOrOptions?: number | AddUpdaterOptions, callUpdater = false, includeFamily = true): this {
    return this.addUpdaterToMobjectsByPredicate((mobject) => mobject instanceof type, updater, indexOrOptions, callUpdater, includeFamily);
  }

  add_updater_to_mobjects_by_type(type: new (...args: never[]) => Mobject, updater: Updater<Mobject>, index_or_options?: number | AddUpdaterOptions, call_updater = false, include_family = true): this {
    return this.addUpdaterToMobjectsByType(type, updater, index_or_options, call_updater, include_family);
  }

  removeUpdaterFromMobjectsByPredicate(predicate: (mobject: Mobject, index: number) => boolean, updater: Updater<Mobject>, includeFamily = true): this {
    this.filterMobjects(predicate, includeFamily).forEach((mobject) => mobject.removeUpdater(updater));
    return this;
  }

  remove_updater_from_mobjects_by_predicate(predicate: (mobject: Mobject, index: number) => boolean, updater: Updater<Mobject>, include_family = true): this {
    return this.removeUpdaterFromMobjectsByPredicate(predicate, updater, include_family);
  }

  removeUpdaterFromMobjectsByName(name: string, updater: Updater<Mobject>, includeFamily = true): this {
    return this.removeUpdaterFromMobjectsByPredicate((mobject) => mobject.getName() === name, updater, includeFamily);
  }

  remove_updater_from_mobjects_by_name(name: string, updater: Updater<Mobject>, include_family = true): this {
    return this.removeUpdaterFromMobjectsByName(name, updater, include_family);
  }

  removeUpdaterFromMobjectsByType(type: new (...args: never[]) => Mobject, updater: Updater<Mobject>, includeFamily = true): this {
    return this.removeUpdaterFromMobjectsByPredicate((mobject) => mobject instanceof type, updater, includeFamily);
  }

  remove_updater_from_mobjects_by_type(type: new (...args: never[]) => Mobject, updater: Updater<Mobject>, include_family = true): this {
    return this.removeUpdaterFromMobjectsByType(type, updater, include_family);
  }

  clearUpdatersFromMobjectsByPredicate(predicate: (mobject: Mobject, index: number) => boolean, recursive = true, includeFamily = true): this {
    this.filterMobjects(predicate, includeFamily).forEach((mobject) => mobject.clearUpdaters(recursive));
    return this;
  }

  clear_updaters_from_mobjects_by_predicate(predicate: (mobject: Mobject, index: number) => boolean, recursive = true, include_family = true): this {
    return this.clearUpdatersFromMobjectsByPredicate(predicate, recursive, include_family);
  }

  clearUpdatersFromMobjectsByName(name: string, recursive = true, includeFamily = true): this {
    return this.clearUpdatersFromMobjectsByPredicate((mobject) => mobject.getName() === name, recursive, includeFamily);
  }

  clear_updaters_from_mobjects_by_name(name: string, recursive = true, include_family = true): this {
    return this.clearUpdatersFromMobjectsByName(name, recursive, include_family);
  }

  clearUpdatersFromMobjectsByType(type: new (...args: never[]) => Mobject, recursive = true, includeFamily = true): this {
    return this.clearUpdatersFromMobjectsByPredicate((mobject) => mobject instanceof type, recursive, includeFamily);
  }

  clear_updaters_from_mobjects_by_type(type: new (...args: never[]) => Mobject, recursive = true, include_family = true): this {
    return this.clearUpdatersFromMobjectsByType(type, recursive, include_family);
  }

  setMobjectColorByPredicate(predicate: (mobject: Mobject, index: number) => boolean, color: Color, includeFamily = true): this {
    this.filterMobjects(predicate, includeFamily).forEach((mobject) => mobject.setColor(color));
    this.clearFrameCache();
    return this;
  }

  set_mobject_color_by_predicate(predicate: (mobject: Mobject, index: number) => boolean, color: Color, include_family = true): this {
    return this.setMobjectColorByPredicate(predicate, color, include_family);
  }

  setMobjectOpacityByPredicate(predicate: (mobject: Mobject, index: number) => boolean, opacity: number, includeFamily = true): this {
    this.filterMobjects(predicate, includeFamily).forEach((mobject) => mobject.setOpacity(opacity));
    this.clearFrameCache();
    return this;
  }

  set_mobject_opacity_by_predicate(predicate: (mobject: Mobject, index: number) => boolean, opacity: number, include_family = true): this {
    return this.setMobjectOpacityByPredicate(predicate, opacity, include_family);
  }

  setMobjectZIndexByPredicate(predicate: (mobject: Mobject, index: number) => boolean, zIndex: number, includeFamily = true): this {
    this.filterMobjects(predicate, includeFamily).forEach((mobject) => mobject.setZIndex(zIndex));
    this.clearFrameCache();
    return this;
  }

  set_mobject_z_index_by_predicate(predicate: (mobject: Mobject, index: number) => boolean, z_index: number, include_family = true): this {
    return this.setMobjectZIndexByPredicate(predicate, z_index, include_family);
  }

  setMobjectStyleByPredicate(predicate: (mobject: Mobject, index: number) => boolean, style: Parameters<Mobject["setStyle"]>[0] = {}, includeFamily = true): this {
    this.filterMobjects(predicate, includeFamily).forEach((mobject) => mobject.setStyle(style));
    this.clearFrameCache();
    return this;
  }

  set_mobject_style_by_predicate(predicate: (mobject: Mobject, index: number) => boolean, style: Parameters<Mobject["setStyle"]>[0] = {}, include_family = true): this {
    return this.setMobjectStyleByPredicate(predicate, style, include_family);
  }

  setMobjectColorByName(name: string, color: Color, includeFamily = true): this {
    return this.setMobjectColorByPredicate((mobject) => mobject.getName() === name, color, includeFamily);
  }

  set_mobject_color_by_name(name: string, color: Color, include_family = true): this {
    return this.setMobjectColorByName(name, color, include_family);
  }

  setMobjectOpacityByName(name: string, opacity: number, includeFamily = true): this {
    return this.setMobjectOpacityByPredicate((mobject) => mobject.getName() === name, opacity, includeFamily);
  }

  set_mobject_opacity_by_name(name: string, opacity: number, include_family = true): this {
    return this.setMobjectOpacityByName(name, opacity, include_family);
  }

  setMobjectZIndexByName(name: string, zIndex: number, includeFamily = true): this {
    return this.setMobjectZIndexByPredicate((mobject) => mobject.getName() === name, zIndex, includeFamily);
  }

  set_mobject_z_index_by_name(name: string, z_index: number, include_family = true): this {
    return this.setMobjectZIndexByName(name, z_index, include_family);
  }

  setMobjectStyleByName(name: string, style: Parameters<Mobject["setStyle"]>[0] = {}, includeFamily = true): this {
    return this.setMobjectStyleByPredicate((mobject) => mobject.getName() === name, style, includeFamily);
  }

  set_mobject_style_by_name(name: string, style: Parameters<Mobject["setStyle"]>[0] = {}, include_family = true): this {
    return this.setMobjectStyleByName(name, style, include_family);
  }

  setMobjectColorByType(type: new (...args: never[]) => Mobject, color: Color, includeFamily = true): this {
    return this.setMobjectColorByPredicate((mobject) => mobject instanceof type, color, includeFamily);
  }

  set_mobject_color_by_type(type: new (...args: never[]) => Mobject, color: Color, include_family = true): this {
    return this.setMobjectColorByType(type, color, include_family);
  }

  setMobjectOpacityByType(type: new (...args: never[]) => Mobject, opacity: number, includeFamily = true): this {
    return this.setMobjectOpacityByPredicate((mobject) => mobject instanceof type, opacity, includeFamily);
  }

  set_mobject_opacity_by_type(type: new (...args: never[]) => Mobject, opacity: number, include_family = true): this {
    return this.setMobjectOpacityByType(type, opacity, include_family);
  }

  setMobjectZIndexByType(type: new (...args: never[]) => Mobject, zIndex: number, includeFamily = true): this {
    return this.setMobjectZIndexByPredicate((mobject) => mobject instanceof type, zIndex, includeFamily);
  }

  set_mobject_z_index_by_type(type: new (...args: never[]) => Mobject, z_index: number, include_family = true): this {
    return this.setMobjectZIndexByType(type, z_index, include_family);
  }

  setMobjectStyleByType(type: new (...args: never[]) => Mobject, style: Parameters<Mobject["setStyle"]>[0] = {}, includeFamily = true): this {
    return this.setMobjectStyleByPredicate((mobject) => mobject instanceof type, style, includeFamily);
  }

  set_mobject_style_by_type(type: new (...args: never[]) => Mobject, style: Parameters<Mobject["setStyle"]>[0] = {}, include_family = true): this {
    return this.setMobjectStyleByType(type, style, include_family);
  }

  isInScene(mobject: Mobject): boolean {
    return this.getMobjectFamilyMembers().includes(mobject);
  }

  is_in_scene(mobject: Mobject): boolean {
    return this.isInScene(mobject);
  }

  bringToFront(...mobjects: Mobject[]): this {
    for (const mobject of mobjects) {
      const index = this.mobjects.indexOf(mobject);
      if (index >= 0) this.mobjects.splice(index, 1);
      if (!this.foregroundMobjects.includes(mobject)) this.mobjects.push(mobject);
    }
    this.clearFrameCache();
    return this;
  }

  bring_to_front(...mobjects: Mobject[]): this {
    return this.bringToFront(...mobjects);
  }

  bringMobjectsToFrontByPredicate(predicate: (mobject: Mobject, index: number) => boolean, includeFamily = false): this {
    return this.bringToFront(...this.filterTopLevelNormalMobjects(predicate, includeFamily));
  }

  bring_mobjects_to_front_by_predicate(predicate: (mobject: Mobject, index: number) => boolean, include_family = false): this {
    return this.bringMobjectsToFrontByPredicate(predicate, include_family);
  }

  bringMobjectsToFrontByName(name: string, includeFamily = false): this {
    return this.bringMobjectsToFrontByPredicate((mobject) => mobject.getName() === name, includeFamily);
  }

  bring_mobjects_to_front_by_name(name: string, include_family = false): this {
    return this.bringMobjectsToFrontByName(name, include_family);
  }

  bringMobjectsToFrontByType(type: new (...args: never[]) => Mobject, includeFamily = false): this {
    return this.bringMobjectsToFrontByPredicate((mobject) => mobject instanceof type, includeFamily);
  }

  bring_mobjects_to_front_by_type(type: new (...args: never[]) => Mobject, include_family = false): this {
    return this.bringMobjectsToFrontByType(type, include_family);
  }

  bringToBack(...mobjects: Mobject[]): this {
    for (const mobject of [...mobjects].reverse()) {
      const index = this.mobjects.indexOf(mobject);
      if (index >= 0) this.mobjects.splice(index, 1);
      if (!this.foregroundMobjects.includes(mobject)) this.mobjects.unshift(mobject);
    }
    this.clearFrameCache();
    return this;
  }

  bring_to_back(...mobjects: Mobject[]): this {
    return this.bringToBack(...mobjects);
  }

  bringMobjectsToBackByPredicate(predicate: (mobject: Mobject, index: number) => boolean, includeFamily = false): this {
    return this.bringToBack(...this.filterTopLevelNormalMobjects(predicate, includeFamily));
  }

  bring_mobjects_to_back_by_predicate(predicate: (mobject: Mobject, index: number) => boolean, include_family = false): this {
    return this.bringMobjectsToBackByPredicate(predicate, include_family);
  }

  bringMobjectsToBackByName(name: string, includeFamily = false): this {
    return this.bringMobjectsToBackByPredicate((mobject) => mobject.getName() === name, includeFamily);
  }

  bring_mobjects_to_back_by_name(name: string, include_family = false): this {
    return this.bringMobjectsToBackByName(name, include_family);
  }

  bringMobjectsToBackByType(type: new (...args: never[]) => Mobject, includeFamily = false): this {
    return this.bringMobjectsToBackByPredicate((mobject) => mobject instanceof type, includeFamily);
  }

  bring_mobjects_to_back_by_type(type: new (...args: never[]) => Mobject, include_family = false): this {
    return this.bringMobjectsToBackByType(type, include_family);
  }

  addToBack(...mobjects: Mobject[]): this {
    for (const mobject of [...mobjects].reverse()) {
      if (!this.mobjects.includes(mobject) && !this.foregroundMobjects.includes(mobject)) this.mobjects.unshift(mobject);
    }
    this.clearFrameCache();
    return this;
  }

  add_to_back(...mobjects: Mobject[]): this {
    return this.addToBack(...mobjects);
  }

  replace(oldMobject: Mobject, newMobject: Mobject): this {
    replaceInMobjectList(this.mobjects, oldMobject, newMobject);
    replaceInMobjectList(this.foregroundMobjects, oldMobject, newMobject);
    if (this.camera.fixedInFrameMobjects.has(oldMobject.id)) {
      this.camera.removeFixedInFrameMobjects(oldMobject).addFixedInFrameMobjects(newMobject);
    }
    this.clearFrameCache();
    return this;
  }

  replace_mobject(old_mobject: Mobject, new_mobject: Mobject): this {
    return this.replace(old_mobject, new_mobject);
  }

  replaceMobjectByPredicate(predicate: (mobject: Mobject, index: number) => boolean, replacement: Mobject | ((mobject: Mobject, index: number) => Mobject), includeFamily = true): this {
    const [matched] = this.filterMobjects(predicate, includeFamily);
    if (!matched) return this;
    const replacementMobject = typeof replacement === "function" ? replacement(matched, 0) : replacement;
    return this.replace(matched, replacementMobject);
  }

  replace_mobject_by_predicate(predicate: (mobject: Mobject, index: number) => boolean, replacement: Mobject | ((mobject: Mobject, index: number) => Mobject), include_family = true): this {
    return this.replaceMobjectByPredicate(predicate, replacement, include_family);
  }

  replaceMobjectByName(name: string, replacement: Mobject | ((mobject: Mobject, index: number) => Mobject), includeFamily = true): this {
    return this.replaceMobjectByPredicate((mobject) => mobject.getName() === name, replacement, includeFamily);
  }

  replace_mobject_by_name(name: string, replacement: Mobject | ((mobject: Mobject, index: number) => Mobject), include_family = true): this {
    return this.replaceMobjectByName(name, replacement, include_family);
  }

  replaceMobjectByType(type: new (...args: never[]) => Mobject, replacement: Mobject | ((mobject: Mobject, index: number) => Mobject), includeFamily = true): this {
    return this.replaceMobjectByPredicate((mobject) => mobject instanceof type, replacement, includeFamily);
  }

  replace_mobject_by_type(type: new (...args: never[]) => Mobject, replacement: Mobject | ((mobject: Mobject, index: number) => Mobject), include_family = true): this {
    return this.replaceMobjectByType(type, replacement, include_family);
  }

  replaceMobjectsByPredicate(predicate: (mobject: Mobject, index: number) => boolean, replacementFactory: (mobject: Mobject, index: number) => Mobject, includeFamily = true): this {
    const matches = this.filterMobjects(predicate, includeFamily);
    matches.forEach((mobject, index) => this.replace(mobject, replacementFactory(mobject, index)));
    return this;
  }

  replace_mobjects_by_predicate(predicate: (mobject: Mobject, index: number) => boolean, replacement_factory: (mobject: Mobject, index: number) => Mobject, include_family = true): this {
    return this.replaceMobjectsByPredicate(predicate, replacement_factory, include_family);
  }

  replaceMobjectsByName(name: string, replacementFactory: (mobject: Mobject, index: number) => Mobject, includeFamily = true): this {
    return this.replaceMobjectsByPredicate((mobject) => mobject.getName() === name, replacementFactory, includeFamily);
  }

  replace_mobjects_by_name(name: string, replacement_factory: (mobject: Mobject, index: number) => Mobject, include_family = true): this {
    return this.replaceMobjectsByName(name, replacement_factory, include_family);
  }

  replaceMobjectsByType(type: new (...args: never[]) => Mobject, replacementFactory: (mobject: Mobject, index: number) => Mobject, includeFamily = true): this {
    return this.replaceMobjectsByPredicate((mobject) => mobject instanceof type, replacementFactory, includeFamily);
  }

  replace_mobjects_by_type(type: new (...args: never[]) => Mobject, replacement_factory: (mobject: Mobject, index: number) => Mobject, include_family = true): this {
    return this.replaceMobjectsByType(type, replacement_factory, include_family);
  }

  addForegroundMobjects(...mobjects: Mobject[]): this {
    for (const mobject of mobjects) {
      const index = this.mobjects.indexOf(mobject);
      if (index >= 0) this.mobjects.splice(index, 1);
      if (!this.foregroundMobjects.includes(mobject)) this.foregroundMobjects.push(mobject);
    }
    this.clearFrameCache();
    return this;
  }

  add_foreground_mobjects(...mobjects: Mobject[]): this {
    return this.addForegroundMobjects(...mobjects);
  }

  addForegroundMobjectsByPredicate(predicate: (mobject: Mobject, index: number) => boolean, includeFamily = false): this {
    return this.addForegroundMobjects(...this.filterTopLevelNormalMobjects(predicate, includeFamily));
  }

  add_foreground_mobjects_by_predicate(predicate: (mobject: Mobject, index: number) => boolean, include_family = false): this {
    return this.addForegroundMobjectsByPredicate(predicate, include_family);
  }

  addForegroundMobjectsByName(name: string, includeFamily = false): this {
    return this.addForegroundMobjectsByPredicate((mobject) => mobject.getName() === name, includeFamily);
  }

  add_foreground_mobjects_by_name(name: string, include_family = false): this {
    return this.addForegroundMobjectsByName(name, include_family);
  }

  addForegroundMobjectsByType(type: new (...args: never[]) => Mobject, includeFamily = false): this {
    return this.addForegroundMobjectsByPredicate((mobject) => mobject instanceof type, includeFamily);
  }

  add_foreground_mobjects_by_type(type: new (...args: never[]) => Mobject, include_family = false): this {
    return this.addForegroundMobjectsByType(type, include_family);
  }

  removeForegroundMobjects(...mobjects: Mobject[]): this {
    for (const mobject of mobjects) {
      const index = this.foregroundMobjects.indexOf(mobject);
      if (index >= 0) this.foregroundMobjects.splice(index, 1);
    }
    this.clearFrameCache();
    return this;
  }

  remove_foreground_mobjects(...mobjects: Mobject[]): this {
    return this.removeForegroundMobjects(...mobjects);
  }

  removeForegroundMobjectsByPredicate(predicate: (mobject: Mobject, index: number) => boolean): this {
    return this.removeForegroundMobjects(...this.foregroundMobjects.filter(predicate));
  }

  remove_foreground_mobjects_by_predicate(predicate: (mobject: Mobject, index: number) => boolean): this {
    return this.removeForegroundMobjectsByPredicate(predicate);
  }

  removeForegroundMobjectsByName(name: string): this {
    return this.removeForegroundMobjectsByPredicate((mobject) => mobject.getName() === name);
  }

  remove_foreground_mobjects_by_name(name: string): this {
    return this.removeForegroundMobjectsByName(name);
  }

  removeForegroundMobjectsByType(type: new (...args: never[]) => Mobject): this {
    return this.removeForegroundMobjectsByPredicate((mobject) => mobject instanceof type);
  }

  remove_foreground_mobjects_by_type(type: new (...args: never[]) => Mobject): this {
    return this.removeForegroundMobjectsByType(type);
  }

  addFixedInFrameMobjects(...mobjects: Mobject[]): this {
    this.camera.addFixedInFrameMobjects(...mobjects);
    this.addForegroundMobjects(...mobjects);
    this.clearFrameCache();
    return this;
  }

  add_fixed_in_frame_mobjects(...mobjects: Mobject[]): this {
    return this.addFixedInFrameMobjects(...mobjects);
  }

  addFixedInFrameMobjectsByPredicate(predicate: (mobject: Mobject, index: number) => boolean, includeFamily = false): this {
    return this.addFixedInFrameMobjects(...this.filterTopLevelNormalMobjects(predicate, includeFamily));
  }

  add_fixed_in_frame_mobjects_by_predicate(predicate: (mobject: Mobject, index: number) => boolean, include_family = false): this {
    return this.addFixedInFrameMobjectsByPredicate(predicate, include_family);
  }

  addFixedInFrameMobjectsByName(name: string, includeFamily = false): this {
    return this.addFixedInFrameMobjectsByPredicate((mobject) => mobject.getName() === name, includeFamily);
  }

  add_fixed_in_frame_mobjects_by_name(name: string, include_family = false): this {
    return this.addFixedInFrameMobjectsByName(name, include_family);
  }

  addFixedInFrameMobjectsByType(type: new (...args: never[]) => Mobject, includeFamily = false): this {
    return this.addFixedInFrameMobjectsByPredicate((mobject) => mobject instanceof type, includeFamily);
  }

  add_fixed_in_frame_mobjects_by_type(type: new (...args: never[]) => Mobject, include_family = false): this {
    return this.addFixedInFrameMobjectsByType(type, include_family);
  }

  removeFixedInFrameMobjects(...mobjects: Mobject[]): this {
    this.camera.removeFixedInFrameMobjects(...mobjects);
    this.clearFrameCache();
    return this;
  }

  remove_fixed_in_frame_mobjects(...mobjects: Mobject[]): this {
    return this.removeFixedInFrameMobjects(...mobjects);
  }

  removeFixedInFrameMobjectsByPredicate(predicate: (mobject: Mobject, index: number) => boolean, includeFamily = true): this {
    return this.removeFixedInFrameMobjects(...this.filterMobjects(predicate, includeFamily));
  }

  remove_fixed_in_frame_mobjects_by_predicate(predicate: (mobject: Mobject, index: number) => boolean, include_family = true): this {
    return this.removeFixedInFrameMobjectsByPredicate(predicate, include_family);
  }

  removeFixedInFrameMobjectsByName(name: string, includeFamily = true): this {
    return this.removeFixedInFrameMobjectsByPredicate((mobject) => mobject.getName() === name, includeFamily);
  }

  remove_fixed_in_frame_mobjects_by_name(name: string, include_family = true): this {
    return this.removeFixedInFrameMobjectsByName(name, include_family);
  }

  removeFixedInFrameMobjectsByType(type: new (...args: never[]) => Mobject, includeFamily = true): this {
    return this.removeFixedInFrameMobjectsByPredicate((mobject) => mobject instanceof type, includeFamily);
  }

  remove_fixed_in_frame_mobjects_by_type(type: new (...args: never[]) => Mobject, include_family = true): this {
    return this.removeFixedInFrameMobjectsByType(type, include_family);
  }

  getAttrs(...keys: string[]): unknown[] {
    return keys.map((key) => (this as unknown as Record<string, unknown>)[key]);
  }

  get_attrs(...keys: string[]): unknown[] {
    return this.getAttrs(...keys);
  }

  compileAnimations(...items: Array<ScenePlayItem | ScenePlayOptions>): Animation[] {
    const options = extractPlayOptions(items);
    const playItems = items.filter((item): item is ScenePlayItem => item instanceof Animation || item instanceof AnimationBuilder);
    const builderOptions: ScenePlayOptions[] = [];
    const animations = playItems.map((item) => {
      if (item instanceof Animation) return item;
      const built = item.build();
      builderOptions.push(built.options);
      return new MethodAnimation(built.mobject, built.applyTo, { ...built.options, ...withoutLagRatio(options) });
    });
    return applyPlayOptions(animations, mergePlayOptions(builderOptions, options));
  }

  compile_animations(...items: Array<ScenePlayItem | ScenePlayOptions>): Animation[] {
    return this.compileAnimations(...items);
  }

  getTimeline(): TimelineSegment[] {
    return this.timeline.map(copyTimelineSegment);
  }

  get_timeline(): TimelineSegment[] {
    return this.getTimeline();
  }

  getTimelineSegments(): TimelineSegment[] {
    return this.getTimeline();
  }

  get_timeline_segments(): TimelineSegment[] {
    return this.getTimelineSegments();
  }

  getTimelineSegmentCount(): number {
    return this.timeline.length;
  }

  get_timeline_segment_count(): number {
    return this.getTimelineSegmentCount();
  }

  getTimelineSegment(index: number): TimelineSegment | undefined {
    return copyTimelineSegmentOrUndefined(this.timeline[index]);
  }

  get_timeline_segment(index: number): TimelineSegment | undefined {
    return this.getTimelineSegment(index);
  }

  getLastTimelineSegment(): TimelineSegment | undefined {
    const segment = this.timeline.at(-1);
    return segment ? copyTimelineSegment(segment) : undefined;
  }

  get_last_timeline_segment(): TimelineSegment | undefined {
    return this.getLastTimelineSegment();
  }

  getTimelineSegmentAtTime(time: number): TimelineSegment | undefined {
    return copyTimelineSegmentOrUndefined(this.timeline.find((segment) => time >= segment.start && time <= segment.start + segment.duration));
  }

  get_timeline_segment_at_time(time: number): TimelineSegment | undefined {
    return this.getTimelineSegmentAtTime(time);
  }

  getTimelineSegmentIndexAtTime(time: number): number {
    return this.timeline.findIndex((segment) => time >= segment.start && time <= segment.start + segment.duration);
  }

  get_timeline_segment_index_at_time(time: number): number {
    return this.getTimelineSegmentIndexAtTime(time);
  }

  getTimelineStarts(): number[] {
    return this.timeline.map((segment) => segment.start);
  }

  get_timeline_starts(): number[] {
    return this.getTimelineStarts();
  }

  getTimelineEnds(): number[] {
    return this.timeline.map((segment) => segment.start + segment.duration);
  }

  get_timeline_ends(): number[] {
    return this.getTimelineEnds();
  }

  getTimelineDurations(): number[] {
    return this.timeline.map((segment) => segment.duration);
  }

  get_timeline_durations(): number[] {
    return this.getTimelineDurations();
  }

  getTimelineSegmentAlpha(time: number): number | undefined {
    const segment = this.timeline.find((candidate) => time >= candidate.start && time <= candidate.start + candidate.duration);
    if (!segment) return undefined;
    if (segment.duration <= 0) return 1;
    return Math.max(0, Math.min(1, (time - segment.start) / segment.duration));
  }

  get_timeline_segment_alpha(time: number): number | undefined {
    return this.getTimelineSegmentAlpha(time);
  }

  getAnimationsAtTime(time: number): Animation[] {
    const segment = this.timeline.find((candidate) => time >= candidate.start && time <= candidate.start + candidate.duration);
    return segment ? [...segment.animations] : [];
  }

  get_animations_at_time(time: number): Animation[] {
    return this.getAnimationsAtTime(time);
  }

  getAnimationCountAtTime(time: number): number {
    return this.getAnimationsAtTime(time).length;
  }

  get_animation_count_at_time(time: number): number {
    return this.getAnimationCountAtTime(time);
  }

  getTimelineDuration(): number {
    return this.duration;
  }

  get_timeline_duration(): number {
    return this.getTimelineDuration();
  }

  getRunTime(animations: readonly Animation[]): number {
    return Math.max(0, ...animations.map((animation) => animation.runTime));
  }

  get_run_time(animations: readonly Animation[]): number {
    return this.getRunTime(animations);
  }

  getMovingMobjects(...animations: Animation[]): Mobject[] {
    const moving = animations.flatMap(animationMobjects);
    return uniqueMobjects(moving.flatMap((mobject) => mobject.getFamily()));
  }

  get_moving_mobjects(...animations: Animation[]): Mobject[] {
    return this.getMovingMobjects(...animations);
  }

  getMovingAndStaticMobjects(animations: readonly Animation[]): readonly [Mobject[], Mobject[]] {
    const moving = this.getMovingMobjects(...animations);
    const movingSet = new Set(moving);
    return [moving, this.getMobjectFamilyMembers().filter((mobject) => !movingSet.has(mobject))];
  }

  get_moving_and_static_mobjects(animations: readonly Animation[]): readonly [Mobject[], Mobject[]] {
    return this.getMovingAndStaticMobjects(animations);
  }

  shouldMobjectsUpdate(animations: readonly Animation[] = this.timeline.at(-1)?.animations ?? []): boolean {
    return this.getMobjectFamilyMembers().some((mobject) => mobject.hasUpdaters())
      || animations.some((animation) => !animation.suspendMobjectUpdating);
  }

  should_mobjects_update(animations: readonly Animation[] = this.timeline.at(-1)?.animations ?? []): boolean {
    return this.shouldMobjectsUpdate(animations);
  }

  isCurrentAnimationFrozenFrame(): boolean {
    const current = this.timeline.at(-1);
    return current !== undefined && current.animations.length === 0 && (current.frozenFrame === true || !this.shouldMobjectsUpdate());
  }

  is_current_animation_frozen_frame(): boolean {
    return this.isCurrentAnimationFrozenFrame();
  }

  updateMobjects(dt: number): this {
    for (const mobject of this.getMobjectFamilyMembers()) mobject.update(dt);
    this.clearFrameCache();
    return this;
  }

  update_mobjects(dt: number): this {
    return this.updateMobjects(dt);
  }

  play(...items: Array<ScenePlayItem | ScenePlayOptions>): this {
    const rawOptions = items.at(-1);
    const options = rawOptions && !(rawOptions instanceof Animation) && !(rawOptions instanceof AnimationBuilder) ? rawOptions : {};
    const timedAnimations = this.compileAnimations(...items);
    const duration = Math.max(0, ...timedAnimations.map((animation) => animation.runTime));
    const start = this.duration;
    this.timeline.push({ start: this.duration, duration, animations: timedAnimations });
    if (options.subcaption) {
      this.subcaptions.push({
        text: options.subcaption,
        start: start + (options.subcaptionOffset ?? options.subcaption_offset ?? 0),
        duration: options.subcaptionDuration ?? options.subcaption_duration ?? duration
      });
    }
    this.clearFrameCache();
    return this;
  }

  wait(duration = 1, optionsOrStopCondition: SceneWaitOptions | (() => boolean) = {}, frozenFrame?: boolean): this {
    const options: SceneWaitOptions = typeof optionsOrStopCondition === "function"
      ? { stopCondition: optionsOrStopCondition, ...(frozenFrame !== undefined ? { frozenFrame } : {}) }
      : optionsOrStopCondition;
    const stopCondition = options.stopCondition ?? options.stop_condition;
    let effectiveDuration = duration;
    if (stopCondition) {
      let elapsed = 0;
      const step = 1 / this.frameRate;
      while (!stopCondition() && elapsed < duration) elapsed += step;
      effectiveDuration = Math.min(duration, elapsed);
    }
    this.timeline.push({
      start: this.duration,
      duration: effectiveDuration,
      animations: [],
      ...(options.frozenFrame ?? options.frozen_frame ?? false ? { frozenFrame: true } : {})
    });
    this.clearFrameCache();
    return this;
  }

  pause(duration = 1): this {
    return this.wait(duration, { frozenFrame: true });
  }

  waitUntil(predicate: () => boolean, maxTime = 10, step = 1 / this.frameRate): this {
    let elapsed = 0;
    while (!predicate() && elapsed < maxTime) elapsed += step;
    return this.wait(elapsed);
  }

  wait_until(predicate: () => boolean, maxTime = 10, step = 1 / this.frameRate): this {
    return this.waitUntil(predicate, maxTime, step);
  }

  nextSection(name = "unnamed", options: SectionOptions | string = {}, skipAnimations = false): this {
    const previous = this.sections.at(-1);
    if (previous && previous.end === undefined) previous.end = this.duration;
    const normalized = typeof options === "string" ? { sectionType: options, skipAnimations } : options;
    this.sections.push(new Section(name, {
      start: this.duration,
      type: normalized.sectionType ?? normalized.section_type ?? normalized.type ?? normalized.type_ ?? DefaultSectionType.NORMAL,
      video: normalized.video ?? null,
      skipAnimations: normalized.skipAnimations ?? normalized.skip_animations ?? false
    }));
    this.clearFrameCache();
    return this;
  }

  next_section(name = "unnamed", options: SectionOptions | string = {}, skipAnimations = false): this {
    return this.nextSection(name, options, skipAnimations);
  }

  closeCurrentSection(): this {
    const current = this.sections.at(-1);
    if (current && current.end === undefined) current.end = this.duration;
    this.clearFrameCache();
    return this;
  }

  close_current_section(): this {
    return this.closeCurrentSection();
  }

  getCurrentSection(): SceneSection | undefined {
    const current = this.sections.at(-1);
    return current?.copy();
  }

  get_current_section(): SceneSection | undefined {
    return this.getCurrentSection();
  }

  getSections(finalize = false): SceneSection[] {
    return this.sections.map((section) => section.copy(finalize && section.end === undefined ? { end: this.duration } : {}));
  }

  get_sections(finalize = false): SceneSection[] {
    return this.getSections(finalize);
  }

  getSectionNames(): string[] {
    return this.sections.map((section) => section.name);
  }

  get_section_names(): string[] {
    return this.getSectionNames();
  }

  getSectionByName(name: string, finalize = false): SceneSection | undefined {
    const section = this.getSections(finalize).find((candidate) => candidate.name === name);
    return section?.copy();
  }

  get_section_by_name(name: string, finalize = false): SceneSection | undefined {
    return this.getSectionByName(name, finalize);
  }

  getSectionAtTime(time: number, finalize = true): SceneSection | undefined {
    const sections = this.getSections(finalize);
    const section = sections.find((candidate) => {
      const end = candidate.end ?? this.duration;
      return time >= candidate.start && (time < end || (candidate.start === end && time === candidate.start));
    });
    return section?.copy();
  }

  get_section_at_time(time: number, finalize = true): SceneSection | undefined {
    return this.getSectionAtTime(time, finalize);
  }

  getActiveSection(time = this.duration): SceneSection | undefined {
    return this.getSectionAtTime(time, true);
  }

  get_active_section(time = this.duration): SceneSection | undefined {
    return this.getActiveSection(time);
  }

  getSectionBoundaries(finalize = true): Array<{ name: string; start: number; end?: number }> {
    return this.getSections(finalize).map((section) => ({
      name: section.name,
      start: section.start,
      ...(section.end !== undefined ? { end: section.end } : {})
    }));
  }

  get_section_boundaries(finalize = true): Array<{ name: string; start: number; end?: number }> {
    return this.getSectionBoundaries(finalize);
  }

  addSound(src: string, options: SoundOptions = {}): this {
    this.sounds.push({ src, time: this.duration + (options.timeOffset ?? options.time_offset ?? 0), gain: options.gain ?? 1 });
    return this;
  }

  add_sound(src: string, options: SoundOptions = {}): this {
    return this.addSound(src, options);
  }

  getSoundCues(): SoundCue[] {
    return this.sounds.map((sound) => ({ ...sound }));
  }

  get_sound_cues(): SoundCue[] {
    return this.getSoundCues();
  }

  getSoundCuesInRange(start: number, end: number): SoundCue[] {
    return this.sounds
      .filter((sound) => sound.time >= start && sound.time <= end)
      .map((sound) => ({ ...sound }));
  }

  get_sound_cues_in_range(start: number, end: number): SoundCue[] {
    return this.getSoundCuesInRange(start, end);
  }

  clearSounds(): this {
    this.sounds.length = 0;
    return this;
  }

  clear_sounds(): this {
    return this.clearSounds();
  }

  addSubcaption(text: string, duration: number | SubcaptionOptions = 1, offset = 0): this {
    const cueDuration = typeof duration === "number" ? duration : (duration.duration ?? 1);
    const cueOffset = typeof duration === "number" ? offset : (duration.offset ?? duration.timeOffset ?? duration.time_offset ?? 0);
    this.subcaptions.push({ text, start: this.duration + cueOffset, duration: cueDuration });
    return this;
  }

  add_subcaption(text: string, duration: number | SubcaptionOptions = 1, offset = 0): this {
    return this.addSubcaption(text, duration, offset);
  }

  getSubcaptions(): SubcaptionCue[] {
    return this.subcaptions.map((subcaption) => ({ ...subcaption }));
  }

  get_subcaptions(): SubcaptionCue[] {
    return this.getSubcaptions();
  }

  getSubcaptionsInRange(start: number, end: number): SubcaptionCue[] {
    return this.subcaptions
      .filter((subcaption) => subcaption.start + subcaption.duration >= start && subcaption.start <= end)
      .map((subcaption) => ({ ...subcaption }));
  }

  get_subcaptions_in_range(start: number, end: number): SubcaptionCue[] {
    return this.getSubcaptionsInRange(start, end);
  }

  getActiveSubcaptions(time: number): SubcaptionCue[] {
    return this.subcaptions
      .filter((subcaption) => time >= subcaption.start && time <= subcaption.start + subcaption.duration)
      .map((subcaption) => ({ ...subcaption }));
  }

  get_active_subcaptions(time: number): SubcaptionCue[] {
    return this.getActiveSubcaptions(time);
  }

  clearSubcaptions(): this {
    this.subcaptions.length = 0;
    return this;
  }

  clear_subcaptions(): this {
    return this.clearSubcaptions();
  }

  get duration(): number {
    const last = this.timeline.at(-1);
    return last ? last.start + last.duration : 0;
  }

  getDuration(): number {
    return this.duration;
  }

  get_duration(): number {
    return this.getDuration();
  }

  timeToFrameIndex(time: number): number {
    return Math.max(0, Math.round(time * this.frameRate));
  }

  time_to_frame_index(time: number): number {
    return this.timeToFrameIndex(time);
  }

  frameIndexToTime(frameIndex: number): number {
    return Math.max(0, frameIndex) / this.frameRate;
  }

  frame_index_to_time(frameIndex: number): number {
    return this.frameIndexToTime(frameIndex);
  }

  getFrameCount(duration = this.duration): number {
    return Math.max(0, Math.ceil(duration * this.frameRate));
  }

  get_frame_count(duration = this.duration): number {
    return this.getFrameCount(duration);
  }

  getTime(): number {
    return this.time;
  }

  get_time(): number {
    return this.getTime();
  }

  setFrameRate(frameRate: number): this {
    this.frameRate = Math.max(1e-9, frameRate);
    this.clearFrameCache();
    return this;
  }

  set_frame_rate(frameRate: number): this {
    return this.setFrameRate(frameRate);
  }

  getFrameRate(): number {
    return this.frameRate;
  }

  get_frame_rate(): number {
    return this.getFrameRate();
  }

  setBackground(background: string): this {
    this.background = background;
    this.clearFrameCache();
    return this;
  }

  set_background(background: string): this {
    return this.setBackground(background);
  }

  getBackground(): string {
    return this.background;
  }

  get_background(): string {
    return this.getBackground();
  }

  setResolution(width: number, height: number): this {
    this.width = width;
    this.height = height;
    this.clearFrameCache();
    return this;
  }

  set_resolution(width: number, height: number): this {
    return this.setResolution(width, height);
  }

  getResolution(): readonly [number, number] {
    return [this.width, this.height];
  }

  get_resolution(): readonly [number, number] {
    return this.getResolution();
  }

  frameAt(time: number): RenderFrame {
    const cacheKey = time.toFixed(6);
    const cached = this.frameCache.get(cacheKey);
    if (cached) return structuredClone(cached);
    const clone = this.cloneBaseState();
    clone.evaluateAt(time);
    const frame = clone.currentFrame(time);
    this.frameCache.set(cacheKey, structuredClone(frame));
    return frame;
  }

  frame_at(time: number): RenderFrame {
    return this.frameAt(time);
  }

  clearFrameCache(): this {
    this.frameCache.clear();
    return this;
  }

  clear_frame_cache(): this {
    return this.clearFrameCache();
  }

  currentFrame(time = this.time): RenderFrame {
    const commands = this.camera.captureMobjects([...this.mobjects, ...this.foregroundMobjects]).sort((a, b) => a.zIndex - b.zIndex);
    return { width: this.width, height: this.height, background: this.background, commands, time };
  }

  current_frame(time = this.time): RenderFrame {
    return this.currentFrame(time);
  }

  protected evaluateAt(time: number): void {
    const context: AnimationContext = {
      add: (mobject) => this.add(mobject),
      remove: (mobject) => this.remove(mobject)
    };
    let cursor = 0;
    for (const segment of this.timeline) {
      const dt = Math.max(0, Math.min(segment.duration, time - cursor));
      for (const animation of segment.animations) animation.begin(context);
      if (segment.duration > 0) {
        const alpha = dt / segment.duration;
        for (const animation of segment.animations) animation.update(alpha);
      }
      for (const animation of segment.animations) {
        if (time >= segment.start + segment.duration) animation.finish(context);
      }
      if (!segment.frozenFrame) {
        for (const mobject of flattenMobjects([...this.mobjects, ...this.foregroundMobjects])) mobject.update(dt);
      }
      cursor += segment.duration;
      if (time < cursor) break;
    }
    this.time = time;
  }

  private cloneBaseState(): Scene {
    const clone = new Scene({
      width: this.width,
      height: this.height,
      frameRate: this.frameRate,
      background: this.background
    });
    clone.mobjects.push(...this.mobjects.map((m) => m.copy()));
    clone.foregroundMobjects.push(...this.foregroundMobjects.map((m) => m.copy()));
    clone.sections.push(...this.sections.map((section) => section.copy()));
    clone.sounds.push(...this.sounds.map((sound) => ({ ...sound })));
    clone.subcaptions.push(...this.subcaptions.map((subcaption) => ({ ...subcaption })));
    const map = new Map<string, Mobject>();
    for (const mobject of flattenMobjects([...clone.mobjects, ...clone.foregroundMobjects])) {
      map.set(mobject.id, mobject);
    }
    clone.camera = this.camera.cloneForMobjectMap(map);
    for (const animation of this.timeline.flatMap((segment) => segment.animations)) {
      for (const mobject of animationMobjects(animation)) {
        if (map.has(mobject.id)) continue;
        const copied = mobject.copy();
        const sourceFamily = mobject.getFamily();
        const copiedFamily = copied.getFamily();
        sourceFamily.forEach((source, index) => map.set(source.id, copiedFamily[index] ?? copied));
      }
    }
    clone.timeline.push(
      ...this.timeline.map((segment) => ({
        start: segment.start,
        duration: segment.duration,
        ...(segment.frozenFrame !== undefined ? { frozenFrame: segment.frozenFrame } : {}),
        animations: segment.animations.map((animation) => animation.cloneFor(map))
      }))
    );
    return clone;
  }
}

function animationMobjects(animation: Animation): Mobject[] {
  return animation.getAllMobjects();
}

function copyTimelineSegment(segment: TimelineSegment): TimelineSegment {
  return {
    start: segment.start,
    duration: segment.duration,
    animations: [...segment.animations],
    ...(segment.frozenFrame !== undefined ? { frozenFrame: segment.frozenFrame } : {})
  };
}

function copyTimelineSegmentOrUndefined(segment: TimelineSegment | undefined): TimelineSegment | undefined {
  return segment ? copyTimelineSegment(segment) : undefined;
}

function uniqueMobjects(mobjects: readonly Mobject[]): Mobject[] {
  const seen = new Set<string>();
  return mobjects.filter((mobject) => {
    if (seen.has(mobject.id)) return false;
    seen.add(mobject.id);
    return true;
  });
}

function normalizeRgba(color: readonly number[]): readonly [number, number, number, number] {
  const scale = color.some((value) => value > 1) ? 1 : 255;
  return [
    Math.round((color[0] ?? 0) * scale),
    Math.round((color[1] ?? 0) * scale),
    Math.round((color[2] ?? 0) * scale),
    Math.round((color[3] ?? 1) * scale)
  ];
}

function solidPixelArray(width: number, height: number, color: string, opacity: number): BrowserPixelArray {
  const data = new Uint8ClampedArray(width * height * 4);
  const [red, green, blue] = colorToRgb(color);
  const alpha = Math.round(Math.max(0, Math.min(1, opacity)) * 255);
  for (let index = 0; index < data.length; index += 4) data.set([red, green, blue, alpha], index);
  return { width, height, data };
}

function clonePixelArray(pixelArray: BrowserPixelArray): BrowserPixelArray {
  return { width: pixelArray.width, height: pixelArray.height, data: new Uint8ClampedArray(pixelArray.data) };
}

function resizePixelArray(pixelArray: BrowserPixelArray, width: number, height: number): BrowserPixelArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const sourceY = Math.min(pixelArray.height - 1, Math.floor(y * pixelArray.height / height));
    for (let x = 0; x < width; x += 1) {
      const sourceX = Math.min(pixelArray.width - 1, Math.floor(x * pixelArray.width / width));
      const source = (sourceY * pixelArray.width + sourceX) * 4;
      data.set(pixelArray.data.subarray(source, source + 4), (y * width + x) * 4);
    }
  }
  return { width, height, data };
}

export class MovingCameraScene extends Scene {
  constructor(config: SceneConfig = {}) {
    super({ ...config, camera: config.camera ?? new MovingCamera() });
  }
}

function extractPlayOptions(items: Array<ScenePlayItem | ScenePlayOptions>): ScenePlayOptions {
  const last = items.at(-1);
  if (last && !(last instanceof Animation) && !(last instanceof AnimationBuilder)) {
    items.pop();
    return normalizeAnimationGroupOptions(last);
  }
  return {};
}

function applyPlayOptions(animations: Animation[], options: ScenePlayOptions): Animation[] {
  options = normalizeAnimationGroupOptions(options);
  if (animations.length === 0) return [];
  if (options.lagRatio !== undefined && animations.length > 1) return [new AnimationGroup(...animations.map((animation) => retimeAnimation(animation, options)), options)];
  if (options.runTime !== undefined || options.rateFunc !== undefined) return animations.map((animation) => retimeAnimation(animation, options));
  return animations;
}

function retimeAnimation(animation: Animation, options: ScenePlayOptions): Animation {
  if (options.runTime === undefined && options.rateFunc === undefined) return animation;
  if (animation instanceof MethodAnimation) return animation;
  return new ChangeSpeed(animation, (alpha) => alpha, {
    runTime: options.runTime ?? animation.runTime,
    rateFunc: options.rateFunc ?? animation.rateFunc
  });
}

function mergePlayOptions(builderOptions: readonly ScenePlayOptions[], finalOptions: ScenePlayOptions): ScenePlayOptions {
  const normalizedBuilders = builderOptions.map((options) => normalizeAnimationGroupOptions(options));
  finalOptions = normalizeAnimationGroupOptions(finalOptions);
  const builderLagRatio = normalizedBuilders.find((options) => options.lagRatio !== undefined)?.lagRatio;
  return {
    ...finalOptions,
    ...(finalOptions.lagRatio === undefined && builderLagRatio !== undefined ? { lagRatio: builderLagRatio } : {})
  };
}

function withoutLagRatio(options: ScenePlayOptions): ScenePlayOptions {
  options = normalizeAnimationGroupOptions(options);
  const { lagRatio: _lagRatio, ...timing } = options;
  return timing;
}

function removeFromFamily(mobject: Mobject, removed: ReadonlySet<Mobject>): void {
  for (let index = mobject.submobjects.length - 1; index >= 0; index -= 1) {
    const child = mobject.submobjects[index]!;
    if (removed.has(child)) {
      mobject.submobjects.splice(index, 1);
      continue;
    }
    removeFromFamily(child, removed);
  }
}

function replaceInMobjectList(mobjects: Mobject[], oldMobject: Mobject, newMobject: Mobject): boolean {
  let replaced = false;
  for (let index = 0; index < mobjects.length; index += 1) {
    const mobject = mobjects[index]!;
    if (mobject === oldMobject) {
      mobjects[index] = newMobject;
      replaced = true;
      continue;
    }
    if (replaceInMobjectList(mobject.submobjects, oldMobject, newMobject)) replaced = true;
  }
  return replaced;
}

export function applyCameraToCommand(command: RenderCommand, frame: CameraFrame): RenderCommand {
  if (isDefaultFrame(frame)) return command;
  const transform = (p: Point3) => cameraPoint(p, frame);
  if (command.type === "path") {
    return {
      ...command,
      points: command.points.map(transform),
      ...(command.holes ? { holes: command.holes.map((ring) => ring.map(transform)) } : {})
    };
  }
  if (command.type === "text") return { ...command, position: transform(command.position) };
  if (command.type === "image") {
    const scale = 14.2222222222 / frame.getFrameWidth();
    return {
      ...command,
      position: transform(command.position),
      width: command.width * scale,
      height: command.height * scale,
      rotation: command.rotation - frame.rotation
    };
  }
  if (command.type === "surface") return { ...command, vertices: command.vertices.map(transform) };
  if (command.type === "points") return { ...command, points: command.points.map(transform) };
  return command;
}

function cameraPoint(point: Point3, frame: CameraFrame): Point3 {
  const center = frame.getCenter();
  const scale = 14.2222222222 / Math.max(frame.getFrameWidth(), 1e-12);
  const relative: Point3 = [point[0] - center[0], point[1] - center[1], point[2] - center[2]];
  const unrotated = rotate2d(relative, -frame.rotation, ORIGIN);
  return [unrotated[0] * scale, unrotated[1] * scale, unrotated[2] * scale];
}

function isDefaultFrame(frame: CameraFrame): boolean {
  const center = frame.getCenter();
  return Math.abs(center[0]) < 1e-9 && Math.abs(center[1]) < 1e-9 && Math.abs(frame.rotation) < 1e-9 && Math.abs(frame.getFrameWidth() - 14.2222222222) < 1e-9;
}
