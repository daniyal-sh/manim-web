import { VGroup } from "./vmobject.js";
import { MathTex, Text, type TextOptions } from "./text.js";
import { Line, Rectangle } from "./shapes.js";
import { Mobject } from "./mobject.js";
import { BackgroundRectangle } from "./shape-matchers.js";
import type { Color } from "./color.js";
import { DecimalNumber, Integer, type DecimalNumberOptions } from "./numbers.js";

export type TableCell = string | number | Mobject;

export interface TableCellMetadata {
  row: number;
  column: number;
  index: number;
  text?: string;
  center: readonly [number, number, number];
  cell: Mobject;
}

export interface TableOptions {
  rowHeight?: number;
  row_height?: number;
  colWidth?: number;
  col_width?: number;
  rowLabels?: readonly TableCell[];
  row_labels?: readonly TableCell[];
  colLabels?: readonly TableCell[];
  col_labels?: readonly TableCell[];
  topLeftEntry?: TableCell;
  top_left_entry?: TableCell;
  includeOuterLines?: boolean;
  include_outer_lines?: boolean;
  fontSize?: number;
  font_size?: number;
  lineColor?: Color;
  line_color?: Color;
  lineStrokeWidth?: number;
  line_stroke_width?: number;
  elementToMobject?: (cell: TableCell) => Mobject;
  element_to_mobject?: (cell: TableCell) => Mobject;
}

export class Table extends VGroup {
  readonly cells: Mobject[] = [];
  readonly cellGrid: Mobject[][] = [];
  readonly horizontalLines = new VGroup();
  readonly verticalLines = new VGroup();
  readonly outerLines = new VGroup();
  readonly rows: number;
  readonly columns: number;
  readonly rowHeight: number;
  readonly colWidth: number;

  constructor(
    readonly data: readonly (readonly TableCell[])[],
    readonly options: TableOptions = {}
  ) {
    super();
    const tableData = tableDataWithLabels(data, options);
    this.rowHeight = options.rowHeight ?? options.row_height ?? 0.7;
    this.colWidth = options.colWidth ?? options.col_width ?? 1.2;
    this.rows = tableData.length;
    this.columns = Math.max(0, ...tableData.map((row) => row.length));
    for (let row = 0; row < this.rows; row += 1) {
      this.cellGrid[row] = [];
      for (let col = 0; col < this.columns; col += 1) {
        const raw = tableData[row]?.[col] ?? "";
        const cell = cellToMobject(raw, options);
        cell.moveTo([(col - (this.columns - 1) / 2) * this.colWidth, ((this.rows - 1) / 2 - row) * this.rowHeight, 0]);
        this.cellGrid[row]![col] = cell;
        this.cells.push(cell);
        this.add(cell);
      }
    }
    this.addGrid();
  }

  override become(other: Mobject): this {
    super.become(other);
    if (other instanceof Table) {
      const copied = copiedSubmobjectMap(this, other);
      const cells = other.cells.map((cell, index) => copied.get(cell) ?? this.submobjects[index] ?? (cell instanceof Mobject ? cell.copy() : new Mobject()));
      (this as unknown as { data: readonly (readonly TableCell[])[] }).data = other.data;
      Object.assign(this.options, other.options);
      (this as unknown as { rows: number }).rows = other.rows;
      (this as unknown as { columns: number }).columns = other.columns;
      (this as unknown as { rowHeight: number }).rowHeight = other.rowHeight;
      (this as unknown as { colWidth: number }).colWidth = other.colWidth;
      this.cells.splice(0, this.cells.length, ...cells);
      let gridIndex = 0;
      this.cellGrid.splice(0, this.cellGrid.length, ...other.cellGrid.map((row) => row.map((cell) => copied.get(cell) ?? cells[gridIndex++] ?? (cell instanceof Mobject ? cell.copy() : new Mobject()))));
      (this as unknown as { horizontalLines: VGroup }).horizontalLines = (copied.get(other.horizontalLines) ?? (other.horizontalLines instanceof Mobject ? other.horizontalLines.copy() : new VGroup())) as VGroup;
      (this as unknown as { verticalLines: VGroup }).verticalLines = (copied.get(other.verticalLines) ?? (other.verticalLines instanceof Mobject ? other.verticalLines.copy() : new VGroup())) as VGroup;
      (this as unknown as { outerLines: VGroup }).outerLines = (copied.get(other.outerLines) ?? (other.outerLines instanceof Mobject ? other.outerLines.copy() : new VGroup())) as VGroup;
    }
    return this;
  }

  getEntries(): Mobject[] {
    return [...this.cells];
  }

  get_entries(): Mobject[] {
    return this.getEntries();
  }

  getTextEntries(): Text[] {
    return this.cells.filter((entry): entry is Text => entry instanceof Text);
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

  getRowHeight(): number {
    return this.rowHeight;
  }

  get_row_height(): number {
    return this.getRowHeight();
  }

  getColumnWidth(): number {
    return this.colWidth;
  }

  get_column_width(): number {
    return this.getColumnWidth();
  }

  getCellText(row: number | readonly [number, number], col?: number): string | undefined {
    const cell = this.getCell(row, col);
    return cell instanceof Text ? cell.text : undefined;
  }

  get_cell_text(row: number | readonly [number, number], col?: number): string | undefined {
    return this.getCellText(row, col);
  }

  getCellTexts(): (string | undefined)[] {
    return this.cells.map((cell) => cell instanceof Text ? cell.text : undefined);
  }

  get_cell_texts(): (string | undefined)[] {
    return this.getCellTexts();
  }

  getRowTexts(row: number): (string | undefined)[] {
    return (this.cellGrid[row - 1] ?? []).map((cell) => cell instanceof Text ? cell.text : undefined);
  }

  get_row_texts(row: number): (string | undefined)[] {
    return this.getRowTexts(row);
  }

  getColumnTexts(col: number): (string | undefined)[] {
    return this.cellGrid.map((row) => {
      const cell = row[col - 1];
      return cell instanceof Text ? cell.text : undefined;
    });
  }

  get_column_texts(col: number): (string | undefined)[] {
    return this.getColumnTexts(col);
  }

  getTextGrid(): (string | undefined)[][] {
    return this.cellGrid.map((_, row) => this.getRowTexts(row + 1));
  }

  get_text_grid(): (string | undefined)[][] {
    return this.getTextGrid();
  }

  getCellCoordinates(index: number): readonly [number, number] | undefined {
    if (index < 0 || index >= this.cells.length || this.columns === 0) return undefined;
    return [Math.floor(index / this.columns) + 1, index % this.columns + 1];
  }

  get_cell_coordinates(index: number): readonly [number, number] | undefined {
    return this.getCellCoordinates(index);
  }

  getCellIndex(row: number | readonly [number, number], col?: number): number {
    const [r, c] = cellCoordinates(row, col);
    if (r < 1 || c < 1 || r > this.rows || c > this.columns) return -1;
    return (r - 1) * this.columns + (c - 1);
  }

  get_cell_index(row: number | readonly [number, number], col?: number): number {
    return this.getCellIndex(row, col);
  }

  getCellMetadata(row: number | readonly [number, number], col?: number): TableCellMetadata | undefined {
    const [r, c] = cellCoordinates(row, col);
    const cell = this.cellGrid[r - 1]?.[c - 1];
    if (!cell) return undefined;
    const metadata: TableCellMetadata = {
      row: r,
      column: c,
      index: this.getCellIndex(r, c),
      center: this.cellCenter(r, c),
      cell
    };
    if (cell instanceof Text) metadata.text = cell.text;
    return metadata;
  }

  get_cell_metadata(row: number | readonly [number, number], col?: number): TableCellMetadata | undefined {
    return this.getCellMetadata(row, col);
  }

  getCellMetadataGrid(): TableCellMetadata[][] {
    return this.cellGrid.map((row, rowIndex) => row.map((_, colIndex) => this.getCellMetadata(rowIndex + 1, colIndex + 1)!));
  }

  get_cell_metadata_grid(): TableCellMetadata[][] {
    return this.getCellMetadataGrid();
  }

  getCellsByText(text: string): Mobject[] {
    return this.cells.filter((cell) => cell instanceof Text && cell.text === text);
  }

  get_cells_by_text(text: string): Mobject[] {
    return this.getCellsByText(text);
  }

  getCellCoordinatesByText(text: string): Array<readonly [number, number]> {
    return this.cells.flatMap((cell, index) => (cell instanceof Text && cell.text === text ? [this.getCellCoordinates(index)!] : []));
  }

  get_cell_coordinates_by_text(text: string): Array<readonly [number, number]> {
    return this.getCellCoordinatesByText(text);
  }

  hasCellText(text: string): boolean {
    return this.getCellsByText(text).length > 0;
  }

  has_cell_text(text: string): boolean {
    return this.hasCellText(text);
  }

  countCellsByText(text: string): number {
    return this.getCellsByText(text).length;
  }

  count_cells_by_text(text: string): number {
    return this.countCellsByText(text);
  }

  getTableWidth(): number {
    return this.columns * this.colWidth;
  }

  get_table_width(): number {
    return this.getTableWidth();
  }

  getTableHeight(): number {
    return this.rows * this.rowHeight;
  }

  get_table_height(): number {
    return this.getTableHeight();
  }

  getCellCenter(row: number | readonly [number, number], col?: number): readonly [number, number, number] {
    const [r, c] = cellCoordinates(row, col);
    return this.cellCenter(r, c);
  }

  get_cell_center(row: number | readonly [number, number], col?: number): readonly [number, number, number] {
    return this.getCellCenter(row, col);
  }

  getCell(row: number | readonly [number, number], col?: number): Mobject {
    const [r, c] = cellCoordinates(row, col);
    return this.cellGrid[r - 1]?.[c - 1] ?? new VGroup();
  }

  get_cell(row: number | readonly [number, number], col?: number): Mobject {
    return this.getCell(row, col);
  }

  getEntry(row: number | readonly [number, number], col?: number): Mobject {
    return this.getCell(row, col);
  }

  get_entry(row: number | readonly [number, number], col?: number): Mobject {
    return this.getEntry(row, col);
  }

  getMobTable(): Mobject[][] {
    return this.cellGrid.map((row) => [...row]);
  }

  get_mob_table(): Mobject[][] {
    return this.getMobTable();
  }

  getRows(): VGroup[] {
    return this.cellGrid.map((row) => new VGroup(...row));
  }

  get_rows(): VGroup[] {
    return this.getRows();
  }

  getRow(row: number): VGroup {
    return new VGroup(...(this.cellGrid[row - 1] ?? []));
  }

  get_row(row: number): VGroup {
    return this.getRow(row);
  }

  getColumns(): VGroup[] {
    return Array.from({ length: this.columns }, (_, col) => new VGroup(...this.cellGrid.map((row) => row[col]).filter((entry): entry is Mobject => Boolean(entry))));
  }

  get_columns(): VGroup[] {
    return this.getColumns();
  }

  getColumn(col: number): VGroup {
    return new VGroup(...this.cellGrid.map((row) => row[col - 1]).filter((entry): entry is Mobject => Boolean(entry)));
  }

  get_column(col: number): VGroup {
    return this.getColumn(col);
  }

  setCell(row: number | readonly [number, number], colOrValue: number | TableCell, value?: TableCell): this {
    const [r, c] = Array.isArray(row) ? row : [row, colOrValue as number];
    const nextValue = Array.isArray(row) ? (colOrValue as TableCell) : (value as TableCell);
    const rowIndex = r - 1;
    const colIndex = c - 1;
    const oldCell = this.cellGrid[rowIndex]?.[colIndex];
    if (!oldCell) return this;
    const cell = cellToMobject(nextValue, this.options).moveTo(oldCell.getCenter());
    this.cellGrid[rowIndex]![colIndex] = cell;
    const cellIndex = this.cells.indexOf(oldCell);
    if (cellIndex >= 0) this.cells[cellIndex] = cell;
    this.replaceSubmobject(oldCell, cell);
    return this;
  }

  set_cell(row: number | readonly [number, number], colOrValue: number | TableCell, value?: TableCell): this {
    return this.setCell(row, colOrValue, value);
  }

  setEntry(row: number | readonly [number, number], colOrValue: number | TableCell, value?: TableCell): this {
    return this.setCell(row, colOrValue, value);
  }

  set_entry(row: number | readonly [number, number], colOrValue: number | TableCell, value?: TableCell): this {
    return this.setEntry(row, colOrValue, value);
  }

  getHorizontalLines(): VGroup {
    return this.horizontalLines;
  }

  get_horizontal_lines(): VGroup {
    return this.getHorizontalLines();
  }

  getVerticalLines(): VGroup {
    return this.verticalLines;
  }

  get_vertical_lines(): VGroup {
    return this.getVerticalLines();
  }

  getOuterLines(): VGroup {
    return this.outerLines;
  }

  get_outer_lines(): VGroup {
    return this.getOuterLines();
  }

  getCellRectangle(row: number, col: number): Rectangle {
    return new Rectangle(this.colWidth, this.rowHeight, { fill: null, stroke: this.options.lineColor ?? this.options.line_color, strokeWidth: this.options.lineStrokeWidth ?? this.options.line_stroke_width ?? 2 }).moveTo(
      this.cellCenter(row, col)
    );
  }

  get_cell_rectangle(row: number, col: number): Rectangle {
    return this.getCellRectangle(row, col);
  }

  getHighlightedCell(row: number | readonly [number, number], colOrColor?: number | Color, color: Color = "#ffff00", opacity = 0.35): BackgroundRectangle {
    const [r, c] = Array.isArray(row) ? row : [row, typeof colOrColor === "number" ? colOrColor : 1];
    const fill = typeof colOrColor === "string" ? colOrColor : color;
    return new BackgroundRectangle(this.getCellRectangle(r, c), fill, opacity, 0);
  }

  get_highlighted_cell(row: number | readonly [number, number], colOrColor?: number | Color, color: Color = "#ffff00", opacity = 0.35): BackgroundRectangle {
    return this.getHighlightedCell(row, colOrColor, color, opacity);
  }

  addHighlightedCell(row: number | readonly [number, number], colOrColor?: number | Color, color: Color = "#ffff00", opacity = 0.35): this {
    this.addToBack(this.getHighlightedCell(row, colOrColor, color, opacity));
    return this;
  }

  add_highlighted_cell(row: number | readonly [number, number], colOrColor?: number | Color, color: Color = "#ffff00", opacity = 0.35): this {
    return this.addHighlightedCell(row, colOrColor, color, opacity);
  }

  addBackgroundToCell(row: number | readonly [number, number], colOrColor?: number | Color, color: Color = "#000000", opacity = 0.75, buff = 0.08): this {
    const [r, c] = Array.isArray(row) ? row : [row, typeof colOrColor === "number" ? colOrColor : 1];
    const fill = typeof colOrColor === "string" ? colOrColor : color;
    this.addToBack(new BackgroundRectangle(this.getCell(r, c), fill, opacity, buff));
    return this;
  }

  add_background_to_cell(row: number | readonly [number, number], colOrColor?: number | Color, color: Color = "#000000", opacity = 0.75, buff = 0.08): this {
    return this.addBackgroundToCell(row, colOrColor, color, opacity, buff);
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

  addBackgroundToEntries(color: Color = "#000000", opacity = 0.75, buff = 0.08): this {
    this.addToBack(...this.cells.map((cell) => new BackgroundRectangle(cell, color, opacity, buff)));
    return this;
  }

  add_background_to_entries(color: Color = "#000000", opacity = 0.75, buff = 0.08): this {
    return this.addBackgroundToEntries(color, opacity, buff);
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

  setCellColor(row: number | readonly [number, number], colOrColor: number | Color, color?: Color): this {
    const [r, c] = Array.isArray(row) ? row : [row, colOrColor as number];
    const fill = Array.isArray(row) ? colOrColor as Color : color;
    if (fill !== undefined) this.getCell(r, c).setColor(fill);
    return this;
  }

  set_cell_color(row: number | readonly [number, number], colOrColor: number | Color, color?: Color): this {
    return this.setCellColor(row, colOrColor, color);
  }

  setCellOpacity(row: number | readonly [number, number], colOrOpacity: number, opacity?: number): this {
    const [r, c] = Array.isArray(row) ? row : [row, colOrOpacity];
    const value = Array.isArray(row) ? colOrOpacity : opacity;
    if (value !== undefined) this.getCell(r, c).setOpacity(value);
    return this;
  }

  set_cell_opacity(row: number | readonly [number, number], colOrOpacity: number, opacity?: number): this {
    return this.setCellOpacity(row, colOrOpacity, opacity);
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

  private addGrid(): void {
    if (this.rows === 0 || this.columns === 0) return;
    const width = this.columns * this.colWidth;
    const height = this.rows * this.rowHeight;
    const stroke = this.options.lineColor ?? this.options.line_color;
    const strokeWidth = this.options.lineStrokeWidth ?? this.options.line_stroke_width ?? 2;
    if (this.options.includeOuterLines ?? this.options.include_outer_lines ?? true) {
      this.outerLines.add(new Rectangle(width, height, { fill: null, stroke, strokeWidth }));
      this.add(this.outerLines);
    }
    for (let row = 1; row < this.rows; row += 1) {
      const y = height / 2 - row * this.rowHeight;
      this.horizontalLines.add(new Line([-width / 2, y, 0], [width / 2, y, 0], { stroke, strokeWidth }));
    }
    for (let col = 1; col < this.columns; col += 1) {
      const x = -width / 2 + col * this.colWidth;
      this.verticalLines.add(new Line([x, -height / 2, 0], [x, height / 2, 0], { stroke, strokeWidth }));
    }
    this.add(this.horizontalLines, this.verticalLines);
  }

  private cellCenter(row: number, col: number): readonly [number, number, number] {
    return [(col - 1 - (this.columns - 1) / 2) * this.colWidth, ((this.rows - 1) / 2 - (row - 1)) * this.rowHeight, 0];
  }
}

export interface MathTableOptions extends TableOptions, TextOptions {}

export class MathTable extends Table {
  constructor(data: readonly (readonly (string | number | Mobject)[])[], options: MathTableOptions = {}) {
    super(data, { ...options, elementToMobject: (cell) => cell instanceof Mobject ? cell : new MathTex(String(cell), options) });
  }
}

export interface DecimalTableOptions extends TableOptions, DecimalNumberOptions {}

export class DecimalTable extends Table {
  constructor(data: readonly (readonly (number | string | Mobject)[])[], options: DecimalTableOptions = {}) {
    super(data, { ...options, elementToMobject: (cell) => cell instanceof Mobject ? cell : new DecimalNumber(Number(cell), options) });
  }
}

export class IntegerTable extends Table {
  constructor(data: readonly (readonly (number | string | Mobject)[])[], options: Omit<DecimalTableOptions, "numDecimalPlaces"> = {}) {
    super(data, { ...options, elementToMobject: (cell) => cell instanceof Mobject ? cell : new Integer(Number(cell), options) });
  }
}

export class MobjectTable extends Table {}

function cellToMobject(cell: TableCell, options: TableOptions): Mobject {
  const factory = options.elementToMobject ?? options.element_to_mobject;
  if (factory) return factory(cell);
  return defaultCellToMobject(cell, options.fontSize ?? options.font_size ?? 30);
}

function defaultCellToMobject(cell: TableCell, fontSize: number): Mobject {
  return cell instanceof Mobject ? cell : new Text(String(cell), { fontSize });
}

function copiedSubmobjectMap(current: Mobject, other: Mobject): Map<Mobject, Mobject> {
  const map = new Map<Mobject, Mobject>();
  other.submobjects.forEach((submobject, index) => {
    const copy = current.submobjects[index];
    if (copy) map.set(submobject, copy);
  });
  return map;
}

function tableDataWithLabels(data: readonly (readonly TableCell[])[], options: TableOptions): readonly (readonly TableCell[])[] {
  const rowLabels = options.rowLabels ?? options.row_labels;
  const colLabels = options.colLabels ?? options.col_labels;
  const hasTopLeftEntry = options.topLeftEntry !== undefined || options.top_left_entry !== undefined;
  if (!rowLabels && !colLabels && !hasTopLeftEntry) return data;

  const topLeftEntry = options.topLeftEntry ?? options.top_left_entry ?? "";
  let rows = data.map((row, index) => (rowLabels ? [rowLabels[index] ?? "", ...row] : [...row]));
  if (colLabels) rows = [[rowLabels || hasTopLeftEntry ? topLeftEntry : "", ...colLabels], ...rows];
  else if (hasTopLeftEntry) rows = [[topLeftEntry], ...rows];
  return rows;
}

function cellCoordinates(row: number | readonly [number, number], col = 1): readonly [number, number] {
  return typeof row === "number" ? [row, col] : row;
}
