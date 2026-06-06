export type Color = string;
export type RgbColor = [number, number, number];
export type HslColor = [number, number, number];

export const WHITE = "#ffffff";
export const BLACK = "#000000";
export const LIGHTER_GREY = "#dddddd";
export const LIGHTER_GRAY = LIGHTER_GREY;
export const LIGHT_GREY = "#bbbbbb";
export const LIGHT_GRAY = LIGHT_GREY;
export const GREY_A = LIGHTER_GREY;
export const GRAY_A = GREY_A;
export const GREY_B = LIGHT_GREY;
export const GRAY_B = GREY_B;
export const GREY_C = "#888888";
export const GRAY_C = GREY_C;
export const GREY_D = "#444444";
export const GRAY_D = GREY_D;
export const GREY_E = "#222222";
export const GRAY_E = GREY_E;
export const DARK_GREY = GREY_D;
export const DARK_GRAY = DARK_GREY;
export const DARKER_GREY = GREY_E;
export const DARKER_GRAY = DARKER_GREY;

export const BLUE_A = "#c7e9f1";
export const BLUE_B = "#9cdceb";
export const BLUE_C = "#58c4dd";
export const BLUE_D = "#29abca";
export const BLUE_E = "#1c758a";
export const TEAL_A = "#acead7";
export const TEAL_B = "#76ddc0";
export const TEAL_C = "#5cd0b3";
export const TEAL_D = "#55c1a7";
export const TEAL_E = "#49a88f";
export const GREEN_A = "#c9e2ae";
export const GREEN_B = "#a6cf8c";
export const GREEN_C = "#83c167";
export const GREEN_D = "#77b05d";
export const GREEN_E = "#699c52";
export const YELLOW_A = "#fff1b6";
export const YELLOW_B = "#ffea94";
export const YELLOW_C = "#ffff00";
export const YELLOW_D = "#f4d345";
export const YELLOW_E = "#e8c11c";
export const GOLD_A = "#f7c797";
export const GOLD_B = "#f9b775";
export const GOLD_C = "#f0ac5f";
export const GOLD_D = "#e1a158";
export const GOLD_E = "#c78d46";
export const RED_A = "#f7a1a3";
export const RED_B = "#ff8080";
export const RED_C = "#fc6255";
export const RED_D = "#e65a4c";
export const RED_E = "#cf5044";
export const MAROON_A = "#ecabc1";
export const MAROON_B = "#ec92ab";
export const MAROON_C = "#c55f73";
export const MAROON_D = "#a24d61";
export const MAROON_E = "#94424f";
export const PURPLE_A = "#caa3e8";
export const PURPLE_B = "#b189c6";
export const PURPLE_C = "#9a72ac";
export const PURPLE_D = "#715582";
export const PURPLE_E = "#644172";

export const RED = "#fc6255";
export const MAROON = "#c55f73";
export const GREEN = "#83c167";
export const TEAL = "#5cd0b3";
export const BLUE = "#58c4dd";
export const DARK_BLUE = "#236b8e";
export const YELLOW = "#ffff00";
export const GOLD = "#f0ac5f";
export const PURPLE = "#9a72ac";
export const PINK = "#d147bd";
export const ORANGE = "#ff862f";
export const GREY = "#888888";
export const GRAY = GREY;
export const PURE_RED = "#ff0000";
export const PURE_GREEN = "#00ff00";
export const PURE_BLUE = "#0000ff";
export const PURE_GREEN_SCREEN = "#00ff00";

const COLOR_CONSTANTS: Record<string, string> = {
  WHITE,
  BLACK,
  LIGHTER_GREY,
  LIGHTER_GRAY,
  LIGHT_GREY,
  LIGHT_GRAY,
  GREY_A,
  GRAY_A,
  GREY_B,
  GRAY_B,
  GREY_C,
  GRAY_C,
  GREY_D,
  GRAY_D,
  GREY_E,
  GRAY_E,
  DARK_GREY,
  DARK_GRAY,
  DARKER_GREY,
  DARKER_GRAY,
  BLUE_A,
  BLUE_B,
  BLUE_C,
  BLUE_D,
  BLUE_E,
  TEAL_A,
  TEAL_B,
  TEAL_C,
  TEAL_D,
  TEAL_E,
  GREEN_A,
  GREEN_B,
  GREEN_C,
  GREEN_D,
  GREEN_E,
  YELLOW_A,
  YELLOW_B,
  YELLOW_C,
  YELLOW_D,
  YELLOW_E,
  GOLD_A,
  GOLD_B,
  GOLD_C,
  GOLD_D,
  GOLD_E,
  RED_A,
  RED_B,
  RED_C,
  RED_D,
  RED_E,
  MAROON_A,
  MAROON_B,
  MAROON_C,
  MAROON_D,
  MAROON_E,
  PURPLE_A,
  PURPLE_B,
  PURPLE_C,
  PURPLE_D,
  PURPLE_E,
  RED,
  MAROON,
  GREEN,
  TEAL,
  BLUE,
  DARK_BLUE,
  YELLOW,
  GOLD,
  PURPLE,
  PINK,
  ORANGE,
  GREY,
  GRAY,
  PURE_RED,
  PURE_GREEN,
  PURE_BLUE,
  PURE_GREEN_SCREEN
};

const NAMED_COLORS = new Map<string, string>(
  Object.entries(COLOR_CONSTANTS).flatMap(([name, value]) => [
    [name.toLowerCase(), value],
    [name.toLowerCase().replaceAll("_", ""), value]
  ])
);

export function normalizeColor(color: Color): string {
  return colorToHex(color);
}

export function normalize_color(color: Color): string {
  return normalizeColor(color);
}

export function interpolateColor(a: Color, b: Color, alpha: number): Color {
  const [ar, ag, ab] = colorToRgb(a);
  const [br, bg, bb] = colorToRgb(b);
  const t = clamp01(alpha);
  return rgbToHex([ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t]);
}

export function interpolate_color(a: Color, b: Color, alpha: number): Color {
  return interpolateColor(a, b, alpha);
}

export function colorToRgb(color: Color): RgbColor {
  const value = color.trim().toLowerCase();
  const named = NAMED_COLORS.get(value);
  if (named) return colorToRgb(named);

  const hex = value.startsWith("#") ? value.slice(1) : value;
  if (/^[0-9a-f]{3}$/i.test(hex)) {
    return [
      Number.parseInt(hex[0]! + hex[0]!, 16),
      Number.parseInt(hex[1]! + hex[1]!, 16),
      Number.parseInt(hex[2]! + hex[2]!, 16)
    ];
  }
  if (/^[0-9a-f]{6}$/i.test(hex)) {
    return [
      Number.parseInt(hex.slice(0, 2), 16),
      Number.parseInt(hex.slice(2, 4), 16),
      Number.parseInt(hex.slice(4, 6), 16)
    ];
  }

  const rgb = value.match(/^rgba?\(([^)]+)\)$/);
  if (rgb) {
    const parts = rgb[1]!.split(",").map((part) => Number.parseFloat(part.trim()));
    return [clampByte(parts[0] ?? 255), clampByte(parts[1] ?? 255), clampByte(parts[2] ?? 255)];
  }

  const hsl = value.match(/^hsla?\(([^)]+)\)$/);
  if (hsl) {
    const [h = 0, s = 0, l = 100] = hsl[1]!.split(",").map((part) => Number.parseFloat(part.trim()));
    return hslToRgb(h, s / 100, l / 100);
  }

  return [255, 255, 255];
}

export function color_to_rgb(color: Color): RgbColor {
  return colorToRgb(color);
}

export function colorToIntRgb(color: Color): RgbColor {
  return colorToRgb(color);
}

export function color_to_int_rgb(color: Color): RgbColor {
  return colorToIntRgb(color);
}

export function colorToFloatRgb(color: Color): [number, number, number] {
  const [r, g, b] = colorToRgb(color);
  return [r / 255, g / 255, b / 255];
}

export function color_to_float_rgb(color: Color): [number, number, number] {
  return colorToFloatRgb(color);
}

export function rgbToHex(rgb: readonly [number, number, number] | readonly number[]): Color {
  return `#${rgb.slice(0, 3).map((value) => clampByte(value).toString(16).padStart(2, "0")).join("")}`;
}

export function rgb_to_hex(rgb: readonly [number, number, number] | readonly number[]): Color {
  return rgbToHex(rgb);
}

export function rgbToColor(rgb: readonly [number, number, number] | readonly number[]): Color {
  return rgbToHex(rgb);
}

export function rgb_to_color(rgb: readonly [number, number, number] | readonly number[]): Color {
  return rgbToColor(rgb);
}

export function hexToRgb(color: Color): RgbColor {
  return colorToRgb(color);
}

export function hex_to_rgb(color: Color): RgbColor {
  return hexToRgb(color);
}

export function colorToHex(color: Color): Color {
  return rgbToHex(colorToRgb(color));
}

export function color_to_hex(color: Color): Color {
  return colorToHex(color);
}

export function colorGradient(colors: readonly Color[], length: number): Color[] {
  if (length <= 0) return [];
  if (colors.length === 0) return Array.from({ length }, () => WHITE);
  if (colors.length === 1) return Array.from({ length }, () => colorToHex(colors[0]!));
  if (length === 1) return [colorToHex(colors[0]!)];
  const spans = colors.length - 1;
  return Array.from({ length }, (_, index) => {
    const scaled = (index / (length - 1)) * spans;
    const span = Math.min(spans - 1, Math.floor(scaled));
    return interpolateColor(colors[span]!, colors[span + 1]!, scaled - span);
  });
}

export function color_gradient(colors: readonly Color[], length: number): Color[] {
  return colorGradient(colors, length);
}

export function averageColor(...colors: Color[]): Color {
  if (colors.length === 0) return WHITE;
  const totals = colors.reduce(
    (acc, color) => {
      const [r, g, b] = colorToRgb(color);
      return [acc[0] + r, acc[1] + g, acc[2] + b] as [number, number, number];
    },
    [0, 0, 0] as [number, number, number]
  );
  return rgbToHex([totals[0] / colors.length, totals[1] / colors.length, totals[2] / colors.length]);
}

export function average_color(...colors: Color[]): Color {
  return averageColor(...colors);
}

export function invertColor(color: Color): Color {
  const [r, g, b] = colorToRgb(color);
  return rgbToHex([255 - r, 255 - g, 255 - b]);
}

export function invert_color(color: Color): Color {
  return invertColor(color);
}

export function colorToHsl(color: Color): HslColor {
  const [rByte, gByte, bByte] = colorToRgb(color);
  const r = rByte / 255;
  const g = gByte / 255;
  const b = bByte / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  if (max === min) return [0, 0, lightness];
  const delta = max - min;
  const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  const hue =
    max === r
      ? (g - b) / delta + (g < b ? 6 : 0)
      : max === g
        ? (b - r) / delta + 2
        : (r - g) / delta + 4;
  return [(hue / 6) * 360, saturation, lightness];
}

export function color_to_hsl(color: Color): HslColor {
  return colorToHsl(color);
}

export function hslToHex(hue: number, saturation: number, lightness: number): Color {
  return rgbToHex(hslToRgb(hue, saturation, lightness));
}

export function hsl_to_hex(hue: number, saturation: number, lightness: number): Color {
  return hslToHex(hue, saturation, lightness);
}

export function lightenColor(color: Color, alpha: number): Color {
  return interpolateColor(color, WHITE, alpha);
}

export function lighten_color(color: Color, alpha: number): Color {
  return lightenColor(color, alpha);
}

export function darkenColor(color: Color, alpha: number): Color {
  return interpolateColor(color, BLACK, alpha);
}

export function darken_color(color: Color, alpha: number): Color {
  return darkenColor(color, alpha);
}

function hslToRgb(hue: number, saturation: number, lightness: number): RgbColor {
  const h = (((hue % 360) + 360) % 360) / 360;
  const s = clamp01(saturation);
  const l = clamp01(lightness);
  if (s === 0) return [l * 255, l * 255, l * 255].map(clampByte) as [number, number, number];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [hueToRgb(p, q, h + 1 / 3), hueToRgb(p, q, h), hueToRgb(p, q, h - 1 / 3)].map((value) => clampByte(value * 255)) as [number, number, number];
}

function hueToRgb(p: number, q: number, tInput: number): number {
  let t = tInput;
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}

function clampByte(value: number): number {
  return Math.min(255, Math.max(0, Math.round(value)));
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
