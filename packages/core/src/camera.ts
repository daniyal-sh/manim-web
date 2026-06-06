import { ImageMobjectFromCamera } from "./image.js";
import { Mobject } from "./mobject.js";
import type { RenderCommand } from "./render-command.js";
import { applyCameraToCommand, Camera, MovingCamera, type CameraOptions, type MovingCameraOptions } from "./scene.js";
import { point, type Point3, type VectorLike } from "./vector.js";

export interface MappingCameraOptions extends CameraOptions {
  mappingFunc?: (point: Point3) => VectorLike;
  mapping_func?: (point: Point3) => VectorLike;
  minNumCurves?: number;
  min_num_curves?: number;
  allowObjectIntrusion?: boolean;
  allow_object_intrusion?: boolean;
}

export class MappingCamera extends Camera {
  readonly mappingFunc: (point: Point3) => VectorLike;
  readonly minNumCurves: number;
  readonly allowObjectIntrusion: boolean;

  constructor(options: MappingCameraOptions = {}) {
    super(options);
    this.mappingFunc = options.mappingFunc ?? options.mapping_func ?? ((value) => value);
    this.minNumCurves = options.minNumCurves ?? options.min_num_curves ?? 50;
    this.allowObjectIntrusion = options.allowObjectIntrusion ?? options.allow_object_intrusion ?? false;
  }

  override pointsToPixelCoords(mobject: Mobject, points: readonly VectorLike[]): Array<readonly [number, number]> {
    return super.pointsToPixelCoords(mobject, points.map((value) => point(this.mappingFunc(point(value)))));
  }

  override points_to_pixel_coords(mobject: Mobject, points: readonly VectorLike[]): Array<readonly [number, number]> {
    return this.pointsToPixelCoords(mobject, points);
  }

  protected override transformCommand(command: RenderCommand): RenderCommand {
    if (this.fixedInFrameMobjects.has(command.id)) return command;
    return applyCameraToCommand(mapCommandPoints(command, this.mappingFunc), this.frame);
  }

  override copy(): MappingCamera {
    const clone = new MappingCamera({
      mappingFunc: this.mappingFunc,
      minNumCurves: this.minNumCurves,
      allowObjectIntrusion: this.allowObjectIntrusion,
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

export interface MultiCameraOptions extends MovingCameraOptions {
  imageMobjectsFromCameras?: readonly ImageMobjectFromCamera[];
  image_mobjects_from_cameras?: readonly ImageMobjectFromCamera[];
  allowCamerasToCaptureTheirOwnDisplay?: boolean;
  allow_cameras_to_capture_their_own_display?: boolean;
}

export class MultiCamera extends MovingCamera {
  readonly imageMobjectsFromCameras: ImageMobjectFromCamera[] = [];
  readonly allowCamerasToCaptureTheirOwnDisplay: boolean;

  constructor(options: MultiCameraOptions = {}) {
    super(options);
    this.allowCamerasToCaptureTheirOwnDisplay = options.allowCamerasToCaptureTheirOwnDisplay ?? options.allow_cameras_to_capture_their_own_display ?? false;
    for (const image of options.imageMobjectsFromCameras ?? options.image_mobjects_from_cameras ?? []) this.addImageMobjectFromCamera(image);
  }

  addImageMobjectFromCamera(image: ImageMobjectFromCamera): this {
    if (!this.imageMobjectsFromCameras.includes(image)) this.imageMobjectsFromCameras.push(image);
    return this;
  }

  add_image_mobject_from_camera(image: ImageMobjectFromCamera): this {
    return this.addImageMobjectFromCamera(image);
  }

  updateSubCameras(): this {
    for (const image of this.imageMobjectsFromCameras) {
      image.camera.resetPixelShape(
        this.pixelHeight * image.getHeight() / Math.max(this.frameHeight, 1e-12),
        this.pixelWidth * image.getWidth() / Math.max(this.frameWidth, 1e-12)
      );
    }
    return this;
  }

  update_sub_cameras(): this {
    return this.updateSubCameras();
  }

  override captureMobjects(mobjects: readonly Mobject[]): RenderCommand[] {
    this.updateSubCameras();
    const commands = super.captureMobjects(mobjects);
    for (const image of this.imageMobjectsFromCameras) {
      const excluded = this.allowCamerasToCaptureTheirOwnDisplay ? mobjects : mobjects.filter((mobject) => !image.getFamily().includes(mobject));
      commands.push(...image.captureMobjects(excluded));
    }
    return commands;
  }

  override getMobjectsIndicatingMovement(): Mobject[] {
    return [this.frame, ...this.imageMobjectsFromCameras.map((image) => image.camera.frame)];
  }

  override copy(): MultiCamera {
    const clone = new MultiCamera({
      allowCamerasToCaptureTheirOwnDisplay: this.allowCamerasToCaptureTheirOwnDisplay,
      imageMobjectsFromCameras: this.imageMobjectsFromCameras.map((image) => image.copy()),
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

  override cloneForMobjectMap(map: Map<string, Mobject>): MultiCamera {
    const images = this.imageMobjectsFromCameras.map((image) => (map.get(image.id) as ImageMobjectFromCamera | undefined) ?? image.copy());
    const clone = new MultiCamera({
      allowCamerasToCaptureTheirOwnDisplay: this.allowCamerasToCaptureTheirOwnDisplay,
      imageMobjectsFromCameras: images,
      pixelWidth: this.pixelWidth,
      pixelHeight: this.pixelHeight,
      frameRate: this.frameRate,
      backgroundColor: this.backgroundColor,
      backgroundOpacity: this.backgroundOpacity
    });
    clone.frame.become(this.frame);
    map.set(this.frame.id, clone.frame);
    this.imageMobjectsFromCameras.forEach((image, index) => map.set(image.camera.frame.id, images[index]!.camera.frame));
    return clone;
  }
}

export interface ShiftedCamera {
  camera: Camera;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export class OldMultiCamera extends Camera {
  readonly shiftedCameras: ShiftedCamera[] = [];

  constructor(camerasWithStartPositions: readonly (readonly [Camera, readonly [number, number]])[] = [], options: CameraOptions = {}) {
    super(options);
    for (const [camera, [startY, startX]] of camerasWithStartPositions) {
      this.shiftedCameras.push({
        camera,
        startX,
        startY,
        endX: startX + camera.pixelWidth,
        endY: startY + camera.pixelHeight
      });
    }
  }

  override captureMobjects(mobjects: readonly Mobject[]): RenderCommand[] {
    return this.shiftedCameras.flatMap((shifted, index) =>
      shifted.camera.captureMobjects(mobjects).map((command) => mapCommandToPixelRegion(command, shifted, this, index))
    );
  }

  override copy(): OldMultiCamera {
    const clone = new OldMultiCamera(
      this.shiftedCameras.map((shifted) => [shifted.camera.copy(), [shifted.startY, shifted.startX]] as const),
      {
        pixelWidth: this.pixelWidth,
        pixelHeight: this.pixelHeight,
        frameRate: this.frameRate,
        backgroundColor: this.backgroundColor,
        backgroundOpacity: this.backgroundOpacity
      }
    );
    clone.frame.become(this.frame);
    return clone;
  }

  override cloneForMobjectMap(map: Map<string, Mobject>): OldMultiCamera {
    const clone = new OldMultiCamera(
      this.shiftedCameras.map((shifted) => [shifted.camera.cloneForMobjectMap(map), [shifted.startY, shifted.startX]] as const),
      {
        pixelWidth: this.pixelWidth,
        pixelHeight: this.pixelHeight,
        frameRate: this.frameRate,
        backgroundColor: this.backgroundColor,
        backgroundOpacity: this.backgroundOpacity
      }
    );
    clone.frame.become(this.frame);
    map.set(this.frame.id, clone.frame);
    return clone;
  }
}

export class SplitScreenCamera extends OldMultiCamera {
  readonly leftCamera: Camera;
  readonly rightCamera: Camera;

  constructor(leftCamera: Camera, rightCamera: Camera, options: CameraOptions = {}) {
    const pixelWidth = options.pixelWidth ?? options.pixel_width ?? 1920;
    const pixelHeight = options.pixelHeight ?? options.pixel_height ?? 1080;
    const halfWidth = Math.ceil(pixelWidth / 2);
    leftCamera.resetPixelShape(pixelHeight, halfWidth);
    rightCamera.resetPixelShape(pixelHeight, halfWidth);
    super([[leftCamera, [0, 0]], [rightCamera, [0, halfWidth]]], { ...options, pixelWidth, pixelHeight });
    this.leftCamera = leftCamera;
    this.rightCamera = rightCamera;
  }

  override copy(): SplitScreenCamera {
    const clone = new SplitScreenCamera(this.leftCamera.copy(), this.rightCamera.copy(), {
      pixelWidth: this.pixelWidth,
      pixelHeight: this.pixelHeight,
      frameRate: this.frameRate,
      backgroundColor: this.backgroundColor,
      backgroundOpacity: this.backgroundOpacity
    });
    clone.frame.become(this.frame);
    return clone;
  }

  override cloneForMobjectMap(map: Map<string, Mobject>): SplitScreenCamera {
    const clone = new SplitScreenCamera(this.leftCamera.cloneForMobjectMap(map), this.rightCamera.cloneForMobjectMap(map), {
      pixelWidth: this.pixelWidth,
      pixelHeight: this.pixelHeight,
      frameRate: this.frameRate,
      backgroundColor: this.backgroundColor,
      backgroundOpacity: this.backgroundOpacity
    });
    clone.frame.become(this.frame);
    map.set(this.frame.id, clone.frame);
    return clone;
  }
}

function mapCommandPoints(command: RenderCommand, mapping: (point: Point3) => VectorLike): RenderCommand {
  const mapPoint = (value: Point3) => point(mapping(value));
  if (command.type === "path") return { ...command, points: command.points.map(mapPoint), ...(command.holes ? { holes: command.holes.map((hole) => hole.map(mapPoint)) } : {}) };
  if (command.type === "text") return { ...command, position: mapPoint(command.position) };
  if (command.type === "image") return { ...command, position: mapPoint(command.position) };
  if (command.type === "surface") return { ...command, vertices: command.vertices.map(mapPoint) };
  return { ...command, points: command.points.map(mapPoint) };
}

function mapCommandToPixelRegion(command: RenderCommand, shifted: ShiftedCamera, parent: Camera, index: number): RenderCommand {
  const left = -parent.frameWidth / 2 + (shifted.startX / parent.pixelWidth) * parent.frameWidth;
  const right = -parent.frameWidth / 2 + (shifted.endX / parent.pixelWidth) * parent.frameWidth;
  const top = parent.frameHeight / 2 - (shifted.startY / parent.pixelHeight) * parent.frameHeight;
  const bottom = parent.frameHeight / 2 - (shifted.endY / parent.pixelHeight) * parent.frameHeight;
  const mapPoint = ([x, y, z]: Point3): Point3 => [
    left + ((x + 14.2222222222 / 2) / 14.2222222222) * (right - left),
    bottom + ((y + 4) / 8) * (top - bottom),
    z
  ];
  const scale = Math.min((right - left) / 14.2222222222, (top - bottom) / 8);
  const shared = { id: `${command.id}:camera-${index}`, zIndex: command.zIndex + index * 1e-6 };
  if (command.type === "path") return { ...command, ...shared, points: command.points.map(mapPoint), ...(command.holes ? { holes: command.holes.map((hole) => hole.map(mapPoint)) } : {}), strokeWidth: command.strokeWidth * scale };
  if (command.type === "text") return { ...command, ...shared, position: mapPoint(command.position), fontSize: command.fontSize * scale };
  if (command.type === "image") return { ...command, ...shared, position: mapPoint(command.position), width: command.width * scale, height: command.height * scale };
  if (command.type === "surface") return { ...command, ...shared, vertices: command.vertices.map(mapPoint) };
  return { ...command, ...shared, points: command.points.map(mapPoint), pointSize: command.pointSize * scale };
}
