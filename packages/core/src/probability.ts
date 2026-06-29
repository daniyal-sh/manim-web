import { BLUE, WHITE } from "./color.js";
import { Rectangle } from "./shapes.js";
import { BraceLabel } from "./shape-matchers.js";
import { Text } from "./text.js";
import { VGroup, type VMobjectOptions } from "./vmobject.js";
import type { Color } from "./color.js";
import type { VectorLike } from "./vector.js";

export type SampleSpaceDivision = "horizontal" | "vertical";

export interface SampleSpaceLabelOptions {
  fontSize?: number;
  font_size?: number;
  color?: Color;
  direction?: VectorLike;
  labelDirection?: VectorLike;
  label_direction?: VectorLike;
  buff?: number;
  braceBuff?: number;
  brace_buff?: number;
}

export interface SampleSpaceDivisionOptions {
  probabilities?: readonly number[];
  pList?: readonly number[];
  p_list?: readonly number[];
  colors?: readonly string[];
  fillColors?: readonly string[];
  fill_colors?: readonly string[];
}

export class SampleSpace extends VGroup {
  readonly background: Rectangle;
  readonly parts: Rectangle[] = [];
  readonly subparts = new Map<number, Rectangle[]>();
  readonly labels: Text[] = [];
  readonly braceLabelGroups: VGroup[] = [];
  readonly partProbabilities: number[] = [];
  private division: SampleSpaceDivision | null = null;

  constructor(width = 4, height = 2, options: VMobjectOptions = {}) {
    const background = new Rectangle(width, height, { fill: options.fill ?? BLUE, stroke: options.stroke ?? WHITE, opacity: options.opacity ?? 0.35 });
    super(background);
    this.background = background;
  }

  divideHorizontally(probabilities: readonly number[] | SampleSpaceDivisionOptions, colors: readonly string[] = []): this {
    const division = sampleSpaceDivisionArgs(probabilities, colors);
    const normalized = normalizeProbabilities(division.probabilities);
    this.clearDivisions();
    this.division = "horizontal";
    this.partProbabilities.push(...normalized);
    const box = this.getBoundingBox();
    let y = box.max[1];
    normalized.forEach((probability, index) => {
      const height = box.height * probability;
      const rect = new Rectangle(box.width, height, { fill: division.colors[index] ?? BLUE, stroke: WHITE, opacity: 0.45 }).moveTo([box.center[0], y - height / 2, box.center[2]]);
      y -= height;
      this.parts.push(rect);
      this.add(rect);
    });
    return this;
  }

  divide_horizontally(probabilities: readonly number[] | SampleSpaceDivisionOptions, colors: readonly string[] = []): this {
    return this.divideHorizontally(probabilities, colors);
  }

  divideHorizontal(probabilities: readonly number[] | SampleSpaceDivisionOptions, colors: readonly string[] = []): this {
    return this.divideHorizontally(probabilities, colors);
  }

  divide_horizontal(probabilities: readonly number[] | SampleSpaceDivisionOptions, colors: readonly string[] = []): this {
    return this.divideHorizontally(probabilities, colors);
  }

  divideVertically(probabilities: readonly number[] | SampleSpaceDivisionOptions, colors: readonly string[] = []): this {
    const division = sampleSpaceDivisionArgs(probabilities, colors);
    const normalized = normalizeProbabilities(division.probabilities);
    this.clearDivisions();
    this.division = "vertical";
    this.partProbabilities.push(...normalized);
    const box = this.getBoundingBox();
    let x = box.min[0];
    normalized.forEach((probability, index) => {
      const width = box.width * probability;
      const rect = new Rectangle(width, box.height, { fill: division.colors[index] ?? BLUE, stroke: WHITE, opacity: 0.45 }).moveTo([x + width / 2, box.center[1], box.center[2]]);
      x += width;
      this.parts.push(rect);
      this.add(rect);
    });
    return this;
  }

  divide_vertically(probabilities: readonly number[] | SampleSpaceDivisionOptions, colors: readonly string[] = []): this {
    return this.divideVertically(probabilities, colors);
  }

  divideVertical(probabilities: readonly number[] | SampleSpaceDivisionOptions, colors: readonly string[] = []): this {
    return this.divideVertically(probabilities, colors);
  }

  divide_vertical(probabilities: readonly number[] | SampleSpaceDivisionOptions, colors: readonly string[] = []): this {
    return this.divideVertically(probabilities, colors);
  }

  getBackground(): Rectangle {
    return this.background;
  }

  get_background(): Rectangle {
    return this.getBackground();
  }

  getDivision(): SampleSpaceDivision | null {
    return this.division;
  }

  get_division(): SampleSpaceDivision | null {
    return this.getDivision();
  }

  getPartCount(): number {
    return this.parts.length;
  }

  get_part_count(): number {
    return this.getPartCount();
  }

  getPartProbabilities(): number[] {
    return [...this.partProbabilities];
  }

  get_part_probabilities(): number[] {
    return this.getPartProbabilities();
  }

  getPartProbability(index: number): number | undefined {
    return this.partProbabilities[index - 1];
  }

  get_part_probability(index: number): number | undefined {
    return this.getPartProbability(index);
  }

  getParts(): Rectangle[] {
    return [...this.parts];
  }

  get_parts(): Rectangle[] {
    return this.getParts();
  }

  getPart(index: number): Rectangle | undefined {
    return this.parts[index - 1];
  }

  get_part(index: number): Rectangle | undefined {
    return this.getPart(index);
  }

  getPartCenter(index: number): VectorLike | undefined {
    return this.getPart(index)?.getCenter();
  }

  get_part_center(index: number): VectorLike | undefined {
    return this.getPartCenter(index);
  }

  getPartCenters(): VectorLike[] {
    return this.parts.map((part) => part.getCenter());
  }

  get_part_centers(): VectorLike[] {
    return this.getPartCenters();
  }

  getPartWidths(): number[] {
    return this.parts.map((part) => part.getBoundingBox().width);
  }

  get_part_widths(): number[] {
    return this.getPartWidths();
  }

  getPartHeights(): number[] {
    return this.parts.map((part) => part.getBoundingBox().height);
  }

  get_part_heights(): number[] {
    return this.getPartHeights();
  }

  getHorizontalParts(): VGroup {
    return this.division === "horizontal" ? new VGroup(...this.parts) : new VGroup();
  }

  get_horizontal_parts(): VGroup {
    return this.getHorizontalParts();
  }

  getVerticalParts(): VGroup {
    return this.division === "vertical" ? new VGroup(...this.parts) : new VGroup();
  }

  get_vertical_parts(): VGroup {
    return this.getVerticalParts();
  }

  setPartColors(...colors: Color[]): this {
    this.parts.forEach((part, index) => {
      const color = colors[index];
      if (color) part.setFill(color, part.opacity).setStroke(WHITE, part.strokeWidth);
    });
    return this;
  }

  set_part_colors(...colors: Color[]): this {
    return this.setPartColors(...colors);
  }

  setPartFill(index: number, color: Color, opacity?: number): this {
    const part = this.getPart(index);
    if (part) part.setFill(color, opacity ?? part.opacity).setStroke(WHITE, part.strokeWidth);
    return this;
  }

  set_part_fill(index: number, color: Color, opacity?: number): this {
    return this.setPartFill(index, color, opacity);
  }

  setPartOpacity(index: number, opacity: number): this {
    const part = this.getPart(index);
    if (part) part.setOpacity(opacity);
    return this;
  }

  set_part_opacity(index: number, opacity: number): this {
    return this.setPartOpacity(index, opacity);
  }

  setPartOpacities(opacities: Record<number, number> | readonly number[]): this {
    if (Array.isArray(opacities)) {
      opacities.forEach((opacity, index) => this.setPartOpacity(index + 1, opacity));
    } else {
      for (const [index, opacity] of Object.entries(opacities)) this.setPartOpacity(Number(index), opacity);
    }
    return this;
  }

  set_part_opacities(opacities: Record<number, number> | readonly number[]): this {
    return this.setPartOpacities(opacities);
  }

  dividePart(index: number, probabilities: readonly number[] | SampleSpaceDivisionOptions, direction: SampleSpaceDivision = this.division ?? "vertical", colors: readonly string[] = []): Rectangle[] {
    const part = this.getPart(index);
    if (!part) return [];
    const previous = this.subparts.get(index) ?? [];
    this.remove(...previous);
    const division = sampleSpaceDivisionArgs(probabilities, colors);
    const normalized = normalizeProbabilities(division.probabilities);
    const box = part.getBoundingBox();
    const created: Rectangle[] = [];
    if (direction === "horizontal") {
      let y = box.max[1];
      normalized.forEach((probability, partIndex) => {
        const height = box.height * probability;
        const rect = new Rectangle(box.width, height, { fill: division.colors[partIndex] ?? part.fill ?? BLUE, stroke: WHITE, opacity: part.opacity }).moveTo([box.center[0], y - height / 2, box.center[2] + 1e-6]);
        y -= height;
        created.push(rect);
      });
    } else {
      let x = box.min[0];
      normalized.forEach((probability, partIndex) => {
        const width = box.width * probability;
        const rect = new Rectangle(width, box.height, { fill: division.colors[partIndex] ?? part.fill ?? BLUE, stroke: WHITE, opacity: part.opacity }).moveTo([x + width / 2, box.center[1], box.center[2] + 1e-6]);
        x += width;
        created.push(rect);
      });
    }
    this.subparts.set(index, created);
    this.add(...created);
    return [...created];
  }

  divide_part(index: number, probabilities: readonly number[] | SampleSpaceDivisionOptions, direction: SampleSpaceDivision = this.division ?? "vertical", colors: readonly string[] = []): Rectangle[] {
    return this.dividePart(index, probabilities, direction, colors);
  }

  dividePartHorizontally(index: number, probabilities: readonly number[] | SampleSpaceDivisionOptions, colors: readonly string[] = []): Rectangle[] {
    return this.dividePart(index, probabilities, "horizontal", colors);
  }

  divide_part_horizontally(index: number, probabilities: readonly number[] | SampleSpaceDivisionOptions, colors: readonly string[] = []): Rectangle[] {
    return this.dividePartHorizontally(index, probabilities, colors);
  }

  dividePartVertically(index: number, probabilities: readonly number[] | SampleSpaceDivisionOptions, colors: readonly string[] = []): Rectangle[] {
    return this.dividePart(index, probabilities, "vertical", colors);
  }

  divide_part_vertically(index: number, probabilities: readonly number[] | SampleSpaceDivisionOptions, colors: readonly string[] = []): Rectangle[] {
    return this.dividePartVertically(index, probabilities, colors);
  }

  getSubparts(index?: number): Rectangle[] {
    if (index !== undefined) return [...(this.subparts.get(index) ?? [])];
    return [...this.subparts.values()].flat();
  }

  get_subparts(index?: number): Rectangle[] {
    return this.getSubparts(index);
  }

  getSubpart(parentIndex: number, subpartIndex: number): Rectangle | undefined {
    return this.subparts.get(parentIndex)?.[subpartIndex - 1];
  }

  get_subpart(parent_index: number, subpart_index: number): Rectangle | undefined {
    return this.getSubpart(parent_index, subpart_index);
  }

  clearSubdivisions(index?: number): this {
    if (index !== undefined) {
      const subparts = this.subparts.get(index) ?? [];
      this.remove(...subparts);
      this.subparts.delete(index);
      return this;
    }
    const all = this.getSubparts();
    this.remove(...all);
    this.subparts.clear();
    return this;
  }

  clear_subdivisions(index?: number): this {
    return this.clearSubdivisions(index);
  }

  addLabels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): this {
    this.remove(...this.labels);
    this.labels.length = 0;
    this.parts.forEach((part, index) => {
      const raw = labels[index];
      if (raw === undefined) return;
      const label = raw instanceof Text ? raw : sampleLabel(raw, options);
      label.moveTo(part.getCenter());
      this.labels.push(label);
      this.add(label);
    });
    return this;
  }

  add_labels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): this {
    return this.addLabels(labels, options);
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

  getPartByLabel(labelText: string): Rectangle | undefined {
    const index = this.labels.findIndex((label) => label.text === labelText);
    return index >= 0 ? this.parts[index] : undefined;
  }

  get_part_by_label(labelText: string): Rectangle | undefined {
    return this.getPartByLabel(labelText);
  }

  clearLabels(): this {
    this.remove(...this.labels);
    this.labels.length = 0;
    return this;
  }

  clear_labels(): this {
    return this.clearLabels();
  }

  getTopBracesAndLabels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): VGroup {
    return this.getBracesAndLabels(labels, sampleSpaceLabelDirection(options) ?? [0, 1, 0], options);
  }

  get_top_braces_and_labels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): VGroup {
    return this.getTopBracesAndLabels(labels, options);
  }

  getBottomBracesAndLabels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): VGroup {
    return this.getBracesAndLabels(labels, sampleSpaceLabelDirection(options) ?? [0, -1, 0], options);
  }

  get_bottom_braces_and_labels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): VGroup {
    return this.getBottomBracesAndLabels(labels, options);
  }

  getSideBracesAndLabels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): VGroup {
    return this.getBracesAndLabels(labels, sampleSpaceLabelDirection(options) ?? [1, 0, 0], options);
  }

  get_side_braces_and_labels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): VGroup {
    return this.getSideBracesAndLabels(labels, options);
  }

  getLeftBracesAndLabels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): VGroup {
    return this.getBracesAndLabels(labels, sampleSpaceLabelDirection(options) ?? [-1, 0, 0], options);
  }

  get_left_braces_and_labels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): VGroup {
    return this.getLeftBracesAndLabels(labels, options);
  }

  getRightBracesAndLabels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): VGroup {
    return this.getBracesAndLabels(labels, sampleSpaceLabelDirection(options) ?? [1, 0, 0], options);
  }

  get_right_braces_and_labels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): VGroup {
    return this.getRightBracesAndLabels(labels, options);
  }

  addTopBracesAndLabels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): this {
    this.addBraceLabelGroup(this.getTopBracesAndLabels(labels, options));
    return this;
  }

  add_top_braces_and_labels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): this {
    return this.addTopBracesAndLabels(labels, options);
  }

  addBottomBracesAndLabels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): this {
    this.addBraceLabelGroup(this.getBottomBracesAndLabels(labels, options));
    return this;
  }

  add_bottom_braces_and_labels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): this {
    return this.addBottomBracesAndLabels(labels, options);
  }

  addSideBracesAndLabels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): this {
    this.addBraceLabelGroup(this.getSideBracesAndLabels(labels, options));
    return this;
  }

  add_side_braces_and_labels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): this {
    return this.addSideBracesAndLabels(labels, options);
  }

  addLeftBracesAndLabels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): this {
    this.addBraceLabelGroup(this.getLeftBracesAndLabels(labels, options));
    return this;
  }

  add_left_braces_and_labels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): this {
    return this.addLeftBracesAndLabels(labels, options);
  }

  addRightBracesAndLabels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): this {
    this.addBraceLabelGroup(this.getRightBracesAndLabels(labels, options));
    return this;
  }

  add_right_braces_and_labels(labels: readonly (string | Text)[], options: SampleSpaceLabelOptions = {}): this {
    return this.addRightBracesAndLabels(labels, options);
  }

  getBraceLabelGroups(): VGroup[] {
    return [...this.braceLabelGroups];
  }

  get_brace_label_groups(): VGroup[] {
    return this.getBraceLabelGroups();
  }

  clearBraceLabelGroups(): this {
    this.remove(...this.braceLabelGroups);
    this.braceLabelGroups.length = 0;
    return this;
  }

  clear_brace_label_groups(): this {
    return this.clearBraceLabelGroups();
  }

  completePList(probabilities: readonly number[]): number[] {
    return completeProbabilities(probabilities);
  }

  complete_p_list(probabilities: readonly number[]): number[] {
    return this.completePList(probabilities);
  }

  private addBraceLabelGroup(group: VGroup): void {
    this.braceLabelGroups.push(group);
    this.add(group);
  }

  private getBracesAndLabels(labels: readonly (string | Text)[], direction: VectorLike, options: SampleSpaceLabelOptions): VGroup {
    const group = new VGroup();
    this.parts.forEach((part, index) => {
      const raw = labels[index];
      if (raw === undefined) return;
      const label = raw instanceof Text ? raw : sampleLabel(raw, options);
      const braceOptions: VMobjectOptions & { buff?: number; fontSize?: number; font_size?: number } = { buff: options.buff ?? options.braceBuff ?? options.brace_buff ?? 0.08 };
      if (options.fontSize !== undefined) braceOptions.fontSize = options.fontSize;
      if (options.font_size !== undefined) braceOptions.font_size = options.font_size;
      group.add(new BraceLabel(part, label, direction, braceOptions));
    });
    return group;
  }

  clearDivisions(): this {
    this.remove(...this.parts, ...this.getSubparts(), ...this.labels, ...this.braceLabelGroups);
    this.parts.length = 0;
    this.subparts.clear();
    this.labels.length = 0;
    this.braceLabelGroups.length = 0;
    this.partProbabilities.length = 0;
    this.division = null;
    return this;
  }

  clear_divisions(): this {
    return this.clearDivisions();
  }
}

function normalizeProbabilities(probabilities: readonly number[]): number[] {
  return completeProbabilities(probabilities);
}

function completeProbabilities(probabilities: readonly number[]): number[] {
  const positive = probabilities.map((value) => Math.max(0, value));
  const total = positive.reduce((sum, value) => sum + value, 0);
  if (total <= 0) return [];
  if (total < 1) return [...positive, 1 - total];
  return positive.map((value) => value / total);
}

function sampleLabel(text: string, options: SampleSpaceLabelOptions): Text {
  const textOptions: { fontSize: number; color?: Color } = { fontSize: options.fontSize ?? options.font_size ?? 28 };
  if (options.color !== undefined) textOptions.color = options.color;
  return new Text(text, textOptions);
}

function sampleSpaceDivisionArgs(probabilities: readonly number[] | SampleSpaceDivisionOptions, colors: readonly string[]): { probabilities: readonly number[]; colors: readonly string[] } {
  if (Array.isArray(probabilities)) return { probabilities: probabilities as readonly number[], colors };
  const options = probabilities as SampleSpaceDivisionOptions;
  return {
    probabilities: options.probabilities ?? options.pList ?? options.p_list ?? [],
    colors: options.colors ?? options.fillColors ?? options.fill_colors ?? colors
  };
}

function sampleSpaceLabelDirection(options: SampleSpaceLabelOptions): VectorLike | undefined {
  return options.direction ?? options.labelDirection ?? options.label_direction;
}
