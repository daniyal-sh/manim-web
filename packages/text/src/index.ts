import { MathTex, Text, Tex, TexTemplateLibrary, type TexTemplate } from "@manim-web/core";

export interface MathProvider {
  renderToSvg(tex: string, displayMode?: boolean, options?: MathProviderRenderOptions): Promise<string>;
}

export interface MathProviderRenderOptions {
  texTemplate?: TexTemplate;
  tex_template?: TexTemplate;
  texEnvironment?: string | null;
  tex_environment?: string | null;
}

export interface MathProviderCacheStats {
  hits: number;
  misses: number;
  size: number;
}

export interface MathTexCreationOptions {
  provider?: MathProvider;
  fontSize?: number;
  color?: string;
  displayMode?: boolean;
  display_mode?: boolean;
  texTemplate?: TexTemplate;
  tex_template?: TexTemplate;
  texEnvironment?: string | null;
  tex_environment?: string | null;
}

export type MathTexWithSvg<T extends MathTex = MathTex> = T & {
  svg: string;
  displayMode: boolean;
};

export class PlainMathProvider implements MathProvider {
  async renderToSvg(tex: string, _displayMode = true, options: MathProviderRenderOptions = {}): Promise<string> {
    return plainSvg(texBody(tex, options));
  }
}

export class MathJaxSvgProvider implements MathProvider {
  private renderer?: Promise<(tex: string, displayMode?: boolean, packages?: string[]) => string>;

  async renderToSvg(tex: string, displayMode = true, options: MathProviderRenderOptions = {}): Promise<string> {
    this.renderer ??= createMathJaxRenderer();
    return (await this.renderer)(texBody(tex, options), displayMode, mathJaxPackages(options.texTemplate ?? options.tex_template));
  }
}

export class CachedMathProvider implements MathProvider {
  private readonly cache = new Map<string, string>();
  private hits = 0;
  private misses = 0;

  constructor(public provider: MathProvider = new MathJaxSvgProvider()) {}

  async renderToSvg(tex: string, displayMode = true, options: MathProviderRenderOptions = {}): Promise<string> {
    const key = `${displayMode ? "display" : "inline"}:${templateHash(options)}:${tex}`;
    const cached = this.cache.get(key);
    if (cached !== undefined) {
      this.hits += 1;
      return cached;
    }
    this.misses += 1;
    const svg = await this.provider.renderToSvg(tex, displayMode, options);
    this.cache.set(key, svg);
    return svg;
  }

  clear(): this {
    this.cache.clear();
    this.hits = 0;
    this.misses = 0;
    return this;
  }

  getStats(): MathProviderCacheStats {
    return { hits: this.hits, misses: this.misses, size: this.cache.size };
  }

  get_stats(): MathProviderCacheStats {
    return this.getStats();
  }
}

const defaultProvider = new CachedMathProvider(new MathJaxSvgProvider());

export async function createMathTex(tex: string, options: MathTexCreationOptions = {}): Promise<MathTexWithSvg> {
  const provider = options.provider ?? defaultProvider;
  const displayMode = options.displayMode ?? options.display_mode ?? true;
  const renderOptions = providerRenderOptions(options);
  const svg = await provider.renderToSvg(tex, displayMode, renderOptions);
  const textOptions: { fontSize?: number; color?: string } = {};
  if (options.fontSize !== undefined) textOptions.fontSize = options.fontSize;
  if (options.color !== undefined) textOptions.color = options.color;
  const mathTex = new MathTex(tex, { ...textOptions, ...renderOptions });
  mathTex.setRenderedSvg(colorizeSvg(svg, options.color), svgMetadata(svg, tex));
  Object.assign(mathTex, { svg, displayMode });
  return mathTex as MathTexWithSvg;
}

export async function createTex(tex: string, options: MathTexCreationOptions = {}): Promise<MathTexWithSvg<Tex>> {
  const provider = options.provider ?? defaultProvider;
  const displayMode = options.displayMode ?? options.display_mode ?? false;
  const renderOptions = providerRenderOptions(options);
  const svg = await provider.renderToSvg(tex, displayMode, renderOptions);
  const textOptions: { fontSize?: number; color?: string } = {};
  if (options.fontSize !== undefined) textOptions.fontSize = options.fontSize;
  if (options.color !== undefined) textOptions.color = options.color;
  const texMobject = new Tex(tex, { ...textOptions, ...renderOptions });
  texMobject.setRenderedSvg(colorizeSvg(svg, options.color), svgMetadata(svg, tex));
  Object.assign(texMobject, { svg, displayMode });
  return texMobject as MathTexWithSvg<Tex>;
}

export function getDefaultMathProvider(): CachedMathProvider {
  return defaultProvider;
}

export function setDefaultMathProvider(provider: MathProvider): CachedMathProvider {
  defaultProvider.clear();
  defaultProvider.provider = provider;
  return defaultProvider;
}

async function createMathJaxRenderer(): Promise<(tex: string, displayMode?: boolean, packages?: string[]) => string> {
  try {
    const [{ mathjax }, { TeX }, { SVG }, { liteAdaptor }, { RegisterHTMLHandler }] = await Promise.all([
      import("mathjax-full/js/mathjax.js"),
      import("mathjax-full/js/input/tex.js"),
      import("mathjax-full/js/output/svg.js"),
      import("mathjax-full/js/adaptors/liteAdaptor.js"),
      import("mathjax-full/js/handlers/html.js")
    ]);
    const adaptor = liteAdaptor();
    RegisterHTMLHandler(adaptor);
    const svgOutput = new SVG({ fontCache: "none" });
    const documents = new Map<string, ReturnType<typeof mathjax.document>>();
    return (tex: string, displayMode = true, packages = ["base", "ams"]) => {
      const key = packages.join(",");
      let html = documents.get(key);
      if (!html) {
        html = mathjax.document("", { InputJax: new TeX({ packages }), OutputJax: svgOutput });
        documents.set(key, html);
      }
      return adaptor.outerHTML(html.convert(tex, { display: displayMode }));
    };
  } catch {
    return (tex: string) => plainSvg(tex);
  }
}

function providerRenderOptions(options: MathTexCreationOptions): MathProviderRenderOptions {
  const renderOptions: MathProviderRenderOptions = {};
  const template = options.texTemplate ?? options.tex_template;
  const environment = options.texEnvironment ?? options.tex_environment;
  if (template !== undefined) renderOptions.texTemplate = template;
  if (environment !== undefined) renderOptions.texEnvironment = environment;
  return renderOptions;
}

function texBody(tex: string, options: MathProviderRenderOptions): string {
  const environment = options.texEnvironment ?? options.tex_environment;
  return environment ? `\\begin{${environment}}\n${tex}\n\\end{${environment}}` : tex;
}

function templateHash(options: MathProviderRenderOptions): string {
  const template = options.texTemplate ?? options.tex_template;
  const environment = options.texEnvironment ?? options.tex_environment ?? "";
  return `${environment}:${template?.preamble ?? ""}:${template?.texCompiler ?? ""}:${template?.outputFormat ?? ""}`;
}

function mathJaxPackages(template?: TexTemplate): string[] {
  const packages = new Set(["base", "ams"]);
  const preamble = template?.preamble ?? "";
  for (const match of preamble.matchAll(/\\usepackage(?:\[[^\]]*])?{([^}]+)}/g)) {
    for (const pkg of match[1]!.split(",").map((value) => value.trim())) {
      if (["color", "cancel", "mathtools", "amsmath", "amssymb", "mathrsfs"].includes(pkg)) packages.add(pkg === "amsmath" || pkg === "amssymb" ? "ams" : pkg);
    }
  }
  return [...packages];
}

function plainSvg(tex: string): string {
  const escaped = tex.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${escaped.length * 12}" height="32"><text x="0" y="24" font-size="24">${escaped}</text></svg>`;
}

function svgMetadata(svg: string, source: string): { width?: number; height?: number; viewBox?: readonly [number, number, number, number]; source: string } {
  const viewBox = parseSvgViewBox(svg);
  const width = numberFromSvgAttr(svg, "width");
  const height = numberFromSvgAttr(svg, "height");
  return { ...(width !== undefined ? { width } : {}), ...(height !== undefined ? { height } : {}), ...(viewBox ? { viewBox } : {}), source };
}

function parseSvgViewBox(svg: string): readonly [number, number, number, number] | undefined {
  const match = svg.match(/\bviewBox=["']([^"']+)["']/i);
  const values = match?.[1]?.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi)?.map(Number);
  return values && values.length >= 4 ? [values[0]!, values[1]!, values[2]!, values[3]!] : undefined;
}

function numberFromSvgAttr(svg: string, attr: string): number | undefined {
  const match = svg.match(new RegExp(`\\b${attr}=["']([^"']+)["']`, "i"));
  if (!match) return undefined;
  const value = Number.parseFloat(match[1]!);
  return Number.isFinite(value) ? value : undefined;
}

function colorizeSvg(svg: string, color: string | undefined): string {
  if (!color) return svg;
  if (/\bfill=/.test(svg)) return svg;
  return svg.replace("<svg", `<svg fill="${color}"`);
}

export { MathTex, Tex, Text, TexTemplateLibrary };
export { TexTemplate } from "@manim-web/core";
