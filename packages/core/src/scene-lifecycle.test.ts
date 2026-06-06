import { describe, expect, it } from "vitest";
import { Circle, Scene, Square, VGroup } from "./index.js";

describe("Scene lifecycle and restructuring", () => {
  it("runs setup, construct, and teardown in order through render", () => {
    const events: string[] = [];
    class LifecycleScene extends Scene {
      override setup(): void {
        events.push("setup");
      }

      override construct(): void {
        events.push("construct");
        this.add(new Circle());
      }

      override tearDown(): void {
        events.push("teardown");
      }
    }

    const scene = new LifecycleScene().render();

    expect(events).toEqual(["setup", "construct", "teardown"]);
    expect(scene.mobjects).toHaveLength(1);
  });

  it("routes renderTimeline through the browser-native lifecycle", () => {
    let setup = false;
    let teardown = false;
    class LifecycleScene extends Scene {
      override setup(): void {
        setup = true;
      }

      override tearDown(): void {
        teardown = true;
      }
    }

    new LifecycleScene().renderTimeline();
    expect(setup).toBe(true);
    expect(teardown).toBe(true);
  });

  it("removes nested family members while preserving their parent", () => {
    const left = new Circle().shift([-1, 0, 0]);
    const right = new Square().shift([1, 0, 0]);
    const group = new VGroup(left, right);
    const scene = new Scene().add(group);

    scene.remove(left);

    expect(scene.mobjects).toEqual([group]);
    expect(group.submobjects).toEqual([right]);
    expect(scene.is_in_scene(left)).toBe(false);
    expect(scene.is_in_scene(right)).toBe(true);
  });

  it("exposes explicit restructuring for alternate mobject lists", () => {
    const first = new Circle();
    const second = new Square();
    const items = [first, second];
    const scene = new Scene();

    expect(scene.restructure_mobjects([first], items)).toEqual([second]);
  });
});
