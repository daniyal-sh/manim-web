import { Text } from "./text.js";
import { Mobject } from "./mobject.js";
import { ValueTracker } from "./value-tracker.js";
import type { VectorLike } from "./vector.js";

export interface DecimalNumberOptions {
  numDecimalPlaces?: number;
  num_decimal_places?: number;
  includeSign?: boolean;
  include_sign?: boolean;
  groupWithCommas?: boolean;
  group_with_commas?: boolean;
  fontSize?: number;
  font_size?: number;
  color?: string;
  unit?: string;
  unitType?: "prefix" | "suffix";
  unit_type?: "prefix" | "suffix";
  showEllipsis?: boolean;
  show_ellipsis?: boolean;
  edgeToFix?: VectorLike;
  edge_to_fix?: VectorLike;
  digitGroupingSeparator?: string;
  digit_grouping_separator?: string;
  decimalSeparator?: string;
  decimal_separator?: string;
}

export interface DecimalNumberFormatState {
  value: number;
  text: string;
  numDecimalPlaces: number;
  includeSign: boolean;
  groupWithCommas: boolean;
  showEllipsis: boolean;
  unit?: string;
  unitType: "prefix" | "suffix";
  digitGroupingSeparator: string;
  decimalSeparator: string;
  fontSize: number;
  color: string;
}

export class DecimalNumber extends Text {
  constructor(
    private value: number,
    readonly numberOptions: DecimalNumberOptions = {}
  ) {
    super(formatNumber(value, numberOptions), numberOptions);
  }

  getValue(): number {
    return this.value;
  }

  get_value(): number {
    return this.getValue();
  }

  setValue(value: number): this {
    const edgeToFix = this.numberOptions.edgeToFix ?? this.numberOptions.edge_to_fix;
    const fixedPoint = edgeToFix ? this.getCriticalPoint(edgeToFix) : undefined;
    this.value = value;
    this.setText(formatNumber(value, this.numberOptions));
    if (edgeToFix && fixedPoint) this.shift([
      fixedPoint[0] - this.getCriticalPoint(edgeToFix)[0],
      fixedPoint[1] - this.getCriticalPoint(edgeToFix)[1],
      fixedPoint[2] - this.getCriticalPoint(edgeToFix)[2]
    ]);
    return this;
  }

  set_value(value: number): this {
    return this.setValue(value);
  }

  setNumber(value: number): this {
    return this.setValue(value);
  }

  set_number(value: number): this {
    return this.setNumber(value);
  }

  getNumber(): number {
    return this.getValue();
  }

  get_number(): number {
    return this.getNumber();
  }

  getNumberOptions(): DecimalNumberOptions {
    return { ...this.numberOptions };
  }

  get_number_options(): DecimalNumberOptions {
    return this.getNumberOptions();
  }

  getFormattedNumber(value = this.value): string {
    return formatNumber(value, this.numberOptions);
  }

  get_formatted_number(value = this.value): string {
    return this.getFormattedNumber(value);
  }

  getText(): string {
    return this.text;
  }

  get_text(): string {
    return this.getText();
  }

  getFormatState(): DecimalNumberFormatState {
    const state: DecimalNumberFormatState = {
      value: this.value,
      text: this.text,
      numDecimalPlaces: this.getNumDecimalPlaces(),
      includeSign: this.getIncludeSign(),
      groupWithCommas: this.getGroupWithCommas(),
      showEllipsis: this.getShowEllipsis(),
      unitType: this.getUnitType(),
      digitGroupingSeparator: this.getDigitGroupingSeparator(),
      decimalSeparator: this.getDecimalSeparator(),
      fontSize: this.getFontSize(),
      color: this.color
    };
    const unit = this.getUnit();
    if (unit !== undefined) state.unit = unit;
    return state;
  }

  get_format_state(): DecimalNumberFormatState {
    return this.getFormatState();
  }

  getFontSize(): number {
    return this.numberOptions.fontSize ?? this.numberOptions.font_size ?? super.getFontSize();
  }

  get_font_size(): number {
    return this.getFontSize();
  }

  setFontSize(fontSize: number): this {
    (this.numberOptions as DecimalNumberOptions).fontSize = fontSize;
    (this.numberOptions as DecimalNumberOptions).font_size = fontSize;
    return super.setFontSize(fontSize);
  }

  set_font_size(fontSize: number): this {
    return this.setFontSize(fontSize);
  }

  getColor(): string {
    return this.color;
  }

  get_color(): string {
    return this.getColor();
  }

  setColor(color: string): this {
    (this.numberOptions as DecimalNumberOptions).color = color;
    return super.setColor(color);
  }

  set_color(color: string): this {
    return this.setColor(color);
  }

  incrementValue(delta: number): this {
    return this.setValue(this.value + delta);
  }

  increment_value(delta: number): this {
    return this.incrementValue(delta);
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

  copyWithAlpha(alpha: number, minValue: number, maxValue: number): DecimalNumber {
    return this.copyWithValue(minValue + (maxValue - minValue) * alpha);
  }

  copy_with_alpha(alpha: number, min_value: number, max_value: number): DecimalNumber {
    return this.copyWithAlpha(alpha, min_value, max_value);
  }

  setNumDecimalPlaces(numDecimalPlaces: number): this {
    (this.numberOptions as DecimalNumberOptions).numDecimalPlaces = numDecimalPlaces;
    (this.numberOptions as DecimalNumberOptions).num_decimal_places = numDecimalPlaces;
    return this.setValue(this.value);
  }

  set_num_decimal_places(numDecimalPlaces: number): this {
    return this.setNumDecimalPlaces(numDecimalPlaces);
  }

  getNumDecimalPlaces(): number {
    return this.numberOptions.numDecimalPlaces ?? this.numberOptions.num_decimal_places ?? 2;
  }

  get_num_decimal_places(): number {
    return this.getNumDecimalPlaces();
  }

  setIncludeSign(includeSign = true): this {
    (this.numberOptions as DecimalNumberOptions).includeSign = includeSign;
    (this.numberOptions as DecimalNumberOptions).include_sign = includeSign;
    return this.setValue(this.value);
  }

  set_include_sign(includeSign = true): this {
    return this.setIncludeSign(includeSign);
  }

  getIncludeSign(): boolean {
    return this.numberOptions.includeSign ?? this.numberOptions.include_sign ?? false;
  }

  get_include_sign(): boolean {
    return this.getIncludeSign();
  }

  setGroupWithCommas(groupWithCommas = true): this {
    (this.numberOptions as DecimalNumberOptions).groupWithCommas = groupWithCommas;
    (this.numberOptions as DecimalNumberOptions).group_with_commas = groupWithCommas;
    return this.setValue(this.value);
  }

  set_group_with_commas(groupWithCommas = true): this {
    return this.setGroupWithCommas(groupWithCommas);
  }

  getGroupWithCommas(): boolean {
    return this.numberOptions.groupWithCommas ?? this.numberOptions.group_with_commas ?? false;
  }

  get_group_with_commas(): boolean {
    return this.getGroupWithCommas();
  }

  setShowEllipsis(showEllipsis = true): this {
    (this.numberOptions as DecimalNumberOptions).showEllipsis = showEllipsis;
    (this.numberOptions as DecimalNumberOptions).show_ellipsis = showEllipsis;
    return this.setValue(this.value);
  }

  set_show_ellipsis(showEllipsis = true): this {
    return this.setShowEllipsis(showEllipsis);
  }

  getShowEllipsis(): boolean {
    return this.numberOptions.showEllipsis ?? this.numberOptions.show_ellipsis ?? false;
  }

  get_show_ellipsis(): boolean {
    return this.getShowEllipsis();
  }

  setUnit(unit: string | undefined): this {
    if (unit === undefined) {
      delete (this.numberOptions as DecimalNumberOptions).unit;
    } else {
      (this.numberOptions as DecimalNumberOptions).unit = unit;
    }
    return this.setValue(this.value);
  }

  set_unit(unit: string | undefined): this {
    return this.setUnit(unit);
  }

  getUnit(): string | undefined {
    return this.numberOptions.unit;
  }

  get_unit(): string | undefined {
    return this.getUnit();
  }

  setUnitType(unitType: "prefix" | "suffix"): this {
    (this.numberOptions as DecimalNumberOptions).unitType = unitType;
    (this.numberOptions as DecimalNumberOptions).unit_type = unitType;
    return this.setValue(this.value);
  }

  set_unit_type(unitType: "prefix" | "suffix"): this {
    return this.setUnitType(unitType);
  }

  getUnitType(): "prefix" | "suffix" {
    return this.numberOptions.unitType ?? this.numberOptions.unit_type ?? "suffix";
  }

  get_unit_type(): "prefix" | "suffix" {
    return this.getUnitType();
  }

  setEdgeToFix(edge: VectorLike | undefined): this {
    if (edge === undefined) {
      delete (this.numberOptions as DecimalNumberOptions).edgeToFix;
      delete (this.numberOptions as DecimalNumberOptions).edge_to_fix;
    } else {
      (this.numberOptions as DecimalNumberOptions).edgeToFix = edge;
      (this.numberOptions as DecimalNumberOptions).edge_to_fix = edge;
    }
    return this;
  }

  set_edge_to_fix(edge: VectorLike | undefined): this {
    return this.setEdgeToFix(edge);
  }

  getEdgeToFix(): VectorLike | undefined {
    return this.numberOptions.edgeToFix ?? this.numberOptions.edge_to_fix;
  }

  get_edge_to_fix(): VectorLike | undefined {
    return this.getEdgeToFix();
  }

  setDigitGroupingSeparator(separator: string): this {
    (this.numberOptions as DecimalNumberOptions).digitGroupingSeparator = separator;
    (this.numberOptions as DecimalNumberOptions).digit_grouping_separator = separator;
    return this.setValue(this.value);
  }

  set_digit_grouping_separator(separator: string): this {
    return this.setDigitGroupingSeparator(separator);
  }

  setDecimalSeparator(separator: string): this {
    (this.numberOptions as DecimalNumberOptions).decimalSeparator = separator;
    (this.numberOptions as DecimalNumberOptions).decimal_separator = separator;
    return this.setValue(this.value);
  }

  set_decimal_separator(separator: string): this {
    return this.setDecimalSeparator(separator);
  }

  getDigitGroupingSeparator(): string {
    return this.numberOptions.digitGroupingSeparator ?? this.numberOptions.digit_grouping_separator ?? ",";
  }

  get_digit_grouping_separator(): string {
    return this.getDigitGroupingSeparator();
  }

  getDecimalSeparator(): string {
    return this.numberOptions.decimalSeparator ?? this.numberOptions.decimal_separator ?? ".";
  }

  get_decimal_separator(): string {
    return this.getDecimalSeparator();
  }

  copyWithValue(value: number): DecimalNumber {
    return new DecimalNumber(value, this.getNumberOptions()).moveTo(this.getCenter());
  }

  copy_with_value(value: number): DecimalNumber {
    return this.copyWithValue(value);
  }

  override become(other: Mobject): this {
    super.become(other);
    if (other instanceof DecimalNumber) {
      Object.assign(this.numberOptions, other.numberOptions);
      this.setValue(other.getValue());
    }
    return this;
  }

  override interpolate(start: Mobject, end: Mobject, alpha: number): this {
    super.interpolate(start, end, alpha);
    if (start instanceof DecimalNumber && end instanceof DecimalNumber) {
      this.setValue(start.getValue() + (end.getValue() - start.getValue()) * alpha);
    }
    return this;
  }
}

export class Integer extends DecimalNumber {
  constructor(value: number, options: Omit<DecimalNumberOptions, "numDecimalPlaces"> = {}) {
    super(value, { ...options, numDecimalPlaces: 0 });
  }
}

export class Variable extends Text {
  readonly label: Text;
  readonly valueDisplay: DecimalNumber;
  readonly tracker: ValueTracker;
  readonly equals: Text;

  constructor(labelOrValue: string | Text | number | ValueTracker, trackerOrLabel: { getValue(): number } | string | Text, options: DecimalNumberOptions = {}) {
    const tracker =
      typeof labelOrValue === "number"
        ? new ValueTracker(labelOrValue)
        : labelOrValue instanceof ValueTracker
          ? labelOrValue
          : trackerOrLabel instanceof ValueTracker
            ? trackerOrLabel
            : new ValueTracker((trackerOrLabel as { getValue(): number }).getValue());
    const label = typeof labelOrValue === "string" || labelOrValue instanceof Text ? labelOrValue : (trackerOrLabel as string | Text);
    const labelMobject = label instanceof Text ? label : new Text(String(label), options);
    const valueDisplay = new DecimalNumber(tracker.getValue(), options);
    const equals = new Text("=", options);
    super(`${labelMobject.text}=${valueDisplay.text}`, options);
    this.tracker = tracker;
    this.label = labelMobject;
    this.valueDisplay = valueDisplay;
    this.equals = equals;
    equals.nextTo(labelMobject, [1, 0, 0], 0.1);
    valueDisplay.nextTo(equals, [1, 0, 0], 0.1);
    valueDisplay.addUpdater((display) => {
      display.setValue(this.tracker.getValue());
      display.nextTo(this.equals, [1, 0, 0], 0.1);
      this.text = this.getDisplayText();
    });
    this.add(labelMobject, equals, valueDisplay);
  }

  setValue(value: number): this {
    this.tracker.setValue(value);
    this.valueDisplay.setValue(value);
    this.text = this.getDisplayText();
    return this;
  }

  set_value(value: number): this {
    return this.setValue(value);
  }

  getValue(): number {
    return this.tracker.getValue();
  }

  get_value(): number {
    return this.getValue();
  }

  getTracker(): ValueTracker {
    return this.tracker;
  }

  get_tracker(): ValueTracker {
    return this.getTracker();
  }

  getLabel(): Text {
    return this.label;
  }

  get_label(): Text {
    return this.getLabel();
  }

  getValueMobject(): DecimalNumber {
    return this.valueDisplay;
  }

  get_value_mobject(): DecimalNumber {
    return this.getValueMobject();
  }

  getEqualsMobject(): Text {
    return this.equals;
  }

  get_equals_mobject(): Text {
    return this.getEqualsMobject();
  }

  getLabelText(): string {
    return this.label.text;
  }

  get_label_text(): string {
    return this.getLabelText();
  }

  getValueText(): string {
    return this.valueDisplay.text;
  }

  get_value_text(): string {
    return this.getValueText();
  }

  getDisplayText(): string {
    return `${this.label.text}${this.equals.text}${this.valueDisplay.text}`;
  }

  get_display_text(): string {
    return this.getDisplayText();
  }

  getEqualsText(): string {
    return this.equals.text;
  }

  get_equals_text(): string {
    return this.getEqualsText();
  }

  setLabel(label: string | Text): this {
    const next = label instanceof Text ? label : new Text(label, this.numberOptionsLike());
    next.moveTo(this.label.getCenter());
    this.replaceSubmobject(this.label, next);
    (this as { label: Text }).label = next;
    this.equals.nextTo(this.label, [1, 0, 0], 0.1);
    this.valueDisplay.nextTo(this.equals, [1, 0, 0], 0.1);
    this.text = this.getDisplayText();
    return this;
  }

  set_label(label: string | Text): this {
    return this.setLabel(label);
  }

  setEqualsText(text: string): this {
    this.equals.setText(text);
    this.valueDisplay.nextTo(this.equals, [1, 0, 0], 0.1);
    this.text = `${this.label.text}${this.equals.text}${this.valueDisplay.text}`;
    return this;
  }

  set_equals_text(text: string): this {
    return this.setEqualsText(text);
  }

  getDisplayParts(): readonly [Text, Text, DecimalNumber] {
    return [this.label, this.equals, this.valueDisplay];
  }

  get_display_parts(): readonly [Text, Text, DecimalNumber] {
    return this.getDisplayParts();
  }

  getFormatState(): DecimalNumberFormatState & { label: string; equals: string; displayText: string } {
    return {
      ...this.valueDisplay.getFormatState(),
      label: this.label.text,
      equals: this.equals.text,
      displayText: this.getDisplayText()
    };
  }

  get_format_state(): DecimalNumberFormatState & { label: string; equals: string; displayText: string } {
    return this.getFormatState();
  }

  private numberOptionsLike(): DecimalNumberOptions {
    return this.valueDisplay.getNumberOptions();
  }
}

function formatNumber(value: number, options: DecimalNumberOptions): string {
  const places = options.numDecimalPlaces ?? options.num_decimal_places ?? 2;
  const sign = (options.includeSign ?? options.include_sign) && value >= 0 ? "+" : "";
  const decimalSeparator = options.decimalSeparator ?? options.decimal_separator ?? ".";
  const groupingSeparator = options.digitGroupingSeparator ?? options.digit_grouping_separator ?? ",";
  const raw = Math.abs(value).toFixed(places);
  const [integerRaw, decimalRaw] = raw.split(".");
  const integer = (value < 0 ? "-" : sign) + ((options.groupWithCommas ?? options.group_with_commas) ? integerRaw!.replace(/\B(?=(\d{3})+(?!\d))/g, groupingSeparator) : integerRaw!);
  const decimal = decimalRaw === undefined ? "" : `${decimalSeparator}${decimalRaw}`;
  const ellipsis = (options.showEllipsis ?? options.show_ellipsis) ? "..." : "";
  const number = `${integer}${decimal}${ellipsis}`;
  if (!options.unit) return number;
  return (options.unitType ?? options.unit_type) === "prefix" ? `${options.unit}${number}` : `${number}${options.unit}`;
}
