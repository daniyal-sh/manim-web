import { VGroup } from "./vmobject.js";
import { MathTex, Text } from "./text.js";
import { Line } from "./shapes.js";
import { Mobject } from "./mobject.js";
import { BackgroundRectangle } from "./shape-matchers.js";
import type { Color } from "./color.js";
import { DecimalNumber, Integer, type DecimalNumberOptions } from "./numbers.js";

export type MatrixCell = string | number | Mobject;

export interface MatrixEntryMetadata {
  row: number;
  column: number;
  index: number;
  text?: string;
  center: readonly [number, number, number];
  entry: Mobject;
}

export interface MatrixOptions {
  hBuff?: number;
  h_buff?: number;
  vBuff?: number;
  v_buff?: number;
  fontSize?: number;
  font_size?: number;
  bracketHBuff?: number;
  bracket_h_buff?: number;
  bracketVBuff?: number;
  bracket_v_buff?: number;
  leftBracket?: string;
  left_bracket?: string;
  rightBracket?: string;
  right_bracket?: string;
  elementToMobject?: (cell: MatrixCell) => Mobject;
  element_to_mobject?: (cell: MatrixCell) => Mobject;
}

export class Matrix extends VGroup {
  readonly entries: Mobject[] = [];
  readonly entryGrid: Mobject[][] = [];
  readonly brackets = new VGroup();
  readonly rows: number;
  readonly columns: number;
  readonly hBuff: number;
  readonly vBuff: number;

  constructor(
    readonly data: readonly (readonly MatrixCell[])[],
    readonly options: MatrixOptions = {}
  ) {
    super();
    const hBuff = options.hBuff ?? options.h_buff ?? 0.75;
    const vBuff = options.vBuff ?? options.v_buff ?? 0.55;
    this.hBuff = hBuff;
    this.vBuff = vBuff;
    this.rows = data.length;
    this.columns = Math.max(0, ...data.map((row) => row.length));
    for (let row = 0; row < data.length; row += 1) {
      this.entryGrid[row] = [];
      for (let col = 0; col < this.columns; col += 1) {
        const cell = toMobject(data[row]?.[col] ?? "", options).moveTo([col * hBuff, -row * vBuff, 0]);
        this.entryGrid[row]![col] = cell;
        this.entries.push(cell);
        this.add(cell);
      }
    }
    this.addBrackets();
    this.moveTo([0, 0, 0]);
  }

  override become(other: Mobject): this {
    super.become(other);
    if (other instanceof Matrix) {
      const copied = copiedSubmobjectMap(this, other);
      const entries = other.entries.map((entry, index) => copied.get(entry) ?? this.submobjects[index] ?? (entry instanceof Mobject ? entry.copy() : new Mobject()));
      (this as unknown as { data: readonly (readonly MatrixCell[])[] }).data = other.data;
      Object.assign(this.options, other.options);
      (this as unknown as { rows: number }).rows = other.rows;
      (this as unknown as { columns: number }).columns = other.columns;
      (this as unknown as { hBuff: number }).hBuff = other.hBuff;
      (this as unknown as { vBuff: number }).vBuff = other.vBuff;
      this.entries.splice(0, this.entries.length, ...entries);
      let gridIndex = 0;
      this.entryGrid.splice(0, this.entryGrid.length, ...other.entryGrid.map((row) => row.map((entry) => copied.get(entry) ?? entries[gridIndex++] ?? (entry instanceof Mobject ? entry.copy() : new Mobject()))));
      const brackets = copied.get(other.brackets) ?? (other.brackets instanceof Mobject ? other.brackets.copy() : new VGroup());
      (this as unknown as { brackets: VGroup }).brackets = brackets as VGroup;
    }
    return this;
  }

  getEntries(): Mobject[] {
    return [...this.entries];
  }

  get_entries(): Mobject[] {
    return this.getEntries();
  }

  getMobMatrix(): Mobject[][] {
    return this.entryGrid.map((row) => [...row]);
  }

  get_mob_matrix(): Mobject[][] {
    return this.getMobMatrix();
  }

  getTextEntries(): Text[] {
    return this.entries.filter((entry): entry is Text => entry instanceof Text);
  }

  get_text_entries(): Text[] {
    return this.getTextEntries();
  }

  getRowCount(): number {
    return this.rows;
  }

  get_row_count(): number {
    return this.getRowCount();
  }

  getColumnCount(): number {
    return this.columns;
  }

  get_column_count(): number {
    return this.getColumnCount();
  }

  getEntryText(row: number | readonly [number, number], col?: number): string | undefined {
    const entry = this.getEntry(row, col);
    return entry instanceof Text ? entry.text : undefined;
  }

  get_entry_text(row: number | readonly [number, number], col?: number): string | undefined {
    return this.getEntryText(row, col);
  }

  getEntryTexts(): (string | undefined)[] {
    return this.entries.map((entry) => entry instanceof Text ? entry.text : undefined);
  }

  get_entry_texts(): (string | undefined)[] {
    return this.getEntryTexts();
  }

  getRowTexts(row: number): (string | undefined)[] {
    return (this.entryGrid[row - 1] ?? []).map((entry) => entry instanceof Text ? entry.text : undefined);
  }

  get_row_texts(row: number): (string | undefined)[] {
    return this.getRowTexts(row);
  }

  getColumnTexts(col: number): (string | undefined)[] {
    return this.entryGrid.map((row) => {
      const entry = row[col - 1];
      return entry instanceof Text ? entry.text : undefined;
    });
  }

  get_column_texts(col: number): (string | undefined)[] {
    return this.getColumnTexts(col);
  }

  getTextGrid(): (string | undefined)[][] {
    return this.entryGrid.map((_, row) => this.getRowTexts(row + 1));
  }

  get_text_grid(): (string | undefined)[][] {
    return this.getTextGrid();
  }

  getEntryCoordinates(index: number): readonly [number, number] | undefined {
    if (index < 0 || index >= this.entries.length || this.columns === 0) return undefined;
    return [Math.floor(index / this.columns) + 1, index % this.columns + 1];
  }

  get_entry_coordinates(index: number): readonly [number, number] | undefined {
    return this.getEntryCoordinates(index);
  }

  getEntryIndex(row: number | readonly [number, number], col?: number): number {
    const [r, c] = entryCoordinates(row, col);
    if (r < 1 || c < 1 || r > this.rows || c > this.columns) return -1;
    return (r - 1) * this.columns + (c - 1);
  }

  get_entry_index(row: number | readonly [number, number], col?: number): number {
    return this.getEntryIndex(row, col);
  }

  getEntryMetadata(row: number | readonly [number, number], col?: number): MatrixEntryMetadata | undefined {
    const [r, c] = entryCoordinates(row, col);
    const entry = this.entryGrid[r - 1]?.[c - 1];
    if (!entry) return undefined;
    const metadata: MatrixEntryMetadata = {
      row: r,
      column: c,
      index: this.getEntryIndex(r, c),
      center: entry.getCenter(),
      entry
    };
    if (entry instanceof Text) metadata.text = entry.text;
    return metadata;
  }

  get_entry_metadata(row: number | readonly [number, number], col?: number): MatrixEntryMetadata | undefined {
    return this.getEntryMetadata(row, col);
  }

  getEntryMetadataGrid(): MatrixEntryMetadata[][] {
    return this.entryGrid.map((row, rowIndex) => row.map((_, colIndex) => this.getEntryMetadata(rowIndex + 1, colIndex + 1)!));
  }

  get_entry_metadata_grid(): MatrixEntryMetadata[][] {
    return this.getEntryMetadataGrid();
  }

  getEntriesByText(text: string): Mobject[] {
    return this.entries.filter((entry) => entry instanceof Text && entry.text === text);
  }

  get_entries_by_text(text: string): Mobject[] {
    return this.getEntriesByText(text);
  }

  getEntryCoordinatesByText(text: string): Array<readonly [number, number]> {
    return this.entries.flatMap((entry, index) => (entry instanceof Text && entry.text === text ? [this.getEntryCoordinates(index)!] : []));
  }

  get_entry_coordinates_by_text(text: string): Array<readonly [number, number]> {
    return this.getEntryCoordinatesByText(text);
  }

  hasEntryText(text: string): boolean {
    return this.getEntriesByText(text).length > 0;
  }

  has_entry_text(text: string): boolean {
    return this.hasEntryText(text);
  }

  countEntriesByText(text: string): number {
    return this.getEntriesByText(text).length;
  }

  count_entries_by_text(text: string): number {
    return this.countEntriesByText(text);
  }

  getHorizontalBuffer(): number {
    return this.hBuff;
  }

  get_horizontal_buffer(): number {
    return this.getHorizontalBuffer();
  }

  getVerticalBuffer(): number {
    return this.vBuff;
  }

  get_vertical_buffer(): number {
    return this.getVerticalBuffer();
  }

  getMatrixWidth(): number {
    return this.columns > 0 ? (this.columns - 1) * this.hBuff : 0;
  }

  get_matrix_width(): number {
    return this.getMatrixWidth();
  }

  getMatrixHeight(): number {
    return this.rows > 0 ? (this.rows - 1) * this.vBuff : 0;
  }

  get_matrix_height(): number {
    return this.getMatrixHeight();
  }

  getEntryCenter(row: number | readonly [number, number], col?: number): readonly [number, number, number] {
    return this.getEntry(row, col).getCenter();
  }

  get_entry_center(row: number | readonly [number, number], col?: number): readonly [number, number, number] {
    return this.getEntryCenter(row, col);
  }

  getEntry(row: number | readonly [number, number], col?: number): Mobject {
    const [r, c] = entryCoordinates(row, col);
    return this.entryGrid[r - 1]?.[c - 1] ?? new VGroup();
  }

  get_entry(row: number | readonly [number, number], col?: number): Mobject {
    return this.getEntry(row, col);
  }

  setEntry(row: number | readonly [number, number], colOrValue: number | MatrixCell, value?: MatrixCell): this {
    const [r, c] = Array.isArray(row) ? row : [row, colOrValue as number];
    const nextValue = Array.isArray(row) ? (colOrValue as MatrixCell) : (value as MatrixCell);
    const oldEntry = this.entryGrid[r - 1]?.[c - 1];
    if (!oldEntry) return this;
    const next = toMobject(nextValue, this.options).moveTo(oldEntry.getCenter());
    const index = this.entries.indexOf(oldEntry);
    if (index >= 0) this.entries[index] = next;
    this.entryGrid[r - 1]![c - 1] = next;
    this.replaceSubmobject(oldEntry, next);
    return this;
  }

  set_entry(row: number | readonly [number, number], colOrValue: number | MatrixCell, value?: MatrixCell): this {
    return this.setEntry(row, colOrValue, value);
  }

  getRow(row: number): VGroup {
    return this.getRows()[row - 1] ?? new VGroup();
  }

  get_row(row: number): VGroup {
    return this.getRow(row);
  }

  getColumn(col: number): VGroup {
    return this.getColumns()[col - 1] ?? new VGroup();
  }

  get_column(col: number): VGroup {
    return this.getColumn(col);
  }

  getRows(): VGroup[] {
    return this.entryGrid.map((row) => new VGroup(...row));
  }

  get_rows(): VGroup[] {
    return this.getRows();
  }

  getColumns(): VGroup[] {
    return Array.from({ length: this.columns }, (_, col) => new VGroup(...this.entryGrid.map((row) => row[col]).filter((entry): entry is Mobject => Boolean(entry))));
  }

  get_columns(): VGroup[] {
    return this.getColumns();
  }

  getBrackets(): VGroup {
    return this.brackets;
  }

  get_brackets(): VGroup {
    return this.getBrackets();
  }

  setColumnColors(...colors: Color[]): this {
    this.getColumns().forEach((column, index) => {
      const color = colors[index];
      if (color) column.setColor(color);
    });
    return this;
  }

  set_column_colors(...colors: Color[]): this {
    return this.setColumnColors(...colors);
  }

  setRowColors(...colors: Color[]): this {
    this.getRows().forEach((row, index) => {
      const color = colors[index];
      if (color) row.setColor(color);
    });
    return this;
  }

  set_row_colors(...colors: Color[]): this {
    return this.setRowColors(...colors);
  }

  setEntryColor(row: number | readonly [number, number], colOrColor: number | Color, color?: Color): this {
    const [r, c] = Array.isArray(row) ? row : [row, colOrColor as number];
    const fill = Array.isArray(row) ? colOrColor as Color : color;
    if (fill !== undefined) this.getEntry(r, c).setColor(fill);
    return this;
  }

  set_entry_color(row: number | readonly [number, number], colOrColor: number | Color, color?: Color): this {
    return this.setEntryColor(row, colOrColor, color);
  }

  setEntryOpacity(row: number | readonly [number, number], colOrOpacity: number, opacity?: number): this {
    const [r, c] = Array.isArray(row) ? row : [row, colOrOpacity];
    const value = Array.isArray(row) ? colOrOpacity : opacity;
    if (value !== undefined) this.getEntry(r, c).setOpacity(value);
    return this;
  }

  set_entry_opacity(row: number | readonly [number, number], colOrOpacity: number, opacity?: number): this {
    return this.setEntryOpacity(row, colOrOpacity, opacity);
  }

  setRowOpacity(row: number, opacity: number): this {
    this.getRow(row).setOpacity(opacity);
    return this;
  }

  set_row_opacity(row: number, opacity: number): this {
    return this.setRowOpacity(row, opacity);
  }

  setColumnOpacity(col: number, opacity: number): this {
    this.getColumn(col).setOpacity(opacity);
    return this;
  }

  set_column_opacity(col: number, opacity: number): this {
    return this.setColumnOpacity(col, opacity);
  }

  addBackgroundToEntries(color: Color = "#000000", opacity = 0.75, buff = 0.08): this {
    this.addToBack(...this.entries.map((entry) => new BackgroundRectangle(entry, color, opacity, buff)));
    return this;
  }

  add_background_to_entries(color: Color = "#000000", opacity = 0.75, buff = 0.08): this {
    return this.addBackgroundToEntries(color, opacity, buff);
  }

  addBackgroundToEntry(row: number | readonly [number, number], colOrColor?: number | Color, color: Color = "#000000", opacity = 0.75, buff = 0.08): this {
    const [r, c] = Array.isArray(row) ? row : [row, typeof colOrColor === "number" ? colOrColor : 1];
    const fill = typeof colOrColor === "string" ? colOrColor : color;
    this.addToBack(new BackgroundRectangle(this.getEntry(r, c), fill, opacity, buff));
    return this;
  }

  add_background_to_entry(row: number | readonly [number, number], colOrColor?: number | Color, color: Color = "#000000", opacity = 0.75, buff = 0.08): this {
    return this.addBackgroundToEntry(row, colOrColor, color, opacity, buff);
  }

  addBackgroundToRow(row: number, color: Color = "#000000", opacity = 0.75, buff = 0.08): this {
    this.addToBack(new BackgroundRectangle(this.getRow(row), color, opacity, buff));
    return this;
  }

  add_background_to_row(row: number, color: Color = "#000000", opacity = 0.75, buff = 0.08): this {
    return this.addBackgroundToRow(row, color, opacity, buff);
  }

  addBackgroundToColumn(col: number, color: Color = "#000000", opacity = 0.75, buff = 0.08): this {
    this.addToBack(new BackgroundRectangle(this.getColumn(col), color, opacity, buff));
    return this;
  }

  add_background_to_column(col: number, color: Color = "#000000", opacity = 0.75, buff = 0.08): this {
    return this.addBackgroundToColumn(col, color, opacity, buff);
  }

  protected addBrackets(): void {
    const box = this.getBoundingBox();
    const leftX = box.min[0] - (this.options.bracketHBuff ?? this.options.bracket_h_buff ?? 0.25);
    const rightX = box.max[0] + (this.options.bracketHBuff ?? this.options.bracket_h_buff ?? 0.25);
    const top = box.max[1] + (this.options.bracketVBuff ?? this.options.bracket_v_buff ?? 0.15);
    const bottom = box.min[1] - (this.options.bracketVBuff ?? this.options.bracket_v_buff ?? 0.15);
    const leftBracket = this.options.leftBracket ?? this.options.left_bracket;
    const rightBracket = this.options.rightBracket ?? this.options.right_bracket;
    if (leftBracket !== undefined || rightBracket !== undefined) {
      this.brackets.add(
        matrixBracketText(leftBracket ?? "[", top - bottom).moveTo([leftX, (top + bottom) / 2, 0]),
        matrixBracketText(rightBracket ?? "]", top - bottom).moveTo([rightX, (top + bottom) / 2, 0])
      );
    } else {
      this.brackets.add(new Line([leftX, bottom, 0], [leftX, top, 0]), new Line([rightX, bottom, 0], [rightX, top, 0]));
    }
    this.add(this.brackets);
  }
}

export interface DecimalMatrixOptions extends MatrixOptions, DecimalNumberOptions {}

export class DecimalMatrix extends Matrix {
  constructor(data: readonly (readonly (number | string | Mobject)[])[], options: DecimalMatrixOptions = {}) {
    super(data, { ...options, elementToMobject: (cell) => cell instanceof Mobject ? cell : new DecimalNumber(Number(cell), options) });
  }
}

export class IntegerMatrix extends Matrix {
  constructor(data: readonly (readonly (number | string | Mobject)[])[], options: Omit<DecimalMatrixOptions, "numDecimalPlaces"> = {}) {
    super(data, { ...options, elementToMobject: (cell) => cell instanceof Mobject ? cell : new Integer(Number(cell), options) });
  }
}

export class MobjectMatrix extends Matrix {}

function toMobject(cell: MatrixCell, options: MatrixOptions): Mobject {
  const factory = options.elementToMobject ?? options.element_to_mobject;
  if (factory) return factory(cell);
  return toMathTex(cell, options.fontSize ?? options.font_size ?? 36);
}

function toMathTex(cell: MatrixCell, fontSize: number): Mobject {
  if (cell instanceof Mobject) return cell;
  return new MathTex(String(cell), { fontSize });
}

function copiedSubmobjectMap(current: Mobject, other: Mobject): Map<Mobject, Mobject> {
  const map = new Map<Mobject, Mobject>();
  other.submobjects.forEach((submobject, index) => {
    const copy = current.submobjects[index];
    if (copy) map.set(submobject, copy);
  });
  return map;
}

function matrixBracketText(bracket: string, targetHeight: number): Text {
  return new Text(bracket, { fontSize: Math.max(24, targetHeight * 90) });
}

function entryCoordinates(row: number | readonly [number, number], col = 1): readonly [number, number] {
  return typeof row === "number" ? [row, col] : row;
}
