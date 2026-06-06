import { describe, expect, it } from "vitest";
import {
  Add,
  AnimatedBoundary,
  AddTextLetterByLetter,
  AddTextWordByWord,
  AnimationGroup,
  AnimationOnSurroundingRectangle,
  Arrow,
  ApplyComplexFunction,
  ApplyFunction,
  ApplyFunctionToSubmobject,
  ApplyFunctionToSubmobjects,
  ApplyMatrix,
  ApplyPointwiseFunctionToCenter,
  ApplyWave,
  Blink,
  Broadcast,
  ChangeDecimalToValue,
  ChangeSpeed,
  ChangingDecimal,
  Circle,
  ClockwiseTransform,
  CounterclockwiseTransform,
  Create,
  Circumscribe,
  CyclicReplace,
  DecimalNumber,
  DrawBorderThenFill,
  FadeIn,
  FadeInFrom,
  FadeInFromPoint,
  FadeOut,
  FadeOutAndShift,
  FadeOutToPoint,
  FadeToColor,
  FadeTransform,
  FadeTransformPieces,
  Flash,
  FocusOn,
  GrowFromEdge,
  GrowFromPoint,
  GrowArrow,
  Homotopy,
  Indicate,
  LaggedStart,
  LaggedStartMap,
  linear,
  Mobject,
  MoveAlongPath,
  MaintainPositionRelativeTo,
  PhaseFlow,
  RIGHT,
  RemoveTextLetterByLetter,
  Rotate,
  ScaleInPlace,
  Scene,
  ShowIncreasingSubsets,
  ShowSubmobjectsOneByOne,
  ShowCreationThenDestruction,
  ShowCreationThenFadeOut,
  ShowPassingFlash,
  ShowPassingFlashAround,
  ShowPassingFlashWithThinningStrokeWidth,
  ShowPassingFlashWithThinningStrokeWidthAround,
  ShrinkToCenter,
  SpinInFromNothing,
  SpiralIn,
  Square,
  Swap,
  Text,
  Transform,
  TransformAnimations,
  Uncreate,
  UntypeWithCursor,
  Unwrite,
  UpdateFromAlphaFunc,
  UpdateFromFunc,
  VMobject,
  Wiggle,
  Wait,
  Rotating,
  TypeWithCursor
} from "./index.js";

describe("pointwise and matrix transform animations", () => {
  it("exposes pointwise transform parameters for script compatibility", () => {
    const square = new Square();
    const function_ = ([x, y, z]: readonly [number, number, number]) => [x + 1, y - 1, z] as const;
    const pointwise = new ApplyFunction(square, function_, { rateFunc: linear });
    const center = new ApplyPointwiseFunctionToCenter(square, function_, { rateFunc: linear });

    expect(pointwise.getFunction()).toBe(function_);
    expect(pointwise.get_function()([1, 2, 3])).toEqual([2, 1, 3]);
    expect(center.getFunction()).toBe(function_);
    expect(center.get_function()([1, 2, 3])).toEqual([2, 1, 3]);
  });

  it("applies function, matrix, complex, color, and scale transforms", () => {
    const square = new Square(2);
    const scene = new Scene()
      .add(square)
      .play(new ApplyMatrix(square, [[1, 0.5], [0, 1]]))
      .play(new ApplyComplexFunction(square, ({ re, im }) => ({ re: re + 1, im })))
      .play(new FadeToColor(square, "#ff0000"))
      .play(new ScaleInPlace(square, 0.5))
      .play(new ShrinkToCenter(square));

    expect(scene.duration).toBe(5);
    expect(scene.frameAt(0.5).commands.length).toBeGreaterThan(0);
    expect(scene.frameAt(4.5).commands.length).toBeGreaterThan(0);
  });

  it("moves transforms along configurable curved trajectories", () => {
    const curved = new Square();
    const clockwise = new Square();
    const counterclockwise = new Square();
    const target = new Square().shift([4, 0, 0]);
    const animations = [
      new Transform(curved, target, { path_arc: Math.PI / 2, rateFunc: linear }),
      new ClockwiseTransform(clockwise, target, { rateFunc: linear }),
      new CounterclockwiseTransform(counterclockwise, target, { rateFunc: linear })
    ];

    for (const animation of animations) {
      animation.begin({ add: () => {}, remove: () => {} });
      animation.update(0.5);
    }

    expect(animations[0]?.getTargetMobject()).toBe(target);
    expect(animations[0]?.get_target_mobject()).toBe(target);
    expect(animations[0]?.getPathArc()).toBeCloseTo(Math.PI / 2);
    expect(animations[0]?.get_path_arc()).toBeCloseTo(Math.PI / 2);
    expect(animations[0]?.getPathPoint(0.5)[0]).toBeCloseTo(curved.getCenter()[0]);
    expect(animations[0]?.get_path_point(0.5)[1]).toBeCloseTo(curved.getCenter()[1]);
    expect(curved.getCenter()[0]).toBeCloseTo(2);
    expect(Math.abs(curved.getCenter()[1])).toBeGreaterThan(0.5);
    expect(clockwise.getCenter()[1]).toBeGreaterThan(1);
    expect(counterclockwise.getCenter()[1]).toBeLessThan(-1);
  });

  it("applies functions to individual submobjects and supports rotating aliases", () => {
    const left = new Square().shift([-1, 0, 0]);
    const right = new Square().shift([1, 0, 0]);
    const group = new VMobject().add(left, right);

    const function_ = ([x, y, z]: readonly [number, number, number]) => [x + 2, y, z] as const;
    const submobjectAnimation = new ApplyFunctionToSubmobject(group, 1, function_, { rateFunc: linear });
    submobjectAnimation.begin({ add: () => {}, remove: () => {} });
    submobjectAnimation.update(1);

    const rotating = new Rotating(left, { radians: Math.PI, rateFunc: linear });
    rotating.begin({ add: () => {}, remove: () => {} });
    rotating.update(0.5);

    expect(submobjectAnimation.get_submobject_index()).toBe(1);
    expect(submobjectAnimation.getFunction()).toBe(function_);
    expect(submobjectAnimation.get_function()([1, 2, 3])).toEqual([3, 2, 3]);
    expect(left.getCenter()[0]).toBeCloseTo(-1);
    expect(right.getCenter()[0]).toBeCloseTo(3);
    expect(left.rotation).toBeCloseTo(Math.PI / 2);
  });

  it("accepts Python-Manim snake_case rotation options", () => {
    const square = new Square().shift([2, 0, 0]);
    const rotate = new Rotate(square, { angle: Math.PI, about_point: [1, 0, 0], rate_func: linear, run_time: 2 });

    rotate.begin({ add: () => {}, remove: () => {} });
    rotate.update(0.5);

    expect(rotate.runTime).toBe(2);
    expect(rotate.getAngle()).toBeCloseTo(Math.PI);
    expect(rotate.get_angle()).toBeCloseTo(Math.PI);
    expect(rotate.getAboutPoint()).toEqual([1, 0, 0]);
    expect(rotate.get_about_point()).toEqual([1, 0, 0]);
    expect(rotate.getRotationAtAlpha(0.5)).toBeCloseTo(Math.PI / 2);
    expect(rotate.get_rotation_at_alpha(0.25)).toBeCloseTo(Math.PI / 4);
    expect(square.getCenter()[0]).toBeCloseTo(1);
    expect(square.getCenter()[1]).toBeCloseTo(1);

    const rotatingSquare = new Square().shift([2, 0, 0]);
    const rotating = new Rotating(rotatingSquare, { radians: Math.PI, about_point: [1, 0, 0], rate_func: linear });

    rotating.begin({ add: () => {}, remove: () => {} });
    rotating.update(0.5);

    expect(rotating.getAboutPoint()).toEqual([1, 0, 0]);
    expect(rotating.getAngle()).toBeCloseTo(Math.PI);
    expect(rotatingSquare.getCenter()[0]).toBeCloseTo(1);
    expect(rotatingSquare.getCenter()[1]).toBeCloseTo(1);
  });

  it("exposes animation lifecycle and group timing introspection helpers", () => {
    const left = new Square();
    const right = new Square().shift([2, 0, 0]);
    const transform = new Transform(left, left.copy().shift([1, 0, 0]), { run_time: 2, rate_func: linear });
    const fade = new FadeOut(right, RIGHT, { runTime: 1, rateFunc: linear });
    const group = new AnimationGroup(transform, fade, { lag_ratio: 0.5 });
    const context = { add: () => {}, remove: () => {} };

    expect(transform.has_started()).toBe(false);
    transform.begin(context);
    transform.update(0.25);
    expect(transform.has_started()).toBe(true);
    expect(transform.is_finished()).toBe(false);
    expect(transform.get_last_alpha()).toBe(0.25);
    expect(transform.get_starting_mobject()?.getCenter()).toEqual([0, 0, 0]);
    transform.finish(context);
    expect(transform.is_finished()).toBe(true);
    expect(transform.get_last_alpha()).toBe(1);

    expect(group.get_animation_count()).toBe(2);
    expect(group.get_animation(1)).toBe(transform);
    expect(group.get_animation_at_index(0)).toBe(transform);
    expect(group.getAnimationAtIndex(1)).toBe(fade);
    expect(group.get_animation_timing(1)).toEqual([0, 2]);
    expect(group.get_animation_timing(2)).toEqual([1, 2]);
    expect(group.get_animation_timing_at_index(0)).toEqual([0, 2]);
    expect(group.getAnimationTimingAtIndex(1)).toEqual([1, 2]);
    expect(group.get_animation_start(2)).toBe(1);
    expect(group.get_animation_end(2)).toBe(2);
    expect(group.get_animation_start_at_index(1)).toBe(1);
    expect(group.get_animation_end_at_index(1)).toBe(2);
    expect(group.get_animations_at_time(1)).toEqual([transform, fade]);
    expect(group.get_active_animations(0.5)).toEqual([transform]);
    expect(group.get_animation_at_time(1)).toBe(fade);
    expect(group.get_alpha_for_animation(1, 1)).toBe(0.5);
    expect(group.get_alpha_for_animation(2, 1.5)).toBe(0.5);
    expect(group.get_alpha_for_animation_at_index(0, 1)).toBe(0.5);
    expect(group.getAlphaForAnimationAtIndex(1, 1.5)).toBe(0.5);
    expect(group.get_time_for_animation(2, 0.5)).toBe(1.5);
    expect(group.get_time_for_animation_at_index(1, 0.5)).toBe(1.5);

    group.begin(context);
    group.update(0.25);
    expect(group.has_started()).toBe(true);
    expect(group.get_last_alpha()).toBe(0.25);
    group.finish(context);
    expect(group.is_finished()).toBe(true);
  });

  it("applies functions to all direct submobjects and transforms animation end states", () => {
    const left = new Square().shift([-1, 0, 0]);
    const right = new Square().shift([1, 0, 0]);
    const group = new VMobject().add(left, right);
    const function_ = ([x, y, z]: readonly [number, number, number]) => [x, y + 1, z] as const;
    const allSubmobjects = new ApplyFunctionToSubmobjects(group, function_, { rateFunc: linear });

    allSubmobjects.begin({ add: () => {}, remove: () => {} });
    allSubmobjects.update(1);

    expect(allSubmobjects.get_function()).toBe(function_);
    expect(left.getCenter()[1]).toBeCloseTo(1);
    expect(right.getCenter()[1]).toBeCloseTo(1);

    const square = new Square();
    const startAnimation = new ScaleInPlace(square, 2, { rateFunc: linear });
    const endAnimation = new FadeToColor(square, "#ff0000", { rateFunc: linear });
    const bridge = new TransformAnimations(startAnimation, endAnimation, { rateFunc: linear });
    expect(startAnimation.get_scale_factor()).toBe(2);
    expect(endAnimation.get_color()).toBe("#ff0000");
    expect(bridge.getStartAnimation()).toBe(startAnimation);
    expect(bridge.get_start_animation()).toBe(startAnimation);
    expect(bridge.getEndAnimation()).toBe(endAnimation);
    expect(bridge.get_end_animation()).toBe(endAnimation);
    bridge.begin({ add: () => {}, remove: () => {} });
    expect(bridge.hasStarted()).toBe(true);
    bridge.update(1);

    expect(square.color).toBe("#ff0000");
  });

  it("exposes matrix, complex, and decimal animation parameters", () => {
    const square = new Square();
    const matrix = [[2, 0], [0, 3]];
    const matrixAnimation = new ApplyMatrix(square, matrix, { rateFunc: linear });
    const complexFunction = ({ re, im }: { re: number; im: number }) => ({ re: -im, im: re });
    const complexAnimation = new ApplyComplexFunction(square, complexFunction, { rateFunc: linear });
    const decimal = new DecimalNumber(2);
    const changing = new ChangingDecimal(decimal, (alpha) => 2 + alpha * 4, { rateFunc: linear });
    const toValue = new ChangeDecimalToValue(decimal, 10, { rateFunc: linear });

    expect(matrixAnimation.getMatrix()).toEqual(matrix);
    expect(matrixAnimation.get_matrix()).toEqual(matrix);
    expect(matrixAnimation.getMatrix()).not.toBe(matrix);
    expect(complexAnimation.getComplexFunction()).toBe(complexFunction);
    expect(complexAnimation.get_complex_function()({ re: 2, im: 3 })).toEqual({ re: -3, im: 2 });
    expect(changing.getNumberUpdater()(0.5)).toBe(4);
    expect(changing.get_number_updater()).toBe(changing.getNumberUpdater());
    expect(changing.get_value_at_alpha(0.25)).toBe(3);
    expect(toValue.getTargetNumber()).toBe(10);
    expect(toValue.get_start_value()).toBe(2);
    expect(toValue.get_value_at_alpha(0.5)).toBe(6);

    toValue.begin({ add: () => {}, remove: () => {} });
    toValue.update(0.5);
    expect(decimal.getValue()).toBe(6);
  });
});

describe("homotopy and flow animations", () => {
  it("applies homotopy, phase flow, and wave deformations deterministically", () => {
    const path = new VMobject().setPoints([
      [-1, 0, 0],
      [0, 0, 0],
      [1, 0, 0]
    ]);
    const homotopyFunction = (x: number, y: number, z: number, t: number) => [x, y + t, z] as const;
    const flowFunction = ([x, y, z]: readonly [number, number, number]) => [y, -x, z] as const;
    const homotopy = new Homotopy(homotopyFunction, path);
    const flow = new PhaseFlow(flowFunction, path);
    const wave = new ApplyWave(path, 0.5, 4);
    const scene = new Scene()
      .add(path)
      .play(homotopy)
      .play(flow)
      .play(wave);

    homotopy.begin({ add: () => {}, remove: () => {} });
    expect(homotopy.getHomotopy()).toBe(homotopyFunction);
    expect(homotopy.get_homotopy()).toBe(homotopyFunction);
    expect(homotopy.getStartMobject()).toBeDefined();
    expect(homotopy.get_point_at_time([1, 2, 3], 0.5)).toEqual([1, 2.5, 3]);
    expect(flow.getFlowFunction()).toBe(flowFunction);
    expect(flow.get_flow_function()).toBe(flowFunction);
    expect(flow.getVectorAtPoint([2, 3, 0])).toEqual([3, -2, 0]);
    expect(flow.get_vector_at_point([2, 3, 0])).toEqual([3, -2, 0]);
    expect(wave.getAmplitude()).toBe(0.5);
    expect(wave.get_wavelength()).toBe(4);
    expect(wave.getWaveOffset(1, 0)).toBeCloseTo(0);
    expect(wave.get_wave_offset(1, 0.5)).toBeCloseTo(-0.5);
    expect(scene.frameAt(1).commands).toEqual(scene.frameAt(1).commands);
    expect(scene.frameAt(2.5).commands.length).toBeGreaterThan(0);
  });
});

describe("flash, broadcast, and speed modifier animations", () => {
  it("creates and uncreates vector paths by partial geometry", () => {
    const path = new VMobject().setPoints([
      [0, 0, 0],
      [2, 0, 0],
      [2, 2, 0]
    ]);
    const create = new DrawBorderThenFill(path, { rateFunc: linear });
    expect(create.get_draw_bounds_at_alpha(0.25)).toEqual([0, 0.5]);
    expect(create.getFillOpacityAtAlpha(0.25)).toBe(0);
    expect(create.get_fill_opacity_at_alpha(0.75)).toBeCloseTo(0.5);
    expect(create.is_drawing_phase(0.25)).toBe(true);
    expect(create.isDrawingPhase(0.75)).toBe(false);
    create.begin({ add: () => {}, remove: () => {} });
    expect(create.get_starting_mobject_snapshot()).toBeDefined();
    create.update(0.25);

    expect(path.points.length).toBeGreaterThan(1);
    expect(path.fill).toBeNull();

    create.update(0.75);
    expect(path.points).toHaveLength(3);

    const createdPath = new VMobject().setPoints([
      [0, 0, 0],
      [2, 0, 0],
      [2, 2, 0]
    ]);
    const createPartial = new Create(createdPath, { rateFunc: linear });
    expect(createPartial.get_bounds_at_alpha(0.25)).toEqual([0, 0.25]);
    createPartial.begin({ add: () => {}, remove: () => {} });
    expect(createPartial.get_starting_mobject_snapshot()).toBeDefined();

    const uncreate = new Uncreate(path, { rateFunc: linear });
    expect(uncreate.getBoundsAtAlpha(0.5)).toEqual([0, 0.5]);
    uncreate.begin({ add: () => {}, remove: () => {} });
    uncreate.update(0.5);
    expect(path.points.length).toBeGreaterThan(0);
    expect(path.points.length).toBeLessThanOrEqual(3);
  });

  it("exposes ChangeSpeed mapping and keeps wrapped animation lifecycle state", () => {
    const square = new Square();
    const target = square.copy().shift([2, 0, 0]);
    const base = new Transform(square, target, { runTime: 2, rateFunc: linear });
    const speed = new ChangeSpeed(base, (alpha) => alpha * 0.5, { run_time: 4, rate_func: linear });
    const context = { add: () => {}, remove: () => {} };

    expect(speed.getAnimation()).toBe(base);
    expect(speed.get_animation()).toBe(base);
    expect(speed.getSpeedInfo()(0.5)).toBeCloseTo(0.25);
    expect(speed.get_mapped_alpha(3)).toBe(1);
    expect(speed.getRatedAlpha(0.5)).toBeCloseTo(0.25);
    expect(speed.getOriginalRunTime()).toBe(2);
    expect(speed.get_wrapped_run_time()).toBe(2);
    expect(speed.getAllMobjects()).toEqual(base.getAllMobjects());
    expect(speed.hasStarted()).toBe(false);

    speed.begin(context);
    expect(speed.hasStarted()).toBe(true);
    expect(base.hasStarted()).toBe(true);
    expect(speed.getStartingMobject()).toBeDefined();

    speed.update(0.5);
    expect(speed.getLastAlpha()).toBeCloseTo(0.5);
    expect(base.getLastAlpha()).toBeCloseTo(0.25);
    expect(square.getCenter()[0]).toBeCloseTo(0.5);

    speed.finish(context);
    expect(speed.isFinished()).toBe(true);
    expect(base.isFinished()).toBe(true);
  });

  it("reveals group submobjects with ShowIncreasingSubsets", () => {
    const group = new VMobject().add(new Square().shift([-2, 0, 0]), new Square(), new Square().shift([2, 0, 0]));
    const animation = new ShowIncreasingSubsets(group, { rateFunc: linear });

    expect(animation.get_source_submobjects()).toHaveLength(3);
    expect(animation.get_visible_count_at_alpha(0.34)).toBe(2);
    animation.begin({ add: () => {}, remove: () => {} });
    expect(animation.get_starting_mobject_snapshot()).toBeDefined();
    expect(group.submobjects).toHaveLength(0);

    animation.update(0.34);
    expect(group.submobjects).toHaveLength(2);

    animation.update(1);
    expect(group.submobjects).toHaveLength(3);

    const sceneGroup = new VMobject().add(new Square().shift([-1, 0, 0]), new Square().shift([1, 0, 0]));
    const scene = new Scene().add(sceneGroup).play(new ShowIncreasingSubsets(sceneGroup, { rateFunc: linear }));
    const midPaths = scene.frameAt(0.25).commands.filter((command) => command.type === "path");
    const endPaths = scene.frameAt(1).commands.filter((command) => command.type === "path");

    expect(midPaths).toHaveLength(1);
    expect(endPaths).toHaveLength(2);
  });

  it("adds and removes text parts letter by letter and spirals groups into place", () => {
    const letters = new VMobject().add(new Square().shift([-2, 0, 0]), new Square(), new Square().shift([2, 0, 0]));
    const addLetters = new AddTextLetterByLetter(letters, { rateFunc: linear });
    expect(addLetters.get_text_parts()).toHaveLength(3);
    addLetters.begin({ add: () => {}, remove: () => {} });
    addLetters.update(0.5);
    expect(letters.submobjects).toHaveLength(2);
    addLetters.finish({ add: () => {}, remove: () => {} });
    expect(letters.submobjects).toHaveLength(3);

    let removed = false;
    const removeLetters = new RemoveTextLetterByLetter(letters, { rateFunc: linear });
    expect(removeLetters.getTextParts()).toHaveLength(3);
    removeLetters.begin({ add: () => {}, remove: () => { removed = true; } });
    removeLetters.update(0.5);
    expect(letters.submobjects).toHaveLength(2);
    removeLetters.finish({ add: () => {}, remove: () => { removed = true; } });
    expect(removed).toBe(true);

    const spiralGroup = new VMobject().add(new Square().shift([-2, 0, 0]), new Square().shift([2, 0, 0]));
    const targetCenters = spiralGroup.submobjects.map((mobject) => mobject.getCenter());
    const spiral = new SpiralIn(spiralGroup, Math.PI, { rateFunc: linear });
    spiral.begin({ add: () => {}, remove: () => {} });
    expect(spiralGroup.submobjects.every((mobject) => mobject.getWidth() < 1e-9)).toBe(true);
    spiral.update(1);
    expect(spiralGroup.submobjects.map((mobject) => mobject.getCenter())).toEqual(targetCenters);
  });

  it("adds whole mobjects, reveals one submobject at a time, and adds text by word", () => {
    const added = new Square();
    const addScene = new Scene().play(new Add(added, { run_time: 0.25 }));
    expect(addScene.frameAt(0).commands).toHaveLength(1);
    expect(addScene.frameAt(0.25).commands).toHaveLength(1);

    const group = new VMobject().add(new Square().shift([-2, 0, 0]), new Circle(), new Square().shift([2, 0, 0]));
    const oneByOne = new ShowSubmobjectsOneByOne(group, { rate_func: linear });
    expect(oneByOne.get_submobject_index_at_alpha(0)).toBeUndefined();
    expect(oneByOne.getSubmobjectIndexAtAlpha(0.5)).toBe(1);
    expect(oneByOne.get_current_submobject(0.5)).toBe(group.submobjects[1]);
    oneByOne.begin({ add: () => {}, remove: () => {} });
    expect(oneByOne.get_source_submobjects()).toHaveLength(3);
    oneByOne.update(0.5);
    expect(group.submobjects).toHaveLength(1);
    expect(group.submobjects[0]?.getCenter()).toEqual([0, 0, 0]);
    oneByOne.finish({ add: () => {}, remove: () => {} });
    expect(group.submobjects).toHaveLength(1);
    expect(group.submobjects[0]?.getCenter()).toEqual([2, 0, 0]);

    const words = new Text("one two three");
    const wordAnimation = new AddTextWordByWord(words, { rate_func: linear });
    expect(wordAnimation.get_words()).toEqual(["one", "two", "three"]);
    expect(wordAnimation.get_text_parts().map((part) => (part as Text).text)).toEqual(["one", " ", "two", " ", "three"]);
    wordAnimation.begin({ add: () => {}, remove: () => {} });
    wordAnimation.update(0.4);
    expect(words.submobjects.map((part) => (part as Text).text)).toEqual(["one", " "]);
    wordAnimation.finish({ add: () => {}, remove: () => {} });
    expect(words.submobjects.map((part) => (part as Text).text)).toEqual(["one", " ", "two", " ", "three"]);

    const characters = new Text("abc");
    const characterAnimation = new AddTextLetterByLetter(characters, { rate_func: linear });
    expect(characterAnimation.getTextParts().map((part) => (part as Text).text)).toEqual(["a", "b", "c"]);
    characterAnimation.begin({ add: () => {}, remove: () => {} });
    characterAnimation.update(0.34);
    expect(characters.submobjects.map((part) => (part as Text).text)).toEqual(["a", "b"]);
  });

  it("types and untypes text with a synchronized cursor", () => {
    const text = new Text("abc");
    const added: Mobject[] = [];
    const removed: Mobject[] = [];
    const context = { add: (mobject: Mobject) => added.push(mobject), remove: (mobject: Mobject) => removed.push(mobject) };
    const type = new TypeWithCursor(text, undefined, { time_per_char: 0.2, leave_cursor_on: false, rate_func: linear });

    expect(type.runTime).toBeCloseTo(0.6);
    expect(type.get_cursor()).toBe(type.cursor);
    expect(type.get_buff()).toBe(0.1);
    expect(type.get_keep_cursor_y()).toBe(true);
    expect(type.get_leave_cursor_on()).toBe(false);
    expect(type.get_visible_count_at_alpha(0.5)).toBe(2);
    type.begin(context);
    expect(type.get_text_parts()).toHaveLength(3);
    expect(added).toContain(type.cursor);
    type.update(0.5);
    expect(text.submobjects).toHaveLength(2);
    expect(type.cursor.getCenter()[0]).toBeGreaterThan(text.submobjects.at(-1)!.getCenter()[0]);
    type.finish(context);
    expect(text.submobjects).toHaveLength(3);
    expect(removed).toContain(type.cursor);

    removed.length = 0;
    const untype = new UntypeWithCursor(text, undefined, { leave_cursor_on: false, rate_func: linear });
    expect(untype.getCursor()).toBe(untype.cursor);
    expect(untype.getLeaveCursorOn()).toBe(false);
    untype.begin(context);
    untype.update(0.5);
    expect(text.submobjects).toHaveLength(2);
    untype.finish(context);
    expect(removed).toContain(text);
    expect(removed).toContain(untype.cursor);

    const writeGroup = new VMobject().add(new Square().shift([-1, 0, 0]), new Square(), new Square().shift([1, 0, 0]));
    const unwrite = new Unwrite(writeGroup, { rate_func: linear, reverse: false });
    unwrite.begin(context);
    expect(unwrite.getReverse()).toBe(false);
    expect(unwrite.get_reverse()).toBe(false);
    expect(unwrite.getBoundsAtAlpha(0.25)).toEqual([0.25, 1]);
    expect(unwrite.get_bounds_at_alpha(0.25)).toEqual([0.25, 1]);
    unwrite.update(0.5);
    expect(unwrite.remover).toBe(true);
    expect(writeGroup.submobjects).toHaveLength(1);
    expect(writeGroup.submobjects[0]?.getCenter()).toEqual([1, 0, 0]);
    unwrite.finish(context);
    expect(removed).toContain(writeGroup);
    expect(unwrite.isFinished()).toBe(true);
  });

  it("blinks mobjects with configurable on/off timing", () => {
    const square = new Square().setOpacity(0.8);
    const blink = new Blink(square, { time_on: 0.2, time_off: 0.3, blinks: 2, hide_at_end: false });

    expect(blink.runTime).toBeCloseTo(1.2);
    blink.begin({ add: () => {}, remove: () => {} });
    blink.update(0.1);
    expect(square.opacity).toBeCloseTo(0.8);
    blink.update(0.2);
    expect(square.opacity).toBe(0);
    blink.update(1);
    expect(square.opacity).toBeCloseTo(0.8);

    const hidden = new Blink(square, { blinks: 1, hide_at_end: true });
    hidden.begin({ add: () => {}, remove: () => {} });
    hidden.update(1);
    expect(square.opacity).toBe(0);
  });

  it("renders typing and blinking deterministically through scene timelines", () => {
    const typed = new Text("web");
    const typingScene = new Scene().play(new TypeWithCursor(typed, undefined, { leave_cursor_on: false, rate_func: linear }));
    const blinking = new Square();
    const blinkScene = new Scene().add(blinking).play(new Blink(blinking, { time_on: 0.25, time_off: 0.25, blinks: 2, rate_func: linear }));

    expect(typingScene.frameAt(0.15)).toEqual(typingScene.frameAt(0.15));
    expect(typingScene.frameAt(0.15).commands.filter((command) => command.type === "text")).toHaveLength(2);
    expect(typingScene.frameAt(typingScene.duration).commands.filter((command) => command.type === "text")).toHaveLength(3);
    expect(blinkScene.frameAt(0.125).commands[0]?.opacity).toBeCloseTo(1);
    expect(blinkScene.frameAt(0.375).commands).toHaveLength(0);
  });

  it("supports directional fade and fade transform variants", () => {
    const square = new Square();
    const shiftedIn = new FadeIn(square, [2, 0, 0], { rateFunc: linear });

    expect(shiftedIn.get_shift()).toEqual([2, 0, 0]);
    expect(shiftedIn.get_opacity_at_alpha(0.25)).toBeCloseTo(0.25);
    expect(shiftedIn.get_shift_at_alpha(0.5)[0]).toBeCloseTo(-1);
    expect(shiftedIn.get_shift_at_alpha(0.5)[1]).toBeCloseTo(0);
    shiftedIn.begin({ add: () => {}, remove: () => {} });
    expect(shiftedIn.get_starting_mobject_snapshot()).toBeDefined();
    shiftedIn.update(0.5);
    expect(square.getCenter()[0]).toBeCloseTo(-1);
    expect(square.opacity).toBeCloseTo(0.5);

    const fadeOut = new FadeOut(square, [2, 0, 0], { rateFunc: linear });
    expect(fadeOut.getShift()).toEqual([2, 0, 0]);
    expect(fadeOut.getOpacityAtAlpha(0.25)).toBeCloseTo(0.75);
    expect(fadeOut.get_shift_at_alpha(0.5)).toEqual([1, 0, 0]);
    fadeOut.begin({ add: () => {}, remove: () => {} });
    expect(fadeOut.get_starting_mobject_snapshot()).toBeDefined();
    fadeOut.update(0.5);
    expect(square.opacity).toBeCloseTo(0.5);

    const fromDefault = new Square();
    const fadeInFrom = new FadeInFrom(fromDefault, undefined, { rateFunc: linear });
    expect(fadeInFrom.get_direction()).toEqual([0, -1, 0]);
    fadeInFrom.begin({ add: () => {}, remove: () => {} });
    fadeInFrom.update(0);
    expect(fromDefault.getCenter()[1]).toBeCloseTo(-1);

    const outDefault = new Square();
    const fadeOutAndShift = new FadeOutAndShift(outDefault, undefined, { rateFunc: linear });
    expect(fadeOutAndShift.getDirection()).toEqual([0, -1, 0]);
    fadeOutAndShift.begin({ add: () => {}, remove: () => {} });
    fadeOutAndShift.update(1);
    expect(outDefault.getCenter()[1]).toBeCloseTo(-1);
    expect(outDefault.opacity).toBeCloseTo(0);

    const fromPoint = new FadeInFromPoint(new Square(), [2, 0, 0], { rateFunc: linear });
    const toPoint = new FadeOutToPoint(new Square(), [2, 0, 0], { rateFunc: linear });
    expect(fromPoint.get_point()).toEqual([2, 0, 0]);
    expect(toPoint.getPoint()).toEqual([2, 0, 0]);
    expect(fromPoint.cloneFor(new Map())).toBeInstanceOf(FadeInFromPoint);
    expect(toPoint.cloneFor(new Map())).toBeInstanceOf(FadeOutToPoint);
    expect(fromPoint.runTime).toBe(1);
    expect(toPoint.runTime).toBe(1);

    const source = new Square();
    const target = new Square().shift([2, 0, 0]);
    const fadeTransform = new FadeTransform(source, target, { rateFunc: linear });
    fadeTransform.begin({ add: () => {}, remove: () => {} });
    expect(fadeTransform.getOpacityAtAlpha(0.5)).toBeCloseTo(1);
    expect(fadeTransform.get_opacity_at_alpha(0)).toBeCloseTo(0);
    fadeTransform.update(0.5);
    expect(source.opacity).toBeCloseTo(1);
  });

  it("accepts Python-Manim snake_case animation timing options", () => {
    const square = new Square();
    const fadeIn = new FadeIn(square, [1, 0, 0], { run_time: 2, rate_func: linear });
    const wait = new Wait({ run_time: 0.25 });

    fadeIn.begin({ add: () => {}, remove: () => {} });
    fadeIn.update(0.5);

    expect(fadeIn.runTime).toBe(2);
    expect(wait.runTime).toBe(0.25);
    expect(square.opacity).toBeCloseTo(0.5);
    expect(square.getCenter()[0]).toBeCloseTo(-0.5);
  });

  it("builds fade transforms per piece", () => {
    const source = new VMobject().add(new Square().shift([-1, 0, 0]), new Square().shift([1, 0, 0]));
    const target = new VMobject().add(new Circle().shift([-1, 1, 0]), new Circle().shift([1, 1, 0]), new Circle().shift([3, 1, 0]));
    const pieces = new FadeTransformPieces(source, target, { rateFunc: linear });

    expect(pieces.animations).toHaveLength(3);
    expect(pieces.getSourceMobject()).toBe(source);
    expect(pieces.get_target_mobject()).toBe(target);
    expect(pieces.getSourcePieces()).toEqual(source.submobjects);
    expect(pieces.get_target_pieces()).toEqual(target.submobjects);
    pieces.begin({ add: () => {}, remove: () => {} });
    pieces.update(0.5);

    expect(source.submobjects[0]?.opacity).toBeCloseTo(1);
    expect(source.submobjects[1]?.opacity).toBeCloseTo(1);
  });

  it("grows mobjects from an anchored point", () => {
    const square = new Square(2).shift([2, 0, 0]);
    const grow = new GrowFromPoint(square, [0, 0, 0], { rateFunc: linear });

    grow.begin({ add: () => {}, remove: () => {} });
    expect(grow.getStartMobject()).toBeDefined();
    expect(grow.getPoint()).toEqual([0, 0, 0]);
    expect(grow.get_anchor_point()).toEqual([0, 0, 0]);
    expect(grow.getScaleAtAlpha(0.5)).toBeCloseTo(0.5);
    expect(square.getCenter()[0]).toBeCloseTo(0);
    expect(square.getWidth()).toBeCloseTo(0);

    grow.update(0.5);
    expect(square.getCenter()[0]).toBeCloseTo(1);
    expect(square.getWidth()).toBeCloseTo(1);

    grow.update(1);
    expect(square.getCenter()[0]).toBeCloseTo(2);
    expect(square.getWidth()).toBeCloseTo(2);
  });

  it("grows mobjects from a chosen edge", () => {
    const square = new Square(2).shift([2, 0, 0]);
    const grow = new GrowFromEdge(square, RIGHT, { rateFunc: linear });

    expect(grow.getEdge()).toEqual([1, 0, 0]);
    expect(grow.get_edge()).toEqual([1, 0, 0]);
    grow.begin({ add: () => {}, remove: () => {} });
    expect(square.getRight()[0]).toBeCloseTo(3);
    expect(square.getWidth()).toBeCloseTo(0);

    grow.update(0.5);
    expect(square.getRight()[0]).toBeCloseTo(3);
    expect(square.getWidth()).toBeCloseTo(1);

    grow.update(1);
    expect(square.getRight()[0]).toBeCloseTo(3);
    expect(square.getWidth()).toBeCloseTo(2);
  });

  it("grows arrows from their start point", () => {
    const arrow = new Arrow([1, 0, 0], [3, 0, 0]);
    const grow = new GrowArrow(arrow, { rateFunc: linear });
    const getShaftStart = () => (arrow.submobjects[0] as { getStart: () => readonly [number, number, number] }).getStart();

    expect(grow.getStartPoint()[0]).toBeCloseTo(1);
    expect(grow.get_start_point()[0]).toBeCloseTo(1);
    grow.begin({ add: () => {}, remove: () => {} });
    expect(getShaftStart()[0]).toBeCloseTo(1);
    expect(arrow.getWidth()).toBeCloseTo(0);

    grow.update(0.5);
    expect(getShaftStart()[0]).toBeCloseTo(1);
    expect(arrow.getWidth()).toBeGreaterThan(0);

    grow.update(1);
    expect(getShaftStart()[0]).toBeCloseTo(1);
    expect(arrow.getWidth()).toBeCloseTo(2);
  });

  it("spins while growing from nothing", () => {
    const square = new Square(2);
    const spin = new SpinInFromNothing(square, Math.PI, { rateFunc: linear });

    spin.begin({ add: () => {}, remove: () => {} });
    expect(spin.getAngle()).toBeCloseTo(Math.PI);
    expect(spin.get_angle()).toBeCloseTo(Math.PI);
    expect(spin.getRotationAtAlpha(0.5)).toBeCloseTo(Math.PI / 2);
    expect(spin.get_scale_at_alpha(0.5)).toBeCloseTo(0.5);
    spin.update(0.5);

    expect(square.getWidth()).toBeCloseTo(1);
    expect(square.rotation).toBeCloseTo(Math.PI / 2);

    spin.update(1);
    expect(square.getWidth()).toBeCloseTo(2);
    expect(square.rotation).toBeCloseTo(0);
  });

  it("samples passing flashes and boundaries", () => {
    const circle = new Circle();
    const flash = new ShowPassingFlash(circle, 0.4, { rateFunc: linear });
    const boundary = new AnimatedBoundary(circle, { color: "#58c4dd", stroke_width: 5, time_width: 0.35 });
    const scene = new Scene().add(circle).play(flash, boundary);

    flash.begin({ add: () => {}, remove: () => {} });
    expect(flash.getTimeWidth()).toBeCloseTo(0.4);
    expect(flash.get_time_width()).toBeCloseTo(0.4);
    expect(flash.getStartPoints().length).toBeGreaterThan(0);
    expect(flash.get_partial_bounds(0.5)).toEqual([0.3, 0.7]);
    flash.finish({ add: () => {}, remove: () => {} });
    expect(flash.isFinished()).toBe(true);

    expect(boundary.getSourceMobject()).toBe(circle);
    expect(boundary.get_source_mobject()).toBe(circle);
    expect(boundary.getOutline().stroke).toBe("#58c4dd");
    expect(boundary.get_outline().strokeWidth).toBe(5);
    expect(boundary.getColor()).toBe("#58c4dd");
    expect(boundary.get_stroke_width()).toBe(5);
    expect(boundary.get_time_width()).toBe(0.35);
    expect(scene.frameAt(0.5).commands.length).toBeGreaterThan(0);
  });

  it("thins stroke width during passing flashes", () => {
    const path = new VMobject({ stroke: "#ffffff", strokeWidth: 8 }).setPoints([
      [0, 0, 0],
      [1, 0, 0],
      [2, 0, 0],
      [3, 0, 0]
    ]);
    const flash = new ShowPassingFlashWithThinningStrokeWidth(path, 0.5, { rateFunc: linear });

    flash.begin({ add: () => {}, remove: () => {} });
    expect(flash.getStartStrokeWidth()).toBe(8);
    expect(flash.get_stroke_width_at_alpha(0.5)).toBeCloseTo(8);
    flash.update(0.5);
    expect(path.strokeWidth).toBeCloseTo(8);

    flash.update(0);
    expect(path.strokeWidth).toBeCloseTo(0);

    flash.finish({ add: () => {}, remove: () => {} });
    expect(path.strokeWidth).toBeCloseTo(8);
  });

  it("creates broadcast circles and speed-modified animations", () => {
    const square = new Square();
    const flash = new Flash([1, 2, 0], { num_lines: 8, flash_radius: 1.1, line_length: 0.3, color: "#ff0000", stroke_width: 4, lag_ratio: 0.1 });
    const broadcast = new Broadcast([0, 0, 0], { radii: [0.5, 1], color: "#00ff00", stroke_width: 2, lag_ratio: 0.2 });
    const scene = new Scene().add(square).play(broadcast).play(new Wait({ runTime: 0.25 })).play(new ChangeSpeed(new ScaleInPlace(square, 2), (alpha) => alpha * alpha));

    expect(flash.getPoint()).toEqual([1, 2, 0]);
    expect(flash.get_ray_count()).toBe(8);
    expect(flash.getFlashRadius()).toBeCloseTo(1.1);
    expect(flash.get_line_length()).toBeCloseTo(0.3);
    expect(flash.get_color()).toBe("#ff0000");
    expect(flash.getStrokeWidth()).toBe(4);
    expect(flash.animations).toHaveLength(8);
    expect(broadcast.getPoint()).toEqual([0, 0, 0]);
    expect(broadcast.get_radii()).toEqual([0.5, 1]);
    expect(broadcast.getColor()).toBe("#00ff00");
    expect(broadcast.get_stroke_width()).toBe(2);
    expect(broadcast.animations).toHaveLength(2);
    expect(scene.duration).toBe(2.45);
    expect(scene.frameAt(0.5).commands.length).toBeGreaterThan(0);
    expect(scene.frameAt(1.75).commands.length).toBeGreaterThan(0);
  });

  it("supports lagged animation groups and mapped lagged starts", () => {
    const a = new Square();
    const b = new Square().shift([2, 0, 0]);
    const group = new VMobject().add(a, b);
    const lagged = new LaggedStart(new ScaleInPlace(a, 2, { rateFunc: linear }), new ScaleInPlace(b, 2, { rateFunc: linear }), { lagRatio: 0.5 });
    const mapped = new LaggedStartMap((mobject) => new ScaleInPlace(mobject, 0.5), group, { lagRatio: 0.25 });

    expect(lagged.runTime).toBeCloseTo(1.5);
    expect(lagged.get_run_time()).toBeCloseTo(1.5);
    expect(lagged.get_lag_ratio()).toBeCloseTo(0.5);
    expect(lagged.get_starts()).toEqual([0, 0.5]);
    expect(lagged.get_ends()).toEqual([1, 1.5]);
    expect(lagged.get_timings()).toEqual([
      [0, 1],
      [0.5, 1.5]
    ]);
    expect(lagged.get_group_run_time()).toBeCloseTo(1.5);
    expect(lagged.get_animations()).toHaveLength(2);
    expect(lagged.get_all_mobjects().map((mobject) => mobject.id)).toEqual([a.id, b.id]);
    expect(mapped.animations).toHaveLength(2);
  });

  it("accepts Python-Manim snake_case emphasis animation options", () => {
    const indicated = new Square(2);
    const wiggled = new Square(2);
    const indicate = new Indicate(indicated, { scale_factor: 1.5, run_time: 2, rate_func: linear });
    const wiggle = new Wiggle(wiggled, { rotation_angle: 0.4, scale_factor: 1.25, run_time: 3, rate_func: linear });

    indicate.begin({ add: () => {}, remove: () => {} });
    indicate.update(0.5);
    wiggle.begin({ add: () => {}, remove: () => {} });
    wiggle.update(0.25);

    expect(indicate.scaleFactor).toBe(1.5);
    expect(indicate.getScaleFactor()).toBe(1.5);
    expect(indicate.get_scale_at_alpha(0.5)).toBeCloseTo(1.5);
    expect(indicate.runTime).toBe(2);
    expect(indicated.getWidth()).toBeCloseTo(3);
    expect(wiggle.rotationAngle).toBe(0.4);
    expect(wiggle.scaleFactor).toBe(1.25);
    expect(wiggle.getRotationAngle()).toBe(0.4);
    expect(wiggle.get_scale_factor()).toBe(1.25);
    expect(wiggle.getRotationAtAlpha(0.25)).toBeCloseTo(-0.4);
    expect(wiggle.get_scale_at_alpha(0.5)).toBeCloseTo(1.25);
    expect(wiggle.runTime).toBe(3);
    expect(wiggled.rotation).not.toBe(0);

    const positionalWiggle = new Wiggle(new Square(), 0.2, { scale_factor: 1.4, run_time: 1.5 });

    expect(positionalWiggle.rotationAngle).toBe(0.2);
    expect(positionalWiggle.scaleFactor).toBe(1.4);
    expect(positionalWiggle.runTime).toBe(1.5);
  });

  it("exposes configurable circumscribe, focus, and blink emphasis metadata", () => {
    const square = new Square(2);
    const circumscribe = new Circumscribe(square, { buff: 0.4, color: "#ff00ff", stroke_width: 6, rate_func: linear });
    const focus = new FocusOn([1, -1, 0], { color: "#00ffff", radius: 0.25, scale_factor: 5, run_time: 2, rate_func: linear });
    const blink = new Blink(square, { time_on: 0.2, time_off: 0.3, blinks: 2, hide_at_end: true });
    const removed: Mobject[] = [];

    expect(circumscribe.getOutline()).toBe(circumscribe.outline);
    expect(circumscribe.get_outline().stroke).toBe("#ff00ff");
    expect(circumscribe.getBuff()).toBeCloseTo(0.4);
    expect(circumscribe.get_color()).toBe("#ff00ff");
    expect(circumscribe.get_stroke_width()).toBe(6);
    circumscribe.begin({ add: () => {}, remove: (mobject) => removed.push(mobject) });
    circumscribe.update(0.5);
    expect(circumscribe.outline.opacity).toBeCloseTo(1);
    circumscribe.finish({ add: () => {}, remove: (mobject) => removed.push(mobject) });
    expect(removed).toContain(circumscribe.outline);
    expect(circumscribe.isFinished()).toBe(true);

    expect(focus.getPoint()).toEqual([1, -1, 0]);
    expect(focus.get_color()).toBe("#00ffff");
    expect(focus.getRadius()).toBe(0.25);
    expect(focus.get_scale_factor()).toBe(5);
    expect(focus.getFocusMobject()).toBe(focus.mobject);
    expect(focus.cloneFor(new Map())).toBeInstanceOf(FocusOn);

    blink.begin({ add: () => {}, remove: () => {} });
    expect(blink.getTimeOn()).toBe(0.2);
    expect(blink.get_time_off()).toBe(0.3);
    expect(blink.getBlinkCount()).toBe(2);
    expect(blink.get_hide_at_end()).toBe(true);
    expect(blink.get_cycle_duration()).toBeCloseTo(0.5);
    expect(blink.getStartOpacity()).toBeCloseTo(1);
    expect(blink.isVisibleAtAlpha(0)).toBe(true);
    expect(blink.is_visible_at_alpha(1)).toBe(false);
  });

  it("accepts Python-Manim snake_case lagged animation group options", () => {
    const a = new Square();
    const b = new Square().shift([2, 0, 0]);
    const group = new VMobject().add(a, b);
    const lagged = new LaggedStart(new ScaleInPlace(a, 2, { rate_func: linear }), new ScaleInPlace(b, 2, { rate_func: linear }), { lag_ratio: 0.5 });
    const mapped = new LaggedStartMap((mobject) => new ScaleInPlace(mobject, 0.5), group, { lag_ratio: 0.25 });

    expect(lagged.lagRatio).toBeCloseTo(0.5);
    expect(lagged.runTime).toBeCloseTo(1.5);
    expect(mapped.lagRatio).toBeCloseTo(0.25);
    expect(mapped.animations).toHaveLength(2);
  });

  it("honors Manim-style animation lifecycle flags", () => {
    const introduced = new Square();
    const removed = new Square();
    const introducerScene = new Scene().play(new Transform(introduced, introduced.copy().shift(RIGHT), { introducer: true, run_time: 1, rate_func: linear }));
    const removerScene = new Scene().add(removed).play(new Transform(removed, removed.copy().shift(RIGHT), { remover: true, suspend_mobject_updating: false, run_time: 1, rate_func: linear }));
    const removerAnimation = new Transform(new Square(), new Square().shift(RIGHT), { remover: true, introducer: true, suspend_mobject_updating: false });

    expect(removerAnimation.remover).toBe(true);
    expect(removerAnimation.introducer).toBe(true);
    expect(removerAnimation.suspendMobjectUpdating).toBe(false);
    expect(removerAnimation.get_mobject()).toBe(removerAnimation.mobject);
    expect(removerAnimation.get_all_mobjects()).toEqual([removerAnimation.mobject]);
    expect(removerAnimation.get_rate_func()).toBe(removerAnimation.rateFunc);
    expect(removerAnimation.is_remover()).toBe(true);
    expect(removerAnimation.is_introducer()).toBe(true);
    expect(removerAnimation.get_suspend_mobject_updating()).toBe(false);
    expect(introducerScene.frameAt(0.5).commands).toHaveLength(1);
    expect(introducerScene.frameAt(1).commands).toHaveLength(1);
    expect(removerScene.frameAt(0.5).commands).toHaveLength(1);
    expect(removerScene.frameAt(1).commands).toHaveLength(0);
  });

  it("moves along VMobject paths by path proportion", () => {
    const dot = new Circle(0.1);
    const transformedDot = new Circle(0.1);
    const path = new VMobject().setPoints([
      [0, 0, 0],
      [10, 0, 0],
      [10, 2, 0]
    ]);
    const transformedPath = new VMobject()
      .setPoints([
        [0, 0, 0],
        [4, 0, 0]
      ])
      .shift([1, 2, 0]);
    const animation = new MoveAlongPath(dot, path, { rateFunc: linear });
    const transformedAnimation = new MoveAlongPath(transformedDot, transformedPath, { rateFunc: linear });

    expect(animation.getPath()).toBe(path);
    expect(animation.get_path()).toBe(path);
    expect(animation.getPointAtAlpha(0.5)?.[0]).toBeCloseTo(6);
    expect(transformedAnimation.get_point_at_alpha(0.5)?.[0]).toBeCloseTo(3);
    animation.begin({ add: () => {}, remove: () => {} });
    animation.update(0.5);
    transformedAnimation.begin({ add: () => {}, remove: () => {} });
    transformedAnimation.update(0.5);

    expect(dot.getCenter()[0]).toBeCloseTo(6);
    expect(dot.getCenter()[1]).toBeCloseTo(0);
    expect(transformedDot.getCenter()[0]).toBeCloseTo(3);
    expect(transformedDot.getCenter()[1]).toBeCloseTo(2);
  });

  it("supports updater-driven animation helpers", () => {
    const square = new Square();
    const alphaSquare = new Square();
    const updateFunction = (mobject: Square) => mobject.shift([1, 0, 0]);
    const alphaUpdateFunction = (mobject: Square, alpha: number) => mobject.moveTo([alpha * 2, 0, 0]);
    const update = new UpdateFromFunc(square, updateFunction, { rateFunc: linear });
    const alphaUpdate = new UpdateFromAlphaFunc(alphaSquare, alphaUpdateFunction, { rateFunc: linear });

    expect(update.getUpdateFunction()).toBe(updateFunction);
    expect(update.get_update_function()).toBe(updateFunction);
    expect(alphaUpdate.getUpdateFunction()).toBe(alphaUpdateFunction);
    expect(alphaUpdate.get_update_function()).toBe(alphaUpdateFunction);

    update.begin({ add: () => {}, remove: () => {} });
    update.update(0.5);
    alphaUpdate.begin({ add: () => {}, remove: () => {} });
    alphaUpdate.update(0.5);

    expect(square.getCenter()[0]).toBeCloseTo(1);
    expect(alphaSquare.getCenter()[0]).toBeCloseTo(1);
  });

  it("maintains relative position and cycles replacements", () => {
    const leader = new Square().shift([1, 0, 0]);
    const follower = new Circle().shift([2, 0, 0]);
    const maintain = new MaintainPositionRelativeTo(follower, leader, { rateFunc: linear });

    expect(maintain.getTrackedMobject()).toBe(leader);
    expect(maintain.get_tracked_mobject()).toBe(leader);
    expect(maintain.getOffset()).toEqual([0, 0, 0]);
    maintain.begin({ add: () => {}, remove: () => {} });
    expect(maintain.getOffset()[0]).toBeCloseTo(1);
    expect(maintain.get_offset()[0]).toBeCloseTo(1);
    leader.shift([3, 0, 0]);
    maintain.update(0.5);

    const a = new Square().shift([-1, 0, 0]);
    const b = new Square().shift([1, 0, 0]);
    const swap = new Swap(a, b, { rateFunc: linear });
    const cycle = new CyclicReplace(a, b, new Square().shift([3, 0, 0]), { rateFunc: linear });

    expect(follower.getCenter()[0]).toBeCloseTo(5);
    expect(swap.animations).toHaveLength(2);
    expect(cycle.animations).toHaveLength(3);
  });

  it("creates surrounding-rectangle passing flash variants", () => {
    const square = new Square(2);
    const flash = new ShowPassingFlashAround(square, { rate_func: linear, time_width: 0.4, stroke_width: 7, color: "#58c4dd", buff: 0.4 });
    const thin = new ShowPassingFlashWithThinningStrokeWidthAround(square, { rate_func: linear, time_width: 0.4, stroke_width: 7, color: "#58c4dd", buff: 0.4 });
    const around = new AnimationOnSurroundingRectangle(square, (rectangle) => new ShowPassingFlash(rectangle), { rateFunc: linear });
    const initialFlashWidth = flash.mobject.getWidth();

    flash.begin({ add: () => {}, remove: () => {} });
    flash.update(0.5);
    thin.begin({ add: () => {}, remove: () => {} });
    thin.update(0.5);

    expect(around.getRectangle()).toBe(around.rectangle);
    expect(around.get_rectangle().getWidth()).toBeGreaterThan(square.getWidth());
    expect(around.getSourceMobject()).toBe(square);
    expect(around.get_inner_animation()).toBe(around.animations[0]);
    expect(flash.mobject.points.length).toBeGreaterThan(0);
    expect(flash.timeWidth).toBe(0.4);
    expect(flash.mobject.stroke).toBe("#58c4dd");
    expect(flash.mobject.strokeWidth).toBe(7);
    expect(initialFlashWidth).toBeCloseTo(2.8);
    expect(thin.mobject.points.length).toBeGreaterThan(0);
    expect(around.rectangle.getWidth()).toBeGreaterThan(square.getWidth());
  });

  it("exposes creation-then-fade convenience animations", () => {
    const fade = new ShowCreationThenFadeOut(new Square(), { rateFunc: linear });
    const destruction = new ShowCreationThenDestruction(new Square(), { rateFunc: linear });

    expect(fade.animations).toHaveLength(2);
    expect(destruction.animations).toHaveLength(2);
  });
});
