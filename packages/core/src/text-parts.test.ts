import { describe, expect, it } from "vitest";
import { MarkupText, MathTex, MathTexPart, Paragraph, Scene, Tex, Text, TransformMatchingTex } from "./index.js";

describe("text and math token parts", () => {
  it("keeps simple Text as a single render command", () => {
    const scene = new Scene().add(new Text("hello"));

    expect(scene.currentFrame().commands.filter((command) => command.type === "text")).toHaveLength(1);
  });

  it("splits Text lazily for part lookup", () => {
    const text = new Text("abc");
    const part = text.getPartByText("b");

    expect(part?.text).toBe("b");
    expect(text.getTextParts().map((item) => item.text)).toEqual(["a", "b", "c"]);
    expect(text.toRenderCommands().filter((command) => command.type === "text")).toHaveLength(3);
  });

  it("honors isolated substrings when creating parts", () => {
    const text = new Text("alpha + beta", { substringsToIsolate: ["alpha", "beta"], splitBy: "characters" });

    expect(text.getTextParts().map((item) => item.text)).toEqual(["alpha", " + ", "beta"]);
    expect(text.getPartByText("beta")?.text).toBe("beta");
  });

  it("supports common text getters, line splitting, and substring coloring", () => {
    const text = new Text("alpha\nbeta alpha", {
      substringsToIsolate: ["alpha", "beta"],
      splitBy: "characters",
      fontFamily: "serif",
      weight: "700",
      slant: "italic",
      t2c: { beta: "#00ff00" }
    });

    text.setColorByText("alpha", "#ff0000");

    const alphaParts = text.getAllPartsByText("alpha");
    const betaPart = text.getPartByText("beta");
    const command = betaPart?.toRenderCommands()[0];

    expect(text.getText()).toBe("alpha\nbeta alpha");
    expect(text.getLines().map((line) => line.text)).toEqual(["alpha", "beta alpha"]);
    expect(text.getLine(2).text).toBe("beta alpha");
    expect(text.get_line_count()).toBe(2);
    expect(text.get_number_of_lines()).toBe(2);
    expect(text.get_line_range(0, 1).submobjects.map((line) => (line as Text).text)).toEqual(["alpha"]);
    expect(alphaParts).toHaveLength(2);
    expect(alphaParts.every((part) => part.color === "#ff0000")).toBe(true);
    expect(betaPart?.color).toBe("#00ff00");
    expect(command).toMatchObject({ type: "text", fontFamily: "serif", fontWeight: "700", fontStyle: "italic" });
  });

  it("supports snake_case text style options and font-size helpers", () => {
    const text = new Text("styled", { font_size: 30, font_family: "serif", line_spacing: 1.4 });
    const command = text.toRenderCommands()[0];

    expect(text.get_font_size()).toBe(30);
    expect(command).toMatchObject({ type: "text", fontFamily: "serif", lineHeight: 1.4, fontSize: 30 });
    text.set_font_size(24);
    expect(text.getFontSize()).toBe(24);
    expect(text.toRenderCommands()[0]).toMatchObject({ fontSize: 24 });
  });

  it("emits browser-native rich text layout metadata", () => {
    const text = new Text("alpha beta gamma", {
      font_size: 30,
      max_width: 1.6,
      text_align: "left",
      word_wrap: true,
      break_words: true,
      line_spacing: 0.5
    });
    const command = text.toRenderCommands()[0];

    expect(command).toMatchObject({
      type: "text",
      align: "left",
      wordWrap: true,
      breakWords: true,
      wordWrapWidth: 1.6,
      lineHeight: 0.5,
      anchor: [0.5, 0.5]
    });
    expect(text.getBoundingBox().height).toBeGreaterThan(0.4);
    expect(text.set_text_align("right").get_text_align()).toBe("right");
    expect(text.set_max_width(2).get_max_width()).toBe(2);
  });

  it("mutates renderer font metadata with Manim-style helpers", () => {
    const text = new Text("abc", { splitBy: "characters" });

    text.set_font("serif").set_weight("700").set_slant("italic").set_font_size(30);

    const command = text.getPartByText("a")?.toRenderCommands()[0];

    expect(text.get_font()).toBe("serif");
    expect(text.get_font_family()).toBe("serif");
    expect(text.get_weight()).toBe("700");
    expect(text.get_slant()).toBe("italic");
    expect(command).toMatchObject({ type: "text", fontFamily: "serif", fontWeight: "700", fontStyle: "italic", fontSize: 30 });
  });

  it("supports substring part matching and part range coloring aliases", () => {
    const text = new Text("alpha beta gamma", { splitBy: "words" });

    text.setColorByTextMatch("ta", "#123456").setColorByTextRange(0, 1, "#abcdef");

    expect(text.getPartsContainingText("ta").submobjects.map((part) => (part as Text).text)).toEqual(["beta"]);
    expect(text.getTextParts()[0]?.color).toBe("#abcdef");
    expect(text.getPartByText("beta")?.color).toBe("#123456");

    text.setColorByTextMap({ alpha: "#111111", gamma: "#222222" });

    expect(text.getPartByText("alpha")?.color).toBe("#111111");
    expect(text.getPartByText("gamma")?.color).toBe("#222222");
  });

  it("supports text opacity targeting by exact, substring, and part ranges", () => {
    const text = new Text("alpha beta gamma beta", { splitBy: "words" });

    text
      .setOpacityByText("beta", 0.25)
      .setOpacityByTextMatch("gam", 0.5)
      .setOpacityByTextRange(0, 1, 0.75);

    expect(text.getAllPartsByText("beta").every((part) => part.opacity === 0.25)).toBe(true);
    expect(text.getPartsContainingText("gam").submobjects.every((part) => part.opacity === 0.5)).toBe(true);
    expect(text.getTextParts()[0]?.opacity).toBe(0.75);

    text.set_opacity_by_text("alpha", 0.4).set_opacity_by_text_match("eta", 0.6).set_opacity_by_text_range(2, 3, 0.8);

    expect(text.get_part_by_text("alpha")?.opacity).toBe(0.4);
    expect(text.get_all_parts_by_text("beta").map((part) => part.opacity)).toEqual([0.8, 0.6]);
    expect(text.get_text_parts()[2]?.opacity).toBe(0.8);
  });

  it("uses text style maps as automatic substring isolation hints", () => {
    const text = new Text("force equals mass times acceleration", { t2c: { force: "#ff0000", acceleration: "#00ff00" } });

    expect(text.getTextParts().map((part) => part.text)).toEqual(["force", " equals mass times ", "acceleration"]);
    expect(text.getPartByText("force")?.color).toBe("#ff0000");
    expect(text.getPartByText("acceleration")?.color).toBe("#00ff00");
  });

  it("uses text-to-font maps as isolation and font metadata hints", () => {
    const text = new Text("plain code plain", { font_family: "serif", t2f: { code: "monospace" } });
    const parts = text.getTextParts();
    const plainCommand = parts[0]?.toRenderCommands()[0];
    const codeCommand = text.getPartByText("code")?.toRenderCommands()[0];

    expect(parts.map((part) => part.text)).toEqual(["plain ", "code", " plain"]);
    expect(plainCommand).toMatchObject({ type: "text", fontFamily: "serif" });
    expect(codeCommand).toMatchObject({ type: "text", fontFamily: "monospace" });
  });

  it("exposes browser-native MarkupText raw, stripped, and tag metadata helpers", () => {
    const markup = new MarkupText("<span foreground='#ff0000'>alpha</span><br/><b weight='700'>beta</b>&nbsp;gamma");

    expect(markup.get_markup()).toBe("<span foreground='#ff0000'>alpha</span><br/><b weight='700'>beta</b>&nbsp;gamma");
    expect(markup.get_original_text()).toBe(markup.getMarkup());
    expect(markup.get_stripped_text()).toBe("alpha\nbeta gamma");
    expect(markup.get_text()).toBe("alpha\nbeta gamma");
    expect(markup.get_markup_tags()).toEqual([
      { name: "span", start: 0, end: 5, attributes: { foreground: "#ff0000" }, selfClosing: false },
      { name: "br", start: 5, end: 6, attributes: {}, selfClosing: true },
      { name: "b", start: 6, end: 10, attributes: { weight: "700" }, selfClosing: false }
    ]);
    expect(markup.get_tags_by_name("SPAN")[0]?.attributes.foreground).toBe("#ff0000");

    const copied = markup.getMarkupTags();
    copied[0]!.attributes.foreground = "#000000";
    expect(markup.getTagsByName("span")[0]?.attributes.foreground).toBe("#ff0000");

    markup.set_markup("<i>delta</i>");
    expect(markup.get_text()).toBe("delta");
    expect(markup.get_markup_tags()).toEqual([{ name: "i", start: 0, end: 5, attributes: {}, selfClosing: false }]);
  });

  it("applies simple MarkupText tag styles to token parts", () => {
    const markup = new MarkupText(
      "<span foreground='#ff0000' alpha='0.5' font_family='serif'>alpha</span> <i style='italic'>beta</i> <b weight='700'>gamma</b>",
      { split_by: "words" }
    );
    const alpha = markup.getPartByText("alpha")!;
    const beta = markup.getPartByText("beta")!;
    const gamma = markup.getPartByText("gamma")!;

    expect(alpha.color).toBe("#ff0000");
    expect(alpha.opacity).toBe(0.5);
    expect(alpha.toRenderCommands()[0]).toMatchObject({ type: "text", fontFamily: "serif" });
    expect(beta.toRenderCommands()[0]).toMatchObject({ type: "text", fontStyle: "italic" });
    expect(gamma.toRenderCommands()[0]).toMatchObject({ type: "text", fontWeight: "700" });

    markup.set_markup("<span color='#00ff00' opacity='128'>delta</span>");
    expect(markup.getPartByText("delta")?.color).toBe("#00ff00");
    expect(markup.getPartByText("delta")?.opacity).toBeCloseTo(128 / 255);
  });

  it("offers explicit indexed and ranged part helpers as TS equivalents to Manim slices", () => {
    const text = new Text("abc", { splitBy: "characters" });

    expect(text.getPart(0)?.text).toBe("a");
    expect(text.getTextPart(-1)?.text).toBe("c");
    expect(text.getPartRange(1).submobjects.map((part) => (part as Text).text)).toEqual(["b", "c"]);
    expect(text.getTextPartRange(0, 2).submobjects.map((part) => (part as Text).text)).toEqual(["a", "b"]);
    expect(text.indexOfPart(text.getPartByText("b")!)).toBe(1);
    expect(text.indexOfPartByText("c")).toBe(2);
    expect(text.index_of_part_by_text("missing")).toBe(-1);
  });

  it("reports matching text part indices", () => {
    const text = new Text("alpha beta alpha", { substringsToIsolate: ["alpha", "beta"] });

    expect(text.getPartIndicesByText("alpha")).toEqual([0, 4]);
    expect(text.get_part_indices_containing_text("ta")).toEqual([2]);
    expect(text.index_of_part("beta")).toBe(2);
  });

  it("exposes text part counts, joined strings, and character spans", () => {
    const text = new Text("alpha beta alpha", { substringsToIsolate: ["alpha", "beta"] });
    const beta = text.getPartByText("beta")!;

    expect(text.getTextPartCount()).toBe(5);
    expect(text.get_part_count()).toBe(5);
    expect(text.getTextPartTexts()).toEqual(["alpha", " ", "beta", " ", "alpha"]);
    expect(text.get_joined_text_parts(0, 3)).toBe("alpha beta");
    expect(text.has_text_part("beta")).toBe(true);
    expect(text.has_part_by_text("missing")).toBe(false);
    expect(text.countPartsByText("alpha")).toBe(2);
    expect(text.count_text_parts("beta")).toBe(1);
    expect(text.count_parts_containing_text("ta")).toBe(1);
    expect(text.getTextPartSpans().map(({ index, start, end, text }) => ({ index, start, end, text }))).toEqual([
      { index: 0, start: 0, end: 5, text: "alpha" },
      { index: 1, start: 5, end: 6, text: " " },
      { index: 2, start: 6, end: 10, text: "beta" },
      { index: 3, start: 10, end: 11, text: " " },
      { index: 4, start: 11, end: 16, text: "alpha" }
    ]);
    expect(text.getTextPartSpan(beta)?.start).toBe(6);
    expect(text.get_text_part_span(4)?.text).toBe("alpha");
    expect(text.getTextCharacterRange(4, 12).submobjects.map((part) => (part as Text).text)).toEqual(["alpha", " ", "beta", " ", "alpha"]);
    expect(text.get_text_character_range(6, 10).submobjects.map((part) => (part as Text).text)).toEqual(["beta"]);
  });

  it("tokenizes MathTex and exposes the tex string", () => {
    const math = new MathTex("\\frac{x}{2}+y");

    expect(math.getTexString()).toBe("\\frac{x}{2}+y");
    expect(math.getTextParts().map((item) => item.text)).toContain("\\frac");
    expect(math.getPartByText("x")?.text).toBe("x");
    expect(math.getTexPart(0)?.text).toBe("\\frac");
    expect(math.getTexPartRange(1, 4).submobjects.map((part) => (part as Text).text)).toEqual(["{", "x", "}"]);
    expect(math.getTexPart(0)).toBeInstanceOf(MathTexPart);
    expect((math.getTexPart(0) as MathTexPart).get_tex_string()).toBe("\\frac");
  });

  it("renders MathTex as attached browser-native SVG when available", () => {
    const math = new MathTex("\\frac{x}{2}");
    math.set_rendered_svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 40"><text>x</text></svg>`, { source: math.get_tex_string() });

    expect(math.has_rendered_svg()).toBe(true);
    expect(math.get_rendered_svg()).toContain("<svg");
    expect(math.get_rendered_svg_metadata()?.source).toBe("\\frac{x}{2}");
    expect(math.getPartByTex("x")?.text).toBe("x");
    const command = math.toRenderCommands()[0];
    expect(command).toMatchObject({ type: "image", smoothing: true });
    if (command?.type === "image") expect(command.src).toContain("data:image/svg+xml");
  });

  it("supports documented MathTex part opacity, sorting, and stable identity helpers", () => {
    const math = new MathTex("z+x+y+x");
    const same = new MathTex("z+x+y+x");

    math
      .set_opacity_by_tex("x", 0.25)
      .setOpacityByTexMatch("y", 0.5)
      .setOpacityByTexMap({ z: 0.75 })
      .sort_alphabetically();

    expect(math.getAllPartsByTex("x").every((part) => part.opacity === 0.25)).toBe(true);
    expect(math.getAllPartsByTex("y").every((part) => part.opacity === 0.5)).toBe(true);
    expect(math.getAllPartsByTex("z").every((part) => part.opacity === 0.75)).toBe(true);
    expect(math.getTextParts().map((part) => part.text)).toEqual(["+", "+", "+", "x", "x", "y", "z"]);
    expect(math.hash_seed).toBe(same.hashSeed);
    expect(math.hashSeed).toMatch(/^[0-9a-f]{8}$/);
  });

  it("supports MathTex opacity maps and range aliases", () => {
    const math = new MathTex("x+y+x+z");

    math
      .set_opacity_by_tex_map({ x: 0.25, z: 0.5 })
      .set_opacity_by_tex_match("+", 0.4)
      .set_opacity_by_tex_range(0, 1, 0.9);

    expect(math.get_all_parts_by_tex("x").map((part) => part.opacity)).toEqual([0.9, 0.25]);
    expect(math.get_all_parts_by_tex("z").map((part) => part.opacity)).toEqual([0.5]);
    expect(math.get_parts_by_tex("+").submobjects.map((part) => part.opacity)).toEqual([0.4, 0.4, 0.4]);
  });

  it("supports variadic MathTex/Tex construction with arg separators", () => {
    const math = new MathTex("x", "+", "y", { arg_separator: "", tex_to_color_map: { x: "#ff0000" } });
    const spaced = new MathTex("a", "=", "b");
    const tex = new Tex("hello", "world", { argSeparator: "~" });

    expect(math.getTexString()).toBe("x+y");
    expect(math.get_tex_strings()).toEqual(["x", "+", "y"]);
    expect(math.getPartByTex("x")?.color).toBe("#ff0000");
    expect(spaced.getTexString()).toBe("a = b");
    expect(tex.get_tex_string()).toBe("hello~world");
  });

  it("isolates variadic MathTex arguments and tex color-map keys as addressable chunks", () => {
    const math = new MathTex("x^2", "+", "y^2", { arg_separator: "", tex_to_color_map: { "x^2": "#ff0000", "y^2": "#00ff00" } });
    const single = new MathTex("E=mc^2", { tex_to_color_map: { "mc^2": "#58c4dd" } });

    expect(math.getTextParts().map((part) => part.text)).toEqual(["x^2", "+", "y^2"]);
    expect(math.getPartByTex("x^2")?.color).toBe("#ff0000");
    expect(math.getPartByTex("y^2")?.color).toBe("#00ff00");
    expect(single.getTextParts().map((part) => part.text)).toEqual(["E=", "mc^2"]);
    expect(single.getPartByTex("mc^2")?.color).toBe("#58c4dd");
  });

  it("supports tex aliases and tex color maps", () => {
    const math = new MathTex("x+y+x", { tex_to_color_map: { "+": "#999999" } });

    math.setColorByTexToColorMap({ x: "#ff0000", y: "#00ff00" });

    expect(math.getPartByTex("x")?.text).toBe("x");
    expect(math.getPartsByTex("x").submobjects).toHaveLength(2);
    expect(math.getPartsContainingTex("x").submobjects).toHaveLength(2);
    expect(math.getAllPartsByTex("x").every((part) => part.color === "#ff0000")).toBe(true);
    expect(math.getPartByTex("y")?.color).toBe("#00ff00");
    expect(math.getPartByTex("+")?.color).toBe("#999999");

    math.setColorByTexMatch("+", "#333333").setColorByTexMap({ y: "#444444" });

    expect(math.getPartByTex("+")?.color).toBe("#333333");
    expect(math.getPartByTex("y")?.color).toBe("#444444");
  });

  it("reports matching tex part indices", () => {
    const math = new MathTex("x+y+x");

    expect(math.indexOfPartByTex("x")).toBe(0);
    expect(math.getPartIndicesByTex("x")).toEqual([0, 4]);
    expect(math.get_part_indices_containing_tex("+")).toEqual([1, 3]);
    expect(math.index_of_part_by_tex("z")).toBe(-1);
  });

  it("exposes tex part counts, joined strings, and spans", () => {
    const math = new MathTex("x", "+", "y", "+", "x", { arg_separator: "" });

    expect(math.getTexPartCount()).toBe(5);
    expect(math.get_tex_part_texts()).toEqual(["x", "+", "y", "+", "x"]);
    expect(math.getJoinedTexParts(0, 3)).toBe("x+y");
    expect(math.has_part_by_tex("y")).toBe(true);
    expect(math.has_tex_part("z")).toBe(false);
    expect(math.countPartsByTex("x")).toBe(2);
    expect(math.count_tex_parts("+")).toBe(2);
    expect(math.count_parts_containing_tex("+")).toBe(2);
    expect(math.get_tex_part_spans().map(({ index, start, end, text }) => ({ index, start, end, text }))).toEqual([
      { index: 0, start: 0, end: 1, text: "x" },
      { index: 1, start: 1, end: 2, text: "+" },
      { index: 2, start: 2, end: 3, text: "y" },
      { index: 3, start: 3, end: 4, text: "+" },
      { index: 4, start: 4, end: 5, text: "x" }
    ]);
    expect(math.getTexPartSpan(math.getPartByTex("y")!)?.start).toBe(2);
    expect(math.get_tex_character_range(1, 4).submobjects.map((part) => (part as Text).text)).toEqual(["+", "y", "+"]);
  });

  it("exposes Python-Manim snake_case text and tex aliases", () => {
    const text = new Text("alpha beta\nalpha", { substrings_to_isolate: ["alpha", "beta"], splitBy: "characters" });

    expect(text.get_text()).toBe("alpha beta\nalpha");
    text.set_opacity(0.5);

    expect(text.get_lines().map((line) => line.text)).toEqual(["alpha beta", "alpha"]);
    expect(text.get_line(1).opacity).toBe(0.5);
    expect(text.get_part_by_text("beta")?.text).toBe("beta");
    expect(text.get_parts_by_text("alpha").submobjects).toHaveLength(2);
    expect(text.get_parts_containing_text("bet").submobjects).toHaveLength(1);
    expect(text.get_text_parts().map((part) => part.text)).toEqual(["alpha", " ", "beta", "\n", "alpha"]);
    expect(text.get_part(0)?.text).toBe("alpha");
    expect(text.get_text_part(-1)?.text).toBe("alpha");
    expect(text.get_part_range(1, 3).submobjects.map((part) => (part as Text).text)).toEqual([" ", "beta"]);
    expect(text.get_text_part_range(0, 1).submobjects.map((part) => (part as Text).text)).toEqual(["alpha"]);
    expect(text.get_all_parts_by_text("alpha")).toHaveLength(2);
    expect(text.get_part_indices_by_text("alpha")).toEqual([0, 4]);
    expect(text.index_of_part_by_text("beta")).toBe(2);

    text
      .set_color_by_text("alpha", "#ff0000")
      .set_color_by_text_match("bet", "#00ff00")
      .set_color_by_text_to_color_map({ " ": "#111111" })
      .set_color_by_text_map({ "\n": "#222222" })
      .set_color_by_text_range(0, 1, "#333333");

    expect(text.get_part_by_text("alpha")?.color).toBe("#333333");
    expect(text.get_part_by_text("beta")?.color).toBe("#00ff00");
    expect(text.get_part_by_text(" ")?.color).toBe("#111111");
    expect(text.get_part_by_text("\n")?.color).toBe("#222222");
    expect(text.set_text("changed").get_text()).toBe("changed");

    const math = new MathTex("x+y+x", { tex_to_color_map: { "+": "#999999" } });
    expect(math.get_tex_string()).toBe("x+y+x");
    expect(math.get_part_by_tex("x")?.text).toBe("x");
    expect(math.get_tex_part(0)?.text).toBe("x");
    expect(math.get_tex_part_range(1, 3).submobjects.map((part) => (part as Text).text)).toEqual(["+", "y"]);
    expect(math.get_parts_by_tex("x").submobjects).toHaveLength(2);
    expect(math.get_parts_containing_tex("x").submobjects).toHaveLength(2);
    expect(math.get_all_parts_by_tex("x")).toHaveLength(2);
    expect(math.get_part_indices_by_tex("x")).toEqual([0, 4]);
    expect(math.index_of_part_by_tex("y")).toBe(2);

    math
      .set_color_by_tex("x", "#abcdef")
      .set_color_by_tex_match("+", "#123456")
      .set_color_by_tex_to_color_map({ y: "#654321" })
      .set_color_by_tex_map({ x: "#fedcba" });

    expect(math.get_part_by_tex("x")?.color).toBe("#fedcba");
    expect(math.get_part_by_tex("+")?.color).toBe("#123456");
    expect(math.get_part_by_tex("y")?.color).toBe("#654321");
  });

  it("exposes Python-Manim snake_case paragraph aliases", () => {
    const paragraph = new Paragraph("alpha", "beta", "beta gamma", { font_size: 30, line_spacing: 0.5 });

    expect(paragraph.get_line(1).text).toBe("alpha");
    expect(paragraph.get_lines().map((line) => line.text)).toEqual(["alpha", "beta", "beta gamma"]);
    expect(paragraph.get_line(1).get_font_size()).toBe(30);
    expect(paragraph.get_line(2).get_font_size()).toBe(30);
    expect(paragraph.get_line_count()).toBe(3);
    expect(paragraph.get_number_of_lines()).toBe(3);
    expect(paragraph.get_text()).toBe("alpha\nbeta\nbeta gamma");
    expect(paragraph.get_line_texts()).toEqual(["alpha", "beta", "beta gamma"]);
    expect(paragraph.get_line_range(1, 3).submobjects.map((line) => (line as Text).text)).toEqual(["beta", "beta gamma"]);
    expect(paragraph.get_line_by_text("beta")?.text).toBe("beta");
    expect(paragraph.get_lines_by_text("beta")).toHaveLength(1);
    expect(paragraph.get_lines_containing_text("beta")).toHaveLength(2);
    expect(paragraph.has_line_text("alpha")).toBe(true);
    expect(paragraph.count_lines_by_text("beta")).toBe(1);
    expect(paragraph.count_lines_containing_text("beta")).toBe(2);
    expect(paragraph.index_of_line("beta gamma")).toBe(2);
    expect(paragraph.get_line_indices_by_text("beta")).toEqual([1]);
    expect(paragraph.get_line_indices_containing_text("beta")).toEqual([1, 2]);
    expect(paragraph.get_line_spacing()).toBe(0.5);
    expect(paragraph.get_line_span(2)).toMatchObject({ index: 2, start: 6, end: 10, text: "beta" });
    expect(paragraph.get_line_spans().map(({ index, start, end, text }) => ({ index, start, end, text }))).toEqual([
      { index: 1, start: 0, end: 5, text: "alpha" },
      { index: 2, start: 6, end: 10, text: "beta" },
      { index: 3, start: 11, end: 21, text: "beta gamma" }
    ]);

    paragraph
      .set_line_color(2, "#ff0000")
      .set_line_colors(["#111111", "#222222", "#333333"])
      .set_line_opacity(2, 0.25)
      .set_line_opacities([0.1, 0.2, 0.3]);

    expect(paragraph.get_line(1).color).toBe("#111111");
    expect(paragraph.get_line(2).color).toBe("#222222");
    expect(paragraph.get_line(3).color).toBe("#333333");
    expect(paragraph.get_line(1).opacity).toBe(0.1);
    expect(paragraph.get_line(2).opacity).toBe(0.2);
    expect(paragraph.get_line(3).opacity).toBe(0.3);
    expect(paragraph.set_line_spacing(1).get_line(2).getCenter()[1]).toBeCloseTo(0);
    expect(paragraph.getLineSpacing()).toBe(1);
    expect(paragraph.get_line_centers()).toHaveLength(3);
  });

  it("feeds token parts into matching tex transforms", () => {
    const source = new MathTex("x+y");
    const target = new MathTex("x+z");
    const animation = new TransformMatchingTex(source, target);

    expect(animation.animations.length).toBeGreaterThan(0);
  });
});
