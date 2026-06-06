import { Transform, type AnimationOptions } from "./animation.js";
import { BLACK, WHITE, YELLOW, type Color } from "./color.js";
import type { RenderClipRect, RenderCommand, RenderFrame } from "./render-command.js";
import { Camera, MovingCameraScene, type SceneConfig } from "./scene.js";
import { Rectangle } from "./shapes.js";
import { ORIGIN, UR, type Point3, type VectorLike } from "./vector.js";

export interface ZoomedCameraConfig {
  backgroundOpacity?: number;
  background_opacity?: number;
  defaultFrameStrokeWidth?: number;
  default_frame_stroke_width?: number;
  frameColor?: Color;
  frame_color?: Color;
}

export interface ZoomedDisplayConfig {
  backgroundColor?: Color;
  background_color?: Color;
  backgroundOpacity?: number;
  background_opacity?: number;
  strokeColor?: Color;
  stroke_color?: Color;
}

export interface ZoomedSceneOptions extends SceneConfig {
  zoomedDisplayHeight?: number;
  zoomed_display_height?: number;
  zoomedDisplayWidth?: number;
  zoomed_display_width?: number;
  zoomedDisplayCenter?: VectorLike | null;
  zoomed_display_center?: VectorLike | null;
  zoomedDisplayCorner?: VectorLike;
  zoomed_display_corner?: VectorLike;
  zoomedDisplayCornerBuff?: number;
  zoomed_display_corner_buff?: number;
  zoomedCameraConfig?: ZoomedCameraConfig;
  zoomed_camera_config?: ZoomedCameraConfig;
  zoomedCameraImageMobjectConfig?: ZoomedDisplayConfig;
  zoomed_camera_image_mobject_config?: ZoomedDisplayConfig;
  zoomedCameraFrameStartingPosition?: VectorLike;
  zoomed_camera_frame_starting_position?: VectorLike;
  zoomFactor?: number;
  zoom_factor?: number;
  imageFrameStrokeWidth?: number;
  image_frame_stroke_width?: number;
  zoomActivated?: boolean;
  zoom_activated?: boolean;
}

export class ZoomedScene extends MovingCameraScene {
  readonly zoomedDisplayHeight: number;
  readonly zoomedDisplayWidth: number;
  readonly zoomedDisplayCenter: VectorLike | null;
  readonly zoomedDisplayCorner: VectorLike;
  readonly zoomedDisplayCornerBuff: number;
  readonly zoomedCameraConfig: ZoomedCameraConfig;
  readonly zoomedCameraImageMobjectConfig: ZoomedDisplayConfig;
  readonly zoomedCameraFrameStartingPosition: VectorLike;
  readonly zoomFactor: number;
  readonly imageFrameStrokeWidth: number;
  readonly zoomedCamera: Camera;
  readonly zoomedDisplay: Rectangle;
  zoomActivated: boolean;
  private zoomActivationTime = Infinity;

  constructor(options: ZoomedSceneOptions = {}) {
    super(options);
    this.zoomedDisplayHeight = options.zoomedDisplayHeight ?? options.zoomed_display_height ?? 3;
    this.zoomedDisplayWidth = options.zoomedDisplayWidth ?? options.zoomed_display_width ?? 3;
    this.zoomedDisplayCenter = options.zoomedDisplayCenter ?? options.zoomed_display_center ?? null;
    this.zoomedDisplayCorner = options.zoomedDisplayCorner ?? options.zoomed_display_corner ?? UR;
    this.zoomedDisplayCornerBuff = options.zoomedDisplayCornerBuff ?? options.zoomed_display_corner_buff ?? 0.5;
    this.zoomedCameraConfig = options.zoomedCameraConfig ?? options.zoomed_camera_config ?? {};
    this.zoomedCameraImageMobjectConfig = options.zoomedCameraImageMobjectConfig ?? options.zoomed_camera_image_mobject_config ?? {};
    this.zoomedCameraFrameStartingPosition = options.zoomedCameraFrameStartingPosition ?? options.zoomed_camera_frame_starting_position ?? ORIGIN;
    this.zoomFactor = options.zoomFactor ?? options.zoom_factor ?? 0.15;
    this.imageFrameStrokeWidth = options.imageFrameStrokeWidth ?? options.image_frame_stroke_width ?? 3;
    this.zoomActivated = options.zoomActivated ?? options.zoom_activated ?? false;

    this.zoomedCamera = new Camera(this.zoomedDisplayWidth * this.zoomFactor, this.zoomedDisplayHeight * this.zoomFactor);
    this.zoomedCamera.frame
      .moveTo(this.zoomedCameraFrameStartingPosition)
      .setStyle({
        fill: null,
        stroke: this.zoomedCameraConfig.frameColor ?? this.zoomedCameraConfig.frame_color ?? YELLOW,
        strokeWidth: this.zoomedCameraConfig.defaultFrameStrokeWidth ?? this.zoomedCameraConfig.default_frame_stroke_width ?? 2,
        opacity: 1
      });

    this.zoomedDisplay = new Rectangle(this.zoomedDisplayWidth, this.zoomedDisplayHeight, {
      fill: this.zoomedCameraImageMobjectConfig.backgroundColor ?? this.zoomedCameraImageMobjectConfig.background_color ?? BLACK,
      fillOpacity: this.zoomedCameraImageMobjectConfig.backgroundOpacity ?? this.zoomedCameraImageMobjectConfig.background_opacity ?? this.zoomedCameraConfig.backgroundOpacity ?? this.zoomedCameraConfig.background_opacity ?? 1,
      stroke: this.zoomedCameraImageMobjectConfig.strokeColor ?? this.zoomedCameraImageMobjectConfig.stroke_color ?? WHITE,
      strokeWidth: this.imageFrameStrokeWidth
    });
    if (this.zoomedDisplayCenter) this.zoomedDisplay.moveTo(this.zoomedDisplayCenter);
    else this.zoomedDisplay.toCorner(this.zoomedDisplayCorner, this.zoomedDisplayCornerBuff);

    if (this.zoomActivated) {
      this.zoomActivationTime = 0;
      this.addForegroundMobjects(this.zoomedCamera.frame, this.zoomedDisplay);
    }
  }

  activateZooming(animate = false): this {
    if (!this.zoomActivated) this.zoomActivationTime = this.duration;
    this.zoomActivated = true;
    if (animate) {
      this.play(this.getZoomInAnimation());
      this.play(this.getZoomedDisplayPopOutAnimation());
    }
    this.addForegroundMobjects(this.zoomedCamera.frame, this.zoomedDisplay);
    return this;
  }

  activate_zooming(animate = false): this {
    return this.activateZooming(animate);
  }

  getZoomInAnimation(runTime = 2, options: AnimationOptions = {}): Transform {
    const frame = this.zoomedCamera.frame;
    const target = frame.copy();
    frame.setFrameSize(this.camera.frame.getFrameWidth(), this.camera.frame.getFrameHeight()).moveTo(this.camera.frame.getCenter()).setStrokeWidth(0);
    return new Transform(frame, target, { ...options, runTime: options.runTime ?? options.run_time ?? runTime });
  }

  get_zoom_in_animation(runTime = 2, options: AnimationOptions = {}): Transform {
    return this.getZoomInAnimation(runTime, options);
  }

  getZoomedDisplayPopOutAnimation(options: AnimationOptions = {}): Transform {
    const display = this.zoomedDisplay;
    const target = display.copy();
    display.replace(this.zoomedCamera.frame, true);
    return new Transform(display, target, options);
  }

  get_zoomed_display_pop_out_animation(options: AnimationOptions = {}): Transform {
    return this.getZoomedDisplayPopOutAnimation(options);
  }

  getZoomFactor(): number {
    return this.zoomedCamera.frame.getFrameHeight() / Math.max(this.zoomedDisplay.getHeight(), 1e-12);
  }

  get_zoom_factor(): number {
    return this.getZoomFactor();
  }

  override frameAt(time: number): RenderFrame {
    return this.decorateZoomFrame(super.frameAt(time), time);
  }

  override currentFrame(time = this.time): RenderFrame {
    return this.decorateZoomFrame(super.currentFrame(time), time);
  }

  private decorateZoomFrame(frame: RenderFrame, time: number): RenderFrame {
    if (!this.zoomActivated || time + 1e-9 < this.zoomActivationTime) return frame;
    const cameraCommand = frame.commands.find((command): command is Extract<RenderCommand, { type: "path" }> => command.id === this.zoomedCamera.frame.id && command.type === "path");
    const displayCommand = frame.commands.find((command): command is Extract<RenderCommand, { type: "path" }> => command.id === this.zoomedDisplay.id && command.type === "path");
    if (!cameraCommand || !displayCommand) return frame;
    const source = boundsOfPoints(cameraCommand.points);
    const display = boundsOfPoints(displayCommand.points);
    if (source.width <= 1e-12 || source.height <= 1e-12 || display.width <= 1e-12 || display.height <= 1e-12) return frame;
    const clipRect: RenderClipRect = { x: display.left, y: display.bottom, width: display.width, height: display.height };
    const excluded = new Set([this.zoomedCamera.frame.id, this.zoomedDisplay.id]);
    const insetCommands = frame.commands
      .filter((command) => !excluded.has(command.id))
      .map((command, index) => mapCommandIntoDisplay(command, source, display, clipRect, index));
    const displayFrame: RenderCommand = {
      ...displayCommand,
      id: `${displayCommand.id}:zoom-frame`,
      fill: null,
      zIndex: 2_000_000
    };
    const displayIndex = frame.commands.indexOf(displayCommand);
    return {
      ...frame,
      commands: [
        ...frame.commands.slice(0, displayIndex + 1),
        ...insetCommands,
        displayFrame,
        ...frame.commands.slice(displayIndex + 1)
      ]
    };
  }
}

interface Bounds {
  left: number;
  right: number;
  bottom: number;
  top: number;
  width: number;
  height: number;
}

function boundsOfPoints(points: readonly Point3[]): Bounds {
  const xs = points.map((point) => point[0]);
  const ys = points.map((point) => point[1]);
  const left = Math.min(...xs);
  const right = Math.max(...xs);
  const bottom = Math.min(...ys);
  const top = Math.max(...ys);
  return { left, right, bottom, top, width: right - left, height: top - bottom };
}

function mapCommandIntoDisplay(command: RenderCommand, source: Bounds, display: Bounds, clipRect: RenderClipRect, index: number): RenderCommand {
  const mapPoint = ([x, y, z]: Point3): Point3 => [
    display.left + ((x - source.left) / source.width) * display.width,
    display.bottom + ((y - source.bottom) / source.height) * display.height,
    z
  ];
  const scale = Math.min(display.width / source.width, display.height / source.height);
  const shared = { id: `${command.id}:zoom:${index}`, zIndex: Math.max(command.zIndex, 1_000_000) + index * 1e-6, clipRect };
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
