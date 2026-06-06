# Contributing

Thanks for helping build Manim-Web. The project is early, so small, well-tested slices are much easier to review than broad rewrites.

## Development Setup

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm build
pnpm build:example
```

Use `pnpm dev:basic` to run the browser showcase while developing renderer or preview behavior.

## Contribution Guidelines

- Keep browser-native core constraints intact. Do not add Python, system LaTeX, Pango, FFmpeg CLI, or server-renderer requirements to core packages.
- Prefer ManimCE-compatible public names where practical, including snake_case aliases when they make TypeScript code familiar to Manim users.
- Keep `@manim-web/core` renderer-neutral.
- Add focused tests beside the implementation.
- Update `docs/parity-matrix.md` when adding or intentionally excluding ManimCE-facing APIs.
- Preserve MIT attribution when behavior, tests, or ports are derived from ManimCE.

## Pull Requests

Before opening a pull request, run:

```bash
pnpm run ci
```

In the PR description, include:

- what changed
- which package or subsystem changed
- what tests were run
- any parity gaps or browser limitations that remain

## Issue Reports

Please include:

- package/version or commit
- browser and operating system
- a minimal scene or reproduction
- expected behavior
- actual behavior, including console errors when relevant
