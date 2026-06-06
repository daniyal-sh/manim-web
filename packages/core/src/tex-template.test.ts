import { describe, expect, it } from "vitest";
import { MathTex, TexTemplate, TexTemplateLibrary } from "./index.js";

describe("TeX templates", () => {
  it("builds Manim-style TeX document source and supports aliases", () => {
    const template = new TexTemplate({ tex_compiler: "xelatex", output_format: ".xdv" })
      .add_package("amsmath")
      .add_to_preamble("\\newcommand{\\R}{\\mathbb{R}}", true)
      .add_to_document("\\boldmath");

    const source = template.get_texcode_for_expression_in_env("x \\in \\R", "align*");

    expect(template.tex_compiler).toBe("xelatex");
    expect(template.output_format).toBe(".xdv");
    expect(source).toContain("\\documentclass[preview]{standalone}");
    expect(source).toContain("\\newcommand{\\R}{\\mathbb{R}}\n\\usepackage{amsmath}");
    expect(source).toContain("\\boldmath");
    expect(source).toContain("\\begin{align*}\nx \\in \\R\n\\end{align*}");
  });

  it("copies templates into MathTex and exposes body plus full source", () => {
    const template = TexTemplateLibrary.simple.copy().add_to_preamble("\\usepackage{cancel}");
    const math = new MathTex("\\cancel{x}", { tex_template: template, tex_environment: "equation*" });
    template.add_to_preamble("\\usepackage{color}");

    expect(math.get_tex_file_body()).toBe("\\begin{equation*}\n\\cancel{x}\n\\end{equation*}");
    expect(math.get_tex_source()).toContain("\\documentclass{article}");
    expect(math.get_tex_source()).toContain("\\usepackage{cancel}");
    expect(math.get_tex_source()).not.toContain("\\usepackage{color}");
    expect(math.get_tex_template().preamble).toContain("\\usepackage{cancel}");
  });
});
