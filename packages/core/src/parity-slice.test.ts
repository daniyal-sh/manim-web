import { describe, expect, it } from "vitest";
import {
  BarChart,
  Axes,
  ComplexPlane,
  ComplexValueTracker,
  DecimalMatrix,
  DecimalNumber,
  DecimalTable,
  Dot,
  FunctionGraph,
  Graph,
  ImageMobject,
  ImplicitFunction,
  Integer,
  IntegerMatrix,
  IntegerTable,
  Line,
  LogBase,
  LogNumberLine,
  MathTable,
  MathTex,
  MathTexPart,
  Matrix,
  NumberLine,
  NumberPlane,
  ParametricFunction,
  PolarPlane,
  Scene,
  Square,
  Table,
  TangentLine,
  Text,
  DiGraph,
  VGroup,
  VMobject,
  ValueTracker,
  Variable
} from "./index.js";

describe("numeric mobjects", () => {
  it("formats and updates decimal and integer displays", () => {
    const decimal = new DecimalNumber(1234.567, { numDecimalPlaces: 1, groupWithCommas: true });
    const integer = new Integer(3.8);

    expect(decimal.text).toBe("1,234.6");
    expect(decimal.setValue(10).text).toBe("10.0");
    expect(integer.text).toBe("4");
  });

  it("exposes Python-Manim snake_case numeric and tracker aliases", () => {
    const decimal = new DecimalNumber(1234.567, { numDecimalPlaces: 1 });

    expect(decimal.get_value()).toBe(1234.567);
    expect(decimal.get_number_options().numDecimalPlaces).toBe(1);
    expect(decimal.get_formatted_number(5)).toBe("5.0");
    expect(decimal.get_text()).toBe("1234.6");
    expect(decimal.set_value(10).text).toBe("10.0");
    expect(decimal.set_number(12.34).get_number()).toBe(12.34);
    expect(decimal.increment_value(0.66).get_value()).toBeCloseTo(13);
    expect(decimal.set_num_decimal_places(3).get_num_decimal_places()).toBe(3);
    expect(decimal.set_include_sign(true).get_include_sign()).toBe(true);
    expect(decimal.text).toBe("+13.000");
    expect(decimal.set_group_with_commas(true).get_group_with_commas()).toBe(true);
    expect(decimal.set_show_ellipsis(true).get_show_ellipsis()).toBe(true);
    expect(decimal.set_unit("kg").get_unit()).toBe("kg");
    expect(decimal.text).toBe("+13.000...kg");
    expect(decimal.set_font_size(28).get_font_size()).toBe(28);
    expect(decimal.set_color("#58c4dd").get_color()).toBe("#58c4dd");
    expect(decimal.get_format_state()).toMatchObject({
      value: 13,
      text: "+13.000...kg",
      numDecimalPlaces: 3,
      includeSign: true,
      groupWithCommas: true,
      showEllipsis: true,
      unit: "kg",
      unitType: "suffix",
      fontSize: 28,
      color: "#58c4dd"
    });
    expect(decimal.copy_with_value(2).get_text()).toBe("+2.000...kg");
    expect(decimal.get_alpha(3, 23)).toBeCloseTo(0.5);
    expect(decimal.get_clamped_alpha(20, 30)).toBe(0);
    expect(decimal.set_value_from_alpha(0.25, 0, 40).get_value()).toBe(10);
    expect(decimal.copy_with_alpha(0.75, 0, 8).get_value()).toBe(6);

    const rich = new DecimalNumber(1234.5, {
      num_decimal_places: 2,
      include_sign: true,
      group_with_commas: true,
      show_ellipsis: true,
      unit: "$",
      unit_type: "prefix",
      digit_grouping_separator: " ",
      decimal_separator: ","
    });
    expect(rich.text).toBe("$+1 234,50...");
    expect(rich.get_num_decimal_places()).toBe(2);
    expect(rich.get_include_sign()).toBe(true);
    expect(rich.get_group_with_commas()).toBe(true);
    expect(rich.get_show_ellipsis()).toBe(true);
    expect(rich.get_unit_type()).toBe("prefix");
    expect(rich.get_digit_grouping_separator()).toBe(" ");
    expect(rich.get_decimal_separator()).toBe(",");

    const leftFixed = new DecimalNumber(9, { edge_to_fix: [-1, 0, 0], num_decimal_places: 0 });
    const left = leftFixed.get_left()[0];
    leftFixed.set_value(1000);
    expect(leftFixed.get_left()[0]).toBeCloseTo(left);
    expect(leftFixed.set_unit_type("suffix").set_decimal_separator(".").set_digit_grouping_separator(",").set_edge_to_fix(undefined).get_edge_to_fix()).toBeUndefined();

    const tracker = new ValueTracker(2);
    expect(tracker.get_value()).toBe(2);
    expect(tracker.set_value(3).increment_value(4).get_value()).toBe(7);
    expect(tracker.add_value(1).get_value()).toBe(8);
    expect(tracker.subtract_value(2).get_value()).toBe(5);
    expect(tracker.multiply_value(3).get_value()).toBe(21);
    expect(tracker.divide_value(7).get_value()).toBe(1);
    expect(tracker.floor_divide(2).get_value()).toBe(3);
    expect(tracker.modulo_value(5).get_value()).toBe(2);
    expect(tracker.mod_value(5).get_value()).toBe(2);
    expect(tracker.power_value(2).get_value()).toBe(49);
    expect(tracker.clamp_value(0, 5).get_value()).toBe(5);
    expect(tracker.get_state()).toEqual({ value: 7, finite: true });
    expect(tracker.copy_with_value(11).get_value()).toBe(11);
    expect(tracker.clone().get_value()).toBe(7);
    expect(tracker.get_distance_to_value(10)).toBe(3);
    expect(tracker.interpolate_value(11, 0.25)).toBe(8);
    expect(tracker.get_alpha(3, 11)).toBeCloseTo(0.5);
    expect(tracker.get_clamped_alpha(8, 12)).toBe(0);
    expect(tracker.set_value_from_alpha(0.75, 0, 8).get_value()).toBe(6);
    expect(tracker.copy_with_alpha(0.25, 10, 30).get_value()).toBe(15);
    expect(tracker.is_finite()).toBe(true);
    expect(new ValueTracker(Number.POSITIVE_INFINITY).is_finite()).toBe(false);
    expect(tracker.set_state({ value: 4, finite: true }).get_value()).toBe(4);

    const complex = new ComplexValueTracker([1, 2]);
    expect(complex.get_value()).toEqual({ re: 1, im: 2 });
    expect(complex.get_complex_value()).toEqual({ re: 1, im: 2 });
    expect(complex.get_real_value()).toBe(1);
    expect(complex.get_imaginary_value()).toBe(2);
    expect(complex.set_value({ re: 3, im: 4 }).increment_value([1, -2]).get_value()).toEqual({ re: 4, im: 2 });
    expect(complex.add_value(1).get_value()).toEqual({ re: 5, im: 2 });
    expect(complex.subtract_value([1, 1]).get_value()).toEqual({ re: 3, im: 1 });
    expect(complex.multiply_value([0, 1]).get_value()).toEqual({ re: -2, im: 4 });
    expect(complex.divide_value(2).get_value()).toEqual({ re: 2, im: 1 });
    expect(complex.conjugate_value().get_value()).toEqual({ re: 4, im: -2 });
    expect(complex.get_magnitude()).toBeCloseTo(Math.sqrt(20));
    expect(complex.get_argument()).toBeCloseTo(Math.atan2(2, 4));
    expect(complex.to_array()).toEqual([4, 2]);
    expect(complex.get_state()).toMatchObject({ re: 4, im: 2, finite: true });
    expect(complex.copy_with_value([9, -1]).get_value()).toEqual({ re: 9, im: -1 });
    expect(complex.clone().get_value()).toEqual({ re: 4, im: 2 });
    expect(complex.get_distance_to_value([7, -1])).toEqual({ re: 3, im: -3 });
    expect(complex.interpolate_value([8, 6], 0.25)).toEqual({ re: 5, im: 3 });
    expect(complex.get_alpha([0, 0], [8, 4])).toBeCloseTo(0.5);
    expect(complex.get_clamped_alpha({ re: 6, im: 3 }, { re: 8, im: 4 })).toBe(0);
    expect(complex.set_value_from_alpha(0.25, [0, 0], [8, 4]).get_value()).toEqual({ re: 2, im: 1 });
    expect(complex.copy_with_alpha(0.75, { re: 0, im: 0 }, { re: 4, im: 8 }).get_value()).toEqual({ re: 3, im: 6 });
    expect(complex.is_finite()).toBe(true);
    expect(new ComplexValueTracker([Number.NaN, 0]).is_finite()).toBe(false);
    expect(complex.set_state({ re: 1, im: -1, magnitude: 0, argument: 0, finite: true }).get_value()).toEqual({ re: 1, im: -1 });

    const variable = new Variable("x", new ValueTracker(1), { numDecimalPlaces: 1 });
    expect(variable.get_value()).toBe(1);
    expect(variable.set_value(2).get_value()).toBe(2);
    expect(variable.get_tracker().get_value()).toBe(2);
    expect(variable.get_label().text).toBe("x");
    expect(variable.get_value_mobject().text).toBe("2.0");
    expect(variable.get_equals_mobject().text).toBe("=");
    expect(variable.get_label_text()).toBe("x");
    expect(variable.get_value_text()).toBe("2.0");
    expect(variable.get_display_text()).toBe("x=2.0");
    expect(variable.get_equals_text()).toBe("=");
    expect(variable.get_display_parts()).toEqual([variable.get_label(), variable.get_equals_mobject(), variable.get_value_mobject()]);
    expect(variable.set_equals_text(":").get_display_text()).toBe("x:2.0");
    expect(variable.set_label("t").set_value(3).get_display_text()).toBe("t:3.0");
    expect(variable.get_format_state()).toMatchObject({ label: "t", equals: ":", displayText: "t:3.0", value: 3, text: "3.0" });
  });
});

describe("matrix and table mobjects", () => {
  it("creates addressable matrix entries", () => {
    const matrix = new Matrix([
      [1, 2],
      [3, 4]
    ]);

    expect(matrix.getTextEntries().map((entry) => entry.text)).toEqual(["1", "2", "3", "4"]);
    expect(matrix.getEntry(1, 1)).toBeInstanceOf(MathTex);
    expect(matrix.getEntry(2, 1)).toMatchObject({ text: "3" });
    expect(matrix.getEntry([2, 1])).toMatchObject({ text: "3" });
    expect(matrix.getMobMatrix()).toHaveLength(2);
    expect(matrix.getRows()).toHaveLength(2);
    expect(matrix.getRow(1).submobjects).toHaveLength(2);
    expect(matrix.getColumns()).toHaveLength(2);
    expect(matrix.getColumn(2).submobjects).toHaveLength(2);
    expect(matrix.getBrackets().submobjects).toHaveLength(2);

    matrix.setEntry(1, 2, "x");
    expect(matrix.getEntry(1, 2)).toBeInstanceOf(MathTex);
    expect(matrix.getEntry(1, 2)).toMatchObject({ text: "x" });
    matrix.setEntry([2, 2], "y");
    expect(matrix.getEntry([2, 2])).toMatchObject({ text: "y" });
  });

  it("exposes Python-Manim snake_case matrix aliases", () => {
    const matrix = new Matrix([
      [1, 2],
      [3, 4]
    ]);

    expect(matrix.get_entries()).toHaveLength(4);
    expect(matrix.get_text_entries()).toHaveLength(4);
    expect(matrix.get_row_count()).toBe(2);
    expect(matrix.get_column_count()).toBe(2);
    expect(matrix.get_entry(2, 1)).toMatchObject({ text: "3" });
    expect(matrix.get_entry([2, 1])).toMatchObject({ text: "3" });
    expect(matrix.get_entry_text(2, 1)).toBe("3");
    expect(matrix.get_entry_texts()).toEqual(["1", "2", "3", "4"]);
    expect(matrix.get_row_texts(1)).toEqual(["1", "2"]);
    expect(matrix.get_column_texts(2)).toEqual(["2", "4"]);
    expect(matrix.get_text_grid()).toEqual([["1", "2"], ["3", "4"]]);
    expect(matrix.get_entry_coordinates(2)).toEqual([2, 1]);
    expect(matrix.get_entry_index([2, 2])).toBe(3);
    expect(matrix.get_entry_metadata(2, 1)).toMatchObject({ row: 2, column: 1, index: 2, text: "3" });
    expect(matrix.get_entry_metadata_grid()[1]?.[1]).toMatchObject({ row: 2, column: 2, index: 3, text: "4" });
    expect(matrix.get_entries_by_text("1")).toHaveLength(1);
    expect(matrix.get_entry_coordinates_by_text("4")).toEqual([[2, 2]]);
    expect(matrix.has_entry_text("missing")).toBe(false);
    expect(matrix.count_entries_by_text("1")).toBe(1);
    expect(matrix.get_horizontal_buffer()).toBeCloseTo(0.75);
    expect(matrix.get_vertical_buffer()).toBeCloseTo(0.55);
    expect(matrix.get_matrix_width()).toBeCloseTo(0.75);
    expect(matrix.get_matrix_height()).toBeCloseTo(0.55);
    expect(matrix.get_entry_center([1, 1])).toEqual(matrix.get_entry(1, 1).getCenter());
    expect(matrix.get_mob_matrix()).toHaveLength(2);
    expect(matrix.get_rows()).toHaveLength(2);
    expect(matrix.get_row(1).submobjects).toHaveLength(2);
    expect(matrix.get_columns()).toHaveLength(2);
    expect(matrix.get_column(2).submobjects).toHaveLength(2);
    expect(matrix.get_brackets().submobjects).toHaveLength(2);

    matrix
      .set_entry(1, 2, "x")
      .set_entry([2, 2], "y")
      .set_entry_color([1, 1], "#abcdef")
      .set_entry_opacity(1, 2, 0.4)
      .set_row_opacity(2, 0.6)
      .set_column_opacity(1, 0.8)
      .set_column_colors("#ff0000", "#00ff00")
      .set_row_colors("#111111", "#222222")
      .add_background_to_entries("#333333", 0.25)
      .add_background_to_entry([1, 1], "#444444")
      .add_background_to_row(2, "#555555")
      .add_background_to_column(1, "#666666");

    expect(matrix.get_entry(1, 2)).toMatchObject({ text: "x" });
    expect(matrix.get_entry([2, 2])).toMatchObject({ text: "y" });
    expect(matrix.get_entry([1, 1]).opacity).toBe(0.8);
    expect(matrix.get_entry(1, 2).opacity).toBe(0.4);
    expect(matrix.get_entry(2, 2).opacity).toBe(0.6);
    expect(matrix.submobjects.filter((mobject) => mobject.constructor.name === "BackgroundRectangle")).toHaveLength(7);
  });

  it("accepts Python-Manim snake_case matrix constructor options", () => {
    const matrix = new Matrix([
      [1, 2],
      [3, 4]
    ], {
      h_buff: 1.4,
      v_buff: 0.8,
      font_size: 24,
      bracket_h_buff: 0.6,
      bracket_v_buff: 0.4,
      element_to_mobject: (cell) => new Text(`cell:${cell}`, { fontSize: 12 })
    });
    const brackets = matrix.get_brackets().submobjects;
    const box = new VGroup(...matrix.get_entries()).getBoundingBox();

    expect((matrix.get_entry(1, 1) as Text).text).toBe("cell:1");
    expect(matrix.get_entry(1, 2).getCenter()[0] - matrix.get_entry(1, 1).getCenter()[0]).toBeCloseTo(1.4);
    expect(matrix.get_entry(1, 1).getCenter()[1] - matrix.get_entry(2, 1).getCenter()[1]).toBeCloseTo(0.8);
    expect(brackets[0]?.getBoundingBox().max[0]).toBeCloseTo(box.min[0] - 0.6);
    expect(brackets[0]?.getBoundingBox().height).toBeCloseTo(box.height + 0.8);
  });

  it("accepts Manim-style custom matrix bracket strings", () => {
    const matrix = new Matrix([
      [1, 2],
      [3, 4]
    ], {
      left_bracket: "(",
      right_bracket: ")",
      bracket_h_buff: 0.45,
      bracket_v_buff: 0.25
    });
    const brackets = matrix.get_brackets().submobjects;
    const box = new VGroup(...matrix.get_entries()).getBoundingBox();

    expect(brackets).toHaveLength(2);
    expect((brackets[0] as Text).text).toBe("(");
    expect((brackets[1] as Text).text).toBe(")");
    expect(brackets[0]?.getCenter()[0]).toBeCloseTo(box.min[0] - 0.45);
    expect(brackets[0]?.getBoundingBox().height).toBeCloseTo(box.height + 0.5);
  });

  it("supports matrix mobject entries and entry backgrounds", () => {
    const square = new Square(0.25);
    const matrix = new Matrix([[square, "x"]])
      .setColumnColors("#ff0000", "#00ff00")
      .addBackgroundToEntries("#111111", 0.25)
      .addBackgroundToEntry([1, 2], "#222222")
      .addBackgroundToRow(1, "#333333")
      .addBackgroundToColumn(1, "#444444");

    expect(matrix.getEntry(1, 1)).toBe(square);
    expect(matrix.getColumns()[0]?.submobjects[0]?.color).toBe("#ff0000");
    expect(matrix.submobjects.filter((mobject) => mobject.constructor.name === "BackgroundRectangle")).toHaveLength(5);
  });

  it("creates typed numeric matrix subclasses", () => {
    const decimal = new DecimalMatrix([[1.234, 5]], { numDecimalPlaces: 1, includeSign: true });
    const integer = new IntegerMatrix([[1.8, 2.2]]);

    expect(decimal.getEntry(1, 1)).toBeInstanceOf(DecimalNumber);
    expect((decimal.getEntry(1, 1) as DecimalNumber).getValue()).toBe(1.234);
    expect((decimal.getEntry(1, 1) as DecimalNumber).text).toBe("+1.2");
    expect(integer.getEntry(1, 1)).toBeInstanceOf(Integer);
    expect((integer.getEntry(1, 1) as Integer).text).toBe("2");
  });

  it("creates addressable table cells", () => {
    const table = new Table([
      ["x", "y"],
      [1, 2]
    ]);

    expect(table.getCell(2, 1)).toMatchObject({ text: "1" });
    expect(table.getEntry([2, 1])).toMatchObject({ text: "1" });
    expect(table.getMobTable()).toHaveLength(2);
    expect(table.getRows()).toHaveLength(2);
    expect(table.getRow(2).submobjects).toHaveLength(2);
    expect(table.getColumns()).toHaveLength(2);
    expect(table.getColumn(1).submobjects).toHaveLength(2);
    expect(table.getHorizontalLines().submobjects).toHaveLength(1);
    expect(table.getVerticalLines().submobjects).toHaveLength(1);
    expect(table.getOuterLines().submobjects).toHaveLength(1);
    expect(table.toRenderCommands().filter((command) => command.type === "text")).toHaveLength(4);

    table.setCell(2, 1, "z");
    expect(table.getCell(2, 1)).toMatchObject({ text: "z" });
    table.setEntry([2, 2], "w");
    expect(table.getEntry(2, 2)).toMatchObject({ text: "w" });
  });

  it("exposes Python-Manim snake_case table aliases", () => {
    const table = new Table([
      ["x", "y"],
      [1, 2]
    ]);

    expect(table.get_entries()).toHaveLength(4);
    expect(table.get_text_entries().map((entry) => entry.text)).toEqual(["x", "y", "1", "2"]);
    expect(table.get_row_count()).toBe(2);
    expect(table.get_column_count()).toBe(2);
    expect(table.get_row_height()).toBe(0.7);
    expect(table.get_column_width()).toBe(1.2);
    expect(table.get_cell(2, 1)).toMatchObject({ text: "1" });
    expect(table.get_entry([2, 1])).toMatchObject({ text: "1" });
    expect(table.get_cell_text(2, 1)).toBe("1");
    expect(table.get_cell_texts()).toEqual(["x", "y", "1", "2"]);
    expect(table.get_row_texts(1)).toEqual(["x", "y"]);
    expect(table.get_column_texts(2)).toEqual(["y", "2"]);
    expect(table.get_text_grid()).toEqual([["x", "y"], ["1", "2"]]);
    expect(table.get_cell_coordinates(2)).toEqual([2, 1]);
    expect(table.get_cell_index([2, 2])).toBe(3);
    expect(table.get_cell_metadata(2, 1)).toMatchObject({ row: 2, column: 1, index: 2, text: "1" });
    expect(table.get_cell_metadata_grid()[1]?.[1]).toMatchObject({ row: 2, column: 2, index: 3, text: "2" });
    expect(table.get_cells_by_text("x")).toHaveLength(1);
    expect(table.get_cell_coordinates_by_text("2")).toEqual([[2, 2]]);
    expect(table.has_cell_text("missing")).toBe(false);
    expect(table.count_cells_by_text("x")).toBe(1);
    expect(table.get_table_width()).toBeCloseTo(2.4);
    expect(table.get_table_height()).toBeCloseTo(1.4);
    expect(table.get_cell_center([2, 2])).toEqual(table.get_cell(2, 2).getCenter());
    expect(table.get_mob_table()).toHaveLength(2);
    expect(table.get_rows()).toHaveLength(2);
    expect(table.get_row(2).submobjects).toHaveLength(2);
    expect(table.get_columns()).toHaveLength(2);
    expect(table.get_column(1).submobjects).toHaveLength(2);
    expect(table.get_horizontal_lines().submobjects).toHaveLength(1);
    expect(table.get_vertical_lines().submobjects).toHaveLength(1);
    expect(table.get_outer_lines().submobjects).toHaveLength(1);
    expect(table.get_cell_rectangle(2, 2).getCenter()).toEqual(table.get_cell(2, 2).getCenter());
    expect(table.get_highlighted_cell([1, 1], "#123456").fill).toBe("#123456");

    table
      .set_cell(2, 1, "z")
      .set_entry([2, 2], "w")
      .set_cell_color([1, 1], "#abcdef")
      .set_cell_opacity(1, 2, 0.4)
      .set_row_opacity(2, 0.6)
      .set_column_opacity(1, 0.8)
      .set_column_colors("#ff0000", "#00ff00")
      .set_row_colors("#111111", "#222222")
      .add_highlighted_cell([1, 1], "#333333")
      .add_background_to_cell([1, 2], "#444444")
      .add_background_to_row(2, "#555555")
      .add_background_to_column(1, "#666666")
      .add_background_to_entries("#777777");

    expect(table.get_cell(2, 1)).toMatchObject({ text: "z" });
    expect(table.get_entry(2, 2)).toMatchObject({ text: "w" });
    expect(table.get_cell([1, 1]).opacity).toBe(0.8);
    expect(table.get_cell(1, 2).opacity).toBe(0.4);
    expect(table.get_cell(2, 2).opacity).toBe(0.6);
    expect(table.submobjects.filter((mobject) => mobject.constructor.name === "BackgroundRectangle")).toHaveLength(8);
  });

  it("accepts Python-Manim snake_case table constructor options", () => {
    const table = new Table([
      ["a", "b"],
      ["c", "d"]
    ], {
      row_height: 0.9,
      col_width: 1.5,
      include_outer_lines: false,
      font_size: 18,
      line_color: "#58c4dd",
      line_stroke_width: 5,
      element_to_mobject: (cell) => new Text(`cell:${cell}`, { fontSize: 12 })
    });

    expect((table.get_cell(1, 1) as Text).text).toBe("cell:a");
    expect(table.get_cell(1, 2).getCenter()[0] - table.get_cell(1, 1).getCenter()[0]).toBeCloseTo(1.5);
    expect(table.get_cell(1, 1).getCenter()[1] - table.get_cell(2, 1).getCenter()[1]).toBeCloseTo(0.9);
    expect(table.get_outer_lines().submobjects).toHaveLength(0);
    expect(table.get_horizontal_lines().submobjects[0]).toMatchObject({ stroke: "#58c4dd", strokeWidth: 5 });
    expect(table.get_vertical_lines().submobjects[0]).toMatchObject({ stroke: "#58c4dd", strokeWidth: 5 });
    expect(table.get_cell_rectangle(1, 1)).toMatchObject({ stroke: "#58c4dd", strokeWidth: 5 });
  });

  it("builds Manim-style labeled tables from row and column labels", () => {
    const table = new Table([
      [1, 2],
      [3, 4]
    ], {
      row_labels: ["r1", "r2"],
      col_labels: ["c1", "c2"],
      top_left_entry: "A",
      font_size: 18
    });

    expect(table.rows).toBe(3);
    expect(table.columns).toBe(3);
    expect((table.get_cell(1, 1) as Text).text).toBe("A");
    expect((table.get_cell(1, 2) as Text).text).toBe("c1");
    expect((table.get_cell(2, 1) as Text).text).toBe("r1");
    expect((table.get_cell(3, 3) as Text).text).toBe("4");
    expect((table.get_cell(1, 1) as Text).get_font_size()).toBe(18);
  });

  it("creates table cell rectangles, highlights, colors, and entry backgrounds", () => {
    const table = new Table([
      ["x", "y"],
      [1, 2]
    ]);

    table
      .setRowColors("#ff0000", "#00ff00")
      .addHighlightedCell([2, 2], "#ffff00")
      .addBackgroundToEntries("#000000", 0.5)
      .addBackgroundToCell([1, 1], "#111111")
      .addBackgroundToRow(2, "#222222")
      .addBackgroundToColumn(1, "#333333");

    expect(table.getCellRectangle(2, 2).getCenter()).toEqual(table.getCell(2, 2).getCenter());
    expect(table.getHighlightedCell(1, 1, "#123456").fill).toBe("#123456");
    expect(table.getRows()[1]?.submobjects[0]?.color).toBe("#00ff00");
    expect(table.submobjects.filter((mobject) => mobject.constructor.name === "BackgroundRectangle")).toHaveLength(8);
  });

  it("creates typed numeric table subclasses", () => {
    const decimal = new DecimalTable([[1.234, 5]], { numDecimalPlaces: 2, unit: "kg" });
    const integer = new IntegerTable([[1.8, 2.2]]);

    expect(decimal.getEntry(1, 1)).toBeInstanceOf(DecimalNumber);
    expect((decimal.getEntry(1, 1) as DecimalNumber).text).toBe("1.23kg");
    expect(integer.getEntry(1, 2)).toBeInstanceOf(Integer);
    expect((integer.getEntry(1, 2) as Integer).getValue()).toBe(2.2);
    expect((integer.getEntry(1, 2) as Integer).text).toBe("2");
  });

  it("creates typed math table cells", () => {
    const table = new MathTable([["x^2", "\\frac{1}{2}"]], { texToColorMap: { x: "#ff0000" } });

    expect(table.getEntry(1, 1)).toBeInstanceOf(MathTex);
    expect((table.getEntry(1, 1) as MathTex).getTexString()).toBe("x^2");
    expect((table.getEntry(1, 1) as MathTex).getPartByTex("x")?.color).toBe("#ff0000");
    expect((table.getEntry(1, 2) as MathTex).getTextParts().map((part) => part.text)).toContain("\\frac");
  });

  it("styles MathTex parts by exact TeX and substring TeX aliases", () => {
    const tex = new MathTex("x", "+", "y", "+", "\\alpha", {
      substringsToIsolate: ["x", "y", "\\alpha"]
    });

    tex
      .set_font_by_tex("x", "Serif")
      .set_weight_by_tex_match("alp", 800)
      .set_slant_by_tex("\\alpha", "italic")
      .set_opacity_by_tex_map({ x: 0.2, y: 0.4 })
      .set_color_by_tex_map({ "\\alpha": "#abcdef" });

    expect(tex.get_part_by_tex("x")?.get_font_family()).toBe("Serif");
    expect(tex.get_part_by_tex("x")?.opacity).toBe(0.2);
    expect(tex.get_part_by_tex("y")?.opacity).toBe(0.4);
    expect(tex.get_part_by_tex("\\alpha")?.get_weight()).toBe(800);
    expect(tex.get_part_by_tex("\\alpha")?.get_slant()).toBe("italic");
    expect(tex.get_part_by_tex("\\alpha")?.color).toBe("#abcdef");
  });

  it("replaces and removes text and MathTex parts while keeping part accessors coherent", () => {
    const text = new Text("red blue green", { substringsToIsolate: ["red", "blue", "green"] });
    const tex = new MathTex("a", "+", "b", "+", "c");

    text.replace_text_part("blue", "cyan").remove_text_part("red");
    tex.replace_tex_part("b", "\\beta").remove_tex_part("c");

    expect(text.get_text_part_texts()).toEqual([" ", "cyan", " ", "green"]);
    expect(text.get_part_by_text("cyan")?.text).toBe("cyan");
    expect(text.has_text_part("blue")).toBe(false);
    expect(tex.get_tex_part_texts()).toEqual(["a", " ", "+", " ", "\\beta", " ", "+", " "]);
    expect(tex.get_part_by_tex("\\beta")).toBeInstanceOf(MathTexPart);
    expect(tex.has_part_by_tex("c")).toBe(false);
  });

  it("styles text parts by exact text, substring match, ranges, and maps", () => {
    const text = new Text("alpha beta alpha", {
      substringsToIsolate: ["alpha", "beta"]
    });

    text
      .set_font_by_text("alpha", "Serif")
      .set_weight_by_text_match("bet", 700)
      .set_slant_by_text("beta", "italic")
      .set_opacity_by_text_map({ alpha: 0.3, beta: 0.6 })
      .set_color_by_text_range(2, 3, "#abcdef");

    const alphaParts = text.get_all_parts_by_text("alpha");
    const beta = text.get_part_by_text("beta")!;

    expect(alphaParts).toHaveLength(2);
    expect(alphaParts.every((part) => part.get_font_family() === "Serif")).toBe(true);
    expect(alphaParts.every((part) => part.opacity === 0.3)).toBe(true);
    expect(beta.get_weight()).toBe(700);
    expect(beta.get_slant()).toBe("italic");
    expect(beta.opacity).toBe(0.6);
    expect(beta.color).toBe("#abcdef");
  });
});

describe("graphing mobjects", () => {
  it("maps numbers and coordinates", () => {
    const line = new NumberLine([0, 2, 1]).addNumbers();
    const plane = new NumberPlane([-1, 1, 1], [-1, 1, 1]);
    const complex = new ComplexPlane();
    const polar = new PolarPlane(2, 1, Math.PI / 2);

    expect(line.numberToPoint(2)).toEqual([2, 0, 0]);
    expect(new NumberLine([0, 2, 1], 4).numberToPoint(2)).toEqual([4, 0, 0]);
    expect(line.getStart()).toEqual([0, 0, 0]);
    expect(line.getEnd()).toEqual([2, 0, 0]);
    expect(line.getValueFromPoint([2, 0, 0])).toBe(2);
    expect(line.getRange()).toEqual([0, 2, 1]);
    expect(line.getTickRange()).toEqual([0, 1, 2]);
    expect(line.getTick(1).points).toEqual([
      [1, -0.08, 0],
      [1, 0.08, 0]
    ]);
    expect(line.getNumberMobject(2).text).toBe("2");
    expect(line.getTicks([0, 1]).submobjects).toHaveLength(2);
    expect(line.getTickMarks([0, 1]).submobjects).toHaveLength(2);
    expect(line.getNumberMobjects([0, 1], { formatter: (value) => `n=${value}` }).submobjects).toHaveLength(2);
    expect(line.getNumbers([0, 1]).submobjects).toHaveLength(2);
    expect(plane.pointToCoords([1, -1, 0])).toEqual([1, -1]);
    expect(plane.c2p(1, -1)).toEqual([1, -1, 0]);
    expect(plane.c2p([1, -1, 2])).toEqual([1, -1, 2]);
    expect(plane.p2c([1, -1, 0])).toEqual([1, -1]);
    expect(plane.getXRange()).toEqual([-1, 1, 1]);
    expect(plane.getYRange()).toEqual([-1, 1, 1]);
    expect(complex.numberToPoint({ re: 2, im: 3 })).toEqual([2, 3, 0]);
    expect(complex.n2p(2)).toEqual([2, 0, 0]);
    expect(complex.p2n([2, 3, 0])).toEqual({ re: 2, im: 3 });
    expect(polar.polarToPoint(2, Math.PI / 2)[1]).toBeCloseTo(2);
    expect(polar.pointToPolar([0, 2, 0])[0]).toBeCloseTo(2);
  });

  it("exposes Python-Manim snake_case number-line and coordinate aliases", () => {
    const line = new NumberLine([0, 2, 1]).add_numbers();
    const plane = new NumberPlane([-1, 1, 1], [-1, 1, 1]);
    const graph = plane.plot((x) => x * x);
    const complex = new ComplexPlane();
    const polar = new PolarPlane(2, 1, Math.PI / 2);

    expect(line.number_to_point(2)).toEqual([2, 0, 0]);
    expect(line.point_to_number([2, 0, 0])).toBe(2);
    expect(line.get_value_from_point([2, 0, 0])).toBe(2);
    expect(line.get_number([2, 0, 0])).toBe(2);
    expect(line.get_line()?.points).toHaveLength(2);
    expect(line.get_length()).toBe(2);
    expect(line.get_start_value()).toBe(0);
    expect(line.get_end_value()).toBe(2);
    expect(line.get_step()).toBe(1);
    expect(line.get_range()).toEqual([0, 2, 1]);
    expect(line.get_tick_range()).toEqual([0, 1, 2]);
    expect(line.get_filtered_tick_range()).toEqual([0, 1, 2]);
    expect(line.get_numbers_to_include()).toEqual([0, 1, 2]);
    expect(line.get_numbers_to_exclude()).toEqual([]);
    expect(line.get_unit_size()).toBe(1);
    expect(line.get_origin()).toEqual([0, 0, 0]);
    expect(line.get_number_label_position(1)).toEqual([1, -0.35, 0]);
    expect(line.get_label_direction()).toEqual([0, -1, 0]);
    expect(line.get_line_to_number_buff()).toBe(0.35);
    expect(line.get_decimal_number_config()).toEqual({});
    expect(line.get_scaling().custom_labels).toBe(false);
    expect(line.get_number_line_options().includeNumbers).toBeUndefined();
    expect(line.get_ticks([0, 1]).submobjects).toHaveLength(2);
    expect(line.get_tick(1).points).toHaveLength(2);
    expect(line.get_tick_marks([0, 1]).submobjects).toHaveLength(2);
    expect(line.get_number_mobject(2).text).toBe("2");
    expect(line.get_number_label(2).text).toBe("2");
    expect(line.get_number_mobjects([0, 1]).submobjects).toHaveLength(2);
    expect(line.get_numbers([0, 1]).submobjects).toHaveLength(2);
    expect(new NumberLine([0, 1, 1]).add_tick_marks([0.5], 0.2).submobjects.at(-1)).toBeInstanceOf(VGroup);

    expect(plane.coords_to_point(1, -1)).toEqual([1, -1, 0]);
    expect(plane.point_to_coords([1, -1, 0])).toEqual([1, -1]);
    expect(plane.get_origin()).toEqual([0, 0, 0]);
    expect(plane.get_x_range()).toEqual([-1, 1, 1]);
    expect(plane.get_y_range()).toEqual([-1, 1, 1]);
    expect(plane.get_coordinate_options()).toEqual({});
    expect(plane.get_x_length()).toBe(2);
    expect(plane.get_y_length()).toBe(2);
    expect(plane.get_axis_config()).toEqual({});
    expect(plane.get_x_axis_config()).toEqual({});
    expect(plane.get_y_axis_config()).toEqual({});
    expect(plane.get_x_values()).toEqual([-1, 0, 1]);
    expect(plane.get_y_values()).toEqual([-1, 0, 1]);
    expect(plane.get_coordinate_label_values({ include_origin: false })).toEqual({
      xValues: [-1, 1],
      yValues: [-1, 1]
    });
    expect(plane.get_x_coordinate_label_values({ x_numbers_to_exclude: [1], include_origin: true })).toEqual([-1, 0]);
    expect(plane.get_y_coordinate_label_values({ y_numbers_to_exclude: [-1], include_origin: true })).toEqual([0, 1]);
    expect(plane.get_x_axis_label_position([1, 0, 0], { buff: 0.5 })).toEqual([1.5, 0, 0]);
    expect(plane.get_y_axis_label_position([0, 1, 0], { buff: 0.5 })).toEqual([0, 1.5, 0]);
    expect(plane.get_graph((x) => x).points).toHaveLength(160);
    expect(plane.plot_parametric_curve((t) => [t, t, 0], [0, 1]).points).toHaveLength(160);
    expect(plane.plot_polar_graph(() => 1, [0, Math.PI]).points).toHaveLength(160);
    expect(plane.plot_line_graph([0, 1], [0, 1]).lineGraph.points).toEqual([
      [0, 0, 0],
      [1, 1, 0]
    ]);
    expect(plane.input_to_graph_point(0.5, graph)[1]).toBeCloseTo(0.25, 1);
    expect(plane.input_to_graph_coords(0.5, graph)[1]).toBeCloseTo(0.25, 1);
    expect(plane.get_graph_point_from_x(0.5, graph)[1]).toBeCloseTo(0.25, 1);
    expect(plane.get_y_value(0.5, graph)).toBeCloseTo(0.25, 1);
    expect(plane.get_y_value_from_graph(0.5, graph)).toBeCloseTo(0.25, 1);
    expect(plane.get_x_value([0.5, 0.25, 0])).toBeCloseTo(0.5);
    expect(plane.get_graph_y_coordinate(0.5, graph)).toBeCloseTo(0.25, 1);
    expect(plane.get_x_axis().getRange()).toEqual([-1, 1, 1]);
    expect(plane.get_y_axis().getRange()).toEqual([-1, 1, 1]);
    expect(plane.get_axes().submobjects).toHaveLength(2);
    expect(plane.get_axis(0).getRange()).toEqual([-1, 1, 1]);
    expect(plane.get_x_axis_label("x").text).toBe("x");
    expect(plane.get_y_axis_label("y").text).toBe("y");
    expect(plane.get_axis_labels("x", "y").submobjects).toHaveLength(2);
    expect(plane.get_coordinate_labels({ includeOrigin: false }).submobjects).toHaveLength(4);
    expect(plane.get_lines_to_point([1, 1, 0]).submobjects).toHaveLength(2);
    expect(plane.get_vertical_line([1, 1, 0]).points[0][0]).toBeCloseTo(1);
    expect(plane.get_horizontal_line([1, 1, 0]).points[0][1]).toBeCloseTo(1);
    expect(plane.get_graph_label(graph, "f", 0.5).text).toBe("f");
    expect(plane.slope_of_tangent(0.5, graph)).toBeCloseTo(1, 1);
    expect(plane.angle_of_tangent(0.5, graph)).toBeCloseTo(Math.atan(1), 1);
    expect(plane.get_tangent_line(0.5, graph, 2).points).toHaveLength(2);
    expect(plane.get_derivative_graph(graph).points).toHaveLength(160);
    expect(plane.get_area(graph, [-0.5, 0.5]).closed).toBe(true);
    expect(plane.get_riemann_rectangles(graph, [-0.5, 0.5], 0.25).submobjects).toHaveLength(4);
    expect(plane.get_secant_slope_group(0, graph, 0.25).submobjects).toHaveLength(3);
    expect(plane.get_t_label(0.5, graph, "t").submobjects).toHaveLength(3);
    expect(plane.get_line_from_axis_to_point(0, [1, 1, 0]).points[0][0]).toBeCloseTo(1);
    expect(plane.get_vertical_lines_to_graph(graph, [-0.5, 0.5], 3).submobjects).toHaveLength(3);
    expect(plane.get_horizontal_lines_to_graph(graph, [0, 1], 3).submobjects).toHaveLength(3);
    expect(plane.get_graph_x_coordinate(1, graph)).toBeCloseTo(-1, 1);
    expect(plane.get_x_value_from_graph(1, graph)).toBeCloseTo(-1, 1);

    plane.add_coordinates({ includeOrigin: true });
    expect(plane.submobjects.at(-1)?.submobjects.length).toBeGreaterThan(0);
    const styledPlane = new NumberPlane([-2, 2, 1], [-1, 1, 1], {
      xLength: 8,
      y_length: 4,
      axis_config: { includeTicks: false, fontSize: 12 },
      x_axis_config: { includeNumbers: true },
      yAxisConfig: { include_ticks: true }
    });
    expect(styledPlane.get_coordinate_options().xLength).toBe(8);
    expect(styledPlane.get_x_length()).toBe(8);
    expect(styledPlane.get_y_length()).toBe(4);
    expect(styledPlane.get_x_axis_config()).toMatchObject({ includeTicks: false, includeNumbers: true, fontSize: 12 });
    expect(styledPlane.get_y_axis_config()).toMatchObject({ include_ticks: true, fontSize: 12 });
    expect(polar.polar_to_point(2, Math.PI / 2)[1]).toBeCloseTo(2);
    expect(polar.point_to_polar([0, 2, 0])[0]).toBeCloseTo(2);
    expect(complex.number_to_point({ re: 2, im: 3 })).toEqual([2, 3, 0]);
    expect(complex.point_to_number([2, 3, 0])).toEqual({ re: 2, im: 3 });
  });

  it("plots axes graphs through coordinate transforms and per-plot ranges", () => {
    const plane = new NumberPlane([-2, 2, 1], [-3, 3, 1], { xLength: 8, yLength: 12 });
    const graph = plane.plot((x) => x * x, { xRange: [-1, 1, 0.5], samples: 5 });
    const parametric = plane.plot_parametric_curve((t) => [t, t + 1, 0], { t_range: [0, 1], samples: 3 });
    const polar = plane.plotPolarGraph(() => 1, [0, Math.PI / 2], { samples: 2 });
    const derivative = plane.getDerivativeGraph(graph);

    expect(graph.points).toHaveLength(5);
    expect(graph.points[0]).toEqual(plane.coordsToPoint(-1, 1));
    expect(graph.points.at(-1)).toEqual(plane.coordsToPoint(1, 1));
    expect((graph as VMobject & { xRange?: readonly number[] }).xRange).toEqual([-1, 1, 0.5]);
    expect(parametric.points[0]).toEqual(plane.coordsToPoint(0, 1));
    expect(parametric.points.at(-1)).toEqual(plane.coordsToPoint(1, 2));
    expect(polar.points[0]).toEqual(plane.coordsToPoint(1, 0));
    expect(polar.points.at(-1)?.[1]).toBeCloseTo(plane.coordsToPoint(0, 1)[1]);
    expect(plane.slopeOfTangent(0.5, graph)).toBeCloseTo(1, 1);
    expect(derivative.points[0]).toEqual(plane.coordsToPoint(-1, plane.slopeOfTangent(-1, graph)));
  });

  it("keeps guide lines, areas, secants, and Riemann rectangles coordinate-aware", () => {
    const plane = new NumberPlane([-2, 2, 1], [-2, 2, 1], { xLength: 8, yLength: 4 }).shift([3, -1, 0]);
    const graph = plane.plot((x) => x * x, { xRange: [-1, 1], samples: 9 });
    const point = plane.inputToGraphPoint(0.5, graph);
    const vertical = plane.getVerticalLine(point);
    const horizontal = plane.getHorizontalLine(point);
    const area = plane.getArea(graph, [-0.5, 0.5]);
    const rectangles = plane.getRiemannRectangles(graph, [0, 1], 0.5);
    const secant = plane.getSecantSlopeGroup(0, graph, 0.5);

    expect(vertical.points[0]).toEqual(plane.coordsToPoint(0.5, 0));
    expect(vertical.points[1]).toEqual(point);
    expect(horizontal.points[0]).toEqual(plane.coordsToPoint(0, 0.25));
    expect(horizontal.points[1]).toEqual(point);
    expect(area.points[0]).toEqual(plane.coordsToPoint(-0.5, 0));
    expect(area.points.at(-1)).toEqual(plane.coordsToPoint(0.5, 0));
    expect(rectangles.submobjects[0]?.getBoundingBox().width).toBeCloseTo(1);
    expect(rectangles.submobjects[0]?.getBoundingBox().height).toBeCloseTo(0.0625);
    expect(secant.dxLine.points[1]).toEqual(plane.coordsToPoint(0.5, 0));
    expect(secant.dfLine.points[0]).toEqual(plane.coordsToPoint(0.5, 0));
  });

  it("supports richer Manim-style graph label options and line aliases", () => {
    const plane = new NumberPlane([-2, 2, 1], [-1, 3, 1], { xLength: 8, yLength: 8 }).shift([2, 1, 0]);
    const graph = plane.plot((x) => x * x, { xRange: [-1, 1], samples: 9, stroke: "#58c4dd" });
    const point = plane.inputToGraphPoint(0.5, graph);
    const vLine = plane.get_v_line(point);
    const hLine = plane.get_h_line(point);
    const label = plane.getGraphLabel(graph, "g", {
      x_value: 0.5,
      direction: [1, 0, 0],
      buff: 0.1,
      color: "#ff0000",
      font_size: 18,
      dot: true,
      dot_config: { radius: 0.12, strokeWidth: 2 }
    });
    const defaultLabel = plane.get_graph_label(graph);

    expect(vLine.points[0]).toEqual(plane.coordsToPoint(0.5, 0));
    expect(hLine.points[0]).toEqual(plane.coordsToPoint(0, 0.25));
    expect(label.submobjects).toHaveLength(2);
    expect((label as VGroup & { label?: Text }).label?.text).toBe("g");
    expect((label as VGroup & { label?: Text }).label?.color).toBe("#ff0000");
    expect((label as VGroup & { dot?: Dot }).dot?.getBoundingBox().width).toBeCloseTo(0.24);
    expect((label as VGroup & { dot?: Dot }).dot?.getCenter()[0]).toBeCloseTo(point[0]);
    expect((label as VGroup & { dot?: Dot }).dot?.getCenter()[1]).toBeCloseTo(point[1]);
    expect(defaultLabel.text).toBe("f(x)");
    expect(defaultLabel.getCenter()[0]).toBeGreaterThan(plane.coordsToPoint(0, 0)[0]);
  });

  it("supports Manim-style number-line constructor options and labels", () => {
    const line = new NumberLine([-2, 2, 1], {
      includeNumbers: true,
      numbersToInclude: [-2, 0, 2],
      numbersWithElongatedTicks: [0],
      longerTickMultiple: 3,
      decimalNumberConfig: { includeSign: true, numDecimalPlaces: 1 },
      fontSize: 18,
      color: "#58c4dd"
    });
    const labels = line.submobjects.flatMap((mobject) => mobject.submobjects).filter((mobject) => mobject instanceof DecimalNumber) as DecimalNumber[];
    const ticks = line.submobjects.filter((mobject) => mobject instanceof Line);

    expect(labels.map((label) => label.text)).toEqual(["-2.0", "+0.0", "+2.0"]);
    expect(labels.every((label) => label.color === "#58c4dd")).toBe(true);
    expect(ticks.length).toBe(6);
    expect(ticks.at(3)?.getBoundingBox().height).toBeCloseTo(0.48);

    line.add_labels({ "-1": "left", "1": new Text("right") }, { fontSize: 16 });
    expect(line.submobjects.map((mobject) => (mobject as Text).text).filter(Boolean)).toEqual(expect.arrayContaining(["left", "right"]));
  });

  it("supports exclusion and axis-specific coordinate label options", () => {
    const line = new NumberLine([-2, 2, 1], {
      includeNumbers: true,
      numbersToExclude: [-1],
      excludeOriginTick: true
    });
    const logLine = new LogNumberLine([1, 100, 9], { numbers_to_exclude: [10], includeTicks: true });
    const plane = new NumberPlane([-2, 2, 1], [-2, 2, 1]);
    const labels = plane.getCoordinateLabels({
      xValues: [-2, -1, 0, 1, 2],
      y_values: [-2, -1, 0, 1, 2],
      x_numbers_to_exclude: [-1],
      yNumbersToExclude: [1],
      include_origin: false,
      x_label_direction: [0, 1, 0],
      yLabelDirection: [1, 0, 0],
      x_formatter: (value) => `x${value}`,
      yFormatter: (value) => `y${value}`,
      buff: 0.15
    });
    const tickCenters = line.submobjects.filter((mobject) => mobject instanceof Line && mobject.getBoundingBox().height > 0.01).map((tick) => tick.getCenter()[0]);
    const numberTexts = line.submobjects.flatMap((mobject) => mobject.submobjects).filter((mobject): mobject is Text => mobject instanceof Text).map((text) => text.text);
    const coordinateTexts = labels.submobjects.map((mobject) => (mobject as Text).text);

    expect(tickCenters).not.toContain(-1);
    expect(tickCenters).not.toContain(0);
    expect(numberTexts).toEqual(["-2", "1", "2"]);
    expect(logLine.submobjects.filter((mobject) => mobject instanceof Line && mobject.getBoundingBox().height > 0.01).some((tick) => Math.abs(tick.getCenter()[0] - logLine.numberToPoint(10)[0]) <= 1e-9)).toBe(false);
    expect(coordinateTexts).toEqual(["x-2", "x1", "x2", "y-2", "y-1", "y2"]);
    expect(labels.submobjects[0]?.getCenter()[1]).toBeGreaterThan(0);
    expect(labels.submobjects[3]?.getCenter()[0]).toBeGreaterThan(0);
  });

  it("accepts Python-Manim snake_case graph label options", () => {
    const line = new NumberLine([-1, 1, 1], {
      include_numbers: true,
      numbers_to_include: [-1, 0, 1],
      label_direction: [0, 1, 0],
      line_to_number_buff: 0.2,
      font_size: 16,
      color: "#58c4dd"
    });
    const plane = new NumberPlane([-1, 1, 1], [-1, 1, 1]);
    const coordinateLabels = plane.get_coordinate_labels({
      x_values: [-1, 0, 1],
      y_values: [-1, 0, 1],
      include_origin: true,
      font_size: 14,
      color: "#ffca28"
    });
    const axisLabels = plane.get_axis_labels("u", "v", { font_size: 18, buff: 0.1 });
    const lineGraph = plane.plot_line_graph([0, 1], [0, 1], {
      add_vertex_dots: true,
      vertex_dot_radius: 0.2,
      vertex_dot_color: "#00ff00",
      vertex_dot_style: { stroke: "#ff0000", strokeWidth: 3 }
    });
    const numberLabels = line.submobjects.flatMap((mobject) => mobject.submobjects).filter((mobject) => mobject instanceof DecimalNumber) as DecimalNumber[];
    const firstCoordinateLabel = coordinateLabels.submobjects[0] as Text | undefined;
    const firstAxisLabel = axisLabels.submobjects[0] as Text | undefined;
    const firstDot = lineGraph.vertexDots.submobjects[0] as Dot | undefined;

    expect(numberLabels).toHaveLength(3);
    expect(numberLabels.every((label) => label.getFontSize() === 16)).toBe(true);
    expect(numberLabels.every((label) => label.color === "#58c4dd")).toBe(true);
    expect(numberLabels[0]?.getCenter()[1]).toBeCloseTo(0.2);
    expect(coordinateLabels.submobjects).toHaveLength(6);
    expect(firstCoordinateLabel?.getFontSize()).toBe(14);
    expect(firstCoordinateLabel?.color).toBe("#ffca28");
    expect(firstAxisLabel?.getFontSize()).toBe(18);
    expect(lineGraph.vertexDots.submobjects).toHaveLength(2);
    expect(firstDot?.getRadius()).toBeCloseTo(0.2);
    expect(firstDot?.fill).toBe("#00ff00");
    expect(firstDot?.stroke).toBe("#ff0000");
    expect(firstDot?.strokeWidth).toBe(3);
  });

  it("supports Manim-style number-plane lengths, line styles, faded lines, and axis configs", () => {
    const plane = new NumberPlane([-2, 2, 1], [-1, 1, 1], {
      xLength: 8,
      y_length: 4,
      backgroundLineStyle: { stroke: "#123456", strokeWidth: 2, opacity: 0.75 },
      axis_line_style: { stroke: "#ffffff", strokeWidth: 5 },
      faded_line_style: { stroke: "#333333", strokeWidth: 1, opacity: 0.25 },
      faded_line_ratio: 1,
      x_axis_config: { includeNumbers: true, numbersToInclude: [-2, 0, 2], decimalNumberConfig: { numDecimalPlaces: 0 } },
      y_axis_config: { includeNumbers: true, numbersToInclude: [-1, 1] }
    });
    const lines = plane.submobjects.filter((mobject) => mobject instanceof Line) as Line[];
    const faded = lines.filter((line) => line.opacity === 0.25);
    const background = lines.find((line) => line.stroke === "#123456");
    const axes = lines.filter((line) => line.stroke === "#ffffff");
    const graph = plane.plot((x) => x / 2);

    expect(plane.coordsToPoint(2, 1)).toEqual([4, 2, 0]);
    expect(plane.pointToCoords([4, 2, 0])).toEqual([2, 1]);
    expect(plane.get_x_unit_size()).toBe(2);
    expect(plane.get_y_unit_size()).toBe(2);
    expect(faded.length).toBeGreaterThan(0);
    expect(background?.strokeWidth).toBe(2);
    expect(axes).toHaveLength(2);
    expect(graph.points.at(-1)).toEqual([4, 2, 0]);
    expect(plane.get_x_axis().submobjects.flatMap((mobject) => mobject.submobjects).filter((mobject) => mobject instanceof DecimalNumber)).toHaveLength(3);
    expect(plane.get_y_axis().submobjects.flatMap((mobject) => mobject.submobjects).filter((mobject) => mobject instanceof DecimalNumber)).toHaveLength(2);
  });

  it("keeps ComplexPlane and PolarPlane conversions scale-aware", () => {
    const complex = new ComplexPlane([-2, 2, 1], [-1, 1, 1], { xLength: 8, yLength: 4 });
    const polar = new PolarPlane(2, 1, Math.PI / 2, { xLength: 8, yLength: 8, backgroundLineStyle: { stroke: "#123456", opacity: 0.4 } });

    expect(complex.numberToPoint({ re: 2, im: 1 })).toEqual([4, 2, 0]);
    expect(complex.n2p(2)).toEqual([4, 0, 0]);
    expect(complex.pointToNumber([4, 2, 0])).toEqual({ re: 2, im: 1 });
    expect(complex.p2n([2, -2, 0])).toEqual({ re: 1, im: -1 });
    expect(polar.polarToPoint(2, Math.PI / 2)[1]).toBeCloseTo(4);
    expect(polar.pointToPolar([0, 4, 0])[0]).toBeCloseTo(2);
    expect(polar.submobjects[0]).toMatchObject({ stroke: "#123456", opacity: 0.4 });
  });

  it("supports logarithmic number lines and scaling helpers", () => {
    const scaling = new LogBase(10);
    const line = new LogNumberLine([1, 100, 9], 4);
    const richLine = new LogNumberLine([1, 64, 7], {
      base: 2,
      include_numbers: true,
      numbers_to_include: [1, 8, 64],
      tick_size: 0.2,
      numbers_with_elongated_ticks: [8],
      elongated_tick_size: 0.5,
      label_direction: [0, 1, 0],
      line_to_number_buff: 0.25
    });

    expect(scaling.function(2)).toBeCloseTo(100);
    expect(scaling.inverseFunction(100)).toBeCloseTo(2);
    expect(line.numberToPoint(1)).toEqual([0, 0, 0]);
    expect(line.numberToPoint(100)).toEqual([4, 0, 0]);
    expect(line.pointToNumber([2, 0, 0])).toBeCloseTo(10);
    expect(line.getTicks([1, 10, 100]).submobjects).toHaveLength(3);
    expect(scaling.inverse_function(100)).toBeCloseTo(2);
    expect(richLine.get_unit_size()).toBeCloseTo(1);
    expect(richLine.number_to_point(8)[0]).toBeCloseTo(3);
    expect(richLine.point_to_number([6, 0, 0])).toBeCloseTo(64);
    expect(richLine.get_tick(8, 0.5).getLength()).toBeCloseTo(0.5);
    expect(richLine.get_number_mobject(8).getCenter()[1]).toBeCloseTo(0.25);
    expect(richLine.getNumbers([1, 8, 64]).submobjects).toHaveLength(3);
    expect(richLine.get_scaling()).toBeInstanceOf(LogBase);
    expect(richLine.get_numbers_to_include()).toEqual([1, 8, 64]);
    expect(richLine.get_numbers_with_elongated_ticks()).toEqual([8]);
    expect(richLine.get_number_label_position(8)[1]).toBeCloseTo(0.25);
    expect(richLine.get_line_to_number_buff()).toBe(0.25);
  });

  it("creates sampled function paths and charts", () => {
    const graph = new FunctionGraph((x) => x * x, [-1, 1]);
    const parametric = new ParametricFunction((t) => [Math.cos(t), Math.sin(t), 0], [0, Math.PI]);
    const chart = new BarChart([1, 2, 3]);

    expect(graph.points).toHaveLength(160);
    expect(parametric.points.at(-1)?.[1]).toBeCloseTo(0);
    expect(chart.submobjects).toHaveLength(3);
    expect(chart.getBars().submobjects).toHaveLength(3);
    expect(chart.getBarLabels(["a", "b", "c"]).submobjects).toHaveLength(3);
    expect(chart.changeBarValues([2, 4]).getBars().submobjects).toHaveLength(2);
    expect(chart.getAxes().submobjects).toHaveLength(2);
    expect(chart.get_bars().submobjects).toHaveLength(2);
    expect(chart.get_bar_labels(["a", "b"]).submobjects).toHaveLength(2);
    expect(chart.change_bar_values([1, 3, 2]).get_bars().submobjects).toHaveLength(3);
    expect(chart.get_axes().submobjects).toHaveLength(2);
    expect(chart.get_x_axis().points).toHaveLength(2);
    expect(chart.get_y_axis().points).toHaveLength(2);
  });

  it("supports richer Manim-style BarChart sizing, labels, colors, and axes", () => {
    const chart = new BarChart([2, 4, 1], {
      height: 5,
      width: 6,
      max_value: 4,
      bar_width: 0.5,
      bar_spacing: 0.25,
      bar_names: ["A", "B", "C"],
      include_value_labels: true,
      value_label_formatter: (value) => `${value}x`,
      label_font_size: 18,
      bar_colors: ["#ff0000", "#00ff00", "#0000ff"],
      axis_config: { stroke: "#999999", strokeWidth: 2 }
    });
    const bars = chart.get_bars().submobjects;
    const axes = chart.get_axes().submobjects as Line[];

    expect(bars).toHaveLength(3);
    expect(chart.get_bar(1)?.fill).toBe("#ff0000");
    expect(chart.get_bar(2)?.getBoundingBox().height).toBeCloseTo(5);
    expect((chart.get_bar(3)?.getCenter()[0] ?? 0) - (chart.get_bar(2)?.getCenter()[0] ?? 0)).toBeCloseTo(0.75);
    expect(chart.get_labels().map((label) => label.text)).toEqual(["A", "B", "C"]);
    expect(chart.get_value_labels().map((label) => label.text)).toEqual(["2x", "4x", "1x"]);
    expect(chart.get_bar_values()).toEqual([2, 4, 1]);
    expect(chart.get_bar_value(2)).toBe(4);
    expect(chart.get_bar_value_by_label("B")).toBe(4);
    expect(chart.get_bar_value_ratios()).toEqual([0.5, 1, 0.25]);
    expect(chart.get_label(2)?.text).toBe("B");
    expect(chart.get_value_label(2)?.text).toBe("4x");
    expect(chart.index_of_label("C")).toBe(3);
    expect(chart.has_label("missing")).toBe(false);
    expect(chart.get_bar_metadata(2)).toMatchObject({ index: 2, value: 4, ratio: 1, label: "B", valueLabel: "4x", height: 5 });
    expect(chart.get_all_bar_metadata().map((bar) => bar.label)).toEqual(["A", "B", "C"]);
    expect(chart.get_max_value_index()).toBe(2);
    expect(chart.get_min_value_index()).toBe(3);
    expect(chart.get_max_bar()).toBe(chart.get_bar(2));
    expect(chart.get_min_bar()).toBe(chart.get_bar(3));
    expect(axes[0]?.getLength()).toBeCloseTo(6);
    expect(axes[1]?.getLength()).toBeCloseTo(5);
    expect(axes[0]?.stroke).toBe("#999999");
    expect(chart.get_x_axis().getLength()).toBeCloseTo(6);
    expect(chart.get_y_axis().getLength()).toBeCloseTo(5);

    chart.change_bar_values([4, 2], 4);

    expect(chart.get_bars().submobjects).toHaveLength(2);
    expect(chart.get_bar(1)?.getBoundingBox().height).toBeCloseTo(5);
    expect(chart.get_bar(2)?.getBoundingBox().height).toBeCloseTo(2.5);
    expect(chart.get_value_labels().map((label) => label.text)).toEqual(["4x", "2x"]);
    expect(chart.change_bar_value(2, 4, 4).get_bar(2)?.getBoundingBox().height).toBeCloseTo(5);
    expect(chart.set_bar_colors("#111111", "#222222").get_bar(1)?.fill).toBe("#111111");
    expect(chart.get_bar(2)?.fill).toBe("#222222");
  });

  it("supports richer BarChart label styling and direct accessors", () => {
    const chart = new BarChart([1, 2], {
      height: 4,
      maxValue: 2,
      labels: ["low", "high"],
      includeValueLabels: true,
      label_color: "#58c4dd",
      value_label_color: "#ffca28",
      label_direction: [0, 1, 0],
      value_label_direction: [0, -1, 0],
      label_buff: 0.2,
      value_label_buff: 0.3,
      valueLabelFormatter: (value) => `${value}%`
    });
    const bar = chart.get_bar(1)!;
    const label = chart.get_label(1);
    const valueLabel = chart.get_value_label(1);

    expect(label?.color).toBe("#58c4dd");
    expect(valueLabel?.color).toBe("#ffca28");
    expect(label?.getCenter()[1]).toBeGreaterThan(bar.getBoundingBox().max[1]);
    expect(valueLabel?.getCenter()[1]).toBeLessThan(bar.getBoundingBox().min[1]);
    expect(chart.getBarValues()).toEqual([1, 2]);
    expect(chart.getXAxis().points).toEqual(chart.get_axes().submobjects[0]?.points);
    expect(chart.getYAxis().points).toEqual(chart.get_axes().submobjects[1]?.points);
  });

  it("supports richer FunctionGraph and ParametricFunction sampling options", () => {
    const stepped = new ParametricFunction((t) => [t, t * t, 0], [0, 1, 0.25]);
    const sampled = new ParametricFunction((t) => [t, Math.sin(t), 0], { t_range: [0, Math.PI], samples: 5, use_smoothing: false });
    const filtered = new ParametricFunction((t) => [t, 1 / t, 0], [-1, 1], { samples: 5, discontinuities: [0], dt: 1e-9 });
    const graph = new FunctionGraph((x) => x + 1, { x_range: [0, 2, 0.5], samples: 3, stroke: "#ff0000" });

    expect(stepped.points).toHaveLength(5);
    expect(stepped.get_t_range()).toEqual([0, 1, 0.25]);
    expect(sampled.points).toHaveLength(5);
    expect(sampled.points.at(-1)?.[1]).toBeCloseTo(0);
    expect(filtered.points).toHaveLength(4);
    expect(filtered.points.some((point) => !Number.isFinite(point[1]))).toBe(false);
    expect(graph.points).toEqual([
      [0, 1, 0],
      [1, 2, 0],
      [2, 3, 0]
    ]);
    expect(graph.get_x_range()).toEqual([0, 2, 0.5]);
    expect(graph.underlyingFunction(2)).toBe(3);
    expect(graph.getFunction()(2)).toEqual([2, 3, 0]);
    expect(graph.stroke).toBe("#ff0000");
  });

  it("creates implicit contours with levels, disconnected components, and plane mapping", () => {
    const circle = new ImplicitFunction((x, y) => x * x + y * y - 1, {
      x_range: [-2, 2],
      y_range: [-2, 2],
      resolution: 60,
      stroke: "#58c4dd"
    });
    const hyperbola = new ImplicitFunction((x, y) => x * x - y * y - 1, {
      xRange: [-3, 3],
      yRange: [-3, 3],
      samples: [60, 60]
    });
    const level = new ImplicitFunction((x, y) => x + y, {
      xRange: [-2, 2],
      yRange: [-2, 2],
      level: 1,
      resolution: 20
    });
    const plane = new NumberPlane([-2, 2, 1], [-2, 2, 1], { xLength: 8, yLength: 4 });
    const mapped = plane.plot_implicit_curve((x, y) => x * x + y * y - 1, { resolution: 40 });

    expect(circle.get_contours()).toHaveLength(1);
    expect(circle.get_contours()[0]?.closed).toBe(true);
    expect(circle.getBoundingBox().width).toBeCloseTo(2, 1);
    expect(circle.get_function()(1, 0)).toBe(0);
    expect(circle.get_x_range()).toEqual([-2, 2]);
    expect(circle.get_y_range()).toEqual([-2, 2]);
    expect(hyperbola.get_contours().length).toBeGreaterThanOrEqual(2);
    expect(level.getBoundingBox().center[0] + level.getBoundingBox().center[1]).toBeCloseTo(1, 1);
    expect(mapped.getBoundingBox().width).toBeCloseTo(4, 1);
    expect(mapped.getBoundingBox().height).toBeCloseTo(2, 1);
  });

  it("supports Manim-style Axes coordinate helpers, labels, scaling, and graph lookup", () => {
    const axes = new Axes([-2, 2, 1], [-1, 1, 1], {
      xLength: 8,
      y_length: 4,
      axisConfig: { stroke: "#aaaaaa", strokeWidth: 3 },
      x_axis_config: { stroke: "#ff0000" },
      yAxisConfig: { stroke: "#00ff00" },
      tick_size: 0.3
    });
    const graph = axes.plot((x) => x / 2, { stroke: "#58c4dd" });
    const labels = axes.get_axis_labels("u", "v");

    expect(axes.coordsToPoint(2, 1)).toEqual([4, 2, 0]);
    expect(axes.c2p([-2, -1, 0])).toEqual([-4, -2, 0]);
    expect(axes.point_to_coords([4, 2, 0])).toEqual([2, 1]);
    expect(axes.get_x_range()).toEqual([-2, 2, 1]);
    expect(axes.get_y_range()).toEqual([-1, 1, 1]);
    expect(axes.get_axes_options().tick_size).toBe(0.3);
    expect(axes.get_x_length()).toBe(8);
    expect(axes.get_y_length()).toBe(4);
    expect(axes.get_axis_config()).toMatchObject({ stroke: "#aaaaaa", strokeWidth: 3 });
    expect(axes.get_x_axis_config()).toMatchObject({ stroke: "#ff0000", strokeWidth: 3 });
    expect(axes.get_y_axis_config()).toMatchObject({ stroke: "#00ff00", strokeWidth: 3 });
    expect(axes.get_x_values()).toEqual([-2, -1, 0, 1, 2]);
    expect(axes.get_y_values()).toEqual([-1, 0, 1]);
    expect(axes.get_tick_size()).toBe(0.3);
    expect(axes.get_x_unit_size()).toBe(2);
    expect(axes.get_y_unit_size()).toBe(2);
    expect(axes.get_x_axis().stroke).toBe("#ff0000");
    expect(axes.get_y_axis().stroke).toBe("#00ff00");
    expect(axes.get_axis(0).stroke).toBe("#ff0000");
    expect(axes.get_x_ticks([-1, 0, 1]).submobjects).toHaveLength(2);
    expect(axes.get_y_ticks([-1, 0, 1]).submobjects).toHaveLength(2);
    expect(axes.get_ticks([-1, 0, 1], [-1, 1]).submobjects).toHaveLength(4);
    expect(axes.get_x_tick(1).getBoundingBox().height).toBeCloseTo(0.3);
    expect(axes.get_y_tick(1).getBoundingBox().width).toBeCloseTo(0.3);
    expect(axes.get_x_axis_label_position([1, 0, 0], 0.5)).toEqual([4.5, 0, 0]);
    expect(axes.get_y_axis_label_position([0, 1, 0], 0.5)).toEqual([0, 2.5, 0]);
    expect(labels.submobjects.map((mobject) => (mobject as Text).text)).toEqual(["u", "v"]);
    expect(graph.points.at(-1)).toEqual([4, 2, 0]);
    expect(axes.input_to_graph_point(0, graph)[1]).toBeCloseTo(0);
    expect(axes.input_to_graph_coords(2, graph)).toEqual([2, 1]);
    expect(axes.get_graph_point_from_x(2, graph)).toEqual([4, 2, 0]);
    expect(axes.get_y_value(2, graph)).toBe(1);
    expect(axes.get_y_value_from_graph(2, graph)).toBe(1);
    expect(axes.get_x_value([4, 2, 0])).toBe(2);
    expect(axes.get_graph_y_coordinate(2, graph)).toBe(1);
    expect(axes.i2gp(2, graph)).toEqual([4, 2, 0]);
  });

  it("creates common coordinate-system helper mobjects", () => {
    const plane = new NumberPlane([-1, 1, 1], [-1, 1, 1]);
    const graph = plane.plot((x) => x * x);
    const point = plane.inputToGraphPoint(0.5, graph);
    const coords = plane.inputToGraphCoords(0.5, graph);
    const vertical = plane.getVerticalLine(point);
    const horizontal = plane.getHorizontalLine(point);
    const vLine = plane.getVLine(point);
    const hLine = plane.getHLine(point);
    const label = plane.getGraphLabel(graph, "f", 0.5);
    const area = plane.getArea(graph, [-0.5, 0.5]);
    const rectangles = plane.getRiemannRectangles(graph, [-0.5, 0.5], 0.25);
    const secant = plane.getSecantSlopeGroup(0, graph, 0.25);
    const labeledSecant = plane.getSecantSlopeGroup(0, graph, 0.25, { dx_label: "dx", df_label: "df" });
    const tLabel = plane.getTLabel(0.5, graph, "t");
    const derivative = plane.getDerivativeGraph(graph);
    const verticalLines = plane.getVerticalLinesToGraph(graph, [-0.5, 0.5], 3);
    const tangent = new TangentLine(graph, 0, 2);

    expect(point[0]).toBeCloseTo(0.5, 1);
    expect(coords[1]).toBeCloseTo(0.25, 1);
    expect(plane.getGraphPointFromX(0.5, graph)[1]).toBeCloseTo(0.25, 1);
    expect(plane.getYValue(0.5, graph)).toBeCloseTo(0.25, 1);
    expect(plane.getYValueFromGraph(0.5, graph)).toBeCloseTo(0.25, 1);
    expect(plane.getGraphYCoordinate(0.5, graph)).toBeCloseTo(0.25, 1);
    expect(plane.getXValue(point)).toBeCloseTo(0.5, 1);
    expect(vertical.points[0][0]).toBeCloseTo(vertical.points[1][0]);
    expect(horizontal.points[0][1]).toBeCloseTo(horizontal.points[1][1]);
    expect(vLine.points).toEqual(vertical.points);
    expect(hLine.points).toEqual(horizontal.points);
    expect(label.text).toBe("f");
    expect(area.closed).toBe(true);
    expect(area.points.length).toBeGreaterThan(2);
    expect(rectangles.submobjects).toHaveLength(4);
    expect(secant.submobjects).toHaveLength(3);
    expect(secant.secantLine.points).toHaveLength(2);
    expect(secant.dxLine.points).toHaveLength(2);
    expect(secant.dfLine.points).toHaveLength(2);
    expect(labeledSecant.submobjects).toHaveLength(5);
    expect(labeledSecant.dxLabel?.text).toBe("dx");
    expect(labeledSecant.dfLabel?.text).toBe("df");
    expect(tLabel.submobjects).toHaveLength(3);
    expect(plane.slopeOfTangent(0.5, graph)).toBeCloseTo(1, 1);
    expect(plane.angleOfTangent(0.5, graph)).toBeCloseTo(Math.atan(1), 1);
    expect(derivative.points.length).toBe(160);
    expect(verticalLines.submobjects).toHaveLength(3);
    expect(tangent.points).toHaveLength(2);
    expect(plane.getTangentLine(0, graph, 2).points).toHaveLength(2);
  });

  it("keeps graph labels and calculus helpers scale-aware and style-configurable", () => {
    const plane = new NumberPlane([-2, 2, 1], [-1, 3, 1], { xLength: 8, yLength: 8 });
    const graph = plane.plot((x) => x * x);
    const xLabel = plane.getXAxisLabel("x");
    const yLabel = plane.getYAxisLabel("y");
    const labels = plane.getCoordinateLabels({ xValues: [2], yValues: [3], includeOrigin: true, buff: 0.2 });
    const secant = plane.getSecantSlopeGroup(0, graph, 0.5, {
      secant_line_color: "#ff0000",
      dx_line_color: "#00ff00",
      dfLineColor: "#0000ff",
      dx_line_width: 5,
      dfLineWidth: 6,
      dx_label: "dx",
      dfLabel: "df",
      dx_label_color: "#00ff00",
      dfLabelColor: "#0000ff"
    });
    const tLabel = plane.getTLabel(1, graph, "t", {
      triangle_size: 0.2,
      triangle_color: "#ff0000",
      line_color: "#00ff00",
      label_color: "#0000ff",
      font_size: 18,
      line_config: { strokeWidth: 4 }
    });

    expect(xLabel.getCenter()[0]).toBeGreaterThan(4);
    expect(yLabel.getCenter()[1]).toBeGreaterThan(4);
    expect(labels.submobjects[0]?.getCenter()[0]).toBeCloseTo(4);
    expect(labels.submobjects[0]?.getCenter()[1]).toBeLessThan(0);
    expect(labels.submobjects[1]?.getCenter()[0]).toBeLessThan(0);
    expect(labels.submobjects[1]?.getCenter()[1]).toBeCloseTo(6);
    expect(secant.secantLine.stroke).toBe("#ff0000");
    expect(secant.dxLine.stroke).toBe("#00ff00");
    expect(secant.dxLine.strokeWidth).toBe(5);
    expect(secant.dfLine.stroke).toBe("#0000ff");
    expect(secant.dfLine.strokeWidth).toBe(6);
    expect(secant.dxLabel?.color).toBe("#00ff00");
    expect(secant.dfLabel?.color).toBe("#0000ff");
    expect((tLabel.submobjects[0] as { fill?: string }).fill).toBe("#ff0000");
    expect((tLabel.submobjects[1] as Text).color).toBe("#0000ff");
    expect((tLabel.submobjects[2] as { stroke?: string; strokeWidth?: number }).stroke).toBe("#00ff00");
    expect((tLabel.submobjects[2] as { stroke?: string; strokeWidth?: number }).strokeWidth).toBe(4);
  });

  it("creates richer Manim-style Riemann rectangles", () => {
    const plane = new NumberPlane([-1, 2, 1], [-2, 4, 1]);
    const graph = plane.plot((x) => x * x);
    const lower = plane.plot((x) => 1);
    const left = plane.getRiemannRectangles(graph, [0, 1, 0.5], { inputSampleType: "left", colors: ["#ff0000", "#0000ff"] });
    const right = plane.getRiemannRectangles(graph, [0, 1], 0.5, { input_sample_type: "right", width_scale_factor: 0.8 });
    const bounded = plane.getRiemannRectangles(graph, [0, 1], 0.5, { boundedGraph: lower, showSignedArea: true });
    const negative = plane.getRiemannRectangles(plane.plot(() => -2), [0, 1], 0.5);

    expect(left.submobjects).toHaveLength(2);
    expect(left.submobjects[0]?.getBoundingBox().height).toBeCloseTo(0);
    expect(left.submobjects[1]?.getBoundingBox().height).toBeCloseTo(0.25);
    expect((left.submobjects[0] as { fill?: string } | undefined)?.fill).toBe("#ff0000");
    expect(right.submobjects[0]?.getBoundingBox().width).toBeCloseTo(0.4);
    expect(right.submobjects[0]?.getBoundingBox().height).toBeCloseTo(0.25);
    expect(bounded.submobjects[0]?.getBoundingBox().center[1]).toBeCloseTo(0.53125, 2);
    expect(negative.submobjects[0]?.getBoundingBox().center[1]).toBeCloseTo(-1);
  });

  it("creates parametric and polar plot helpers", () => {
    const plane = new NumberPlane();
    const parametric = plane.plotParametricCurve((t) => [t, t * t, 0], [0, 1]);
    const polar = plane.plotPolarGraph(() => 2, [0, Math.PI]);

    expect(parametric.points[0]).toEqual([0, 0, 0]);
    expect(parametric.points.at(-1)?.[1]).toBeCloseTo(1);
    expect(polar.points[0]?.[0]).toBeCloseTo(2);
    expect(polar.points.at(-1)?.[0]).toBeCloseTo(-2);
  });

  it("creates line graphs and horizontal graph guide helpers", () => {
    const plane = new NumberPlane([-1, 3, 1], [-1, 4, 1]);
    const lineGraph = plane.plotLineGraph([0, 1, 2], [1, 3, 2], { stroke: "#ff0000", vertexDotRadius: 0.12, vertexDotStyle: { fill: "#00ff00" } });
    const graph = plane.plot((x) => x * x);
    const horizontalLines = plane.getHorizontalLinesToGraph(graph, [0, 1], 3);
    const noDots = plane.plotLineGraph([0, 1], [0, 1], { addVertexDots: false });

    expect(lineGraph.lineGraph.points).toEqual([
      [0, 1, 0],
      [1, 3, 0],
      [2, 2, 0]
    ]);
    expect(lineGraph.vertexDots.submobjects).toHaveLength(3);
    expect(lineGraph.xValues).toEqual([0, 1, 2]);
    expect(lineGraph.yValues).toEqual([1, 3, 2]);
    expect(lineGraph.lineGraph.stroke).toBe("#ff0000");
    expect(noDots.vertexDots.submobjects).toHaveLength(0);
    expect(horizontalLines.submobjects).toHaveLength(3);
    expect(plane.getGraphXCoordinate(1, graph)).toBeCloseTo(-1, 1);
    expect(plane.getXValueFromGraph(1, graph)).toBeCloseTo(-1, 1);
  });

  it("creates coordinate and axis labels", () => {
    const plane = new NumberPlane([-1, 1, 1], [-1, 1, 1]);
    const labels = plane.getCoordinateLabels({ includeOrigin: false });
    const axisLabels = plane.getAxisLabels("u", "v");
    const xLabel = plane.getXAxisLabel("x");
    const yLabel = plane.getYAxisLabel("y");
    const lines = plane.getLinesToPoint([1, 1, 0]);

    plane.addCoordinates({ xValues: [-1, 0, 1], yValues: [-1, 0, 1], includeOrigin: true });

    expect(plane.getOrigin()).toEqual([0, 0, 0]);
    expect(plane.getAxes().submobjects).toHaveLength(2);
    expect(plane.getAxis(0).range).toEqual([-1, 1, 1]);
    expect(xLabel.text).toBe("x");
    expect(yLabel.text).toBe("y");
    expect(labels.submobjects).toHaveLength(4);
    expect(axisLabels.submobjects.map((label) => (label as { text?: string }).text)).toEqual(["u", "v"]);
    expect(lines.submobjects).toHaveLength(2);
    expect(plane.submobjects.at(-1)?.submobjects).toHaveLength(6);
  });
});

describe("graph and image mobjects", () => {
  it("creates graph vertices and edges", () => {
    const graph = new Graph(["a", "b"], [["a", "b"]], { labels: true });

    expect(graph.vertexMobjects.get("a")).toMatchObject({ text: "a" });
    expect(graph.edgeMobjects).toHaveLength(1);
  });

  it("creates graph set-operation snapshots and materialized graphs", () => {
    const base = new Graph(["a", "b", "c"], [["a", "b"], ["b", "c"]], {
      layout: { a: [0, 0, 0], b: [1, 0, 0], c: [2, 0, 0] }
    });
    const other = new Graph(["b", "c", "d"], [["b", "c"], ["c", "d"]], {
      layout: { b: [10, 0, 0], c: [11, 0, 0], d: [12, 0, 0] }
    });
    const digraph = new DiGraph(["a", "b"], [["a", "b"]], { layout: { a: [0, 0, 0], b: [1, 0, 0] } });
    const otherDirected = new DiGraph(["b", "c"], [["b", "c"]], { layout: { b: [2, 0, 0], c: [3, 0, 0] } });

    expect(base.getUnionSnapshot(other)).toMatchObject({ vertices: ["a", "b", "c", "d"], edges: [["a", "b"], ["b", "c"], ["c", "d"]], directed: false });
    expect(base.getUnionGraph(other)).toMatchObject({ vertices: ["a", "b", "c", "d"], edges: [["a", "b"], ["b", "c"], ["c", "d"]] });
    expect(base.getUnionGraph(other).getVertexPosition("d")).toEqual([12, 0, 0]);

    expect(base.getIntersectionSnapshot(other)).toMatchObject({ vertices: ["b", "c"], edges: [["b", "c"]], directed: false });
    expect(base.getIntersectionGraph(other)).toMatchObject({ vertices: ["b", "c"], edges: [["b", "c"]] });

    expect(base.getDifferenceSnapshot(other)).toMatchObject({ vertices: ["a", "b"], edges: [["a", "b"]], directed: false });
    expect(base.getDifferenceGraph(other)).toMatchObject({ vertices: ["a", "b"], edges: [["a", "b"]] });

    expect(digraph.get_union_snapshot(otherDirected)).toMatchObject({ vertices: ["a", "b", "c"], edges: [["a", "b"], ["b", "c"]], directed: true });
    expect(digraph.get_union_graph(otherDirected)).toBeInstanceOf(DiGraph);
    expect(digraph.get_union_graph(otherDirected).get_edge_tuples()).toEqual([["a", "b"], ["b", "c"]]);
    expect(digraph.get_intersection_graph(otherDirected).get_vertex_ids()).toEqual(["b"]);
    expect(digraph.get_difference_graph(otherDirected).get_edge_tuples()).toEqual([["a", "b"]]);
  });

  it("relabels graphs and compares structural graph equivalence", () => {
    const path = new Graph(["a", "b", "c"], [["a", "b"], ["b", "c"]], {
      layout: { a: [0, 0, 0], b: [1, 0, 0], c: [2, 0, 0] }
    });
    const relabeled = path.getRelabeledGraph({ a: "x", b: "y", c: "z" });
    const sameLabels = new Graph(["a", "b", "c"], [["b", "c"], ["a", "b"]]);
    const differentLabels = new Graph(["x", "y", "z"], [["x", "y"], ["y", "z"]]);
    const triangle = new Graph(["x", "y", "z"], [["x", "y"], ["y", "z"], ["x", "z"]]);
    const directedPath = new DiGraph(["a", "b", "c"], [["a", "b"], ["b", "c"]]);
    const directedRelabeled = new DiGraph([1, 2, 3], [[1, 2], [2, 3]]);
    const reversedDirected = new DiGraph([1, 2, 3], [[2, 1], [3, 2]]);

    expect(path.getRelabeledSnapshot(new Map([["a", "x"], ["b", "y"], ["c", "z"]]))).toMatchObject({
      vertices: ["x", "y", "z"],
      edges: [["x", "y"], ["y", "z"]],
      directed: false
    });
    expect(relabeled).toBeInstanceOf(Graph);
    expect(relabeled.get_vertex_ids()).toEqual(["x", "y", "z"]);
    expect(relabeled.get_edge_tuples()).toEqual([["x", "y"], ["y", "z"]]);
    expect(relabeled.getVertexPosition("z")).toEqual([2, 0, 0]);

    expect(path.getStructureSnapshot()).toMatchObject({
      directed: false,
      vertexCount: 3,
      edgeCount: 2,
      degreeProfile: ["1", "1", "2"]
    });
    expect(path.hasSameStructure(sameLabels)).toBe(true);
    expect(path.hasSameStructure(differentLabels)).toBe(false);
    expect(path.isIsomorphicTo(differentLabels)).toBe(true);
    expect(path.getIsomorphismMapping(differentLabels)).toMatchObject({ a: "x", b: "y", c: "z" });
    expect(path.isIsomorphicTo(triangle)).toBe(false);

    expect(directedPath.is_isomorphic_to(directedRelabeled)).toBe(true);
    expect(directedPath.get_isomorphism_mapping(directedRelabeled)).toMatchObject({ a: 1, b: 2, c: 3 });
    expect(directedPath.is_isomorphic_to(reversedDirected)).toBe(true);
    expect(directedPath.get_structural_signature()).not.toEqual(directedRelabeled.get_structural_signature());
  });

  it("mutates graph vertices, edges, layouts, and labels", () => {
    const graph = new Graph(["a", "b"], [["a", "b"]], {
      labels: { a: new Text("A"), b: "B" },
      layout: "line",
      edgeConfig: { stroke: "#ff0000", strokeWidth: 5 }
    });

    graph.addVertices("c").addEdges(["b", "c"]).changeLayout("grid").removeEdges(["a", "b"]);

    expect(graph.vertices).toEqual(["a", "b", "c"]);
    expect(graph.edges).toEqual([["b", "c"]]);
    expect(graph.getVertices().submobjects).toHaveLength(3);
    expect(graph.getEdges().submobjects).toHaveLength(1);
    expect(graph.getVertexIds()).toEqual(["a", "b", "c"]);
    expect(graph.getVertexCount()).toBe(3);
    expect(graph.hasVertex("c")).toBe(true);
    expect(graph.isDirected()).toBe(false);
    expect(graph.getVertexIndex("b")).toBe(1);
    expect(graph.getEdgeTuples()).toEqual([["b", "c"]]);
    expect(graph.getEdgeCount()).toBe(1);
    expect(graph.hasEdge("b", "c")).toBe(true);
    expect(graph.getEdgeIndex("b", "c")).toBe(0);
    expect(graph.getVertex("a")).toMatchObject({ text: "A" });
    expect(graph.getLabel("a")).toMatchObject({ text: "A" });
    expect(graph.getLabelText("a")).toBe("A");
    expect(graph.getLabels().submobjects).toHaveLength(2);
    expect(graph.getEdge("b", "c")).toBeDefined();
    expect(graph.getVertexMetadata("b")).toMatchObject({ id: "b", index: 1, degree: 1, inDegree: 0, outDegree: 1, neighbors: ["c"], hasLabel: true, labelText: "B" });
    expect(graph.getAllVertexMetadata().map((metadata) => metadata.id)).toEqual(["a", "b", "c"]);
    expect(graph.getEdgeMetadata("b", "c")).toMatchObject({ start: "b", end: "c", index: 0, directed: false });
    expect(graph.getAllEdgeMetadata()).toHaveLength(1);
    expect(graph.getEdgeEndpoints("b", "c")).toEqual(["b", "c"]);
    expect(graph.getIncidentEdges("b")).toEqual([["b", "c"]]);
    expect(graph.getIncidentEdgeMetadata("b")).toHaveLength(1);
    expect(graph.getInducedEdges(["b", "c"])).toEqual([["b", "c"]]);
    expect(graph.getSubgraphSnapshot(["a", "b", "c"])).toMatchObject({ vertices: ["a", "b", "c"], edges: [["b", "c"]], directed: false });
    expect(graph.getSubgraph(["b", "c"])).toMatchObject({ vertices: ["b", "c"], edges: [["b", "c"]] });
    expect(graph.getSubgraph(["b", "c"]).getVertexPosition("c")).toEqual(graph.getVertexPosition("c"));
    expect(graph.getEdgeInducedSubgraph([["b", "c"]])).toMatchObject({ vertices: ["b", "c"], edges: [["b", "c"]] });
    expect(graph.getReachableVertices("b")).toEqual(["c"]);
    expect(graph.hasPath("b", "c")).toBe(true);
    expect(graph.getShortestPath("b", "c")).toEqual(["b", "c"]);
    expect(graph.getDistance("b", "c")).toBe(1);
    expect(graph.getDistanceObject("b")).toMatchObject({ b: 0, c: 1 });
    expect(graph.getDistanceLayers("b")).toEqual([["b"], ["c"]]);
    expect(graph.getEccentricity("b")).toBe(1);
    expect(graph.getAdjacentVertices("b")).toEqual(["c"]);
    expect(graph.getNeighbors("b")).toEqual(["c"]);
    expect(graph.degree("b")).toBe(1);
    expect(graph.getDegree("b")).toBe(1);
    expect(graph.getInDegree("c")).toBe(1);
    expect(graph.getOutDegree("b")).toBe(1);
    expect(graph.getLeafVertices()).toEqual(["b", "c"]);
    expect(graph.getIsolatedVertices()).toEqual(["a"]);
    expect(graph.getConnectedComponents()).toEqual([["a"], ["b", "c"]]);
    expect(graph.isConnected()).toBe(false);
    expect(graph.isTree()).toBe(false);
    expect(graph.isForest()).toBe(true);
    expect(graph.hasCycle()).toBe(false);
    expect(graph.getSpanningTreeEdges("b")).toEqual([["b", "c"]]);
    expect(graph.getAdjacencyList().get("b")).toEqual(["c"]);
    expect(graph.getAdjacencyObject()).toMatchObject({ b: ["c"] });
    expect(graph.getOutgoingEdges("b")).toEqual([["b", "c"]]);
    expect(graph.getIncomingEdges("c")).toEqual([["b", "c"]]);
    expect(graph.getOutgoingNeighbors("b")).toEqual(["c"]);
    expect(graph.getIncomingNeighbors("c")).toEqual(["b"]);
    expect(graph.getNeighboringEdges("c")).toHaveLength(1);
    expect(graph.getVertexPosition("a")).toBeDefined();
    expect(Object.keys(graph.getLayout())).toEqual(["a", "b", "c"]);
    expect(graph.getEdge("b", "c")?.toRenderCommands()[0]).toMatchObject({ type: "path", stroke: "#ff0000", strokeWidth: 5 });
    graph.setVertexColor("b", "#abcdef").setVertexOpacity("b", 0.4).setEdgeColor("b", "c", "#123456").setEdgeOpacity("b", "c", 0.5);
    expect(graph.getVertex("b")?.color).toBe("#abcdef");
    expect(graph.getVertex("b")?.opacity).toBe(0.4);
    expect(graph.getEdge("b", "c")?.color).toBe("#123456");
    expect(graph.getEdge("b", "c")?.opacity).toBe(0.5);

    graph.setVertexPosition("c", [3, 0, 0]);
    expect(graph.getVertexPosition("c")).toEqual([3, 0, 0]);
    graph.setVertexPositions({ d: [4, 0, 0] });
    expect(graph.vertices).toContain("d");

    graph.removeVertices("c");
    expect(graph.vertices).toEqual(["a", "b", "d"]);
    expect(graph.edges).toEqual([]);
  });

  it("exposes Python-Manim snake_case graph aliases", () => {
    const graph = new Graph(["a", "b"], [["a", "b"]], {
      labels: { a: new Text("A"), b: "B" },
      layout: "line",
      edgeConfig: { stroke: "#ff0000", strokeWidth: 5 }
    });

    expect(graph.get_vertices().submobjects).toHaveLength(2);
    expect(graph.get_edges().submobjects).toHaveLength(1);
    expect(graph.get_vertex_ids()).toEqual(["a", "b"]);
    expect(graph.get_vertex_count()).toBe(2);
    expect(graph.has_vertex("a")).toBe(true);
    expect(graph.is_directed()).toBe(false);
    expect(graph.get_vertex_index("b")).toBe(1);
    expect(graph.get_edge_tuples()).toEqual([["a", "b"]]);
    expect(graph.get_edge_count()).toBe(1);
    expect(graph.has_edge("a", "b")).toBe(true);
    expect(graph.get_edge_index("a", "b")).toBe(0);
    expect(graph.get_vertex("a")).toMatchObject({ text: "A" });
    expect(graph.get_edge("a", "b")).toBeDefined();
    expect(graph.get_labels().submobjects).toHaveLength(2);
    expect(graph.get_label("a")).toMatchObject({ text: "A" });
    expect(graph.get_label_text("a")).toBe("A");
    expect(graph.get_vertex_metadata("a")).toMatchObject({ id: "a", index: 0, degree: 1, inDegree: 0, outDegree: 1, neighbors: ["b"], hasLabel: true, labelText: "A" });
    expect(graph.get_all_vertex_metadata().map((metadata) => metadata.id)).toEqual(["a", "b"]);
    expect(graph.get_edge_metadata("a", "b")).toMatchObject({ start: "a", end: "b", index: 0, directed: false });
    expect(graph.get_all_edge_metadata()).toHaveLength(1);
    expect(graph.get_edge_endpoints("a", "b")).toEqual(["a", "b"]);
    expect(graph.get_incident_edges("a")).toEqual([["a", "b"]]);
    expect(graph.get_incident_edge_metadata("a")).toHaveLength(1);
    expect(graph.get_induced_edges(["a", "b"])).toEqual([["a", "b"]]);
    expect(graph.get_subgraph_snapshot(["a", "b"])).toMatchObject({ vertices: ["a", "b"], edges: [["a", "b"]], directed: false });
    expect(graph.get_subgraph(["a", "b"])).toMatchObject({ vertices: ["a", "b"], edges: [["a", "b"]] });
    expect(graph.get_edge_induced_subgraph([["a", "b"]])).toMatchObject({ vertices: ["a", "b"], edges: [["a", "b"]] });
    expect(graph.get_reachable_vertices("a")).toEqual(["b"]);
    expect(graph.has_path("a", "b")).toBe(true);
    expect(graph.get_shortest_path("a", "b")).toEqual(["a", "b"]);
    expect(graph.get_distance("a", "b")).toBe(1);
    expect(graph.get_distance_object("a")).toMatchObject({ a: 0, b: 1 });
    expect(graph.get_distance_layers("a")).toEqual([["a"], ["b"]]);
    expect(graph.get_eccentricity("a")).toBe(1);
    expect(graph.get_vertex_position("a")).toBeDefined();
    expect(Object.keys(graph.get_layout())).toEqual(["a", "b"]);

    graph.add_vertices("c", {
      positions: { c: [2, 1, 0] },
      vertex_config: { c: { color: "#00ff00", radius: 0.18 } }
    });

    expect(graph.vertices).toEqual(["a", "b", "c"]);
    expect(graph.get_vertex("c")).toMatchObject({ color: "#00ff00", radius: 0.18 });
    expect(graph.get_vertex_position("c")).toEqual([2, 1, 0]);

    graph.add_edges(["b", "c"], { edge_config: { "b-c": { stroke: "#123456", stroke_width: 7 } } }).change_layout("grid");

    expect(graph.get_adjacent_vertices("b")).toEqual(["a", "c"]);
    expect(graph.get_neighbors("b")).toEqual(["a", "c"]);
    expect(graph.get_adjacency_list().get("b")).toEqual(["a", "c"]);
    expect(graph.get_adjacency_object()).toMatchObject({ b: ["a", "c"] });
    expect(graph.get_adjacency_matrix()).toEqual([
      [0, 1, 0],
      [1, 0, 1],
      [0, 1, 0]
    ]);
    expect(graph.get_adjacency_row("b")).toEqual([1, 0, 1]);
    expect(graph.get_adjacency_column("c")).toEqual([0, 1, 0]);
    expect(graph.get_edge_list_snapshot()).toMatchObject({
      directed: false,
      vertices: ["a", "b", "c"],
      edges: [["a", "b"], ["b", "c"]],
      adjacencyObject: { a: ["b"], b: ["a", "c"], c: ["b"] },
      adjacencyMatrix: [
        [0, 1, 0],
        [1, 0, 1],
        [0, 1, 0]
      ]
    });
    const adjacencyMatrix = graph.get_adjacency_matrix_mobject();
    const adjacencyTable = graph.get_adjacency_table();
    const edgeListTable = graph.get_edge_list_table();
    expect(adjacencyMatrix).toBeInstanceOf(IntegerMatrix);
    expect(adjacencyMatrix.get_text_grid()).toEqual([["0", "1", "0"], ["1", "0", "1"], ["0", "1", "0"]]);
    expect(adjacencyTable).toBeInstanceOf(Table);
    expect(adjacencyTable.get_row_count()).toBe(4);
    expect(adjacencyTable.get_column_count()).toBe(4);
    expect(adjacencyTable.get_row_texts(1)).toEqual(["", "a", "b", "c"]);
    expect(adjacencyTable.get_column_texts(1)).toEqual(["", "a", "b", "c"]);
    expect(edgeListTable).toBeInstanceOf(Table);
    expect(edgeListTable.get_row_texts(1)).toEqual(["", "i", "start", "end"]);
    expect(edgeListTable.get_row_texts(2)).toEqual(["0", "a", "b", ""]);
    expect(graph.get_degree("b")).toBe(2);
    expect(graph.get_in_degree("b")).toBe(1);
    expect(graph.get_out_degree("b")).toBe(1);
    expect(graph.get_leaf_vertices()).toEqual(["a", "c"]);
    expect(graph.get_isolated_vertices()).toEqual([]);
    expect(graph.get_connected_components()).toEqual([["a", "b", "c"]]);
    expect(graph.is_connected()).toBe(true);
    expect(graph.is_tree()).toBe(true);
    expect(graph.is_forest()).toBe(true);
    expect(graph.has_cycle()).toBe(false);
    expect(graph.get_spanning_tree_edges("a")).toEqual([["a", "b"], ["b", "c"]]);
    expect(graph.get_shortest_path("a", "c")).toEqual(["a", "b", "c"]);
    expect(graph.get_path_edges(["c", "b", "a"])).toEqual([["b", "c"], ["a", "b"]]);
    expect(graph.get_shortest_path_edges("a", "c")).toEqual([["a", "b"], ["b", "c"]]);
    expect(graph.get_path_subgraph(["a", "b", "c"])).toMatchObject({ vertices: ["a", "b", "c"], edges: [["a", "b"], ["b", "c"]] });
    expect(graph.get_shortest_path_subgraph("a", "c")).toMatchObject({ vertices: ["a", "b", "c"], edges: [["a", "b"], ["b", "c"]] });
    expect(graph.get_neighborhood_subgraph("b")).toMatchObject({ vertices: ["a", "c"], edges: [] });
    expect(graph.get_closed_neighborhood_subgraph("b")).toMatchObject({ vertices: ["b", "a", "c"], edges: [["a", "b"], ["b", "c"]] });
    expect(graph.get_distance_layer_subgraph("a", 2)).toMatchObject({ vertices: ["c"], edges: [] });
    expect(graph.get_distance("a", "c")).toBe(2);
    expect(graph.get_distance_layers("a")).toEqual([["a"], ["b"], ["c"]]);
    expect(graph.get_eccentricity("a")).toBe(2);
    expect(graph.get_outgoing_edges("b")).toEqual([["b", "c"]]);
    expect(graph.get_incoming_edges("b")).toEqual([["a", "b"]]);
    expect(graph.get_outgoing_neighbors("b")).toEqual(["c"]);
    expect(graph.get_incoming_neighbors("b")).toEqual(["a"]);
    expect(graph.get_neighboring_edges("b")).toHaveLength(2);
    expect(graph.get_edge("b", "c")?.toRenderCommands()[0]).toMatchObject({ stroke: "#123456", strokeWidth: 7 });
    graph.set_vertex_color("b", "#abcdef").set_vertex_opacity("b", 0.4).set_edge_color("b", "c", "#654321").set_edge_opacity("b", "c", 0.5);
    expect(graph.get_vertex("b")?.color).toBe("#abcdef");
    expect(graph.get_vertex("b")?.opacity).toBe(0.4);
    expect(graph.get_edge("b", "c")?.color).toBe("#654321");
    expect(graph.get_edge("b", "c")?.opacity).toBe(0.5);
    graph.set_path_color(["a", "b", "c"], "#fedcba").set_path_opacity(["a", "b", "c"], 0.25);
    expect(graph.get_vertex("a")?.color).toBe("#fedcba");
    expect(graph.get_vertex("c")?.opacity).toBe(0.25);
    expect(graph.get_edge("a", "b")?.color).toBe("#fedcba");
    expect(graph.get_edge("b", "c")?.opacity).toBe(0.25);

    graph.set_vertex_position("c", [3, 0, 0]).set_vertex_positions({ d: [4, 0, 0] }).remove_edges(["a", "b"]).remove_vertices("c");

    expect(graph.get_vertex_position("d")).toEqual([4, 0, 0]);
    expect(graph.vertices).toEqual(["a", "b", "d"]);
    expect(graph.edges).toEqual([]);
  });

  it("renders directed graphs with arrow edge groups and deterministic random layouts", () => {
    const graph = new Graph([1, 2, 3], [[1, 2]], { layout: "random", seed: 2, vertex_config: { 1: { color: "#123456", radius: 0.2 } }, vertex_radius: 0.11 });
    const same = new Graph([1, 2, 3], [[1, 2]], { layout: "random", seed: 2 });
    const digraph = new DiGraph(["a", "b"], [["a", "b"]], { layout: { a: [0, 0, 0], b: [1, 0, 0] }, edge_config: { "a-b": { stroke: "#00ff00", stroke_width: 6 } } });
    const template = new Square(0.3, { fill: "#abcdef" });
    const customVertices = new Graph(["x", "y"], [["x", "y"]], {
      layout: "line",
      vertex_config: { vertex_mobject: template }
    });
    const factoryVertices = new Graph(["x"], [], {
      vertex_config: { x: { vertex_mobject: (vertex) => new Text(`v:${vertex}`) } }
    });

    expect(graph.getVertex(1)?.getCenter()[0]).toBeCloseTo(same.getVertex(1)?.getCenter()[0] ?? 0);
    expect(graph.getVertex(1)?.getCenter()[1]).toBeCloseTo(same.getVertex(1)?.getCenter()[1] ?? 0);
    expect(graph.getVertex(1)?.color).toBe("#123456");
    expect(graph.getVertex(2)).toMatchObject({ radius: 0.11 });
    expect(digraph.isDirected()).toBe(true);
    expect(digraph.getEdgeMetadata("a", "b")).toMatchObject({ directed: true, start: "a", end: "b" });
    expect(digraph.getInDegree("b")).toBe(1);
    expect(digraph.getOutDegree("a")).toBe(1);
    expect(digraph.get_adjacency_list().get("a")).toEqual(["b"]);
    expect(digraph.get_adjacency_list().get("b")).toEqual([]);
    expect(digraph.get_adjacency_list(false).get("b")).toEqual(["a"]);
    expect(digraph.get_adjacency_matrix()).toEqual([
      [0, 1],
      [0, 0]
    ]);
    expect(digraph.get_adjacency_matrix(false)).toEqual([
      [0, 1],
      [1, 0]
    ]);
    expect(digraph.get_adjacency_column("b")).toEqual([1, 0]);
    expect(digraph.get_edge_list_snapshot()).toMatchObject({
      directed: true,
      vertices: ["a", "b"],
      edges: [["a", "b"]],
      adjacencyObject: { a: ["b"], b: [] },
      adjacencyMatrix: [[0, 1], [0, 0]]
    });
    expect(digraph.get_adjacency_matrix_mob().get_text_grid()).toEqual([["0", "1"], ["0", "0"]]);
    expect(digraph.get_adjacency_table({ include_labels: false }).get_text_grid()).toEqual([["0", "1"], ["0", "0"]]);
    expect(digraph.get_edge_list_table({ include_index: false }).get_row_texts(2)).toEqual(["a", "b", ""]);
    expect(digraph.getReachableVertices("a")).toEqual(["b"]);
    expect(digraph.getReachableVertices("b")).toEqual([]);
    expect(digraph.hasPath("b", "a")).toBe(false);
    expect(digraph.hasPath("b", "a", false)).toBe(true);
    expect(digraph.getShortestPath("a", "b")).toEqual(["a", "b"]);
    expect(digraph.getShortestPath("b", "a")).toBeUndefined();
    expect(digraph.get_path_edges(["b", "a"])).toEqual([]);
    expect(digraph.get_path_edges(["b", "a"], false)).toEqual([["a", "b"]]);
    expect(digraph.get_shortest_path_edges("a", "b")).toEqual([["a", "b"]]);
    expect(digraph.get_shortest_path_edges("b", "a")).toBeUndefined();
    expect(digraph.getSourceVertices()).toEqual(["a"]);
    expect(digraph.getSinkVertices()).toEqual(["b"]);
    expect(digraph.getTopologicalOrder()).toEqual(["a", "b"]);
    expect(digraph.getTopologicalLayers()).toEqual([["a"], ["b"]]);
    expect(digraph.hasCycle()).toBe(false);
    expect(digraph.getDistanceLayers("a")).toEqual([["a"], ["b"]]);
    expect(digraph.getDistanceLayers("b")).toEqual([["b"]]);
    expect(digraph.getEdge("a", "b")?.submobjects).toHaveLength(2);
    expect(digraph.getEdge("a", "b")?.toRenderCommands()[0]).toMatchObject({ type: "path", stroke: "#00ff00", strokeWidth: 6 });
    expect(customVertices.getVertex("x")).toBeInstanceOf(Square);
    expect(customVertices.getVertex("y")).toBeInstanceOf(Square);
    expect(customVertices.getVertex("x")).not.toBe(customVertices.getVertex("y"));
    expect(factoryVertices.getVertex("x")).toMatchObject({ text: "v:x" });
  });

  it("exposes graph algorithm helpers for trees, cycles, DAG layers, and bipartitions", () => {
    const tree = new Graph(["root", "left", "right", "leaf"], [["root", "left"], ["root", "right"], ["left", "leaf"]], { layout: "tree", root_vertex: "root" });
    const cycle = new Graph(["a", "b", "c"], [["a", "b"], ["b", "c"], ["c", "a"]]);
    const evenCycle = new Graph(["a", "b", "c", "d"], [["a", "b"], ["b", "c"], ["c", "d"], ["d", "a"]]);
    const complete = new Graph(["a", "b", "c"], [["a", "b"], ["a", "c"], ["b", "c"]]);
    const dag = new DiGraph(["parse", "typecheck", "emit", "test"], [["parse", "typecheck"], ["typecheck", "emit"], ["typecheck", "test"]]);
    const directedCycle = new DiGraph(["a", "b", "c"], [["a", "b"], ["b", "c"], ["c", "a"]]);
    const sccGraph = new DiGraph(["a", "b", "c", "d", "e"], [["a", "b"], ["b", "a"], ["b", "c"], ["c", "d"], ["d", "c"], ["d", "e"]]);

    expect(tree.isConnected()).toBe(true);
    expect(tree.isTree()).toBe(true);
    expect(tree.isForest()).toBe(true);
    expect(tree.hasCycle()).toBe(false);
    expect(tree.getSpanningTreeEdges("root")).toEqual([["root", "left"], ["root", "right"], ["left", "leaf"]]);
    expect(tree.getDistanceMap("root").get("leaf")).toBe(2);
    expect(tree.getDistanceObject("root")).toMatchObject({ root: 0, left: 1, right: 1, leaf: 2 });
    expect(tree.getDistanceLayers("root")).toEqual([["root"], ["left", "right"], ["leaf"]]);
    expect(tree.getBreadthFirstOrder("root")).toEqual(["root", "left", "right", "leaf"]);
    expect(tree.getBreadthFirstTreeEdges("root")).toEqual([["root", "left"], ["root", "right"], ["left", "leaf"]]);
    expect(tree.getBreadthFirstTraversal("root")).toMatchObject({
      start: "root",
      directed: false,
      order: ["root", "left", "right", "leaf"],
      treeEdges: [["root", "left"], ["root", "right"], ["left", "leaf"]],
      parents: { left: "root", right: "root", leaf: "left" },
      depths: { root: 0, left: 1, right: 1, leaf: 2 }
    });
    expect(tree.getDepthFirstOrder("root")).toEqual(["root", "left", "leaf", "right"]);
    expect(tree.getDepthFirstTreeEdges("root")).toEqual([["root", "left"], ["left", "leaf"], ["root", "right"]]);
    expect(tree.getAllPairsDistanceMatrix()).toEqual([
      [0, 1, 1, 2],
      [1, 0, 2, 1],
      [1, 2, 0, 3],
      [2, 1, 3, 0]
    ]);
    expect(tree.getAllPairsDistanceObject().root).toMatchObject({ root: 0, left: 1, right: 1, leaf: 2 });
    expect(tree.getAllPairsShortestPathObject().right?.leaf).toEqual(["right", "root", "left", "leaf"]);
    expect(tree.getAllPairsSnapshot()).toMatchObject({ directed: false, vertices: ["root", "left", "right", "leaf"] });
    expect(tree.getEccentricity("root")).toBe(2);
    expect(tree.getNeighborhood("root")).toEqual(["left", "right"]);
    expect(tree.getClosedNeighborhood("root")).toEqual(["root", "left", "right"]);
    expect(tree.getDistanceFrontier("root", 2)).toEqual(["leaf"]);
    expect(tree.getDegreeSequence()).toEqual([2, 2, 1, 1]);
    expect(tree.getDegreeSequence(false)).toEqual([1, 1, 2, 2]);
    expect(tree.getGraphDiameter()).toBe(3);
    expect(tree.getGraphRadius()).toBe(2);
    expect(tree.getCenterVertices()).toEqual(["root", "left"]);
    expect(tree.getPeripheralVertices()).toEqual(["right", "leaf"]);
    expect(tree.getEdgeDensity()).toBeCloseTo(0.5);
    expect(tree.isComplete()).toBe(false);
    expect(tree.getMissingEdges()).toEqual([["root", "leaf"], ["left", "right"], ["right", "leaf"]]);
    expect(tree.getComplementEdges()).toEqual([["root", "leaf"], ["left", "right"], ["right", "leaf"]]);
    expect(tree.getComplementSnapshot()).toMatchObject({ vertices: ["root", "left", "right", "leaf"], edges: [["root", "leaf"], ["left", "right"], ["right", "leaf"]], directed: false });
    expect(tree.getComplementGraph()).toMatchObject({ vertices: ["root", "left", "right", "leaf"], edges: [["root", "leaf"], ["left", "right"], ["right", "leaf"]] });
    expect(tree.getComplementGraph().getVertexPosition("root")).toEqual(tree.getVertexPosition("root"));
    expect(tree.isClique(["root", "left"])).toBe(true);
    expect(tree.isClique(["root", "left", "right"])).toBe(false);
    expect(tree.isIndependentSet(["left", "right"])).toBe(true);
    expect(tree.isIndependentSet(["root", "left"])).toBe(false);
    expect(tree.isBipartite()).toBe(true);
    expect(tree.getBipartition()).toEqual([["root", "leaf"], ["left", "right"]]);
    expect(tree.getBipartiteColorObject()).toMatchObject({ root: 0, left: 1, right: 1, leaf: 0 });

    expect(cycle.is_tree()).toBe(false);
    expect(cycle.is_forest()).toBe(false);
    expect(cycle.has_cycle()).toBe(true);
    expect(cycle.is_bipartite()).toBe(false);
    expect(cycle.get_bipartition()).toBeUndefined();
    expect(cycle.get_bipartite_coloring()).toBeUndefined();
    expect(cycle.get_graph_diameter()).toBe(1);
    expect(cycle.get_graph_radius()).toBe(1);
    expect(cycle.get_center_vertices()).toEqual(["a", "b", "c"]);
    expect(cycle.get_peripheral_vertices()).toEqual(["a", "b", "c"]);

    expect(evenCycle.is_bipartite()).toBe(true);
    expect(evenCycle.get_bipartition()).toEqual([["a", "c"], ["b", "d"]]);
    expect(evenCycle.get_bipartite_color_object()).toMatchObject({ a: 0, b: 1, c: 0, d: 1 });

    expect(complete.get_edge_density()).toBe(1);
    expect(complete.is_complete()).toBe(true);
    expect(complete.get_missing_edges()).toEqual([]);
    expect(complete.get_complement_edges()).toEqual([]);
    expect(complete.get_complement_graph().get_edge_count()).toBe(0);
    expect(complete.is_clique(["a", "b", "c"])).toBe(true);
    expect(complete.is_independent_set(["a", "b"])).toBe(false);

    expect(dag.get_source_vertices()).toEqual(["parse"]);
    expect(dag.get_sink_vertices()).toEqual(["emit", "test"]);
    expect(dag.get_topological_order()).toEqual(["parse", "typecheck", "emit", "test"]);
    expect(dag.get_topological_layers()).toEqual([["parse"], ["typecheck"], ["emit", "test"]]);
    expect(dag.get_breadth_first_order("parse")).toEqual(["parse", "typecheck", "emit", "test"]);
    expect(dag.get_breadth_first_tree_edges("parse")).toEqual([["parse", "typecheck"], ["typecheck", "emit"], ["typecheck", "test"]]);
    expect(dag.get_depth_first_order("parse")).toEqual(["parse", "typecheck", "emit", "test"]);
    expect(dag.get_depth_first_tree_edges("parse")).toEqual([["parse", "typecheck"], ["typecheck", "emit"], ["typecheck", "test"]]);
    expect(dag.get_depth_first_traversal("missing").order).toEqual([]);
    expect(dag.get_all_pairs_distance_matrix()).toEqual([
      [0, 1, 2, 2],
      [Infinity, 0, 1, 1],
      [Infinity, Infinity, 0, Infinity],
      [Infinity, Infinity, Infinity, 0]
    ]);
    expect(dag.get_all_pairs_distance_matrix(false)).toEqual([
      [0, 1, 2, 2],
      [1, 0, 1, 1],
      [2, 1, 0, 2],
      [2, 1, 2, 0]
    ]);
    expect(dag.get_all_pairs_shortest_path_object().parse?.emit).toEqual(["parse", "typecheck", "emit"]);
    expect(dag.get_all_pairs_shortest_path_object().emit?.parse).toBeUndefined();
    expect(dag.get_all_pairs_snapshot()).toMatchObject({ directed: true, vertices: ["parse", "typecheck", "emit", "test"] });
    expect(dag.get_strongly_connected_components()).toEqual([["parse"], ["typecheck"], ["emit"], ["test"]]);
    expect(dag.is_strongly_connected()).toBe(false);
    expect(dag.get_weakly_connected_components()).toEqual([["parse", "typecheck", "test", "emit"]]);
    expect(dag.is_weakly_connected()).toBe(true);
    expect(dag.get_condensation_edges()).toEqual([[0, 1], [1, 2], [1, 3]]);
    expect(dag.get_condensation_snapshot()).toMatchObject({
      components: [["parse"], ["typecheck"], ["emit"], ["test"]],
      componentIndexByVertex: { parse: 0, typecheck: 1, emit: 2, test: 3 },
      directed: true
    });
    expect(dag.get_distance_layers("parse")).toEqual([["parse"], ["typecheck"], ["emit", "test"]]);
    expect(dag.get_eccentricity("parse")).toBe(2);
    expect(dag.get_neighborhood("parse", 2)).toEqual(["typecheck", "emit", "test"]);
    expect(dag.get_closed_neighborhood("parse", 1)).toEqual(["parse", "typecheck"]);
    expect(dag.get_distance_frontier("parse", 2)).toEqual(["emit", "test"]);
    expect(dag.get_graph_diameter()).toBeUndefined();
    expect(dag.get_graph_diameter(false)).toBe(2);
    expect(dag.get_graph_radius(false)).toBe(1);
    expect(dag.get_center_vertices(false)).toEqual(["typecheck"]);
    expect(dag.get_peripheral_vertices(false)).toEqual(["parse", "emit", "test"]);
    expect(dag.get_edge_density()).toBeCloseTo(0.25);
    expect(dag.get_missing_edges()).toEqual([
      ["parse", "emit"],
      ["parse", "test"],
      ["typecheck", "parse"],
      ["emit", "parse"],
      ["emit", "typecheck"],
      ["emit", "test"],
      ["test", "parse"],
      ["test", "typecheck"],
      ["test", "emit"]
    ]);
    expect(dag.get_complement_snapshot()).toMatchObject({ directed: true });
    expect(dag.get_complement_graph()).toBeInstanceOf(DiGraph);
    expect(dag.get_complement_graph().get_edge_tuples()).toEqual(dag.get_complement_edges());
    expect(dag.is_clique(["parse", "typecheck"])).toBe(false);
    expect(dag.is_clique(["parse", "typecheck"], false)).toBe(true);
    expect(dag.is_clique(["typecheck", "parse"])).toBe(false);
    expect(dag.is_independent_set(["emit", "test"])).toBe(true);
    expect(dag.has_cycle()).toBe(false);

    expect(directedCycle.hasCycle()).toBe(true);
    expect(directedCycle.getTopologicalOrder()).toBeUndefined();
    expect(directedCycle.getTopologicalLayers()).toBeUndefined();
    expect(directedCycle.getStronglyConnectedComponents()).toEqual([["a", "b", "c"]]);
    expect(directedCycle.isStronglyConnected()).toBe(true);
    expect(directedCycle.getCondensationEdges()).toEqual([]);

    expect(sccGraph.getStronglyConnectedComponents()).toEqual([["a", "b"], ["c", "d"], ["e"]]);
    expect(sccGraph.getCondensationEdges()).toEqual([[0, 1], [1, 2]]);
    expect(sccGraph.getCondensationSnapshot()).toMatchObject({
      components: [["a", "b"], ["c", "d"], ["e"]],
      componentIndexByVertex: { a: 0, b: 0, c: 1, d: 1, e: 2 }
    });
    expect(sccGraph.isStronglyConnected()).toBe(false);
  });

  it("supports tree and partite graph layouts with scale options", () => {
    const tree = new Graph(["root", "left", "right", "leaf"], [["root", "left"], ["root", "right"], ["left", "leaf"]], {
      layout: "tree",
      root_vertex: "root",
      layout_scale: [2, 3, 1]
    });
    const partite = new Graph(["a", "b", "c", "d"], [], {
      layout: "partite",
      partitions: [["a", "b"], ["c"], ["d"]],
      layoutScale: 2
    });

    expect(tree.get_vertex_position("root")).toEqual([0, 0, 0]);
    expect(tree.get_vertex_position("left")?.[1]).toBe(-3);
    expect(tree.get_vertex_position("leaf")?.[1]).toBe(-6);
    expect(tree.get_vertex_position("right")?.[0]).toBe(1);

    tree.add_vertices("extra");
    expect(tree.get_vertex_position("extra")).toBeDefined();

    expect(partite.get_vertex_position("a")).toEqual([-2, 1, 0]);
    expect(partite.get_vertex_position("b")).toEqual([-2, -1, 0]);
    expect(partite.get_vertex_position("c")).toEqual([0, 0, 0]);
    expect(partite.get_vertex_position("d")).toEqual([2, 0, 0]);
  });

  it("emits image render commands", () => {
    const scene = new Scene().add(new ImageMobject("/test.png", 3, 2).rotate(Math.PI / 4).setSmoothing(false));
    const frame = scene.currentFrame();

    expect(frame.commands[0]).toMatchObject({ type: "image", src: "/test.png", width: 3, height: 2, rotation: Math.PI / 4, smoothing: false });
  });

  it("computes rotated image bounds and resampling settings", () => {
    const image = new ImageMobject("/pixels.png", { width: 2, height: 1, smoothing: true }).setResamplingAlgorithm("nearest").rotate(Math.PI / 2);
    const box = image.getBoundingBox();

    expect(image.toRenderCommands()[0]).toMatchObject({ type: "image", smoothing: false });
    expect(box.width).toBeCloseTo(1);
    expect(box.height).toBeCloseTo(2);
  });

  it("exposes image source, sizing, opacity, and resampling helpers", () => {
    const image = new ImageMobject("/photo.jpg", { width: 4, height: 2, pixelWidth: 400, pixelHeight: 200, imageMode: "RGB", invert: true, opacity: 0.5 });

    expect(image.getSource()).toBe("/photo.jpg");
    expect(image.getImageSize()).toEqual([4, 2]);
    expect(image.getImageWidth()).toBe(4);
    expect(image.getImageHeight()).toBe(2);
    expect(image.getPixelWidth()).toBe(400);
    expect(image.getPixelHeight()).toBe(200);
    expect(image.getPixelSize()).toEqual([400, 200]);
    expect(image.getImageMode()).toBe("RGB");
    expect(image.getInvert()).toBe(true);
    expect(image.opacity).toBe(0.5);

    image.setImageWidth(8);
    expect(image.getImageSize()).toEqual([8, 4]);
    image.setImageHeight(2, false);
    expect(image.getImageSize()).toEqual([8, 2]);
    image.setWidth(4);
    expect(image.getImageSize()).toEqual([4, 1]);

    image.setHeight(4, true).setSmoothing(false);

    expect(image.getImageSize()).toEqual([4, 4]);
    expect(image.getSmoothing()).toBe(false);
    expect(image.getResamplingAlgorithm()).toBe("nearest");

    image.setResamplingAlgorithm("lanczos");
    expect(image.getSmoothing()).toBe(true);
    expect(image.getResamplingAlgorithm()).toBe("lanczos");

    image.setPixelSize(1024, 512).setImageMode("L").setShouldInvert(false);
    expect(image.getPixelSize()).toEqual([1024, 512]);
    expect(image.getImageMode()).toBe("L");
    expect(image.getShouldInvert()).toBe(false);

    expect(image.toRenderCommands()[0]).toMatchObject({
      type: "image",
      resamplingAlgorithm: "lanczos",
      imageMode: "L",
      invert: false,
      pixelWidth: 1024,
      pixelHeight: 512
    });
  });

  it("exposes Python-Manim snake_case image aliases", () => {
    const image = new ImageMobject("/photo.jpg", { width: 4, height: 2, pixel_width: 640, pixel_height: 320, image_mode: "RGBA", should_invert: true, opacity: 0.5 });

    expect(image.get_source()).toBe("/photo.jpg");
    expect(image.get_image_size()).toEqual([4, 2]);
    expect(image.get_image_width()).toBe(4);
    expect(image.get_image_height()).toBe(2);
    expect(image.get_pixel_width()).toBe(640);
    expect(image.get_pixel_height()).toBe(320);
    expect(image.get_pixel_size()).toEqual([640, 320]);
    expect(image.get_image_mode()).toBe("RGBA");
    expect(image.get_should_invert()).toBe(true);

    image.set_image_width(8);
    expect(image.get_image_size()).toEqual([8, 4]);
    image.set_image_height(2, false);
    expect(image.get_image_size()).toEqual([8, 2]);
    image.set_image_size(3, 1.5).set_smoothing(false);
    expect(image.get_image_size()).toEqual([3, 1.5]);
    expect(image.get_smoothing()).toBe(false);
    expect(image.get_resampling_algorithm()).toBe("nearest");
    image.set_resampling_algorithm("lanczos");
    expect(image.get_smoothing()).toBe(true);
    expect(image.get_resampling_algorithm()).toBe("lanczos");

    image.set_pixel_size(320, 160).set_image_mode("L").set_should_invert(false).set_invert(true);
    expect(image.get_pixel_size()).toEqual([320, 160]);
    expect(image.get_image_mode()).toBe("L");
    expect(image.get_invert()).toBe(true);
  });

  it("accepts snake_case image constructor resampling and invert options", () => {
    const image = new ImageMobject("/raw.png", {
      width: 2,
      height: 1,
      resampling_algorithm: "box",
      image_mode: "RGB",
      should_invert: true
    });

    expect(image.get_resampling_algorithm()).toBe("box");
    expect(image.get_smoothing()).toBe(true);
    expect(image.toRenderCommands()[0]).toMatchObject({ type: "image", resamplingAlgorithm: "box", imageMode: "RGB", invert: true });
  });
});
