import { describe, expect, it } from "vitest";
import { ApplyMethod, linear, MoveToTarget, Restore, Scene, Square, VMobject } from "./index.js";

describe("target and state animations", () => {
  it("generates mutable targets and moves to them", () => {
    const square = new Square();
    const target = square.generateTarget(true).shift([4, 0, 0]).scale(2);
    const animation = new MoveToTarget(square, { rateFunc: linear });

    expect(square.target).toBe(target);
    expect(square.getTarget()).toBe(target);
    expect(animation.getSourceTarget()).toBe(target);
    expect(animation.get_source_target()).toBe(target);
    expect(animation.getTargetMobject().getCenter()[0]).toBeCloseTo(4);

    animation.begin({ add: () => {}, remove: () => {} });
    animation.update(0.5);

    expect(square.getCenter()[0]).toBeCloseTo(2);
    expect(square.getWidth()).toBeCloseTo(3);
  });

  it("restores saved state as an animation", () => {
    const square = new Square(2);
    square.saveState(true).shift([4, 0, 0]).scale(2);
    const animation = new Restore(square, { rateFunc: linear });

    expect(animation.hasSavedState()).toBe(true);
    expect(animation.has_saved_state()).toBe(true);
    expect(animation.getSavedStateMobject()?.getWidth()).toBeCloseTo(2);
    expect(animation.get_saved_state_mobject()?.getCenter()[0]).toBeCloseTo(0);
    animation.begin({ add: () => {}, remove: () => {} });
    animation.update(0.5);

    expect(square.getCenter()[0]).toBeCloseTo(2);
    expect(square.getWidth()).toBeCloseTo(3);

    animation.finish({ add: () => {}, remove: () => {} });
    expect(square.getCenter()[0]).toBeCloseTo(0);
    expect(square.getWidth()).toBeCloseTo(2);
  });

  it("applies methods to copied targets", () => {
    const square = new Square(2);
    const animation = new ApplyMethod(square, square.shift, [[2, 0, 0]], { rateFunc: linear });

    expect(animation.getMethod()).toBe(square.shift);
    expect(animation.get_method()).toBe(square.shift);
    expect(animation.getArgs()).toEqual([[2, 0, 0]]);
    expect(animation.get_args()).toEqual([[2, 0, 0]]);
    expect(animation.getApplyToTarget()).toBe(animation.get_apply_to_target());
    animation.begin({ add: () => {}, remove: () => {} });
    animation.update(0.5);

    expect(square.getCenter()[0]).toBeCloseTo(1);
  });

  it("preserves saved VMobject state through copies", () => {
    const path = new VMobject({ fill: "#000000", stroke: "#ffffff", strokeWidth: 2 }).setPoints([
      [0, 0, 0],
      [1, 0, 0]
    ]);
    path.saveState().setStyle({ fill: "#ffffff", stroke: "#000000", strokeWidth: 8 }).setPoints([
      [0, 0, 0],
      [0, 2, 0]
    ]);

    const copy = path.copy();
    copy.restore();

    expect(copy.points).toEqual([
      [0, 0, 0],
      [1, 0, 0]
    ]);
    expect(copy.fill).toBe("#000000");
    expect(copy.stroke).toBe("#ffffff");
    expect(copy.strokeWidth).toBe(2);
  });

  it("clones target animations through scene frame sampling", () => {
    const square = new Square();
    square.generateTarget().shift([2, 0, 0]);
    const scene = new Scene().add(square).play(new MoveToTarget(square, { rateFunc: linear }));

    expect(scene.frameAt(0.5).commands.length).toBeGreaterThan(0);
    expect(scene.frameAt(0.5)).toEqual(scene.frameAt(0.5));
  });
});
