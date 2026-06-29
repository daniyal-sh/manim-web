import { BLUE, colorGradient, GREEN, WHITE, YELLOW, type Color } from "./color.js";
import { CoordinateSystem } from "./coordinate-system.js";
import { DecimalNumber, type DecimalNumberOptions } from "./numbers.js";
import { Dot, Line, Polygon, Rectangle } from "./shapes.js";
import { MathTex, Text, type TextOptions } from "./text.js";
import { VGroup, VMobject, type VMobjectOptions } from "./vmobject.js";
import type { Point3, VectorLike } from "./vector.js";

interface PlottedGraph extends VMobject {
  underlyingFunction?: (x: number) => number;
  xRange?: readonly [number, number] | readonly [number, number, number];
}

export interface ParametricFunctionOptions extends VMobjectOptions {
  tRange?: readonly [number, number] | readonly [number, number, number];
  t_range?: readonly [number, number] | readonly [number, number, number];
  samples?: number;
  discontinuities?: readonly number[];
  dt?: number;
  useSmoothing?: boolean;
  use_smoothing?: boolean;
}

export interface FunctionGraphOptions extends ParametricFunctionOptions {
  xRange?: readonly [number, number] | readonly [number, number, number];
  x_range?: readonly [number, number] | readonly [number, number, number];
}

export interface ImplicitFunctionOptions extends VMobjectOptions {
  xRange?: readonly [number, number];
  x_range?: readonly [number, number];
  yRange?: readonly [number, number];
  y_range?: readonly [number, number];
  resolution?: number | readonly [number, number];
  samples?: number | readonly [number, number];
  level?: number;
}

export interface LineGraph extends VGroup {
  lineGraph: VMobject;
  vertexDots: VGroup;
  xValues: number[];
  yValues: number[];
}

export interface LineGraphOptions extends VMobjectOptions {
  addVertexDots?: boolean;
  add_vertex_dots?: boolean;
  vertexDotRadius?: number;
  vertex_dot_radius?: number;
  vertexDotColor?: Color;
  vertex_dot_color?: Color;
  vertexDotStyle?: VMobjectOptions;
  vertex_dot_style?: VMobjectOptions;
}

export type RiemannSampleType = "left" | "right" | "center";

export interface RiemannRectangleOptions extends VMobjectOptions {
  inputSampleType?: RiemannSampleType;
  input_sample_type?: RiemannSampleType;
  boundedGraph?: VMobject;
  bounded_graph?: VMobject;
  widthScaleFactor?: number;
  width_scale_factor?: number;
  colors?: readonly Color[];
  showSignedArea?: boolean;
  show_signed_area?: boolean;
}

export interface SecantSlopeGroup extends VGroup {
  secantLine: Line;
  dxLine: Line;
  dfLine: Line;
  dxLabel?: Text;
  dfLabel?: Text;
}

export interface SecantSlopeGroupOptions extends VMobjectOptions {
  dxLabel?: string | Text;
  dx_label?: string | Text;
  dfLabel?: string | Text;
  df_label?: string | Text;
  labelFontSize?: number;
  label_font_size?: number;
  secantLineLength?: number;
  secant_line_length?: number;
  secantLineColor?: Color;
  secant_line_color?: Color;
  dxLineColor?: Color;
  dx_line_color?: Color;
  dfLineColor?: Color;
  df_line_color?: Color;
  dxLineWidth?: number;
  dx_line_width?: number;
  dfLineWidth?: number;
  df_line_width?: number;
  dxLabelColor?: Color;
  dx_label_color?: Color;
  dfLabelColor?: Color;
  df_label_color?: Color;
}

export interface TLabelOptions {
  triangleSize?: number;
  triangle_size?: number;
  triangleColor?: Color;
  triangle_color?: Color;
  color?: Color;
  lineColor?: Color;
  line_color?: Color;
  labelColor?: Color;
  label_color?: Color;
  fontSize?: number;
  font_size?: number;
  lineConfig?: VMobjectOptions;
  line_config?: VMobjectOptions;
}

export interface GraphLabelOptions {
  xValue?: number;
  x_value?: number;
  direction?: VectorLike;
  buff?: number;
  color?: Color;
  fontSize?: number;
  font_size?: number;
  labelConfig?: TextOptions;
  label_config?: TextOptions;
  dot?: boolean;
  dotConfig?: VMobjectOptions & { radius?: number; color?: Color };
  dot_config?: VMobjectOptions & { radius?: number; color?: Color };
}

export interface NumberLineOptions extends NumberLabelOptions {
  length?: number;
  includeTicks?: boolean;
  include_ticks?: boolean;
  includeNumbers?: boolean;
  include_numbers?: boolean;
  numbersToInclude?: readonly number[];
  numbers_to_include?: readonly number[];
  numbersWithElongatedTicks?: readonly number[];
  numbers_with_elongated_ticks?: readonly number[];
  numbersToExclude?: readonly number[];
  numbers_to_exclude?: readonly number[];
  excludeOriginTick?: boolean;
  exclude_origin_tick?: boolean;
  tickSize?: number;
  tick_size?: number;
  elongatedTickSize?: number;
  elongated_tick_size?: number;
  longerTickMultiple?: number;
  longer_tick_multiple?: number;
  decimalNumberConfig?: DecimalNumberOptions;
  decimal_number_config?: DecimalNumberOptions;
  scaling?: ScaleBase;
}

export interface ScaleBase {
  readonly customLabels: boolean;
  readonly custom_labels: boolean;
  function(value: number): number;
  inverseFunction(value: number): number;
  inverse_function(value: number): number;
  getCustomLabels?(values: readonly number[], unitDecimalPlaces?: number, options?: NumberLabelOptions): Text[];
  get_custom_labels?(values: readonly number[], unitDecimalPlaces?: number, options?: NumberLabelOptions): Text[];
}

export class NumberLine extends VGroup {
  readonly range: readonly [number, number, number];
  readonly lineLength: number;
  readonly numberLineOptions: NumberLineOptions;
  readonly scaling: ScaleBase;

  constructor(range?: readonly [number, number, number], lineLength?: number, options?: NumberLineOptions);
  constructor(range?: readonly [number, number, number], options?: NumberLineOptions);
  constructor(range: readonly [number, number, number] = [-6, 6, 1], lineLengthOrOptions: number | NumberLineOptions = range[1] - range[0], options: NumberLineOptions = {}) {
    super();
    const settings = typeof lineLengthOrOptions === "number" ? options : lineLengthOrOptions;
    this.range = range;
    this.lineLength = typeof lineLengthOrOptions === "number" ? lineLengthOrOptions : (settings.length ?? range[1] - range[0]);
    this.numberLineOptions = { ...settings };
    this.scaling = settings.scaling ?? new LinearBase();
    this.add(new Line(this.numberToPoint(this.scaling.function(range[0])), this.numberToPoint(this.scaling.function(range[1]))));
    if (settings.includeTicks ?? settings.include_ticks ?? true) {
      for (const x of this.filteredValues(this.getTickRange())) {
        this.add(this.getTick(x, this.tickSizeForValue(x)));
      }
    }
    if (settings.includeNumbers ?? settings.include_numbers ?? false) {
      const values = this.filteredValues(settings.numbersToInclude ?? settings.numbers_to_include ?? this.getTickRange());
      if (this.scaling.customLabels && this.scaling.getCustomLabels) {
        const labels = this.scaling.getCustomLabels(values, settings.decimalNumberConfig?.numDecimalPlaces ?? settings.decimal_number_config?.numDecimalPlaces ?? 0, settings);
        this.addLabels(Object.fromEntries(values.map((value, index) => [value, labels[index]!])), settings);
      } else {
        this.addNumbers(values);
      }
    }
  }

  numberToPoint(value: number): Point3 {
    const unscaled = this.scaling.inverseFunction(value);
    return [unscaled * this.getUnitSize(), 0, 0];
  }

  number_to_point(value: number): Point3 {
    return this.numberToPoint(value);
  }

  n2p(value: number): Point3 {
    return this.numberToPoint(value);
  }

  pointToNumber(point: VectorLike): number {
    return this.scaling.function(point[0] / this.getUnitSize());
  }

  point_to_number(point: VectorLike): number {
    return this.pointToNumber(point);
  }

  p2n(point: VectorLike): number {
    return this.pointToNumber(point);
  }

  getValueFromPoint(point: VectorLike): number {
    return this.pointToNumber(point);
  }

  get_value_from_point(point: VectorLike): number {
    return this.getValueFromPoint(point);
  }

  getNumber(point: VectorLike): number {
    return this.pointToNumber(point);
  }

  get_number(point: VectorLike): number {
    return this.getNumber(point);
  }

  getRange(): readonly [number, number, number] {
    return this.range;
  }

  get_range(): readonly [number, number, number] {
    return this.getRange();
  }

  getNumberLineOptions(): NumberLineOptions {
    return { ...this.numberLineOptions };
  }

  get_number_line_options(): NumberLineOptions {
    return this.getNumberLineOptions();
  }

  getScaling(): ScaleBase {
    return this.scaling;
  }

  get_scaling(): ScaleBase {
    return this.getScaling();
  }

  getLine(): Line | undefined {
    return this.submobjects.find((mobject): mobject is Line => mobject instanceof Line);
  }

  get_line(): Line | undefined {
    return this.getLine();
  }

  getLength(): number {
    return this.lineLength;
  }

  get_length(): number {
    return this.getLength();
  }

  getStartValue(): number {
    return this.range[0];
  }

  get_start_value(): number {
    return this.getStartValue();
  }

  getEndValue(): number {
    return this.range[1];
  }

  get_end_value(): number {
    return this.getEndValue();
  }

  getStep(): number {
    return this.range[2];
  }

  get_step(): number {
    return this.getStep();
  }

  getTickRange(): number[] {
    return createRange(this.range).map((value) => this.scaling.function(value));
  }

  get_tick_range(): number[] {
    return this.getTickRange();
  }

  getFilteredTickRange(): number[] {
    return this.filteredValues(this.getTickRange());
  }

  get_filtered_tick_range(): number[] {
    return this.getFilteredTickRange();
  }

  getNumbersToInclude(): number[] {
    return this.filteredValues(this.numberLineOptions.numbersToInclude ?? this.numberLineOptions.numbers_to_include ?? this.getTickRange());
  }

  get_numbers_to_include(): number[] {
    return this.getNumbersToInclude();
  }

  getNumbersToExclude(): number[] {
    return [...(this.numberLineOptions.numbersToExclude ?? this.numberLineOptions.numbers_to_exclude ?? [])];
  }

  get_numbers_to_exclude(): number[] {
    return this.getNumbersToExclude();
  }

  getNumbersWithElongatedTicks(): number[] {
    return [...(this.numberLineOptions.numbersWithElongatedTicks ?? this.numberLineOptions.numbers_with_elongated_ticks ?? [])];
  }

  get_numbers_with_elongated_ticks(): number[] {
    return this.getNumbersWithElongatedTicks();
  }

  getTickMarks(values?: readonly number[], size = 0.16): VGroup {
    return this.getTicks(values, size);
  }

  get_tick_marks(values?: readonly number[], size = 0.16): VGroup {
    return this.getTickMarks(values, size);
  }

  getNumbers(values?: readonly number[], options: NumberLabelOptions = {}): VGroup {
    return this.getNumberMobjects(values, options);
  }

  get_numbers(values?: readonly number[], options: NumberLabelOptions = {}): VGroup {
    return this.getNumbers(values, options);
  }

  getUnitSize(): number {
    const span = this.range[1] - this.range[0];
    return Math.abs(span) <= 1e-12 ? 1 : this.lineLength / span;
  }

  get_unit_size(): number {
    return this.getUnitSize();
  }

  getDecimalNumberConfig(): DecimalNumberOptions {
    return { ...(this.numberLineOptions.decimalNumberConfig ?? this.numberLineOptions.decimal_number_config ?? {}) };
  }

  get_decimal_number_config(): DecimalNumberOptions {
    return this.getDecimalNumberConfig();
  }

  getLabelDirection(options: NumberLabelOptions = {}): VectorLike {
    return options.labelDirection ?? options.label_direction ?? this.numberLineOptions.labelDirection ?? this.numberLineOptions.label_direction ?? [0, -1, 0];
  }

  get_label_direction(options: NumberLabelOptions = {}): VectorLike {
    return this.getLabelDirection(options);
  }

  getLineToNumberBuff(options: NumberLabelOptions = {}): number {
    return options.buff ?? options.lineToNumberBuff ?? options.line_to_number_buff ?? this.numberLineOptions.buff ?? this.numberLineOptions.lineToNumberBuff ?? this.numberLineOptions.line_to_number_buff ?? 0.35;
  }

  get_line_to_number_buff(options: NumberLabelOptions = {}): number {
    return this.getLineToNumberBuff(options);
  }

  getStart(): Point3 {
    return this.numberToPoint(this.scaling.function(this.range[0]));
  }

  getEnd(): Point3 {
    return this.numberToPoint(this.scaling.function(this.range[1]));
  }

  getOrigin(): Point3 {
    return this.numberToPoint(0);
  }

  get_origin(): Point3 {
    return this.getOrigin();
  }

  getNumberLabelPosition(value: number, options: NumberLabelOptions = {}): Point3 {
    return this.labelPoint(value, options);
  }

  get_number_label_position(value: number, options: NumberLabelOptions = {}): Point3 {
    return this.getNumberLabelPosition(value, options);
  }

  addNumbers(values?: readonly number[], options: NumberLabelOptions = {}): this {
    this.add(this.getNumberMobjects(values, options));
    return this;
  }

  add_numbers(values?: readonly number[], options: NumberLabelOptions = {}): this {
    return this.addNumbers(values, options);
  }

  addLabels(labels: Record<number | string, string | Text>, options: NumberLabelOptions = {}): this {
    for (const [value, label] of Object.entries(labels)) {
      const numericValue = Number(value);
      const mobject = typeof label === "string" ? new Text(label, textOptions(labelFontSize(options, this.numberLineOptions, 24), options.color ?? this.numberLineOptions.color)) : label;
      mobject.moveTo(this.labelPoint(numericValue, options));
      this.add(mobject);
    }
    return this;
  }

  add_labels(labels: Record<number | string, string | Text>, options: NumberLabelOptions = {}): this {
    return this.addLabels(labels, options);
  }

  addTickMarks(values?: readonly number[], size = 0.16): this {
    this.add(this.getTickMarks(values, size));
    return this;
  }

  add_tick_marks(values?: readonly number[], size = 0.16): this {
    return this.addTickMarks(values, size);
  }

  getTicks(values?: readonly number[], size = 0.16): VGroup {
    return new VGroup(...this.filteredValues(values ?? this.getTickRange()).map((value) => this.getTick(value, size)));
  }

  get_ticks(values?: readonly number[], size = 0.16): VGroup {
    return this.getTicks(values, size);
  }

  getTick(value: number, size = 0.16): Line {
    const point = this.numberToPoint(value);
    return new Line([point[0], -size / 2, 0], [point[0], size / 2, 0], { strokeWidth: 2 });
  }

  get_tick(value: number, size = 0.16): Line {
    return this.getTick(value, size);
  }

  getNumberMobjects(values?: readonly number[], options: NumberLabelOptions = {}): VGroup {
    return new VGroup(...this.filteredValues(values ?? this.numberLineOptions.numbersToInclude ?? this.numberLineOptions.numbers_to_include ?? this.getTickRange()).map((value) => this.getNumberMobject(value, options)));
  }

  get_number_mobjects(values?: readonly number[], options: NumberLabelOptions = {}): VGroup {
    return this.getNumberMobjects(values, options);
  }

  getNumberMobject(value: number, options: NumberLabelOptions = {}): Text {
    const decimalConfig = this.numberLineOptions.decimalNumberConfig ?? this.numberLineOptions.decimal_number_config ?? {};
    const labelColor = options.color ?? decimalConfig.color ?? this.numberLineOptions.color;
    const decimalOptions: DecimalNumberOptions = {
      numDecimalPlaces: Number.isInteger(value) ? 0 : 2,
      ...decimalConfig,
      fontSize: options.fontSize ?? options.font_size ?? decimalConfig.fontSize ?? this.numberLineOptions.fontSize ?? this.numberLineOptions.font_size ?? 24
    };
    if (labelColor !== undefined) decimalOptions.color = labelColor;
    const label = options.formatter
      ? new Text(options.formatter(value), textOptions(labelFontSize(options, this.numberLineOptions, 24), options.color ?? this.numberLineOptions.color))
      : new DecimalNumber(value, decimalOptions);
    return label.moveTo(this.labelPoint(value, options));
  }

  get_number_mobject(value: number, options: NumberLabelOptions = {}): Text {
    return this.getNumberMobject(value, options);
  }

  getNumberLabel(value: number, options: NumberLabelOptions = {}): Text {
    return this.getNumberMobject(value, options);
  }

  get_number_label(value: number, options: NumberLabelOptions = {}): Text {
    return this.getNumberLabel(value, options);
  }

  private labelPoint(value: number, options: NumberLabelOptions = {}): Point3 {
    const point = this.numberToPoint(value);
    const direction = options.labelDirection ?? options.label_direction ?? this.numberLineOptions.labelDirection ?? this.numberLineOptions.label_direction ?? [0, -1, 0];
    const buff = options.buff ?? options.lineToNumberBuff ?? options.line_to_number_buff ?? this.numberLineOptions.buff ?? this.numberLineOptions.lineToNumberBuff ?? this.numberLineOptions.line_to_number_buff ?? 0.35;
    return [point[0] + direction[0] * buff, point[1] + direction[1] * buff, point[2] + (direction[2] ?? 0) * buff];
  }

  private tickSizeForValue(value: number): number {
    const baseSize = this.numberLineOptions.tickSize ?? this.numberLineOptions.tick_size ?? 0.16;
    const elongated = this.numberLineOptions.numbersWithElongatedTicks ?? this.numberLineOptions.numbers_with_elongated_ticks ?? [];
    if (!elongated.some((candidate) => Math.abs(candidate - value) <= 1e-9)) return baseSize;
    return this.numberLineOptions.elongatedTickSize ?? this.numberLineOptions.elongated_tick_size ?? baseSize * (this.numberLineOptions.longerTickMultiple ?? this.numberLineOptions.longer_tick_multiple ?? 2);
  }

  protected filteredValues(values: readonly number[]): number[] {
    const excluded = this.numberLineOptions.numbersToExclude ?? this.numberLineOptions.numbers_to_exclude ?? [];
    const excludeOrigin = this.numberLineOptions.excludeOriginTick ?? this.numberLineOptions.exclude_origin_tick ?? false;
    return values.filter((value) => {
      if (excludeOrigin && Math.abs(value) <= 1e-9) return false;
      return !excluded.some((candidate) => Math.abs(candidate - value) <= 1e-9);
    });
  }
}

export class LogBase {
  readonly customLabels: boolean;

  constructor(readonly base = 10, customLabels = true) {
    this.customLabels = customLabels;
  }

  get custom_labels(): boolean {
    return this.customLabels;
  }

  function(value: number): number {
    return this.base ** value;
  }

  inverseFunction(value: number): number {
    if (value <= 0) throw new Error("log(0) is undefined. Make sure the value is in the domain of the function");
    return Math.log(value) / Math.log(this.base);
  }

  inverse_function(value: number): number {
    return this.inverseFunction(value);
  }

  getCustomLabels(values: readonly number[], unitDecimalPlaces = 0, options: NumberLabelOptions = {}): Text[] {
    return values.map((value) => {
      const textOptions: { fontSize: number; color?: Color } = { fontSize: options.fontSize ?? options.font_size ?? 24 };
      if (options.color !== undefined) textOptions.color = options.color;
      return new MathTex(`${this.base}^{${this.inverseFunction(value).toFixed(unitDecimalPlaces)}}`, textOptions);
    });
  }

  get_custom_labels(values: readonly number[], unitDecimalPlaces = 0, options: NumberLabelOptions = {}): Text[] {
    return this.getCustomLabels(values, unitDecimalPlaces, options);
  }
}

export class LinearBase implements ScaleBase {
  readonly customLabels = false;

  constructor(readonly scaleFactor = 1) {}

  get scale_factor(): number {
    return this.scaleFactor;
  }

  get custom_labels(): boolean {
    return this.customLabels;
  }

  function(value: number): number {
    return this.scaleFactor * value;
  }

  inverseFunction(value: number): number {
    return value / this.scaleFactor;
  }

  inverse_function(value: number): number {
    return this.inverseFunction(value);
  }
}

export interface LogNumberLineOptions extends NumberLineOptions {
  base?: number;
}

export class LogNumberLine extends NumberLine {
  declare readonly scaling: LogBase;

  constructor(range?: readonly [number, number, number], lineLength?: number, base?: number, options?: LogNumberLineOptions);
  constructor(range?: readonly [number, number, number], options?: LogNumberLineOptions);
  constructor(
    range: readonly [number, number, number] = [1, 100, 10],
    lineLengthOrOptions: number | LogNumberLineOptions = logSpan(range, 10),
    baseOrOptions: number | LogNumberLineOptions = 10,
    options: LogNumberLineOptions = {}
  ) {
    const settings = typeof lineLengthOrOptions === "object" ? lineLengthOrOptions : typeof baseOrOptions === "object" ? baseOrOptions : options;
    const base = typeof lineLengthOrOptions === "object" ? (settings.base ?? 10) : typeof baseOrOptions === "number" ? baseOrOptions : (baseOrOptions.base ?? 10);
    const lineLength = typeof lineLengthOrOptions === "number" ? lineLengthOrOptions : (settings.length ?? logSpan(range, base));
    super(range, lineLength, { ...settings, scaling: new LinearBase() });
    Object.defineProperty(this, "scaling", { value: new LogBase(base), writable: false, enumerable: true, configurable: true });
    this.clear();
    this.add(new Line(this.numberToPoint(range[0]), this.numberToPoint(range[1])));
    if (settings.includeTicks ?? settings.include_ticks ?? true) {
      for (const value of this.filteredValues(createRange(range))) {
        if (value > 0) this.add(this.getTick(value, this.tickSizeForLogValue(value)));
      }
    }
    if (settings.includeNumbers ?? settings.include_numbers ?? false) this.addNumbers(settings.numbersToInclude ?? settings.numbers_to_include);
  }

  override numberToPoint(value: number): Point3 {
    const start = Math.log(this.range[0]) / Math.log(this.scaling?.base ?? 10);
    return [((Math.log(value) / Math.log(this.scaling?.base ?? 10)) - start) * this.getUnitSize(), 0, 0];
  }

  override pointToNumber(point: VectorLike): number {
    const base = this.scaling?.base ?? 10;
    const start = Math.log(this.range[0]) / Math.log(base);
    return base ** (start + point[0] / this.getUnitSize());
  }

  override getUnitSize(): number {
    const base = this.scaling?.base ?? 10;
    const span = Math.log(this.range[1]) / Math.log(base) - Math.log(this.range[0]) / Math.log(base);
    return Math.abs(span) <= 1e-12 ? 1 : this.lineLength / span;
  }

  override getTickRange(): number[] {
    return createRange(this.range);
  }

  override getStart(): Point3 {
    return this.numberToPoint(this.range[0]);
  }

  override getEnd(): Point3 {
    return this.numberToPoint(this.range[1]);
  }

  private tickSizeForLogValue(value: number): number {
    const baseSize = this.numberLineOptions.tickSize ?? this.numberLineOptions.tick_size ?? 0.16;
    const elongated = this.numberLineOptions.numbersWithElongatedTicks ?? this.numberLineOptions.numbers_with_elongated_ticks ?? [];
    if (!elongated.some((candidate) => Math.abs(candidate - value) <= 1e-9)) return baseSize;
    return this.numberLineOptions.elongatedTickSize ?? this.numberLineOptions.elongated_tick_size ?? baseSize * (this.numberLineOptions.longerTickMultiple ?? this.numberLineOptions.longer_tick_multiple ?? 2);
  }
}

export interface NumberLabelOptions {
  fontSize?: number;
  font_size?: number;
  buff?: number;
  lineToNumberBuff?: number;
  line_to_number_buff?: number;
  labelDirection?: VectorLike;
  label_direction?: VectorLike;
  color?: Color;
  formatter?: (value: number) => string;
}

export interface CoordinateLabelOptions extends NumberLabelOptions {
  xValues?: readonly number[];
  x_values?: readonly number[];
  yValues?: readonly number[];
  y_values?: readonly number[];
  xNumbersToExclude?: readonly number[];
  x_numbers_to_exclude?: readonly number[];
  yNumbersToExclude?: readonly number[];
  y_numbers_to_exclude?: readonly number[];
  xLabelDirection?: VectorLike;
  x_label_direction?: VectorLike;
  yLabelDirection?: VectorLike;
  y_label_direction?: VectorLike;
  xFormatter?: (value: number) => string;
  x_formatter?: (value: number) => string;
  yFormatter?: (value: number) => string;
  y_formatter?: (value: number) => string;
  includeOrigin?: boolean;
  include_origin?: boolean;
}

export interface AxisLabelOptions {
  fontSize?: number;
  font_size?: number;
  buff?: number;
  direction?: VectorLike;
  labelDirection?: VectorLike;
  label_direction?: VectorLike;
}

export interface NumberPlaneOptions {
  xLength?: number;
  x_length?: number;
  yLength?: number;
  y_length?: number;
  backgroundLineStyle?: VMobjectOptions;
  background_line_style?: VMobjectOptions;
  axisLineStyle?: VMobjectOptions;
  axis_line_style?: VMobjectOptions;
  fadedLineStyle?: VMobjectOptions;
  faded_line_style?: VMobjectOptions;
  fadedLineRatio?: number;
  faded_line_ratio?: number;
  axisConfig?: NumberLineOptions;
  axis_config?: NumberLineOptions;
  xAxisConfig?: NumberLineOptions;
  x_axis_config?: NumberLineOptions;
  yAxisConfig?: NumberLineOptions;
  y_axis_config?: NumberLineOptions;
}

export class UnitInterval extends NumberLine {
  constructor() {
    super([0, 1, 0.1], 1);
  }
}

export class NumberPlane extends CoordinateSystem {
  readonly xRange: readonly [number, number, number];
  readonly yRange: readonly [number, number, number];
  readonly coordinateOptions: NumberPlaneOptions;
  readonly xLength: number;
  readonly yLength: number;

  constructor(xRange?: readonly [number, number, number], yRange?: readonly [number, number, number], options?: NumberPlaneOptions);
  constructor(xRange?: readonly [number, number, number], options?: NumberPlaneOptions);
  constructor(xRange: readonly [number, number, number] = [-6, 6, 1], yRangeOrOptions: readonly [number, number, number] | NumberPlaneOptions = [-4, 4, 1], options: NumberPlaneOptions = {}) {
    super();
    const yRange: readonly [number, number, number] = isRange(yRangeOrOptions) ? yRangeOrOptions : [-4, 4, 1];
    const settings = isRange(yRangeOrOptions) ? options : yRangeOrOptions;
    this.xRange = xRange;
    this.yRange = yRange;
    this.coordinateOptions = { ...settings };
    this.xLength = settings.xLength ?? settings.x_length ?? xRange[1] - xRange[0];
    this.yLength = settings.yLength ?? settings.y_length ?? yRange[1] - yRange[0];
    this.addFadedGridLines();
    for (const x of createRange(xRange)) {
      this.add(this.verticalGridLine(x, Math.abs(x) < 1e-9));
    }
    for (const y of createRange(yRange)) {
      this.add(this.horizontalGridLine(y, Math.abs(y) < 1e-9));
    }
  }

  coordsToPoint(x: number | VectorLike, y = 0): Point3 {
    const coords = typeof x === "number" ? [x, y, 0] as const : x;
    return this.coordinatePointToWorld([coords[0] * this.getXUnitSize(), coords[1] * this.getYUnitSize(), coords[2] ?? 0]);
  }

  coords_to_point(x: number | VectorLike, y = 0): Point3 {
    return this.coordsToPoint(x, y);
  }

  c2p(x: number | VectorLike, y = 0): Point3 {
    return this.coordsToPoint(x, y);
  }

  getOrigin(): Point3 {
    return this.coordsToPoint(0, 0);
  }

  get_origin(): Point3 {
    return this.getOrigin();
  }

  pointToCoords(point: VectorLike): [number, number] {
    const local = this.worldPointToCoordinateLocal(point);
    return [local[0] / this.getXUnitSize(), local[1] / this.getYUnitSize()];
  }

  point_to_coords(point: VectorLike): [number, number] {
    return this.pointToCoords(point);
  }

  p2c(point: VectorLike): [number, number] {
    return this.pointToCoords(point);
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

  getCoordinateOptions(): NumberPlaneOptions {
    return { ...this.coordinateOptions };
  }

  get_coordinate_options(): NumberPlaneOptions {
    return this.getCoordinateOptions();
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

  getAxisConfig(): NumberLineOptions {
    return { ...(this.coordinateOptions.axisConfig ?? this.coordinateOptions.axis_config ?? {}) };
  }

  get_axis_config(): NumberLineOptions {
    return this.getAxisConfig();
  }

  getXAxisConfig(): NumberLineOptions {
    return {
      ...(this.coordinateOptions.axisConfig ?? this.coordinateOptions.axis_config ?? {}),
      ...(this.coordinateOptions.xAxisConfig ?? this.coordinateOptions.x_axis_config ?? {})
    };
  }

  get_x_axis_config(): NumberLineOptions {
    return this.getXAxisConfig();
  }

  getYAxisConfig(): NumberLineOptions {
    return {
      ...(this.coordinateOptions.axisConfig ?? this.coordinateOptions.axis_config ?? {}),
      ...(this.coordinateOptions.yAxisConfig ?? this.coordinateOptions.y_axis_config ?? {})
    };
  }

  get_y_axis_config(): NumberLineOptions {
    return this.getYAxisConfig();
  }

  getXValues(): number[] {
    return createRange(this.xRange);
  }

  get_x_values(): number[] {
    return this.getXValues();
  }

  getYValues(): number[] {
    return createRange(this.yRange);
  }

  get_y_values(): number[] {
    return this.getYValues();
  }

  getCoordinateLabelValues(options: CoordinateLabelOptions = {}): { xValues: number[]; yValues: number[] } {
    const includeOrigin = options.includeOrigin ?? options.include_origin ?? false;
    return {
      xValues: filterCoordinateLabelValues(options.xValues ?? options.x_values ?? this.getXValues(), options.xNumbersToExclude ?? options.x_numbers_to_exclude, includeOrigin),
      yValues: filterCoordinateLabelValues(options.yValues ?? options.y_values ?? this.getYValues(), options.yNumbersToExclude ?? options.y_numbers_to_exclude, includeOrigin)
    };
  }

  get_coordinate_label_values(options: CoordinateLabelOptions = {}): { xValues: number[]; yValues: number[] } {
    return this.getCoordinateLabelValues(options);
  }

  getXCoordinateLabelValues(options: CoordinateLabelOptions = {}): number[] {
    return this.getCoordinateLabelValues(options).xValues;
  }

  get_x_coordinate_label_values(options: CoordinateLabelOptions = {}): number[] {
    return this.getXCoordinateLabelValues(options);
  }

  getYCoordinateLabelValues(options: CoordinateLabelOptions = {}): number[] {
    return this.getCoordinateLabelValues(options).yValues;
  }

  get_y_coordinate_label_values(options: CoordinateLabelOptions = {}): number[] {
    return this.getYCoordinateLabelValues(options);
  }

  getXAxisLabelPosition(direction: VectorLike = [1, 0, 0], options: AxisLabelOptions = {}): Point3 {
    const point = this.coordsToPoint(this.xRange[1], 0);
    const resolvedDirection = axisLabelDirection(options, direction);
    const buff = options.buff ?? 0.25;
    return [point[0] + resolvedDirection[0] * buff, point[1] + resolvedDirection[1] * buff, point[2] + (resolvedDirection[2] ?? 0) * buff];
  }

  get_x_axis_label_position(direction: VectorLike = [1, 0, 0], options: AxisLabelOptions = {}): Point3 {
    return this.getXAxisLabelPosition(direction, options);
  }

  getYAxisLabelPosition(direction: VectorLike = [0, 1, 0], options: AxisLabelOptions = {}): Point3 {
    const point = this.coordsToPoint(0, this.yRange[1]);
    const resolvedDirection = axisLabelDirection(options, direction);
    const buff = options.buff ?? 0.25;
    return [point[0] + resolvedDirection[0] * buff, point[1] + resolvedDirection[1] * buff, point[2] + (resolvedDirection[2] ?? 0) * buff];
  }

  get_y_axis_label_position(direction: VectorLike = [0, 1, 0], options: AxisLabelOptions = {}): Point3 {
    return this.getYAxisLabelPosition(direction, options);
  }

  plot(fn: (x: number) => number, options: FunctionGraphOptions = {}): VMobject {
    const samples = Math.max(2, Math.floor(options.samples ?? 160));
    const xRange = options.xRange ?? options.x_range ?? this.xRange;
    const [min, max] = xRange;
    const graph = new VMobject({ stroke: options.stroke ?? BLUE, strokeWidth: options.strokeWidth ?? 4, fill: options.fill, opacity: options.opacity }).setPoints(
      Array.from({ length: samples }, (_, index) => {
        const x = min + (index / (samples - 1)) * (max - min);
        return this.coordsToPoint(x, fn(x));
      })
    ) as PlottedGraph;
    graph.underlyingFunction = fn;
    graph.xRange = xRange;
    return graph;
  }

  getGraph(fn: (x: number) => number, options: FunctionGraphOptions = {}): VMobject {
    return this.plot(fn, options);
  }

  get_graph(fn: (x: number) => number, options: FunctionGraphOptions = {}): VMobject {
    return this.getGraph(fn, options);
  }

  plotParametricCurve(fn: (t: number) => VectorLike, tRange?: readonly [number, number] | readonly [number, number, number], options?: ParametricFunctionOptions): ParametricFunction;
  plotParametricCurve(fn: (t: number) => VectorLike, options?: ParametricFunctionOptions): ParametricFunction;
  plotParametricCurve(
    fn: (t: number) => VectorLike,
    tRangeOrOptions: readonly [number, number] | readonly [number, number, number] | ParametricFunctionOptions = [0, 1],
    options: ParametricFunctionOptions = {}
  ): ParametricFunction {
    const range = isNumericRange(tRangeOrOptions) ? tRangeOrOptions : (tRangeOrOptions.tRange ?? tRangeOrOptions.t_range ?? [0, 1]);
    const settings = isNumericRange(tRangeOrOptions) ? options : tRangeOrOptions;
    return new ParametricFunction((t) => this.coordsToPoint(fn(t)), range, settings);
  }

  plot_parametric_curve(fn: (t: number) => VectorLike, tRange?: readonly [number, number] | readonly [number, number, number], options?: ParametricFunctionOptions): ParametricFunction;
  plot_parametric_curve(fn: (t: number) => VectorLike, options?: ParametricFunctionOptions): ParametricFunction;
  plot_parametric_curve(
    fn: (t: number) => VectorLike,
    tRangeOrOptions: readonly [number, number] | readonly [number, number, number] | ParametricFunctionOptions = [0, 1],
    options: ParametricFunctionOptions = {}
  ): ParametricFunction {
    return this.plotParametricCurve(fn, tRangeOrOptions as readonly [number, number] | readonly [number, number, number], options);
  }

  plotImplicitCurve(fn: (x: number, y: number) => number, options: ImplicitFunctionOptions = {}): ImplicitFunction {
    return new ImplicitFunction(fn, {
      ...options,
      xRange: options.xRange ?? options.x_range ?? [this.xRange[0], this.xRange[1]],
      yRange: options.yRange ?? options.y_range ?? [this.yRange[0], this.yRange[1]]
    }).applyFunction(([x, y]) => this.coordsToPoint(x, y));
  }

  plot_implicit_curve(fn: (x: number, y: number) => number, options: ImplicitFunctionOptions = {}): ImplicitFunction {
    return this.plotImplicitCurve(fn, options);
  }

  plotPolarGraph(fn: (theta: number) => number, thetaRange: readonly [number, number] | readonly [number, number, number] = [0, Math.PI * 2], options: ParametricFunctionOptions = {}): ParametricFunction {
    return this.plotParametricCurve((theta) => {
      const radius = fn(theta);
      return [radius * Math.cos(theta), radius * Math.sin(theta), 0];
    }, thetaRange, options);
  }

  plot_polar_graph(fn: (theta: number) => number, thetaRange: readonly [number, number] | readonly [number, number, number] = [0, Math.PI * 2], options: ParametricFunctionOptions = {}): ParametricFunction {
    return this.plotPolarGraph(fn, thetaRange, options);
  }

  plotLineGraph(xValues: readonly number[], yValues: readonly number[], options: LineGraphOptions = {}): LineGraph {
    const count = Math.min(xValues.length, yValues.length);
    const points = Array.from({ length: count }, (_, index) => this.coordsToPoint(xValues[index]!, yValues[index]!));
    const lineGraph = new VMobject({ stroke: options.stroke ?? BLUE, strokeWidth: options.strokeWidth ?? 4, fill: options.fill, opacity: options.opacity }).setPoints(points);
    const vertexDots = new VGroup();
    if (options.addVertexDots ?? options.add_vertex_dots ?? true) {
      for (const point of points) {
        vertexDots.add(new Dot(point, options.vertexDotRadius ?? options.vertex_dot_radius ?? 0.08, options.vertexDotColor ?? options.vertex_dot_color ?? options.stroke ?? BLUE).setStyle(options.vertexDotStyle ?? options.vertex_dot_style ?? {}));
      }
    }
    const graph = new VGroup(lineGraph, vertexDots) as LineGraph;
    graph.lineGraph = lineGraph;
    graph.vertexDots = vertexDots;
    graph.xValues = xValues.slice(0, count);
    graph.yValues = yValues.slice(0, count);
    return graph;
  }

  plot_line_graph(xValues: readonly number[], yValues: readonly number[], options: LineGraphOptions = {}): LineGraph {
    return this.plotLineGraph(xValues, yValues, options);
  }

  inputToGraphCoords(x: number, graph: VMobject): [number, number] {
    const point = this.inputToGraphPoint(x, graph);
    return this.pointToCoords(point);
  }

  input_to_graph_coords(x: number, graph: VMobject): [number, number] {
    return this.inputToGraphCoords(x, graph);
  }

  inputToGraphPoint(x: number, graph: VMobject): Point3 {
    const plotted = graph as PlottedGraph;
    if (plotted.underlyingFunction) return this.coordsToPoint(x, plotted.underlyingFunction(x));
    if (graph.points.length === 0) return [x, 0, 0];
    return graph.points.reduce((nearest, point) => (Math.abs(point[0] - x) < Math.abs(nearest[0] - x) ? point : nearest), graph.points[0]!);
  }

  i2gp(x: number, graph: VMobject): Point3 {
    return this.inputToGraphPoint(x, graph);
  }

  input_to_graph_point(x: number, graph: VMobject): Point3 {
    return this.inputToGraphPoint(x, graph);
  }

  getGraphPointFromX(x: number, graph: VMobject): Point3 {
    return this.inputToGraphPoint(x, graph);
  }

  get_graph_point_from_x(x: number, graph: VMobject): Point3 {
    return this.getGraphPointFromX(x, graph);
  }

  inputToGraphCoordsAlias(x: number, graph: VMobject): [number, number] {
    return this.inputToGraphCoords(x, graph);
  }

  getYValue(x: number, graph: VMobject): number {
    return this.inputToGraphPoint(x, graph)[1];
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

  getXValue(point: VectorLike): number {
    return this.pointToCoords(point)[0];
  }

  get_x_value(point: VectorLike): number {
    return this.getXValue(point);
  }

  getGraphYCoordinate(x: number, graph: VMobject): number {
    return this.getYValue(x, graph);
  }

  get_graph_y_coordinate(x: number, graph: VMobject): number {
    return this.getGraphYCoordinate(x, graph);
  }

  getXAxis(): NumberLine {
    return new NumberLine(this.xRange, this.xLength, { ...(this.coordinateOptions.axisConfig ?? this.coordinateOptions.axis_config), ...(this.coordinateOptions.xAxisConfig ?? this.coordinateOptions.x_axis_config) });
  }

  get_x_axis(): NumberLine {
    return this.getXAxis();
  }

  getYAxis(): NumberLine {
    return new NumberLine(this.yRange, this.yLength, { ...(this.coordinateOptions.axisConfig ?? this.coordinateOptions.axis_config), ...(this.coordinateOptions.yAxisConfig ?? this.coordinateOptions.y_axis_config) }).rotate(Math.PI / 2);
  }

  get_y_axis(): NumberLine {
    return this.getYAxis();
  }

  getAxes(): VGroup {
    return new VGroup(this.getXAxis(), this.getYAxis());
  }

  get_axes(): VGroup {
    return this.getAxes();
  }

  getAxis(index: 0 | 1): NumberLine {
    return index === 0 ? this.getXAxis() : this.getYAxis();
  }

  get_axis(index: 0 | 1): NumberLine {
    return this.getAxis(index);
  }

  getXAxisLabel(label: string | Text = "x", direction: VectorLike = [1, 0, 0], options: AxisLabelOptions = {}): Text {
    const text = typeof label === "string" ? new Text(label, { fontSize: options.fontSize ?? options.font_size ?? 28 }) : label;
    text.nextTo(this.coordsToPoint(this.xRange[1], 0), axisLabelDirection(options, direction), options.buff ?? 0.25);
    return text;
  }

  get_x_axis_label(label: string | Text = "x", direction: VectorLike = [1, 0, 0], options: AxisLabelOptions = {}): Text {
    return this.getXAxisLabel(label, direction, options);
  }

  getYAxisLabel(label: string | Text = "y", direction: VectorLike = [0, 1, 0], options: AxisLabelOptions = {}): Text {
    const text = typeof label === "string" ? new Text(label, { fontSize: options.fontSize ?? options.font_size ?? 28 }) : label;
    text.nextTo(this.coordsToPoint(0, this.yRange[1]), axisLabelDirection(options, direction), options.buff ?? 0.25);
    return text;
  }

  get_y_axis_label(label: string | Text = "y", direction: VectorLike = [0, 1, 0], options: AxisLabelOptions = {}): Text {
    return this.getYAxisLabel(label, direction, options);
  }

  getAxisLabels(xLabel: string | Text = "x", yLabel: string | Text = "y", options: AxisLabelOptions = {}): VGroup {
    return new VGroup(this.getXAxisLabel(xLabel, [1, 0, 0], options), this.getYAxisLabel(yLabel, [0, 1, 0], options));
  }

  get_axis_labels(xLabel: string | Text = "x", yLabel: string | Text = "y", options: AxisLabelOptions = {}): VGroup {
    return this.getAxisLabels(xLabel, yLabel, options);
  }

  getCoordinateLabels(options: CoordinateLabelOptions = {}): VGroup {
    const includeOrigin = options.includeOrigin ?? options.include_origin ?? false;
    const xValues = filterCoordinateLabelValues(options.xValues ?? options.x_values ?? createRange(this.xRange), options.xNumbersToExclude ?? options.x_numbers_to_exclude, includeOrigin);
    const yValues = filterCoordinateLabelValues(options.yValues ?? options.y_values ?? createRange(this.yRange), options.yNumbersToExclude ?? options.y_numbers_to_exclude, includeOrigin);
    const xDirection = options.xLabelDirection ?? options.x_label_direction ?? options.labelDirection ?? options.label_direction ?? [0, -1, 0];
    const yDirection = options.yLabelDirection ?? options.y_label_direction ?? options.labelDirection ?? options.label_direction ?? [-1, 0, 0];
    const buff = options.buff ?? 0.28;
    const labels = new VGroup();
    for (const x of xValues) {
      const point = this.coordsToPoint(x, 0);
      labels.add(new Text(options.xFormatter?.(x) ?? options.x_formatter?.(x) ?? options.formatter?.(x) ?? String(x), textOptions(labelFontSize(options, undefined, 22), options.color)).nextTo(point, xDirection, buff));
    }
    for (const y of yValues) {
      const point = this.coordsToPoint(0, y);
      labels.add(new Text(options.yFormatter?.(y) ?? options.y_formatter?.(y) ?? options.formatter?.(y) ?? String(y), textOptions(labelFontSize(options, undefined, 22), options.color)).nextTo(point, yDirection, buff));
    }
    return labels;
  }

  get_coordinate_labels(options: CoordinateLabelOptions = {}): VGroup {
    return this.getCoordinateLabels(options);
  }

  addCoordinates(options: CoordinateLabelOptions = {}): this {
    this.add(this.getCoordinateLabels(options));
    return this;
  }

  add_coordinates(options: CoordinateLabelOptions = {}): this {
    return this.addCoordinates(options);
  }

  getLinesToPoint(point: VectorLike, options: VMobjectOptions = {}): VGroup {
    return new VGroup(this.getVerticalLine(point, options), this.getHorizontalLine(point, options));
  }

  get_lines_to_point(point: VectorLike, options: VMobjectOptions = {}): VGroup {
    return this.getLinesToPoint(point, options);
  }

  getVerticalLine(point: VectorLike, options: VMobjectOptions = {}): Line {
    const [x] = this.pointToCoords(point);
    return new Line(this.coordsToPoint(x, 0), point, { stroke: options.stroke ?? YELLOW, strokeWidth: options.strokeWidth ?? 3 });
  }

  get_vertical_line(point: VectorLike, options: VMobjectOptions = {}): Line {
    return this.getVerticalLine(point, options);
  }

  getVLine(point: VectorLike, options: VMobjectOptions = {}): Line {
    return this.getVerticalLine(point, options);
  }

  get_v_line(point: VectorLike, options: VMobjectOptions = {}): Line {
    return this.getVLine(point, options);
  }

  getHorizontalLine(point: VectorLike, options: VMobjectOptions = {}): Line {
    const [, y] = this.pointToCoords(point);
    return new Line(this.coordsToPoint(0, y), point, { stroke: options.stroke ?? YELLOW, strokeWidth: options.strokeWidth ?? 3 });
  }

  get_horizontal_line(point: VectorLike, options: VMobjectOptions = {}): Line {
    return this.getHorizontalLine(point, options);
  }

  getHLine(point: VectorLike, options: VMobjectOptions = {}): Line {
    return this.getHorizontalLine(point, options);
  }

  get_h_line(point: VectorLike, options: VMobjectOptions = {}): Line {
    return this.getHLine(point, options);
  }

  getGraphLabel(graph: VMobject, label?: string | Text, xValue?: number, direction?: VectorLike): Text;
  getGraphLabel(graph: VMobject, label: string | Text | undefined, options: GraphLabelOptions): Text;
  getGraphLabel(graph: VMobject, label: string | Text | undefined, options: GraphLabelOptions & { dot: true }): VGroup;
  getGraphLabel(graph: VMobject, label: string | Text = "f(x)", xValueOrOptions: number | GraphLabelOptions | undefined = undefined, direction: VectorLike = [0, 1, 0]): Text | VGroup {
    const settings = isGraphLabelOptions(xValueOrOptions) ? xValueOrOptions : {};
    const labelConfig = settings.labelConfig ?? settings.label_config ?? {};
    const labelColor = settings.color ?? labelConfig.color;
    const textConfig: TextOptions = { ...labelConfig, fontSize: settings.fontSize ?? settings.font_size ?? labelConfig.fontSize ?? labelConfig.font_size ?? 28 };
    if (labelColor !== undefined) textConfig.color = labelColor;
    const text = typeof label === "string" ? new Text(label, textConfig) : label;
    if (labelColor !== undefined) text.setColor(labelColor);
    const x = settings.xValue ?? settings.x_value ?? (typeof xValueOrOptions === "number" ? xValueOrOptions : this.defaultGraphLabelXValue(graph));
    const target = this.inputToGraphPoint(x, graph);
    text.nextTo(target, settings.direction ?? direction, settings.buff ?? 0.2);
    if (!(settings.dot ?? false)) return text;
    const dotConfig = settings.dotConfig ?? settings.dot_config ?? {};
    const dot = new Dot(target, dotConfig.radius ?? 0.08, dotConfig.color ?? settings.color ?? graph.stroke ?? YELLOW, dotConfig);
    const group = new VGroup(text, dot);
    Object.assign(group, { label: text, dot });
    return group;
  }

  get_graph_label(graph: VMobject, label?: string | Text, xValue?: number, direction?: VectorLike): Text;
  get_graph_label(graph: VMobject, label: string | Text | undefined, options: GraphLabelOptions): Text;
  get_graph_label(graph: VMobject, label: string | Text | undefined, options: GraphLabelOptions & { dot: true }): VGroup;
  get_graph_label(graph: VMobject, label: string | Text = "f(x)", xValueOrOptions: number | GraphLabelOptions | undefined = undefined, direction: VectorLike = [0, 1, 0]): Text | VGroup {
    return this.getGraphLabel(graph, label, xValueOrOptions as number, direction);
  }

  private defaultGraphLabelXValue(graph: VMobject): number {
    const point = graph.points[Math.floor(Math.max(0, graph.points.length - 1) * 0.75)];
    return point ? this.pointToCoords(point)[0] : 0;
  }

  slopeOfTangent(x: number, graph: VMobject, dx = 1e-4): number {
    const c1 = this.pointToCoords(this.inputToGraphPoint(x - dx, graph));
    const c2 = this.pointToCoords(this.inputToGraphPoint(x + dx, graph));
    return (c2[1] - c1[1]) / Math.max(c2[0] - c1[0], 1e-12);
  }

  slope_of_tangent(x: number, graph: VMobject, dx = 1e-4): number {
    return this.slopeOfTangent(x, graph, dx);
  }

  angleOfTangent(x: number, graph: VMobject, dx = 1e-4): number {
    return Math.atan(this.slopeOfTangent(x, graph, dx));
  }

  angle_of_tangent(x: number, graph: VMobject, dx = 1e-4): number {
    return this.angleOfTangent(x, graph, dx);
  }

  getTangentLine(x: number, graph: VMobject, length = 2, options: VMobjectOptions = {}): TangentLine {
    return new TangentLine(graph, x, length, options);
  }

  get_tangent_line(x: number, graph: VMobject, length = 2, options: VMobjectOptions = {}): TangentLine {
    return this.getTangentLine(x, graph, length, options);
  }

  getDerivativeGraph(graph: VMobject, options: VMobjectOptions = {}): VMobject {
    const plotted = graph as PlottedGraph;
    const [min, max] = plotted.xRange ?? this.xRange;
    return this.plot((x) => this.slopeOfTangent(x, graph), { ...options, xRange: [min, max], stroke: options.stroke ?? GREEN, strokeWidth: options.strokeWidth ?? 4 });
  }

  get_derivative_graph(graph: VMobject, options: VMobjectOptions = {}): VMobject {
    return this.getDerivativeGraph(graph, options);
  }

  getArea(graph: VMobject, xRange: readonly [number, number], options: VMobjectOptions = {}): VMobject {
    const [xMin, xMax] = xRange;
    const points = graph.points.filter((point) => {
      const [x] = this.pointToCoords(point);
      return x > xMin && x < xMax;
    });
    const polygon = new VMobject({ fill: options.fill ?? BLUE, stroke: options.stroke ?? null, opacity: options.opacity ?? 0.45 });
    polygon.setPoints([this.coordsToPoint(xMin, 0), this.inputToGraphPoint(xMin, graph), ...points, this.inputToGraphPoint(xMax, graph), this.coordsToPoint(xMax, 0)]);
    polygon.closed = true;
    return polygon;
  }

  get_area(graph: VMobject, xRange: readonly [number, number], options: VMobjectOptions = {}): VMobject {
    return this.getArea(graph, xRange, options);
  }

  getRiemannRectangles(
    graph: VMobject,
    xRange: readonly [number, number] | readonly [number, number, number],
    dxOrOptions: number | RiemannRectangleOptions = rangeStep(xRange) ?? 0.25,
    options: RiemannRectangleOptions = {}
  ): VGroup {
    const settings = typeof dxOrOptions === "number" ? options : dxOrOptions;
    const dx = typeof dxOrOptions === "number" ? dxOrOptions : (rangeStep(xRange) ?? 0.25);
    const sampleType = settings.inputSampleType ?? settings.input_sample_type ?? "center";
    const boundedGraph = settings.boundedGraph ?? settings.bounded_graph;
    const widthScaleFactor = settings.widthScaleFactor ?? settings.width_scale_factor ?? 1;
    const showSignedArea = settings.showSignedArea ?? settings.show_signed_area ?? true;
    const safeDx = Math.max(1e-9, Math.abs(dx));
    const fillColors = settings.colors?.length ? colorGradient(settings.colors, Math.max(1, Math.ceil((xRange[1] - xRange[0]) / safeDx))) : undefined;
    const rectangles = new VGroup();
    let rectangleIndex = 0;
    for (let x = xRange[0]; x < xRange[1] - 1e-9; x += safeDx) {
      const cellWidth = Math.min(safeDx, xRange[1] - x);
      const visibleWidth = cellWidth * widthScaleFactor;
      const xLeft = x + (cellWidth - visibleWidth) / 2;
      const xRight = xLeft + visibleWidth;
      const sampleX = sampleType === "left" ? x : sampleType === "right" ? Math.min(x + safeDx, xRange[1]) : x + cellWidth / 2;
      const [, topY] = this.pointToCoords(this.inputToGraphPoint(sampleX, graph));
      const [, bottomY] = boundedGraph ? this.pointToCoords(this.inputToGraphPoint(sampleX, boundedGraph)) : [sampleX, 0];
      const signedHeight = topY - bottomY;
      const visibleTopY = showSignedArea ? topY : bottomY + Math.abs(signedHeight);
      const rectangle = new Polygon(
        [
          this.coordsToPoint(xLeft, bottomY),
          this.coordsToPoint(xRight, bottomY),
          this.coordsToPoint(xRight, visibleTopY),
          this.coordsToPoint(xLeft, visibleTopY)
        ],
        {
        fill: fillColors?.[rectangleIndex] ?? settings.fill ?? GREEN,
        stroke: settings.stroke ?? WHITE,
        strokeWidth: settings.strokeWidth ?? 1,
        opacity: settings.opacity ?? 0.55
        }
      );
      rectangles.add(rectangle);
      rectangleIndex += 1;
    }
    return rectangles;
  }

  get_riemann_rectangles(
    graph: VMobject,
    xRange: readonly [number, number] | readonly [number, number, number],
    dxOrOptions: number | RiemannRectangleOptions = rangeStep(xRange) ?? 0.25,
    options: RiemannRectangleOptions = {}
  ): VGroup {
    return this.getRiemannRectangles(graph, xRange, dxOrOptions, options);
  }

  getSecantSlopeGroup(x: number, graph: VMobject, dx = 0.1, options: SecantSlopeGroupOptions = {}): SecantSlopeGroup {
    const p1 = this.inputToGraphPoint(x, graph);
    const p2 = this.inputToGraphPoint(x + dx, graph);
    const c1 = this.pointToCoords(p1);
    const c2 = this.pointToCoords(p2);
    const corner = this.coordsToPoint(c2[0], c1[1]);
    const secantColor = options.secantLineColor ?? options.secant_line_color ?? options.stroke ?? YELLOW;
    const dxColor = options.dxLineColor ?? options.dx_line_color ?? options.stroke ?? YELLOW;
    const dfColor = options.dfLineColor ?? options.df_line_color ?? options.stroke ?? YELLOW;
    const secant = new TangentLine(graph, x + dx / 2, options.secantLineLength ?? options.secant_line_length ?? Math.max(1e-9, Math.hypot(p2[0] - p1[0], p2[1] - p1[1])), {
      stroke: secantColor,
      strokeWidth: options.strokeWidth ?? 4
    });
    const dxLine = new Line(p1, corner, { stroke: dxColor, strokeWidth: options.dxLineWidth ?? options.dx_line_width ?? options.strokeWidth ?? 3 });
    const dfLine = new Line(corner, p2, { stroke: dfColor, strokeWidth: options.dfLineWidth ?? options.df_line_width ?? options.strokeWidth ?? 3 });
    const group = new VGroup(secant, dxLine, dfLine) as SecantSlopeGroup;
    group.secantLine = secant;
    group.dxLine = dxLine;
    group.dfLine = dfLine;
    const dxLabel = options.dxLabel ?? options.dx_label;
    if (dxLabel !== undefined) {
      const labelColor = options.dxLabelColor ?? options.dx_label_color ?? dxColor;
      const label = typeof dxLabel === "string" ? new Text(dxLabel, textOptions(options.labelFontSize ?? options.label_font_size ?? 24, labelColor)) : dxLabel;
      label.nextTo(dxLine, [0, -1, 0], 0.08);
      group.dxLabel = label;
      group.add(label);
    }
    const dfLabel = options.dfLabel ?? options.df_label;
    if (dfLabel !== undefined) {
      const labelColor = options.dfLabelColor ?? options.df_label_color ?? dfColor;
      const label = typeof dfLabel === "string" ? new Text(dfLabel, textOptions(options.labelFontSize ?? options.label_font_size ?? 24, labelColor)) : dfLabel;
      label.nextTo(dfLine, [1, 0, 0], 0.08);
      group.dfLabel = label;
      group.add(label);
    }
    return group;
  }

  get_secant_slope_group(x: number, graph: VMobject, dx = 0.1, options: SecantSlopeGroupOptions = {}): SecantSlopeGroup {
    return this.getSecantSlopeGroup(x, graph, dx, options);
  }

  getTLabel(x: number, graph: VMobject, label: string | Text = "x", options: TLabelOptions = {}): VGroup {
    const point = this.inputToGraphPoint(x, graph);
    const size = options.triangleSize ?? options.triangle_size ?? 0.14;
    const triangleColor = options.triangleColor ?? options.triangle_color ?? options.color ?? YELLOW;
    const labelColor = options.labelColor ?? options.label_color ?? options.color;
    const lineColor = options.lineColor ?? options.line_color ?? options.color ?? YELLOW;
    const triangle = new Polygon(
      [
        [point[0], 0, 0],
        [point[0] - size, -size, 0],
        [point[0] + size, -size, 0]
      ],
      { fill: triangleColor, stroke: triangleColor }
    );
    const text = typeof label === "string" ? new Text(label, textOptions(options.fontSize ?? options.font_size ?? 24, labelColor)) : label;
    text.nextTo([point[0], -size, 0], [0, -1, 0], 0.08);
    return new VGroup(triangle, text, this.getVerticalLine(point, { ...(options.lineConfig ?? options.line_config), stroke: lineColor, strokeWidth: options.lineConfig?.strokeWidth ?? options.line_config?.strokeWidth ?? 2 }));
  }

  get_t_label(x: number, graph: VMobject, label: string | Text = "x", options: TLabelOptions = {}): VGroup {
    return this.getTLabel(x, graph, label, options);
  }

  getLineFromAxisToPoint(index: 0 | 1, point: VectorLike, options: VMobjectOptions = {}): Line {
    return index === 0 ? this.getVerticalLine(point, options) : this.getHorizontalLine(point, options);
  }

  get_line_from_axis_to_point(index: 0 | 1, point: VectorLike, options: VMobjectOptions = {}): Line {
    return this.getLineFromAxisToPoint(index, point, options);
  }

  getVerticalLinesToGraph(graph: VMobject, xRange: readonly [number, number], numLines = 10, options: VMobjectOptions = {}): VGroup {
    const count = Math.max(1, numLines);
    return new VGroup(
      ...Array.from({ length: count }, (_, index) => {
        const alpha = count === 1 ? 0 : index / (count - 1);
        const x = xRange[0] + (xRange[1] - xRange[0]) * alpha;
        return this.getVerticalLine(this.inputToGraphPoint(x, graph), options);
      })
    );
  }

  get_vertical_lines_to_graph(graph: VMobject, xRange: readonly [number, number], numLines = 10, options: VMobjectOptions = {}): VGroup {
    return this.getVerticalLinesToGraph(graph, xRange, numLines, options);
  }

  getHorizontalLinesToGraph(graph: VMobject, yRange: readonly [number, number], numLines = 10, options: VMobjectOptions = {}): VGroup {
    const count = Math.max(1, numLines);
    return new VGroup(
      ...Array.from({ length: count }, (_, index) => {
        const alpha = count === 1 ? 0 : index / (count - 1);
        const y = yRange[0] + (yRange[1] - yRange[0]) * alpha;
        return this.getHorizontalLine(this.pointOnGraphAtY(graph, y), options);
      })
    );
  }

  get_horizontal_lines_to_graph(graph: VMobject, yRange: readonly [number, number], numLines = 10, options: VMobjectOptions = {}): VGroup {
    return this.getHorizontalLinesToGraph(graph, yRange, numLines, options);
  }

  getGraphXCoordinate(y: number, graph: VMobject): number {
    return this.pointOnGraphAtY(graph, y)[0];
  }

  get_graph_x_coordinate(y: number, graph: VMobject): number {
    return this.getGraphXCoordinate(y, graph);
  }

  getXValueFromGraph(y: number, graph: VMobject): number {
    return this.getGraphXCoordinate(y, graph);
  }

  get_x_value_from_graph(y: number, graph: VMobject): number {
    return this.getXValueFromGraph(y, graph);
  }

  pointOnGraphAtY(graph: VMobject, y: number): Point3 {
    const plotted = graph as PlottedGraph;
    if (plotted.underlyingFunction) return nearestSampledGraphPoint(graph, (point) => Math.abs(point[1] - y));
    return nearestSampledGraphPoint(graph, (point) => Math.abs(point[1] - y));
  }

  private addFadedGridLines(): void {
    const ratio = Math.max(0, Math.floor(this.coordinateOptions.fadedLineRatio ?? this.coordinateOptions.faded_line_ratio ?? 0));
    if (ratio === 0) return;
    for (const x of subdividedValues(this.xRange, ratio)) {
      if (!isMajorValue(x, this.xRange)) this.add(this.verticalGridLine(x, false, true));
    }
    for (const y of subdividedValues(this.yRange, ratio)) {
      if (!isMajorValue(y, this.yRange)) this.add(this.horizontalGridLine(y, false, true));
    }
  }

  private verticalGridLine(x: number, axis: boolean, faded = false): Line {
    return new Line(this.coordsToPoint(x, this.yRange[0]), this.coordsToPoint(x, this.yRange[1]), this.gridStyle(axis, faded));
  }

  private horizontalGridLine(y: number, axis: boolean, faded = false): Line {
    return new Line(this.coordsToPoint(this.xRange[0], y), this.coordsToPoint(this.xRange[1], y), this.gridStyle(axis, faded));
  }

  private gridStyle(axis: boolean, faded: boolean): VMobjectOptions {
    const base = axis ? { stroke: "#444444", strokeWidth: 4 } : { stroke: "#444444", strokeWidth: 1 };
    const configured = faded
      ? (this.coordinateOptions.fadedLineStyle ?? this.coordinateOptions.faded_line_style ?? { stroke: "#333333", strokeWidth: 1, opacity: 0.5 })
      : axis
        ? (this.coordinateOptions.axisLineStyle ?? this.coordinateOptions.axis_line_style)
        : (this.coordinateOptions.backgroundLineStyle ?? this.coordinateOptions.background_line_style);
    return { ...base, ...configured };
  }
}

export class PolarPlane extends NumberPlane {
  readonly radiusMax: number;
  readonly radiusStep: number;
  readonly azimuthStep: number;

  constructor(
    radiusMax = 4,
    radiusStepOrOptions: number | NumberPlaneOptions = 1,
    azimuthStep = Math.PI / 12,
    options: NumberPlaneOptions = {}
  ) {
    const radiusStep = typeof radiusStepOrOptions === "number" ? radiusStepOrOptions : 1;
    const settings = typeof radiusStepOrOptions === "number" ? options : radiusStepOrOptions;
    super([-radiusMax, radiusMax, radiusStep], [-radiusMax, radiusMax, radiusStep], settings);
    this.radiusMax = radiusMax;
    this.radiusStep = radiusStep;
    this.azimuthStep = azimuthStep;
    this.submobjects.length = 0;
    const backgroundStyle = settings.backgroundLineStyle ?? settings.background_line_style ?? {};
    for (let radius = radiusStep; radius <= radiusMax; radius += radiusStep) {
      const circle = new VMobject({ stroke: backgroundStyle.stroke ?? "#444444", strokeWidth: backgroundStyle.strokeWidth ?? (radius === radiusMax ? 2 : 1), opacity: backgroundStyle.opacity });
      circle.setPoints(
        Array.from({ length: 96 }, (_, index) => {
          const angle = (index / 96) * Math.PI * 2;
          return this.polarToPoint(radius, angle);
        })
      );
      circle.closed = true;
      this.add(circle);
    }
    for (let angle = 0; angle < Math.PI * 2; angle += azimuthStep) {
      this.add(new Line(this.getOrigin(), this.polarToPoint(radiusMax, angle), { stroke: backgroundStyle.stroke ?? "#444444", strokeWidth: backgroundStyle.strokeWidth ?? 1, opacity: backgroundStyle.opacity }));
    }
  }

  polarToPoint(radius: number, theta: number): Point3 {
    return this.coordsToPoint(radius * Math.cos(theta), radius * Math.sin(theta));
  }

  polar_to_point(radius: number, theta: number): Point3 {
    return this.polarToPoint(radius, theta);
  }

  pointToPolar(point: VectorLike): [number, number] {
    const [x, y] = this.pointToCoords(point);
    return [Math.hypot(x, y), Math.atan2(y, x)];
  }

  point_to_polar(point: VectorLike): [number, number] {
    return this.pointToPolar(point);
  }
}

export class ComplexPlane extends NumberPlane {
  numberToPoint(value: number | { re: number; im: number }): Point3 {
    return typeof value === "number" ? this.coordsToPoint(value, 0) : this.coordsToPoint(value.re, value.im);
  }

  number_to_point(value: number | { re: number; im: number }): Point3 {
    return this.numberToPoint(value);
  }

  n2p(value: number | { re: number; im: number }): Point3 {
    return this.numberToPoint(value);
  }

  pointToNumber(point: VectorLike): { re: number; im: number } {
    const [re, im] = this.pointToCoords(point);
    return { re, im };
  }

  point_to_number(point: VectorLike): { re: number; im: number } {
    return this.pointToNumber(point);
  }

  p2n(point: VectorLike): { re: number; im: number } {
    return this.pointToNumber(point);
  }
}

export class TangentLine extends Line {
  constructor(graph: VMobject, x: number, length = 2, options: VMobjectOptions = {}) {
    const p1 = nearestGraphPoint(graph, x - 0.001);
    const p2 = nearestGraphPoint(graph, x + 0.001);
    const angle = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]);
    const center = nearestGraphPoint(graph, x);
    super(
      [center[0] - Math.cos(angle) * length / 2, center[1] - Math.sin(angle) * length / 2, center[2]],
      [center[0] + Math.cos(angle) * length / 2, center[1] + Math.sin(angle) * length / 2, center[2]],
      { stroke: options.stroke ?? YELLOW, strokeWidth: options.strokeWidth ?? 3 }
    );
  }
}

export class ParametricFunction extends VMobject {
  readonly tRange: readonly [number, number] | readonly [number, number, number];
  readonly function: (t: number) => VectorLike;
  readonly parametricOptions: ParametricFunctionOptions;

  constructor(fn: (t: number) => VectorLike, tRange?: readonly [number, number] | readonly [number, number, number], options?: ParametricFunctionOptions);
  constructor(fn: (t: number) => VectorLike, options?: ParametricFunctionOptions);
  constructor(fn: (t: number) => VectorLike, tRangeOrOptions: readonly [number, number] | readonly [number, number, number] | ParametricFunctionOptions = [0, 1], options: ParametricFunctionOptions = {}) {
    const range = isNumericRange(tRangeOrOptions) ? tRangeOrOptions : (tRangeOrOptions.tRange ?? tRangeOrOptions.t_range ?? [0, 1]);
    const settings = isNumericRange(tRangeOrOptions) ? options : tRangeOrOptions;
    super({ stroke: settings.stroke ?? BLUE, strokeWidth: settings.strokeWidth ?? 4, fill: settings.fill, opacity: settings.opacity });
    this.function = fn;
    this.tRange = range;
    this.parametricOptions = { ...settings };
    this.setPoints(sampleFunctionPoints(fn, range, settings));
    if (settings.useSmoothing ?? settings.use_smoothing ?? false) this.makeSmooth();
  }

  getFunction(): (t: number) => VectorLike {
    return this.function;
  }

  get_function(): (t: number) => VectorLike {
    return this.getFunction();
  }

  getTRange(): readonly [number, number] | readonly [number, number, number] {
    return this.tRange;
  }

  get_t_range(): readonly [number, number] | readonly [number, number, number] {
    return this.getTRange();
  }
}

export class FunctionGraph extends ParametricFunction {
  readonly xRange: readonly [number, number] | readonly [number, number, number];
  readonly underlyingFunction: (x: number) => number;

  constructor(fn: (x: number) => number, xRange?: readonly [number, number] | readonly [number, number, number], options?: FunctionGraphOptions);
  constructor(fn: (x: number) => number, options?: FunctionGraphOptions);
  constructor(fn: (x: number) => number, xRangeOrOptions: readonly [number, number] | readonly [number, number, number] | FunctionGraphOptions = [-6, 6], options: FunctionGraphOptions = {}) {
    const range = isNumericRange(xRangeOrOptions) ? xRangeOrOptions : (xRangeOrOptions.xRange ?? xRangeOrOptions.x_range ?? [-6, 6]);
    const settings = isNumericRange(xRangeOrOptions) ? options : xRangeOrOptions;
    super((x) => [x, fn(x), 0], range, settings);
    this.xRange = range;
    this.underlyingFunction = fn;
    (this as PlottedGraph).underlyingFunction = fn;
    (this as PlottedGraph).xRange = range;
  }

  getXRange(): readonly [number, number] | readonly [number, number, number] {
    return this.xRange;
  }

  get_x_range(): readonly [number, number] | readonly [number, number, number] {
    return this.getXRange();
  }
}

export class ImplicitFunction extends VGroup {
  readonly function: (x: number, y: number) => number;
  readonly xRange: readonly [number, number];
  readonly yRange: readonly [number, number];
  readonly implicitOptions: ImplicitFunctionOptions;

  constructor(fn: (x: number, y: number) => number, options: ImplicitFunctionOptions = {}) {
    super();
    this.function = fn;
    this.xRange = options.xRange ?? options.x_range ?? [-6, 6];
    this.yRange = options.yRange ?? options.y_range ?? [-4, 4];
    this.implicitOptions = { ...options };
    const contours = implicitContours(fn, this.xRange, this.yRange, options);
    for (const contour of contours) {
      const path = new VMobject({
        stroke: options.stroke ?? BLUE,
        strokeWidth: options.strokeWidth ?? 4,
        fill: options.fill,
        opacity: options.opacity
      }).setPoints(contour);
      path.closed = contour.length > 2 && implicitPointKey(contour[0]!) === implicitPointKey(contour.at(-1)!);
      this.add(path);
    }
  }

  getFunction(): (x: number, y: number) => number {
    return this.function;
  }

  get_function(): (x: number, y: number) => number {
    return this.getFunction();
  }

  getXRange(): readonly [number, number] {
    return this.xRange;
  }

  get_x_range(): readonly [number, number] {
    return this.getXRange();
  }

  getYRange(): readonly [number, number] {
    return this.yRange;
  }

  get_y_range(): readonly [number, number] {
    return this.getYRange();
  }

  getContours(): VMobject[] {
    return this.submobjects.filter((mobject): mobject is VMobject => mobject instanceof VMobject).map((mobject) => mobject.copy());
  }

  get_contours(): VMobject[] {
    return this.getContours();
  }
}

export class BarChart extends VGroup {
  readonly bars: Rectangle[] = [];
  readonly labels: Text[] = [];
  readonly valueLabels: Text[] = [];
  values: number[];

  constructor(
    values: readonly number[],
    readonly options: VMobjectOptions & {
      barWidth?: number;
      bar_width?: number;
      barSpacing?: number;
      bar_spacing?: number;
      height?: number;
      width?: number;
      labelFontSize?: number;
      label_font_size?: number;
      maxValue?: number;
      max_value?: number;
      labels?: readonly string[];
      barNames?: readonly string[];
      bar_names?: readonly string[];
      barColors?: readonly Color[];
      bar_colors?: readonly Color[];
      labelColor?: Color;
      label_color?: Color;
      valueLabelColor?: Color;
      value_label_color?: Color;
      labelBuff?: number;
      label_buff?: number;
      valueLabelBuff?: number;
      value_label_buff?: number;
      labelDirection?: VectorLike;
      label_direction?: VectorLike;
      valueLabelDirection?: VectorLike;
      value_label_direction?: VectorLike;
      yRange?: readonly [number, number, number];
      y_range?: readonly [number, number, number];
      includeValueLabels?: boolean;
      include_value_labels?: boolean;
      valueLabelFormatter?: (value: number) => string;
      value_label_formatter?: (value: number) => string;
      axisConfig?: VMobjectOptions;
      axis_config?: VMobjectOptions;
    } = {}
  ) {
    super();
    this.values = [...values];
    this.buildBars();
    this.moveTo([0, 0, 0]);
  }

  changeBarValues(values: readonly number[], maxValue?: number): this {
    this.values = [...values];
    if (maxValue !== undefined) {
      this.options.maxValue = maxValue;
      this.options.max_value = maxValue;
    }
    this.rebuildBars();
    return this;
  }

  change_bar_values(values: readonly number[], maxValue?: number): this {
    return this.changeBarValues(values, maxValue);
  }

  changeBarValue(index: number, value: number, maxValue?: number): this {
    const nextValues = [...this.values];
    const normalizedIndex = Math.max(0, Math.floor(index) - 1);
    if (normalizedIndex >= nextValues.length) return this;
    nextValues[normalizedIndex] = value;
    return this.changeBarValues(nextValues, maxValue);
  }

  change_bar_value(index: number, value: number, maxValue?: number): this {
    return this.changeBarValue(index, value, maxValue);
  }

  setBarColors(colors: readonly Color[] | Color, ...rest: Color[]): this {
    this.options.barColors = Array.isArray(colors) ? colors : [colors, ...rest];
    this.options.bar_colors = this.options.barColors;
    this.rebuildBars();
    return this;
  }

  set_bar_colors(colors: readonly Color[] | Color, ...rest: Color[]): this {
    return this.setBarColors(colors, ...rest);
  }

  getBarValues(): number[] {
    return [...this.values];
  }

  get_bar_values(): number[] {
    return this.getBarValues();
  }

  getBarValue(index: number): number | undefined {
    return this.values[index - 1];
  }

  get_bar_value(index: number): number | undefined {
    return this.getBarValue(index);
  }

  getBarValueByLabel(labelText: string): number | undefined {
    const index = this.indexOfLabel(labelText);
    return index >= 1 ? this.getBarValue(index) : undefined;
  }

  get_bar_value_by_label(labelText: string): number | undefined {
    return this.getBarValueByLabel(labelText);
  }

  getBarValueRatios(): number[] {
    const max = this.effectiveMaxValue() || 1;
    return this.values.map((value) => value / max);
  }

  get_bar_value_ratios(): number[] {
    return this.getBarValueRatios();
  }

  getBarTotal(): number {
    return this.values.reduce((sum, value) => sum + value, 0);
  }

  get_bar_total(): number {
    return this.getBarTotal();
  }

  getBarMean(): number | undefined {
    return this.values.length > 0 ? this.getBarTotal() / this.values.length : undefined;
  }

  get_bar_mean(): number | undefined {
    return this.getBarMean();
  }

  getBarPercentages(): number[] {
    const total = this.getBarTotal();
    return total === 0 ? this.values.map(() => 0) : this.values.map((value) => value / total);
  }

  get_bar_percentages(): number[] {
    return this.getBarPercentages();
  }

  getCumulativeBarValues(): number[] {
    let total = 0;
    return this.values.map((value) => {
      total += value;
      return total;
    });
  }

  get_cumulative_bar_values(): number[] {
    return this.getCumulativeBarValues();
  }

  getSortedBarIndices(descending = true): number[] {
    return this.values
      .map((value, index) => ({ value, index: index + 1 }))
      .sort((a, b) => descending ? b.value - a.value || a.index - b.index : a.value - b.value || a.index - b.index)
      .map((entry) => entry.index);
  }

  get_sorted_bar_indices(descending = true): number[] {
    return this.getSortedBarIndices(descending);
  }

  getBarRank(index: number, descending = true): number | undefined {
    const rank = this.getSortedBarIndices(descending).indexOf(index);
    return rank >= 0 ? rank + 1 : undefined;
  }

  get_bar_rank(index: number, descending = true): number | undefined {
    return this.getBarRank(index, descending);
  }

  getBarRankByLabel(labelText: string, descending = true): number | undefined {
    const index = this.indexOfLabel(labelText);
    return index >= 1 ? this.getBarRank(index, descending) : undefined;
  }

  get_bar_rank_by_label(labelText: string, descending = true): number | undefined {
    return this.getBarRankByLabel(labelText, descending);
  }

  getBarCount(): number {
    return this.bars.length;
  }

  get_bar_count(): number {
    return this.getBarCount();
  }

  getMaxValue(): number | undefined {
    return this.effectiveMaxValue();
  }

  get_max_value(): number | undefined {
    return this.getMaxValue();
  }

  getChartWidth(): number {
    return this.chartWidth();
  }

  get_chart_width(): number {
    return this.getChartWidth();
  }

  getChartHeight(): number {
    return this.chartHeight();
  }

  get_chart_height(): number {
    return this.getChartHeight();
  }

  getBars(): VGroup {
    return new VGroup(...this.bars);
  }

  get_bars(): VGroup {
    return this.getBars();
  }

  getBar(index: number): Rectangle | undefined {
    return this.bars[index - 1];
  }

  get_bar(index: number): Rectangle | undefined {
    return this.getBar(index);
  }

  getBarByLabel(labelText: string): Rectangle | undefined {
    const index = this.indexOfLabel(labelText);
    return index >= 1 ? this.getBar(index) : undefined;
  }

  get_bar_by_label(labelText: string): Rectangle | undefined {
    return this.getBarByLabel(labelText);
  }

  indexOfLabel(labelText: string): number {
    const index = this.labels.findIndex((label) => label.text === labelText);
    return index >= 0 ? index + 1 : -1;
  }

  index_of_label(labelText: string): number {
    return this.indexOfLabel(labelText);
  }

  hasLabel(labelText: string): boolean {
    return this.indexOfLabel(labelText) >= 1;
  }

  has_label(labelText: string): boolean {
    return this.hasLabel(labelText);
  }

  getBarMetadata(index: number): {
    index: number;
    value: number;
    ratio: number;
    label?: string;
    valueLabel?: string;
    center: VectorLike;
    top: VectorLike;
    bottom: VectorLike;
    width: number;
    height: number;
    bar: Rectangle;
  } | undefined {
    const bar = this.getBar(index);
    const value = this.getBarValue(index);
    if (!bar || value === undefined) return undefined;
    const box = bar.getBoundingBox();
    const metadata: {
      index: number;
      value: number;
      ratio: number;
      label?: string;
      valueLabel?: string;
      center: VectorLike;
      top: VectorLike;
      bottom: VectorLike;
      width: number;
      height: number;
      bar: Rectangle;
    } = {
      index,
      value,
      ratio: value / (this.effectiveMaxValue() || 1),
      center: bar.getCenter(),
      top: bar.getTop(),
      bottom: bar.getBottom(),
      width: box.width,
      height: box.height,
      bar
    };
    const label = this.getLabel(index);
    if (label) metadata.label = label.text;
    const valueLabel = this.getValueLabel(index);
    if (valueLabel) metadata.valueLabel = valueLabel.text;
    return metadata;
  }

  get_bar_metadata(index: number): ReturnType<BarChart["getBarMetadata"]> {
    return this.getBarMetadata(index);
  }

  getAllBarMetadata(): NonNullable<ReturnType<BarChart["getBarMetadata"]>>[] {
    return this.bars.map((_, index) => this.getBarMetadata(index + 1)!).filter(Boolean);
  }

  get_all_bar_metadata(): NonNullable<ReturnType<BarChart["getBarMetadata"]>>[] {
    return this.getAllBarMetadata();
  }

  getMaxValueIndex(): number {
    if (this.values.length === 0) return -1;
    const max = Math.max(...this.values);
    return this.values.findIndex((value) => value === max) + 1;
  }

  get_max_value_index(): number {
    return this.getMaxValueIndex();
  }

  getMinValueIndex(): number {
    if (this.values.length === 0) return -1;
    const min = Math.min(...this.values);
    return this.values.findIndex((value) => value === min) + 1;
  }

  get_min_value_index(): number {
    return this.getMinValueIndex();
  }

  getMaxBar(): Rectangle | undefined {
    return this.getBar(this.getMaxValueIndex());
  }

  get_max_bar(): Rectangle | undefined {
    return this.getMaxBar();
  }

  getMinBar(): Rectangle | undefined {
    return this.getBar(this.getMinValueIndex());
  }

  get_min_bar(): Rectangle | undefined {
    return this.getMinBar();
  }

  getBarCenters(): VectorLike[] {
    return this.bars.map((bar) => bar.getCenter());
  }

  get_bar_centers(): VectorLike[] {
    return this.getBarCenters();
  }

  getBarTops(): VectorLike[] {
    return this.bars.map((bar) => bar.getTop());
  }

  get_bar_tops(): VectorLike[] {
    return this.getBarTops();
  }

  getBarBottoms(): VectorLike[] {
    return this.bars.map((bar) => bar.getBottom());
  }

  get_bar_bottoms(): VectorLike[] {
    return this.getBarBottoms();
  }

  getBarWidths(): number[] {
    return this.bars.map((bar) => bar.getBoundingBox().width);
  }

  get_bar_widths(): number[] {
    return this.getBarWidths();
  }

  getBarHeights(): number[] {
    return this.bars.map((bar) => bar.getBoundingBox().height);
  }

  get_bar_heights(): number[] {
    return this.getBarHeights();
  }

  setBarFill(index: number, color: Color, opacity?: number): this {
    const bar = this.getBar(index);
    if (bar) {
      bar.setFill(color, opacity ?? bar.opacity);
      if (opacity !== undefined) bar.setOpacity(opacity);
    }
    return this;
  }

  set_bar_fill(index: number, color: Color, opacity?: number): this {
    return this.setBarFill(index, color, opacity);
  }

  setBarOpacity(index: number, opacity: number): this {
    this.getBar(index)?.setOpacity(opacity);
    return this;
  }

  set_bar_opacity(index: number, opacity: number): this {
    return this.setBarOpacity(index, opacity);
  }

  setBarOpacities(opacities: Record<number, number> | readonly number[]): this {
    if (Array.isArray(opacities)) {
      opacities.forEach((opacity, index) => this.setBarOpacity(index + 1, opacity));
    } else {
      for (const [index, opacity] of Object.entries(opacities)) this.setBarOpacity(Number(index), opacity);
    }
    return this;
  }

  set_bar_opacities(opacities: Record<number, number> | readonly number[]): this {
    return this.setBarOpacities(opacities);
  }

  getLabels(): Text[] {
    return [...this.labels];
  }

  get_labels(): Text[] {
    return this.getLabels();
  }

  getLabel(index: number): Text | undefined {
    return this.labels[index - 1];
  }

  get_label(index: number): Text | undefined {
    return this.getLabel(index);
  }

  getLabelTexts(): string[] {
    return this.labels.map((label) => label.text);
  }

  get_label_texts(): string[] {
    return this.getLabelTexts();
  }

  setLabels(labels: readonly string[]): this {
    this.options.labels = labels;
    this.options.barNames = labels;
    this.options.bar_names = labels;
    this.rebuildBars();
    return this;
  }

  set_labels(labels: readonly string[]): this {
    return this.setLabels(labels);
  }

  getValueLabels(): Text[] {
    return [...this.valueLabels];
  }

  get_value_labels(): Text[] {
    return this.getValueLabels();
  }

  getValueLabel(index: number): Text | undefined {
    return this.valueLabels[index - 1];
  }

  get_value_label(index: number): Text | undefined {
    return this.getValueLabel(index);
  }

  getValueLabelTexts(): string[] {
    return this.valueLabels.map((label) => label.text);
  }

  get_value_label_texts(): string[] {
    return this.getValueLabelTexts();
  }

  addValueLabels(formatter?: (value: number) => string): this {
    this.options.includeValueLabels = true;
    this.options.include_value_labels = true;
    if (formatter) {
      this.options.valueLabelFormatter = formatter;
      this.options.value_label_formatter = formatter;
    }
    this.rebuildBars();
    return this;
  }

  add_value_labels(formatter?: (value: number) => string): this {
    return this.addValueLabels(formatter);
  }

  removeValueLabels(): this {
    this.options.includeValueLabels = false;
    this.options.include_value_labels = false;
    this.rebuildBars();
    return this;
  }

  remove_value_labels(): this {
    return this.removeValueLabels();
  }

  getBarLabels(labels?: readonly (string | number | Text)[]): VGroup {
    return new VGroup(
      ...this.bars.map((bar, index) => {
        const raw = labels?.[index] ?? this.values[index] ?? "";
        const label = raw instanceof Text ? raw : new Text(String(raw), textOptions(this.options.labelFontSize ?? this.options.label_font_size ?? 24, this.options.valueLabelColor ?? this.options.value_label_color ?? this.options.labelColor ?? this.options.label_color));
        label.nextTo(bar, this.options.valueLabelDirection ?? this.options.value_label_direction ?? [0, 1, 0], this.options.valueLabelBuff ?? this.options.value_label_buff ?? 0.12);
        return label;
      })
    );
  }

  get_bar_labels(labels?: readonly (string | number | Text)[]): VGroup {
    return this.getBarLabels(labels);
  }

  getAxes(): VGroup {
    return new VGroup(this.getXAxis(), this.getYAxis());
  }

  get_axes(): VGroup {
    return this.getAxes();
  }

  getXAxis(): Line {
    const width = this.chartWidth();
    const style = this.options.axisConfig ?? this.options.axis_config ?? {};
    return new Line([0, 0, 0], [width, 0, 0], style);
  }

  get_x_axis(): Line {
    return this.getXAxis();
  }

  getYAxis(): Line {
    const height = this.chartHeight();
    const style = this.options.axisConfig ?? this.options.axis_config ?? {};
    return new Line([0, 0, 0], [0, height, 0], style);
  }

  get_y_axis(): Line {
    return this.getYAxis();
  }

  private rebuildBars(): void {
    this.submobjects.length = 0;
    this.bars.length = 0;
    this.labels.length = 0;
    this.valueLabels.length = 0;
    this.buildBars();
  }

  private buildBars(): void {
    const width = this.options.barWidth ?? this.options.bar_width ?? 0.6;
    const spacing = this.options.barSpacing ?? this.options.bar_spacing ?? width * 0.35;
    const colors = this.options.barColors ?? this.options.bar_colors ?? [];
    const maxValue = this.effectiveMaxValue();
    this.values.forEach((value, index) => {
      const renderedValue = this.valueToHeight(value, maxValue);
      const x = index * (width + spacing) + width / 2;
      const bar = new Rectangle(width, Math.abs(renderedValue), { fill: colors[index] ?? this.options.fill ?? BLUE, stroke: this.options.stroke ?? WHITE, opacity: this.options.opacity }).moveTo([
        x,
        renderedValue / 2,
        0
      ]);
      this.bars.push(bar);
      this.add(bar);
      const rawLabel = this.options.labels?.[index] ?? this.options.barNames?.[index] ?? this.options.bar_names?.[index];
      if (rawLabel !== undefined) {
        const label = new Text(rawLabel, textOptions(this.options.labelFontSize ?? this.options.label_font_size ?? 24, this.options.labelColor ?? this.options.label_color));
        label.nextTo(bar, this.options.labelDirection ?? this.options.label_direction ?? [0, -1, 0], this.options.labelBuff ?? this.options.label_buff ?? 0.12);
        this.labels.push(label);
        this.add(label);
      }
      if (this.options.includeValueLabels ?? this.options.include_value_labels ?? false) {
        const formatter = this.options.valueLabelFormatter ?? this.options.value_label_formatter ?? ((next: number) => String(next));
        const valueLabel = new Text(formatter(value), textOptions(this.options.labelFontSize ?? this.options.label_font_size ?? 24, this.options.valueLabelColor ?? this.options.value_label_color));
        valueLabel.nextTo(bar, this.options.valueLabelDirection ?? this.options.value_label_direction ?? [0, 1, 0], this.options.valueLabelBuff ?? this.options.value_label_buff ?? 0.12);
        this.valueLabels.push(valueLabel);
        this.add(valueLabel);
      }
    });
  }

  private effectiveMaxValue(): number | undefined {
    return this.options.maxValue ?? this.options.max_value ?? this.options.yRange?.[1] ?? this.options.y_range?.[1];
  }

  private chartHeight(): number {
    return this.options.height ?? Math.max(0, ...this.values.map((value) => this.valueToHeight(value, this.effectiveMaxValue())));
  }

  private chartWidth(): number {
    const width = this.options.barWidth ?? this.options.bar_width ?? 0.6;
    const spacing = this.options.barSpacing ?? this.options.bar_spacing ?? width * 0.35;
    return this.options.width ?? Math.max(width, this.values.length * width + Math.max(0, this.values.length - 1) * spacing);
  }

  private valueToHeight(value: number, maxValue: number | undefined): number {
    const configuredHeight = this.options.height;
    if (configuredHeight !== undefined) return (value / Math.max(maxValue ?? Math.max(...this.values.map(Math.abs), 1), 1e-12)) * configuredHeight;
    return maxValue === undefined ? value : value / Math.max(maxValue, 1e-12);
  }
}

function implicitContours(
  fn: (x: number, y: number) => number,
  xRange: readonly [number, number],
  yRange: readonly [number, number],
  options: ImplicitFunctionOptions
): Point3[][] {
  const requested = options.resolution ?? options.samples ?? 80;
  const [xCount, yCount] = typeof requested === "number" ? [requested, requested] : requested;
  const nx = Math.max(2, Math.floor(xCount));
  const ny = Math.max(2, Math.floor(yCount));
  const level = options.level ?? 0;
  const xs = Array.from({ length: nx + 1 }, (_, index) => xRange[0] + (index / nx) * (xRange[1] - xRange[0]));
  const ys = Array.from({ length: ny + 1 }, (_, index) => yRange[0] + (index / ny) * (yRange[1] - yRange[0]));
  const values = ys.map((y) => xs.map((x) => fn(x, y)));
  const segments: Array<readonly [Point3, Point3]> = [];
  const cases: Record<number, readonly (readonly [number, number])[]> = {
    1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 5: [[3, 2], [0, 1]], 6: [[0, 2]], 7: [[3, 2]],
    8: [[2, 3]], 9: [[2, 0]], 10: [[0, 3], [1, 2]], 11: [[2, 1]], 12: [[1, 3]], 13: [[1, 0]], 14: [[0, 3]]
  };
  for (let yIndex = 0; yIndex < ny; yIndex += 1) {
    for (let xIndex = 0; xIndex < nx; xIndex += 1) {
      const corners: Point3[] = [
        [xs[xIndex]!, ys[yIndex]!, 0],
        [xs[xIndex + 1]!, ys[yIndex]!, 0],
        [xs[xIndex + 1]!, ys[yIndex + 1]!, 0],
        [xs[xIndex]!, ys[yIndex + 1]!, 0]
      ];
      const cellValues = [
        values[yIndex]![xIndex]!,
        values[yIndex]![xIndex + 1]!,
        values[yIndex + 1]![xIndex + 1]!,
        values[yIndex + 1]![xIndex]!
      ];
      const cellCase = cellValues.reduce((mask, value, index) => mask | (value >= level ? 1 << index : 0), 0);
      for (const [edgeA, edgeB] of cases[cellCase] ?? []) {
        segments.push([
          interpolateImplicitEdge(corners, cellValues, edgeA, level),
          interpolateImplicitEdge(corners, cellValues, edgeB, level)
        ]);
      }
    }
  }
  return stitchImplicitSegments(segments);
}

function interpolateImplicitEdge(corners: readonly Point3[], values: readonly number[], edge: number, level: number): Point3 {
  const edgeCorners: readonly (readonly [number, number])[] = [[0, 1], [1, 2], [2, 3], [3, 0]];
  const [aIndex, bIndex] = edgeCorners[edge]!;
  const a = corners[aIndex]!;
  const b = corners[bIndex]!;
  const aValue = values[aIndex]!;
  const bValue = values[bIndex]!;
  const denominator = bValue - aValue;
  const alpha = Math.abs(denominator) <= 1e-12 ? 0.5 : Math.max(0, Math.min(1, (level - aValue) / denominator));
  return [a[0] + (b[0] - a[0]) * alpha, a[1] + (b[1] - a[1]) * alpha, 0];
}

function stitchImplicitSegments(source: readonly (readonly [Point3, Point3])[]): Point3[][] {
  const segments = source.map(([a, b]) => [a, b] as [Point3, Point3]);
  const paths: Point3[][] = [];
  while (segments.length > 0) {
    const first = segments.pop()!;
    const path = [first[0], first[1]];
    let extended = true;
    while (extended) {
      extended = false;
      const startKey = implicitPointKey(path[0]!);
      const endKey = implicitPointKey(path.at(-1)!);
      for (let index = segments.length - 1; index >= 0; index -= 1) {
        const [a, b] = segments[index]!;
        const aKey = implicitPointKey(a);
        const bKey = implicitPointKey(b);
        if (aKey === endKey) path.push(b);
        else if (bKey === endKey) path.push(a);
        else if (bKey === startKey) path.unshift(a);
        else if (aKey === startKey) path.unshift(b);
        else continue;
        segments.splice(index, 1);
        extended = true;
        break;
      }
    }
    if (path.length >= 2) paths.push(path);
  }
  return paths;
}

function implicitPointKey(value: Point3): string {
  return `${value[0].toFixed(8)},${value[1].toFixed(8)}`;
}

function createRange(range: readonly [number, number, number]): number[] {
  const values: number[] = [];
  for (let value = range[0]; value <= range[1]; value += range[2]) values.push(Number(value.toFixed(8)));
  return values;
}

function logSpan(range: readonly [number, number, number], base: number): number {
  const log = (value: number) => Math.log(value) / Math.log(base);
  return log(range[1]) - log(range[0]);
}

function isRange(value: readonly [number, number, number] | NumberPlaneOptions): value is readonly [number, number, number] {
  return Array.isArray(value) && value.length >= 3 && value.every((entry) => typeof entry === "number");
}

function isGraphLabelOptions(value: unknown): value is GraphLabelOptions {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function filterCoordinateLabelValues(values: readonly number[], excluded: readonly number[] | undefined, includeOrigin: boolean): number[] {
  return values.filter((value) => {
    if (!includeOrigin && Math.abs(value) <= 1e-9) return false;
    return !(excluded ?? []).some((candidate) => Math.abs(candidate - value) <= 1e-9);
  });
}

function isNumericRange(value: readonly [number, number] | readonly [number, number, number] | ParametricFunctionOptions): value is readonly [number, number] | readonly [number, number, number] {
  return Array.isArray(value) && value.length >= 2 && value.every((entry) => typeof entry === "number");
}

function sampleFunctionPoints(fn: (t: number) => VectorLike, range: readonly [number, number] | readonly [number, number, number], options: ParametricFunctionOptions): VectorLike[] {
  const [min, max] = range;
  const step = range.length > 2 ? Math.abs(range[2]!) : undefined;
  const samples = Math.max(2, Math.floor(options.samples ?? (step ? Math.floor(Math.abs(max - min) / Math.max(step, 1e-12)) + 1 : 160)));
  const discontinuities = options.discontinuities ?? [];
  const dt = options.dt ?? 1e-8;
  const values: VectorLike[] = [];
  for (let index = 0; index < samples; index += 1) {
    const alpha = samples === 1 ? 0 : index / (samples - 1);
    const t = min + alpha * (max - min);
    if (discontinuities.some((value) => Math.abs(t - value) <= dt)) continue;
    const next = fn(t);
    if (Number.isFinite(next[0]) && Number.isFinite(next[1]) && Number.isFinite(next[2] ?? 0)) values.push(next);
  }
  return values;
}

function subdividedValues(range: readonly [number, number, number], ratio: number): number[] {
  if (ratio <= 0) return [];
  const values: number[] = [];
  const major = createRange(range);
  for (let index = 0; index < major.length - 1; index += 1) {
    const start = major[index]!;
    const end = major[index + 1]!;
    for (let subIndex = 1; subIndex <= ratio; subIndex += 1) {
      values.push(Number((start + ((end - start) * subIndex) / (ratio + 1)).toFixed(8)));
    }
  }
  return values;
}

function isMajorValue(value: number, range: readonly [number, number, number]): boolean {
  return createRange(range).some((major) => Math.abs(major - value) <= 1e-9);
}

function rangeStep(range: readonly [number, number] | readonly [number, number, number]): number | undefined {
  return range.length > 2 ? range[2] : undefined;
}

function nearestGraphPoint(graph: VMobject, x: number): Point3 {
  if (graph.points.length === 0) return [x, 0, 0];
  return graph.points.reduce((nearest, point) => (Math.abs(point[0] - x) < Math.abs(nearest[0] - x) ? point : nearest), graph.points[0]!);
}

function nearestSampledGraphPoint(graph: VMobject, score: (point: Point3) => number): Point3 {
  if (graph.points.length === 0) return [0, 0, 0];
  return graph.points.reduce((nearest, point) => (score(point) < score(nearest) ? point : nearest), graph.points[0]!);
}

function labelFontSize(options: NumberLabelOptions, fallback: NumberLabelOptions | undefined, defaultSize: number): number {
  return options.fontSize ?? options.font_size ?? fallback?.fontSize ?? fallback?.font_size ?? defaultSize;
}

function textOptions(fontSize: number, color?: Color): { fontSize: number; color?: Color } {
  return color === undefined ? { fontSize } : { fontSize, color };
}

function axisLabelDirection(options: AxisLabelOptions, fallback: VectorLike): VectorLike {
  return options.direction ?? options.labelDirection ?? options.label_direction ?? fallback;
}
