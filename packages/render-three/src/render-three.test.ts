import { describe, expect, it, vi } from "vitest";
import { Cube, ImageMobject, PMobject, Scene, Square, Surface, Text, ThreeDAxes } from "@manim-web/core";
import { ThreeSceneRenderer } from "./index.js";

vi.mock("three", async () => {
  class Object3D {
    children: any[] = [];
    userData: Record<string, unknown> = {};
    position = { set: vi.fn() };
    scale = { set: vi.fn() };
    quaternion = { copy: vi.fn() };
    renderOrder = 0;
    add(child: any) {
      this.children.push(child);
    }
    remove(child: any) {
      this.children = this.children.filter((item) => item !== child);
    }
    lookAt = vi.fn();
  }
  return {
    AmbientLight: class extends Object3D {},
    BufferAttribute: class {
      needsUpdate = false;
      readonly count: number;
      constructor(readonly array: Float32Array, readonly itemSize: number) {
        this.count = array.length / itemSize;
      }
      getX(index: number) { return this.array[index * this.itemSize]!; }
      getY(index: number) { return this.array[index * this.itemSize + 1]!; }
      getZ(index: number) { return this.array[index * this.itemSize + 2]!; }
      setXYZ(index: number, x: number, y: number, z: number) {
        this.array[index * this.itemSize] = x;
        this.array[index * this.itemSize + 1] = y;
        this.array[index * this.itemSize + 2] = z;
      }
    },
    BufferGeometry: class {
      attributes: Record<string, any> = {};
      setAttribute = vi.fn((name: string, attribute: any) => {
        this.attributes[name] = attribute;
        return this;
      });
      getAttribute = vi.fn((name: string) => this.attributes[name]);
      setIndex = vi.fn();
      computeVertexNormals = vi.fn();
      dispose = vi.fn();
      setFromPoints() {
        return this;
      }
    },
    Color: class {
      constructor(readonly color: string) {}
    },
    CanvasTexture: class {
      image: any;
      needsUpdate = false;
      dispose = vi.fn();
      constructor(image: any) { this.image = image; }
    },
    DirectionalLight: class extends Object3D {
      constructor(readonly color?: any, readonly intensity?: number) {
        super();
      }
    },
    DoubleSide: "DoubleSide",
    LinearFilter: "LinearFilter",
    Line: class extends Object3D {
      constructor(readonly geometry: any, readonly material: any) {
        super();
      }
    },
    LineBasicMaterial: class {
      dispose = vi.fn();
      constructor(readonly options: any) {}
    },
    Mesh: class extends Object3D {
      constructor(readonly geometry: any, readonly material: any) {
        super();
      }
    },
    MeshStandardMaterial: class {
      dispose = vi.fn();
      constructor(readonly options: any) {}
    },
    MeshPhysicalMaterial: class {
      dispose = vi.fn();
      constructor(readonly options: any) {}
    },
    MeshBasicMaterial: class {
      dispose = vi.fn();
      constructor(readonly options: any) {}
    },
    NearestFilter: "NearestFilter",
    Path: class {
      moveTo = vi.fn();
      lineTo = vi.fn();
      closePath = vi.fn();
    },
    Points: class extends Object3D {
      constructor(readonly geometry: any, readonly material: any) {
        super();
      }
    },
    PointsMaterial: class {
      dispose = vi.fn();
      constructor(readonly options: any) {}
    },
    Shape: class {
      holes: any[] = [];
      moveTo = vi.fn();
      lineTo = vi.fn();
      closePath = vi.fn();
    },
    ShapeGeometry: class {
      dispose = vi.fn();
      constructor(readonly shape: any) {}
    },
    PerspectiveCamera: class extends Object3D {
      rotation = { z: 0 };
      zoom = 1;
      updateProjectionMatrix = vi.fn();
      constructor(
        readonly fov: number,
        readonly aspect: number,
        readonly near: number,
        readonly far: number
      ) {
        super();
      }
    },
    PointLight: class extends Object3D {
      constructor(readonly color?: any, readonly intensity?: number, readonly distance?: number, readonly decay?: number) {
        super();
      }
    },
    Scene: class extends Object3D {},
    Sprite: class extends Object3D {
      constructor(readonly material: any) { super(); }
    },
    SpriteMaterial: class {
      rotation = 0;
      dispose = vi.fn();
      constructor(readonly options: any) {}
    },
    Texture: class {
      image = { width: 1, height: 1 };
      needsUpdate = false;
      dispose = vi.fn();
    },
    TextureLoader: class {
      load(src: string) {
        return { src, image: { width: 1, height: 1 }, dispose: vi.fn() };
      }
    },
    Vector3: class {
      constructor(readonly x: number, readonly y: number, readonly z: number) {}
    },
    WebGLRenderer: class {
      domElement = {};
      setSize = vi.fn();
      setClearColor = vi.fn();
      render = vi.fn();
      dispose = vi.fn();
      constructor(readonly options: any) {}
    }
  };
});

describe("ThreeSceneRenderer", () => {
  it("renders surface commands without throwing", () => {
    const renderer = new ThreeSceneRenderer({ width: 320, height: 180 });
    const frame = new Scene().add(new Cube()).currentFrame();

    expect(() => renderer.render(frame)).not.toThrow();
    expect(renderer.scene.children.some((child: { userData: Record<string, unknown> }) => child.userData["manimWebDynamic"])).toBe(true);
  });

  it("renders point-cloud commands with vertex colors", () => {
    const renderer = new ThreeSceneRenderer({ width: 320, height: 180 });
    const cloud = new PMobject({ strokeWidth: 8 }).addPoints([[0, 0, 0], [1, 1, 0]], ["#ff0000", "#0000ff"]);

    renderer.render(new Scene().add(cloud).currentFrame());

    const points = renderer.scene.children.find((child: any) => child.userData["manimWebDynamic"]) as any;
    expect(points.geometry.setAttribute).toHaveBeenCalledWith("position", expect.objectContaining({ itemSize: 3 }));
    expect(points.geometry.setAttribute).toHaveBeenCalledWith("color", expect.objectContaining({ itemSize: 3 }));
    expect(points.material.options).toMatchObject({ vertexColors: true, size: 0.2 });
  });

  it("applies 3D camera metadata from render frames", () => {
    const renderer = new ThreeSceneRenderer({ width: 320, height: 180 });
    const frame = {
      ...new Scene().add(new Cube()).currentFrame(),
      threeDCamera: { phi: Math.PI / 2, theta: 0, gamma: 0.25, zoom: 2, focalDistance: 10 }
    };

    renderer.render(frame);

    expect(renderer.camera.position.set).toHaveBeenCalledWith(5, 0, expect.closeTo(0));
    expect(renderer.camera.zoom).toBe(2);
    expect(renderer.camera.updateProjectionMatrix).toHaveBeenCalled();
  });

  it("targets and orbits around a 3D camera frame center", () => {
    const renderer = new ThreeSceneRenderer({ width: 320, height: 180 });
    const frame = {
      ...new Scene().currentFrame(),
      threeDCamera: { phi: Math.PI / 2, theta: 0, gamma: 0.25, zoom: 2, focalDistance: 10, frameCenter: [1, 2, 3] as const }
    };

    renderer.render(frame);

    expect(renderer.camera.position.set).toHaveBeenCalledWith(6, 2, expect.closeTo(3));
    expect(renderer.camera.lookAt).toHaveBeenCalledWith(1, 2, 3);
    expect(renderer.camera.rotation.z).toBe(0.25);
  });

  it("applies 3D light and surface material metadata", () => {
    const renderer = new ThreeSceneRenderer({ width: 320, height: 180 });
    const cube = new Cube(1, { fill: "#00ff00", roughness: 0.1, metalness: 0.9, emissive: "#111111", emissive_intensity: 0.4, shade: false });
    const frame = {
      ...new Scene().add(cube).currentFrame(),
      threeDLights: [
        { type: "ambient" as const, color: "#222222", intensity: 0.2 },
        { type: "directional" as const, color: "#ffffff", intensity: 1, position: [1, 2, 3] as const },
        { type: "point" as const, color: "#00ff00", intensity: 1.5, position: [4, 5, 6] as const, distance: 12, decay: 1.25 }
      ]
    };

    renderer.render(frame);

    const mesh = renderer.scene.children.find((child: any) => child.userData["manimWebDynamic"]) as any;
    const lights = renderer.scene.children.filter((child: any) => child.userData["manimWebLight"]);
    expect(mesh.material.options).toMatchObject({ roughness: 0.1, metalness: 0.9, emissive: "#111111", emissiveIntensity: 0.4, flatShading: true });
    expect(lights).toHaveLength(3);
    expect(lights[1]?.position.set).toHaveBeenCalledWith(1, 2, 3);
    expect(lights[2]?.position.set).toHaveBeenCalledWith(4, 5, 6);
    expect(lights[2]).toMatchObject({ intensity: 1.5, distance: 12, decay: 1.25 });
  });

  it("uses physical material options and shadow flags for richer surfaces", () => {
    const renderer = new ThreeSceneRenderer({ width: 320, height: 180 });
    const surface = new Surface((u, v) => [u, v, 0], [0, 1], [0, 1], {
      resolution: [1, 1],
      fill: "#224466",
      specular: "#ffffff",
      specular_intensity: 0.7,
      clearcoat: 0.6,
      clearcoat_roughness: 0.2,
      reflectivity: 0.5,
      ior: 1.4,
      transmission: 0.25,
      cast_shadow: true,
      receive_shadow: true
    });

    renderer.render(new Scene().add(surface).currentFrame());

    const mesh = renderer.scene.children.find((child: any) => child.userData["manimWebDynamic"]) as any;
    expect(mesh.material.constructor.name).toBe("MeshPhysicalMaterial");
    expect(mesh.material.options).toMatchObject({
      specularColor: "#ffffff",
      specularIntensity: 0.7,
      clearcoat: 0.6,
      clearcoatRoughness: 0.2,
      reflectivity: 0.5,
      ior: 1.4,
      transmission: 0.25,
      transparent: true
    });
    expect(mesh.castShadow).toBe(true);
    expect(mesh.receiveShadow).toBe(true);
  });

  it("renders continuous surface value colors as vertex colors", () => {
    const renderer = new ThreeSceneRenderer({ width: 320, height: 180 });
    const axes = new ThreeDAxes({ z_range: [0, 2, 1] });
    const surface = new Surface((u, v) => axes.c2p(u, v, u + v), [0, 1], [0, 1], { resolution: [1, 1] })
      .set_fill_by_value(axes, [["#0000ff", 0], ["#ff0000", 2]]);

    renderer.render(new Scene().add(surface).currentFrame());

    const mesh = renderer.scene.children.find((child: any) => child.userData["manimWebDynamic"]) as any;
    expect(mesh.geometry.setAttribute).toHaveBeenCalledWith("color", expect.objectContaining({ itemSize: 3 }));
    expect(mesh.material.options).toMatchObject({ color: "#ffffff", vertexColors: true });
    expect(mesh.geometry.setIndex).toHaveBeenCalled();
  });

  it("expands checkerboard surface faces for discrete Three.js colors", () => {
    const renderer = new ThreeSceneRenderer({ width: 320, height: 180 });
    const surface = new Surface((u, v) => [u, v, 0], [0, 1], [0, 1], { resolution: [1, 1] })
      .set_fill_by_checkerboard("#ff0000", "#0000ff");

    renderer.render(new Scene().add(surface).currentFrame());

    const mesh = renderer.scene.children.find((child: any) => child.userData["manimWebDynamic"]) as any;
    const positionAttribute = mesh.geometry.setAttribute.mock.calls.find((call: any[]) => call[0] === "position")?.[1];
    expect(positionAttribute.array).toHaveLength(18);
    expect(mesh.geometry.setAttribute).toHaveBeenCalledWith("color", expect.objectContaining({ itemSize: 3 }));
    expect(mesh.geometry.setIndex).not.toHaveBeenCalled();
  });

  it("keeps fixed-orientation surfaces camera-facing at their world center", () => {
    const renderer = new ThreeSceneRenderer({ width: 320, height: 180 });
    const frame = new Scene().add(new Cube(2).shift([3, 0, 0])).currentFrame();
    const surface = frame.commands.find((command) => command.type === "surface");
    if (surface?.type === "surface") surface.fixedOrientation = true;

    renderer.render(frame);

    const mesh = renderer.scene.children.find((child: any) => child.userData["manimWebDynamic"]) as any;
    expect(mesh.position.set).toHaveBeenCalledWith(3, 0, 0);
    expect(mesh.quaternion.copy).toHaveBeenCalledWith(renderer.camera.quaternion);
    expect(mesh.geometry.getAttribute("position").needsUpdate).toBe(true);
  });

  it("renders fixed-in-frame surfaces on a camera-attached overlay plane", () => {
    const renderer = new ThreeSceneRenderer({ width: 320, height: 180 });
    const frame = new Scene().add(new Cube(1).shift([2, 1, 0])).currentFrame();
    const surface = frame.commands.find((command) => command.type === "surface");
    if (surface?.type === "surface") surface.fixedInFrame = true;

    renderer.render(frame);
    renderer.render(frame);

    const overlays = renderer.camera.children.filter((child: any) => child.userData["manimWebDynamic"]) as any[];
    expect(overlays).toHaveLength(1);
    expect(overlays[0]?.position.set).toHaveBeenCalledWith(2, 1, expect.any(Number));
    expect(overlays[0]?.position.set.mock.calls[0]?.[2]).toBeLessThan(0);
    expect(overlays[0]?.material.options.depthTest).toBe(false);
    expect(overlays[0]?.quaternion.copy).not.toHaveBeenCalled();
  });

  it("renders filled vector paths and preserves cutout holes", () => {
    const renderer = new ThreeSceneRenderer({ width: 320, height: 180 });
    const frame = new Scene().add(new Square(2, { fill: "#ff0000", stroke: "#ffffff" })).currentFrame();
    const path = frame.commands.find((command) => command.type === "path");
    if (path?.type === "path") path.holes = [[[-0.25, -0.25, 0], [0.25, -0.25, 0], [0.25, 0.25, 0], [-0.25, 0.25, 0]]];

    renderer.render(frame);

    const dynamic = renderer.scene.children.filter((child: any) => child.userData["manimWebDynamic"]) as any[];
    const mesh = dynamic.find((child) => child.material?.options?.color === "#ff0000");
    const line = dynamic.find((child) => child.material?.options?.color === "#ffffff");
    expect(mesh.geometry.shape.holes).toHaveLength(1);
    expect(mesh.material.options).toMatchObject({ color: "#ff0000", side: "DoubleSide" });
    expect(line).toBeDefined();
  });

  it("renders text and URL images as textured sprites", () => {
    vi.stubGlobal("document", { createElement: () => fakeCanvas() });
    const renderer = new ThreeSceneRenderer({ width: 320, height: 180 });
    const frame = new Scene()
      .add(new Text("label", { fontSize: 36, color: "#abcdef" }), new ImageMobject("image.png", 2, 1))
      .currentFrame();

    renderer.render(frame);

    const sprites = renderer.scene.children.filter((child: any) => child.userData["manimWebTexture"]) as any[];
    expect(sprites).toHaveLength(2);
    expect(sprites[0]?.scale.set).toHaveBeenCalled();
    expect(sprites[1]?.material.options.map.src).toBe("image.png");
    vi.unstubAllGlobals();
  });

  it("renders multiline wrapped text into canvas textures", () => {
    const canvas = fakeCanvas();
    vi.stubGlobal("document", { createElement: () => canvas });
    const renderer = new ThreeSceneRenderer({ width: 320, height: 180 });
    const text = new Text("alpha beta gamma", { fontSize: 36, max_width: 1.2, word_wrap: true, text_align: "left" });

    renderer.render(new Scene().add(text).currentFrame());

    const context = canvas.getContext("2d");
    expect(context.fillText).toHaveBeenCalled();
    expect(context.textAlign).toBe("left");
    vi.unstubAllGlobals();
  });

  it("renders pixel-array images through native canvas textures", () => {
    vi.stubGlobal("document", { createElement: () => fakeCanvas() });
    vi.stubGlobal("ImageData", class {
      constructor(readonly data: Uint8ClampedArray, readonly width: number, readonly height: number) {}
    });
    const renderer = new ThreeSceneRenderer({ width: 320, height: 180 });
    const image = new ImageMobject([[[255, 0, 0, 255]]], 1, 1);

    renderer.render(new Scene().add(image).currentFrame());

    const sprite = renderer.scene.children.find((child: any) => child.userData["manimWebTexture"]) as any;
    expect(sprite.material.options.map.image.getContext("2d").putImageData).toBeDefined();
    vi.unstubAllGlobals();
  });
});

function fakeCanvas() {
  const context = {
    font: "",
    textAlign: "",
    textBaseline: "",
    fillStyle: "",
    measureText: vi.fn((text: string) => ({ width: text.length * 10 })),
    fillText: vi.fn(),
    putImageData: vi.fn()
  };
  return { width: 1, height: 1, getContext: vi.fn((_type?: string) => context) };
}
