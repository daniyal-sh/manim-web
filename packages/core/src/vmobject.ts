import { BLUE, colorGradient, interpolateColor, invertColor, WHITE, type Color } from "./color.js";
import { Mobject, type MobjectState } from "./mobject.js";
import type { RenderCommand, StrokeLineCap, StrokeLineJoin } from "./render-command.js";
import { add, distance, lerp, midpoint, point, rotate2d, type Point3, type VectorLike } from "./vector.js";
import type { BoundingBox } from "./mobject.js";

export interface VMobjectOptions {
  fill?: Color | null | undefined;
  stroke?: Color | null | undefined;
  strokeWidth?: number | undefined;
  stroke_width?: number | undefined;
  fillOpacity?: number | undefined;
  fill_opacity?: number | undefined;
  strokeOpacity?: number | undefined;
  stroke_opacity?: number | undefined;
  strokeLineCap?: StrokeLineCap | undefined;
  stroke_linecap?: StrokeLineCap | undefined;
  strokeLineJoin?: StrokeLineJoin | undefined;
  stroke_linejoin?: StrokeLineJoin | undefined;
  strokeDashArray?: readonly number[] | undefined;
  stroke_dasharray?: readonly number[] | undefined;
  opacity?: number | undefined;
}

export interface VMobjectStyleOptions extends VMobjectOptions {
  color?: Color;
  zIndex?: number;
}

export class VMobject extends Mobject {
  points: Point3[] = [];
  closed = false;
  fill: Color | null = null;
  fillOpacity = 1;
  stroke: Color | null = WHITE;
  strokeOpacity = 1;
  strokeWidth = 4;
  strokeLineCap: StrokeLineCap | undefined;
  strokeLineJoin: StrokeLineJoin | undefined;
  strokeDashArray: number[] | undefined;

  constructor(options: VMobjectOptions = {}) {
    super();
    this.fill = options.fill ?? null;
    this.stroke = options.stroke === undefined ? WHITE : options.stroke;
    this.strokeWidth = options.strokeWidth ?? options.stroke_width ?? 4;
    this.strokeLineCap = options.strokeLineCap ?? options.stroke_linecap;
    this.strokeLineJoin = options.strokeLineJoin ?? options.stroke_linejoin;
    const dashArray = options.strokeDashArray ?? options.stroke_dasharray;
    this.strokeDashArray = dashArray ? [...dashArray] : undefined;
    this.opacity = options.opacity ?? Math.max(options.fillOpacity ?? options.fill_opacity ?? 1, options.strokeOpacity ?? options.stroke_opacity ?? 1);
    this.fillOpacity = options.fillOpacity ?? options.fill_opacity ?? options.opacity ?? 1;
    this.strokeOpacity = options.strokeOpacity ?? options.stroke_opacity ?? options.opacity ?? 1;
  }

  setPoints(points: readonly VectorLike[]): this {
    this.points = points.map(point);
    return this;
  }

  getPoints(): Point3[] {
    return this.points.map((p) => point(p));
  }

  getTransformedPoints(): Point3[] {
    return this.points.map((p) => this.transformPoint(p));
  }

  getAnchors(): Point3[] {
    return this.getPoints();
  }

  getStartAnchors(): Point3[] {
    return this.segments().map(([start]) => point(start));
  }

  getEndAnchors(): Point3[] {
    return this.segments().map(([, end]) => point(end));
  }

  getSegments(): Array<[Point3, Point3]> {
    return this.segments().map(([start, end]) => [point(start), point(end)]);
  }

  getPointsDefiningBoundary(): Point3[] {
    return this.points.length > 0 ? this.getTransformedPoints() : super.getPointsDefiningBoundary();
  }

  getPointMobject(center?: VectorLike): VMobject {
    const dot = new VMobject({ fill: this.fill, stroke: this.stroke, strokeWidth: this.strokeWidth, strokeLineCap: this.strokeLineCap, strokeLineJoin: this.strokeLineJoin, strokeDashArray: this.strokeDashArray, opacity: this.opacity });
    dot.fillOpacity = this.fillOpacity;
    dot.strokeOpacity = this.strokeOpacity;
    dot.setPoints([center ?? this.getCenter()]);
    return dot;
  }

  clearPoints(): this {
    this.points = [];
    this.closed = false;
    return this;
  }

  setPointsAsCorners(points: readonly VectorLike[]): this {
    return this.setPoints(points);
  }

  addPointsAsCorners(points: readonly VectorLike[]): this {
    return this.appendPoints(points);
  }

  appendPoints(points: readonly VectorLike[]): this {
    this.points.push(...points.map(point));
    return this;
  }

  appendVectorizedMobject(mobject: VMobject): this {
    this.appendPoints(mobject.points);
    return this;
  }

  startNewPath(start: VectorLike): this {
    this.points = [point(start)];
    this.closed = false;
    return this;
  }

  addLineTo(next: VectorLike): this {
    this.points.push(point(next));
    return this;
  }

  getStart(): Point3 {
    return this.points[0] ? this.transformPoint(this.points[0]) : this.getCenter();
  }

  getEnd(): Point3 {
    return this.points.at(-1) ? this.transformPoint(this.points.at(-1)!) : this.getCenter();
  }

  getFirstPoint(): Point3 {
    return this.getStart();
  }

  getLastPoint(): Point3 {
    return this.getEnd();
  }

  getNthCurvePoints(index: number): Point3[] {
    const start = Math.max(0, index * 4);
    return this.points.slice(start, start + 4).map((p) => point(p));
  }

  getCurvePoints(index: number): Point3[] {
    return this.getNthCurvePoints(index);
  }

  getNumCurves(): number {
    return Math.max(0, Math.ceil(Math.max(0, this.points.length - 1) / 3));
  }

  addCubicBezierCurveTo(control1: VectorLike, control2: VectorLike, end: VectorLike, samples = 12): this {
    const start = this.points.at(-1) ?? [0, 0, 0];
    const c1 = point(control1);
    const c2 = point(control2);
    const e = point(end);
    for (let step = 1; step <= samples; step += 1) {
      const t = step / samples;
      const mt = 1 - t;
      this.points.push([
        mt ** 3 * start[0] + 3 * mt ** 2 * t * c1[0] + 3 * mt * t ** 2 * c2[0] + t ** 3 * e[0],
        mt ** 3 * start[1] + 3 * mt ** 2 * t * c1[1] + 3 * mt * t ** 2 * c2[1] + t ** 3 * e[1],
        mt ** 3 * start[2] + 3 * mt ** 2 * t * c1[2] + 3 * mt * t ** 2 * c2[2] + t ** 3 * e[2]
      ]);
    }
    return this;
  }

  addQuadraticBezierCurveTo(control: VectorLike, end: VectorLike, samples = 12): this {
    const start = this.points.at(-1) ?? [0, 0, 0];
    const c = point(control);
    const e = point(end);
    for (let step = 1; step <= samples; step += 1) {
      const t = step / samples;
      const mt = 1 - t;
      this.points.push([
        mt ** 2 * start[0] + 2 * mt * t * c[0] + t ** 2 * e[0],
        mt ** 2 * start[1] + 2 * mt * t * c[1] + t ** 2 * e[1],
        mt ** 2 * start[2] + 2 * mt * t * c[2] + t ** 2 * e[2]
      ]);
    }
    return this;
  }

  addSmoothCubicCurveTo(control2: VectorLike, end: VectorLike, samples = 12): this {
    const start = this.points.at(-1) ?? [0, 0, 0];
    const previous = this.points.at(-2) ?? start;
    const reflected: Point3 = [2 * start[0] - previous[0], 2 * start[1] - previous[1], 2 * start[2] - previous[2]];
    return this.addCubicBezierCurveTo(reflected, control2, end, samples);
  }

  closePath(): this {
    this.closed = true;
    return this;
  }

  reversePoints(): this {
    return super.reversePoints();
  }

  makeSmooth(): this {
    if (this.points.length < 3) return this;
    const smoothed: Point3[] = [this.points[0]!];
    for (let index = 1; index < this.points.length - 1; index += 1) {
      smoothed.push(midpoint([this.points[index - 1]!, this.points[index]!, this.points[index + 1]!]));
    }
    smoothed.push(this.points.at(-1)!);
    this.points = smoothed;
    return this;
  }

  makeJagged(): this {
    return this;
  }

  getArcLength(): number {
    let length = 0;
    for (const [start, end] of this.segments()) length += distance(start, end);
    return length;
  }

  segments(): Array<[Point3, Point3]> {
    const segments: Array<[Point3, Point3]> = [];
    for (let index = 1; index < this.points.length; index += 1) {
      segments.push([this.points[index - 1]!, this.points[index]!]);
    }
    if (this.closed && this.points.length > 1) {
      segments.push([this.points.at(-1)!, this.points[0]!]);
    }
    return segments;
  }

  pointFromProportion(alpha: number): Point3 {
    return this.transformPoint(localPointFromProportion(this, alpha));
  }

  getLocalPointFromProportion(alpha: number): Point3 {
    return localPointFromProportion(this, alpha);
  }

  getPointFromProportion(alpha: number): Point3 {
    return this.pointFromProportion(alpha);
  }

  getSubcurve(a: number, b: number): VMobject {
    const start = clamp01(Math.min(a, b));
    const end = clamp01(Math.max(a, b));
    const subcurve = new VMobject({ fill: this.fill, stroke: this.stroke, strokeWidth: this.strokeWidth, strokeLineCap: this.strokeLineCap, strokeLineJoin: this.strokeLineJoin, strokeDashArray: this.strokeDashArray, opacity: this.opacity });
    subcurve.fillOpacity = this.fillOpacity;
    subcurve.strokeOpacity = this.strokeOpacity;
    if (this.points.length === 0 || start === end) return subcurve;
    const total = this.getArcLength();
    const startLength = start * total;
    const endLength = end * total;
    let traversed = 0;
    const subpoints: Point3[] = [localPointFromProportion(this, start)];
    for (const [segmentStart, segmentEnd] of this.segments()) {
      const segmentLength = distance(segmentStart, segmentEnd);
      const nextTraversed = traversed + segmentLength;
      if (nextTraversed > startLength && traversed < endLength) {
        const fromAlpha = Math.max(0, (startLength - traversed) / Math.max(segmentLength, 1e-12));
        const toAlpha = Math.min(1, (endLength - traversed) / Math.max(segmentLength, 1e-12));
        if (toAlpha > fromAlpha) subpoints.push(lerp(segmentStart, segmentEnd, toAlpha));
      }
      traversed = nextTraversed;
      if (traversed >= endLength) break;
    }
    subcurve.setPoints(dedupeConsecutive(subpoints));
    return a <= b ? subcurve : subcurve.reversePoints();
  }

  pointwiseBecomePartial(source: VMobject, a: number, b: number): this {
    const partial = source.getSubcurve(a, b);
    this.setPoints(partial.points);
    this.closed = partial.closed;
    this.fill = partial.fill;
    this.fillOpacity = partial.fillOpacity;
    this.stroke = partial.stroke;
    this.strokeOpacity = partial.strokeOpacity;
    this.strokeWidth = partial.strokeWidth;
    this.strokeLineCap = partial.strokeLineCap;
    this.strokeLineJoin = partial.strokeLineJoin;
    this.strokeDashArray = partial.strokeDashArray ? [...partial.strokeDashArray] : undefined;
    this.opacity = partial.opacity;
    return this;
  }

  alignPointsWith(other: VMobject): this {
    const count = Math.max(this.points.length, other.points.length);
    this.resamplePoints(count);
    other.resamplePoints(count);
    return this;
  }

  resamplePoints(count: number): this {
    if (count <= 0) {
      this.points = [];
      return this;
    }
    if (this.points.length === 0) {
      this.points = Array.from({ length: count }, () => [0, 0, 0]);
      return this;
    }
    if (this.points.length === count) return this;
    if (count === 1) {
      this.points = [localPointFromProportion(this, 0)];
      return this;
    }
    this.points = Array.from({ length: count }, (_, index) => localPointFromProportion(this, index / (count - 1)));
    return this;
  }

  setFill(color: Color | null, opacity = this.opacity, family = true): this {
    this.fill = color;
    this.fillOpacity = opacity;
    this.opacity = Math.max(this.fillOpacity, this.strokeOpacity);
    if (family) {
      for (const submobject of this.submobjects) {
        if (submobject instanceof VMobject) submobject.setFill(color, opacity, true);
      }
    }
    return this;
  }

  setFillColor(color: Color | null, family = true): this {
    return this.setFill(color, this.opacity, family);
  }

  setFillOpacity(opacity: number, family = true): this {
    return this.setFill(this.fill, opacity, family);
  }

  getFillColor(): Color | null {
    return this.fill;
  }

  getFillColors(): Array<Color | null> {
    return this.familyMembersWithPoints()
      .filter((mobject): mobject is VMobject => mobject instanceof VMobject)
      .map((mobject) => mobject.getFillColor());
  }

  getFillOpacity(): number {
    return this.fill === null ? 0 : this.fillOpacity;
  }

  setStroke(color: Color | null, width = this.strokeWidth, opacity = this.opacity, family = true): this {
    this.stroke = color;
    this.strokeWidth = width;
    this.strokeOpacity = opacity;
    this.opacity = Math.max(this.fillOpacity, this.strokeOpacity);
    if (family) {
      for (const submobject of this.submobjects) {
        if (submobject instanceof VMobject) submobject.setStroke(color, width, opacity, true);
      }
    }
    return this;
  }

  setStrokeColor(color: Color | null, family = true): this {
    return this.setStroke(color, this.strokeWidth, this.opacity, family);
  }

  setStrokeWidth(width: number, family = true): this {
    return this.setStroke(this.stroke, width, this.opacity, family);
  }

  setStrokeOpacity(opacity: number, family = true): this {
    return this.setStroke(this.stroke, this.strokeWidth, opacity, family);
  }

  getStrokeColor(): Color | null {
    return this.stroke;
  }

  getStrokeColors(): Array<Color | null> {
    return this.familyMembersWithPoints()
      .filter((mobject): mobject is VMobject => mobject instanceof VMobject)
      .map((mobject) => mobject.getStrokeColor());
  }

  getStrokeWidth(): number {
    return this.strokeWidth;
  }

  getStrokeOpacity(): number {
    return this.stroke === null ? 0 : this.strokeOpacity;
  }

  setStrokeLineCap(cap: StrokeLineCap | undefined, family = true): this {
    this.strokeLineCap = cap;
    if (family) for (const submobject of this.submobjects) if (submobject instanceof VMobject) submobject.setStrokeLineCap(cap, true);
    return this;
  }

  getStrokeLineCap(): StrokeLineCap | undefined {
    return this.strokeLineCap;
  }

  setStrokeLineJoin(join: StrokeLineJoin | undefined, family = true): this {
    this.strokeLineJoin = join;
    if (family) for (const submobject of this.submobjects) if (submobject instanceof VMobject) submobject.setStrokeLineJoin(join, true);
    return this;
  }

  getStrokeLineJoin(): StrokeLineJoin | undefined {
    return this.strokeLineJoin;
  }

  setStrokeDashArray(dashArray: readonly number[] | undefined, family = true): this {
    this.strokeDashArray = dashArray ? [...dashArray] : undefined;
    if (family) for (const submobject of this.submobjects) if (submobject instanceof VMobject) submobject.setStrokeDashArray(dashArray, true);
    return this;
  }

  getStrokeDashArray(): number[] | undefined {
    return this.strokeDashArray ? [...this.strokeDashArray] : undefined;
  }

  getStyle(): Required<Pick<VMobjectStyleOptions, "fillOpacity" | "strokeOpacity">> & VMobjectOptions & Pick<MobjectState, "color" | "opacity" | "zIndex"> {
    return {
      ...super.getStyle(),
      fill: this.fill,
      stroke: this.stroke,
      strokeWidth: this.strokeWidth,
      opacity: this.opacity,
      fillOpacity: this.getFillOpacity(),
      strokeOpacity: this.getStrokeOpacity(),
      strokeLineCap: this.strokeLineCap,
      strokeLineJoin: this.strokeLineJoin,
      strokeDashArray: this.getStrokeDashArray()
    };
  }

  setStyle(options: VMobjectStyleOptions = {}): this {
    if (options.color !== undefined) this.setColor(options.color);
    if (options.zIndex !== undefined) this.setZIndex(options.zIndex);
    const fillOpacity = options.fillOpacity ?? options.fill_opacity;
    const strokeWidth = options.strokeWidth ?? options.stroke_width;
    const strokeOpacity = options.strokeOpacity ?? options.stroke_opacity;
    if (options.fill !== undefined || fillOpacity !== undefined) {
      this.setFill(options.fill ?? this.fill, fillOpacity ?? options.opacity ?? this.opacity);
    }
    if (options.stroke !== undefined || strokeWidth !== undefined || strokeOpacity !== undefined) {
      this.setStroke(options.stroke ?? this.stroke, strokeWidth ?? this.strokeWidth, strokeOpacity ?? options.opacity ?? this.opacity);
    }
    if (options.strokeLineCap !== undefined || options.stroke_linecap !== undefined) this.setStrokeLineCap(options.strokeLineCap ?? options.stroke_linecap);
    if (options.strokeLineJoin !== undefined || options.stroke_linejoin !== undefined) this.setStrokeLineJoin(options.strokeLineJoin ?? options.stroke_linejoin);
    if (options.strokeDashArray !== undefined || options.stroke_dasharray !== undefined) this.setStrokeDashArray(options.strokeDashArray ?? options.stroke_dasharray);
    if (options.opacity !== undefined) this.setOpacity(options.opacity);
    return this;
  }

  setFillByGradient(...colors: Color[]): this {
    const targets = this.familyMembersWithPoints().filter((mobject): mobject is VMobject => mobject instanceof VMobject);
    if (targets.length === 0) return this.setFill(colors[0] ?? this.fill);
    const gradient = colorGradient(colors, targets.length);
    targets.forEach((mobject, index) => mobject.setFill(gradient[index]!, mobject.fillOpacity, false));
    this.fill = gradient[0] ?? this.fill;
    return this;
  }

  setStrokeByGradient(...colors: Color[]): this {
    const targets = this.familyMembersWithPoints().filter((mobject): mobject is VMobject => mobject instanceof VMobject);
    if (targets.length === 0) return this.setStroke(colors[0] ?? this.stroke);
    const gradient = colorGradient(colors, targets.length);
    targets.forEach((mobject, index) => mobject.setStroke(gradient[index]!, mobject.strokeWidth, mobject.strokeOpacity, false));
    this.stroke = gradient[0] ?? this.stroke;
    return this;
  }

  matchFill(other: Mobject): this {
    if (other instanceof VMobject) this.setFill(other.fill, other.fillOpacity);
    return this;
  }

  matchStroke(other: Mobject): this {
    if (other instanceof VMobject) {
      this.setStroke(other.stroke, other.strokeWidth, other.strokeOpacity);
      this.setStrokeLineCap(other.strokeLineCap);
      this.setStrokeLineJoin(other.strokeLineJoin);
      this.setStrokeDashArray(other.getStrokeDashArray());
    }
    return this;
  }

  override fadeTo(color: Color, alpha: number): this {
    this.color = interpolateColor(this.color, color, alpha);
    if (this.fill) this.fill = interpolateColor(this.fill, color, alpha);
    if (this.stroke) this.stroke = interpolateColor(this.stroke, color, alpha);
    for (const submobject of this.submobjects) if (submobject instanceof VMobject) submobject.fadeTo(color, alpha);
    return this;
  }

  override invert(recursive = true): this {
    this.color = invertColor(this.color);
    if (this.fill) this.fill = invertColor(this.fill);
    if (this.stroke) this.stroke = invertColor(this.stroke);
    if (recursive) for (const submobject of this.submobjects) submobject.invert(true);
    return this;
  }

  override become(other: Mobject): this {
    super.become(other);
    if (other instanceof VMobject) {
      this.points = other.points.map((p) => point(p));
      this.closed = other.closed;
      this.fill = other.fill;
      this.fillOpacity = other.fillOpacity;
      this.stroke = other.stroke;
      this.strokeOpacity = other.strokeOpacity;
      this.strokeWidth = other.strokeWidth;
      this.strokeLineCap = other.strokeLineCap;
      this.strokeLineJoin = other.strokeLineJoin;
      this.strokeDashArray = other.strokeDashArray ? [...other.strokeDashArray] : undefined;
    }
    return this;
  }

  override setOpacity(opacity: number): this {
    this.opacity = opacity;
    this.fillOpacity = opacity;
    this.strokeOpacity = opacity;
    for (const submobject of this.submobjects) submobject.setOpacity(opacity);
    return this;
  }

  override setColor(color: Color): this {
    this.color = color;
    if (this.fill) this.fill = color;
    if (this.stroke) this.stroke = color;
    for (const submobject of this.submobjects) submobject.setColor(color);
    return this;
  }

  set_points(points: readonly VectorLike[]): this {
    return this.setPoints(points);
  }

  get_anchors(): Point3[] {
    return this.getAnchors();
  }

  get_start_anchors(): Point3[] {
    return this.getStartAnchors();
  }

  get_end_anchors(): Point3[] {
    return this.getEndAnchors();
  }

  get_segments(): Array<[Point3, Point3]> {
    return this.getSegments();
  }

  get_points_defining_boundary(): Point3[] {
    return this.getPointsDefiningBoundary();
  }

  get_point_mobject(center?: VectorLike): VMobject {
    return this.getPointMobject(center);
  }

  clear_points(): this {
    return this.clearPoints();
  }

  set_points_as_corners(points: readonly VectorLike[]): this {
    return this.setPointsAsCorners(points);
  }

  add_points_as_corners(points: readonly VectorLike[]): this {
    return this.addPointsAsCorners(points);
  }

  append_points(points: readonly VectorLike[]): this {
    return this.appendPoints(points);
  }

  append_vectorized_mobject(mobject: VMobject): this {
    return this.appendVectorizedMobject(mobject);
  }

  start_new_path(start: VectorLike): this {
    return this.startNewPath(start);
  }

  add_line_to(next: VectorLike): this {
    return this.addLineTo(next);
  }

  get_start(): Point3 {
    return this.getStart();
  }

  get_end(): Point3 {
    return this.getEnd();
  }

  get_first_point(): Point3 {
    return this.getFirstPoint();
  }

  get_last_point(): Point3 {
    return this.getLastPoint();
  }

  get_nth_curve_points(index: number): Point3[] {
    return this.getNthCurvePoints(index);
  }

  get_curve_points(index: number): Point3[] {
    return this.getCurvePoints(index);
  }

  get_num_curves(): number {
    return this.getNumCurves();
  }

  add_cubic_bezier_curve_to(control1: VectorLike, control2: VectorLike, end: VectorLike, samples = 12): this {
    return this.addCubicBezierCurveTo(control1, control2, end, samples);
  }

  add_quadratic_bezier_curve_to(control: VectorLike, end: VectorLike, samples = 12): this {
    return this.addQuadraticBezierCurveTo(control, end, samples);
  }

  add_smooth_cubic_curve_to(control2: VectorLike, end: VectorLike, samples = 12): this {
    return this.addSmoothCubicCurveTo(control2, end, samples);
  }

  close_path(): this {
    return this.closePath();
  }

  make_smooth(): this {
    return this.makeSmooth();
  }

  make_jagged(): this {
    return this.makeJagged();
  }

  get_arc_length(): number {
    return this.getArcLength();
  }

  point_from_proportion(alpha: number): Point3 {
    return this.pointFromProportion(alpha);
  }

  get_local_point_from_proportion(alpha: number): Point3 {
    return this.getLocalPointFromProportion(alpha);
  }

  get_point_from_proportion(alpha: number): Point3 {
    return this.getPointFromProportion(alpha);
  }

  get_subcurve(a: number, b: number): VMobject {
    return this.getSubcurve(a, b);
  }

  pointwise_become_partial(source: VMobject, a: number, b: number): this {
    return this.pointwiseBecomePartial(source, a, b);
  }

  align_points_with(other: VMobject): this {
    return this.alignPointsWith(other);
  }

  resample_points(count: number): this {
    return this.resamplePoints(count);
  }

  set_fill(color: Color | null, opacity = this.opacity, family = true): this {
    return this.setFill(color, opacity, family);
  }

  set_fill_color(color: Color | null, family = true): this {
    return this.setFillColor(color, family);
  }

  set_fill_opacity(opacity: number, family = true): this {
    return this.setFillOpacity(opacity, family);
  }

  get_fill_color(): Color | null {
    return this.getFillColor();
  }

  get_fill_colors(): Array<Color | null> {
    return this.getFillColors();
  }

  get_fill_opacity(): number {
    return this.getFillOpacity();
  }

  set_stroke(color: Color | null, width = this.strokeWidth, opacity = this.opacity, family = true): this {
    return this.setStroke(color, width, opacity, family);
  }

  set_stroke_color(color: Color | null, family = true): this {
    return this.setStrokeColor(color, family);
  }

  set_stroke_width(width: number, family = true): this {
    return this.setStrokeWidth(width, family);
  }

  set_stroke_opacity(opacity: number, family = true): this {
    return this.setStrokeOpacity(opacity, family);
  }

  get_stroke_color(): Color | null {
    return this.getStrokeColor();
  }

  get_stroke_colors(): Array<Color | null> {
    return this.getStrokeColors();
  }

  get_stroke_width(): number {
    return this.getStrokeWidth();
  }

  get_stroke_opacity(): number {
    return this.getStrokeOpacity();
  }

  set_stroke_linecap(cap: StrokeLineCap | undefined, family = true): this {
    return this.setStrokeLineCap(cap, family);
  }

  get_stroke_linecap(): StrokeLineCap | undefined {
    return this.getStrokeLineCap();
  }

  set_stroke_linejoin(join: StrokeLineJoin | undefined, family = true): this {
    return this.setStrokeLineJoin(join, family);
  }

  get_stroke_linejoin(): StrokeLineJoin | undefined {
    return this.getStrokeLineJoin();
  }

  set_stroke_dasharray(dashArray: readonly number[] | undefined, family = true): this {
    return this.setStrokeDashArray(dashArray, family);
  }

  get_stroke_dasharray(): number[] | undefined {
    return this.getStrokeDashArray();
  }

  get_style(): Required<Pick<VMobjectStyleOptions, "fillOpacity" | "strokeOpacity">> & VMobjectOptions & Pick<MobjectState, "color" | "opacity" | "zIndex"> {
    return this.getStyle();
  }

  set_style(options: VMobjectStyleOptions = {}): this {
    return this.setStyle(options);
  }

  set_fill_by_gradient(...colors: Color[]): this {
    return this.setFillByGradient(...colors);
  }

  set_stroke_by_gradient(...colors: Color[]): this {
    return this.setStrokeByGradient(...colors);
  }

  match_fill(other: Mobject): this {
    return this.matchFill(other);
  }

  match_stroke(other: Mobject): this {
    return this.matchStroke(other);
  }

  override matchStyle(other: Mobject): this {
    super.matchStyle(other);
    if (other instanceof VMobject) {
      this.fill = other.fill;
      this.fillOpacity = other.fillOpacity;
      this.stroke = other.stroke;
      this.strokeOpacity = other.strokeOpacity;
      this.strokeWidth = other.strokeWidth;
      this.strokeLineCap = other.strokeLineCap;
      this.strokeLineJoin = other.strokeLineJoin;
      this.strokeDashArray = other.strokeDashArray ? [...other.strokeDashArray] : undefined;
    }
    return this;
  }

  override getCenter(): Point3 {
    return this.points.length > 0 ? midpoint(this.points.map((p) => this.transformPoint(p))) : super.getCenter();
  }

  override getBoundingBox(): BoundingBox {
    const transformed = this.points.map((p) => this.transformPoint(p));
    const childBox = super.getBoundingBox();
    const points = transformed.length > 0 ? transformed : [childBox.min, childBox.max];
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

  override applyFunction(function_: (point: Point3) => VectorLike): this {
    this.points = this.points.map((p) => point(function_(this.transformPoint(p))));
    for (const submobject of this.submobjects) submobject.applyFunction(function_);
    this.position = [0, 0, 0];
    this.rotation = 0;
    this.scaleFactors = [1, 1, 1];
    return this;
  }

  override interpolate(start: Mobject, end: Mobject, alpha: number): this {
    super.interpolate(start, end, alpha);
    if (start instanceof VMobject && end instanceof VMobject) {
      const startPoints = sampledPoints(start, Math.max(start.points.length, end.points.length));
      const endPoints = sampledPoints(end, Math.max(start.points.length, end.points.length));
      const count = Math.max(startPoints.length, endPoints.length);
      this.points = Array.from({ length: count }, (_, index) =>
        lerp(startPoints[Math.min(index, startPoints.length - 1)] ?? [0, 0, 0], endPoints[Math.min(index, endPoints.length - 1)] ?? [0, 0, 0], alpha)
      );
      this.closed = alpha < 1 ? start.closed : end.closed;
      this.fill = start.fill && end.fill ? interpolateColor(start.fill, end.fill, alpha) : alpha < 0.5 ? start.fill : end.fill;
      this.fillOpacity = start.fillOpacity + (end.fillOpacity - start.fillOpacity) * alpha;
      this.stroke = start.stroke && end.stroke ? interpolateColor(start.stroke, end.stroke, alpha) : alpha < 0.5 ? start.stroke : end.stroke;
      this.strokeOpacity = start.strokeOpacity + (end.strokeOpacity - start.strokeOpacity) * alpha;
      this.strokeWidth = start.strokeWidth + (end.strokeWidth - start.strokeWidth) * alpha;
      this.strokeLineCap = alpha < 0.5 ? start.strokeLineCap : end.strokeLineCap;
      this.strokeLineJoin = alpha < 0.5 ? start.strokeLineJoin : end.strokeLineJoin;
      this.strokeDashArray = alpha < 0.5 ? start.getStrokeDashArray() : end.getStrokeDashArray();
    }
    return this;
  }

  override toRenderCommands(): RenderCommand[] {
    const commands = super.toRenderCommands();
    if (this.points.length > 0 && this.opacity > 0) {
      commands.unshift({
        type: "path",
        id: this.id,
        points: this.points.map((p) => this.transformPoint(p)),
        closed: this.closed,
        fill: this.fill,
        stroke: this.stroke,
        strokeWidth: this.strokeWidth,
        strokeLineCap: this.strokeLineCap,
        strokeLineJoin: this.strokeLineJoin,
        strokeDashArray: this.getStrokeDashArray(),
        opacity: this.opacity,
        zIndex: this.zIndex
      });
    }
    return commands;
  }
}

export class VGroup extends VMobject {
  constructor(...mobjects: Mobject[]) {
    super();
    this.add(...mobjects);
  }
}

export type VDictEntries = Record<string, Mobject> | readonly (readonly [string, Mobject])[];

export class VDict extends VGroup {
  private readonly mobjectMap = new Map<string, Mobject>();

  constructor(entries: VDictEntries = {}) {
    super();
    this.addEntries(entries);
  }

  addEntry(key: string, mobject: Mobject): this {
    const existing = this.mobjectMap.get(key);
    if (existing) super.remove(existing);
    this.mobjectMap.set(key, mobject);
    this.add(mobject);
    return this;
  }

  add_entry(key: string, mobject: Mobject): this {
    return this.addEntry(key, mobject);
  }

  addEntries(entries: VDictEntries): this {
    for (const [key, mobject] of normalizeVDictEntries(entries)) this.addEntry(key, mobject);
    return this;
  }

  add_entries(entries: VDictEntries): this {
    return this.addEntries(entries);
  }

  setItem(key: string, mobject: Mobject): this {
    return this.addEntry(key, mobject);
  }

  set_item(key: string, mobject: Mobject): this {
    return this.setItem(key, mobject);
  }

  getItem(key: string): Mobject | undefined {
    return this.mobjectMap.get(key);
  }

  get_item(key: string): Mobject | undefined {
    return this.getItem(key);
  }

  get(key: string): Mobject | undefined {
    return this.getItem(key);
  }

  getOrDefault<T extends Mobject | undefined = undefined>(key: string, defaultValue?: T): Mobject | T {
    return this.mobjectMap.get(key) ?? (defaultValue as T);
  }

  get_or_default<T extends Mobject | undefined = undefined>(key: string, defaultValue?: T): Mobject | T {
    return this.getOrDefault(key, defaultValue);
  }

  hasKey(key: string): boolean {
    return this.mobjectMap.has(key);
  }

  has_key(key: string): boolean {
    return this.hasKey(key);
  }

  containsKey(key: string): boolean {
    return this.hasKey(key);
  }

  contains_key(key: string): boolean {
    return this.containsKey(key);
  }

  keyOf(mobject: Mobject): string | undefined {
    for (const [key, value] of this.mobjectMap) {
      if (value === mobject) return key;
    }
    return undefined;
  }

  key_of(mobject: Mobject): string | undefined {
    return this.keyOf(mobject);
  }

  indexOfKey(key: string): number {
    return this.keys().indexOf(key);
  }

  index_of_key(key: string): number {
    return this.indexOfKey(key);
  }

  removeKey(key: string): this {
    const mobject = this.mobjectMap.get(key);
    if (mobject) {
      this.remove(mobject);
      this.mobjectMap.delete(key);
    }
    return this;
  }

  remove_key(key: string): this {
    return this.removeKey(key);
  }

  delete(key: string): boolean {
    const hadKey = this.mobjectMap.has(key);
    this.removeKey(key);
    return hadKey;
  }

  pop(key: string): Mobject | undefined {
    const mobject = this.mobjectMap.get(key);
    this.removeKey(key);
    return mobject;
  }

  updateEntries(entries: VDictEntries): this {
    return this.addEntries(entries);
  }

  update_entries(entries: VDictEntries): this {
    return this.updateEntries(entries);
  }

  clearEntries(): this {
    this.clear();
    return this;
  }

  clear_entries(): this {
    return this.clearEntries();
  }

  getKeyCount(): number {
    return this.mobjectMap.size;
  }

  get_key_count(): number {
    return this.getKeyCount();
  }

  keys(): string[] {
    return [...this.mobjectMap.keys()];
  }

  getKeys(): string[] {
    return this.keys();
  }

  get_keys(): string[] {
    return this.getKeys();
  }

  values(): Mobject[] {
    return [...this.mobjectMap.values()];
  }

  getValues(): Mobject[] {
    return this.values();
  }

  get_values(): Mobject[] {
    return this.getValues();
  }

  items(): Array<[string, Mobject]> {
    return [...this.mobjectMap.entries()];
  }

  getItems(): Array<[string, Mobject]> {
    return this.items();
  }

  get_items(): Array<[string, Mobject]> {
    return this.getItems();
  }

  getSubmobDict(): Record<string, Mobject> {
    return Object.fromEntries(this.mobjectMap);
  }

  get_submob_dict(): Record<string, Mobject> {
    return this.getSubmobDict();
  }

  override remove(...mobjects: Mobject[]): this {
    super.remove(...mobjects);
    for (const mobject of mobjects) {
      const key = this.keyOf(mobject);
      if (key !== undefined) this.mobjectMap.delete(key);
    }
    return this;
  }

  override clear(): this {
    super.clear();
    this.mobjectMap.clear();
    return this;
  }

  override copy(): this {
    const clone = new VDict() as this;
    for (const [key, mobject] of this.mobjectMap) clone.addEntry(key, mobject.copy());
    clone.position = point(this.position);
    clone.scaleFactors = point(this.scaleFactors);
    clone.rotation = this.rotation;
    clone.opacity = this.opacity;
    clone.zIndex = this.zIndex;
    clone.color = this.color;
    return clone;
  }
}

export class CurvesAsSubmobjects extends VGroup {
  constructor(vmobject: VMobject) {
    super(...vmobject.segments().map(([start, end]) => vectorStyleCopy(vmobject).setPoints([transformPointLike(vmobject, start), transformPointLike(vmobject, end)])));
  }
}

export class DashedVMobject extends VGroup {
  constructor(vmobject: VMobject, options: { numDashes?: number; num_dashes?: number; dashedRatio?: number; dashed_ratio?: number } = {}) {
    super();
    const numDashes = Math.max(1, Math.floor(options.numDashes ?? options.num_dashes ?? 15));
    const dashedRatio = clamp01(options.dashedRatio ?? options.dashed_ratio ?? 0.5);
    for (let index = 0; index < numDashes; index += 1) {
      const start = index / numDashes;
      const end = start + dashedRatio / numDashes;
      const dash = vmobject.getSubcurve(start, Math.min(end, 1));
      dash.points = dash.points.map((p) => transformPointLike(vmobject, p));
      this.add(dash);
    }
  }
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function vectorStyleCopy(source: VMobject): VMobject {
  const copy = new VMobject({
    fill: source.fill,
    stroke: source.stroke,
    strokeWidth: source.strokeWidth,
    strokeLineCap: source.strokeLineCap,
    strokeLineJoin: source.strokeLineJoin,
    strokeDashArray: source.strokeDashArray,
    opacity: source.opacity
  });
  copy.fillOpacity = source.fillOpacity;
  copy.strokeOpacity = source.strokeOpacity;
  copy.zIndex = source.zIndex;
  return copy;
}

function transformPointLike(source: VMobject, value: VectorLike): Point3 {
  const p = point(value);
  const scaled: Point3 = [p[0] * source.scaleFactors[0], p[1] * source.scaleFactors[1], p[2] * source.scaleFactors[2]];
  return add(rotate2d(scaled, source.rotation), source.position);
}

function normalizeVDictEntries(entries: VDictEntries): Array<[string, Mobject]> {
  if (Array.isArray(entries)) return entries.map(([key, mobject]) => [key, mobject]);
  return Object.entries(entries);
}

function dedupeConsecutive(points: readonly Point3[]): Point3[] {
  return points.filter((candidate, index) => index === 0 || distance(candidate, points[index - 1]!) > 1e-9);
}

function sampledPoints(mobject: VMobject, count: number): Point3[] {
  if (count <= 0) return [];
  if (mobject.points.length === count) return mobject.points.map((p) => point(p));
  if (mobject.points.length === 0) return Array.from({ length: count }, () => [0, 0, 0]);
  if (count === 1) return [localPointFromProportion(mobject, 0)];
  return Array.from({ length: count }, (_, index) => localPointFromProportion(mobject, index / (count - 1)));
}

function localPointFromProportion(mobject: VMobject, alpha: number): Point3 {
  if (mobject.points.length === 0) return [0, 0, 0];
  if (mobject.points.length === 1) return point(mobject.points[0]!);
  const target = clamp01(alpha) * mobject.getArcLength();
  let traversed = 0;
  for (const [start, end] of mobject.segments()) {
    const segmentLength = distance(start, end);
    if (traversed + segmentLength >= target) {
      const localAlpha = segmentLength <= 1e-12 ? 0 : (target - traversed) / segmentLength;
      return lerp(start, end, localAlpha);
    }
    traversed += segmentLength;
  }
  return mobject.closed ? point(mobject.points[0]!) : point(mobject.points.at(-1)!);
}
