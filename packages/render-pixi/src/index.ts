import { averageColor, type RenderCommand, type RenderFrame } from "@manim-web/core";
import { Application, ColorMatrixFilter, Container, Graphics, Sprite, Text as PixiText, TextStyle, Texture } from "pixi.js";

export interface PixiSceneRendererOptions {
  width?: number;
  height?: number;
  background?: string;
  scale?: number;
  pixelsPerUnit?: number;
}

export interface PixiProjection {
  scale: number;
  pixelsPerUnit: number;
  offsetX: number;
  offsetY: number;
}

export class PixiSceneRenderer {
  readonly app: Application;
  private readonly root = new Container();
  private initialized = false;

  constructor(readonly options: PixiSceneRendererOptions = {}) {
    this.app = new Application();
  }

  async mount(target: HTMLElement): Promise<void> {
    if (!this.initialized) {
      await this.app.init({
        width: this.options.width ?? 960,
        height: this.options.height ?? 540,
        background: this.options.background ?? "#000000",
        antialias: true,
        preference: "webgl"
      });
      this.app.stage.addChild(this.root);
      this.initialized = true;
    }
    target.replaceChildren(this.app.canvas);
  }

  render(frame: RenderFrame): void {
    if (!this.initialized) return;
    this.root.removeChildren();
    this.app.renderer.background.color = frame.background;
    const projection = createPixiProjection(frame, this.app.canvas.width, this.app.canvas.height, this.options);
    for (const command of frame.commands) {
      const object = this.commandToDisplayObject(command, projection);
      if (!command.clipRect) {
        this.root.addChild(object);
        continue;
      }
      const topLeft = manimPointToPixi([command.clipRect.x, command.clipRect.y + command.clipRect.height, 0], projection);
      const mask = new Graphics()
        .rect(
          topLeft.x,
          topLeft.y,
          command.clipRect.width * projection.scale * projection.pixelsPerUnit,
          command.clipRect.height * projection.scale * projection.pixelsPerUnit
        )
        .fill("#ffffff");
      const clipped = new Container();
      clipped.zIndex = command.zIndex;
      clipped.addChild(object, mask);
      object.mask = mask;
      this.root.addChild(clipped);
    }
    this.root.sortChildren();
  }

  destroy(): void {
    this.app.destroy(true);
  }

  private commandToDisplayObject(command: RenderCommand, projection: PixiProjection): Graphics | PixiText | Sprite {
    if (command.type === "text") {
      const styleOptions: ConstructorParameters<typeof TextStyle>[0] = {
        fill: command.color,
        fontSize: command.fontSize * projection.scale,
        fontFamily: command.fontFamily ?? "Inter, Arial, sans-serif"
      };
      if (command.fontStyle !== undefined) styleOptions.fontStyle = command.fontStyle as NonNullable<typeof styleOptions.fontStyle>;
      if (command.fontWeight !== undefined) styleOptions.fontWeight = command.fontWeight as NonNullable<typeof styleOptions.fontWeight>;
      if (command.lineHeight !== undefined) styleOptions.lineHeight = command.lineHeight * projection.scale * projection.pixelsPerUnit;
      if (command.align !== undefined) styleOptions.align = command.align as NonNullable<typeof styleOptions.align>;
      if (command.wordWrap !== undefined) styleOptions.wordWrap = command.wordWrap;
      if (command.wordWrapWidth !== undefined) styleOptions.wordWrapWidth = command.wordWrapWidth * projection.scale * projection.pixelsPerUnit;
      if (command.breakWords !== undefined) styleOptions.breakWords = command.breakWords;
      const text = new PixiText({
        text: command.text,
        style: new TextStyle(styleOptions)
      });
      text.anchor.set(command.anchor?.[0] ?? 0.5, command.anchor?.[1] ?? 0.5);
      text.alpha = command.opacity;
      const position = manimPointToPixi(command.position, projection);
      text.x = position.x;
      text.y = position.y;
      text.rotation = -(command.rotation ?? 0);
      text.zIndex = command.zIndex;
      return text;
    }

    if (command.type === "image") {
      const sprite = new Sprite(imageCommandTexture(command));
      sprite.anchor.set(0.5);
      const position = manimPointToPixi(command.position, projection);
      sprite.x = position.x;
      sprite.y = position.y;
      sprite.width = command.width * projection.scale * projection.pixelsPerUnit;
      sprite.height = command.height * projection.scale * projection.pixelsPerUnit;
      sprite.rotation = -command.rotation;
      sprite.texture.source.scaleMode = command.smoothing ? "linear" : "nearest";
      if (command.invert) {
        const filter = new ColorMatrixFilter();
        filter.negative(false);
        sprite.filters = [filter];
      }
      sprite.alpha = command.opacity;
      sprite.zIndex = command.zIndex;
      return sprite;
    }

    const graphics = new Graphics();
    if (command.type === "points") {
      command.points.forEach((point, index) => {
        const position = manimPointToPixi(point, projection);
        graphics.circle(position.x, position.y, Math.max(0.5, command.pointSize * projection.scale / 2));
        graphics.fill({ color: command.colors[index] ?? "#ffffff", alpha: command.opacity * (command.alphas[index] ?? 1) });
      });
      graphics.zIndex = command.zIndex;
      return graphics;
    }
    if (command.type === "surface") {
      for (let index = 0; index < command.indices.length; index += 3) {
        const aIndex = command.indices[index]!;
        const bIndex = command.indices[index + 1]!;
        const cIndex = command.indices[index + 2]!;
        const a = command.vertices[aIndex]!;
        const b = command.vertices[bIndex]!;
        const c = command.vertices[cIndex]!;
        const pa = manimPointToPixi(a, projection);
        const pb = manimPointToPixi(b, projection);
        const pc = manimPointToPixi(c, projection);
        graphics.moveTo(pa.x, pa.y).lineTo(pb.x, pb.y).lineTo(pc.x, pc.y).closePath();
        const triangleIndex = index / 3;
        const color = command.faceColors?.[triangleIndex]
          ?? (command.vertexColors ? averageColor(command.vertexColors[aIndex]!, command.vertexColors[bIndex]!, command.vertexColors[cIndex]!) : command.fill);
        graphics.fill({ color, alpha: command.opacity });
        if (command.wireframe) graphics.stroke({ color: "#ffffff", width: projection.scale, alpha: command.opacity });
      }
      graphics.zIndex = command.zIndex;
      return graphics;
    }
    const [first, ...rest] = command.points;
    if (first) {
      drawProjectedPath(graphics, [first, ...rest], command.closed, projection);
      if (command.fill) graphics.fill({ color: command.fill, alpha: command.opacity });
      for (const hole of command.holes ?? []) {
        drawProjectedPath(graphics, hole, true, projection);
        graphics.cut();
      }
      if (command.stroke && command.strokeWidth > 0) {
        const strokeStyle: {
          color: string;
          width: number;
          alpha: number;
          cap?: "butt" | "round" | "square";
          join?: "miter" | "round" | "bevel";
        } = {
          color: command.stroke,
          width: command.strokeWidth * projection.scale,
          alpha: command.opacity
        };
        if (command.strokeLineCap) strokeStyle.cap = command.strokeLineCap;
        if (command.strokeLineJoin) strokeStyle.join = command.strokeLineJoin;
        if (command.strokeDashArray && command.strokeDashArray.length > 0) {
          drawDashedPath(graphics, command.points.map((point) => manimPointToPixi(point, projection)), command.closed, command.strokeDashArray.map((value) => value * projection.scale * projection.pixelsPerUnit));
        } else {
          drawProjectedPath(graphics, command.points, command.closed, projection);
        }
        graphics.stroke(strokeStyle);
      }
    }
    graphics.zIndex = command.zIndex;
    return graphics;
  }
}

function imageCommandTexture(command: Extract<RenderCommand, { type: "image" }>): Texture {
  if (!command.pixelData || !command.pixelWidth || !command.pixelHeight || typeof document === "undefined") return Texture.from(command.src);
  const canvas = document.createElement("canvas");
  canvas.width = command.pixelWidth;
  canvas.height = command.pixelHeight;
  const context = canvas.getContext("2d");
  if (!context) return Texture.from(command.src);
  context.putImageData(new ImageData(new Uint8ClampedArray(command.pixelData), command.pixelWidth, command.pixelHeight), 0, 0);
  return Texture.from(canvas);
}

function drawProjectedPath(graphics: Graphics, points: readonly (readonly [number, number, number])[], closed: boolean, projection: PixiProjection): void {
  const [first, ...rest] = points;
  if (!first) return;
  const start = manimPointToPixi(first, projection);
  graphics.moveTo(start.x, start.y);
  for (const point of rest) {
    const next = manimPointToPixi(point, projection);
    graphics.lineTo(next.x, next.y);
  }
  if (closed) graphics.closePath();
}

function drawDashedPath(graphics: Graphics, points: Array<{ x: number; y: number }>, closed: boolean, dashArray: number[]): void {
  const pattern = dashArray.filter((value) => Number.isFinite(value) && value > 0);
  if (points.length < 2 || pattern.length === 0) return;
  if (pattern.length % 2 === 1) pattern.push(...pattern);
  let patternIndex = 0;
  let remaining = pattern[0]!;
  let drawing = true;
  const segments = closed ? [...points, points[0]!] : points;
  for (let index = 1; index < segments.length; index += 1) {
    let cursor = segments[index - 1]!;
    const end = segments[index]!;
    let segmentLength = Math.hypot(end.x - cursor.x, end.y - cursor.y);
    if (segmentLength <= 1e-9) continue;
    const unit = { x: (end.x - cursor.x) / segmentLength, y: (end.y - cursor.y) / segmentLength };
    while (segmentLength > 1e-9) {
      const step = Math.min(remaining, segmentLength);
      const next = { x: cursor.x + unit.x * step, y: cursor.y + unit.y * step };
      if (drawing) graphics.moveTo(cursor.x, cursor.y).lineTo(next.x, next.y);
      cursor = next;
      segmentLength -= step;
      remaining -= step;
      if (remaining <= 1e-9) {
        patternIndex = (patternIndex + 1) % pattern.length;
        remaining = pattern[patternIndex]!;
        drawing = !drawing;
      }
    }
  }
}

export function createPixiProjection(frame: Pick<RenderFrame, "width" | "height">, canvasWidth: number, canvasHeight: number, options: Pick<PixiSceneRendererOptions, "scale" | "pixelsPerUnit"> = {}): PixiProjection {
  const scale = options.scale ?? Math.min(canvasWidth / frame.width, canvasHeight / frame.height);
  return {
    scale,
    pixelsPerUnit: options.pixelsPerUnit ?? 90,
    offsetX: (frame.width / 2) * scale,
    offsetY: (frame.height / 2) * scale
  };
}

export function manimPointToPixi(point: readonly [number, number, number] | readonly [number, number], projection: PixiProjection): { x: number; y: number } {
  return {
    x: projection.offsetX + point[0] * projection.scale * projection.pixelsPerUnit,
    y: projection.offsetY - point[1] * projection.scale * projection.pixelsPerUnit
  };
}
