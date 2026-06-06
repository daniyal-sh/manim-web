import { describe, expect, it } from "vitest";
import {
  LinearTransformationScene,
  MathTex,
  Rectangle,
  Vector,
  VectorScene,
  X_COLOR,
  Y_COLOR
} from "./index.js";

describe("VectorScene", () => {
  it("creates coordinate-aware planes, vectors, basis vectors, and labels", () => {
    const scene = new VectorScene({ basis_vector_stroke_width: 8 });
    const plane = scene.add_plane(false, { x_range: [-2, 2, 1], y_range: [-1, 1, 1], x_length: 8, y_length: 4 });
    const vector = scene.get_vector([1, 0.5, 0], { color: "#ff0000" });
    const basis = scene.get_basis_vectors();
    const label = scene.get_vector_label(vector, "v", { at_tip: true, label_scale_factor: 0.8 });

    expect(plane.xRange).toEqual([-2, 2, 1]);
    expect(vector.getEnd()).toEqual([2, 1, 0]);
    expect(basis.getSubmobjects()).toHaveLength(2);
    expect((basis.getSubmobjects()[0] as Vector).getColor()).toBe(X_COLOR);
    expect((basis.getSubmobjects()[1] as Vector).getColor()).toBe(Y_COLOR);
    expect(label).toBeInstanceOf(MathTex);
    expect(label.getCenter()[0]).toBeGreaterThan(vector.getEnd()[0]);
  });

  it("adds vectors and coordinate matrices with deterministic animations", () => {
    const scene = new VectorScene();
    scene.add_plane();
    const vector = scene.add_vector([2, 1, 0], { animate: true });
    const matrix = scene.write_vector_coordinates(vector);

    expect(scene.timeline).toHaveLength(2);
    expect(scene.isInScene(vector)).toBe(true);
    expect(scene.isInScene(matrix)).toBe(true);
    expect(scene.frameAt(scene.duration)).toEqual(scene.frameAt(scene.duration));
  });
});

describe("LinearTransformationScene", () => {
  it("sets up planes, basis vectors, and tracked object categories", () => {
    const scene = new LinearTransformationScene({
      show_coordinates: true,
      leave_ghost_vectors: true
    });
    const square = new Rectangle(1, 1);
    const moving = new Rectangle(0.5, 0.5).moveTo([2, 1, 0]);

    scene.add_transformable_mobject(square);
    scene.add_moving_mobject(moving);

    expect(scene.backgroundMobjects).toContain(scene.backgroundPlane);
    expect(scene.transformableMobjects).toContain(scene.foregroundPlane);
    expect(scene.transformableMobjects).toContain(square);
    expect(scene.movingMobjects).toContain(moving);
    expect(scene.movingVectors).toHaveLength(2);
    expect(scene.iHat).toBeInstanceOf(Vector);
    expect(scene.jHat).toBeInstanceOf(Vector);
  });

  it("provides correct 2D and 3D matrix transformations and inverse transforms", () => {
    const scene = new LinearTransformationScene({ show_basis_vectors: false });
    const transform2d = scene.get_matrix_transformation([[2, 1], [-1, 3]]);
    const transform3d = scene.get_transposed_matrix_transformation([[1, 0, 0], [0, 2, 0], [0, 0, 3]]);

    expect(transform2d([2, 1, 4])).toEqual([5, 1, 4]);
    expect(transform3d([2, 1, 4])).toEqual([2, 2, 12]);

    const vector = scene.add_vector([2, 1, 0], { animate: false });
    scene.apply_matrix([[2, 0], [0, 3]], { run_time: 1 });
    scene.apply_inverse([[2, 0], [0, 3]], { run_time: 1 });

    expect(scene.timeline).toHaveLength(2);
    expect(scene.frameAt(2)).toEqual(scene.frameAt(2));
    expect(vector.getEnd()).toEqual([2, 1, 0]);
  });

  it("exposes movement animation builders for tracked vectors and mobjects", () => {
    const scene = new LinearTransformationScene({ leave_ghost_vectors: true, show_basis_vectors: false });
    const vector = scene.add_vector([1, 2, 0], { animate: false });
    const moving = new Rectangle(1, 1).moveTo([2, 0, 0]);
    scene.add_moving_mobject(moving);

    const vectorMovement = scene.get_vector_movement(([x, y, z]) => [x + y, y, z]);
    const mobjectMovement = scene.get_moving_mobject_movement(([x, y, z]) => [x, y + 1, z]);

    expect(vectorMovement).toBeDefined();
    expect(mobjectMovement).toBeDefined();
    expect((vector.target as Vector).getEnd()).toEqual([3, 2, 0]);
    expect(moving.target?.getCenter()).toEqual([2, 1, 0]);
    expect(scene.get_ghost_vectors().getSubmobjects().length).toBe(2);
  });

  it("tracks unit squares, transformable labels, titles, and ghost vectors", () => {
    const scene = new LinearTransformationScene({ leave_ghost_vectors: true });
    scene.add_unit_square();
    const vector = scene.add_vector([2, 1, 0], { animate: false });
    const label = scene.add_transformable_label(vector, "v", "A", "Av", { at_tip: true });
    scene.add_title("Linear map");
    scene.apply_matrix([[1, 1], [0, 1]], { run_time: 1 });

    expect(scene.square).toBeDefined();
    expect(scene.transformableMobjects).toContain(scene.square);
    expect(scene.transformableLabels).toContain(label);
    expect(scene.title).toBeDefined();
    expect(scene.foregroundMobjects).toContain(scene.title);
    expect(scene.get_ghost_vectors().getSubmobjects().length).toBeGreaterThan(0);
    expect(scene.frameAt(scene.duration)).toEqual(scene.frameAt(scene.duration));
  });

  it("rejects singular and malformed matrices", () => {
    const scene = new LinearTransformationScene({ show_basis_vectors: false });

    expect(() => scene.apply_inverse([[1, 2], [2, 4]])).toThrow("singular");
    expect(() => scene.get_matrix_transformation([[1, 2, 3], [4, 5, 6]])).toThrow("square");
  });
});
