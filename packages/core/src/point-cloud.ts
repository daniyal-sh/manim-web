import { BLACK, colorGradient, interpolateColor, WHITE, YELLOW, type Color } from "./color.js";
import { Mobject } from "./mobject.js";
import type { RenderCommand } from "./render-command.js";
import { distance, lerp, ORIGIN, point, type Point3, type VectorLike } from "./vector.js";

export interface PointCloudOptions {
  strokeWidth?: number;
  stroke_width?: number;
  color?: Color;
  opacity?: number;
}

export interface PointCloudDotOptions extends PointCloudOptions {
  center?: VectorLike;
  radius?: number;
  density?: number;
}

export class PMobject extends Mobject {
  points: Point3[] = [];
  pointColors: Color[] = [];
  pointAlphas: number[] = [];
  strokeWidth: number;

  constructor(options: PointCloudOptions = {}) {
    super();
    this.strokeWidth = options.strokeWidth ?? options.stroke_width ?? 4;
    this.color = options.color ?? YELLOW;
    this.opacity = options.opacity ?? 1;
  }

  resetPoints(): this {
    this.points = [];
    this.pointColors = [];
    this.pointAlphas = [];
    return this;
  }

  reset_points(): this {
    return this.resetPoints();
  }

  addPoints(points: readonly VectorLike[], colors?: readonly Color[], color: Color = this.color, alpha = 1): this {
    if (colors && colors.length !== points.length) throw new Error("points and colors must have same length");
    this.points.push(...points.map(point));
    this.pointColors.push(...points.map((_, index) => colors?.[index] ?? color));
    this.pointAlphas.push(...points.map(() => alpha));
    return this;
  }

  add_points(points: readonly VectorLike[], colors?: readonly Color[], color: Color = this.color, alpha = 1): this {
    return this.addPoints(points, colors, color, alpha);
  }

  override setColor(color: Color): this {
    super.setColor(color);
    this.pointColors = this.points.map(() => color);
    return this;
  }

  setStrokeWidth(width: number, family = true): this {
    this.strokeWidth = width;
    if (family) {
      for (const submobject of this.submobjects) {
        if (submobject instanceof PMobject) submobject.setStrokeWidth(width, true);
      }
    }
    return this;
  }

  set_stroke_width(width: number, family = true): this {
    return this.setStrokeWidth(width, family);
  }

  getStrokeWidth(): number {
    return this.strokeWidth;
  }

  get_stroke_width(): number {
    return this.getStrokeWidth();
  }

  override setColorByGradient(...colors: Color[]): this {
    this.pointColors = colorGradient(colors, this.points.length);
    if (this.pointColors[0]) this.color = this.pointColors[0];
    return this;
  }

  override setColorsByRadialGradient(center: VectorLike = this.getCenter(), radius = 1, innerColor: Color = WHITE, outerColor: Color = BLACK): this {
    const origin = point(center);
    this.pointColors = this.getTransformedPoints().map((value) => interpolateColor(innerColor, outerColor, Math.min(1, distance(value, origin) / Math.max(radius, 1e-12))));
    if (this.pointColors[0]) this.color = this.pointColors[0];
    return this;
  }

  matchColors(mobject: PMobject): this {
    this.alignPointsWithLarger(mobject);
    this.pointColors = stretchArray(mobject.pointColors, this.points.length);
    this.pointAlphas = stretchArray(mobject.pointAlphas, this.points.length);
    return this;
  }

  match_colors(mobject: PMobject): this {
    return this.matchColors(mobject);
  }

  filterOut(condition: (point: Point3) => boolean): this {
    const keep = this.points.map((value) => !condition(value));
    return this.selectPoints(keep);
  }

  filter_out(condition: (point: Point3) => boolean): this {
    return this.filterOut(condition);
  }

  thinOut(factor = 5): this {
    const safeFactor = Math.max(1, Math.floor(factor));
    return this.selectPoints(this.points.map((_, index) => index % safeFactor === 0));
  }

  thin_out(factor = 5): this {
    return this.thinOut(factor);
  }

  sortPoints(function_: (point: Point3) => number = (value) => value[0]): this {
    const indices = this.points.map((_, index) => index).sort((a, b) => function_(this.points[a]!) - function_(this.points[b]!));
    this.points = indices.map((index) => this.points[index]!);
    this.pointColors = indices.map((index) => this.pointColors[index] ?? this.color);
    this.pointAlphas = indices.map((index) => this.pointAlphas[index] ?? 1);
    return this;
  }

  sort_points(function_: (point: Point3) => number = (value) => value[0]): this {
    return this.sortPoints(function_);
  }

  override fadeTo(color: Color, alpha: number): this {
    this.pointColors = this.pointColors.map((current) => interpolateColor(current, color, alpha));
    this.color = interpolateColor(this.color, color, alpha);
    for (const submobject of this.submobjects) submobject.fadeTo(color, alpha);
    return this;
  }

  getAllRgbas(): Array<readonly [Color, number]> {
    return this.getFamily()
      .filter((mobject): mobject is PMobject => mobject instanceof PMobject)
      .flatMap((mobject) => mobject.pointColors.map((color, index) => [color, mobject.pointAlphas[index] ?? 1] as const));
  }

  get_all_rgbas(): Array<readonly [Color, number]> {
    return this.getAllRgbas();
  }

  ingestSubmobjects(): this {
    for (const submobject of this.submobjects) {
      if (!(submobject instanceof PMobject)) continue;
      this.addPoints(submobject.getTransformedPoints(), submobject.pointColors, submobject.color);
      this.pointAlphas.splice(this.pointAlphas.length - submobject.points.length, submobject.points.length, ...submobject.pointAlphas);
    }
    this.clear();
    return this;
  }

  ingest_submobjects(): this {
    return this.ingestSubmobjects();
  }

  pointFromProportion(alpha: number): Point3 {
    if (this.points.length === 0) return this.getCenter();
    return this.transformPoint(this.points[Math.floor(Math.max(0, Math.min(1, alpha)) * (this.points.length - 1))]!);
  }

  point_from_proportion(alpha: number): Point3 {
    return this.pointFromProportion(alpha);
  }

  static getMobjectTypeClass(): typeof PMobject {
    return PMobject;
  }

  static get_mobject_type_class(): typeof PMobject {
    return PMobject.getMobjectTypeClass();
  }

  alignPointsWithLarger(largerMobject: PMobject): this {
    this.points = stretchArray(this.points, largerMobject.points.length);
    this.pointColors = stretchArray(this.pointColors, largerMobject.points.length);
    this.pointAlphas = stretchArray(this.pointAlphas, largerMobject.points.length);
    return this;
  }

  align_points_with_larger(largerMobject: PMobject): this {
    return this.alignPointsWithLarger(largerMobject);
  }

  getPointMobject(center: VectorLike = this.getCenter()): Point {
    return new Point(center, { color: this.getColor(), strokeWidth: this.strokeWidth });
  }

  get_point_mobject(center: VectorLike = this.getCenter()): Point {
    return this.getPointMobject(center);
  }

  pointwiseBecomePartial(mobject: PMobject, a: number, b: number): this {
    const lower = Math.floor(Math.max(0, Math.min(1, a)) * mobject.points.length);
    const upper = Math.floor(Math.max(0, Math.min(1, b)) * mobject.points.length);
    this.points = mobject.points.slice(lower, upper).map(point);
    this.pointColors = mobject.pointColors.slice(lower, upper);
    this.pointAlphas = mobject.pointAlphas.slice(lower, upper);
    return this;
  }

  pointwise_become_partial(mobject: PMobject, a: number, b: number): this {
    return this.pointwiseBecomePartial(mobject, a, b);
  }

  override applyFunction(function_: (point: Point3) => VectorLike): this {
    this.points = this.points.map((value) => point(function_(this.transformPoint(value))));
    for (const submobject of this.submobjects) submobject.applyFunction(function_);
    this.position = [0, 0, 0];
    this.rotation = 0;
    this.scaleFactors = [1, 1, 1];
    return this;
  }

  override interpolate(start: Mobject, end: Mobject, alpha: number): this {
    super.interpolate(start, end, alpha);
    if (!(start instanceof PMobject) || !(end instanceof PMobject)) return this;
    const count = Math.max(start.points.length, end.points.length);
    const startPoints = stretchArray(start.points, count);
    const endPoints = stretchArray(end.points, count);
    const startColors = stretchArray(start.pointColors, count);
    const endColors = stretchArray(end.pointColors, count);
    const startAlphas = stretchArray(start.pointAlphas, count);
    const endAlphas = stretchArray(end.pointAlphas, count);
    this.points = startPoints.map((value, index) => lerp(value, endPoints[index]!, alpha));
    this.pointColors = startColors.map((value, index) => interpolateColor(value, endColors[index]!, alpha));
    this.pointAlphas = startAlphas.map((value, index) => value + ((endAlphas[index] ?? value) - value) * alpha);
    this.strokeWidth = start.strokeWidth + (end.strokeWidth - start.strokeWidth) * alpha;
    return this;
  }

  override become(other: Mobject): this {
    super.become(other);
    if (other instanceof PMobject) {
      this.points = other.points.map(point);
      this.pointColors = [...other.pointColors];
      this.pointAlphas = [...other.pointAlphas];
      this.strokeWidth = other.strokeWidth;
    }
    return this;
  }

  override toRenderCommands(): RenderCommand[] {
    const own: RenderCommand[] = this.points.length === 0 ? [] : [{
      type: "points",
      id: this.id,
      points: this.getTransformedPoints(),
      colors: this.pointColors.length === this.points.length ? [...this.pointColors] : this.points.map(() => this.color),
      alphas: this.pointAlphas.length === this.points.length ? [...this.pointAlphas] : this.points.map(() => 1),
      pointSize: this.strokeWidth,
      opacity: this.opacity,
      zIndex: this.zIndex
    }];
    return [...own, ...super.toRenderCommands()];
  }

  private selectPoints(keep: readonly boolean[]): this {
    this.points = this.points.filter((_, index) => keep[index]);
    this.pointColors = this.pointColors.filter((_, index) => keep[index]);
    this.pointAlphas = this.pointAlphas.filter((_, index) => keep[index]);
    return this;
  }
}

export class Mobject1D extends PMobject {
  readonly density: number;
  readonly epsilon: number;

  constructor(density = 10, options: PointCloudOptions = {}) {
    super(options);
    this.density = density;
    this.epsilon = 1 / Math.max(density, 1e-12);
  }

  addLine(start: VectorLike, end: VectorLike, color?: Color): this {
    const length = distance(start, end);
    const count = length <= 1e-12 ? 1 : Math.max(1, Math.ceil(length / this.epsilon));
    return this.addPoints(Array.from({ length: count }, (_, index) => lerp(start, end, index / count)), undefined, color ?? this.color);
  }

  add_line(start: VectorLike, end: VectorLike, color?: Color): this {
    return this.addLine(start, end, color);
  }
}

export class Mobject2D extends PMobject {
  readonly density: number;
  readonly epsilon: number;

  constructor(density = 10, options: PointCloudOptions = {}) {
    super(options);
    this.density = density;
    this.epsilon = 1 / Math.max(density, 1e-12);
  }
}

export class PGroup extends PMobject {
  constructor(...pmobjects: PMobject[]) {
    super();
    this.add(...pmobjects);
  }

  override add(...mobjects: Mobject[]): this {
    if (mobjects.some((mobject) => !(mobject instanceof PMobject))) throw new Error("All submobjects must be of type PMobject");
    return super.add(...mobjects);
  }
}

export class PointCloudDot extends Mobject1D {
  readonly radius: number;

  constructor(options?: PointCloudDotOptions);
  constructor(center?: VectorLike, radius?: number, options?: PointCloudDotOptions);
  constructor(centerOrOptions: VectorLike | PointCloudDotOptions = ORIGIN, radius = 2, options: PointCloudDotOptions = {}) {
    const settings = isVectorLike(centerOrOptions) ? options : centerOrOptions;
    const center = isVectorLike(centerOrOptions) ? centerOrOptions : settings.center ?? ORIGIN;
    const resolvedRadius = isVectorLike(centerOrOptions) ? radius : settings.radius ?? 2;
    const density = settings.density ?? 10;
    super(density, { ...settings, strokeWidth: settings.strokeWidth ?? settings.stroke_width ?? 2, color: settings.color ?? YELLOW });
    this.radius = resolvedRadius;
    this.generatePoints();
    this.shift(center);
  }

  generatePoints(): this {
    this.resetPoints();
    for (let radius = this.epsilon; radius < this.radius; radius += this.epsilon) {
      const count = Math.max(1, Math.floor((Math.PI * 2 * (radius + this.epsilon)) / this.epsilon));
      this.addPoints(Array.from({ length: count }, (_, index) => {
        const theta = count === 1 ? 0 : (index / (count - 1)) * Math.PI * 2;
        return [radius * Math.cos(theta), radius * Math.sin(theta), 0] as Point3;
      }));
    }
    return this;
  }

  generate_points(): this {
    return this.generatePoints();
  }
}

export class Point extends PMobject {
  readonly location: Point3;

  constructor(location: VectorLike = ORIGIN, options: PointCloudOptions = {}) {
    super({ color: options.color ?? BLACK, ...options });
    this.location = point(location);
    this.addPoints([this.location]);
  }

  getLocation(): Point3 {
    return this.pointFromProportion(0);
  }

  get_location(): Point3 {
    return this.getLocation();
  }
}

function stretchArray<T>(values: readonly T[], length: number): T[] {
  if (length <= 0 || values.length === 0) return [];
  if (values.length === length) return [...values];
  return Array.from({ length }, (_, index) => values[Math.floor((index * values.length) / length)]!);
}

function isVectorLike(value: VectorLike | PointCloudDotOptions): value is VectorLike {
  return Array.isArray(value);
}
