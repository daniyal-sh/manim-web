import { BLUE, colorGradient, interpolateColor, invertColor, type Color } from "./color.js";
import type { RateFunction } from "./rate-functions.js";
import type { RenderCommand } from "./render-command.js";
import { add, DEFAULT_FRAME_HEIGHT, DEFAULT_FRAME_WIDTH, DOWN, lerp, midpoint, mul, ORIGIN, point, RIGHT, rotate2d, sub, UP, type Point3, type VectorLike } from "./vector.js";

export type Updater<T extends Mobject = Mobject> = (mobject: T, dt: number) => void;
type StoredUpdater = (mobject: Mobject, dt: number) => void;

let nextMobjectId = 0;

export interface MobjectState {
  position: Point3;
  scale: Point3;
  rotation: number;
  opacity: number;
  zIndex: number;
  color: Color;
}

export interface BoundingBox {
  min: Point3;
  max: Point3;
  width: number;
  height: number;
  depth: number;
  center: Point3;
}

export interface ArrangeInGridOptions {
  rows?: number;
  cols?: number;
  buff?: number | readonly [number, number];
  rowBuff?: number;
  row_buff?: number;
  colBuff?: number;
  col_buff?: number;
  rowHeights?: readonly number[];
  row_heights?: readonly number[];
  colWidths?: readonly number[];
  col_widths?: readonly number[];
  flowOrder?: string;
  flow_order?: string;
  cellAlignment?: VectorLike;
  cell_alignment?: VectorLike;
}

export interface AddUpdaterOptions {
  index?: number;
  callUpdater?: boolean;
  call_updater?: boolean;
}

interface NormalizedAddUpdaterOptions {
  index: number | undefined;
  callUpdater: boolean;
}

export class Mobject {
  readonly id = `mobject-${++nextMobjectId}`;
  readonly submobjects: Mobject[] = [];
  position: Point3 = ORIGIN;
  scaleFactors: Point3 = [1, 1, 1];
  rotation = 0;
  opacity = 1;
  zIndex = 0;
  color: Color = BLUE;
  name?: string;
  backgroundRectangle?: Mobject;
  protected updaters: StoredUpdater[] = [];
  protected updatingSuspended = false;
  private savedState?: Mobject;
  target?: Mobject;

  get animate(): AnimationBuilder & this {
    return createAnimationBuilder(this);
  }

  add(...mobjects: Mobject[]): this {
    for (const mobject of mobjects) {
      if (mobject === this || this.submobjects.includes(mobject)) continue;
      this.submobjects.push(mobject);
    }
    return this;
  }

  addToBack(...mobjects: Mobject[]): this {
    for (const mobject of mobjects.reverse()) {
      if (mobject === this || this.submobjects.includes(mobject)) continue;
      this.submobjects.unshift(mobject);
    }
    return this;
  }

  remove(...mobjects: Mobject[]): this {
    for (const mobject of mobjects) {
      const index = this.submobjects.indexOf(mobject);
      if (index >= 0) this.submobjects.splice(index, 1);
    }
    return this;
  }

  clear(): this {
    this.submobjects.length = 0;
    return this;
  }

  setSubmobjects(mobjects: readonly Mobject[]): this {
    this.submobjects.splice(0, this.submobjects.length, ...mobjects);
    return this;
  }

  setSubmobject(index: number, mobject: Mobject): this {
    const normalizedIndex = normalizeSubmobjectIndex(index, this.submobjects.length);
    if (normalizedIndex === undefined || mobject === this) return this;
    this.submobjects[normalizedIndex] = mobject;
    return this;
  }

  insert(index: number, ...mobjects: Mobject[]): this {
    const valid = mobjects.filter((mobject) => mobject !== this && !this.submobjects.includes(mobject));
    this.submobjects.splice(Math.max(0, index), 0, ...valid);
    return this;
  }

  replaceSubmobject(oldMobject: Mobject, newMobject: Mobject): this {
    const index = this.submobjects.indexOf(oldMobject);
    if (index >= 0 && newMobject !== this) this.submobjects[index] = newMobject;
    return this;
  }

  swapSubmobjects(first: number | Mobject, second: number | Mobject): this {
    const firstIndex = this.resolveSubmobjectIndex(first);
    const secondIndex = this.resolveSubmobjectIndex(second);
    if (firstIndex === undefined || secondIndex === undefined) return this;
    [this.submobjects[firstIndex], this.submobjects[secondIndex]] = [this.submobjects[secondIndex]!, this.submobjects[firstIndex]!];
    return this;
  }

  removeSubmobjects(...mobjects: Mobject[]): this {
    return this.remove(...mobjects);
  }

  clearSubmobjects(): this {
    return this.clear();
  }

  getSubmobjects(): Mobject[] {
    return [...this.submobjects];
  }

  setName(name: string): this {
    this.name = name;
    return this;
  }

  getName(): string | undefined {
    return this.name;
  }

  set(properties: Partial<Omit<MobjectState, "scale"> & { scaleFactors: Point3; name: string; width: number; height: number; depth: number }>): this {
    if (properties.position) this.position = point(properties.position);
    if (properties.scaleFactors) this.scaleFactors = point(properties.scaleFactors);
    if (properties.rotation !== undefined) this.rotation = properties.rotation;
    if (properties.opacity !== undefined) this.opacity = properties.opacity;
    if (properties.zIndex !== undefined) this.zIndex = properties.zIndex;
    if (properties.color !== undefined) this.color = properties.color;
    if (properties.name !== undefined) this.name = properties.name;
    if (properties.width !== undefined) this.setWidth(properties.width);
    if (properties.height !== undefined) this.setHeight(properties.height);
    if (properties.depth !== undefined) this.setDepth(properties.depth);
    return this;
  }

  get length(): number {
    return this.submobjects.length;
  }

  at(index: number): Mobject | undefined {
    return this.submobjects.at(index);
  }

  getSubmobject(index: number): Mobject | undefined {
    return this.at(index);
  }

  getNthSubmobject(index: number): Mobject | undefined {
    return this.at(index);
  }

  getSubmobjectIndex(mobject: Mobject): number {
    return this.submobjects.indexOf(mobject);
  }

  hasSubmobject(mobject: Mobject): boolean {
    return this.submobjects.includes(mobject);
  }

  getSubmobjectsByName(name: string, recurse = false): Mobject[] {
    const candidates = recurse ? this.getFamilyWithoutSelf() : this.submobjects;
    return candidates.filter((mobject) => mobject.name === name);
  }

  first(): Mobject | undefined {
    return this.submobjects[0];
  }

  last(): Mobject | undefined {
    return this.submobjects.at(-1);
  }

  slice(start?: number, end?: number): Group {
    return new Group(...this.submobjects.slice(start, end));
  }

  mapSubmobjects<T>(mapper: (mobject: Mobject, index: number) => T): T[] {
    return this.submobjects.map(mapper);
  }

  filterSubmobjects(predicate: (mobject: Mobject, index: number) => boolean): Group {
    return new Group(...this.submobjects.filter(predicate));
  }

  applyToSubmobjects(function_: (mobject: Mobject, index: number) => void): this {
    this.submobjects.forEach(function_);
    return this;
  }

  sortSubmobjects(compareFn?: (a: Mobject, b: Mobject) => number): this {
    this.submobjects.sort(compareFn ?? ((a, b) => a.getCenter()[0] - b.getCenter()[0]));
    return this;
  }

  shuffleSubmobjects(random: () => number = Math.random): this {
    for (let index = this.submobjects.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(random() * (index + 1));
      [this.submobjects[index], this.submobjects[swapIndex]] = [this.submobjects[swapIndex]!, this.submobjects[index]!];
    }
    return this;
  }

  reverseSubmobjects(): this {
    this.submobjects.reverse();
    return this;
  }

  repeatSubmobjects(count: number): this {
    if (count <= 1 || this.submobjects.length === 0) return this;
    const originals = [...this.submobjects];
    for (let index = 1; index < count; index += 1) this.add(...originals.map((mobject) => mobject.copy()));
    return this;
  }

  private resolveSubmobjectIndex(target: number | Mobject): number | undefined {
    if (typeof target !== "number") {
      const index = this.submobjects.indexOf(target);
      return index >= 0 ? index : undefined;
    }
    return normalizeSubmobjectIndex(target, this.submobjects.length);
  }

  pushSelfIntoSubmobjects(): this {
    const copy = this.copy();
    copy.clear();
    this.applyOverAttrArrays(() => []);
    this.add(copy);
    return this;
  }

  alignSubmobjects(other: Mobject): this {
    const count = Math.max(this.submobjects.length, other.submobjects.length);
    this.addMissingSubmobjects(count - this.submobjects.length);
    other.addMissingSubmobjects(count - other.submobjects.length);
    return this;
  }

  addMissingSubmobjects(count: number): this {
    if (count <= 0) return this;
    const template = this.submobjects.at(-1);
    for (let index = 0; index < count; index += 1) {
      const copy = template?.copy() ?? new Mobject().moveTo(this.getCenter());
      copy.setOpacity(0);
      this.add(copy);
    }
    return this;
  }

  nullPointAlign(other: Mobject): this {
    if (this.hasPoints() && !other.hasPoints() && other.submobjects.length > 0) this.pushSelfIntoSubmobjects();
    if (other.hasPoints() && !this.hasPoints() && this.submobjects.length > 0) other.pushSelfIntoSubmobjects();
    return this;
  }

  alignPoints(other: Mobject): this {
    const self = this as Mobject & { alignPointsWith?: (other: Mobject) => unknown };
    const target = other as Mobject & { alignPointsWith?: (other: Mobject) => unknown };
    if (self.alignPointsWith && target.alignPointsWith) self.alignPointsWith(other);
    return this;
  }

  alignData(other: Mobject, skipPointAlignment = false): this {
    this.nullPointAlign(other);
    this.alignSubmobjects(other);
    if (!skipPointAlignment) this.alignPoints(other);
    for (let index = 0; index < this.submobjects.length; index += 1) {
      this.submobjects[index]!.alignData(other.submobjects[index]!, skipPointAlignment);
    }
    return this;
  }

  repeat(count: number): this {
    if (count <= 1) return this;
    for (const mobject of this.familyMembersWithPoints()) {
      mobject.applyOverAttrArrays((points) => Array.from({ length: count }, () => points).flat());
    }
    return this;
  }

  reversePoints(): this {
    for (const mobject of this.familyMembersWithPoints()) {
      mobject.applyOverAttrArrays((points) => [...points].reverse());
    }
    return this;
  }

  arrangeInRows(rowLength: number, buff = 0.25): this {
    return this.arrangeInGrid({ cols: Math.max(1, rowLength), buff });
  }

  arrangeInColumns(columnLength: number, buff = 0.25): this {
    return this.arrangeInGrid({ rows: Math.max(1, columnLength), buff });
  }

  copy(): this {
    const clone = Object.create(Object.getPrototypeOf(this)) as this;
    for (const [key, value] of Object.entries(this)) {
      if (key === "submobjects" || key === "savedState" || key === "target" || key === "updaters") continue;
      (clone as Record<string, unknown>)[key] =
        Array.isArray(value) || typeof value === "object" ? structuredClone(value) : value;
    }
    (clone as { submobjects: Mobject[] }).submobjects = this.submobjects.map((m) => m.copy());
    (clone as unknown as { updaters: StoredUpdater[] }).updaters = [...this.updaters];
    (clone as unknown as { updatingSuspended: boolean }).updatingSuspended = this.updatingSuspended;
    if (this.savedState) (clone as unknown as { savedState: Mobject }).savedState = this.savedState.copy();
    if (this.target) (clone as unknown as { target: Mobject }).target = this.target.copy();
    return clone;
  }

  become(other: Mobject): this {
    this.position = point(other.position);
    this.scaleFactors = point(other.scaleFactors);
    this.rotation = other.rotation;
    this.opacity = other.opacity;
    this.zIndex = other.zIndex;
    this.color = other.color;
    if (other.name === undefined) delete this.name;
    else this.name = other.name;
    this.submobjects.splice(0, this.submobjects.length, ...other.submobjects.map((m) => m.copy()));
    return this;
  }

  saveState(_useDeepcopy = false): this {
    this.savedState = this.copy();
    return this;
  }

  restore(): this {
    if (this.savedState) this.become(this.savedState);
    return this;
  }

  getSavedState(): Mobject | undefined {
    return this.savedState?.copy();
  }

  getSavedStateReference(): Mobject | undefined {
    return this.savedState;
  }

  hasSavedState(): boolean {
    return this.savedState !== undefined;
  }

  clearSavedState(): this {
    delete this.savedState;
    return this;
  }

  generateTarget(_useDeepcopy = false): this {
    this.target = this.copy();
    return this.target as this;
  }

  getTarget(): Mobject | undefined {
    return this.target;
  }

  getTargetCopy(): Mobject | undefined {
    return this.target?.copy();
  }

  hasTarget(): boolean {
    return this.target !== undefined;
  }

  clearTarget(): this {
    delete this.target;
    return this;
  }

  shift(vector: VectorLike): this {
    this.position = add(this.position, vector);
    for (const submobject of this.submobjects) submobject.shift(vector);
    return this;
  }

  moveTo(target: Mobject | VectorLike, alignedEdge: VectorLike = ORIGIN, coordinateMask: VectorLike = [1, 1, 1]): this {
    const targetPoint = target instanceof Mobject ? target.getCriticalPoint(alignedEdge) : point(target);
    const ownPoint = this.getCriticalPoint(alignedEdge);
    const mask = point(coordinateMask);
    return this.shift([
      (targetPoint[0] - ownPoint[0]) * mask[0],
      (targetPoint[1] - ownPoint[1]) * mask[1],
      (targetPoint[2] - ownPoint[2]) * mask[2]
    ]);
  }

  replace(other: Mobject, stretch = false): this {
    if (stretch) {
      this.stretchToFitWidth(other.getWidth()).stretchToFitHeight(other.getHeight()).stretchToFitDepth(other.getDepth());
    } else {
      const own = this.getBoundingBox();
      const target = other.getBoundingBox();
      const ratios = [target.width / Math.max(own.width, 1e-12), target.height / Math.max(own.height, 1e-12), target.depth / Math.max(own.depth, 1e-12)].filter(Number.isFinite);
      const scaleFactor = Math.min(...ratios.filter((ratio) => ratio > 1e-12));
      if (Number.isFinite(scaleFactor) && scaleFactor > 1e-12) this.scale(scaleFactor);
    }
    return this.moveTo(other.getCenter());
  }

  surround(other: Mobject, buff = 0.1, stretch = true): this {
    const box = other.getBoundingBox();
    if (stretch) this.stretchToFitWidth(box.width + 2 * buff).stretchToFitHeight(box.height + 2 * buff);
    else this.scaleToFitWidth(box.width + 2 * buff);
    return this.moveTo(box.center);
  }

  nextTo(other: Mobject | VectorLike, direction: VectorLike = RIGHT, buff = 0.25, alignedEdge: VectorLike = ORIGIN): this {
    const dir = normalizeDirection(direction);
    const target = other instanceof Mobject ? other.getEdgeCenter(dir) : point(other);
    const ownEdge = this.getEdgeCenter(mul(dir, -1));
    const delta = add(add(target, mul(dir, buff)), mul(ownEdge, -1));
    this.shift(delta);
    const edge = point(alignedEdge);
    if (other instanceof Mobject && Math.hypot(edge[0], edge[1], edge[2]) > 1e-12) this.alignTo(other, edge);
    return this;
  }

  arrange(direction: VectorLike = RIGHT, buff = 0.25, center = true): this {
    let cursor = 0;
    const dir = normalizeDirection(direction);
    for (const submobject of this.submobjects) {
      const box = submobject.getBoundingBox();
      const size = projectedSize(box, dir);
      submobject.moveTo(mul(dir, cursor + size / 2));
      cursor += size + buff;
    }
    if (center) this.moveTo(ORIGIN);
    return this;
  }

  arrangeSubmobjects(direction: VectorLike = RIGHT, buff = 0.25, center = true): this {
    return this.arrange(direction, buff, center);
  }

  spaceOutSubmobjects(factor = 1.5): this {
    const center = this.getCenter();
    for (const submobject of this.submobjects) {
      const subCenter = submobject.getCenter();
      submobject.shift([
        (subCenter[0] - center[0]) * (factor - 1),
        (subCenter[1] - center[1]) * (factor - 1),
        (subCenter[2] - center[2]) * (factor - 1)
      ]);
    }
    return this;
  }

  arrangeInGrid(options: ArrangeInGridOptions = {}): this {
    const count = this.submobjects.length;
    if (count === 0) return this;
    const rows = options.rows ?? Math.ceil(count / (options.cols ?? Math.ceil(Math.sqrt(count))));
    const cols = options.cols ?? Math.ceil(count / rows);
    const [rowBuff, colBuff] = gridBuffs(options);
    const placements = this.submobjects.map((_, index) => gridPlacement(index, rows, cols, options.flowOrder ?? options.flow_order ?? "rd"));
    const widths = Array.from({ length: cols }, (_, col) => options.colWidths?.[col] ?? options.col_widths?.[col] ?? Math.max(0, ...this.submobjects.filter((_, index) => placements[index]?.col === col).map((mobject) => mobject.getBoundingBox().width)));
    const heights = Array.from({ length: rows }, (_, row) => options.rowHeights?.[row] ?? options.row_heights?.[row] ?? Math.max(0, ...this.submobjects.filter((_, index) => placements[index]?.row === row).map((mobject) => mobject.getBoundingBox().height)));
    const xCenters = centersFromSizes(widths, colBuff);
    const yCenters = centersFromSizes(heights, rowBuff).map((value) => -value);
    this.submobjects.forEach((submobject, index) => {
      const { row, col } = placements[index] ?? { row: 0, col: 0 };
      const alignment = point(options.cellAlignment ?? options.cell_alignment ?? ORIGIN);
      const box = submobject.getBoundingBox();
      const xOffset = alignment[0] * Math.max(0, (widths[col] ?? 0) - box.width) / 2;
      const yOffset = alignment[1] * Math.max(0, (heights[row] ?? 0) - box.height) / 2;
      submobject.moveTo([(xCenters[col] ?? 0) + xOffset, (yCenters[row] ?? 0) + yOffset, submobject.getCenter()[2]]);
    });
    return this.moveTo(ORIGIN);
  }

  center(): this {
    return this.moveTo(ORIGIN);
  }

  toEdge(edge: VectorLike = DOWN, buff = 0.5, frameWidth = DEFAULT_FRAME_WIDTH, frameHeight = DEFAULT_FRAME_HEIGHT): this {
    const dir = normalizeDirection(edge);
    const box = this.getBoundingBox();
    const target: Point3 = [
      dir[0] > 0 ? frameWidth / 2 - buff : dir[0] < 0 ? -frameWidth / 2 + buff : box.center[0],
      dir[1] > 0 ? frameHeight / 2 - buff : dir[1] < 0 ? -frameHeight / 2 + buff : box.center[1],
      box.center[2]
    ];
    const edgePoint = this.getEdgeCenter(dir);
    return this.shift([target[0] - edgePoint[0], target[1] - edgePoint[1], target[2] - edgePoint[2]]);
  }

  alignOnBorder(direction: VectorLike, buff = 0.5, frameWidth = DEFAULT_FRAME_WIDTH, frameHeight = DEFAULT_FRAME_HEIGHT): this {
    const dir = point(direction);
    const target: Point3 = [
      Math.sign(dir[0]) * frameWidth / 2,
      Math.sign(dir[1]) * frameHeight / 2,
      0
    ];
    const pointToAlign = this.getCriticalPoint(dir);
    return this.shift([
      Math.abs(Math.sign(dir[0])) * (target[0] - pointToAlign[0] - buff * dir[0]),
      Math.abs(Math.sign(dir[1])) * (target[1] - pointToAlign[1] - buff * dir[1]),
      Math.abs(Math.sign(dir[2])) * (target[2] - pointToAlign[2] - buff * dir[2])
    ]);
  }

  toCorner(corner: VectorLike = add(UP, RIGHT), buff = 0.5, frameWidth = DEFAULT_FRAME_WIDTH, frameHeight = DEFAULT_FRAME_HEIGHT): this {
    return this.toEdge(corner, buff, frameWidth, frameHeight);
  }

  isOffScreen(buff = 0, frameWidth = DEFAULT_FRAME_WIDTH, frameHeight = DEFAULT_FRAME_HEIGHT): boolean {
    const box = this.getBoundingBox();
    return box.max[0] < -frameWidth / 2 + buff || box.min[0] > frameWidth / 2 - buff || box.max[1] < -frameHeight / 2 + buff || box.min[1] > frameHeight / 2 - buff;
  }

  shiftOntoScreen(buff = 0.5, frameWidth = DEFAULT_FRAME_WIDTH, frameHeight = DEFAULT_FRAME_HEIGHT): this {
    const box = this.getBoundingBox();
    const shift: [number, number, number] = [0, 0, 0];
    if (box.min[0] < -frameWidth / 2 + buff) shift[0] = -frameWidth / 2 + buff - box.min[0];
    if (box.max[0] > frameWidth / 2 - buff) shift[0] = frameWidth / 2 - buff - box.max[0];
    if (box.min[1] < -frameHeight / 2 + buff) shift[1] = -frameHeight / 2 + buff - box.min[1];
    if (box.max[1] > frameHeight / 2 - buff) shift[1] = frameHeight / 2 - buff - box.max[1];
    return this.shift(shift);
  }

  alignTo(other: Mobject | VectorLike, direction: VectorLike = ORIGIN): this {
    const dir = point(direction);
    const targetBox = other instanceof Mobject ? other.getBoundingBox() : boundingBoxFromPoint(other);
    const ownBox = this.getBoundingBox();
    const target = edgeCoordinate(targetBox, dir);
    const own = edgeCoordinate(ownBox, dir);
    return this.shift([dir[0] === 0 ? 0 : target[0] - own[0], dir[1] === 0 ? 0 : target[1] - own[1], dir[2] === 0 ? 0 : target[2] - own[2]]);
  }

  matchCenter(other: Mobject | VectorLike): this {
    return this.moveTo(other instanceof Mobject ? other.getCenter() : other);
  }

  matchCoordinate(other: Mobject | VectorLike, dimension: 0 | 1 | 2, direction: VectorLike = ORIGIN): this {
    const target = other instanceof Mobject ? other.getCoordinate(dimension, direction) : point(other)[dimension];
    return this.setCoordinate(target, dimension, direction);
  }

  matchX(other: Mobject | VectorLike, direction: VectorLike = ORIGIN): this {
    return this.matchCoordinate(other, 0, direction);
  }

  matchY(other: Mobject | VectorLike, direction: VectorLike = ORIGIN): this {
    return this.matchCoordinate(other, 1, direction);
  }

  matchZ(other: Mobject | VectorLike, direction: VectorLike = ORIGIN): this {
    return this.matchCoordinate(other, 2, direction);
  }

  getCoordinate(dimension: 0 | 1 | 2, direction: VectorLike = ORIGIN): number {
    return this.getEdgeCenter(direction)[dimension];
  }

  setCoordinate(value: number, dimension: 0 | 1 | 2, direction: VectorLike = ORIGIN): this {
    const current = this.getCoordinate(dimension, direction);
    const vector: [number, number, number] = [0, 0, 0];
    vector[dimension] = value - current;
    return this.shift(vector);
  }

  getX(direction: VectorLike = ORIGIN): number {
    return this.getCoordinate(0, direction);
  }

  getY(direction: VectorLike = ORIGIN): number {
    return this.getCoordinate(1, direction);
  }

  getZ(direction: VectorLike = ORIGIN): number {
    return this.getCoordinate(2, direction);
  }

  setX(value: number, direction: VectorLike = ORIGIN): this {
    return this.setCoordinate(value, 0, direction);
  }

  setY(value: number, direction: VectorLike = ORIGIN): this {
    return this.setCoordinate(value, 1, direction);
  }

  setZ(value: number, direction: VectorLike = ORIGIN): this {
    return this.setCoordinate(value, 2, direction);
  }

  matchWidth(other: Mobject, stretch = false): this {
    return stretch ? this.stretchToFitWidth(other.getWidth()) : this.scaleToFitWidth(other.getWidth());
  }

  matchHeight(other: Mobject, stretch = false): this {
    return stretch ? this.stretchToFitHeight(other.getHeight()) : this.scaleToFitHeight(other.getHeight());
  }

  matchDepth(other: Mobject, stretch = false): this {
    return stretch ? this.stretchToFitDepth(other.getDepth()) : this.scaleToFitDepth(other.getDepth());
  }

  matchDimSize(other: Mobject, dimension: 0 | 1 | 2, stretch = false): this {
    return this.rescaleToFit(other.lengthOverDim(dimension), dimension, stretch);
  }

  lengthOverDim(dimension: 0 | 1 | 2): number {
    return dimension === 0 ? this.getWidth() : dimension === 1 ? this.getHeight() : this.getDepth();
  }

  rescaleToFit(length: number, dimension: 0 | 1 | 2, stretch = false): this {
    const current = this.lengthOverDim(dimension);
    if (current <= 1e-12) return this;
    return stretch ? this.stretch(length / current, dimension) : this.scale(length / current);
  }

  matchColor(other: Mobject): this {
    return this.setColor(other.color);
  }

  matchOpacity(other: Mobject): this {
    return this.setOpacity(other.opacity);
  }

  matchZIndex(other: Mobject): this {
    return this.setZIndex(other.zIndex);
  }

  getMobjectState(): MobjectState {
    return {
      position: point(this.position),
      scale: point(this.scaleFactors),
      rotation: this.rotation,
      opacity: this.opacity,
      zIndex: this.zIndex,
      color: this.color
    };
  }

  setMobjectState(state: Partial<MobjectState>): this {
    if (state.position) this.moveTo(state.position);
    if (state.scale) this.scaleFactors = point(state.scale);
    if (state.rotation !== undefined) this.rotation = state.rotation;
    if (state.opacity !== undefined) this.setOpacity(state.opacity);
    if (state.zIndex !== undefined) this.setZIndex(state.zIndex);
    if (state.color !== undefined) this.setColor(state.color);
    return this;
  }

  copyMobjectState(other: Mobject): this {
    return this.setMobjectState(other.getMobjectState());
  }

  getStyle(): Pick<MobjectState, "color" | "opacity" | "zIndex"> {
    return {
      color: this.color,
      opacity: this.opacity,
      zIndex: this.zIndex
    };
  }

  setStyle(style: Partial<Pick<MobjectState, "color" | "opacity" | "zIndex">> = {}): this {
    if (style.color !== undefined) this.setColor(style.color);
    if (style.opacity !== undefined) this.setOpacity(style.opacity);
    if (style.zIndex !== undefined) this.setZIndex(style.zIndex);
    return this;
  }

  matchStyle(other: Mobject): this {
    return this.setStyle(other.getStyle());
  }

  matchPoints(other: Mobject, copySubmobjects = true): this {
    this.position = point(other.position);
    this.scaleFactors = point(other.scaleFactors);
    this.rotation = other.rotation;
    const own = this as unknown as Record<string, unknown>;
    const source = other as unknown as Record<string, unknown>;
    for (const attr of other.getArrayAttrs()) {
      const value = source[attr];
      if (Array.isArray(value)) own[attr] = structuredClone(value);
    }
    if (copySubmobjects) this.submobjects.splice(0, this.submobjects.length, ...other.submobjects.map((mobject) => mobject.copy()));
    return this;
  }

  stretch(factor: number, dimension: 0 | 1 | 2, aboutPoint: VectorLike = this.getCenter()): this {
    const factors: [number, number, number] = [1, 1, 1];
    factors[dimension] = factor;
    return this.scale(factors, aboutPoint);
  }

  stretchAboutPoint(factor: number, dimension: 0 | 1 | 2, aboutPoint: VectorLike): this {
    return this.stretch(factor, dimension, aboutPoint);
  }

  stretchToFitWidth(width: number): this {
    const current = this.getWidth();
    return current <= 1e-12 ? this : this.stretch(width / current, 0);
  }

  stretchToFitHeight(height: number): this {
    const current = this.getHeight();
    return current <= 1e-12 ? this : this.stretch(height / current, 1);
  }

  stretchToFitDepth(depth: number): this {
    const current = this.getDepth();
    return current <= 1e-12 ? this : this.stretch(depth / current, 2);
  }

  scaleToFitWidth(width: number): this {
    const current = this.getWidth();
    return current <= 1e-12 ? this : this.scale(width / current);
  }

  scaleToFitHeight(height: number): this {
    const current = this.getHeight();
    return current <= 1e-12 ? this : this.scale(height / current);
  }

  scaleToFitDepth(depth: number): this {
    const current = this.getDepth();
    return current <= 1e-12 ? this : this.scale(depth / current);
  }

  setWidth(width: number, stretch = false): this {
    return stretch ? this.stretchToFitWidth(width) : this.scaleToFitWidth(width);
  }

  setHeight(height: number, stretch = false): this {
    return stretch ? this.stretchToFitHeight(height) : this.scaleToFitHeight(height);
  }

  setDepth(depth: number, stretch = false): this {
    return stretch ? this.stretchToFitDepth(depth) : this.scaleToFitDepth(depth);
  }

  get width(): number {
    return this.getWidth();
  }

  set width(value: number) {
    this.scaleToFitWidth(value);
  }

  get height(): number {
    return this.getHeight();
  }

  set height(value: number) {
    this.scaleToFitHeight(value);
  }

  get depth(): number {
    return this.getDepth();
  }

  set depth(value: number) {
    this.scaleToFitDepth(value);
  }

  scale(factor: number | VectorLike, aboutPoint: VectorLike = this.getCenter()): this {
    const factors = typeof factor === "number" ? ([factor, factor, factor] as Point3) : point(factor);
    const about = point(aboutPoint);
    const rel = [this.position[0] - about[0], this.position[1] - about[1], this.position[2] - about[2]] as const;
    this.position = [about[0] + rel[0] * factors[0], about[1] + rel[1] * factors[1], about[2] + rel[2] * factors[2]];
    this.scaleFactors = [
      this.scaleFactors[0] * factors[0],
      this.scaleFactors[1] * factors[1],
      this.scaleFactors[2] * factors[2]
    ];
    for (const submobject of this.submobjects) submobject.scale(factors, about);
    return this;
  }

  rotate(angle: number, aboutPoint: VectorLike = this.getCenter()): this {
    this.position = rotate2d(this.position, angle, aboutPoint);
    this.rotation += angle;
    for (const submobject of this.submobjects) submobject.rotate(angle, aboutPoint);
    return this;
  }

  rotateAboutOrigin(angle: number): this {
    return this.rotate(angle, ORIGIN);
  }

  flip(axis: VectorLike = UP, aboutPoint: VectorLike = this.getCenter()): this {
    const line = point(axis);
    const norm = Math.hypot(line[0], line[1]);
    if (norm <= 1e-12) return this.rotate(Math.PI, aboutPoint);
    const unit: Point3 = [line[0] / norm, line[1] / norm, 0];
    return this.applyPointsFunctionAboutPoint(([x, y, z]) => {
      const projection = x * unit[0] + y * unit[1];
      return [2 * projection * unit[0] - x, 2 * projection * unit[1] - y, z];
    }, aboutPoint);
  }

  applyFunction(function_: (point: Point3) => VectorLike): this {
    this.position = point(function_(this.position));
    for (const submobject of this.submobjects) submobject.applyFunction(function_);
    return this;
  }

  applyPointsFunctionAboutPoint(function_: (point: Point3) => VectorLike, aboutPoint: VectorLike = this.getCenter()): this {
    const about = point(aboutPoint);
    return this.applyFunction((p) => add(point(function_(sub(p, about))), about));
  }

  applyFunctionToPosition(function_: (point: Point3) => VectorLike): this {
    this.position = point(function_(this.position));
    return this;
  }

  applyFunctionToSubmobjectPositions(function_: (point: Point3) => VectorLike): this {
    for (const submobject of this.submobjects) submobject.applyFunctionToPosition(function_);
    return this;
  }

  applyMatrix(matrix: readonly (readonly number[])[]): this {
    return this.applyFunction(([x, y, z]) => [
      (matrix[0]?.[0] ?? 1) * x + (matrix[0]?.[1] ?? 0) * y + (matrix[0]?.[2] ?? 0) * z,
      (matrix[1]?.[0] ?? 0) * x + (matrix[1]?.[1] ?? 1) * y + (matrix[1]?.[2] ?? 0) * z,
      (matrix[2]?.[0] ?? 0) * x + (matrix[2]?.[1] ?? 0) * y + (matrix[2]?.[2] ?? 1) * z
    ]);
  }

  setColor(color: Color): this {
    this.color = color;
    for (const submobject of this.submobjects) submobject.setColor(color);
    return this;
  }

  getColor(): Color {
    return this.color;
  }

  setColorByGradient(...colors: Color[]): this {
    const targets = this.familyMembersWithPoints();
    if (targets.length === 0) return this.setColor(colors[0] ?? this.color);
    const gradient = colorGradient(colors, targets.length);
    targets.forEach((mobject, index) => mobject.setColor(gradient[index]!));
    this.color = gradient[0] ?? this.color;
    return this;
  }

  setSubmobjectColorsByGradient(...colors: Color[]): this {
    return this.setColorByGradient(...colors);
  }

  setColorsByRadialGradient(center: VectorLike = this.getCenter(), radius = 1, innerColor: Color = "#ffffff", outerColor: Color = "#000000"): this {
    const origin = point(center);
    const targets = this.familyMembersWithPoints();
    if (targets.length === 0) return this.setColor(innerColor);
    for (const mobject of targets) {
      const distanceFromCenter = Math.hypot(mobject.getCenter()[0] - origin[0], mobject.getCenter()[1] - origin[1], mobject.getCenter()[2] - origin[2]);
      mobject.setColor(interpolateColor(innerColor, outerColor, Math.min(1, distanceFromCenter / Math.max(radius, 1e-12))));
    }
    this.color = innerColor;
    return this;
  }

  setSubmobjectColorsByRadialGradient(center: VectorLike = this.getCenter(), radius = 1, innerColor: Color = "#ffffff", outerColor: Color = "#000000"): this {
    return this.setColorsByRadialGradient(center, radius, innerColor, outerColor);
  }

  fade(darkness = 0.5): this {
    return this.setOpacity(this.opacity * Math.max(0, 1 - darkness));
  }

  fadeTo(color: Color, alpha: number): this {
    return this.setColor(interpolateColor(this.color, color, alpha));
  }

  invert(recursive = true): this {
    this.color = invertColor(this.color);
    if (recursive) for (const submobject of this.submobjects) submobject.invert(true);
    return this;
  }

  setOpacity(opacity: number): this {
    this.opacity = opacity;
    for (const submobject of this.submobjects) submobject.setOpacity(opacity);
    return this;
  }

  getOpacity(): number {
    return this.opacity;
  }

  setZIndex(zIndex: number): this {
    this.zIndex = zIndex;
    return this;
  }

  getZIndex(): number {
    return this.zIndex;
  }

  setZIndexFamily(zIndex: number): this {
    for (const mobject of this.getFamily()) mobject.zIndex = zIndex;
    return this;
  }

  addBackgroundRectangle(color: Color = "#000000", opacity = 0.75, buff = 0.1): this {
    const background = new FixedBackgroundRectangle(this.getBoundingBox(), color, opacity, buff).setZIndex(this.zIndex - 1);
    this.backgroundRectangle = background;
    return this.addToBack(background);
  }

  getBackgroundRectangle(): Mobject | undefined {
    return this.backgroundRectangle;
  }

  addBackgroundRectangleToSubmobjects(color: Color = "#000000", opacity = 0.75, buff = 0.1): this {
    for (const submobject of [...this.submobjects]) submobject.addBackgroundRectangle(color, opacity, buff);
    return this;
  }

  addBackgroundRectangleToFamilyMembersWithPoints(color: Color = "#000000", opacity = 0.75, buff = 0.1): this {
    for (const mobject of this.familyMembersWithPoints()) mobject.addBackgroundRectangle(color, opacity, buff);
    return this;
  }

  addUpdater(updater: Updater<this>, indexOrOptions?: number | AddUpdaterOptions, callUpdater = false): this {
    const options = normalizeAddUpdaterOptions(indexOrOptions, callUpdater);
    const stored = updater as StoredUpdater;
    if (options.index === undefined) this.updaters.push(stored);
    else this.updaters.splice(Math.max(0, options.index), 0, stored);
    if (options.callUpdater) stored(this, 0);
    return this;
  }

  removeUpdater(updater: Updater<this>): this {
    const index = this.updaters.indexOf(updater as StoredUpdater);
    if (index >= 0) this.updaters.splice(index, 1);
    return this;
  }

  removeUpdaters(...updaters: Array<Updater<this>>): this {
    for (const updater of updaters) this.removeUpdater(updater);
    return this;
  }

  setUpdaterIndex(updater: Updater<this>, index: number): this {
    const stored = updater as StoredUpdater;
    const current = this.updaters.indexOf(stored);
    if (current < 0) return this;
    this.updaters.splice(current, 1);
    this.updaters.splice(Math.max(0, Math.min(index, this.updaters.length)), 0, stored);
    return this;
  }

  clearUpdaters(recursive = true): this {
    this.updaters.length = 0;
    if (recursive) for (const submobject of this.submobjects) submobject.clearUpdaters(true);
    return this;
  }

  getUpdaters(): Array<(mobject: Mobject, dt: number) => void> {
    return [...this.updaters];
  }

  getUpdater(index: number): ((mobject: Mobject, dt: number) => void) | undefined {
    return this.updaters[index];
  }

  getUpdaterCount(): number {
    return this.updaters.length;
  }

  getUpdaterIndex(updater: Updater<this>): number {
    return this.updaters.indexOf(updater as StoredUpdater);
  }

  hasUpdater(updater: Updater<this>): boolean {
    return this.getUpdaterIndex(updater) >= 0;
  }

  getTimeBasedUpdaters(): Array<(mobject: Mobject, dt: number) => void> {
    return this.getUpdaters().filter((updater) => updater.length >= 2);
  }

  hasTimeBasedUpdater(): boolean {
    return this.getTimeBasedUpdaters().length > 0;
  }

  hasUpdaters(): boolean {
    return this.updaters.length > 0;
  }

  getFamilyUpdaters(): Array<(mobject: Mobject, dt: number) => void> {
    return this.getFamily().flatMap((mobject) => mobject.getUpdaters());
  }

  hasFamilyUpdaters(): boolean {
    return this.getFamily().some((mobject) => mobject.hasUpdaters());
  }

  matchUpdaters(mobject: Mobject): this {
    this.clearUpdaters();
    for (const updater of mobject.getUpdaters()) this.addUpdater(updater as Updater<this>);
    return this;
  }

  getUpdatingSuspended(): boolean {
    return this.updatingSuspended;
  }

  isUpdatingSuspended(recursive = false): boolean {
    if (!recursive) return this.updatingSuspended;
    return this.getFamily().some((mobject) => mobject.getUpdatingSuspended());
  }

  suspendUpdating(recursive = true): this {
    this.updatingSuspended = true;
    if (recursive) for (const submobject of this.submobjects) submobject.suspendUpdating(true);
    return this;
  }

  resumeUpdating(recursive = true): this {
    this.updatingSuspended = false;
    if (recursive) for (const submobject of this.submobjects) submobject.resumeUpdating(true);
    return this;
  }

  update(dt = 0, recursive = true): this {
    if (!this.updatingSuspended) for (const updater of this.updaters) updater(this, dt);
    if (recursive) for (const submobject of this.submobjects) submobject.update(dt, true);
    return this;
  }

  getCenter(): Point3 {
    if (this.submobjects.length === 0) return this.position;
    return midpoint(this.submobjects.map((m) => m.getCenter()));
  }

  getBoundingBox(): BoundingBox {
    const childBoxes = this.submobjects.map((mobject) => mobject.getBoundingBox());
    if (childBoxes.length === 0) {
      return {
        min: this.position,
        max: this.position,
        width: 0,
        height: 0,
        depth: 0,
        center: this.position
      };
    }
    const xs = childBoxes.flatMap((box) => [box.min[0], box.max[0]]);
    const ys = childBoxes.flatMap((box) => [box.min[1], box.max[1]]);
    const zs = childBoxes.flatMap((box) => [box.min[2], box.max[2]]);
    const min: Point3 = [Math.min(...xs), Math.min(...ys), Math.min(...zs)];
    const max: Point3 = [Math.max(...xs), Math.max(...ys), Math.max(...zs)];
    return {
      min,
      max,
      width: max[0] - min[0],
      height: max[1] - min[1],
      depth: max[2] - min[2],
      center: [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2]
    };
  }

  getWidth(): number {
    return this.getBoundingBox().width;
  }

  getHeight(): number {
    return this.getBoundingBox().height;
  }

  getDepth(): number {
    return this.getBoundingBox().depth;
  }

  getLeft(): Point3 {
    return this.getEdgeCenter([-1, 0, 0]);
  }

  getRight(): Point3 {
    return this.getEdgeCenter(RIGHT);
  }

  getTop(): Point3 {
    return this.getEdgeCenter(UP);
  }

  getBottom(): Point3 {
    return this.getEdgeCenter(DOWN);
  }

  getCorner(direction: VectorLike): Point3 {
    return this.getEdgeCenter(direction);
  }

  getZenith(): Point3 {
    return this.getEdgeCenter([0, 0, 1]);
  }

  getCriticalPoint(direction: VectorLike): Point3 {
    return this.getEdgeCenter(direction);
  }

  getEdgeCenter(direction: VectorLike): Point3 {
    const box = this.getBoundingBox();
    const dir = point(direction);
    const x = dir[0] > 0 ? box.max[0] : dir[0] < 0 ? box.min[0] : box.center[0];
    const y = dir[1] > 0 ? box.max[1] : dir[1] < 0 ? box.min[1] : box.center[1];
    const z = dir[2] > 0 ? box.max[2] : dir[2] < 0 ? box.min[2] : box.center[2];
    return [x, y, z];
  }

  interpolate(start: Mobject, end: Mobject, alpha: number): this {
    this.position = lerp(start.position, end.position, alpha);
    this.scaleFactors = lerp(start.scaleFactors, end.scaleFactors, alpha);
    this.rotation = start.rotation + (end.rotation - start.rotation) * alpha;
    this.opacity = start.opacity + (end.opacity - start.opacity) * alpha;
    this.zIndex = alpha < 1 ? start.zIndex : end.zIndex;
    this.color = interpolateColor(start.color, end.color, alpha);
    const count = Math.min(this.submobjects.length, start.submobjects.length, end.submobjects.length);
    for (let index = 0; index < count; index += 1) {
      this.submobjects[index]?.interpolate(start.submobjects[index]!, end.submobjects[index]!, alpha);
    }
    return this;
  }

  toRenderCommands(): RenderCommand[] {
    return this.submobjects.flatMap((m) => m.toRenderCommands());
  }

  getFamily(recurse = true): Mobject[] {
    return recurse ? [this, ...this.submobjects.flatMap((submobject) => submobject.getFamily())] : [this, ...this.submobjects];
  }

  getFamilyWithoutSelf(): Mobject[] {
    return this.submobjects.flatMap((submobject) => submobject.getFamily());
  }

  mapFamily<T>(mapper: (mobject: Mobject, index: number) => T, recurse = true): T[] {
    return this.getFamily(recurse).map(mapper);
  }

  filterFamily(predicate: (mobject: Mobject, index: number) => boolean, recurse = true): Group {
    return new Group(...this.getFamily(recurse).filter(predicate));
  }

  applyToFamily(function_: (mobject: Mobject, index: number) => void): this {
    this.getFamily().forEach(function_);
    return this;
  }

  getByName(name: string): Mobject | undefined {
    return this.getFamily().find((mobject) => mobject.name === name);
  }

  getFamilyByName(name: string, recurse = true): Mobject[] {
    return this.getFamily(recurse).filter((mobject) => mobject.name === name);
  }

  getFamilyByType<T extends Mobject>(type: new (...args: never[]) => T, recurse = true): T[] {
    return this.getFamily(recurse).filter((mobject): mobject is T => mobject instanceof type);
  }

  setColorByPredicate(predicate: (mobject: Mobject, index: number) => boolean, color: Color, recurse = true): this {
    this.getFamily(recurse).forEach((mobject, index) => {
      if (predicate(mobject, index)) mobject.setColor(color);
    });
    return this;
  }

  setOpacityByPredicate(predicate: (mobject: Mobject, index: number) => boolean, opacity: number, recurse = true): this {
    this.getFamily(recurse).forEach((mobject, index) => {
      if (predicate(mobject, index)) mobject.setOpacity(opacity);
    });
    return this;
  }

  setZIndexByPredicate(predicate: (mobject: Mobject, index: number) => boolean, zIndex: number, recurse = true): this {
    this.getFamily(recurse).forEach((mobject, index) => {
      if (predicate(mobject, index)) mobject.setZIndex(zIndex);
    });
    return this;
  }

  setStyleByPredicate(predicate: (mobject: Mobject, index: number) => boolean, style: Partial<Pick<MobjectState, "color" | "opacity" | "zIndex">> = {}, recurse = true): this {
    this.getFamily(recurse).forEach((mobject, index) => {
      if (predicate(mobject, index)) mobject.setStyle(style);
    });
    return this;
  }

  setColorByName(name: string, color: Color, recurse = true): this {
    for (const mobject of this.getFamilyByName(name, recurse)) mobject.setColor(color);
    return this;
  }

  setOpacityByName(name: string, opacity: number, recurse = true): this {
    for (const mobject of this.getFamilyByName(name, recurse)) mobject.setOpacity(opacity);
    return this;
  }

  setZIndexByName(name: string, zIndex: number, recurse = true): this {
    for (const mobject of this.getFamilyByName(name, recurse)) mobject.setZIndex(zIndex);
    return this;
  }

  setStyleByName(name: string, style: Partial<Pick<MobjectState, "color" | "opacity" | "zIndex">> = {}, recurse = true): this {
    for (const mobject of this.getFamilyByName(name, recurse)) mobject.setStyle(style);
    return this;
  }

  setColorByType(type: new (...args: never[]) => Mobject, color: Color, recurse = true): this {
    return this.setColorByPredicate((mobject) => mobject instanceof type, color, recurse);
  }

  setOpacityByType(type: new (...args: never[]) => Mobject, opacity: number, recurse = true): this {
    return this.setOpacityByPredicate((mobject) => mobject instanceof type, opacity, recurse);
  }

  setZIndexByType(type: new (...args: never[]) => Mobject, zIndex: number, recurse = true): this {
    return this.setZIndexByPredicate((mobject) => mobject instanceof type, zIndex, recurse);
  }

  setStyleByType(type: new (...args: never[]) => Mobject, style: Partial<Pick<MobjectState, "color" | "opacity" | "zIndex">> = {}, recurse = true): this {
    return this.setStyleByPredicate((mobject) => mobject instanceof type, style, recurse);
  }

  getArrayAttrs(): string[] {
    const maybePoints = (this as unknown as { points?: unknown }).points;
    return Array.isArray(maybePoints) ? ["points"] : [];
  }

  getMergedArray(arrayAttr: string): Point3[] {
    return this.getFamily().flatMap((mobject) => {
      const value = (mobject as unknown as Record<string, unknown>)[arrayAttr];
      return Array.isArray(value) ? value.map((entry) => point(entry as VectorLike)) : [];
    });
  }

  applyOverAttrArrays(function_: (points: Point3[]) => Point3[]): this {
    const target = this as unknown as Record<string, unknown>;
    for (const attr of this.getArrayAttrs()) {
      const value = target[attr];
      if (Array.isArray(value)) target[attr] = function_(value.map((p) => point(p as VectorLike)));
    }
    return this;
  }

  getPoints(): Point3[] {
    const maybePoints = (this as unknown as { points?: unknown }).points;
    return Array.isArray(maybePoints) ? maybePoints.map((p) => point(p as VectorLike)) : [];
  }

  getTransformedPoints(): Point3[] {
    return this.getPoints().map((p) => this.transformPoint(p));
  }

  getNumPoints(): number {
    return this.getPoints().length;
  }

  hasPoints(): boolean {
    return this.getNumPoints() > 0;
  }

  familyMembersWithPoints(): Mobject[] {
    return this.getFamily().filter((mobject) => mobject.hasPoints());
  }

  getAllPoints(): Point3[] {
    return this.familyMembersWithPoints().flatMap((mobject) => mobject.getTransformedPoints());
  }

  getPointsDefiningBoundary(): Point3[] {
    return this.getAllPoints();
  }

  getStart(): Point3 {
    return this.getPointsDefiningBoundary()[0] ?? this.getCenter();
  }

  getEnd(): Point3 {
    return this.getPointsDefiningBoundary().at(-1) ?? this.getCenter();
  }

  getStartAndEnd(): readonly [Point3, Point3] {
    return [this.getStart(), this.getEnd()];
  }

  pointFromProportion(alpha: number): Point3 {
    const points = this.getPointsDefiningBoundary();
    if (points.length === 0) return this.getCenter();
    if (points.length === 1) return points[0]!;
    const scaled = Math.max(0, Math.min(1, alpha)) * (points.length - 1);
    const index = Math.min(points.length - 2, Math.floor(scaled));
    return lerp(points[index]!, points[index + 1]!, scaled - index);
  }

  proportionFromPoint(value: VectorLike): number {
    const points = this.getPointsDefiningBoundary();
    if (points.length <= 1) return 0;
    const target = point(value);
    let nearest = 0;
    let nearestDistance = Infinity;
    points.forEach((candidate, index) => {
      const distance = Math.hypot(candidate[0] - target[0], candidate[1] - target[1], candidate[2] - target[2]);
      if (distance < nearestDistance) {
        nearest = index;
        nearestDistance = distance;
      }
    });
    return nearest / (points.length - 1);
  }

  hasNoPoints(): boolean {
    return !this.hasPoints();
  }

  resetPoints(): this {
    return this.applyOverAttrArrays(() => []);
  }

  getCenterOfMass(): Point3 {
    const points = this.getPointsDefiningBoundary();
    if (points.length === 0) return this.getCenter();
    return [
      points.reduce((sum, current) => sum + current[0], 0) / points.length,
      points.reduce((sum, current) => sum + current[1], 0) / points.length,
      points.reduce((sum, current) => sum + current[2], 0) / points.length
    ];
  }

  getBoundaryPoint(direction: VectorLike): Point3 {
    const points = this.getPointsDefiningBoundary();
    if (points.length === 0) return this.getCenter();
    const vector = point(direction);
    return points.reduce((best, current) =>
      current[0] * vector[0] + current[1] * vector[1] + current[2] * vector[2]
        > best[0] * vector[0] + best[1] * vector[1] + best[2] * vector[2]
        ? current
        : best
    );
  }

  getExtremumAlongDim(points: readonly VectorLike[] | undefined = undefined, dim: 0 | 1 | 2 = 0, key = 0): number {
    const values = (points ?? this.getPointsDefiningBoundary()).map((value) => point(value)[dim]);
    if (values.length === 0) return 0;
    if (key < 0) return Math.min(...values);
    if (key > 0) return Math.max(...values);
    return (Math.min(...values) + Math.max(...values)) / 2;
  }

  reduceAcrossDimension(reduceFunction: (values: number[]) => number, dim: 0 | 1 | 2): number {
    return reduceFunction(this.getPointsDefiningBoundary().map((value) => value[dim]));
  }

  getZIndexReferencePoint(): Point3 {
    return this.getCenter();
  }

  nonemptySubmobjects(): Mobject[] {
    return this.submobjects.filter((mobject) => mobject.hasPoints() || mobject.submobjects.length > 0);
  }

  getPieces(count = 5): Mobject[] {
    const candidate = this as Mobject & { getSubcurve?: (a: number, b: number) => Mobject };
    if (!candidate.getSubcurve || count <= 0) return [this.copy()];
    return Array.from({ length: count }, (_, index) => candidate.getSubcurve!(index / count, (index + 1) / count));
  }

  add_to_back(...mobjects: Mobject[]): this {
    return this.addToBack(...mobjects);
  }

  set_submobjects(mobjects: readonly Mobject[]): this {
    return this.setSubmobjects(mobjects);
  }

  set_submobject(index: number, mobject: Mobject): this {
    return this.setSubmobject(index, mobject);
  }

  get_submobjects(): Mobject[] {
    return this.getSubmobjects();
  }

  get_num_submobjects(): number {
    return this.length;
  }

  at_index(index: number): Mobject | undefined {
    return this.at(index);
  }

  get_submobject(index: number): Mobject | undefined {
    return this.getSubmobject(index);
  }

  get_nth_submobject(index: number): Mobject | undefined {
    return this.getNthSubmobject(index);
  }

  get_submobject_index(mobject: Mobject): number {
    return this.getSubmobjectIndex(mobject);
  }

  has_submobject(mobject: Mobject): boolean {
    return this.hasSubmobject(mobject);
  }

  get_submobjects_by_name(name: string, recurse = false): Mobject[] {
    return this.getSubmobjectsByName(name, recurse);
  }

  swap_submobjects(first: number | Mobject, second: number | Mobject): this {
    return this.swapSubmobjects(first, second);
  }

  remove_submobjects(...mobjects: Mobject[]): this {
    return this.removeSubmobjects(...mobjects);
  }

  clear_submobjects(): this {
    return this.clearSubmobjects();
  }

  get_first(): Mobject | undefined {
    return this.first();
  }

  get_last(): Mobject | undefined {
    return this.last();
  }

  slice_submobjects(start?: number, end?: number): Group {
    return this.slice(start, end);
  }

  map_submobjects<T>(mapper: (mobject: Mobject, index: number) => T): T[] {
    return this.mapSubmobjects(mapper);
  }

  filter_submobjects(predicate: (mobject: Mobject, index: number) => boolean): Group {
    return this.filterSubmobjects(predicate);
  }

  apply_to_submobjects(function_: (mobject: Mobject, index: number) => void): this {
    return this.applyToSubmobjects(function_);
  }

  set_name(name: string): this {
    return this.setName(name);
  }

  get_name(): string | undefined {
    return this.getName();
  }

  sort_submobjects(compareFn?: (a: Mobject, b: Mobject) => number): this {
    return this.sortSubmobjects(compareFn);
  }

  shuffle_submobjects(random: () => number = Math.random): this {
    return this.shuffleSubmobjects(random);
  }

  reverse_submobjects(): this {
    return this.reverseSubmobjects();
  }

  repeat_submobjects(count: number): this {
    return this.repeatSubmobjects(count);
  }

  push_self_into_submobjects(): this {
    return this.pushSelfIntoSubmobjects();
  }

  align_submobjects(other: Mobject): this {
    return this.alignSubmobjects(other);
  }

  add_missing_submobjects(count: number): this {
    return this.addMissingSubmobjects(count);
  }

  null_point_align(other: Mobject): this {
    return this.nullPointAlign(other);
  }

  align_points(other: Mobject): this {
    return this.alignPoints(other);
  }

  align_data(other: Mobject, skip_point_alignment = false): this {
    return this.alignData(other, skip_point_alignment);
  }

  reverse_points(): this {
    return this.reversePoints();
  }

  match_points(other: Mobject, copy_submobjects = true): this {
    return this.matchPoints(other, copy_submobjects);
  }

  arrange_in_rows(rowLength: number, buff = 0.25): this {
    return this.arrangeInRows(rowLength, buff);
  }

  arrange_in_columns(columnLength: number, buff = 0.25): this {
    return this.arrangeInColumns(columnLength, buff);
  }

  save_state(useDeepcopy = false): this {
    return this.saveState(useDeepcopy);
  }

  get_saved_state(): Mobject | undefined {
    return this.getSavedState();
  }

  get_saved_state_reference(): Mobject | undefined {
    return this.getSavedStateReference();
  }

  has_saved_state(): boolean {
    return this.hasSavedState();
  }

  clear_saved_state(): this {
    return this.clearSavedState();
  }

  generate_target(useDeepcopy = false): this {
    return this.generateTarget(useDeepcopy);
  }

  get_target(): Mobject | undefined {
    return this.getTarget();
  }

  get_target_copy(): Mobject | undefined {
    return this.getTargetCopy();
  }

  has_target(): boolean {
    return this.hasTarget();
  }

  clear_target(): this {
    return this.clearTarget();
  }

  move_to(target: Mobject | VectorLike, alignedEdge: VectorLike = ORIGIN, coordinateMask: VectorLike = [1, 1, 1]): this {
    return this.moveTo(target, alignedEdge, coordinateMask);
  }

  next_to(other: Mobject | VectorLike, direction: VectorLike = RIGHT, buff = 0.25, alignedEdge: VectorLike = ORIGIN): this {
    return this.nextTo(other, direction, buff, alignedEdge);
  }

  arrange_submobjects(direction: VectorLike = RIGHT, buff = 0.25, center = true): this {
    return this.arrangeSubmobjects(direction, buff, center);
  }

  space_out_submobjects(factor = 1.5): this {
    return this.spaceOutSubmobjects(factor);
  }

  arrange_in_grid(options: ArrangeInGridOptions = {}): this {
    return this.arrangeInGrid(options);
  }

  to_edge(edge: VectorLike = DOWN, buff = 0.5, frameWidth = DEFAULT_FRAME_WIDTH, frameHeight = DEFAULT_FRAME_HEIGHT): this {
    return this.toEdge(edge, buff, frameWidth, frameHeight);
  }

  align_on_border(direction: VectorLike, buff = 0.5, frameWidth = DEFAULT_FRAME_WIDTH, frameHeight = DEFAULT_FRAME_HEIGHT): this {
    return this.alignOnBorder(direction, buff, frameWidth, frameHeight);
  }

  to_corner(corner: VectorLike = add(UP, RIGHT), buff = 0.5, frameWidth = DEFAULT_FRAME_WIDTH, frameHeight = DEFAULT_FRAME_HEIGHT): this {
    return this.toCorner(corner, buff, frameWidth, frameHeight);
  }

  is_off_screen(buff = 0, frameWidth = DEFAULT_FRAME_WIDTH, frameHeight = DEFAULT_FRAME_HEIGHT): boolean {
    return this.isOffScreen(buff, frameWidth, frameHeight);
  }

  shift_onto_screen(buff = 0.5, frameWidth = DEFAULT_FRAME_WIDTH, frameHeight = DEFAULT_FRAME_HEIGHT): this {
    return this.shiftOntoScreen(buff, frameWidth, frameHeight);
  }

  align_to(other: Mobject | VectorLike, direction: VectorLike = ORIGIN): this {
    return this.alignTo(other, direction);
  }

  match_center(other: Mobject | VectorLike): this {
    return this.matchCenter(other);
  }

  match_coordinate(other: Mobject | VectorLike, dimension: 0 | 1 | 2, direction: VectorLike = ORIGIN): this {
    return this.matchCoordinate(other, dimension, direction);
  }

  match_x(other: Mobject | VectorLike, direction: VectorLike = ORIGIN): this {
    return this.matchX(other, direction);
  }

  match_y(other: Mobject | VectorLike, direction: VectorLike = ORIGIN): this {
    return this.matchY(other, direction);
  }

  match_z(other: Mobject | VectorLike, direction: VectorLike = ORIGIN): this {
    return this.matchZ(other, direction);
  }

  get_coordinate(dimension: 0 | 1 | 2, direction: VectorLike = ORIGIN): number {
    return this.getCoordinate(dimension, direction);
  }

  set_coordinate(value: number, dimension: 0 | 1 | 2, direction: VectorLike = ORIGIN): this {
    return this.setCoordinate(value, dimension, direction);
  }

  get_x(direction: VectorLike = ORIGIN): number {
    return this.getX(direction);
  }

  get_y(direction: VectorLike = ORIGIN): number {
    return this.getY(direction);
  }

  get_z(direction: VectorLike = ORIGIN): number {
    return this.getZ(direction);
  }

  set_x(value: number, direction: VectorLike = ORIGIN): this {
    return this.setX(value, direction);
  }

  set_y(value: number, direction: VectorLike = ORIGIN): this {
    return this.setY(value, direction);
  }

  set_z(value: number, direction: VectorLike = ORIGIN): this {
    return this.setZ(value, direction);
  }

  match_width(other: Mobject, stretch = false): this {
    return this.matchWidth(other, stretch);
  }

  match_height(other: Mobject, stretch = false): this {
    return this.matchHeight(other, stretch);
  }

  match_depth(other: Mobject, stretch = false): this {
    return this.matchDepth(other, stretch);
  }

  match_dim_size(other: Mobject, dimension: 0 | 1 | 2, stretch = false): this {
    return this.matchDimSize(other, dimension, stretch);
  }

  length_over_dim(dimension: 0 | 1 | 2): number {
    return this.lengthOverDim(dimension);
  }

  rescale_to_fit(length: number, dimension: 0 | 1 | 2, stretch = false): this {
    return this.rescaleToFit(length, dimension, stretch);
  }

  match_color(other: Mobject): this {
    return this.matchColor(other);
  }

  match_opacity(other: Mobject): this {
    return this.matchOpacity(other);
  }

  match_z_index(other: Mobject): this {
    return this.matchZIndex(other);
  }

  get_mobject_state(): MobjectState {
    return this.getMobjectState();
  }

  set_mobject_state(state: Partial<MobjectState>): this {
    return this.setMobjectState(state);
  }

  copy_mobject_state(other: Mobject): this {
    return this.copyMobjectState(other);
  }

  get_style(): Pick<MobjectState, "color" | "opacity" | "zIndex"> {
    return this.getStyle();
  }

  set_style(style: Partial<Pick<MobjectState, "color" | "opacity" | "zIndex">> = {}): this {
    return this.setStyle(style);
  }

  match_style(other: Mobject): this {
    return this.matchStyle(other);
  }

  stretch_about_point(factor: number, dimension: 0 | 1 | 2, aboutPoint: VectorLike): this {
    return this.stretchAboutPoint(factor, dimension, aboutPoint);
  }

  stretch_to_fit_width(width: number): this {
    return this.stretchToFitWidth(width);
  }

  stretch_to_fit_height(height: number): this {
    return this.stretchToFitHeight(height);
  }

  stretch_to_fit_depth(depth: number): this {
    return this.stretchToFitDepth(depth);
  }

  scale_to_fit_width(width: number): this {
    return this.scaleToFitWidth(width);
  }

  scale_to_fit_height(height: number): this {
    return this.scaleToFitHeight(height);
  }

  scale_to_fit_depth(depth: number): this {
    return this.scaleToFitDepth(depth);
  }

  set_width(width: number, stretch = false): this {
    return this.setWidth(width, stretch);
  }

  set_height(height: number, stretch = false): this {
    return this.setHeight(height, stretch);
  }

  set_depth(depth: number, stretch = false): this {
    return this.setDepth(depth, stretch);
  }

  rotate_about_origin(angle: number): this {
    return this.rotateAboutOrigin(angle);
  }

  apply_function(function_: (point: Point3) => VectorLike): this {
    return this.applyFunction(function_);
  }

  apply_points_function_about_point(function_: (point: Point3) => VectorLike, aboutPoint: VectorLike = this.getCenter()): this {
    return this.applyPointsFunctionAboutPoint(function_, aboutPoint);
  }

  apply_function_to_position(function_: (point: Point3) => VectorLike): this {
    return this.applyFunctionToPosition(function_);
  }

  apply_function_to_submobject_positions(function_: (point: Point3) => VectorLike): this {
    return this.applyFunctionToSubmobjectPositions(function_);
  }

  apply_matrix(matrix: readonly (readonly number[])[]): this {
    return this.applyMatrix(matrix);
  }

  set_color(color: Color): this {
    return this.setColor(color);
  }

  get_color(): Color {
    return this.getColor();
  }

  set_color_by_gradient(...colors: Color[]): this {
    return this.setColorByGradient(...colors);
  }

  set_submobject_colors_by_gradient(...colors: Color[]): this {
    return this.setSubmobjectColorsByGradient(...colors);
  }

  set_colors_by_radial_gradient(center: VectorLike = this.getCenter(), radius = 1, innerColor: Color = "#ffffff", outerColor: Color = "#000000"): this {
    return this.setColorsByRadialGradient(center, radius, innerColor, outerColor);
  }

  fade_to(color: Color, alpha: number): this {
    return this.fadeTo(color, alpha);
  }

  set_opacity(opacity: number): this {
    return this.setOpacity(opacity);
  }

  get_opacity(): number {
    return this.getOpacity();
  }

  set_z_index(zIndex: number): this {
    return this.setZIndex(zIndex);
  }

  get_z_index(): number {
    return this.getZIndex();
  }

  set_z_index_family(zIndex: number): this {
    return this.setZIndexFamily(zIndex);
  }

  add_background_rectangle(color: Color = "#000000", opacity = 0.75, buff = 0.1): this {
    return this.addBackgroundRectangle(color, opacity, buff);
  }

  get_background_rectangle(): Mobject | undefined {
    return this.getBackgroundRectangle();
  }

  add_background_rectangle_to_submobjects(color: Color = "#000000", opacity = 0.75, buff = 0.1): this {
    return this.addBackgroundRectangleToSubmobjects(color, opacity, buff);
  }

  add_background_rectangle_to_family_members_with_points(color: Color = "#000000", opacity = 0.75, buff = 0.1): this {
    return this.addBackgroundRectangleToFamilyMembersWithPoints(color, opacity, buff);
  }

  add_updater(updater: Updater<this>, indexOrOptions?: number | AddUpdaterOptions, callUpdater = false): this {
    return this.addUpdater(updater, indexOrOptions, callUpdater);
  }

  remove_updater(updater: Updater<this>): this {
    return this.removeUpdater(updater);
  }

  remove_updaters(...updaters: Array<Updater<this>>): this {
    return this.removeUpdaters(...updaters);
  }

  set_updater_index(updater: Updater<this>, index: number): this {
    return this.setUpdaterIndex(updater, index);
  }

  clear_updaters(recursive = true): this {
    return this.clearUpdaters(recursive);
  }

  get_updaters(): Array<(mobject: Mobject, dt: number) => void> {
    return this.getUpdaters();
  }

  get_updater(index: number): ((mobject: Mobject, dt: number) => void) | undefined {
    return this.getUpdater(index);
  }

  get_updater_count(): number {
    return this.getUpdaterCount();
  }

  get_updater_index(updater: Updater<this>): number {
    return this.getUpdaterIndex(updater);
  }

  has_updater(updater: Updater<this>): boolean {
    return this.hasUpdater(updater);
  }

  get_time_based_updaters(): Array<(mobject: Mobject, dt: number) => void> {
    return this.getTimeBasedUpdaters();
  }

  has_time_based_updater(): boolean {
    return this.hasTimeBasedUpdater();
  }

  has_updaters(): boolean {
    return this.hasUpdaters();
  }

  get_family_updaters(): Array<(mobject: Mobject, dt: number) => void> {
    return this.getFamilyUpdaters();
  }

  has_family_updaters(): boolean {
    return this.hasFamilyUpdaters();
  }

  match_updaters(mobject: Mobject): this {
    return this.matchUpdaters(mobject);
  }

  get_updating_suspended(): boolean {
    return this.getUpdatingSuspended();
  }

  is_updating_suspended(recursive = false): boolean {
    return this.isUpdatingSuspended(recursive);
  }

  suspend_updating(recursive = true): this {
    return this.suspendUpdating(recursive);
  }

  resume_updating(recursive = true): this {
    return this.resumeUpdating(recursive);
  }

  get_center(): Point3 {
    return this.getCenter();
  }

  get_bounding_box(): BoundingBox {
    return this.getBoundingBox();
  }

  get_width(): number {
    return this.getWidth();
  }

  get_height(): number {
    return this.getHeight();
  }

  get_depth(): number {
    return this.getDepth();
  }

  get_left(): Point3 {
    return this.getLeft();
  }

  get_right(): Point3 {
    return this.getRight();
  }

  get_top(): Point3 {
    return this.getTop();
  }

  get_bottom(): Point3 {
    return this.getBottom();
  }

  get_corner(direction: VectorLike): Point3 {
    return this.getCorner(direction);
  }

  get_zenith(): Point3 {
    return this.getZenith();
  }

  get_critical_point(direction: VectorLike): Point3 {
    return this.getCriticalPoint(direction);
  }

  get_edge_center(direction: VectorLike): Point3 {
    return this.getEdgeCenter(direction);
  }

  get_family(recurse = true): Mobject[] {
    return this.getFamily(recurse);
  }

  get_family_without_self(): Mobject[] {
    return this.getFamilyWithoutSelf();
  }

  map_family<T>(mapper: (mobject: Mobject, index: number) => T, recurse = true): T[] {
    return this.mapFamily(mapper, recurse);
  }

  filter_family(predicate: (mobject: Mobject, index: number) => boolean, recurse = true): Group {
    return this.filterFamily(predicate, recurse);
  }

  apply_to_family(function_: (mobject: Mobject, index: number) => void): this {
    return this.applyToFamily(function_);
  }

  get_by_name(name: string): Mobject | undefined {
    return this.getByName(name);
  }

  get_family_by_name(name: string, recurse = true): Mobject[] {
    return this.getFamilyByName(name, recurse);
  }

  get_family_by_type<T extends Mobject>(type: new (...args: never[]) => T, recurse = true): T[] {
    return this.getFamilyByType(type, recurse);
  }

  set_color_by_predicate(predicate: (mobject: Mobject, index: number) => boolean, color: Color, recurse = true): this {
    return this.setColorByPredicate(predicate, color, recurse);
  }

  set_opacity_by_predicate(predicate: (mobject: Mobject, index: number) => boolean, opacity: number, recurse = true): this {
    return this.setOpacityByPredicate(predicate, opacity, recurse);
  }

  set_z_index_by_predicate(predicate: (mobject: Mobject, index: number) => boolean, zIndex: number, recurse = true): this {
    return this.setZIndexByPredicate(predicate, zIndex, recurse);
  }

  set_style_by_predicate(predicate: (mobject: Mobject, index: number) => boolean, style: Partial<Pick<MobjectState, "color" | "opacity" | "zIndex">> = {}, recurse = true): this {
    return this.setStyleByPredicate(predicate, style, recurse);
  }

  set_color_by_name(name: string, color: Color, recurse = true): this {
    return this.setColorByName(name, color, recurse);
  }

  set_opacity_by_name(name: string, opacity: number, recurse = true): this {
    return this.setOpacityByName(name, opacity, recurse);
  }

  set_z_index_by_name(name: string, zIndex: number, recurse = true): this {
    return this.setZIndexByName(name, zIndex, recurse);
  }

  set_style_by_name(name: string, style: Partial<Pick<MobjectState, "color" | "opacity" | "zIndex">> = {}, recurse = true): this {
    return this.setStyleByName(name, style, recurse);
  }

  set_color_by_type(type: new (...args: never[]) => Mobject, color: Color, recurse = true): this {
    return this.setColorByType(type, color, recurse);
  }

  set_opacity_by_type(type: new (...args: never[]) => Mobject, opacity: number, recurse = true): this {
    return this.setOpacityByType(type, opacity, recurse);
  }

  set_z_index_by_type(type: new (...args: never[]) => Mobject, zIndex: number, recurse = true): this {
    return this.setZIndexByType(type, zIndex, recurse);
  }

  set_style_by_type(type: new (...args: never[]) => Mobject, style: Partial<Pick<MobjectState, "color" | "opacity" | "zIndex">> = {}, recurse = true): this {
    return this.setStyleByType(type, style, recurse);
  }

  get_array_attrs(): string[] {
    return this.getArrayAttrs();
  }

  get_merged_array(array_attr: string): Point3[] {
    return this.getMergedArray(array_attr);
  }

  apply_over_attr_arrays(function_: (points: Point3[]) => Point3[]): this {
    return this.applyOverAttrArrays(function_);
  }

  get_points(): Point3[] {
    return this.getPoints();
  }

  get_transformed_points(): Point3[] {
    return this.getTransformedPoints();
  }

  get_num_points(): number {
    return this.getNumPoints();
  }

  has_points(): boolean {
    return this.hasPoints();
  }

  has_no_points(): boolean {
    return this.hasNoPoints();
  }

  reset_points(): this {
    return this.resetPoints();
  }

  family_members_with_points(): Mobject[] {
    return this.familyMembersWithPoints();
  }

  get_all_points(): Point3[] {
    return this.getAllPoints();
  }

  get_points_defining_boundary(): Point3[] {
    return this.getPointsDefiningBoundary();
  }

  get_start(): Point3 {
    return this.getStart();
  }

  get_end(): Point3 {
    return this.getEnd();
  }

  get_start_and_end(): readonly [Point3, Point3] {
    return this.getStartAndEnd();
  }

  point_from_proportion(alpha: number): Point3 {
    return this.pointFromProportion(alpha);
  }

  proportion_from_point(value: VectorLike): number {
    return this.proportionFromPoint(value);
  }

  get_center_of_mass(): Point3 {
    return this.getCenterOfMass();
  }

  get_boundary_point(direction: VectorLike): Point3 {
    return this.getBoundaryPoint(direction);
  }

  get_extremum_along_dim(points: readonly VectorLike[] | undefined = undefined, dim: 0 | 1 | 2 = 0, key = 0): number {
    return this.getExtremumAlongDim(points, dim, key);
  }

  reduce_across_dimension(reduce_function: (values: number[]) => number, dim: 0 | 1 | 2): number {
    return this.reduceAcrossDimension(reduce_function, dim);
  }

  get_z_index_reference_point(): Point3 {
    return this.getZIndexReferencePoint();
  }

  nonempty_submobjects(): Mobject[] {
    return this.nonemptySubmobjects();
  }

  get_pieces(count = 5): Mobject[] {
    return this.getPieces(count);
  }

  protected transformPoint(local: VectorLike): Point3 {
    const scaled = [
      local[0] * this.scaleFactors[0],
      local[1] * this.scaleFactors[1],
      (local[2] ?? 0) * this.scaleFactors[2]
    ] as const;
    return add(rotate2d(scaled, this.rotation), this.position);
  }
}

class FixedBackgroundRectangle extends Mobject {
  private readonly points: Point3[];

  constructor(box: BoundingBox, readonly fill: Color, opacity: number, buff: number) {
    super();
    this.opacity = opacity;
    this.points = [
      [box.min[0] - buff, box.min[1] - buff, box.center[2]],
      [box.max[0] + buff, box.min[1] - buff, box.center[2]],
      [box.max[0] + buff, box.max[1] + buff, box.center[2]],
      [box.min[0] - buff, box.max[1] + buff, box.center[2]]
    ];
  }

  override getBoundingBox(): BoundingBox {
    const xs = this.points.map((p) => p[0]);
    const ys = this.points.map((p) => p[1]);
    const zs = this.points.map((p) => p[2]);
    const min: Point3 = [Math.min(...xs), Math.min(...ys), Math.min(...zs)];
    const max: Point3 = [Math.max(...xs), Math.max(...ys), Math.max(...zs)];
    return {
      min,
      max,
      width: max[0] - min[0],
      height: max[1] - min[1],
      depth: max[2] - min[2],
      center: [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2]
    };
  }

  override toRenderCommands(): RenderCommand[] {
    return [
      {
        type: "path",
        id: this.id,
        points: this.points,
        closed: true,
        fill: this.fill,
        stroke: null,
        strokeWidth: 0,
        opacity: this.opacity,
        zIndex: this.zIndex
      },
      ...super.toRenderCommands()
    ];
  }
}

export class Group extends Mobject {
  constructor(...mobjects: Mobject[]) {
    super();
    this.add(...mobjects);
  }
}

type MethodCall = { method: string; args: unknown[] };
export interface AnimationBuilderOptions {
  runTime?: number;
  rateFunc?: RateFunction;
  lagRatio?: number;
  run_time?: number;
  rate_func?: RateFunction;
  lag_ratio?: number;
}

export class AnimationBuilder {
  private calls: MethodCall[] = [];
  private options: AnimationBuilderOptions = {};

  constructor(readonly mobject: Mobject) {}

  record(method: string, args: unknown[]): this {
    this.calls.push({ method, args });
    return this;
  }

  configure(options: AnimationBuilderOptions): this {
    this.options = { ...this.options, ...normalizeBuilderOptions(options) };
    return this;
  }

  setRunTime(runTime: number): this {
    this.options = { ...this.options, runTime };
    return this;
  }

  set_run_time(runTime: number): this {
    return this.setRunTime(runTime);
  }

  setRateFunc(rateFunc: RateFunction): this {
    this.options = { ...this.options, rateFunc };
    return this;
  }

  set_rate_func(rateFunc: RateFunction): this {
    return this.setRateFunc(rateFunc);
  }

  setLagRatio(lagRatio: number): this {
    this.options = { ...this.options, lagRatio };
    return this;
  }

  set_lag_ratio(lagRatio: number): this {
    return this.setLagRatio(lagRatio);
  }

  getOptions(): AnimationBuilderOptions {
    return normalizeBuilderOptions(this.options);
  }

  build() {
    return {
      mobject: this.mobject,
      options: this.getOptions(),
      applyTo: (target: Mobject) => {
        for (const call of this.calls) {
          const method = (target as unknown as Record<string, (...args: unknown[]) => unknown>)[call.method];
          if (typeof method !== "function") throw new Error(`Cannot animate unknown method ${call.method}`);
          method.apply(target, call.args);
        }
      }
    };
  }
}

function normalizeBuilderOptions(options: AnimationBuilderOptions): AnimationBuilderOptions {
  const normalized = { ...options };
  const runTime = options.runTime ?? options.run_time;
  const rateFunc = options.rateFunc ?? options.rate_func;
  const lagRatio = options.lagRatio ?? options.lag_ratio;
  if (runTime !== undefined) normalized.runTime = runTime;
  if (rateFunc !== undefined) normalized.rateFunc = rateFunc;
  if (lagRatio !== undefined) normalized.lagRatio = lagRatio;
  return normalized;
}

function createAnimationBuilder<T extends Mobject>(mobject: T): AnimationBuilder & T {
  const builder = new AnimationBuilder(mobject);
  return new Proxy(builder as AnimationBuilder & T, {
    get(target, prop, receiver) {
      if (typeof prop !== "string") return Reflect.get(target, prop, receiver);
      if (prop in target) return Reflect.get(target, prop, receiver);
      return (...args: unknown[]) => {
        target.record(prop, args);
        return receiver;
      };
    }
  });
}

export function flattenMobjects(mobjects: readonly Mobject[]): Mobject[] {
  return mobjects.flatMap((mobject) => [mobject, ...flattenMobjects(mobject.submobjects)]);
}

function normalizeDirection(direction: VectorLike): Point3 {
  const dir = point(direction);
  const length = Math.hypot(dir[0], dir[1], dir[2]);
  return length <= 1e-12 ? RIGHT : [dir[0] / length, dir[1] / length, dir[2] / length];
}

function normalizeSubmobjectIndex(index: number, length: number): number | undefined {
  if (!Number.isInteger(index)) return undefined;
  const normalized = index < 0 ? length + index : index;
  return normalized >= 0 && normalized < length ? normalized : undefined;
}

function projectedSize(box: BoundingBox, direction: Point3): number {
  return Math.abs(direction[0]) * box.width + Math.abs(direction[1]) * box.height + Math.abs(direction[2]) * box.depth;
}

function gridBuffs(options: ArrangeInGridOptions): [number, number] {
  if (typeof options.buff === "object") return [options.rowBuff ?? options.row_buff ?? options.buff[1] ?? 0.25, options.colBuff ?? options.col_buff ?? options.buff[0] ?? 0.25];
  const buff = options.buff ?? 0.25;
  return [options.rowBuff ?? options.row_buff ?? buff, options.colBuff ?? options.col_buff ?? buff];
}

function gridPlacement(index: number, rows: number, cols: number, flowOrder: string): { row: number; col: number } {
  const order = flowOrder.toLowerCase();
  const horizontalFirst = order[0] === "r" || order[0] === "l";
  let row = horizontalFirst ? Math.floor(index / cols) : index % rows;
  let col = horizontalFirst ? index % cols : Math.floor(index / rows);
  const horizontal = order.includes("l") ? "l" : "r";
  const vertical = order.includes("u") ? "u" : "d";
  if (horizontal === "l") col = cols - 1 - col;
  if (vertical === "u") row = rows - 1 - row;
  return {
    row: Math.max(0, Math.min(rows - 1, row)),
    col: Math.max(0, Math.min(cols - 1, col))
  };
}

function normalizeAddUpdaterOptions(indexOrOptions: number | AddUpdaterOptions | undefined, callUpdater: boolean): NormalizedAddUpdaterOptions {
  if (typeof indexOrOptions === "object") {
    return {
      index: indexOrOptions.index,
      callUpdater: indexOrOptions.callUpdater ?? indexOrOptions.call_updater ?? false
    };
  }
  return { index: indexOrOptions, callUpdater };
}

function centersFromSizes(sizes: readonly number[], buff: number): number[] {
  let cursor = 0;
  const centers = sizes.map((size) => {
    const center = cursor + size / 2;
    cursor += size + buff;
    return center;
  });
  const total = sizes.reduce((sum, size) => sum + size, 0) + buff * Math.max(0, sizes.length - 1);
  return centers.map((center) => center - total / 2);
}

function boundingBoxFromPoint(pointLike: VectorLike): BoundingBox {
  const p = point(pointLike);
  return { min: p, max: p, width: 0, height: 0, depth: 0, center: p };
}

function edgeCoordinate(box: BoundingBox, direction: Point3): Point3 {
  return [
    direction[0] > 0 ? box.max[0] : direction[0] < 0 ? box.min[0] : box.center[0],
    direction[1] > 0 ? box.max[1] : direction[1] < 0 ? box.min[1] : box.center[1],
    direction[2] > 0 ? box.max[2] : direction[2] < 0 ? box.min[2] : box.center[2]
  ];
}
