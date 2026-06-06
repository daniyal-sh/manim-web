import { point, rotate2d, sub, type Point3, type VectorLike } from "./vector.js";
import { VGroup } from "./vmobject.js";

export abstract class CoordinateSystem extends VGroup {
  abstract readonly xRange: readonly [number, number, number];
  abstract readonly yRange: readonly [number, number, number];
  readonly zRange?: readonly [number, number, number];

  abstract coordsToPoint(x: number | VectorLike, y?: number, z?: number): Point3;
  abstract pointToCoords(point: VectorLike): readonly number[];

  coords_to_point(x: number | VectorLike, y = 0, z = 0): Point3 {
    return this.coordsToPoint(x, y, z);
  }

  c2p(x: number | VectorLike, y = 0, z = 0): Point3 {
    return this.coordsToPoint(x, y, z);
  }

  point_to_coords(point: VectorLike): readonly number[] {
    return this.pointToCoords(point);
  }

  p2c(point: VectorLike): readonly number[] {
    return this.pointToCoords(point);
  }

  getOrigin(): Point3 {
    return this.coordsToPoint(0, 0, 0);
  }

  get_origin(): Point3 {
    return this.getOrigin();
  }

  getXRange(): readonly [number, number, number] {
    return this.xRange;
  }

  get_x_range(): readonly [number, number, number] {
    return this.getXRange();
  }

  getYRange(): readonly [number, number, number] {
    return this.yRange;
  }

  get_y_range(): readonly [number, number, number] {
    return this.getYRange();
  }

  getZRange(): readonly [number, number, number] | undefined {
    return this.zRange;
  }

  get_z_range(): readonly [number, number, number] | undefined {
    return this.getZRange();
  }

  getRanges(): Array<readonly [number, number, number]> {
    return this.zRange ? [this.xRange, this.yRange, this.zRange] : [this.xRange, this.yRange];
  }

  get_ranges(): Array<readonly [number, number, number]> {
    return this.getRanges();
  }

  getDimension(): number {
    return this.zRange ? 3 : 2;
  }

  get_dimension(): number {
    return this.getDimension();
  }

  protected coordinatePointToWorld(local: VectorLike): Point3 {
    const scaled: Point3 = [
      local[0] * this.scaleFactors[0],
      local[1] * this.scaleFactors[1],
      (local[2] ?? 0) * this.scaleFactors[2]
    ];
    const rotated = rotate2d(scaled, this.rotation);
    return [rotated[0] + this.position[0], rotated[1] + this.position[1], rotated[2] + this.position[2]];
  }

  protected worldPointToCoordinateLocal(world: VectorLike): Point3 {
    const relative = rotate2d(sub(point(world), this.position), -this.rotation);
    return [
      safeCoordinateDivide(relative[0], this.scaleFactors[0]),
      safeCoordinateDivide(relative[1], this.scaleFactors[1]),
      safeCoordinateDivide(relative[2], this.scaleFactors[2])
    ];
  }
}

function safeCoordinateDivide(value: number, divisor: number): number {
  return Math.abs(divisor) <= 1e-12 ? 0 : value / divisor;
}
