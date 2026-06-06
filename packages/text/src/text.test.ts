import { describe, expect, it } from "vitest";
import { CachedMathProvider, MathJaxSvgProvider, PlainMathProvider, TexTemplate, createMathTex, createTex, getDefaultMathProvider, setDefaultMathProvider } from "./index.js";

describe("math providers", () => {
  it("renders plain SVG fallback", async () => {
    const svg = await new PlainMathProvider().renderToSvg("x^2");
    expect(svg).toContain("<svg");
    expect(svg).toContain("x^2");
  });

  it("creates MathTex objects with attached SVG output", async () => {
    const mathTex = await createMathTex("\\frac{1}{2}", { provider: new PlainMathProvider(), color: "#fff" });
    expect(mathTex.text).toBe("\\frac{1}{2}");
    expect(mathTex.svg).toContain("<svg");
    expect(mathTex.displayMode).toBe(true);
    expect(mathTex.has_rendered_svg()).toBe(true);
    expect(mathTex.get_rendered_svg()).toContain("<svg");
    expect(mathTex.toRenderCommands()[0]).toMatchObject({ type: "image", smoothing: true });
  });

  it("creates inline Tex objects and accepts snake_case display options", async () => {
    const calls: boolean[] = [];
    const provider = {
      async renderToSvg(tex: string, displayMode = true) {
        calls.push(displayMode);
        return `<svg>${tex}:${displayMode}</svg>`;
      }
    };

    const tex = await createTex("x+1", { provider, display_mode: true });
    const math = await createMathTex("y+1", { provider, displayMode: false });

    expect(tex.text).toBe("x+1");
    expect(tex.displayMode).toBe(true);
    expect(math.displayMode).toBe(false);
    expect(calls).toEqual([true, false]);
    expect(tex.toRenderCommands()[0]).toMatchObject({ type: "image" });
    expect(math.toRenderCommands()[0]).toMatchObject({ type: "image" });
  });

  it("caches provider output by tex string and display mode", async () => {
    let calls = 0;
    const cached = new CachedMathProvider({
      async renderToSvg(tex: string, displayMode = true) {
        calls += 1;
        return `<svg>${tex}:${displayMode}</svg>`;
      }
    });

    expect(await cached.renderToSvg("x", true)).toBe("<svg>x:true</svg>");
    expect(await cached.renderToSvg("x", true)).toBe("<svg>x:true</svg>");
    expect(await cached.renderToSvg("x", false)).toBe("<svg>x:false</svg>");
    expect(calls).toBe(2);
    expect(cached.get_stats()).toEqual({ hits: 1, misses: 2, size: 2 });
    expect(cached.clear().getStats()).toEqual({ hits: 0, misses: 0, size: 0 });
  });

  it("passes TeX template and environment metadata through providers and mobjects", async () => {
    const template = new TexTemplate().add_package("cancel");
    const calls: string[] = [];
    const provider = {
      async renderToSvg(tex: string, displayMode = true, options = {}) {
        calls.push(`${tex}:${displayMode}:${"texEnvironment" in options ? options.texEnvironment : ""}`);
        return `<svg>${tex}</svg>`;
      }
    };

    const math = await createMathTex("\\cancel{x}", {
      provider,
      tex_template: template,
      tex_environment: "equation*"
    });
    const cached = new CachedMathProvider(new PlainMathProvider());
    await cached.renderToSvg("x", true, { texTemplate: template });
    await cached.renderToSvg("x", true, { texTemplate: new TexTemplate() });

    expect(calls[0]).toBe("\\cancel{x}:true:equation*");
    expect(math.get_tex_template().preamble).toContain("\\usepackage{cancel}");
    expect(math.get_tex_source()).toContain("\\begin{equation*}");
    expect(cached.get_stats()).toMatchObject({ misses: 2, size: 2 });
  });

  it("allows replacing the shared default provider", async () => {
    const original = getDefaultMathProvider().provider;
    const replacement = new PlainMathProvider();

    setDefaultMathProvider(replacement);
    expect(getDefaultMathProvider().provider).toBe(replacement);
    expect((await createMathTex("z")).svg).toContain("z");

    setDefaultMathProvider(original);
  });

  it("exposes a MathJax provider with SVG output", async () => {
    const svg = await new MathJaxSvgProvider().renderToSvg("x+1");
    expect(svg).toContain("<svg");
  });
});
