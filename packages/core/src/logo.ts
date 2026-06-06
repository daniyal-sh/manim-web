import { AnimationGroup, FadeIn, SpiralIn, Succession, Transform } from "./animation.js";
import { BLACK, BLUE_C, GREEN_C, RED_C, WHITE, type Color } from "./color.js";
import { Circle, Square, Triangle } from "./shapes.js";
import { Text } from "./text.js";
import { LEFT, RIGHT } from "./vector.js";
import { VGroup } from "./vmobject.js";

export interface ManimBannerOptions {
  darkTheme?: boolean;
  dark_theme?: boolean;
  textColor?: Color;
  text_color?: Color;
}

export class ManimBanner extends VGroup {
  readonly darkTheme: boolean;
  readonly M: Text;
  readonly anim: Text;
  readonly shapes: VGroup;
  readonly circle: Circle;
  readonly square: Square;
  readonly triangle: Triangle;
  scaleFactor = 1;

  constructor(options: ManimBannerOptions = {}) {
    super();
    this.darkTheme = options.darkTheme ?? options.dark_theme ?? true;
    const textColor = options.textColor ?? options.text_color ?? (this.darkTheme ? WHITE : BLACK);
    this.circle = new Circle(0.62, { fill: BLUE_C, stroke: BLUE_C }).shift([-0.75, 0.05, 0]);
    this.square = new Square(1.05, { fill: GREEN_C, stroke: GREEN_C }).shift([0.05, -0.2, 0]).rotate(Math.PI / 4);
    this.triangle = new Triangle({ fill: RED_C, stroke: RED_C }).scale(1.22).shift([0.82, 0.02, 0]);
    this.shapes = new VGroup(this.circle, this.square, this.triangle);
    this.M = new Text("M", { fontSize: 88, color: textColor, weight: "700" }).moveTo(this.shapes);
    this.anim = new Text("anim", { fontSize: 76, color: textColor, weight: "700" });
    this.add(this.shapes, this.M);
  }

  override scale(factor: number | readonly [number, number, number], aboutPoint = this.getCenter()): this {
    if (typeof factor === "number") this.scaleFactor *= factor;
    if (!this.submobjects.includes(this.anim)) this.anim.scale(factor, aboutPoint);
    return super.scale(factor, aboutPoint);
  }

  create(runTime = 2): AnimationGroup {
    return new AnimationGroup(
      new SpiralIn(this.shapes, Math.PI * 2, { runTime }),
      new FadeIn(this.M, [0, 0, 0], { runTime: runTime / 2 }),
      { lagRatio: 0.1, runTime }
    );
  }

  expand(runTime = 1.5, direction: "left" | "right" | "center" = "center"): Succession {
    if (!["left", "right", "center"].includes(direction)) throw new Error("direction must be 'left', 'right' or 'center'.");
    const targetM = this.M.copy();
    const targetShapes = this.shapes.copy();
    this.anim.nextTo(targetM, RIGHT, 0.06).alignTo(targetM, [0, -1, 0]);
    const width = this.anim.getWidth() + 0.45 * this.scaleFactor;
    if (direction === "right") targetShapes.shift([width, 0, 0]);
    if (direction === "left") targetM.shift([-width, 0, 0]);
    if (direction === "center") {
      targetShapes.shift([width / 2, 0, 0]);
      targetM.shift([-width / 2, 0, 0]);
      this.anim.shift([-width / 2, 0, 0]);
    }
    if (!this.submobjects.includes(this.anim)) this.add(this.anim);
    return new Succession(
      new AnimationGroup(
        new Transform(this.M, targetM, { runTime: runTime * 0.65 }),
        new Transform(this.shapes, targetShapes, { runTime: runTime * 0.65 }),
        { runTime: runTime * 0.65 }
      ),
      new FadeIn(this.anim, direction === "left" ? LEFT : RIGHT, { runTime: runTime * 0.35 }),
      { runTime }
    );
  }
}
