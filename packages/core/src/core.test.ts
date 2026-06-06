import { describe, expect, it } from "vitest";
import { ChangeDecimalToValue, ChangingDecimal, Circle, ComplexValueTracker, Create, DecimalNumber, FadeOut, linear, Mobject, RIGHT, Scene, Square, Transform, UP, ValueTracker, Variable } from "./index.js";

describe("Scene timeline", () => {
  it("records play and wait segments", () => {
    const scene = new Scene();
    const square = new Square();

    scene.add(square).play(new Create(square)).wait(0.5);

    expect(scene.timeline).toHaveLength(2);
    expect(scene.duration).toBe(1.5);
  });

  it("accepts Manim-like final play timing options", () => {
    const scene = new Scene();
    const square = new Square();

    scene.add(square).play(square.animate.shift(RIGHT), { runTime: 2, rateFunc: linear });

    expect(scene.duration).toBe(2);
    const mid = scene.frameAt(1).commands.find((command) => command.type === "path");
    expect(mid?.type).toBe("path");
    if (mid?.type === "path") {
      const centerX = mid.points.reduce((sum, point) => sum + point[0], 0) / mid.points.length;
      expect(centerX).toBeCloseTo(0.5);
    }
  });

  it("accepts Python-Manim snake_case final play timing options", () => {
    const scene = new Scene();
    const square = new Square();

    scene.add(square).play(square.animate.shift(RIGHT), { run_time: 2, rate_func: linear });

    expect(scene.duration).toBe(2);
    const mid = scene.frameAt(1).commands.find((command) => command.type === "path");
    expect(mid?.type).toBe("path");
    if (mid?.type === "path") {
      const centerX = mid.points.reduce((sum, point) => sum + point[0], 0) / mid.points.length;
      expect(centerX).toBeCloseTo(0.5);
    }
  });

  it("accepts builder-local animate timing configuration", () => {
    const scene = new Scene();
    const square = new Square();

    scene.add(square).play(square.animate.setRunTime(2).setRateFunc(linear).shift(RIGHT));

    expect(scene.duration).toBe(2);
    const mid = scene.frameAt(1).commands.find((command) => command.type === "path");
    expect(mid?.type).toBe("path");
    if (mid?.type === "path") {
      const centerX = mid.points.reduce((sum, point) => sum + point[0], 0) / mid.points.length;
      expect(centerX).toBeCloseTo(0.5);
    }
  });

  it("accepts Python-Manim snake_case animate builder timing configuration", () => {
    const scene = new Scene();
    const square = new Square();

    scene.add(square).play(square.animate.set_run_time(2).set_rate_func(linear).shift(RIGHT));

    expect(scene.duration).toBe(2);
    const mid = scene.frameAt(1).commands.find((command) => command.type === "path");
    expect(mid?.type).toBe("path");
    if (mid?.type === "path") {
      const centerX = mid.points.reduce((sum, point) => sum + point[0], 0) / mid.points.length;
      expect(centerX).toBeCloseTo(0.5);
    }
  });

  it("groups multiple play items when a lag ratio is supplied", () => {
    const scene = new Scene();
    const a = new Square();
    const b = new Square().shift([2, 0, 0]);

    scene.add(a, b).play(a.animate.shift(RIGHT), b.animate.shift(RIGHT), { lagRatio: 0.5, runTime: 2, rateFunc: linear });

    expect(scene.timeline[0]?.animations).toHaveLength(1);
    expect(scene.duration).toBe(2);
    expect(scene.frameAt(1).commands.length).toBeGreaterThan(0);
  });

  it("groups multiple play items when snake_case lag ratio is supplied", () => {
    const scene = new Scene();
    const a = new Square();
    const b = new Square().shift([2, 0, 0]);

    scene.add(a, b).play(a.animate.shift(RIGHT), b.animate.shift(RIGHT), { lag_ratio: 0.5, run_time: 2, rate_func: linear });

    expect(scene.timeline[0]?.animations).toHaveLength(1);
    expect(scene.duration).toBe(2);
    expect(scene.frameAt(1).commands.length).toBeGreaterThan(0);
  });

  it("can request lagged grouping from an animate builder", () => {
    const scene = new Scene();
    const a = new Square();
    const b = new Square().shift([2, 0, 0]);

    scene.add(a, b).play(a.animate.configure({ lagRatio: 0.25, runTime: 2, rateFunc: linear }).shift(RIGHT), b.animate.shift(RIGHT));

    expect(scene.timeline[0]?.animations).toHaveLength(1);
    expect(scene.duration).toBeCloseTo(2);
  });

  it("can request lagged grouping from snake_case animate builder options", () => {
    const scene = new Scene();
    const a = new Square();
    const b = new Square().shift([2, 0, 0]);

    scene.add(a, b).play(a.animate.configure({ lag_ratio: 0.25, run_time: 2, rate_func: linear }).shift(RIGHT), b.animate.shift(RIGHT));

    expect(scene.timeline[0]?.animations).toHaveLength(1);
    expect(scene.duration).toBeCloseTo(2);
  });

  it("samples frames without mutating the base scene", () => {
    const scene = new Scene();
    const square = new Square();

    scene.add(square).play(square.animate.shift(RIGHT).scale(2));

    const before = square.position;
    const first = scene.frameAt(0.5);
    const second = scene.frameAt(0.5);

    expect(square.position).toEqual(before);
    expect(first.commands).toEqual(second.commands);
  });

  it("manages scene ordering, foreground objects, and clearing", () => {
    const scene = new Scene();
    const back = new Square().setName("back");
    const middle = new Circle().setName("middle");
    const front = new Square().setName("front");
    const nested = new Square().add(new Circle().setName("nested-child"));

    scene.add(back, middle, front, nested).bringToBack(front).bringToFront(back);

    expect(scene.getMobjects().map((mobject) => mobject.getName())).toEqual(["front", "middle", undefined, "back"]);
    expect(scene.get_mobjects()).toEqual(scene.getMobjects());
    expect(scene.getMobjectFamilyMembers().some((mobject) => mobject.getName() === "nested-child")).toBe(true);
    expect(scene.get_mobject_family_members()).toEqual(scene.getMobjectFamilyMembers());
    expect(scene.isInScene(nested.submobjects[0]!)).toBe(true);
    expect(scene.is_in_scene(new Square())).toBe(false);
    expect(scene.mapMobjects((mobject) => mobject.getName()).filter(Boolean)).toEqual(["front", "middle", "nested-child", "back"]);
    expect(scene.filter_mobjects((mobject) => mobject instanceof Circle).map((mobject) => mobject.getName())).toEqual(["middle", "nested-child"]);
    expect(scene.filterMobjects((mobject) => mobject instanceof Circle, false).map((mobject) => mobject.getName())).toEqual(["middle"]);
    expect(scene.getMobjectByName("nested-child")).toBe(nested.submobjects[0]);
    expect(scene.get_mobject_by_name("nested-child", false)).toBeUndefined();
    expect(scene.getMobjectsByName("front")).toEqual([front]);
    expect(scene.get_mobjects_by_type(Square, false)).toEqual([front, nested, back]);
    scene.setMobjectColorByName("nested-child", "#ff0000");
    expect(nested.submobjects[0]?.getColor()).toBe("#ff0000");
    scene.set_mobject_opacity_by_name("nested-child", 0.25, false);
    expect(nested.submobjects[0]?.getOpacity()).toBeCloseTo(1);
    scene.set_mobject_opacity_by_name("nested-child", 0.25);
    expect(nested.submobjects[0]?.getOpacity()).toBeCloseTo(0.25);
    scene.setMobjectZIndexByType(Circle, 6);
    expect(middle.getZIndex()).toBe(6);
    expect(nested.submobjects[0]?.getZIndex()).toBe(6);
    scene.set_mobject_style_by_type(Square, { color: "#abcdef", opacity: 0.5, zIndex: 3 }, false);
    expect(front.getStyle()).toMatchObject({ color: "#abcdef", opacity: 0.5, zIndex: 3 });
    expect(back.getStyle()).toMatchObject({ color: "#abcdef", opacity: 0.5, zIndex: 3 });
    expect(nested.submobjects[0]?.getColor()).toBe("#abcdef");
    scene.setMobjectStyleByPredicate((mobject) => mobject.getName() === "middle", { color: "#00ff00", opacity: 0.75, zIndex: 9 });
    expect(middle.getStyle()).toMatchObject({ color: "#00ff00", opacity: 0.75, zIndex: 9 });

    scene.add_foreground_mobjects(middle);
    expect(scene.getMobjects().map((mobject) => mobject.getName())).toEqual(["front", undefined, "back"]);
    expect(scene.getForegroundMobjects()).toEqual([middle]);
    expect(scene.get_foreground_mobjects()).toEqual([middle]);
    expect(scene.getTopLevelMobjects().map((mobject) => mobject.getName())).toEqual(["front", undefined, "back", "middle"]);
    expect(scene.get_top_level_mobjects()).toEqual(scene.getTopLevelMobjects());

    scene.remove_foreground_mobjects(middle).add(middle);
    expect(scene.getForegroundMobjects()).toHaveLength(0);
    expect(scene.getMobjects().at(-1)).toBe(middle);
    scene.add_foreground_mobjects_by_name("middle");
    expect(scene.getForegroundMobjects()).toEqual([middle]);
    expect(scene.isForegroundMobject(middle)).toBe(true);
    expect(scene.getForegroundMobjectByName("middle")).toBe(middle);
    expect(scene.get_foreground_mobjects_by_name("middle")).toEqual([middle]);
    expect(scene.get_foreground_mobjects_by_type(Circle)).toEqual([middle]);
    expect(scene.filter_foreground_mobjects((mobject) => mobject.getName() === "middle")).toEqual([middle]);
    expect(scene.getMobjects()).not.toContain(middle);
    scene.removeForegroundMobjectsByName("middle").add(middle);
    expect(scene.getForegroundMobjects()).toHaveLength(0);
    expect(scene.is_foreground_mobject(middle)).toBe(false);
    scene.addForegroundMobjectsByType(Square);
    expect(scene.getForegroundMobjects()).toEqual([front, nested, back]);
    scene.remove_foreground_mobjects_by_predicate((mobject) => mobject.getName() === "front");
    expect(scene.getForegroundMobjects()).toEqual([nested, back]);
    scene.remove_foreground_mobjects_by_type(Square);
    expect(scene.getForegroundMobjects()).toHaveLength(0);
    scene.add(front, nested, back, middle);

    scene.bring_mobjects_to_back_by_name("middle");
    expect(scene.getMobjects().map((mobject) => mobject.getName())).toEqual(["middle", "front", undefined, "back"]);
    scene.bringMobjectsToFrontByType(Square);
    expect(scene.getMobjects().map((mobject) => mobject.getName())).toEqual(["middle", "front", undefined, "back"]);
    scene.bringMobjectsToFrontByPredicate((mobject) => mobject.getName() === "middle");
    expect(scene.getMobjects().map((mobject) => mobject.getName())).toEqual(["front", undefined, "back", "middle"]);
    scene.bring_mobjects_to_back_by_predicate((mobject) => mobject.getName() === "nested-child", true);
    expect(scene.getMobjects().map((mobject) => mobject.getName())).toEqual(["front", undefined, "back", "middle"]);
    scene.bring_mobjects_to_back_by_type(Square);
    expect(scene.getMobjects().map((mobject) => mobject.getName())).toEqual(["front", undefined, "back", "middle"]);

    scene.clear();
    expect(scene.getTopLevelMobjects()).toHaveLength(0);
  });

  it("replaces and removes fixed-in-frame mobjects consistently", () => {
    const scene = new Scene();
    const original = new Square();
    const replacement = new Circle().shift(RIGHT);

    scene.addFixedInFrameMobjects(original).replace(original, replacement);

    expect(scene.getForegroundMobjects()).toEqual([replacement]);
    expect(scene.camera.fixedInFrameMobjects.has(original.id)).toBe(false);
    expect(scene.camera.fixedInFrameMobjects.has(replacement.id)).toBe(true);

    scene.remove(replacement);
    expect(scene.getForegroundMobjects()).toHaveLength(0);
    expect(scene.camera.fixedInFrameMobjects.has(replacement.id)).toBe(false);
  });

  it("manages fixed-in-frame mobjects by predicate, name, and type", () => {
    const scene = new Scene();
    const title = new Square().setName("title");
    const helper = new Circle().setName("helper");
    const nested = new Square().setName("nested").add(new Circle().setName("nested-child"));

    scene.add(title, helper, nested);
    scene.addFixedInFrameMobjectsByName("title");
    expect(scene.camera.fixedInFrameMobjects.has(title.id)).toBe(true);
    expect(scene.isFixedInFrameMobject(title)).toBe(true);
    expect(scene.getFixedInFrameMobjectByName("title")).toBe(title);
    expect(scene.get_fixed_in_frame_mobjects_by_name("title")).toEqual([title]);
    expect(scene.get_fixed_in_frame_mobjects_by_type(Square)).toEqual([title]);
    expect(scene.filter_fixed_in_frame_mobjects((mobject) => mobject.getName() === "title")).toEqual([title]);
    expect(scene.getForegroundMobjects()).toEqual([title]);
    expect(scene.getMobjects()).not.toContain(title);

    scene.add_fixed_in_frame_mobjects_by_type(Circle);
    expect(scene.camera.fixedInFrameMobjects.has(helper.id)).toBe(true);
    expect(scene.camera.fixedInFrameMobjects.has(nested.submobjects[0]!.id)).toBe(false);
    expect(scene.getForegroundMobjects()).toEqual([title, helper]);

    scene.remove_fixed_in_frame_mobjects_by_name("title");
    expect(scene.camera.fixedInFrameMobjects.has(title.id)).toBe(false);
    expect(scene.is_fixed_in_frame_mobject(title)).toBe(false);
    expect(scene.getFixedInFrameMobjectsByName("title")).toEqual([]);
    expect(scene.getForegroundMobjects()).toContain(title);

    scene.removeForegroundMobjectsByName("title").add(title);
    scene.addFixedInFrameMobjectsByPredicate((mobject) => mobject.getName() === "nested-child", true);
    expect(scene.camera.fixedInFrameMobjects.has(nested.submobjects[0]!.id)).toBe(false);

    scene.remove_fixed_in_frame_mobjects_by_type(Circle);
    expect(scene.camera.fixedInFrameMobjects.has(helper.id)).toBe(false);
  });

  it("manages selected mobject updaters from the scene", () => {
    const scene = new Scene();
    const named = new Square().setName("tracked");
    const circle = new Circle().setName("circle");
    const nestedChild = new Circle().setName("nested-child");
    const nested = new Square().setName("nested").add(nestedChild);
    const shiftRight = (mobject: Mobject, dt: number) => mobject.shift([dt, 0, 0]);
    const shiftUp = (mobject: Mobject) => mobject.shift(UP);

    scene.add(named, circle, nested);
    scene.addUpdaterToMobjectsByName("tracked", shiftRight);
    expect(named.hasUpdaters()).toBe(true);
    named.update(2);
    expect(named.getCenter()[0]).toBeCloseTo(2);

    scene.add_updater_to_mobjects_by_type(Circle, shiftUp, { call_updater: true });
    expect(circle.getCenter()[1]).toBeCloseTo(1);
    expect(nestedChild.getCenter()[1]).toBeCloseTo(1);

    scene.removeUpdaterFromMobjectsByName("tracked", shiftRight);
    expect(named.hasUpdaters()).toBe(false);

    scene.clear_updaters_from_mobjects_by_predicate((mobject) => mobject instanceof Circle, true);
    expect(circle.hasUpdaters()).toBe(false);
    expect(nestedChild.hasUpdaters()).toBe(false);

    scene.add_updater_to_mobjects_by_predicate((mobject) => mobject.getName() === "nested-child", shiftRight, undefined, false, true);
    expect(nestedChild.hasUpdaters()).toBe(true);
    scene.remove_updater_from_mobjects_by_type(Circle, shiftRight);
    expect(nestedChild.hasUpdaters()).toBe(false);
  });

  it("replaces scene mobjects by predicate, name, and type", () => {
    const scene = new Scene();
    const nestedChild = new Circle().setName("nested-child");
    const nested = new Square().setName("nested-parent").add(nestedChild);
    const topSquare = new Square().setName("top-square");
    const fixed = new Square().setName("fixed");

    scene.add(nested, topSquare).addFixedInFrameMobjects(fixed);

    const nestedReplacement = new Square().setName("nested-replacement");
    scene.replaceMobjectByName("nested-child", nestedReplacement);
    expect(scene.getMobjectByName("nested-child")).toBeUndefined();
    expect(nested.submobjects[0]).toBe(nestedReplacement);

    const topReplacement = new Circle().setName("top-replacement");
    scene.replace_mobject_by_type(Square, topReplacement, false);
    expect(scene.getMobjects()).toContain(topReplacement);
    expect(scene.getMobjects()).not.toContain(nested);

    const fixedReplacement = new Circle().setName("fixed-replacement");
    scene.replaceMobjectByPredicate((mobject) => mobject.getName() === "fixed", fixedReplacement);
    expect(scene.getForegroundMobjects()).toContain(fixedReplacement);
    expect(scene.camera.fixedInFrameMobjects.has(fixed.id)).toBe(false);
    expect(scene.camera.fixedInFrameMobjects.has(fixedReplacement.id)).toBe(true);

    const first = new Square().setName("swap");
    const second = new Square().setName("swap");
    scene.add(first, second);
    scene.replace_mobjects_by_name("swap", (_mobject, index) => new Circle().setName(`swap-${index}`));
    expect(scene.getMobjectsByName("swap")).toHaveLength(0);
    expect(scene.getMobjectsByName("swap-0")).toHaveLength(1);
    expect(scene.getMobjectsByName("swap-1")).toHaveLength(1);
  });

  it("removes scene mobjects by predicate, name, and type", () => {
    const scene = new Scene();
    const keep = new Square().setName("keep");
    const nested = new Square().setName("nested-parent").add(new Circle().setName("nested-child"));
    const foreground = new Circle().setName("foreground");
    const fixed = new Square().setName("fixed");

    scene.add(keep, nested).addForegroundMobjects(foreground).addFixedInFrameMobjects(fixed);

    scene.removeMobjectsByName("nested-child");
    expect(scene.isInScene(nested)).toBe(true);
    expect(scene.getMobjectByName("nested-child")).toBeUndefined();

    scene.remove_mobjects_by_type(Circle, false);
    expect(scene.isInScene(foreground)).toBe(false);
    expect(scene.getForegroundMobjects()).toEqual([fixed]);
    expect(scene.isInScene(keep)).toBe(true);

    scene.removeMobjectsByPredicate((mobject) => mobject.getName() === "fixed");
    expect(scene.isInScene(fixed)).toBe(false);
    expect(scene.camera.fixedInFrameMobjects.has(fixed.id)).toBe(false);

    scene.remove_mobjects_by_predicate((mobject) => mobject.getName() === "keep");
    expect(scene.isInScene(keep)).toBe(false);
  });

  it("supports snake_case scene aliases for common Python-Manim APIs", () => {
    const scene = new Scene();
    const back = new Square().setName("back");
    const front = new Square().setName("front");
    const fixed = new Circle().setName("fixed");
    let ready = false;

    scene.add(front).add_to_back(back).bring_to_front(back).bring_to_back(front);
    expect(scene.get_mobjects().map((mobject) => mobject.getName())).toEqual(["front", "back"]);

    scene.add_fixed_in_frame_mobjects(fixed);
    expect(scene.get_foreground_mobjects()).toEqual([fixed]);
    expect(scene.camera.fixedInFrameMobjects.has(fixed.id)).toBe(true);

    scene.remove_fixed_in_frame_mobjects(fixed).remove_foreground_mobjects(fixed);
    expect(scene.get_foreground_mobjects()).toHaveLength(0);
    expect(scene.camera.fixedInFrameMobjects.has(fixed.id)).toBe(false);

    scene.next_section("intro", { skip_animations: true });
    expect(scene.get_current_section()).toMatchObject({ name: "intro", skipAnimations: true });
    scene.wait_until(() => {
      ready = true;
      return ready;
    });
    scene.close_current_section();

    expect(scene.get_sections(true)[0]?.end).toBeDefined();
  });
});

describe("Animations", () => {
  it("transforms one mobject state toward another", () => {
    const scene = new Scene();
    const square = new Square();
    const circle = new Circle().shift(UP);

    scene.add(square).play(new Transform(square, circle));
    const frame = scene.frameAt(1);
    const command = frame.commands.find((item) => item.type === "path");

    expect(command).toBeDefined();
    expect(command?.points.some((point) => point[1] > 0.5)).toBe(true);
  });

  it("removes faded-out mobjects at the end of their segment", () => {
    const scene = new Scene();
    const square = new Square();

    scene.add(square).play(new FadeOut(square));

    expect(scene.frameAt(0.5).commands.length).toBeGreaterThan(0);
    expect(scene.frameAt(1).commands).toHaveLength(0);
  });
});

describe("ValueTracker", () => {
  it("stores numeric values for updater-driven scenes", () => {
    const tracker = new ValueTracker(1).incrementValue(2);
    expect(tracker.getValue()).toBe(3);
  });

  it("supports arithmetic-style helper methods and animation interpolation", () => {
    const tracker = new ValueTracker(2);
    const scene = new Scene().add(tracker).play(tracker.animate.setValue(10));

    expect(tracker.addValue(3).getValue()).toBe(5);
    expect(tracker.multiplyValue(4).getValue()).toBe(8);
    expect(tracker.modulo(5).getValue()).toBe(2);
    expect(tracker.powerValue(3).getValue()).toBe(8);
    expect(tracker.clampValue(0, 1).getValue()).toBe(1);
    scene.frameAt(0.5);
    expect(scene.mobjects[0]).toBeDefined();
  });

  it("tracks complex values for complex-plane driven scenes", () => {
    const tracker = new ComplexValueTracker({ re: 1, im: 2 }).incrementValue([3, -1]);

    expect(tracker.getValue()).toEqual({ re: 4, im: 1 });
    expect(tracker.multiplyValue({ re: 0, im: 1 }).getValue()).toEqual({ re: -1, im: 4 });
    expect(tracker.divideValue(2).getValue()).toEqual({ re: 2, im: 0.5 });
    expect(tracker.conjugateValue().getValue()).toEqual({ re: 4, im: -1 });
    expect(tracker.getMagnitude()).toBeCloseTo(Math.sqrt(17));
    expect(tracker.toArray()).toEqual([4, 1]);
  });
});

describe("number displays", () => {
  it("supports Manim-like decimal formatting mutators", () => {
    const decimal = new DecimalNumber(1.234, { numDecimalPlaces: 2 });

    expect(decimal.getNumDecimalPlaces()).toBe(2);
    expect(decimal.getNumberOptions().numDecimalPlaces).toBe(2);
    expect(decimal.getFormattedNumber(2.5)).toBe("2.50");
    expect(decimal.getText()).toBe("1.23");
    expect(decimal.setNumDecimalPlaces(1).text).toBe("1.2");
    expect(decimal.setIncludeSign(true).text).toBe("+1.2");
    expect(decimal.getIncludeSign()).toBe(true);
    expect(decimal.setUnit("m").text).toBe("+1.2m");
    expect(decimal.getUnit()).toBe("m");
    expect(decimal.setUnit(undefined).text).toBe("+1.2");
    expect(decimal.setGroupWithCommas(true).setValue(1234.5).text).toBe("+1,234.5");
    expect(decimal.getGroupWithCommas()).toBe(true);
    expect(decimal.getDigitGroupingSeparator()).toBe(",");
    expect(decimal.getDecimalSeparator()).toBe(".");
    expect(decimal.setShowEllipsis(true).text).toBe("+1,234.5...");
    expect(decimal.getShowEllipsis()).toBe(true);
  });

  it("updates decimal displays and variables from trackers", () => {
    const tracker = new ValueTracker(1.25);
    const variable = new Variable(tracker, "x", { numDecimalPlaces: 1, unit: "m" });

    tracker.setValue(2);
    variable.update(1 / 60);

    expect(new DecimalNumber(1234.5, { groupWithCommas: true, unit: "kg", showEllipsis: true }).text).toBe("1,234.50...kg");
    expect(variable.valueDisplay.text).toBe("2.0m");
    expect(variable.text).toBe("x=2.0m");
    expect(variable.getTracker()).toBe(tracker);
    expect(variable.getValue()).toBe(2);
    expect(variable.getLabel().text).toBe("x");
    expect(variable.getValueMobject()).toBe(variable.valueDisplay);
    expect(variable.getEqualsMobject()).toBe(variable.equals);
    expect(variable.getLabelText()).toBe("x");
    expect(variable.getValueText()).toBe("2.0m");
    expect(variable.getDisplayText()).toBe("x=2.0m");
  });

  it("animates decimal values through number animations", () => {
    const changing = new DecimalNumber(0);
    const target = new DecimalNumber(2);
    const scene = new Scene().add(changing, target).play(new ChangingDecimal(changing, (alpha) => alpha * 4)).play(new ChangeDecimalToValue(target, 10));

    scene.frameAt(0.5);
    expect(changing.getValue()).toBe(0);
    const mid = scene.frameAt(1.5).commands.filter((command) => command.type === "text");
    expect(mid.some((command) => command.text === "6.00")).toBe(true);
  });
});
