# Manim-Web

[![CI](https://github.com/daniyal-sh/manim-web/actions/workflows/ci.yml/badge.svg)](https://github.com/daniyal-sh/manim-web/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Manim-Web is a browser-native TypeScript animation engine inspired by [Manim Community Edition](https://www.manim.community/). It keeps the familiar Manim authoring model, such as `Scene`, `Mobject`, `VGroup`, `Animation`, `Transform`, `Create`, `FadeIn`, `MathTex`, and coordinate systems, while rendering live in the browser through web graphics APIs.

The goal is functional parity for educational animations, not pixel-perfect Python Manim output. Browser-native constraints are intentional: no Python runtime, no system LaTeX, no Pango, no FFmpeg CLI, and no server renderer in the core path.

## Status

Manim-Web is experimental and pre-1.0. It is already usable for browser previews and educational demos, but the public API can still change while the parity surface fills in.

Implemented foundations include:

- deterministic `Scene` timelines with `add`, `play`, `wait`, updaters, sections, and fixed-frame evaluation
- core mobject trees, groups, layout helpers, vector math, colors, and rate functions
- many 2D geometry primitives, VMobject path handling, graphing helpers, tables, matrices, numbers, images, SVG import, and point-cloud mobjects
- a broad animation catalog including transforms, creation/writing, fading, growing, rotation, movement, animation groups, lagged starts, target-state animations, and matching transforms
- browser-native text rendering metadata with wrapping/alignment support
- browser-native MathJax SVG output for `createMathTex` and `createTex`
- PixiJS preview rendering for 2D scenes
- Three.js foundations for 3D scenes and geometry
- browser-shaped export utilities and tests

Not implemented or intentionally out of scope for the browser-native core:

- Python execution and Jupyter magics
- Cairo/OpenGL renderer classes
- system LaTeX, Pango, and arbitrary desktop font shaping dependencies
- FFmpeg CLI integration
- exact ManimCE pixel parity

See [docs/parity-matrix.md](docs/parity-matrix.md) for the current ManimCE compatibility map, [docs/architecture.md](docs/architecture.md) for the package design, and [ROADMAP.md](ROADMAP.md) for the staged path toward broader parity.

## Packages

This repository is a pnpm monorepo.

| Package | Purpose |
| --- | --- |
| `@manim-web/core` | Scene, mobject, animation, geometry, graphing, text model, colors, rate functions, and renderer-neutral commands. |
| `@manim-web/render-pixi` | PixiJS-backed browser renderer for 2D scenes. |
| `@manim-web/render-three` | Three.js-backed renderer for 3D scenes and geometry. |
| `@manim-web/text` | Browser-native text and MathJax SVG helper APIs. |
| `@manim-web/export` | Browser-native frame capture/export boundary. |
| `@manim-web/preview` | Live preview controller. |
| `@manim-web/all` | Convenience barrel package. |

## Quick Start

Prerequisites:

- Node.js 20 or newer
- pnpm 10 or newer

Install dependencies:

```bash
pnpm install
```

Run the educational showcase:

```bash
pnpm dev:basic
```

Then open the local URL printed by Vite, usually `http://127.0.0.1:5173/`.

Run checks:

```bash
pnpm typecheck
pnpm test
pnpm build
pnpm build:example
```

Or run the full CI-equivalent check:

```bash
pnpm run ci
```

## Example

```ts
import { BLUE, Circle, Create, FadeIn, RIGHT, Scene, Text } from "@manim-web/all";

class HelloScene extends Scene {
  construct() {
    const circle = new Circle({ color: BLUE }).shift([-1.5, 0, 0]);
    const label = new Text("Browser-native Manim").shift(RIGHT);

    this.play(new Create(circle));
    this.play(new FadeIn(label));
    this.wait(1);
  }
}
```

For SVG-backed math output, use the browser-native text package helpers:

```ts
import { createMathTex } from "@manim-web/all";

const equation = await createMathTex("\\int_a^b f(x)\\,dx", {
  color: "#ffffff",
  fontSize: 42
});
```

## Development Notes

- Source is written in TypeScript and emits ESM packages.
- Core stays renderer-neutral and should not import PixiJS, Three.js, MathJax, or browser encoder libraries directly.
- Browser-only integrations belong in renderer, text, preview, or export packages.
- Tests live beside the source files and run through Vitest.
- The lockfile is committed so contributors get reproducible installs.
- GitHub CI runs `pnpm run ci` on pushes and pull requests targeting `main`.

## Contributing

Contributions are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md), open an issue for larger parity work, and include tests for behavior changes.

## License

MIT. See [LICENSE](LICENSE).
