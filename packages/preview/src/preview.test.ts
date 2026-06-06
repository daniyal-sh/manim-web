import { describe, expect, it, vi } from "vitest";
import { Scene, Square } from "@manim-web/core";
import { createPreviewControls, PreviewController } from "./index.js";

describe("PreviewController controls", () => {
  it("supports seek, step, speed, toggle, and state callbacks", () => {
    vi.stubGlobal("requestAnimationFrame", vi.fn(() => 1));
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    const scene = new Scene({ frameRate: 10 }).add(new Square()).wait(1);
    const renderer = {
      render: vi.fn(),
      mount: vi.fn(),
      destroy: vi.fn()
    };
    const onFrame = vi.fn();
    const controller = new PreviewController(scene, renderer as any, { autoplay: false, onFrame });

    controller.seek(0.5);
    controller.step(1);
    controller.setSpeed(2);
    controller.toggle();
    controller.toggle();

    expect(renderer.render).toHaveBeenCalled();
    expect(controller.getState()).toMatchObject({ duration: 1, speed: 2 });
    expect(onFrame).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("supports frame and section navigation with subscriptions and snake_case aliases", () => {
    const scene = new Scene({ frameRate: 10 })
      .nextSection("intro")
      .add(new Square())
      .wait(1)
      .nextSection("main")
      .wait(1);
    const renderer = {
      render: vi.fn(),
      mount: vi.fn(),
      destroy: vi.fn()
    };
    const listener = vi.fn();
    const controller = new PreviewController(scene, renderer as any, { autoplay: false });
    const unsubscribe = controller.on_frame(listener);

    controller.seek_to_frame(5);
    expect(controller.get_state()).toMatchObject({ time: 0.5, frameIndex: 5, frameCount: 20, section: "intro" });
    expect(controller.time_to_frame_index(0.5)).toBe(5);
    expect(controller.frame_index_to_time(5)).toBe(0.5);
    expect(controller.get_active_range()).toEqual({ start: 0, end: 2 });
    expect(controller.get_range_frame_count()).toBe(20);
    expect(controller.get_range_frame_time(5)).toBe(0.5);
    expect(controller.get_range_frame_times({ start: 0.5, end: 0.8 })).toEqual([0.5, 0.6, 0.7]);

    controller.next_frame();
    expect(controller.current_frame_index).toBe(6);

    controller.jump_to_section("main");
    expect(controller.get_current_section()).toBe("main");
    expect(controller.get_current_section_object()?.name).toBe("main");
    expect(controller.get_state().time).toBe(1);

    controller.previous_section();
    expect(controller.get_current_section()).toBe("intro");

    controller.next_section();
    expect(controller.get_current_section()).toBe("main");

    controller.set_loop(true);
    controller.set_speed(0.5);
    expect(controller.get_state()).toMatchObject({ loop: true, speed: 0.5 });
    expect(controller.get_loop()).toBe(true);
    expect(controller.get_speed()).toBe(0.5);
    expect(controller.is_paused()).toBe(true);

    unsubscribe();
    const calls = listener.mock.calls.length;
    controller.step_frames(1);
    expect(listener).toHaveBeenCalledTimes(calls);
  });

  it("exposes copied section metadata and section playback ranges", () => {
    const scene = new Scene({ frameRate: 10 })
      .nextSection("intro")
      .add(new Square())
      .wait(1)
      .nextSection("main", { section_type: "presentation.normal" })
      .wait(2)
      .nextSection("outro")
      .wait(1);
    const renderer = {
      render: vi.fn(),
      mount: vi.fn(),
      destroy: vi.fn()
    };
    const controller = new PreviewController(scene, renderer as any, { autoplay: false });

    expect(controller.get_section_names()).toEqual(["intro", "main", "outro"]);
    expect(controller.get_sections().map((section) => section.name)).toEqual(["intro", "main", "outro"]);
    expect(controller.get_section_range("main")).toMatchObject({
      index: 1,
      start: 1,
      end: 3,
      duration: 2
    });
    expect(controller.get_section_range("main")?.section.type_).toBe("presentation.normal");
    expect(controller.get_section_ranges().map((range) => [range.section.name, range.start, range.end])).toEqual([
      ["intro", 0, 1],
      ["main", 1, 3],
      ["outro", 3, 4]
    ]);
    expect(controller.get_section_at_time(2)?.name).toBe("main");

    controller.set_section_playback_range("main");
    expect(controller.get_playback_range()).toEqual({ start: 1, end: 3 });
    controller.seek(0);
    expect(controller.get_state()).toMatchObject({ time: 1, section: "main", range: { start: 1, end: 3 } });

    const section = controller.getCurrentSectionObject()!;
    const range = controller.getSectionRange("main")!;
    section.name = "mutated";
    range.section.name = "also-mutated";

    expect(scene.sections[1]?.name).toBe("main");
  });

  it("supports playback ranges and timeline markers", () => {
    const scene = new Scene({ frameRate: 10 })
      .nextSection("intro")
      .add(new Square())
      .wait(1)
      .nextSection("main")
      .wait(1);
    const renderer = {
      render: vi.fn(),
      mount: vi.fn(),
      destroy: vi.fn()
    };
    const controller = new PreviewController(scene, renderer as any, { autoplay: false, range: { start: 0.5, end: 1.5 } });

    expect(controller.get_playback_range()).toEqual({ start: 0.5, end: 1.5 });
    expect(controller.get_active_range()).toEqual({ start: 0.5, end: 1.5 });
    expect(controller.get_range_frame_count()).toBe(10);
    expect(controller.get_range_frame_time(2)).toBe(0.7);
    controller.seek(0);
    expect(controller.get_state().time).toBe(0.5);
    controller.seek_to_range_frame(3);
    expect(controller.get_state().time).toBe(0.8);

    controller.add_marker("middle", 1);
    controller.addMarker("late", 1.75);
    expect(controller.get_markers()).toEqual([
      { name: "middle", time: 1 },
      { name: "late", time: 1.75 }
    ]);

    controller.jump_to_marker("middle");
    expect(controller.get_state()).toMatchObject({ time: 1, marker: "middle", range: { start: 0.5, end: 1.5 } });

    controller.next_marker();
    expect(controller.get_state().time).toBe(1.75);
    controller.previous_marker();
    expect(controller.get_state().time).toBe(1);

    controller.remove_marker("middle");
    expect(controller.getMarkers()).toEqual([{ name: "late", time: 1.75 }]);

    controller.clear_playback_range();
    controller.seek(0);
    expect(controller.get_state().time).toBe(0);
    expect(controller.get_state().range).toBeUndefined();
  });

  it("creates section-aware DOM controls", () => {
    const scene = new Scene({ frameRate: 10 })
      .nextSection("intro")
      .add(new Square())
      .wait(1)
      .nextSection("main")
      .wait(1);
    const renderer = {
      render: vi.fn(),
      mount: vi.fn(),
      destroy: vi.fn()
    };
    const controller = new PreviewController(scene, renderer as any, { autoplay: false });
    const created: FakeElement[] = [];
    const documentStub = {
      createElement: vi.fn((tag: string) => {
        const element = new FakeElement(tag);
        created.push(element);
        return element;
      })
    };
    const target = new FakeElement("div");

    vi.stubGlobal("document", documentStub);
    const root = createPreviewControls(controller, target as any);

    const sectionSelect = created.find((element) => element.tag === "select" && element.children.some((child) => child.textContent === "intro"))!;
    const sectionRange = created.find((element) => element.tag === "input" && element.type === "checkbox" && element.parent?.children.includes(" Section"))!;
    const nextSectionButton = created.find((element) => element.textContent === ">>")!;

    expect(root).toBe(target.children[0]);
    expect(sectionSelect.children.map((child) => child.textContent)).toEqual(["intro", "main"]);

    sectionSelect.value = "1";
    sectionSelect.dispatch("change");
    expect(controller.get_state()).toMatchObject({ time: 1, section: "main" });

    sectionRange.checked = true;
    sectionRange.dispatch("change");
    expect(controller.get_playback_range()).toEqual({ start: 1, end: 2 });

    controller.seek(1);
    nextSectionButton.dispatch("click");
    expect(controller.get_state().time).toBe(2);

    vi.unstubAllGlobals();
  });
});

class FakeElement {
  readonly style: Record<string, string> = {};
  readonly children: Array<FakeElement | string> = [];
  readonly listeners = new Map<string, Array<() => void>>();
  parent: FakeElement | undefined;
  type = "";
  textContent = "";
  title = "";
  value = "";
  checked = false;
  min = "";
  max = "";
  step = "";

  constructor(readonly tag: string) {}

  append(...children: Array<FakeElement | string>): void {
    for (const child of children) {
      if (child instanceof FakeElement) child.parent = this;
      this.children.push(child);
    }
  }

  addEventListener(type: string, listener: () => void): void {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }

  dispatch(type: string): void {
    for (const listener of this.listeners.get(type) ?? []) listener();
  }
}
