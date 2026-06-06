import { describe, expect, it } from "vitest";
import { Circle, Group, Square, VDict } from "./index.js";

describe("group collection ergonomics", () => {
  it("indexes, slices, maps, and filters submobjects", () => {
    const a = new Square(1).shift([-2, 0, 0]);
    const b = new Square(1);
    const c = new Square(1).shift([2, 0, 0]);
    const group = new Group(a, b, c);

    expect(group.length).toBe(3);
    expect(group.at(0)).toBe(a);
    expect(group.at(-1)).toBe(c);
    expect(group.first()).toBe(a);
    expect(group.last()).toBe(c);
    expect(group.slice(1).submobjects).toEqual([b, c]);
    expect(group.mapSubmobjects((mobject) => mobject.getCenter()[0])).toEqual([-2, 0, 2]);
    expect(group.filterSubmobjects((mobject) => mobject.getCenter()[0] >= 0).submobjects).toEqual([b, c]);
  });

  it("sorts, reverses, shuffles, and repeats submobjects", () => {
    const a = new Square(1).shift([2, 0, 0]);
    const b = new Square(1).shift([-2, 0, 0]);
    const c = new Square(1);
    const group = new Group(a, b, c);

    group.sortSubmobjects();
    expect(group.submobjects).toEqual([b, c, a]);

    group.reverseSubmobjects();
    expect(group.submobjects).toEqual([a, c, b]);

    group.shuffleSubmobjects(() => 0);
    expect(group.submobjects).toEqual([c, b, a]);

    group.repeatSubmobjects(2);
    expect(group.length).toBe(6);
  });

  it("arranges by row and column helpers", () => {
    const rowed = new Group(new Square(1), new Square(1), new Square(1), new Square(1)).arrangeInRows(2, 0.5);
    const columned = new Group(new Square(1), new Square(1), new Square(1), new Square(1)).arrangeInColumns(2, 0.5);

    expect(rowed.submobjects[0]!.getCenter()[1]).toBeGreaterThan(rowed.submobjects[2]!.getCenter()[1]);
    expect(columned.submobjects[0]!.getCenter()[0]).toBeLessThan(columned.submobjects[1]!.getCenter()[0]);
  });

  it("stores keyed mobjects with VDict helpers", () => {
    const left = new Square(1).shift([-1, 0, 0]);
    const right = new Circle(0.5).shift([1, 0, 0]);
    const dict = new VDict({ left, right });

    expect(dict.keys()).toEqual(["left", "right"]);
    expect(dict.getKeys()).toEqual(["left", "right"]);
    expect(dict.get_key_count()).toBe(2);
    expect(dict.values()).toEqual([left, right]);
    expect(dict.get_values()).toEqual([left, right]);
    expect(dict.items()).toEqual([["left", left], ["right", right]]);
    expect(dict.get_items()).toEqual([["left", left], ["right", right]]);
    expect(dict.get_item("left")).toBe(left);
    expect(dict.has_key("right")).toBe(true);
    expect(dict.contains_key("left")).toBe(true);
    expect(dict.key_of(right)).toBe("right");
    expect(dict.index_of_key("right")).toBe(1);
    expect(dict.get_or_default("missing", right)).toBe(right);
    expect(dict.get_submob_dict().left).toBe(left);

    const replacement = new Square(2);
    const center = new Square(0.25);
    dict.set_item("left", replacement).add_entry("center", center);

    expect(dict.get("left")).toBe(replacement);
    expect(dict.submobjects).not.toContain(left);
    expect(dict.keys()).toEqual(["left", "right", "center"]);

    expect(dict.pop("center")).toBe(center);
    expect(dict.hasKey("center")).toBe(false);
    dict.update_entries([["center", center]]);
    expect(dict.getItem("center")).toBe(center);

    dict.remove(center);
    expect(dict.hasKey("center")).toBe(false);

    expect(dict.delete("right")).toBe(true);
    expect(dict.delete("right")).toBe(false);
    expect(dict.hasKey("right")).toBe(false);
    expect(dict.submobjects).not.toContain(right);

    const clone = dict.copy();
    expect(clone.keys()).toEqual(dict.keys());
    expect(clone.getItem("left")).not.toBe(replacement);
    expect(clone.getItem("left")?.getBoundingBox().width).toBeCloseTo(replacement.getBoundingBox().width);

    dict.clear_entries();
    expect(dict.getKeyCount()).toBe(0);
    expect(dict.submobjects).toHaveLength(0);
  });
});
