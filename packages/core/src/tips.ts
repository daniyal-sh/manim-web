import { Polygon, Square, Circle, Triangle } from "./shapes.js";
import { angleOfVector, distance, sub, type Point3 } from "./vector.js";
import type { VMobjectOptions } from "./vmobject.js";

export interface ArrowTipOptions extends VMobjectOptions {
  length?: number;
  width?: number;
}

interface NormalizedTipOptions {
  length: number;
  width: number;
  options: VMobjectOptions;
}

export class ArrowTip extends Polygon {
  readonly tipLength: number;
  readonly tipWidth: number;

  constructor(length?: number | ArrowTipOptions, width?: number | VMobjectOptions, options?: VMobjectOptions) {
    const normalized = normalizeTipOptions(length, width, options, 0.25, 0.25);
    super(
      [
        [0, 0, 0],
        [-normalized.length, normalized.width / 2, 0],
        [-normalized.length, -normalized.width / 2, 0]
      ],
      {
        ...normalized.options,
        fill: normalized.options.fill ?? normalized.options.stroke ?? "#ffffff",
        stroke: normalized.options.stroke ?? "#ffffff",
        strokeWidth: normalized.options.strokeWidth ?? 1
      }
    );
    this.tipLength = normalized.length;
    this.tipWidth = normalized.width;
  }

  getTipPoint(): Point3 {
    return this.transformPoint([0, 0, 0]);
  }

  get_tip_point(): Point3 {
    return this.getTipPoint();
  }

  getBase(): Point3 {
    return this.transformPoint([-this.tipLength, 0, 0]);
  }

  get_base(): Point3 {
    return this.getBase();
  }

  getLength(): number {
    return distance(this.getTipPoint(), this.getBase());
  }

  get_length(): number {
    return this.getLength();
  }

  getWidth(): number {
    return this.tipWidth * Math.abs(this.scaleFactors[1]);
  }

  get_width(): number {
    return this.getWidth();
  }

  getVector(): Point3 {
    return sub(this.getTipPoint(), this.getBase());
  }

  get_vector(): Point3 {
    return this.getVector();
  }

  getAngle(): number {
    return angleOfVector(this.getVector());
  }

  get_angle(): number {
    return this.getAngle();
  }
}

export class ArrowTriangleTip extends ArrowTip {}
export class ArrowTriangleFilledTip extends ArrowTriangleTip {}

export class StealthTip extends Polygon {
  readonly tipLength: number;
  readonly tipWidth: number;

  constructor(length?: number | ArrowTipOptions, width?: number | VMobjectOptions, options?: VMobjectOptions) {
    const normalized = normalizeTipOptions(length, width, options, 0.3, 0.22);
    super(
      [
        [0, 0, 0],
        [-normalized.length, normalized.width / 2, 0],
        [-normalized.length * 0.72, 0, 0],
        [-normalized.length, -normalized.width / 2, 0]
      ],
      {
        ...normalized.options,
        fill: normalized.options.fill ?? normalized.options.stroke ?? "#ffffff",
        stroke: normalized.options.stroke ?? "#ffffff",
        strokeWidth: normalized.options.strokeWidth ?? 1
      }
    );
    this.tipLength = normalized.length;
    this.tipWidth = normalized.width;
  }

  getTipPoint(): Point3 {
    return this.transformPoint([0, 0, 0]);
  }

  get_tip_point(): Point3 {
    return this.getTipPoint();
  }

  getBase(): Point3 {
    return this.transformPoint([-this.tipLength, 0, 0]);
  }

  get_base(): Point3 {
    return this.getBase();
  }

  getLength(): number {
    return distance(this.getTipPoint(), this.getBase());
  }

  get_length(): number {
    return this.getLength();
  }

  getWidth(): number {
    return this.tipWidth * Math.abs(this.scaleFactors[1]);
  }

  get_width(): number {
    return this.getWidth();
  }

  getVector(): Point3 {
    return sub(this.getTipPoint(), this.getBase());
  }

  get_vector(): Point3 {
    return this.getVector();
  }

  getAngle(): number {
    return angleOfVector(this.getVector());
  }

  get_angle(): number {
    return this.getAngle();
  }
}

export class ArrowCircleTip extends Circle {
  readonly tipLength: number;
  readonly tipWidth: number;

  constructor(radius?: number | ArrowTipOptions, options?: VMobjectOptions) {
    const normalized = normalizeTipOptions(radius, options, undefined, 0.24, 0.24);
    const renderedRadius = normalized.length / 2;
    super(renderedRadius, { ...normalized.options, fill: normalized.options.fill ?? null, stroke: normalized.options.stroke ?? "#ffffff", strokeWidth: normalized.options.strokeWidth ?? 2 });
    this.tipLength = normalized.length;
    this.tipWidth = normalized.width;
    this.shift([-renderedRadius, 0, 0]);
  }

  getTipPoint(): Point3 {
    return this.transformPoint([this.tipLength / 2, 0, 0]);
  }

  get_tip_point(): Point3 {
    return this.getTipPoint();
  }

  getBase(): Point3 {
    return this.transformPoint([-this.tipLength / 2, 0, 0]);
  }

  get_base(): Point3 {
    return this.getBase();
  }

  getLength(): number {
    return distance(this.getTipPoint(), this.getBase());
  }

  get_length(): number {
    return this.getLength();
  }

  getWidth(): number {
    return this.tipWidth * Math.abs(this.scaleFactors[1]);
  }

  get_width(): number {
    return this.getWidth();
  }
}

export class ArrowCircleFilledTip extends ArrowCircleTip {
  constructor(radius?: number | ArrowTipOptions, options?: VMobjectOptions) {
    super(radius, options);
    const normalized = normalizeTipOptions(radius, options, undefined, 0.24, 0.24);
    this.setFill(normalized.options.fill ?? normalized.options.stroke ?? "#ffffff", 1);
  }
}

export class ArrowSquareTip extends Square {
  readonly tipLength: number;
  readonly tipWidth: number;

  constructor(sideLength?: number | ArrowTipOptions, options?: VMobjectOptions) {
    const normalized = normalizeTipOptions(sideLength, options, undefined, 0.18, 0.18);
    super(normalized.length, { ...normalized.options, fill: normalized.options.fill ?? null, stroke: normalized.options.stroke ?? "#ffffff", strokeWidth: normalized.options.strokeWidth ?? 2 });
    this.tipLength = normalized.length;
    this.tipWidth = normalized.width;
    this.shift([-normalized.length / 2, 0, 0]);
  }

  getTipPoint(): Point3 {
    return this.transformPoint([this.tipLength / 2, 0, 0]);
  }

  get_tip_point(): Point3 {
    return this.getTipPoint();
  }

  getBase(): Point3 {
    return this.transformPoint([-this.tipLength / 2, 0, 0]);
  }

  get_base(): Point3 {
    return this.getBase();
  }

  getLength(): number {
    return distance(this.getTipPoint(), this.getBase());
  }

  get_length(): number {
    return this.getLength();
  }

  getWidth(): number {
    return this.tipWidth * Math.abs(this.scaleFactors[1]);
  }

  get_width(): number {
    return this.getWidth();
  }
}

export class ArrowSquareFilledTip extends ArrowSquareTip {
  constructor(sideLength?: number | ArrowTipOptions, options?: VMobjectOptions) {
    super(sideLength, options);
    const normalized = normalizeTipOptions(sideLength, options, undefined, 0.18, 0.18);
    this.setFill(normalized.options.fill ?? normalized.options.stroke ?? "#ffffff", 1);
  }
}

export { Triangle };

function normalizeTipOptions(
  lengthOrOptions: number | ArrowTipOptions | undefined,
  widthOrOptions: number | VMobjectOptions | undefined,
  options: VMobjectOptions | undefined,
  defaultLength: number,
  defaultWidth: number
): NormalizedTipOptions {
  if (typeof lengthOrOptions === "object" && lengthOrOptions !== null) {
    return {
      length: lengthOrOptions.length ?? defaultLength,
      width: lengthOrOptions.width ?? lengthOrOptions.length ?? defaultWidth,
      options: lengthOrOptions
    };
  }
  if (typeof widthOrOptions === "object" && widthOrOptions !== null) {
    return {
      length: lengthOrOptions ?? defaultLength,
      width: (widthOrOptions as ArrowTipOptions).width ?? lengthOrOptions ?? defaultWidth,
      options: widthOrOptions
    };
  }
  return {
    length: lengthOrOptions ?? defaultLength,
    width: widthOrOptions ?? lengthOrOptions ?? defaultWidth,
    options: options ?? {}
  };
}
