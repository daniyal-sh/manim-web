import { describe, expect, it } from "vitest";
import { Scene, Square } from "@manim-web/core";
import {
  collectFrames,
  collectFrameSamples,
  collectNamedFrameSamples,
  collectPngSequence,
  collectRangedSections,
  collectRangedSoundCues,
  collectRangedSubcaptions,
  collectSectionExports,
  collectSectionRanges,
  exportCueManifest,
  exportCueManifestJson,
  exportFrameSequenceManifest,
  exportFrameSequenceManifestJson,
  exportManifest,
  exportManifestJson,
  exportSectionsVtt,
  exportSubcaptionsSrt,
  exportSubcaptionsVtt,
  frameFilename,
  iterFrames,
  normalizeFrameRange,
  SceneFileWriter
} from "./index.js";

describe("export helpers", () => {
  it("collects deterministic frame data and scene manifest cues", () => {
    const scene = new Scene({ frameRate: 10 })
      .nextSection("intro")
      .add(new Square())
      .addSound("tick.wav")
      .addSubcaption("hello", 1)
      .wait(1);

    expect(collectFrames(scene)).toHaveLength(10);
    expect(exportManifest(scene)).toMatchObject({
      frameRate: 10,
      duration: 1,
      frameCount: 10,
      sections: [{ name: "intro", start: 0, skipAnimations: false }],
      range: { start: 0, end: 1 }
    });
  });

  it("iterates ranged frames and trims timeline cues", () => {
    const scene = new Scene({ frameRate: 4 })
      .nextSection("intro")
      .add(new Square())
      .addSound("a.wav")
      .addSubcaption("first", 1)
      .wait(1)
      .nextSection("main")
      .addSound("b.wav")
      .addSubcaption("second", 1)
      .wait(1);
    const frames = [...iterFrames(scene, { start: 0.5, end: 1.5, frameRate: 2 })];
    const samples = collectFrameSamples(scene, { start: 0.5, end: 1.5, frameRate: 2 });
    const namedSamples = collectNamedFrameSamples(scene, { start: 0.5, end: 1.5, frameRate: 2, prefix: "shot", pad: 3, extension: ".png" });
    const sequenceManifest = exportFrameSequenceManifest(scene, { start: 0.5, end: 1.5, frameRate: 2, prefix: "shot", pad: 3 });
    const sequenceManifestJson = exportFrameSequenceManifestJson(scene, { start: 0.5, end: 1.5, frameRate: 2, prefix: "shot", pad: 3, pretty: true });
    const manifest = exportManifest(scene, { start: 0.5, end: 1.5, frameRate: 2 });

    expect(frames.map((frame) => frame.time)).toEqual([0.5, 1]);
    expect(samples).toEqual([{ index: 0, time: 0.5 }, { index: 1, time: 1 }]);
    expect(namedSamples).toEqual([
      { index: 0, time: 0.5, filename: "shot-000.png" },
      { index: 1, time: 1, filename: "shot-001.png" }
    ]);
    expect(sequenceManifest).toEqual({
      range: { start: 0.5, end: 1.5, frameRate: 2, duration: 1, frameCount: 2 },
      frames: namedSamples
    });
    expect(JSON.parse(sequenceManifestJson).frames[0]).toMatchObject({ filename: "shot-000.png" });
    expect(sequenceManifestJson).toContain("\n  \"range\"");
    expect(manifest.frameCount).toBe(2);
    expect(manifest.sections.map((section) => section.name)).toEqual(["intro", "main"]);
    expect(manifest.sounds).toEqual([{ src: "b.wav", time: 0.5, gain: 1 }]);
    expect(manifest.subcaptions).toEqual([
      { text: "first", start: 0, duration: 0.5 },
      { text: "second", start: 0.5, duration: 0.5 }
    ]);
  });

  it("normalizes export ranges and creates JSON manifests and section exports", () => {
    const scene = new Scene({ frameRate: 4, width: 20, height: 10 })
      .nextSection("intro")
      .add(new Square())
      .wait(1)
      .nextSection("main")
      .wait(1);
    const range = normalizeFrameRange(scene, { start: -1, end: 99, frameRate: 2 });
    const manifestJson = exportManifestJson(scene, { start: 0, end: 1, pretty: true });
    const sections = collectSectionExports(scene, { frameRate: 2 });

    expect(range).toEqual({ start: 0, end: 2, frameRate: 2, duration: 2, frameCount: 4 });
    expect(JSON.parse(manifestJson)).toMatchObject({ width: 20, height: 10, frameRate: 4, frameCount: 4 });
    expect(manifestJson).toContain("\n  \"width\"");
    expect(sections.map((section) => section.name)).toEqual(["intro", "main"]);
    expect(sections.map((section) => section.frames.length)).toEqual([2, 2]);
  });

  it("collects finalized section export ranges and copied section metadata", () => {
    const scene = new Scene({ frameRate: 4 })
      .nextSection("intro")
      .wait(1)
      .nextSection("main", { sectionType: "presentation.normal" })
      .wait(2)
      .nextSection("outro")
      .wait(1);

    const ranges = collectSectionRanges(scene, { start: 0.5, end: 3.25, frameRate: 2 });
    const exports = collectSectionExports(scene, { start: 0.5, end: 3.25, frameRate: 2 });

    expect(ranges.map((range) => ({
      name: range.section.name,
      index: range.index,
      start: range.start,
      end: range.end,
      duration: range.duration
    }))).toEqual([
      { name: "intro", index: 0, start: 0.5, end: 1, duration: 0.5 },
      { name: "main", index: 1, start: 1, end: 3, duration: 2 },
      { name: "outro", index: 2, start: 3, end: 3.25, duration: 0.25 }
    ]);
    expect(exports.map((sectionExport) => ({
      name: sectionExport.name,
      type: sectionExport.section.type_,
      range: sectionExport.range,
      frames: sectionExport.frames.length
    }))).toEqual([
      { name: "intro", type: "default.normal", range: { start: 0.5, end: 1 }, frames: 1 },
      { name: "main", type: "presentation.normal", range: { start: 1, end: 3 }, frames: 4 },
      { name: "outro", type: "default.normal", range: { start: 3, end: 3.25 }, frames: 1 }
    ]);

    ranges[1]!.section.name = "mutated";
    exports[1]!.section.name = "also-mutated";

    expect(scene.sections[1]?.name).toBe("main");
  });

  it("exports webvtt subcaptions and png sequence metadata", async () => {
    const scene = new Scene({ frameRate: 2, width: 10, height: 10 }).add(new Square()).addSubcaption("hello", 0.5).wait(1);
    const renderer = {
      render: async () => ({
        width: 10,
        height: 10,
        toBlob: (callback: (blob: Blob | null) => void) => callback(new Blob(["png"], { type: "image/png" }))
      } as HTMLCanvasElement)
    };

    const sequence = await collectPngSequence(scene, renderer, { prefix: "shot", pad: 3, extension: ".png" });

    expect(exportSubcaptionsVtt(scene)).toContain("00:00:00.000 --> 00:00:00.500");
    expect(sequence.map((frame) => frame.filename)).toEqual(["shot-000.png", "shot-001.png"]);
    expect(frameFilename(7, { prefix: "frame", pad: 4, extension: ".jpg" })).toBe("frame-0007.jpg");
    expect(sequence[0]?.blob.type).toBe("image/png");
  });

  it("exports trimmed cue manifests, SRT subtitles, and section chapters", () => {
    const scene = new Scene({ frameRate: 4 })
      .nextSection("intro")
      .addSound("intro.wav")
      .addSubcaption("hello", 1)
      .wait(1)
      .nextSection("main")
      .addSound("main.wav", { timeOffset: 0.25, gain: 0.25 })
      .addSubcaption("world", { duration: 1, offset: 0.25 })
      .wait(1);
    const cueManifest = exportCueManifest(scene, { start: 0.5, end: 1.75 });
    const cueManifestJson = exportCueManifestJson(scene, { start: 0.5, end: 1.75, pretty: true });
    const srt = exportSubcaptionsSrt(scene, { start: 0.5, end: 1.75 });
    const chapters = exportSectionsVtt(scene, { start: 0.5, end: 1.75 });

    expect(cueManifest.range).toEqual({ start: 0.5, end: 1.75 });
    expect(cueManifest.sounds).toEqual([{ src: "main.wav", time: 0.75, gain: 0.25 }]);
    expect(cueManifest.subcaptions).toEqual([
      { text: "hello", start: 0, duration: 0.5 },
      { text: "world", start: 0.75, duration: 0.5 }
    ]);
    expect(JSON.parse(cueManifestJson)).toMatchObject({ sounds: [{ src: "main.wav" }] });
    expect(srt).toContain("00:00:00,750 --> 00:00:01,250");
    expect(chapters).toContain("Kind: chapters");
    expect(chapters).toContain("00:00:00.500 --> 00:00:01.250\nmain");
  });

  it("exposes public ranged section and cue collectors", () => {
    const scene = new Scene({ frameRate: 4 })
      .nextSection("intro")
      .addSound("intro.wav")
      .addSubcaption("intro caption", 1)
      .wait(1)
      .nextSection("main")
      .addSound("main.wav", { timeOffset: 0.5, gain: 0.5 })
      .addSubcaption("main caption", { duration: 2, offset: 0.25 })
      .wait(2);

    const sections = collectRangedSections(scene, 0.5, 2);
    const sounds = collectRangedSoundCues(scene, 0.5, 2);
    const subcaptions = collectRangedSubcaptions(scene, 0.5, 2);

    expect(sections.map((section) => ({ name: section.name, start: section.start, end: section.end }))).toEqual([
      { name: "intro", start: 0, end: 0.5 },
      { name: "main", start: 0.5, end: 1.5 }
    ]);
    expect(sounds).toEqual([{ src: "main.wav", time: 1, gain: 0.5 }]);
    expect(subcaptions).toEqual([
      { text: "intro caption", start: 0, duration: 0.5 },
      { text: "main caption", start: 0.75, duration: 0.75 }
    ]);

    sections[1]!.name = "mutated";
    sounds[0]!.src = "mutated.wav";
    subcaptions[0]!.text = "mutated";

    expect(scene.sections[1]?.name).toBe("main");
    expect(scene.sounds[1]?.src).toBe("main.wav");
    expect(scene.subcaptions[0]?.text).toBe("intro caption");
  });

  it("coordinates browser-native scene output through SceneFileWriter", async () => {
    const scene = new Scene({ frameRate: 2, width: 10, height: 10 })
      .add(new Square())
      .addSubcaption("hello", 0.5)
      .wait(1);
    const renderer = {
      render: async () => ({
        width: 10,
        height: 10,
        toBlob: (callback: (blob: Blob | null) => void) => callback(new Blob(["png"], { type: "image/png" }))
      } as HTMLCanvasElement)
    };
    const writer = new SceneFileWriter(scene, "Demo", { renderer });
    writer
      .begin_animation()
      .write_frame(scene.frameAt(0), 2)
      .end_animation("intro")
      .next_section("main", "presentation.loop", true)
      .add_sound("tick.wav", 0.25, 0.5);

    expect(writer.sections[0]?.name).toBe("autocreated");
    expect(writer.sections[0]?.get_clean_partial_movie_files()).toEqual(["intro.mp4"]);
    expect(writer.sections[1]?.type_).toBe("presentation.loop");
    expect(writer.sections[1]?.video).toBe("Demo_1.mp4");
    expect(writer.is_already_cached("intro")).toBe(true);
    expect(writer.write_subcaption_file()).toContain("hello");
    expect((await writer.save_image()).type).toBe("image/png");

    const result = await writer.finish();
    expect(result.frames).toHaveLength(2);
    expect(result.manifest.frameCount).toBe(2);
    expect(result.sections.map((section) => section.name)).toEqual(["autocreated", "main"]);
    expect(result.video).toBeUndefined();
  });
});
