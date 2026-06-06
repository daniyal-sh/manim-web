import { describe, expect, it } from "vitest";
import {
  BraceBetweenPoints,
  Circumscribe,
  Flash,
  GrowFromCenter,
  Indicate,
  NumberPlane,
  ReplacementTransform,
  Scene,
  StreamLines,
  Square,
  SVGMobject,
  TracedPath,
  VectorField,
  VMobject,
    AnimatedStreamLines,
    ArrowVectorField,
  Wiggle,
  alwaysRedraw
} from "./index.js";

describe("scene metadata parity", () => {
  it("records sections, sounds, and subcaptions", () => {
    const scene = new Scene();

    scene
      .nextSection("intro")
      .add_sound("click.wav", { gain: 0.5, time_offset: 0.25 })
      .add_subcaption("hello", { duration: 2, offset: 0.5 })
      .wait(1)
      .next_section("main", { skip_animations: true });

    expect(scene.sections).toEqual([
      { name: "intro", start: 0, end: 1, skipAnimations: false },
      { name: "main", start: 1, skipAnimations: true }
    ]);
    expect(scene.getCurrentSection()).toEqual({ name: "main", start: 1, skipAnimations: true });
    expect(scene.get_current_section()).toEqual({ name: "main", start: 1, skipAnimations: true });
    expect(scene.getSections(true)).toEqual([
      { name: "intro", start: 0, end: 1, skipAnimations: false },
      { name: "main", start: 1, end: 1, skipAnimations: true }
    ]);
    expect(scene.get_sections(true)).toEqual([
      { name: "intro", start: 0, end: 1, skipAnimations: false },
      { name: "main", start: 1, end: 1, skipAnimations: true }
    ]);
    expect(scene.sounds).toEqual([{ src: "click.wav", time: 0.25, gain: 0.5 }]);
    expect(scene.getSoundCues()).toEqual([{ src: "click.wav", time: 0.25, gain: 0.5 }]);
    expect(scene.get_sound_cues()).toEqual([{ src: "click.wav", time: 0.25, gain: 0.5 }]);
    expect(scene.subcaptions).toEqual([{ text: "hello", start: 0.5, duration: 2 }]);
    expect(scene.getSubcaptions()).toEqual([{ text: "hello", start: 0.5, duration: 2 }]);
    expect(scene.get_subcaptions()).toEqual([{ text: "hello", start: 0.5, duration: 2 }]);
  });

  it("exposes scene runtime and configuration helpers", () => {
    const scene = new Scene({ frameRate: 24, width: 100, height: 50, background: "#111111" });

    scene.wait(2).set_frame_rate(12).set_resolution(200, 100).set_background("#222222").add_subcaption("later", { duration: 3, offset: 0.5 });

    expect(scene.getDuration()).toBe(2);
    expect(scene.get_duration()).toBe(2);
    expect(scene.getTime()).toBe(0);
    expect(scene.get_time()).toBe(0);
    expect(scene.getFrameRate()).toBe(12);
    expect(scene.get_frame_rate()).toBe(12);
    expect(scene.time_to_frame_index(1.25)).toBe(15);
    expect(scene.frame_index_to_time(15)).toBe(1.25);
    expect(scene.get_frame_count()).toBe(24);
    expect(scene.getResolution()).toEqual([200, 100]);
    expect(scene.get_resolution()).toEqual([200, 100]);
    expect(scene.getBackground()).toBe("#222222");
    expect(scene.get_background()).toBe("#222222");
    expect(scene.getSubcaptions()).toEqual([{ text: "later", start: 2.5, duration: 3 }]);
    expect(scene.frame_at(1).commands).toEqual(scene.frameAt(1).commands);
    expect(scene.current_frame().background).toBe("#222222");

    scene.clear_frame_cache().clear_subcaptions().add_sound("a.wav").clear_sounds();

    expect(scene.getSubcaptions()).toHaveLength(0);
    expect(scene.get_subcaptions()).toHaveLength(0);
    expect(scene.getSoundCues()).toHaveLength(0);
    expect(scene.get_sound_cues()).toHaveLength(0);
  });

  it("exposes Manim-style scene compilation, movement, updater, and pause helpers", () => {
    const moving = new Square();
    const stationary = new Square().shift([3, 0, 0]);
    const scene = new Scene().add(moving, stationary);
    const animations = scene.compile_animations(moving.animate.shift([1, 0, 0]), { run_time: 2 });
    const [movingFamily, staticFamily] = scene.get_moving_and_static_mobjects(animations);

    expect(scene.get_attrs("frameRate", "background")).toEqual([60, "#000000"]);
    expect(scene.get_run_time(animations)).toBe(2);
    expect(movingFamily).toContain(moving);
    expect(staticFamily).toContain(stationary);
    expect(scene.should_mobjects_update(animations)).toBe(false);

    let elapsed = 0;
    stationary.addUpdater((_mobject, dt) => { elapsed += dt; });
    expect(scene.shouldMobjectsUpdate()).toBe(true);
    scene.update_mobjects(0.25);
    expect(elapsed).toBeCloseTo(0.25);

    stationary.clearUpdaters();
    scene.pause(0.5);
    expect(scene.is_current_animation_frozen_frame()).toBe(true);
    expect(scene.duration).toBe(0.5);
  });

  it("exposes copied timeline and segment lookup helpers", () => {
    const square = new Square();
    const scene = new Scene()
      .add(square)
      .play(square.animate.shift([1, 0, 0]), { run_time: 2 })
      .wait(1, { frozen_frame: true });
    const timeline = scene.get_timeline();
    const segments = scene.get_timeline_segments();
    const first = scene.get_timeline_segment_at_time(0.5);
    const last = scene.get_last_timeline_segment();

    expect(timeline).toHaveLength(2);
    expect(segments).toEqual(timeline);
    expect(scene.get_timeline_segment_count()).toBe(2);
    expect(scene.get_timeline_segment(0)?.duration).toBe(2);
    expect(scene.getTimelineSegment(1)?.frozenFrame).toBe(true);
    expect(scene.get_timeline_segment_index_at_time(0.5)).toBe(0);
    expect(scene.get_timeline_segment_index_at_time(2.5)).toBe(1);
    expect(scene.get_timeline_starts()).toEqual([0, 2]);
    expect(scene.get_timeline_ends()).toEqual([2, 3]);
    expect(scene.get_timeline_durations()).toEqual([2, 1]);
    expect(scene.get_timeline_segment_alpha(0.5)).toBe(0.25);
    expect(scene.get_timeline_segment_alpha(2.5)).toBe(0.5);
    expect(scene.get_timeline_duration()).toBe(3);
    expect(first?.start).toBe(0);
    expect(first?.duration).toBe(2);
    expect(first?.animations).toHaveLength(1);
    expect(last).toMatchObject({ start: 2, duration: 1, animations: [], frozenFrame: true });
    expect(scene.get_animations_at_time(0.5)).toHaveLength(1);
    expect(scene.getAnimationCountAtTime(2.5)).toBe(0);

    timeline[0]!.duration = 99;
    timeline[0]!.animations.length = 0;
    expect(scene.timeline[0]?.duration).toBe(2);
    expect(scene.timeline[0]?.animations).toHaveLength(1);
    expect(scene.getTimelineSegmentAtTime(2.5)?.frozenFrame).toBe(true);
  });

  it("queries sections and cues by time ranges with copied results", () => {
    const scene = new Scene()
      .next_section("intro")
      .add_sound("intro.wav")
      .add_subcaption("opening", { duration: 1.5 })
      .wait(1)
      .next_section("middle", { section_type: "presentation.normal" })
      .add_sound("middle.wav", { time_offset: 0.25 })
      .add_subcaption("middle caption", { duration: 2, offset: 0.25 })
      .wait(2)
      .next_section("end")
      .wait(1);

    expect(scene.get_section_names()).toEqual(["intro", "middle", "end"]);
    expect(scene.getSectionByName("middle", true)?.type_).toBe("presentation.normal");
    expect(scene.get_section_at_time(0.5)?.name).toBe("intro");
    expect(scene.get_active_section(1.5)?.name).toBe("middle");
    expect(scene.getSectionAtTime(3.5)?.name).toBe("end");
    expect(scene.get_section_boundaries()).toEqual([
      { name: "intro", start: 0, end: 1 },
      { name: "middle", start: 1, end: 3 },
      { name: "end", start: 3, end: 4 }
    ]);
    expect(scene.get_sound_cues_in_range(1, 2)).toEqual([{ src: "middle.wav", time: 1.25, gain: 1 }]);
    expect(scene.get_subcaptions_in_range(1, 2)).toEqual([
      { text: "opening", start: 0, duration: 1.5 },
      { text: "middle caption", start: 1.25, duration: 2 }
    ]);
    expect(scene.get_active_subcaptions(1.4).map((caption) => caption.text)).toEqual(["opening", "middle caption"]);

    const section = scene.getSectionByName("middle", true)!;
    const sound = scene.getSoundCuesInRange(1, 2)[0]!;
    const caption = scene.getActiveSubcaptions(1.4)[0]!;
    section.name = "mutated";
    sound.src = "mutated.wav";
    caption.text = "mutated";

    expect(scene.sections[1]?.name).toBe("middle");
    expect(scene.sounds[1]?.src).toBe("middle.wav");
    expect(scene.subcaptions[0]?.text).toBe("opening");
  });

  it("accepts Manim-style scene config and cue aliases", () => {
    const scene = new Scene({ pixel_width: 640, pixel_height: 360, frame_rate: 24, background_color: "#123456" });

    scene.wait(1).add_sound("tone.mp3", { time_offset: 0.25, gain: 0.4 }).add_subcaption("caption", { duration: 2, time_offset: -0.5 });

    expect(scene.get_resolution()).toEqual([640, 360]);
    expect(scene.get_frame_rate()).toBe(24);
    expect(scene.get_background()).toBe("#123456");
    expect(scene.get_sound_cues()).toEqual([{ src: "tone.mp3", time: 1.25, gain: 0.4 }]);
    expect(scene.get_subcaptions()).toEqual([{ text: "caption", start: 0.5, duration: 2 }]);
    expect(scene.current_frame()).toMatchObject({ width: 640, height: 360, background: "#123456" });

    const camelScene = new Scene({ pixelWidth: 800, pixelHeight: 450, frameRate: 30, backgroundColor: "#654321" });

    camelScene.wait(0.5).addSubcaption("camel", { duration: 1.5, timeOffset: 0.25 });

    expect(camelScene.getResolution()).toEqual([800, 450]);
    expect(camelScene.getFrameRate()).toBe(30);
    expect(camelScene.getBackground()).toBe("#654321");
    expect(camelScene.getSubcaptions()).toEqual([{ text: "camel", start: 0.75, duration: 1.5 }]);
  });

  it("supports play subcaptions and deterministic stop/frozen wait options", () => {
    const square = new Square();
    let checks = 0;
    const scene = new Scene({ frameRate: 4 })
      .add(square)
      .play(square.animate.shift([1, 0, 0]), {
        run_time: 2,
        subcaption: "moving",
        subcaption_duration: 1,
        subcaption_offset: 0.25
      })
      .wait(2, { stop_condition: () => ++checks >= 3 })
      .wait(1, { frozen_frame: true });

    expect(scene.get_subcaptions()).toEqual([{ text: "moving", start: 0.25, duration: 1 }]);
    expect(scene.timeline.map((segment) => segment.duration)).toEqual([2, 0.5, 1]);
    expect(scene.timeline.at(-1)?.frozenFrame).toBe(true);
    expect(scene.is_current_animation_frozen_frame()).toBe(true);
    expect(scene.duration).toBe(3.5);
  });
});

describe("additional animation parity", () => {
  it("samples indication and wiggle animations deterministically", () => {
    const square = new Square();
    const scene = new Scene().add(square).play(new Indicate(square), new Wiggle(square));

    const midpoint = scene.frameAt(0.5);
    const midpointAgain = scene.frameAt(0.5);

    expect(midpoint.commands).toEqual(midpointAgain.commands);
    expect(midpoint.commands.length).toBeGreaterThan(0);
  });

  it("supports grow, flash, circumscribe, and replacement transform", () => {
    const square = new Square();
    const target = new Square(1).shift([2, 0, 0]);
    const scene = new Scene()
      .add(square)
      .play(new GrowFromCenter(square))
      .play(new Circumscribe(square))
      .play(new Flash([0, 0, 0]))
      .play(new ReplacementTransform(square, target));

    expect(scene.duration).toBe(4);
    expect(scene.frameAt(1.5).commands.length).toBeGreaterThan(0);
  });
});

describe("svg and brace mobjects", () => {
  it("parses common SVG primitives into mobjects", () => {
    const svg = new SVGMobject(`
      <svg>
        <rect x="0" y="0" width="2" height="1" fill="#ff0000" />
        <circle cx="3" cy="1" r="0.5" stroke="#00ff00" fill="none" />
        <path d="M 0 0 L 1 0 L 1 1 Z" />
      </svg>
    `);

    expect(svg.submobjects).toHaveLength(3);
    expect(svg.toRenderCommands().filter((command) => command.type === "path")).toHaveLength(3);
  });

  it("applies SVG inline styles, ellipses, and element transforms", () => {
    const svg = new SVGMobject(`
      <svg>
        <ellipse cx="1" cy="2" rx="2" ry="1" style="fill:#123456;stroke:none;opacity:0.5" />
        <polyline points="0,0 1,0 1,1" transform="translate(2 3) scale(2)" />
      </svg>
    `);
    const [ellipse, polyline] = svg.submobjects;
    const ellipseCommand = ellipse?.toRenderCommands()[0];

    expect(svg.submobjects).toHaveLength(2);
    expect(ellipseCommand).toMatchObject({ type: "path", fill: "#123456", stroke: null, opacity: 0.5 });
    expect(polyline?.getBoundingBox().min[0]).toBeCloseTo(2);
    expect(polyline?.getBoundingBox().max[0]).toBeCloseTo(4);
    expect(polyline?.getBoundingBox().min[1]).toBeCloseTo(-5);
    expect(polyline?.getBoundingBox().max[1]).toBeCloseTo(-3);
  });

  it("applies simple SVG stylesheet tag, class, and id rules", () => {
    const svg = new SVGMobject(`
      <svg>
        <style>
          rect { stroke: #ffffff; stroke-width: 2; }
          .accent { fill: #4fc3f7; opacity: 0.75; }
          .quiet { fill: #123456; }
          #special { stroke: #ffca28; }
          .label { fill: #83c167; }
        </style>
        <rect id="box" class="accent quiet" x="0" y="0" width="2" height="1" />
        <rect id="special" class="accent" x="3" y="0" width="1" height="1" fill="#fc6255" />
        <text id="caption" class="label" x="0" y="2">Styled</text>
      </svg>
    `);
    const boxCommand = svg.getElementById("box")?.toRenderCommands()[0];
    const specialCommand = svg.getElementById("special")?.toRenderCommands()[0];
    const textCommand = svg.getElementById("caption")?.toRenderCommands()[0];

    expect(boxCommand).toMatchObject({ type: "path", fill: "#123456", stroke: "#ffffff", strokeWidth: 2, opacity: 0.75 });
    expect(specialCommand).toMatchObject({ type: "path", fill: "#fc6255", stroke: "#ffca28", strokeWidth: 2, opacity: 0.75 });
    expect(textCommand).toMatchObject({ type: "text", text: "Styled", color: "#83c167" });
  });

  it("imports SVG stroke cap, join, and dash styles", () => {
    const svg = new SVGMobject(`
      <svg>
        <style>
          .dashed { stroke-linecap: round; stroke-linejoin: bevel; stroke-dasharray: 0.2 0.1; }
        </style>
        <polyline id="route" class="dashed" points="0,0 1,0 1,1" fill="none" stroke="#83c167" stroke-width="0.05" />
      </svg>
    `);
    const route = svg.getElementById("route") as VMobject | undefined;
    const command = route?.toRenderCommands()[0];

    expect(route?.getStrokeLineCap()).toBe("round");
    expect(route?.getStrokeLineJoin()).toBe("bevel");
    expect(route?.getStrokeDashArray()).toEqual([0.2, 0.1]);
    expect(command).toMatchObject({
      type: "path",
      stroke: "#83c167",
      strokeWidth: 0.05,
      strokeLineCap: "round",
      strokeLineJoin: "bevel",
      strokeDashArray: [0.2, 0.1]
    });
  });

  it("inherits SVG group styles/transforms and imports text elements", () => {
    const svg = new SVGMobject(`
      <svg>
        <g fill="#ff0000" stroke="#00ff00" transform="translate(2 3)">
          <rect x="0" y="0" width="2" height="1" />
          <text x="1" y="2" font-size="12">Hi &amp; bye</text>
        </g>
      </svg>
    `);
    const [rect, text] = svg.submobjects;
    const rectCommand = rect?.toRenderCommands()[0];
    const textCommand = text?.toRenderCommands()[0];

    expect(svg.submobjects).toHaveLength(2);
    expect(rectCommand).toMatchObject({ type: "path", fill: "#ff0000", stroke: "#00ff00" });
    expect(textCommand).toMatchObject({ type: "text", text: "Hi & bye", color: "#ff0000", fontSize: 12 });
    if (textCommand?.type === "text") {
      expect(textCommand.position[0]).toBeCloseTo(3);
      expect(textCommand.position[1]).toBeCloseTo(-5);
    }
  });

  it("imports SVG rounded rectangles and embedded images", () => {
    const svg = new SVGMobject(`
      <svg>
        <rect x="0" y="0" width="4" height="2" rx="0.4" fill="#123456" />
        <image href="/sprite.png" x="5" y="1" width="3" height="2" opacity="0.5" />
      </svg>
    `);
    const [rounded, image] = svg.submobjects;
    const roundedCommand = rounded?.toRenderCommands()[0];
    const imageCommand = image?.toRenderCommands()[0];

    expect(svg.submobjects).toHaveLength(2);
    expect(rounded?.constructor.name).toBe("RoundedRectangle");
    expect(roundedCommand).toMatchObject({ type: "path", fill: "#123456" });
    expect(imageCommand).toMatchObject({ type: "image", src: "/sprite.png", width: 3, height: 2, opacity: 0.5 });
    if (imageCommand?.type === "image") {
      expect(imageCommand.position).toEqual([6.5, -2, 0]);
    }
  });

  it("keeps SVG definitions hidden and clones them through use elements", () => {
    const svg = new SVGMobject(`
      <svg>
        <defs>
          <g id="marker" transform="translate(1 0)">
            <rect id="marker-body" x="0" y="0" width="2" height="1" fill="#ffca28" />
            <circle id="marker-dot" cx="1" cy="0.5" r="0.25" fill="#101014" />
          </g>
          <path id="tick" d="M 0 0 L 0 1" stroke="#83c167" />
        </defs>
        <use id="first-marker" href="#marker" x="3" y="2" />
        <use id="second-marker" xlink:href="#marker" x="7" y="2" transform="scale(2)" />
        <use id="loose-tick" href="#tick" x="0" y="1" />
      </svg>
    `);

    expect(svg.getSvg()).toContain("<defs>");
    expect(svg.get_svg()).toBe(svg.getOriginalSvg());
    expect(svg.submobjects).toHaveLength(3);
    expect(svg.toRenderCommands().filter((command) => command.type === "path")).toHaveLength(5);
    expect(svg.getMobjectById("marker")).toBeUndefined();
    expect(svg.getElementById("first-marker")).toBe(svg.submobjects[0]);
    expect(svg.get_mobject_by_id("second-marker")).toBe(svg.submobjects[1]);
    expect(svg.get_element_by_id("loose-tick")).toBe(svg.submobjects[2]);

    const firstBox = svg.submobjects[0]?.getBoundingBox();
    const secondBox = svg.submobjects[1]?.getBoundingBox();
    const tickBox = svg.submobjects[2]?.getBoundingBox();

    expect(firstBox?.min[0]).toBeCloseTo(4);
    expect(firstBox?.max[0]).toBeCloseTo(6);
    expect(firstBox?.min[1]).toBeCloseTo(-3);
    expect(firstBox?.max[1]).toBeCloseTo(-2);
    expect(secondBox?.width).toBeCloseTo(4);
    expect(secondBox?.height).toBeCloseTo(2);
    expect(tickBox?.min[1]).toBeCloseTo(-2);
    expect(tickBox?.max[1]).toBeCloseTo(-1);
  });

  it("normalizes SVG viewBox coordinates to requested document dimensions", () => {
    const svg = new SVGMobject(`
      <svg viewBox="10 20 100 50">
        <rect id="panel" x="10" y="20" width="100" height="50" fill="#4fc3f7" />
        <circle id="center-dot" cx="60" cy="45" r="10" fill="#ffca28" />
      </svg>
    `, { width: 4, height: 2 });
    const panel = svg.getElementById("panel");
    const dot = svg.getElementById("center-dot");
    const panelBox = panel?.getBoundingBox();
    const dotBox = dot?.getBoundingBox();

    expect(panelBox?.min[0]).toBeCloseTo(0);
    expect(panelBox?.max[0]).toBeCloseTo(4);
    expect(panelBox?.min[1]).toBeCloseTo(-2);
    expect(panelBox?.max[1]).toBeCloseTo(0);
    expect(dot?.getCenter()[0]).toBeCloseTo(2);
    expect(dot?.getCenter()[1]).toBeCloseTo(-1);
    expect(dotBox?.width).toBeCloseTo(0.8);
    expect(dotBox?.height).toBeCloseTo(0.8);
  });

  it("uses SVG width and height attributes as viewBox target size when no explicit options are provided", () => {
    const svg = new SVGMobject(`
      <svg viewBox="0 0 20 10" width="6" height="3">
        <rect x="0" y="0" width="20" height="10" />
      </svg>
    `);
    const box = svg.submobjects[0]?.getBoundingBox();

    expect(box?.width).toBeCloseTo(6);
    expect(box?.height).toBeCloseTo(3);
    expect(box?.min[1]).toBeCloseTo(-3);
    expect(box?.max[1]).toBeCloseTo(0);
  });

  it("resolves SVG gradient paint servers to representative colors", () => {
    const svg = new SVGMobject(`
      <svg>
        <defs>
          <linearGradient id="warm">
            <stop offset="0%" stop-color="#ff0000" />
            <stop offset="100%" stop-color="#0000ff" stop-opacity="0.5" />
          </linearGradient>
          <radialGradient id="sun" href="#warm">
            <stop offset="50%" stop-color="#00ff00" />
          </radialGradient>
        </defs>
        <rect id="gradient-fill" x="0" y="0" width="2" height="1" fill="url(#warm)" stroke="none" />
        <circle id="gradient-stroke" cx="4" cy="0" r="1" fill="none" stroke="url(#sun)" stroke-width="2" />
      </svg>
    `);
    const fillCommand = svg.getElementById("gradient-fill")?.toRenderCommands()[0];
    const strokeCommand = svg.getElementById("gradient-stroke")?.toRenderCommands()[0];

    expect(fillCommand).toMatchObject({ type: "path", fill: "#800080", stroke: null, opacity: 0.75 });
    expect(strokeCommand).toMatchObject({ type: "path", fill: null, stroke: "#00ff00" });
  });

  it("clips SVG vector elements through clipPath definitions", () => {
    const svg = new SVGMobject(`
      <svg>
        <defs>
          <clipPath id="left-half">
            <rect x="0" y="0" width="2" height="2" />
          </clipPath>
        </defs>
        <rect id="clipped-panel" x="0" y="0" width="4" height="2" fill="#4fc3f7" clip-path="url(#left-half)" />
      </svg>
    `);
    const clipped = svg.getElementById("clipped-panel");
    const command = clipped?.toRenderCommands()[0];
    const box = clipped?.getBoundingBox();

    expect(svg.submobjects).toHaveLength(1);
    expect(command).toMatchObject({ type: "path", fill: "#4fc3f7", stroke: "#ffffff", opacity: 1 });
    expect(box?.min[0]).toBeCloseTo(0);
    expect(box?.max[0]).toBeCloseTo(2);
    expect(box?.min[1]).toBeCloseTo(-2);
    expect(box?.max[1]).toBeCloseTo(0);
  });

  it("creates braces between points", () => {
    const brace = new BraceBetweenPoints([-1, 0, 0], [1, 0, 0]);
    expect(brace.toRenderCommands()).toHaveLength(1);
    expect(brace.getStart()).toEqual([-1, 0, 0]);
    expect(brace.getEnd()).toEqual([1, 0, 0]);
    expect(brace.getLength()).toBeCloseTo(2);
    expect(brace.getAngle()).toBeCloseTo(0);
    expect(brace.getTip()[0]).toBeCloseTo(0);
  });

  it("orients braces between diagonal points", () => {
    const brace = new BraceBetweenPoints([0, 0, 0], [2, 2, 0]);
    const command = brace.toRenderCommands()[0];

    expect(brace.getLength()).toBeCloseTo(Math.sqrt(8));
    expect(brace.getAngle()).toBeCloseTo(Math.PI / 4);
    if (command?.type === "path") {
      const [first, , , , last] = command.points;
      expect(first?.[0]).toBeLessThan(last?.[0] ?? 0);
      expect(first?.[1]).toBeLessThan(last?.[1] ?? 0);
    }
  });
});

describe("vector fields and updater helpers", () => {
  it("creates vector field arrows and traced paths", () => {
    const field = new VectorField(([x, y]) => [-y, x, 0], { xRange: [-1, 1, 1], yRange: [-1, 1, 1] });
    const moving = new Square();
    const traced = new TracedPath(() => moving.getCenter());

    moving.shift([1, 0, 0]);
    traced.update(1 / 60);

    expect(field.submobjects).toHaveLength(9);
    expect(field.getVectors()).toHaveLength(9);
    expect(field.getVectorAt([1, 0, 0]).submobjects).toHaveLength(2);
    expect(traced.points.length).toBeGreaterThan(1);
  });

    it("supports stream line access, animated stream lines, field nudges, and trace limits", () => {
    const field = new VectorField(() => [1, 0, 0], { xRange: [0, 0, 1], yRange: [0, 0, 1], scale: 1 });
    const square = new Square();
    const streams = new StreamLines(() => [1, 0, 0], { starts: [[0, 0, 0]], steps: 4, step: 0.5 });
    const animated = new AnimatedStreamLines(streams, { lineLength: 0.5, speed: 2 });
    let x = 0;
    const traced = new TracedPath(() => [x, 0, 0], { maxPoints: 3, minDistanceToNewPoint: 0.1 });

    field.nudge(square, 0.5);
    animated.update(0.25);
    x = 0.05;
    traced.update(1 / 60);
    x = 0.2;
    traced.update(1 / 60);
    x = 0.4;
    traced.update(1 / 60);
    x = 0.6;
    traced.update(1 / 60);

    expect(square.getCenter()[0]).toBeCloseTo(0.5);
    expect(streams.getStreamLines()).toHaveLength(1);
    expect(streams.getStreamLines()[0]?.points).toHaveLength(5);
    expect(animated.virtualTime).toBeCloseTo(0.5);
    expect(animated.submobjects[0]?.toRenderCommands().length).toBeGreaterThan(0);
    expect(traced.points).toHaveLength(3);
      expect(traced.clearTrace().points).toHaveLength(1);
    });

    it("supports magnitude-colored fields, custom lengths, and snake_case vector queries", () => {
      const field = new VectorField(([x, y]) => [x, y, 0], {
        x_range: [0, 2, 1],
        y_range: [0, 0, 1],
        length_func: (magnitude) => Math.sqrt(magnitude),
        min_color_scheme_value: 0,
        max_color_scheme_value: 2,
        colors: ["#0000ff", "#ff0000"],
        stroke_width: 5
      });

      expect(field.get_vectors()).toHaveLength(3);
      expect(field.get_raw_vector([2, 0, 0])).toEqual([2, 0, 0]);
      expect(field.get_vector([2, 0, 0])[0]).toBeCloseTo(Math.sqrt(2));
      expect(field.get_vector_at([2, 0, 0]).getLength()).toBeCloseTo(Math.sqrt(2));
      expect(field.get_color([0, 0, 0])).toBe("#0000ff");
      expect(field.get_color([2, 0, 0])).toBe("#ff0000");
      expect(field.get_vectors()[1]?.getShaft().strokeWidth).toBe(5);

      const arrowField = new ArrowVectorField(() => [2, 0, 0], { x_range: [0, 0, 1], y_range: [0, 0, 1] });
      const nudged = new Square();
      nudged.add_updater(arrowField.get_nudge_updater(0.5)).update(2);
      expect(nudged.getCenter()[0]).toBeCloseTo(2);
    });

    it("exposes vector-field ranges, sample points, field function, and style rebuilds", () => {
      const field = new VectorField(([x, y]) => [x + y, y, 0], {
        xRange: [0, 1, 1],
        y_range: [0, 1, 1],
        scale: 1,
        strokeWidth: 2
      });

      expect(field.get_field()([1, 2, 0])).toEqual([3, 2, 0]);
      expect(field.get_x_range()).toEqual([0, 1, 1]);
      expect(field.get_y_range()).toEqual([0, 1, 1]);
      expect(field.get_sample_points()).toEqual([
        [0, 0, 0],
        [0, 1, 0],
        [1, 0, 0],
        [1, 1, 0]
      ]);
      expect(field.get_vector_count()).toBe(4);
      expect(field.get_vector_starts()).toEqual(field.get_sample_points());
      expect(field.get_vector_by_index(2)?.getStart()).toEqual([0, 1, 0]);
      expect(field.get_vector_near_point([0.9, 0.9, 0])?.getStart()).toEqual([1, 1, 0]);
      expect(field.get_vector_magnitude([1, 1, 0])).toBeCloseTo(Math.sqrt(5));
      expect(field.set_vector_style({ color: "#ff0000", stroke_width: 6 }).get_vectors()[0]?.getShaft().stroke).toBe("#ff0000");
      expect(field.get_vectors()[0]?.getShaft().strokeWidth).toBe(6);
      expect(field.set_vector_length_function(() => 0.75).get_vector([1, 0, 0])[0]).toBeCloseTo(0.75);
      field.set_vector_color_scheme(["#000000", "#ffffff"], 0, 3);
      expect(field.get_color([0, 0, 0])).toBe("#000000");
      expect(field.regenerate_vectors({ x_range: [0, 2, 1], y_range: [0, 0, 1] }).get_sample_points()).toEqual([
        [0, 0, 0],
        [1, 0, 0],
        [2, 0, 0]
      ]);
      expect(field.submobjects).toHaveLength(3);
    });

    it("generates ranged bidirectional RK4 streamlines and controls animation flow", () => {
      const streams = new StreamLines(([x, y]) => [-y, x, 0], {
        x_range: [1, 1, 1],
        y_range: [0, 0, 1],
        dt: 0.05,
        max_time: 0.5,
        integration_method: "rk4",
        flow_direction: "both",
        padding: 2
      });
      const line = streams.get_stream_lines()[0]!;
      const animated = new AnimatedStreamLines(streams, { flow_speed: 2, time_width: 0.4 });

      expect(streams.get_stream_lines()).toHaveLength(1);
      expect(line.points.length).toBeGreaterThan(15);
      expect(line.points[0]?.[1]).toBeLessThan(0);
      expect(line.points.at(-1)?.[1]).toBeGreaterThan(0);
      expect(Math.hypot(line.points.at(-1)?.[0] ?? 0, line.points.at(-1)?.[1] ?? 0)).toBeCloseTo(1, 3);
      expect(animated.is_running()).toBe(true);

      animated.stop_animation().update(0.5);
      expect(animated.virtualTime).toBe(0);
      animated.start_animation().update(0.5);
      expect(animated.virtualTime).toBeCloseTo(1);
      animated.update_lines(0.25);
      expect(animated.virtualTime).toBeCloseTo(1.5);
    });

    it("exposes streamline ranges, start points, field function, and regeneration", () => {
      const streams = new StreamLines(([x, y]) => [x + 1, y, 0], {
        x_range: [0, 1, 1],
        yRange: [0, 0, 1],
        steps: 2,
        step: 0.5
      });

      expect(streams.get_field()([1, 2, 0])).toEqual([2, 2, 0]);
      expect(streams.get_x_range()).toEqual([0, 1, 1]);
      expect(streams.get_y_range()).toEqual([0, 0, 1]);
      expect(streams.get_integration_method()).toBe("rk4");
      expect(streams.get_flow_direction()).toBe("forward");
      expect(streams.get_step_size()).toBe(0.5);
      expect(streams.get_start_points()).toEqual([
        [0, 0, 0],
        [1, 0, 0]
      ]);
      expect(streams.get_line_count()).toBe(2);
      expect(streams.get_line(1)?.points[0]).toEqual([0, 0, 0]);
      expect(streams.create_stream_line_from_point([3, 0, 0]).points[0]).toEqual([3, 0, 0]);
      expect(streams.get_stream_line_lengths()[0]).toBeGreaterThan(0);
      expect(streams.get_stream_line_length(1)).toBeGreaterThan(0);
      expect(streams.get_stream_lines()).toHaveLength(2);
      expect(streams.regenerate_stream_lines({ starts: [[2, 0, 0]], integration_method: "euler" }).get_stream_lines()).toHaveLength(1);
      expect(streams.get_integration_method()).toBe("euler");
      expect(streams.get_stream_lines()[0]?.points[0]).toEqual([2, 0, 0]);
    });

    it("resets and resyncs animated stream lines after source regeneration", () => {
      const streams = new StreamLines(() => [1, 0, 0], { starts: [[0, 0, 0]], steps: 3, step: 0.5 });
      const animated = new AnimatedStreamLines(streams, { speed: 2, lineLength: 0.5 });

      animated.update(0.5);
      expect(animated.get_virtual_time()).toBeCloseTo(1);
      animated.set_virtual_time(0.25);
      expect(animated.getVirtualTime()).toBeCloseTo(0.25);
      expect(animated.get_source_stream_lines()).toBe(streams);
      expect(animated.get_animated_lines()).toHaveLength(1);
      expect(animated.get_speed()).toBe(2);
      animated.set_speed(3).update_lines(0.5);
      expect(animated.get_virtual_time()).toBeCloseTo(1.75);
      expect(animated.get_line_length()).toBe(0.5);
      expect(animated.set_line_length(0.25).get_line_length()).toBe(0.25);
      animated.stop();
      expect(animated.is_running()).toBe(false);
      animated.start();
      expect(animated.is_running()).toBe(true);
      expect(animated.reset_animation().get_virtual_time()).toBe(0);

      streams.options.starts = [[0, 0, 0], [1, 0, 0]];
      streams.make_stream_lines();
      expect(animated.sync_lines().submobjects).toHaveLength(2);
    });

    it("exposes snake_case traced-path controls", () => {
      let x = 0;
      const traced = new TracedPath(() => [x, 0, 0], { max_points: 2, min_distance_to_new_point: 0.1 });

      x = 0.2;
      traced.update();
      x = 0.4;
      traced.update();

      expect(traced.get_traced_points()).toHaveLength(2);
      expect(traced.clear_trace().get_traced_points()).toHaveLength(1);
    });

    it("pauses, resumes, and clamps traced paths", () => {
      let x = 0;
      const traced = new TracedPath(() => [x, 0, 0]);

      expect(traced.get_point_function()()).toEqual([0, 0, 0]);
      expect(traced.get_traced_point()).toEqual([0, 0, 0]);
      expect(traced.get_current_point()).toEqual([0, 0, 0]);
      expect(traced.is_tracing()).toBe(true);
      expect(traced.get_min_distance_to_new_point()).toBe(0);
      expect(traced.set_min_distance_to_new_point(0.5).get_min_distance_to_new_point()).toBe(0.5);

      traced.stop_tracing();
      x = 1;
      traced.update();
      expect(traced.get_traced_points()).toHaveLength(1);
      expect(traced.isTracing()).toBe(false);

      traced.start_tracing();
      traced.update();
      x = 2;
      traced.update();
      x = 3;
      traced.update();
      expect(traced.get_traced_points()).toHaveLength(4);
      expect(traced.get_max_points()).toBeUndefined();
      expect(traced.set_max_points(2).get_traced_points()).toEqual([
        [2, 0, 0],
        [3, 0, 0]
      ]);
    });

  it("alwaysRedraw replaces geometry from a factory", () => {
    let width = 1;
    const graph = alwaysRedraw(() => new NumberPlane().plot((x) => x * width));

    width = 2;
    graph.update(1 / 60);

    expect(graph.points).toHaveLength(160);
  });
});
