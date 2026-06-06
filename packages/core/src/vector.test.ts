import { describe, expect, it } from "vitest";
import {
  angleOfVector,
  angle_of_vector,
  angleBetweenVectors,
  angle_between_vectors,
  as_point3,
  center_of_mass,
  compassDirections,
  compass_directions,
  complexToVector,
  cross,
  DEGREES,
  distance,
  distance_between_points,
  DL,
  dot,
  DR,
  FRAME_HEIGHT,
  FRAME_WIDTH,
  FRAME_X_RADIUS,
  FRAME_Y_RADIUS,
  LARGE_BUFF,
  LEFT,
  lerp,
  MED_LARGE_BUFF,
  MED_SMALL_BUFF,
  midpoint_between,
  neg,
  norm,
  get_norm,
  normalize,
  normalize_vector,
  perpendicularVector,
  perpendicular_vector,
  PI,
  projectOnto,
  project_onto,
  rejectFrom,
  reject_from,
  RIGHT,
  rotateVector,
  rotateVector2d,
  rotate_vector,
  signedAngleBetweenVectors,
  signed_angle_between_vectors,
  SMALL_BUFF,
  TAU,
  UL,
  UP,
  UR,
  unitVector,
  unit_vector,
  vectorToComplex,
  X_AXIS,
  Y_AXIS,
  Z_AXIS
} from "./index.js";

describe("Manim-style vector constants and helpers", () => {
  it("exports common angular, frame, buffer, axis, and diagonal constants", () => {
    expect(PI).toBe(Math.PI);
    expect(TAU).toBeCloseTo(Math.PI * 2);
    expect(90 * DEGREES).toBeCloseTo(Math.PI / 2);
    expect(UR).toEqual([1, 1, 0]);
    expect(UL).toEqual([-1, 1, 0]);
    expect(DR).toEqual([1, -1, 0]);
    expect(DL).toEqual([-1, -1, 0]);
    expect(X_AXIS).toBe(RIGHT);
    expect(Y_AXIS).toBe(UP);
    expect(Z_AXIS).toEqual([0, 0, 1]);
    expect(FRAME_WIDTH).toBeCloseTo(14.2222222222);
    expect(FRAME_HEIGHT).toBe(8);
    expect(FRAME_X_RADIUS).toBeCloseTo(FRAME_WIDTH / 2);
    expect(FRAME_Y_RADIUS).toBe(4);
    expect(SMALL_BUFF).toBeCloseTo(0.1);
    expect(MED_SMALL_BUFF).toBeCloseTo(0.25);
    expect(MED_LARGE_BUFF).toBeCloseTo(0.5);
    expect(LARGE_BUFF).toBeCloseTo(1);
  });

  it("exports common vector math helpers", () => {
    expect(neg(RIGHT)).toEqual(LEFT);
    expect(dot([1, 2, 3], [4, 5, 6])).toBe(32);
    expect(cross(RIGHT, UP)).toEqual([0, 0, 1]);
    expect(norm([3, 4, 0])).toBe(5);
    expect(get_norm([3, 4, 0])).toBe(5);
    expect(normalize([0, 3, 4])[0]).toBeCloseTo(0);
    expect(normalize([0, 3, 4])[1]).toBeCloseTo(0.6);
    expect(normalize([0, 3, 4])[2]).toBeCloseTo(0.8);
    expect(normalize([0, 0, 0], RIGHT)).toEqual(RIGHT);
    expect(distance([1, 0, 0], [4, 4, 0])).toBe(5);
    expect(distance_between_points([1, 0, 0], [4, 4, 0])).toBe(5);
    expect(angleOfVector(UP)).toBeCloseTo(Math.PI / 2);
    expect(angle_of_vector(UP)).toBeCloseTo(Math.PI / 2);
    expect(angleBetweenVectors(RIGHT, UP)).toBeCloseTo(Math.PI / 2);
    expect(angle_between_vectors(RIGHT, UP)).toBeCloseTo(Math.PI / 2);
    expect(signedAngleBetweenVectors(RIGHT, UP)).toBeCloseTo(Math.PI / 2);
    expect(signed_angle_between_vectors(RIGHT, UP)).toBeCloseTo(Math.PI / 2);
    expect(signedAngleBetweenVectors(UP, RIGHT)).toBeCloseTo(-Math.PI / 2);
    expect(unitVector(Math.PI / 2)).toEqual(UP);
    expect(unit_vector(Math.PI / 2)).toEqual(UP);
    expect(rotateVector(RIGHT, Math.PI / 2)).toEqual(UP);
    expect(rotateVector2d(UP, -Math.PI / 2)).toEqual(RIGHT);
    expect(rotate_vector(RIGHT, Math.PI / 2)).toEqual(UP);
    expect(projectOnto([2, 2, 0], RIGHT)).toEqual([2, 0, 0]);
    expect(project_onto([2, 2, 0], RIGHT)).toEqual([2, 0, 0]);
    expect(rejectFrom([2, 2, 0], RIGHT)).toEqual([0, 2, 0]);
    expect(reject_from([2, 2, 0], RIGHT)).toEqual([0, 2, 0]);
    expect(perpendicularVector(RIGHT)).toEqual(UP);
    expect(perpendicular_vector(RIGHT)).toEqual(UP);
    expect(compassDirections(4)).toEqual([
      [1, 0, 0],
      [0, 1, 0],
      [-1, 0, 0],
      [0, -1, 0]
    ]);
    expect(compass_directions(4)).toEqual(compassDirections(4));
    expect(as_point3([1, 2])).toEqual([1, 2, 0]);
    expect(normalize_vector([0, 0, 0], UP)).toEqual(UP);
    expect(lerp([0, 0, 0], [2, 2, 0], 0.25)).toEqual([0.5, 0.5, 0]);
    expect(midpoint_between([0, 0, 0], [2, 2, 0])).toEqual([1, 1, 0]);
    expect(center_of_mass([[0, 0, 0], [2, 2, 0]])).toEqual([1, 1, 0]);
    expect(complexToVector({ re: 2, im: -3 })).toEqual([2, -3, 0]);
    expect(vectorToComplex([2, -3, 4])).toEqual({ re: 2, im: -3 });
  });
});
