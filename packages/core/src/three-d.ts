import { BLUE, BLUE_D, BLUE_E, WHITE, colorToHex, interpolateColor, type Color } from "./color.js";
import { CoordinateSystem } from "./coordinate-system.js";
import { Graph, type GraphOptions } from "./graph.js";
import { type BoundingBox, Mobject } from "./mobject.js";
import { smooth, type RateFunction } from "./rate-functions.js";
import type { RenderCommand, RenderFrame, SurfaceMaterial, ThreeDLight } from "./render-command.js";
import { Camera, Scene, type CameraOptions, type SceneConfig } from "./scene.js";
import { Line, Polygon } from "./shapes.js";
import { Text, type TextOptions } from "./text.js";
import { ValueTracker } from "./value-tracker.js";
import { VGroup, VMobject, type VMobjectOptions } from "./vmobject.js";
import { add, cross, dot, lerp, mul, norm, normalize, point, rotate2d, sub, type Point3, type VectorLike } from "./vector.js";

export interface SurfaceOptions {
  fill?: Color;
  fillColor?: Color;
  fill_color?: Color;
  opacity?: number;
  fillOpacity?: number;
  fill_opacity?: number;
  resolution?: number | readonly [number, number];
  checkerboardColors?: readonly Color[] | false;
  checkerboard_colors?: readonly Color[] | false;
  wireframe?: boolean;
  roughness?: number;
  metalness?: number;
  emissive?: Color;
  emissiveIntensity?: number;
  emissive_intensity?: number;
  specular?: Color;
  specularIntensity?: number;
  specular_intensity?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  clearcoat_roughness?: number;
  reflectivity?: number;
  ior?: number;
  transmission?: number;
  shade?: boolean;
  castShadow?: boolean;
  cast_shadow?: boolean;
  receiveShadow?: boolean;
  receive_shadow?: boolean;
}

export type SurfaceColorScale = readonly Color[] | readonly (readonly [Color, number])[];

export interface CoordinateSystem3D {
  pointToCoords(value: VectorLike): Point3;
  xRange?: readonly [number, number, number];
  yRange?: readonly [number, number, number];
  zRange?: readonly [number, number, number];
}

export interface Line3DOptions extends Omit<SurfaceOptions, "resolution"> {
  thickness?: number;
  radius?: number;
  resolution?: number;
}

export interface Arrow3DOptions extends Line3DOptions {
  height?: number;
  baseRadius?: number;
  base_radius?: number;
}

export interface CylinderOptions extends SurfaceOptions {
  direction?: VectorLike;
  vRange?: readonly [number, number];
  v_range?: readonly [number, number];
  showEnds?: boolean;
  show_ends?: boolean;
}

export interface ConeOptions extends SurfaceOptions {
  direction?: VectorLike;
  showBase?: boolean;
  show_base?: boolean;
  vRange?: readonly [number, number];
  v_range?: readonly [number, number];
  uMin?: number;
  u_min?: number;
}

export interface SphereOptions extends SurfaceOptions {
  center?: VectorLike;
  radius?: number;
  uRange?: readonly [number, number];
  u_range?: readonly [number, number];
  vRange?: readonly [number, number];
  v_range?: readonly [number, number];
}

export interface CubeOptions extends SurfaceOptions {
  sideLength?: number;
  side_length?: number;
}

export interface TorusOptions extends SurfaceOptions {
  majorRadius?: number;
  major_radius?: number;
  minorRadius?: number;
  minor_radius?: number;
  uRange?: readonly [number, number];
  u_range?: readonly [number, number];
  vRange?: readonly [number, number];
  v_range?: readonly [number, number];
}

export interface ConvexHull3DOptions extends SurfaceOptions {
  tolerance?: number;
}

export interface PolyhedronOptions extends SurfaceOptions {
  graphConfig?: GraphOptions;
  graph_config?: GraphOptions;
  faceConfig?: VMobjectOptions;
  face_config?: VMobjectOptions;
}

export interface ThreeDVMobjectOptions extends VMobjectOptions {
  shadeIn3D?: boolean;
  shade_in_3d?: boolean;
}

export interface ThreeDCameraState {
  phi: number;
  theta: number;
  gamma: number;
  zoom: number;
  focalDistance: number;
  frameCenter: Point3;
}

export interface ThreeDCameraOptions extends CameraOptions {
  phi?: number;
  theta?: number;
  gamma?: number;
  zoom?: number;
  focalDistance?: number;
  focal_distance?: number;
  shadingFactor?: number;
  shading_factor?: number;
  defaultDistance?: number;
  default_distance?: number;
  lightSourceStartPoint?: VectorLike;
  light_source_start_point?: VectorLike;
  shouldApplyShading?: boolean;
  should_apply_shading?: boolean;
  exponentialProjection?: boolean;
  exponential_projection?: boolean;
  rateFunc?: RateFunction;
  rate_func?: RateFunction;
}
export type CameraRotationAxis = "theta" | "phi" | "gamma";
export type Matrix3 = readonly [Point3, Point3, Point3];

export class ThreeDCamera extends Camera {
  readonly phiTracker = new ValueTracker(0);
  readonly thetaTracker = new ValueTracker(-Math.PI / 2);
  readonly focalDistanceTracker = new ValueTracker(20);
  readonly gammaTracker = new ValueTracker(0);
  readonly zoomTracker = new ValueTracker(1);
  readonly shadingFactor: number;
  readonly defaultDistance: number;
  readonly lightSourceStartPoint: Point3;
  readonly shouldApplyShading: boolean;
  readonly exponentialProjection: boolean;
  readonly fixedOrientationMobjects = new Map<string, () => Point3>();
  private rotationMatrix: Matrix3;

  get phi(): number { return this.phiTracker.getValue(); }
  set phi(value: number) { this.phiTracker.setValue(value); }
  get theta(): number { return this.thetaTracker.getValue(); }
  set theta(value: number) { this.thetaTracker.setValue(value); }
  get focalDistance(): number { return this.focalDistanceTracker.getValue(); }
  set focalDistance(value: number) { this.focalDistanceTracker.setValue(value); }
  get gamma(): number { return this.gammaTracker.getValue(); }
  set gamma(value: number) { this.gammaTracker.setValue(value); }
  get zoom(): number { return this.zoomTracker.getValue(); }
  set zoom(value: number) { this.zoomTracker.setValue(value); }

  constructor(options: ThreeDCameraOptions = {}) {
    super(options);
    this.phi = options.phi ?? 0;
    this.theta = options.theta ?? -Math.PI / 2;
    this.gamma = options.gamma ?? 0;
    this.zoom = options.zoom ?? 1;
    this.focalDistance = options.focalDistance ?? options.focal_distance ?? 20;
    this.shadingFactor = options.shadingFactor ?? options.shading_factor ?? 0.2;
    this.defaultDistance = options.defaultDistance ?? options.default_distance ?? 5;
    this.lightSourceStartPoint = point(options.lightSourceStartPoint ?? options.light_source_start_point ?? [-7, -9, 10]);
    this.shouldApplyShading = options.shouldApplyShading ?? options.should_apply_shading ?? true;
    this.exponentialProjection = options.exponentialProjection ?? options.exponential_projection ?? false;
    this.rotationMatrix = this.generateRotationMatrix();
  }

  getState(): ThreeDCameraState {
    return {
      phi: this.phi,
      theta: this.theta,
      gamma: this.gamma,
      zoom: this.zoom,
      focalDistance: this.focalDistance,
      frameCenter: point(this.frameCenter)
    };
  }

  get_state(): ThreeDCameraState {
    return this.getState();
  }

  setOrientation(options: ThreeDCameraOptions): this {
    Object.assign(this, normalizeCameraOptions(options));
    this.resetRotationMatrix();
    return this;
  }

  set_orientation(options: ThreeDCameraOptions): this {
    return this.setOrientation(options);
  }

  getPhi(): number { return this.phi; }
  get_phi(): number { return this.getPhi(); }
  setPhi(value: number): this { this.phi = value; return this.resetRotationMatrix(); }
  set_phi(value: number): this { return this.setPhi(value); }
  getTheta(): number { return this.theta; }
  get_theta(): number { return this.getTheta(); }
  setTheta(value: number): this { this.theta = value; return this.resetRotationMatrix(); }
  set_theta(value: number): this { return this.setTheta(value); }
  getGamma(): number { return this.gamma; }
  get_gamma(): number { return this.getGamma(); }
  setGamma(value: number): this { this.gamma = value; return this.resetRotationMatrix(); }
  set_gamma(value: number): this { return this.setGamma(value); }
  getZoom(): number { return this.zoom; }
  get_zoom(): number { return this.getZoom(); }
  setZoom(value: number): this { this.zoom = value; return this; }
  set_zoom(value: number): this { return this.setZoom(value); }
  getFocalDistance(): number { return this.focalDistance; }
  get_focal_distance(): number { return this.getFocalDistance(); }
  setFocalDistance(value: number): this { this.focalDistance = value; return this; }
  set_focal_distance(value: number): this { return this.setFocalDistance(value); }

  getValueTrackers(): ValueTracker[] {
    return [this.phiTracker, this.thetaTracker, this.focalDistanceTracker, this.gammaTracker, this.zoomTracker];
  }

  get_value_trackers(): ValueTracker[] {
    return this.getValueTrackers();
  }

  generateRotationMatrix(): Matrix3 {
    const zTheta = rotationMatrixZ(-this.theta - Math.PI / 2);
    const xPhi = rotationMatrixX(-this.phi);
    const zGamma = rotationMatrixZ(this.gamma);
    return multiplyMatrix3(zGamma, multiplyMatrix3(xPhi, zTheta));
  }

  generate_rotation_matrix(): Matrix3 {
    return this.generateRotationMatrix();
  }

  resetRotationMatrix(): this {
    this.rotationMatrix = this.generateRotationMatrix();
    return this;
  }

  reset_rotation_matrix(): this {
    return this.resetRotationMatrix();
  }

  getRotationMatrix(): Matrix3 {
    this.rotationMatrix = this.generateRotationMatrix();
    return this.rotationMatrix.map((row) => point(row)) as unknown as Matrix3;
  }

  get_rotation_matrix(): Matrix3 {
    return this.getRotationMatrix();
  }

  projectPoint(value: VectorLike): Point3 {
    const centered = sub(point(value), this.frameCenter);
    const projected = applyMatrix3(this.getRotationMatrix(), centered);
    const denominator = this.focalDistance - projected[2];
    const factor = this.exponentialProjection && projected[2] >= 0
      ? Math.exp(projected[2] / Math.max(this.focalDistance, 1e-12))
      : denominator <= 0 ? 1e6 : this.focalDistance / Math.max(denominator, 1e-12);
    return [projected[0] * factor * this.zoom, projected[1] * factor * this.zoom, projected[2]];
  }

  project_point(value: VectorLike): Point3 {
    return this.projectPoint(value);
  }

  projectPoints(values: readonly VectorLike[]): Point3[] {
    return values.map((value) => this.projectPoint(value));
  }

  project_points(values: readonly VectorLike[]): Point3[] {
    return this.projectPoints(values);
  }

  addFixedOrientationMobjects(...mobjects: Mobject[]): this {
    for (const mobject of mobjects) {
      for (const member of mobject.getFamily()) this.fixedOrientationMobjects.set(member.id, () => member.getCenter());
    }
    return this;
  }

  add_fixed_orientation_mobjects(...mobjects: Mobject[]): this {
    return this.addFixedOrientationMobjects(...mobjects);
  }

  removeFixedOrientationMobjects(...mobjects: Mobject[]): this {
    for (const mobject of mobjects) {
      for (const member of mobject.getFamily()) this.fixedOrientationMobjects.delete(member.id);
    }
    return this;
  }

  remove_fixed_orientation_mobjects(...mobjects: Mobject[]): this {
    return this.removeFixedOrientationMobjects(...mobjects);
  }

  transformPointsPreDisplay(mobject: Mobject, values: readonly VectorLike[]): Point3[] {
    if (this.fixedInFrameMobjects.has(mobject.id)) return values.map(point);
    const center = this.fixedOrientationMobjects.get(mobject.id)?.();
    if (!center) return this.projectPoints(values);
    const projectedCenter = this.projectPoint(center);
    return values.map((value) => add(value, sub(projectedCenter, center)));
  }

  transform_points_pre_display(mobject: Mobject, values: readonly VectorLike[]): Point3[] {
    return this.transformPointsPreDisplay(mobject, values);
  }

  override copy(): ThreeDCamera {
    const clone = new ThreeDCamera({
      ...this.getState(),
      shadingFactor: this.shadingFactor,
      defaultDistance: this.defaultDistance,
      lightSourceStartPoint: this.lightSourceStartPoint,
      shouldApplyShading: this.shouldApplyShading,
      exponentialProjection: this.exponentialProjection,
      pixelWidth: this.pixelWidth,
      pixelHeight: this.pixelHeight,
      frameRate: this.frameRate,
      backgroundColor: this.backgroundColor,
      backgroundOpacity: this.backgroundOpacity
    });
    clone.frame.become(this.frame);
    for (const id of this.fixedInFrameMobjects) clone.fixedInFrameMobjects.add(id);
    for (const [id, center] of this.fixedOrientationMobjects) clone.fixedOrientationMobjects.set(id, center);
    return clone;
  }
}

export class ThreeDScene extends Scene {
  declare camera: ThreeDCamera;
  threeDCamera: ThreeDCameraState = {
    phi: 70 * (Math.PI / 180),
    theta: -45 * (Math.PI / 180),
    gamma: 0,
    zoom: 1,
    focalDistance: 10,
    frameCenter: [0, 0, 0]
  };
  private readonly cameraEvents: Array<{ time: number; state: ThreeDCameraState }> = [];
  private readonly cameraMoves: Array<{ start: number; duration: number; from: ThreeDCameraState; to: ThreeDCameraState; rateFunc: RateFunction }> = [];
  private readonly ambientCameraRotations: Array<{ start: number; end?: number; rate: number; about: CameraRotationAxis }> = [];
  private readonly illusionCameraRotations: Array<{ start: number; end?: number; rate: number; originPhi: number; originTheta: number }> = [];
  private ambientLight: ThreeDLight = { type: "ambient", color: "#ffffff", intensity: 0.6 };
  private readonly directionalLights: ThreeDLight[] = [{ type: "directional", color: "#ffffff", intensity: 0.8, position: [3, -4, 6] }];
  private readonly pointLights: ThreeDLight[] = [];
  private defaultAngledCameraOrientation: ThreeDCameraState = defaultCameraState();
  private readonly fixedOrientationMobjectIds = new Set<string>();

  constructor(config: SceneConfig = {}) {
    const pixelWidth = config.width ?? config.pixelWidth ?? config.pixel_width;
    const pixelHeight = config.height ?? config.pixelHeight ?? config.pixel_height;
    const frameRate = config.frameRate ?? config.frame_rate;
    const backgroundColor = config.background ?? config.backgroundColor ?? config.background_color;
    const camera = config.camera instanceof ThreeDCamera ? config.camera : new ThreeDCamera({
      ...(pixelWidth !== undefined ? { pixelWidth } : {}),
      ...(pixelHeight !== undefined ? { pixelHeight } : {}),
      ...(frameRate !== undefined ? { frameRate } : {}),
      ...(backgroundColor !== undefined ? { backgroundColor } : {})
    });
    super({ ...config, camera });
    this.camera.setOrientation(this.threeDCamera);
  }

  setCameraOrientation(options: ThreeDCameraOptions): this {
    const normalized = normalizeCameraOptions(options);
    this.threeDCamera = { ...this.threeDCamera, ...normalized };
    this.cameraEvents.push({ time: this.duration, state: cloneCameraState(this.threeDCamera) });
    this.camera.setOrientation(this.threeDCamera);
    this.clearFrameCache();
    return this;
  }

  set_camera_orientation(options: ThreeDCameraOptions): this {
    return this.setCameraOrientation(options);
  }

  getCameraOrientation(): ThreeDCameraState {
    return cloneCameraState(this.threeDCamera);
  }

  get_camera_orientation(): ThreeDCameraState {
    return this.getCameraOrientation();
  }

  setToDefaultCameraOrientation(): this {
    return this.setCameraOrientation(defaultCameraState());
  }

  set_to_default_camera_orientation(): this {
    return this.setToDefaultCameraOrientation();
  }

  setToDefaultAngledCameraOrientation(options: ThreeDCameraOptions = {}): this {
    this.defaultAngledCameraOrientation = { ...this.defaultAngledCameraOrientation, ...normalizeCameraOptions(options) };
    return this.setCameraOrientation(this.defaultAngledCameraOrientation);
  }

  set_to_default_angled_camera_orientation(options: ThreeDCameraOptions = {}): this {
    return this.setToDefaultAngledCameraOrientation(options);
  }

  addFixedOrientationMobjects(...mobjects: Mobject[]): this {
    this.add(...mobjects);
    for (const mobject of mobjects) {
      for (const familyMember of mobject.getFamily()) this.fixedOrientationMobjectIds.add(familyMember.id);
    }
    this.clearFrameCache();
    return this;
  }

  add_fixed_orientation_mobjects(...mobjects: Mobject[]): this {
    return this.addFixedOrientationMobjects(...mobjects);
  }

  removeFixedOrientationMobjects(...mobjects: Mobject[]): this {
    for (const mobject of mobjects) {
      for (const familyMember of mobject.getFamily()) this.fixedOrientationMobjectIds.delete(familyMember.id);
    }
    this.clearFrameCache();
    return this;
  }

  remove_fixed_orientation_mobjects(...mobjects: Mobject[]): this {
    return this.removeFixedOrientationMobjects(...mobjects);
  }

  override remove(...mobjects: Mobject[]): this {
    this.removeFixedOrientationMobjects(...mobjects);
    return super.remove(...mobjects);
  }

  override clear(): this {
    this.fixedOrientationMobjectIds.clear();
    return super.clear();
  }

  override replace(oldMobject: Mobject, newMobject: Mobject): this {
    const wasFixedOrientation = oldMobject.getFamily().some((member) => this.fixedOrientationMobjectIds.has(member.id));
    this.removeFixedOrientationMobjects(oldMobject);
    super.replace(oldMobject, newMobject);
    if (wasFixedOrientation) this.addFixedOrientationMobjects(newMobject);
    return this;
  }

  moveCamera(options: ThreeDCameraOptions & { runTime?: number; run_time?: number }, runTime = 1): this {
    const duration = options.runTime ?? options.run_time ?? runTime;
    const from = this.cameraStateAt(this.duration);
    const to = { ...from, ...normalizeCameraOptions(options) };
    this.cameraMoves.push({ start: this.duration, duration, from, to, rateFunc: options.rateFunc ?? options.rate_func ?? smooth });
    this.threeDCamera = cloneCameraState(to);
    this.cameraEvents.push({ time: this.duration + duration, state: cloneCameraState(to) });
    this.camera.setOrientation(this.threeDCamera);
    this.wait(duration);
    return this;
  }

  move_camera(options: ThreeDCameraOptions & { runTime?: number; run_time?: number }, runTime = 1): this {
    return this.moveCamera(options, runTime);
  }

  beginAmbientCameraRotation(rate = 0.02, about: CameraRotationAxis = "theta"): this {
    const axis = normalizeCameraRotationAxis(about);
    this.ambientCameraRotations.push({ start: this.duration, rate, about: axis });
    this.addForegroundMobjects(new AmbientCameraRotationTracker(this, rate, axis));
    this.clearFrameCache();
    return this;
  }

  begin_ambient_camera_rotation(rate = 0.02, about: CameraRotationAxis = "theta"): this {
    return this.beginAmbientCameraRotation(rate, about);
  }

  stopAmbientCameraRotation(about: CameraRotationAxis = "theta"): this {
    const axis = normalizeCameraRotationAxis(about);
    for (const rotation of this.ambientCameraRotations) {
      if (rotation.about === axis && rotation.end === undefined) rotation.end = this.duration;
    }
    this.foregroundMobjects.splice(
      0,
      this.foregroundMobjects.length,
      ...this.foregroundMobjects.filter((mobject) => !(mobject instanceof AmbientCameraRotationTracker && mobject.about === axis))
    );
    this.clearFrameCache();
    return this;
  }

  stop_ambient_camera_rotation(about: CameraRotationAxis = "theta"): this {
    return this.stopAmbientCameraRotation(about);
  }

  begin3DIllusionCameraRotation(rate = 1, originPhi = this.threeDCamera.phi, originTheta = this.threeDCamera.theta): this {
    this.stop3DIllusionCameraRotation();
    this.illusionCameraRotations.push({ start: this.duration, rate, originPhi, originTheta });
    this.addForegroundMobjects(new IllusionCameraRotationTracker(this, rate, originPhi, originTheta));
    this.clearFrameCache();
    return this;
  }

  begin_3dillusion_camera_rotation(rate = 1, originPhi = this.threeDCamera.phi, originTheta = this.threeDCamera.theta): this {
    return this.begin3DIllusionCameraRotation(rate, originPhi, originTheta);
  }

  stop3DIllusionCameraRotation(): this {
    for (const rotation of this.illusionCameraRotations) {
      if (rotation.end === undefined) rotation.end = this.duration;
    }
    this.foregroundMobjects.splice(
      0,
      this.foregroundMobjects.length,
      ...this.foregroundMobjects.filter((mobject) => !(mobject instanceof IllusionCameraRotationTracker))
    );
    this.clearFrameCache();
    return this;
  }

  stop_3dillusion_camera_rotation(): this {
    return this.stop3DIllusionCameraRotation();
  }

  cameraStateAt(time: number): ThreeDCameraState {
    let state = defaultCameraState();
    for (const event of this.cameraEvents) {
      if (event.time <= time + 1e-9) state = cloneCameraState(event.state);
    }
    for (const move of this.cameraMoves) {
      if (time + 1e-9 < move.start) continue;
      if (move.duration <= 1e-9 || time >= move.start + move.duration) {
        state = cloneCameraState(move.to);
        continue;
      }
      const alpha = move.rateFunc(Math.max(0, Math.min(1, (time - move.start) / move.duration)));
      state = interpolateCameraState(move.from, move.to, alpha);
    }
    for (const rotation of this.ambientCameraRotations) {
      const elapsed = elapsedWithinInterval(time, rotation.start, rotation.end);
      state[rotation.about] += rotation.rate * elapsed;
    }
    for (const rotation of this.illusionCameraRotations) {
      const elapsed = elapsedWithinInterval(time, rotation.start, rotation.end) * rotation.rate;
      state.theta = rotation.originTheta + 0.2 * Math.sin(elapsed);
      state.phi = rotation.originPhi + 0.1 * Math.cos(elapsed) - 0.1;
    }
    return state;
  }

  camera_state_at(time: number): ThreeDCameraState {
    return this.cameraStateAt(time);
  }

  setAmbientLight(color: Color = "#ffffff", intensity = 0.6): this {
    this.ambientLight = { type: "ambient", color, intensity };
    this.clearFrameCache();
    return this;
  }

  set_ambient_light(color: Color = "#ffffff", intensity = 0.6): this {
    return this.setAmbientLight(color, intensity);
  }

  addDirectionalLight(position: VectorLike = [3, -4, 6], color: Color = "#ffffff", intensity = 0.8): this {
    this.directionalLights.push({ type: "directional", color, intensity, position: point(position) });
    this.clearFrameCache();
    return this;
  }

  add_directional_light(position: VectorLike = [3, -4, 6], color: Color = "#ffffff", intensity = 0.8): this {
    return this.addDirectionalLight(position, color, intensity);
  }

  clearDirectionalLights(): this {
    this.directionalLights.length = 0;
    this.clearFrameCache();
    return this;
  }

  clear_directional_lights(): this {
    return this.clearDirectionalLights();
  }

  addPointLight(position: VectorLike = [0, 0, 4], color: Color = "#ffffff", intensity = 1, distance = 0, decay = 2): this {
    this.pointLights.push({ type: "point", color, intensity, position: point(position), distance, decay });
    this.clearFrameCache();
    return this;
  }

  add_point_light(position: VectorLike = [0, 0, 4], color: Color = "#ffffff", intensity = 1, distance = 0, decay = 2): this {
    return this.addPointLight(position, color, intensity, distance, decay);
  }

  clearPointLights(): this {
    this.pointLights.length = 0;
    this.clearFrameCache();
    return this;
  }

  clear_point_lights(): this {
    return this.clearPointLights();
  }

  getThreeDLights(): ThreeDLight[] {
    return [
      { ...this.ambientLight },
      ...this.directionalLights.map(cloneThreeDLight),
      ...this.pointLights.map(cloneThreeDLight)
    ];
  }

  get_three_d_lights(): ThreeDLight[] {
    return this.getThreeDLights();
  }

  override frameAt(time: number): RenderFrame {
    const frame = super.frameAt(time);
    return this.decorateThreeDFrame(frame, time);
  }

  override currentFrame(time = this.time): RenderFrame {
    const frame = super.currentFrame(time);
    return this.decorateThreeDFrame(frame, time);
  }

  private decorateThreeDFrame(frame: RenderFrame, time: number): RenderFrame {
    return {
      ...frame,
      commands: frame.commands.map((command) => ({
        ...command,
        ...(this.fixedOrientationMobjectIds.has(command.id) ? { fixedOrientation: true } : {}),
        ...(this.camera.fixedInFrameMobjects.has(command.id) ? { fixedInFrame: true } : {})
      })),
      threeDCamera: this.cameraStateAt(time),
      threeDLights: this.getThreeDLights()
    };
  }
}

export interface SpecialThreeDSceneOptions extends SceneConfig {
  cutAxesAtRadius?: boolean;
  cut_axes_at_radius?: boolean;
  threeDAxesConfig?: ThreeDAxesOptions;
  three_d_axes_config?: ThreeDAxesOptions;
  sphereConfig?: SurfaceOptions & { radius?: number };
  sphere_config?: SurfaceOptions & { radius?: number };
  defaultAngledCameraPosition?: ThreeDCameraOptions;
  default_angled_camera_position?: ThreeDCameraOptions;
}

export class SpecialThreeDScene extends ThreeDScene {
  readonly cutAxesAtRadius: boolean;
  readonly threeDAxesConfig: ThreeDAxesOptions;
  readonly sphereConfig: SurfaceOptions & { radius?: number };
  readonly defaultAngledCameraPosition: ThreeDCameraState;

  constructor(options: SpecialThreeDSceneOptions = {}) {
    super(options);
    this.cutAxesAtRadius = options.cutAxesAtRadius ?? options.cut_axes_at_radius ?? true;
    this.threeDAxesConfig = { axisConfig: { strokeWidth: 2 }, ...(options.threeDAxesConfig ?? options.three_d_axes_config ?? {}) };
    this.sphereConfig = { radius: 2, resolution: [24, 48], checkerboardColors: [BLUE_D, BLUE_E], ...(options.sphereConfig ?? options.sphere_config ?? {}) };
    this.defaultAngledCameraPosition = {
      ...defaultCameraState(),
      phi: 70 * (Math.PI / 180),
      theta: -110 * (Math.PI / 180),
      ...normalizeCameraOptions(options.defaultAngledCameraPosition ?? options.default_angled_camera_position ?? {})
    };
  }

  getAxes(options: ThreeDAxesOptions = {}): ThreeDAxes {
    const axes = new ThreeDAxes({ ...this.threeDAxesConfig, ...options });
    if (this.cutAxesAtRadius) splitAxesAtUnitRadius(axes);
    return axes;
  }

  get_axes(options: ThreeDAxesOptions = {}): ThreeDAxes {
    return this.getAxes(options);
  }

  getSphere(options: SurfaceOptions & { radius?: number } = {}): Sphere {
    const config = { ...this.sphereConfig, ...options };
    const { radius = 2, ...surfaceOptions } = config;
    return new Sphere(radius, surfaceOptions);
  }

  get_sphere(options: SurfaceOptions & { radius?: number } = {}): Sphere {
    return this.getSphere(options);
  }

  getDefaultCameraPosition(): ThreeDCameraState {
    return cloneCameraState(this.defaultAngledCameraPosition);
  }

  get_default_camera_position(): ThreeDCameraState {
    return this.getDefaultCameraPosition();
  }

  setCameraToDefaultPosition(): this {
    return this.setCameraOrientation(this.defaultAngledCameraPosition);
  }

  set_camera_to_default_position(): this {
    return this.setCameraToDefaultPosition();
  }
}

function defaultCameraState(): ThreeDCameraState {
  return {
    phi: 70 * (Math.PI / 180),
    theta: -45 * (Math.PI / 180),
    gamma: 0,
    zoom: 1,
    focalDistance: 10,
    frameCenter: [0, 0, 0]
  };
}

function interpolateCameraState(from: ThreeDCameraState, to: ThreeDCameraState, alpha: number): ThreeDCameraState {
  const [phi, theta, gamma] = lerp([from.phi, from.theta, from.gamma], [to.phi, to.theta, to.gamma], alpha);
  const [zoom, focalDistance] = lerp([from.zoom, from.focalDistance, 0], [to.zoom, to.focalDistance, 0], alpha);
  return { phi, theta, gamma, zoom, focalDistance, frameCenter: lerp(from.frameCenter, to.frameCenter, alpha) };
}

function normalizeCameraOptions(options: ThreeDCameraOptions): Partial<ThreeDCameraState> {
  const normalized: Partial<ThreeDCameraState> = {};
  if (options.phi !== undefined) normalized.phi = options.phi;
  if (options.theta !== undefined) normalized.theta = options.theta;
  if (options.gamma !== undefined) normalized.gamma = options.gamma;
  if (options.zoom !== undefined) normalized.zoom = options.zoom;
  if (options.focalDistance !== undefined) normalized.focalDistance = options.focalDistance;
  if (options.focal_distance !== undefined) normalized.focalDistance = options.focal_distance;
  if (options.frame_center !== undefined) normalized.frameCenter = point(options.frame_center);
  else if (options.frameCenter !== undefined) normalized.frameCenter = point(options.frameCenter);
  return normalized;
}

function cloneCameraState(state: ThreeDCameraState): ThreeDCameraState {
  return { ...state, frameCenter: point(state.frameCenter) };
}

function cloneThreeDLight(light: ThreeDLight): ThreeDLight {
  return { ...light, ...(light.position ? { position: point(light.position) } : {}) };
}

function rotationMatrixX(angle: number): Matrix3 {
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  return [[1, 0, 0], [0, cosine, -sine], [0, sine, cosine]];
}

function rotationMatrixZ(angle: number): Matrix3 {
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  return [[cosine, -sine, 0], [sine, cosine, 0], [0, 0, 1]];
}

function multiplyMatrix3(left: Matrix3, right: Matrix3): Matrix3 {
  return left.map((row) => [
    dot(row, [right[0][0], right[1][0], right[2][0]]),
    dot(row, [right[0][1], right[1][1], right[2][1]]),
    dot(row, [right[0][2], right[1][2], right[2][2]])
  ]) as unknown as Matrix3;
}

function applyMatrix3(matrix: Matrix3, value: VectorLike): Point3 {
  return [dot(matrix[0], value), dot(matrix[1], value), dot(matrix[2], value)];
}

function normalizeSurfaceMaterial(options: SurfaceOptions): SurfaceMaterial {
  const material: SurfaceMaterial = {
    roughness: options.roughness ?? 0.55,
    metalness: options.metalness ?? 0,
    emissive: options.emissive ?? "#000000",
    emissiveIntensity: options.emissiveIntensity ?? options.emissive_intensity ?? 0,
    ...(options.specular ? { specular: options.specular } : {}),
    ...(options.specularIntensity !== undefined || options.specular_intensity !== undefined ? { specularIntensity: options.specularIntensity ?? options.specular_intensity } : {}),
    ...(options.clearcoat !== undefined ? { clearcoat: options.clearcoat } : {}),
    ...(options.clearcoatRoughness !== undefined || options.clearcoat_roughness !== undefined ? { clearcoatRoughness: options.clearcoatRoughness ?? options.clearcoat_roughness } : {}),
    ...(options.reflectivity !== undefined ? { reflectivity: options.reflectivity } : {}),
    ...(options.ior !== undefined ? { ior: options.ior } : {}),
    ...(options.transmission !== undefined ? { transmission: options.transmission } : {}),
    shade: options.shade ?? true
  };
  return material;
}

class AmbientCameraRotationTracker extends Mobject {
  constructor(
    readonly scene: ThreeDScene,
    readonly rate: number,
    readonly about: CameraRotationAxis
  ) {
    super();
    this.addUpdater((_mobject, dt) => {
      scene.threeDCamera[about] += rate * dt;
      scene.camera.setOrientation(scene.threeDCamera);
      scene.clearFrameCache();
    });
  }
}

class IllusionCameraRotationTracker extends Mobject {
  private elapsed = 0;

  constructor(
    readonly scene: ThreeDScene,
    readonly rate: number,
    readonly originPhi: number,
    readonly originTheta: number
  ) {
    super();
    this.addUpdater((_mobject, dt) => {
      this.elapsed += dt * rate;
      scene.threeDCamera.theta = originTheta + 0.2 * Math.sin(this.elapsed);
      scene.threeDCamera.phi = originPhi + 0.1 * Math.cos(this.elapsed) - 0.1;
      scene.camera.setOrientation(scene.threeDCamera);
      scene.clearFrameCache();
    });
  }
}

function normalizeCameraRotationAxis(about: string): CameraRotationAxis {
  const normalized = about.toLowerCase();
  if (normalized === "theta" || normalized === "phi" || normalized === "gamma") return normalized;
  throw new Error(`Camera rotation axis must be "theta", "phi", or "gamma"; received "${about}".`);
}

function splitAxesAtUnitRadius(axes: ThreeDAxes): void {
  const definitions: Array<readonly [VMobject, Point3, Point3, Point3, Point3]> = [
    [axes.xAxis, axes.c2p(axes.xRange[0], 0, 0), axes.c2p(-1, 0, 0), axes.c2p(1, 0, 0), axes.c2p(axes.xRange[1], 0, 0)],
    [axes.yAxis, axes.c2p(0, axes.yRange[0], 0), axes.c2p(0, -1, 0), axes.c2p(0, 1, 0), axes.c2p(0, axes.yRange[1], 0)],
    [axes.zAxis, axes.c2p(0, 0, axes.zRange[0]), axes.c2p(0, 0, -1), axes.c2p(0, 0, 1), axes.c2p(0, 0, axes.zRange[1])]
  ];
  for (const [axis, start, negativeUnit, positiveUnit, end] of definitions) {
    const style: VMobjectOptions = {
      stroke: axis.stroke,
      strokeWidth: axis.strokeWidth,
      strokeOpacity: axis.strokeOpacity,
      opacity: axis.opacity
    };
    axis.setStroke(null, 0, 0, false);
    axis.add(
      new Line(start, negativeUnit, style),
      new Line(negativeUnit, positiveUnit, style),
      new Line(positiveUnit, end, style)
    );
  }
}

function elapsedWithinInterval(time: number, start: number, end?: number): number {
  return Math.max(0, Math.min(time, end ?? time) - start);
}

export class Surface extends Mobject {
  readonly vertices: Point3[] = [];
  readonly indices: number[] = [];
  readonly resolution: readonly [number, number];
  fill: Color;
  vertexColors: Color[] | null = null;
  faceColors: Color[] | null = null;
  wireframe: boolean;
  material: SurfaceMaterial;
  castShadow: boolean;
  receiveShadow: boolean;

  constructor(
    readonly uvFunc: (u: number, v: number) => VectorLike,
    readonly uRange: readonly [number, number] = [0, 1],
    readonly vRange: readonly [number, number] = [0, 1],
    options: SurfaceOptions = {}
  ) {
    super();
    this.fill = options.fill ?? options.fillColor ?? options.fill_color ?? BLUE;
    this.opacity = options.opacity ?? options.fillOpacity ?? options.fill_opacity ?? 1;
    this.wireframe = options.wireframe ?? false;
    this.material = normalizeSurfaceMaterial(options);
    this.castShadow = options.castShadow ?? options.cast_shadow ?? false;
    this.receiveShadow = options.receiveShadow ?? options.receive_shadow ?? false;
    const [uCount, vCount] = normalizeSurfaceResolution(options.resolution);
    this.resolution = [uCount, vCount];
    for (let uIndex = 0; uIndex <= uCount; uIndex += 1) {
      const u = uRange[0] + (uIndex / uCount) * (uRange[1] - uRange[0]);
      for (let vIndex = 0; vIndex <= vCount; vIndex += 1) {
        const v = vRange[0] + (vIndex / vCount) * (vRange[1] - vRange[0]);
        this.vertices.push(point(uvFunc(u, v)));
      }
    }
    for (let uIndex = 0; uIndex < uCount; uIndex += 1) {
      for (let vIndex = 0; vIndex < vCount; vIndex += 1) {
        const a = uIndex * (vCount + 1) + vIndex;
        const b = a + 1;
        const c = a + (vCount + 1);
        const d = c + 1;
        this.indices.push(a, c, b, b, c, d);
      }
    }
    const checkerboard = options.checkerboardColors ?? options.checkerboard_colors;
    if (checkerboard !== false && checkerboard?.length) this.setFillByCheckerboard(...checkerboard);
  }

  override getBoundingBox(): BoundingBox {
    const points = this.vertices.map((vertex) => this.transformPoint3(vertex));
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    const zs = points.map((p) => p[2]);
    const min: Point3 = [Math.min(...xs), Math.min(...ys), Math.min(...zs)];
    const max: Point3 = [Math.max(...xs), Math.max(...ys), Math.max(...zs)];
    return {
      min,
      max,
      width: max[0] - min[0],
      height: max[1] - min[1],
      depth: max[2] - min[2],
      center: [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2]
    };
  }

  override getCenter(): Point3 {
    return this.getBoundingBox().center;
  }

  override applyFunction(function_: (point: Point3) => VectorLike): this {
    this.vertices.splice(0, this.vertices.length, ...this.vertices.map((vertex) => point(function_(this.transformPoint3(vertex)))));
    for (const submobject of this.submobjects) submobject.applyFunction(function_);
    this.position = [0, 0, 0];
    this.rotation = 0;
    this.scaleFactors = [1, 1, 1];
    return this;
  }

  rotateAboutAxis(angle: number, axis: VectorLike = [0, 0, 1], aboutPoint: VectorLike = this.getCenter()): this {
    const unitAxis = normalize(axis, [0, 0, 1]);
    const about = point(aboutPoint);
    return this.applyFunction((value) => {
      const relative = sub(value, about);
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      return add(
        about,
        add(
          add(mul(relative, cosine), mul(cross(unitAxis, relative), sine)),
          mul(unitAxis, (unitAxis[0] * relative[0] + unitAxis[1] * relative[1] + unitAxis[2] * relative[2]) * (1 - cosine))
        )
      );
    });
  }

  rotate_about_axis(angle: number, axis: VectorLike = [0, 0, 1], aboutPoint: VectorLike = this.getCenter()): this {
    return this.rotateAboutAxis(angle, axis, aboutPoint);
  }

  override toRenderCommands(): RenderCommand[] {
    return [
      {
        type: "surface",
        id: this.id,
        vertices: this.vertices.map((vertex) => this.transformPoint3(vertex)),
        indices: [...this.indices],
        fill: this.fill,
        ...(this.vertexColors ? { vertexColors: this.vertexColors.map(colorToHex) } : {}),
        ...(this.faceColors ? { faceColors: this.faceColors.map(colorToHex) } : {}),
        opacity: this.opacity,
        wireframe: this.wireframe,
        material: { ...this.material },
        castShadow: this.castShadow,
        receiveShadow: this.receiveShadow,
        zIndex: this.zIndex
      },
      ...super.toRenderCommands()
    ];
  }

  getVertices(): Point3[] {
    return this.vertices.map((vertex) => this.transformPoint3(vertex));
  }

  get_vertices(): Point3[] {
    return this.getVertices();
  }

  getIndices(): number[] {
    return [...this.indices];
  }

  get_indices(): number[] {
    return this.getIndices();
  }

  setFill(color: Color, opacity = this.opacity): this {
    this.fill = color;
    this.opacity = opacity;
    this.vertexColors = null;
    this.faceColors = null;
    return this;
  }

  set_fill(color: Color, opacity = this.opacity): this {
    return this.setFill(color, opacity);
  }

  getFill(): Color {
    return this.fill;
  }

  get_fill(): Color {
    return this.getFill();
  }

  setFillByValue(
    axes: CoordinateSystem3D,
    colorscale?: SurfaceColorScale,
    axis = 2
  ): this {
    if (!colorscale || colorscale.length === 0) return this;
    const entries = normalizeSurfaceColorScale(colorscale, axisRange(axes, axis));
    this.vertexColors = this.getVertices().map((vertex) => colorAtScaleValue(entries, axes.pointToCoords(vertex)[axis] ?? 0));
    this.faceColors = null;
    return this;
  }

  set_fill_by_value(axes: CoordinateSystem3D, colorscale?: SurfaceColorScale, axis = 2): this {
    return this.setFillByValue(axes, colorscale, axis);
  }

  setFillByCheckerboard(...colorsOrOpacity: Array<Color | number>): this {
    const opacity = typeof colorsOrOpacity.at(-1) === "number" ? colorsOrOpacity.pop() as number : undefined;
    const colors = (colorsOrOpacity.length > 0 ? colorsOrOpacity : [BLUE, WHITE]) as Color[];
    const [uCount, vCount] = this.resolution;
    this.faceColors = Array.from({ length: this.indices.length / 3 }, (_, faceIndex) => {
      const cellIndex = Math.floor(faceIndex / 2);
      const uIndex = Math.floor(cellIndex / Math.max(1, vCount));
      const vIndex = cellIndex % Math.max(1, vCount);
      return colors[(uIndex + vIndex) % colors.length]!;
    });
    this.vertexColors = null;
    if (opacity !== undefined) this.opacity = opacity;
    return this;
  }

  set_fill_by_checkerboard(...colorsOrOpacity: Array<Color | number>): this {
    return this.setFillByCheckerboard(...colorsOrOpacity);
  }

  getVertexColors(): Color[] {
    return [...(this.vertexColors ?? [])];
  }

  get_vertex_colors(): Color[] {
    return this.getVertexColors();
  }

  getFaceColors(): Color[] {
    return [...(this.faceColors ?? [])];
  }

  get_face_colors(): Color[] {
    return this.getFaceColors();
  }

  setWireframe(wireframe = true): this {
    this.wireframe = wireframe;
    return this;
  }

  set_wireframe(wireframe = true): this {
    return this.setWireframe(wireframe);
  }

  getWireframe(): boolean {
    return this.wireframe;
  }

  get_wireframe(): boolean {
    return this.getWireframe();
  }

  setMaterial(material: SurfaceMaterial): this {
    this.material = { ...this.material, ...material };
    return this;
  }

  set_material(material: SurfaceMaterial): this {
    return this.setMaterial(material);
  }

  getMaterial(): SurfaceMaterial {
    return { ...this.material };
  }

  get_material(): SurfaceMaterial {
    return this.getMaterial();
  }

  setShadows(castShadow = true, receiveShadow = castShadow): this {
    this.castShadow = castShadow;
    this.receiveShadow = receiveShadow;
    return this;
  }

  set_shadows(cast_shadow = true, receive_shadow = cast_shadow): this {
    return this.setShadows(cast_shadow, receive_shadow);
  }

  setCastShadow(castShadow = true): this {
    this.castShadow = castShadow;
    return this;
  }

  set_cast_shadow(cast_shadow = true): this {
    return this.setCastShadow(cast_shadow);
  }

  getCastShadow(): boolean {
    return this.castShadow;
  }

  get_cast_shadow(): boolean {
    return this.getCastShadow();
  }

  setReceiveShadow(receiveShadow = true): this {
    this.receiveShadow = receiveShadow;
    return this;
  }

  set_receive_shadow(receive_shadow = true): this {
    return this.setReceiveShadow(receive_shadow);
  }

  getReceiveShadow(): boolean {
    return this.receiveShadow;
  }

  get_receive_shadow(): boolean {
    return this.getReceiveShadow();
  }

  protected transformPoint3(local: VectorLike): Point3 {
    const scaled: Point3 = [
      local[0] * this.scaleFactors[0],
      local[1] * this.scaleFactors[1],
      (local[2] ?? 0) * this.scaleFactors[2]
    ];
    const rotatedXY = rotate2d(scaled, this.rotation);
    return add(rotatedXY, this.position);
  }
}

export class ParametricSurface extends Surface {}

export class ThreeDVMobject extends VMobject {
  shadeIn3D: boolean;

  constructor(options: ThreeDVMobjectOptions = {}) {
    super(options);
    this.shadeIn3D = options.shadeIn3D ?? options.shade_in_3d ?? true;
  }

  setShadeIn3D(shade = true): this {
    this.shadeIn3D = shade;
    return this;
  }

  set_shade_in_3d(shade = true): this {
    return this.setShadeIn3D(shade);
  }

  getShadeIn3D(): boolean {
    return this.shadeIn3D;
  }

  get_shade_in_3d(): boolean {
    return this.getShadeIn3D();
  }
}

export function get3DVMobjectStartCornerIndex(_vmobject: VMobject): 0 {
  return 0;
}

export function get_3d_vmob_start_corner_index(vmobject: VMobject): 0 {
  return get3DVMobjectStartCornerIndex(vmobject);
}

export function get3DVMobjectEndCornerIndex(vmobject: VMobject): number {
  const count = vmobject.getPoints().length;
  return count === 0 ? 0 : Math.min(count - 1, Math.floor((count - 1) / 6) * 3);
}

export function get_3d_vmob_end_corner_index(vmobject: VMobject): number {
  return get3DVMobjectEndCornerIndex(vmobject);
}

export function get3DVMobjectStartCorner(vmobject: VMobject): Point3 {
  return vmobject.getPoints()[get3DVMobjectStartCornerIndex(vmobject)] ?? [0, 0, 0];
}

export function get_3d_vmob_start_corner(vmobject: VMobject): Point3 {
  return get3DVMobjectStartCorner(vmobject);
}

export function get3DVMobjectEndCorner(vmobject: VMobject): Point3 {
  return vmobject.getPoints()[get3DVMobjectEndCornerIndex(vmobject)] ?? [0, 0, 0];
}

export function get_3d_vmob_end_corner(vmobject: VMobject): Point3 {
  return get3DVMobjectEndCorner(vmobject);
}

export function get3DVMobjectGradientStartAndEndPoints(vmobject: VMobject): readonly [Point3, Point3] {
  return [get3DVMobjectStartCorner(vmobject), get3DVMobjectEndCorner(vmobject)];
}

export function get_3d_vmob_gradient_start_and_end_points(vmobject: VMobject): readonly [Point3, Point3] {
  return get3DVMobjectGradientStartAndEndPoints(vmobject);
}

export function get3DVMobjectUnitNormal(vmobject: VMobject, pointIndex: number): Point3 {
  const points = vmobject.getPoints();
  if (vmobject.getAnchors().length <= 2 || points.length < 4) return [0, 1, 0];
  const index = Math.max(0, Math.min(points.length - 1, Math.floor(pointIndex)));
  const previous = points[index > 2 ? index - 3 : points.length - 4]!;
  const current = points[index]!;
  const next = points[index < points.length - 3 ? index + 3 : 3]!;
  return normalize(cross(sub(next, current), sub(previous, current)), [0, 1, 0]);
}

export function get_3d_vmob_unit_normal(vmobject: VMobject, pointIndex: number): Point3 {
  return get3DVMobjectUnitNormal(vmobject, pointIndex);
}

export function get3DVMobjectStartCornerUnitNormal(vmobject: VMobject): Point3 {
  return get3DVMobjectUnitNormal(vmobject, get3DVMobjectStartCornerIndex(vmobject));
}

export function get_3d_vmob_start_corner_unit_normal(vmobject: VMobject): Point3 {
  return get3DVMobjectStartCornerUnitNormal(vmobject);
}

export function get3DVMobjectEndCornerUnitNormal(vmobject: VMobject): Point3 {
  return get3DVMobjectUnitNormal(vmobject, get3DVMobjectEndCornerIndex(vmobject));
}

export function get_3d_vmob_end_corner_unit_normal(vmobject: VMobject): Point3 {
  return get3DVMobjectEndCornerUnitNormal(vmobject);
}

export class Sphere extends Surface {
  readonly radius: number;

  constructor(radiusOrCenter: number | VectorLike | SphereOptions = 1, radiusOrOptions: number | SphereOptions = {}, options: SphereOptions = {}) {
    const settings: SphereOptions = typeof radiusOrCenter === "object" && !Array.isArray(radiusOrCenter)
      ? radiusOrCenter as SphereOptions
      : typeof radiusOrOptions === "object" ? radiusOrOptions : options;
    const center = Array.isArray(radiusOrCenter) ? point(radiusOrCenter as VectorLike) : point(settings.center ?? [0, 0, 0]);
    const radius = typeof radiusOrCenter === "number"
      ? radiusOrCenter
      : typeof radiusOrOptions === "number" ? radiusOrOptions : settings.radius ?? 1;
    const uRange = settings.uRange ?? settings.u_range ?? [0, Math.PI * 2];
    const vRange = settings.vRange ?? settings.v_range ?? [0, Math.PI];
    super(
      (u, v) => [radius * Math.cos(u) * Math.sin(v), radius * Math.sin(u) * Math.sin(v), -radius * Math.cos(v)],
      uRange,
      vRange,
      settings
    );
    this.radius = radius;
    this.shift(center);
  }
}

export class Dot3D extends Sphere {
  constructor(pointLike: VectorLike = [0, 0, 0], radius = 0.08, color: Color = WHITE, options: SphereOptions = {}) {
    super(pointLike, radius, { resolution: [8, 8], ...options, fill: color });
  }
}

export class Cube extends Surface {
  readonly sideLength: number;

  constructor(sideLengthOrOptions: number | CubeOptions = 2, options: CubeOptions = {}) {
    const settings = typeof sideLengthOrOptions === "number" ? options : sideLengthOrOptions;
    const sideLength = typeof sideLengthOrOptions === "number" ? sideLengthOrOptions : settings.sideLength ?? settings.side_length ?? 2;
    const surfaceSettings = { ...settings };
    if (surfaceSettings.opacity === undefined && surfaceSettings.fillOpacity === undefined && surfaceSettings.fill_opacity === undefined) {
      surfaceSettings.fillOpacity = 0.75;
    }
    super(() => [0, 0, 0], [0, 1], [0, 1], surfaceSettings);
    this.sideLength = sideLength;
    const s = sideLength / 2;
    this.vertices.splice(
      0,
      this.vertices.length,
      [-s, -s, -s],
      [s, -s, -s],
      [s, s, -s],
      [-s, s, -s],
      [-s, -s, s],
      [s, -s, s],
      [s, s, s],
      [-s, s, s]
    );
    this.indices.splice(0, this.indices.length, 0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0);
  }
}

export class Prism extends Surface {
  readonly dimensions: Point3;

  constructor(dimensions: VectorLike = [3, 2, 1], options: SurfaceOptions = {}) {
    super(() => [0, 0, 0], [0, 1], [0, 1], options);
    const [width, height, depth] = [dimensions[0], dimensions[1], dimensions[2] ?? 2];
    this.dimensions = [width, height, depth];
    const x = width / 2;
    const y = height / 2;
    const z = depth / 2;
    this.vertices.splice(0, this.vertices.length, [-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]);
    this.indices.splice(0, this.indices.length, 0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0);
  }
}

export class Cylinder extends Surface {
  readonly radius: number;
  readonly axialHeight: number;
  readonly showEnds: boolean;
  direction: Point3;
  private basesAdded = false;

  constructor(radius = 1, height = 2, options: CylinderOptions = {}) {
    const direction = directionValue(options.direction);
    const vRange = options.vRange ?? options.v_range ?? [0, Math.PI * 2];
    super((u, v) => orientFromZ([radius * Math.cos(v), radius * Math.sin(v), u], direction), [-height / 2, height / 2], vRange, options);
    this.radius = radius;
    this.axialHeight = height;
    this.direction = direction;
    this.showEnds = options.showEnds ?? options.show_ends ?? true;
    if (this.showEnds) this.addBases();
  }

  addBases(): this {
    if (this.indices.length === 0 || this.basesAdded) return this;
    const [uCount, vCount] = this.resolution;
    const bottomCenter = this.vertices.push(orientFromZ([0, 0, -this.axialHeight / 2], this.direction)) - 1;
    const topCenter = this.vertices.push(orientFromZ([0, 0, this.axialHeight / 2], this.direction)) - 1;
    for (let index = 0; index < vCount; index += 1) {
      const next = index + 1;
      const bottom = index;
      const bottomNext = next;
      const top = uCount * (vCount + 1) + index;
      const topNext = uCount * (vCount + 1) + next;
      this.indices.push(bottomCenter, bottomNext, bottom, topCenter, top, topNext);
    }
    this.basesAdded = true;
    return this;
  }

  add_bases(): this {
    return this.addBases();
  }

  getDirection(): Point3 {
    return point(this.direction);
  }

  get_direction(): Point3 {
    return this.getDirection();
  }

  setDirection(direction: VectorLike): this {
    const next = directionValue(direction);
    this.vertices.splice(0, this.vertices.length, ...this.vertices.map((vertex) => rotateBetweenDirections(vertex, this.direction, next)));
    this.direction = next;
    return this;
  }

  set_direction(direction: VectorLike): this {
    return this.setDirection(direction);
  }
}

export class Cone extends Surface {
  readonly baseRadius: number;
  readonly axialHeight: number;
  readonly showBase: boolean;
  readonly uMin: number;
  direction: Point3;
  private baseAdded = false;

  constructor(baseRadius = 1, height = 1, options: ConeOptions = {}) {
    const direction = directionValue(options.direction);
    const vRange = options.vRange ?? options.v_range ?? [0, Math.PI * 2];
    const uMin = options.uMin ?? options.u_min ?? 0;
    const slant = Math.hypot(baseRadius, height);
    const sine = slant <= 1e-12 ? 0 : baseRadius / slant;
    const cosine = slant <= 1e-12 ? 0 : -height / slant;
    super(
      (u, v) => orientFromZ([u * sine * Math.cos(v), u * sine * Math.sin(v), u * cosine], direction),
      [uMin, slant],
      vRange,
      { ...options, checkerboardColors: options.checkerboardColors ?? options.checkerboard_colors ?? false }
    );
    this.baseRadius = baseRadius;
    this.axialHeight = height;
    this.direction = direction;
    this.showBase = options.showBase ?? options.show_base ?? false;
    this.uMin = uMin;
    if (this.showBase) this.addBase();
  }

  addBase(): this {
    if (this.baseAdded) return this;
    const [, vCount] = this.resolution;
    const center = this.vertices.push(mul(normalize(this.direction, [0, 0, 1]), -this.axialHeight)) - 1;
    const baseStart = this.resolution[0] * (vCount + 1);
    for (let index = 0; index < vCount; index += 1) {
      this.indices.push(center, baseStart + index, baseStart + index + 1);
    }
    this.baseAdded = true;
    return this;
  }

  add_base(): this {
    return this.addBase();
  }

  getStart(): Point3 {
    return this.transformPoint3(mul(normalize(this.direction, [0, 0, 1]), -this.axialHeight));
  }

  get_start(): Point3 {
    return this.getStart();
  }

  getEnd(): Point3 {
    return this.transformPoint3([0, 0, 0]);
  }

  get_end(): Point3 {
    return this.getEnd();
  }

  getDirection(): Point3 {
    return point(this.direction);
  }

  get_direction(): Point3 {
    return this.getDirection();
  }

  setDirection(direction: VectorLike): this {
    const next = directionValue(direction);
    this.vertices.splice(0, this.vertices.length, ...this.vertices.map((vertex) => rotateBetweenDirections(vertex, this.direction, next)));
    this.direction = next;
    return this;
  }

  set_direction(direction: VectorLike): this {
    return this.setDirection(direction);
  }
}

export class Torus extends Surface {
  readonly R: number;
  readonly r: number;

  constructor(majorRadiusOrOptions: number | TorusOptions = 3, minorRadiusOrOptions: number | TorusOptions = 1, options: TorusOptions = {}) {
    const settings = typeof majorRadiusOrOptions === "object"
      ? majorRadiusOrOptions
      : typeof minorRadiusOrOptions === "object" ? minorRadiusOrOptions : options;
    const majorRadius = typeof majorRadiusOrOptions === "number" ? majorRadiusOrOptions : settings.majorRadius ?? settings.major_radius ?? 3;
    const minorRadius = typeof majorRadiusOrOptions === "object"
      ? settings.minorRadius ?? settings.minor_radius ?? 1
      : typeof minorRadiusOrOptions === "number" ? minorRadiusOrOptions : settings.minorRadius ?? settings.minor_radius ?? 1;
    const uRange = settings.uRange ?? settings.u_range ?? [0, Math.PI * 2];
    const vRange = settings.vRange ?? settings.v_range ?? [0, Math.PI * 2];
    super(
      (u, v) => [
        (majorRadius - minorRadius * Math.cos(v)) * Math.cos(u),
        (majorRadius - minorRadius * Math.cos(v)) * Math.sin(u),
        -minorRadius * Math.sin(v)
      ],
      uRange,
      vRange,
      settings
    );
    this.R = majorRadius;
    this.r = minorRadius;
  }
}

export class Polyhedron extends Surface {
  readonly faces: number[][];
  readonly vertexCoords: Point3[];
  readonly vertex_coords: Point3[];
  readonly facesList: number[][];
  readonly faces_list: number[][];
  graph: Graph;
  readonly faceMobjects: Polygon[] = [];
  readonly face_mobjects = this.faceMobjects;
  readonly graphConfig: GraphOptions;
  readonly faceConfig: VMobjectOptions;

  constructor(vertices: readonly VectorLike[], faces: readonly (readonly number[])[], options: PolyhedronOptions = {}) {
    super(() => [0, 0, 0], [0, 1], [0, 1], options);
    this.faces = faces.map((face) => [...face]);
    this.vertices.splice(0, this.vertices.length, ...vertices.map(point));
    this.vertexCoords = this.vertices.map(point);
    this.vertex_coords = this.vertexCoords;
    this.facesList = this.faces.map((face) => [...face]);
    this.faces_list = this.facesList;
    this.graphConfig = { ...(options.graphConfig ?? options.graph_config ?? {}) };
    if (this.graphConfig.vertexRadius === undefined && this.graphConfig.vertex_radius === undefined) this.graphConfig.vertexRadius = 0.04;
    if (this.graphConfig.edgeConfig === undefined && this.graphConfig.edge_config === undefined) this.graphConfig.edgeConfig = { strokeWidth: 1 };
    const configuredFace = options.faceConfig ?? options.face_config ?? {};
    this.faceConfig = {
      fill: options.fill ?? options.fillColor ?? options.fill_color ?? BLUE,
      stroke: null,
      ...configuredFace
    };
    if (this.faceConfig.fillOpacity === undefined && this.faceConfig.fill_opacity === undefined) {
      this.faceConfig.fillOpacity = options.fillOpacity ?? options.fill_opacity ?? options.opacity ?? 1;
    }
    this.indices.splice(0, this.indices.length);
    for (const face of faces) {
      for (let index = 1; index < face.length - 1; index += 1) {
        this.indices.push(face[0]!, face[index]!, face[index + 1]!);
      }
    }
    this.graph = new Graph([], []);
    this.refreshTopologyObjects();
  }

  getFaces(): number[][] {
    return this.faces.map((face) => [...face]);
  }

  get_faces(): number[][] {
    return this.getFaces();
  }

  getEdges(): Array<readonly [number, number]> {
    const edges = new Map<string, readonly [number, number]>();
    for (const face of this.faces) {
      for (let index = 0; index < face.length; index += 1) {
        const a = face[index]!;
        const b = face[(index + 1) % face.length]!;
        const edge: readonly [number, number] = a < b ? [a, b] : [b, a];
        edges.set(`${edge[0]}:${edge[1]}`, edge);
      }
    }
    return [...edges.values()];
  }

  get_edges(): Array<readonly [number, number]> {
    return this.getEdges();
  }

  getGraph(): Graph {
    this.refreshTopologyObjects();
    return this.graph;
  }

  get_graph(): Graph {
    return this.getGraph();
  }

  getFaceMobjects(): Polygon[] {
    this.refreshTopologyObjects();
    return [...this.faceMobjects];
  }

  get_face_mobjects(): Polygon[] {
    return this.getFaceMobjects();
  }

  getVertexMobjects(): VGroup {
    this.refreshTopologyObjects();
    return this.graph.getVertices();
  }

  get_vertex_mobjects(): VGroup {
    return this.getVertexMobjects();
  }

  getEdgeMobjects(): VGroup {
    this.refreshTopologyObjects();
    return this.graph.getEdges();
  }

  get_edge_mobjects(): VGroup {
    return this.getEdgeMobjects();
  }

  refreshTopologyObjects(): this {
    const worldVertices = this.getVertices();
    const layout = Object.fromEntries(worldVertices.map((value, index) => [String(index), value]));
    this.graph = new Graph(worldVertices.map((_value, index) => index), this.getEdges(), { ...this.graphConfig, layout });
    this.faceMobjects.splice(
      0,
      this.faceMobjects.length,
      ...this.faces.map((face) => new Polygon(face.map((index) => worldVertices[index]!), this.faceConfig))
    );
    return this;
  }

  refresh_topology_objects(): this {
    return this.refreshTopologyObjects();
  }

  override shift(vector: VectorLike): this {
    super.shift(vector);
    return this.refreshTopologyObjects();
  }

  override scale(factor: number | VectorLike, aboutPoint: VectorLike = this.getCenter()): this {
    super.scale(factor, aboutPoint);
    return this.refreshTopologyObjects();
  }

  override rotate(angle: number, aboutPoint: VectorLike = this.getCenter()): this {
    super.rotate(angle, aboutPoint);
    return this.refreshTopologyObjects();
  }

  override applyFunction(function_: (point: Point3) => VectorLike): this {
    super.applyFunction(function_);
    this.vertexCoords.splice(0, this.vertexCoords.length, ...this.vertices.map(point));
    return this.refreshTopologyObjects();
  }
}

export class ConvexHull3D extends Polyhedron {
  readonly tolerance: number;

  constructor(...pointsOrOptions: Array<VectorLike | ConvexHull3DOptions>) {
    const maybeOptions = pointsOrOptions.at(-1);
    const options = maybeOptions && !Array.isArray(maybeOptions) ? pointsOrOptions.pop() as ConvexHull3DOptions : {};
    const tolerance = options.tolerance ?? 1e-5;
    const points = uniquePoints(pointsOrOptions as VectorLike[], tolerance);
    const faces = convexHullFaces(points, tolerance);
    super(points, faces, options);
    this.tolerance = tolerance;
  }
}

export class Line3D extends Surface {
  start: Point3;
  end: Point3;
  readonly thickness: number;

  constructor(start: VectorLike = [-1, 0, 0], end: VectorLike = [1, 0, 0], options: Line3DOptions = {}) {
    super(() => [0, 0, 0], [0, 1], [0, 1], surfaceOptionsFromLine(options));
    this.start = point(start);
    this.end = point(end);
    this.thickness = options.thickness ?? options.radius ?? 0.02;
    const geometry = tubeGeometry(this.start, this.end, this.thickness, options.resolution ?? 12);
    this.vertices.splice(0, this.vertices.length, ...geometry.vertices);
    this.indices.splice(0, this.indices.length, ...geometry.indices);
  }

  getStart(): Point3 {
    return this.transformPoint3(this.start);
  }

  get_start(): Point3 {
    return this.getStart();
  }

  getEnd(): Point3 {
    return this.transformPoint3(this.end);
  }

  get_end(): Point3 {
    return this.getEnd();
  }

  getVector(): Point3 {
    return sub(this.getEnd(), this.getStart());
  }

  get_vector(): Point3 {
    return this.getVector();
  }

  getLength(): number {
    return norm(this.getVector());
  }

  get_length(): number {
    return this.getLength();
  }

  override applyFunction(function_: (point: Point3) => VectorLike): this {
    const nextStart = point(function_(this.getStart()));
    const nextEnd = point(function_(this.getEnd()));
    super.applyFunction(function_);
    this.start = nextStart;
    this.end = nextEnd;
    return this;
  }
}

export class Arrow3D extends VGroup {
  readonly line: Line3D;
  readonly cone: Polyhedron;
  readonly start: Point3;
  readonly end: Point3;

  constructor(start: VectorLike = [-1, 0, 0], end: VectorLike = [1, 0, 0], options: Arrow3DOptions = {}) {
    const startPoint = point(start);
    const endPoint = point(end);
    const direction = sub(endPoint, startPoint);
    const length = norm(direction);
    const tipHeight = Math.min(options.height ?? 0.3, length);
    const unit = normalize(direction, [1, 0, 0]);
    const shaftEnd = sub(endPoint, mul(unit, tipHeight));
    const thickness = options.thickness ?? options.radius ?? 0.025;
    const baseRadius = options.baseRadius ?? options.base_radius ?? Math.max(thickness * 2.5, 0.08);
    const resolution = Math.max(3, Math.floor(options.resolution ?? 12));
    const line = new Line3D(startPoint, shaftEnd, { ...options, thickness, resolution });
    const tipGeometry = coneGeometry(shaftEnd, endPoint, baseRadius, resolution);
    const cone = new Polyhedron(tipGeometry.vertices, tipGeometry.faces, surfaceOptionsFromLine(options));
    super(line, cone);
    this.line = line;
    this.cone = cone;
    this.start = startPoint;
    this.end = endPoint;
  }

  getStart(): Point3 {
    return this.line.getStart();
  }

  get_start(): Point3 {
    return this.getStart();
  }

  getEnd(): Point3 {
    return this.cone.getVertices().at(-1) ?? this.end;
  }

  get_end(): Point3 {
    return this.getEnd();
  }

  getVector(): Point3 {
    return sub(this.getEnd(), this.getStart());
  }

  get_vector(): Point3 {
    return this.getVector();
  }
}

export class Tetrahedron extends Polyhedron {
  constructor(edgeLength = 2, options: SurfaceOptions = {}) {
    const scale = edgeLength / (2 * Math.sqrt(2));
    super(
      [
        [scale, scale, scale],
        [scale, -scale, -scale],
        [-scale, scale, -scale],
        [-scale, -scale, scale]
      ],
      [
        [0, 2, 1],
        [0, 1, 3],
        [0, 3, 2],
        [1, 2, 3]
      ],
      options
    );
  }
}

export class Octahedron extends Polyhedron {
  constructor(edgeLength = 2, options: SurfaceOptions = {}) {
    const radius = edgeLength / Math.sqrt(2);
    super(
      [
        [radius, 0, 0],
        [-radius, 0, 0],
        [0, radius, 0],
        [0, -radius, 0],
        [0, 0, radius],
        [0, 0, -radius]
      ],
      [
        [0, 2, 4],
        [2, 1, 4],
        [1, 3, 4],
        [3, 0, 4],
        [2, 0, 5],
        [1, 2, 5],
        [3, 1, 5],
        [0, 3, 5]
      ],
      options
    );
  }
}

export class Icosahedron extends Polyhedron {
  constructor(edgeLength = 2, options: SurfaceOptions = {}) {
    const phi = (1 + Math.sqrt(5)) / 2;
    const scale = edgeLength / 2;
    super(
      ([
        [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
        [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
        [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
      ] satisfies Point3[]).map((vertex) => mul(vertex, scale)),
      ICOSAHEDRON_FACES,
      options
    );
  }
}

export class Dodecahedron extends Polyhedron {
  constructor(edgeLength = 2, options: SurfaceOptions = {}) {
    const dual = dualPolyhedron(icosahedronUnitVertices(), ICOSAHEDRON_FACES);
    const currentEdge = norm(sub(dual.vertices[dual.faces[0]![0]!]!, dual.vertices[dual.faces[0]![1]!]!));
    super(dual.vertices.map((vertex) => mul(vertex, edgeLength / currentEdge)), dual.faces, options);
  }
}

export interface ThreeDAxesOptions {
  xRange?: readonly [number, number, number];
  x_range?: readonly [number, number, number];
  yRange?: readonly [number, number, number];
  y_range?: readonly [number, number, number];
  zRange?: readonly [number, number, number];
  z_range?: readonly [number, number, number];
  xLength?: number;
  x_length?: number;
  yLength?: number;
  y_length?: number;
  zLength?: number;
  z_length?: number;
  axisConfig?: VMobjectOptions;
  axis_config?: VMobjectOptions;
  xAxisConfig?: VMobjectOptions;
  x_axis_config?: VMobjectOptions;
  yAxisConfig?: VMobjectOptions;
  y_axis_config?: VMobjectOptions;
  zAxisConfig?: VMobjectOptions;
  z_axis_config?: VMobjectOptions;
}

export interface ParametricCurve3DOptions extends VMobjectOptions {
  samples?: number;
}

export class ThreeDAxes extends CoordinateSystem {
  readonly xAxis: Line;
  readonly yAxis: Line;
  readonly zAxis: VMobject;
  readonly xRange: readonly [number, number, number];
  readonly yRange: readonly [number, number, number];
  readonly zRange: readonly [number, number, number];
  readonly xLength: number;
  readonly yLength: number;
  readonly zLength: number;

  constructor(lengthOrOptions: number | ThreeDAxesOptions = 6, options: ThreeDAxesOptions = {}) {
    const settings = typeof lengthOrOptions === "number" ? options : lengthOrOptions;
    const length = typeof lengthOrOptions === "number" ? lengthOrOptions : 6;
    const xRange = settings.xRange ?? settings.x_range ?? [-length / 2, length / 2, 1];
    const yRange = settings.yRange ?? settings.y_range ?? [-length / 2, length / 2, 1];
    const zRange = settings.zRange ?? settings.z_range ?? [-length / 2, length / 2, 1];
    const xLength = settings.xLength ?? settings.x_length ?? length;
    const yLength = settings.yLength ?? settings.y_length ?? length;
    const zLength = settings.zLength ?? settings.z_length ?? length;
    const shared = settings.axisConfig ?? settings.axis_config ?? {};
    const xAxis = new Line([-xLength / 2, 0, 0], [xLength / 2, 0, 0], { ...shared, ...(settings.xAxisConfig ?? settings.x_axis_config) });
    const yAxis = new Line([0, -yLength / 2, 0], [0, yLength / 2, 0], { ...shared, ...(settings.yAxisConfig ?? settings.y_axis_config) });
    const zStyle = { stroke: "#ffca28", strokeWidth: 4, ...shared, ...(settings.zAxisConfig ?? settings.z_axis_config) };
    const zAxis = new VMobject(zStyle).setPoints([
      [0, 0, -zLength / 2],
      [0, 0, zLength / 2]
    ]);
    super(
      xAxis,
      yAxis,
      zAxis
    );
    this.xAxis = xAxis;
    this.yAxis = yAxis;
    this.zAxis = zAxis;
    this.xRange = xRange;
    this.yRange = yRange;
    this.zRange = zRange;
    this.xLength = xLength;
    this.yLength = yLength;
    this.zLength = zLength;
  }

  getXAxis(): Line {
    return this.xAxis;
  }

  get_x_axis(): Line {
    return this.getXAxis();
  }

  getYAxis(): Line {
    return this.yAxis;
  }

  get_y_axis(): Line {
    return this.getYAxis();
  }

  getZAxis(): VMobject {
    return this.zAxis;
  }

  get_z_axis(): VMobject {
    return this.getZAxis();
  }

  getAxes(): readonly [Line, Line, VMobject] {
    return [this.xAxis, this.yAxis, this.zAxis];
  }

  get_axes(): readonly [Line, Line, VMobject] {
    return this.getAxes();
  }

  coordsToPoint(x: number | VectorLike, y = 0, z = 0): Point3 {
    const coords = typeof x === "number" ? [x, y, z] as const : point(x);
    const local: Point3 = [
      mapAxisCoordinate(coords[0], this.xRange, this.xLength),
      mapAxisCoordinate(coords[1], this.yRange, this.yLength),
      mapAxisCoordinate(coords[2], this.zRange, this.zLength)
    ];
    return this.transformPoint(local);
  }

  coords_to_point(x: number | VectorLike, y = 0, z = 0): Point3 {
    return this.coordsToPoint(x, y, z);
  }

  c2p(x: number | VectorLike, y = 0, z = 0): Point3 {
    return this.coordsToPoint(x, y, z);
  }

  pointToCoords(value: VectorLike): Point3 {
    const world = point(value);
    const relative = sub(world, this.position);
    const unrotated = rotate2d(relative, -this.rotation);
    const local: Point3 = [
      safeDivide(unrotated[0], this.scaleFactors[0]),
      safeDivide(unrotated[1], this.scaleFactors[1]),
      safeDivide(unrotated[2], this.scaleFactors[2])
    ];
    return [
      unmapAxisCoordinate(local[0], this.xRange, this.xLength),
      unmapAxisCoordinate(local[1], this.yRange, this.yLength),
      unmapAxisCoordinate(local[2], this.zRange, this.zLength)
    ];
  }

  point_to_coords(value: VectorLike): Point3 {
    return this.pointToCoords(value);
  }

  p2c(value: VectorLike): Point3 {
    return this.pointToCoords(value);
  }

  getOrigin(): Point3 {
    return this.coordsToPoint(0, 0, 0);
  }

  get_origin(): Point3 {
    return this.getOrigin();
  }

  plotParametricCurve(
    fn: (t: number) => VectorLike,
    tRange: readonly [number, number] | readonly [number, number, number] = [0, 1],
    options: ParametricCurve3DOptions = {}
  ): VMobject {
    const { samples, ...style } = options;
    const points = sampleThreeDCurve(fn, tRange, samples).map((value) => this.coordsToPoint(value));
    return new VMobject(style).setPoints(points);
  }

  plot_parametric_curve(
    fn: (t: number) => VectorLike,
    tRange: readonly [number, number] | readonly [number, number, number] = [0, 1],
    options: ParametricCurve3DOptions = {}
  ): VMobject {
    return this.plotParametricCurve(fn, tRange, options);
  }

  getAxisLabels(xLabel = "x", yLabel = "y", zLabel = "z", options: TextOptions = {}): VGroup {
    return new VGroup(
      new Text(xLabel, options).nextTo(this.coordsToPoint(this.xRange[1], 0, 0), [1, 0, 0], 0.2),
      new Text(yLabel, options).nextTo(this.coordsToPoint(0, this.yRange[1], 0), [0, 1, 0], 0.2),
      new Text(zLabel, options).nextTo(this.coordsToPoint(0, 0, this.zRange[1]), [0, 0, 1], 0.2)
    );
  }

  get_axis_labels(xLabel = "x", yLabel = "y", zLabel = "z", options: TextOptions = {}): VGroup {
    return this.getAxisLabels(xLabel, yLabel, zLabel, options);
  }
}

export interface SurfaceMeshOptions {
  resolution?: readonly [number, number];
  stroke?: Color;
  strokeWidth?: number;
  stroke_width?: number;
  opacity?: number;
}

export class SurfaceMesh extends VGroup {
  readonly surface: Surface;
  readonly uLines: VMobject[] = [];
  readonly vLines: VMobject[] = [];

  constructor(surface: Surface, options: SurfaceMeshOptions = {}) {
    super();
    this.surface = surface;
    const [sourceU, sourceV] = surface.resolution;
    const [uLines, vLines] = options.resolution ?? [Math.min(sourceU + 1, 12), Math.min(sourceV + 1, 12)];
    const vertices = surface.getVertices();
    const style = { stroke: options.stroke ?? WHITE, strokeWidth: options.strokeWidth ?? options.stroke_width ?? 1, opacity: options.opacity };
    for (const uIndex of evenlySpacedIndices(sourceU, uLines)) {
      const line = new VMobject(style).setPoints(Array.from({ length: sourceV + 1 }, (_, vIndex) => vertices[uIndex * (sourceV + 1) + vIndex]!));
      this.uLines.push(line);
      this.add(line);
    }
    for (const vIndex of evenlySpacedIndices(sourceV, vLines)) {
      const line = new VMobject(style).setPoints(Array.from({ length: sourceU + 1 }, (_, uIndex) => vertices[uIndex * (sourceV + 1) + vIndex]!));
      this.vLines.push(line);
      this.add(line);
    }
  }

  getULines(): VMobject[] {
    return [...this.uLines];
  }

  get_u_lines(): VMobject[] {
    return this.getULines();
  }

  getVLines(): VMobject[] {
    return [...this.vLines];
  }

  get_v_lines(): VMobject[] {
    return this.getVLines();
  }
}

const ICOSAHEDRON_FACES: readonly (readonly number[])[] = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
  [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
  [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
];

function orthonormalBasis(direction: VectorLike): readonly [Point3, Point3] {
  const axis = normalize(direction, [1, 0, 0]);
  const helper: Point3 = Math.abs(axis[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0];
  const first = normalize(cross(axis, helper), [0, 1, 0]);
  return [first, normalize(cross(axis, first), [0, 0, 1])];
}

function normalizeSurfaceResolution(resolution?: number | readonly [number, number]): readonly [number, number] {
  if (typeof resolution === "number") {
    const count = Math.max(1, Math.floor(resolution));
    return [count, count];
  }
  return [
    Math.max(1, Math.floor(resolution?.[0] ?? 24)),
    Math.max(1, Math.floor(resolution?.[1] ?? 24))
  ];
}

function directionValue(direction?: VectorLike): Point3 {
  const value = point(direction ?? [0, 0, 1]);
  return norm(value) <= 1e-12 ? [0, 0, 1] : value;
}

function orientFromZ(local: VectorLike, direction: VectorLike): Point3 {
  const axis = normalize(direction, [0, 0, 1]);
  if (dot(axis, [0, 0, 1]) > 1 - 1e-12) return point(local);
  if (dot(axis, [0, 0, 1]) < -1 + 1e-12) return [local[0], -local[1], -(local[2] ?? 0)];
  const [basisX, basisY] = orthonormalBasis(axis);
  return add(add(mul(basisX, local[0]), mul(basisY, local[1])), mul(axis, local[2] ?? 0));
}

function rotateBetweenDirections(value: VectorLike, from: VectorLike, to: VectorLike): Point3 {
  const source = normalize(from, [0, 0, 1]);
  const target = normalize(to, [0, 0, 1]);
  const cosine = Math.max(-1, Math.min(1, dot(source, target)));
  if (cosine > 1 - 1e-12) return point(value);
  if (cosine < -1 + 1e-12) {
    const [axis] = orthonormalBasis(source);
    return rotateAroundAxis(value, axis, Math.PI);
  }
  const axis = normalize(cross(source, target), [1, 0, 0]);
  return rotateAroundAxis(value, axis, Math.acos(cosine));
}

function rotateAroundAxis(value: VectorLike, axis: VectorLike, angle: number): Point3 {
  const vector = point(value);
  const unit = normalize(axis, [0, 0, 1]);
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  return add(
    add(mul(vector, cosine), mul(cross(unit, vector), sine)),
    mul(unit, dot(unit, vector) * (1 - cosine))
  );
}

function mapAxisCoordinate(value: number, range: readonly [number, number, number], length: number): number {
  const span = range[1] - range[0];
  if (Math.abs(span) <= 1e-12) return 0;
  return ((value - (range[0] + range[1]) / 2) / span) * length;
}

function normalizeSurfaceColorScale(colorscale: SurfaceColorScale, range: readonly [number, number, number]): Array<readonly [Color, number]> {
  if (colorscale.length === 0) return [[WHITE, 0], [WHITE, 1]];
  if (Array.isArray(colorscale[0])) {
    return [...colorscale as readonly (readonly [Color, number])[]].sort((a, b) => a[1] - b[1]);
  }
  const colors = colorscale as readonly Color[];
  if (colors.length === 1) return [[colors[0]!, range[0]], [colors[0]!, range[1]]];
  return colors.map((color, index) => [color, range[0] + (index / (colors.length - 1)) * (range[1] - range[0])] as const);
}

function axisRange(axes: CoordinateSystem3D, axis: number): readonly [number, number, number] {
  return [axes.xRange, axes.yRange, axes.zRange][axis] ?? [0, 1, 1];
}

function colorAtScaleValue(entries: Array<readonly [Color, number]>, value: number): Color {
  if (value <= entries[0]![1]) return colorToHex(entries[0]![0]);
  if (value >= entries.at(-1)![1]) return colorToHex(entries.at(-1)![0]);
  for (let index = 0; index < entries.length - 1; index += 1) {
    const from = entries[index]!;
    const to = entries[index + 1]!;
    if (value <= to[1]) {
      const span = to[1] - from[1];
      return interpolateColor(from[0], to[0], Math.abs(span) <= 1e-12 ? 0 : (value - from[1]) / span);
    }
  }
  return colorToHex(entries.at(-1)![0]);
}

function unmapAxisCoordinate(value: number, range: readonly [number, number, number], length: number): number {
  if (Math.abs(length) <= 1e-12) return (range[0] + range[1]) / 2;
  return (range[0] + range[1]) / 2 + (value / length) * (range[1] - range[0]);
}

function safeDivide(value: number, divisor: number): number {
  return Math.abs(divisor) <= 1e-12 ? 0 : value / divisor;
}

function sampleThreeDCurve(
  fn: (t: number) => VectorLike,
  range: readonly [number, number] | readonly [number, number, number],
  samples = 160
): Point3[] {
  const start = range[0];
  const end = range[1];
  const requestedStep = range[2];
  const sampleCount = requestedStep === undefined || Math.abs(requestedStep) <= 1e-12
    ? Math.max(1, Math.floor(samples))
    : Math.max(1, Math.ceil(Math.abs((end - start) / requestedStep)));
  return Array.from({ length: sampleCount + 1 }, (_, index) => point(fn(start + (index / sampleCount) * (end - start))));
}

function evenlySpacedIndices(maxIndex: number, count: number): number[] {
  const targetCount = Math.max(1, Math.min(maxIndex + 1, Math.floor(count)));
  if (targetCount === 1) return [Math.round(maxIndex / 2)];
  return Array.from({ length: targetCount }, (_, index) => Math.round((index / (targetCount - 1)) * maxIndex));
}

function surfaceOptionsFromLine(options: Line3DOptions): SurfaceOptions {
  const { thickness: _thickness, radius: _radius, resolution: _resolution, ...surfaceOptions } = options;
  return surfaceOptions;
}

function tubeGeometry(start: Point3, end: Point3, radius: number, resolution: number): { vertices: Point3[]; indices: number[] } {
  const sides = Math.max(3, Math.floor(resolution));
  const [first, second] = orthonormalBasis(sub(end, start));
  const vertices: Point3[] = [];
  for (const center of [start, end]) {
    for (let index = 0; index < sides; index += 1) {
      const angle = (index / sides) * Math.PI * 2;
      vertices.push(add(center, add(mul(first, radius * Math.cos(angle)), mul(second, radius * Math.sin(angle)))));
    }
  }
  const startCenter = vertices.push(start) - 1;
  const endCenter = vertices.push(end) - 1;
  const indices: number[] = [];
  for (let index = 0; index < sides; index += 1) {
    const next = (index + 1) % sides;
    indices.push(index, sides + index, next, next, sides + index, sides + next);
    indices.push(startCenter, next, index);
    indices.push(endCenter, sides + index, sides + next);
  }
  return { vertices, indices };
}

function coneGeometry(base: Point3, tip: Point3, radius: number, resolution: number): { vertices: Point3[]; faces: number[][] } {
  const sides = Math.max(3, Math.floor(resolution));
  const [first, second] = orthonormalBasis(sub(tip, base));
  const vertices = Array.from({ length: sides }, (_, index) => {
    const angle = (index / sides) * Math.PI * 2;
    return add(base, add(mul(first, radius * Math.cos(angle)), mul(second, radius * Math.sin(angle))));
  });
  vertices.push(tip);
  const tipIndex = vertices.length - 1;
  const faces = [Array.from({ length: sides }, (_, index) => sides - 1 - index)];
  for (let index = 0; index < sides; index += 1) faces.push([index, (index + 1) % sides, tipIndex]);
  return { vertices, faces };
}

function icosahedronUnitVertices(): Point3[] {
  const phi = (1 + Math.sqrt(5)) / 2;
  return [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
  ];
}

function dualPolyhedron(vertices: readonly Point3[], faces: readonly (readonly number[])[]): { vertices: Point3[]; faces: number[][] } {
  const dualVertices = faces.map((face) => normalize(face.reduce<Point3>((sum, index) => add(sum, vertices[index]!), [0, 0, 0])));
  const dualFaces = vertices.map((vertex, vertexIndex) => {
    const adjacent = faces.map((face, faceIndex) => ({ face, faceIndex })).filter(({ face }) => face.includes(vertexIndex));
    const normal = normalize(vertex);
    const [basisX, basisY] = orthonormalBasis(normal);
    return adjacent
      .map(({ faceIndex }) => {
        const center = dualVertices[faceIndex]!;
        return { faceIndex, angle: Math.atan2(center[0] * basisY[0] + center[1] * basisY[1] + center[2] * basisY[2], center[0] * basisX[0] + center[1] * basisX[1] + center[2] * basisX[2]) };
      })
      .sort((a, b) => a.angle - b.angle)
      .map(({ faceIndex }) => faceIndex);
  });
  return { vertices: dualVertices, faces: dualFaces };
}

function uniquePoints(values: readonly VectorLike[], tolerance: number): Point3[] {
  const points: Point3[] = [];
  for (const value of values) {
    const candidate = point(value);
    if (!points.some((existing) => norm(sub(existing, candidate)) <= tolerance)) points.push(candidate);
  }
  return points;
}

function convexHullFaces(points: readonly Point3[], tolerance: number): number[][] {
  if (points.length < 3) return [];
  if (points.length === 3) return [[0, 1, 2]];
  const centroid = mul(points.reduce<Point3>((sum, value) => add(sum, value), [0, 0, 0]), 1 / points.length);
  const facets = new Map<string, { normal: Point3; indices: number[] }>();
  for (let a = 0; a < points.length - 2; a += 1) {
    for (let b = a + 1; b < points.length - 1; b += 1) {
      for (let c = b + 1; c < points.length; c += 1) {
        let normal = cross(sub(points[b]!, points[a]!), sub(points[c]!, points[a]!));
        if (norm(normal) <= tolerance) continue;
        normal = normalize(normal);
        let hasPositive = false;
        let hasNegative = false;
        for (const value of points) {
          const distance = dot(normal, sub(value, points[a]!));
          if (distance > tolerance) hasPositive = true;
          if (distance < -tolerance) hasNegative = true;
        }
        if (hasPositive && hasNegative) continue;
        if (dot(normal, sub(centroid, points[a]!)) > 0) normal = mul(normal, -1);
        const offset = dot(normal, points[a]!);
        const key = planeKey(normal, offset, tolerance);
        if (!facets.has(key)) {
          facets.set(key, {
            normal,
            indices: points.map((_value, index) => index).filter((index) => Math.abs(dot(normal, points[index]!) - offset) <= tolerance * 2)
          });
        }
      }
    }
  }
  const faces: number[][] = [];
  for (const facet of facets.values()) {
    const boundary = planarConvexHull(points, facet.indices, facet.normal, tolerance);
    if (boundary.length >= 3) faces.push(boundary);
  }
  return faces;
}

function planeKey(normal: Point3, offset: number, tolerance: number): string {
  const scale = 1 / Math.max(tolerance, 1e-9);
  return [...normal, offset].map((value) => Math.round(value * scale)).join(":");
}

function planarConvexHull(points: readonly Point3[], indices: readonly number[], normal: Point3, tolerance: number): number[] {
  const [basisX, basisY] = orthonormalBasis(normal);
  const projected = indices.map((index) => ({
    index,
    x: dot(points[index]!, basisX),
    y: dot(points[index]!, basisY)
  })).sort((a, b) => a.x - b.x || a.y - b.y);
  const cross2 = (a: typeof projected[number], b: typeof projected[number], c: typeof projected[number]) =>
    (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const half = (values: typeof projected) => {
    const result: typeof projected = [];
    for (const value of values) {
      while (result.length >= 2 && cross2(result.at(-2)!, result.at(-1)!, value) <= tolerance) result.pop();
      result.push(value);
    }
    return result;
  };
  const lower = half(projected);
  const upper = half([...projected].reverse());
  return [...lower.slice(0, -1), ...upper.slice(0, -1)].map(({ index }) => index);
}
