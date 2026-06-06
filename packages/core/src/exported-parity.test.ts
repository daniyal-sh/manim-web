import { describe, expect, it } from "vitest";
import {
  Create,
  FadeIn,
  FadeOut,
  FadeTransform,
  Group,
  MathTex,
  Mobject,
  ShowPartial,
  Square,
  Transform,
  TransformMatchingAbstractBase,
  TransformMatchingShapes,
  TransformMatchingTex,
  Text,
  VMobject,
  linear
} from "./index.js";

class MiddleOut extends ShowPartial<VMobject> {
  protected override getBounds(alpha: number): readonly [number, number] {
    return [0.5 - alpha / 2, 0.5 + alpha / 2];
  }
}

class MatchByColor extends TransformMatchingAbstractBase {
  static override getMobjectKey(mobject: Mobject): string {
    return mobject.color;
  }
}

const context = { add: () => {}, remove: () => {} };

describe("public animation bases", () => {
  it("recursively reveals vector families through ShowPartial and Create", () => {
    const path = () => new VMobject().setPoints([[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0], [4, 0, 0]]);
    const customGroup = new VMobject().add(path(), path().shift([0, 1, 0]));
    const middleOut = new MiddleOut(customGroup, { rateFunc: linear });

    middleOut.begin(context);
    middleOut.update(0.5);

    expect(customGroup.submobjects.every((part) => part.getNumPoints() > 1 && part.getNumPoints() < 5)).toBe(true);

    const createGroup = new VMobject().add(path(), path().shift([0, 1, 0]));
    const create = new Create(createGroup, { rateFunc: linear });
    create.begin(context);
    create.update(0.5);

    expect(createGroup.submobjects.every((part) => part.getNumPoints() > 1 && part.getNumPoints() < 5)).toBe(true);
    create.finish(context);
    expect(createGroup.submobjects.every((part) => part.getNumPoints() === 5)).toBe(true);
  });

  it("exposes matching hooks, duplicate-key shape maps, and subclass-preserving clones", () => {
    const red1 = new Square().setColor("#ff0000");
    const red2 = new Square().setColor("#ff0000");
    const blue = new Square().setColor("#0000ff");
    const source = new Group(red1, red2, blue);
    const target = new Group(new Square().setColor("#ff0000"), new Square().setColor("#0000ff"));
    const animation = new MatchByColor(source, target);
    const shapeMap = animation.get_shape_map(source);

    expect(animation.getSourceMobject()).toBe(source);
    expect(animation.get_source_mobject()).toBe(source);
    expect(animation.getTargetMobject()).toBe(target);
    expect(animation.get_target_mobject()).toBe(target);
    expect(animation.getMatchingOptions()).toEqual({});
    expect(animation.get_key_map()).toEqual({});
    expect(animation.getTransformMismatches()).toBe(false);
    expect(animation.get_fade_transform_mismatches()).toBe(false);
    expect(animation.getSourceShapeMap().get("#ff0000")).toEqual([red1, red2]);
    expect(animation.get_target_shape_map().get("#0000ff")).toHaveLength(1);
    expect(animation.get_mobject_parts(source)).toEqual([red1, red2, blue]);
    expect(animation.get_mobject_key(red1)).toBe("#ff0000");
    expect(shapeMap.get("#ff0000")).toEqual([red1, red2]);
    expect(animation.animations.filter((item) => item instanceof Transform)).toHaveLength(2);
    expect(animation.animations.filter((item) => item instanceof FadeOut)).toHaveLength(1);

    const replacement = source.copy();
    const clone = animation.cloneFor(new Map([[source.id, replacement]]));
    expect(clone).toBeInstanceOf(MatchByColor);
    expect((clone as MatchByColor).sourceMobject).toBe(replacement);
  });
});

describe("matching transforms", () => {
  it("builds matching shape animations from submobject families", () => {
    const source = new Group(new Square(1), new Square(2));
    const target = new Group(new Square(1).shift([1, 0, 0]), new Square(2).shift([2, 0, 0]));
    const animation = new TransformMatchingShapes(source, target);

    expect(animation.animations).toHaveLength(2);
  });

  it("builds matching tex animations from text tokens", () => {
    const source = new Group(new MathTex("x"), new Text("+"), new MathTex("y"));
    const target = new Group(new MathTex("x").shift([1, 0, 0]), new Text("="), new MathTex("z"));
    const animation = new TransformMatchingTex(source, target);

    expect(animation.animations.length).toBeGreaterThanOrEqual(3);
  });

  it("matches repeated tex parts by key queues instead of fixed indexes", () => {
    const source = new MathTex("x+y+x");
    const target = new MathTex("x+x+z");
    const animation = new TransformMatchingTex(source, target);

    expect(animation.animations.filter((item) => item instanceof Transform)).toHaveLength(4);
    expect(animation.animations.filter((item) => item instanceof FadeOut)).toHaveLength(1);
    expect(animation.animations.filter((item) => item instanceof FadeIn)).toHaveLength(1);
  });

  it("supports Manim-style key maps for matching transforms", () => {
    const source = new MathTex("a+b");
    const target = new MathTex("x+b");
    const animation = new TransformMatchingTex(source, target, { key_map: { a: "x" } });

    expect(animation.getKeyMap()).toEqual({ a: "x" });
    expect(animation.get_matching_options().key_map).toEqual({ a: "x" });
    expect(animation.animations.filter((item) => item instanceof Transform)).toHaveLength(3);
    expect(animation.animations.filter((item) => item instanceof FadeOut)).toHaveLength(0);
    expect(animation.animations.filter((item) => item instanceof FadeIn)).toHaveLength(0);
  });

  it("can transform or fade-transform mismatched matching parts", () => {
    const transformed = new TransformMatchingTex(new MathTex("a+b"), new MathTex("x+y"), { transform_mismatches: true });
    const fadeTransformed = new TransformMatchingTex(new MathTex("a+b"), new MathTex("x+y"), { fade_transform_mismatches: true });

    expect(transformed.get_transform_mismatches()).toBe(true);
    expect(transformed.getFadeTransformMismatches()).toBe(false);
    expect(fadeTransformed.getTransformMismatches()).toBe(false);
    expect(fadeTransformed.get_fade_transform_mismatches()).toBe(true);
    expect(transformed.animations.filter((item) => item instanceof Transform)).toHaveLength(3);
    expect(transformed.animations.filter((item) => item instanceof FadeOut)).toHaveLength(0);
    expect(transformed.animations.filter((item) => item instanceof FadeIn)).toHaveLength(0);
    expect(fadeTransformed.animations.filter((item) => item instanceof FadeTransform)).toHaveLength(2);
    expect(fadeTransformed.animations.filter((item) => item instanceof Transform && !(item instanceof FadeTransform))).toHaveLength(1);
  });
});
