import { describe, expect, it } from "vitest";
import { ArrowSquareFilledTip, DiGraph, GenericGraph, Graph, Scene } from "./index.js";

describe("GenericGraph hierarchy", () => {
  it("provides the shared public base for directed and undirected graphs", () => {
    const graph = new Graph([1, 2], [[1, 2]], { layout: "line" });
    const digraph = new DiGraph([1, 2], [[1, 2]], { layout: "line" });

    expect(graph).toBeInstanceOf(GenericGraph);
    expect(digraph).toBeInstanceOf(GenericGraph);
    expect(digraph).not.toBeInstanceOf(Graph);
  });

  it("keeps edges attached when vertex mobjects move", () => {
    const graph = new Graph(["a", "b"], [["a", "b"]], {
      layout: { a: [-1, 0, 0], b: [1, 0, 0] }
    });

    graph.get_vertex("b")?.moveTo([3, 2, 0]);
    graph.update_edges();

    expect(graph.get_edge("a", "b")?.getBoundingBox().max).toEqual([3, 2, 0]);
    expect(graph.get_vertex_position("b")).toEqual([3, 2, 0]);
  });

  it("updates moving graph edges during deterministic scene evaluation", () => {
    const graph = new DiGraph(["a", "b"], [["a", "b"]], {
      layout: { a: [-1, 0, 0], b: [1, 0, 0] }
    });
    graph.get_vertex("b")?.add_updater((vertex, dt) => vertex.shift([dt, 0, 0]));
    const scene = new Scene().add(graph).wait(1);

    expect(scene.frameAt(1)).toEqual(scene.frameAt(1));
    expect(scene.frameAt(1).commands.length).toBeGreaterThan(2);
  });

  it("supports deterministic browser equivalents for documented layout names", () => {
    const vertices = [1, 2, 3, 4];
    const edges = [[1, 2], [2, 3], [3, 4]] as const;
    const layouts = ["spring", "kamada_kawai", "planar", "shell", "spectral", "spiral"] as const;

    for (const layout of layouts) {
      const first = new Graph(vertices, edges, { layout, seed: 42, layout_config: { iterations: 12 } });
      const second = new Graph(vertices, edges, { layout, seed: 42, layout_config: { iterations: 12 } });
      expect(first.get_layout()).toEqual(second.get_layout());
      expect(Object.keys(first.get_layout())).toHaveLength(vertices.length);
    }
  });

  it("accepts custom browser-native layout functions", () => {
    const graph = new Graph(["a", "b"], [["a", "b"]], {
      layout: (vertices) => Object.fromEntries(vertices.map((vertex, index) => [String(vertex), [index * 2, index, 0]]))
    });

    expect(graph.get_vertex_position("a")).toEqual([0, 0, 0]);
    expect(graph.get_vertex_position("b")).toEqual([2, 1, 0]);
    graph.change_layout((vertices) => Object.fromEntries(vertices.map((vertex, index) => [String(vertex), [0, -index, 0]])));
    expect(graph.get_vertex_position("b")).toEqual([0, -1, 0]);
  });

  it("propagates custom directed-edge tip configuration", () => {
    const graph = new DiGraph(["a", "b"], [["a", "b"]], {
      layout: { a: [0, 0, 0], b: [2, 0, 0] },
      edge_config: {
        stroke: "#ff0000",
        tip_config: { tip_shape: ArrowSquareFilledTip, tip_length: 0.4, tip_width: 0.4 }
      }
    });
    const edge = graph.get_edge("a", "b");

    expect(edge?.submobjects[1]).toBeInstanceOf(ArrowSquareFilledTip);
    expect((edge?.submobjects[1] as ArrowSquareFilledTip).get_tip_point()).toEqual([2, 0, 0]);
    graph.get_vertex("b")?.moveTo([3, 1, 0]);
    graph.update_edges();
    const movedTip = (edge?.submobjects[1] as ArrowSquareFilledTip).get_tip_point();
    expect(movedTip[0]).toBeCloseTo(3);
    expect(movedTip[1]).toBeCloseTo(1);
  });
});
