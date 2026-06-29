import { Rectangle } from "./shapes.js";
import { Text } from "./text.js";
import { VGroup } from "./vmobject.js";
import type { Color } from "./color.js";

export interface CodeOptions {
  language?: string;
  fontSize?: number;
  font_size?: number;
  lineSpacing?: number;
  line_spacing?: number;
  showLineNumbers?: boolean;
  show_line_numbers?: boolean;
  background?: string;
  backgroundColor?: string;
  background_color?: string;
  lineNumberColor?: Color;
  line_number_color?: Color;
  textColor?: Color;
  text_color?: Color;
  tabWidth?: number;
  tab_width?: number;
}

export interface CodeLineSpan {
  lineNumber: number;
  start: number;
  end: number;
  text: string;
  line: Text;
  number?: Text;
}

export interface CodeHighlightSpan {
  lineNumber: number;
  startColumn: number;
  endColumn: number;
  text: string;
  highlight: Rectangle;
}

export class Code extends VGroup {
  readonly lines: Text[] = [];
  readonly lineNumbers: Text[] = [];
  readonly highlights: Rectangle[] = [];
  readonly highlightedLineNumbers: number[] = [];
  readonly highlightedSpans: CodeHighlightSpan[] = [];
  readonly background: Rectangle;
  private readonly rawLines: string[];

  constructor(
    readonly code: string,
    readonly options: CodeOptions = {}
  ) {
    super();
    const tabWidth = options.tabWidth ?? options.tab_width ?? 4;
    const showLineNumbers = options.showLineNumbers ?? options.show_line_numbers ?? false;
    const fontSize = options.fontSize ?? options.font_size ?? 24;
    const lineSpacing = options.lineSpacing ?? options.line_spacing ?? 0.36;
    const background = options.background ?? options.backgroundColor ?? options.background_color ?? "#1e1e1e";
    const textColor = options.textColor ?? options.text_color ?? "#f8f8f2";
    const lineNumberColor = options.lineNumberColor ?? options.line_number_color ?? "#858585";
    const rawLines = code.replace(/\r\n/g, "\n").replace(/\t/g, " ".repeat(tabWidth)).split("\n");
    this.rawLines = rawLines;
    const maxLength = Math.max(1, ...rawLines.map((line) => line.length + (showLineNumbers ? 4 : 0)));
    this.background = new Rectangle(maxLength * 0.18, rawLines.length * lineSpacing + 0.35, { fill: background, stroke: "#444444", strokeWidth: 1, opacity: 0.95 });
    this.add(this.background);
    rawLines.forEach((line, index) => {
      const y = (rawLines.length / 2 - index - 0.5) * lineSpacing;
      const text = new Text(line, { fontSize, color: textColor }).moveTo([showLineNumbers ? 0.25 : 0, y, 0]);
      this.lines.push(text);
      if (showLineNumbers) {
        const number = new Text(String(index + 1), { fontSize, color: lineNumberColor }).moveTo([-maxLength * 0.08, y, 0]);
        this.lineNumbers.push(number);
        this.add(number);
      }
      this.add(text);
    });
  }

  getLine(index: number): Text {
    return this.lines[index - 1]!;
  }

  get_line(index: number): Text {
    return this.getLine(index);
  }

  getLineCount(): number {
    return this.lines.length;
  }

  get_line_count(): number {
    return this.getLineCount();
  }

  getNumberOfLines(): number {
    return this.getLineCount();
  }

  get_number_of_lines(): number {
    return this.getNumberOfLines();
  }

  getLineText(index: number): string | undefined {
    return this.rawLines[index - 1];
  }

  get_line_text(index: number): string | undefined {
    return this.getLineText(index);
  }

  getLineTexts(): string[] {
    return [...this.rawLines];
  }

  get_line_texts(): string[] {
    return this.getLineTexts();
  }

  getLineRange(start: number, end: number): VGroup {
    return new VGroup(...this.lines.slice(Math.max(0, start - 1), Math.max(0, end)));
  }

  get_line_range(start: number, end: number): VGroup {
    return this.getLineRange(start, end);
  }

  getLines(): Text[] {
    return [...this.lines];
  }

  get_lines(): Text[] {
    return this.getLines();
  }

  getLineIndexByText(text: string): number {
    const index = this.rawLines.findIndex((line) => line === text);
    return index >= 0 ? index + 1 : -1;
  }

  get_line_index_by_text(text: string): number {
    return this.getLineIndexByText(text);
  }

  getLineIndicesByText(text: string): number[] {
    return this.rawLines.flatMap((line, index) => (line === text ? [index + 1] : []));
  }

  get_line_indices_by_text(text: string): number[] {
    return this.getLineIndicesByText(text);
  }

  getLineIndicesContaining(text: string): number[] {
    return this.rawLines.flatMap((line, index) => (line.includes(text) ? [index + 1] : []));
  }

  get_line_indices_containing(text: string): number[] {
    return this.getLineIndicesContaining(text);
  }

  getLinesContaining(text: string): Text[] {
    return this.getLineIndicesContaining(text).map((line) => this.getLine(line));
  }

  get_lines_containing(text: string): Text[] {
    return this.getLinesContaining(text);
  }

  getLinesByText(text: string): Text[] {
    return this.getLineIndicesByText(text).map((line) => this.getLine(line));
  }

  get_lines_by_text(text: string): Text[] {
    return this.getLinesByText(text);
  }

  hasLineText(text: string): boolean {
    return this.getLineIndexByText(text) >= 1;
  }

  has_line_text(text: string): boolean {
    return this.hasLineText(text);
  }

  countLinesByText(text: string): number {
    return this.getLineIndicesByText(text).length;
  }

  count_lines_by_text(text: string): number {
    return this.countLinesByText(text);
  }

  countLinesContaining(text: string): number {
    return this.getLineIndicesContaining(text).length;
  }

  count_lines_containing(text: string): number {
    return this.countLinesContaining(text);
  }

  getLineSpan(index: number): CodeLineSpan | undefined {
    const line = this.getLine(index);
    const text = this.getLineText(index);
    if (!line || text === undefined) return undefined;
    let start = 0;
    for (let cursor = 1; cursor < index; cursor += 1) start += (this.getLineText(cursor)?.length ?? 0) + 1;
    const number = this.getLineNumber(index);
    const span: CodeLineSpan = { lineNumber: index, start, end: start + text.length, text, line };
    if (number) span.number = number;
    return span;
  }

  get_line_span(index: number): CodeLineSpan | undefined {
    return this.getLineSpan(index);
  }

  getLineSpans(): CodeLineSpan[] {
    return this.lines.map((_, index) => this.getLineSpan(index + 1)!);
  }

  get_line_spans(): CodeLineSpan[] {
    return this.getLineSpans();
  }

  getCode(): string {
    return this.code;
  }

  get_code(): string {
    return this.getCode();
  }

  getLanguage(): string | undefined {
    return this.options.language;
  }

  get_language(): string | undefined {
    return this.getLanguage();
  }

  getFontSize(): number {
    return this.options.fontSize ?? this.options.font_size ?? 24;
  }

  get_font_size(): number {
    return this.getFontSize();
  }

  getLineSpacing(): number {
    return this.options.lineSpacing ?? this.options.line_spacing ?? 0.36;
  }

  get_line_spacing(): number {
    return this.getLineSpacing();
  }

  getTabWidth(): number {
    return this.options.tabWidth ?? this.options.tab_width ?? 4;
  }

  get_tab_width(): number {
    return this.getTabWidth();
  }

  getTextColor(): Color {
    return this.options.textColor ?? this.options.text_color ?? "#f8f8f2";
  }

  get_text_color(): Color {
    return this.getTextColor();
  }

  getLineNumberColor(): Color {
    return this.options.lineNumberColor ?? this.options.line_number_color ?? "#858585";
  }

  get_line_number_color(): Color {
    return this.getLineNumberColor();
  }

  getBackgroundColor(): string {
    return this.options.background ?? this.options.backgroundColor ?? this.options.background_color ?? "#1e1e1e";
  }

  get_background_color(): string {
    return this.getBackgroundColor();
  }

  isShowingLineNumbers(): boolean {
    return this.hasLineNumbers();
  }

  is_showing_line_numbers(): boolean {
    return this.isShowingLineNumbers();
  }

  getRawLines(): string[] {
    return [...this.rawLines];
  }

  get_raw_lines(): string[] {
    return this.getRawLines();
  }

  getBackground(): Rectangle {
    return this.background;
  }

  get_background(): Rectangle {
    return this.getBackground();
  }

  getLineNumbers(): Text[] {
    return [...this.lineNumbers];
  }

  get_line_numbers(): Text[] {
    return this.getLineNumbers();
  }

  getLineNumber(index: number): Text | undefined {
    return this.lineNumbers[index - 1];
  }

  get_line_number(index: number): Text | undefined {
    return this.getLineNumber(index);
  }

  hasLineNumbers(): boolean {
    return this.lineNumbers.length > 0;
  }

  has_line_numbers(): boolean {
    return this.hasLineNumbers();
  }

  setLineColor(line: number, color: Color): this {
    this.lines[line - 1]?.setColor(color);
    return this;
  }

  set_line_color(line: number, color: Color): this {
    return this.setLineColor(line, color);
  }

  setLineColors(colors: Record<number, Color> | readonly Color[]): this {
    if (Array.isArray(colors)) {
      colors.forEach((color, index) => this.setLineColor(index + 1, color));
    } else {
      for (const [line, color] of Object.entries(colors)) this.setLineColor(Number(line), color);
    }
    return this;
  }

  set_line_colors(colors: Record<number, Color> | readonly Color[]): this {
    return this.setLineColors(colors);
  }

  setLineOpacity(line: number, opacity: number): this {
    this.lines[line - 1]?.setOpacity(opacity);
    return this;
  }

  set_line_opacity(line: number, opacity: number): this {
    return this.setLineOpacity(line, opacity);
  }

  setLineOpacities(opacities: Record<number, number> | readonly number[]): this {
    if (Array.isArray(opacities)) {
      opacities.forEach((opacity, index) => this.setLineOpacity(index + 1, opacity));
    } else {
      for (const [line, opacity] of Object.entries(opacities)) this.setLineOpacity(Number(line), opacity);
    }
    return this;
  }

  set_line_opacities(opacities: Record<number, number> | readonly number[]): this {
    return this.setLineOpacities(opacities);
  }

  setLineNumberColor(line: number, color: Color): this {
    this.lineNumbers[line - 1]?.setColor(color);
    return this;
  }

  set_line_number_color(line: number, color: Color): this {
    return this.setLineNumberColor(line, color);
  }

  setLineNumberColors(colors: Record<number, Color> | readonly Color[]): this {
    if (Array.isArray(colors)) {
      colors.forEach((color, index) => this.setLineNumberColor(index + 1, color));
    } else {
      for (const [line, color] of Object.entries(colors)) this.setLineNumberColor(Number(line), color);
    }
    return this;
  }

  set_line_number_colors(colors: Record<number, Color> | readonly Color[]): this {
    return this.setLineNumberColors(colors);
  }

  highlightLine(line: number, color: Color = "#ffff00", opacity = 0.25): this {
    return this.highlightLines([line], color, opacity);
  }

  highlight_line(line: number, color: Color = "#ffff00", opacity = 0.25): this {
    return this.highlightLine(line, color, opacity);
  }

  highlightLineRange(start: number, end: number, color: Color = "#ffff00", opacity = 0.25): this {
    const lines = Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => start + index);
    return this.highlightLines(lines, color, opacity);
  }

  highlight_line_range(start: number, end: number, color: Color = "#ffff00", opacity = 0.25): this {
    return this.highlightLineRange(start, end, color, opacity);
  }

  highlightLineText(text: string, color: Color = "#ffff00", opacity = 0.25): this {
    const line = this.getLineIndexByText(text);
    return line >= 1 ? this.highlightLine(line, color, opacity) : this;
  }

  highlight_line_text(text: string, color: Color = "#ffff00", opacity = 0.25): this {
    return this.highlightLineText(text, color, opacity);
  }

  highlightLinesContaining(text: string, color: Color = "#ffff00", opacity = 0.25): this {
    return this.highlightLines(this.getLineIndicesContaining(text), color, opacity);
  }

  highlight_lines_containing(text: string, color: Color = "#ffff00", opacity = 0.25): this {
    return this.highlightLinesContaining(text, color, opacity);
  }

  highlightLines(lines: readonly number[] | readonly [number, number], color: Color = "#ffff00", opacity = 0.25): this {
    const selected = [...new Set(expandLineSelection(lines, this.lines.length))].sort((a, b) => a - b);
    const targets = new Set(selected);
    this.highlightedLineNumbers.push(...selected);
    for (let index = this.lines.length - 1; index >= 0; index -= 1) {
      if (!targets.has(index + 1)) continue;
      const line = this.lines[index]!;
      const box = line.getBoundingBox();
      const highlight = new Rectangle(this.background.getWidth() * 0.92, box.height * 1.35, { fill: color, stroke: null, opacity }).moveTo([this.background.getCenter()[0], line.getCenter()[1], 0]);
      this.highlights.push(highlight);
      this.insert(1, highlight);
    }
    return this;
  }

  highlight_lines(lines: readonly number[] | readonly [number, number], color: Color = "#ffff00", opacity = 0.25): this {
    return this.highlightLines(lines, color, opacity);
  }

  highlightLineSpan(lineNumber: number, startColumn: number, endColumn: number, color: Color = "#ffff00", opacity = 0.25): this {
    const span = this.createSpanHighlight(lineNumber, startColumn, endColumn, color, opacity);
    if (!span) return this;
    this.highlightedSpans.push(span);
    this.highlights.push(span.highlight);
    this.insert(1, span.highlight);
    return this;
  }

  highlight_line_span(line_number: number, start_column: number, end_column: number, color: Color = "#ffff00", opacity = 0.25): this {
    return this.highlightLineSpan(line_number, start_column, end_column, color, opacity);
  }

  highlightTextSpan(text: string, occurrence = 1, color: Color = "#ffff00", opacity = 0.25): this {
    const location = this.findTextOccurrence(text, occurrence);
    return location ? this.highlightLineSpan(location.lineNumber, location.startColumn, location.endColumn, color, opacity) : this;
  }

  highlight_text_span(text: string, occurrence = 1, color: Color = "#ffff00", opacity = 0.25): this {
    return this.highlightTextSpan(text, occurrence, color, opacity);
  }

  highlightAllTextSpans(text: string, color: Color = "#ffff00", opacity = 0.25): this {
    for (const location of this.findAllTextOccurrences(text)) this.highlightLineSpan(location.lineNumber, location.startColumn, location.endColumn, color, opacity);
    return this;
  }

  highlight_all_text_spans(text: string, color: Color = "#ffff00", opacity = 0.25): this {
    return this.highlightAllTextSpans(text, color, opacity);
  }

  getHighlightedSpans(): CodeHighlightSpan[] {
    return this.highlightedSpans.map((span) => ({ ...span }));
  }

  get_highlighted_spans(): CodeHighlightSpan[] {
    return this.getHighlightedSpans();
  }

  getHighlightedLines(): Rectangle[] {
    return [...this.highlights];
  }

  get_highlighted_lines(): Rectangle[] {
    return this.getHighlightedLines();
  }

  getHighlightedLineNumbers(): number[] {
    return [...this.highlightedLineNumbers];
  }

  get_highlighted_line_numbers(): number[] {
    return this.getHighlightedLineNumbers();
  }

  getUniqueHighlightedLineNumbers(): number[] {
    return [...new Set(this.highlightedLineNumbers)].sort((a, b) => a - b);
  }

  get_unique_highlighted_line_numbers(): number[] {
    return this.getUniqueHighlightedLineNumbers();
  }

  hasHighlight(line?: number): boolean {
    return line === undefined ? this.highlights.length > 0 : this.highlightedLineNumbers.includes(line);
  }

  has_highlight(line?: number): boolean {
    return this.hasHighlight(line);
  }

  countHighlightedLines(unique = false): number {
    return unique ? this.getUniqueHighlightedLineNumbers().length : this.highlightedLineNumbers.length;
  }

  count_highlighted_lines(unique = false): number {
    return this.countHighlightedLines(unique);
  }

  removeHighlights(): this {
    this.remove(...this.highlights);
    this.highlights.length = 0;
    this.highlightedLineNumbers.length = 0;
    this.highlightedSpans.length = 0;
    return this;
  }

  remove_highlights(): this {
    return this.removeHighlights();
  }

  private createSpanHighlight(lineNumber: number, startColumn: number, endColumn: number, color: Color, opacity: number): CodeHighlightSpan | undefined {
    const text = this.getLineText(lineNumber);
    const line = this.getLine(lineNumber);
    if (!line || text === undefined) return undefined;
    const start = Math.max(0, Math.min(text.length, Math.floor(startColumn)));
    const end = Math.max(start, Math.min(text.length, Math.floor(endColumn)));
    if (end <= start) return undefined;
    const lineBox = line.getBoundingBox();
    const charWidth = text.length > 0 ? lineBox.width / text.length : this.getFontSize() / 90;
    const width = Math.max(charWidth, (end - start) * charWidth);
    const centerX = lineBox.min[0] + start * charWidth + width / 2;
    const highlight = new Rectangle(width, lineBox.height * 1.35, { fill: color, stroke: null, opacity }).moveTo([centerX, line.getCenter()[1], 0]);
    return { lineNumber, startColumn: start, endColumn: end, text: text.slice(start, end), highlight };
  }

  private findTextOccurrence(text: string, occurrence: number): { lineNumber: number; startColumn: number; endColumn: number } | undefined {
    if (text.length === 0 || occurrence < 1) return undefined;
    let seen = 0;
    for (const location of this.findAllTextOccurrences(text)) {
      seen += 1;
      if (seen === occurrence) return location;
    }
    return undefined;
  }

  private findAllTextOccurrences(text: string): Array<{ lineNumber: number; startColumn: number; endColumn: number }> {
    if (text.length === 0) return [];
    const locations: Array<{ lineNumber: number; startColumn: number; endColumn: number }> = [];
    this.rawLines.forEach((line, lineIndex) => {
      let start = line.indexOf(text);
      while (start >= 0) {
        locations.push({ lineNumber: lineIndex + 1, startColumn: start, endColumn: start + text.length });
        start = line.indexOf(text, start + Math.max(1, text.length));
      }
    });
    return locations;
  }
}

function expandLineSelection(lines: readonly number[] | readonly [number, number], maxLine: number): number[] {
  if (lines.length === 2 && lines[0] !== lines[1]) {
    const [start, end] = lines;
    if (start !== undefined && end !== undefined && start < end) {
      return Array.from({ length: Math.min(maxLine, end) - Math.max(1, start) + 1 }, (_, index) => Math.max(1, start) + index);
    }
  }
  return [...lines].filter((line) => line >= 1 && line <= maxLine);
}
