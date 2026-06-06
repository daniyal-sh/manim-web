import { describe, expect, it } from "vitest";
import { Circle, DOWN, Group, RIGHT, Square, UP, VMobject } from "./index.js";

describe("mobject family and layout helpers", () => {
  it("manages submobject order and family traversal", () => {
    const front = new Square();
    const back = new Circle();
    const group = new Group(front).addToBack(back);

    expect(group.submobjects[0]).toBe(back);
    expect(group.getFamily()).toHaveLength(3);
    expect(group.familyMembersWithPoints()).toHaveLength(2);

    group.clear();
    expect(group.submobjects).toHaveLength(0);
  });

  it("supports metadata, replacement, family lookup, and point collection helpers", () => {
    const a = new Square(1).setName("a");
    const b = new Circle(0.5).setName("b");
    const c = new Square(0.25).set({ name: "c", zIndex: 3, opacity: 0.4 });
    const group = new Group(a).insert(0, b).replaceSubmobject(a, c);
    const path = new VMobject()
      .setPoints([
        [0, 0, 0],
        [1, 0, 0]
      ])
      .shift([2, 0, 0]);
    const nested = new Group(path);

    expect(group.getSubmobjects()).toEqual([b, c]);
    expect(group.getByName("c")).toBe(c);
    expect(c.getName()).toBe("c");
    expect(c.zIndex).toBe(3);
    expect(c.opacity).toBeCloseTo(0.4);
    expect(group.getFamilyWithoutSelf()).toHaveLength(2);
    expect(group.getAllPoints().length).toBeGreaterThan(0);
    expect(group.getAllPoints()[0]).not.toBeUndefined();
    expect(path.getNumPoints()).toBe(2);
    expect(path.hasPoints()).toBe(true);
    expect(new Group().getNumPoints()).toBe(0);
    expect(path.getArrayAttrs()).toEqual(["points"]);
    expect(nested.familyMembersWithPoints()).toEqual([path]);
    expect(nested.getAllPoints()[0]).toEqual([2, 0, 0]);
  });

  it("exposes saved-state and target lifecycle helpers", () => {
    const square = new Square(1).setName("source").shift([1, 0, 0]);

    expect(square.has_saved_state()).toBe(false);
    square.save_state();
    expect(square.hasSavedState()).toBe(true);
    expect(square.get_saved_state()?.getCenter()).toEqual([1, 0, 0]);
    expect(square.get_saved_state_reference()?.getCenter()).toEqual([1, 0, 0]);

    square.shift([2, 0, 0]).restore();
    expect(square.getCenter()).toEqual([1, 0, 0]);
    square.clear_saved_state();
    expect(square.hasSavedState()).toBe(false);

    expect(square.has_target()).toBe(false);
    const target = square.generate_target();
    target.shift([3, 0, 0]);
    expect(square.hasTarget()).toBe(true);
    expect(square.get_target()).toBe(target);
    const targetCopy = square.get_target_copy()!;
    expect(targetCopy).not.toBe(target);
    expect(targetCopy.getCenter()).toEqual(target.getCenter());

    targetCopy.shift([10, 0, 0]);
    expect(square.getTarget()?.getCenter()).toEqual([4, 0, 0]);
    square.clear_target();
    expect(square.hasTarget()).toBe(false);
    expect(square.getTarget()).toBeUndefined();
  });

  it("exposes collection and updater aliases used by Python-Manim scripts", () => {
    const left = new Square(1).setName("left");
    const middle = new Square(1).setName("middle");
    const right = new Circle(0.5).setName("right");
    const group = new Group(left, middle, right);
    const updater = (mobject: Group, dt: number) => mobject.shift([dt, 0, 0]);
    const secondUpdater = (mobject: Group) => mobject.setName(`updated-${mobject.length}`);
    const childUpdater = (mobject: Square, dt: number) => mobject.shift([0, dt, 0]);
    const named: string[] = [];

    expect(group.get_num_submobjects()).toBe(3);
    expect(group.at_index(1)).toBe(middle);
    expect(group.get_first()).toBe(left);
    expect(group.get_last()).toBe(right);
    expect(group.slice_submobjects(0, 2).submobjects).toHaveLength(2);
    expect(group.map_submobjects((mobject) => mobject.getName())).toEqual(["left", "middle", "right"]);
    expect(group.filter_submobjects((mobject) => mobject instanceof Square).submobjects).toHaveLength(2);

    group.apply_to_submobjects((mobject, index) => mobject.setName(`${mobject.getName()}-${index}`));
    group.apply_to_family((mobject) => {
      if (mobject.getName()) named.push(mobject.getName()!);
    });

    expect(named).toEqual(["left-0", "middle-1", "right-2"]);

    group.add_updater(updater, { callUpdater: true });
    expect(group.has_updaters()).toBe(true);
    expect(group.get_updater_count()).toBe(1);
    expect(group.get_updater(0)).toBe(updater);
    expect(group.get_updater_index(updater)).toBe(0);
    expect(group.has_updater(updater)).toBe(true);
    expect(group.has_time_based_updater()).toBe(true);
    expect(group.get_updaters()).toHaveLength(1);
    expect(group.get_time_based_updaters()).toHaveLength(1);

    group.add_updater(secondUpdater);
    expect(group.get_updaters()).toEqual([updater, secondUpdater]);
    group.set_updater_index(secondUpdater, 0);
    expect(group.get_updaters()).toEqual([secondUpdater, updater]);
    group.remove_updater(secondUpdater);

    left.add_updater(childUpdater);
    expect(group.has_family_updaters()).toBe(true);
    expect(group.get_family_updaters()).toContain(childUpdater);

    const copied = new Group().match_updaters(group);
    expect(copied.get_updaters()).toHaveLength(1);

    group.suspend_updating();
    expect(group.get_updating_suspended()).toBe(true);
    expect(group.is_updating_suspended()).toBe(true);
    expect(group.is_updating_suspended(true)).toBe(true);
    expect(left.get_updating_suspended()).toBe(true);
    group.resume_updating();
    expect(group.get_updating_suspended()).toBe(false);
    expect(group.isUpdatingSuspended(true)).toBe(false);

    group.remove_updater(updater);
    expect(group.has_updaters()).toBe(false);
    group.add_updater(updater).remove_updaters(updater);
    expect(group.get_updaters()).toHaveLength(0);
    left.clear_updaters(false);
    expect(group.has_family_updaters()).toBe(false);
    copied.clear_updaters();
    expect(copied.has_updaters()).toBe(false);
  });

  it("supports indexed submobject selection and mutation helpers", () => {
    const first = new Square(1).setName("slot");
    const second = new Circle(0.5).setName("circle");
    const third = new Square(0.5).setName("slot");
    const group = new Group(first, second, third);

    expect(group.getSubmobject(0)).toBe(first);
    expect(group.getSubmobject(-1)).toBe(third);
    expect(group.getNthSubmobject(1)).toBe(second);
    expect(group.getSubmobjectIndex(second)).toBe(1);
    expect(group.hasSubmobject(third)).toBe(true);
    expect(group.getSubmobjectsByName("slot")).toEqual([first, third]);

    const nestedMatch = new Circle(0.25).setName("nested");
    third.add(nestedMatch);
    expect(group.getSubmobjectsByName("nested")).toEqual([]);
    expect(group.getSubmobjectsByName("nested", true)).toEqual([nestedMatch]);

    const replacement = new Circle(1).setName("replacement");
    group.setSubmobject(-1, replacement);
    expect(group.last()).toBe(replacement);

    group.swapSubmobjects(0, replacement);
    expect(group.first()).toBe(replacement);
    expect(group.last()).toBe(first);

    group.swap_submobjects(first, second);
    expect(group.get_submobject(1)).toBe(first);
    expect(group.get_submobject_index(second)).toBe(2);
    expect(group.has_submobject(second)).toBe(true);
    expect(group.get_submobjects_by_name("replacement")).toEqual([replacement]);

    group.remove_submobjects(first);
    expect(group.hasSubmobject(first)).toBe(false);
    group.clear_submobjects();
    expect(group.get_num_submobjects()).toBe(0);
  });

  it("selects and styles family members by predicate, type, and name", () => {
    const root = new Group().setName("root");
    const direct = new Square(1).setName("target");
    const nested = new Group(new Circle(0.5).setName("target"), new Square(0.5).setName("other")).setName("branch");
    root.add(direct, nested);

    expect(root.mapFamily((mobject) => mobject.getName())).toEqual(["root", "target", "branch", "target", "other"]);
    expect(root.filterFamily((mobject) => mobject instanceof Square).submobjects).toEqual([direct, nested.getSubmobject(1)]);
    expect(root.filter_family((mobject) => mobject.getName() === "target").submobjects).toEqual([direct, nested.getSubmobject(0)]);
    expect(root.getFamilyByName("target")).toEqual([direct, nested.getSubmobject(0)]);
    expect(root.get_family_by_name("target", false)).toEqual([direct]);
    expect(root.getFamilyByType(Circle)).toEqual([nested.getSubmobject(0)]);

    root.setColorByName("target", "#ff0000");
    expect(direct.getColor()).toBe("#ff0000");
    expect(nested.getSubmobject(0)?.getColor()).toBe("#ff0000");
    expect(nested.getSubmobject(1)?.getColor()).not.toBe("#ff0000");

    root.set_opacity_by_name("target", 0.25, false);
    expect(direct.getOpacity()).toBeCloseTo(0.25);
    expect(nested.getSubmobject(0)?.getOpacity()).toBeCloseTo(1);

    root.set_style_by_name("target", { color: "#00ff00", opacity: 0.5, zIndex: 4 });
    expect(direct.getStyle()).toMatchObject({ color: "#00ff00", opacity: 0.5, zIndex: 4 });
    expect(nested.getSubmobject(0)?.getStyle()).toMatchObject({ color: "#00ff00", opacity: 0.5, zIndex: 4 });

    root.setColorByType(Square, "#111111");
    expect(direct.getColor()).toBe("#111111");
    expect(nested.getSubmobject(1)?.getColor()).toBe("#111111");

    root.set_opacity_by_type(Circle, 0.75);
    expect(nested.getSubmobject(0)?.getOpacity()).toBeCloseTo(0.75);
    expect(direct.getOpacity()).not.toBeCloseTo(0.75);

    root.set_z_index_by_predicate((mobject) => mobject.getName() === "other", 9);
    expect(nested.getSubmobject(1)?.getZIndex()).toBe(9);
    expect(direct.getZIndex()).not.toBe(9);

    root.setStyleByPredicate((mobject) => mobject === nested, { color: "#445566", opacity: 0.2, zIndex: 7 }, false);
    expect(nested.getStyle()).toMatchObject({ color: "#445566", opacity: 0.2, zIndex: 7 });
    expect(nested.getSubmobject(1)?.getColor()).toBe("#445566");

    root.set_style_by_type(Square, { color: "#abcdef", opacity: 0.33, zIndex: 11 });
    expect(direct.getStyle()).toMatchObject({ color: "#abcdef", opacity: 0.33, zIndex: 11 });
    expect(nested.getSubmobject(1)?.getStyle()).toMatchObject({ color: "#abcdef", opacity: 0.33, zIndex: 11 });
  });

  it("applies Manim-style point-array transforms across families", () => {
    const left = new VMobject().setPoints([
      [0, 0, 0],
      [1, 0, 0]
    ]);
    const right = new VMobject().setPoints([
      [2, 0, 0],
      [3, 0, 0]
    ]);
    const group = new Group(left, right);

    group.reversePoints();
    expect(left.points).toEqual([
      [1, 0, 0],
      [0, 0, 0]
    ]);
    expect(right.points).toEqual([
      [3, 0, 0],
      [2, 0, 0]
    ]);

    left.applyOverAttrArrays((points) => points.map(([x, y, z]) => [x, y + 1, z]));
    expect(left.points).toEqual([
      [1, 1, 0],
      [0, 1, 0]
    ]);

    left.repeat(2);
    expect(left.points).toEqual([
      [1, 1, 0],
      [0, 1, 0],
      [1, 1, 0],
      [0, 1, 0]
    ]);
  });

  it("adds renderer-neutral background rectangles and propagates z-index to families", () => {
    const square = new Square(1).setZIndex(4).addBackgroundRectangle("#111111", 0.25, 0.2);
    const pair = new Group(new Square(1), new Circle(0.5)).addBackgroundRectangleToSubmobjects("#222222", 0.5, 0.1);
    const nested = new Group(new Group(new Square(1)), new VMobject().setPoints([
      [0, 0, 0],
      [1, 0, 0]
    ])).addBackgroundRectangleToFamilyMembersWithPoints("#333333", 0.6, 0.05);

    square.setZIndexFamily(7);

    expect(square.backgroundRectangle).toBeDefined();
    expect(square.getBackgroundRectangle()).toBe(square.backgroundRectangle);
    expect(square.submobjects[0]).toBe(square.backgroundRectangle);
    expect(square.getFamily().every((mobject) => mobject.zIndex === 7)).toBe(true);
    expect(square.toRenderCommands().find((command) => command.type === "path" && command.fill === "#111111")).toMatchObject({ type: "path", opacity: 0.25 });
    expect(pair.submobjects.every((mobject) => mobject.getBackgroundRectangle())).toBe(true);
    expect(pair.toRenderCommands().filter((command) => command.type === "path" && command.fill === "#222222")).toHaveLength(2);
    expect(nested.familyMembersWithPoints().filter((mobject) => mobject.getBackgroundRectangle()).length).toBeGreaterThanOrEqual(2);
    expect(nested.toRenderCommands().filter((command) => command.type === "path" && command.fill === "#333333")).toHaveLength(2);
  });

  it("arranges children linearly and in grids", () => {
    const row = new Group(new Square(1), new Square(1), new Square(1)).arrange(RIGHT, 0.5);
    const alias = new Group(new Square(1), new Square(1)).arrangeSubmobjects(RIGHT, 0.25);
    const grid = new Group(new Square(1), new Square(1), new Square(1), new Square(1)).arrangeInGrid({ rows: 2, cols: 2, buff: [0.5, 0.25] });
    const snakeGrid = new Group(new Square(1), new Square(1), new Square(1), new Square(1)).arrange_in_grid({ rows: 2, cols: 2, row_buff: 0.75, col_buff: 0.25 });
    const columnFlow = new Group(new Square(1), new Square(1), new Square(1), new Square(1)).arrange_in_grid({ rows: 2, cols: 2, flow_order: "dr" });
    const leftUpFlow = new Group(new Square(1), new Square(1), new Square(1), new Square(1)).arrangeInGrid({ rows: 2, cols: 2, flowOrder: "lu" });
    const alignedCells = new Group(new Square(1), new Square(1)).arrange_in_grid({ rows: 1, cols: 2, col_widths: [2, 3], row_heights: [2], cell_alignment: [1, 1, 0], buff: 0 });
    const spaced = new Group(new Square(1).shift([-1, 0, 0]), new Square(1).shift([1, 0, 0])).spaceOutSubmobjects(2);

    expect(row.submobjects[1]!.getCenter()[0] - row.submobjects[0]!.getCenter()[0]).toBeCloseTo(1.5);
    expect(alias.submobjects[1]!.getCenter()[0] - alias.submobjects[0]!.getCenter()[0]).toBeCloseTo(1.25);
    expect(grid.submobjects[0]!.getCenter()[1]).toBeGreaterThan(grid.submobjects[2]!.getCenter()[1]);
    expect(grid.submobjects[1]!.getCenter()[0]).toBeGreaterThan(grid.submobjects[0]!.getCenter()[0]);
    expect(snakeGrid.submobjects[0]!.getCenter()[1] - snakeGrid.submobjects[2]!.getCenter()[1]).toBeCloseTo(1.75);
    expect(snakeGrid.submobjects[1]!.getCenter()[0] - snakeGrid.submobjects[0]!.getCenter()[0]).toBeCloseTo(1.25);
    expect(columnFlow.submobjects[1]!.getCenter()[1]).toBeLessThan(columnFlow.submobjects[0]!.getCenter()[1]);
    expect(columnFlow.submobjects[2]!.getCenter()[0]).toBeGreaterThan(columnFlow.submobjects[0]!.getCenter()[0]);
    expect(leftUpFlow.submobjects[0]!.getCenter()[0]).toBeGreaterThan(leftUpFlow.submobjects[1]!.getCenter()[0]);
    expect(leftUpFlow.submobjects[0]!.getCenter()[1]).toBeLessThan(leftUpFlow.submobjects[2]!.getCenter()[1]);
    expect(alignedCells.submobjects[0]!.getRight()[0]).toBeCloseTo(-1);
    expect(alignedCells.submobjects[1]!.getRight()[0]).toBeCloseTo(2);
    expect(alignedCells.submobjects[0]!.getTop()[1]).toBeCloseTo(0.5);
    expect(spaced.submobjects[0]!.getCenter()[0]).toBeCloseTo(-2);
    expect(spaced.submobjects[1]!.getCenter()[0]).toBeCloseTo(2);
  });

  it("places and aligns mobjects against frame edges and peers", () => {
    const square = new Square(1).toEdge(UP, 0.5);
    const circle = new Circle(0.5).nextTo(square, DOWN, 0.25, RIGHT);
    const peer = new Square(2).shift([2, -1, 0]);
    const offscreen = new Square(1).shift([10, 0, 0]);
    const aligned = new Square(1).moveTo(peer, RIGHT);
    const masked = new Square(1).moveTo(peer, [0, 0, 0], [1, 0, 0]);
    const borderAligned = new Square(1).alignOnBorder(UP, 0.5);
    const cornerAligned = new Square(1).alignOnBorder([1, 1, 0], 0.5);

    circle.alignTo(peer, RIGHT);

    expect(square.getTop()[1]).toBeCloseTo(3.5);
    expect(borderAligned.getTop()[1]).toBeCloseTo(3.5);
    expect(cornerAligned.getTop()[1]).toBeCloseTo(3.5);
    expect(cornerAligned.getRight()[0]).toBeCloseTo(6.6111111111);
    expect(circle.getRight()[0]).toBeCloseTo(peer.getRight()[0]);
    expect(aligned.getRight()[0]).toBeCloseTo(peer.getRight()[0]);
    expect(masked.getCenter()[0]).toBeCloseTo(peer.getCenter()[0]);
    expect(masked.getCenter()[1]).toBeCloseTo(0);
    expect(new Square(1).toCorner([1, 1, 0], 0.5).getTop()[1]).toBeCloseTo(3.5);
    expect(offscreen.isOffScreen()).toBe(true);
    expect(offscreen.shiftOntoScreen().isOffScreen()).toBe(false);
  });

  it("supports coordinate setters, sizing aliases, replacement, and surrounding", () => {
    const square = new Square(2).setX(3).setY(-1).setZ(2);
    const target = new Square(4).shift([-2, 1, 0]);
    const frame = new Square(1).surround(target, 0.5);
    const replacement = new Circle(1).replace(target);
    const stretched = new Square(1).replace(target, true);
    const propertySized = new Square(1);
    const setSized = new Square(1).set({ width: 5 });

    expect(square.getX()).toBeCloseTo(3);
    expect(square.getY()).toBeCloseTo(-1);
    expect(square.getZ()).toBeCloseTo(2);
    expect(square.setCoordinate(5, 0, RIGHT).getRight()[0]).toBeCloseTo(5);
    expect(square.getCoordinate(0, RIGHT)).toBeCloseTo(5);
    expect(new Square(1).matchCoordinate(target, 0).getX()).toBeCloseTo(target.getX());
    expect(new Square(1).matchX(target, RIGHT).getRight()[0]).toBeCloseTo(target.getRight()[0]);
    expect(new Square(1).matchY(target, UP).getTop()[1]).toBeCloseTo(target.getTop()[1]);
    expect(new Square(1).matchZ([0, 0, 4]).getZ()).toBeCloseTo(4);

    square.setWidth(3).setHeight(2, true).setDepth(0);
    expect(square.getWidth()).toBeCloseTo(3);
    expect(square.getHeight()).toBeCloseTo(2);
    propertySized.width = 4;
    expect(propertySized.width).toBeCloseTo(4);
    expect(propertySized.height).toBeCloseTo(4);
    expect(setSized.width).toBeCloseTo(5);
    expect(setSized.height).toBeCloseTo(5);
    expect(setSized.lengthOverDim(0)).toBeCloseTo(5);

    expect(frame.getWidth()).toBeCloseTo(target.getWidth() + 1);
    expect(frame.getHeight()).toBeCloseTo(target.getHeight() + 1);
    expect(frame.getCenter()).toEqual(target.getCenter());
    expect(replacement.getCenter()[0]).toBeCloseTo(target.getCenter()[0]);
    expect(replacement.getCenter()[1]).toBeCloseTo(target.getCenter()[1]);
    expect(stretched.getWidth()).toBeCloseTo(target.getWidth());
    expect(stretched.getHeight()).toBeCloseTo(target.getHeight());
    expect(target.getCorner([1, 1, 0])).toEqual(target.getCriticalPoint([1, 1, 0]));
  });

  it("supports Manim-style rescaling, flipping, and point transforms about a point", () => {
    const wide = new Square(2).rescaleToFit(6, 0);
    const tall = new Square(2).rescaleToFit(6, 1, true);
    const anchored = new Square(2).stretchAboutPoint(2, 0, [-1, 0, 0]);
    const flipped = new VMobject().setPoints([
      [1, 0, 0],
      [2, 0, 0]
    ]);
    const aroundOrigin = new Square(1).shift([1, 0, 0]).rotateAboutOrigin(Math.PI / 2);
    const movedPositionOnly = new Group(new Square(1).shift([1, 0, 0]), new Square(1).shift([3, 0, 0]));
    const reflectedAboutPoint = new VMobject().setPoints([
      [2, 0, 0],
      [3, 0, 0]
    ]);

    flipped.flip(UP, [0, 0, 0]);
    movedPositionOnly.applyFunctionToSubmobjectPositions(([x, y, z]) => [x, y + 2, z]);
    reflectedAboutPoint.applyPointsFunctionAboutPoint(([x, y, z]) => [-x, y, z], [1, 0, 0]);

    expect(wide.width).toBeCloseTo(6);
    expect(wide.height).toBeCloseTo(6);
    expect(tall.width).toBeCloseTo(2);
    expect(tall.height).toBeCloseTo(6);
    expect(anchored.getLeft()[0]).toBeCloseTo(-1);
    expect(anchored.width).toBeCloseTo(4);
    expect(flipped.getTransformedPoints()[0]?.[0]).toBeCloseTo(-1);
    expect(aroundOrigin.getCenter()[0]).toBeCloseTo(0);
    expect(aroundOrigin.getCenter()[1]).toBeCloseTo(1);
    expect(movedPositionOnly.submobjects[0]!.getCenter()[1]).toBeCloseTo(2);
    expect(movedPositionOnly.submobjects[0]!.width).toBeCloseTo(1);
    expect(reflectedAboutPoint.getTransformedPoints()[0]).toEqual([0, 0, 0]);
    expect(reflectedAboutPoint.getTransformedPoints()[1]).toEqual([-1, 0, 0]);
  });

  it("matches dimensions, centers, colors, and vector styles", () => {
    const source = new VMobject({ fill: "#123456", stroke: "#abcdef", strokeWidth: 7, opacity: 0.4 }).setPoints([
      [-2, -1, 0],
      [2, -1, 0],
      [2, 1, 0],
      [-2, 1, 0]
    ]);
    source.closed = true;
    const target = new VMobject().setPoints([
      [0, 0, 0],
      [1, 0, 0]
    ]);

    target.matchWidth(source).matchCenter(source).matchStyle(source);

    expect(target.getWidth()).toBeCloseTo(source.getWidth());
    expect(target.getCenter()).toEqual(source.getCenter());
    expect(target.fill).toBe("#123456");
    expect(target.stroke).toBe("#abcdef");
    expect(target.strokeWidth).toBe(7);
    expect(target.opacity).toBeCloseTo(0.4);
  });

  it("round-trips base mobject state and style snapshots", () => {
    const source = new Square(2)
      .moveTo([2, -1, 3])
      .scale([2, 1, 0.5])
      .rotate(Math.PI / 4)
      .set_color("#123456")
      .set_opacity(0.35)
      .set_z_index(8);
    const target = new Square(1);

    const state = source.get_mobject_state();
    target.set_mobject_state(state);

    expect(target.get_center()[0]).toBeCloseTo(source.get_center()[0]);
    expect(target.get_center()[1]).toBeCloseTo(source.get_center()[1]);
    expect(target.get_center()[2]).toBeCloseTo(source.get_center()[2]);
    expect(target.scaleFactors).toEqual(source.scaleFactors);
    expect(target.rotation).toBeCloseTo(source.rotation);
    expect(target.get_color()).toBe("#123456");
    expect(target.get_opacity()).toBeCloseTo(0.35);
    expect(target.get_z_index()).toBe(8);

    target.set_style({ color: "#abcdef", opacity: 0.8, zIndex: 3 });
    expect(target.get_style()).toMatchObject({ color: "#abcdef", opacity: 0.8, zIndex: 3 });

    target.copy_mobject_state(source);
    expect(target.get_center()[0]).toBeCloseTo(source.get_center()[0]);
    expect(target.get_center()[1]).toBeCloseTo(source.get_center()[1]);
    expect(target.get_center()[2]).toBeCloseTo(source.get_center()[2]);
    expect(target.get_style()).toMatchObject({ color: "#123456", opacity: 0.35, zIndex: 8 });
  });

  it("copies VMobject geometry through become and restore", () => {
    const start = new VMobject({ stroke: "#ffffff" }).setPoints([
      [0, 0, 0],
      [1, 0, 0]
    ]);
    const end = new VMobject({ fill: "#ff0000", stroke: "#00ff00", strokeWidth: 2 }).setPoints([
      [0, 0, 0],
      [0, 2, 0],
      [2, 2, 0]
    ]);
    end.closed = true;

    start.saveState().become(end).shift([1, 0, 0]);

    expect(start.points).toEqual(end.points);
    expect(start.closed).toBe(true);
    expect(start.fill).toBe("#ff0000");

    start.restore();

    expect(start.points).toEqual([
      [0, 0, 0],
      [1, 0, 0]
    ]);
    expect(start.closed).toBe(false);
  });

  it("exposes common Python-Manim snake_case mobject aliases", () => {
    const child = new Square(1).set_name("child");
    const group = new Group().add(child);
    const peer = new Square(2).shift([3, 1, 0]).set_color("#123456");
    const path = new VMobject().setPoints([
      [0, 0, 0],
      [1, 0, 0]
    ]);

    group.add_to_back(new Circle(0.5).set_name("back"));
    expect(group.get_submobjects().map((mobject) => mobject.get_name())).toEqual(["back", "child"]);
    expect(group.get_by_name("child")).toBe(child);
    expect(group.get_family()).toHaveLength(3);
    expect(group.get_family_without_self()).toHaveLength(2);

    child.move_to([1, 1, 0]).next_to(peer, RIGHT, 0.25).align_to(peer, UP);
    expect(child.get_top()[1]).toBeCloseTo(peer.get_top()[1]);
    child.match_center(peer).match_x(peer).match_y(peer).match_z([0, 0, 2]);
    expect(child.get_center()[0]).toBeCloseTo(peer.get_center()[0]);
    expect(child.get_z()).toBeCloseTo(2);

    child.set_width(3).set_height(2, true).set_opacity(0.4).set_z_index(5);
    expect(child.get_width()).toBeCloseTo(3);
    expect(child.get_height()).toBeCloseTo(2);
    expect(child.get_opacity()).toBeCloseTo(0.4);
    expect(child.get_z_index()).toBe(5);

    child.set_color("#abcdef").fade_to("#000000", 0.5).add_background_rectangle("#111111");
    expect(child.get_color()).toBe("#566778");
    expect(child.get_background_rectangle()).toBeDefined();

    path.reverse_points().repeat(2).apply_over_attr_arrays((points) => points.map(([x, y, z]) => [x, y + 1, z]));
    expect(path.get_num_points()).toBe(4);
    expect(path.has_points()).toBe(true);
    expect(path.get_points()[0]).toEqual([1, 1, 0]);
    expect(path.get_all_points().length).toBe(4);

    const target = child.generate_target().shift(RIGHT);
    expect(child.get_target()).toBe(target);
    child.save_state().shift(RIGHT).restore();
    expect(child.get_center()[0]).toBeCloseTo(peer.get_center()[0]);
    expect(child.get_center()[1]).toBeCloseTo(peer.get_center()[1]);
    expect(child.get_center()[2]).toBeCloseTo(2);

    expect(new Square(1).to_edge(UP, 0.5).get_top()[1]).toBeCloseTo(3.5);
    expect(new Square(1).to_corner([1, 1, 0], 0.5).get_right()[0]).toBeCloseTo(6.6111111111);
  });
});
