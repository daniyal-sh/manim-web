import polygonClipping from "polygon-clipping/dist/polygon-clipping.esm.js";
import type { MultiPolygon, Polygon, Ring } from "polygon-clipping";
import type { RenderCommand } from "./render-command.js";
import { VMobject, type VMobjectOptions } from "./vmobject.js";
import { point, type Point3, type VectorLike } from "./vector.js";

abstract class BooleanResult extends VMobject {
  protected readonly operands: VMobject[];
  private readonly resultPolygons: MultiPolygon;
  private readonly holes: Point3[][];

  protected constructor(operands: readonly VMobject[], result: MultiPolygon, options: VMobjectOptions = {}) {
    const fallback = operands[0];
    super({
      fill: options.fill ?? fallback?.fill ?? null,
      stroke: options.stroke ?? fallback?.stroke ?? undefined,
      strokeWidth: options.strokeWidth ?? fallback?.strokeWidth,
      opacity: options.opacity ?? fallback?.opacity
    });
    this.operands = operands.map((mobject) => mobject.copy());
    this.resultPolygons = sortedPolygons(result);
    const [primary, ...additional] = this.resultPolygons;
    const [outline, ...holes] = primary ?? [];
    this.setPoints(ringToPoints(outline ?? []));
    this.closed = this.points.length > 2;
    this.holes = holes.map(ringToPoints);
    for (const polygon of additional) this.add(new BooleanPath(polygon, this));
  }

  getInputMobjects(): VMobject[] {
    return this.operands.map((mobject) => mobject.copy());
  }

  get_input_mobjects(): VMobject[] {
    return this.getInputMobjects();
  }

  getParts(): VMobject[] {
    return this.resultPolygons.map((polygon) => this.resultPart(polygon));
  }

  get_parts(): VMobject[] {
    return this.getParts();
  }

  getHoles(): VMobject[] {
    return this.resultPolygons.flatMap((polygon) => polygon.slice(1).map((ring) => this.resultPart([ring])));
  }

  get_holes(): VMobject[] {
    return this.getHoles();
  }

  getArea(): number {
    return multiPolygonArea(this.resultPolygons) * Math.abs(this.scaleFactors[0] * this.scaleFactors[1]);
  }

  get_area(): number {
    return this.getArea();
  }

  override applyFunction(function_: (point: Point3) => VectorLike): this {
    const transformedResult = this.resultPolygons.map((polygon) =>
      polygon.map((ring) => ring.map(([x, y]): [number, number] => {
        const transformed = point(function_(this.transformPoint([x, y, 0])));
        return [transformed[0], transformed[1]];
      }))
    );
    super.applyFunction(function_);
    this.resultPolygons.splice(0, this.resultPolygons.length, ...transformedResult);
    const [, ...holes] = this.resultPolygons[0] ?? [];
    this.holes.splice(0, this.holes.length, ...holes.map(ringToPoints));
    return this;
  }

  override toRenderCommands(): RenderCommand[] {
    const commands = super.toRenderCommands();
    const command = commands.find((item) => item.type === "path" && item.id === this.id);
    if (command?.type === "path" && this.holes.length > 0) command.holes = this.holes.map((ring) => ring.map((value) => this.transformPoint(value)));
    return commands;
  }

  private resultPart(polygon: Polygon): BooleanPath {
    return new BooleanPath(polygon, this)
      .scale(this.scaleFactors, [0, 0, 0])
      .rotate(this.rotation, [0, 0, 0])
      .shift(this.position);
  }
}

class BooleanPath extends VMobject {
  private readonly holes: Point3[][];

  constructor(polygon: Polygon, style: VMobject) {
    super({ fill: style.fill, stroke: style.stroke, strokeWidth: style.strokeWidth, opacity: style.opacity });
    const [outline, ...holes] = polygon;
    this.setPoints(ringToPoints(outline ?? []));
    this.closed = this.points.length > 2;
    this.holes = holes.map(ringToPoints);
  }

  override applyFunction(function_: (point: Point3) => VectorLike): this {
    this.holes.splice(0, this.holes.length, ...this.holes.map((ring) => ring.map((value) => point(function_(this.transformPoint(value))))));
    return super.applyFunction(function_);
  }

  override toRenderCommands(): RenderCommand[] {
    const commands = super.toRenderCommands();
    const command = commands.find((item) => item.type === "path" && item.id === this.id);
    if (command?.type === "path" && this.holes.length > 0) command.holes = this.holes.map((ring) => ring.map((value) => this.transformPoint(value)));
    return commands;
  }
}

export class Union extends BooleanResult {
  constructor(...items: Array<VMobject | VMobjectOptions>) {
    const { mobjects, options } = splitBooleanArgs(items);
    super(mobjects, runBoolean("union", mobjects), options);
  }

  getOutline(): VMobject {
    return this.getParts()[0] ?? new VMobject();
  }

  get_outline(): VMobject {
    return this.getOutline();
  }
}

export class Difference extends BooleanResult {
  private readonly subjectOperand: VMobject;
  private readonly subtractorOperands: VMobject[];

  constructor(subject: VMobject, ...items: Array<VMobject | VMobjectOptions>) {
    const { mobjects: subtractors, options } = splitBooleanArgs(items);
    super([subject, ...subtractors], runBoolean("difference", [subject, ...subtractors]), options);
    this.subjectOperand = subject.copy();
    this.subtractorOperands = subtractors.map((mobject) => mobject.copy());
  }

  getSubject(): VMobject {
    return this.subjectOperand.copy();
  }

  get_subject(): VMobject {
    return this.getSubject();
  }

  getSubtractors(): VMobject[] {
    return this.subtractorOperands.map((mobject) => mobject.copy());
  }

  get_subtractors(): VMobject[] {
    return this.getSubtractors();
  }
}

export class Exclusion extends BooleanResult {
  constructor(...items: Array<VMobject | VMobjectOptions>) {
    const { mobjects, options } = splitBooleanArgs(items);
    super(mobjects, runBoolean("xor", mobjects), options);
  }
}

export class Intersection extends BooleanResult {
  constructor(a: VMobject, b: VMobject, options?: VMobjectOptions);
  constructor(a: VMobject, b: VMobject, ...items: Array<VMobject | VMobjectOptions>);
  constructor(...items: Array<VMobject | VMobjectOptions>) {
    const { mobjects, options } = splitBooleanArgs(items);
    super(mobjects, runBoolean("intersection", mobjects), options);
  }
}

function runBoolean(operation: "union" | "difference" | "xor" | "intersection", mobjects: readonly VMobject[]): MultiPolygon {
  const polygons = mobjects.map(mobjectToPolygon).filter((polygon) => polygon[0]?.length && polygon[0].length >= 4);
  const [first, ...rest] = polygons;
  if (!first) return [];
  if (operation === "union") return polygonClipping.union(first, ...rest);
  if (operation === "difference") return polygonClipping.difference(first, ...rest);
  if (operation === "xor") return polygonClipping.xor(first, ...rest);
  return rest.length > 0 ? polygonClipping.intersection(first, ...rest) : [first];
}

function mobjectToPolygon(mobject: VMobject): Polygon {
  const command = mobject.toRenderCommands().find((item) => item.type === "path");
  if (command?.type !== "path") return [];
  return [pointsToRing(command.points), ...(command.holes ?? []).map(pointsToRing)];
}

function pointsToRing(points: readonly Point3[]): Ring {
  const ring = normalizePoints(points).map((value): [number, number] => [value[0], value[1]]);
  if (ring.length > 0) ring.push([...ring[0]!] as [number, number]);
  return ring;
}

function ringToPoints(ring: readonly (readonly [number, number])[]): Point3[] {
  return normalizePoints(ring.map(([x, y]) => [x, y, 0]));
}

function normalizePoints(points: readonly Point3[]): Point3[] {
  const result: Point3[] = [];
  for (const value of points) {
    const previous = result.at(-1);
    if (!previous || Math.hypot(previous[0] - value[0], previous[1] - value[1]) > 1e-9) result.push(point(value));
  }
  if (result.length > 1 && Math.hypot(result[0]![0] - result.at(-1)![0], result[0]![1] - result.at(-1)![1]) <= 1e-9) result.pop();
  return result;
}

function signedRingArea(ring: readonly (readonly [number, number])[]): number {
  return ring.reduce((area, value, index) => {
    const next = ring[(index + 1) % ring.length]!;
    return area + value[0] * next[1] - next[0] * value[1];
  }, 0) / 2;
}

function polygonArea(polygon: Polygon): number {
  const [outline, ...holes] = polygon;
  return Math.abs(signedRingArea(outline ?? [])) - holes.reduce((area, ring) => area + Math.abs(signedRingArea(ring)), 0);
}

function multiPolygonArea(polygons: MultiPolygon): number {
  return polygons.reduce((area, polygon) => area + polygonArea(polygon), 0);
}

function sortedPolygons(polygons: MultiPolygon): MultiPolygon {
  return cloneMultiPolygon(polygons).sort((a, b) => polygonArea(b) - polygonArea(a));
}

function cloneMultiPolygon(polygons: MultiPolygon): MultiPolygon {
  return polygons.map((polygon) => polygon.map((ring) => ring.map(([x, y]): [number, number] => [x, y])));
}

function splitBooleanArgs(items: readonly (VMobject | VMobjectOptions)[]): { mobjects: VMobject[]; options: VMobjectOptions } {
  const last = items.at(-1);
  const hasOptions = last !== undefined && !(last instanceof VMobject);
  const mobjects = (hasOptions ? items.slice(0, -1) : items).filter((item): item is VMobject => item instanceof VMobject);
  return { mobjects, options: hasOptions ? (last as VMobjectOptions) : {} };
}
