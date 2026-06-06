export type TexCompiler = "latex" | "pdflatex" | "xelatex" | "lualatex" | string;
export type TexOutputFormat = ".dvi" | ".pdf" | ".xdv" | string;

export interface TexTemplateOptions {
  texCompiler?: TexCompiler;
  tex_compiler?: TexCompiler;
  outputFormat?: TexOutputFormat;
  output_format?: TexOutputFormat;
  documentclass?: string;
  preamble?: string;
  placeholderText?: string;
  placeholder_text?: string;
  postDocCommands?: string;
  post_doc_commands?: string;
}

export class TexTemplate {
  texCompiler: TexCompiler;
  outputFormat: TexOutputFormat;
  documentclass: string;
  preamble: string;
  placeholderText: string;
  postDocCommands: string;

  constructor(options: TexTemplateOptions = {}) {
    this.texCompiler = options.texCompiler ?? options.tex_compiler ?? "latex";
    this.outputFormat = options.outputFormat ?? options.output_format ?? ".dvi";
    this.documentclass = options.documentclass ?? "\\documentclass[preview]{standalone}";
    this.preamble = options.preamble ?? "";
    this.placeholderText = options.placeholderText ?? options.placeholder_text ?? "YourTextHere";
    this.postDocCommands = options.postDocCommands ?? options.post_doc_commands ?? "";
  }

  get tex_compiler(): TexCompiler { return this.texCompiler; }
  set tex_compiler(value: TexCompiler) { this.texCompiler = value; }
  get output_format(): TexOutputFormat { return this.outputFormat; }
  set output_format(value: TexOutputFormat) { this.outputFormat = value; }
  get placeholder_text(): string { return this.placeholderText; }
  set placeholder_text(value: string) { this.placeholderText = value; }
  get post_doc_commands(): string { return this.postDocCommands; }
  set post_doc_commands(value: string) { this.postDocCommands = value; }

  copy(): TexTemplate {
    return new TexTemplate({
      texCompiler: this.texCompiler,
      outputFormat: this.outputFormat,
      documentclass: this.documentclass,
      preamble: this.preamble,
      placeholderText: this.placeholderText,
      postDocCommands: this.postDocCommands
    });
  }

  addToPreamble(text: string, prepend = false): this {
    this.preamble = appendLine(this.preamble, text, prepend);
    return this;
  }

  add_to_preamble(text: string, prepend = false): this {
    return this.addToPreamble(text, prepend);
  }

  addToDocument(text: string): this {
    this.postDocCommands = appendLine(this.postDocCommands, text, false);
    return this;
  }

  add_to_document(text: string): this {
    return this.addToDocument(text);
  }

  addPackage(pkg: string, options?: string): this {
    const optionText = options ? `[${options}]` : "";
    return this.addToPreamble(`\\usepackage${optionText}{${pkg}}`);
  }

  add_package(pkg: string, options?: string): this {
    return this.addPackage(pkg, options);
  }

  getTexcodeForExpression(expression: string): string {
    return this.getTexcodeForExpressionInEnv(expression, undefined);
  }

  get_texcode_for_expression(expression: string): string {
    return this.getTexcodeForExpression(expression);
  }

  getTexcodeForExpressionInEnv(expression: string, environment = "align*"): string {
    const body = environment ? `\\begin{${environment}}\n${expression}\n\\end{${environment}}` : expression;
    return this.getTexcodeForBody(body);
  }

  get_texcode_for_expression_in_env(expression: string, environment = "align*"): string {
    return this.getTexcodeForExpressionInEnv(expression, environment);
  }

  getTexcodeForBody(body: string): string {
    return [
      this.documentclass,
      this.preamble,
      "\\begin{document}",
      this.postDocCommands,
      body,
      "\\end{document}"
    ].filter((line) => line.length > 0).join("\n");
  }

  get_texcode_for_body(body: string): string {
    return this.getTexcodeForBody(body);
  }
}

export const TexTemplateLibrary = {
  default: new TexTemplate(),
  threeb1b: new TexTemplate({
    preamble: "\\usepackage{amsmath}\n\\usepackage{amssymb}\n\\usepackage{mathrsfs}"
  }),
  ctex: new TexTemplate({
    texCompiler: "xelatex",
    outputFormat: ".xdv",
    preamble: "\\usepackage[UTF8]{ctex}"
  }),
  simple: new TexTemplate({
    documentclass: "\\documentclass{article}",
    preamble: "\\usepackage{amsmath}\n\\usepackage{amssymb}"
  })
} as const;

function appendLine(source: string, text: string, prepend: boolean): string {
  if (source.length === 0) return text;
  return prepend ? `${text}\n${source}` : `${source}\n${text}`;
}
