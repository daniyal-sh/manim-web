import { describe, expect, it } from "vitest";
import {
  Arrow3D,
  Cone,
  ConvexHull3D,
  Cube,
  Cylinder,
  Dodecahedron,
  Dot3D,
  get_3d_vmob_end_corner,
  get_3d_vmob_end_corner_index,
  get_3d_vmob_end_corner_unit_normal,
  get_3d_vmob_gradient_start_and_end_points,
  get_3d_vmob_start_corner,
  get_3d_vmob_start_corner_index,
  get_3d_vmob_start_corner_unit_normal,
  get_3d_vmob_unit_normal,
  Icosahedron,
  Line3D,
  linear,
  Octahedron,
  Polyhedron,
  Prism,
  Sphere,
  SpecialThreeDScene,
  Surface,
  SurfaceMesh,
  Tetrahedron,
  ThreeDAxes,
  ThreeDCamera,
  ThreeDScene,
  ThreeDVMobject,
  Torus
} from "./index.js";

describe("3D mobjects", () => {
  it("emits surface render commands for parametric surfaces", () => {
    const surface = new Surface((u, v) => [u, v, u + v], [0, 1], [0, 1], { resolution: [2, 2], fill: "#123456", roughness: 0.2, metalness: 0.4, emissive: "#101010", emissiveIntensity: 0.5 });
    const command = surface.toRenderCommands()[0];

    expect(command).toMatchObject({ type: "surface", fill: "#123456", material: { roughness: 0.2, metalness: 0.4, emissive: "#101010", emissiveIntensity: 0.5, shade: true } });
    expect(command?.type === "surface" ? command.vertices : []).toHaveLength(9);
    expect(command?.type === "surface" ? command.indices : []).toHaveLength(24);
    expect(surface.getVertices()).toHaveLength(9);
    expect(surface.get_vertices()).toHaveLength(9);
    expect(surface.getIndices()).toHaveLength(24);
    expect(surface.get_indices()).toHaveLength(24);
    expect(surface.setFill("#abcdef", 0.4).setWireframe(true).toRenderCommands()[0]).toMatchObject({ type: "surface", fill: "#abcdef", opacity: 0.4, wireframe: true });
    expect(surface.set_fill("#fedcba", 0.25).set_wireframe(false).get_fill()).toBe("#fedcba");
    expect(surface.get_wireframe()).toBe(false);
    expect(surface.set_material({ roughness: 0.8, shade: false }).get_material()).toMatchObject({ roughness: 0.8, shade: false });
  });

  it("carries richer browser-native material and shadow metadata on surfaces", () => {
    const surface = new Surface((u, v) => [u, v, 0], [0, 1], [0, 1], {
      resolution: [1, 1],
      specular: "#ffffff",
      specular_intensity: 0.75,
      clearcoat: 0.5,
      clearcoat_roughness: 0.25,
      reflectivity: 0.4,
      ior: 1.35,
      transmission: 0.2,
      cast_shadow: true
    }).set_receive_shadow(true);

    expect(surface.get_material()).toMatchObject({
      specular: "#ffffff",
      specularIntensity: 0.75,
      clearcoat: 0.5,
      clearcoatRoughness: 0.25,
      reflectivity: 0.4,
      ior: 1.35,
      transmission: 0.2
    });
    expect(surface.get_cast_shadow()).toBe(true);
    expect(surface.get_receive_shadow()).toBe(true);
    expect(surface.set_shadows(false, true).getCastShadow()).toBe(false);

    expect(surface.toRenderCommands()[0]).toMatchObject({
      type: "surface",
      material: {
        specular: "#ffffff",
        specularIntensity: 0.75,
        clearcoat: 0.5,
        clearcoatRoughness: 0.25,
        reflectivity: 0.4,
        ior: 1.35,
        transmission: 0.2
      },
      castShadow: false,
      receiveShadow: true
    });
  });

  it("creates common 3D solids", () => {
    const sphere = new Sphere(1, { resolution: [8, 8] });
    const cube = new Cube(2);
    const prism = new Prism([2, 3, 4]);
    const cylinder = new Cylinder(1, 2, { resolution: [4, 8] });
    const cone = new Cone(1, 2, { resolution: [4, 8] });
    const torus = new Torus(2, 0.25, { resolution: [8, 8] });
    const polyhedron = new Polyhedron(
      [
        [0, 0, 1],
        [1, 0, 0],
        [0, 1, 0],
        [-1, 0, 0]
      ],
      [
        [0, 1, 2],
        [0, 2, 3],
        [0, 3, 1],
        [1, 3, 2]
      ]
    );

    expect(sphere.vertices.length).toBeGreaterThan(0);
    expect(cube.indices).toHaveLength(36);
    expect(prism.getBoundingBox().depth).toBeCloseTo(4);
    expect(cylinder.vertices.length).toBeGreaterThan(0);
    expect(cone.vertices.length).toBeGreaterThan(0);
    expect(torus.vertices.length).toBeGreaterThan(0);
    expect(polyhedron.indices).toHaveLength(12);
  });

  it("creates directional capped cylinders and changes their axis", () => {
    const capped = new Cylinder(1, 4, { direction: [1, 0, 0], resolution: [2, 8], show_ends: true });
    const open = new Cylinder(1, 4, { direction: [0, 0, 1], resolution: [2, 8], showEnds: false, v_range: [0, Math.PI] });

    expect(capped.get_direction()).toEqual([1, 0, 0]);
    expect(capped.getBoundingBox().width).toBeCloseTo(4);
    expect(capped.getBoundingBox().height).toBeCloseTo(2);
    expect(capped.vertices).toHaveLength(29);
    expect(capped.indices).toHaveLength(144);
    expect(capped.add_bases().vertices).toHaveLength(29);

    expect(open.vertices).toHaveLength(27);
    expect(open.indices).toHaveLength(96);
    open.add_bases();
    expect(open.indices).toHaveLength(144);
    open.set_direction([0, 2, 0]);
    expect(open.getDirection()).toEqual([0, 2, 0]);
    expect(open.getBoundingBox().height).toBeCloseTo(4);
  });

  it("creates directional cones with optional bases and truncated tips", () => {
    const cone = new Cone(2, 3, { direction: [0, 2, 0], show_base: true, resolution: [2, 8] });
    const truncated = new Cone(2, 3, { u_min: 1, showBase: false, resolution: 8 });

    expect(cone.get_direction()).toEqual([0, 2, 0]);
    expect(cone.get_start()).toEqual([0, -3, 0]);
    expect(cone.get_end()).toEqual([0, 0, 0]);
    expect(cone.vertices).toHaveLength(28);
    expect(cone.indices).toHaveLength(120);
    expect(cone.add_base().vertices).toHaveLength(28);

    expect(truncated.resolution).toEqual([8, 8]);
    expect(truncated.get_vertices().some((vertex) => Math.hypot(vertex[0], vertex[1]) > 0 && vertex[2] > -1)).toBe(true);
    truncated.shift([1, 2, 3]).set_direction([1, 0, 0]);
    expect(truncated.get_start()).toEqual([-2, 2, 3]);
    expect(truncated.get_end()).toEqual([1, 2, 3]);
  });

  it("supports Manim-style sphere, dot, cube, prism, and torus options", () => {
    const sphere = new Sphere([3, -2, 1], 2, {
      resolution: 8,
      u_range: [0, Math.PI],
      v_range: [0, Math.PI],
      fill_color: "#123456"
    });
    const configuredSphere = new Sphere({ center: [-1, 2, 3], radius: 0.5, resolution: [6, 4] });
    const dot = new Dot3D([1, 2, 3], 0.2, "#abcdef", { resolution: [4, 6] });
    const cube = new Cube({ side_length: 3, fill_opacity: 0.6, fill_color: "#112233" });
    const prism = new Prism();
    const torus = new Torus({ major_radius: 4, minor_radius: 0.75, resolution: 6, u_range: [0, Math.PI], v_range: [0, Math.PI] });

    expect(sphere.radius).toBe(2);
    expect(sphere.resolution).toEqual([8, 8]);
    expect(sphere.position).toEqual([3, -2, 1]);
    expect(sphere.get_fill()).toBe("#123456");
    expect(configuredSphere.getCenter()).toEqual([-1, 2, 3]);
    expect(configuredSphere.radius).toBe(0.5);
    expect(dot.getCenter()).toEqual([1, 2, 3]);
    expect(dot.resolution).toEqual([4, 6]);
    expect(cube.sideLength).toBe(3);
    expect(cube.opacity).toBe(0.6);
    expect(cube.get_fill()).toBe("#112233");
    expect(prism.dimensions).toEqual([3, 2, 1]);
    expect(torus.R).toBe(4);
    expect(torus.r).toBe(0.75);
    expect(torus.resolution).toEqual([6, 6]);
  });

  it("creates queryable 3D lines and arrows as triangle meshes", () => {
    const line = new Line3D([1, 2, 3], [4, 6, 3], { thickness: 0.1, resolution: 8 });
    const arrow = new Arrow3D([0, 0, 0], [0, 0, 3], { thickness: 0.05, height: 0.5, base_radius: 0.15, resolution: 8 });

    expect(line.get_start()).toEqual([1, 2, 3]);
    expect(line.get_end()).toEqual([4, 6, 3]);
    expect(line.get_vector()).toEqual([3, 4, 0]);
    expect(line.get_length()).toBeCloseTo(5);
    expect(line.vertices).toHaveLength(18);
    expect(line.indices).toHaveLength(96);

    expect(arrow.get_start()).toEqual([0, 0, 0]);
    expect(arrow.get_end()).toEqual([0, 0, 3]);
    expect(arrow.get_vector()).toEqual([0, 0, 3]);
    expect(arrow.line.get_end()).toEqual([0, 0, 2.5]);
    expect(arrow.cone.get_faces()).toHaveLength(9);
    expect(arrow.toRenderCommands().filter((command) => command.type === "surface")).toHaveLength(2);
  });

  it("applies pointwise, matrix, and axis rotations to surface geometry", () => {
    const surface = new Surface((u, v) => [u, v, 1], [0, 1], [0, 1], { resolution: [1, 1] });
    const line = new Line3D([0, 0, 0], [1, 0, 0], { resolution: 6 });

    surface.apply_matrix([
      [2, 0, 0],
      [0, 3, 0],
      [0, 0, 4]
    ]);
    expect(surface.get_vertices()).toContainEqual([2, 3, 4]);
    expect(surface.getBoundingBox()).toMatchObject({ width: 2, height: 3, depth: 0 });

    line.rotate_about_axis(Math.PI / 2, [0, 1, 0], [0, 0, 0]);
    expect(line.get_start()).toEqual([0, 0, 0]);
    expect(line.get_end()[0]).toBeCloseTo(0);
    expect(line.get_end()[2]).toBeCloseTo(-1);
    expect(line.get_length()).toBeCloseTo(1);
  });

  it("creates Platonic solids with stable face and edge topology", () => {
    const tetrahedron = new Tetrahedron(2);
    const octahedron = new Octahedron(2);
    const icosahedron = new Icosahedron(2);
    const dodecahedron = new Dodecahedron(2);

    expect(tetrahedron.vertices).toHaveLength(4);
    expect(tetrahedron.get_faces()).toHaveLength(4);
    expect(tetrahedron.get_edges()).toHaveLength(6);
    expect(octahedron.vertices).toHaveLength(6);
    expect(octahedron.get_faces()).toHaveLength(8);
    expect(octahedron.get_edges()).toHaveLength(12);
    expect(icosahedron.vertices).toHaveLength(12);
    expect(icosahedron.get_faces()).toHaveLength(20);
    expect(icosahedron.get_edges()).toHaveLength(30);
    expect(dodecahedron.vertices).toHaveLength(20);
    expect(dodecahedron.get_faces()).toHaveLength(12);
    expect(dodecahedron.get_faces().every((face) => face.length === 5)).toBe(true);
    expect(dodecahedron.get_edges()).toHaveLength(30);
  });

  it("constructs convex hull polyhedra from arbitrary point clouds", () => {
    const cubePoints = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
      [0, 0, 0], [1 + 1e-7, 1, 1]
    ] as const;
    const hull = new ConvexHull3D(...cubePoints, { tolerance: 1e-5, fill: "#123456" });

    expect(hull.tolerance).toBe(1e-5);
    expect(hull.vertices).toHaveLength(9);
    expect(hull.get_faces()).toHaveLength(6);
    expect(hull.get_faces().every((face) => face.length === 4)).toBe(true);
    expect(hull.get_edges()).toHaveLength(12);
    expect(hull.indices).toHaveLength(36);
    expect(hull.get_fill()).toBe("#123456");

    const tetrahedron = new ConvexHull3D([1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]);
    expect(tetrahedron.get_faces()).toHaveLength(4);
    expect(tetrahedron.get_edges()).toHaveLength(6);
  });

  it("exposes synchronized polyhedron graph, vertex, edge, and face objects", () => {
    const tetrahedron = new Polyhedron(
      [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]],
      [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]],
      {
        fill: "#123456",
        graph_config: { vertex_radius: 0.12, edge_config: { stroke: "#abcdef", stroke_width: 3 } },
        face_config: { fill: "#fedcba", fill_opacity: 0.4 }
      }
    );

    expect(tetrahedron.vertex_coords).toEqual([[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]);
    expect(tetrahedron.faces_list).toEqual(tetrahedron.get_faces());
    expect(tetrahedron.get_graph().vertices).toEqual([0, 1, 2, 3]);
    expect(tetrahedron.get_graph().edges).toHaveLength(6);
    expect(tetrahedron.get_graph().degree(0)).toBe(3);
    expect(tetrahedron.get_vertex_mobjects().submobjects).toHaveLength(4);
    expect(tetrahedron.get_edge_mobjects().submobjects).toHaveLength(6);
    expect(tetrahedron.get_face_mobjects()).toHaveLength(4);
    expect(tetrahedron.get_face_mobjects()[0]?.fill).toBe("#fedcba");
    expect(tetrahedron.get_face_mobjects()[0]?.fillOpacity).toBe(0.4);
    expect(tetrahedron.get_graph().get_edge(0, 1)?.toRenderCommands()[0]).toMatchObject({ stroke: "#abcdef", strokeWidth: 3 });

    tetrahedron.shift([2, 0, 0]).scale(0.5, [0, 0, 0]).rotate_about_axis(Math.PI / 2, [0, 1, 0], [0, 0, 0]);
    const worldVertices = tetrahedron.get_vertices();
    expect(tetrahedron.graph.get_vertex_position(0)).toEqual(worldVertices[0]);
    expect(tetrahedron.faceMobjects[0]?.get_vertices()).toEqual(tetrahedron.faces[0]?.map((index) => worldVertices[index]));
    expect(tetrahedron.vertex_coords).toEqual(tetrahedron.vertices);
  });

  it("supports 3D scene camera state and axes", () => {
    const axes = new ThreeDAxes();
    const scene = new ThreeDScene().setCameraOrientation({ phi: 1, theta: 2 }).set_camera_orientation({ focal_distance: 12 }).add(axes, new Dot3D([1, 2, 3]));
    const frame = scene.currentFrame();

    expect(scene.camera).toMatchObject({ phi: 1, theta: 2, focalDistance: 12 });
    expect(scene.getCameraOrientation()).toMatchObject({ phi: 1, theta: 2, focalDistance: 12 });
    expect(scene.get_camera_orientation()).toMatchObject({ focalDistance: 12 });
    expect(axes.get_x_axis()).toBe(axes.xAxis);
    expect(axes.get_y_axis()).toBe(axes.yAxis);
    expect(axes.get_z_axis()).toBe(axes.zAxis);
    expect(axes.get_axes()).toEqual([axes.xAxis, axes.yAxis, axes.zAxis]);
    expect(frame.commands.some((command) => command.type === "surface")).toBe(true);
    expect(frame.commands.some((command) => command.type === "path")).toBe(true);
  });

  it("provides a standalone ThreeDCamera with Manim-style projection and accessors", () => {
    const camera = new ThreeDCamera({ phi: 0, theta: -Math.PI / 2, focal_distance: 10 });

    expect(camera.get_rotation_matrix()).toEqual([[1, 0, 0], [0, 1, 0], [0, 0, 1]]);
    expect(camera.project_point([2, 0, 5])).toEqual([4, 0, 5]);
    expect(camera.set_zoom(0.5).project_points([[2, 0, 5], [0, 2, 5]])).toEqual([[2, 0, 5], [0, 2, 5]]);
    expect(camera.set_phi(1).set_theta(2).set_gamma(3).set_focal_distance(12).get_state()).toMatchObject({
      phi: 1,
      theta: 2,
      gamma: 3,
      zoom: 0.5,
      focalDistance: 12
    });
    expect(camera.get_value_trackers().map((tracker) => tracker.get_value())).toEqual([1, 2, 12, 3, 0.5]);
    camera.thetaTracker.set_value(4);
    expect(camera.get_theta()).toBe(4);
    expect(camera.get_rotation_matrix()).not.toEqual([[1, 0, 0], [0, 1, 0], [0, 0, 1]]);

    const copy = camera.copy();
    expect(copy).toBeInstanceOf(ThreeDCamera);
    expect(copy.get_state()).toEqual(camera.get_state());
    expect(copy.get_rotation_matrix()).toEqual(camera.get_rotation_matrix());
  });

  it("uses ThreeDCamera for 3D scenes and tracks fixed camera-facing mobjects", () => {
    const cube = new Cube(1).shift([1, 0, 0]);
    const scene = new ThreeDScene().set_camera_orientation({ phi: 0, theta: -Math.PI / 2, focal_distance: 10 });

    expect(scene.camera).toBeInstanceOf(ThreeDCamera);
    expect(scene.camera.get_state()).toEqual(scene.get_camera_orientation());

    scene.camera.add_fixed_orientation_mobjects(cube);
    expect(scene.camera.fixedOrientationMobjects.has(cube.id)).toBe(true);
    expect(scene.camera.transform_points_pre_display(cube, [[1, 0, 0]])).toHaveLength(1);
    scene.camera.remove_fixed_orientation_mobjects(cube);
    expect(scene.camera.fixedOrientationMobjects.has(cube.id)).toBe(false);
  });

  it("maps scaled 3D axis coordinates in both directions", () => {
    const axes = new ThreeDAxes({
      x_range: [-2, 2, 1],
      y_range: [-1, 3, 1],
      z_range: [0, 4, 1],
      x_length: 8,
      y_length: 4,
      z_length: 2,
      x_axis_config: { stroke: "#ff0000" },
      z_axis_config: { stroke: "#00ff00" }
    });

    expect(axes.c2p(2, 3, 4)).toEqual([4, 2, 1]);
    expect(axes.p2c([4, 2, 1])).toEqual([2, 3, 4]);
    expect(axes.get_origin()).toEqual([0, -1, -1]);
    expect(axes.xAxis.stroke).toBe("#ff0000");
    expect(axes.zAxis.stroke).toBe("#00ff00");

    axes.shift([2, -1, 3]).scale([-2, 0.5, -1]);
    const transformed = axes.coords_to_point([1, 2, 3]);
    expect(axes.point_to_coords(transformed)).toEqual([1, 2, 3]);
  });

  it("plots 3D parametric curves and creates axis labels", () => {
    const axes = new ThreeDAxes({ x_range: [-1, 1, 1], y_range: [-1, 1, 1], z_range: [0, 2, 1] });
    const helix = axes.plot_parametric_curve((t) => [Math.cos(t), Math.sin(t), t / Math.PI], [0, Math.PI * 2], {
      samples: 8,
      stroke: "#abcdef"
    });
    const points = helix.getPoints();
    const labels = axes.get_axis_labels("u", "v", "w");

    expect(points).toHaveLength(9);
    expect(points[0]).toEqual(axes.c2p(1, 0, 0));
    expect(points.at(-1)?.[2]).toBeCloseTo(axes.c2p(0, 0, 2)[2]);
    expect(helix.stroke).toBe("#abcdef");
    expect(labels.submobjects).toHaveLength(3);
  });

  it("creates configurable surface mesh coordinate lines", () => {
    const surface = new Surface((u, v) => [u, v, u * v], [0, 1], [0, 1], { resolution: [4, 5] });
    const mesh = new SurfaceMesh(surface, { resolution: [3, 4], stroke: "#abcdef", stroke_width: 2 });

    expect(mesh.get_u_lines()).toHaveLength(3);
    expect(mesh.get_v_lines()).toHaveLength(4);
    expect(mesh.submobjects).toHaveLength(7);
    expect(mesh.toRenderCommands().filter((command) => command.type === "path")).toHaveLength(7);
    expect(mesh.uLines[0]?.stroke).toBe("#abcdef");
    expect(mesh.vLines[0]?.strokeWidth).toBe(2);
  });

  it("colors surfaces continuously from coordinate values", () => {
    const axes = new ThreeDAxes({ x_range: [0, 1, 1], y_range: [0, 1, 1], z_range: [0, 2, 1] });
    const surface = new Surface((u, v) => axes.c2p(u, v, u + v), [0, 1], [0, 1], { resolution: [1, 1] })
      .set_fill_by_value(axes, [["#0000ff", 0], ["#ff0000", 2]], 2);
    const command = surface.toRenderCommands()[0];

    expect(surface.get_vertex_colors()).toEqual(["#0000ff", "#800080", "#800080", "#ff0000"]);
    expect(command?.type === "surface" ? command.vertexColors : undefined).toEqual(surface.getVertexColors());
    expect(command?.type === "surface" ? command.faceColors : undefined).toBeUndefined();

    surface.set_fill("#123456");
    expect(surface.getVertexColors()).toEqual([]);
    expect(surface.toRenderCommands()[0]).not.toHaveProperty("vertexColors");

    const ranged = new Surface((u) => axes.c2p(0, 0, u * 2), [0, 1], [0, 0], { resolution: [2, 1] })
      .setFillByValue(axes, ["#0000ff", "#ff0000"]);
    expect(ranged.getVertexColors()[0]).toBe("#0000ff");
    expect(ranged.getVertexColors().at(-1)).toBe("#ff0000");
  });

  it("colors surface cells with discrete checkerboards", () => {
    const surface = new Surface((u, v) => [u, v, 0], [0, 1], [0, 1], { resolution: [2, 2] })
      .setFillByCheckerboard("#ff0000", "#0000ff", 0.6);
    const command = surface.toRenderCommands()[0];

    expect(surface.get_face_colors()).toEqual([
      "#ff0000", "#ff0000", "#0000ff", "#0000ff",
      "#0000ff", "#0000ff", "#ff0000", "#ff0000"
    ]);
    expect(command?.type === "surface" ? command.faceColors : undefined).toEqual(surface.getFaceColors());
    expect(command?.type === "surface" ? command.opacity : undefined).toBe(0.6);
    expect(command?.type === "surface" ? command.vertexColors : undefined).toBeUndefined();

    const configured = new Surface((u, v) => [u, v, 0], [0, 1], [0, 1], {
      resolution: [1, 1],
      fill_color: "#123456",
      fill_opacity: 0.4,
      checkerboard_colors: ["#111111", "#eeeeee"]
    });
    expect(configured.get_fill()).toBe("#123456");
    expect(configured.opacity).toBe(0.4);
    expect(configured.get_face_colors()).toEqual(["#111111", "#111111"]);
  });

  it("starts, stops, and resets ambient camera motion", () => {
    const scene = new ThreeDScene().begin_ambient_camera_rotation(1);
    const before = scene.threeDCamera.theta;

    scene.foregroundMobjects[0]?.update(0.5);
    expect(scene.threeDCamera.theta).toBeCloseTo(before + 0.5);

    scene.stop_ambient_camera_rotation().move_camera({ theta: 3, run_time: 0.25 }).set_to_default_camera_orientation();

    expect(scene.foregroundMobjects).toHaveLength(0);
    expect(scene.duration).toBeCloseTo(0.25);
    expect(scene.threeDCamera.theta).toBeCloseTo(-45 * (Math.PI / 180));
  });

  it("rotates the camera ambiently around selectable axes", () => {
    const scene = new ThreeDScene()
      .begin_ambient_camera_rotation(2, "phi")
      .beginAmbientCameraRotation(3, "gamma");
    const before = scene.getCameraOrientation();

    scene.foregroundMobjects.forEach((mobject) => mobject.update(0.5));

    expect(scene.threeDCamera.theta).toBeCloseTo(before.theta);
    expect(scene.threeDCamera.phi).toBeCloseTo(before.phi + 1);
    expect(scene.threeDCamera.gamma).toBeCloseTo(before.gamma + 1.5);
    scene.stop_ambient_camera_rotation("phi");
    expect(scene.foregroundMobjects).toHaveLength(1);
    scene.stopAmbientCameraRotation("gamma");
    expect(scene.foregroundMobjects).toHaveLength(0);
    expect(() => scene.beginAmbientCameraRotation(1, "x" as "theta")).toThrow(/theta.*phi.*gamma/);
  });

  it("records ambient camera rotation in deterministic rendered frames", () => {
    const scene = new ThreeDScene()
      .set_camera_orientation({ theta: 0 })
      .begin_ambient_camera_rotation(1, "theta")
      .wait(2)
      .stop_ambient_camera_rotation("theta")
      .wait(1);

    expect(scene.frameAt(1).threeDCamera?.theta).toBeCloseTo(1);
    expect(scene.frameAt(2).threeDCamera?.theta).toBeCloseTo(2);
    expect(scene.frameAt(3).threeDCamera?.theta).toBeCloseTo(2);
    expect(scene.frameAt(1).threeDCamera?.theta).toBeCloseTo(1);
  });

  it("runs and stops 3D illusion camera rotation", () => {
    const scene = new ThreeDScene().set_camera_orientation({ phi: 1, theta: 2 })
      .begin_3dillusion_camera_rotation(Math.PI / 2);

    scene.foregroundMobjects[0]?.update(1);

    expect(scene.threeDCamera.theta).toBeCloseTo(2.2);
    expect(scene.threeDCamera.phi).toBeCloseTo(0.9);
    scene.stop_3dillusion_camera_rotation();
    expect(scene.foregroundMobjects).toHaveLength(0);
  });

  it("records illusion camera rotation in deterministic rendered frames", () => {
    const scene = new ThreeDScene().set_camera_orientation({ phi: 1, theta: 2 })
      .begin_3dillusion_camera_rotation(Math.PI / 2)
      .wait(1)
      .stop_3dillusion_camera_rotation()
      .wait(1);

    expect(scene.frame_at(1).threeDCamera?.theta).toBeCloseTo(2.2);
    expect(scene.frameAt(1).threeDCamera?.phi).toBeCloseTo(0.9);
    expect(scene.frameAt(2).threeDCamera?.theta).toBeCloseTo(2.2);
    expect(scene.frameAt(2).threeDCamera?.phi).toBeCloseTo(0.9);
  });

  it("configures and restores the default angled camera orientation", () => {
    const scene = new ThreeDScene()
      .set_to_default_angled_camera_orientation({ phi: 1, theta: 2, focal_distance: 14 })
      .set_camera_orientation({ phi: 3, theta: 4 })
      .setToDefaultAngledCameraOrientation();

    expect(scene.get_camera_orientation()).toMatchObject({ phi: 1, theta: 2, focalDistance: 14 });
  });

  it("sets and animates the 3D camera frame center", () => {
    const scene = new ThreeDScene()
      .set_camera_orientation({ frame_center: [1, 2, 3] })
      .move_camera({ frameCenter: [5, 6, 7], run_time: 2, rate_func: linear });

    expect(scene.camera_state_at(0).frameCenter).toEqual([1, 2, 3]);
    expect(scene.frameAt(1).threeDCamera?.frameCenter).toEqual([3, 4, 5]);
    expect(scene.frameAt(2).threeDCamera?.frameCenter).toEqual([5, 6, 7]);

    const orientation = scene.get_camera_orientation();
    orientation.frameCenter[0] = 99;
    expect(scene.threeDCamera.frameCenter).toEqual([5, 6, 7]);
  });

  it("marks fixed-orientation and fixed-in-frame 3D commands", () => {
    const fixedOrientation = new Cube(1);
    const fixedFrame = new Cube(1).shift([2, 0, 0]);
    const replacement = new Cube(1).shift([-2, 0, 0]);
    const scene = new ThreeDScene()
      .add_fixed_orientation_mobjects(fixedOrientation)
      .add_fixed_in_frame_mobjects(fixedFrame);

    let frame = scene.currentFrame();
    expect(frame.commands.find((command) => command.id === fixedOrientation.id)?.fixedOrientation).toBe(true);
    expect(frame.commands.find((command) => command.id === fixedFrame.id)?.fixedInFrame).toBe(true);

    scene.replace(fixedOrientation, replacement);
    frame = scene.currentFrame();
    expect(frame.commands.find((command) => command.id === replacement.id)?.fixedOrientation).toBe(true);

    scene.remove_fixed_orientation_mobjects(replacement);
    expect(scene.currentFrame().commands.find((command) => command.id === replacement.id)?.fixedOrientation).toBeUndefined();
  });

  it("records interpolated 3D camera state on rendered frames", () => {
    const scene = new ThreeDScene().setCameraOrientation({ theta: 0, phi: 1, zoom: 1 }).moveCamera({ theta: 2, zoom: 3, run_time: 2, rate_func: linear });

    expect(scene.duration).toBeCloseTo(2);
    expect(scene.camera_state_at(0).theta).toBeCloseTo(0);
    expect(scene.cameraStateAt(1).theta).toBeCloseTo(1);
    expect(scene.cameraStateAt(1).zoom).toBeCloseTo(2);
    expect(scene.frameAt(1).threeDCamera).toMatchObject({ theta: 1, zoom: 2 });
    expect(scene.frameAt(3).threeDCamera).toMatchObject({ theta: 2, zoom: 3 });
  });

  it("records configurable 3D lights on rendered frames", () => {
    const scene = new ThreeDScene()
      .set_ambient_light("#222222", 0.25)
      .clear_directional_lights()
      .add_directional_light([1, 2, 3], "#ff0000", 0.75)
      .add_point_light([4, 5, 6], "#00ff00", 1.5, 12, 1.25)
      .add(new Cube(1));
    const lights = scene.get_three_d_lights();
    const frame = scene.currentFrame();

    expect(lights).toEqual([
      { type: "ambient", color: "#222222", intensity: 0.25 },
      { type: "directional", color: "#ff0000", intensity: 0.75, position: [1, 2, 3] },
      { type: "point", color: "#00ff00", intensity: 1.5, position: [4, 5, 6], distance: 12, decay: 1.25 }
    ]);
    expect(frame.threeDLights).toEqual(lights);

    const copied = scene.getThreeDLights();
    copied[2]!.position![0] = 999;
    expect(scene.get_three_d_lights()[2]!.position).toEqual([4, 5, 6]);

    expect(scene.clear_point_lights().get_three_d_lights()).toEqual([
      { type: "ambient", color: "#222222", intensity: 0.25 },
      { type: "directional", color: "#ff0000", intensity: 0.75, position: [1, 2, 3] }
    ]);
  });

  it("provides SpecialThreeDScene camera, axes, and sphere factories", () => {
    const scene = new SpecialThreeDScene({
      cut_axes_at_radius: false,
      three_d_axes_config: { x_length: 8, z_range: [-2, 2, 1] },
      sphere_config: { radius: 3, resolution: [6, 8], fill_color: "#123456" },
      default_angled_camera_position: { phi: 1, theta: 2, frame_center: [3, 4, 5] }
    });
    const axes = scene.get_axes({ y_length: 4 });
    const sphere = scene.get_sphere({ radius: 1 });

    expect(scene.cutAxesAtRadius).toBe(false);
    expect(axes.xLength).toBe(8);
    expect(axes.yLength).toBe(4);
    expect(axes.zRange).toEqual([-2, 2, 1]);
    expect(sphere.get_fill()).toBe("#123456");
    expect(sphere.resolution).toEqual([6, 8]);
    expect(sphere.getBoundingBox().width).toBeCloseTo(2);
    expect(scene.get_default_camera_position()).toMatchObject({ phi: 1, theta: 2, frameCenter: [3, 4, 5] });
    scene.set_camera_to_default_position();
    expect(scene.get_camera_orientation()).toMatchObject({ phi: 1, theta: 2, frameCenter: [3, 4, 5] });

    const defaultScene = new SpecialThreeDScene();
    const splitAxes = defaultScene.get_axes();
    const defaultSphere = defaultScene.get_sphere();
    expect(splitAxes.get_axes().every((axis) => axis.submobjects.length === 3)).toBe(true);
    expect(splitAxes.toRenderCommands().filter((command) => command.type === "path")).toHaveLength(12);
    expect(defaultSphere.get_face_colors().length).toBe(defaultSphere.indices.length / 3);
  });

  it("provides a shade-configurable ThreeDVMobject compatibility class", () => {
    const path = new ThreeDVMobject({ shade_in_3d: false, stroke: "#abcdef" }).setPoints([
      [0, 0, 0],
      [1, 1, 1]
    ]);

    expect(path.get_shade_in_3d()).toBe(false);
    expect(path.set_shade_in_3d().getShadeIn3D()).toBe(true);
    expect(path.toRenderCommands()[0]).toMatchObject({ type: "path", stroke: "#abcdef" });
  });

  it("provides Manim-compatible 3D VMobject corner and normal utilities", () => {
    const path = new ThreeDVMobject().setPoints([
      [0, 0, 0],
      [1, 0, 0],
      [1, 1, 0],
      [0, 1, 0],
      [-1, 1, 0],
      [-1, 0, 0],
      [0, 0, 0]
    ]);
    const empty = new ThreeDVMobject();

    expect(get_3d_vmob_start_corner_index(path)).toBe(0);
    expect(get_3d_vmob_end_corner_index(path)).toBe(3);
    expect(get_3d_vmob_start_corner(path)).toEqual([0, 0, 0]);
    expect(get_3d_vmob_end_corner(path)).toEqual([0, 1, 0]);
    expect(get_3d_vmob_gradient_start_and_end_points(path)).toEqual([[0, 0, 0], [0, 1, 0]]);
    expect(get_3d_vmob_unit_normal(path, 0)).toEqual([0, 1, 0]);
    expect(get_3d_vmob_start_corner_unit_normal(path)).toEqual([0, 1, 0]);
    expect(get_3d_vmob_end_corner_unit_normal(path)).toEqual([0, 1, 0]);
    expect(get_3d_vmob_start_corner(empty)).toEqual([0, 0, 0]);
    expect(get_3d_vmob_end_corner(empty)).toEqual([0, 0, 0]);
    expect(get_3d_vmob_unit_normal(empty, 0)).toEqual([0, 1, 0]);
  });
});
