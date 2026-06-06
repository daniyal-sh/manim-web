import { WHITE, type Color } from "./color.js";
import { Group, type BoundingBox, Mobject } from "./mobject.js";
import type { RenderCommand } from "./render-command.js";
import { TexTemplate, TexTemplateLibrary } from "./tex-template.js";
import type { Point3 } from "./vector.js";

export interface TextOptions {
  fontSize?: number;
  font_size?: number;
  color?: Color;
  fontFamily?: string;
  font_family?: string;
  weight?: string | number;
  slant?: "normal" | "italic" | "oblique";
  substringsToIsolate?: readonly string[];
  splitBy?: "none" | "characters" | "words" | "tex";
  split_by?: "none" | "characters" | "words" | "tex";
  disableLigatures?: boolean;
  disable_ligatures?: boolean;
  lineSpacing?: number;
  line_spacing?: number;
  maxWidth?: number;
  max_width?: number;
  align?: TextAlign;
  textAlign?: TextAlign;
  text_align?: TextAlign;
  wordWrap?: boolean;
  word_wrap?: boolean;
  breakWords?: boolean;
  break_words?: boolean;
  t2c?: Record<string, Color>;
  t2f?: Record<string, string>;
  t2s?: Record<string, "normal" | "italic" | "oblique">;
  t2w?: Record<string, string | number>;
  texToColorMap?: Record<string, Color>;
  substrings_to_isolate?: readonly string[];
  tex_to_color_map?: Record<string, Color>;
  argSeparator?: string;
  arg_separator?: string;
}

export type TextSlant = "normal" | "italic" | "oblique";
export type TextAlign = "left" | "center" | "right" | "justify";

export interface RenderedSvgMetadata {
  width?: number;
  height?: number;
  viewBox?: readonly [number, number, number, number];
  source?: string;
}

export interface MarkupTag {
  name: string;
  start: number;
  end: number;
  attributes: Record<string, string>;
  selfClosing: boolean;
}

export interface TextPartSpan {
  index: number;
  start: number;
  end: number;
  text: string;
  part: Text;
}

export class Text extends Mobject {
  readonly parts: Text[] = [];

  constructor(
    public text: string,
    readonly options: TextOptions = {}
  ) {
    super();
    this.color = options.color ?? WHITE;
    const splitBy = textSplitBy(options);
    if (splitBy && splitBy !== "none") this.setSubmobjectsFromTokens(tokenizeText(text, options));
  }

  get fontSize(): number {
    return this.options.fontSize ?? this.options.font_size ?? 48;
  }

  getMaxWidth(): number | undefined {
    return this.options.maxWidth ?? this.options.max_width;
  }

  get_max_width(): number | undefined {
    return this.getMaxWidth();
  }

  setMaxWidth(maxWidth?: number): this {
    if (maxWidth === undefined) {
      delete (this.options as TextOptions).maxWidth;
      delete (this.options as TextOptions).max_width;
    } else {
      (this.options as TextOptions).maxWidth = maxWidth;
      (this.options as TextOptions).max_width = maxWidth;
    }
    return this.retokenizeAfterLayoutOptionChange();
  }

  set_max_width(max_width?: number): this {
    return this.setMaxWidth(max_width);
  }

  getTextAlign(): TextAlign {
    return this.options.align ?? this.options.textAlign ?? this.options.text_align ?? "center";
  }

  get_text_align(): TextAlign {
    return this.getTextAlign();
  }

  setTextAlign(align: TextAlign): this {
    (this.options as TextOptions).align = align;
    (this.options as TextOptions).textAlign = align;
    (this.options as TextOptions).text_align = align;
    return this.retokenizeAfterLayoutOptionChange();
  }

  set_text_align(align: TextAlign): this {
    return this.setTextAlign(align);
  }

  getWordWrap(): boolean {
    return this.options.wordWrap ?? this.options.word_wrap ?? this.getMaxWidth() !== undefined;
  }

  get_word_wrap(): boolean {
    return this.getWordWrap();
  }

  setWordWrap(wordWrap: boolean): this {
    (this.options as TextOptions).wordWrap = wordWrap;
    (this.options as TextOptions).word_wrap = wordWrap;
    return this.retokenizeAfterLayoutOptionChange();
  }

  set_word_wrap(word_wrap: boolean): this {
    return this.setWordWrap(word_wrap);
  }

  getBreakWords(): boolean {
    return this.options.breakWords ?? this.options.break_words ?? false;
  }

  get_break_words(): boolean {
    return this.getBreakWords();
  }

  setBreakWords(breakWords: boolean): this {
    (this.options as TextOptions).breakWords = breakWords;
    (this.options as TextOptions).break_words = breakWords;
    return this.retokenizeAfterLayoutOptionChange();
  }

  set_break_words(break_words: boolean): this {
    return this.setBreakWords(break_words);
  }

  override become(other: Mobject): this {
    super.become(other);
    if (other instanceof Text) {
      this.text = other.text;
      Object.assign(this.options, other.options);
      this.parts.splice(0, this.parts.length, ...this.submobjects.filter((part): part is Text => part instanceof Text));
    }
    return this;
  }

  setText(text: string): this {
    this.text = text;
    this.clear();
    this.parts.length = 0;
    const splitBy = textSplitBy(this.options);
    if (splitBy && splitBy !== "none") this.setSubmobjectsFromTokens(tokenizeText(text, this.options));
    return this;
  }

  set_text(text: string): this {
    return this.setText(text);
  }

  getText(): string {
    return this.text;
  }

  get_text(): string {
    return this.getText();
  }

  setFontSize(fontSize: number): this {
    (this.options as TextOptions).fontSize = fontSize;
    for (const part of this.parts) part.setFontSize(fontSize);
    return this;
  }

  set_font_size(fontSize: number): this {
    return this.setFontSize(fontSize);
  }

  getFontSize(): number {
    return this.fontSize;
  }

  get_font_size(): number {
    return this.getFontSize();
  }

  setFontFamily(fontFamily: string): this {
    (this.options as TextOptions).fontFamily = fontFamily;
    (this.options as TextOptions).font_family = fontFamily;
    for (const part of this.parts) part.setFontFamily(fontFamily);
    return this;
  }

  set_font_family(fontFamily: string): this {
    return this.setFontFamily(fontFamily);
  }

  setFont(fontFamily: string): this {
    return this.setFontFamily(fontFamily);
  }

  set_font(fontFamily: string): this {
    return this.setFont(fontFamily);
  }

  getFontFamily(): string | undefined {
    return this.options.fontFamily ?? this.options.font_family;
  }

  get_font_family(): string | undefined {
    return this.getFontFamily();
  }

  getFont(): string | undefined {
    return this.getFontFamily();
  }

  get_font(): string | undefined {
    return this.getFont();
  }

  setWeight(weight: string | number): this {
    (this.options as TextOptions).weight = weight;
    for (const part of this.parts) part.setWeight(weight);
    return this;
  }

  set_weight(weight: string | number): this {
    return this.setWeight(weight);
  }

  getWeight(): string | number | undefined {
    return this.options.weight;
  }

  get_weight(): string | number | undefined {
    return this.getWeight();
  }

  setSlant(slant: TextSlant): this {
    (this.options as TextOptions).slant = slant;
    for (const part of this.parts) part.setSlant(slant);
    return this;
  }

  set_slant(slant: TextSlant): this {
    return this.setSlant(slant);
  }

  getSlant(): TextSlant | undefined {
    return this.options.slant;
  }

  get_slant(): TextSlant | undefined {
    return this.getSlant();
  }

  getPartByText(text: string): Text | undefined {
    return this.getPartsByText(text).first() as Text | undefined;
  }

  get_part_by_text(text: string): Text | undefined {
    return this.getPartByText(text);
  }

  getPartsByText(text: string): Mobject {
    this.ensureTokenized();
    return this.filterSubmobjects((part) => part instanceof Text && part.text === text);
  }

  get_parts_by_text(text: string): Mobject {
    return this.getPartsByText(text);
  }

  getPartsContainingText(text: string): Mobject {
    this.ensureTokenized();
    return this.filterSubmobjects((part) => part instanceof Text && part.text.includes(text));
  }

  get_parts_containing_text(text: string): Mobject {
    return this.getPartsContainingText(text);
  }

  getTextParts(): Text[] {
    this.ensureTokenized();
    return this.submobjects.filter((part): part is Text => part instanceof Text);
  }

  get_text_parts(): Text[] {
    return this.getTextParts();
  }

  getTextPartCount(): number {
    return this.getTextParts().length;
  }

  get_text_part_count(): number {
    return this.getTextPartCount();
  }

  getPartCount(): number {
    return this.getTextPartCount();
  }

  get_part_count(): number {
    return this.getPartCount();
  }

  getTextPartTexts(): string[] {
    return this.getTextParts().map((part) => part.text);
  }

  get_text_part_texts(): string[] {
    return this.getTextPartTexts();
  }

  getJoinedTextParts(start?: number, end?: number): string {
    return this.getTextParts().slice(start, end).map((part) => part.text).join("");
  }

  get_joined_text_parts(start?: number, end?: number): string {
    return this.getJoinedTextParts(start, end);
  }

  getPart(index: number): Text | undefined {
    return this.getTextParts().at(index);
  }

  get_part(index: number): Text | undefined {
    return this.getPart(index);
  }

  getTextPart(index: number): Text | undefined {
    return this.getPart(index);
  }

  get_text_part(index: number): Text | undefined {
    return this.getTextPart(index);
  }

  getPartRange(start?: number, end?: number): Group {
    return new Group(...this.getTextParts().slice(start, end));
  }

  get_part_range(start?: number, end?: number): Group {
    return this.getPartRange(start, end);
  }

  getTextPartRange(start?: number, end?: number): Group {
    return this.getPartRange(start, end);
  }

  get_text_part_range(start?: number, end?: number): Group {
    return this.getTextPartRange(start, end);
  }

  replaceTextPart(partOrIndex: Text | number | string, replacement: Text | string): this {
    this.ensureTokenized();
    const index = typeof partOrIndex === "number" ? partOrIndex : this.indexOfPart(partOrIndex);
    if (index < 0 || index >= this.parts.length) return this;
    const next = typeof replacement === "string" ? new Text(replacement, { ...this.options, splitBy: "none", color: this.color }) : replacement;
    next.moveTo(this.parts[index]!.getCenter());
    const old = this.parts[index]!;
    this.parts[index] = next;
    const subIndex = this.submobjects.indexOf(old);
    if (subIndex >= 0) this.submobjects[subIndex] = next;
    return this;
  }

  replace_text_part(partOrIndex: Text | number | string, replacement: Text | string): this {
    return this.replaceTextPart(partOrIndex, replacement);
  }

  removeTextPart(partOrIndex: Text | number | string): this {
    this.ensureTokenized();
    const index = typeof partOrIndex === "number" ? partOrIndex : this.indexOfPart(partOrIndex);
    if (index < 0 || index >= this.parts.length) return this;
    const [removed] = this.parts.splice(index, 1);
    if (removed) this.remove(removed);
    return this;
  }

  remove_text_part(partOrIndex: Text | number | string): this {
    return this.removeTextPart(partOrIndex);
  }

  getAllPartsByText(text: string): Text[] {
    return this.getPartsByText(text).submobjects.filter((part): part is Text => part instanceof Text);
  }

  get_all_parts_by_text(text: string): Text[] {
    return this.getAllPartsByText(text);
  }

  hasPartByText(text: string): boolean {
    return this.indexOfPartByText(text) >= 0;
  }

  has_part_by_text(text: string): boolean {
    return this.hasPartByText(text);
  }

  hasTextPart(text: string): boolean {
    return this.hasPartByText(text);
  }

  has_text_part(text: string): boolean {
    return this.hasTextPart(text);
  }

  countPartsByText(text: string): number {
    return this.getAllPartsByText(text).length;
  }

  count_parts_by_text(text: string): number {
    return this.countPartsByText(text);
  }

  countTextParts(text: string): number {
    return this.countPartsByText(text);
  }

  count_text_parts(text: string): number {
    return this.countTextParts(text);
  }

  countPartsContainingText(text: string): number {
    return this.getPartsContainingText(text).submobjects.length;
  }

  count_parts_containing_text(text: string): number {
    return this.countPartsContainingText(text);
  }

  getTextPartSpans(): TextPartSpan[] {
    let cursor = 0;
    return this.getTextParts().map((part, index) => {
      const start = cursor;
      const end = start + part.text.length;
      cursor = end;
      return { index, start, end, text: part.text, part };
    });
  }

  get_text_part_spans(): TextPartSpan[] {
    return this.getTextPartSpans();
  }

  getTextPartSpan(partOrIndex: Text | number): TextPartSpan | undefined {
    const index = typeof partOrIndex === "number" ? partOrIndex : this.indexOfPart(partOrIndex);
    return this.getTextPartSpans().at(index);
  }

  get_text_part_span(partOrIndex: Text | number): TextPartSpan | undefined {
    return this.getTextPartSpan(partOrIndex);
  }

  getTextCharacterRange(start: number, end: number): Group {
    const lower = Math.min(start, end);
    const upper = Math.max(start, end);
    return new Group(...this.getTextPartSpans().filter((span) => span.end > lower && span.start < upper).map((span) => span.part));
  }

  get_text_character_range(start: number, end: number): Group {
    return this.getTextCharacterRange(start, end);
  }

  indexOfPart(part: Text | string): number {
    const parts = this.getTextParts();
    if (typeof part === "string") return parts.findIndex((candidate) => candidate.text === part);
    return parts.findIndex((candidate) => candidate === part || candidate.id === part.id);
  }

  index_of_part(part: Text | string): number {
    return this.indexOfPart(part);
  }

  indexOfPartByText(text: string): number {
    return this.indexOfPart(text);
  }

  index_of_part_by_text(text: string): number {
    return this.indexOfPartByText(text);
  }

  getPartIndicesByText(text: string): number[] {
    return this.getTextParts().flatMap((part, index) => (part.text === text ? [index] : []));
  }

  get_part_indices_by_text(text: string): number[] {
    return this.getPartIndicesByText(text);
  }

  getPartIndicesContainingText(text: string): number[] {
    return this.getTextParts().flatMap((part, index) => (part.text.includes(text) ? [index] : []));
  }

  get_part_indices_containing_text(text: string): number[] {
    return this.getPartIndicesContainingText(text);
  }

  setColorByText(text: string, color: Color): this {
    for (const part of this.getAllPartsByText(text)) part.setColor(color);
    if (this.text === text) this.setColor(color);
    return this;
  }

  set_color_by_text(text: string, color: Color): this {
    return this.setColorByText(text, color);
  }

  setColorByTextMatch(text: string, color: Color): this {
    for (const part of this.getPartsContainingText(text).submobjects) part.setColor(color);
    if (this.text.includes(text)) this.setColor(color);
    return this;
  }

  set_color_by_text_match(text: string, color: Color): this {
    return this.setColorByTextMatch(text, color);
  }

  setColorByTextToColorMap(map: Record<string, Color>): this {
    for (const [text, color] of Object.entries(map)) this.setColorByText(text, color);
    return this;
  }

  set_color_by_text_to_color_map(map: Record<string, Color>): this {
    return this.setColorByTextToColorMap(map);
  }

  setColorByTextMap(map: Record<string, Color>, substringMatch = false): this {
    for (const [text, color] of Object.entries(map)) {
      if (substringMatch) this.setColorByTextMatch(text, color);
      else this.setColorByText(text, color);
    }
    return this;
  }

  set_color_by_text_map(map: Record<string, Color>, substringMatch = false): this {
    return this.setColorByTextMap(map, substringMatch);
  }

  setColorByTextRange(start: number, end: number, color: Color): this {
    this.ensureTokenized();
    this.getTextParts().slice(start, end).forEach((part) => part.setColor(color));
    return this;
  }

  set_color_by_text_range(start: number, end: number, color: Color): this {
    return this.setColorByTextRange(start, end, color);
  }

  setFontByText(text: string, fontFamily: string): this {
    for (const part of this.getAllPartsByText(text)) part.setFontFamily(fontFamily);
    if (this.text === text) this.setFontFamily(fontFamily);
    return this;
  }

  set_font_by_text(text: string, fontFamily: string): this {
    return this.setFontByText(text, fontFamily);
  }

  setFontByTextMatch(text: string, fontFamily: string): this {
    for (const part of this.getPartsContainingText(text).submobjects) if (part instanceof Text) part.setFontFamily(fontFamily);
    if (this.text.includes(text)) this.setFontFamily(fontFamily);
    return this;
  }

  set_font_by_text_match(text: string, fontFamily: string): this {
    return this.setFontByTextMatch(text, fontFamily);
  }

  setWeightByText(text: string, weight: string | number): this {
    for (const part of this.getAllPartsByText(text)) part.setWeight(weight);
    if (this.text === text) this.setWeight(weight);
    return this;
  }

  set_weight_by_text(text: string, weight: string | number): this {
    return this.setWeightByText(text, weight);
  }

  setWeightByTextMatch(text: string, weight: string | number): this {
    for (const part of this.getPartsContainingText(text).submobjects) if (part instanceof Text) part.setWeight(weight);
    if (this.text.includes(text)) this.setWeight(weight);
    return this;
  }

  set_weight_by_text_match(text: string, weight: string | number): this {
    return this.setWeightByTextMatch(text, weight);
  }

  setSlantByText(text: string, slant: TextSlant): this {
    for (const part of this.getAllPartsByText(text)) part.setSlant(slant);
    if (this.text === text) this.setSlant(slant);
    return this;
  }

  set_slant_by_text(text: string, slant: TextSlant): this {
    return this.setSlantByText(text, slant);
  }

  setSlantByTextMatch(text: string, slant: TextSlant): this {
    for (const part of this.getPartsContainingText(text).submobjects) if (part instanceof Text) part.setSlant(slant);
    if (this.text.includes(text)) this.setSlant(slant);
    return this;
  }

  set_slant_by_text_match(text: string, slant: TextSlant): this {
    return this.setSlantByTextMatch(text, slant);
  }

  setOpacityByText(text: string, opacity: number, substringMatch = false): this {
    const parts = substringMatch ? this.getPartsContainingText(text).submobjects : this.getPartsByText(text).submobjects;
    for (const part of parts) part.setOpacity(opacity);
    if (!substringMatch && this.text === text) this.setOpacity(opacity);
    return this;
  }

  set_opacity_by_text(text: string, opacity: number, substring_match = false): this {
    return this.setOpacityByText(text, opacity, substring_match);
  }

  setOpacityByTextMatch(text: string, opacity: number): this {
    return this.setOpacityByText(text, opacity, true);
  }

  set_opacity_by_text_match(text: string, opacity: number): this {
    return this.setOpacityByTextMatch(text, opacity);
  }

  setOpacityByTextMap(map: Record<string, number>, substringMatch = false): this {
    for (const [text, opacity] of Object.entries(map)) this.setOpacityByText(text, opacity, substringMatch);
    return this;
  }

  set_opacity_by_text_map(map: Record<string, number>, substring_match = false): this {
    return this.setOpacityByTextMap(map, substring_match);
  }

  setOpacityByTextRange(start: number, end: number, opacity: number): this {
    this.ensureTokenized();
    this.getTextParts().slice(start, end).forEach((part) => part.setOpacity(opacity));
    return this;
  }

  set_opacity_by_text_range(start: number, end: number, opacity: number): this {
    return this.setOpacityByTextRange(start, end, opacity);
  }

  getLines(): Text[] {
    return this.text.split(/\n/).map((line) => new Text(line, { ...this.options, splitBy: "none", color: this.color }).setOpacity(this.opacity));
  }

  get_lines(): Text[] {
    return this.getLines();
  }

  getLine(index: number): Text {
    return this.getLines()[index - 1]!;
  }

  get_line(index: number): Text {
    return this.getLine(index);
  }

  getLineCount(): number {
    return this.text.split(/\n/).length;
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

  getLineRange(start?: number, end?: number): Group {
    return new Group(...this.getLines().slice(start, end));
  }

  get_line_range(start?: number, end?: number): Group {
    return this.getLineRange(start, end);
  }

  protected ensureTokenized(): void {
    if (this.parts.length === 0) this.setSubmobjectsFromTokens(tokenizeText(this.text, textSplitBy(this.options) ? this.options : { ...this.options, splitBy: "characters" }));
  }

  protected setSubmobjectsFromTokens(tokens: readonly string[]): this {
    this.clear();
    this.parts.length = 0;
    const layout = layoutTextTokens(tokens, this.options, this.fontSize);
    for (const item of layout.items) {
      const partOptions: TextOptions = {
        fontSize: this.fontSize,
        color: this.options.t2c?.[item.token] ?? this.options.texToColorMap?.[item.token] ?? this.options.tex_to_color_map?.[item.token] ?? this.color,
        splitBy: "none"
      };
      const fontFamily = this.options.t2f?.[item.token] ?? this.options.fontFamily ?? this.options.font_family;
      if (fontFamily !== undefined) partOptions.fontFamily = fontFamily;
      const weight = this.options.t2w?.[item.token] ?? this.options.weight;
      if (weight !== undefined) partOptions.weight = weight;
      const slant = this.options.t2s?.[item.token] ?? this.options.slant;
      if (slant !== undefined) partOptions.slant = slant;
      const part = new Text(item.token, partOptions).moveTo([item.x, item.y, 0]);
      this.parts.push(part);
      this.add(part);
    }
    return this;
  }

  override getBoundingBox(): BoundingBox {
    const size = this.getTextLayoutSize();
    const width = size.width * this.scaleFactors[0];
    const height = size.height * this.scaleFactors[1];
    const min: Point3 = [this.position[0] - width / 2, this.position[1] - height / 2, this.position[2]];
    const max: Point3 = [this.position[0] + width / 2, this.position[1] + height / 2, this.position[2]];
    return { min, max, width, height, depth: 0, center: this.position };
  }

  override toRenderCommands(): RenderCommand[] {
    if (this.submobjects.length > 0) return super.toRenderCommands();
    const fontFamily = this.options.fontFamily ?? this.options.font_family;
    const lineSpacing = this.options.lineSpacing ?? this.options.line_spacing;
    const command: RenderCommand = {
      type: "text",
      id: this.id,
      text: this.text,
      position: this.position,
      color: this.color,
      fontSize: this.fontSize * this.scaleFactors[0],
      rotation: this.rotation,
      opacity: this.opacity,
      zIndex: this.zIndex
    };
    if (fontFamily !== undefined) command.fontFamily = fontFamily;
    if (this.options.weight !== undefined) command.fontWeight = this.options.weight;
    if (this.options.slant !== undefined) command.fontStyle = this.options.slant;
    command.align = this.getTextAlign();
    command.wordWrap = this.getWordWrap();
    command.breakWords = this.getBreakWords();
    command.anchor = [0.5, 0.5];
    const size = this.getTextLayoutSize();
    command.width = size.width * this.scaleFactors[0];
    command.height = size.height * this.scaleFactors[1];
    if (this.getMaxWidth() !== undefined) command.wordWrapWidth = this.getMaxWidth()! * this.scaleFactors[0];
    command.lineHeight = (lineSpacing ?? defaultLineSpacing(this.fontSize)) * this.scaleFactors[1];
    return [
      command,
      ...super.toRenderCommands()
    ];
  }

  protected getTextLayoutSize(): { width: number; height: number } {
    return layoutTextBlock(this.text, this.options, this.fontSize);
  }

  private retokenizeAfterLayoutOptionChange(onlyWhenTokenized = true): this {
    if (!onlyWhenTokenized || this.parts.length > 0) {
      const splitBy = textSplitBy(this.options);
      if (splitBy && splitBy !== "none") this.setSubmobjectsFromTokens(tokenizeText(this.text, this.options));
    }
    return this;
  }
}

export interface SingleStringMathTexOptions extends TextOptions {
  shouldCenter?: boolean;
  should_center?: boolean;
  height?: number;
  organizeLeftToRight?: boolean;
  organize_left_to_right?: boolean;
  texEnvironment?: string | null;
  tex_environment?: string | null;
  texTemplate?: TexTemplate;
  tex_template?: TexTemplate;
  strokeWidth?: number;
  stroke_width?: number;
}

export class MathTexPart extends Text {
  texString: string;

  constructor(texString = "", options: TextOptions = {}) {
    super(texString, { ...options, splitBy: "none" });
    this.texString = texString;
  }

  getTexString(): string {
    return this.texString;
  }

  get_tex_string(): string {
    return this.getTexString();
  }

  override setText(text: string): this {
    this.texString = text;
    return super.setText(text);
  }
}

export class SingleStringMathTex extends Text {
  texString: string;
  readonly texEnvironment: string | null;
  readonly texTemplate: TexTemplate;
  private renderedSvg?: string;
  private renderedSvgMetadata?: RenderedSvgMetadata;

  constructor(texString: string, options: SingleStringMathTexOptions = {}) {
    const modified = SingleStringMathTex.modifySpecialStrings(texString);
    super(modified, { ...options, splitBy: textSplitBy(options) ?? "tex" });
    this.texString = modified;
    this.texEnvironment = options.texEnvironment ?? options.tex_environment ?? "align*";
    this.texTemplate = (options.texTemplate ?? options.tex_template ?? TexTemplateLibrary.default).copy();
    if (options.height !== undefined) this.setHeight(options.height);
    if (options.shouldCenter ?? options.should_center ?? true) this.center();
    if (options.organizeLeftToRight ?? options.organize_left_to_right ?? false) {
      this.submobjects.sort((a, b) => a.getCenter()[0] - b.getCenter()[0]);
    }
  }

  static modifySpecialStrings(tex: string): string {
    let modified = tex.trim();
    const lefts = (modified.match(/\\left(?=[()[\]{}|.\\])/g) ?? []).length;
    const rights = (modified.match(/\\right(?=[()[\]{}|.\\])/g) ?? []).length;
    if (lefts !== rights) modified = modified.replaceAll("\\left", "\\big").replaceAll("\\right", "\\big");
    const unescapedLeft = countUnescaped(modified, "{");
    const unescapedRight = countUnescaped(modified, "}");
    if (unescapedRight > unescapedLeft) modified = "{".repeat(unescapedRight - unescapedLeft) + modified;
    if (unescapedLeft > unescapedRight) modified += "}".repeat(unescapedLeft - unescapedRight);
    for (const environment of ["array"]) {
      const hasBegin = modified.includes(`\\begin{${environment}}`);
      const hasEnd = modified.includes(`\\end{${environment}}`);
      if (hasBegin !== hasEnd) return "";
    }
    return modified;
  }

  modifySpecialStrings(tex: string): string {
    return SingleStringMathTex.modifySpecialStrings(tex);
  }

  modify_special_strings(tex: string): string {
    return this.modifySpecialStrings(tex);
  }

  getModifiedExpression(tex = this.texString): string {
    return this.modifySpecialStrings(tex);
  }

  get_modified_expression(tex = this.texString): string {
    return this.getModifiedExpression(tex);
  }

  getTexString(): string {
    return this.texString;
  }

  get_tex_string(): string {
    return this.getTexString();
  }

  getTexFileBody(tex = this.texString): string {
    const content = this.modifySpecialStrings(tex);
    return this.texEnvironment ? `\\begin{${this.texEnvironment}}\n${content}\n\\end{${this.texEnvironment}}` : content;
  }

  get_tex_file_body(tex = this.texString): string {
    return this.getTexFileBody(tex);
  }

  getTexSource(tex = this.texString): string {
    return this.texTemplate.getTexcodeForBody(this.getTexFileBody(tex));
  }

  get_tex_source(tex = this.texString): string {
    return this.getTexSource(tex);
  }

  getTexTemplate(): TexTemplate {
    return this.texTemplate.copy();
  }

  get_tex_template(): TexTemplate {
    return this.getTexTemplate();
  }

  override setText(text: string): this {
    this.texString = this.modifySpecialStrings(text);
    return super.setText(this.texString);
  }

  setRenderedSvg(svg: string, metadata: RenderedSvgMetadata = {}): this {
    this.renderedSvg = svg;
    this.renderedSvgMetadata = { ...metadata };
    return this;
  }

  set_rendered_svg(svg: string, metadata: RenderedSvgMetadata = {}): this {
    return this.setRenderedSvg(svg, metadata);
  }

  getRenderedSvg(): string | undefined {
    return this.renderedSvg;
  }

  get_rendered_svg(): string | undefined {
    return this.getRenderedSvg();
  }

  getRenderedSvgMetadata(): RenderedSvgMetadata | undefined {
    return this.renderedSvgMetadata ? { ...this.renderedSvgMetadata } : undefined;
  }

  get_rendered_svg_metadata(): RenderedSvgMetadata | undefined {
    return this.getRenderedSvgMetadata();
  }

  hasRenderedSvg(): boolean {
    return this.renderedSvg !== undefined;
  }

  has_rendered_svg(): boolean {
    return this.hasRenderedSvg();
  }

  override getBoundingBox(): BoundingBox {
    if (!this.renderedSvg) return super.getBoundingBox();
    const size = renderedSvgSize(this.renderedSvg, this.renderedSvgMetadata, this.fontSize);
    const width = size.width * this.scaleFactors[0];
    const height = size.height * this.scaleFactors[1];
    const min: Point3 = [this.position[0] - width / 2, this.position[1] - height / 2, this.position[2]];
    const max: Point3 = [this.position[0] + width / 2, this.position[1] + height / 2, this.position[2]];
    return { min, max, width, height, depth: 0, center: this.position };
  }

  override toRenderCommands(): RenderCommand[] {
    if (!this.renderedSvg) return super.toRenderCommands();
    const size = renderedSvgSize(this.renderedSvg, this.renderedSvgMetadata, this.fontSize);
    return [{
      type: "image",
      id: this.id,
      src: svgDataUri(this.renderedSvg),
      position: this.position,
      width: size.width * this.scaleFactors[0],
      height: size.height * this.scaleFactors[1],
      rotation: this.rotation,
      opacity: this.opacity,
      zIndex: this.zIndex,
      smoothing: true
    }];
  }

  protected override setSubmobjectsFromTokens(tokens: readonly string[]): this {
    this.clear();
    this.parts.length = 0;
    const totalWidth = estimateTextWidth(this.text, this.fontSize);
    let cursor = -totalWidth / 2;
    for (const token of tokens) {
      const width = estimateTextWidth(token, this.fontSize);
      const partOptions: TextOptions = {
        fontSize: this.fontSize,
        color: this.options.t2c?.[token] ?? this.options.texToColorMap?.[token] ?? this.options.tex_to_color_map?.[token] ?? this.color,
        splitBy: "none"
      };
      const fontFamily = this.options.t2f?.[token] ?? this.options.fontFamily ?? this.options.font_family;
      if (fontFamily !== undefined) partOptions.fontFamily = fontFamily;
      const weight = this.options.t2w?.[token] ?? this.options.weight;
      if (weight !== undefined) partOptions.weight = weight;
      const slant = this.options.t2s?.[token] ?? this.options.slant;
      if (slant !== undefined) partOptions.slant = slant;
      const part = new MathTexPart(token, partOptions).moveTo([cursor + width / 2, 0, 0]);
      cursor += width;
      this.parts.push(part);
      this.add(part);
    }
    return this;
  }
}

export class MathTex extends SingleStringMathTex {
  readonly texStrings: string[];

  constructor(...items: Array<string | TextOptions>);
  constructor(...items: Array<string | TextOptions>) {
    const options = extractTextOptions(items);
    const texStrings = items.filter((item): item is string => typeof item === "string");
    const separator = options.argSeparator ?? options.arg_separator ?? " ";
    const tex = texStrings.join(separator);
    const autoIsolated = texStrings.length > 1 ? texStrings.filter((item) => item.length > 0) : [];
    super(tex, { ...options, substringsToIsolate: [...effectiveIsolatedSubstrings(options), ...autoIsolated], splitBy: textSplitBy(options) ?? "tex" });
    this.texStrings = texStrings;
  }

  getTexString(): string {
    return this.texString;
  }

  get_tex_string(): string {
    return this.getTexString();
  }

  getTexStrings(): string[] {
    return [...this.texStrings];
  }

  get_tex_strings(): string[] {
    return this.getTexStrings();
  }

  getPartByTex(tex: string): Text | undefined {
    return this.getPartByText(tex);
  }

  get_part_by_tex(tex: string): Text | undefined {
    return this.getPartByTex(tex);
  }

  getTexPart(index: number): Text | undefined {
    return this.getTextPart(index);
  }

  get_tex_part(index: number): Text | undefined {
    return this.getTexPart(index);
  }

  getTexPartCount(): number {
    return this.getTextPartCount();
  }

  get_tex_part_count(): number {
    return this.getTexPartCount();
  }

  getTexPartTexts(): string[] {
    return this.getTextPartTexts();
  }

  get_tex_part_texts(): string[] {
    return this.getTexPartTexts();
  }

  getJoinedTexParts(start?: number, end?: number): string {
    return this.getJoinedTextParts(start, end);
  }

  get_joined_tex_parts(start?: number, end?: number): string {
    return this.getJoinedTexParts(start, end);
  }

  getTexPartRange(start?: number, end?: number): Group {
    return this.getTextPartRange(start, end);
  }

  get_tex_part_range(start?: number, end?: number): Group {
    return this.getTexPartRange(start, end);
  }

  replaceTexPart(partOrIndex: Text | number | string, replacement: Text | string): this {
    const next = typeof replacement === "string" ? new MathTexPart(replacement, { ...this.options, splitBy: "none", color: this.color }) : replacement;
    return this.replaceTextPart(partOrIndex, next);
  }

  replace_tex_part(partOrIndex: Text | number | string, replacement: Text | string): this {
    return this.replaceTexPart(partOrIndex, replacement);
  }

  removeTexPart(partOrIndex: Text | number | string): this {
    return this.removeTextPart(partOrIndex);
  }

  remove_tex_part(partOrIndex: Text | number | string): this {
    return this.removeTexPart(partOrIndex);
  }

  getPartsByTex(tex: string): Mobject {
    return this.getPartsByText(tex);
  }

  get_parts_by_tex(tex: string): Mobject {
    return this.getPartsByTex(tex);
  }

  getPartsContainingTex(tex: string): Mobject {
    return this.getPartsContainingText(tex);
  }

  get_parts_containing_tex(tex: string): Mobject {
    return this.getPartsContainingTex(tex);
  }

  getAllPartsByTex(tex: string): Text[] {
    return this.getAllPartsByText(tex);
  }

  get_all_parts_by_tex(tex: string): Text[] {
    return this.getAllPartsByTex(tex);
  }

  hasPartByTex(tex: string): boolean {
    return this.hasPartByText(tex);
  }

  has_part_by_tex(tex: string): boolean {
    return this.hasPartByTex(tex);
  }

  hasTexPart(tex: string): boolean {
    return this.hasPartByTex(tex);
  }

  has_tex_part(tex: string): boolean {
    return this.hasTexPart(tex);
  }

  countPartsByTex(tex: string): number {
    return this.countPartsByText(tex);
  }

  count_parts_by_tex(tex: string): number {
    return this.countPartsByTex(tex);
  }

  countTexParts(tex: string): number {
    return this.countPartsByTex(tex);
  }

  count_tex_parts(tex: string): number {
    return this.countTexParts(tex);
  }

  countPartsContainingTex(tex: string): number {
    return this.countPartsContainingText(tex);
  }

  count_parts_containing_tex(tex: string): number {
    return this.countPartsContainingTex(tex);
  }

  getTexPartSpans(): TextPartSpan[] {
    return this.getTextPartSpans();
  }

  get_tex_part_spans(): TextPartSpan[] {
    return this.getTexPartSpans();
  }

  getTexPartSpan(partOrIndex: Text | number): TextPartSpan | undefined {
    return this.getTextPartSpan(partOrIndex);
  }

  get_tex_part_span(partOrIndex: Text | number): TextPartSpan | undefined {
    return this.getTexPartSpan(partOrIndex);
  }

  getTexCharacterRange(start: number, end: number): Group {
    return this.getTextCharacterRange(start, end);
  }

  get_tex_character_range(start: number, end: number): Group {
    return this.getTexCharacterRange(start, end);
  }

  indexOfPartByTex(tex: string): number {
    return this.indexOfPartByText(tex);
  }

  index_of_part_by_tex(tex: string): number {
    return this.indexOfPartByTex(tex);
  }

  getPartIndicesByTex(tex: string): number[] {
    return this.getPartIndicesByText(tex);
  }

  get_part_indices_by_tex(tex: string): number[] {
    return this.getPartIndicesByTex(tex);
  }

  getPartIndicesContainingTex(tex: string): number[] {
    return this.getPartIndicesContainingText(tex);
  }

  get_part_indices_containing_tex(tex: string): number[] {
    return this.getPartIndicesContainingTex(tex);
  }

  setColorByTex(tex: string, color: Color): this {
    return this.setColorByText(tex, color);
  }

  set_color_by_tex(tex: string, color: Color): this {
    return this.setColorByTex(tex, color);
  }

  setColorByTexMatch(tex: string, color: Color): this {
    return this.setColorByTextMatch(tex, color);
  }

  set_color_by_tex_match(tex: string, color: Color): this {
    return this.setColorByTexMatch(tex, color);
  }

  setColorByTexToColorMap(map: Record<string, Color>): this {
    return this.setColorByTextToColorMap(map);
  }

  set_color_by_tex_to_color_map(map: Record<string, Color>): this {
    return this.setColorByTexToColorMap(map);
  }

  setColorByTexMap(map: Record<string, Color>, substringMatch = false): this {
    return this.setColorByTextMap(map, substringMatch);
  }

  set_color_by_tex_map(map: Record<string, Color>, substringMatch = false): this {
    return this.setColorByTexMap(map, substringMatch);
  }

  setFontByTex(tex: string, fontFamily: string): this {
    return this.setFontByText(tex, fontFamily);
  }

  set_font_by_tex(tex: string, fontFamily: string): this {
    return this.setFontByTex(tex, fontFamily);
  }

  setFontByTexMatch(tex: string, fontFamily: string): this {
    return this.setFontByTextMatch(tex, fontFamily);
  }

  set_font_by_tex_match(tex: string, fontFamily: string): this {
    return this.setFontByTexMatch(tex, fontFamily);
  }

  setWeightByTex(tex: string, weight: string | number): this {
    return this.setWeightByText(tex, weight);
  }

  set_weight_by_tex(tex: string, weight: string | number): this {
    return this.setWeightByTex(tex, weight);
  }

  setWeightByTexMatch(tex: string, weight: string | number): this {
    return this.setWeightByTextMatch(tex, weight);
  }

  set_weight_by_tex_match(tex: string, weight: string | number): this {
    return this.setWeightByTexMatch(tex, weight);
  }

  setSlantByTex(tex: string, slant: TextSlant): this {
    return this.setSlantByText(tex, slant);
  }

  set_slant_by_tex(tex: string, slant: TextSlant): this {
    return this.setSlantByTex(tex, slant);
  }

  setSlantByTexMatch(tex: string, slant: TextSlant): this {
    return this.setSlantByTextMatch(tex, slant);
  }

  set_slant_by_tex_match(tex: string, slant: TextSlant): this {
    return this.setSlantByTexMatch(tex, slant);
  }

  setOpacityByTex(tex: string, opacity: number, substringMatch = false): this {
    return this.setOpacityByText(tex, opacity, substringMatch);
  }

  set_opacity_by_tex(tex: string, opacity: number, substring_match = false): this {
    return this.setOpacityByTex(tex, opacity, substring_match);
  }

  setOpacityByTexMatch(tex: string, opacity: number): this {
    return this.setOpacityByTex(tex, opacity, true);
  }

  set_opacity_by_tex_match(tex: string, opacity: number): this {
    return this.setOpacityByTexMatch(tex, opacity);
  }

  setOpacityByTexMap(map: Record<string, number>, substringMatch = false): this {
    for (const [tex, opacity] of Object.entries(map)) this.setOpacityByTex(tex, opacity, substringMatch);
    return this;
  }

  set_opacity_by_tex_map(map: Record<string, number>, substring_match = false): this {
    return this.setOpacityByTexMap(map, substring_match);
  }

  setOpacityByTexRange(start: number, end: number, opacity: number): this {
    return this.setOpacityByTextRange(start, end, opacity);
  }

  set_opacity_by_tex_range(start: number, end: number, opacity: number): this {
    return this.setOpacityByTexRange(start, end, opacity);
  }

  sortAlphabetically(): this {
    const order = (a: Text, b: Text) => a.text.localeCompare(b.text);
    this.parts.sort(order);
    this.submobjects.sort((a, b) => order(a as Text, b as Text));
    return this;
  }

  sort_alphabetically(): this {
    return this.sortAlphabetically();
  }

  get hashSeed(): string {
    return stableTextHash(`${this.constructor.name}:${this.getTexString()}`);
  }

  get hash_seed(): string {
    return this.hashSeed;
  }
}

export class Tex extends MathTex {}

export class MarkupText extends Text {
  markup: string;
  readonly tags: MarkupTag[] = [];

  constructor(markup: string, options: TextOptions = {}) {
    super(stripMarkup(markup), options);
    this.markup = markup;
    this.tags.push(...parseMarkupTags(markup));
    if (textSplitBy(options) && textSplitBy(options) !== "none") this.applyMarkupStyles();
  }

  getMarkup(): string {
    return this.markup;
  }

  get_markup(): string {
    return this.getMarkup();
  }

  getOriginalText(): string {
    return this.markup;
  }

  get_original_text(): string {
    return this.getOriginalText();
  }

  getStrippedText(): string {
    return this.text;
  }

  get_stripped_text(): string {
    return this.getStrippedText();
  }

  getMarkupTags(): MarkupTag[] {
    return this.tags.map((tag) => ({ ...tag, attributes: { ...tag.attributes } }));
  }

  get_markup_tags(): MarkupTag[] {
    return this.getMarkupTags();
  }

  getTagsByName(name: string): MarkupTag[] {
    return this.getMarkupTags().filter((tag) => tag.name === name.toLowerCase());
  }

  get_tags_by_name(name: string): MarkupTag[] {
    return this.getTagsByName(name);
  }

  setMarkup(markup: string): this {
    this.markup = markup;
    this.tags.splice(0, this.tags.length, ...parseMarkupTags(markup));
    return this.setText(stripMarkup(markup));
  }

  set_markup(markup: string): this {
    return this.setMarkup(markup);
  }

  applyMarkupStyles(): this {
    this.ensureTokenized();
    if (!this.tags) return this;
    let cursor = 0;
    for (const part of this.getTextParts()) {
      const start = cursor;
      const end = cursor + part.text.length;
      cursor = end;
      for (const tag of this.tags) {
        if (tag.selfClosing || start < tag.start || end > tag.end) continue;
        applyMarkupAttributes(part, tag.attributes);
      }
    }
    return this;
  }

  apply_markup_styles(): this {
    return this.applyMarkupStyles();
  }

  protected override setSubmobjectsFromTokens(tokens: readonly string[]): this {
    super.setSubmobjectsFromTokens(tokens);
    return this.applyMarkupStyles();
  }
}

export class Paragraph extends Mobject {
  readonly lines: Text[] = [];
  private lineSpacing: number;

  constructor(...items: Array<string | Text | TextOptions>) {
    super();
    const options = extractParagraphOptions(items);
    const lines = items.filter((item): item is string | Text => typeof item === "string" || item instanceof Text);
    const fontSize = options.fontSize ?? options.font_size ?? 48;
    const lineSpacing = options.lineSpacing ?? options.line_spacing ?? fontSize / 70;
    this.lineSpacing = lineSpacing;
    lines.forEach((line, index) => {
      const text = line instanceof Text ? line : new Text(line, options);
      text.moveTo([0, -index * lineSpacing, 0]);
      this.lines.push(text);
      this.add(text);
    });
    this.moveTo([0, 0, 0]);
  }

  getLine(index: number): Text {
    return this.lines[index - 1]!;
  }

  get_line(index: number): Text {
    return this.getLine(index);
  }

  getLines(): Text[] {
    return [...this.lines];
  }

  get_lines(): Text[] {
    return this.getLines();
  }

  getLineTexts(): string[] {
    return this.lines.map((line) => line.text);
  }

  get_line_texts(): string[] {
    return this.getLineTexts();
  }

  getText(): string {
    return this.getLineTexts().join("\n");
  }

  get_text(): string {
    return this.getText();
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

  getLineRange(start?: number, end?: number): Group {
    return new Group(...this.lines.slice(start, end));
  }

  get_line_range(start?: number, end?: number): Group {
    return this.getLineRange(start, end);
  }

  getLineByText(text: string): Text | undefined {
    return this.lines.find((line) => line.text === text);
  }

  get_line_by_text(text: string): Text | undefined {
    return this.getLineByText(text);
  }

  getLinesByText(text: string): Text[] {
    return this.lines.filter((line) => line.text === text);
  }

  get_lines_by_text(text: string): Text[] {
    return this.getLinesByText(text);
  }

  getLinesContainingText(text: string): Text[] {
    return this.lines.filter((line) => line.text.includes(text));
  }

  get_lines_containing_text(text: string): Text[] {
    return this.getLinesContainingText(text);
  }

  hasLineText(text: string): boolean {
    return this.getLineByText(text) !== undefined;
  }

  has_line_text(text: string): boolean {
    return this.hasLineText(text);
  }

  countLinesByText(text: string): number {
    return this.getLinesByText(text).length;
  }

  count_lines_by_text(text: string): number {
    return this.countLinesByText(text);
  }

  countLinesContainingText(text: string): number {
    return this.getLinesContainingText(text).length;
  }

  count_lines_containing_text(text: string): number {
    return this.countLinesContainingText(text);
  }

  indexOfLine(lineOrText: Text | string): number {
    if (typeof lineOrText === "string") return this.lines.findIndex((line) => line.text === lineOrText);
    return this.lines.findIndex((line) => line === lineOrText || line.id === lineOrText.id);
  }

  index_of_line(lineOrText: Text | string): number {
    return this.indexOfLine(lineOrText);
  }

  getLineIndicesByText(text: string): number[] {
    return this.lines.flatMap((line, index) => (line.text === text ? [index] : []));
  }

  get_line_indices_by_text(text: string): number[] {
    return this.getLineIndicesByText(text);
  }

  getLineIndicesContainingText(text: string): number[] {
    return this.lines.flatMap((line, index) => (line.text.includes(text) ? [index] : []));
  }

  get_line_indices_containing_text(text: string): number[] {
    return this.getLineIndicesContainingText(text);
  }

  getLineSpacing(): number {
    return this.lineSpacing;
  }

  get_line_spacing(): number {
    return this.getLineSpacing();
  }

  getLineCenters(): Point3[] {
    return this.lines.map((line) => line.getCenter());
  }

  get_line_centers(): Point3[] {
    return this.getLineCenters();
  }

  getLineSpan(index: number): { index: number; start: number; end: number; text: string; line: Text } | undefined {
    const line = this.getLine(index);
    if (!line) return undefined;
    let start = 0;
    for (let cursor = 0; cursor < index - 1; cursor += 1) start += this.lines[cursor]!.text.length + 1;
    return { index, start, end: start + line.text.length, text: line.text, line };
  }

  get_line_span(index: number): { index: number; start: number; end: number; text: string; line: Text } | undefined {
    return this.getLineSpan(index);
  }

  getLineSpans(): Array<{ index: number; start: number; end: number; text: string; line: Text }> {
    return this.lines.map((_, index) => this.getLineSpan(index + 1)!);
  }

  get_line_spans(): Array<{ index: number; start: number; end: number; text: string; line: Text }> {
    return this.getLineSpans();
  }

  setLineColor(index: number, color: Color): this {
    this.getLine(index)?.setColor(color);
    return this;
  }

  set_line_color(index: number, color: Color): this {
    return this.setLineColor(index, color);
  }

  setLineColors(colors: readonly Color[]): this {
    colors.forEach((color, index) => this.lines[index]?.setColor(color));
    return this;
  }

  set_line_colors(colors: readonly Color[]): this {
    return this.setLineColors(colors);
  }

  setLineOpacity(index: number, opacity: number): this {
    this.getLine(index)?.setOpacity(opacity);
    return this;
  }

  set_line_opacity(index: number, opacity: number): this {
    return this.setLineOpacity(index, opacity);
  }

  setLineOpacities(opacities: readonly number[]): this {
    opacities.forEach((opacity, index) => this.lines[index]?.setOpacity(opacity));
    return this;
  }

  set_line_opacities(opacities: readonly number[]): this {
    return this.setLineOpacities(opacities);
  }

  setLineSpacing(lineSpacing: number): this {
    this.lineSpacing = lineSpacing;
    this.lines.forEach((line, index) => line.moveTo([line.getCenter()[0], -index * lineSpacing, line.getCenter()[2]]));
    return this.moveTo([0, 0, 0]);
  }

  set_line_spacing(lineSpacing: number): this {
    return this.setLineSpacing(lineSpacing);
  }
}

function tokenizeText(text: string, options: TextOptions): string[] {
  const isolated = effectiveIsolatedSubstrings(options);
  if (isolated.some((substring) => substring.length > 0 && text.includes(substring))) return splitByIsolatedSubstrings(text, isolated);
  const splitBy = textSplitBy(options);
  if (splitBy === "words") return text.match(/\S+|\s+/g) ?? [text];
  if (splitBy === "tex") return tokenizeTex(text);
  if (splitBy === "characters") return [...text];
  return [text];
}

function splitByIsolatedSubstrings(text: string, isolated: readonly string[]): string[] {
  const tokens: string[] = [];
  let index = 0;
  const sorted = [...isolated].sort((a, b) => b.length - a.length);
  while (index < text.length) {
    const match = sorted.find((substring) => substring.length > 0 && text.startsWith(substring, index));
    if (match) {
      tokens.push(match);
      index += match.length;
    } else {
      tokens.push(text[index]!);
      index += 1;
    }
  }
  return mergeAdjacentPlainText(tokens, isolated);
}

function mergeAdjacentPlainText(tokens: readonly string[], isolated: readonly string[]): string[] {
  const isolatedSet = new Set(isolated);
  const merged: string[] = [];
  for (const token of tokens) {
    const previous = merged.at(-1);
    if (previous !== undefined && !isolatedSet.has(previous) && !isolatedSet.has(token)) merged[merged.length - 1] = previous + token;
    else merged.push(token);
  }
  return merged.filter((token) => token.length > 0);
}

function tokenizeTex(tex: string): string[] {
  return tex.match(/\\[a-zA-Z]+|\\.|[{}_^&=+\-*/(),]|\s+|[a-zA-Z0-9]+|[^\s\\{}_^&=+\-*/(),]+/g)?.filter((token) => token.length > 0) ?? [tex];
}

function estimateTextWidth(text: string, fontSize: number): number {
  return (text.length * fontSize) / 90;
}

interface LayoutToken {
  token: string;
  width: number;
  line: number;
  x: number;
  y: number;
}

function layoutTextTokens(tokens: readonly string[], options: TextOptions, fontSize: number): { items: LayoutToken[]; width: number; height: number } {
  const lines = wrapTokens(tokens, options, fontSize);
  const lineHeight = defaultLineSpacing(fontSize, options);
  const blockWidth = Math.max(...lines.map((line) => line.reduce((sum, item) => sum + item.width, 0)), 0);
  const blockHeight = Math.max(lineHeight, lines.length * lineHeight);
  const align = textAlign(options);
  const items: LayoutToken[] = [];
  lines.forEach((line, lineIndex) => {
    const lineWidth = line.reduce((sum, item) => sum + item.width, 0);
    const offset = align === "left" ? -blockWidth / 2 : align === "right" ? blockWidth / 2 - lineWidth : -lineWidth / 2;
    let cursor = offset;
    for (const item of line) {
      items.push({ token: item.token, width: item.width, line: lineIndex, x: cursor + item.width / 2, y: blockHeight / 2 - lineHeight / 2 - lineIndex * lineHeight });
      cursor += item.width;
    }
  });
  return { items, width: blockWidth, height: blockHeight };
}

function layoutTextBlock(text: string, options: TextOptions, fontSize: number): { width: number; height: number } {
  const tokens = text.includes("\n") || options.wordWrap || options.word_wrap || options.maxWidth || options.max_width
    ? tokenizeForWrapping(text, options, fontSize)
    : [text];
  const layout = layoutTextTokens(tokens, options, fontSize);
  return { width: layout.width, height: layout.height };
}

function wrapTokens(tokens: readonly string[], options: TextOptions, fontSize: number): Array<Array<{ token: string; width: number }>> {
  const maxWidth = options.maxWidth ?? options.max_width;
  const shouldWrap = options.wordWrap ?? options.word_wrap ?? maxWidth !== undefined;
  const breakWords = options.breakWords ?? options.break_words ?? false;
  const lines: Array<Array<{ token: string; width: number }>> = [[]];
  const pushLine = () => {
    if (lines.at(-1)!.length > 0) lines.push([]);
  };
  const append = (token: string) => {
    if (token === "\n") {
      lines.at(-1)!.push({ token, width: 0 });
      pushLine();
      return;
    }
    const width = estimateTextWidth(token, fontSize);
    const line = lines.at(-1)!;
    const lineWidth = line.reduce((sum, item) => sum + item.width, 0);
    if (shouldWrap && maxWidth !== undefined && line.length > 0 && lineWidth + width > maxWidth) pushLine();
    if (shouldWrap && breakWords && maxWidth !== undefined && width > maxWidth) {
      for (const character of token) append(character);
      return;
    }
    lines.at(-1)!.push({ token, width });
  };
  for (const token of tokens.length > 0 ? tokens : [""]) append(token);
  return lines.length > 0 ? lines : [[]];
}

function tokenizeForWrapping(text: string, options: TextOptions, fontSize: number): string[] {
  const isolated = effectiveIsolatedSubstrings(options);
  if (isolated.length > 0) return splitByIsolatedSubstrings(text, isolated);
  const result: string[] = [];
  for (const line of text.split(/(\n)/)) {
    if (line === "\n") {
      result.push(line);
      continue;
    }
    const words = line.match(/\S+\s*|\s+/g) ?? [line];
    for (const word of words) {
      const maxWidth = options.maxWidth ?? options.max_width;
      if ((options.breakWords ?? options.break_words) && maxWidth !== undefined && estimateTextWidth(word, fontSize) > maxWidth) {
        result.push(...word.split(""));
      } else {
        result.push(word);
      }
    }
  }
  return result;
}

function defaultLineSpacing(fontSize: number, options: TextOptions = {}): number {
  return options.lineSpacing ?? options.line_spacing ?? fontSize / 90;
}

function textAlign(options: TextOptions): TextAlign {
  return options.align ?? options.textAlign ?? options.text_align ?? "center";
}

function renderedSvgSize(svg: string, metadata: RenderedSvgMetadata | undefined, fontSize: number): { width: number; height: number } {
  const viewBox = metadata?.viewBox ?? parseSvgViewBox(svg);
  if (metadata?.width && metadata?.height) return { width: metadata.width / 90, height: metadata.height / 90 };
  if (viewBox) {
    const scale = fontSize / 90 / Math.max(viewBox[3], 1e-9);
    return { width: viewBox[2] * scale, height: viewBox[3] * scale };
  }
  const width = numberFromSvgAttr(svg, "width") ?? Math.max(1, estimateTextWidth(stripSvgText(svg), fontSize));
  const height = numberFromSvgAttr(svg, "height") ?? fontSize * 1.25;
  return { width: width / 90, height: height / 90 };
}

function parseSvgViewBox(svg: string): readonly [number, number, number, number] | undefined {
  const match = svg.match(/\bviewBox=["']([^"']+)["']/i);
  const values = match?.[1]?.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi)?.map(Number);
  return values && values.length >= 4 ? [values[0]!, values[1]!, values[2]!, values[3]!] : undefined;
}

function numberFromSvgAttr(svg: string, attr: string): number | undefined {
  const match = svg.match(new RegExp(`\\b${attr}=["']([^"']+)["']`, "i"));
  if (!match) return undefined;
  const value = Number.parseFloat(match[1]!);
  return Number.isFinite(value) ? value : undefined;
}

function stripSvgText(svg: string): string {
  return svg.replace(/<[^>]+>/g, "");
}

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function countUnescaped(text: string, token: string): number {
  let count = 0;
  for (let index = 0; index < text.length; index += 1) {
    if (text[index] !== token) continue;
    let slashes = 0;
    for (let cursor = index - 1; cursor >= 0 && text[cursor] === "\\"; cursor -= 1) slashes += 1;
    if (slashes % 2 === 0) count += 1;
  }
  return count;
}

function stableTextHash(text: string): string {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function textSplitBy(options: TextOptions): TextOptions["splitBy"] {
  return options.splitBy ?? options.split_by;
}

function effectiveIsolatedSubstrings(options: TextOptions): string[] {
  return uniqueStrings([
    ...(options.substringsToIsolate ?? []),
    ...(options.substrings_to_isolate ?? []),
    ...Object.keys(options.t2c ?? {}),
    ...Object.keys(options.t2f ?? {}),
    ...Object.keys(options.t2s ?? {}),
    ...Object.keys(options.t2w ?? {}),
    ...Object.keys(options.texToColorMap ?? {}),
    ...Object.keys(options.tex_to_color_map ?? {})
  ]).filter((item) => item.length > 0);
}

function uniqueStrings(items: readonly string[]): string[] {
  return [...new Set(items)];
}

function stripMarkup(markup: string): string {
  return markup
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function parseMarkupTags(markup: string): MarkupTag[] {
  const tags: MarkupTag[] = [];
  const stack: Array<{ name: string; start: number; attributes: Record<string, string> }> = [];
  let textIndex = 0;
  const regex = /<([^>]+)>/g;
  let match: RegExpExecArray | null;
  let lastIndex = 0;
  while ((match = regex.exec(markup)) !== null) {
    textIndex += stripMarkup(markup.slice(lastIndex, match.index)).length;
    const raw = match[1]!.trim();
    lastIndex = regex.lastIndex;
    if (raw.startsWith("!")) continue;
    if (/^br\s*\/?$/i.test(raw)) {
      tags.push({ name: "br", start: textIndex, end: textIndex + 1, attributes: {}, selfClosing: true });
      textIndex += 1;
      continue;
    }
    if (raw.startsWith("/")) {
      const name = raw.slice(1).trim().toLowerCase();
      let index = -1;
      for (let cursor = stack.length - 1; cursor >= 0; cursor -= 1) {
        if (stack[cursor]?.name === name) {
          index = cursor;
          break;
        }
      }
      if (index >= 0) {
        const [open] = stack.splice(index, 1);
        tags.push({ name, start: open!.start, end: textIndex, attributes: { ...open!.attributes }, selfClosing: false });
      }
      if (name === "p" || name === "div") textIndex += 1;
      continue;
    }
    const selfClosing = raw.endsWith("/");
    const source = selfClosing ? raw.slice(0, -1).trim() : raw;
    const [name = "", ...rest] = source.split(/\s+/);
    const normalizedName = name.toLowerCase();
    const attributes = parseMarkupAttributes(rest.join(" "));
    if (selfClosing) tags.push({ name: normalizedName, start: textIndex, end: textIndex, attributes, selfClosing: true });
    else stack.push({ name: normalizedName, start: textIndex, attributes });
  }
  textIndex += stripMarkup(markup.slice(lastIndex)).length;
  for (const open of stack.reverse()) tags.push({ name: open.name, start: open.start, end: textIndex, attributes: { ...open.attributes }, selfClosing: false });
  return tags.sort((a, b) => a.start - b.start || a.end - b.end || a.name.localeCompare(b.name));
}

function parseMarkupAttributes(source: string): Record<string, string> {
  const attributes: Record<string, string> = {};
  const regex = /([:\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(source)) !== null) {
    attributes[match[1]!.toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? "";
  }
  return attributes;
}

function applyMarkupAttributes(text: Text, attributes: Record<string, string>): void {
  const color = attributes.foreground ?? attributes.color ?? attributes.fgcolor;
  if (color !== undefined) text.setColor(color);
  const opacity = attributes.alpha ?? attributes.opacity;
  if (opacity !== undefined) {
    const numeric = Number(opacity);
    if (Number.isFinite(numeric)) text.setOpacity(numeric > 1 ? numeric / 255 : numeric);
  }
  const fontFamily = attributes.font_family ?? attributes.fontfamily ?? attributes.face ?? attributes.font;
  if (fontFamily !== undefined) text.setFontFamily(fontFamily);
  const weight = attributes.weight ?? attributes.font_weight ?? attributes.fontweight;
  if (weight !== undefined) text.setWeight(weight);
  const style = attributes.style ?? attributes.font_style ?? attributes.fontstyle;
  if (style === "italic" || style === "oblique" || style === "normal") text.setSlant(style);
}

function extractParagraphOptions(items: Array<string | Text | TextOptions>): TextOptions {
  const last = items.at(-1);
  if (last && !(last instanceof Text) && typeof last === "object") {
    items.pop();
    return last;
  }
  return {};
}

function extractTextOptions(items: Array<string | TextOptions>): TextOptions {
  const last = items.at(-1);
  if (last && typeof last === "object") {
    items.pop();
    return last;
  }
  return {};
}
