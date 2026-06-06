import {
  ApplyMethod,
  Arrow,
  BarChart,
  BraceBetweenPoints,
  ChangeDecimalToValue,
  Circle,
  Create,
  DecimalNumber,
  Dot,
  FadeIn,
  FadeOut,
  Indicate,
  LaggedStart,
  Line,
  Mobject,
  MovingCameraScene,
  NumberPlane,
  Polygon,
  Rectangle,
  Rotate,
  Scene,
  Text,
  Transform,
  VGroup,
  VMobject,
  createPreviewControls,
  createMathTex,
  linear,
  previewScene,
  type PreviewController
} from "@manim-web/all";

type LessonEntry = {
  id: string;
  title: string;
  domain: "Math" | "Physics" | "Computer Science";
  question: string;
  steps: string[];
  make: () => Scene | Promise<Scene>;
};

const C = {
  bg: "#090d13",
  panel: "#111827",
  panel2: "#17202b",
  grid: "#253244",
  text: "#f7fafc",
  muted: "#b8c4d0",
  blue: "#4fc3f7",
  green: "#83c167",
  yellow: "#ffca28",
  red: "#fc6255",
  violet: "#b48cff",
  orange: "#ff9f45"
};

class CalculusSlopeAreaLesson extends MovingCameraScene {
  constructor(config = {}, private readonly formulaMobject?: Mobject) {
    super(config);
  }

  override construct(): void {
    this.nextSection("Derivative to integral");
    const title = makeTitle("Calculus", "The derivative is local; the integral is accumulated");
    const leftLabel = label("local slope: zoom into one point", [-3.35, 2.35, 0], C.yellow);
    const rightLabel = label("accumulated area: add many tiny pieces", [3.15, 2.35, 0], C.green);
    const plane = new NumberPlane([-3, 3, 1], [-1, 4, 1], {
      x_length: 5.4,
      y_length: 3.6,
      background_line_style: { stroke: C.grid, strokeWidth: 1, opacity: 0.7 },
      axis_config: { include_ticks: true, include_numbers: true, font_size: 14, line_to_number_buff: 0.12 }
    }).moveTo([-3.25, 0.1, 0]);
    const f = (x: number) => 0.42 * x * x + 0.15;
    const graph = plane.plot(f, { stroke: C.blue, strokeWidth: 5 });
    const formula = (this.formulaMobject?.copy() ?? equationPanel("f(x) = 0.42 x^2 + 0.15", [-3.25, -2.42, 0], C.blue, 23)).moveTo([-3.25, -2.42, 0]);
    const slopeValue = new DecimalNumber(-1.68, { numDecimalPlaces: 2, includeSign: true }).scale(0.58).moveTo([0.05, 1.32, 0]);
    const slopeText = label("slope", [-0.72, 1.32, 0], C.yellow);
    const makeDot = (x: number) => new Dot(plane.c2p(x, f(x)), 0.08, C.text);
    const makeGuide = (x: number) => new Line(plane.c2p(x, 0), plane.c2p(x, f(x)), { stroke: C.green, strokeWidth: 2 });
    const makeTangent = (x: number) => {
      const slope = 0.84 * x;
      return new Line(plane.c2p(x - 0.75, f(x) - 0.75 * slope), plane.c2p(x + 0.75, f(x) + 0.75 * slope), { stroke: C.yellow, strokeWidth: 5 });
    };
    const dot = makeDot(-2);
    const guide = makeGuide(-2);
    const tangent = makeTangent(-2);
    const dxBrace = new BraceBetweenPoints(plane.c2p(-2.0, -0.55), plane.c2p(-1.05, -0.55), { stroke: C.green, strokeWidth: 3 });
    const dxText = label("shrink dx, secant becomes tangent", [-3.3, -1.9, 0], C.green);

    const areaPlane = new NumberPlane([0, 4, 1], [0, 5, 1], {
      x_length: 4.2,
      y_length: 3.1,
      background_line_style: { stroke: C.grid, strokeWidth: 1, opacity: 0.58 },
      axis_config: { include_ticks: true, include_numbers: true, font_size: 13, line_to_number_buff: 0.12 }
    }).moveTo([3.25, 0.1, 0]);
    const g = (x: number) => 0.28 * x * x + 0.25;
    const areaGraph = areaPlane.plot(g, { stroke: C.blue, strokeWidth: 5 });
    const roughRects = areaPlane.getRiemannRectangles(areaGraph, [0, 4, 0.8], { input_sample_type: "center", fill: C.orange, opacity: 0.42, stroke: C.bg, strokeWidth: 1 });
    const fineRects = areaPlane.getRiemannRectangles(areaGraph, [0, 4, 0.32], { input_sample_type: "center", fill: C.green, opacity: 0.5, stroke: C.bg, strokeWidth: 1 });
    const areaValue = new DecimalNumber(0, { numDecimalPlaces: 2 }).scale(0.58).moveTo([5.35, -1.85, 0]);
    const areaText = label("area estimate", [4.15, -1.85, 0], C.green);

    this.add(title);
    this.play(new FadeIn(leftLabel), new FadeIn(rightLabel), new Create(plane), new Create(graph), new FadeIn(formula), { runTime: 1.25, lagRatio: 0.08 });
    this.play(new FadeIn(dot), new Create(guide), new Create(tangent), new FadeIn(slopeText), new FadeIn(slopeValue), new Create(dxBrace), new FadeIn(dxText), { runTime: 1.2, lagRatio: 0.08 });
    this.play(
      new Transform(dot, makeDot(-0.25), { runTime: 1.55, rateFunc: linear }),
      new Transform(guide, makeGuide(-0.25), { runTime: 1.55, rateFunc: linear }),
      new Transform(tangent, makeTangent(-0.25), { runTime: 1.55, rateFunc: linear }),
      new ChangeDecimalToValue(slopeValue, -0.21, { runTime: 1.55, rateFunc: linear })
    );
    this.play(
      new Transform(dot, makeDot(2.05), { runTime: 1.55, rateFunc: linear }),
      new Transform(guide, makeGuide(2.05), { runTime: 1.55, rateFunc: linear }),
      new Transform(tangent, makeTangent(2.05), { runTime: 1.55, rateFunc: linear }),
      new ChangeDecimalToValue(slopeValue, 1.72, { runTime: 1.55, rateFunc: linear })
    );
    this.play(new Create(areaPlane), new Create(areaGraph), new FadeIn(roughRects), new FadeIn(areaText), new FadeIn(areaValue), { runTime: 1.25, lagRatio: 0.08 });
    this.play(new Transform(roughRects, fineRects, { runTime: 1.5 }), new ChangeDecimalToValue(areaValue, 4.41, { runTime: 1.5, rateFunc: linear }));
    this.play(new Indicate(areaValue, { scale_factor: 1.18, run_time: 0.8 }), new Indicate(tangent, { scale_factor: 1.05, run_time: 0.8 }));
    this.wait(1.0);
    this.closeCurrentSection();
  }
}

class LinearTransformationLesson extends MovingCameraScene {
  constructor(config = {}, private readonly matrixMobject?: Mobject) {
    super(config);
  }

  override construct(): void {
    this.nextSection("Matrix as motion");
    const title = makeTitle("Linear algebra", "A matrix is a machine that moves every point in space");
    const subtitle = label("Watch the grid, unit square, and basis vectors all obey the same rule", [0, 2.45, 0], C.muted);
    const grid = makeGrid(11, 7, 0.45, C.grid).moveTo([-2.55, -0.05, 0]);
    const transformedGrid = transformGrid(grid, (x, y) => [1.16 * x + 0.62 * y, 0.2 * x + 0.92 * y]).moveTo([-2.55, -0.05, 0]);
    const square = new Polygon([[-0.45, -0.45, 0], [0.45, -0.45, 0], [0.45, 0.45, 0], [-0.45, 0.45, 0]], { fill: C.blue, stroke: C.text, strokeWidth: 3, opacity: 0.32 }).moveTo([-2.55, -0.05, 0]);
    const squareCorners: Array<readonly [number, number]> = [[-0.45, -0.45], [0.45, -0.45], [0.45, 0.45], [-0.45, 0.45]];
    const squareTarget = new Polygon(
      squareCorners.map(([x, y]) => [-2.55 + 1.16 * x + 0.62 * y, -0.05 + 0.2 * x + 0.92 * y, 0]),
      { fill: C.green, stroke: C.text, strokeWidth: 3, opacity: 0.42 }
    );
    const iArrow = new Arrow([-2.55, -0.05, 0], [-1.45, -0.05, 0], { stroke: C.yellow, strokeWidth: 5 });
    const jArrow = new Arrow([-2.55, -0.05, 0], [-2.55, 1.05, 0], { stroke: C.violet, strokeWidth: 5 });
    const iTarget = new Arrow([-2.55, -0.05, 0], [-1.28, 0.17, 0], { stroke: C.yellow, strokeWidth: 5 });
    const jTarget = new Arrow([-2.55, -0.05, 0], [-1.86, 0.96, 0], { stroke: C.violet, strokeWidth: 5 });
    const matrix = (this.matrixMobject?.copy() ?? matrixPanel([["1.16", "0.62"], ["0.20", "0.92"]])).moveTo([3.05, 0.95, 0]);
    const det = new DecimalNumber(0, { numDecimalPlaces: 2 }).scale(0.62).moveTo([3.45, -0.55, 0]);
    const detLabel = label("area scale = determinant", [2.05, -0.55, 0], C.green);
    const eigenLine = new Line([1.75, -1.75, 0], [4.75, -0.75, 0], { stroke: C.orange, strokeWidth: 3, opacity: 0.55 });
    const eigenVector = new Arrow([2.3, -1.57, 0], [3.65, -1.12, 0], { stroke: C.orange, strokeWidth: 6 });
    const eigenText = label("eigenvectors keep direction; only length changes", [3.2, -2.25, 0], C.orange);

    this.add(title);
    this.play(new FadeIn(subtitle), new Create(grid), new FadeIn(square), new Create(iArrow), new Create(jArrow), { runTime: 1.35, lagRatio: 0.08 });
    this.play(new FadeIn(matrix), new FadeIn(detLabel), new FadeIn(det), { runTime: 0.9, lagRatio: 0.08 });
    this.play(
      new Transform(grid, transformedGrid, { runTime: 2.0, rateFunc: linear }),
      new Transform(square, squareTarget, { runTime: 2.0, rateFunc: linear }),
      new Transform(iArrow, iTarget, { runTime: 2.0, rateFunc: linear }),
      new Transform(jArrow, jTarget, { runTime: 2.0, rateFunc: linear }),
      new ChangeDecimalToValue(det, 0.94, { runTime: 2.0, rateFunc: linear })
    );
    this.play(new Create(eigenLine), growAndPulse(eigenVector), new FadeIn(eigenText), { runTime: 1.4, lagRatio: 0.12 });
    this.play(new Indicate(matrix, { scale_factor: 1.08, run_time: 0.85 }), new Indicate(square, { scale_factor: 1.06, run_time: 0.85 }));
    this.wait(1.0);
    this.closeCurrentSection();
  }
}

class FourierSignalLesson extends MovingCameraScene {
  constructor(config = {}, private readonly formulaMobject?: Mobject) {
    super(config);
  }

  override construct(): void {
    this.nextSection("Fourier decomposition");
    const title = makeTitle("Fourier analysis", "Complicated waves can be built from simple rotations");
    const axis = new Line([-0.35, -1.55, 0], [5.25, -1.55, 0], { stroke: C.grid, strokeWidth: 3 });
    const yAxis = new Line([-0.35, -2.25, 0], [-0.35, 1.15, 0], { stroke: C.grid, strokeWidth: 3 });
    const wave1 = waveform(1).moveTo([2.45, -0.55, 0]);
    const wave3 = waveform(3).moveTo([2.45, -0.55, 0]);
    const wave7 = waveform(7).moveTo([2.45, -0.55, 0]);
    const circles = new VGroup(
      new Circle(0.86, { stroke: C.blue, strokeWidth: 3, opacity: 0.7 }).moveTo([-3.55, -0.15, 0]),
      new Circle(0.34, { stroke: C.green, strokeWidth: 3, opacity: 0.72 }).moveTo([-2.72, 0.06, 0]),
      new Circle(0.2, { stroke: C.yellow, strokeWidth: 3, opacity: 0.72 }).moveTo([-2.42, -0.07, 0])
    );
    const v1 = new Arrow([-3.55, -0.15, 0], [-2.75, 0.18, 0], { stroke: C.blue, strokeWidth: 5 });
    const v2 = new Arrow([-2.75, 0.18, 0], [-2.45, -0.08, 0], { stroke: C.green, strokeWidth: 5 });
    const v3 = new Arrow([-2.45, -0.08, 0], [-2.28, 0.08, 0], { stroke: C.yellow, strokeWidth: 5 });
    const connector = new Line([-2.28, 0.08, 0], [-0.35, 0.08, 0], { stroke: C.muted, strokeWidth: 2, opacity: 0.65 });
    const formula = (this.formulaMobject?.copy() ?? equationPanel("signal = sin(x) + 1/3 sin(3x) + 1/5 sin(5x) + ...", [0.9, 2.15, 0], C.text, 21)).moveTo([0.9, 2.15, 0]);
    const insight = label("frequency controls detail; amplitude controls strength", [0.85, -2.55, 0], C.green);
    const bars = new BarChart([1, 1 / 3, 1 / 5, 1 / 7], { height: 1.6, max_value: 1, bar_names: ["1x", "3x", "5x", "7x"], bar_colors: [C.blue, C.green, C.yellow, C.orange], include_value_labels: true, label_font_size: 14 }).scale(0.62).moveTo([-4.65, -1.65, 0]);

    this.add(title);
    this.play(new FadeIn(formula), new Create(circles), new Create(v1), new Create(axis), new Create(yAxis), new Create(wave1), { runTime: 1.35, lagRatio: 0.08 });
    this.play(new Create(v2), new Transform(wave1, wave3, { runTime: 1.55, rateFunc: linear }), new FadeIn(bars), { runTime: 1.55, lagRatio: 0.08 });
    this.play(new Create(v3), new Create(connector), new Transform(wave1, wave7, { runTime: 1.55, rateFunc: linear }), new FadeIn(insight), { runTime: 1.55, lagRatio: 0.08 });
    this.play(new Rotate(v1, { angle: Math.PI * 0.9, about_point: [-3.55, -0.15, 0], run_time: 1.1 }), new Indicate(bars, { scale_factor: 1.06, run_time: 1.1 }));
    this.wait(1.0);
    this.closeCurrentSection();
  }
}

class OrbitGravityLesson extends MovingCameraScene {
  constructor(config = {}, private readonly lawMobject?: Mobject) {
    super(config);
  }

  override construct(): void {
    this.nextSection("Kepler and gravity");
    const title = makeTitle("Orbital physics", "Gravity trades speed for distance while area stays fair");
    const center = [-1.45, -0.2, 0] as const;
    const ellipse = ellipsePath(center, 2.7, 1.35, { stroke: C.blue, strokeWidth: 5 });
    const sun = new VGroup(new Circle(0.18, { fill: C.yellow, stroke: C.text, strokeWidth: 2, opacity: 0.95 }).moveTo([-2.45, -0.2, 0]), label("Sun", [-2.45, -0.62, 0], C.yellow));
    const planet = new Dot(ellipsePoint(center, 2.7, 1.35, 2.5), 0.11, C.green);
    const fastPlanet = new Dot(ellipsePoint(center, 2.7, 1.35, 5.75), 0.11, C.green);
    const slowPlanet = new Dot(ellipsePoint(center, 2.7, 1.35, 1.25), 0.11, C.green);
    const nearSector = new Polygon([[-2.45, -0.2, 0], ellipsePoint(center, 2.7, 1.35, 5.45), ellipsePoint(center, 2.7, 1.35, 6.08)], { fill: C.orange, stroke: C.orange, opacity: 0.34 });
    const farSector = new Polygon([[-2.45, -0.2, 0], ellipsePoint(center, 2.7, 1.35, 0.86), ellipsePoint(center, 2.7, 1.35, 1.64)], { fill: C.violet, stroke: C.violet, opacity: 0.34 });
    const speed = new DecimalNumber(0.7, { numDecimalPlaces: 2, unit: " v" }).scale(0.62).moveTo([4.0, 0.85, 0]);
    const speedLabel = label("orbital speed", [2.65, 0.85, 0], C.green);
    const velocitySlow = new Arrow([1.4, 1.05, 0], [2.05, 0.82, 0], { stroke: C.green, strokeWidth: 5 });
    const velocityFast = new Arrow([-4.05, -0.78, 0], [-2.65, -1.08, 0], { stroke: C.green, strokeWidth: 5 });
    const law = (this.lawMobject?.copy() ?? equationPanel("area swept per second stays constant", [3.25, -0.35, 0], C.text, 23)).moveTo([3.25, -0.35, 0]);
    const energy = new BarChart([0.62, 0.38], { height: 1.4, max_value: 1, bar_names: ["K", "U"], bar_colors: [C.green, C.violet], include_value_labels: false, label_font_size: 16 }).scale(0.62).moveTo([3.55, -1.8, 0]);
    const energyHot = new BarChart([0.88, 0.18], { height: 1.4, max_value: 1, bar_names: ["K", "U"], bar_colors: [C.green, C.violet], include_value_labels: false, label_font_size: 16 }).scale(0.62).moveTo([3.55, -1.8, 0]);

    this.add(title);
    this.play(new Create(ellipse), new FadeIn(sun), new FadeIn(planet), { runTime: 1.2, lagRatio: 0.08 });
    this.play(new FadeIn(farSector), new Create(velocitySlow), new FadeIn(speedLabel), new FadeIn(speed), new FadeIn(law), new FadeIn(energy), { runTime: 1.25, lagRatio: 0.08 });
    this.play(
      new Transform(planet, slowPlanet, { runTime: 1.2, rateFunc: linear }),
      new ChangeDecimalToValue(speed, 0.62, { runTime: 1.2, rateFunc: linear }),
      new Indicate(farSector, { scale_factor: 1.06, run_time: 1.0 })
    );
    this.play(
      new Transform(planet, fastPlanet, { runTime: 1.65, rateFunc: linear }),
      new FadeOut(velocitySlow),
      new Create(velocityFast),
      new FadeIn(nearSector),
      new ChangeDecimalToValue(speed, 1.84, { runTime: 1.65, rateFunc: linear }),
      new Transform(energy, energyHot, { runTime: 1.65, rateFunc: linear })
    );
    this.play(new Indicate(law, { scale_factor: 1.08, run_time: 0.85 }), new Indicate(nearSector, { scale_factor: 1.08, run_time: 0.85 }));
    this.wait(1.0);
    this.closeCurrentSection();
  }
}

class DijkstraLesson extends MovingCameraScene {
  constructor(config = {}, private readonly ruleMobject?: Mobject) {
    super(config);
  }

  override construct(): void {
    this.nextSection("Dijkstra shortest path");
    const title = makeTitle("Computer science", "Dijkstra grows certainty from the start node outward");
    const positions: Record<string, readonly [number, number, number]> = {
      A: [-4.5, 0.9, 0],
      B: [-2.35, 1.75, 0],
      C: [-2.3, -0.15, 0],
      D: [0.0, 1.1, 0],
      E: [0.15, -1.05, 0],
      F: [2.55, 0.1, 0],
      G: [4.45, 0.9, 0]
    };
    const edges: Array<[string, string, number]> = [["A", "B", 4], ["A", "C", 2], ["B", "D", 5], ["B", "C", 1], ["C", "D", 8], ["C", "E", 10], ["D", "E", 2], ["D", "F", 6], ["E", "F", 3], ["F", "G", 1], ["D", "G", 9]];
    const edgeGroup = new VGroup(...edges.map(([a, b, w]) => weightedEdge(positions[a]!, positions[b]!, w)));
    const nodes = new VGroup(...Object.entries(positions).map(([name, pos]) => node(name, pos)));
    const distanceLabels: Record<string, Text> = {};
    for (const [name, pos] of Object.entries(positions)) distanceLabels[name] = label(name === "A" ? "0" : "inf", [pos[0], pos[1] - 0.54, 0], name === "A" ? C.green : C.muted, 17);
    const distGroup = new VGroup(...Object.values(distanceLabels));
    const rule = (this.ruleMobject?.copy() ?? equationPanel("relax edge: new distance = min(old, current + weight)", [0, -2.55, 0], C.text, 21)).moveTo([0, -2.55, 0]);
    const frontier = label("frontier chooses the smallest tentative distance", [0, 2.65, 0], C.yellow);
    const path = new VGroup(
      new Line(positions.A, positions.C, { stroke: C.green, strokeWidth: 7 }),
      new Line(positions.C, positions.B, { stroke: C.green, strokeWidth: 7 }),
      new Line(positions.B, positions.D, { stroke: C.green, strokeWidth: 7 }),
      new Line(positions.D, positions.E, { stroke: C.green, strokeWidth: 7 }),
      new Line(positions.E, positions.F, { stroke: C.green, strokeWidth: 7 }),
      new Line(positions.F, positions.G, { stroke: C.green, strokeWidth: 7 })
    );
    const finalCost = new DecimalNumber(0, { numDecimalPlaces: 0 }).scale(0.7).moveTo([4.35, -1.7, 0]);
    const finalLabel = label("shortest cost A -> G", [2.7, -1.7, 0], C.green);

    this.add(title);
    this.play(new FadeIn(frontier), new Create(edgeGroup), new LaggedStart(...nodes.submobjects.map((m) => new FadeIn(m)), { lagRatio: 0.05, runTime: 1.1 }), new FadeIn(distGroup), { runTime: 1.3 });
    this.play(new FadeIn(rule), new Indicate(nodes.submobjects[0]!, { scale_factor: 1.15, run_time: 0.8 }));
    this.play(
      updateText(distanceLabels.B!, "4", positions.B!, C.yellow),
      updateText(distanceLabels.C!, "2", positions.C!, C.yellow),
      new Indicate(edgeGroup.submobjects[0]!, { scale_factor: 1.05, run_time: 0.8 }),
      new Indicate(edgeGroup.submobjects[1]!, { scale_factor: 1.05, run_time: 0.8 })
    );
    this.play(new Indicate(nodes.submobjects[2]!, { scale_factor: 1.15, run_time: 0.85 }), updateText(distanceLabels.B!, "3", positions.B!, C.yellow), updateText(distanceLabels.E!, "12", positions.E!, C.yellow));
    this.play(new Indicate(nodes.submobjects[1]!, { scale_factor: 1.15, run_time: 0.85 }), updateText(distanceLabels.D!, "8", positions.D!, C.yellow));
    this.play(new Indicate(nodes.submobjects[3]!, { scale_factor: 1.15, run_time: 0.85 }), updateText(distanceLabels.E!, "10", positions.E!, C.yellow), updateText(distanceLabels.F!, "14", positions.F!, C.yellow), updateText(distanceLabels.G!, "17", positions.G!, C.yellow));
    this.play(new Indicate(nodes.submobjects[4]!, { scale_factor: 1.15, run_time: 0.85 }), updateText(distanceLabels.F!, "13", positions.F!, C.yellow));
    this.play(new Create(path), new FadeIn(finalLabel), new FadeIn(finalCost), new ChangeDecimalToValue(finalCost, 14, { runTime: 1.2, rateFunc: linear }), { runTime: 1.35, lagRatio: 0.08 });
    this.play(new Indicate(path, { scale_factor: 1.02, run_time: 0.8 }), new Indicate(finalCost, { scale_factor: 1.16, run_time: 0.8 }));
    this.wait(1.0);
    this.closeCurrentSection();
  }
}

class AttentionLesson extends MovingCameraScene {
  constructor(config = {}, private readonly finalMobject?: Mobject) {
    super(config);
  }

  override construct(): void {
    this.nextSection("Transformer attention");
    const title = makeTitle("Computer science", "Attention lets each token choose the context it needs");
    const tokens = ["the", "cat", "sat", "there"];
    const tokenBoxes = new VGroup(...tokens.map((token, index) => tokenBox(token, [-3.5 + index * 1.25, 1.35, 0], token === "sat" ? C.yellow : C.panel2)));
    const query = label("query: sat", [-2.25, 2.15, 0], C.yellow);
    const weights = [0.06, 0.31, 0.52, 0.11];
    const arrows = new VGroup(...weights.map((weight, index) => new Arrow([-1.0, 0.25, 0], [-3.5 + index * 1.25, 1.08, 0], { stroke: weight > 0.5 ? C.green : weight > 0.2 ? C.yellow : C.blue, strokeWidth: 2 + weight * 7, opacity: 0.45 + weight })));
    const attentionPoint = new Circle(0.12, { fill: C.green, stroke: C.text, strokeWidth: 2, opacity: 0.95 }).moveTo([-1.0, 0.25, 0]);
    const heatmap = makeHeatMap(tokens, weights).moveTo([2.95, 1.05, 0]);
    const bars = new BarChart(weights, { height: 1.75, max_value: 0.6, bar_names: tokens, bar_colors: [C.blue, C.yellow, C.green, C.blue], include_value_labels: false, label_font_size: 14 }).scale(0.68).moveTo([3.1, -1.25, 0]);
    const context = label("context vector = weighted blend of meaning", [-1.45, -1.55, 0], C.muted);
    const value = new DecimalNumber(0, { numDecimalPlaces: 2 }).scale(0.62).moveTo([-1.0, -0.32, 0]);
    const code = new VGroup(
      label("score = query dot key", [-4.25, -0.65, 0], C.blue, 18),
      label("softmax(score)", [-4.25, -1.08, 0], C.yellow, 18),
      label("sum(weight * value)", [-4.25, -1.51, 0], C.green, 18)
    );
    const final = (this.finalMobject?.copy() ?? equationPanel("sat -> cat + action + place", [0.8, -2.55, 0], C.text, 26)).moveTo([0.8, -2.55, 0]);

    this.add(title);
    this.play(new FadeIn(query), new LaggedStart(...tokenBoxes.submobjects.map((m) => new FadeIn(m)), { lagRatio: 0.08, runTime: 1.0 }), { runTime: 1.05 });
    this.play(new FadeIn(attentionPoint), new LaggedStart(...arrows.submobjects.map((m) => new Create(m)), { lagRatio: 0.08, runTime: 1.25 }), new FadeIn(value), new ChangeDecimalToValue(value, 0.52, { runTime: 1.25, rateFunc: linear }));
    this.play(new FadeIn(heatmap), new FadeIn(bars), new FadeIn(code), { runTime: 1.25, lagRatio: 0.08 });
    this.play(new Indicate(tokenBoxes.submobjects[1]!, { scale_factor: 1.1, run_time: 0.8 }), new Indicate(tokenBoxes.submobjects[2]!, { scale_factor: 1.1, run_time: 0.8 }), new Indicate(bars, { scale_factor: 1.05, run_time: 0.8 }));
    this.play(new FadeIn(context), new FadeIn(final), { runTime: 0.9, lagRatio: 0.1 });
    this.play(new Indicate(final, { scale_factor: 1.08, run_time: 0.9 }));
    this.wait(1.0);
    this.closeCurrentSection();
  }
}

const lessons: LessonEntry[] = [
  {
    id: "calculus",
    title: "Derivative To Integral",
    domain: "Math",
    question: "How do slope and area describe the same curve in two different ways?",
    steps: ["Trace a tangent along a parabola", "Read the slope as a changing number", "Refine rectangles until area becomes accumulation"],
    make: async () => new CalculusSlopeAreaLesson({ width: 1280, height: 720, frameRate: 60, background: C.bg }, await mathEquation("f(x)=0.42x^2+0.15", C.blue, 32)).renderTimeline()
  },
  {
    id: "linear-transform",
    title: "Matrix As Motion",
    domain: "Math",
    question: "What does a matrix actually do to space?",
    steps: ["Move every grid point by the same rule", "Watch basis vectors become matrix columns", "See determinant as area scale"],
    make: async () => new LinearTransformationLesson({ width: 1280, height: 720, frameRate: 60, background: C.bg }, await mathEquation("\\begin{bmatrix}1.16&0.62\\\\0.20&0.92\\end{bmatrix}", C.text, 34)).renderTimeline()
  },
  {
    id: "fourier",
    title: "Fourier Wave Builder",
    domain: "Math",
    question: "How can smooth rotations build a sharp signal?",
    steps: ["Start with one sine wave", "Add higher harmonics as smaller rotations", "Observe detail appear in the waveform"],
    make: async () => new FourierSignalLesson({ width: 1280, height: 720, frameRate: 60, background: C.bg }, await mathEquation("s(t)\\approx\\sin t+\\frac{1}{3}\\sin 3t+\\frac{1}{5}\\sin 5t+\\cdots", C.text, 28)).renderTimeline()
  },
  {
    id: "orbit",
    title: "Kepler Orbit",
    domain: "Physics",
    question: "Why does a planet speed up near the Sun?",
    steps: ["Track an elliptical orbit", "Compare near and far equal-time sectors", "Relate speed to kinetic and potential energy"],
    make: async () => new OrbitGravityLesson({ width: 1280, height: 720, frameRate: 60, background: C.bg }, await mathEquation("\\Delta A / \\Delta t = \\mathrm{constant}", C.text, 32)).renderTimeline()
  },
  {
    id: "dijkstra",
    title: "Dijkstra Shortest Path",
    domain: "Computer Science",
    question: "How does a graph search know when a shortest path is final?",
    steps: ["Keep tentative distances", "Always settle the smallest frontier node", "Recover the final path once the target is settled"],
    make: async () => new DijkstraLesson({ width: 1280, height: 720, frameRate: 60, background: C.bg }, await mathEquation("d[v]=\\min(d[v],\\,d[u]+w)", C.text, 31)).renderTimeline()
  },
  {
    id: "attention",
    title: "Transformer Attention",
    domain: "Computer Science",
    question: "How does a token decide which other words matter?",
    steps: ["Compare query and key vectors", "Softmax scores into weights", "Blend value vectors into context"],
    make: async () => new AttentionLesson({ width: 1280, height: 720, frameRate: 60, background: C.bg }, await mathEquation("\\mathrm{sat}\\rightarrow\\mathrm{cat}+\\mathrm{action}+\\mathrm{place}", C.text, 30)).renderTimeline()
  }
];

const app = document.querySelector<HTMLElement>("#app");
if (!app) throw new Error("Missing #app root");

app.innerHTML = `
  <main class="lesson-shell">
    <aside class="lesson-library">
      <p class="eyebrow">Manim-Web educational showcase</p>
      <h1>Visual lessons in math, physics, and computer science</h1>
      <p class="intro">Longer, scene-driven explanations built entirely from the current browser-native Manim-Web engine.</p>
      <div class="lesson-buttons" id="lesson-buttons"></div>
    </aside>
    <section class="lesson-stage">
      <header class="lesson-header">
        <div>
          <p id="domain" class="domain">--</p>
          <h2 id="lesson-title">--</h2>
        </div>
        <p id="question" class="question">--</p>
      </header>
      <div class="learning-card">
        <h3>What this animation teaches</h3>
        <ol id="lesson-steps"></ol>
      </div>
      <div id="preview"></div>
      <div id="controls"></div>
    </section>
  </main>
`;

const buttonHost = document.querySelector<HTMLElement>("#lesson-buttons")!;
let activeController: PreviewController | undefined;
let activeId = "";

for (const lesson of lessons) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.lesson = lesson.id;
  button.innerHTML = `<span>${lesson.domain}</span>${lesson.title}`;
  button.addEventListener("click", () => {
    if (location.hash.slice(1) === lesson.id) void loadLesson(lesson.id);
    else location.hash = lesson.id;
  });
  buttonHost.append(button);
}

window.addEventListener("hashchange", () => void loadLesson(lessonIdFromHash()));
await loadLesson(lessonIdFromHash());

function lessonIdFromHash(): string {
  const id = location.hash.slice(1);
  return lessons.some((lesson) => lesson.id === id) ? id : lessons[0]!.id;
}

async function loadLesson(id: string): Promise<void> {
  if (id === activeId) return;
  activeId = id;
  const lesson = lessons.find((candidate) => candidate.id === id) ?? lessons[0]!;
  const preview = document.querySelector<HTMLElement>("#preview")!;
  const controls = document.querySelector<HTMLElement>("#controls")!;
  activeController?.destroy();
  preview.replaceChildren();
  controls.replaceChildren();

  const scene = await lesson.make();
  activeController = await previewScene(scene, preview, { loop: true, speed: 1 });
  createPreviewControls(activeController, controls);

  document.querySelector<HTMLElement>("#lesson-title")!.textContent = lesson.title;
  document.querySelector<HTMLElement>("#domain")!.textContent = lesson.domain;
  document.querySelector<HTMLElement>("#question")!.textContent = lesson.question;
  const steps = document.querySelector<HTMLOListElement>("#lesson-steps")!;
  steps.replaceChildren(...lesson.steps.map((step) => {
    const item = document.createElement("li");
    item.textContent = step;
    return item;
  }));
  for (const button of buttonHost.querySelectorAll("button")) {
    if (button.getAttribute("data-lesson") === id) button.setAttribute("aria-current", "true");
    else button.removeAttribute("aria-current");
  }
}

function makeTitle(subject: string, text: string): VGroup {
  return new VGroup(
    new Text(subject.toUpperCase(), { fontSize: 15, color: C.green }).moveTo([-5.35, 3.24, 0]),
    new Text(text, { fontSize: 31, color: C.text }).moveTo([0, 2.92, 0])
  );
}

async function mathEquation(tex: string, color: string, fontSize: number): Promise<Mobject> {
  try {
    return await createMathTex(tex, { color, fontSize, displayMode: true });
  } catch {
    return equationPanel(tex.replaceAll("\\", ""), [0, 0, 0], color, Math.max(20, fontSize - 6));
  }
}

function label(text: string, position: readonly [number, number, number], color = C.text, fontSize = 22): Text {
  return new Text(text, { fontSize, color }).moveTo(position);
}

function equationPanel(text: string, position: readonly [number, number, number], color = C.text, fontSize = 22): VGroup {
  const content = new Text(text, { fontSize, color, fontFamily: "Inter, Arial, sans-serif" }).moveTo(position);
  const box = new Rectangle(Math.max(1.4, content.getWidth() + 0.38), Math.max(0.42, content.getHeight() + 0.22), {
    fill: C.panel,
    stroke: C.grid,
    strokeWidth: 2,
    opacity: 0.9
  }).moveTo(position);
  return new VGroup(box, content);
}

function matrixPanel(values: readonly (readonly string[])[]): VGroup {
  const entries = values.flatMap((row, rowIndex) =>
    row.map((value, colIndex) => label(value, [-0.38 + colIndex * 0.76, 0.25 - rowIndex * 0.5, 0], colIndex === 0 ? C.yellow : C.green, 23))
  );
  const left = new VGroup(
    new Line([-0.95, 0.58, 0], [-0.95, -0.58, 0], { stroke: C.text, strokeWidth: 3 }),
    new Line([-0.95, 0.58, 0], [-0.76, 0.58, 0], { stroke: C.text, strokeWidth: 3 }),
    new Line([-0.95, -0.58, 0], [-0.76, -0.58, 0], { stroke: C.text, strokeWidth: 3 })
  );
  const right = new VGroup(
    new Line([0.95, 0.58, 0], [0.95, -0.58, 0], { stroke: C.text, strokeWidth: 3 }),
    new Line([0.76, 0.58, 0], [0.95, 0.58, 0], { stroke: C.text, strokeWidth: 3 }),
    new Line([0.76, -0.58, 0], [0.95, -0.58, 0], { stroke: C.text, strokeWidth: 3 })
  );
  const caption = label("matrix columns show where basis arrows land", [0, -0.92, 0], C.muted, 14);
  return new VGroup(new Rectangle(2.45, 1.72, { fill: C.panel, stroke: C.grid, strokeWidth: 2, opacity: 0.9 }), left, right, ...entries, caption);
}

function makeGrid(cols: number, rows: number, spacing: number, color: string): VGroup {
  const lines = [];
  const halfCols = (cols - 1) / 2;
  const halfRows = (rows - 1) / 2;
  for (let i = 0; i < cols; i += 1) {
    const x = (i - halfCols) * spacing;
    lines.push(new Line([x, -halfRows * spacing, 0], [x, halfRows * spacing, 0], { stroke: color, strokeWidth: i === halfCols ? 3 : 1, opacity: 0.8 }));
  }
  for (let j = 0; j < rows; j += 1) {
    const y = (j - halfRows) * spacing;
    lines.push(new Line([-halfCols * spacing, y, 0], [halfCols * spacing, y, 0], { stroke: color, strokeWidth: j === halfRows ? 3 : 1, opacity: 0.8 }));
  }
  return new VGroup(...lines);
}

function transformGrid(source: VGroup, transform: (x: number, y: number) => readonly [number, number]): VGroup {
  return new VGroup(...source.submobjects.map((mobject) => {
    const line = mobject as Line;
    const [x1, y1] = line.getStart();
    const [x2, y2] = line.getEnd();
    const a = transform(x1, y1);
    const b = transform(x2, y2);
    return new Line([a[0], a[1], 0], [b[0], b[1], 0], { stroke: C.grid, strokeWidth: line.strokeWidth, opacity: 0.82 });
  }));
}

function waveform(harmonics: number): VMobject {
  return new VMobject({ stroke: harmonics === 1 ? C.blue : harmonics === 3 ? C.green : C.yellow, strokeWidth: 5 }).setPoints(
    Array.from({ length: 180 }, (_, index) => {
      const t = index / 179;
      const x = -2.6 + 5.2 * t;
      let y = 0;
      for (let k = 1; k <= harmonics; k += 2) y += Math.sin(k * (t * Math.PI * 2.2)) / k;
      return [x, y * 0.55, 0] as const;
    })
  );
}

function ellipsePoint(center: readonly [number, number, number], rx: number, ry: number, t: number): [number, number, number] {
  return [center[0] + rx * Math.cos(t), center[1] + ry * Math.sin(t), 0];
}

function ellipsePath(center: readonly [number, number, number], rx: number, ry: number, style: { stroke: string; strokeWidth: number }): VMobject {
  return new VMobject(style).setPoints(Array.from({ length: 180 }, (_, index) => ellipsePoint(center, rx, ry, (index / 179) * Math.PI * 2)));
}

function weightedEdge(start: readonly [number, number, number], end: readonly [number, number, number], weight: number): VGroup {
  const mid: [number, number, number] = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2, 0];
  return new VGroup(
    new Line(start, end, { stroke: C.grid, strokeWidth: 4, opacity: 0.86 }),
    new Circle(0.16, { fill: C.bg, stroke: C.grid, strokeWidth: 1, opacity: 0.96 }).moveTo(mid),
    label(String(weight), mid, C.muted, 15)
  );
}

function node(name: string, position: readonly [number, number, number]): VGroup {
  return new VGroup(
    new Circle(0.27, { fill: C.panel2, stroke: C.text, strokeWidth: 3, opacity: 0.98 }).moveTo(position),
    label(name, position, C.text, 20)
  );
}

function updateText(current: Text, text: string, position: readonly [number, number, number], color: string): Transform<Text> {
  const next = label(text, [position[0], position[1] - 0.54, 0], color, 17);
  return new Transform(current, next, { runTime: 0.75 });
}

function tokenBox(text: string, position: readonly [number, number, number], fill: string): VGroup {
  return new VGroup(
    new Rectangle(0.82, 0.42, { fill, stroke: C.muted, strokeWidth: 2, opacity: 0.86 }).moveTo(position),
    label(text, position, C.text, 17)
  );
}

function makeHeatMap(tokens: readonly string[], weights: readonly number[]): VGroup {
  const cells = [];
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < tokens.length + 1; col += 1) {
      const x = col * 0.62;
      const y = -row * 0.42;
      const isHeader = row === 0 || col === 0;
      const value = col > 0 ? weights[col - 1]! : 0;
      const fill = isHeader ? C.panel2 : blend(C.blue, C.green, value / 0.55);
      cells.push(new Rectangle(0.62, 0.42, { fill, stroke: C.text, strokeWidth: 1, opacity: isHeader ? 0.7 : 0.38 + value }).moveTo([x, y, 0]));
      cells.push(label(row === 0 && col > 0 ? tokens[col - 1]! : row === 1 && col === 0 ? "sat" : row === 1 ? value.toFixed(2) : "", [x, y, 0], C.text, 12));
    }
  }
  return new VGroup(...cells);
}

function blend(a: string, b: string, t: number): string {
  const parse = (hex: string): readonly [number, number, number] => [Number.parseInt(hex.slice(1, 3), 16), Number.parseInt(hex.slice(3, 5), 16), Number.parseInt(hex.slice(5, 7), 16)];
  const [ar, ag, ab] = parse(a);
  const [br, bg, bb] = parse(b);
  const clamped = Math.max(0, Math.min(1, t));
  const channel = (left: number, right: number) => Math.round(left + (right - left) * clamped).toString(16).padStart(2, "0");
  return `#${channel(ar, br)}${channel(ag, bg)}${channel(ab, bb)}`;
}

function growAndPulse(mobject: VMobject | VGroup | Arrow): LaggedStart {
  return new LaggedStart(new Create(mobject), new Indicate(mobject, { scale_factor: 1.08, run_time: 0.7 }), { lagRatio: 0.45, runTime: 1.2 });
}
