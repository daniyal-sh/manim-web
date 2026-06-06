import { Arrow, Line } from "./shapes.js";
import { BLUE, RED, YELLOW, colorGradient, type Color } from "./color.js";
import { VGroup, VMobject, type VMobjectOptions } from "./vmobject.js";
import type { Mobject } from "./mobject.js";
import { add, distance, mul, norm, ORIGIN, point, RIGHT, type Point3, type VectorLike } from "./vector.js";

export interface VectorFieldOptions extends VMobjectOptions {
  xRange?: readonly [number, number, number];
  x_range?: readonly [number, number, number];
  yRange?: readonly [number, number, number];
  y_range?: readonly [number, number, number];
  scale?: number;
  minMagnitude?: number;
  min_magnitude?: number;
  maxMagnitude?: number;
  max_magnitude?: number;
  lengthFunc?: (magnitude: number) => number;
  length_func?: (magnitude: number) => number;
  colors?: readonly Color[];
  color?: Color;
  minColorSchemeValue?: number;
  min_color_scheme_value?: number;
  maxColorSchemeValue?: number;
  max_color_scheme_value?: number;
}

export class VectorField extends VGroup {
  readonly vectors: Arrow[] = [];
  readonly samplePoints: Point3[] = [];

  constructor(
    readonly field: (point: Point3) => VectorLike,
    readonly options: VectorFieldOptions = {}
  ) {
    super();
    this.populateVectors();
  }

  getField(): (point: Point3) => VectorLike {
    return this.field;
  }

  get_field(): (point: Point3) => VectorLike {
    return this.getField();
  }

  getXRange(): readonly [number, number, number] {
    return this.options.xRange ?? this.options.x_range ?? [-4, 4, 1];
  }

  get_x_range(): readonly [number, number, number] {
    return this.getXRange();
  }

  getYRange(): readonly [number, number, number] {
    return this.options.yRange ?? this.options.y_range ?? [-3, 3, 1];
  }

  get_y_range(): readonly [number, number, number] {
    return this.getYRange();
  }

  getSamplePoints(): Point3[] {
    return this.samplePoints.map(point);
  }

  get_sample_points(): Point3[] {
    return this.getSamplePoints();
  }

  getVectorStarts(): Point3[] {
    return this.getSamplePoints();
  }

  get_vector_starts(): Point3[] {
    return this.getVectorStarts();
  }

  getVectorEnds(): Point3[] {
    return this.vectors.map((vector) => vector.getEnd());
  }

  get_vector_ends(): Point3[] {
    return this.getVectorEnds();
  }

  getVectorCount(): number {
    return this.vectors.length;
  }

  get_vector_count(): number {
    return this.getVectorCount();
  }

  getVectorByIndex(index: number): Arrow | undefined {
    return this.vectors[index - 1];
  }

  get_vector_by_index(index: number): Arrow | undefined {
    return this.getVectorByIndex(index);
  }

  getVectorNearPoint(pointLike: VectorLike): Arrow | undefined {
    const target = point(pointLike);
    let best: Arrow | undefined;
    let bestDistance = Infinity;
    this.vectors.forEach((vector, index) => {
      const start = this.samplePoints[index];
      if (!start) return;
      const value = distance(start, target);
      if (value < bestDistance) {
        best = vector;
        bestDistance = value;
      }
    });
    return best;
  }

  get_vector_near_point(pointLike: VectorLike): Arrow | undefined {
    return this.getVectorNearPoint(pointLike);
  }

  setVectorStyle(options: VMobjectOptions & Pick<VectorFieldOptions, "colors" | "color" | "minColorSchemeValue" | "min_color_scheme_value" | "maxColorSchemeValue" | "max_color_scheme_value">): this {
    Object.assign(this.options, options);
    if (options.stroke_width !== undefined) this.options.strokeWidth = options.stroke_width;
    if (options.strokeWidth !== undefined) this.options.stroke_width = options.strokeWidth;
    if (options.fill_opacity !== undefined) this.options.fillOpacity = options.fill_opacity;
    if (options.stroke_opacity !== undefined) this.options.strokeOpacity = options.stroke_opacity;
    this.rebuildVectors();
    return this;
  }

  set_vector_style(options: VMobjectOptions & Pick<VectorFieldOptions, "colors" | "color" | "minColorSchemeValue" | "min_color_scheme_value" | "maxColorSchemeValue" | "max_color_scheme_value">): this {
    return this.setVectorStyle(options);
  }

  setVectorLengthFunction(lengthFunc: (magnitude: number) => number): this {
    this.options.lengthFunc = lengthFunc;
    this.options.length_func = lengthFunc;
    this.rebuildVectors();
    return this;
  }

  set_vector_length_function(lengthFunc: (magnitude: number) => number): this {
    return this.setVectorLengthFunction(lengthFunc);
  }

  setVectorColorScheme(colors: readonly Color[], min?: number, max?: number): this {
    this.options.colors = colors;
    if (min !== undefined) {
      this.options.minColorSchemeValue = min;
      this.options.min_color_scheme_value = min;
    }
    if (max !== undefined) {
      this.options.maxColorSchemeValue = max;
      this.options.max_color_scheme_value = max;
    }
    this.rebuildVectors();
    return this;
  }

  set_vector_color_scheme(colors: readonly Color[], min?: number, max?: number): this {
    return this.setVectorColorScheme(colors, min, max);
  }

  getVector(pointLike: VectorLike): Point3 {
    const raw = this.getRawVector(pointLike);
    const magnitude = norm(raw);
    if (magnitude <= 1e-12) return [0, 0, 0];
    const min = this.options.minMagnitude ?? this.options.min_magnitude ?? 0;
    const max = this.options.maxMagnitude ?? this.options.max_magnitude ?? Infinity;
    const clamped = Math.min(max, Math.max(min, magnitude));
    const scaledMagnitude = (this.options.lengthFunc ?? this.options.length_func)?.(clamped) ?? clamped * (this.options.scale ?? 0.35);
    return mul(raw, scaledMagnitude / magnitude);
  }

  get_vector(pointLike: VectorLike): Point3 {
    return this.getVector(pointLike);
  }

  getVectorMagnitude(pointLike: VectorLike): number {
    return norm(this.getRawVector(pointLike));
  }

  get_vector_magnitude(pointLike: VectorLike): number {
    return this.getVectorMagnitude(pointLike);
  }

  getRawVector(pointLike: VectorLike): Point3 {
    return point(this.field(point(pointLike)));
  }

  get_raw_vector(pointLike: VectorLike): Point3 {
    return this.getRawVector(pointLike);
  }

  getVectors(): Arrow[] {
    return [...this.vectors];
  }

  get_vectors(): Arrow[] {
    return this.getVectors();
  }

  getVectorAt(pointLike: VectorLike): Arrow {
    const start = point(pointLike);
    const vector = this.getVector(start);
    return new Arrow(start, add(start, vector), this.vectorStyleAt(start));
  }

  get_vector_at(pointLike: VectorLike): Arrow {
    return this.getVectorAt(pointLike);
  }

  regenerateVectors(options: Partial<VectorFieldOptions> = {}): this {
    Object.assign(this.options, options);
    if (options.x_range !== undefined) this.options.xRange = options.x_range;
    if (options.xRange !== undefined) this.options.x_range = options.xRange;
    if (options.y_range !== undefined) this.options.yRange = options.y_range;
    if (options.yRange !== undefined) this.options.y_range = options.yRange;
    if (options.stroke_width !== undefined) this.options.strokeWidth = options.stroke_width;
    if (options.strokeWidth !== undefined) this.options.stroke_width = options.strokeWidth;
    this.clear();
    this.samplePoints.length = 0;
    this.vectors.length = 0;
    this.populateVectors();
    return this;
  }

  regenerate_vectors(options: Partial<VectorFieldOptions> = {}): this {
    return this.regenerateVectors(options);
  }

  getColor(): Color;
  getColor(pointLike: VectorLike): Color;
  getColor(pointLike?: VectorLike): Color {
    if (pointLike === undefined) return super.getColor();
    const colors = this.options.colors ?? [BLUE, YELLOW, RED];
    const magnitude = norm(this.getRawVector(pointLike));
    const min = this.options.minColorSchemeValue ?? this.options.min_color_scheme_value ?? 0;
    const max = this.options.maxColorSchemeValue ?? this.options.max_color_scheme_value ?? Math.max(1, magnitude);
    const alpha = Math.max(0, Math.min(1, (magnitude - min) / Math.max(1e-12, max - min)));
    return colorGradient(colors, 101)[Math.round(alpha * 100)]!;
  }

  get_color(): Color;
  get_color(pointLike: VectorLike): Color;
  get_color(pointLike?: VectorLike): Color {
    if (pointLike === undefined) return super.get_color();
    return this.getColor(pointLike);
  }

  nudge(mobject: Mobject, dt = 1): Mobject {
    const vector = this.getRawVector(mobject.getCenter());
    return mobject.shift([vector[0] * dt, vector[1] * dt, vector[2] * dt]);
  }

  getNudgeUpdater(speed = 1): (mobject: Mobject, dt: number) => void {
    return (mobject, dt) => {
      this.nudge(mobject, dt * speed);
    };
  }

  get_nudge_updater(speed = 1): (mobject: Mobject, dt: number) => void {
    return this.getNudgeUpdater(speed);
  }

  private vectorStyleAt(pointLike: VectorLike): VMobjectOptions {
    return {
      stroke: this.options.stroke ?? this.options.color ?? this.getColor(pointLike),
      strokeWidth: this.options.strokeWidth ?? this.options.stroke_width,
      opacity: this.options.opacity
    };
  }

  private populateVectors(): void {
    const xRange = this.getXRange();
    const yRange = this.getYRange();
    for (let x = xRange[0]; x <= xRange[1] + 1e-9; x += xRange[2]) {
      for (let y = yRange[0]; y <= yRange[1] + 1e-9; y += yRange[2]) {
        const start: Point3 = [x, y, 0];
        const vector = this.getVector(start);
        const arrow = new Arrow(start, add(start, vector), this.vectorStyleAt(start));
        this.samplePoints.push(start);
        this.vectors.push(arrow);
        this.add(arrow);
      }
    }
  }

  private rebuildVectors(): void {
    this.clear();
    this.vectors.length = 0;
    for (const start of this.samplePoints) {
      const vector = this.getVector(start);
      const arrow = new Arrow(start, add(start, vector), this.vectorStyleAt(start));
      this.vectors.push(arrow);
      this.add(arrow);
    }
  }
}

export class ArrowVectorField extends VectorField {}

export interface StreamLineOptions extends VMobjectOptions {
  starts?: readonly Point3[];
  xRange?: readonly [number, number, number];
  x_range?: readonly [number, number, number];
  yRange?: readonly [number, number, number];
  y_range?: readonly [number, number, number];
  padding?: number;
  step?: number;
  dt?: number;
  steps?: number;
  maxTime?: number;
  max_time?: number;
  integrationMethod?: "euler" | "rk4";
  integration_method?: "euler" | "rk4";
  flowDirection?: "forward" | "backward" | "both";
  flow_direction?: "forward" | "backward" | "both";
  color?: Color;
  colors?: readonly Color[];
}

export class StreamLines extends VGroup {
  readonly lines: VMobject[] = [];

  constructor(
    readonly field: (point: Point3) => VectorLike,
    readonly options: StreamLineOptions = {}
  ) {
    super();
    const starts = options.starts ?? streamStartGrid(options);
    for (const start of starts) {
      const line = this.createStreamLine(start);
      this.lines.push(line);
      this.add(line);
    }
  }

  getField(): (point: Point3) => VectorLike {
    return this.field;
  }

  get_field(): (point: Point3) => VectorLike {
    return this.getField();
  }

  getXRange(): readonly [number, number, number] {
    return this.options.xRange ?? this.options.x_range ?? [-2, 2, 1];
  }

  get_x_range(): readonly [number, number, number] {
    return this.getXRange();
  }

  getYRange(): readonly [number, number, number] {
    return this.options.yRange ?? this.options.y_range ?? [-1, 1, 1];
  }

  get_y_range(): readonly [number, number, number] {
    return this.getYRange();
  }

  getStartPoints(): Point3[] {
    return (this.options.starts ?? streamStartGrid(this.options)).map(point);
  }

  get_start_points(): Point3[] {
    return this.getStartPoints();
  }

  getLineCount(): number {
    return this.lines.length;
  }

  get_line_count(): number {
    return this.getLineCount();
  }

  getLine(index: number): VMobject | undefined {
    return this.lines[index - 1];
  }

  get_line(index: number): VMobject | undefined {
    return this.getLine(index);
  }

  getIntegrationMethod(): "euler" | "rk4" {
    return this.options.integrationMethod ?? this.options.integration_method ?? "rk4";
  }

  get_integration_method(): "euler" | "rk4" {
    return this.getIntegrationMethod();
  }

  getFlowDirection(): "forward" | "backward" | "both" {
    return this.options.flowDirection ?? this.options.flow_direction ?? "forward";
  }

  get_flow_direction(): "forward" | "backward" | "both" {
    return this.getFlowDirection();
  }

  getStepSize(): number {
    return this.options.dt ?? this.options.step ?? 0.1;
  }

  get_step_size(): number {
    return this.getStepSize();
  }

  createStreamLine(start: Point3): VMobject {
    const direction = this.options.flowDirection ?? this.options.flow_direction ?? "forward";
    const forward = direction === "backward" ? [] : this.integrate(start, 1);
    const backward = direction === "forward" ? [] : this.integrate(start, -1).reverse();
    const points = direction === "both" ? [...backward.slice(0, -1), ...forward] : direction === "backward" ? backward : forward;
    return new VMobject({ stroke: this.options.stroke ?? this.options.color ?? "#58c4dd", strokeWidth: this.options.strokeWidth ?? this.options.stroke_width ?? 2, opacity: this.options.opacity }).setPoints(points);
  }

  createStreamLineFromPoint(start: VectorLike): VMobject {
    return this.createStreamLine(point(start));
  }

  create_stream_line_from_point(start: VectorLike): VMobject {
    return this.createStreamLineFromPoint(start);
  }

  getStreamLines(): VMobject[] {
    return [...this.lines];
  }

  get_stream_lines(): VMobject[] {
    return this.getStreamLines();
  }

  getStreamLineLengths(): number[] {
    return this.lines.map((line) => pathLength(line.points));
  }

  get_stream_line_lengths(): number[] {
    return this.getStreamLineLengths();
  }

  getStreamLineLength(index: number): number {
    const line = this.getLine(index);
    return line ? pathLength(line.points) : 0;
  }

  get_stream_line_length(index: number): number {
    return this.getStreamLineLength(index);
  }

  makeStreamLines(): this {
    this.clear();
    this.lines.length = 0;
    for (const start of this.getStartPoints()) {
      const line = this.createStreamLine(start);
      this.lines.push(line);
      this.add(line);
    }
    return this;
  }

  make_stream_lines(): this {
    return this.makeStreamLines();
  }

  regenerateStreamLines(options: Partial<StreamLineOptions> = {}): this {
    Object.assign(this.options, options);
    if (options.x_range !== undefined) this.options.xRange = options.x_range;
    if (options.xRange !== undefined) this.options.x_range = options.xRange;
    if (options.y_range !== undefined) this.options.yRange = options.y_range;
    if (options.yRange !== undefined) this.options.y_range = options.yRange;
    if (options.integration_method !== undefined) this.options.integrationMethod = options.integration_method;
    if (options.integrationMethod !== undefined) this.options.integration_method = options.integrationMethod;
    if (options.flow_direction !== undefined) this.options.flowDirection = options.flow_direction;
    if (options.flowDirection !== undefined) this.options.flow_direction = options.flowDirection;
    if (options.stroke_width !== undefined) this.options.strokeWidth = options.stroke_width;
    if (options.strokeWidth !== undefined) this.options.stroke_width = options.strokeWidth;
    return this.makeStreamLines();
  }

  regenerate_stream_lines(options: Partial<StreamLineOptions> = {}): this {
    return this.regenerateStreamLines(options);
  }

  private integrate(start: Point3, direction: 1 | -1): Point3[] {
    const points: Point3[] = [start];
    let cursor = start;
    const dt = (this.options.dt ?? this.options.step ?? 0.1) * direction;
    const steps = this.options.steps ?? Math.max(1, Math.ceil((this.options.maxTime ?? this.options.max_time ?? 2.4) / Math.abs(dt)));
    for (let index = 0; index < steps; index += 1) {
      cursor = (this.options.integrationMethod ?? this.options.integration_method ?? "rk4") === "euler"
        ? add(cursor, mul(this.field(cursor), dt))
        : rk4Step(this.field, cursor, dt);
      if (!streamPointInRange(cursor, this.options)) break;
      points.push(cursor);
    }
    return points;
  }
}

export interface AnimatedStreamLinesOptions {
  speed?: number;
  flowSpeed?: number;
  flow_speed?: number;
  lineLength?: number;
  line_length?: number;
  timeWidth?: number;
  time_width?: number;
}

export class AnimatedStreamLines extends VGroup {
  virtualTime = 0;
  private running = true;

  constructor(readonly streamLines: StreamLines, readonly options: AnimatedStreamLinesOptions = {}) {
    super(...streamLines.getStreamLines().map((line) => line.copy().pointwiseBecomePartial(line, 0, animatedLineLength(options))));
    this.addUpdater((mobject, dt) => {
      if (mobject instanceof AnimatedStreamLines && mobject.running) mobject.updateLines(dt);
    });
  }

  updateLines(dt: number): this {
    this.virtualTime += dt * (this.options.speed ?? this.options.flowSpeed ?? this.options.flow_speed ?? 1);
    const length = animatedLineLength(this.options);
    this.streamLines.getStreamLines().forEach((line, index) => {
      const start = (this.virtualTime + index * 0.13) % 1;
      const end = Math.min(1, start + length);
      const target = this.submobjects[index];
      if (target instanceof VMobject) target.pointwiseBecomePartial(line, start, end);
    });
    return this;
  }

  update_lines(dt: number): this {
    return this.updateLines(dt);
  }

  getAnimatedLines(): Mobject[] {
    return [...this.submobjects];
  }

  get_animated_lines(): Mobject[] {
    return this.getAnimatedLines();
  }

  getSourceStreamLines(): StreamLines {
    return this.streamLines;
  }

  get_source_stream_lines(): StreamLines {
    return this.getSourceStreamLines();
  }

  getSpeed(): number {
    return this.options.speed ?? this.options.flowSpeed ?? this.options.flow_speed ?? 1;
  }

  get_speed(): number {
    return this.getSpeed();
  }

  setSpeed(speed: number): this {
    this.options.speed = speed;
    this.options.flowSpeed = speed;
    this.options.flow_speed = speed;
    return this;
  }

  set_speed(speed: number): this {
    return this.setSpeed(speed);
  }

  getLineLength(): number {
    return animatedLineLength(this.options);
  }

  get_line_length(): number {
    return this.getLineLength();
  }

  setLineLength(length: number): this {
    this.options.lineLength = length;
    this.options.line_length = length;
    return this.syncLines();
  }

  set_line_length(length: number): this {
    return this.setLineLength(length);
  }

  syncLines(): this {
    this.clear();
    for (const line of this.streamLines.getStreamLines()) {
      this.add(line.copy().pointwiseBecomePartial(line, 0, animatedLineLength(this.options)));
    }
    return this;
  }

  sync_lines(): this {
    return this.syncLines();
  }

  resetAnimation(): this {
    this.virtualTime = 0;
    return this.syncLines();
  }

  reset_animation(): this {
    return this.resetAnimation();
  }

  setVirtualTime(time: number): this {
    this.virtualTime = time;
    return this.updateLines(0);
  }

  set_virtual_time(time: number): this {
    return this.setVirtualTime(time);
  }

  getVirtualTime(): number {
    return this.virtualTime;
  }

  get_virtual_time(): number {
    return this.getVirtualTime();
  }

  startAnimation(): this {
    this.running = true;
    return this;
  }

  start_animation(): this {
    return this.startAnimation();
  }

  start(): this {
    return this.startAnimation();
  }

  stopAnimation(): this {
    this.running = false;
    return this;
  }

  stop_animation(): this {
    return this.stopAnimation();
  }

  stop(): this {
    return this.stopAnimation();
  }

  isRunning(): boolean {
    return this.running;
  }

  is_running(): boolean {
    return this.isRunning();
  }
}

export class TracedPath extends VMobject {
  readonly tracedPoints: Point3[] = [];
  private tracing = true;

  constructor(
    readonly pointFunc: () => VectorLike,
    readonly options: VMobjectOptions & {
      dissipatingTime?: number;
      dissipating_time?: number;
      minDistanceToNewPoint?: number;
      min_distance_to_new_point?: number;
      maxPoints?: number;
      max_points?: number;
    } = {}
  ) {
    super(options);
    this.tracedPoints = [point(pointFunc())];
    this.setPoints(this.tracedPoints);
    this.addUpdater((mobject) => {
      if (mobject instanceof TracedPath && mobject.tracing) mobject.addTracedPoint(mobject.pointFunc());
    });
  }

  getPointFunction(): () => VectorLike {
    return this.pointFunc;
  }

  get_point_function(): () => VectorLike {
    return this.getPointFunction();
  }

  getTracedPoint(): Point3 {
    return point(this.pointFunc());
  }

  get_traced_point(): Point3 {
    return this.getTracedPoint();
  }

  getCurrentPoint(): Point3 {
    return this.getTracedPoint();
  }

  get_current_point(): Point3 {
    return this.getCurrentPoint();
  }

  startTracing(): this {
    this.tracing = true;
    return this;
  }

  start_tracing(): this {
    return this.startTracing();
  }

  stopTracing(): this {
    this.tracing = false;
    return this;
  }

  stop_tracing(): this {
    return this.stopTracing();
  }

  isTracing(): boolean {
    return this.tracing;
  }

  is_tracing(): boolean {
    return this.isTracing();
  }

  addTracedPoint(pointLike: VectorLike): this {
    const p = point(pointLike);
    const previous = this.tracedPoints.at(-1);
    if (previous && distance(previous, p) < (this.options.minDistanceToNewPoint ?? this.options.min_distance_to_new_point ?? 0)) return this;
    this.tracedPoints.push(p);
    const dissipatingTime = this.options.dissipatingTime ?? this.options.dissipating_time;
    const maxPoints = this.options.maxPoints ?? this.options.max_points ?? (dissipatingTime ? Math.max(2, Math.ceil(dissipatingTime * 60)) : Infinity);
    while (this.tracedPoints.length > maxPoints) this.tracedPoints.shift();
    this.setPoints(this.tracedPoints);
    return this;
  }

  clearTrace(): this {
    this.tracedPoints.splice(0, this.tracedPoints.length, point(this.pointFunc()));
    this.setPoints(this.tracedPoints);
    return this;
  }

  clear_trace(): this {
    return this.clearTrace();
  }

  getTracedPoints(): Point3[] {
    return [...this.tracedPoints];
  }

  get_traced_points(): Point3[] {
    return this.getTracedPoints();
  }

  getMaxPoints(): number | undefined {
    return this.options.maxPoints ?? this.options.max_points;
  }

  get_max_points(): number | undefined {
    return this.getMaxPoints();
  }

  setMaxPoints(maxPoints: number | undefined): this {
    if (maxPoints === undefined) delete this.options.maxPoints;
    else this.options.maxPoints = maxPoints;
    if (maxPoints !== undefined) {
      while (this.tracedPoints.length > maxPoints) this.tracedPoints.shift();
      this.setPoints(this.tracedPoints);
    }
    return this;
  }

  set_max_points(maxPoints: number | undefined): this {
    return this.setMaxPoints(maxPoints);
  }

  getMinDistanceToNewPoint(): number {
    return this.options.minDistanceToNewPoint ?? this.options.min_distance_to_new_point ?? 0;
  }

  get_min_distance_to_new_point(): number {
    return this.getMinDistanceToNewPoint();
  }

  setMinDistanceToNewPoint(distance: number): this {
    this.options.minDistanceToNewPoint = distance;
    this.options.min_distance_to_new_point = distance;
    return this;
  }

  set_min_distance_to_new_point(distance: number): this {
    return this.setMinDistanceToNewPoint(distance);
  }
}

function streamStartGrid(options: StreamLineOptions): Point3[] {
  const xRange = options.xRange ?? options.x_range ?? [-2, 2, 1];
  const yRange = options.yRange ?? options.y_range ?? [-1, 1, 1];
  const points: Point3[] = [];
  for (let x = xRange[0]; x <= xRange[1] + 1e-9; x += xRange[2]) {
    for (let y = yRange[0]; y <= yRange[1] + 1e-9; y += yRange[2]) points.push([x, y, 0]);
  }
  return points;
}

function streamPointInRange(value: Point3, options: StreamLineOptions): boolean {
  const padding = options.padding ?? 0.5;
  const xRange = options.xRange ?? options.x_range;
  const yRange = options.yRange ?? options.y_range;
  return (!xRange || (value[0] >= xRange[0] - padding && value[0] <= xRange[1] + padding))
    && (!yRange || (value[1] >= yRange[0] - padding && value[1] <= yRange[1] + padding));
}

function rk4Step(field: (point: Point3) => VectorLike, value: Point3, dt: number): Point3 {
  const k1 = point(field(value));
  const k2 = point(field(add(value, mul(k1, dt / 2))));
  const k3 = point(field(add(value, mul(k2, dt / 2))));
  const k4 = point(field(add(value, mul(k3, dt))));
  return add(value, mul(add(add(k1, mul(k2, 2)), add(mul(k3, 2), k4)), dt / 6));
}

function pathLength(points: readonly Point3[]): number {
  let total = 0;
  for (let index = 1; index < points.length; index += 1) total += distance(points[index - 1]!, points[index]!);
  return total;
}

function animatedLineLength(options: AnimatedStreamLinesOptions): number {
  return options.lineLength ?? options.line_length ?? options.timeWidth ?? options.time_width ?? 0.25;
}

export function alwaysRedraw<T extends Mobject>(factory: () => T): T {
  const mobject = factory();
  mobject.addUpdater((current) => current.become(factory()));
  return mobject;
}

export function always_redraw<T extends Mobject>(factory: () => T): T {
  return alwaysRedraw(factory);
}

export function always<T extends Mobject>(method: (this: T, ...args: any[]) => T | void, mobject: T, ...args: any[]): T {
  mobject.addUpdater((current) => {
    method.apply(current as T, args);
  });
  return mobject;
}

export function fAlways<T extends Mobject>(method: (this: T, ...args: any[]) => T | void, mobject: T, ...argGenerators: Array<() => unknown>): T {
  mobject.addUpdater((current) => {
    method.apply(current as T, argGenerators.map((generator) => generator()));
  });
  return mobject;
}

export function f_always<T extends Mobject>(method: (this: T, ...args: any[]) => T | void, mobject: T, ...argGenerators: Array<() => unknown>): T {
  return fAlways(method, mobject, ...argGenerators);
}

export function alwaysMoveTo<T extends Mobject>(mobject: T, target: Mobject | VectorLike | (() => Mobject | VectorLike)): T {
  return mobject.addUpdater((current) => current.moveTo(typeof target === "function" ? target() : target));
}

export function always_move_to<T extends Mobject>(mobject: T, target: Mobject | VectorLike | (() => Mobject | VectorLike)): T {
  return alwaysMoveTo(mobject, target);
}

export function alwaysNextTo<T extends Mobject>(
  mobject: T,
  target: Mobject | VectorLike | (() => Mobject | VectorLike),
  direction: VectorLike = RIGHT,
  buff = 0.25,
  alignedEdge: VectorLike = ORIGIN
): T {
  return mobject.addUpdater((current) => current.nextTo(typeof target === "function" ? target() : target, direction, buff, alignedEdge));
}

export function always_next_to<T extends Mobject>(
  mobject: T,
  target: Mobject | VectorLike | (() => Mobject | VectorLike),
  direction: VectorLike = RIGHT,
  buff = 0.25,
  alignedEdge: VectorLike = ORIGIN
): T {
  return alwaysNextTo(mobject, target, direction, buff, alignedEdge);
}

export function alwaysMatchCenter<T extends Mobject>(mobject: T, target: Mobject | VectorLike | (() => Mobject | VectorLike)): T {
  return mobject.addUpdater((current) => current.matchCenter(resolveMobjectTarget(target)));
}

export function always_match_center<T extends Mobject>(mobject: T, target: Mobject | VectorLike | (() => Mobject | VectorLike)): T {
  return alwaysMatchCenter(mobject, target);
}

export function alwaysMatchCoordinate<T extends Mobject>(mobject: T, target: Mobject | VectorLike | (() => Mobject | VectorLike), dimension: 0 | 1 | 2, direction: VectorLike = ORIGIN): T {
  return mobject.addUpdater((current) => current.matchCoordinate(resolveMobjectTarget(target), dimension, direction));
}

export function always_match_coordinate<T extends Mobject>(mobject: T, target: Mobject | VectorLike | (() => Mobject | VectorLike), dimension: 0 | 1 | 2, direction: VectorLike = ORIGIN): T {
  return alwaysMatchCoordinate(mobject, target, dimension, direction);
}

export function alwaysMatchX<T extends Mobject>(mobject: T, target: Mobject | VectorLike | (() => Mobject | VectorLike), direction: VectorLike = ORIGIN): T {
  return alwaysMatchCoordinate(mobject, target, 0, direction);
}

export function always_match_x<T extends Mobject>(mobject: T, target: Mobject | VectorLike | (() => Mobject | VectorLike), direction: VectorLike = ORIGIN): T {
  return alwaysMatchX(mobject, target, direction);
}

export function alwaysMatchY<T extends Mobject>(mobject: T, target: Mobject | VectorLike | (() => Mobject | VectorLike), direction: VectorLike = ORIGIN): T {
  return alwaysMatchCoordinate(mobject, target, 1, direction);
}

export function always_match_y<T extends Mobject>(mobject: T, target: Mobject | VectorLike | (() => Mobject | VectorLike), direction: VectorLike = ORIGIN): T {
  return alwaysMatchY(mobject, target, direction);
}

export function alwaysMatchZ<T extends Mobject>(mobject: T, target: Mobject | VectorLike | (() => Mobject | VectorLike), direction: VectorLike = ORIGIN): T {
  return alwaysMatchCoordinate(mobject, target, 2, direction);
}

export function always_match_z<T extends Mobject>(mobject: T, target: Mobject | VectorLike | (() => Mobject | VectorLike), direction: VectorLike = ORIGIN): T {
  return alwaysMatchZ(mobject, target, direction);
}

export function alwaysMatchWidth<T extends Mobject>(mobject: T, target: Mobject | (() => Mobject), stretch = false): T {
  return mobject.addUpdater((current) => current.matchWidth(resolveMobjectOnlyTarget(target), stretch));
}

export function always_match_width<T extends Mobject>(mobject: T, target: Mobject | (() => Mobject), stretch = false): T {
  return alwaysMatchWidth(mobject, target, stretch);
}

export function alwaysMatchHeight<T extends Mobject>(mobject: T, target: Mobject | (() => Mobject), stretch = false): T {
  return mobject.addUpdater((current) => current.matchHeight(resolveMobjectOnlyTarget(target), stretch));
}

export function always_match_height<T extends Mobject>(mobject: T, target: Mobject | (() => Mobject), stretch = false): T {
  return alwaysMatchHeight(mobject, target, stretch);
}

export function alwaysMatchDepth<T extends Mobject>(mobject: T, target: Mobject | (() => Mobject), stretch = false): T {
  return mobject.addUpdater((current) => current.matchDepth(resolveMobjectOnlyTarget(target), stretch));
}

export function always_match_depth<T extends Mobject>(mobject: T, target: Mobject | (() => Mobject), stretch = false): T {
  return alwaysMatchDepth(mobject, target, stretch);
}

export function alwaysMatchColor<T extends Mobject>(mobject: T, target: Mobject | (() => Mobject)): T {
  return mobject.addUpdater((current) => current.matchColor(resolveMobjectOnlyTarget(target)));
}

export function always_match_color<T extends Mobject>(mobject: T, target: Mobject | (() => Mobject)): T {
  return alwaysMatchColor(mobject, target);
}

export function alwaysMatchOpacity<T extends Mobject>(mobject: T, target: Mobject | (() => Mobject)): T {
  return mobject.addUpdater((current) => current.matchOpacity(resolveMobjectOnlyTarget(target)));
}

export function always_match_opacity<T extends Mobject>(mobject: T, target: Mobject | (() => Mobject)): T {
  return alwaysMatchOpacity(mobject, target);
}

export function alwaysMatchZIndex<T extends Mobject>(mobject: T, target: Mobject | (() => Mobject)): T {
  return mobject.addUpdater((current) => current.matchZIndex(resolveMobjectOnlyTarget(target)));
}

export function always_match_z_index<T extends Mobject>(mobject: T, target: Mobject | (() => Mobject)): T {
  return alwaysMatchZIndex(mobject, target);
}

export function alwaysMatchStyle<T extends Mobject>(mobject: T, target: Mobject | (() => Mobject)): T {
  return mobject.addUpdater((current) => current.matchStyle(resolveMobjectOnlyTarget(target)));
}

export function always_match_style<T extends Mobject>(mobject: T, target: Mobject | (() => Mobject)): T {
  return alwaysMatchStyle(mobject, target);
}

export function alwaysShift<T extends Mobject>(mobject: T, direction: VectorLike, rate = 1): T {
  return mobject.addUpdater((current, dt) => current.shift([direction[0] * rate * dt, direction[1] * rate * dt, (direction[2] ?? 0) * rate * dt]));
}

export function always_shift<T extends Mobject>(mobject: T, direction: VectorLike, rate = 1): T {
  return alwaysShift(mobject, direction, rate);
}

export function alwaysRotate<T extends Mobject>(mobject: T, rate = Math.PI / 6, aboutPoint: VectorLike = ORIGIN): T {
  return mobject.addUpdater((current, dt) => current.rotate(rate * dt, aboutPoint));
}

export function always_rotate<T extends Mobject>(mobject: T, rate = Math.PI / 6, aboutPoint: VectorLike = ORIGIN): T {
  return alwaysRotate(mobject, rate, aboutPoint);
}

export function alwaysScale<T extends Mobject>(mobject: T, rate = 1): T {
  return mobject.addUpdater((current, dt) => current.scale(1 + rate * dt));
}

export function always_scale<T extends Mobject>(mobject: T, rate = 1): T {
  return alwaysScale(mobject, rate);
}

export function cycleAnimation<T extends Mobject>(mobject: T, updater: (mobject: T, alpha: number) => void, runTime = 1): T {
  let elapsed = 0;
  return mobject.addUpdater((current, dt) => {
    elapsed = (elapsed + dt) % runTime;
    updater(current as T, runTime <= 0 ? 1 : elapsed / runTime);
  });
}

export function cycle_animation<T extends Mobject>(mobject: T, updater: (mobject: T, alpha: number) => void, runTime = 1): T {
  return cycleAnimation(mobject, updater, runTime);
}

export function turnAnimationIntoUpdater(mobject: VMobject, updater: (alpha: number) => void): VMobject {
  let alpha = 0;
  return mobject.addUpdater((_current, dt) => {
    alpha += dt;
    updater(alpha);
  });
}

export function turn_animation_into_updater(mobject: VMobject, updater: (alpha: number) => void): VMobject {
  return turnAnimationIntoUpdater(mobject, updater);
}

function resolveMobjectTarget(target: Mobject | VectorLike | (() => Mobject | VectorLike)): Mobject | VectorLike {
  return typeof target === "function" ? target() : target;
}

function resolveMobjectOnlyTarget(target: Mobject | (() => Mobject)): Mobject {
  return typeof target === "function" ? target() : target;
}
