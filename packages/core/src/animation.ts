import { Mobject } from "./mobject.js";
import { DecimalNumber } from "./numbers.js";
import { clamp01, smooth, type RateFunction } from "./rate-functions.js";
import { ArcBetweenPoints, Circle, Line, Rectangle } from "./shapes.js";
import { Text } from "./text.js";
import { add, DOWN, ORIGIN, RIGHT, type Point3, type VectorLike } from "./vector.js";
import { VMobject } from "./vmobject.js";

export interface AnimationOptions {
  runTime?: number;
  rateFunc?: RateFunction;
  run_time?: number;
  rate_func?: RateFunction;
  remover?: boolean;
  introducer?: boolean;
  suspendMobjectUpdating?: boolean;
  suspend_mobject_updating?: boolean;
}

export interface AnimationGroupOptions extends AnimationOptions {
  lagRatio?: number;
  lag_ratio?: number;
}

export interface TransformMatchingOptions extends AnimationOptions {
  keyMap?: Record<string, string>;
  key_map?: Record<string, string>;
  transformMismatches?: boolean;
  transform_mismatches?: boolean;
  fadeTransformMismatches?: boolean;
  fade_transform_mismatches?: boolean;
}

export interface TransformOptions extends AnimationOptions {
  pathArc?: number;
  path_arc?: number;
}

export interface RotateOptions extends AnimationOptions {
  angle?: number;
  radians?: number;
  aboutPoint?: VectorLike;
  about_point?: VectorLike;
}

export interface PassingFlashAroundOptions extends AnimationOptions {
  buff?: number;
  color?: string;
  strokeWidth?: number;
  stroke_width?: number;
  timeWidth?: number;
  time_width?: number;
}

export interface FlashOptions extends AnimationGroupOptions {
  color?: string;
  strokeWidth?: number;
  stroke_width?: number;
  numLines?: number;
  num_lines?: number;
  flashRadius?: number;
  flash_radius?: number;
  lineLength?: number;
  line_length?: number;
}

export interface BroadcastOptions extends AnimationGroupOptions {
  color?: string;
  strokeWidth?: number;
  stroke_width?: number;
  radii?: readonly number[];
}

export interface AnimatedBoundaryOptions extends AnimationGroupOptions {
  color?: string;
  strokeWidth?: number;
  stroke_width?: number;
  timeWidth?: number;
  time_width?: number;
}

export interface IndicateOptions extends AnimationOptions {
  scaleFactor?: number;
  scale_factor?: number;
}

export interface WiggleOptions extends AnimationOptions {
  rotationAngle?: number;
  rotation_angle?: number;
  scaleFactor?: number;
  scale_factor?: number;
}

export interface CursorTypingOptions extends AnimationOptions {
  buff?: number;
  keepCursorY?: boolean;
  keep_cursor_y?: boolean;
  leaveCursorOn?: boolean;
  leave_cursor_on?: boolean;
  timePerChar?: number;
  time_per_char?: number;
}

export interface BlinkOptions extends AnimationOptions {
  timeOn?: number;
  time_on?: number;
  timeOff?: number;
  time_off?: number;
  blinks?: number;
  hideAtEnd?: boolean;
  hide_at_end?: boolean;
}

export interface CircumscribeOptions extends AnimationOptions {
  buff?: number;
  color?: string;
  strokeWidth?: number;
  stroke_width?: number;
}

export interface FocusOnOptions extends AnimationOptions {
  color?: string;
  radius?: number;
  scaleFactor?: number;
  scale_factor?: number;
}

export interface UnwriteOptions extends AnimationOptions {
  reverse?: boolean;
}

export interface AnimationContext {
  add(mobject: Mobject): void;
  remove(mobject: Mobject): void;
}

export class Animation<T extends Mobject = Mobject> {
  readonly runTime: number;
  readonly rateFunc: RateFunction;
  readonly remover: boolean;
  readonly introducer: boolean;
  readonly suspendMobjectUpdating: boolean;
  protected startingMobject?: T;
  protected started = false;
  protected finished = false;
  protected lastAlpha = 0;

  constructor(readonly mobject: T, options: AnimationOptions = {}) {
    const normalized = normalizeAnimationOptions(options);
    this.runTime = normalized.runTime ?? 1;
    this.rateFunc = normalized.rateFunc ?? smooth;
    this.remover = normalized.remover ?? false;
    this.introducer = normalized.introducer ?? false;
    this.suspendMobjectUpdating = normalized.suspendMobjectUpdating ?? normalized.suspend_mobject_updating ?? true;
  }

  begin(context: AnimationContext): void {
    this.started = true;
    this.finished = false;
    this.lastAlpha = 0;
    this.startingMobject = this.mobject.copy();
    if (this.introducer) context.add(this.mobject);
  }

  interpolate(alpha: number): void {
    void alpha;
  }

  finish(context: AnimationContext): void {
    this.lastAlpha = 1;
    this.interpolate(1);
    this.finishLifecycle(context);
    this.finished = true;
  }

  update(rawAlpha: number): void {
    this.lastAlpha = clamp01(rawAlpha);
    this.interpolate(this.rateFunc(this.lastAlpha));
  }

  getRunTime(): number {
    return this.runTime;
  }

  get_run_time(): number {
    return this.getRunTime();
  }

  getRateFunc(): RateFunction {
    return this.rateFunc;
  }

  get_rate_func(): RateFunction {
    return this.getRateFunc();
  }

  getMobject(): T {
    return this.mobject;
  }

  get_mobject(): T {
    return this.getMobject();
  }

  getAllMobjects(): Mobject[] {
    return [this.mobject];
  }

  get_all_mobjects(): Mobject[] {
    return this.getAllMobjects();
  }

  isRemover(): boolean {
    return this.remover;
  }

  is_remover(): boolean {
    return this.isRemover();
  }

  isIntroducer(): boolean {
    return this.introducer;
  }

  is_introducer(): boolean {
    return this.isIntroducer();
  }

  getSuspendMobjectUpdating(): boolean {
    return this.suspendMobjectUpdating;
  }

  get_suspend_mobject_updating(): boolean {
    return this.getSuspendMobjectUpdating();
  }

  hasStarted(): boolean {
    return this.started;
  }

  has_started(): boolean {
    return this.hasStarted();
  }

  isFinished(): boolean {
    return this.finished;
  }

  is_finished(): boolean {
    return this.isFinished();
  }

  getLastAlpha(): number {
    return this.lastAlpha;
  }

  get_last_alpha(): number {
    return this.getLastAlpha();
  }

  getStartingMobject(): T | undefined {
    return this.startingMobject;
  }

  get_starting_mobject(): T | undefined {
    return this.getStartingMobject();
  }

  cloneFor(map: Map<string, Mobject>): Animation {
    return new Animation(map.get(this.mobject.id) ?? this.mobject, this.cloneOptions());
  }

  protected cloneOptions(): AnimationOptions {
    return {
      runTime: this.runTime,
      rateFunc: this.rateFunc,
      remover: this.remover,
      introducer: this.introducer,
      suspendMobjectUpdating: this.suspendMobjectUpdating
    };
  }

  protected finishLifecycle(context: AnimationContext): void {
    if (this.remover) context.remove(this.mobject);
  }
}

export class Wait extends Animation<Mobject> {
  constructor(options: AnimationOptions = {}) {
    super(new Mobject(), options);
  }

  override begin(_context: AnimationContext): void {
    this.started = true;
    this.finished = false;
    this.lastAlpha = 0;
  }
  override interpolate(_alpha: number): void {}
  override finish(_context: AnimationContext): void {
    this.lastAlpha = 1;
    this.finished = true;
  }
}

export class Add<T extends Mobject = Mobject> extends Animation<T> {
  constructor(mobject: T, options: AnimationOptions = {}) {
    super(mobject, { ...options, introducer: true });
  }

  override interpolate(_alpha: number): void {}

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new Add((map.get(this.mobject.id) ?? this.mobject) as T, this.cloneOptions());
  }
}

export class Transform<T extends Mobject = Mobject> extends Animation<T> {
  protected targetMobject: Mobject;
  readonly pathArc: number;

  constructor(mobject: T, targetMobject: Mobject, options: TransformOptions = {}) {
    super(mobject, options);
    this.targetMobject = targetMobject;
    this.pathArc = options.pathArc ?? options.path_arc ?? 0;
  }

  override begin(context: AnimationContext): void {
    super.begin(context);
    if (!this.startingMobject) return;
    this.startingMobject.alignData(this.targetMobject);
    this.mobject.alignData(this.targetMobject);
  }

  override interpolate(alpha: number): void {
    if (!this.startingMobject) return;
    this.mobject.interpolate(this.startingMobject, this.targetMobject, alpha);
    if (Math.abs(this.pathArc) > 1e-9) {
      const path = new ArcBetweenPoints(this.startingMobject.getCenter(), this.targetMobject.getCenter(), this.pathArc);
      this.mobject.moveTo(path.pointFromProportion(alpha));
    }
  }

  getTargetMobject(): Mobject {
    return this.targetMobject;
  }

  get_target_mobject(): Mobject {
    return this.getTargetMobject();
  }

  getPathArc(): number {
    return this.pathArc;
  }

  get_path_arc(): number {
    return this.getPathArc();
  }

  getPathPoint(alpha: number): Point3 {
    const start = this.startingMobject?.getCenter() ?? this.mobject.getCenter();
    const end = this.targetMobject.getCenter();
    const rated = clamp01(alpha);
    if (Math.abs(this.pathArc) > 1e-9) return new ArcBetweenPoints(start, end, this.pathArc).pointFromProportion(rated);
    return [
      start[0] + (end[0] - start[0]) * rated,
      start[1] + (end[1] - start[1]) * rated,
      start[2] + (end[2] - start[2]) * rated
    ];
  }

  get_path_point(alpha: number): Point3 {
    return this.getPathPoint(alpha);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    const mobject = (map.get(this.mobject.id) ?? this.mobject) as T;
    return new Transform(mobject, this.targetMobject.copy(), { ...this.cloneOptions(), pathArc: this.pathArc });
  }
}

export class ClockwiseTransform<T extends Mobject = Mobject> extends Transform<T> {
  constructor(mobject: T, targetMobject: Mobject, options: TransformOptions = {}) {
    super(mobject, targetMobject, { ...options, pathArc: options.pathArc ?? options.path_arc ?? -Math.PI });
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new ClockwiseTransform((map.get(this.mobject.id) ?? this.mobject) as T, this.targetMobject.copy(), { ...this.cloneOptions(), pathArc: this.pathArc });
  }
}

export class CounterclockwiseTransform<T extends Mobject = Mobject> extends Transform<T> {
  constructor(mobject: T, targetMobject: Mobject, options: TransformOptions = {}) {
    super(mobject, targetMobject, { ...options, pathArc: options.pathArc ?? options.path_arc ?? Math.PI });
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new CounterclockwiseTransform((map.get(this.mobject.id) ?? this.mobject) as T, this.targetMobject.copy(), { ...this.cloneOptions(), pathArc: this.pathArc });
  }
}

export class ReplacementTransform<T extends Mobject = Mobject> extends Transform<T> {
  override finish(context: AnimationContext): void {
    super.finish(context);
    context.remove(this.mobject);
    context.add(this.targetMobject);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    const mobject = (map.get(this.mobject.id) ?? this.mobject) as T;
    return new ReplacementTransform(mobject, this.targetMobject.copy(), this.cloneOptions());
  }
}

export class TransformFromCopy<T extends Mobject = Mobject> extends Transform<T> {
  constructor(mobject: T, targetMobject: Mobject, options: AnimationOptions = {}) {
    super(mobject.copy(), targetMobject, options);
  }
}

export class MethodAnimation<T extends Mobject = Mobject> extends Transform<T> {
  readonly applyToTarget: (target: T) => void;

  constructor(mobject: T, applyToTarget: (target: T) => void, options: AnimationOptions = {}) {
    const target = mobject.copy();
    applyToTarget(target);
    super(mobject, target, options);
    this.applyToTarget = applyToTarget;
  }

  getApplyToTarget(): (target: T) => void {
    return this.applyToTarget;
  }

  get_apply_to_target(): (target: T) => void {
    return this.getApplyToTarget();
  }
}

export class ApplyMethod<T extends Mobject = Mobject> extends MethodAnimation<T> {
  readonly method: (this: T, ...args: any[]) => T | void;
  readonly args: readonly any[];

  constructor(
    mobject: T,
    method: (this: T, ...args: any[]) => T | void,
    args: any[] = [],
    options: AnimationOptions = {}
  ) {
    super(
      mobject,
      (target) => {
        method.apply(target, args);
      },
      options
    );
    this.method = method;
    this.args = [...args];
  }

  getMethod(): (this: T, ...args: any[]) => T | void {
    return this.method;
  }

  get_method(): (this: T, ...args: any[]) => T | void {
    return this.getMethod();
  }

  getArgs(): any[] {
    return [...this.args];
  }

  get_args(): any[] {
    return this.getArgs();
  }
}

export class MoveToTarget<T extends Mobject = Mobject> extends Transform<T> {
  readonly sourceTarget: Mobject;

  constructor(mobject: T, options: AnimationOptions = {}) {
    const sourceTarget = mobject.target ?? mobject.generateTarget();
    super(mobject, sourceTarget.copy(), options);
    this.sourceTarget = sourceTarget;
  }

  getSourceTarget(): Mobject {
    return this.sourceTarget;
  }

  get_source_target(): Mobject {
    return this.getSourceTarget();
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    const mobject = (map.get(this.mobject.id) ?? this.mobject) as T;
    const target = this.targetMobject.copy();
    return new Transform(mobject, target, { runTime: this.runTime, rateFunc: this.rateFunc });
  }
}

export class Restore<T extends Mobject = Mobject> extends Transform<T> {
  readonly savedState: Mobject | undefined;

  constructor(mobject: T, options: AnimationOptions = {}) {
    const savedState = mobject.getSavedState();
    super(mobject, savedState ?? mobject.copy(), options);
    this.savedState = savedState;
  }

  override finish(context: AnimationContext): void {
    super.finish(context);
    this.mobject.restore();
  }

  getSavedStateMobject(): Mobject | undefined {
    return this.savedState;
  }

  get_saved_state_mobject(): Mobject | undefined {
    return this.getSavedStateMobject();
  }

  hasSavedState(): boolean {
    return this.savedState !== undefined;
  }

  has_saved_state(): boolean {
    return this.hasSavedState();
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    const mobject = (map.get(this.mobject.id) ?? this.mobject) as T;
    return new Restore(mobject, { runTime: this.runTime, rateFunc: this.rateFunc });
  }
}

export class TransformAnimations extends Transform {
  constructor(
    readonly startAnimation: Animation,
    readonly endAnimation: Animation,
    options: AnimationOptions = {}
  ) {
    const normalized = normalizeAnimationOptions(options);
    super(startAnimation.mobject, animationEndState(endAnimation), {
      runTime: normalized.runTime ?? Math.max(startAnimation.runTime, endAnimation.runTime),
      rateFunc: normalized.rateFunc ?? startAnimation.rateFunc
    });
    this.startingMobject = animationEndState(startAnimation);
  }

  override begin(_context: AnimationContext): void {
    this.started = true;
    this.finished = false;
    this.lastAlpha = 0;
    this.startingMobject = animationEndState(this.startAnimation);
    this.targetMobject = animationEndState(this.endAnimation);
    this.mobject.become(this.startingMobject.copy());
  }

  getStartAnimation(): Animation {
    return this.startAnimation;
  }

  get_start_animation(): Animation {
    return this.getStartAnimation();
  }

  getEndAnimation(): Animation {
    return this.endAnimation;
  }

  get_end_animation(): Animation {
    return this.getEndAnimation();
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new TransformAnimations(this.startAnimation.cloneFor(map), this.endAnimation.cloneFor(map), {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class ApplyFunction<T extends Mobject = Mobject> extends Transform<T> {
  readonly function_: (point: Point3) => VectorLike;

  constructor(mobject: T, function_: (point: Point3) => VectorLike, options: AnimationOptions = {}) {
    super(mobject, mobject.copy().applyFunction(function_), options);
    this.function_ = function_;
  }

  getFunction(): (point: Point3) => VectorLike {
    return this.function_;
  }

  get_function(): (point: Point3) => VectorLike {
    return this.getFunction();
  }
}

export class ApplyFunctionToSubmobject<T extends Mobject = Mobject> extends Transform<T> {
  readonly submobjectIndex: number;
  readonly function_: (point: Point3) => VectorLike;

  constructor(mobject: T, submobjectIndex: number, function_: (point: Point3) => VectorLike, options: AnimationOptions = {}) {
    const target = mobject.copy();
    target.submobjects.at(submobjectIndex)?.applyFunction(function_);
    super(mobject, target, options);
    this.submobjectIndex = submobjectIndex;
    this.function_ = function_;
  }

  getSubmobjectIndex(): number {
    return this.submobjectIndex;
  }

  get_submobject_index(): number {
    return this.getSubmobjectIndex();
  }

  getFunction(): (point: Point3) => VectorLike {
    return this.function_;
  }

  get_function(): (point: Point3) => VectorLike {
    return this.getFunction();
  }
}

export class ApplyFunctionToSubmobjects<T extends Mobject = Mobject> extends Transform<T> {
  readonly function_: (point: Point3) => VectorLike;

  constructor(mobject: T, function_: (point: Point3) => VectorLike, options: AnimationOptions = {}) {
    const target = mobject.copy();
    for (const submobject of target.submobjects) submobject.applyFunction(function_);
    super(mobject, target, options);
    this.function_ = function_;
  }

  getFunction(): (point: Point3) => VectorLike {
    return this.function_;
  }

  get_function(): (point: Point3) => VectorLike {
    return this.getFunction();
  }
}

export class ApplyPointwiseFunction<T extends Mobject = Mobject> extends ApplyFunction<T> {}

export class ApplyPointwiseFunctionToCenter<T extends Mobject = Mobject> extends Transform<T> {
  readonly function_: (point: Point3) => VectorLike;

  constructor(mobject: T, function_: (point: Point3) => VectorLike, options: AnimationOptions = {}) {
    super(mobject, mobject.copy().moveTo(function_(mobject.getCenter())), options);
    this.function_ = function_;
  }

  getFunction(): (point: Point3) => VectorLike {
    return this.function_;
  }

  get_function(): (point: Point3) => VectorLike {
    return this.getFunction();
  }
}

export class ApplyMatrix<T extends Mobject = Mobject> extends Transform<T> {
  readonly matrix: readonly (readonly number[])[];

  constructor(mobject: T, matrix: readonly (readonly number[])[], options: AnimationOptions = {}) {
    super(mobject, mobject.copy().applyMatrix(matrix), options);
    this.matrix = matrix.map((row) => [...row]);
  }

  getMatrix(): readonly (readonly number[])[] {
    return this.matrix.map((row) => [...row]);
  }

  get_matrix(): readonly (readonly number[])[] {
    return this.getMatrix();
  }
}

export class ApplyComplexFunction<T extends Mobject = Mobject> extends ApplyFunction<T> {
  readonly complexFunction: (z: { re: number; im: number }) => { re: number; im: number };

  constructor(mobject: T, function_: (z: { re: number; im: number }) => { re: number; im: number }, options: AnimationOptions = {}) {
    super(mobject, ([x, y, z]) => {
      const result = function_({ re: x, im: y });
      return [result.re, result.im, z];
    }, options);
    this.complexFunction = function_;
  }

  getComplexFunction(): (z: { re: number; im: number }) => { re: number; im: number } {
    return this.complexFunction;
  }

  get_complex_function(): (z: { re: number; im: number }) => { re: number; im: number } {
    return this.getComplexFunction();
  }
}

export class FadeToColor<T extends Mobject = Mobject> extends Transform<T> {
  readonly color: string;

  constructor(mobject: T, color: string, options: AnimationOptions = {}) {
    super(mobject, mobject.copy().setColor(color), options);
    this.color = color;
  }

  getColor(): string {
    return this.color;
  }

  get_color(): string {
    return this.getColor();
  }
}

export class ScaleInPlace<T extends Mobject = Mobject> extends Transform<T> {
  readonly scaleFactor: number;

  constructor(mobject: T, scaleFactor: number, options: AnimationOptions = {}) {
    super(mobject, mobject.copy().scale(scaleFactor), options);
    this.scaleFactor = scaleFactor;
  }

  getScaleFactor(): number {
    return this.scaleFactor;
  }

  get_scale_factor(): number {
    return this.getScaleFactor();
  }
}

export class ShrinkToCenter<T extends Mobject = Mobject> extends ScaleInPlace<T> {
  constructor(mobject: T, options: AnimationOptions = {}) {
    super(mobject, 0, options);
  }
}

export class ChangingDecimal extends Animation<DecimalNumber> {
  constructor(
    decimalMobject: DecimalNumber,
    readonly numberUpdater: (alpha: number) => number,
    options: AnimationOptions = {}
  ) {
    super(decimalMobject, options);
  }

  override interpolate(alpha: number): void {
    this.mobject.setValue(this.numberUpdater(alpha));
  }

  getNumberUpdater(): (alpha: number) => number {
    return this.numberUpdater;
  }

  get_number_updater(): (alpha: number) => number {
    return this.getNumberUpdater();
  }

  getValueAtAlpha(alpha: number): number {
    return this.numberUpdater(alpha);
  }

  get_value_at_alpha(alpha: number): number {
    return this.getValueAtAlpha(alpha);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new ChangingDecimal((map.get(this.mobject.id) ?? this.mobject) as DecimalNumber, this.numberUpdater, {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class ChangeDecimalToValue extends Animation<DecimalNumber> {
  private startValue = 0;

  constructor(decimalMobject: DecimalNumber, readonly targetNumber: number, options: AnimationOptions = {}) {
    super(decimalMobject, options);
    this.startValue = decimalMobject.getValue();
  }

  override begin(context: AnimationContext): void {
    super.begin(context);
    this.startValue = this.mobject.getValue();
  }

  override interpolate(alpha: number): void {
    this.mobject.setValue(this.startValue + (this.targetNumber - this.startValue) * alpha);
  }

  getTargetNumber(): number {
    return this.targetNumber;
  }

  get_target_number(): number {
    return this.getTargetNumber();
  }

  getStartValue(): number {
    return this.startValue;
  }

  get_start_value(): number {
    return this.getStartValue();
  }

  getValueAtAlpha(alpha: number): number {
    return this.startValue + (this.targetNumber - this.startValue) * alpha;
  }

  get_value_at_alpha(alpha: number): number {
    return this.getValueAtAlpha(alpha);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    const mobject = (map.get(this.mobject.id) ?? this.mobject) as DecimalNumber;
    return new ChangeDecimalToValue(mobject, this.targetNumber, { runTime: this.runTime, rateFunc: this.rateFunc });
  }
}

export class FadeIn<T extends Mobject = Mobject> extends Animation<T> {
  private start?: T;

  constructor(
    mobject: T,
    readonly shift: VectorLike = ORIGIN,
    options: AnimationOptions = {}
  ) {
    super(mobject, options);
  }

  override begin(context: AnimationContext): void {
    super.begin(context);
    this.start = this.mobject.copy();
    this.mobject.setOpacity(0);
    if (!isZeroVector(this.shift)) this.mobject.shift(multiplyVector(this.shift, -1));
    context.add(this.mobject);
  }

  override interpolate(alpha: number): void {
    if (this.start) {
      this.mobject.become(this.start.copy());
      if (!isZeroVector(this.shift)) this.mobject.shift(multiplyVector(this.shift, -(1 - alpha)));
    }
    this.mobject.setOpacity(alpha);
  }

  getShift(): VectorLike {
    return [...this.shift] as VectorLike;
  }

  get_shift(): VectorLike {
    return this.getShift();
  }

  getStartingMobjectSnapshot(): T | undefined {
    return this.start;
  }

  get_starting_mobject_snapshot(): T | undefined {
    return this.getStartingMobjectSnapshot();
  }

  getOpacityAtAlpha(alpha: number): number {
    return Math.max(0, Math.min(1, alpha));
  }

  get_opacity_at_alpha(alpha: number): number {
    return this.getOpacityAtAlpha(alpha);
  }

  getShiftAtAlpha(alpha: number): VectorLike {
    return multiplyVector(this.shift, -(1 - Math.max(0, Math.min(1, alpha))));
  }

  get_shift_at_alpha(alpha: number): VectorLike {
    return this.getShiftAtAlpha(alpha);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new FadeIn((map.get(this.mobject.id) ?? this.mobject) as T, this.shift, this.cloneOptions());
  }
}

export class FadeOut<T extends Mobject = Mobject> extends Animation<T> {
  private start?: T;

  constructor(
    mobject: T,
    readonly shift: VectorLike = ORIGIN,
    options: AnimationOptions = {}
  ) {
    super(mobject, options);
  }

  override begin(context: AnimationContext): void {
    super.begin(context);
    this.start = this.mobject.copy();
  }

  override interpolate(alpha: number): void {
    if (this.start) {
      this.mobject.become(this.start.copy());
      if (!isZeroVector(this.shift)) this.mobject.shift(multiplyVector(this.shift, alpha));
    }
    this.mobject.setOpacity(1 - alpha);
  }

  override finish(context: AnimationContext): void {
    super.finish(context);
    context.remove(this.mobject);
  }

  getShift(): VectorLike {
    return [...this.shift] as VectorLike;
  }

  get_shift(): VectorLike {
    return this.getShift();
  }

  getStartingMobjectSnapshot(): T | undefined {
    return this.start;
  }

  get_starting_mobject_snapshot(): T | undefined {
    return this.getStartingMobjectSnapshot();
  }

  getOpacityAtAlpha(alpha: number): number {
    return 1 - Math.max(0, Math.min(1, alpha));
  }

  get_opacity_at_alpha(alpha: number): number {
    return this.getOpacityAtAlpha(alpha);
  }

  getShiftAtAlpha(alpha: number): VectorLike {
    return multiplyVector(this.shift, Math.max(0, Math.min(1, alpha)));
  }

  get_shift_at_alpha(alpha: number): VectorLike {
    return this.getShiftAtAlpha(alpha);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new FadeOut((map.get(this.mobject.id) ?? this.mobject) as T, this.shift, this.cloneOptions());
  }
}

export class FadeInFrom<T extends Mobject = Mobject> extends FadeIn<T> {
  constructor(mobject: T, readonly direction: VectorLike = DOWN, options: AnimationOptions = {}) {
    super(mobject, multiplyVector(direction, -1), options);
  }

  getDirection(): VectorLike {
    return [...this.direction] as VectorLike;
  }

  get_direction(): VectorLike {
    return this.getDirection();
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new FadeInFrom((map.get(this.mobject.id) ?? this.mobject) as T, this.direction, {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class FadeOutAndShift<T extends Mobject = Mobject> extends FadeOut<T> {
  constructor(mobject: T, readonly direction: VectorLike = DOWN, options: AnimationOptions = {}) {
    super(mobject, direction, options);
  }

  getDirection(): VectorLike {
    return [...this.direction] as VectorLike;
  }

  get_direction(): VectorLike {
    return this.getDirection();
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new FadeOutAndShift((map.get(this.mobject.id) ?? this.mobject) as T, this.direction, {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}
export class FadeInFromPoint<T extends Mobject = Mobject> extends FadeIn<T> {
  readonly point: VectorLike;

  constructor(mobject: T, point: VectorLike = ORIGIN, options: AnimationOptions = {}) {
    super(mobject, [mobject.getCenter()[0] - point[0], mobject.getCenter()[1] - point[1], mobject.getCenter()[2] - (point[2] ?? 0)], options);
    this.point = point;
  }

  getPoint(): VectorLike {
    return [...this.point] as VectorLike;
  }

  get_point(): VectorLike {
    return this.getPoint();
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new FadeInFromPoint((map.get(this.mobject.id) ?? this.mobject) as T, this.point, this.cloneOptions());
  }
}

export class FadeOutToPoint<T extends Mobject = Mobject> extends FadeOut<T> {
  readonly point: VectorLike;

  constructor(mobject: T, point: VectorLike = ORIGIN, options: AnimationOptions = {}) {
    super(mobject, [point[0] - mobject.getCenter()[0], point[1] - mobject.getCenter()[1], (point[2] ?? 0) - mobject.getCenter()[2]], options);
    this.point = point;
  }

  getPoint(): VectorLike {
    return [...this.point] as VectorLike;
  }

  get_point(): VectorLike {
    return this.getPoint();
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new FadeOutToPoint((map.get(this.mobject.id) ?? this.mobject) as T, this.point, this.cloneOptions());
  }
}

export abstract class ShowPartial<T extends Mobject = Mobject> extends Animation<T> {
  protected start?: T;

  protected abstract getBounds(alpha: number): readonly [number, number];

  getBoundsAtAlpha(alpha: number): readonly [number, number] {
    return this.getBounds(Math.max(0, Math.min(1, alpha)));
  }

  get_bounds_at_alpha(alpha: number): readonly [number, number] {
    return this.getBoundsAtAlpha(alpha);
  }

  getStartingMobjectSnapshot(): T | undefined {
    return this.start;
  }

  get_starting_mobject_snapshot(): T | undefined {
    return this.getStartingMobjectSnapshot();
  }

  override begin(context: AnimationContext): void {
    super.begin(context);
    this.start = this.mobject.copy();
    this.interpolate(0);
    context.add(this.mobject);
  }

  override interpolate(alpha: number): void {
    if (!this.start) return;
    const [lower, upper] = this.getBounds(alpha);
    interpolatePartialFamily(this.mobject, this.start, lower, upper);
  }

  override finish(context: AnimationContext): void {
    if (this.start) this.mobject.become(this.start.copy());
    this.finishLifecycle(context);
  }

  interpolateSubmobject(submobject: Mobject, startingSubmobject: Mobject, alpha: number): void {
    const [lower, upper] = this.getBounds(alpha);
    interpolatePartialFamily(submobject, startingSubmobject, lower, upper);
  }

  interpolate_submobject(submobject: Mobject, starting_submobject: Mobject, alpha: number): void {
    this.interpolateSubmobject(submobject, starting_submobject, alpha);
  }
}

export class Create<T extends Mobject = Mobject> extends ShowPartial<T> {
  protected override getBounds(alpha: number): readonly [number, number] {
    return [0, alpha];
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new Create((map.get(this.mobject.id) ?? this.mobject) as T, this.cloneOptions());
  }
}

export class Uncreate<T extends Mobject = Mobject> extends Create<T> {
  override interpolate(alpha: number): void {
    super.interpolate(1 - alpha);
  }

  override finish(context: AnimationContext): void {
    context.remove(this.mobject);
    this.lastAlpha = 1;
    this.finished = true;
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new Uncreate((map.get(this.mobject.id) ?? this.mobject) as T, this.cloneOptions());
  }
}

export class Write<T extends Mobject = Mobject> extends Create<T> {}

export class DrawBorderThenFill<T extends VMobject = VMobject> extends Animation<T> {
  private start?: T;

  override begin(context: AnimationContext): void {
    super.begin(context);
    this.start = this.mobject.copy();
    this.mobject.setFill(null, 0).pointwiseBecomePartial(this.start, 0, 0);
    context.add(this.mobject);
  }

  override interpolate(alpha: number): void {
    if (!this.start) return;
    if (alpha < 0.5) {
      this.mobject.become(this.start.copy()).setFill(null, 0).pointwiseBecomePartial(this.start, 0, alpha * 2);
    } else {
      this.mobject.become(this.start.copy());
      this.mobject.setOpacity((alpha - 0.5) * 2);
    }
  }

  override finish(context: AnimationContext): void {
    if (this.start) this.mobject.become(this.start.copy());
    this.finishLifecycle(context);
  }

  getStartingMobjectSnapshot(): T | undefined {
    return this.start;
  }

  get_starting_mobject_snapshot(): T | undefined {
    return this.getStartingMobjectSnapshot();
  }

  getDrawBoundsAtAlpha(alpha: number): readonly [number, number] {
    return [0, Math.max(0, Math.min(1, alpha * 2))];
  }

  get_draw_bounds_at_alpha(alpha: number): readonly [number, number] {
    return this.getDrawBoundsAtAlpha(alpha);
  }

  getFillOpacityAtAlpha(alpha: number): number {
    return Math.max(0, Math.min(1, (alpha - 0.5) * 2));
  }

  get_fill_opacity_at_alpha(alpha: number): number {
    return this.getFillOpacityAtAlpha(alpha);
  }

  isDrawingPhase(alpha: number): boolean {
    return alpha < 0.5;
  }

  is_drawing_phase(alpha: number): boolean {
    return this.isDrawingPhase(alpha);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new DrawBorderThenFill((map.get(this.mobject.id) ?? this.mobject) as T, this.cloneOptions());
  }
}

export class ShowCreation<T extends Mobject = Mobject> extends Create<T> {}

export class ShowIncreasingSubsets<T extends Mobject = Mobject> extends Animation<T> {
  private start?: T;

  override begin(context: AnimationContext): void {
    super.begin(context);
    this.start = this.mobject.copy();
    if (this.start.submobjects.length > 0) this.mobject.setSubmobjects([]);
    else this.mobject.setOpacity(0);
    context.add(this.mobject);
  }

  override interpolate(alpha: number): void {
    if (!this.start) return;
    if (this.start.submobjects.length === 0) {
      this.mobject.become(this.start.copy()).setOpacity(alpha);
      return;
    }
    const count = Math.min(this.start.submobjects.length, Math.ceil(alpha * this.start.submobjects.length));
    this.mobject.become(this.start.copy());
    this.mobject.setSubmobjects(this.start.submobjects.slice(0, count).map((submobject) => submobject.copy()));
  }

  override finish(context: AnimationContext): void {
    if (this.start) this.mobject.become(this.start.copy());
    this.finishLifecycle(context);
  }

  getStartingMobjectSnapshot(): T | undefined {
    return this.start;
  }

  get_starting_mobject_snapshot(): T | undefined {
    return this.getStartingMobjectSnapshot();
  }

  getSourceSubmobjects(): Mobject[] {
    return [...(this.start?.submobjects ?? this.mobject.submobjects)];
  }

  get_source_submobjects(): Mobject[] {
    return this.getSourceSubmobjects();
  }

  getVisibleCountAtAlpha(alpha: number): number {
    const count = this.getSourceSubmobjects().length;
    return Math.min(count, Math.ceil(Math.max(0, Math.min(1, alpha)) * count));
  }

  get_visible_count_at_alpha(alpha: number): number {
    return this.getVisibleCountAtAlpha(alpha);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new ShowIncreasingSubsets((map.get(this.mobject.id) ?? this.mobject) as T, this.cloneOptions());
  }
}

export class AddTextLetterByLetter<T extends Mobject = Mobject> extends ShowIncreasingSubsets<T> {
  constructor(mobject: T, options: AnimationOptions = {}) {
    if (mobject instanceof Text) mobject.getTextParts();
    super(mobject, options);
  }

  getTextParts(): Mobject[] {
    return this.mobject instanceof Text ? this.mobject.getTextParts() : [...this.mobject.submobjects];
  }

  get_text_parts(): Mobject[] {
    return this.getTextParts();
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new AddTextLetterByLetter((map.get(this.mobject.id) ?? this.mobject) as T, this.cloneOptions());
  }
}

export class RemoveTextLetterByLetter<T extends Mobject = Mobject> extends ShowIncreasingSubsets<T> {
  constructor(mobject: T, options: AnimationOptions = {}) {
    if (mobject instanceof Text) mobject.getTextParts();
    super(mobject, options);
  }

  getTextParts(): Mobject[] {
    return this.mobject instanceof Text ? this.mobject.getTextParts() : [...this.mobject.submobjects];
  }

  get_text_parts(): Mobject[] {
    return this.getTextParts();
  }

  override interpolate(alpha: number): void {
    super.interpolate(1 - alpha);
  }

  override finish(context: AnimationContext): void {
    context.remove(this.mobject);
    this.lastAlpha = 1;
    this.finished = true;
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new RemoveTextLetterByLetter((map.get(this.mobject.id) ?? this.mobject) as T, this.cloneOptions());
  }
}

export class ShowSubmobjectsOneByOne<T extends Mobject = Mobject> extends Animation<T> {
  private start?: T;

  override begin(context: AnimationContext): void {
    super.begin(context);
    this.start = this.mobject.copy();
    this.mobject.setSubmobjects([]);
    context.add(this.mobject);
  }

  override interpolate(alpha: number): void {
    if (!this.start) return;
    const count = this.start.submobjects.length;
    this.mobject.become(this.start.copy());
    if (count === 0) {
      this.mobject.setOpacity(alpha);
      return;
    }
    const index = Math.max(0, Math.min(count - 1, Math.ceil(alpha * count) - 1));
    this.mobject.setSubmobjects(alpha <= 0 ? [] : [this.start.submobjects[index]!.copy()]);
  }

  override finish(context: AnimationContext): void {
    this.interpolate(1);
    this.finishLifecycle(context);
  }

  getStartingMobjectSnapshot(): T | undefined {
    return this.start;
  }

  get_starting_mobject_snapshot(): T | undefined {
    return this.getStartingMobjectSnapshot();
  }

  getSourceSubmobjects(): Mobject[] {
    return [...(this.start?.submobjects ?? this.mobject.submobjects)];
  }

  get_source_submobjects(): Mobject[] {
    return this.getSourceSubmobjects();
  }

  getSubmobjectIndexAtAlpha(alpha: number): number | undefined {
    const count = this.getSourceSubmobjects().length;
    if (count === 0 || alpha <= 0) return undefined;
    return Math.max(0, Math.min(count - 1, Math.ceil(Math.max(0, Math.min(1, alpha)) * count) - 1));
  }

  get_submobject_index_at_alpha(alpha: number): number | undefined {
    return this.getSubmobjectIndexAtAlpha(alpha);
  }

  getCurrentSubmobject(alpha: number): Mobject | undefined {
    const index = this.getSubmobjectIndexAtAlpha(alpha);
    return index === undefined ? undefined : this.getSourceSubmobjects()[index];
  }

  get_current_submobject(alpha: number): Mobject | undefined {
    return this.getCurrentSubmobject(alpha);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new ShowSubmobjectsOneByOne((map.get(this.mobject.id) ?? this.mobject) as T, this.cloneOptions());
  }
}

export class AddTextWordByWord extends ShowIncreasingSubsets<Text> {
  constructor(text: Text, options: AnimationOptions = {}) {
    (text.options as { splitBy?: string }).splitBy = "words";
    text.setText(text.text);
    super(text, options);
  }

  getTextParts(): Mobject[] {
    return this.mobject.getTextParts();
  }

  get_text_parts(): Mobject[] {
    return this.getTextParts();
  }

  getWords(): string[] {
    return this.mobject.getTextParts().filter((part): part is Text => part instanceof Text).map((part) => part.text).filter((value) => value.trim().length > 0);
  }

  get_words(): string[] {
    return this.getWords();
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new AddTextWordByWord((map.get(this.mobject.id) ?? this.mobject) as Text, this.cloneOptions());
  }
}

export class TypeWithCursor extends Animation<Text> {
  protected start?: Text;
  readonly cursor: Mobject;
  readonly buff: number;
  readonly keepCursorY: boolean;
  readonly leaveCursorOn: boolean;

  constructor(text: Text, cursor: Mobject = defaultTypingCursor(text), options: CursorTypingOptions = {}) {
    text.getTextParts();
    const timePerChar = options.timePerChar ?? options.time_per_char ?? 0.1;
    super(text, { ...options, runTime: options.runTime ?? options.run_time ?? Math.max(timePerChar, text.getTextParts().length * timePerChar), introducer: options.introducer ?? true });
    this.cursor = cursor;
    this.buff = options.buff ?? 0.1;
    this.keepCursorY = options.keepCursorY ?? options.keep_cursor_y ?? true;
    this.leaveCursorOn = options.leaveCursorOn ?? options.leave_cursor_on ?? true;
  }

  override begin(context: AnimationContext): void {
    super.begin(context);
    this.start = this.mobject.copy();
    this.mobject.setSubmobjects([]);
    positionTypingCursor(this.cursor, this.mobject, this.start.submobjects[0], this.buff, this.keepCursorY);
    context.add(this.mobject);
    context.add(this.cursor);
  }

  override interpolate(alpha: number): void {
    if (!this.start) return;
    const count = Math.min(this.start.submobjects.length, Math.ceil(alpha * this.start.submobjects.length));
    this.mobject.become(this.start.copy()).setSubmobjects(this.start.submobjects.slice(0, count).map((part) => part.copy()));
    positionTypingCursor(this.cursor, this.mobject, this.mobject.submobjects.at(-1), this.buff, this.keepCursorY);
  }

  override finish(context: AnimationContext): void {
    if (this.start) this.mobject.become(this.start.copy());
    if (!this.leaveCursorOn) context.remove(this.cursor);
    this.finishLifecycle(context);
  }

  getCursor(): Mobject {
    return this.cursor;
  }

  get_cursor(): Mobject {
    return this.getCursor();
  }

  getBuff(): number {
    return this.buff;
  }

  get_buff(): number {
    return this.getBuff();
  }

  getKeepCursorY(): boolean {
    return this.keepCursorY;
  }

  get_keep_cursor_y(): boolean {
    return this.getKeepCursorY();
  }

  getLeaveCursorOn(): boolean {
    return this.leaveCursorOn;
  }

  get_leave_cursor_on(): boolean {
    return this.getLeaveCursorOn();
  }

  getTextParts(): Mobject[] {
    return this.start ? [...this.start.submobjects] : this.mobject.getTextParts();
  }

  get_text_parts(): Mobject[] {
    return this.getTextParts();
  }

  getVisibleCountAtAlpha(alpha: number): number {
    const count = this.getTextParts().length;
    return Math.min(count, Math.ceil(Math.max(0, Math.min(1, alpha)) * count));
  }

  get_visible_count_at_alpha(alpha: number): number {
    return this.getVisibleCountAtAlpha(alpha);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new TypeWithCursor((map.get(this.mobject.id) ?? this.mobject) as Text, this.cursor.copy(), {
      ...this.cloneOptions(),
      buff: this.buff,
      keepCursorY: this.keepCursorY,
      leaveCursorOn: this.leaveCursorOn
    });
  }
}

export class UntypeWithCursor extends TypeWithCursor {
  constructor(text: Text, cursor: Mobject = defaultTypingCursor(text), options: CursorTypingOptions = {}) {
    super(text, cursor, { ...options, introducer: options.introducer ?? false, remover: options.remover ?? true });
  }

  override interpolate(alpha: number): void {
    super.interpolate(1 - alpha);
  }

  override finish(context: AnimationContext): void {
    context.remove(this.mobject);
    if (!this.leaveCursorOn) context.remove(this.cursor);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new UntypeWithCursor((map.get(this.mobject.id) ?? this.mobject) as Text, this.cursor.copy(), {
      ...this.cloneOptions(),
      buff: this.buff,
      keepCursorY: this.keepCursorY,
      leaveCursorOn: this.leaveCursorOn
    });
  }
}

export class Unwrite<T extends Mobject = Mobject> extends Animation<T> {
  private start?: T;
  readonly reverse: boolean;

  constructor(mobject: T, options: UnwriteOptions = {}) {
    super(mobject, { ...options, remover: options.remover ?? true });
    this.reverse = options.reverse ?? true;
  }

  override begin(context: AnimationContext): void {
    super.begin(context);
    this.start = this.mobject.copy();
  }

  override interpolate(alpha: number): void {
    if (!this.start) return;
    const submobjects = this.start.submobjects;
    if (submobjects.length > 0) {
      const remaining = Math.max(0, Math.floor((1 - alpha) * submobjects.length + 1e-9));
      const visible = this.reverse ? submobjects.slice(0, remaining) : submobjects.slice(submobjects.length - remaining);
      this.mobject.become(this.start.copy()).setSubmobjects(visible.map((part) => part.copy()));
      return;
    }
    if (this.mobject instanceof VMobject && this.start instanceof VMobject) {
      const [from, to] = this.reverse ? [0, 1 - alpha] : [alpha, 1];
      this.mobject.pointwiseBecomePartial(this.start, from, to);
    } else {
      this.mobject.become(this.start.copy()).setOpacity(1 - alpha);
    }
  }

  override finish(context: AnimationContext): void {
    context.remove(this.mobject);
    this.lastAlpha = 1;
    this.finished = true;
  }

  getReverse(): boolean {
    return this.reverse;
  }

  get_reverse(): boolean {
    return this.getReverse();
  }

  getBoundsAtAlpha(alpha: number): [number, number] {
    const rated = clamp01(alpha);
    return this.reverse ? [0, 1 - rated] : [rated, 1];
  }

  get_bounds_at_alpha(alpha: number): [number, number] {
    return this.getBoundsAtAlpha(alpha);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new Unwrite((map.get(this.mobject.id) ?? this.mobject) as T, { ...this.cloneOptions(), reverse: this.reverse });
  }
}

export class FadeTransform<T extends Mobject = Mobject> extends Transform<T> {
  override interpolate(alpha: number): void {
    super.interpolate(alpha);
    this.mobject.setOpacity(Math.sin(Math.PI * alpha));
  }

  getOpacityAtAlpha(alpha: number): number {
    return Math.sin(Math.PI * clamp01(alpha));
  }

  get_opacity_at_alpha(alpha: number): number {
    return this.getOpacityAtAlpha(alpha);
  }
}

export class GrowFromCenter<T extends Mobject = Mobject> extends Animation<T> {
  protected start?: T;

  override begin(context: AnimationContext): void {
    super.begin(context);
    this.start = this.mobject.copy();
    this.mobject.scale(0);
    context.add(this.mobject);
  }

  override interpolate(alpha: number): void {
    if (!this.start) return;
    this.mobject.become(this.start.copy()).scale(alpha);
  }

  getStartMobject(): T | undefined {
    return this.start;
  }

  get_start_mobject(): T | undefined {
    return this.getStartMobject();
  }

  getScaleAtAlpha(alpha: number): number {
    return clamp01(alpha);
  }

  get_scale_at_alpha(alpha: number): number {
    return this.getScaleAtAlpha(alpha);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new GrowFromCenter((map.get(this.mobject.id) ?? this.mobject) as T, {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class GrowFromPoint<T extends Mobject = Mobject> extends GrowFromCenter<T> {
  constructor(mobject: T, readonly point: VectorLike = ORIGIN, options: AnimationOptions = {}) {
    super(mobject, options);
  }

  override begin(context: AnimationContext): void {
    Animation.prototype.begin.call(this, context);
    this.start = this.mobject.copy();
    this.mobject.scale(0, this.point);
    context.add(this.mobject);
  }

  override interpolate(alpha: number): void {
    if (!this.start) return;
    this.mobject.become(this.start.copy()).scale(alpha, this.point);
  }

  getPoint(): Point3 {
    return [this.point[0], this.point[1], this.point[2] ?? 0];
  }

  get_point(): Point3 {
    return this.getPoint();
  }

  getAnchorPoint(): Point3 {
    return this.getPoint();
  }

  get_anchor_point(): Point3 {
    return this.getAnchorPoint();
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new GrowFromPoint((map.get(this.mobject.id) ?? this.mobject) as T, this.point, {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class GrowFromEdge<T extends Mobject = Mobject> extends GrowFromPoint<T> {
  constructor(mobject: T, readonly edge: VectorLike = DOWN, options: AnimationOptions = {}) {
    super(mobject, mobject.getCriticalPoint(edge), options);
  }

  getEdge(): Point3 {
    return [this.edge[0], this.edge[1], this.edge[2] ?? 0];
  }

  get_edge(): Point3 {
    return this.getEdge();
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    const mobject = (map.get(this.mobject.id) ?? this.mobject) as T;
    return new GrowFromEdge(mobject, this.edge, {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class GrowArrow<T extends Mobject = Mobject> extends GrowFromPoint<T> {
  constructor(mobject: T, options: AnimationOptions = {}) {
    super(mobject, mobjectStartPoint(mobject), options);
  }

  getStartPoint(): Point3 {
    return this.getPoint();
  }

  get_start_point(): Point3 {
    return this.getStartPoint();
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    const mobject = (map.get(this.mobject.id) ?? this.mobject) as T;
    return new GrowArrow(mobject, {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}
export class SpinInFromNothing<T extends Mobject = Mobject> extends GrowFromCenter<T> {
  constructor(mobject: T, readonly angle = Math.PI, options: AnimationOptions = {}) {
    super(mobject, options);
  }

  override interpolate(alpha: number): void {
    if (!this.start) return;
    this.mobject
      .become(this.start.copy())
      .scale(alpha)
      .rotate(this.angle * (1 - alpha), this.start.getCenter());
  }

  getAngle(): number {
    return this.angle;
  }

  get_angle(): number {
    return this.getAngle();
  }

  getRotationAtAlpha(alpha: number): number {
    return this.angle * (1 - clamp01(alpha));
  }

  get_rotation_at_alpha(alpha: number): number {
    return this.getRotationAtAlpha(alpha);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new SpinInFromNothing((map.get(this.mobject.id) ?? this.mobject) as T, this.angle, {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class SpiralIn<T extends Mobject = Mobject> extends Animation<T> {
  private start?: T;
  private target?: T;

  constructor(mobject: T, readonly angle = Math.PI * 2, options: AnimationOptions = {}) {
    super(mobject, options);
  }

  override begin(context: AnimationContext): void {
    super.begin(context);
    this.target = this.mobject.copy();
    this.start = this.target.copy();
    const center = this.target.getCenter();
    const items = this.start.submobjects.length > 0 ? this.start.submobjects : [this.start];
    for (const item of items) item.rotate(this.angle).scale(0).moveTo(center);
    this.mobject.become(this.start.copy());
    context.add(this.mobject);
  }

  override interpolate(alpha: number): void {
    if (!this.start || !this.target) return;
    this.mobject.interpolate(this.start, this.target, alpha);
  }

  override finish(context: AnimationContext): void {
    if (this.target) this.mobject.become(this.target.copy());
    this.finishLifecycle(context);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new SpiralIn((map.get(this.mobject.id) ?? this.mobject) as T, this.angle, this.cloneOptions());
  }
}

export class Rotate<T extends Mobject = Mobject> extends Animation<T> {
  private start?: T;
  readonly angle: number;
  readonly aboutPoint: VectorLike;

  constructor(
    mobject: T,
    angleOrOptions: number | RotateOptions = Math.PI,
    aboutPointOrOptions: VectorLike | RotateOptions = ORIGIN,
    options: AnimationOptions = {}
  ) {
    const normalized = normalizeRotateConstructor(angleOrOptions, aboutPointOrOptions, options);
    super(mobject, normalized.options);
    this.angle = normalized.angle;
    this.aboutPoint = normalized.aboutPoint;
  }

  override begin(context: AnimationContext): void {
    super.begin(context);
    this.start = this.mobject.copy();
  }

  override interpolate(alpha: number): void {
    if (!this.start) return;
    this.mobject.become(this.start.copy()).rotate(this.angle * alpha, this.aboutPoint);
  }

  getAngle(): number {
    return this.angle;
  }

  get_angle(): number {
    return this.getAngle();
  }

  getAboutPoint(): Point3 {
    return [this.aboutPoint[0], this.aboutPoint[1], this.aboutPoint[2] ?? 0];
  }

  get_about_point(): Point3 {
    return this.getAboutPoint();
  }

  getRotationAtAlpha(alpha: number): number {
    return this.angle * clamp01(alpha);
  }

  get_rotation_at_alpha(alpha: number): number {
    return this.getRotationAtAlpha(alpha);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new Rotate((map.get(this.mobject.id) ?? this.mobject) as T, this.angle, this.aboutPoint, {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class Rotating<T extends Mobject = Mobject> extends Rotate<T> {
  constructor(mobject: T, options: RotateOptions = {}) {
    super(mobject, options.radians ?? options.angle ?? Math.PI * 2, options.aboutPoint ?? options.about_point ?? mobject.getCenter(), options);
  }
}

export class MoveAlongPath<T extends Mobject = Mobject> extends Animation<T> {
  constructor(
    mobject: T,
    readonly path: { points: readonly VectorLike[] },
    options: AnimationOptions = {}
  ) {
    super(mobject, options);
  }

  override interpolate(alpha: number): void {
    const points = this.path.points;
    if (points.length === 0) return;
    if (this.path instanceof VMobject) {
      this.mobject.moveTo(this.path.pointFromProportion(alpha));
      return;
    }
    const index = Math.min(points.length - 1, Math.floor(alpha * (points.length - 1)));
    this.mobject.moveTo(points[index]!);
  }

  getPath(): { points: readonly VectorLike[] } {
    return this.path;
  }

  get_path(): { points: readonly VectorLike[] } {
    return this.getPath();
  }

  getPointAtAlpha(alpha: number): Point3 | undefined {
    const points = this.path.points;
    if (points.length === 0) return undefined;
    const rated = clamp01(alpha);
    if (this.path instanceof VMobject) return this.path.pointFromProportion(rated);
    const index = Math.min(points.length - 1, Math.floor(rated * (points.length - 1)));
    const point = points[index]!;
    return [point[0], point[1], point[2] ?? 0];
  }

  get_point_at_alpha(alpha: number): Point3 | undefined {
    return this.getPointAtAlpha(alpha);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new MoveAlongPath((map.get(this.mobject.id) ?? this.mobject) as T, this.path, {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class Homotopy<T extends Mobject = Mobject> extends Animation<T> {
  private start?: T;

  constructor(
    readonly homotopy: (x: number, y: number, z: number, t: number) => VectorLike,
    mobject: T,
    options: AnimationOptions = {}
  ) {
    super(mobject, options);
  }

  override begin(context: AnimationContext): void {
    super.begin(context);
    this.start = this.mobject.copy();
  }

  override interpolate(alpha: number): void {
    if (!this.start) return;
    this.mobject.become(this.start.copy()).applyFunction(([x, y, z]) => this.homotopy(x, y, z, alpha));
  }

  getHomotopy(): (x: number, y: number, z: number, t: number) => VectorLike {
    return this.homotopy;
  }

  get_homotopy(): (x: number, y: number, z: number, t: number) => VectorLike {
    return this.getHomotopy();
  }

  getStartMobject(): T | undefined {
    return this.start;
  }

  get_start_mobject(): T | undefined {
    return this.getStartMobject();
  }

  getPointAtTime(point: VectorLike, time: number): Point3 {
    const mapped = this.homotopy(point[0], point[1], point[2] ?? 0, time);
    return [mapped[0], mapped[1], mapped[2] ?? 0];
  }

  get_point_at_time(point: VectorLike, time: number): Point3 {
    return this.getPointAtTime(point, time);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new Homotopy(this.homotopy, (map.get(this.mobject.id) ?? this.mobject) as T, {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class SmoothedVectorizedHomotopy<T extends Mobject = Mobject> extends Homotopy<T> {}

export class ComplexHomotopy<T extends Mobject = Mobject> extends Homotopy<T> {
  readonly complexFunction: (z: { re: number; im: number }, t: number) => { re: number; im: number };

  constructor(function_: (z: { re: number; im: number }, t: number) => { re: number; im: number }, mobject: T, options: AnimationOptions = {}) {
    super((x, y, z, t) => {
      const result = function_({ re: x, im: y }, t);
      return [result.re, result.im, z];
    }, mobject, options);
    this.complexFunction = function_;
  }

  getComplexFunction(): (z: { re: number; im: number }, t: number) => { re: number; im: number } {
    return this.complexFunction;
  }

  get_complex_function(): (z: { re: number; im: number }, t: number) => { re: number; im: number } {
    return this.getComplexFunction();
  }
}

export class PhaseFlow<T extends Mobject = Mobject> extends Homotopy<T> {
  readonly flowFunction: (point: Point3) => VectorLike;

  constructor(function_: (point: Point3) => VectorLike, mobject: T, options: AnimationOptions = {}) {
    super((x, y, z, t) => add([x, y, z], multiplyVector(function_([x, y, z]), t)), mobject, options);
    this.flowFunction = function_;
  }

  getFlowFunction(): (point: Point3) => VectorLike {
    return this.flowFunction;
  }

  get_flow_function(): (point: Point3) => VectorLike {
    return this.getFlowFunction();
  }

  getVectorAtPoint(point: VectorLike): Point3 {
    const vector = this.flowFunction([point[0], point[1], point[2] ?? 0]);
    return [vector[0], vector[1], vector[2] ?? 0];
  }

  get_vector_at_point(point: VectorLike): Point3 {
    return this.getVectorAtPoint(point);
  }
}

export class ApplyWave<T extends Mobject = Mobject> extends Homotopy<T> {
  readonly amplitude: number;
  readonly wavelength: number;

  constructor(mobject: T, amplitude = 0.25, wavelength = 2, options: AnimationOptions = {}) {
    super((x, y, z, t) => [x, y + amplitude * Math.sin((x / wavelength + t) * Math.PI * 2) * Math.sin(Math.PI * t), z], mobject, options);
    this.amplitude = amplitude;
    this.wavelength = wavelength;
  }

  getAmplitude(): number {
    return this.amplitude;
  }

  get_amplitude(): number {
    return this.getAmplitude();
  }

  getWavelength(): number {
    return this.wavelength;
  }

  get_wavelength(): number {
    return this.getWavelength();
  }

  getWaveOffset(x: number, time: number): number {
    return this.amplitude * Math.sin((x / this.wavelength + time) * Math.PI * 2) * Math.sin(Math.PI * time);
  }

  get_wave_offset(x: number, time: number): number {
    return this.getWaveOffset(x, time);
  }
}

export class ShowPassingFlash<T extends VMobject = VMobject> extends Animation<T> {
  private startPoints: Point3[] = [];

  constructor(mobject: T, readonly timeWidth = 0.2, options: AnimationOptions = {}) {
    super(mobject, options);
  }

  override begin(context: AnimationContext): void {
    super.begin(context);
    this.startPoints = [...this.mobject.points];
    context.add(this.mobject);
  }

  override interpolate(alpha: number): void {
    const lower = Math.max(0, alpha - this.timeWidth / 2);
    const upper = Math.min(1, alpha + this.timeWidth / 2);
    const start = Math.floor(lower * this.startPoints.length);
    const end = Math.max(start + 1, Math.ceil(upper * this.startPoints.length));
    this.mobject.setPoints(this.startPoints.slice(start, end));
  }

  override finish(context: AnimationContext): void {
    this.lastAlpha = 1;
    this.mobject.setPoints(this.startPoints);
    this.finishLifecycle(context);
    this.finished = true;
  }

  getTimeWidth(): number {
    return this.timeWidth;
  }

  get_time_width(): number {
    return this.getTimeWidth();
  }

  getStartPoints(): Point3[] {
    return this.startPoints.map((point) => [...point]);
  }

  get_start_points(): Point3[] {
    return this.getStartPoints();
  }

  getPartialBounds(alpha: number): [number, number] {
    const rated = clamp01(alpha);
    return [Math.max(0, rated - this.timeWidth / 2), Math.min(1, rated + this.timeWidth / 2)];
  }

  get_partial_bounds(alpha: number): [number, number] {
    return this.getPartialBounds(alpha);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new ShowPassingFlash((map.get(this.mobject.id) ?? this.mobject) as T, this.timeWidth, {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class ShowPassingFlashWithThinningStrokeWidth<T extends VMobject = VMobject> extends ShowPassingFlash<T> {
  private startStrokeWidth = 0;

  override begin(context: AnimationContext): void {
    super.begin(context);
    this.startStrokeWidth = this.mobject.strokeWidth;
  }

  override interpolate(alpha: number): void {
    super.interpolate(alpha);
    this.mobject.setStrokeWidth(this.startStrokeWidth * Math.sin(Math.PI * alpha), false);
  }

  override finish(context: AnimationContext): void {
    super.finish(context);
    this.mobject.setStrokeWidth(this.startStrokeWidth, false);
  }

  getStartStrokeWidth(): number {
    return this.startStrokeWidth;
  }

  get_start_stroke_width(): number {
    return this.getStartStrokeWidth();
  }

  getStrokeWidthAtAlpha(alpha: number): number {
    return this.startStrokeWidth * Math.sin(Math.PI * clamp01(alpha));
  }

  get_stroke_width_at_alpha(alpha: number): number {
    return this.getStrokeWidthAtAlpha(alpha);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new ShowPassingFlashWithThinningStrokeWidth((map.get(this.mobject.id) ?? this.mobject) as T, this.timeWidth, {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class ShowPassingFlashAround extends ShowPassingFlash<Rectangle> {
  constructor(mobject: Mobject, options: PassingFlashAroundOptions = {}) {
    super(surroundingRectangle(mobject, options), options.timeWidth ?? options.time_width ?? 0.2, options);
  }
}

export class ShowPassingFlashWithThinningStrokeWidthAround extends ShowPassingFlashWithThinningStrokeWidth<Rectangle> {
  constructor(mobject: Mobject, options: PassingFlashAroundOptions = {}) {
    super(surroundingRectangle(mobject, options), options.timeWidth ?? options.time_width ?? 0.2, options);
  }
}

export class ChangeSpeed<T extends Animation = Animation> extends Animation {
  constructor(
    readonly animation: T,
    readonly speedInfo: (alpha: number) => number = (alpha) => alpha,
    options: AnimationOptions = {}
  ) {
    const normalized = normalizeAnimationOptions(options);
    super(animation.mobject, { runTime: normalized.runTime ?? animation.runTime, rateFunc: normalized.rateFunc ?? animation.rateFunc });
  }

  override begin(context: AnimationContext): void {
    this.started = true;
    this.finished = false;
    this.lastAlpha = 0;
    this.startingMobject = this.mobject.copy();
    this.animation.begin(context);
  }

  override update(rawAlpha: number): void {
    this.lastAlpha = clamp01(rawAlpha);
    this.animation.update(this.getRatedAlpha(rawAlpha));
  }

  override finish(context: AnimationContext): void {
    this.lastAlpha = 1;
    this.animation.finish(context);
    this.finished = true;
  }

  getAnimation(): T {
    return this.animation;
  }

  get_animation(): T {
    return this.getAnimation();
  }

  getSpeedInfo(): (alpha: number) => number {
    return this.speedInfo;
  }

  get_speed_info(): (alpha: number) => number {
    return this.getSpeedInfo();
  }

  getMappedAlpha(rawAlpha: number): number {
    return clamp01(this.speedInfo(rawAlpha));
  }

  get_mapped_alpha(raw_alpha: number): number {
    return this.getMappedAlpha(raw_alpha);
  }

  getRatedAlpha(rawAlpha: number): number {
    return this.rateFunc(this.getMappedAlpha(rawAlpha));
  }

  get_rated_alpha(raw_alpha: number): number {
    return this.getRatedAlpha(raw_alpha);
  }

  getWrappedRunTime(): number {
    return this.animation.runTime;
  }

  get_wrapped_run_time(): number {
    return this.getWrappedRunTime();
  }

  getOriginalRunTime(): number {
    return this.getWrappedRunTime();
  }

  get_original_run_time(): number {
    return this.getOriginalRunTime();
  }

  override getAllMobjects(): Mobject[] {
    return this.animation.getAllMobjects();
  }

  override get_all_mobjects(): Mobject[] {
    return this.getAllMobjects();
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new ChangeSpeed(this.animation.cloneFor(map) as T, this.speedInfo, {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class UpdateFromFunc<T extends Mobject = Mobject> extends Animation<T> {
  constructor(mobject: T, readonly updateFunction: (mobject: T) => void, options: AnimationOptions = {}) {
    super(mobject, options);
  }

  override interpolate(_alpha: number): void {
    this.updateFunction(this.mobject);
  }

  getUpdateFunction(): (mobject: T) => void {
    return this.updateFunction;
  }

  get_update_function(): (mobject: T) => void {
    return this.getUpdateFunction();
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new UpdateFromFunc((map.get(this.mobject.id) ?? this.mobject) as T, this.updateFunction, {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class UpdateFromAlphaFunc<T extends Mobject = Mobject> extends Animation<T> {
  constructor(mobject: T, readonly updateFunction: (mobject: T, alpha: number) => void, options: AnimationOptions = {}) {
    super(mobject, options);
  }

  override interpolate(alpha: number): void {
    this.updateFunction(this.mobject, alpha);
  }

  getUpdateFunction(): (mobject: T, alpha: number) => void {
    return this.updateFunction;
  }

  get_update_function(): (mobject: T, alpha: number) => void {
    return this.getUpdateFunction();
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new UpdateFromAlphaFunc((map.get(this.mobject.id) ?? this.mobject) as T, this.updateFunction, {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class MaintainPositionRelativeTo<T extends Mobject = Mobject> extends Animation<T> {
  private offset: Point3 = ORIGIN;

  constructor(mobject: T, readonly trackedMobject: Mobject, options: AnimationOptions = {}) {
    super(mobject, options);
  }

  override begin(context: AnimationContext): void {
    super.begin(context);
    const own = this.mobject.getCenter();
    const tracked = this.trackedMobject.getCenter();
    this.offset = [own[0] - tracked[0], own[1] - tracked[1], own[2] - tracked[2]];
  }

  override interpolate(_alpha: number): void {
    const tracked = this.trackedMobject.getCenter();
    this.mobject.moveTo([tracked[0] + this.offset[0], tracked[1] + this.offset[1], tracked[2] + this.offset[2]]);
  }

  getTrackedMobject(): Mobject {
    return this.trackedMobject;
  }

  get_tracked_mobject(): Mobject {
    return this.getTrackedMobject();
  }

  getOffset(): Point3 {
    return [...this.offset];
  }

  get_offset(): Point3 {
    return this.getOffset();
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new MaintainPositionRelativeTo((map.get(this.mobject.id) ?? this.mobject) as T, map.get(this.trackedMobject.id) ?? this.trackedMobject, {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class Indicate<T extends Mobject = Mobject> extends Animation<T> {
  private start?: T;
  readonly scaleFactor: number;

  constructor(
    mobject: T,
    scaleFactorOrOptions: number | IndicateOptions = 1.2,
    options: AnimationOptions = {}
  ) {
    const normalized = normalizeIndicateConstructor(scaleFactorOrOptions, options);
    super(mobject, normalized.options);
    this.scaleFactor = normalized.scaleFactor;
  }

  override begin(context: AnimationContext): void {
    super.begin(context);
    this.start = this.mobject.copy();
  }

  override interpolate(alpha: number): void {
    if (!this.start) return;
    const pulse = 1 + (this.scaleFactor - 1) * Math.sin(Math.PI * alpha);
    this.mobject.become(this.start.copy()).scale(pulse);
  }

  getScaleFactor(): number {
    return this.scaleFactor;
  }

  get_scale_factor(): number {
    return this.getScaleFactor();
  }

  getScaleAtAlpha(alpha: number): number {
    return 1 + (this.scaleFactor - 1) * Math.sin(Math.PI * clamp01(alpha));
  }

  get_scale_at_alpha(alpha: number): number {
    return this.getScaleAtAlpha(alpha);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new Indicate((map.get(this.mobject.id) ?? this.mobject) as T, this.scaleFactor, {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class Wiggle<T extends Mobject = Mobject> extends Animation<T> {
  private start?: T;
  readonly rotationAngle: number;
  readonly scaleFactor: number;

  constructor(
    mobject: T,
    rotationAngleOrOptions: number | WiggleOptions = 0.12,
    scaleFactorOrOptions: number | WiggleOptions = 1.08,
    options: AnimationOptions = {}
  ) {
    const normalized = normalizeWiggleConstructor(rotationAngleOrOptions, scaleFactorOrOptions, options);
    super(mobject, normalized.options);
    this.rotationAngle = normalized.rotationAngle;
    this.scaleFactor = normalized.scaleFactor;
  }

  override begin(context: AnimationContext): void {
    super.begin(context);
    this.start = this.mobject.copy();
  }

  override interpolate(alpha: number): void {
    if (!this.start) return;
    const wiggle = Math.sin(alpha * Math.PI * 6);
    this.mobject
      .become(this.start.copy())
      .rotate(this.rotationAngle * wiggle)
      .scale(1 + (this.scaleFactor - 1) * Math.sin(Math.PI * alpha));
  }

  getRotationAngle(): number {
    return this.rotationAngle;
  }

  get_rotation_angle(): number {
    return this.getRotationAngle();
  }

  getScaleFactor(): number {
    return this.scaleFactor;
  }

  get_scale_factor(): number {
    return this.getScaleFactor();
  }

  getRotationAtAlpha(alpha: number): number {
    return this.rotationAngle * Math.sin(clamp01(alpha) * Math.PI * 6);
  }

  get_rotation_at_alpha(alpha: number): number {
    return this.getRotationAtAlpha(alpha);
  }

  getScaleAtAlpha(alpha: number): number {
    return 1 + (this.scaleFactor - 1) * Math.sin(Math.PI * clamp01(alpha));
  }

  get_scale_at_alpha(alpha: number): number {
    return this.getScaleAtAlpha(alpha);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new Wiggle((map.get(this.mobject.id) ?? this.mobject) as T, this.rotationAngle, this.scaleFactor, {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class Blink<T extends Mobject = Mobject> extends Animation<T> {
  readonly timeOn: number;
  readonly timeOff: number;
  readonly blinks: number;
  readonly hideAtEnd: boolean;
  private startOpacity = 1;

  constructor(mobject: T, options: BlinkOptions = {}) {
    const timeOn = options.timeOn ?? options.time_on ?? 0.5;
    const timeOff = options.timeOff ?? options.time_off ?? 0.5;
    const blinks = Math.max(1, Math.floor(options.blinks ?? 1));
    const hideAtEnd = options.hideAtEnd ?? options.hide_at_end ?? false;
    const cycleDuration = timeOn + timeOff;
    super(mobject, { ...options, runTime: options.runTime ?? options.run_time ?? blinks * cycleDuration + (hideAtEnd ? 0 : timeOn), rateFunc: options.rateFunc ?? options.rate_func ?? ((alpha) => alpha) });
    this.timeOn = timeOn;
    this.timeOff = timeOff;
    this.blinks = blinks;
    this.hideAtEnd = hideAtEnd;
  }

  override begin(context: AnimationContext): void {
    super.begin(context);
    this.startOpacity = this.mobject.opacity;
  }

  override interpolate(alpha: number): void {
    if (alpha >= 1) {
      this.mobject.setOpacity(this.hideAtEnd ? 0 : this.startOpacity);
      return;
    }
    const elapsed = alpha * this.runTime;
    const cycleDuration = this.timeOn + this.timeOff;
    const withinBlinkCycles = elapsed < this.blinks * cycleDuration;
    const visible = !withinBlinkCycles || elapsed % cycleDuration < this.timeOn;
    this.mobject.setOpacity(visible ? this.startOpacity : 0);
  }

  getTimeOn(): number {
    return this.timeOn;
  }

  get_time_on(): number {
    return this.getTimeOn();
  }

  getTimeOff(): number {
    return this.timeOff;
  }

  get_time_off(): number {
    return this.getTimeOff();
  }

  getBlinkCount(): number {
    return this.blinks;
  }

  get_blink_count(): number {
    return this.getBlinkCount();
  }

  getHideAtEnd(): boolean {
    return this.hideAtEnd;
  }

  get_hide_at_end(): boolean {
    return this.getHideAtEnd();
  }

  getCycleDuration(): number {
    return this.timeOn + this.timeOff;
  }

  get_cycle_duration(): number {
    return this.getCycleDuration();
  }

  getStartOpacity(): number {
    return this.startOpacity;
  }

  get_start_opacity(): number {
    return this.getStartOpacity();
  }

  isVisibleAtAlpha(alpha: number): boolean {
    const rated = clamp01(alpha);
    if (rated >= 1) return !this.hideAtEnd;
    const elapsed = rated * this.runTime;
    const withinBlinkCycles = elapsed < this.blinks * this.getCycleDuration();
    return !withinBlinkCycles || elapsed % this.getCycleDuration() < this.timeOn;
  }

  is_visible_at_alpha(alpha: number): boolean {
    return this.isVisibleAtAlpha(alpha);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new Blink((map.get(this.mobject.id) ?? this.mobject) as T, {
      timeOn: this.timeOn,
      timeOff: this.timeOff,
      blinks: this.blinks,
      hideAtEnd: this.hideAtEnd,
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class Circumscribe<T extends Mobject = Mobject> extends Animation<T> {
  readonly outline: Rectangle;
  readonly buff: number;
  readonly color: string;
  readonly strokeWidth: number;

  constructor(mobject: T, options: CircumscribeOptions = {}) {
    super(mobject, options);
    this.buff = options.buff ?? 0.15;
    this.color = options.color ?? "#ffff00";
    this.strokeWidth = options.strokeWidth ?? options.stroke_width ?? 3;
    const box = mobject.getBoundingBox();
    this.outline = new Rectangle(box.width + 2 * this.buff, box.height + 2 * this.buff, { fill: null, stroke: this.color, strokeWidth: this.strokeWidth }).moveTo(box.center);
  }

  override begin(context: AnimationContext): void {
    super.begin(context);
    context.add(this.outline);
  }

  override interpolate(alpha: number): void {
    this.outline.setOpacity(Math.sin(Math.PI * alpha));
  }

  override finish(context: AnimationContext): void {
    this.lastAlpha = 1;
    context.remove(this.outline);
    this.finishLifecycle(context);
    this.finished = true;
  }

  getOutline(): Rectangle {
    return this.outline;
  }

  get_outline(): Rectangle {
    return this.getOutline();
  }

  getBuff(): number {
    return this.buff;
  }

  get_buff(): number {
    return this.getBuff();
  }

  getColor(): string {
    return this.color;
  }

  get_color(): string {
    return this.getColor();
  }

  getStrokeWidth(): number {
    return this.strokeWidth;
  }

  get_stroke_width(): number {
    return this.getStrokeWidth();
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new Circumscribe((map.get(this.mobject.id) ?? this.mobject) as T, {
      buff: this.buff,
      color: this.color,
      strokeWidth: this.strokeWidth,
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class FocusOn extends Transform {
  readonly point: Point3;
  readonly color: string;
  readonly radius: number;
  readonly scaleFactor: number;
  readonly focusMobject: Circle;

  constructor(point: VectorLike = ORIGIN, options: FocusOnOptions = {}) {
    const p: Point3 = [point[0], point[1], point[2] ?? 0];
    const color = options.color ?? "#ffff00";
    const radius = options.radius ?? 0.15;
    const scaleFactor = options.scaleFactor ?? options.scale_factor ?? 4;
    const dot = new Circle(radius, { fill: color, stroke: color }).moveTo(p);
    super(dot, dot.copy().scale(scaleFactor).setOpacity(0), options);
    this.point = p;
    this.color = color;
    this.radius = radius;
    this.scaleFactor = scaleFactor;
    this.focusMobject = dot;
  }

  getPoint(): Point3 {
    return [...this.point];
  }

  get_point(): Point3 {
    return this.getPoint();
  }

  getColor(): string {
    return this.color;
  }

  get_color(): string {
    return this.getColor();
  }

  getRadius(): number {
    return this.radius;
  }

  get_radius(): number {
    return this.getRadius();
  }

  getScaleFactor(): number {
    return this.scaleFactor;
  }

  get_scale_factor(): number {
    return this.getScaleFactor();
  }

  getFocusMobject(): Circle {
    return this.focusMobject;
  }

  get_focus_mobject(): Circle {
    return this.getFocusMobject();
  }

  override cloneFor(_map: Map<string, Mobject>): Animation {
    return new FocusOn(this.point, {
      color: this.color,
      radius: this.radius,
      scaleFactor: this.scaleFactor,
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }
}

export class AnimationGroup extends Animation {
  readonly animations: Animation[];
  readonly lagRatio: number;
  private readonly starts: number[];
  private readonly groupRunTime: number;

  constructor(...items: Array<Animation | AnimationGroupOptions>) {
    const options = extractGroupOptions(items);
    const animations = items.filter((item): item is Animation => item instanceof Animation);
    const first = animations[0]?.mobject ?? new Mobject();
    const { starts, duration } = groupTiming(animations, options.lagRatio ?? 0);
    super(first, { ...options, runTime: options.runTime ?? duration });
    this.animations = animations;
    this.lagRatio = options.lagRatio ?? 0;
    this.starts = starts;
    this.groupRunTime = duration;
  }

  override begin(context: AnimationContext): void {
    this.started = true;
    this.finished = false;
    this.lastAlpha = 0;
    for (const animation of this.animations) animation.begin(context);
  }

  override update(rawAlpha: number): void {
    this.lastAlpha = clamp01(rawAlpha);
    const elapsed = clamp01(rawAlpha) * this.groupRunTime;
    this.animations.forEach((animation, index) => {
      const local = animation.runTime <= 0 ? 1 : (elapsed - this.starts[index]!) / animation.runTime;
      animation.update(clamp01(local));
    });
  }

  override finish(context: AnimationContext): void {
    this.lastAlpha = 1;
    for (const animation of this.animations) animation.finish(context);
    this.finished = true;
  }

  getAnimations(): Animation[] {
    return [...this.animations];
  }

  get_animations(): Animation[] {
    return this.getAnimations();
  }

  getAnimation(index: number): Animation | undefined {
    return this.animations[index - 1];
  }

  get_animation(index: number): Animation | undefined {
    return this.getAnimation(index);
  }

  getAnimationAtIndex(index: number): Animation | undefined {
    return this.animations[index];
  }

  get_animation_at_index(index: number): Animation | undefined {
    return this.getAnimationAtIndex(index);
  }

  getAnimationCount(): number {
    return this.animations.length;
  }

  get_animation_count(): number {
    return this.getAnimationCount();
  }

  getLagRatio(): number {
    return this.lagRatio;
  }

  get_lag_ratio(): number {
    return this.getLagRatio();
  }

  getStarts(): number[] {
    return [...this.starts];
  }

  get_starts(): number[] {
    return this.getStarts();
  }

  getEnds(): number[] {
    return this.animations.map((animation, index) => this.starts[index]! + animation.runTime);
  }

  get_ends(): number[] {
    return this.getEnds();
  }

  getTimings(): Array<readonly [number, number]> {
    return this.animations.map((animation, index) => [this.starts[index]!, this.starts[index]! + animation.runTime] as const);
  }

  get_timings(): Array<readonly [number, number]> {
    return this.getTimings();
  }

  getGroupRunTime(): number {
    return this.groupRunTime;
  }

  get_group_run_time(): number {
    return this.getGroupRunTime();
  }

  getAnimationTiming(index: number): readonly [number, number] | undefined {
    const animation = this.getAnimation(index);
    const start = this.starts[index - 1];
    return animation && start !== undefined ? [start, start + animation.runTime] as const : undefined;
  }

  get_animation_timing(index: number): readonly [number, number] | undefined {
    return this.getAnimationTiming(index);
  }

  getAnimationTimingAtIndex(index: number): readonly [number, number] | undefined {
    const animation = this.getAnimationAtIndex(index);
    const start = this.starts[index];
    return animation && start !== undefined ? [start, start + animation.runTime] as const : undefined;
  }

  get_animation_timing_at_index(index: number): readonly [number, number] | undefined {
    return this.getAnimationTimingAtIndex(index);
  }

  getAnimationStart(index: number): number | undefined {
    return this.getAnimationTiming(index)?.[0];
  }

  get_animation_start(index: number): number | undefined {
    return this.getAnimationStart(index);
  }

  getAnimationEnd(index: number): number | undefined {
    return this.getAnimationTiming(index)?.[1];
  }

  get_animation_end(index: number): number | undefined {
    return this.getAnimationEnd(index);
  }

  getAnimationStartAtIndex(index: number): number | undefined {
    return this.getAnimationTimingAtIndex(index)?.[0];
  }

  get_animation_start_at_index(index: number): number | undefined {
    return this.getAnimationStartAtIndex(index);
  }

  getAnimationEndAtIndex(index: number): number | undefined {
    return this.getAnimationTimingAtIndex(index)?.[1];
  }

  get_animation_end_at_index(index: number): number | undefined {
    return this.getAnimationEndAtIndex(index);
  }

  getAnimationAtTime(time: number): Animation | undefined {
    return this.getAnimationsAtTime(time).at(-1);
  }

  get_animation_at_time(time: number): Animation | undefined {
    return this.getAnimationAtTime(time);
  }

  getAnimationsAtTime(time: number): Animation[] {
    return this.animations.filter((animation, index) => {
      const start = this.starts[index]!;
      const end = start + animation.runTime;
      return time >= start && time <= end;
    });
  }

  get_animations_at_time(time: number): Animation[] {
    return this.getAnimationsAtTime(time);
  }

  getActiveAnimations(time: number): Animation[] {
    return this.getAnimationsAtTime(time);
  }

  get_active_animations(time: number): Animation[] {
    return this.getActiveAnimations(time);
  }

  getAlphaForAnimation(index: number, time: number): number | undefined {
    const animation = this.getAnimation(index);
    const start = this.starts[index - 1];
    if (!animation || start === undefined) return undefined;
    return animation.runTime <= 0 ? 1 : clamp01((time - start) / animation.runTime);
  }

  get_alpha_for_animation(index: number, time: number): number | undefined {
    return this.getAlphaForAnimation(index, time);
  }

  getAlphaForAnimationAtIndex(index: number, time: number): number | undefined {
    const animation = this.getAnimationAtIndex(index);
    const start = this.starts[index];
    if (!animation || start === undefined) return undefined;
    return animation.runTime <= 0 ? 1 : clamp01((time - start) / animation.runTime);
  }

  get_alpha_for_animation_at_index(index: number, time: number): number | undefined {
    return this.getAlphaForAnimationAtIndex(index, time);
  }

  getTimeForAnimation(index: number, alpha: number): number | undefined {
    const animation = this.getAnimation(index);
    const start = this.starts[index - 1];
    if (!animation || start === undefined) return undefined;
    return start + clamp01(alpha) * animation.runTime;
  }

  get_time_for_animation(index: number, alpha: number): number | undefined {
    return this.getTimeForAnimation(index, alpha);
  }

  getTimeForAnimationAtIndex(index: number, alpha: number): number | undefined {
    const animation = this.getAnimationAtIndex(index);
    const start = this.starts[index];
    if (!animation || start === undefined) return undefined;
    return start + clamp01(alpha) * animation.runTime;
  }

  get_time_for_animation_at_index(index: number, alpha: number): number | undefined {
    return this.getTimeForAnimationAtIndex(index, alpha);
  }

  override getAllMobjects(): Mobject[] {
    return Array.from(new Map(this.animations.flatMap((animation) => animation.getAllMobjects()).map((mobject) => [mobject.id, mobject])).values());
  }

  override get_all_mobjects(): Mobject[] {
    return this.getAllMobjects();
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new AnimationGroup(...this.animations.map((animation) => animation.cloneFor(map)), {
      ...this.cloneOptions(),
      lagRatio: this.lagRatio
    });
  }
}

export class FadeTransformPieces<T extends Mobject = Mobject> extends AnimationGroup {
  readonly sourceMobject: T;
  readonly targetMobject: Mobject;
  readonly sourcePieces: readonly Mobject[];
  readonly targetPieces: readonly Mobject[];

  constructor(source: T, target: Mobject, options: AnimationOptions = {}) {
    const sourcePieces = source.submobjects.length > 0 ? source.submobjects : [source];
    const targetPieces = target.submobjects.length > 0 ? target.submobjects : [target];
    const count = Math.max(sourcePieces.length, targetPieces.length);
    const animations: Animation[] = [];
    for (let index = 0; index < count; index += 1) {
      const sourcePiece = sourcePieces[index];
      const targetPiece = targetPieces[index];
      if (sourcePiece && targetPiece) animations.push(new FadeTransform(sourcePiece, targetPiece, options));
      else if (sourcePiece) animations.push(new FadeOut(sourcePiece, ORIGIN, options));
      else if (targetPiece) animations.push(new FadeIn(targetPiece, ORIGIN, options));
    }
    super(...animations, options);
    this.sourceMobject = source;
    this.targetMobject = target;
    this.sourcePieces = [...sourcePieces];
    this.targetPieces = [...targetPieces];
  }

  getSourceMobject(): T {
    return this.sourceMobject;
  }

  get_source_mobject(): T {
    return this.getSourceMobject();
  }

  getTargetMobject(): Mobject {
    return this.targetMobject;
  }

  get_target_mobject(): Mobject {
    return this.getTargetMobject();
  }

  getSourcePieces(): Mobject[] {
    return [...this.sourcePieces];
  }

  get_source_pieces(): Mobject[] {
    return this.getSourcePieces();
  }

  getTargetPieces(): Mobject[] {
    return [...this.targetPieces];
  }

  get_target_pieces(): Mobject[] {
    return this.getTargetPieces();
  }
}

export class AnimationOnSurroundingRectangle extends AnimationGroup {
  readonly rectangle: Rectangle;
  readonly sourceMobject: Mobject;

  constructor(
    mobject: Mobject,
    animationFactory: (rectangle: Rectangle) => Animation = (rectangle) => new ShowPassingFlash(rectangle),
    options: AnimationOptions & { buff?: number; color?: string; strokeWidth?: number } = {}
  ) {
    const rectangle = surroundingRectangle(mobject, options);
    super(animationFactory(rectangle), options);
    this.rectangle = rectangle;
    this.sourceMobject = mobject;
  }

  getRectangle(): Rectangle {
    return this.rectangle;
  }

  get_rectangle(): Rectangle {
    return this.getRectangle();
  }

  getSourceMobject(): Mobject {
    return this.sourceMobject;
  }

  get_source_mobject(): Mobject {
    return this.getSourceMobject();
  }

  getInnerAnimation(): Animation | undefined {
    return this.animations[0];
  }

  get_inner_animation(): Animation | undefined {
    return this.getInnerAnimation();
  }
}

export class CyclicReplace extends AnimationGroup {
  constructor(...items: Array<Mobject | AnimationGroupOptions>) {
    const options = extractMobjectGroupOptions(items);
    const mobjects = items.filter((item): item is Mobject => item instanceof Mobject);
    const animations = mobjects.map((mobject, index) => {
      const target = mobject.copy().moveTo(mobjects[(index + 1) % mobjects.length]?.getCenter() ?? mobject.getCenter());
      return new Transform(mobject, target, options);
    });
    super(...animations, options);
  }
}

export class Swap extends CyclicReplace {
  constructor(mobject1: Mobject, mobject2: Mobject, options: AnimationGroupOptions = {}) {
    super(mobject1, mobject2, options);
  }
}

export class LaggedStart extends AnimationGroup {
  constructor(...items: Array<Animation | AnimationGroupOptions>) {
    const options = extractGroupOptions(items);
    const animations = items.filter((item): item is Animation => item instanceof Animation);
    super(...animations, { ...options, lagRatio: options.lagRatio ?? 0.05 });
  }
}

export class LaggedStartMap extends LaggedStart {
  constructor(
    animationFactory: (mobject: Mobject) => Animation,
    mobject: Mobject,
    options: AnimationGroupOptions = {}
  ) {
    super(...mobject.submobjects.map((submobject) => animationFactory(submobject)), options);
  }
}

export class TransformMatchingAbstractBase extends AnimationGroup {
  readonly sourceMobject: Mobject;
  readonly targetMobject: Mobject;
  readonly matchingOptions: TransformMatchingOptions;

  static getMobjectParts(mobject: Mobject): Mobject[] {
    return mobject.submobjects.length > 0 ? [...mobject.submobjects] : [mobject];
  }

  static getMobjectKey(mobject: Mobject): string {
    return mobject instanceof Text ? mobject.text : mobject.constructor.name;
  }

  constructor(source: Mobject, target: Mobject, options: TransformMatchingOptions = {}) {
    const Constructor = new.target as typeof TransformMatchingAbstractBase;
    const sourceParts = shapeMapFor(source, Constructor.getMobjectParts, Constructor.getMobjectKey);
    const targetParts = shapeMapFor(target, Constructor.getMobjectParts, Constructor.getMobjectKey);
    const animations: Animation[] = [];
    const sourceMismatches: Mobject[] = [];
    const targetMismatches: Mobject[] = [];
    const keyMap = options.keyMap ?? options.key_map ?? {};
    for (const [key, sourceQueue] of sourceParts) {
      const targetQueue = targetParts.get(keyMap[key] ?? key) ?? [];
      for (const sourcePart of sourceQueue) {
        const targetPart = targetQueue.shift();
        if (targetPart) animations.push(new Transform(sourcePart, targetPart, options));
        else sourceMismatches.push(sourcePart);
      }
    }
    for (const targetQueue of targetParts.values()) {
      targetMismatches.push(...targetQueue);
    }
    const useFadeTransform = options.fadeTransformMismatches ?? options.fade_transform_mismatches ?? false;
    const useTransform = options.transformMismatches ?? options.transform_mismatches ?? false;
    if (useFadeTransform || useTransform) {
      const count = Math.max(sourceMismatches.length, targetMismatches.length);
      for (let index = 0; index < count; index += 1) {
        const sourcePart = sourceMismatches[index];
        const targetPart = targetMismatches[index];
        if (sourcePart && targetPart) animations.push(useFadeTransform ? new FadeTransform(sourcePart, targetPart, options) : new Transform(sourcePart, targetPart, options));
        else if (sourcePart) animations.push(new FadeOut(sourcePart, ORIGIN, options));
        else if (targetPart) animations.push(new FadeIn(targetPart, ORIGIN, options));
      }
    } else {
      for (const sourcePart of sourceMismatches) animations.push(new FadeOut(sourcePart, ORIGIN, options));
      for (const targetPart of targetMismatches) animations.push(new FadeIn(targetPart, ORIGIN, options));
    }
    super(...animations, options);
    this.sourceMobject = source;
    this.targetMobject = target;
    this.matchingOptions = { ...options };
  }

  getMobjectParts(mobject: Mobject): Mobject[] {
    const Constructor = this.constructor as typeof TransformMatchingAbstractBase;
    return Constructor.getMobjectParts(mobject);
  }

  get_mobject_parts(mobject: Mobject): Mobject[] {
    return this.getMobjectParts(mobject);
  }

  getMobjectKey(mobject: Mobject): string {
    const Constructor = this.constructor as typeof TransformMatchingAbstractBase;
    return Constructor.getMobjectKey(mobject);
  }

  get_mobject_key(mobject: Mobject): string {
    return this.getMobjectKey(mobject);
  }

  getShapeMap(mobject: Mobject): Map<string, Mobject[]> {
    return shapeMapFor(mobject, (value) => this.getMobjectParts(value), (value) => this.getMobjectKey(value));
  }

  get_shape_map(mobject: Mobject): Map<string, Mobject[]> {
    return this.getShapeMap(mobject);
  }

  getSourceMobject(): Mobject {
    return this.sourceMobject;
  }

  get_source_mobject(): Mobject {
    return this.getSourceMobject();
  }

  getTargetMobject(): Mobject {
    return this.targetMobject;
  }

  get_target_mobject(): Mobject {
    return this.getTargetMobject();
  }

  getMatchingOptions(): TransformMatchingOptions {
    return { ...this.matchingOptions };
  }

  get_matching_options(): TransformMatchingOptions {
    return this.getMatchingOptions();
  }

  getKeyMap(): Record<string, string> {
    return { ...(this.matchingOptions.keyMap ?? this.matchingOptions.key_map ?? {}) };
  }

  get_key_map(): Record<string, string> {
    return this.getKeyMap();
  }

  getTransformMismatches(): boolean {
    return this.matchingOptions.transformMismatches ?? this.matchingOptions.transform_mismatches ?? false;
  }

  get_transform_mismatches(): boolean {
    return this.getTransformMismatches();
  }

  getFadeTransformMismatches(): boolean {
    return this.matchingOptions.fadeTransformMismatches ?? this.matchingOptions.fade_transform_mismatches ?? false;
  }

  get_fade_transform_mismatches(): boolean {
    return this.getFadeTransformMismatches();
  }

  getSourceShapeMap(): Map<string, Mobject[]> {
    return this.getShapeMap(this.sourceMobject);
  }

  get_source_shape_map(): Map<string, Mobject[]> {
    return this.getSourceShapeMap();
  }

  getTargetShapeMap(): Map<string, Mobject[]> {
    return this.getShapeMap(this.targetMobject);
  }

  get_target_shape_map(): Map<string, Mobject[]> {
    return this.getTargetShapeMap();
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    const Constructor = this.constructor as new (source: Mobject, target: Mobject, options?: TransformMatchingOptions) => TransformMatchingAbstractBase;
    return new Constructor(map.get(this.sourceMobject.id) ?? this.sourceMobject, this.targetMobject.copy(), this.matchingOptions);
  }
}

export class TransformMatchingParts extends TransformMatchingAbstractBase {}

export class TransformMatchingShapes extends TransformMatchingAbstractBase {
  static override getMobjectKey(mobject: Mobject): string {
    const points = mobject.getAllPoints();
    if (points.length === 0) return mobject.constructor.name;
    const center = mobject.getCenter();
    const height = Math.max(mobject.getHeight(), 1e-12);
    return points.map(([x, y, z]) => `${((x - center[0]) / height).toFixed(3)},${((y - center[1]) / height).toFixed(3)},${((z - center[2]) / height).toFixed(3)}`).join(";");
  }
}

export class TransformMatchingTex extends TransformMatchingAbstractBase {
  static override getMobjectKey(mobject: Mobject): string {
    return mobject instanceof Text ? mobject.text : super.getMobjectKey(mobject);
  }
}

function shapeMapFor(
  mobject: Mobject,
  getParts: (mobject: Mobject) => Mobject[],
  getKey: (mobject: Mobject) => string
): Map<string, Mobject[]> {
  const parts = new Map<string, Mobject[]>();
  getParts(mobject).forEach((part) => {
    const key = getKey(part);
    const queue = parts.get(key);
    if (queue) queue.push(part);
    else parts.set(key, [part]);
  });
  return parts;
}

function interpolatePartialFamily(mobject: Mobject, start: Mobject, lower: number, upper: number): void {
  if (mobject instanceof VMobject && start instanceof VMobject && start.getNumPoints() > 0) {
    mobject.pointwiseBecomePartial(start, lower, upper);
  } else if (start.submobjects.length === 0) {
    mobject.setOpacity(Math.max(0, Math.min(1, upper - lower)));
  }
  const count = Math.min(mobject.submobjects.length, start.submobjects.length);
  for (let index = 0; index < count; index += 1) {
    interpolatePartialFamily(mobject.submobjects[index]!, start.submobjects[index]!, lower, upper);
  }
}

export class Flash extends AnimationGroup {
  readonly point: Point3;
  readonly rayCount: number;
  readonly flashRadius: number;
  readonly lineLength: number;
  readonly color: string;
  readonly strokeWidth: number;

  constructor(point: VectorLike = ORIGIN, options: FlashOptions = {}) {
    const p: Point3 = [point[0], point[1], point[2] ?? 0];
    const rayCount = options.numLines ?? options.num_lines ?? 12;
    const flashRadius = options.flashRadius ?? options.flash_radius ?? 0.6;
    const lineLength = options.lineLength ?? options.line_length ?? 0.4;
    const color = options.color ?? "#ffff00";
    const strokeWidth = options.strokeWidth ?? options.stroke_width ?? 3;
    const innerRadius = Math.max(0, flashRadius - lineLength);
    const rays = Array.from({ length: rayCount }, (_, index) => {
      const angle = (index / rayCount) * Math.PI * 2;
      const start: VectorLike = [p[0] + Math.cos(angle) * innerRadius, p[1] + Math.sin(angle) * innerRadius, p[2]];
      const end: VectorLike = [p[0] + Math.cos(angle) * flashRadius, p[1] + Math.sin(angle) * flashRadius, p[2]];
      return new FadeOut(new Line(start, end, { stroke: color, strokeWidth }), ORIGIN, options);
    });
    super(...rays, options);
    this.point = p;
    this.rayCount = rayCount;
    this.flashRadius = flashRadius;
    this.lineLength = lineLength;
    this.color = color;
    this.strokeWidth = strokeWidth;
  }

  getPoint(): Point3 {
    return [...this.point];
  }

  get_point(): Point3 {
    return this.getPoint();
  }

  getRayCount(): number {
    return this.rayCount;
  }

  get_ray_count(): number {
    return this.getRayCount();
  }

  getFlashRadius(): number {
    return this.flashRadius;
  }

  get_flash_radius(): number {
    return this.getFlashRadius();
  }

  getLineLength(): number {
    return this.lineLength;
  }

  get_line_length(): number {
    return this.getLineLength();
  }

  getColor(): string {
    return this.color;
  }

  get_color(): string {
    return this.getColor();
  }

  getStrokeWidth(): number {
    return this.strokeWidth;
  }

  get_stroke_width(): number {
    return this.getStrokeWidth();
  }
}

export class Broadcast extends AnimationGroup {
  readonly point: Point3;
  readonly radii: readonly number[];
  readonly color: string;
  readonly strokeWidth: number;

  constructor(point: VectorLike = ORIGIN, options: BroadcastOptions = {}) {
    const p: Point3 = [point[0], point[1], point[2] ?? 0];
    const radii = [...(options.radii ?? [0.6, 1.2, 1.8])];
    const color = options.color ?? "#ffff00";
    const strokeWidth = options.strokeWidth ?? options.stroke_width ?? 3;
    const circles = radii.map((radius) => {
      const circle = new Circle(radius, { fill: null, stroke: color, strokeWidth }).moveTo(p);
      return new FadeOut(circle, ORIGIN, options);
    });
    super(...circles, options);
    this.point = p;
    this.radii = radii;
    this.color = color;
    this.strokeWidth = strokeWidth;
  }

  getPoint(): Point3 {
    return [...this.point];
  }

  get_point(): Point3 {
    return this.getPoint();
  }

  getRadii(): number[] {
    return [...this.radii];
  }

  get_radii(): number[] {
    return this.getRadii();
  }

  getColor(): string {
    return this.color;
  }

  get_color(): string {
    return this.getColor();
  }

  getStrokeWidth(): number {
    return this.strokeWidth;
  }

  get_stroke_width(): number {
    return this.getStrokeWidth();
  }
}

export class AnimatedBoundary extends AnimationGroup {
  readonly sourceMobject: VMobject;
  readonly outline: VMobject;
  readonly color: string;
  readonly strokeWidth: number;
  readonly timeWidth: number;

  constructor(mobject: VMobject, options: AnimatedBoundaryOptions = {}) {
    const color = options.color ?? "#ffff00";
    const strokeWidth = options.strokeWidth ?? options.stroke_width ?? Math.max(2, mobject.strokeWidth);
    const timeWidth = options.timeWidth ?? options.time_width ?? 0.25;
    const outline = mobject.copy().setFill(null, 0).setStroke(color, strokeWidth);
    super(new ShowPassingFlash(outline, timeWidth, options), options);
    this.sourceMobject = mobject;
    this.outline = outline;
    this.color = color;
    this.strokeWidth = strokeWidth;
    this.timeWidth = timeWidth;
  }

  getSourceMobject(): VMobject {
    return this.sourceMobject;
  }

  get_source_mobject(): VMobject {
    return this.getSourceMobject();
  }

  getOutline(): VMobject {
    return this.outline;
  }

  get_outline(): VMobject {
    return this.getOutline();
  }

  getColor(): string {
    return this.color;
  }

  get_color(): string {
    return this.getColor();
  }

  getStrokeWidth(): number {
    return this.strokeWidth;
  }

  get_stroke_width(): number {
    return this.getStrokeWidth();
  }

  getTimeWidth(): number {
    return this.timeWidth;
  }

  get_time_width(): number {
    return this.getTimeWidth();
  }
}

export class Succession extends AnimationGroup {
  constructor(...items: Array<Animation | AnimationGroupOptions>) {
    const options = extractGroupOptions(items);
    const animations = items.filter((item): item is Animation => item instanceof Animation);
    super(...animations, { ...options, lagRatio: 1 });
  }

  override update(rawAlpha: number): void {
    const segment = 1 / this.animations.length;
    for (let index = 0; index < this.animations.length; index += 1) {
      const local = (rawAlpha - index * segment) / segment;
      this.animations[index]!.update(clamp01(local));
    }
  }
}

export class ShowCreationThenFadeOut<T extends Mobject = Mobject> extends Succession {
  constructor(mobject: T, options: AnimationOptions = {}) {
    super(new Create(mobject, options), new FadeOut(mobject, ORIGIN, options));
  }
}

export class ShowCreationThenDestruction<T extends Mobject = Mobject> extends ShowCreationThenFadeOut<T> {}

function multiplyVector(vector: VectorLike, factor: number): Point3 {
  return [vector[0] * factor, vector[1] * factor, (vector[2] ?? 0) * factor];
}

function isZeroVector(vector: VectorLike): boolean {
  return Math.abs(vector[0]) < 1e-12 && Math.abs(vector[1]) < 1e-12 && Math.abs(vector[2] ?? 0) < 1e-12;
}

function mobjectStartPoint(mobject: Mobject): Point3 {
  const candidate = mobject as unknown as { getStart?: () => Point3 };
  if (mobject instanceof VMobject && mobject.points.length > 0 && candidate.getStart) return candidate.getStart();
  const first = mobject.submobjects[0] as unknown as { getStart?: () => Point3 } | undefined;
  if (first?.getStart) return first.getStart();
  if (candidate.getStart) return candidate.getStart();
  return mobject.getCenter();
}

function surroundingRectangle(mobject: Mobject, options: { buff?: number; color?: string; strokeWidth?: number; stroke_width?: number } = {}): Rectangle {
  const box = mobject.getBoundingBox();
  return new Rectangle(box.width + 2 * (options.buff ?? 0.15), box.height + 2 * (options.buff ?? 0.15), {
    fill: null,
    stroke: options.color ?? "#ffff00",
    strokeWidth: options.strokeWidth ?? options.stroke_width ?? 3
  }).moveTo(box.center);
}

function defaultTypingCursor(text: Text): Rectangle {
  return new Rectangle(0.08, Math.max(0.25, text.getHeight()), {
    fill: "#dddddd",
    fillOpacity: 1,
    stroke: "#dddddd",
    strokeWidth: 1
  });
}

function positionTypingCursor(cursor: Mobject, text: Text, lastPart: Mobject | undefined, buff: number, keepCursorY: boolean): void {
  const target = lastPart ?? text;
  cursor.nextTo(target, RIGHT, buff);
  if (keepCursorY) cursor.setY(text.getCenter()[1]);
}

function normalizeRotateConstructor(
  angleOrOptions: number | RotateOptions,
  aboutPointOrOptions: VectorLike | RotateOptions,
  options: AnimationOptions
): { angle: number; aboutPoint: VectorLike; options: AnimationOptions } {
  if (isRotateOptions(angleOrOptions)) {
    return {
      angle: angleOrOptions.angle ?? angleOrOptions.radians ?? Math.PI,
      aboutPoint: angleOrOptions.aboutPoint ?? angleOrOptions.about_point ?? ORIGIN,
      options: angleOrOptions
    };
  }
  if (isRotateOptions(aboutPointOrOptions)) {
    return {
      angle: angleOrOptions,
      aboutPoint: aboutPointOrOptions.aboutPoint ?? aboutPointOrOptions.about_point ?? ORIGIN,
      options: aboutPointOrOptions
    };
  }
  return { angle: angleOrOptions, aboutPoint: aboutPointOrOptions, options };
}

function isRotateOptions(value: number | VectorLike | RotateOptions): value is RotateOptions {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeIndicateConstructor(scaleFactorOrOptions: number | IndicateOptions, options: AnimationOptions): { scaleFactor: number; options: AnimationOptions } {
  if (isIndicateOptions(scaleFactorOrOptions)) {
    return {
      scaleFactor: scaleFactorOrOptions.scaleFactor ?? scaleFactorOrOptions.scale_factor ?? 1.2,
      options: scaleFactorOrOptions
    };
  }
  return { scaleFactor: scaleFactorOrOptions, options };
}

function normalizeWiggleConstructor(
  rotationAngleOrOptions: number | WiggleOptions,
  scaleFactorOrOptions: number | WiggleOptions,
  options: AnimationOptions
): { rotationAngle: number; scaleFactor: number; options: AnimationOptions } {
  if (isWiggleOptions(rotationAngleOrOptions)) {
    return {
      rotationAngle: rotationAngleOrOptions.rotationAngle ?? rotationAngleOrOptions.rotation_angle ?? 0.12,
      scaleFactor: rotationAngleOrOptions.scaleFactor ?? rotationAngleOrOptions.scale_factor ?? 1.08,
      options: rotationAngleOrOptions
    };
  }
  if (isWiggleOptions(scaleFactorOrOptions)) {
    return {
      rotationAngle: rotationAngleOrOptions,
      scaleFactor: scaleFactorOrOptions.scaleFactor ?? scaleFactorOrOptions.scale_factor ?? 1.08,
      options: scaleFactorOrOptions
    };
  }
  return { rotationAngle: rotationAngleOrOptions, scaleFactor: scaleFactorOrOptions, options };
}

function isIndicateOptions(value: number | IndicateOptions): value is IndicateOptions {
  return isPlainOptions(value);
}

function isWiggleOptions(value: number | WiggleOptions): value is WiggleOptions {
  return isPlainOptions(value);
}

function isPlainOptions(value: unknown): boolean {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function animationEndState(animation: Animation): Mobject {
  const mobject = animation.mobject.copy();
  const clone = animation.cloneFor(new Map([[animation.mobject.id, mobject]]));
  const context: AnimationContext = { add: () => {}, remove: () => {} };
  clone.begin(context);
  clone.update(1);
  clone.finish(context);
  return mobject;
}

function extractGroupOptions(items: Array<Animation | AnimationGroupOptions>): AnimationGroupOptions {
  const last = items.at(-1);
  if (last && !(last instanceof Animation)) {
    items.pop();
    return normalizeAnimationGroupOptions(last);
  }
  return {};
}

function extractMobjectGroupOptions(items: Array<Mobject | AnimationGroupOptions>): AnimationGroupOptions {
  const last = items.at(-1);
  if (last && !(last instanceof Mobject)) {
    items.pop();
    return normalizeAnimationGroupOptions(last);
  }
  return {};
}

export function normalizeAnimationOptions<T extends AnimationOptions>(options: T): T & { runTime?: number; rateFunc?: RateFunction } {
  const normalized = { ...options } as T & { runTime?: number; rateFunc?: RateFunction };
  const runTime = options.runTime ?? options.run_time;
  const rateFunc = options.rateFunc ?? options.rate_func;
  if (runTime !== undefined) normalized.runTime = runTime;
  if (rateFunc !== undefined) normalized.rateFunc = rateFunc;
  return normalized;
}

export function normalizeAnimationGroupOptions<T extends AnimationGroupOptions>(options: T): T & { runTime?: number; rateFunc?: RateFunction; lagRatio?: number } {
  const normalized = normalizeAnimationOptions(options) as T & { runTime?: number; rateFunc?: RateFunction; lagRatio?: number };
  const lagRatio = normalized.lagRatio ?? normalized.lag_ratio;
  if (lagRatio !== undefined) normalized.lagRatio = lagRatio;
  return normalized;
}

function groupTiming(animations: readonly Animation[], lagRatio: number): { starts: number[]; duration: number } {
  const starts: number[] = [];
  let cursor = 0;
  let duration = 0;
  for (const animation of animations) {
    starts.push(cursor);
    duration = Math.max(duration, cursor + animation.runTime);
    cursor += animation.runTime * lagRatio;
  }
  return { starts, duration };
}
