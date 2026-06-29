import { colorToRgb, type RenderCommand, type RenderFrame } from "@manim-web/core";
import {
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  LinearFilter,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NearestFilter,
  Path,
  PerspectiveCamera,
  PointLight,
  Points,
  PointsMaterial,
  Shape,
  ShapeGeometry,
  Scene as ThreeScene,
  Sprite,
  SpriteMaterial,
  Texture,
  TextureLoader,
  Vector3,
  WebGLRenderer
} from "three";

export interface ThreeSceneRendererOptions {
  width?: number;
  height?: number;
  background?: string;
}

export class ThreeSceneRenderer {
  readonly scene = new ThreeScene();
  readonly camera: PerspectiveCamera;
  readonly renderer: WebGLRenderer;
  private mounted = false;
  private fixedPlaneDistance = 10;
  private readonly defaultLights: NonNullable<RenderFrame["threeDLights"]> = [
    { type: "ambient", color: "#ffffff", intensity: 0.6 },
    { type: "directional", color: "#ffffff", intensity: 0.8, position: [3, -4, 6] }
  ];

  constructor(readonly options: ThreeSceneRendererOptions = {}) {
    this.camera = new PerspectiveCamera(45, (options.width ?? 960) / (options.height ?? 540), 0.1, 1000);
    this.camera.position.set(5, -7, 5);
    this.camera.lookAt(0, 0, 0);
    this.scene.add(this.camera);
    this.renderer = new WebGLRenderer({ antialias: true });
    this.renderer.setSize(options.width ?? 960, options.height ?? 540);
    this.applyThreeDLights(this.defaultLights);
  }

  mount(_target: HTMLElement): void {
    _target.replaceChildren(this.renderer.domElement);
    this.mounted = true;
  }

  render(frame: RenderFrame): void {
    this.clearDynamicObjects();
    this.renderer.setClearColor(new Color(frame.background));
    if (frame.threeDCamera) this.applyThreeDCamera(frame.threeDCamera);
    this.applyThreeDLights(frame.threeDLights ?? this.defaultLights);
    for (const command of frame.commands) this.addCommand(command);
    this.renderer.render(this.scene, this.camera);
  }

  destroy(): void {
    this.renderer.dispose();
  }

  private clearDynamicObjects(): void {
    for (const parent of [this.scene, this.camera]) {
      const removable = parent.children.filter((child: { userData: Record<string, unknown> }) => child.userData["manimWebDynamic"]);
      for (const child of removable) {
        parent.remove(child);
        const maybeGeometry = child as unknown as { geometry?: { dispose(): void }; material?: { dispose(): void }; userData: { manimWebTexture?: { dispose(): void } } };
        maybeGeometry.geometry?.dispose();
        maybeGeometry.material?.dispose();
        maybeGeometry.userData.manimWebTexture?.dispose();
      }
    }
  }

  private addCommand(command: RenderCommand): void {
    if (command.type === "text") {
      const texture = textTexture(command);
      if (!texture) return;
      const sprite = new Sprite(new SpriteMaterial({
        map: texture,
        transparent: true,
        opacity: command.opacity,
        depthTest: !command.fixedInFrame
      }));
      const height = command.fontSize / 90;
      const image = texture.image as { width: number; height: number };
      const aspect = image.width / Math.max(image.height, 1);
      sprite.scale.set(height * aspect, height, 1);
      placeFlatObject(sprite, command.position, command, this.camera, this.fixedPlaneDistance);
      sprite.renderOrder = command.zIndex;
      sprite.userData["manimWebDynamic"] = true;
      sprite.userData["manimWebTexture"] = texture;
      (command.fixedInFrame ? this.camera : this.scene).add(sprite);
      return;
    }

    if (command.type === "image") {
      const texture = imageTexture(command);
      if (!texture) return;
      texture.minFilter = command.smoothing ? LinearFilter : NearestFilter;
      texture.magFilter = command.smoothing ? LinearFilter : NearestFilter;
      texture.needsUpdate = true;
      const sprite = new Sprite(new SpriteMaterial({
        map: texture,
        transparent: command.opacity < 1,
        opacity: command.opacity,
        depthTest: !command.fixedInFrame,
        color: "#ffffff"
      }));
      sprite.scale.set(command.width, command.height, 1);
      sprite.material.rotation = command.rotation;
      placeFlatObject(sprite, command.position, command, this.camera, this.fixedPlaneDistance);
      sprite.renderOrder = command.zIndex;
      sprite.userData["manimWebDynamic"] = true;
      sprite.userData["manimWebTexture"] = texture;
      (command.fixedInFrame ? this.camera : this.scene).add(sprite);
      return;
    }

    if (command.type === "points") {
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new BufferAttribute(new Float32Array(command.points.flat()), 3));
      geometry.setAttribute("color", new BufferAttribute(new Float32Array(command.colors.flatMap(normalizedRgb)), 3));
      const material = new PointsMaterial({
        color: "#ffffff",
        vertexColors: true,
        size: command.pointSize / 40,
        opacity: command.opacity,
        transparent: command.opacity < 1,
        depthTest: !command.fixedInFrame
      });
      const points = new Points(geometry, material);
      points.userData["manimWebDynamic"] = true;
      (command.fixedInFrame ? this.camera : this.scene).add(points);
      return;
    }
    if (command.type === "surface") {
      const geometry = new BufferGeometry();
      const expanded = expandSurfaceGeometry(command);
      geometry.setAttribute("position", new BufferAttribute(new Float32Array(expanded.vertices.flat()), 3));
      if (expanded.indices) geometry.setIndex(expanded.indices);
      if (expanded.colors) geometry.setAttribute("color", new BufferAttribute(new Float32Array(expanded.colors.flatMap(normalizedRgb)), 3));
      geometry.computeVertexNormals();
      const materialOptions = {
        color: expanded.colors ? "#ffffff" : command.fill,
        vertexColors: Boolean(expanded.colors),
        opacity: command.opacity,
        transparent: command.opacity < 1 || Boolean(command.material?.transmission && command.material.transmission > 0),
        wireframe: command.wireframe,
        roughness: command.material?.roughness ?? 0.55,
        metalness: command.material?.metalness ?? 0,
        emissive: command.material?.emissive ?? "#000000",
        emissiveIntensity: command.material?.emissiveIntensity ?? 0,
        ...(command.material?.specular ? { specularColor: command.material.specular } : {}),
        ...(command.material?.specularIntensity !== undefined ? { specularIntensity: command.material.specularIntensity } : {}),
        ...(command.material?.clearcoat !== undefined ? { clearcoat: command.material.clearcoat } : {}),
        ...(command.material?.clearcoatRoughness !== undefined ? { clearcoatRoughness: command.material.clearcoatRoughness } : {}),
        ...(command.material?.reflectivity !== undefined ? { reflectivity: command.material.reflectivity } : {}),
        ...(command.material?.ior !== undefined ? { ior: command.material.ior } : {}),
        ...(command.material?.transmission !== undefined ? { transmission: command.material.transmission } : {}),
        flatShading: command.material?.shade === false,
        depthTest: !command.fixedInFrame,
        side: DoubleSide
      };
      const material = hasPhysicalMaterialOptions(command.material) ? new MeshPhysicalMaterial(materialOptions) : new MeshStandardMaterial(materialOptions);
      const mesh = new Mesh(geometry, material);
      mesh.castShadow = command.castShadow ?? false;
      mesh.receiveShadow = command.receiveShadow ?? false;
      applyCameraRelativeTransform(mesh, command, expanded.vertices, this.camera, this.fixedPlaneDistance);
      mesh.userData["manimWebDynamic"] = true;
      (command.fixedInFrame ? this.camera : this.scene).add(mesh);
      return;
    }

    if (command.type === "path") {
      const center = averagePoint(command.points);
      if (command.closed && command.fill && command.points.length >= 3) {
        const shape = pathShape(command.points, command.holes ?? [], center);
        const mesh = new Mesh(
          new ShapeGeometry(shape),
          new MeshBasicMaterial({
            color: command.fill,
            transparent: command.opacity < 1,
            opacity: command.opacity,
            depthTest: !command.fixedInFrame,
            side: DoubleSide
          })
        );
        placeFlatObject(mesh, center, command, this.camera, this.fixedPlaneDistance);
        mesh.renderOrder = command.zIndex;
        mesh.userData["manimWebDynamic"] = true;
        (command.fixedInFrame ? this.camera : this.scene).add(mesh);
      }
      if (command.stroke && command.strokeWidth > 0 && command.points.length >= 2) {
        const points = command.closed ? [...command.points, command.points[0]!] : command.points;
        const geometry = new BufferGeometry().setFromPoints(points.map((value) => new Vector3(value[0] - center[0], value[1] - center[1], value[2] - center[2])));
        const material = new LineBasicMaterial({ color: command.stroke, transparent: command.opacity < 1, opacity: command.opacity, depthTest: !command.fixedInFrame, linewidth: command.strokeWidth });
        const line = new Line(geometry, material);
        placeFlatObject(line, center, command, this.camera, this.fixedPlaneDistance);
        line.renderOrder = command.zIndex + 1e-6;
        line.userData["manimWebDynamic"] = true;
        (command.fixedInFrame ? this.camera : this.scene).add(line);
      }
    }
  }

  private applyThreeDCamera(camera: NonNullable<RenderFrame["threeDCamera"]>): void {
    const radius = camera.focalDistance / Math.max(1e-9, camera.zoom);
    const center = camera.frameCenter ?? [0, 0, 0];
    this.camera.position.set(
      center[0] + radius * Math.sin(camera.phi) * Math.cos(camera.theta),
      center[1] + radius * Math.sin(camera.phi) * Math.sin(camera.theta),
      center[2] + radius * Math.cos(camera.phi)
    );
    this.camera.zoom = camera.zoom;
    this.fixedPlaneDistance = (4 * camera.zoom) / Math.tan((this.camera.fov * Math.PI) / 360);
    this.camera.lookAt(center[0], center[1], center[2]);
    this.camera.rotation.z = camera.gamma;
    this.camera.updateProjectionMatrix();
  }

  private applyThreeDLights(lights: NonNullable<RenderFrame["threeDLights"]>): void {
    for (const child of this.scene.children.filter((item: { userData: Record<string, unknown> }) => item.userData["manimWebLight"])) {
      this.scene.remove(child);
    }
    for (const light of lights) {
      const instance =
        light.type === "ambient"
          ? new AmbientLight(new Color(light.color), light.intensity)
          : light.type === "point"
            ? new PointLight(new Color(light.color), light.intensity, light.distance ?? 0, light.decay ?? 2)
            : new DirectionalLight(new Color(light.color), light.intensity);
      instance.userData["manimWebLight"] = true;
      if ((light.type === "directional" || light.type === "point") && light.position) instance.position.set(light.position[0], light.position[1], light.position[2]);
      this.scene.add(instance);
    }
  }
}

function hasPhysicalMaterialOptions(material: Extract<RenderCommand, { type: "surface" }>["material"]): boolean {
  return Boolean(
    material &&
    (material.specular ||
      material.specularIntensity !== undefined ||
      material.clearcoat !== undefined ||
      material.clearcoatRoughness !== undefined ||
      material.reflectivity !== undefined ||
      material.ior !== undefined ||
      material.transmission !== undefined)
  );
}

function expandSurfaceGeometry(command: Extract<RenderCommand, { type: "surface" }>): {
  vertices: typeof command.vertices;
  indices?: number[];
  colors?: string[];
} {
  if (command.faceColors?.length) {
    const vertices = command.indices.map((index) => command.vertices[index]!);
    const colors = command.indices.map((_index, expandedIndex) => command.faceColors![Math.floor(expandedIndex / 3)] ?? command.fill);
    return { vertices, colors };
  }
  return {
    vertices: command.vertices,
    indices: command.indices,
    ...(command.vertexColors?.length === command.vertices.length ? { colors: command.vertexColors } : {})
  };
}

function normalizedRgb(color: string): number[] {
  return colorToRgb(color).map((channel) => channel / 255);
}

function applyCameraRelativeTransform(
  object: Mesh,
  command: Extract<RenderCommand, { type: "surface" }>,
  vertices: Extract<RenderCommand, { type: "surface" }>["vertices"],
  camera: PerspectiveCamera,
  fixedPlaneDistance: number
): void {
  if (!command.fixedOrientation && !command.fixedInFrame) return;
  const center = averagePoint(vertices);
  const position = object.geometry.getAttribute("position") as BufferAttribute;
  for (let index = 0; index < position.count; index += 1) {
    position.setXYZ(index, position.getX(index) - center[0], position.getY(index) - center[1], position.getZ(index) - center[2]);
  }
  position.needsUpdate = true;
  if (command.fixedInFrame) object.position.set(center[0], center[1], -fixedPlaneDistance);
  else {
    object.position.set(center[0], center[1], center[2]);
    object.quaternion.copy(camera.quaternion);
  }
}

function placeFlatObject(
  object: Mesh | Line | Sprite,
  position: readonly [number, number, number],
  command: Pick<RenderCommand, "fixedOrientation" | "fixedInFrame">,
  camera: PerspectiveCamera,
  fixedPlaneDistance: number
): void {
  if (command.fixedInFrame) {
    object.position.set(position[0], position[1], -fixedPlaneDistance);
    return;
  }
  object.position.set(position[0], position[1], position[2]);
  if (command.fixedOrientation) object.quaternion.copy(camera.quaternion);
}

function pathShape(
  points: readonly (readonly [number, number, number])[],
  holes: readonly (readonly (readonly [number, number, number])[])[],
  center: readonly [number, number, number]
): Shape {
  const shape = new Shape();
  writePath(shape, points, center);
  for (const holePoints of holes) {
    const hole = new Path();
    writePath(hole, holePoints, center);
    shape.holes.push(hole);
  }
  return shape;
}

function writePath(
  path: Pick<Path, "moveTo" | "lineTo" | "closePath">,
  points: readonly (readonly [number, number, number])[],
  center: readonly [number, number, number]
): void {
  const first = points[0];
  if (!first) return;
  path.moveTo(first[0] - center[0], first[1] - center[1]);
  for (const value of points.slice(1)) path.lineTo(value[0] - center[0], value[1] - center[1]);
  path.closePath();
}

function textTexture(command: Extract<RenderCommand, { type: "text" }>): Texture | null {
  const canvas = createCanvas();
  if (!canvas) return null;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const font = `${command.fontStyle ?? "normal"} ${command.fontWeight ?? "normal"} ${command.fontSize}px ${command.fontFamily ?? "Arial, sans-serif"}`;
  context.font = font;
  const lines = wrapCanvasText(context, command.text, command.wordWrap ? command.wordWrapWidth : undefined, command.breakWords ?? false);
  const lineHeight = command.lineHeight ?? command.fontSize * 1.3;
  const width = Math.max(1, Math.ceil(command.width ?? Math.max(...lines.map((line) => context.measureText(line).width), 1) + command.fontSize * 0.4));
  const height = Math.max(1, Math.ceil(command.height ?? lines.length * lineHeight));
  canvas.width = width;
  canvas.height = height;
  context.font = font;
  context.textAlign = command.align === "left" ? "left" : command.align === "right" ? "right" : "center";
  context.textBaseline = "middle";
  context.fillStyle = command.color;
  lines.forEach((line, index) => {
    const x = context.textAlign === "left" ? 0 : context.textAlign === "right" ? width : width / 2;
    context.fillText(line, x, lineHeight / 2 + index * lineHeight);
  });
  return new CanvasTexture(canvas);
}

function wrapCanvasText(context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, text: string, maxWidth: number | undefined, breakWords: boolean): string[] {
  const sourceLines = text.split("\n");
  if (!maxWidth || maxWidth <= 0) return sourceLines;
  const lines: string[] = [];
  for (const source of sourceLines) {
    let current = "";
    for (const word of source.match(/\S+\s*|\s+/g) ?? [source]) {
      const candidate = `${current}${word}`;
      if (current && context.measureText(candidate).width > maxWidth) {
        lines.push(current.trimEnd());
        current = "";
      }
      if (breakWords && context.measureText(word).width > maxWidth) {
        for (const character of word) {
          const next = `${current}${character}`;
          if (current && context.measureText(next).width > maxWidth) {
            lines.push(current);
            current = character;
          } else {
            current = next;
          }
        }
      } else {
        current += word;
      }
    }
    lines.push(current.trimEnd());
  }
  return lines.length > 0 ? lines : [""];
}

function imageTexture(command: Extract<RenderCommand, { type: "image" }>): Texture | null {
  if (command.pixelData && command.pixelWidth && command.pixelHeight) {
    const canvas = createCanvas();
    if (!canvas) return null;
    canvas.width = command.pixelWidth;
    canvas.height = command.pixelHeight;
    const context = canvas.getContext("2d");
    if (!context || typeof ImageData === "undefined") return null;
    context.putImageData(new ImageData(new Uint8ClampedArray(command.pixelData), command.pixelWidth, command.pixelHeight), 0, 0);
    return new CanvasTexture(canvas);
  }
  if (!command.src) return null;
  return new TextureLoader().load(command.src);
}

function createCanvas(): HTMLCanvasElement | OffscreenCanvas | null {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(1, 1);
  if (typeof document !== "undefined") return document.createElement("canvas");
  return null;
}

function averagePoint(points: readonly (readonly [number, number, number])[]): [number, number, number] {
  if (points.length === 0) return [0, 0, 0];
  const sum = points.reduce<[number, number, number]>((total, value) => [total[0] + value[0], total[1] + value[1], total[2] + value[2]], [0, 0, 0]);
  return [sum[0] / points.length, sum[1] / points.length, sum[2] / points.length];
}
