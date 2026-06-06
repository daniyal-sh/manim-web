export type Point3 = readonly [number, number, number];
export type VectorLike = Point3 | readonly [number, number];

export const PI = Math.PI;
export const TAU = Math.PI * 2;
export const DEGREES = Math.PI / 180;

export const ORIGIN: Point3 = [0, 0, 0];
export const RIGHT: Point3 = [1, 0, 0];
export const LEFT: Point3 = [-1, 0, 0];
export const UP: Point3 = [0, 1, 0];
export const DOWN: Point3 = [0, -1, 0];
export const OUT: Point3 = [0, 0, 1];
export const IN: Point3 = [0, 0, -1];
export const UR: Point3 = [1, 1, 0];
export const UL: Point3 = [-1, 1, 0];
export const DR: Point3 = [1, -1, 0];
export const DL: Point3 = [-1, -1, 0];

export const X_AXIS: Point3 = RIGHT;
export const Y_AXIS: Point3 = UP;
export const Z_AXIS: Point3 = OUT;

export const DEFAULT_FRAME_WIDTH = 14.2222222222;
export const DEFAULT_FRAME_HEIGHT = 8;
export const FRAME_WIDTH = DEFAULT_FRAME_WIDTH;
export const FRAME_HEIGHT = DEFAULT_FRAME_HEIGHT;
export const FRAME_X_RADIUS = FRAME_WIDTH / 2;
export const FRAME_Y_RADIUS = FRAME_HEIGHT / 2;

export const SMALL_BUFF = 0.1;
export const MED_SMALL_BUFF = 0.25;
export const MED_LARGE_BUFF = 0.5;
export const LARGE_BUFF = 1;

export function point(value: VectorLike): Point3 {
  return [cleanNumber(value[0]), cleanNumber(value[1]), cleanNumber(value[2] ?? 0)];
}

export function asPoint3(value: VectorLike): Point3 {
  return point(value);
}

export function as_point3(value: VectorLike): Point3 {
  return asPoint3(value);
}

export function add(a: VectorLike, b: VectorLike): Point3 {
  const av = point(a);
  const bv = point(b);
  return [cleanNumber(av[0] + bv[0]), cleanNumber(av[1] + bv[1]), cleanNumber(av[2] + bv[2])];
}

export const addVectors = add;
export const add_vectors = add;

export function sub(a: VectorLike, b: VectorLike): Point3 {
  const av = point(a);
  const bv = point(b);
  return [cleanNumber(av[0] - bv[0]), cleanNumber(av[1] - bv[1]), cleanNumber(av[2] - bv[2])];
}

export const subtractVectors = sub;
export const subtract_vectors = sub;

export function mul(a: VectorLike, scalar: number): Point3 {
  const av = point(a);
  return [cleanNumber(av[0] * scalar), cleanNumber(av[1] * scalar), cleanNumber(av[2] * scalar)];
}

export const multiplyVector = mul;
export const multiply_vector = mul;

export function neg(a: VectorLike): Point3 {
  return mul(a, -1);
}

export const negative = neg;

export function dot(a: VectorLike, b: VectorLike): number {
  const av = point(a);
  const bv = point(b);
  return av[0] * bv[0] + av[1] * bv[1] + av[2] * bv[2];
}

export function cross(a: VectorLike, b: VectorLike): Point3 {
  const av = point(a);
  const bv = point(b);
  return [
    cleanNumber(av[1] * bv[2] - av[2] * bv[1]),
    cleanNumber(av[2] * bv[0] - av[0] * bv[2]),
    cleanNumber(av[0] * bv[1] - av[1] * bv[0])
  ];
}

export function norm(a: VectorLike): number {
  const av = point(a);
  return Math.hypot(av[0], av[1], av[2]);
}

export const length = norm;
export const getNorm = norm;
export const get_norm = norm;

export function normalize(a: VectorLike, fallback: VectorLike = ORIGIN): Point3 {
  const length = norm(a);
  return length <= 1e-12 ? point(fallback) : mul(a, 1 / length);
}

export const normalizeVector = normalize;
export const normalize_vector = normalize;

export function unitVector(angle: number): Point3 {
  return [cleanNumber(Math.cos(angle)), cleanNumber(Math.sin(angle)), 0];
}

export const unit_vector = unitVector;

export function lerp(a: VectorLike, b: VectorLike, alpha: number): Point3 {
  const av = point(a);
  const bv = point(b);
  return [
    cleanNumber(av[0] + (bv[0] - av[0]) * alpha),
    cleanNumber(av[1] + (bv[1] - av[1]) * alpha),
    cleanNumber(av[2] + (bv[2] - av[2]) * alpha)
  ];
}

export const interpolateVectors = lerp;
export const interpolate_vectors = lerp;

export function rotate2d(value: VectorLike, angle: number, about: VectorLike = ORIGIN): Point3 {
  const v = point(value);
  const c = point(about);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const x = v[0] - c[0];
  const y = v[1] - c[1];
  return [cleanNumber(c[0] + x * cos - y * sin), cleanNumber(c[1] + x * sin + y * cos), cleanNumber(v[2])];
}

export const rotate_vector_2d = rotate2d;

export function rotateVector(vector: VectorLike, angle: number): Point3 {
  return rotate2d(vector, angle, ORIGIN);
}

export const rotateVector2d = rotateVector;
export const rotate_vector = rotateVector;
export const rotateVector2D = rotateVector;

export function distance(a: VectorLike, b: VectorLike): number {
  const d = sub(a, b);
  return Math.hypot(d[0], d[1], d[2]);
}

export const distanceBetweenPoints = distance;
export const distance_between_points = distance;

export function angleOfVector(vector: VectorLike): number {
  const v = point(vector);
  return Math.atan2(v[1], v[0]);
}

export const angle_of_vector = angleOfVector;

export function angleBetweenVectors(a: VectorLike, b: VectorLike): number {
  const denominator = norm(a) * norm(b);
  if (denominator <= 1e-12) return 0;
  const cosine = Math.min(1, Math.max(-1, dot(a, b) / denominator));
  return Math.acos(cosine);
}

export const angle_between_vectors = angleBetweenVectors;

export function signedAngleBetweenVectors(a: VectorLike, b: VectorLike): number {
  return Math.atan2(cross(a, b)[2], dot(a, b));
}

export const signed_angle_between_vectors = signedAngleBetweenVectors;

export function projectOnto(vector: VectorLike, target: VectorLike): Point3 {
  const denominator = dot(target, target);
  return denominator <= 1e-12 ? ORIGIN : mul(target, dot(vector, target) / denominator);
}

export const projection = projectOnto;
export const project_onto = projectOnto;

export function rejectFrom(vector: VectorLike, target: VectorLike): Point3 {
  return sub(vector, projectOnto(vector, target));
}

export const rejection = rejectFrom;
export const reject_from = rejectFrom;

export function perpendicularVector(vector: VectorLike): Point3 {
  const v = point(vector);
  return [cleanNumber(-v[1]), cleanNumber(v[0]), 0];
}

export const perpendicular_vector = perpendicularVector;

export function compassDirections(n = 4, startVector: VectorLike = RIGHT): Point3[] {
  const startAngle = angleOfVector(startVector);
  return Array.from({ length: Math.max(0, Math.floor(n)) }, (_, index) => {
    const angle = startAngle + (index * TAU) / Math.max(1, Math.floor(n));
    return [cleanNumber(Math.cos(angle)), cleanNumber(Math.sin(angle)), 0];
  });
}

export const compass_directions = compassDirections;

export function midpoint(points: readonly VectorLike[]): Point3 {
  if (points.length === 0) return ORIGIN;
  const total = points.reduce<Point3>((acc, item) => add(acc, item), ORIGIN);
  return mul(total, 1 / points.length);
}

export const centerOfMass = midpoint;
export const center_of_mass = midpoint;

export function midpointBetween(a: VectorLike, b: VectorLike): Point3 {
  return lerp(a, b, 0.5);
}

export function midpoint_between(a: VectorLike, b: VectorLike): Point3 {
  return midpointBetween(a, b);
}

export function complexToVector(value: { re: number; im: number } | readonly [number, number] | number): Point3 {
  if (typeof value === "number") return [cleanNumber(value), 0, 0];
  if ("re" in value) return [cleanNumber(value.re), cleanNumber(value.im), 0];
  return [cleanNumber(value[0]), cleanNumber(value[1]), 0];
}

export function complex_to_vector(value: { re: number; im: number } | readonly [number, number] | number): Point3 {
  return complexToVector(value);
}

export function vectorToComplex(vector: VectorLike): { re: number; im: number } {
  return { re: cleanNumber(vector[0]), im: cleanNumber(vector[1]) };
}

export function vector_to_complex(vector: VectorLike): { re: number; im: number } {
  return vectorToComplex(vector);
}

function cleanNumber(value: number): number {
  return Object.is(value, -0) || Math.abs(value) < 1e-15 ? 0 : value;
}
