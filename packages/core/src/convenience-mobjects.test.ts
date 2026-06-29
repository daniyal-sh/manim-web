import { describe, expect, it } from "vitest";
import {
  ArrowCircleFilledTip,
  ArrowSquareTip,
  ArrowTip,
  BarChart,
  BackgroundRectangle,
  BraceLabel,
  BraceTex,
  BraceText,
  BulletedList,
  Code,
  Cross,
  Cutout,
  FullScreenRectangle,
  Label,
  LabeledArrow,
  LabeledLine,
  MarkupText,
  Paragraph,
  Rectangle,
  SampleSpace,
  ScreenRectangle,
  Square,
  StealthTip,
  SurroundingRectangle,
  Text,
  Title,
  Triangle,
  Underline
} from "./index.js";

describe("shape matcher and label mobjects", () => {
  it("creates surrounding/background rectangles, underline, cross, and cutout helpers", () => {
    const square = new Square(2);
    const surrounding = new SurroundingRectangle(square, 0.2, { stroke_width: 5 });
    const background = new BackgroundRectangle(square);
    const underline = new Underline(square, 0.1, { stroke_width: 3 });
    const cross = new Cross(square, { stroke_width: 6 });
    const cutout = new Cutout(new Rectangle(3, 2), square);

    expect(surrounding.getBoundingBox().width).toBeCloseTo(2.4);
    expect(surrounding.strokeWidth).toBe(5);
    expect(surrounding.get_target_mobject()).toBe(square);
    expect(surrounding.get_buff()).toBe(0.2);
    expect(background.fill).toBe("#000000");
    expect(background.get_background_color()).toBe("#000000");
    expect(background.getBackgroundOpacity()).toBe(0.75);
    expect(underline.points).toHaveLength(2);
    expect(underline.get_target_mobject()).toBe(square);
    expect(underline.getBuff()).toBe(0.1);
    expect(underline.strokeWidth).toBe(3);
    expect(cross.submobjects).toHaveLength(2);
    expect(cross.get_target_mobject()).toBe(square);
    expect(cross.get_lines()).toHaveLength(2);
    expect(cross.get_descending_line()).toBe(cross.submobjects[0]);
    expect(cross.getAscendingLine()).toBe(cross.submobjects[1]);
    expect(cross.submobjects[0]).toMatchObject({ strokeWidth: 6 });
    expect(cutout.submobjects).toHaveLength(2);
    expect(cutout.get_main_shape()).toBe(cutout.submobjects[0]);
    expect(cutout.get_cutouts()).toEqual([cutout.submobjects[1]]);
  });

  it("creates labels and labeled lines", () => {
    const square = new Square();
    const label = new Label("A", square);
    const labeledLine = new LabeledLine([-1, 0, 0], [1, 0, 0], new Text("x"));
    const labeledArrow = new LabeledArrow([-1, 0, 0], [1, 0, 0], "v");

    expect(label.submobjects[0]).toBeInstanceOf(Text);
    expect(label.get_label().text).toBe("A");
    expect(label.get_target()).toBe(square);
    expect(label.get_direction()).toEqual([0, 1, 0]);
    expect(label.get_buff()).toBe(0.2);
    expect(labeledLine.submobjects).toHaveLength(2);
    expect(labeledLine.getLine().points).toHaveLength(2);
    expect(labeledLine.getLabel().text).toBe("x");
    expect(labeledArrow.getArrow().submobjects).toHaveLength(2);
    expect(labeledArrow.getLabel().text).toBe("v");
  });

  it("exposes Python-Manim aliases for labeled line and arrow helpers", () => {
    const labeledLine = new LabeledLine([-1, 0, 0], [1, 0, 0], "x", { font_size: 18 });
    const labeledArrow = new LabeledArrow([-1, 0, 0], [1, 0, 0], "v", { font_size: 20 });

    expect(labeledLine.get_line().points).toHaveLength(2);
    expect(labeledLine.get_label().text).toBe("x");
    expect(labeledLine.get_label().get_font_size()).toBe(18);
    expect(labeledArrow.get_arrow().submobjects).toHaveLength(2);
    expect(labeledArrow.get_label().text).toBe("v");
    expect(labeledArrow.get_label().get_font_size()).toBe(20);
  });

  it("creates title, screen rectangle, fullscreen rectangle, and bulleted list helpers", () => {
    const title = new Title("Chapter 1");
    const screen = new ScreenRectangle(4);
    const fullscreen = new FullScreenRectangle({ fill: "#000000", opacity: 0.5 });
    const list = new BulletedList("alpha", "beta", "gamma", { fontSize: 30, bullet_radius: 0.05 }).fade_all_but(1);

    expect(title.get_title().text).toBe("Chapter 1");
    expect(title.get_underline()?.points).toHaveLength(2);
    expect(screen.getBoundingBox().height).toBeCloseTo(4);
    expect(screen.getBoundingBox().width).toBeCloseTo(4 * (14.2222222222 / 8));
    expect(screen.get_screen_height()).toBe(4);
    expect(screen.get_aspect_ratio()).toBeCloseTo(14.2222222222 / 8);
    expect(fullscreen.getBoundingBox().width).toBeCloseTo(14.2222222222);
    expect(fullscreen.fill).toBe("#000000");
    expect(list.get_items().map((item) => item.text)).toEqual(["alpha", "beta", "gamma"]);
    expect(list.get_bullets()).toHaveLength(3);
    expect(list.get_items()[1]?.opacity).toBe(1);
    expect(list.get_items()[0]?.opacity).toBeCloseTo(0.25);
  });

  it("accepts Python-Manim font_size aliases in convenience labels", () => {
    const square = new Square();
    const label = new Label("A", square, { font_size: 18 });
    const title = new Title("Chapter 2", { font_size: 32, include_underline: false });
    const list = new BulletedList("alpha", "beta", { font_size: 24, dot_scale_factor: 1.5 });
    const braceLabel = new BraceLabel(square, "side", [0, -1, 0], { font_size: 20 });
    const braceText = new BraceText(square, "text", [0, 1, 0], { font_size: 22 });
    const braceTex = new BraceTex(square, "x^2", [0, -1, 0], { font_size: 24 });

    expect((label.submobjects[0] as Text).get_font_size()).toBe(18);
    expect(title.get_title().get_font_size()).toBe(32);
    expect(title.get_underline()).toBeUndefined();
    expect(list.get_items().map((item) => item.get_font_size())).toEqual([24, 24]);
    expect(list.get_bullets()[0]?.radius).toBeCloseTo(0.12);
    expect(braceLabel.getLabel().get_font_size()).toBe(20);
    expect(braceText.getLabel().get_font_size()).toBe(22);
    expect(braceTex.getLabel().get_font_size()).toBe(24);
  });

  it("creates brace label variants", () => {
    const square = new Square(2);
    const braceLabel = new BraceLabel(square, "side");
    const braceText = new BraceText(square, "text", [0, 1, 0]);
    const braceTex = new BraceTex(square, "x^2");

    expect(braceLabel.getBrace().toRenderCommands()).toHaveLength(1);
    expect(braceLabel.get_brace()).toBe(braceLabel.getBrace());
    expect(braceLabel.getLabel().text).toBe("side");
    expect(braceLabel.get_label()).toBe(braceLabel.getLabel());
    expect(braceText.getLabel().text).toBe("text");
    expect(braceTex.getLabel().text).toBe("x^2");
  });
});

describe("tips, probability, and code mobjects", () => {
  it("creates arrow tip variants and triangle", () => {
    const tip = new ArrowTip({ length: 0.4, width: 0.2, stroke: "#83c167" });
    const stealth = new StealthTip(0.5, 0.3).rotate(Math.PI / 2);
    const circle = new ArrowCircleFilledTip({ length: 0.3, fill: "#ffca28" });
    const square = new ArrowSquareTip({ length: 0.24, stroke: "#58c4dd" });

    expect(tip.points).toHaveLength(3);
    expect(tip.get_tip_point()).toEqual([0, 0, 0]);
    expect(tip.get_base()).toEqual([-0.4, 0, 0]);
    expect(tip.get_length()).toBeCloseTo(0.4);
    expect(tip.get_width()).toBeCloseTo(0.2);
    expect(tip.get_angle()).toBeCloseTo(0);
    expect(tip.fill).toBe("#83c167");
    expect(stealth.points).toHaveLength(4);
    expect(stealth.get_length()).toBeCloseTo(0.5);
    expect(stealth.get_angle()).toBeCloseTo(Math.PI / 2);
    expect(circle.fill).toBe("#ffca28");
    expect(circle.get_tip_point()).toEqual([0, 0, 0]);
    expect(square.points).toHaveLength(4);
    expect(square.get_base()).toEqual([-0.24, 0, 0]);
    expect(new Triangle().points).toHaveLength(3);
  });

  it("divides sample spaces", () => {
    const sampleSpace = new SampleSpace(4, 2).divideVertically([0.25, 0.75], ["#ff0000", "#00ff00"]);

    expect(sampleSpace.parts).toHaveLength(2);
    expect(sampleSpace.getParts()).toHaveLength(2);
    expect(sampleSpace.getPart(1)?.fill).toBe("#ff0000");
    expect(sampleSpace.parts[0]?.getBoundingBox().width).toBeCloseTo(1);
    expect(sampleSpace.getVerticalParts().submobjects).toHaveLength(2);
    expect(sampleSpace.getHorizontalParts().submobjects).toHaveLength(0);

    sampleSpace.setPartColors("#111111", "#222222").addLabels(["A", "B"], { fontSize: 20 });

    expect(sampleSpace.getPart(2)?.fill).toBe("#222222");
    expect(sampleSpace.getLabels().map((label) => label.text)).toEqual(["A", "B"]);
    expect(sampleSpace.getTopBracesAndLabels(["p", "q"]).submobjects).toHaveLength(2);

    sampleSpace.divideHorizontally([1, 3]);

    expect(sampleSpace.getLabels()).toHaveLength(0);
    expect(sampleSpace.getParts()).toHaveLength(2);
    expect(sampleSpace.getPart(1)?.getBoundingBox().height).toBeCloseTo(0.5);
    expect(sampleSpace.getSideBracesAndLabels(["x", "y"]).submobjects).toHaveLength(2);

    const conditional = sampleSpace.dividePartVertically(2, { p_list: [0.2], fill_colors: ["#123456", "#654321"] });

    expect(conditional).toHaveLength(2);
    expect(sampleSpace.getSubparts(2)).toHaveLength(2);
    expect(sampleSpace.getSubpart(2, 1)?.fill).toBe("#123456");
    expect(sampleSpace.getSubpart(2, 1)?.getBoundingBox().width).toBeCloseTo(sampleSpace.getPart(2)!.getBoundingBox().width * 0.2);
    expect(sampleSpace.dividePartHorizontally(2, [0.5, 0.5])).toHaveLength(2);
    expect(sampleSpace.getSubparts()).toHaveLength(2);
    expect(sampleSpace.clearSubdivisions(2).getSubparts()).toHaveLength(0);
  });

  it("exposes Manim-like sample space and bar chart helpers", () => {
    const sampleSpace = new SampleSpace(4, 2).divide_vertically({ p_list: [0.25], colors: ["#ff0000"] });

    expect(sampleSpace.get_background().fill).toBe("#58c4dd");
    expect(sampleSpace.get_division()).toBe("vertical");
    expect(sampleSpace.get_part_count()).toBe(2);
    expect(sampleSpace.get_part_probabilities()).toEqual([0.25, 0.75]);
    expect(sampleSpace.get_part_probability(2)).toBe(0.75);
    expect(sampleSpace.complete_p_list([0.25, 0.25])).toEqual([0.25, 0.25, 0.5]);
    expect(sampleSpace.get_parts()).toHaveLength(2);
    expect(sampleSpace.get_part(1)?.fill).toBe("#ff0000");
    expect(sampleSpace.get_part(1)?.getBoundingBox().width).toBeCloseTo(1);
    expect(sampleSpace.get_part(2)?.getBoundingBox().width).toBeCloseTo(3);
    expect(sampleSpace.get_part_widths()).toEqual([1, 3]);
    expect(sampleSpace.get_part_heights()).toEqual([2, 2]);
    expect(sampleSpace.get_part_centers()).toEqual([
      [-1.5, 0, 0],
      [0.5, 0, 0]
    ]);
    expect(sampleSpace.get_vertical_parts().submobjects).toHaveLength(2);

    sampleSpace.set_part_colors("#111111", "#222222").add_labels(["A", "B"], { font_size: 22, color: "#abcdef" });
    sampleSpace.add_top_braces_and_labels(["25%", "75%"], { font_size: 18, brace_buff: 0.2 }).add_bottom_braces_and_labels(["p", "q"]);

    expect(sampleSpace.get_labels().map((label) => label.text)).toEqual(["A", "B"]);
    expect(sampleSpace.get_label(2)?.text).toBe("B");
    expect(sampleSpace.get_label_texts()).toEqual(["A", "B"]);
    expect(sampleSpace.get_part_by_label("A")).toBe(sampleSpace.get_part(1));
    expect(sampleSpace.get_labels()[0]?.fontSize).toBe(22);
    expect(sampleSpace.get_labels()[0]?.color).toBe("#abcdef");
    expect(sampleSpace.get_brace_label_groups()).toHaveLength(2);
    expect(sampleSpace.clear_brace_label_groups().get_brace_label_groups()).toHaveLength(0);
    sampleSpace.add_top_braces_and_labels(["25%", "75%"]);
    expect(sampleSpace.clear_labels().get_labels()).toHaveLength(0);
    sampleSpace.add_labels(["A", "B"]);
    sampleSpace.set_part_fill(1, "#555555", 0.7).set_part_opacity(2, 0.25).set_part_opacities({ 1: 0.6 });
    expect(sampleSpace.get_part(1)?.fill).toBe("#555555");
    expect(sampleSpace.get_part(1)?.opacity).toBe(0.6);
    expect(sampleSpace.get_part(2)?.opacity).toBe(0.25);

    sampleSpace.divide_horizontal({ pList: [1, 3], fill_colors: ["#333333", "#444444"] });

    expect(sampleSpace.get_division()).toBe("horizontal");
    expect(sampleSpace.get_part_probabilities()).toEqual([0.25, 0.75]);
    expect(sampleSpace.get_horizontal_parts().submobjects).toHaveLength(2);
    expect(sampleSpace.get_part(1)?.fill).toBe("#333333");
    expect(sampleSpace.get_brace_label_groups()).toHaveLength(0);
    sampleSpace.divide_part_vertically(1, { p_list: [0.5], colors: ["#101010", "#202020"] });
    expect(sampleSpace.get_subparts(1)).toHaveLength(2);
    expect(sampleSpace.get_subpart(1, 2)?.fill).toBe("#202020");
    expect(sampleSpace.clear_subdivisions().get_subparts()).toHaveLength(0);

    const rightBraceGroup = sampleSpace.get_top_braces_and_labels(["left", "right"], { label_direction: [1, 0, 0], font_size: 16 });
    const firstBraceLabel = rightBraceGroup.submobjects[0] as BraceLabel;

    expect(firstBraceLabel.getLabel().fontSize).toBe(16);
    expect(firstBraceLabel.getLabel().getCenter()[0]).toBeGreaterThan(firstBraceLabel.getBrace().getCenter()[0]);
    expect(sampleSpace.clear_divisions().get_part_count()).toBe(0);
    expect(sampleSpace.get_division()).toBeNull();

    const chart = new BarChart([2, 4, 1], { maxValue: 4, labels: ["A", "B", "C"], bar_colors: ["#ff0000", "#00ff00"] });

    expect(chart.get_bars().submobjects).toHaveLength(3);
    expect(chart.get_bar_count()).toBe(3);
    expect(chart.get_bar_values()).toEqual([2, 4, 1]);
    expect(chart.get_max_value()).toBe(4);
    expect(chart.get_chart_width()).toBeGreaterThan(0);
    expect(chart.get_chart_height()).toBeGreaterThan(0);
    expect(chart.get_bar(1)?.fill).toBe("#ff0000");
    expect(chart.get_bar(2)?.getBoundingBox().height).toBeCloseTo(1);
    expect(chart.get_bar_widths()).toHaveLength(3);
    expect(chart.get_bar_heights()[1]).toBeCloseTo(1);
    expect(chart.get_bar_centers()).toHaveLength(3);
    expect(chart.get_bar_tops()[1]?.[1]).toBeGreaterThan(chart.get_bar_bottoms()[1]?.[1] ?? 0);
    expect(chart.get_bar_total()).toBe(7);
    expect(chart.get_bar_mean()).toBeCloseTo(7 / 3);
    expect(chart.get_bar_percentages()).toEqual([2 / 7, 4 / 7, 1 / 7]);
    expect(chart.get_cumulative_bar_values()).toEqual([2, 6, 7]);
    expect(chart.get_sorted_bar_indices()).toEqual([2, 1, 3]);
    expect(chart.get_sorted_bar_indices(false)).toEqual([3, 1, 2]);
    expect(chart.get_labels().map((label) => label.text)).toEqual(["A", "B", "C"]);
    expect(chart.get_label_texts()).toEqual(["A", "B", "C"]);
    expect(chart.get_bar_by_label("B")).toBe(chart.get_bar(2));
    expect(chart.get_bar_rank_by_label("B")).toBe(1);

    chart.set_bar_fill(1, "#123456", 0.7).set_bar_opacity(2, 0.4).set_bar_opacities({ 3: 0.2 });
    expect(chart.get_bar(1)?.fill).toBe("#123456");
    expect(chart.get_bar(1)?.opacity).toBe(0.7);
    expect(chart.get_bar(2)?.opacity).toBe(0.4);
    expect(chart.get_bar(3)?.opacity).toBe(0.2);

    chart.set_labels(["X", "Y", "Z"]).add_value_labels((value) => `${value}u`);
    expect(chart.get_label_texts()).toEqual(["X", "Y", "Z"]);
    expect(chart.get_value_label_texts()).toEqual(["2u", "4u", "1u"]);
    expect(chart.remove_value_labels().get_value_labels()).toHaveLength(0);

    chart.change_bar_values([4, 2, 0], 4);

    expect(chart.get_bar(1)?.getBoundingBox().height).toBeCloseTo(1);
    expect(chart.get_bar(2)?.getBoundingBox().height).toBeCloseTo(0.5);
    expect(chart.get_bar(3)?.getBoundingBox().height).toBeCloseTo(0);
  });

  it("creates code blocks with line access", () => {
    const code = new Code("const x = 1;\n\tconsole.log(x);", { showLineNumbers: true, tabWidth: 2 });

    expect(code.lines).toHaveLength(2);
    expect(code.getCode()).toBe("const x = 1;\n\tconsole.log(x);");
    expect(code.getRawLines()[1]).toBe("  console.log(x);");
    expect(code.getBackground().fill).toBe("#1e1e1e");
    expect(code.getLines()).toHaveLength(2);
    expect(code.getLineRange(1, 2).submobjects).toHaveLength(2);
    expect(code.hasLineNumbers()).toBe(true);
    expect(code.getLineNumbers().map((line) => line.text)).toEqual(["1", "2"]);
    expect(code.getLineNumber(2)?.text).toBe("2");
    expect(code.getLine(1).text).toContain("const x");
    expect(code.getLineIndicesByText("const x = 1;")).toEqual([1]);
    expect(code.getLinesByText("const x = 1;").map((line) => line.text)).toEqual(["const x = 1;"]);
    expect(code.hasLineText("missing")).toBe(false);
    expect(code.countLinesContaining("x")).toBe(2);
    expect(code.getLineSpan(2)).toMatchObject({ lineNumber: 2, start: 13, end: 30, text: "  console.log(x);" });

    code
      .setLineColor(1, "#ff0000")
      .setLineColors({ 2: "#00ff00" })
      .highlightLineRange(1, 2, "#123456", 0.4)
      .highlightLineSpan(1, 6, 7, "#ffca28", 0.35)
      .highlightTextSpan("x", 2, "#83c167", 0.3)
      .highlightAllTextSpans("const", "#abcdef", 0.2);

    expect(code.getLine(1).color).toBe("#ff0000");
    expect(code.getLine(2).color).toBe("#00ff00");
    expect(code.getHighlightedLines()).toHaveLength(5);
    expect(code.getHighlightedSpans().map(({ lineNumber, startColumn, endColumn, text }) => ({ lineNumber, startColumn, endColumn, text }))).toEqual([
      { lineNumber: 1, startColumn: 6, endColumn: 7, text: "x" },
      { lineNumber: 2, startColumn: 14, endColumn: 15, text: "x" },
      { lineNumber: 1, startColumn: 0, endColumn: 5, text: "const" }
    ]);
    expect(code.hasHighlight()).toBe(true);
    expect(code.hasHighlight(2)).toBe(true);
    expect(code.countHighlightedLines(true)).toBe(2);
    expect(code.toRenderCommands().some((command) => command.type === "path" && command.fill === "#123456")).toBe(true);
    expect(code.removeHighlights().getHighlightedLines()).toHaveLength(0);
    expect(code.getHighlightedSpans()).toHaveLength(0);
  });

  it("exposes Python-Manim snake_case code aliases", () => {
    const code = new Code("const x = 1;\n\tconsole.log(x);", {
      language: "typescript",
      show_line_numbers: true,
      tab_width: 2,
      font_size: 18,
      line_spacing: 0.5,
      background_color: "#101820",
      text_color: "#eeeeee",
      line_number_color: "#ffca28"
    });

    expect(code.get_code()).toBe(code.getCode());
    expect(code.get_language()).toBe("typescript");
    expect(code.get_font_size()).toBe(18);
    expect(code.get_line_spacing()).toBe(0.5);
    expect(code.get_tab_width()).toBe(2);
    expect(code.get_text_color()).toBe("#eeeeee");
    expect(code.get_line_number_color()).toBe("#ffca28");
    expect(code.get_background_color()).toBe("#101820");
    expect(code.get_raw_lines()).toEqual(code.getRawLines());
    expect(code.get_raw_lines()[1]).toBe("  console.log(x);");
    expect(code.get_background()).toBe(code.getBackground());
    expect(code.get_background().fill).toBe("#101820");
    expect(code.get_lines()).toHaveLength(2);
    expect(code.get_line_count()).toBe(2);
    expect(code.get_number_of_lines()).toBe(2);
    expect(code.get_line_text(2)).toBe("  console.log(x);");
    expect(code.get_line_texts()).toEqual(["const x = 1;", "  console.log(x);"]);
    expect(code.get_line_index_by_text("  console.log(x);")).toBe(2);
    expect(code.get_line_indices_by_text("const x = 1;")).toEqual([1]);
    expect(code.get_line_indices_containing("x")).toEqual([1, 2]);
    expect(code.get_lines_by_text("const x = 1;").map((line) => line.text)).toEqual(["const x = 1;"]);
    expect(code.get_lines_containing("console").map((line) => line.text)).toEqual(["  console.log(x);"]);
    expect(code.has_line_text("const x = 1;")).toBe(true);
    expect(code.count_lines_by_text("const x = 1;")).toBe(1);
    expect(code.count_lines_containing("x")).toBe(2);
    expect(code.get_line_span(2)).toMatchObject({ lineNumber: 2, start: 13, end: 30, text: "  console.log(x);" });
    expect(code.get_line_spans().map(({ lineNumber, start, end, text }) => ({ lineNumber, start, end, text }))).toEqual([
      { lineNumber: 1, start: 0, end: 12, text: "const x = 1;" },
      { lineNumber: 2, start: 13, end: 30, text: "  console.log(x);" }
    ]);
    expect(code.get_line(1).text).toContain("const x");
    expect(code.get_line(1).fontSize).toBe(18);
    expect(code.get_line(1).color).toBe("#eeeeee");
    expect(code.get_line(1).getCenter()[1] - code.get_line(2).getCenter()[1]).toBeCloseTo(0.5);
    expect(code.get_line_range(1, 2).submobjects).toHaveLength(2);
    expect(code.has_line_numbers()).toBe(true);
    expect(code.get_line_numbers().map((line) => line.text)).toEqual(["1", "2"]);
    expect(code.get_line_number(2)?.text).toBe("2");
    expect(code.get_line_number(1)?.color).toBe("#ffca28");
    expect(code.is_showing_line_numbers()).toBe(true);

    code.set_line_color(1, "#ff0000").set_line_colors(["#111111", "#00ff00"]).highlight_line(1, "#123456", 0.2).highlight_line_range(1, 2, "#654321", 0.2);

    expect(code.get_line(1).color).toBe("#111111");
    expect(code.get_line(2).color).toBe("#00ff00");
    expect(code.get_highlighted_lines()).toHaveLength(3);
    expect(code.get_highlighted_line_numbers()).toEqual([1, 1, 2]);
    expect(code.get_unique_highlighted_line_numbers()).toEqual([1, 2]);
    expect(code.has_highlight(2)).toBe(true);
    expect(code.count_highlighted_lines()).toBe(3);
    expect(code.count_highlighted_lines(true)).toBe(2);
    expect(code.remove_highlights().get_highlighted_lines()).toHaveLength(0);
    expect(code.get_highlighted_line_numbers()).toHaveLength(0);

    code.set_line_opacity(1, 0.4).set_line_opacities({ 2: 0.65 });
    code.set_line_number_color(1, "#123123").set_line_number_colors(["#111111", "#222222"]);

    expect(code.get_line(1).opacity).toBe(0.4);
    expect(code.get_line(2).opacity).toBe(0.65);
    expect(code.get_line_number(1)?.color).toBe("#111111");
    expect(code.get_line_number(2)?.color).toBe("#222222");

    code.highlight_lines([1, 2], "#abcdef", 0.2);
    expect(code.get_highlighted_lines()).toHaveLength(2);
    expect(code.get_highlighted_line_numbers()).toEqual([1, 2]);
    code
      .remove_highlights()
      .highlight_line_text("  console.log(x);", "#abcdef", 0.2)
      .highlight_lines_containing("const", "#fedcba", 0.2)
      .highlight_line_span(2, 2, 9, "#123456", 0.3)
      .highlight_text_span("x", 1, "#654321", 0.3)
      .highlight_all_text_spans("x", "#999999", 0.2);
    expect(code.get_highlighted_line_numbers()).toEqual([2, 1]);
    expect(code.get_highlighted_spans().map(({ lineNumber, text }) => ({ lineNumber, text }))).toEqual([
      { lineNumber: 2, text: "console" },
      { lineNumber: 1, text: "x" },
      { lineNumber: 1, text: "x" },
      { lineNumber: 2, text: "x" }
    ]);
  });

  it("creates paragraph and markup text helpers", () => {
    const paragraph = new Paragraph("alpha", "beta", { fontSize: 30, lineSpacing: 0.5 });
    const markup = new MarkupText("<b>x</b> &amp; <i>y</i><br/>z");

    expect(paragraph.getLines().map((line) => line.text)).toEqual(["alpha", "beta"]);
    expect(paragraph.getLine(2).getCenter()[1]).toBeLessThan(paragraph.getLine(1).getCenter()[1]);
    expect(paragraph.setLineSpacing(1).getLine(2).getCenter()[1]).toBeCloseTo(-0.5);
    expect(markup.text).toBe("x & y\nz");
  });
});
