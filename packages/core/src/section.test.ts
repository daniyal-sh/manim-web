import { describe, expect, it } from "vitest";
import { DefaultSectionType, Scene, Section } from "./index.js";

describe("segmented scene API", () => {
  it("provides Manim-compatible Section metadata and partial-file helpers", () => {
    const section = new Section("presentation.loop", "loop.mp4", "Loop", true);
    section.partial_movie_files.push("a.mp4", null, "b.mp4");

    expect(section.type_).toBe("presentation.loop");
    expect(section.video).toBe("loop.mp4");
    expect(section.skip_animations).toBe(true);
    expect(section.is_empty()).toBe(false);
    expect(section.get_clean_partial_movie_files()).toEqual(["a.mp4", "b.mp4"]);
    expect(section.get_dict({ duration: 2 })).toEqual({
      name: "Loop",
      type: "presentation.loop",
      video: "loop.mp4",
      duration: 2
    });
  });

  it("integrates typed Section instances with Scene while preserving lean manifests", () => {
    const scene = new Scene()
      .next_section("intro", "presentation.normal", false)
      .wait(1)
      .nextSection("loop", { section_type: "presentation.loop", skip_animations: true, video: "loop.webm" });

    expect(scene.sections.every((section) => section instanceof Section)).toBe(true);
    expect(scene.sections[0]?.type_).toBe("presentation.normal");
    expect(scene.sections[1]?.type_).toBe("presentation.loop");
    expect(scene.sections[1]?.video).toBe("loop.webm");
    expect(scene.get_sections(true)[1]?.end).toBe(1);
    expect(JSON.parse(JSON.stringify(scene.sections[0]))).toEqual({
      name: "intro",
      start: 0,
      end: 1,
      skipAnimations: false
    });
    expect(DefaultSectionType.NORMAL).toBe("default.normal");
  });
});
