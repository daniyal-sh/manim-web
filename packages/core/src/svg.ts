import { colorToHex, interpolateColor } from "./color.js";
import { Intersection } from "./boolean-ops.js";
import { ImageMobject } from "./image.js";
import { Arc, Circle, Ellipse, Line, Polygon, Rectangle, RoundedRectangle } from "./shapes.js";
import { Text } from "./text.js";
import { VGroup, VMobject, type VMobjectOptions } from "./vmobject.js";
import type { Mobject } from "./mobject.js";
import type { Point3, VectorLike } from "./vector.js";
import { add, distance, lerp, point, sub } from "./vector.js";

export interface SvgMobjectOptions extends VMobjectOptions {
  width?: number;
  height?: number;
}

export class SVGMobject extends VGroup {
  constructor(readonly svg: string, readonly options: SvgMobjectOptions = {}) {
    super(...parseSvg(svg, options));
  }

  override become(other: Mobject): this {
    super.become(other);
    if (other instanceof SVGMobject) {
      (this as unknown as { svg: string }).svg = other.svg;
      Object.assign(this.options, other.options);
    }
    return this;
  }

  getSvg(): string {
    return this.svg;
  }

  get_svg(): string {
    return this.getSvg();
  }

  getOriginalSvg(): string {
    return this.svg;
  }

  get_original_svg(): string {
    return this.getOriginalSvg();
  }

  getMobjectById(id: string): Mobject | undefined {
    return this.getByName(id);
  }

  get_mobject_by_id(id: string): Mobject | undefined {
    return this.getMobjectById(id);
  }

  getElementById(id: string): Mobject | undefined {
    return this.getMobjectById(id);
  }

  get_element_by_id(id: string): Mobject | undefined {
    return this.getElementById(id);
  }
}

export interface VMobjectFromSVGPathOptions extends VMobjectOptions {
  longLines?: boolean;
  long_lines?: boolean;
  shouldSubdivideSharpCurves?: boolean;
  should_subdivide_sharp_curves?: boolean;
  shouldRemoveNullCurves?: boolean;
  should_remove_null_curves?: boolean;
}

export class VMobjectFromSVGPath extends VMobject {
  readonly pathString: string;
  readonly path_string: string;
  readonly longLines: boolean;
  readonly shouldSubdivideSharpCurves: boolean;
  readonly shouldRemoveNullCurves: boolean;

  constructor(pathString: string, options: VMobjectFromSVGPathOptions = {}) {
    super(options);
    this.pathString = pathString;
    this.path_string = pathString;
    this.longLines = options.longLines ?? options.long_lines ?? false;
    this.shouldSubdivideSharpCurves = options.shouldSubdivideSharpCurves ?? options.should_subdivide_sharp_curves ?? true;
    this.shouldRemoveNullCurves = options.shouldRemoveNullCurves ?? options.should_remove_null_curves ?? false;
    const parsed = pathFromD(pathString, options);
    this.setPoints(parsed.points);
    this.closed = parsed.closed;
    if (this.shouldRemoveNullCurves) this.points = removeConsecutiveDuplicatePoints(this.points);
    if (this.shouldSubdivideSharpCurves) this.subdivideSharpCurves();
  }

  override become(other: Mobject): this {
    super.become(other);
    if (other instanceof VMobjectFromSVGPath) {
      (this as unknown as { pathString: string }).pathString = other.pathString;
      (this as unknown as { path_string: string }).path_string = other.path_string;
      (this as unknown as { longLines: boolean }).longLines = other.longLines;
      (this as unknown as { shouldSubdivideSharpCurves: boolean }).shouldSubdivideSharpCurves = other.shouldSubdivideSharpCurves;
      (this as unknown as { shouldRemoveNullCurves: boolean }).shouldRemoveNullCurves = other.shouldRemoveNullCurves;
    }
    return this;
  }

  getPathString(): string {
    return this.pathString;
  }

  get_path_string(): string {
    return this.getPathString();
  }

  subdivideSharpCurves(angleThreshold = Math.PI / 2): this {
    if (this.points.length < 3) return this;
    const points: Point3[] = [this.points[0]!];
    for (let index = 1; index < this.points.length - 1; index += 1) {
      const previous = this.points[index - 1]!;
      const current = this.points[index]!;
      const next = this.points[index + 1]!;
      const incoming = sub(current, previous);
      const outgoing = sub(next, current);
      const denominator = Math.max(1e-12, Math.hypot(incoming[0], incoming[1]) * Math.hypot(outgoing[0], outgoing[1]));
      const angle = Math.acos(Math.max(-1, Math.min(1, (incoming[0] * outgoing[0] + incoming[1] * outgoing[1]) / denominator)));
      points.push(current);
      if (angle >= angleThreshold) points.push(lerp(current, next, 1e-3));
    }
    points.push(this.points.at(-1)!);
    this.points = points;
    return this;
  }

  subdivide_sharp_curves(angleThreshold = Math.PI / 2): this {
    return this.subdivideSharpCurves(angleThreshold);
  }
}

export class Brace extends VGroup {
  readonly braceWidth: number;
  readonly braceHeight: number;

  constructor(width = 2, height = 0.35, options: VMobjectOptions = {}) {
    const bracePath = new VMobject({ stroke: options.stroke ?? "#ffffff", strokeWidth: options.strokeWidth ?? 4 }).setPoints([
      [-width / 2, 0, 0],
      [-width / 4, -height, 0],
      [0, 0, 0],
      [width / 4, -height, 0],
      [width / 2, 0, 0]
    ]);
    super(
      bracePath
    );
    this.braceWidth = width;
    this.braceHeight = height;
  }

  getBracePath(): VMobject {
    return this.submobjects[0] as VMobject;
  }

  get_brace_path(): VMobject {
    return this.getBracePath();
  }

  getTip(): Point3 {
    return this.getBracePath().getTransformedPoints()[2] ?? this.getCenter();
  }

  get_tip(): Point3 {
    return this.getTip();
  }

  getWidthValue(): number {
    return this.braceWidth;
  }

  get_width_value(): number {
    return this.getWidthValue();
  }

  getHeightValue(): number {
    return this.braceHeight;
  }

  get_height_value(): number {
    return this.getHeightValue();
  }
}

export class BraceBetweenPoints extends Brace {
  readonly start: Point3;
  readonly end: Point3;
  readonly angle: number;

  constructor(start: VectorLike, end: VectorLike, options: VMobjectOptions = {}) {
    const startPoint = point(start);
    const endPoint = point(end);
    const vector = sub(endPoint, startPoint);
    const width = distance(startPoint, endPoint);
    super(width, 0.35, options);
    this.start = startPoint;
    this.end = endPoint;
    this.angle = Math.atan2(vector[1], vector[0]);
    this.rotate(this.angle);
    this.moveTo(lerp(startPoint, endPoint, 0.5));
  }

  getStart(): Point3 {
    return this.start;
  }

  get_start(): Point3 {
    return this.getStart();
  }

  getEnd(): Point3 {
    return this.end;
  }

  get_end(): Point3 {
    return this.getEnd();
  }

  getAngle(): number {
    return this.angle;
  }

  get_angle(): number {
    return this.getAngle();
  }

  getLength(): number {
    return distance(this.start, this.end);
  }

  get_length(): number {
    return this.getLength();
  }

  getVector(): Point3 {
    return sub(this.end, this.start);
  }

  get_vector(): Point3 {
    return this.getVector();
  }

  getMidpoint(): Point3 {
    return lerp(this.start, this.end, 0.5);
  }

  get_midpoint(): Point3 {
    return this.getMidpoint();
  }
}

export class ArcBrace extends Brace {
  readonly arc: Arc;
  readonly direction: number;

  constructor(arc: Arc, direction = 1, options: VMobjectOptions = {}) {
    const radius = arc.getRadius();
    const length = Math.max(1e-9, Math.abs(arc.getAngle()) * radius);
    super(length, Math.min(0.35, radius * 0.35), options);
    this.arc = arc;
    this.direction = direction >= 0 ? 1 : -1;
    const midpoint = arc.pointFromProportion(0.5);
    const center = arc.getArcCenter();
    const radial = sub(midpoint, center);
    const radialLength = Math.max(1e-12, Math.hypot(radial[0], radial[1]));
    const outward: Point3 = [radial[0] / radialLength, radial[1] / radialLength, 0];
    const tangentAngle = Math.atan2(outward[1], outward[0]) + Math.PI / 2;
    this.rotate(tangentAngle);
    this.moveTo(add(midpoint, [outward[0] * this.braceHeight * this.direction, outward[1] * this.braceHeight * this.direction, 0]));
  }

  getArc(): Arc {
    return this.arc;
  }

  get_arc(): Arc {
    return this.getArc();
  }

  getDirection(): number {
    return this.direction;
  }

  get_direction(): number {
    return this.getDirection();
  }

  getArcMidpoint(): Point3 {
    return this.arc.pointFromProportion(0.5);
  }

  get_arc_midpoint(): Point3 {
    return this.getArcMidpoint();
  }
}

export function parseSvg(svg: string, options: SvgMobjectOptions = {}): Mobject[] {
  const definitions = extractSvgDefinitions(svg);
  const stylesheet = extractSvgStyles(svg);
  return parseSvgFragment(stripSvgDefinitions(svg), options, definitions, stylesheet);
}

function parseSvgFragment(svg: string, options: SvgMobjectOptions = {}, definitions: Map<string, string> = new Map(), stylesheet: SvgStylesheet = emptySvgStylesheet()): Mobject[] {
  const objects: Mobject[] = [];
  const stack: SvgContext[] = [{ name: "root", attrs: new Map(), transform: parseTransform(undefined) }];
  const tagPattern = /<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g;
  let match: RegExpExecArray | null;
  while ((match = tagPattern.exec(svg))) {
    const [, closing, rawName, rawAttrs, selfClosing] = match;
    const name = rawName!.toLowerCase();
    if (closing) {
      if (stack.length > 1 && stack.at(-1)?.name === name) stack.pop();
      continue;
    }

    const parent = stack.at(-1)!;
    const localAttrs = applySvgStyles(name, parseAttributes(rawAttrs ?? ""), stylesheet);
    const attrs = mergeAttrs(parent.attrs, localAttrs);
    const localTransform = parseTransform(localAttrs.get("transform"));
    const viewBoxTransform = name === "svg" || name === "symbol" ? viewBoxMatrix(localAttrs, options) : identityMatrix();
    const transform = multiplySvgMatrices(multiplySvgMatrices(parent.transform, viewBoxTransform), localTransform);
    if (name === "defs" || name === "metadata" || name === "title" || name === "desc" || name === "style") {
      if (!selfClosing) stack.push({ name, attrs, transform });
      continue;
    }

    if (stack.some((context) => context.name === "defs" || context.name === "metadata" || context.name === "title" || context.name === "desc" || context.name === "style")) {
      if (!selfClosing) stack.push({ name, attrs, transform });
      continue;
    }

    if (name === "g" || name === "svg" || name === "symbol" || name === "clippath") {
      if (!selfClosing) stack.push({ name, attrs, transform });
      continue;
    }

    let object: Mobject | undefined;
    if (name === "text") {
      const closingText = new RegExp(`</${rawName}>`, "i");
      const rest = svg.slice(tagPattern.lastIndex);
      const closeMatch = closingText.exec(rest);
      const content = closeMatch ? rest.slice(0, closeMatch.index) : "";
      if (closeMatch) tagPattern.lastIndex += closeMatch.index + closeMatch[0].length;
      object = textFromAttrs(stripSvgText(content), attrs, options, definitions);
    } else {
      object = useFromSvgElement(name, attrs, options, definitions, stylesheet) ?? imageFromSvgElement(name, attrs, options) ?? objectFromSvgElement(name, attrs, options, definitions);
    }
    if (object) {
      const id = attrs.get("id");
      if (id) object.setName(id);
      object = applySvgClipPath(object, attrs, options, definitions, stylesheet);
      applySvgTransform(object, transform);
      objects.push(object);
    }
  }
  return objects;
}

interface SvgContext {
  name: string;
  attrs: Map<string, string>;
  transform: Matrix2D;
}

function useFromSvgElement(name: string, attrs: Map<string, string>, options: SvgMobjectOptions, definitions: Map<string, string>, stylesheet: SvgStylesheet): Mobject | undefined {
  if (name !== "use") return undefined;
  const href = attrs.get("href") ?? attrs.get("xlink:href");
  const id = href?.startsWith("#") ? href.slice(1) : href;
  if (!id) return undefined;
  const definition = definitions.get(id);
  if (!definition) return undefined;
  const objects = parseSvgFragment(definition, options, definitions, stylesheet).map((object) => object.copy());
  if (objects.length === 0) return undefined;
  const object = objects.length === 1 ? objects[0]! : new VGroup(...objects);
  object.shift([numberAttr(attrs, "x"), -numberAttr(attrs, "y"), 0]);
  return object;
}

function applySvgClipPath(object: Mobject, attrs: Map<string, string>, options: SvgMobjectOptions, definitions: Map<string, string>, stylesheet: SvgStylesheet): Mobject {
  const clipPath = attrs.get("clip-path") ?? attrs.get("clipPath");
  const reference = clipPath ? /^url\(\s*#([^)]+)\s*\)$/i.exec(clipPath.trim()) : undefined;
  if (!reference || !(object instanceof VMobject)) return object;
  const clip = clipMobjectFromDefinition(reference[1]!, options, definitions, stylesheet);
  if (!clip) return object;
  const clipped = new Intersection(object, clip, {
    fill: object.fill,
    stroke: object.stroke,
    strokeWidth: object.strokeWidth,
    strokeLineCap: object.strokeLineCap,
    strokeLineJoin: object.strokeLineJoin,
    strokeDashArray: object.strokeDashArray,
    opacity: object.opacity
  });
  clipped.setName(object.getName() ?? reference[1]!);
  return clipped;
}

function clipMobjectFromDefinition(id: string, options: SvgMobjectOptions, definitions: Map<string, string>, stylesheet: SvgStylesheet): VMobject | undefined {
  const definition = definitions.get(id);
  if (!definition) return undefined;
  const parsed = parseSvgFragment(definition, { ...options, fill: "#ffffff", stroke: null }, definitions, stylesheet);
  const candidates = parsed.filter((mobject): mobject is VMobject => mobject instanceof VMobject);
  if (candidates.length === 0) return undefined;
  if (candidates.length === 1) return candidates[0]!.copy();
  return candidates.reduce((outline, item) => new Intersection(outline, item, { fill: "#ffffff", stroke: null }), candidates[0]!.copy());
}

function objectFromSvgElement(name: string, attrs: Map<string, string>, options: SvgMobjectOptions, definitions: Map<string, string> = new Map()): VMobject | undefined {
    const style = styleFromAttrs(attrs, options, definitions);
    let object: VMobject | undefined;
    if (name === "path") {
      const d = attrs.get("d");
      if (d) object = pathFromD(d, style);
    } else if (name === "rect") {
      const x = numberAttr(attrs, "x");
      const y = -numberAttr(attrs, "y");
      const width = numberAttr(attrs, "width", options.width ?? 1);
      const height = numberAttr(attrs, "height", options.height ?? 1);
      const cornerRadius = Math.max(numberAttr(attrs, "rx"), numberAttr(attrs, "ry"));
      object = cornerRadius > 0 ? new RoundedRectangle(width, height, cornerRadius, style) : new Rectangle(width, height, style);
      object.moveTo([x + width / 2, y - height / 2, 0]);
    } else if (name === "circle") {
      object = new Circle(numberAttr(attrs, "r", 1), style).moveTo([numberAttr(attrs, "cx"), -numberAttr(attrs, "cy"), 0]);
    } else if (name === "ellipse") {
      object = new Ellipse(numberAttr(attrs, "rx", 1) * 2, numberAttr(attrs, "ry", 1) * 2, style).moveTo([
        numberAttr(attrs, "cx"),
        -numberAttr(attrs, "cy"),
        0
      ]);
    } else if (name === "line") {
      object = new Line(
        [numberAttr(attrs, "x1"), -numberAttr(attrs, "y1"), 0],
        [numberAttr(attrs, "x2"), -numberAttr(attrs, "y2"), 0],
        style
      );
    } else if (name === "polygon" || name === "polyline") {
      const numbers = (attrs.get("points") ?? "").match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi)?.map(Number) ?? [];
      const points = numbers.reduce<Array<readonly [number, number, number]>>((pairs, value, index) => {
        if (index % 2 === 0 && Number.isFinite(value) && Number.isFinite(numbers[index + 1])) {
          pairs.push([value, -numbers[index + 1]!, 0]);
        }
        return pairs;
      }, []);
      object = new Polygon(points, style);
      if (name === "polyline") object.closed = false;
    }
    return object;
}

function imageFromSvgElement(name: string, attrs: Map<string, string>, options: SvgMobjectOptions): Mobject | undefined {
  if (name !== "image") return undefined;
  const href = attrs.get("href") ?? attrs.get("xlink:href");
  if (!href) return undefined;
  const width = numberAttr(attrs, "width", options.width ?? 1);
  const height = numberAttr(attrs, "height", options.height ?? 1);
  const x = numberAttr(attrs, "x");
  const y = -numberAttr(attrs, "y");
  return new ImageMobject(href, { width, height, opacity: numberAttr(attrs, "opacity", options.opacity ?? 1) }).moveTo([x + width / 2, y - height / 2, 0]);
}

function stripSvgDefinitions(svg: string): string {
  return svg.replace(/<defs\b[^>]*>[\s\S]*?<\/defs>/gi, "");
}

function extractSvgDefinitions(svg: string): Map<string, string> {
  const definitions = new Map<string, string>();
  for (const defsMatch of svg.matchAll(/<defs\b[^>]*>([\s\S]*?)<\/defs>/gi)) {
    collectSvgDefinitions(defsMatch[1] ?? "", definitions);
  }
  return definitions;
}

function collectSvgDefinitions(fragment: string, definitions: Map<string, string>): void {
  const tagPattern = /<([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g;
  let match: RegExpExecArray | null;
  while ((match = tagPattern.exec(fragment))) {
    const [source, rawName, rawAttrs, selfClosing] = match;
    const name = rawName!.toLowerCase();
    if (name === "defs") continue;
    const attrs = parseAttributes(rawAttrs ?? "");
    const id = attrs.get("id");
    if (!id) continue;
    if (selfClosing) {
      definitions.set(id, source);
      continue;
    }
    const closeIndex = findMatchingCloseTag(fragment, name, tagPattern.lastIndex);
    if (closeIndex < 0) continue;
    const closeTag = `</${rawName}>`;
    definitions.set(id, fragment.slice(match.index, closeIndex + closeTag.length));
    tagPattern.lastIndex = closeIndex + closeTag.length;
  }
}

function findMatchingCloseTag(source: string, rawName: string, startIndex: number): number {
  const name = escapeRegExp(rawName);
  const tagPattern = new RegExp(`<(/?)${name}\\b[^>]*(/?)>`, "gi");
  tagPattern.lastIndex = startIndex;
  let depth = 1;
  let match: RegExpExecArray | null;
  while ((match = tagPattern.exec(source))) {
    if (match[2]) continue;
    if (match[1]) depth -= 1;
    else depth += 1;
    if (depth === 0) return match.index;
  }
  return -1;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseAttributes(source: string): Map<string, string> {
  const attrs = new Map<string, string>();
  for (const match of source.matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*["']([^"']*)["']/g)) {
    attrs.set(match[1]!, match[2]!);
  }
  const style = attrs.get("style");
  if (style) {
    for (const declaration of style.split(";")) {
      const separator = declaration.indexOf(":");
      if (separator < 0) continue;
      const key = declaration.slice(0, separator).trim();
      const value = declaration.slice(separator + 1).trim();
      if (key && value && !attrs.has(key)) attrs.set(key, value);
    }
  }
  return attrs;
}

interface SvgStylesheet {
  tags: Map<string, Map<string, string>>;
  classes: Map<string, Map<string, string>>;
  ids: Map<string, Map<string, string>>;
}

function emptySvgStylesheet(): SvgStylesheet {
  return { tags: new Map(), classes: new Map(), ids: new Map() };
}

function extractSvgStyles(svg: string): SvgStylesheet {
  const stylesheet = emptySvgStylesheet();
  for (const match of svg.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
    const source = (match[1] ?? "").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const rule of source.matchAll(/([^{}]+)\{([^{}]+)\}/g)) {
      const declarations = parseStyleDeclarations(rule[2] ?? "");
      if (declarations.size === 0) continue;
      for (const selector of (rule[1] ?? "").split(",")) {
        addSvgStyleRule(stylesheet, selector.trim(), declarations);
      }
    }
  }
  return stylesheet;
}

function addSvgStyleRule(stylesheet: SvgStylesheet, selector: string, declarations: Map<string, string>): void {
  if (!selector || selector.includes(" ") || selector.includes(">")) return;
  if (selector.startsWith(".")) {
    mergeStyleMap(stylesheet.classes, selector.slice(1), declarations);
  } else if (selector.startsWith("#")) {
    mergeStyleMap(stylesheet.ids, selector.slice(1), declarations);
  } else if (/^[a-zA-Z][\w:-]*$/.test(selector)) {
    mergeStyleMap(stylesheet.tags, selector.toLowerCase(), declarations);
  }
}

function mergeStyleMap(target: Map<string, Map<string, string>>, key: string, declarations: Map<string, string>): void {
  const existing = target.get(key) ?? new Map<string, string>();
  for (const [name, value] of declarations) existing.set(name, value);
  target.set(key, existing);
}

function parseStyleDeclarations(source: string): Map<string, string> {
  const declarations = new Map<string, string>();
  for (const declaration of source.split(";")) {
    const separator = declaration.indexOf(":");
    if (separator < 0) continue;
    const key = declaration.slice(0, separator).trim();
    const value = declaration.slice(separator + 1).trim();
    if (key && value) declarations.set(key, value);
  }
  return declarations;
}

function applySvgStyles(name: string, attrs: Map<string, string>, stylesheet: SvgStylesheet): Map<string, string> {
  const styled = new Map<string, string>();
  copyDeclarations(styled, stylesheet.tags.get(name));
  for (const className of (attrs.get("class") ?? "").split(/\s+/).filter(Boolean)) copyDeclarations(styled, stylesheet.classes.get(className));
  const id = attrs.get("id");
  if (id) copyDeclarations(styled, stylesheet.ids.get(id));
  for (const [key, value] of attrs) styled.set(key, value);
  return styled;
}

function copyDeclarations(target: Map<string, string>, declarations: Map<string, string> | undefined): void {
  if (!declarations) return;
  for (const [key, value] of declarations) target.set(key, value);
}

function mergeAttrs(parent: Map<string, string>, child: Map<string, string>): Map<string, string> {
  const merged = new Map(parent);
  merged.delete("transform");
  for (const [key, value] of child) merged.set(key, value);
  return merged;
}

function textFromAttrs(content: string, attrs: Map<string, string>, options: SvgMobjectOptions, definitions: Map<string, string> = new Map()): Text {
  const fill = resolveSvgPaint(attrs.get("fill"), definitions);
  const stroke = resolveSvgPaint(attrs.get("stroke"), definitions);
  const color = fill.color && fill.color !== "none" ? fill.color : stroke.color && stroke.color !== "none" ? stroke.color : options.stroke ?? options.fill ?? "#ffffff";
  const text = new Text(content, {
    fontSize: numberAttr(attrs, "font-size", 48),
    color
  });
  text.setOpacity(numberAttr(attrs, "opacity", options.opacity ?? 1));
  return text.moveTo([numberAttr(attrs, "x"), -numberAttr(attrs, "y"), 0]);
}

function stripSvgText(text: string): string {
  return text
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .trim();
}

function numberAttr(attrs: Map<string, string>, name: string, fallback = 0): number {
  const value = Number.parseFloat(stringAttr(attrs, name) ?? "");
  return Number.isFinite(value) ? value : fallback;
}

function stringAttr(attrs: Map<string, string>, name: string): string | undefined {
  return attrs.get(name) ?? attrs.get(name.toLowerCase()) ?? [...attrs].find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1];
}

interface ResolvedSvgPaint {
  color?: string | null;
  opacity?: number;
}

interface SvgGradientStop {
  offset: number;
  color: string;
  opacity: number;
}

function styleFromAttrs(attrs: Map<string, string>, options: VMobjectOptions, definitions: Map<string, string> = new Map()): VMobjectOptions {
  const opacity = numberAttr(attrs, "opacity", options.opacity ?? 1);
  const fillOpacity = numberAttr(attrs, "fill-opacity", opacity);
  const strokeOpacity = numberAttr(attrs, "stroke-opacity", opacity);
  const fill = resolveSvgPaint(attrs.get("fill"), definitions);
  const stroke = resolveSvgPaint(attrs.get("stroke"), definitions);
  return {
    fill: fill.color === "none" ? null : fill.color ?? options.fill,
    stroke: stroke.color === "none" ? null : stroke.color ?? options.stroke,
    strokeWidth: numberAttr(attrs, "stroke-width", options.strokeWidth ?? 4),
    strokeLineCap: parseStrokeLineCap(attrs.get("stroke-linecap")) ?? options.strokeLineCap ?? options.stroke_linecap,
    strokeLineJoin: parseStrokeLineJoin(attrs.get("stroke-linejoin")) ?? options.strokeLineJoin ?? options.stroke_linejoin,
    strokeDashArray: parseStrokeDashArray(attrs.get("stroke-dasharray")) ?? options.strokeDashArray ?? options.stroke_dasharray,
    opacity: Math.min(fillOpacity * (fill.color === "none" ? 1 : fill.opacity ?? 1), strokeOpacity * (stroke.color === "none" ? 1 : stroke.opacity ?? 1))
  };
}

function parseStrokeLineCap(value: string | undefined): "butt" | "round" | "square" | undefined {
  const normalized = value?.trim().toLowerCase();
  return normalized === "butt" || normalized === "round" || normalized === "square" ? normalized : undefined;
}

function parseStrokeLineJoin(value: string | undefined): "miter" | "round" | "bevel" | undefined {
  const normalized = value?.trim().toLowerCase();
  return normalized === "miter" || normalized === "round" || normalized === "bevel" ? normalized : undefined;
}

function parseStrokeDashArray(value: string | undefined): number[] | undefined {
  if (!value || value.trim().toLowerCase() === "none") return undefined;
  const dashArray = value.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi)?.map(Number).filter((number) => Number.isFinite(number) && number >= 0) ?? [];
  return dashArray.length > 0 ? dashArray : undefined;
}

function resolveSvgPaint(value: string | undefined, definitions: Map<string, string>): ResolvedSvgPaint {
  if (!value) return {};
  const trimmed = value.trim();
  if (trimmed === "none") return { color: "none" };
  const reference = /^url\(\s*#([^)]+)\s*\)$/i.exec(trimmed);
  if (!reference) return { color: colorToHex(trimmed), opacity: 1 };
  return resolveSvgGradientPaint(reference[1]!, definitions) ?? {};
}

function resolveSvgGradientPaint(id: string, definitions: Map<string, string>, seen = new Set<string>()): ResolvedSvgPaint | undefined {
  if (seen.has(id)) return undefined;
  seen.add(id);
  const definition = definitions.get(id);
  if (!definition) return undefined;
  const root = /^<([a-zA-Z][\w:-]*)([^>]*)>/i.exec(definition);
  const rootAttrs = parseAttributes(root?.[2] ?? "");
  const href = rootAttrs.get("href") ?? rootAttrs.get("xlink:href");
  const inherited = href?.startsWith("#") ? resolveSvgGradientStops(href.slice(1), definitions, seen) : [];
  const stops = [...inherited, ...parseSvgGradientStops(definition)].sort((a, b) => a.offset - b.offset);
  if (stops.length === 0) return undefined;
  if (stops.length === 1) return { color: stops[0]!.color, opacity: stops[0]!.opacity };
  const midpoint = sampleGradientColor(stops, 0.5);
  const averageOpacity = stops.reduce((sum, stop) => sum + stop.opacity, 0) / stops.length;
  return { color: midpoint, opacity: averageOpacity };
}

function resolveSvgGradientStops(id: string, definitions: Map<string, string>, seen: Set<string>): SvgGradientStop[] {
  if (seen.has(id)) return [];
  seen.add(id);
  const definition = definitions.get(id);
  if (!definition) return [];
  const root = /^<([a-zA-Z][\w:-]*)([^>]*)>/i.exec(definition);
  const rootAttrs = parseAttributes(root?.[2] ?? "");
  const href = rootAttrs.get("href") ?? rootAttrs.get("xlink:href");
  const inherited = href?.startsWith("#") ? resolveSvgGradientStops(href.slice(1), definitions, seen) : [];
  return [...inherited, ...parseSvgGradientStops(definition)];
}

function parseSvgGradientStops(definition: string): SvgGradientStop[] {
  const stops: SvgGradientStop[] = [];
  for (const match of definition.matchAll(/<stop\b([^>]*?)\/?>/gi)) {
    const attrs = parseAttributes(match[1] ?? "");
    const color = colorToHex(attrs.get("stop-color") ?? "#000000");
    const opacity = numberAttr(attrs, "stop-opacity", 1);
    stops.push({ offset: parseSvgOffset(attrs.get("offset")), color, opacity });
  }
  return stops;
}

function parseSvgOffset(value: string | undefined): number {
  if (!value) return 0;
  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed)) return 0;
  return value.trim().endsWith("%") ? Math.min(1, Math.max(0, parsed / 100)) : Math.min(1, Math.max(0, parsed));
}

function sampleGradientColor(stops: readonly SvgGradientStop[], offset: number): string {
  const first = stops[0]!;
  if (offset <= first.offset) return first.color;
  for (let index = 1; index < stops.length; index += 1) {
    const previous = stops[index - 1]!;
    const next = stops[index]!;
    if (offset <= next.offset) {
      const span = Math.max(1e-12, next.offset - previous.offset);
      return interpolateColor(previous.color, next.color, (offset - previous.offset) / span);
    }
  }
  return stops.at(-1)!.color;
}

type Matrix2D = readonly [number, number, number, number, number, number];

function identityMatrix(): Matrix2D {
  return [1, 0, 0, 1, 0, 0];
}

function viewBoxMatrix(attrs: Map<string, string>, options: SvgMobjectOptions): Matrix2D {
  const viewBox = stringAttr(attrs, "viewBox");
  const viewBoxValues = viewBox?.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi)?.map(Number) ?? [];
  if (viewBoxValues.length >= 4) {
    const [minX, minY, width, height] = viewBoxValues as [number, number, number, number];
    if (Math.abs(width) < 1e-12 || Math.abs(height) < 1e-12) return identityMatrix();
    const targetWidth = options.width ?? numberAttr(attrs, "width", width);
    const targetHeight = options.height ?? numberAttr(attrs, "height", height);
    const sx = targetWidth / width;
    const sy = targetHeight / height;
    return [sx, 0, 0, sy, -sx * minX, -sy * minY];
  }

  const sourceWidth = numberAttr(attrs, "width", 0);
  const sourceHeight = numberAttr(attrs, "height", 0);
  if (sourceWidth <= 0 || sourceHeight <= 0 || (options.width === undefined && options.height === undefined)) return identityMatrix();
  const sx = (options.width ?? sourceWidth) / sourceWidth;
  const sy = (options.height ?? sourceHeight) / sourceHeight;
  return [sx, 0, 0, sy, 0, 0];
}

function parseTransform(transform: string | undefined): Matrix2D {
  let matrix: Matrix2D = identityMatrix();
  if (!transform) return matrix;
  for (const match of transform.matchAll(/(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/gi)) {
    const name = match[1]!.toLowerCase();
    const values = (match[2]!.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) ?? []).map(Number);
    let next: Matrix2D = [1, 0, 0, 1, 0, 0];
    if (name === "matrix" && values.length >= 6) {
      next = [values[0]!, values[1]!, values[2]!, values[3]!, values[4]!, values[5]!];
    } else if (name === "translate") {
      next = [1, 0, 0, 1, values[0] ?? 0, values[1] ?? 0];
    } else if (name === "scale") {
      next = [values[0] ?? 1, 0, 0, values[1] ?? values[0] ?? 1, 0, 0];
    } else if (name === "rotate") {
      const angle = ((values[0] ?? 0) * Math.PI) / 180;
      const rotation: Matrix2D = [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0];
      if (values.length >= 3) {
        const cx = values[1]!;
        const cy = values[2]!;
        next = multiplySvgMatrices(multiplySvgMatrices([1, 0, 0, 1, cx, cy], rotation), [1, 0, 0, 1, -cx, -cy]);
      } else {
        next = rotation;
      }
    } else if (name === "skewx") {
      next = [1, 0, Math.tan(((values[0] ?? 0) * Math.PI) / 180), 1, 0, 0];
    } else if (name === "skewy") {
      next = [1, Math.tan(((values[0] ?? 0) * Math.PI) / 180), 0, 1, 0, 0];
    }
    matrix = multiplySvgMatrices(matrix, next);
  }
  return matrix;
}

function multiplySvgMatrices(left: Matrix2D, right: Matrix2D): Matrix2D {
  const [a1, b1, c1, d1, e1, f1] = left;
  const [a2, b2, c2, d2, e2, f2] = right;
  return [
    a1 * a2 + c1 * b2,
    b1 * a2 + d1 * b2,
    a1 * c2 + c1 * d2,
    b1 * c2 + d1 * d2,
    a1 * e2 + c1 * f2 + e1,
    b1 * e2 + d1 * f2 + f1
  ];
}

function applySvgTransform(object: Mobject, matrix: Matrix2D): void {
  if (isIdentity(matrix)) return;
  const [a, b, c, d, e, f] = matrix;
  object.applyFunction(([x, y, z]): Point3 => [a * x - c * y + e, -b * x + d * y - f, z]);
}

function isIdentity(matrix: Matrix2D): boolean {
  return (
    Math.abs(matrix[0] - 1) < 1e-12 &&
    Math.abs(matrix[1]) < 1e-12 &&
    Math.abs(matrix[2]) < 1e-12 &&
    Math.abs(matrix[3] - 1) < 1e-12 &&
    Math.abs(matrix[4]) < 1e-12 &&
    Math.abs(matrix[5]) < 1e-12
  );
}

function pathFromD(d: string, options: VMobjectOptions): VMobject {
  const tokens = d.match(/[MmLlHhVvCcSsQqTtAaZz]|-?\d*\.?\d+(?:e[-+]?\d+)?/g) ?? [];
  const points: VectorLike[] = [];
  let index = 0;
  let command = "";
  let cursor: [number, number] = [0, 0];
  let lastControl: [number, number] | null = null;
  let closed = false;
  while (index < tokens.length) {
    const token = tokens[index++]!;
    if (/^[A-Za-z]$/.test(token)) command = token;
    else index -= 1;

    if (command === "M" || command === "L" || command === "m" || command === "l") {
      const x = Number(tokens[index++] ?? 0);
      const y = Number(tokens[index++] ?? 0);
      cursor = command === command.toLowerCase() ? [cursor[0] + x, cursor[1] + y] : [x, y];
      points.push([cursor[0], -cursor[1], 0]);
      lastControl = null;
      if (command === "M") command = "L";
      if (command === "m") command = "l";
    } else if (command === "H" || command === "h") {
      const x = Number(tokens[index++] ?? 0);
      cursor = command === "h" ? [cursor[0] + x, cursor[1]] : [x, cursor[1]];
      points.push([cursor[0], -cursor[1], 0]);
      lastControl = null;
    } else if (command === "V" || command === "v") {
      const y = Number(tokens[index++] ?? 0);
      cursor = command === "v" ? [cursor[0], cursor[1] + y] : [cursor[0], y];
      points.push([cursor[0], -cursor[1], 0]);
      lastControl = null;
    } else if (command === "C" || command === "c") {
      const c1 = readPoint(tokens, index, cursor, command === "c");
      index += 2;
      const c2 = readPoint(tokens, index, cursor, command === "c");
      index += 2;
      const end = readPoint(tokens, index, cursor, command === "c");
      index += 2;
      appendCubic(points, cursor, c1, c2, end);
      cursor = end;
      lastControl = c2;
    } else if (command === "S" || command === "s") {
      const c1: [number, number] = lastControl ? [2 * cursor[0] - lastControl[0], 2 * cursor[1] - lastControl[1]] : cursor;
      const c2 = readPoint(tokens, index, cursor, command === "s");
      index += 2;
      const end = readPoint(tokens, index, cursor, command === "s");
      index += 2;
      appendCubic(points, cursor, c1, c2, end);
      cursor = end;
      lastControl = c2;
    } else if (command === "Q" || command === "q") {
      const c = readPoint(tokens, index, cursor, command === "q");
      index += 2;
      const end = readPoint(tokens, index, cursor, command === "q");
      index += 2;
      appendQuadratic(points, cursor, c, end);
      cursor = end;
      lastControl = c;
    } else if (command === "T" || command === "t") {
      const c: [number, number] = lastControl ? [2 * cursor[0] - lastControl[0], 2 * cursor[1] - lastControl[1]] : cursor;
      const end = readPoint(tokens, index, cursor, command === "t");
      index += 2;
      appendQuadratic(points, cursor, c, end);
      cursor = end;
      lastControl = c;
    } else if (command === "A" || command === "a") {
      const rx = Number(tokens[index++] ?? 0);
      const ry = Number(tokens[index++] ?? 0);
      const rotation = Number(tokens[index++] ?? 0);
      const largeArcFlag = Number(tokens[index++] ?? 0) !== 0;
      const sweepFlag = Number(tokens[index++] ?? 0) !== 0;
      const end = readPoint(tokens, index, cursor, command === "a");
      index += 2;
      appendArc(points, cursor, end, rx, ry, rotation, largeArcFlag, sweepFlag);
      cursor = end;
      lastControl = null;
    } else if (command === "Z" || command === "z") {
      closed = true;
    } else {
      index += 1;
    }
  }
  const object = new VMobject(options).setPoints(points);
  object.closed = closed;
  return object;
}

function removeConsecutiveDuplicatePoints(points: readonly Point3[]): Point3[] {
  return points.filter((value, index) => index === 0 || distance(value, points[index - 1]!) > 1e-9);
}

function appendArc(
  points: VectorLike[],
  start: [number, number],
  end: [number, number],
  rxInput: number,
  ryInput: number,
  xAxisRotation: number,
  largeArc: boolean,
  sweep: boolean
): void {
  let rx = Math.abs(rxInput);
  let ry = Math.abs(ryInput);
  if (rx === 0 || ry === 0) {
    points.push([end[0], -end[1], 0]);
    return;
  }

  const phi = (xAxisRotation * Math.PI) / 180;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);
  const dx = (start[0] - end[0]) / 2;
  const dy = (start[1] - end[1]) / 2;
  const x1p = cosPhi * dx + sinPhi * dy;
  const y1p = -sinPhi * dx + cosPhi * dy;
  const lambda = x1p ** 2 / rx ** 2 + y1p ** 2 / ry ** 2;
  if (lambda > 1) {
    const scale = Math.sqrt(lambda);
    rx *= scale;
    ry *= scale;
  }

  const numerator = rx ** 2 * ry ** 2 - rx ** 2 * y1p ** 2 - ry ** 2 * x1p ** 2;
  const denominator = rx ** 2 * y1p ** 2 + ry ** 2 * x1p ** 2;
  const sign = largeArc === sweep ? -1 : 1;
  const factor = sign * Math.sqrt(Math.max(0, numerator / Math.max(denominator, 1e-12)));
  const cxp = (factor * rx * y1p) / ry;
  const cyp = (-factor * ry * x1p) / rx;
  const cx = cosPhi * cxp - sinPhi * cyp + (start[0] + end[0]) / 2;
  const cy = sinPhi * cxp + cosPhi * cyp + (start[1] + end[1]) / 2;

  const startAngle = angleBetween([1, 0], [(x1p - cxp) / rx, (y1p - cyp) / ry]);
  let deltaAngle = angleBetween([(x1p - cxp) / rx, (y1p - cyp) / ry], [(-x1p - cxp) / rx, (-y1p - cyp) / ry]);
  if (!sweep && deltaAngle > 0) deltaAngle -= Math.PI * 2;
  if (sweep && deltaAngle < 0) deltaAngle += Math.PI * 2;

  const steps = Math.max(8, Math.ceil(Math.abs(deltaAngle) / (Math.PI / 12)));
  for (let step = 1; step <= steps; step += 1) {
    const theta = startAngle + (deltaAngle * step) / steps;
    const x = cx + rx * Math.cos(theta) * cosPhi - ry * Math.sin(theta) * sinPhi;
    const y = cy + rx * Math.cos(theta) * sinPhi + ry * Math.sin(theta) * cosPhi;
    points.push([x, -y, 0]);
  }
}

function angleBetween(a: readonly [number, number], b: readonly [number, number]): number {
  const dot = a[0] * b[0] + a[1] * b[1];
  const det = a[0] * b[1] - a[1] * b[0];
  return Math.atan2(det, dot);
}

function readPoint(tokens: string[], index: number, cursor: [number, number], relative: boolean): [number, number] {
  const x = Number(tokens[index] ?? 0);
  const y = Number(tokens[index + 1] ?? 0);
  return relative ? [cursor[0] + x, cursor[1] + y] : [x, y];
}

function appendCubic(points: VectorLike[], start: [number, number], c1: [number, number], c2: [number, number], end: [number, number]): void {
  for (let step = 1; step <= 12; step += 1) {
    const t = step / 12;
    const mt = 1 - t;
    const x = mt ** 3 * start[0] + 3 * mt ** 2 * t * c1[0] + 3 * mt * t ** 2 * c2[0] + t ** 3 * end[0];
    const y = mt ** 3 * start[1] + 3 * mt ** 2 * t * c1[1] + 3 * mt * t ** 2 * c2[1] + t ** 3 * end[1];
    points.push([x, -y, 0]);
  }
}

function appendQuadratic(points: VectorLike[], start: [number, number], control: [number, number], end: [number, number]): void {
  for (let step = 1; step <= 12; step += 1) {
    const t = step / 12;
    const mt = 1 - t;
    const x = mt ** 2 * start[0] + 2 * mt * t * control[0] + t ** 2 * end[0];
    const y = mt ** 2 * start[1] + 2 * mt * t * control[1] + t ** 2 * end[1];
    points.push([x, -y, 0]);
  }
}
