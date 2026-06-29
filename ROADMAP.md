# Roadmap

Manim-Web aims for functional ManimCE parity in the browser, not exact Python or pixel parity. This roadmap tracks the intended order of work and the boundaries that keep the project browser-native.

## Current Focus

- Keep the core scene and mobject APIs close to ManimCE while preserving TypeScript ergonomics.
- Expand 2D educational animation coverage before deepening 3D.
- Make browser-native text and MathJax SVG output reliable enough for real teaching scenes.
- Keep PixiJS as the primary 2D preview renderer and Three.js as the 3D renderer.

## Milestones

### 0.1 Foundation

- Deterministic scene timelines, `add`, `play`, `wait`, sections, and frame evaluation.
- Mobject trees, groups, vector math, colors, rate functions, and updater behavior.
- Core 2D geometry, path commands, transformations, animation groups, matching transforms, numbers, tables, graphing, text metadata, SVG import, and browser preview.
- Initial 3D scene, camera, surface, light, and material support.

### 0.2 Browser Text And Math

- Practical `Text`, `Paragraph`, `MarkupText`, `Tex`, and `MathTex` rendering in browser previews.
- Better text layout tests for wrapping, alignment, spans, bounds, opacity, and rotation.
- MathJax SVG-backed rendering paths for Pixi and Three without system LaTeX.

### 0.3 2D Parity Expansion

- More ManimCE mobjects and animation helpers.
- Stronger graphing, probability, code display, vector field, coordinate system, and utility coverage.
- Visual regression tests for representative educational scenes.

### 0.4 Advanced Browser Runtime

- Static-layer caching, richer camera movement, sections, audio attachment, subtitles, and browser-native capture utilities.
- Export remains browser-native and optional; the core preview path must not depend on FFmpeg or a server renderer.

### 0.5 3D Expansion

- Broader `ThreeDScene`, `ThreeDCamera`, surface, polyhedron, lighting, material, and 3D graphing APIs.
- Functional visual parity for common ManimCE 3D teaching scenes.

## Explicit Non-Goals For Core

- Python execution.
- Jupyter magics.
- Cairo/OpenGL renderer classes.
- System LaTeX or arbitrary TeX package execution.
- Pango or desktop font stack dependencies.
- FFmpeg CLI integration.
- Exact ManimCE pixel parity.

## Tracking Parity

The detailed compatibility map lives in [docs/parity-matrix.md](docs/parity-matrix.md). Update that file whenever adding a public ManimCE-facing API, intentionally excluding one, or moving a feature from partial to included.
