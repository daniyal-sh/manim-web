# Architecture

Manim-Web is organized around Manim's conceptual pipeline while replacing desktop-native dependencies with browser-native boundaries.

1. User code subclasses `Scene` and imperatively calls `add`, `play`, and `wait`.
2. `Scene.renderTimeline()` records a deterministic timeline.
3. `Scene.frameAt(time)` evaluates a cloned scene state and returns renderer-neutral draw commands.
4. Renderer packages convert draw commands to live output. PixiJS is the primary 2D renderer and Three.js handles the 3D path.
5. Text integrations stay browser-native. Plain text is represented as measured text commands and MathTeX/TeX helper APIs attach MathJax SVG output for browser renderers.
6. Export packages sample frames and hand them to browser encoders when available.

The core package intentionally has no Pixi, Three, MathJax, or WebCodecs dependency. This keeps the authoring model testable in Node and lets browser integrations evolve independently.

## Browser-Native Boundaries

- `@manim-web/core` owns deterministic scene state, mobject APIs, and renderer-neutral commands.
- `@manim-web/text` owns browser-compatible text providers such as MathJax SVG.
- `@manim-web/render-pixi` and `@manim-web/render-three` own graphics-library-specific command consumption.
- `@manim-web/export` owns browser export boundaries and must not require desktop FFmpeg.

Desktop-native ManimCE dependencies such as Python execution, Cairo/OpenGL renderers, Pango, system LaTeX, and FFmpeg CLI integration are intentionally outside the core browser-native architecture.
