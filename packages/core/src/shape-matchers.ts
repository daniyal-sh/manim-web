import { RED, WHITE, type Color } from "./color.js";
import { Mobject } from "./mobject.js";
import { Arrow, Dot, Line, Polygram, Rectangle } from "./shapes.js";
import { Tex, Text, type TextOptions } from "./text.js";
import { VGroup, VMobject, type VMobjectOptions } from "./vmobject.js";
import { DEFAULT_FRAME_HEIGHT, DEFAULT_FRAME_WIDTH, LEFT, type VectorLike } from "./vector.js";
import { Brace } from "./svg.js";

export class SurroundingRectangle extends Rectangle {
  readonly targetMobject: Mobject;
  readonly buff: number;

  constructor(mobject: Mobject, buff = 0.1, options: VMobjectOptions = {}) {
    const box = mobject.getBoundingBox();
    super(box.width + 2 * buff, box.height + 2 * buff, { ...options, fill: null, stroke: options.stroke ?? WHITE, strokeWidth: options.strokeWidth ?? options.stroke_width ?? 2, opacity: options.opacity });
    this.moveTo(box.center);
    this.targetMobject = mobject;
    this.buff = buff;
  }

  getTargetMobject(): Mobject {
    return this.targetMobject;
  }

  get_target_mobject(): Mobject {
    return this.getTargetMobject();
  }

  getBuff(): number {
    return this.buff;
  }

  get_buff(): number {
    return this.getBuff();
  }
}

export class BackgroundRectangle extends SurroundingRectangle {
  readonly backgroundColor: Color;
  readonly backgroundOpacity: number;

  constructor(mobject: Mobject, color: Color = "#000000", opacity = 0.75, buff = 0.1) {
    super(mobject, buff, { fill: color, stroke: null, strokeWidth: 0, opacity });
    this.setFill(color, opacity);
    this.backgroundColor = color;
    this.backgroundOpacity = opacity;
  }

  getBackgroundColor(): Color {
    return this.backgroundColor;
  }

  get_background_color(): Color {
    return this.getBackgroundColor();
  }

  getBackgroundOpacity(): number {
    return this.backgroundOpacity;
  }

  get_background_opacity(): number {
    return this.getBackgroundOpacity();
  }
}

export class ScreenRectangle extends Rectangle {
  readonly screenHeight: number;
  readonly aspectRatio: number;

  constructor(height = DEFAULT_FRAME_HEIGHT, options: VMobjectOptions = {}) {
    const aspectRatio = DEFAULT_FRAME_WIDTH / DEFAULT_FRAME_HEIGHT;
    super(height * aspectRatio, height, { ...options, fill: null, stroke: options.stroke ?? WHITE, strokeWidth: options.strokeWidth ?? options.stroke_width ?? 2, opacity: options.opacity });
    this.screenHeight = height;
    this.aspectRatio = aspectRatio;
  }

  getScreenHeight(): number {
    return this.screenHeight;
  }

  get_screen_height(): number {
    return this.getScreenHeight();
  }

  getAspectRatio(): number {
    return this.aspectRatio;
  }

  get_aspect_ratio(): number {
    return this.getAspectRatio();
  }
}

export class FullScreenRectangle extends Rectangle {
  constructor(options: VMobjectOptions = {}) {
    super(DEFAULT_FRAME_WIDTH, DEFAULT_FRAME_HEIGHT, { ...options, fill: options.fill ?? null, stroke: options.stroke ?? WHITE, strokeWidth: options.strokeWidth ?? options.stroke_width ?? 2, opacity: options.opacity });
  }
}

export class Underline extends Line {
  readonly targetMobject: Mobject;
  readonly buff: number;

  constructor(mobject: Mobject, buff = 0.1, options: VMobjectOptions = {}) {
    const box = mobject.getBoundingBox();
    super([box.min[0], box.min[1] - buff, box.center[2]], [box.max[0], box.min[1] - buff, box.center[2]], options);
    this.targetMobject = mobject;
    this.buff = buff;
  }

  getTargetMobject(): Mobject {
    return this.targetMobject;
  }

  get_target_mobject(): Mobject {
    return this.getTargetMobject();
  }

  getBuff(): number {
    return this.buff;
  }

  get_buff(): number {
    return this.getBuff();
  }
}

export class Cross extends VGroup {
  readonly targetMobject: Mobject;
  readonly descendingLine: Line;
  readonly ascendingLine: Line;

  constructor(mobject: Mobject, options: VMobjectOptions = {}) {
    const box = mobject.getBoundingBox();
    const descendingLine = new Line([box.min[0], box.min[1], box.center[2]], [box.max[0], box.max[1], box.center[2]], { ...options, stroke: options.stroke ?? RED, strokeWidth: options.strokeWidth ?? options.stroke_width ?? 4 });
    const ascendingLine = new Line([box.min[0], box.max[1], box.center[2]], [box.max[0], box.min[1], box.center[2]], { ...options, stroke: options.stroke ?? RED, strokeWidth: options.strokeWidth ?? options.stroke_width ?? 4 });
    super(
      descendingLine,
      ascendingLine
    );
    this.targetMobject = mobject;
    this.descendingLine = descendingLine;
    this.ascendingLine = ascendingLine;
  }

  getTargetMobject(): Mobject {
    return this.targetMobject;
  }

  get_target_mobject(): Mobject {
    return this.getTargetMobject();
  }

  getLines(): [Line, Line] {
    return [this.descendingLine, this.ascendingLine];
  }

  get_lines(): [Line, Line] {
    return this.getLines();
  }

  getDescendingLine(): Line {
    return this.descendingLine;
  }

  get_descending_line(): Line {
    return this.getDescendingLine();
  }

  getAscendingLine(): Line {
    return this.ascendingLine;
  }

  get_ascending_line(): Line {
    return this.getAscendingLine();
  }
}

export class Label extends VGroup {
  readonly labelMobject: Text;
  readonly direction: readonly [number, number, number];
  readonly buff: number;

  constructor(
    readonly label: string | Text,
    readonly target: Mobject,
    options: { direction?: readonly [number, number, number]; buff?: number; fontSize?: number; font_size?: number } = {}
  ) {
    const labelMobject = typeof label === "string" ? new Text(label, { fontSize: options.fontSize ?? options.font_size ?? 28 }) : label;
    const direction = options.direction ?? [0, 1, 0];
    const buff = options.buff ?? 0.2;
    labelMobject.nextTo(target, direction, buff);
    super(labelMobject);
    this.labelMobject = labelMobject;
    this.direction = direction;
    this.buff = buff;
  }

  getLabel(): Text {
    return this.labelMobject;
  }

  get_label(): Text {
    return this.getLabel();
  }

  getTarget(): Mobject {
    return this.target;
  }

  get_target(): Mobject {
    return this.getTarget();
  }

  getDirection(): readonly [number, number, number] {
    return this.direction;
  }

  get_direction(): readonly [number, number, number] {
    return this.getDirection();
  }

  getBuff(): number {
    return this.buff;
  }

  get_buff(): number {
    return this.getBuff();
  }
}

export class Title extends VGroup {
  readonly title: Text;
  readonly underline?: Underline;

  constructor(text: string | Text, options: TextOptions & { includeUnderline?: boolean; include_underline?: boolean; matchUnderlineWidthToText?: boolean; match_underline_width_to_text?: boolean } = {}) {
    const title = typeof text === "string" ? new Text(text, { ...options, fontSize: options.fontSize ?? options.font_size ?? 48 }) : text;
    title.moveTo([0, DEFAULT_FRAME_HEIGHT / 2 - 0.45, 0]);
    const includeUnderline = options.includeUnderline ?? options.include_underline ?? true;
    const underline = includeUnderline ? new Underline(title, 0.08) : undefined;
    if (underline && (options.matchUnderlineWidthToText ?? options.match_underline_width_to_text ?? true)) {
      underline.scaleToFitWidth(title.getBoundingBox().width);
    }
    super(...(underline ? [title, underline] : [title]));
    this.title = title;
    if (underline) this.underline = underline;
  }

  getTitle(): Text {
    return this.title;
  }

  get_title(): Text {
    return this.getTitle();
  }

  getUnderline(): Underline | undefined {
    return this.underline;
  }

  get_underline(): Underline | undefined {
    return this.getUnderline();
  }
}

export class BulletedList extends VGroup {
  readonly items: Text[] = [];
  readonly bullets: Dot[] = [];

  constructor(...items: Array<string | Text | (TextOptions & { buff?: number; bulletRadius?: number; bullet_radius?: number; dotScaleFactor?: number; dot_scale_factor?: number })>) {
    const options = extractBulletedListOptions(items);
    const fontSize = options.fontSize ?? options.font_size ?? 36;
    const rows = (items as Array<string | Text>).map((item) => {
      const text = typeof item === "string" ? new Text(item, { ...options, fontSize }) : item;
      const bulletRadius = options.bulletRadius ?? options.bullet_radius ?? 0.08 * (options.dotScaleFactor ?? options.dot_scale_factor ?? 1);
      const bullet = new Dot([0, 0, 0], bulletRadius, options.color ?? WHITE);
      bullet.nextTo(text, LEFT, options.buff ?? 0.18);
      return new VGroup(bullet, text);
    });
    super(...rows);
    rows.forEach((row, index) => {
      row.moveTo([0, -index * (fontSize / 70 + (options.buff ?? 0.18)), 0]);
      const [bullet, text] = row.submobjects;
      if (bullet instanceof Dot) this.bullets.push(bullet);
      if (text instanceof Text) this.items.push(text);
    });
    this.moveTo([0, 0, 0]);
  }

  getItems(): Text[] {
    return [...this.items];
  }

  get_items(): Text[] {
    return this.getItems();
  }

  getBullets(): Dot[] {
    return [...this.bullets];
  }

  get_bullets(): Dot[] {
    return this.getBullets();
  }

  fadeAllBut(index: number, opacity = 0.25): this {
    this.items.forEach((item, itemIndex) => item.setOpacity(itemIndex === index ? 1 : opacity));
    this.bullets.forEach((bullet, itemIndex) => bullet.setOpacity(itemIndex === index ? 1 : opacity));
    return this;
  }

  fade_all_but(index: number, opacity = 0.25): this {
    return this.fadeAllBut(index, opacity);
  }
}

export class LabeledLine extends VGroup {
  readonly line: Line;
  readonly labelMobject: Text;

  constructor(start: readonly [number, number, number], end: readonly [number, number, number], label: string | Text, options: VMobjectOptions & { fontSize?: number; font_size?: number } = {}) {
    const line = new Line(start, end, options);
    const text = typeof label === "string" ? new Text(label, { fontSize: options.fontSize ?? options.font_size ?? 28 }) : label;
    text.moveTo([(start[0] + end[0]) / 2, (start[1] + end[1]) / 2 + 0.25, (start[2] + end[2]) / 2]);
    super(line, text);
    this.line = line;
    this.labelMobject = text;
  }

  getLine(): Line {
    return this.line;
  }

  get_line(): Line {
    return this.getLine();
  }

  getLabel(): Text {
    return this.labelMobject;
  }

  get_label(): Text {
    return this.getLabel();
  }
}

export class LabeledArrow extends VGroup {
  readonly arrow: Arrow;
  readonly labelMobject: Text;

  constructor(start: readonly [number, number, number], end: readonly [number, number, number], label: string | Text, options: VMobjectOptions & { fontSize?: number; font_size?: number } = {}) {
    const arrow = new Arrow(start, end, options);
    const text = typeof label === "string" ? new Text(label, { fontSize: options.fontSize ?? options.font_size ?? 28 }) : label;
    text.moveTo([(start[0] + end[0]) / 2, (start[1] + end[1]) / 2 + 0.25, (start[2] + end[2]) / 2]);
    super(arrow, text);
    this.arrow = arrow;
    this.labelMobject = text;
  }

  getArrow(): Arrow {
    return this.arrow;
  }

  get_arrow(): Arrow {
    return this.getArrow();
  }

  getLabel(): Text {
    return this.labelMobject;
  }

  get_label(): Text {
    return this.getLabel();
  }
}

export interface LabeledPolygramOptions extends VMobjectOptions {
  label?: string | Text;
  precision?: number;
  labelConfig?: TextOptions;
  label_config?: TextOptions;
  boxConfig?: VMobjectOptions & { buff?: number };
  box_config?: VMobjectOptions & { buff?: number };
  frameConfig?: VMobjectOptions;
  frame_config?: VMobjectOptions;
}

export class LabeledPolygram extends Polygram {
  readonly pole: readonly [number, number, number];
  readonly radius: number;
  readonly labelMobject: Text;
  readonly labelBox: BackgroundRectangle;
  readonly labelFrame: SurroundingRectangle;
  readonly precision: number;

  constructor(vertexGroups: readonly VectorLike[] | readonly (readonly VectorLike[])[], labelOrOptions: string | Text | LabeledPolygramOptions = "", options: LabeledPolygramOptions = {}) {
    const settings = typeof labelOrOptions === "object" && !(labelOrOptions instanceof Text) && !Array.isArray(labelOrOptions) ? labelOrOptions : options;
    const label = typeof labelOrOptions === "string" || labelOrOptions instanceof Text ? labelOrOptions : settings.label ?? "";
    super(vertexGroups, settings);
    this.precision = settings.precision ?? 0.01;
    const result = findPolylabelPole(this.getVertexGroups(), this.precision);
    this.pole = result.pole;
    this.radius = result.radius;
    this.labelMobject = typeof label === "string" ? new Text(label, settings.labelConfig ?? settings.label_config ?? {}) : label;
    if (this.radius > 0) {
      const scale = Math.min(1, (this.radius * 1.4) / Math.max(this.labelMobject.getWidth(), this.labelMobject.getHeight(), 1e-12));
      this.labelMobject.scale(scale);
    }
    this.labelMobject.moveTo(this.pole);
    const boxConfig = settings.boxConfig ?? settings.box_config ?? {};
    this.labelBox = new BackgroundRectangle(this.labelMobject, boxConfig.fill ?? "#000000", boxConfig.opacity ?? 0.75, boxConfig.buff ?? 0.08);
    this.labelFrame = new SurroundingRectangle(this.labelMobject, boxConfig.buff ?? 0.08, settings.frameConfig ?? settings.frame_config ?? {});
    this.add(this.labelBox, this.labelFrame, this.labelMobject);
  }

  getPole(): readonly [number, number, number] {
    return this.pole;
  }

  get_pole(): readonly [number, number, number] {
    return this.getPole();
  }

  getLabel(): Text {
    return this.labelMobject;
  }

  get_label(): Text {
    return this.getLabel();
  }

  getLabelBox(): BackgroundRectangle {
    return this.labelBox;
  }

  get_label_box(): BackgroundRectangle {
    return this.getLabelBox();
  }

  getLabelFrame(): SurroundingRectangle {
    return this.labelFrame;
  }

  get_label_frame(): SurroundingRectangle {
    return this.getLabelFrame();
  }

  getRadius(): number {
    return this.radius;
  }

  get_radius(): number {
    return this.getRadius();
  }

  getPrecision(): number {
    return this.precision;
  }

  get_precision(): number {
    return this.getPrecision();
  }
}

export class Cutout extends VGroup {
  readonly mainShape: VMobject;
  readonly cutoutShapes: VMobject[];

  constructor(mainShape: VMobject, ...cutouts: VMobject[]) {
    const copiedMainShape = mainShape.copy();
    const copiedCutouts = cutouts.map((shape) => shape.copy().setFill("#000000", 1).setStroke(null, 0));
    super(copiedMainShape, ...copiedCutouts);
    this.mainShape = copiedMainShape;
    this.cutoutShapes = copiedCutouts;
  }

  getMainShape(): VMobject {
    return this.mainShape;
  }

  get_main_shape(): VMobject {
    return this.getMainShape();
  }

  getCutouts(): VMobject[] {
    return [...this.cutoutShapes];
  }

  get_cutouts(): VMobject[] {
    return this.getCutouts();
  }
}

export class BraceLabel extends VGroup {
  readonly brace: Brace;
  readonly labelMobject: Text;

  constructor(
    mobject: Mobject,
    label: string | Text,
    direction: VectorLike = [0, -1, 0],
    options: VMobjectOptions & { buff?: number; fontSize?: number; font_size?: number } = {}
  ) {
    const box = mobject.getBoundingBox();
    const horizontal = Math.abs(direction[0]) >= Math.abs(direction[1]);
    const brace = new Brace(horizontal ? box.height : box.width, 0.35, options);
    if (horizontal) brace.rotate(Math.PI / 2);
    brace.nextTo(mobject, direction, options.buff ?? 0.1);
    const text = typeof label === "string" ? new Text(label, { fontSize: options.fontSize ?? options.font_size ?? 28 }) : label;
    text.nextTo(brace, direction, options.buff ?? 0.1);
    super(brace, text);
    this.brace = brace;
    this.labelMobject = text;
  }

  getBrace(): Brace {
    return this.brace;
  }

  get_brace(): Brace {
    return this.getBrace();
  }

  getLabel(): Text {
    return this.labelMobject;
  }

  get_label(): Text {
    return this.getLabel();
  }
}

export class BraceText extends BraceLabel {
  constructor(mobject: Mobject, text: string, direction: VectorLike = [0, -1, 0], options: VMobjectOptions & { buff?: number; fontSize?: number; font_size?: number } = {}) {
    super(mobject, new Text(text, { fontSize: options.fontSize ?? options.font_size ?? 28 }), direction, options);
  }
}

export class BraceTex extends BraceLabel {
  constructor(mobject: Mobject, tex: string, direction: VectorLike = [0, -1, 0], options: VMobjectOptions & { buff?: number; fontSize?: number; font_size?: number } = {}) {
    super(mobject, new Tex(tex, { fontSize: options.fontSize ?? options.font_size ?? 28 }), direction, options);
  }
}

function findPolylabelPole(vertexGroups: readonly (readonly VectorLike[])[], precision: number): { pole: readonly [number, number, number]; radius: number } {
  const outer = vertexGroups[0]?.map((value) => [value[0], value[1], value[2] ?? 0] as const) ?? [];
  if (outer.length === 0) return { pole: [0, 0, 0], radius: 0 };
  const xs = outer.map((value) => value[0]);
  const ys = outer.map((value) => value[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const step = Math.max(precision, Math.min(maxX - minX, maxY - minY) / 40);
  let best: readonly [number, number, number] = centroid(outer);
  let bestDistance = signedDistanceToRings(best, vertexGroups);
  for (let x = minX; x <= maxX + 1e-9; x += step) {
    for (let y = minY; y <= maxY + 1e-9; y += step) {
      const candidate = [x, y, 0] as const;
      const candidateDistance = signedDistanceToRings(candidate, vertexGroups);
      if (candidateDistance > bestDistance) {
        best = candidate;
        bestDistance = candidateDistance;
      }
    }
  }
  return { pole: best, radius: Math.max(0, bestDistance) };
}

function centroid(points: readonly VectorLike[]): readonly [number, number, number] {
  const total = points.reduce<[number, number, number]>((sum, value) => [sum[0] + value[0], sum[1] + value[1], sum[2] + (value[2] ?? 0)], [0, 0, 0]);
  return [total[0] / points.length, total[1] / points.length, total[2] / points.length];
}

function signedDistanceToRings(point: VectorLike, rings: readonly (readonly VectorLike[])[]): number {
  const insideOuter = pointInRing(point, rings[0] ?? []);
  const insideHole = rings.slice(1).some((ring) => pointInRing(point, ring));
  const distance = Math.min(...rings.flatMap((ring) => ring.map((start, index) => distanceToSegment(point, start, ring[(index + 1) % ring.length] ?? start))));
  return insideOuter && !insideHole ? distance : -distance;
}

function pointInRing(point: VectorLike, ring: readonly VectorLike[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i]!;
    const b = ring[j]!;
    if ((a[1] > point[1]) !== (b[1] > point[1]) && point[0] < ((b[0] - a[0]) * (point[1] - a[1])) / Math.max(b[1] - a[1], 1e-12) + a[0]) inside = !inside;
  }
  return inside;
}

function distanceToSegment(point: VectorLike, start: VectorLike, end: VectorLike): number {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared <= 1e-12) return Math.hypot(point[0] - start[0], point[1] - start[1]);
  const alpha = Math.max(0, Math.min(1, ((point[0] - start[0]) * dx + (point[1] - start[1]) * dy) / lengthSquared));
  return Math.hypot(point[0] - (start[0] + alpha * dx), point[1] - (start[1] + alpha * dy));
}

function extractBulletedListOptions(items: unknown[]): TextOptions & { buff?: number; bulletRadius?: number; bullet_radius?: number; dotScaleFactor?: number; dot_scale_factor?: number } {
  const last = items.at(-1);
  if (last && typeof last === "object" && !(last instanceof Text)) {
    items.pop();
    return last as TextOptions & { buff?: number; bulletRadius?: number; bullet_radius?: number; dotScaleFactor?: number; dot_scale_factor?: number };
  }
  return {};
}
