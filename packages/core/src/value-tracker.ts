import { Mobject } from "./mobject.js";

export interface ComplexValue {
  re: number;
  im: number;
}

export type ComplexLike = number | ComplexValue | readonly [number, number];

export interface ValueTrackerState {
  value: number;
  finite: boolean;
}

export interface ComplexValueTrackerState extends ComplexValue {
  magnitude: number;
  argument: number;
  finite: boolean;
}

export class ValueTracker extends Mobject {
  constructor(private value: number) {
    super();
  }

  getValue(): number {
    return this.value;
  }

  get_value(): number {
    return this.getValue();
  }

  setValue(value: number): this {
    this.value = value;
    return this;
  }

  set_value(value: number): this {
    return this.setValue(value);
  }

  incrementValue(delta: number): this {
    this.value += delta;
    return this;
  }

  increment_value(delta: number): this {
    return this.incrementValue(delta);
  }

  addValue(delta: number): ValueTracker {
    return new ValueTracker(this.value + delta);
  }

  add_value(delta: number): ValueTracker {
    return this.addValue(delta);
  }

  subtractValue(delta: number): ValueTracker {
    return new ValueTracker(this.value - delta);
  }

  subtract_value(delta: number): ValueTracker {
    return this.subtractValue(delta);
  }

  multiplyValue(factor: number): ValueTracker {
    return new ValueTracker(this.value * factor);
  }

  multiply_value(factor: number): ValueTracker {
    return this.multiplyValue(factor);
  }

  divideValue(divisor: number): ValueTracker {
    return new ValueTracker(this.value / divisor);
  }

  divide_value(divisor: number): ValueTracker {
    return this.divideValue(divisor);
  }

  floorDivide(divisor: number): ValueTracker {
    return new ValueTracker(Math.floor(this.value / divisor));
  }

  floor_divide(divisor: number): ValueTracker {
    return this.floorDivide(divisor);
  }

  mod(divisor: number): ValueTracker {
    return new ValueTracker(((this.value % divisor) + divisor) % divisor);
  }

  modulo(divisor: number): ValueTracker {
    return this.mod(divisor);
  }

  modulo_value(divisor: number): ValueTracker {
    return this.mod(divisor);
  }

  mod_value(divisor: number): ValueTracker {
    return this.mod(divisor);
  }

  pow(power: number): ValueTracker {
    return new ValueTracker(this.value ** power);
  }

  powerValue(power: number): ValueTracker {
    return this.pow(power);
  }

  power_value(power: number): ValueTracker {
    return this.powerValue(power);
  }

  clampValue(min: number, max: number): ValueTracker {
    return new ValueTracker(Math.min(max, Math.max(min, this.value)));
  }

  clamp_value(min: number, max: number): ValueTracker {
    return this.clampValue(min, max);
  }

  getState(): ValueTrackerState {
    return { value: this.value, finite: Number.isFinite(this.value) };
  }

  get_state(): ValueTrackerState {
    return this.getState();
  }

  setState(state: ValueTrackerState | number): this {
    return this.setValue(typeof state === "number" ? state : state.value);
  }

  set_state(state: ValueTrackerState | number): this {
    return this.setState(state);
  }

  copyWithValue(value: number): ValueTracker {
    return new ValueTracker(value);
  }

  copy_with_value(value: number): ValueTracker {
    return this.copyWithValue(value);
  }

  clone(): ValueTracker {
    return this.copyWithValue(this.value);
  }

  getDistanceToValue(value: number): number {
    return value - this.value;
  }

  get_distance_to_value(value: number): number {
    return this.getDistanceToValue(value);
  }

  interpolateValue(target: number, alpha: number): number {
    return this.value + (target - this.value) * alpha;
  }

  interpolate_value(target: number, alpha: number): number {
    return this.interpolateValue(target, alpha);
  }

  getAlpha(minValue: number, maxValue: number): number {
    const span = maxValue - minValue;
    return Math.abs(span) <= 1e-12 ? 0 : (this.value - minValue) / span;
  }

  get_alpha(min_value: number, max_value: number): number {
    return this.getAlpha(min_value, max_value);
  }

  getClampedAlpha(minValue: number, maxValue: number): number {
    return Math.max(0, Math.min(1, this.getAlpha(minValue, maxValue)));
  }

  get_clamped_alpha(min_value: number, max_value: number): number {
    return this.getClampedAlpha(min_value, max_value);
  }

  setValueFromAlpha(alpha: number, minValue: number, maxValue: number): this {
    return this.setValue(minValue + (maxValue - minValue) * alpha);
  }

  set_value_from_alpha(alpha: number, min_value: number, max_value: number): this {
    return this.setValueFromAlpha(alpha, min_value, max_value);
  }

  copyWithAlpha(alpha: number, minValue: number, maxValue: number): ValueTracker {
    return this.copyWithValue(minValue + (maxValue - minValue) * alpha);
  }

  copy_with_alpha(alpha: number, min_value: number, max_value: number): ValueTracker {
    return this.copyWithAlpha(alpha, min_value, max_value);
  }

  isFinite(): boolean {
    return Number.isFinite(this.value);
  }

  is_finite(): boolean {
    return this.isFinite();
  }

  valueOf(): number {
    return this.value;
  }

  override become(other: Mobject): this {
    super.become(other);
    if (other instanceof ValueTracker) this.value = other.getValue();
    return this;
  }

  override interpolate(start: Mobject, end: Mobject, alpha: number): this {
    super.interpolate(start, end, alpha);
    if (start instanceof ValueTracker && end instanceof ValueTracker) {
      this.value = start.getValue() + (end.getValue() - start.getValue()) * alpha;
    }
    return this;
  }
}

export class ComplexValueTracker extends Mobject {
  private complexValue: ComplexValue;

  constructor(value: ComplexLike) {
    const complex = toComplex(value);
    super();
    this.complexValue = complex;
  }

  getValue(): ComplexValue {
    return { ...this.complexValue };
  }

  get_value(): ComplexValue {
    return this.getValue();
  }

  getComplexValue(): ComplexValue {
    return this.getValue();
  }

  get_complex_value(): ComplexValue {
    return this.getComplexValue();
  }

  getRealValue(): number {
    return this.complexValue.re;
  }

  get_real_value(): number {
    return this.getRealValue();
  }

  getImaginaryValue(): number {
    return this.complexValue.im;
  }

  get_imaginary_value(): number {
    return this.getImaginaryValue();
  }

  setValue(value: ComplexLike): this {
    this.complexValue = toComplex(value);
    return this;
  }

  set_value(value: ComplexLike): this {
    return this.setValue(value);
  }

  incrementValue(delta: ComplexLike): this {
    const complex = toComplex(delta);
    return this.setValue({ re: this.complexValue.re + complex.re, im: this.complexValue.im + complex.im });
  }

  increment_value(delta: ComplexLike): this {
    return this.incrementValue(delta);
  }

  addValue(delta: ComplexLike): ComplexValueTracker {
    const complex = toComplex(delta);
    return new ComplexValueTracker({ re: this.complexValue.re + complex.re, im: this.complexValue.im + complex.im });
  }

  add_value(delta: ComplexLike): ComplexValueTracker {
    return this.addValue(delta);
  }

  subtractValue(delta: ComplexLike): ComplexValueTracker {
    const complex = toComplex(delta);
    return new ComplexValueTracker({ re: this.complexValue.re - complex.re, im: this.complexValue.im - complex.im });
  }

  subtract_value(delta: ComplexLike): ComplexValueTracker {
    return this.subtractValue(delta);
  }

  multiplyValue(factor: ComplexLike): ComplexValueTracker {
    const complex = toComplex(factor);
    return new ComplexValueTracker({
      re: this.complexValue.re * complex.re - this.complexValue.im * complex.im,
      im: this.complexValue.re * complex.im + this.complexValue.im * complex.re
    });
  }

  multiply_value(factor: ComplexLike): ComplexValueTracker {
    return this.multiplyValue(factor);
  }

  divideValue(divisor: ComplexLike): ComplexValueTracker {
    const complex = toComplex(divisor);
    const denominator = complex.re ** 2 + complex.im ** 2;
    return new ComplexValueTracker({
      re: (this.complexValue.re * complex.re + this.complexValue.im * complex.im) / denominator,
      im: (this.complexValue.im * complex.re - this.complexValue.re * complex.im) / denominator
    });
  }

  divide_value(divisor: ComplexLike): ComplexValueTracker {
    return this.divideValue(divisor);
  }

  conjugateValue(): ComplexValueTracker {
    return new ComplexValueTracker({ re: this.complexValue.re, im: -this.complexValue.im });
  }

  conjugate_value(): ComplexValueTracker {
    return this.conjugateValue();
  }

  getMagnitude(): number {
    return Math.hypot(this.complexValue.re, this.complexValue.im);
  }

  get_magnitude(): number {
    return this.getMagnitude();
  }

  getArgument(): number {
    return Math.atan2(this.complexValue.im, this.complexValue.re);
  }

  get_argument(): number {
    return this.getArgument();
  }

  toArray(): [number, number] {
    return [this.complexValue.re, this.complexValue.im];
  }

  to_array(): [number, number] {
    return this.toArray();
  }

  getState(): ComplexValueTrackerState {
    return {
      re: this.complexValue.re,
      im: this.complexValue.im,
      magnitude: this.getMagnitude(),
      argument: this.getArgument(),
      finite: this.isFinite()
    };
  }

  get_state(): ComplexValueTrackerState {
    return this.getState();
  }

  setState(state: ComplexLike | ComplexValueTrackerState): this {
    return this.setValue(state);
  }

  set_state(state: ComplexLike | ComplexValueTrackerState): this {
    return this.setState(state);
  }

  copyWithValue(value: ComplexLike): ComplexValueTracker {
    return new ComplexValueTracker(value);
  }

  copy_with_value(value: ComplexLike): ComplexValueTracker {
    return this.copyWithValue(value);
  }

  clone(): ComplexValueTracker {
    return this.copyWithValue(this.getValue());
  }

  getDistanceToValue(value: ComplexLike): ComplexValue {
    const target = toComplex(value);
    return { re: target.re - this.complexValue.re, im: target.im - this.complexValue.im };
  }

  get_distance_to_value(value: ComplexLike): ComplexValue {
    return this.getDistanceToValue(value);
  }

  interpolateValue(target: ComplexLike, alpha: number): ComplexValue {
    const value = toComplex(target);
    return {
      re: this.complexValue.re + (value.re - this.complexValue.re) * alpha,
      im: this.complexValue.im + (value.im - this.complexValue.im) * alpha
    };
  }

  interpolate_value(target: ComplexLike, alpha: number): ComplexValue {
    return this.interpolateValue(target, alpha);
  }

  getAlpha(start: ComplexLike, end: ComplexLike): number {
    const a = toComplex(start);
    const b = toComplex(end);
    const dx = b.re - a.re;
    const dy = b.im - a.im;
    const denominator = dx * dx + dy * dy;
    if (denominator <= 1e-24) return 0;
    return ((this.complexValue.re - a.re) * dx + (this.complexValue.im - a.im) * dy) / denominator;
  }

  get_alpha(start: ComplexLike, end: ComplexLike): number {
    return this.getAlpha(start, end);
  }

  getClampedAlpha(start: ComplexLike, end: ComplexLike): number {
    return Math.max(0, Math.min(1, this.getAlpha(start, end)));
  }

  get_clamped_alpha(start: ComplexLike, end: ComplexLike): number {
    return this.getClampedAlpha(start, end);
  }

  setValueFromAlpha(alpha: number, start: ComplexLike, end: ComplexLike): this {
    const a = toComplex(start);
    const b = toComplex(end);
    return this.setValue({ re: a.re + (b.re - a.re) * alpha, im: a.im + (b.im - a.im) * alpha });
  }

  set_value_from_alpha(alpha: number, start: ComplexLike, end: ComplexLike): this {
    return this.setValueFromAlpha(alpha, start, end);
  }

  copyWithAlpha(alpha: number, start: ComplexLike, end: ComplexLike): ComplexValueTracker {
    const a = toComplex(start);
    const b = toComplex(end);
    return this.copyWithValue({ re: a.re + (b.re - a.re) * alpha, im: a.im + (b.im - a.im) * alpha });
  }

  copy_with_alpha(alpha: number, start: ComplexLike, end: ComplexLike): ComplexValueTracker {
    return this.copyWithAlpha(alpha, start, end);
  }

  isFinite(): boolean {
    return Number.isFinite(this.complexValue.re) && Number.isFinite(this.complexValue.im);
  }

  is_finite(): boolean {
    return this.isFinite();
  }

  override valueOf(): number {
    return this.complexValue.re;
  }

  override become(other: Mobject): this {
    super.become(other);
    if (other instanceof ComplexValueTracker) this.setValue(other.getValue());
    return this;
  }

  override interpolate(start: Mobject, end: Mobject, alpha: number): this {
    super.interpolate(start, end, alpha);
    if (start instanceof ComplexValueTracker && end instanceof ComplexValueTracker) {
      const a = start.getValue();
      const b = end.getValue();
      this.setValue({ re: a.re + (b.re - a.re) * alpha, im: a.im + (b.im - a.im) * alpha });
    }
    return this;
  }
}

function toComplex(value: ComplexLike): ComplexValue {
  if (typeof value === "number") return { re: value, im: 0 };
  if ("re" in value) return { re: value.re, im: value.im };
  return { re: value[0], im: value[1] };
}
