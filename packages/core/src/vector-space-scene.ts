import {
  Animation,
  ApplyPointwiseFunction,
  Create,
  DrawBorderThenFill,
  GrowArrow,
  Transform,
  Write,
  type AnimationOptions
} from "./animation.js";
import { BLUE_D, GREEN_C, GREY, RED_C, WHITE, YELLOW, type Color } from "./color.js";
import { Matrix, type MatrixOptions } from "./matrix.js";
import { Group, Mobject } from "./mobject.js";
import { NumberPlane, type NumberPlaneOptions } from "./graphing.js";
import { Scene, type SceneConfig, type ScenePlayOptions } from "./scene.js";
import { Axes, Rectangle, Vector } from "./shapes.js";
import { MathTex, Tex } from "./text.js";
import { DOWN, ORIGIN, RIGHT, UP, type Point3, type VectorLike } from "./vector.js";
import { VGroup } from "./vmobject.js";

export const X_COLOR = GREEN_C;
export const Y_COLOR = RED_C;
export const Z_COLOR = BLUE_D;

export interface VectorSceneOptions extends SceneConfig {
  basisVectorStrokeWidth?: number;
  basis_vector_stroke_width?: number;
}

export interface VectorLabelOptions {
  atTip?: boolean;
  at_tip?: boolean;
  direction?: "left" | "right";
  rotate?: boolean;
  color?: Color;
  labelScaleFactor?: number;
  label_scale_factor?: number;
}

export interface AddVectorOptions {
  animate?: boolean;
  color?: Color;
  strokeWidth?: number;
  stroke_width?: number;
}

export interface LinearTransformationSceneOptions extends VectorSceneOptions {
  includeBackgroundPlane?: boolean;
  include_background_plane?: boolean;
  includeForegroundPlane?: boolean;
  include_foreground_plane?: boolean;
  backgroundPlaneOptions?: PlaneOptionsWithRange;
  background_plane_kwargs?: PlaneOptionsWithRange;
  foregroundPlaneOptions?: PlaneOptionsWithRange;
  foreground_plane_kwargs?: PlaneOptionsWithRange;
  showCoordinates?: boolean;
  show_coordinates?: boolean;
  showBasisVectors?: boolean;
  show_basis_vectors?: boolean;
  iHatColor?: Color;
  i_hat_color?: Color;
  jHatColor?: Color;
  j_hat_color?: Color;
  leaveGhostVectors?: boolean;
  leave_ghost_vectors?: boolean;
}

export interface PlaneOptionsWithRange extends NumberPlaneOptions {
  xRange?: readonly [number, number, number];
  x_range?: readonly [number, number, number];
  yRange?: readonly [number, number, number];
  y_range?: readonly [number, number, number];
}

export interface ApplyLinearTransformationOptions extends ScenePlayOptions {
  addedAnimations?: Animation[];
  added_anims?: Animation[];
}

interface TransformableLabelMetadata {
  vector: Vector;
  targetText: string | MathTex;
  options: VectorLabelOptions;
}

export class VectorScene extends Scene {
  readonly basisVectorStrokeWidth: number;
  plane?: NumberPlane;

  constructor(options: VectorSceneOptions = {}) {
    super(options);
    this.basisVectorStrokeWidth = options.basisVectorStrokeWidth ?? options.basis_vector_stroke_width ?? 6;
  }

  addPlane(animate = false, options: PlaneOptionsWithRange = {}): NumberPlane {
    const plane = new NumberPlane(options.xRange ?? options.x_range, options.yRange ?? options.y_range, options);
    this.plane = plane;
    if (animate) this.play(new Create(plane), { lagRatio: 0.5 });
    this.addToBack(plane);
    return plane;
  }

  add_plane(animate = false, options: PlaneOptionsWithRange = {}): NumberPlane {
    return this.addPlane(animate, options);
  }

  addAxes(animate = false, color: Color = WHITE): Axes {
    const axes = new Axes(undefined, undefined, { axisConfig: { stroke: color } });
    if (animate) this.play(new Create(axes));
    this.add(axes);
    return axes;
  }

  add_axes(animate = false, color: Color = WHITE): Axes {
    return this.addAxes(animate, color);
  }

  getVector(numericalVector: VectorLike, options: Omit<AddVectorOptions, "animate"> = {}): Vector {
    const end = this.plane ? this.plane.coordsToPoint(numericalVector) : numericalVector;
    const start = this.plane ? this.plane.coordsToPoint(0, 0) : ORIGIN;
    const color = options.color ?? YELLOW;
    return new Vector(end, {
      stroke: color,
      strokeWidth: options.strokeWidth ?? options.stroke_width ?? this.basisVectorStrokeWidth
    }).putStartAndEndOn(start, end).setColor(color) as Vector;
  }

  get_vector(numericalVector: VectorLike, options: Omit<AddVectorOptions, "animate"> = {}): Vector {
    return this.getVector(numericalVector, options);
  }

  addVector(vector: Vector | VectorLike, options: AddVectorOptions = {}): Vector {
    const result = vector instanceof Vector ? vector : this.getVector(vector, options);
    if (options.animate ?? true) this.play(new GrowArrow(result));
    this.add(result);
    return result;
  }

  add_vector(vector: Vector | VectorLike, options: AddVectorOptions = {}): Vector {
    return this.addVector(vector, options);
  }

  writeVectorCoordinates(vector: Vector, options: MatrixOptions = {}): Matrix {
    const end = vector.getEnd();
    const coordinates = this.plane ? this.plane.pointToCoords(end) : [end[0], end[1]];
    const matrix = new Matrix([[coordinates[0]!], [coordinates[1]!]], options);
    matrix.nextTo(vector.getEnd(), RIGHT);
    this.play(new Write(matrix));
    this.add(matrix);
    return matrix;
  }

  write_vector_coordinates(vector: Vector, options: MatrixOptions = {}): Matrix {
    return this.writeVectorCoordinates(vector, options);
  }

  getBasisVectors(iHatColor: Color = X_COLOR, jHatColor: Color = Y_COLOR): VGroup {
    return new VGroup(
      this.getVector([1, 0, 0], { color: iHatColor, strokeWidth: this.basisVectorStrokeWidth }),
      this.getVector([0, 1, 0], { color: jHatColor, strokeWidth: this.basisVectorStrokeWidth })
    );
  }

  get_basis_vectors(iHatColor: Color = X_COLOR, jHatColor: Color = Y_COLOR): VGroup {
    return this.getBasisVectors(iHatColor, jHatColor);
  }

  getBasisVectorLabels(options: VectorLabelOptions = {}): VGroup {
    const basis = this.getBasisVectors();
    return new VGroup(
      this.getVectorLabel(basis.getSubmobjects()[0] as Vector, "\\hat{\\imath}", { ...options, color: options.color ?? X_COLOR }),
      this.getVectorLabel(basis.getSubmobjects()[1] as Vector, "\\hat{\\jmath}", { ...options, color: options.color ?? Y_COLOR })
    );
  }

  get_basis_vector_labels(options: VectorLabelOptions = {}): VGroup {
    return this.getBasisVectorLabels(options);
  }

  getVectorLabel(vector: Vector, label: string | MathTex, options: VectorLabelOptions = {}): MathTex {
    const result = typeof label === "string" ? new MathTex(label.length === 1 ? `\\vec{\\mathbf{${label}}}` : label) : label.copy();
    result.setColor(options.color ?? vector.getColor());
    result.scale(options.labelScaleFactor ?? options.label_scale_factor ?? 0.6);
    result.addBackgroundRectangle();
    const direction = options.direction ?? "left";
    if (options.atTip ?? options.at_tip ?? false) {
      result.nextTo(vector.getEnd(), vector.getUnitVector(), 0.1);
    } else {
      const perpendicular: Point3 = direction === "left" ? [-vector.getUnitVector()[1], vector.getUnitVector()[0], 0] : [vector.getUnitVector()[1], -vector.getUnitVector()[0], 0];
      result.nextTo(vector.pointFromProportion(0.5), perpendicular, 0.1);
      if (options.rotate) result.rotate(vector.getAngle());
    }
    return result;
  }

  get_vector_label(vector: Vector, label: string | MathTex, options: VectorLabelOptions = {}): MathTex {
    return this.getVectorLabel(vector, label, options);
  }

  labelVector(vector: Vector, label: string | MathTex, animate = true, options: VectorLabelOptions = {}): MathTex {
    const result = this.getVectorLabel(vector, label, options);
    if (animate) this.play(new Write(result, { runTime: 1 }));
    this.add(result);
    return result;
  }

  label_vector(vector: Vector, label: string | MathTex, animate = true, options: VectorLabelOptions = {}): MathTex {
    return this.labelVector(vector, label, animate, options);
  }
}

export class LinearTransformationScene extends VectorScene {
  readonly backgroundMobjects: Mobject[] = [];
  readonly transformableMobjects: Mobject[] = [];
  readonly movingVectors: Vector[] = [];
  readonly transformableLabels: MathTex[] = [];
  readonly movingMobjects: Mobject[] = [];
  readonly ghostVectors = new VGroup();
  readonly transformableLabelMetadata = new Map<string, TransformableLabelMetadata>();
  readonly leaveGhostVectors: boolean;
  readonly backgroundPlane: NumberPlane;
  readonly foregroundPlane?: NumberPlane;
  readonly basisVectors?: VGroup;
  readonly iHat?: Vector;
  readonly jHat?: Vector;
  square?: Rectangle;
  title?: Mobject;

  constructor(options: LinearTransformationSceneOptions = {}) {
    super(options);
    this.leaveGhostVectors = options.leaveGhostVectors ?? options.leave_ghost_vectors ?? false;
    const backgroundOptions = {
      backgroundLineStyle: { stroke: GREY, strokeWidth: 1, opacity: 0.5 },
      axisLineStyle: { stroke: GREY, strokeWidth: 2 },
      ...(options.backgroundPlaneOptions ?? options.background_plane_kwargs)
    } satisfies NumberPlaneOptions;
    const foregroundOptions = {
      fadedLineRatio: 1,
      ...(options.foregroundPlaneOptions ?? options.foreground_plane_kwargs)
    } satisfies NumberPlaneOptions;

    this.backgroundPlane = new NumberPlane(backgroundOptions.xRange ?? backgroundOptions.x_range, backgroundOptions.yRange ?? backgroundOptions.y_range, backgroundOptions);
    if (options.showCoordinates ?? options.show_coordinates ?? false) this.backgroundPlane.addCoordinates();
    if (options.includeBackgroundPlane ?? options.include_background_plane ?? true) this.addBackgroundMobject(this.backgroundPlane);

    if (options.includeForegroundPlane ?? options.include_foreground_plane ?? true) {
      this.foregroundPlane = new NumberPlane(foregroundOptions.xRange ?? foregroundOptions.x_range, foregroundOptions.yRange ?? foregroundOptions.y_range, foregroundOptions);
      this.plane = this.foregroundPlane;
      this.addTransformableMobject(this.foregroundPlane);
    } else {
      this.plane = this.backgroundPlane;
    }

    if (options.showBasisVectors ?? options.show_basis_vectors ?? true) {
      this.basisVectors = this.getBasisVectors(options.iHatColor ?? options.i_hat_color ?? X_COLOR, options.jHatColor ?? options.j_hat_color ?? Y_COLOR);
      this.iHat = this.basisVectors.getSubmobjects()[0] as Vector;
      this.jHat = this.basisVectors.getSubmobjects()[1] as Vector;
      this.movingVectors.push(this.iHat, this.jHat);
      this.add(this.basisVectors);
    }
  }

  addSpecialMobjects(list: Mobject[], ...mobjects: Mobject[]): this {
    for (const mobject of mobjects) {
      if (!list.includes(mobject)) list.push(mobject);
      this.add(mobject);
    }
    return this;
  }

  add_special_mobjects(list: Mobject[], ...mobjects: Mobject[]): this {
    return this.addSpecialMobjects(list, ...mobjects);
  }

  addBackgroundMobject(...mobjects: Mobject[]): this {
    this.addSpecialMobjects(this.backgroundMobjects, ...mobjects);
    this.bringToBack(...mobjects);
    return this;
  }

  add_background_mobject(...mobjects: Mobject[]): this {
    return this.addBackgroundMobject(...mobjects);
  }

  addForegroundMobject(...mobjects: Mobject[]): this {
    for (const mobject of mobjects) {
      if (!this.foregroundMobjects.includes(mobject)) this.foregroundMobjects.push(mobject);
    }
    this.addForegroundMobjects(...mobjects);
    return this;
  }

  add_foreground_mobject(...mobjects: Mobject[]): this {
    return this.addForegroundMobject(...mobjects);
  }

  addTransformableMobject(...mobjects: Mobject[]): this {
    return this.addSpecialMobjects(this.transformableMobjects, ...mobjects);
  }

  add_transformable_mobject(...mobjects: Mobject[]): this {
    return this.addTransformableMobject(...mobjects);
  }

  addMovingMobject(mobject: Mobject, targetMobject?: Mobject): this {
    if (targetMobject) mobject.target = targetMobject;
    else delete mobject.target;
    return this.addSpecialMobjects(this.movingMobjects, mobject);
  }

  add_moving_mobject(mobject: Mobject, targetMobject?: Mobject): this {
    return this.addMovingMobject(mobject, targetMobject);
  }

  getGhostVectors(): VGroup {
    return this.ghostVectors;
  }

  get_ghost_vectors(): VGroup {
    return this.getGhostVectors();
  }

  getUnitSquare(color: Color = YELLOW, opacity = 0.3, strokeWidth = 3): Rectangle {
    const plane = this.plane ?? this.backgroundPlane;
    return new Rectangle(plane.getXUnitSize(), plane.getYUnitSize(), {
      fill: color,
      fillOpacity: opacity,
      stroke: color,
      strokeWidth
    }).moveTo(plane.coordsToPoint(0.5, 0.5));
  }

  get_unit_square(color: Color = YELLOW, opacity = 0.3, strokeWidth = 3): Rectangle {
    return this.getUnitSquare(color, opacity, strokeWidth);
  }

  addUnitSquare(animate = false, color: Color = YELLOW, opacity = 0.3, strokeWidth = 3): this {
    const square = this.getUnitSquare(color, opacity, strokeWidth);
    if (animate) this.play(new DrawBorderThenFill(square));
    this.square = square;
    this.addTransformableMobject(square);
    this.bringToFront(...this.movingVectors);
    return this;
  }

  add_unit_square(animate = false, color: Color = YELLOW, opacity = 0.3, strokeWidth = 3): this {
    return this.addUnitSquare(animate, color, opacity, strokeWidth);
  }

  override addVector(vector: Vector | VectorLike, options: AddVectorOptions = {}): Vector {
    const result = super.addVector(vector, { ...options, animate: options.animate ?? false });
    if (!this.movingVectors.includes(result)) this.movingVectors.push(result);
    return result;
  }

  override writeVectorCoordinates(vector: Vector, options: MatrixOptions = {}): Matrix {
    const matrix = super.writeVectorCoordinates(vector, options);
    this.addForegroundMobject(matrix);
    return matrix;
  }

  addTransformableLabel(vector: Vector, label: string | MathTex, transformationName: string | MathTex = "L", newLabel?: string | MathTex, options: VectorLabelOptions = {}): MathTex {
    const result = this.labelVector(vector, label, true, options);
    const sourceText = typeof label === "string" ? label : label.getTexString();
    const targetText = newLabel ?? (typeof transformationName === "string" ? `${transformationName}(${sourceText})` : transformationName);
    this.transformableLabels.push(result);
    this.transformableLabelMetadata.set(result.id, { vector, targetText, options });
    return result;
  }

  add_transformable_label(vector: Vector, label: string | MathTex, transformationName: string | MathTex = "L", newLabel?: string | MathTex, options: VectorLabelOptions = {}): MathTex {
    return this.addTransformableLabel(vector, label, transformationName, newLabel, options);
  }

  addTitle(title: string | Mobject, scaleFactor = 1.5, animate = false): this {
    const result = typeof title === "string" ? new Tex(title).scale(scaleFactor) : title;
    result.toEdge(UP).addBackgroundRectangle();
    if (animate) this.play(new Write(result));
    this.addForegroundMobject(result);
    this.title = result;
    return this;
  }

  add_title(title: string | Mobject, scaleFactor = 1.5, animate = false): this {
    return this.addTitle(title, scaleFactor, animate);
  }

  getMatrixTransformation(matrix: readonly (readonly number[])[]): (point: Point3) => Point3 {
    return matrixTransformation(matrix);
  }

  get_matrix_transformation(matrix: readonly (readonly number[])[]): (point: Point3) => Point3 {
    return this.getMatrixTransformation(matrix);
  }

  getTransposedMatrixTransformation(transposedMatrix: readonly (readonly number[])[]): (point: Point3) => Point3 {
    return matrixTransformation(transpose(transposedMatrix));
  }

  get_transposed_matrix_transformation(transposedMatrix: readonly (readonly number[])[]): (point: Point3) => Point3 {
    return this.getTransposedMatrixTransformation(transposedMatrix);
  }

  getPieceMovement(pieces: readonly Mobject[]): Transform {
    const sources = new Group(...pieces);
    const targets = new Group(...pieces.map((piece) => piece.target?.copy() ?? piece.copy()));
    if (this.leaveGhostVectors && pieces.length > 0) {
      const ghosts = new Group(...pieces.map((piece) => piece.copy().fade(0.7)));
      this.ghostVectors.add(...ghosts.getSubmobjects());
      this.add(...ghosts.getSubmobjects());
    }
    return new Transform(sources, targets);
  }

  get_piece_movement(pieces: readonly Mobject[]): Transform {
    return this.getPieceMovement(pieces);
  }

  getMovingMobjectMovement(function_: (point: Point3) => VectorLike): Transform {
    for (const mobject of this.movingMobjects) {
      mobject.target = mobject.target?.copy() ?? mobject.copy().moveTo(function_(mobject.getCenter()));
    }
    return this.getPieceMovement(this.movingMobjects);
  }

  get_moving_mobject_movement(function_: (point: Point3) => VectorLike): Transform {
    return this.getMovingMobjectMovement(function_);
  }

  getVectorMovement(function_: (point: Point3) => VectorLike): Transform {
    for (const vector of this.movingVectors) vector.target = new Vector(function_(vector.getEnd()), { stroke: vector.getColor() }).setColor(vector.getColor());
    return this.getPieceMovement(this.movingVectors);
  }

  get_vector_movement(function_: (point: Point3) => VectorLike): Transform {
    return this.getVectorMovement(function_);
  }

  getTransformableLabelMovement(function_: (point: Point3) => VectorLike = (point) => point): Transform {
    for (const label of this.transformableLabels) {
      const metadata = this.transformableLabelMetadata.get(label.id);
      if (!metadata) continue;
      const targetVector = new Vector(function_(metadata.vector.getEnd()), { stroke: metadata.vector.getColor() }).setColor(metadata.vector.getColor());
      label.target = this.getVectorLabel(targetVector, metadata.targetText, metadata.options);
    }
    return this.getPieceMovement(this.transformableLabels);
  }

  get_transformable_label_movement(function_: (point: Point3) => VectorLike = (point) => point): Transform {
    return this.getTransformableLabelMovement(function_);
  }

  applyMatrix(matrix: readonly (readonly number[])[], options: ApplyLinearTransformationOptions = {}): this {
    return this.applyFunction(this.getMatrixTransformation(matrix), options);
  }

  apply_matrix(matrix: readonly (readonly number[])[], options: ApplyLinearTransformationOptions = {}): this {
    return this.applyMatrix(matrix, options);
  }

  applyTransposedMatrix(transposedMatrix: readonly (readonly number[])[], options: ApplyLinearTransformationOptions = {}): this {
    return this.applyFunction(this.getTransposedMatrixTransformation(transposedMatrix), options);
  }

  apply_transposed_matrix(transposedMatrix: readonly (readonly number[])[], options: ApplyLinearTransformationOptions = {}): this {
    return this.applyTransposedMatrix(transposedMatrix, options);
  }

  applyInverse(matrix: readonly (readonly number[])[], options: ApplyLinearTransformationOptions = {}): this {
    return this.applyMatrix(invertMatrix(matrix), options);
  }

  apply_inverse(matrix: readonly (readonly number[])[], options: ApplyLinearTransformationOptions = {}): this {
    return this.applyInverse(matrix, options);
  }

  applyInverseTranspose(transposedMatrix: readonly (readonly number[])[], options: ApplyLinearTransformationOptions = {}): this {
    return this.applyTransposedMatrix(transpose(invertMatrix(transpose(transposedMatrix))), options);
  }

  apply_inverse_transpose(transposedMatrix: readonly (readonly number[])[], options: ApplyLinearTransformationOptions = {}): this {
    return this.applyInverseTranspose(transposedMatrix, options);
  }

  applyNonlinearTransformation(function_: (point: Point3) => VectorLike, options: ApplyLinearTransformationOptions = {}): this {
    return this.applyFunction(function_, options);
  }

  apply_nonlinear_transformation(function_: (point: Point3) => VectorLike, options: ApplyLinearTransformationOptions = {}): this {
    return this.applyNonlinearTransformation(function_, options);
  }

  applyFunction(function_: (point: Point3) => VectorLike, options: ApplyLinearTransformationOptions = {}): this {
    const animations: Animation[] = this.transformableMobjects.map((mobject) => new ApplyPointwiseFunction(mobject, function_));
    for (const vector of this.movingVectors) {
      const target = new Vector(function_(vector.getEnd()), { stroke: vector.getColor() });
      if (this.leaveGhostVectors) {
        const ghost = vector.copy().fade(0.7);
        this.ghostVectors.add(ghost);
        this.add(ghost);
      }
      animations.push(new Transform(vector, target));
    }
    for (const mobject of this.movingMobjects) {
      const target = mobject.target?.copy() ?? mobject.copy().moveTo(function_(mobject.getCenter()));
      animations.push(new Transform(mobject, target));
    }
    for (const label of this.transformableLabels) {
      const metadata = this.transformableLabelMetadata.get(label.id);
      if (!metadata) continue;
      const targetVector = new Vector(function_(metadata.vector.getEnd()), { stroke: metadata.vector.getColor() });
      animations.push(new Transform(label, this.getVectorLabel(targetVector, metadata.targetText, metadata.options)));
    }
    animations.push(...(options.addedAnimations ?? options.added_anims ?? []));
    const { addedAnimations: _addedAnimations, added_anims: _addedAnims, ...playOptions } = options;
    this.play(...animations, { runTime: 3, ...playOptions });
    return this;
  }

  apply_function(function_: (point: Point3) => VectorLike, options: ApplyLinearTransformationOptions = {}): this {
    return this.applyFunction(function_, options);
  }
}

function matrixTransformation(matrix: readonly (readonly number[])[]): (point: Point3) => Point3 {
  if (matrix.length !== 2 && matrix.length !== 3) throw new Error("Matrix must be 2x2 or 3x3");
  if (matrix.some((row) => row.length !== matrix.length)) throw new Error("Matrix must be square");
  return ([x, y, z]) => matrix.length === 2
    ? [
        matrix[0]![0]! * x + matrix[0]![1]! * y,
        matrix[1]![0]! * x + matrix[1]![1]! * y,
        z
      ]
    : [
        matrix[0]![0]! * x + matrix[0]![1]! * y + matrix[0]![2]! * z,
        matrix[1]![0]! * x + matrix[1]![1]! * y + matrix[1]![2]! * z,
        matrix[2]![0]! * x + matrix[2]![1]! * y + matrix[2]![2]! * z
      ];
}

function transpose(matrix: readonly (readonly number[])[]): number[][] {
  return Array.from({ length: matrix[0]?.length ?? 0 }, (_, column) => matrix.map((row) => row[column] ?? 0));
}

function invertMatrix(matrix: readonly (readonly number[])[]): number[][] {
  const size = matrix.length;
  if ((size !== 2 && size !== 3) || matrix.some((row) => row.length !== size)) throw new Error("Matrix must be invertible 2x2 or 3x3");
  const augmented = matrix.map((row, r) => [...row, ...Array.from({ length: size }, (_, c) => Number(r === c))]);
  for (let column = 0; column < size; column += 1) {
    let pivot = column;
    for (let row = column + 1; row < size; row += 1) if (Math.abs(augmented[row]![column]!) > Math.abs(augmented[pivot]![column]!)) pivot = row;
    if (Math.abs(augmented[pivot]![column]!) <= 1e-12) throw new Error("Matrix is singular");
    [augmented[column], augmented[pivot]] = [augmented[pivot]!, augmented[column]!];
    const divisor = augmented[column]![column]!;
    augmented[column] = augmented[column]!.map((value) => value / divisor);
    for (let row = 0; row < size; row += 1) {
      if (row === column) continue;
      const factor = augmented[row]![column]!;
      augmented[row] = augmented[row]!.map((value, index) => value - factor * augmented[column]![index]!);
    }
  }
  return augmented.map((row) => row.slice(size));
}
