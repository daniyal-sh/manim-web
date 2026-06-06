import { BLUE, WHITE, type Color } from "./color.js";
import { CoordinateSystem } from "./coordinate-system.js";
import { Mobject } from "./mobject.js";
import { Text } from "./text.js";
import { VGroup, VMobject, type VMobjectOptions } from "./vmobject.js";
import type { Point3, VectorLike } from "./vector.js";
import { add, distance, lerp, mul, point, sub } from "./vector.js";

function withDefault<T>(value: T | null | undefined, fallback: T): T | null {
  return value === undefined ? fallback : value;
}

function strokeWidthOption(options: VMobjectOptions, fallback = 4): number {
  return options.strokeWidth ?? options.stroke_width ?? fallback;
}

export interface TipableVMobjectOptions extends VMobjectOptions {
  tipLength?: number;
  tip_length?: number;
}

export class TipableVMobject extends VMobject {
  tip: VMobject | undefined;
  startTip: VMobject | undefined;
  readonly tipLength: number;

  constructor(options: TipableVMobjectOptions = {}) {
    super(options);
    this.tipLength = options.tipLength ?? options.tip_length ?? 0.25;
  }

  addTip(tip?: VMobject, atStart = false): this {
    const resolved = tip ?? this.getUnpositionedTip();
    this.positionTip(resolved, atStart);
    if (atStart) this.startTip = resolved;
    else this.tip = resolved;
    if (!this.submobjects.includes(resolved)) this.add(resolved);
    return this;
  }

  add_tip(tip?: VMobject, at_start = false): this {
    return this.addTip(tip, at_start);
  }

  createTip(atStart = false): VMobject {
    const tip = this.getUnpositionedTip();
    this.addTip(tip, atStart);
    return tip;
  }

  create_tip(at_start = false): VMobject {
    return this.createTip(at_start);
  }

  getUnpositionedTip(): Polygon {
    return new Polygon(
      [[0, 0, 0], [-this.tipLength, this.tipLength / 2, 0], [-this.tipLength, -this.tipLength / 2, 0]],
      { fill: this.stroke ?? WHITE, stroke: this.stroke ?? WHITE, strokeWidth: 1 }
    );
  }

  get_unpositioned_tip(): Polygon {
    return this.getUnpositionedTip();
  }

  getTip(): VMobject {
    if (!this.tip) throw new Error("This mobject has no end tip.");
    return this.tip;
  }

  get_tip(): VMobject {
    return this.getTip();
  }

  getStartTip(): VMobject {
    if (!this.startTip) throw new Error("This mobject has no start tip.");
    return this.startTip;
  }

  get_start_tip(): VMobject {
    return this.getStartTip();
  }

  hasTip(): boolean {
    return this.tip !== undefined && this.submobjects.includes(this.tip);
  }

  has_tip(): boolean {
    return this.hasTip();
  }

  hasStartTip(): boolean {
    return this.startTip !== undefined && this.submobjects.includes(this.startTip);
  }

  has_start_tip(): boolean {
    return this.hasStartTip();
  }

  popTips(): VGroup {
    const tips = new VGroup();
    if (this.startTip) {
      tips.add(this.startTip);
      this.remove(this.startTip);
      this.startTip = undefined;
    }
    if (this.tip) {
      tips.add(this.tip);
      this.remove(this.tip);
      this.tip = undefined;
    }
    return tips;
  }

  pop_tips(): VGroup {
    return this.popTips();
  }

  positionTip(tip: VMobject, atStart = false): VMobject {
    const endpoint = atStart ? this.getStart() : this.getEnd();
    const neighbor = atStart ? this.getFirstHandle() : this.getLastHandle();
    const angle = Math.atan2(endpoint[1] - neighbor[1], endpoint[0] - neighbor[0]);
    tip.position = [0, 0, 0];
    tip.rotation = 0;
    tip.rotate(angle, [0, 0, 0]);
    const tipPoint = tipPointOf(tip);
    tip.shift(sub(endpoint, tipPoint));
    return tip;
  }

  position_tip(tip: VMobject, at_start = false): VMobject {
    return this.positionTip(tip, at_start);
  }

  getFirstHandle(): Point3 {
    const transformed = this.points.map((item) => this.transformPoint(item));
    return transformed[1] ?? transformed[0] ?? [0, 0, 0];
  }

  get_first_handle(): Point3 {
    return this.getFirstHandle();
  }

  getLastHandle(): Point3 {
    const transformed = this.points.map((item) => this.transformPoint(item));
    return transformed.at(-2) ?? transformed.at(-1) ?? [0, 0, 0];
  }

  get_last_handle(): Point3 {
    return this.getLastHandle();
  }

  getStart(): Point3 {
    return this.points[0] ? this.transformPoint(this.points[0]) : [0, 0, 0];
  }

  getEnd(): Point3 {
    return this.points.at(-1) ? this.transformPoint(this.points.at(-1)!) : [0, 0, 0];
  }

  getDefaultTipLength(): number {
    return this.tipLength;
  }

  get_default_tip_length(): number {
    return this.getDefaultTipLength();
  }

  override copy(): this {
    const tipIndex = this.tip ? this.submobjects.indexOf(this.tip) : -1;
    const startTipIndex = this.startTip ? this.submobjects.indexOf(this.startTip) : -1;
    const clone = super.copy();
    clone.tip = tipIndex >= 0 ? clone.submobjects[tipIndex] as VMobject : undefined;
    clone.startTip = startTipIndex >= 0 ? clone.submobjects[startTipIndex] as VMobject : undefined;
    return clone;
  }

  override become(other: Mobject): this {
    const tipIndex = other instanceof TipableVMobject && other.tip ? other.submobjects.indexOf(other.tip) : -1;
    const startTipIndex = other instanceof TipableVMobject && other.startTip ? other.submobjects.indexOf(other.startTip) : -1;
    super.become(other);
    this.tip = tipIndex >= 0 ? this.submobjects[tipIndex] as VMobject : undefined;
    this.startTip = startTipIndex >= 0 ? this.submobjects[startTipIndex] as VMobject : undefined;
    return this;
  }

  protected refreshTips(): void {
    if (this.startTip) this.positionTip(this.startTip, true);
    if (this.tip) this.positionTip(this.tip, false);
  }
}

export class Line extends TipableVMobject {
  constructor(start: VectorLike = [-1, 0, 0], end: VectorLike = [1, 0, 0], options: VMobjectOptions = {}) {
    super({ ...options, stroke: withDefault(options.stroke, WHITE), strokeWidth: strokeWidthOption(options), opacity: options.opacity });
    this.setPoints([start, end]);
  }

  getStart(): Point3 {
    return this.points[0] ? this.transformPoint(this.points[0]) : [0, 0, 0];
  }

  get_start(): Point3 {
    return this.getStart();
  }

  getEnd(): Point3 {
    return this.points.at(-1) ? this.transformPoint(this.points.at(-1)!) : [0, 0, 0];
  }

  get_end(): Point3 {
    return this.getEnd();
  }

  getStartAndEnd(): readonly [Point3, Point3] {
    return [this.getStart(), this.getEnd()];
  }

  get_start_and_end(): readonly [Point3, Point3] {
    return this.getStartAndEnd();
  }

  getMidpoint(): Point3 {
    return lerp(this.getStart(), this.getEnd(), 0.5);
  }

  get_midpoint(): Point3 {
    return this.getMidpoint();
  }

  getVector(): Point3 {
    const start = this.getStart();
    const end = this.getEnd();
    return [end[0] - start[0], end[1] - start[1], end[2] - start[2]];
  }

  get_vector(): Point3 {
    return this.getVector();
  }

  getLength(): number {
    return distance(this.getStart(), this.getEnd());
  }

  get_length(): number {
    return this.getLength();
  }

  getAngle(): number {
    const vector = this.getVector();
    return Math.atan2(vector[1], vector[0]);
  }

  get_angle(): number {
    return this.getAngle();
  }

  getSlope(): number {
    const vector = this.getVector();
    return Math.abs(vector[0]) <= 1e-12 ? Infinity : vector[1] / vector[0];
  }

  get_slope(): number {
    return this.getSlope();
  }

  pointFromProportion(alpha: number): Point3 {
    return lerp(this.getStart(), this.getEnd(), alpha);
  }

  point_from_proportion(alpha: number): Point3 {
    return this.pointFromProportion(alpha);
  }

  setStart(start: VectorLike): this {
    this.setPoints([start, this.getEnd()]);
    this.refreshTips();
    return this;
  }

  set_start(start: VectorLike): this {
    return this.setStart(start);
  }

  setEnd(end: VectorLike): this {
    this.setPoints([this.getStart(), end]);
    this.refreshTips();
    return this;
  }

  set_end(end: VectorLike): this {
    return this.setEnd(end);
  }

  putStartAndEndOn(start: VectorLike, end: VectorLike): this {
    this.position = [0, 0, 0];
    this.rotation = 0;
    this.scaleFactors = [1, 1, 1];
    this.setPoints([start, end]);
    this.refreshTips();
    return this;
  }

  put_start_and_end_on(start: VectorLike, end: VectorLike): this {
    return this.putStartAndEndOn(start, end);
  }

  setPointsByEnds(start: VectorLike, end: VectorLike): this {
    return this.putStartAndEndOn(start, end);
  }

  set_points_by_ends(start: VectorLike, end: VectorLike): this {
    return this.setPointsByEnds(start, end);
  }

  getUnitVector(): Point3 {
    const length = this.getLength();
    return length <= 1e-12 ? [1, 0, 0] : mul(this.getVector(), 1 / length);
  }

  get_unit_vector(): Point3 {
    return this.getUnitVector();
  }

  getProjection(pointLike: VectorLike): Point3 {
    const start = this.getStart();
    const unit = this.getUnitVector();
    const offset = sub(pointLike, start);
    const scalar = offset[0] * unit[0] + offset[1] * unit[1] + offset[2] * unit[2];
    return add(start, mul(unit, scalar));
  }

  get_projection(pointLike: VectorLike): Point3 {
    return this.getProjection(pointLike);
  }

  getAngleOfTangent(_proportion = 0): number {
    return this.getAngle();
  }

  get_angle_of_tangent(proportion = 0): number {
    return this.getAngleOfTangent(proportion);
  }

  setLength(length: number): this {
    const start = this.getStart();
    const angle = this.getAngle();
    this.setPoints([start, [start[0] + Math.cos(angle) * length, start[1] + Math.sin(angle) * length, start[2]]]);
    return this;
  }

  set_length(length: number): this {
    return this.setLength(length);
  }

  setAngle(angle: number): this {
    const start = this.getStart();
    const length = this.getLength();
    this.setPoints([start, [start[0] + Math.cos(angle) * length, start[1] + Math.sin(angle) * length, start[2]]]);
    return this;
  }

  set_angle(angle: number): this {
    return this.setAngle(angle);
  }
}

export class CubicBezier extends VMobject {
  readonly controlPoints: readonly [Point3, Point3, Point3, Point3];

  constructor(start: VectorLike, control1: VectorLike, control2: VectorLike, end: VectorLike, options: VMobjectOptions & { samples?: number } = {}) {
    super({ ...options, fill: options.fill ?? null, stroke: withDefault(options.stroke, WHITE), strokeWidth: strokeWidthOption(options), opacity: options.opacity });
    const samples = Math.max(2, Math.floor(options.samples ?? 32));
    const s = point(start);
    const c1 = point(control1);
    const c2 = point(control2);
    const e = point(end);
    this.controlPoints = [s, c1, c2, e];
    this.setPoints(Array.from({ length: samples + 1 }, (_, index) => cubicPoint(s, c1, c2, e, index / samples)));
  }

  getStart(): Point3 {
    return this.transformPoint(this.controlPoints[0]);
  }

  get_start(): Point3 {
    return this.getStart();
  }

  getEnd(): Point3 {
    return this.transformPoint(this.controlPoints[3]);
  }

  get_end(): Point3 {
    return this.getEnd();
  }

  getControlPoints(): Point3[] {
    return this.controlPoints.map((p) => point(p));
  }

  get_control_points(): Point3[] {
    return this.getControlPoints();
  }
}

export interface ArrowOptions extends VMobjectOptions {
  tipShape?: new (...args: any[]) => VMobject;
  tip_shape?: new (...args: any[]) => VMobject;
  tipLength?: number;
  tip_length?: number;
  tipWidth?: number;
  tip_width?: number;
}

export class Arrow extends VGroup {
  constructor(start: VectorLike = [-1, 0, 0], end: VectorLike = [1, 0, 0], options: ArrowOptions = {}) {
    super();
    const s = point(start);
    const e = point(end);
    const length = options.tipLength ?? options.tip_length ?? 0.18;
    const width = options.tipWidth ?? options.tip_width ?? length;
    const TipShape = options.tipShape ?? options.tip_shape;
    const tip = TipShape
      ? new TipShape({ length, width, fill: options.stroke ?? WHITE, stroke: options.stroke ?? WHITE })
      : new Polygon([[0, 0, 0], [-length, width / 2, 0], [-length, -width / 2, 0]], { fill: withDefault(options.stroke, WHITE), stroke: withDefault(options.stroke, WHITE) });
    this.add(new Line(s, e, options), tip);
    this.resetTip(s, e);
  }

  getShaft(): Line {
    return this.submobjects[0] as Line;
  }

  get_shaft(): Line {
    return this.getShaft();
  }

  getTip(): VMobject {
    return this.submobjects[1] as VMobject;
  }

  get_tip(): VMobject {
    return this.getTip();
  }

  getStart(): Point3 {
    return this.getShaft().getStart();
  }

  get_start(): Point3 {
    return this.getStart();
  }

  getEnd(): Point3 {
    return this.getShaft().getEnd();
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

  getUnitVector(): Point3 {
    const length = this.getLength();
    return length <= 1e-12 ? [1, 0, 0] : mul(this.getVector(), 1 / length);
  }

  get_unit_vector(): Point3 {
    return this.getUnitVector();
  }

  getLength(): number {
    return distance(this.getStart(), this.getEnd());
  }

  get_length(): number {
    return this.getLength();
  }

  getAngle(): number {
    const vector = this.getVector();
    return Math.atan2(vector[1], vector[0]);
  }

  get_angle(): number {
    return this.getAngle();
  }

  pointFromProportion(alpha: number): Point3 {
    return lerp(this.getStart(), this.getEnd(), alpha);
  }

  point_from_proportion(alpha: number): Point3 {
    return this.pointFromProportion(alpha);
  }

  getProjection(pointLike: VectorLike): Point3 {
    const start = this.getStart();
    const unit = this.getUnitVector();
    const offset = sub(pointLike, start);
    const scalar = offset[0] * unit[0] + offset[1] * unit[1] + offset[2] * unit[2];
    return add(start, mul(unit, scalar));
  }

  get_projection(pointLike: VectorLike): Point3 {
    return this.getProjection(pointLike);
  }

  getSlope(): number {
    const vector = this.getVector();
    return Math.abs(vector[0]) <= 1e-12 ? Infinity : vector[1] / vector[0];
  }

  get_slope(): number {
    return this.getSlope();
  }

  setStart(start: VectorLike): this {
    return this.putStartAndEndOn(start, this.getEnd());
  }

  set_start(start: VectorLike): this {
    return this.setStart(start);
  }

  setEnd(end: VectorLike): this {
    return this.putStartAndEndOn(this.getStart(), end);
  }

  set_end(end: VectorLike): this {
    return this.setEnd(end);
  }

  putStartAndEndOn(start: VectorLike, end: VectorLike): this {
    const s = point(start);
    const e = point(end);
    this.getShaft().putStartAndEndOn(s, e);
    this.resetTip(s, e);
    return this;
  }

  put_start_and_end_on(start: VectorLike, end: VectorLike): this {
    return this.putStartAndEndOn(start, end);
  }

  setLength(length: number): this {
    const start = this.getStart();
    const angle = this.getAngle();
    return this.putStartAndEndOn(start, [start[0] + Math.cos(angle) * length, start[1] + Math.sin(angle) * length, start[2]]);
  }

  set_length(length: number): this {
    return this.setLength(length);
  }

  setAngle(angle: number): this {
    const start = this.getStart();
    const length = this.getLength();
    return this.putStartAndEndOn(start, [start[0] + Math.cos(angle) * length, start[1] + Math.sin(angle) * length, start[2]]);
  }

  set_angle(angle: number): this {
    return this.setAngle(angle);
  }

  private resetTip(start: Point3, end: Point3): void {
    const tip = this.getTip();
    const angle = Math.atan2(end[1] - start[1], end[0] - start[0]);
    tip.position = [0, 0, 0];
    tip.rotation = 0;
    tip.scaleFactors = [1, 1, 1];
    tip.rotate(angle, [0, 0, 0]);
    tip.shift(sub(end, tipPointOf(tip)));
  }
}

export class Vector extends Arrow {
  constructor(direction: VectorLike = [1, 0, 0], options: ArrowOptions = {}) {
    super([0, 0, 0], direction, options);
  }
}

export class DoubleArrow extends VGroup {
  constructor(start: VectorLike = [-1, 0, 0], end: VectorLike = [1, 0, 0], options: ArrowOptions = {}) {
    super();
    const s = point(start);
    const e = point(end);
    this.add(new Arrow(s, e, options), new Arrow(e, s, options));
  }

  getStart(): Point3 {
    return (this.submobjects[0] as Arrow).getStart();
  }

  get_start(): Point3 {
    return this.getStart();
  }

  getEnd(): Point3 {
    return (this.submobjects[0] as Arrow).getEnd();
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

  getUnitVector(): Point3 {
    const length = this.getLength();
    return length <= 1e-12 ? [1, 0, 0] : mul(this.getVector(), 1 / length);
  }

  get_unit_vector(): Point3 {
    return this.getUnitVector();
  }

  getLength(): number {
    return distance(this.getStart(), this.getEnd());
  }

  get_length(): number {
    return this.getLength();
  }

  getAngle(): number {
    const vector = this.getVector();
    return Math.atan2(vector[1], vector[0]);
  }

  get_angle(): number {
    return this.getAngle();
  }

  putStartAndEndOn(start: VectorLike, end: VectorLike): this {
    (this.submobjects[0] as Arrow).putStartAndEndOn(start, end);
    (this.submobjects[1] as Arrow).putStartAndEndOn(end, start);
    return this;
  }

  put_start_and_end_on(start: VectorLike, end: VectorLike): this {
    return this.putStartAndEndOn(start, end);
  }

  pointFromProportion(alpha: number): Point3 {
    return lerp(this.getStart(), this.getEnd(), alpha);
  }

  point_from_proportion(alpha: number): Point3 {
    return this.pointFromProportion(alpha);
  }

  getProjection(pointLike: VectorLike): Point3 {
    const start = this.getStart();
    const unit = this.getUnitVector();
    const offset = sub(pointLike, start);
    const scalar = offset[0] * unit[0] + offset[1] * unit[1] + offset[2] * unit[2];
    return add(start, mul(unit, scalar));
  }

  get_projection(pointLike: VectorLike): Point3 {
    return this.getProjection(pointLike);
  }

  getSlope(): number {
    const vector = this.getVector();
    return Math.abs(vector[0]) <= 1e-12 ? Infinity : vector[1] / vector[0];
  }

  get_slope(): number {
    return this.getSlope();
  }

  setStart(start: VectorLike): this {
    return this.putStartAndEndOn(start, this.getEnd());
  }

  set_start(start: VectorLike): this {
    return this.setStart(start);
  }

  setEnd(end: VectorLike): this {
    return this.putStartAndEndOn(this.getStart(), end);
  }

  set_end(end: VectorLike): this {
    return this.setEnd(end);
  }
}

export class DashedLine extends VGroup {
  constructor(start: VectorLike = [-1, 0, 0], end: VectorLike = [1, 0, 0], options: VMobjectOptions & { dashLength?: number; dash_length?: number; dashedRatio?: number; dashed_ratio?: number } = {}) {
    super();
    const line = new Line(start, end, options);
    const length = line.getLength();
    const dashLength = Math.max(options.dashLength ?? options.dash_length ?? 0.1, 1e-6);
    const dashedRatio = Math.max(0, Math.min(1, options.dashedRatio ?? options.dashed_ratio ?? 0.5));
    const count = Math.max(1, Math.ceil(length / dashLength));
    for (let index = 0; index < count; index += 1) {
      const alpha0 = index / count;
      const alpha1 = Math.min(1, alpha0 + dashedRatio / count);
      if (alpha1 > alpha0) this.add(new Line(line.pointFromProportion(alpha0), line.pointFromProportion(alpha1), options));
    }
  }
}

export class Elbow extends VMobject {
  constructor(width = 0.2, angle = 0, options: VMobjectOptions = {}) {
    super({ ...options, fill: null, stroke: withDefault(options.stroke, WHITE), strokeWidth: strokeWidthOption(options), opacity: options.opacity });
    this.setPoints([
      [width, 0, 0],
      [0, 0, 0],
      [0, width, 0]
    ]);
    this.rotate(angle);
  }
}

export class Polygon extends VMobject {
  constructor(points: readonly VectorLike[], options: VMobjectOptions = {}) {
    super({
      ...options,
      fill: withDefault(options.fill, BLUE),
      fillOpacity: options.fillOpacity ?? options.fill_opacity,
      stroke: withDefault(options.stroke, WHITE),
      strokeWidth: strokeWidthOption(options),
      opacity: options.opacity
    });
    this.setPoints(points);
    this.closed = true;
  }

  getVertices(): Point3[] {
    return this.points.map((p) => this.transformPoint(p));
  }

  get_vertices(): Point3[] {
    return this.getVertices();
  }
}

export class Polygram extends VMobject {
  readonly vertexGroups: Point3[][];

  constructor(vertices: readonly VectorLike[] | readonly (readonly VectorLike[])[], options: VMobjectOptions = {}) {
    super({ ...options, fill: withDefault(options.fill, BLUE), stroke: withDefault(options.stroke, WHITE), strokeWidth: strokeWidthOption(options), opacity: options.opacity });
    this.vertexGroups = normalizeVertexGroups(vertices);
    this.setPoints(this.vertexGroups.flat());
    this.closed = true;
  }

  getVertices(): Point3[] {
    return this.vertexGroups.flat().map((p) => this.transformPoint(p));
  }

  get_vertices(): Point3[] {
    return this.getVertices();
  }

  getVertexGroups(): Point3[][] {
    return this.vertexGroups.map((group) => group.map((p) => this.transformPoint(p)));
  }

  get_vertex_groups(): Point3[][] {
    return this.getVertexGroups();
  }
}

export interface ConvexHullOptions extends VMobjectOptions {
  tolerance?: number;
}

export class ConvexHull extends Polygram {
  readonly sourcePoints: Point3[];
  readonly tolerance: number;

  constructor(...items: Array<VectorLike | ConvexHullOptions>) {
    const last = items.at(-1);
    const options = last !== undefined && !Array.isArray(last) ? last as ConvexHullOptions : {};
    const sourcePoints = (Array.isArray(last) ? items : items.slice(0, -1))
      .filter((item): item is VectorLike => Array.isArray(item))
      .map(point);
    const tolerance = Math.max(0, options.tolerance ?? 1e-5);
    const hull = convexHull2D(sourcePoints, tolerance);
    super(hull, options);
    this.sourcePoints = sourcePoints;
    this.tolerance = tolerance;
  }

  getSourcePoints(): Point3[] {
    return this.sourcePoints.map(point);
  }

  get_source_points(): Point3[] {
    return this.getSourcePoints();
  }

  getTolerance(): number {
    return this.tolerance;
  }

  get_tolerance(): number {
    return this.getTolerance();
  }
}

export class RegularPolygon extends Polygon {
  readonly n: number;
  readonly radius: number;
  readonly startAngle: number;

  constructor(n = 6, radius = 1, startAngle = Math.PI / 2, options: VMobjectOptions = {}) {
    super(regularPolygonPoints(n, radius, startAngle), options);
    this.n = Math.max(3, Math.floor(n));
    this.radius = radius;
    this.startAngle = startAngle;
  }

  getNumSides(): number {
    return this.n;
  }

  get_num_sides(): number {
    return this.getNumSides();
  }

  getRadius(): number {
    return this.radius * (Math.abs(this.scaleFactors[0]) + Math.abs(this.scaleFactors[1])) / 2;
  }

  get_radius(): number {
    return this.getRadius();
  }

  getStartAngle(): number {
    return this.startAngle + this.rotation;
  }

  get_start_angle(): number {
    return this.getStartAngle();
  }
}

export class RegularPolygram extends Polygram {
  readonly n: number;
  readonly radius: number;
  readonly density: number;
  readonly startAngle: number;

  constructor(n = 5, radius = 1, density = 2, startAngle = Math.PI / 2, options: VMobjectOptions = {}) {
    const count = Math.max(3, Math.floor(n));
    const vertices = regularPolygonPoints(n, radius, startAngle);
    const step = Math.max(1, Math.floor(density));
    const visited = new Set<number>();
    const ordered: Point3[] = [];
    let index = 0;
    while (!visited.has(index) && ordered.length < n) {
      visited.add(index);
      ordered.push(vertices[index]!);
      index = (index + step) % n;
    }
    super(ordered, options);
    this.n = count;
    this.radius = radius;
    this.density = step;
    this.startAngle = startAngle;
  }

  getNumVertices(): number {
    return this.n;
  }

  get_num_vertices(): number {
    return this.getNumVertices();
  }

  getRadius(): number {
    return this.radius * (Math.abs(this.scaleFactors[0]) + Math.abs(this.scaleFactors[1])) / 2;
  }

  get_radius(): number {
    return this.getRadius();
  }

  getDensity(): number {
    return this.density;
  }

  get_density(): number {
    return this.getDensity();
  }

  getStartAngle(): number {
    return this.startAngle + this.rotation;
  }

  get_start_angle(): number {
    return this.getStartAngle();
  }
}

export class Star extends Polygram {
  readonly n: number;
  readonly outerRadius: number;
  readonly innerRadius: number;
  readonly startAngle: number;

  constructor(n = 5, outerRadius = 1, innerRadius = outerRadius * 0.5, startAngle = Math.PI / 2, options: VMobjectOptions = {}) {
    const count = Math.max(2, Math.floor(n));
    const points = Array.from({ length: count * 2 }, (_, index) => {
      const radius = index % 2 === 0 ? outerRadius : innerRadius;
      const angle = startAngle + (index * Math.PI) / count;
      return [Math.cos(angle) * radius, Math.sin(angle) * radius, 0] as const;
    });
    super(points, options);
    this.n = count;
    this.outerRadius = outerRadius;
    this.innerRadius = innerRadius;
    this.startAngle = startAngle;
  }

  getNumTips(): number {
    return this.n;
  }

  get_num_tips(): number {
    return this.getNumTips();
  }

  getOuterRadius(): number {
    return this.outerRadius * (Math.abs(this.scaleFactors[0]) + Math.abs(this.scaleFactors[1])) / 2;
  }

  get_outer_radius(): number {
    return this.getOuterRadius();
  }

  getInnerRadius(): number {
    return this.innerRadius * (Math.abs(this.scaleFactors[0]) + Math.abs(this.scaleFactors[1])) / 2;
  }

  get_inner_radius(): number {
    return this.getInnerRadius();
  }

  getStartAngle(): number {
    return this.startAngle + this.rotation;
  }

  get_start_angle(): number {
    return this.getStartAngle();
  }
}

export class Rectangle extends Polygon {
  readonly rectangleWidth: number;
  readonly rectangleHeight: number;

  constructor(width = 4, height = 2, options: VMobjectOptions = {}) {
    super(
      [
        [-width / 2, -height / 2, 0],
        [width / 2, -height / 2, 0],
        [width / 2, height / 2, 0],
        [-width / 2, height / 2, 0]
      ],
      options
    );
    this.rectangleWidth = width;
    this.rectangleHeight = height;
  }

  getRectangleWidth(): number {
    return this.rectangleWidth * Math.abs(this.scaleFactors[0]);
  }

  get_rectangle_width(): number {
    return this.getRectangleWidth();
  }

  getRectangleHeight(): number {
    return this.rectangleHeight * Math.abs(this.scaleFactors[1]);
  }

  get_rectangle_height(): number {
    return this.getRectangleHeight();
  }

  getAspectRatio(): number {
    return this.getRectangleWidth() / Math.max(this.getRectangleHeight(), 1e-12);
  }

  get_aspect_ratio(): number {
    return this.getAspectRatio();
  }
}

export class RoundedRectangle extends VMobject {
  readonly rectangleWidth: number;
  readonly rectangleHeight: number;
  readonly cornerRadius: number;

  constructor(width = 4, height = 2, cornerRadius = 0.25, options: VMobjectOptions = {}) {
    super({ ...options, fill: withDefault(options.fill, BLUE), stroke: withDefault(options.stroke, WHITE), strokeWidth: strokeWidthOption(options), opacity: options.opacity });
    const radius = Math.min(cornerRadius, width / 2, height / 2);
    this.rectangleWidth = width;
    this.rectangleHeight = height;
    this.cornerRadius = radius;
    const points: Point3[] = [];
    const corners: Array<[number, number, number, number]> = [
      [width / 2 - radius, height / 2 - radius, 0, Math.PI / 2],
      [-width / 2 + radius, height / 2 - radius, Math.PI / 2, Math.PI],
      [-width / 2 + radius, -height / 2 + radius, Math.PI, (3 * Math.PI) / 2],
      [width / 2 - radius, -height / 2 + radius, (3 * Math.PI) / 2, Math.PI * 2]
    ];
    for (const [cx, cy, start, end] of corners) {
      for (let index = 0; index <= 8; index += 1) {
        const angle = start + ((end - start) * index) / 8;
        points.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius, 0]);
      }
    }
    this.setPoints(points);
    this.closed = true;
  }

  getCornerRadius(): number {
    return this.cornerRadius * (Math.abs(this.scaleFactors[0]) + Math.abs(this.scaleFactors[1])) / 2;
  }

  get_corner_radius(): number {
    return this.getCornerRadius();
  }

  getRectangleWidth(): number {
    return this.rectangleWidth * Math.abs(this.scaleFactors[0]);
  }

  get_rectangle_width(): number {
    return this.getRectangleWidth();
  }

  getRectangleHeight(): number {
    return this.rectangleHeight * Math.abs(this.scaleFactors[1]);
  }

  get_rectangle_height(): number {
    return this.getRectangleHeight();
  }
}

export class Square extends Rectangle {
  readonly sideLength: number;

  constructor(sideLength = 2, options: VMobjectOptions = {}) {
    super(sideLength, sideLength, options);
    this.sideLength = sideLength;
  }

  getSideLength(): number {
    return this.sideLength * (Math.abs(this.scaleFactors[0]) + Math.abs(this.scaleFactors[1])) / 2;
  }

  get_side_length(): number {
    return this.getSideLength();
  }
}

export class Triangle extends Polygon {
  constructor(options: VMobjectOptions = {}) {
    super(
      [
        [0, 1, 0],
        [-Math.sqrt(3) / 2, -0.5, 0],
        [Math.sqrt(3) / 2, -0.5, 0]
      ],
      options
    );
  }
}

export class Circle extends VMobject {
  readonly radius: number;

  constructor(radius = 1, options: VMobjectOptions = {}) {
    super({ ...options, fill: options.fill ?? null, stroke: withDefault(options.stroke, WHITE), strokeWidth: strokeWidthOption(options), opacity: options.opacity });
    this.radius = radius;
    this.setPoints(Array.from({ length: 80 }, (_, index) => {
      const angle = (index / 80) * Math.PI * 2;
      return [Math.cos(angle) * radius, Math.sin(angle) * radius, 0] as const;
    }));
    this.closed = true;
  }

  getRadius(): number {
    const box = this.getBoundingBox();
    return (box.width + box.height) / 4;
  }

  get_radius(): number {
    return this.getRadius();
  }

  getDiameter(): number {
    return this.getRadius() * 2;
  }

  get_diameter(): number {
    return this.getDiameter();
  }

  pointAtAngle(angle: number): Point3 {
    const center = this.getCenter();
    const radius = this.getRadius();
    return [center[0] + Math.cos(angle) * radius, center[1] + Math.sin(angle) * radius, center[2]];
  }

  point_at_angle(angle: number): Point3 {
    return this.pointAtAngle(angle);
  }

  pointFromAngle(angle: number): Point3 {
    return this.pointAtAngle(angle);
  }

  point_from_angle(angle: number): Point3 {
    return this.pointFromAngle(angle);
  }

  getCircumference(): number {
    return 2 * Math.PI * this.getRadius();
  }

  get_circumference(): number {
    return this.getCircumference();
  }

  getArea(): number {
    return Math.PI * this.getRadius() ** 2;
  }

  get_area(): number {
    return this.getArea();
  }
}

export class Ellipse extends Circle {
  readonly ellipseWidth: number;
  readonly ellipseHeight: number;

  constructor(width = 4, height = 2, options: VMobjectOptions = {}) {
    super(1, options);
    this.ellipseWidth = width;
    this.ellipseHeight = height;
    this.scale([width / 2, height / 2, 1]);
  }

  getXRadius(): number {
    return this.getWidth() / 2;
  }

  get_x_radius(): number {
    return this.getXRadius();
  }

  getYRadius(): number {
    return this.getHeight() / 2;
  }

  get_y_radius(): number {
    return this.getYRadius();
  }

  override getArea(): number {
    return Math.PI * this.getXRadius() * this.getYRadius();
  }

  override get_area(): number {
    return this.getArea();
  }
}

export class Arc extends VMobject {
  constructor(readonly radius = 1, readonly startAngle = 0, readonly angle = Math.PI / 2, options: VMobjectOptions = {}) {
    super({ ...options, fill: options.fill ?? null, stroke: withDefault(options.stroke, WHITE), strokeWidth: strokeWidthOption(options), opacity: options.opacity });
    const steps = Math.max(2, Math.ceil(Math.abs(angle) / (Math.PI / 32)));
    this.setPoints(
      Array.from({ length: steps + 1 }, (_, index) => {
        const theta = startAngle + (angle * index) / steps;
        return [Math.cos(theta) * radius, Math.sin(theta) * radius, 0] as const;
      })
    );
  }

  getRadius(): number {
    return this.radius * (Math.abs(this.scaleFactors[0]) + Math.abs(this.scaleFactors[1])) / 2;
  }

  get_radius(): number {
    return this.getRadius();
  }

  getStartAngle(): number {
    return this.startAngle + this.rotation;
  }

  get_start_angle(): number {
    return this.getStartAngle();
  }

  getAngle(): number {
    return this.angle;
  }

  get_angle(): number {
    return this.getAngle();
  }

  getArcCenter(): Point3 {
    return this.transformPoint([0, 0, 0]);
  }

  get_arc_center(): Point3 {
    return this.getArcCenter();
  }
}

export class Angle extends VGroup {
  readonly arc: Arc;
  private readonly value: number;

  constructor(
    readonly line1: Line,
    readonly line2: Line,
    options: VMobjectOptions & { radius?: number; quadrant?: readonly [number, number]; otherAngle?: boolean } = {}
  ) {
    super();
    const vertex = lineIntersection(line1, line2) ?? line1.getStart();
    const q = options.quadrant ?? [1, 1];
    const startAngle = line1.getAngle() + (q[0] < 0 ? Math.PI : 0);
    let endAngle = line2.getAngle() + (q[1] < 0 ? Math.PI : 0);
    let angle = positiveAngle(endAngle - startAngle);
    if (options.otherAngle) angle -= Math.PI * 2;
    this.value = angle;
    this.arc = new Arc(options.radius ?? 0.5, startAngle, angle, options).shift(vertex);
    this.add(this.arc);
  }

  getValue(): number {
    return this.value;
  }

  get_value(): number {
    return this.getValue();
  }
}

export class RightAngle extends VGroup {
  constructor(line1: Line, line2: Line, options: VMobjectOptions & { length?: number; quadrant?: readonly [number, number] } = {}) {
    super();
    const vertex = lineIntersection(line1, line2) ?? line1.getStart();
    const length = options.length ?? 0.35;
    const q = options.quadrant ?? [1, 1];
    const u1 = mul(line1.getUnitVector(), q[0] * length);
    const u2 = mul(line2.getUnitVector(), q[1] * length);
    this.add(
      new VMobject({ ...options, fill: null, stroke: withDefault(options.stroke, WHITE), strokeWidth: strokeWidthOption(options), opacity: options.opacity })
        .setPoints([add(vertex, u1), add(add(vertex, u1), u2), add(vertex, u2)])
    );
  }
}

export class CurveTangentLine extends Line {
  constructor(curve: { pointFromProportion(alpha: number): Point3 }, alpha = 0.5, length = 1, options: VMobjectOptions = {}) {
    const center = curve.pointFromProportion(alpha);
    const before = curve.pointFromProportion(Math.max(0, alpha - 1e-3));
    const after = curve.pointFromProportion(Math.min(1, alpha + 1e-3));
    const angle = Math.atan2(after[1] - before[1], after[0] - before[0]);
    const half: Point3 = [Math.cos(angle) * length / 2, Math.sin(angle) * length / 2, 0];
    super(sub(center, half), add(center, half), options);
  }
}

export class NormalLine extends Line {
  constructor(curve: { pointFromProportion(alpha: number): Point3 }, alpha = 0.5, length = 1, options: VMobjectOptions = {}) {
    const tangent = new CurveTangentLine(curve, alpha, length, options);
    const center = curve.pointFromProportion(alpha);
    const unit = tangent.getUnitVector();
    const normal: Point3 = [-unit[1] * length / 2, unit[0] * length / 2, 0];
    super(sub(center, normal), add(center, normal), options);
  }
}

export class ArcBetweenPoints extends Arc {
  constructor(start: VectorLike, end: VectorLike, angle = Math.PI / 2, options: VMobjectOptions = {}) {
    const s = point(start);
    const e = point(end);
    const chord = distance(s, e);
    const safeAngle = Math.abs(angle) <= 1e-9 ? (angle < 0 ? -1e-9 : 1e-9) : angle;
    const radius = Math.abs(chord / (2 * Math.sin(safeAngle / 2))) || chord / 2;
    const midpoint = lerp(s, e, 0.5);
    const chordAngle = Math.atan2(e[1] - s[1], e[0] - s[0]);
    const centerDistance = chord / (2 * Math.tan(safeAngle / 2));
    const center: Point3 = [
      midpoint[0] - Math.sin(chordAngle) * centerDistance,
      midpoint[1] + Math.cos(chordAngle) * centerDistance,
      midpoint[2]
    ];
    const startAngle = Math.atan2(s[1] - center[1], s[0] - center[0]);
    super(radius, startAngle, safeAngle, options);
    this.shift(center);
  }
}

export class TangentialArc extends ArcBetweenPoints {
  readonly line1: Line;
  readonly line2: Line;
  readonly tangentRadius: number;
  readonly corner: readonly [number, number];
  readonly intersection: Point3;
  readonly tangentPoint1: Point3;
  readonly tangentPoint2: Point3;
  readonly tangentCenter: Point3;

  constructor(line1: Line, line2: Line, radius: number, corner: readonly [number, number] = [1, 1], options: VMobjectOptions = {}) {
    const intersection = lineIntersection(line1, line2);
    if (!intersection) throw new Error("TangentialArc requires intersecting non-parallel lines");
    const direction1 = mul(line1.getUnitVector(), Math.sign(corner[0]) || 1);
    const direction2 = mul(line2.getUnitVector(), Math.sign(corner[1]) || 1);
    const angle = Math.acos(Math.max(-1, Math.min(1, direction1[0] * direction2[0] + direction1[1] * direction2[1] + direction1[2] * direction2[2])));
    if (angle <= 1e-9 || Math.abs(Math.PI - angle) <= 1e-9) throw new Error("TangentialArc requires non-collinear lines");
    const tangentDistance = Math.abs(radius / Math.tan(angle / 2));
    const tangentPoint1 = add(intersection, mul(direction1, tangentDistance));
    const tangentPoint2 = add(intersection, mul(direction2, tangentDistance));
    const orientation = direction1[0] * direction2[1] - direction1[1] * direction2[0];
    const sweep = orientation >= 0 ? angle : -angle;
    super(tangentPoint1, tangentPoint2, sweep, options);
    this.line1 = line1;
    this.line2 = line2;
    this.tangentRadius = radius;
    this.corner = corner;
    this.intersection = intersection;
    this.tangentPoint1 = tangentPoint1;
    this.tangentPoint2 = tangentPoint2;
    this.tangentCenter = this.getArcCenter();
  }

  getTangentPoints(): readonly [Point3, Point3] {
    return [this.tangentPoint1, this.tangentPoint2];
  }

  get_tangent_points(): readonly [Point3, Point3] {
    return this.getTangentPoints();
  }

  getIntersection(): Point3 {
    return this.intersection;
  }

  get_intersection(): Point3 {
    return this.getIntersection();
  }
}

export interface ArcPolygonOptions extends VMobjectOptions {
  angle?: number;
  radius?: number;
  arcConfig?: VMobjectOptions;
  arc_config?: VMobjectOptions;
}

export class ArcPolygon extends VMobject {
  protected readonly arcs: ArcBetweenPoints[];

  constructor(...items: Array<VectorLike | ArcPolygonOptions>) {
    const { vertices, options } = splitArcPolygonArgs(items);
    const arcOptions = { ...options, ...(options.arcConfig ?? options.arc_config ?? {}) };
    const arcs = vertices.map((vertex, index) => {
      const next = vertices[(index + 1) % vertices.length]!;
      const angle = options.radius !== undefined ? arcAngleForRadius(vertex, next, options.radius) : (options.angle ?? Math.PI / 4);
      return new ArcBetweenPoints(vertex, next, angle, arcOptions);
    });
    super({ ...options, fill: withDefault(options.fill, BLUE), stroke: withDefault(options.stroke, WHITE), strokeWidth: strokeWidthOption(options), opacity: options.opacity });
    this.arcs = arcs;
    this.setPoints(joinArcPoints(arcs));
    this.closed = vertices.length > 2;
  }

  getArcs(): ArcBetweenPoints[] {
    return this.arcs.map((arc) => transformedArcCopy(arc, this));
  }

  get_arcs(): ArcBetweenPoints[] {
    return this.getArcs();
  }

  getVertices(): Point3[] {
    return this.arcs.map((arc) => {
      const start = arc.getStart();
      return this.transformPoint(start);
    });
  }

  get_vertices(): Point3[] {
    return this.getVertices();
  }
}

export class ArcPolygonFromArcs extends VMobject {
  protected readonly arcs: Arc[];

  constructor(...items: Array<Arc | VMobjectOptions>) {
    const last = items.at(-1);
    const hasOptions = last !== undefined && !(last instanceof Arc);
    const options = hasOptions ? (last as VMobjectOptions) : {};
    const arcs = (hasOptions ? items.slice(0, -1) : items).filter((item): item is Arc => item instanceof Arc).map((arc) => arc.copy());
    super({ ...options, fill: withDefault(options.fill, BLUE), stroke: withDefault(options.stroke, WHITE), strokeWidth: strokeWidthOption(options), opacity: options.opacity });
    this.arcs = arcs;
    this.setPoints(joinArcPoints(arcs));
    this.closed = arcs.length > 1 && distance(arcs[0]?.getStart() ?? [0, 0, 0], arcs.at(-1)?.getEnd() ?? [1, 0, 0]) <= 1e-6;
  }

  getArcs(): Arc[] {
    return this.arcs.map((arc) => transformedArcCopy(arc, this));
  }

  get_arcs(): Arc[] {
    return this.getArcs();
  }
}

export interface CurvedArrowOptions extends VMobjectOptions {
  angle?: number;
  tipSize?: number;
  tip_size?: number;
}

export class CurvedArrow extends VGroup {
  readonly arc: ArcBetweenPoints;
  readonly tip: Polygon;

  constructor(start: VectorLike = [-1, 0, 0], end: VectorLike = [1, 0, 0], options: CurvedArrowOptions = {}) {
    const arc = new ArcBetweenPoints(start, end, options.angle ?? Math.PI / 2, options);
    const tip = curvedTip(arc, false, options.tipSize ?? options.tip_size ?? 0.18, options);
    super(arc, tip);
    this.arc = arc;
    this.tip = tip;
  }

  getArc(): ArcBetweenPoints {
    return this.arc;
  }

  get_arc(): ArcBetweenPoints {
    return this.getArc();
  }

  getTip(): Polygon {
    return this.tip;
  }

  get_tip(): Polygon {
    return this.getTip();
  }

  getStart(): Point3 {
    return this.arc.getStart();
  }

  get_start(): Point3 {
    return this.getStart();
  }

  getEnd(): Point3 {
    return this.arc.getEnd();
  }

  get_end(): Point3 {
    return this.getEnd();
  }
}

export class CurvedDoubleArrow extends CurvedArrow {
  readonly startTip: Polygon;

  constructor(start: VectorLike = [-1, 0, 0], end: VectorLike = [1, 0, 0], options: CurvedArrowOptions = {}) {
    super(start, end, options);
    this.startTip = curvedTip(this.arc, true, options.tipSize ?? options.tip_size ?? 0.18, options);
    this.add(this.startTip);
  }

  getStartTip(): Polygon {
    return this.startTip;
  }

  get_start_tip(): Polygon {
    return this.getStartTip();
  }
}

export class AnnularSector extends VMobject {
  readonly innerRadius: number;
  readonly outerRadius: number;
  readonly startAngle: number;
  readonly angle: number;

  constructor(innerRadius = 0.5, outerRadius = 1, startAngle = 0, angle = Math.PI / 2, options: VMobjectOptions = {}) {
    super({ ...options, fill: withDefault(options.fill, BLUE), stroke: withDefault(options.stroke, WHITE), strokeWidth: strokeWidthOption(options), opacity: options.opacity });
    this.innerRadius = innerRadius;
    this.outerRadius = outerRadius;
    this.startAngle = startAngle;
    this.angle = angle;
    const steps = Math.max(2, Math.ceil(Math.abs(angle) / (Math.PI / 32)));
    const outer = Array.from({ length: steps + 1 }, (_, index) => {
      const theta = startAngle + (angle * index) / steps;
      return [Math.cos(theta) * outerRadius, Math.sin(theta) * outerRadius, 0] as const;
    });
    const inner = Array.from({ length: steps + 1 }, (_, index) => {
      const theta = startAngle + angle - (angle * index) / steps;
      return [Math.cos(theta) * innerRadius, Math.sin(theta) * innerRadius, 0] as const;
    });
    this.setPoints([...outer, ...inner]);
    this.closed = true;
  }

  getInnerRadius(): number {
    return this.innerRadius * (Math.abs(this.scaleFactors[0]) + Math.abs(this.scaleFactors[1])) / 2;
  }

  get_inner_radius(): number {
    return this.getInnerRadius();
  }

  getOuterRadius(): number {
    return this.outerRadius * (Math.abs(this.scaleFactors[0]) + Math.abs(this.scaleFactors[1])) / 2;
  }

  get_outer_radius(): number {
    return this.getOuterRadius();
  }

  getStartAngle(): number {
    return this.startAngle + this.rotation;
  }

  get_start_angle(): number {
    return this.getStartAngle();
  }

  getAngle(): number {
    return this.angle;
  }

  get_angle(): number {
    return this.getAngle();
  }

  getArea(): number {
    return 0.5 * Math.abs(this.getAngle()) * (this.getOuterRadius() ** 2 - this.getInnerRadius() ** 2);
  }

  get_area(): number {
    return this.getArea();
  }
}

export class Sector extends AnnularSector {
  constructor(outerRadius = 1, startAngle = 0, angle = Math.PI / 2, options: VMobjectOptions = {}) {
    super(0, outerRadius, startAngle, angle, options);
  }
}

export class Annulus extends AnnularSector {
  constructor(innerRadius = 0.5, outerRadius = 1, options: VMobjectOptions = {}) {
    super(innerRadius, outerRadius, 0, Math.PI * 2, options);
  }
}

export class VectorizedPoint extends VMobject {
  constructor(location: VectorLike = [0, 0, 0]) {
    super({ fill: null, stroke: null, strokeWidth: 0, opacity: 0 });
    this.setPoints([location]);
  }

  getLocation(): Point3 {
    return this.getStart();
  }

  get_location(): Point3 {
    return this.getLocation();
  }
}

export class Dot extends Circle {
  constructor(pointLike: VectorLike = [0, 0, 0], radius = 0.08, colorOrOptions: Color | VMobjectOptions = WHITE, options: VMobjectOptions = {}) {
    const style = typeof colorOrOptions === "string" ? { ...options, fill: options.fill ?? colorOrOptions, stroke: options.stroke ?? colorOrOptions } : colorOrOptions;
    super(radius, { ...style, fill: style.fill ?? WHITE, stroke: style.stroke ?? style.fill ?? WHITE, strokeWidth: strokeWidthOption(style, 1) });
    this.moveTo(pointLike);
  }
}

export class AnnotationDot extends Dot {
  constructor(pointLike: VectorLike = [0, 0, 0], radius = 0.13, colorOrOptions: Color | VMobjectOptions = WHITE, options: VMobjectOptions = {}) {
    const style = typeof colorOrOptions === "string"
      ? { ...options, fill: options.fill ?? colorOrOptions, stroke: options.stroke ?? colorOrOptions }
      : colorOrOptions;
    super(pointLike, radius, { strokeWidth: style.strokeWidth ?? style.stroke_width ?? 5, ...style });
  }
}

export interface LabeledDotOptions extends VMobjectOptions {
  point?: VectorLike;
  radius?: number;
  color?: Color;
  labelColor?: Color;
  label_color?: Color;
  fontSize?: number;
  font_size?: number;
  buff?: number;
}

export class LabeledDot extends VGroup {
  readonly dot: Dot;
  readonly label: Text;
  readonly buff: number;

  constructor(label: string | Text = "", options: LabeledDotOptions = {}) {
    const text = typeof label === "string" ? new Text(label, { fontSize: options.fontSize ?? options.font_size ?? 24, color: options.labelColor ?? options.label_color ?? WHITE }) : label;
    const radius = options.radius ?? Math.max(0.2, Math.max(text.getWidth(), text.getHeight()) / 2 + (options.buff ?? 0.1));
    const dot = new Dot(options.point ?? [0, 0, 0], radius, {
      ...options,
      fill: options.fill ?? options.color ?? BLUE,
      stroke: options.stroke ?? options.color ?? BLUE
    });
    text.moveTo(dot.getCenter()).setZIndex(dot.zIndex + 1);
    super(dot, text);
    this.dot = dot;
    this.label = text;
    this.buff = options.buff ?? 0.1;
  }

  getDot(): Dot {
    return this.dot;
  }

  get_dot(): Dot {
    return this.getDot();
  }

  getLabel(): Text {
    return this.label;
  }

  get_label(): Text {
    return this.getLabel();
  }

  getBuff(): number {
    return this.buff;
  }

  get_buff(): number {
    return this.getBuff();
  }

  getRadius(): number {
    return this.dot.getRadius();
  }

  get_radius(): number {
    return this.getRadius();
  }
}

export interface AxesOptions {
  xLength?: number;
  x_length?: number;
  yLength?: number;
  y_length?: number;
  axisConfig?: VMobjectOptions;
  axis_config?: VMobjectOptions;
  xAxisConfig?: VMobjectOptions;
  x_axis_config?: VMobjectOptions;
  yAxisConfig?: VMobjectOptions;
  y_axis_config?: VMobjectOptions;
  tickSize?: number;
  tick_size?: number;
  includeTicks?: boolean;
  include_ticks?: boolean;
}

interface AxesGraph extends VMobject {
  underlyingFunction?: (x: number) => number;
}

export class Axes extends CoordinateSystem {
  readonly xRange: readonly [number, number, number];
  readonly yRange: readonly [number, number, number];
  readonly xLength: number;
  readonly yLength: number;
  readonly axesOptions: AxesOptions;
  private readonly xAxis: Line;
  private readonly yAxis: Line;

  constructor(xRange?: readonly [number, number, number], yRange?: readonly [number, number, number], options?: AxesOptions);
  constructor(xRange?: readonly [number, number, number], options?: AxesOptions);
  constructor(xRange: readonly [number, number, number] = [-6, 6, 1], yRangeOrOptions: readonly [number, number, number] | AxesOptions = [-4, 4, 1], options: AxesOptions = {}) {
    super();
    const yRange: readonly [number, number, number] = isAxesRange(yRangeOrOptions) ? yRangeOrOptions : [-4, 4, 1];
    const settings = isAxesRange(yRangeOrOptions) ? options : yRangeOrOptions;
    this.xRange = xRange;
    this.yRange = yRange;
    this.axesOptions = { ...settings };
    this.xLength = settings.xLength ?? settings.x_length ?? xRange[1] - xRange[0];
    this.yLength = settings.yLength ?? settings.y_length ?? yRange[1] - yRange[0];
    this.xAxis = new Line(this.coordsToPoint(xRange[0], 0), this.coordsToPoint(xRange[1], 0), this.axisStyle(settings.xAxisConfig ?? settings.x_axis_config));
    this.yAxis = new Line(this.coordsToPoint(0, yRange[0]), this.coordsToPoint(0, yRange[1]), this.axisStyle(settings.yAxisConfig ?? settings.y_axis_config));
    this.add(this.xAxis, this.yAxis);
    if (settings.includeTicks ?? settings.include_ticks ?? true) {
      for (const x of axesRangeValues(xRange)) {
        if (Math.abs(x) > 1e-9) this.add(this.getXTick(x));
      }
      for (const y of axesRangeValues(yRange)) {
        if (Math.abs(y) > 1e-9) this.add(this.getYTick(y));
      }
    }
  }

  coordsToPoint(x: number | VectorLike, y = 0): Point3 {
    const coords = typeof x === "number" ? [x, y, 0] as const : point(x);
    return this.coordinatePointToWorld([coords[0] * this.getXUnitSize(), coords[1] * this.getYUnitSize(), coords[2]]);
  }

  coords_to_point(x: number | VectorLike, y = 0): Point3 {
    return this.coordsToPoint(x, y);
  }

  c2p(x: number | VectorLike, y = 0): Point3 {
    return this.coordsToPoint(x, y);
  }

  pointToCoords(pointLike: VectorLike): [number, number] {
    const local = this.worldPointToCoordinateLocal(pointLike);
    return [local[0] / this.getXUnitSize(), local[1] / this.getYUnitSize()];
  }

  point_to_coords(pointLike: VectorLike): [number, number] {
    return this.pointToCoords(pointLike);
  }

  p2c(pointLike: VectorLike): [number, number] {
    return this.pointToCoords(pointLike);
  }

  getOrigin(): Point3 {
    return this.coordsToPoint(0, 0);
  }

  get_origin(): Point3 {
    return this.getOrigin();
  }

  getXUnitSize(): number {
    const span = this.xRange[1] - this.xRange[0];
    return Math.abs(span) <= 1e-12 ? 1 : this.xLength / span;
  }

  get_x_unit_size(): number {
    return this.getXUnitSize();
  }

  getYUnitSize(): number {
    const span = this.yRange[1] - this.yRange[0];
    return Math.abs(span) <= 1e-12 ? 1 : this.yLength / span;
  }

  get_y_unit_size(): number {
    return this.getYUnitSize();
  }

  getXRange(): readonly [number, number, number] {
    return this.xRange;
  }

  get_x_range(): readonly [number, number, number] {
    return this.getXRange();
  }

  getYRange(): readonly [number, number, number] {
    return this.yRange;
  }

  get_y_range(): readonly [number, number, number] {
    return this.getYRange();
  }

  getAxesOptions(): AxesOptions {
    return { ...this.axesOptions };
  }

  get_axes_options(): AxesOptions {
    return this.getAxesOptions();
  }

  getXLength(): number {
    return this.xLength;
  }

  get_x_length(): number {
    return this.getXLength();
  }

  getYLength(): number {
    return this.yLength;
  }

  get_y_length(): number {
    return this.getYLength();
  }

  getAxisConfig(): VMobjectOptions {
    return { ...(this.axesOptions.axisConfig ?? this.axesOptions.axis_config ?? {}) };
  }

  get_axis_config(): VMobjectOptions {
    return this.getAxisConfig();
  }

  getXAxisConfig(): VMobjectOptions {
    return {
      ...(this.axesOptions.axisConfig ?? this.axesOptions.axis_config ?? {}),
      ...(this.axesOptions.xAxisConfig ?? this.axesOptions.x_axis_config ?? {})
    };
  }

  get_x_axis_config(): VMobjectOptions {
    return this.getXAxisConfig();
  }

  getYAxisConfig(): VMobjectOptions {
    return {
      ...(this.axesOptions.axisConfig ?? this.axesOptions.axis_config ?? {}),
      ...(this.axesOptions.yAxisConfig ?? this.axesOptions.y_axis_config ?? {})
    };
  }

  get_y_axis_config(): VMobjectOptions {
    return this.getYAxisConfig();
  }

  getXValues(): number[] {
    return axesRangeValues(this.xRange);
  }

  get_x_values(): number[] {
    return this.getXValues();
  }

  getYValues(): number[] {
    return axesRangeValues(this.yRange);
  }

  get_y_values(): number[] {
    return this.getYValues();
  }

  getTickSize(): number {
    return this.axesOptions.tickSize ?? this.axesOptions.tick_size ?? 0.16;
  }

  get_tick_size(): number {
    return this.getTickSize();
  }

  getXAxis(): Line {
    return this.xAxis.copy() as Line;
  }

  get_x_axis(): Line {
    return this.getXAxis();
  }

  getYAxis(): Line {
    return this.yAxis.copy() as Line;
  }

  get_y_axis(): Line {
    return this.getYAxis();
  }

  getAxes(): VGroup {
    return new VGroup(this.getXAxis(), this.getYAxis());
  }

  get_axes(): VGroup {
    return this.getAxes();
  }

  getAxis(index: 0 | 1): Line {
    return index === 0 ? this.getXAxis() : this.getYAxis();
  }

  get_axis(index: 0 | 1): Line {
    return this.getAxis(index);
  }

  getXTicks(values: readonly number[] = this.getXValues()): VGroup {
    return new VGroup(...values.filter((value) => Math.abs(value) > 1e-9).map((value) => this.getXTick(value)));
  }

  get_x_ticks(values: readonly number[] = this.getXValues()): VGroup {
    return this.getXTicks(values);
  }

  getYTicks(values: readonly number[] = this.getYValues()): VGroup {
    return new VGroup(...values.filter((value) => Math.abs(value) > 1e-9).map((value) => this.getYTick(value)));
  }

  get_y_ticks(values: readonly number[] = this.getYValues()): VGroup {
    return this.getYTicks(values);
  }

  getTicks(): VGroup;
  getTicks(xValues: readonly number[], yValues?: readonly number[]): VGroup;
  getTicks(xValues: readonly number[] = this.getXValues(), yValues: readonly number[] = this.getYValues()): VGroup {
    return new VGroup(...this.getXTicks(xValues).submobjects, ...this.getYTicks(yValues).submobjects);
  }

  get_ticks(xValues: readonly number[] = this.getXValues(), yValues: readonly number[] = this.getYValues()): VGroup {
    return this.getTicks(xValues, yValues);
  }

  getXTick(value: number): Line {
    const point = this.coordsToPoint(value, 0);
    const size = this.getTickSize();
    return new Line([point[0], -size / 2, 0], [point[0], size / 2, 0], { strokeWidth: 2 });
  }

  get_x_tick(value: number): Line {
    return this.getXTick(value);
  }

  getYTick(value: number): Line {
    const point = this.coordsToPoint(0, value);
    const size = this.getTickSize();
    return new Line([-size / 2, point[1], 0], [size / 2, point[1], 0], { strokeWidth: 2 });
  }

  get_y_tick(value: number): Line {
    return this.getYTick(value);
  }

  getXAxisLabel(label: string | Text = "x", direction: VectorLike = [1, 0, 0], buff = 0.25): Text {
    const text = typeof label === "string" ? new Text(label, { fontSize: 28 }) : label;
    text.nextTo(this.coordsToPoint(this.xRange[1], 0), direction, buff);
    return text;
  }

  get_x_axis_label(label: string | Text = "x", direction: VectorLike = [1, 0, 0], buff = 0.25): Text {
    return this.getXAxisLabel(label, direction, buff);
  }

  getXAxisLabelPosition(direction: VectorLike = [1, 0, 0], buff = 0.25): Point3 {
    const anchor = this.coordsToPoint(this.xRange[1], 0);
    return [anchor[0] + direction[0] * buff, anchor[1] + direction[1] * buff, anchor[2] + (direction[2] ?? 0) * buff];
  }

  get_x_axis_label_position(direction: VectorLike = [1, 0, 0], buff = 0.25): Point3 {
    return this.getXAxisLabelPosition(direction, buff);
  }

  getYAxisLabel(label: string | Text = "y", direction: VectorLike = [0, 1, 0], buff = 0.25): Text {
    const text = typeof label === "string" ? new Text(label, { fontSize: 28 }) : label;
    text.nextTo(this.coordsToPoint(0, this.yRange[1]), direction, buff);
    return text;
  }

  get_y_axis_label(label: string | Text = "y", direction: VectorLike = [0, 1, 0], buff = 0.25): Text {
    return this.getYAxisLabel(label, direction, buff);
  }

  getYAxisLabelPosition(direction: VectorLike = [0, 1, 0], buff = 0.25): Point3 {
    const anchor = this.coordsToPoint(0, this.yRange[1]);
    return [anchor[0] + direction[0] * buff, anchor[1] + direction[1] * buff, anchor[2] + (direction[2] ?? 0) * buff];
  }

  get_y_axis_label_position(direction: VectorLike = [0, 1, 0], buff = 0.25): Point3 {
    return this.getYAxisLabelPosition(direction, buff);
  }

  getAxisLabels(xLabel: string | Text = "x", yLabel: string | Text = "y"): VGroup {
    return new VGroup(this.getXAxisLabel(xLabel), this.getYAxisLabel(yLabel));
  }

  get_axis_labels(xLabel: string | Text = "x", yLabel: string | Text = "y"): VGroup {
    return this.getAxisLabels(xLabel, yLabel);
  }

  plot(fn: (x: number) => number, options: VMobjectOptions = {}): VMobject {
    const [min, max] = this.xRange;
    const samples = 160;
    const graph = new VMobject({ stroke: withDefault(options.stroke, BLUE), strokeWidth: strokeWidthOption(options), fill: options.fill, opacity: options.opacity }) as AxesGraph;
    graph.setPoints(
      Array.from({ length: samples }, (_, index) => {
        const x = min + (index / (samples - 1)) * (max - min);
        return this.coordsToPoint(x, fn(x));
      })
    );
    graph.underlyingFunction = fn;
    return graph;
  }

  getGraph(fn: (x: number) => number, options: VMobjectOptions = {}): VMobject {
    return this.plot(fn, options);
  }

  get_graph(fn: (x: number) => number, options: VMobjectOptions = {}): VMobject {
    return this.getGraph(fn, options);
  }

  inputToGraphPoint(x: number, graph: VMobject): Point3 {
    const plotted = graph as AxesGraph;
    if (plotted.underlyingFunction) return this.coordsToPoint(x, plotted.underlyingFunction(x));
    if (graph.points.length === 0) return this.coordsToPoint(x, 0);
    return graph.points.reduce((nearest, candidate) => (Math.abs(this.pointToCoords(candidate)[0] - x) < Math.abs(this.pointToCoords(nearest)[0] - x) ? candidate : nearest), graph.points[0]!);
  }

  input_to_graph_point(x: number, graph: VMobject): Point3 {
    return this.inputToGraphPoint(x, graph);
  }

  i2gp(x: number, graph: VMobject): Point3 {
    return this.inputToGraphPoint(x, graph);
  }

  inputToGraphCoords(x: number, graph: VMobject): [number, number] {
    return this.pointToCoords(this.inputToGraphPoint(x, graph));
  }

  input_to_graph_coords(x: number, graph: VMobject): [number, number] {
    return this.inputToGraphCoords(x, graph);
  }

  getGraphPointFromX(x: number, graph: VMobject): Point3 {
    return this.inputToGraphPoint(x, graph);
  }

  get_graph_point_from_x(x: number, graph: VMobject): Point3 {
    return this.getGraphPointFromX(x, graph);
  }

  getYValue(x: number, graph: VMobject): number {
    return this.inputToGraphCoords(x, graph)[1];
  }

  get_y_value(x: number, graph: VMobject): number {
    return this.getYValue(x, graph);
  }

  getYValueFromGraph(x: number, graph: VMobject): number {
    return this.getYValue(x, graph);
  }

  get_y_value_from_graph(x: number, graph: VMobject): number {
    return this.getYValueFromGraph(x, graph);
  }

  getXValue(pointLike: VectorLike): number {
    return this.pointToCoords(pointLike)[0];
  }

  get_x_value(pointLike: VectorLike): number {
    return this.getXValue(pointLike);
  }

  getGraphYCoordinate(x: number, graph: VMobject): number {
    return this.getYValue(x, graph);
  }

  get_graph_y_coordinate(x: number, graph: VMobject): number {
    return this.getGraphYCoordinate(x, graph);
  }

  private axisStyle(config: VMobjectOptions | undefined): VMobjectOptions {
    return { stroke: WHITE, strokeWidth: 4, ...(this.axesOptions.axisConfig ?? this.axesOptions.axis_config), ...config };
  }
}

function isAxesRange(value: readonly [number, number, number] | AxesOptions): value is readonly [number, number, number] {
  return Array.isArray(value) && value.length >= 3 && value.every((entry) => typeof entry === "number");
}

function axesRangeValues(range: readonly [number, number, number]): number[] {
  const values: number[] = [];
  for (let value = range[0]; value <= range[1]; value += range[2]) values.push(Number(value.toFixed(8)));
  return values;
}

function positiveAngle(angle: number): number {
  const tau = Math.PI * 2;
  return ((angle % tau) + tau) % tau;
}

function lineIntersection(line1: Line, line2: Line): Point3 | undefined {
  const p = line1.getStart();
  const r = line1.getVector();
  const q = line2.getStart();
  const s = line2.getVector();
  const cross = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(cross) <= 1e-12) return undefined;
  const qp = sub(q, p);
  const t = (qp[0] * s[1] - qp[1] * s[0]) / cross;
  return [p[0] + t * r[0], p[1] + t * r[1], p[2] + t * r[2]];
}

function cubicPoint(start: Point3, control1: Point3, control2: Point3, end: Point3, alpha: number): Point3 {
  const beta = 1 - alpha;
  return [
    beta ** 3 * start[0] + 3 * beta ** 2 * alpha * control1[0] + 3 * beta * alpha ** 2 * control2[0] + alpha ** 3 * end[0],
    beta ** 3 * start[1] + 3 * beta ** 2 * alpha * control1[1] + 3 * beta * alpha ** 2 * control2[1] + alpha ** 3 * end[1],
    beta ** 3 * start[2] + 3 * beta ** 2 * alpha * control1[2] + 3 * beta * alpha ** 2 * control2[2] + alpha ** 3 * end[2]
  ];
}

function regularPolygonPoints(n: number, radius: number, startAngle: number): Point3[] {
  const count = Math.max(3, Math.floor(n));
  return Array.from({ length: count }, (_, index) => {
    const angle = startAngle + (index * Math.PI * 2) / count;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius, 0];
  });
}

function convexHull2D(points: readonly Point3[], tolerance: number): Point3[] {
  const sorted = [...points]
    .sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])
    .filter((candidate, index, items) => {
      const previous = items[index - 1];
      return previous === undefined || distance(candidate, previous) > tolerance;
    });
  if (sorted.length <= 2) return sorted;

  const cross2D = (origin: Point3, a: Point3, b: Point3): number =>
    (a[0] - origin[0]) * (b[1] - origin[1]) - (a[1] - origin[1]) * (b[0] - origin[0]);
  const buildHalf = (items: readonly Point3[]): Point3[] => {
    const half: Point3[] = [];
    for (const candidate of items) {
      while (half.length >= 2 && cross2D(half.at(-2)!, half.at(-1)!, candidate) <= tolerance) half.pop();
      half.push(candidate);
    }
    return half;
  };

  const lower = buildHalf(sorted);
  const upper = buildHalf([...sorted].reverse());
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

function normalizeVertexGroups(vertices: readonly VectorLike[] | readonly (readonly VectorLike[])[]): Point3[][] {
  if (vertices.length === 0) return [];
  const first = vertices[0] as readonly unknown[];
  if (typeof first[0] === "number") return [(vertices as readonly VectorLike[]).map(point)];
  return (vertices as readonly (readonly VectorLike[])[]).map((group) => group.map(point));
}

function splitArcPolygonArgs(items: readonly (VectorLike | ArcPolygonOptions)[]): { vertices: Point3[]; options: ArcPolygonOptions } {
  const last = items.at(-1);
  const hasOptions = last !== undefined && !Array.isArray(last);
  return {
    vertices: (hasOptions ? items.slice(0, -1) : items).filter((item): item is VectorLike => Array.isArray(item)).map(point),
    options: hasOptions ? (last as ArcPolygonOptions) : {}
  };
}

function arcAngleForRadius(start: VectorLike, end: VectorLike, radius: number): number {
  const ratio = Math.min(1, distance(start, end) / Math.max(2 * Math.abs(radius), 1e-12));
  return Math.sign(radius || 1) * 2 * Math.asin(ratio);
}

function joinArcPoints(arcs: readonly Arc[]): Point3[] {
  const points: Point3[] = [];
  for (const arc of arcs) {
    const rendered = arc.toRenderCommands().find((command) => command.type === "path");
    if (rendered?.type !== "path") continue;
    points.push(...rendered.points.slice(points.length > 0 ? 1 : 0));
  }
  return points;
}

function transformedArcCopy<T extends Arc>(arc: T, owner: VMobject): T {
  return arc.copy().scale(owner.scaleFactors, [0, 0, 0]).rotate(owner.rotation, [0, 0, 0]).shift(owner.position);
}

function curvedTip(arc: ArcBetweenPoints, atStart: boolean, size: number, options: VMobjectOptions): Polygon {
  const points = arc.toRenderCommands().find((command) => command.type === "path");
  const path = points?.type === "path" ? points.points : [];
  const tipPoint = atStart ? path[0] ?? arc.getStart() : path.at(-1) ?? arc.getEnd();
  const neighbor = atStart ? path[1] ?? arc.pointFromProportion(0.01) : path.at(-2) ?? arc.pointFromProportion(0.99);
  const angle = Math.atan2(tipPoint[1] - neighbor[1], tipPoint[0] - neighbor[0]);
  const left: Point3 = [tipPoint[0] - Math.cos(angle - Math.PI / 6) * size, tipPoint[1] - Math.sin(angle - Math.PI / 6) * size, tipPoint[2]];
  const right: Point3 = [tipPoint[0] - Math.cos(angle + Math.PI / 6) * size, tipPoint[1] - Math.sin(angle + Math.PI / 6) * size, tipPoint[2]];
  return new Polygon([tipPoint, left, right], {
    fill: withDefault(options.stroke, WHITE),
    stroke: withDefault(options.stroke, WHITE),
    strokeWidth: strokeWidthOption(options, 1),
    opacity: options.opacity
  });
}

function tipPointOf(tip: VMobject): Point3 {
  const candidate = tip as VMobject & { getTipPoint?: () => Point3; get_tip_point?: () => Point3 };
  if (candidate.getTipPoint) return candidate.getTipPoint();
  if (candidate.get_tip_point) return candidate.get_tip_point();
  const points = tip.getAllPoints();
  return points[0] ?? tip.getCenter();
}
