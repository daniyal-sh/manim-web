import { Mobject } from "./mobject.js";
import { IntegerMatrix, type MatrixOptions } from "./matrix.js";
import { Arrow, Dot, Line, type ArrowOptions } from "./shapes.js";
import { Table, type TableOptions } from "./table.js";
import { Text } from "./text.js";
import { VGroup } from "./vmobject.js";
import type { Color } from "./color.js";
import { point, type Point3 } from "./vector.js";

export type VertexId = string | number;
export type Edge = readonly [VertexId, VertexId];
export type LayoutFunction = (
  vertices: readonly VertexId[],
  edges: readonly Edge[],
  options: GraphOptions
) => Record<string, Point3>;
export type GraphLayoutName = "circular" | "line" | "grid" | "random" | "tree" | "partite" | "spring" | "kamada_kawai" | "planar" | "shell" | "spectral" | "spiral";
export type GraphLayout = GraphLayoutName | LayoutFunction | Record<string, Point3>;

export interface GraphOptions {
  layout?: GraphLayout;
  labels?: boolean | Partial<Record<string, string | Text | Mobject>>;
  radius?: number;
  vertexRadius?: number;
  vertex_radius?: number;
  seed?: number;
  rootVertex?: VertexId;
  root_vertex?: VertexId;
  partitions?: readonly (readonly VertexId[])[];
  layoutScale?: number | Point3;
  layout_scale?: number | Point3;
  layoutConfig?: Record<string, unknown>;
  layout_config?: Record<string, unknown>;
  vertexConfig?: GraphVertexConfig | Partial<Record<string, GraphVertexConfig>>;
  vertex_config?: GraphVertexConfig | Partial<Record<string, GraphVertexConfig>>;
  edgeConfig?: GraphEdgeConfig | Partial<Record<string, GraphEdgeConfig>>;
  edge_config?: GraphEdgeConfig | Partial<Record<string, GraphEdgeConfig>>;
}

export interface GraphVertexConfig {
  radius?: number;
  color?: Color;
  vertexMobject?: Mobject | ((vertex: VertexId) => Mobject);
  vertex_mobject?: Mobject | ((vertex: VertexId) => Mobject);
}

export interface GraphEdgeConfig {
  stroke?: Color;
  strokeWidth?: number;
  stroke_width?: number;
  weight?: number;
  edgeWeight?: number;
  edge_weight?: number;
  tipConfig?: ArrowTipConfig;
  tip_config?: ArrowTipConfig;
}

export interface ArrowTipConfig {
  tipShape?: ArrowOptions["tipShape"];
  tip_shape?: ArrowOptions["tip_shape"];
  tipLength?: number;
  tip_length?: number;
  tipWidth?: number;
  tip_width?: number;
}

export interface GraphAddVerticesOptions {
  positions?: Partial<Record<string, Point3>>;
  vertexConfig?: GraphVertexConfig | Partial<Record<string, GraphVertexConfig>>;
  vertex_config?: GraphVertexConfig | Partial<Record<string, GraphVertexConfig>>;
  labels?: boolean | Partial<Record<string, string | Text | Mobject>>;
}

export interface GraphAddEdgesOptions {
  edgeConfig?: GraphEdgeConfig | Partial<Record<string, GraphEdgeConfig>>;
  edge_config?: GraphEdgeConfig | Partial<Record<string, GraphEdgeConfig>>;
}

export interface GraphVertexMetadata {
  id: VertexId;
  index: number;
  degree: number;
  inDegree: number;
  outDegree: number;
  neighbors: VertexId[];
  incomingNeighbors: VertexId[];
  outgoingNeighbors: VertexId[];
  hasLabel: boolean;
  position?: Point3;
  vertex?: Mobject;
  label?: Mobject;
  labelText?: string;
}

export interface GraphEdgeMetadata {
  start: VertexId;
  end: VertexId;
  index: number;
  directed: boolean;
  weight?: number;
  sourcePosition?: Point3;
  targetPosition?: Point3;
  edge?: Mobject;
}

export interface GraphSubgraphSnapshot {
  vertices: VertexId[];
  edges: Edge[];
  directed: boolean;
  layout: Record<string, Point3>;
  vertexMetadata: GraphVertexMetadata[];
  edgeMetadata: GraphEdgeMetadata[];
}

export interface GraphCondensationSnapshot {
  components: VertexId[][];
  edges: Edge[];
  componentIndexByVertex: Record<string, number>;
  directed: true;
}

export interface GraphTraversalSnapshot {
  start: VertexId;
  directed: boolean;
  order: VertexId[];
  treeEdges: Edge[];
  parents: Record<string, VertexId | undefined>;
  depths: Record<string, number>;
}

export interface GraphAllPairsSnapshot {
  directed: boolean;
  vertices: VertexId[];
  distanceMatrix: number[][];
  distanceObject: Record<string, Record<string, number>>;
  pathObject: Record<string, Record<string, VertexId[] | undefined>>;
}

export interface GraphEdgeListSnapshot {
  directed: boolean;
  vertices: VertexId[];
  edges: Edge[];
  edgeMetadata: GraphEdgeMetadata[];
  adjacencyMatrix: number[][];
  adjacencyObject: Record<string, VertexId[]>;
}

export interface GraphAdjacencyMatrixMobjectOptions extends MatrixOptions {
  directed?: boolean;
}

export interface GraphAdjacencyTableOptions extends TableOptions {
  directed?: boolean;
  includeLabels?: boolean;
  include_labels?: boolean;
}

export interface GraphEdgeListTableOptions extends TableOptions {
  includeIndex?: boolean;
  include_index?: boolean;
  includeHeader?: boolean;
  include_header?: boolean;
}

export type GraphRelabelMapping = Partial<Record<string, VertexId>> | Map<VertexId, VertexId> | ((vertex: VertexId) => VertexId);

export interface GraphStructureSnapshot {
  directed: boolean;
  vertexCount: number;
  edgeCount: number;
  vertices: VertexId[];
  edges: Edge[];
  degreeProfile: string[];
  edgeKeys: string[];
}

export class GenericGraph extends VGroup {
  readonly vertices: VertexId[] = [];
  readonly edges: Edge[] = [];
  readonly vertexMobjects = new Map<VertexId, Mobject>();
  readonly edgeMobjects: Mobject[] = [];
  readonly labelMobjects = new Map<VertexId, Mobject>();
  protected readonly edgeMap = new Map<string, Mobject>();
  protected positions: Record<string, Point3> = {};

  constructor(vertices: readonly VertexId[], edges: readonly Edge[], readonly options: GraphOptions = {}) {
    super();
    this.vertices.push(...vertices);
    this.edges.push(...edges);
    this.positions = resolveLayout(this.vertices, this.edges, options.layout, options);
    this.rebuild();
    this.addUpdater((graph) => graph.updateEdges());
  }

  override become(other: Mobject): this {
    super.become(other);
    if (other instanceof GenericGraph) {
      (this as unknown as { options: GraphOptions }).options = other.options;
      this.vertices.splice(0, this.vertices.length, ...other.vertices);
      this.edges.splice(0, this.edges.length, ...other.edges.map(([start, end]) => [start, end] as const));
      this.positions = Object.fromEntries(Object.entries(other.positions).map(([vertex, position]) => [vertex, point(position)]));
      this.vertexMobjects.clear();
      this.edgeMobjects.length = 0;
      this.labelMobjects.clear();
      this.edgeMap.clear();
      for (let index = 0; index < this.edges.length; index += 1) {
        const [start, end] = this.edges[index]!;
        const edge = this.submobjects[index];
        if (!edge) continue;
        this.edgeMobjects.push(edge);
        this.edgeMap.set(edgeKey(start, end), edge);
      }
      for (let index = 0; index < this.vertices.length; index += 1) {
        const vertex = this.vertices[index]!;
        const mobject = this.submobjects[this.edges.length + index];
        if (!mobject) continue;
        this.vertexMobjects.set(vertex, mobject);
        if (other.labelMobjects.has(vertex)) this.labelMobjects.set(vertex, mobject);
      }
    }
    return this;
  }

  getVertices(): VGroup {
    return new VGroup(...this.vertices.map((vertex) => this.vertexMobjects.get(vertex)).filter((vertex): vertex is Mobject => Boolean(vertex)));
  }

  get_vertices(): VGroup {
    return this.getVertices();
  }

  getVertexIds(): VertexId[] {
    return [...this.vertices];
  }

  get_vertex_ids(): VertexId[] {
    return this.getVertexIds();
  }

  getVertexCount(): number {
    return this.vertices.length;
  }

  get_vertex_count(): number {
    return this.getVertexCount();
  }

  hasVertex(vertex: VertexId): boolean {
    return this.vertices.includes(vertex);
  }

  has_vertex(vertex: VertexId): boolean {
    return this.hasVertex(vertex);
  }

  getEdges(): VGroup {
    return new VGroup(...this.edgeMobjects);
  }

  get_edges(): VGroup {
    return this.getEdges();
  }

  getEdgeTuples(): Edge[] {
    return this.edges.map(([start, end]) => [start, end] as const);
  }

  get_edge_tuples(): Edge[] {
    return this.getEdgeTuples();
  }

  getEdgeCount(): number {
    return this.edges.length;
  }

  get_edge_count(): number {
    return this.getEdgeCount();
  }

  isDirected(): boolean {
    return this instanceof DiGraph;
  }

  is_directed(): boolean {
    return this.isDirected();
  }

  hasEdge(start: VertexId, end: VertexId): boolean {
    return this.edges.some((edge) => sameEdge(edge, [start, end]));
  }

  has_edge(start: VertexId, end: VertexId): boolean {
    return this.hasEdge(start, end);
  }

  getVertex(vertex: VertexId): Mobject | undefined {
    return this.vertexMobjects.get(vertex);
  }

  get_vertex(vertex: VertexId): Mobject | undefined {
    return this.getVertex(vertex);
  }

  getVertexIndex(vertex: VertexId): number {
    return this.vertices.findIndex((candidate) => candidate === vertex);
  }

  get_vertex_index(vertex: VertexId): number {
    return this.getVertexIndex(vertex);
  }

  getVertexMetadata(vertex: VertexId): GraphVertexMetadata | undefined {
    const index = this.getVertexIndex(vertex);
    if (index < 0) return undefined;
    const metadata: GraphVertexMetadata = {
      id: vertex,
      index,
      degree: this.getDegree(vertex),
      inDegree: this.getInDegree(vertex),
      outDegree: this.getOutDegree(vertex),
      neighbors: this.getNeighbors(vertex),
      incomingNeighbors: this.getIncomingNeighbors(vertex),
      outgoingNeighbors: this.getOutgoingNeighbors(vertex),
      hasLabel: this.labelMobjects.has(vertex)
    };
    const position = this.getVertexPosition(vertex);
    const vertexMobject = this.getVertex(vertex);
    const label = this.getLabel(vertex);
    const labelText = this.getLabelText(vertex);
    if (position) metadata.position = position;
    if (vertexMobject) metadata.vertex = vertexMobject;
    if (label) metadata.label = label;
    if (labelText !== undefined) metadata.labelText = labelText;
    return metadata;
  }

  get_vertex_metadata(vertex: VertexId): GraphVertexMetadata | undefined {
    return this.getVertexMetadata(vertex);
  }

  getAllVertexMetadata(): GraphVertexMetadata[] {
    return this.vertices.map((vertex) => this.getVertexMetadata(vertex)).filter((metadata): metadata is GraphVertexMetadata => Boolean(metadata));
  }

  get_all_vertex_metadata(): GraphVertexMetadata[] {
    return this.getAllVertexMetadata();
  }

  getEdge(start: VertexId, end: VertexId): Mobject | undefined {
    return this.edgeMap.get(edgeKey(start, end));
  }

  get_edge(start: VertexId, end: VertexId): Mobject | undefined {
    return this.getEdge(start, end);
  }

  getEdgeIndex(start: VertexId, end: VertexId): number {
    return this.edges.findIndex((edge) => sameEdge(edge, [start, end]));
  }

  get_edge_index(start: VertexId, end: VertexId): number {
    return this.getEdgeIndex(start, end);
  }

  getEdgeMetadata(start: VertexId, end: VertexId): GraphEdgeMetadata | undefined {
    const index = this.getEdgeIndex(start, end);
    if (index < 0) return undefined;
    const metadata: GraphEdgeMetadata = { start, end, index, directed: this.isDirected() };
    const weight = this.getEdgeWeight(start, end);
    if (weight !== undefined) metadata.weight = weight;
    const sourcePosition = this.getVertexPosition(start);
    const targetPosition = this.getVertexPosition(end);
    const edge = this.getEdge(start, end);
    if (sourcePosition) metadata.sourcePosition = sourcePosition;
    if (targetPosition) metadata.targetPosition = targetPosition;
    if (edge) metadata.edge = edge;
    return metadata;
  }

  get_edge_metadata(start: VertexId, end: VertexId): GraphEdgeMetadata | undefined {
    return this.getEdgeMetadata(start, end);
  }

  getEdgeWeight(start: VertexId, end: VertexId, directed = this.isDirected()): number | undefined {
    const edge = this.findEdgeBetween(start, end, directed);
    if (!edge) return undefined;
    const config = edgeConfigFor(this.options.edgeConfig ?? this.options.edge_config, edge[0], edge[1]);
    return config.weight ?? config.edgeWeight ?? config.edge_weight ?? 1;
  }

  get_edge_weight(start: VertexId, end: VertexId, directed = this.isDirected()): number | undefined {
    return this.getEdgeWeight(start, end, directed);
  }

  getAllEdgeMetadata(): GraphEdgeMetadata[] {
    return this.edges.map(([start, end]) => this.getEdgeMetadata(start, end)).filter((metadata): metadata is GraphEdgeMetadata => Boolean(metadata));
  }

  get_all_edge_metadata(): GraphEdgeMetadata[] {
    return this.getAllEdgeMetadata();
  }

  getEdgeEndpoints(start: VertexId, end: VertexId): Edge | undefined {
    const edge = this.edges.find((candidate) => sameEdge(candidate, [start, end]));
    return edge ? ([edge[0], edge[1]] as const) : undefined;
  }

  get_edge_endpoints(start: VertexId, end: VertexId): Edge | undefined {
    return this.getEdgeEndpoints(start, end);
  }

  getIncidentEdges(vertex: VertexId): Edge[] {
    return this.edges.filter(([start, end]) => start === vertex || end === vertex).map(([start, end]) => [start, end] as const);
  }

  get_incident_edges(vertex: VertexId): Edge[] {
    return this.getIncidentEdges(vertex);
  }

  getIncidentEdgeMetadata(vertex: VertexId): GraphEdgeMetadata[] {
    return this.getIncidentEdges(vertex).map(([start, end]) => this.getEdgeMetadata(start, end)).filter((metadata): metadata is GraphEdgeMetadata => Boolean(metadata));
  }

  get_incident_edge_metadata(vertex: VertexId): GraphEdgeMetadata[] {
    return this.getIncidentEdgeMetadata(vertex);
  }

  getInducedEdges(vertices: readonly VertexId[]): Edge[] {
    const included = new Set(vertices);
    return this.edges.filter(([start, end]) => included.has(start) && included.has(end)).map(([start, end]) => [start, end] as const);
  }

  get_induced_edges(vertices: readonly VertexId[]): Edge[] {
    return this.getInducedEdges(vertices);
  }

  getSubgraphSnapshot(vertices: readonly VertexId[]): GraphSubgraphSnapshot {
    const includedVertices = vertices.filter((vertex) => this.hasVertex(vertex));
    const includedKeys = new Set(includedVertices.map(String));
    const edges = this.getInducedEdges(includedVertices);
    const layout = Object.fromEntries(
      Object.entries(this.getLayout())
        .filter(([vertex]) => includedKeys.has(vertex))
        .map(([vertex, position]) => [vertex, copyPoint(position)])
    );
    return {
      vertices: [...includedVertices],
      edges,
      directed: this.isDirected(),
      layout,
      vertexMetadata: includedVertices.map((vertex) => this.getVertexMetadata(vertex)).filter((metadata): metadata is GraphVertexMetadata => Boolean(metadata)),
      edgeMetadata: edges.map(([start, end]) => this.getEdgeMetadata(start, end)).filter((metadata): metadata is GraphEdgeMetadata => Boolean(metadata))
    };
  }

  get_subgraph_snapshot(vertices: readonly VertexId[]): GraphSubgraphSnapshot {
    return this.getSubgraphSnapshot(vertices);
  }

  getSubgraph(vertices: readonly VertexId[]): this {
    const snapshot = this.getSubgraphSnapshot(vertices);
    return this.graphFromSnapshot(snapshot);
  }

  get_subgraph(vertices: readonly VertexId[]): this {
    return this.getSubgraph(vertices);
  }

  getEdgeInducedSubgraph(edges: readonly Edge[]): this {
    const selected: Edge[] = [];
    const vertexSet = new Set<VertexId>();
    for (const [start, end] of edges) {
      if (!this.hasEdge(start, end)) continue;
      selected.push([start, end] as const);
      vertexSet.add(start);
      vertexSet.add(end);
    }
    const vertices = this.vertices.filter((vertex) => vertexSet.has(vertex));
    return this.graphFromSnapshot({
      vertices,
      edges: selected,
      directed: this.isDirected(),
      layout: Object.fromEntries(vertices.map((vertex) => [String(vertex), this.getVertexPosition(vertex) ?? [0, 0, 0] as Point3])),
      vertexMetadata: vertices.map((vertex) => this.getVertexMetadata(vertex)).filter((metadata): metadata is GraphVertexMetadata => Boolean(metadata)),
      edgeMetadata: selected.map(([start, end]) => this.getEdgeMetadata(start, end)).filter((metadata): metadata is GraphEdgeMetadata => Boolean(metadata))
    });
  }

  get_edge_induced_subgraph(edges: readonly Edge[]): this {
    return this.getEdgeInducedSubgraph(edges);
  }

  getPathEdges(path: readonly VertexId[], directed = this.isDirected()): Edge[] {
    const edges: Edge[] = [];
    for (let index = 0; index < path.length - 1; index += 1) {
      const edge = this.findEdgeBetween(path[index]!, path[index + 1]!, directed);
      if (!edge) return [];
      edges.push(edge);
    }
    return edges;
  }

  get_path_edges(path: readonly VertexId[], directed = this.isDirected()): Edge[] {
    return this.getPathEdges(path, directed);
  }

  getPathSubgraph(path: readonly VertexId[], directed = this.isDirected()): this {
    return this.getEdgeInducedSubgraph(this.getPathEdges(path, directed));
  }

  get_path_subgraph(path: readonly VertexId[], directed = this.isDirected()): this {
    return this.getPathSubgraph(path, directed);
  }

  getShortestPathEdges(start: VertexId, end: VertexId, directed = this.isDirected()): Edge[] | undefined {
    const path = this.getShortestPath(start, end, directed);
    return path ? this.getPathEdges(path, directed) : undefined;
  }

  get_shortest_path_edges(start: VertexId, end: VertexId, directed = this.isDirected()): Edge[] | undefined {
    return this.getShortestPathEdges(start, end, directed);
  }

  getShortestPathSubgraph(start: VertexId, end: VertexId, directed = this.isDirected()): this {
    const path = this.getShortestPath(start, end, directed);
    return this.getPathSubgraph(path ?? [], directed);
  }

  get_shortest_path_subgraph(start: VertexId, end: VertexId, directed = this.isDirected()): this {
    return this.getShortestPathSubgraph(start, end, directed);
  }

  getNeighborhoodSubgraph(vertex: VertexId, radius = 1, directed = this.isDirected()): this {
    return this.getSubgraph(this.getNeighborhood(vertex, radius, directed));
  }

  get_neighborhood_subgraph(vertex: VertexId, radius = 1, directed = this.isDirected()): this {
    return this.getNeighborhoodSubgraph(vertex, radius, directed);
  }

  getClosedNeighborhoodSubgraph(vertex: VertexId, radius = 1, directed = this.isDirected()): this {
    return this.getSubgraph(this.getClosedNeighborhood(vertex, radius, directed));
  }

  get_closed_neighborhood_subgraph(vertex: VertexId, radius = 1, directed = this.isDirected()): this {
    return this.getClosedNeighborhoodSubgraph(vertex, radius, directed);
  }

  getDistanceLayerSubgraph(start: VertexId, distance: number, directed = this.isDirected()): this {
    return this.getSubgraph(this.getDistanceFrontier(start, distance, directed));
  }

  get_distance_layer_subgraph(start: VertexId, distance: number, directed = this.isDirected()): this {
    return this.getDistanceLayerSubgraph(start, distance, directed);
  }

  getUnionSnapshot(other: GenericGraph): GraphSubgraphSnapshot {
    const edges = mergeEdges(this.edges, other.edges);
    const vertices = mergeVertices(mergeVertices(this.vertices, other.vertices), edgeVertices(edges));
    return this.graphSnapshotFromParts(vertices, edges, other);
  }

  get_union_snapshot(other: GenericGraph): GraphSubgraphSnapshot {
    return this.getUnionSnapshot(other);
  }

  getUnionGraph(other: GenericGraph): this {
    return this.graphFromSnapshot(this.getUnionSnapshot(other));
  }

  get_union_graph(other: GenericGraph): this {
    return this.getUnionGraph(other);
  }

  getIntersectionSnapshot(other: GenericGraph): GraphSubgraphSnapshot {
    const otherVertices = new Set(other.vertices);
    const vertices = this.vertices.filter((vertex) => otherVertices.has(vertex));
    const edges = this.edges.filter(([start, end]) => other.hasEdge(start, end) && vertices.includes(start) && vertices.includes(end)).map(([start, end]) => [start, end] as const);
    return this.graphSnapshotFromParts(vertices, edges, other);
  }

  get_intersection_snapshot(other: GenericGraph): GraphSubgraphSnapshot {
    return this.getIntersectionSnapshot(other);
  }

  getIntersectionGraph(other: GenericGraph): this {
    return this.graphFromSnapshot(this.getIntersectionSnapshot(other));
  }

  get_intersection_graph(other: GenericGraph): this {
    return this.getIntersectionGraph(other);
  }

  getDifferenceSnapshot(other: GenericGraph): GraphSubgraphSnapshot {
    const edges = this.edges.filter(([start, end]) => !other.hasEdge(start, end)).map(([start, end]) => [start, end] as const);
    const edgeVertices = new Set(edges.flatMap(([start, end]) => [start, end]));
    const vertices = this.vertices.filter((vertex) => edgeVertices.has(vertex) || !other.hasVertex(vertex));
    return this.graphSnapshotFromParts(vertices, edges, other);
  }

  get_difference_snapshot(other: GenericGraph): GraphSubgraphSnapshot {
    return this.getDifferenceSnapshot(other);
  }

  getDifferenceGraph(other: GenericGraph): this {
    return this.graphFromSnapshot(this.getDifferenceSnapshot(other));
  }

  get_difference_graph(other: GenericGraph): this {
    return this.getDifferenceGraph(other);
  }

  getRelabeledSnapshot(mapping: GraphRelabelMapping): GraphSubgraphSnapshot {
    const relabel = relabelResolver(mapping);
    const vertices = this.vertices.map((vertex) => relabel(vertex));
    const edges = this.edges.map(([start, end]) => [relabel(start), relabel(end)] as const);
    const layout = Object.fromEntries(this.vertices.map((vertex, index) => [String(vertices[index]), this.getVertexPosition(vertex) ?? [0, 0, 0] as Point3]));
    return {
      vertices,
      edges,
      directed: this.isDirected(),
      layout,
      vertexMetadata: vertices.map((vertex, index) => ({
        ...this.getVertexMetadata(this.vertices[index]!),
        id: vertex,
        index
      })).filter((metadata): metadata is GraphVertexMetadata => Boolean(metadata)),
      edgeMetadata: edges.map(([start, end], index) => ({ start, end, index, directed: this.isDirected() }))
    };
  }

  get_relabelled_snapshot(mapping: GraphRelabelMapping): GraphSubgraphSnapshot {
    return this.getRelabeledSnapshot(mapping);
  }

  get_relabeled_snapshot(mapping: GraphRelabelMapping): GraphSubgraphSnapshot {
    return this.getRelabeledSnapshot(mapping);
  }

  getRelabeledGraph(mapping: GraphRelabelMapping): this {
    return this.graphFromSnapshot(this.getRelabeledSnapshot(mapping));
  }

  get_relabelled_graph(mapping: GraphRelabelMapping): this {
    return this.getRelabeledGraph(mapping);
  }

  get_relabeled_graph(mapping: GraphRelabelMapping): this {
    return this.getRelabeledGraph(mapping);
  }

  getStructureSnapshot(directed = this.isDirected()): GraphStructureSnapshot {
    return {
      directed,
      vertexCount: this.vertices.length,
      edgeCount: this.edges.length,
      vertices: this.getVertexIds(),
      edges: this.getEdgeTuples(),
      degreeProfile: this.getDegreeProfile(directed),
      edgeKeys: this.getCanonicalEdgeKeys(directed)
    };
  }

  get_structure_snapshot(directed = this.isDirected()): GraphStructureSnapshot {
    return this.getStructureSnapshot(directed);
  }

  getStructuralSignature(directed = this.isDirected()): string {
    const snapshot = this.getStructureSnapshot(directed);
    return JSON.stringify({
      directed: snapshot.directed,
      vertexCount: snapshot.vertexCount,
      edgeCount: snapshot.edgeCount,
      degreeProfile: snapshot.degreeProfile,
      edgeKeys: snapshot.edgeKeys
    });
  }

  get_structural_signature(directed = this.isDirected()): string {
    return this.getStructuralSignature(directed);
  }

  hasSameStructure(other: GenericGraph, directed = this.isDirected()): boolean {
    const left = this.getStructureSnapshot(directed);
    const right = other.getStructureSnapshot(directed);
    return left.directed === right.directed
      && left.vertexCount === right.vertexCount
      && left.edgeCount === right.edgeCount
      && sameStringMultiset(left.edgeKeys, right.edgeKeys);
  }

  has_same_structure(other: GenericGraph, directed = this.isDirected()): boolean {
    return this.hasSameStructure(other, directed);
  }

  getIsomorphismMapping(other: GenericGraph, directed = this.isDirected()): Record<string, VertexId> | undefined {
    if (this.vertices.length !== other.vertices.length || this.edges.length !== other.edges.length) return undefined;
    if (directed !== other.isDirected() && (this.isDirected() || other.isDirected())) return undefined;

    const candidates = new Map<VertexId, VertexId[]>();
    for (const vertex of this.vertices) {
      const profile = this.vertexDegreeProfile(vertex, directed);
      candidates.set(vertex, other.vertices.filter((candidate) => other.vertexDegreeProfile(candidate, directed) === profile));
      if (candidates.get(vertex)!.length === 0) return undefined;
    }

    const orderedVertices = [...this.vertices].sort((a, b) => candidates.get(a)!.length - candidates.get(b)!.length);
    const used = new Set<VertexId>();
    const mapping = new Map<VertexId, VertexId>();
    const search = (index: number): boolean => {
      if (index >= orderedVertices.length) return this.mappingPreservesEdges(other, mapping, directed);
      const source = orderedVertices[index]!;
      for (const target of candidates.get(source)!) {
        if (used.has(target)) continue;
        mapping.set(source, target);
        used.add(target);
        if (this.partialMappingPreservesEdges(other, mapping, directed) && search(index + 1)) return true;
        used.delete(target);
        mapping.delete(source);
      }
      return false;
    };

    return search(0) ? Object.fromEntries(this.vertices.map((vertex) => [String(vertex), mapping.get(vertex)!])) : undefined;
  }

  get_isomorphism_mapping(other: GenericGraph, directed = this.isDirected()): Record<string, VertexId> | undefined {
    return this.getIsomorphismMapping(other, directed);
  }

  isIsomorphicTo(other: GenericGraph, directed = this.isDirected()): boolean {
    return Boolean(this.getIsomorphismMapping(other, directed));
  }

  is_isomorphic_to(other: GenericGraph, directed = this.isDirected()): boolean {
    return this.isIsomorphicTo(other, directed);
  }

  getLabels(): VGroup {
    return new VGroup(...this.vertices.map((vertex) => this.labelMobjects.get(vertex)).filter((label): label is Mobject => Boolean(label)));
  }

  get_labels(): VGroup {
    return this.getLabels();
  }

  getLabel(vertex: VertexId): Mobject | undefined {
    return this.labelMobjects.get(vertex);
  }

  get_label(vertex: VertexId): Mobject | undefined {
    return this.getLabel(vertex);
  }

  getLabelText(vertex: VertexId): string | undefined {
    const label = this.getLabel(vertex);
    return label instanceof Text ? label.text : undefined;
  }

  get_label_text(vertex: VertexId): string | undefined {
    return this.getLabelText(vertex);
  }

  getVertexPosition(vertex: VertexId): Point3 | undefined {
    const position = this.positions[String(vertex)];
    return position ? copyPoint(position) : undefined;
  }

  get_vertex_position(vertex: VertexId): Point3 | undefined {
    return this.getVertexPosition(vertex);
  }

  getLayout(): Record<string, Point3> {
    return Object.fromEntries(Object.entries(this.positions).map(([vertex, position]) => [vertex, copyPoint(position)]));
  }

  get_layout(): Record<string, Point3> {
    return this.getLayout();
  }

  setVertexPosition(vertex: VertexId, position: Point3): this {
    if (!this.vertices.includes(vertex)) this.vertices.push(vertex);
    this.positions[String(vertex)] = copyPoint(position);
    return this.rebuild();
  }

  set_vertex_position(vertex: VertexId, position: Point3): this {
    return this.setVertexPosition(vertex, position);
  }

  setVertexPositions(positions: Partial<Record<string, Point3>>): this {
    for (const [vertex, position] of Object.entries(positions)) {
      if (!position) continue;
      this.positions[vertex] = copyPoint(position);
      const numeric = Number(vertex);
      const id: VertexId = Number.isFinite(numeric) && String(numeric) === vertex ? numeric : vertex;
      if (!this.vertices.includes(id)) this.vertices.push(id);
    }
    return this.rebuild();
  }

  set_vertex_positions(positions: Partial<Record<string, Point3>>): this {
    return this.setVertexPositions(positions);
  }

  addVertices(...items: Array<VertexId | GraphAddVerticesOptions>): this {
    const options = extractAddVerticesOptions(items);
    for (const vertex of items as VertexId[]) if (!this.vertices.includes(vertex)) this.vertices.push(vertex);
    this.positions = { ...resolveLayout(this.vertices, this.edges, this.options.layout, this.options), ...this.positions };
    if (options.positions) {
      for (const [vertex, position] of Object.entries(options.positions)) {
        if (position) this.positions[vertex] = copyPoint(position);
      }
    }
    mergeGraphOptions(this.options, options);
    return this.rebuild();
  }

  add_vertices(...items: Array<VertexId | GraphAddVerticesOptions>): this {
    return this.addVertices(...items);
  }

  addEdges(...items: Array<Edge | GraphAddEdgesOptions>): this {
    const options = extractAddEdgesOptions(items);
    for (const edge of items as Edge[]) {
      if (!this.edges.some((existing) => sameEdge(existing, edge))) this.edges.push(edge);
      for (const vertex of edge) if (!this.vertices.includes(vertex)) this.vertices.push(vertex);
    }
    this.positions = { ...resolveLayout(this.vertices, this.edges, this.options.layout, this.options), ...this.positions };
    mergeGraphOptions(this.options, options);
    return this.rebuild();
  }

  add_edges(...items: Array<Edge | GraphAddEdgesOptions>): this {
    return this.addEdges(...items);
  }

  removeVertices(...vertices: VertexId[]): this {
    const removed = new Set(vertices);
    removeWhere(this.vertices, (vertex) => removed.has(vertex));
    removeWhere(this.edges, ([start, end]) => removed.has(start) || removed.has(end));
    for (const vertex of vertices) delete this.positions[String(vertex)];
    return this.rebuild();
  }

  remove_vertices(...vertices: VertexId[]): this {
    return this.removeVertices(...vertices);
  }

  removeEdges(...edges: Edge[]): this {
    removeWhere(this.edges, (edge) => edges.some((target) => sameEdge(edge, target)));
    return this.rebuild();
  }

  remove_edges(...edges: Edge[]): this {
    return this.removeEdges(...edges);
  }

  changeLayout(layout: GraphLayout): this {
    this.positions = resolveLayout(this.vertices, this.edges, layout, this.options);
    return this.rebuild();
  }

  change_layout(layout: GraphLayout): this {
    return this.changeLayout(layout);
  }

  getAdjacentVertices(vertex: VertexId): VertexId[] {
    return this.edges.flatMap(([start, end]) => (start === vertex ? [end] : end === vertex ? [start] : []));
  }

  get_adjacent_vertices(vertex: VertexId): VertexId[] {
    return this.getAdjacentVertices(vertex);
  }

  getNeighbors(vertex: VertexId): VertexId[] {
    return this.getAdjacentVertices(vertex);
  }

  get_neighbors(vertex: VertexId): VertexId[] {
    return this.getNeighbors(vertex);
  }

  getAdjacencyList(directed = this.isDirected()): Map<VertexId, VertexId[]> {
    return new Map(this.vertices.map((vertex) => [vertex, directed ? this.getOutgoingNeighbors(vertex) : this.getAdjacentVertices(vertex)]));
  }

  get_adjacency_list(directed = this.isDirected()): Map<VertexId, VertexId[]> {
    return this.getAdjacencyList(directed);
  }

  getAdjacencyObject(directed = this.isDirected()): Record<string, VertexId[]> {
    return Object.fromEntries(this.getAdjacencyList(directed));
  }

  get_adjacency_object(directed = this.isDirected()): Record<string, VertexId[]> {
    return this.getAdjacencyObject(directed);
  }

  getAdjacencyMatrix(directed = this.isDirected()): number[][] {
    const indexByVertex = new Map(this.vertices.map((vertex, index) => [vertex, index]));
    const matrix = this.vertices.map(() => this.vertices.map(() => 0));
    for (const [start, end] of this.edges) {
      const startIndex = indexByVertex.get(start);
      const endIndex = indexByVertex.get(end);
      if (startIndex === undefined || endIndex === undefined) continue;
      matrix[startIndex]![endIndex] = 1;
      if (!directed) matrix[endIndex]![startIndex] = 1;
    }
    return matrix;
  }

  get_adjacency_matrix(directed = this.isDirected()): number[][] {
    return this.getAdjacencyMatrix(directed);
  }

  getAdjacencyRow(vertex: VertexId, directed = this.isDirected()): number[] {
    const index = this.getVertexIndex(vertex);
    return index >= 0 ? [...this.getAdjacencyMatrix(directed)[index]!] : [];
  }

  get_adjacency_row(vertex: VertexId, directed = this.isDirected()): number[] {
    return this.getAdjacencyRow(vertex, directed);
  }

  getAdjacencyColumn(vertex: VertexId, directed = this.isDirected()): number[] {
    const index = this.getVertexIndex(vertex);
    return index >= 0 ? this.getAdjacencyMatrix(directed).map((row) => row[index] ?? 0) : [];
  }

  get_adjacency_column(vertex: VertexId, directed = this.isDirected()): number[] {
    return this.getAdjacencyColumn(vertex, directed);
  }

  getEdgeListSnapshot(directed = this.isDirected()): GraphEdgeListSnapshot {
    return {
      directed,
      vertices: this.getVertexIds(),
      edges: this.getEdgeTuples(),
      edgeMetadata: this.getAllEdgeMetadata().map((metadata, index) => ({ ...metadata, index, directed })),
      adjacencyMatrix: this.getAdjacencyMatrix(directed),
      adjacencyObject: this.getAdjacencyObject(directed)
    };
  }

  get_edge_list_snapshot(directed = this.isDirected()): GraphEdgeListSnapshot {
    return this.getEdgeListSnapshot(directed);
  }

  getAdjacencyMatrixMobject(options: GraphAdjacencyMatrixMobjectOptions = {}): IntegerMatrix {
    const { directed, ...matrixOptions } = options;
    return new IntegerMatrix(this.getAdjacencyMatrix(directed ?? this.isDirected()), matrixOptions);
  }

  get_adjacency_matrix_mobject(options: GraphAdjacencyMatrixMobjectOptions = {}): IntegerMatrix {
    return this.getAdjacencyMatrixMobject(options);
  }

  get_adjacency_matrix_mob(options: GraphAdjacencyMatrixMobjectOptions = {}): IntegerMatrix {
    return this.getAdjacencyMatrixMobject(options);
  }

  getAdjacencyTable(options: GraphAdjacencyTableOptions = {}): Table {
    const { directed, includeLabels, include_labels, rowLabels, row_labels, colLabels, col_labels, topLeftEntry, top_left_entry, ...tableOptions } = options;
    const labels = includeLabels ?? include_labels ?? true;
    const vertexLabels = this.vertices.map((vertex) => String(vertex));
    const nextOptions: TableOptions = { ...tableOptions };
    if (labels) {
      nextOptions.rowLabels = rowLabels ?? row_labels ?? vertexLabels;
      nextOptions.colLabels = colLabels ?? col_labels ?? vertexLabels;
      nextOptions.topLeftEntry = topLeftEntry ?? top_left_entry ?? "";
    }
    return new Table(this.getAdjacencyMatrix(directed ?? this.isDirected()), nextOptions);
  }

  get_adjacency_table(options: GraphAdjacencyTableOptions = {}): Table {
    return this.getAdjacencyTable(options);
  }

  getEdgeListTable(options: GraphEdgeListTableOptions = {}): Table {
    const { includeIndex, include_index, includeHeader, include_header, colLabels, col_labels, ...tableOptions } = options;
    const withIndex = includeIndex ?? include_index ?? true;
    const withHeader = includeHeader ?? include_header ?? true;
    const rows = this.edges.map(([start, end], index) => withIndex ? [index, String(start), String(end)] : [String(start), String(end)]);
    const nextOptions: TableOptions = { ...tableOptions };
    if (withHeader) nextOptions.colLabels = colLabels ?? col_labels ?? (withIndex ? ["i", "start", "end"] : ["start", "end"]);
    return new Table(rows, nextOptions);
  }

  get_edge_list_table(options: GraphEdgeListTableOptions = {}): Table {
    return this.getEdgeListTable(options);
  }

  degree(vertex: VertexId): number {
    return this.getAdjacentVertices(vertex).length;
  }

  getDegree(vertex: VertexId): number {
    return this.degree(vertex);
  }

  get_degree(vertex: VertexId): number {
    return this.getDegree(vertex);
  }

  getOutDegree(vertex: VertexId): number {
    return this.getOutgoingEdges(vertex).length;
  }

  get_out_degree(vertex: VertexId): number {
    return this.getOutDegree(vertex);
  }

  getInDegree(vertex: VertexId): number {
    return this.getIncomingEdges(vertex).length;
  }

  get_in_degree(vertex: VertexId): number {
    return this.getInDegree(vertex);
  }

  getIsolatedVertices(): VertexId[] {
    return this.vertices.filter((vertex) => this.getDegree(vertex) === 0);
  }

  get_isolated_vertices(): VertexId[] {
    return this.getIsolatedVertices();
  }

  getLeafVertices(): VertexId[] {
    return this.vertices.filter((vertex) => this.getDegree(vertex) === 1);
  }

  get_leaf_vertices(): VertexId[] {
    return this.getLeafVertices();
  }

  getConnectedComponents(): VertexId[][] {
    const seen = new Set<VertexId>();
    const components: VertexId[][] = [];
    for (const vertex of this.vertices) {
      if (seen.has(vertex)) continue;
      const component: VertexId[] = [];
      const stack = [vertex];
      seen.add(vertex);
      while (stack.length > 0) {
        const current = stack.pop()!;
        component.push(current);
        for (const neighbor of this.getAdjacentVertices(current)) {
          if (seen.has(neighbor)) continue;
          seen.add(neighbor);
          stack.push(neighbor);
        }
      }
      components.push(component);
    }
    return components;
  }

  get_connected_components(): VertexId[][] {
    return this.getConnectedComponents();
  }

  isConnected(): boolean {
    return this.vertices.length === 0 || this.getConnectedComponents().length === 1;
  }

  is_connected(): boolean {
    return this.isConnected();
  }

  isTree(): boolean {
    return this.vertices.length > 0 && this.isConnected() && this.edges.length === this.vertices.length - 1;
  }

  is_tree(): boolean {
    return this.isTree();
  }

  isForest(): boolean {
    return this.edges.length === this.vertices.length - this.getConnectedComponents().length;
  }

  is_forest(): boolean {
    return this.isForest();
  }

  getSpanningTreeEdges(root: VertexId = this.vertices[0] ?? ""): Edge[] {
    if (!this.hasVertex(root)) return [];
    const seen = new Set<VertexId>([root]);
    const queue = [root];
    const treeEdges: Edge[] = [];
    while (queue.length > 0) {
      const current = queue.shift()!;
      for (const [start, end] of this.getIncidentEdges(current)) {
        const neighbor = start === current ? end : start;
        if (seen.has(neighbor)) continue;
        seen.add(neighbor);
        queue.push(neighbor);
        treeEdges.push([start, end] as const);
      }
    }
    return treeEdges;
  }

  get_spanning_tree_edges(root: VertexId = this.vertices[0] ?? ""): Edge[] {
    return this.getSpanningTreeEdges(root);
  }

  hasCycle(directed = this.isDirected()): boolean {
    return directed ? this.hasDirectedCycle() : this.hasUndirectedCycle();
  }

  has_cycle(directed = this.isDirected()): boolean {
    return this.hasCycle(directed);
  }

  getOutgoingEdges(vertex: VertexId): Edge[] {
    return this.edges.filter(([start]) => start === vertex).map(([start, end]) => [start, end] as const);
  }

  get_outgoing_edges(vertex: VertexId): Edge[] {
    return this.getOutgoingEdges(vertex);
  }

  getIncomingEdges(vertex: VertexId): Edge[] {
    return this.edges.filter(([, end]) => end === vertex).map(([start, end]) => [start, end] as const);
  }

  get_incoming_edges(vertex: VertexId): Edge[] {
    return this.getIncomingEdges(vertex);
  }

  getOutgoingNeighbors(vertex: VertexId): VertexId[] {
    return this.getOutgoingEdges(vertex).map(([, end]) => end);
  }

  get_outgoing_neighbors(vertex: VertexId): VertexId[] {
    return this.getOutgoingNeighbors(vertex);
  }

  getIncomingNeighbors(vertex: VertexId): VertexId[] {
    return this.getIncomingEdges(vertex).map(([start]) => start);
  }

  get_incoming_neighbors(vertex: VertexId): VertexId[] {
    return this.getIncomingNeighbors(vertex);
  }

  getReachableVertices(start: VertexId, directed = this.isDirected()): VertexId[] {
    if (!this.hasVertex(start)) return [];
    const visited = new Set<VertexId>([start]);
    const queue = [start];
    const reachable: VertexId[] = [];
    while (queue.length > 0) {
      const current = queue.shift()!;
      for (const neighbor of this.traversalNeighbors(current, directed)) {
        if (visited.has(neighbor)) continue;
        visited.add(neighbor);
        reachable.push(neighbor);
        queue.push(neighbor);
      }
    }
    return reachable;
  }

  get_reachable_vertices(start: VertexId, directed = this.isDirected()): VertexId[] {
    return this.getReachableVertices(start, directed);
  }

  getBreadthFirstTraversal(start: VertexId, directed = this.isDirected()): GraphTraversalSnapshot {
    if (!this.hasVertex(start)) return emptyTraversal(start, directed);
    const visited = new Set<VertexId>([start]);
    const queue = [start];
    const order: VertexId[] = [];
    const treeEdges: Edge[] = [];
    const parents: Record<string, VertexId | undefined> = { [String(start)]: undefined };
    const depths: Record<string, number> = { [String(start)]: 0 };
    while (queue.length > 0) {
      const current = queue.shift()!;
      order.push(current);
      for (const neighbor of this.traversalNeighbors(current, directed)) {
        if (visited.has(neighbor)) continue;
        visited.add(neighbor);
        queue.push(neighbor);
        treeEdges.push([current, neighbor] as const);
        parents[String(neighbor)] = current;
        depths[String(neighbor)] = (depths[String(current)] ?? 0) + 1;
      }
    }
    return { start, directed, order, treeEdges, parents, depths };
  }

  get_breadth_first_traversal(start: VertexId, directed = this.isDirected()): GraphTraversalSnapshot {
    return this.getBreadthFirstTraversal(start, directed);
  }

  getBreadthFirstOrder(start: VertexId, directed = this.isDirected()): VertexId[] {
    return this.getBreadthFirstTraversal(start, directed).order;
  }

  get_breadth_first_order(start: VertexId, directed = this.isDirected()): VertexId[] {
    return this.getBreadthFirstOrder(start, directed);
  }

  getBreadthFirstTreeEdges(start: VertexId, directed = this.isDirected()): Edge[] {
    return this.getBreadthFirstTraversal(start, directed).treeEdges;
  }

  get_breadth_first_tree_edges(start: VertexId, directed = this.isDirected()): Edge[] {
    return this.getBreadthFirstTreeEdges(start, directed);
  }

  getDepthFirstTraversal(start: VertexId, directed = this.isDirected()): GraphTraversalSnapshot {
    if (!this.hasVertex(start)) return emptyTraversal(start, directed);
    const visited = new Set<VertexId>();
    const order: VertexId[] = [];
    const treeEdges: Edge[] = [];
    const parents: Record<string, VertexId | undefined> = { [String(start)]: undefined };
    const depths: Record<string, number> = { [String(start)]: 0 };
    const visit = (vertex: VertexId): void => {
      visited.add(vertex);
      order.push(vertex);
      for (const neighbor of this.traversalNeighbors(vertex, directed)) {
        if (visited.has(neighbor)) continue;
        treeEdges.push([vertex, neighbor] as const);
        parents[String(neighbor)] = vertex;
        depths[String(neighbor)] = (depths[String(vertex)] ?? 0) + 1;
        visit(neighbor);
      }
    };
    visit(start);
    return { start, directed, order, treeEdges, parents, depths };
  }

  get_depth_first_traversal(start: VertexId, directed = this.isDirected()): GraphTraversalSnapshot {
    return this.getDepthFirstTraversal(start, directed);
  }

  getDepthFirstOrder(start: VertexId, directed = this.isDirected()): VertexId[] {
    return this.getDepthFirstTraversal(start, directed).order;
  }

  get_depth_first_order(start: VertexId, directed = this.isDirected()): VertexId[] {
    return this.getDepthFirstOrder(start, directed);
  }

  getDepthFirstTreeEdges(start: VertexId, directed = this.isDirected()): Edge[] {
    return this.getDepthFirstTraversal(start, directed).treeEdges;
  }

  get_depth_first_tree_edges(start: VertexId, directed = this.isDirected()): Edge[] {
    return this.getDepthFirstTreeEdges(start, directed);
  }

  hasPath(start: VertexId, end: VertexId, directed = this.isDirected()): boolean {
    return start === end ? this.hasVertex(start) : this.getReachableVertices(start, directed).includes(end);
  }

  has_path(start: VertexId, end: VertexId, directed = this.isDirected()): boolean {
    return this.hasPath(start, end, directed);
  }

  getShortestPath(start: VertexId, end: VertexId, directed = this.isDirected()): VertexId[] | undefined {
    if (!this.hasVertex(start) || !this.hasVertex(end)) return undefined;
    if (start === end) return [start];
    const queue = [start];
    const parents = new Map<VertexId, VertexId | undefined>([[start, undefined]]);
    while (queue.length > 0) {
      const current = queue.shift()!;
      for (const neighbor of this.traversalNeighbors(current, directed)) {
        if (parents.has(neighbor)) continue;
        parents.set(neighbor, current);
        if (neighbor === end) return reconstructPath(parents, start, end);
        queue.push(neighbor);
      }
    }
    return undefined;
  }

  get_shortest_path(start: VertexId, end: VertexId, directed = this.isDirected()): VertexId[] | undefined {
    return this.getShortestPath(start, end, directed);
  }

  getDistanceMap(start: VertexId, directed = this.isDirected()): Map<VertexId, number> {
    const distances = new Map<VertexId, number>();
    if (!this.hasVertex(start)) return distances;
    distances.set(start, 0);
    const queue = [start];
    while (queue.length > 0) {
      const current = queue.shift()!;
      const currentDistance = distances.get(current) ?? 0;
      for (const neighbor of this.traversalNeighbors(current, directed)) {
        if (distances.has(neighbor)) continue;
        distances.set(neighbor, currentDistance + 1);
        queue.push(neighbor);
      }
    }
    return distances;
  }

  get_distance_map(start: VertexId, directed = this.isDirected()): Map<VertexId, number> {
    return this.getDistanceMap(start, directed);
  }

  getDistanceObject(start: VertexId, directed = this.isDirected()): Record<string, number> {
    return Object.fromEntries([...this.getDistanceMap(start, directed)].map(([vertex, distance]) => [String(vertex), distance]));
  }

  get_distance_object(start: VertexId, directed = this.isDirected()): Record<string, number> {
    return this.getDistanceObject(start, directed);
  }

  getDistance(start: VertexId, end: VertexId, directed = this.isDirected()): number | undefined {
    return this.getDistanceMap(start, directed).get(end);
  }

  get_distance(start: VertexId, end: VertexId, directed = this.isDirected()): number | undefined {
    return this.getDistance(start, end, directed);
  }

  getWeightedDistanceMap(start: VertexId, directed = this.isDirected()): Map<VertexId, number> {
    const distances = new Map<VertexId, number>();
    if (!this.hasVertex(start)) return distances;
    distances.set(start, 0);
    const unsettled = new Set<VertexId>([start]);
    while (unsettled.size > 0) {
      const current = [...unsettled].sort((a, b) => (distances.get(a) ?? Infinity) - (distances.get(b) ?? Infinity))[0]!;
      unsettled.delete(current);
      const currentDistance = distances.get(current) ?? 0;
      for (const neighbor of this.traversalNeighbors(current, directed)) {
        const weight = this.getEdgeWeight(current, neighbor, directed) ?? 1;
        if (!Number.isFinite(weight) || weight < 0) throw new Error(`Graph edge weights must be finite nonnegative numbers; received ${weight}.`);
        const candidate = currentDistance + weight;
        if (candidate + 1e-12 >= (distances.get(neighbor) ?? Infinity)) continue;
        distances.set(neighbor, candidate);
        unsettled.add(neighbor);
      }
    }
    return distances;
  }

  get_weighted_distance_map(start: VertexId, directed = this.isDirected()): Map<VertexId, number> {
    return this.getWeightedDistanceMap(start, directed);
  }

  getWeightedDistanceObject(start: VertexId, directed = this.isDirected()): Record<string, number> {
    return Object.fromEntries([...this.getWeightedDistanceMap(start, directed)].map(([vertex, distance]) => [String(vertex), distance]));
  }

  get_weighted_distance_object(start: VertexId, directed = this.isDirected()): Record<string, number> {
    return this.getWeightedDistanceObject(start, directed);
  }

  getWeightedDistance(start: VertexId, end: VertexId, directed = this.isDirected()): number | undefined {
    return this.getWeightedDistanceMap(start, directed).get(end);
  }

  get_weighted_distance(start: VertexId, end: VertexId, directed = this.isDirected()): number | undefined {
    return this.getWeightedDistance(start, end, directed);
  }

  getWeightedShortestPath(start: VertexId, end: VertexId, directed = this.isDirected()): VertexId[] | undefined {
    if (!this.hasVertex(start) || !this.hasVertex(end)) return undefined;
    if (start === end) return [start];
    const distances = new Map<VertexId, number>([[start, 0]]);
    const parents = new Map<VertexId, VertexId | undefined>([[start, undefined]]);
    const unsettled = new Set<VertexId>([start]);
    while (unsettled.size > 0) {
      const current = [...unsettled].sort((a, b) => (distances.get(a) ?? Infinity) - (distances.get(b) ?? Infinity))[0]!;
      unsettled.delete(current);
      if (current === end) return reconstructPath(parents, start, end);
      const currentDistance = distances.get(current) ?? 0;
      for (const neighbor of this.traversalNeighbors(current, directed)) {
        const weight = this.getEdgeWeight(current, neighbor, directed) ?? 1;
        if (!Number.isFinite(weight) || weight < 0) throw new Error(`Graph edge weights must be finite nonnegative numbers; received ${weight}.`);
        const candidate = currentDistance + weight;
        if (candidate + 1e-12 >= (distances.get(neighbor) ?? Infinity)) continue;
        distances.set(neighbor, candidate);
        parents.set(neighbor, current);
        unsettled.add(neighbor);
      }
    }
    return undefined;
  }

  get_weighted_shortest_path(start: VertexId, end: VertexId, directed = this.isDirected()): VertexId[] | undefined {
    return this.getWeightedShortestPath(start, end, directed);
  }

  getWeightedShortestPathEdges(start: VertexId, end: VertexId, directed = this.isDirected()): Edge[] | undefined {
    const path = this.getWeightedShortestPath(start, end, directed);
    return path ? this.getPathEdges(path, directed) : undefined;
  }

  get_weighted_shortest_path_edges(start: VertexId, end: VertexId, directed = this.isDirected()): Edge[] | undefined {
    return this.getWeightedShortestPathEdges(start, end, directed);
  }

  getAllPairsDistanceObject(directed = this.isDirected()): Record<string, Record<string, number>> {
    const result: Record<string, Record<string, number>> = {};
    for (const start of this.vertices) {
      const distances = this.getDistanceMap(start, directed);
      result[String(start)] = Object.fromEntries(this.vertices.map((end) => [String(end), distances.get(end) ?? Infinity]));
    }
    return result;
  }

  get_all_pairs_distance_object(directed = this.isDirected()): Record<string, Record<string, number>> {
    return this.getAllPairsDistanceObject(directed);
  }

  getAllPairsDistanceMatrix(directed = this.isDirected()): number[][] {
    const distances = this.getAllPairsDistanceObject(directed);
    return this.vertices.map((start) => this.vertices.map((end) => distances[String(start)]?.[String(end)] ?? Infinity));
  }

  get_all_pairs_distance_matrix(directed = this.isDirected()): number[][] {
    return this.getAllPairsDistanceMatrix(directed);
  }

  getAllPairsShortestPathObject(directed = this.isDirected()): Record<string, Record<string, VertexId[] | undefined>> {
    const result: Record<string, Record<string, VertexId[] | undefined>> = {};
    for (const start of this.vertices) {
      result[String(start)] = Object.fromEntries(this.vertices.map((end) => [String(end), this.getShortestPath(start, end, directed)]));
    }
    return result;
  }

  get_all_pairs_shortest_path_object(directed = this.isDirected()): Record<string, Record<string, VertexId[] | undefined>> {
    return this.getAllPairsShortestPathObject(directed);
  }

  getAllPairsSnapshot(directed = this.isDirected()): GraphAllPairsSnapshot {
    return {
      directed,
      vertices: this.getVertexIds(),
      distanceMatrix: this.getAllPairsDistanceMatrix(directed),
      distanceObject: this.getAllPairsDistanceObject(directed),
      pathObject: this.getAllPairsShortestPathObject(directed)
    };
  }

  get_all_pairs_snapshot(directed = this.isDirected()): GraphAllPairsSnapshot {
    return this.getAllPairsSnapshot(directed);
  }

  getDistanceLayers(start: VertexId, directed = this.isDirected()): VertexId[][] {
    const distances = this.getDistanceMap(start, directed);
    const layers: VertexId[][] = [];
    for (const vertex of this.vertices) {
      const distance = distances.get(vertex);
      if (distance === undefined) continue;
      (layers[distance] ??= []).push(vertex);
    }
    return layers;
  }

  get_distance_layers(start: VertexId, directed = this.isDirected()): VertexId[][] {
    return this.getDistanceLayers(start, directed);
  }

  getEccentricity(vertex: VertexId, directed = this.isDirected()): number | undefined {
    if (!this.hasVertex(vertex)) return undefined;
    const distances = [...this.getDistanceMap(vertex, directed).values()];
    return distances.length > 0 ? Math.max(...distances) : undefined;
  }

  get_eccentricity(vertex: VertexId, directed = this.isDirected()): number | undefined {
    return this.getEccentricity(vertex, directed);
  }

  getNeighborhood(vertex: VertexId, radius = 1, directed = this.isDirected()): VertexId[] {
    if (!this.hasVertex(vertex) || radius < 1) return [];
    const distances = this.getDistanceMap(vertex, directed);
    return this.vertices.filter((candidate) => candidate !== vertex && (distances.get(candidate) ?? Infinity) <= radius);
  }

  get_neighborhood(vertex: VertexId, radius = 1, directed = this.isDirected()): VertexId[] {
    return this.getNeighborhood(vertex, radius, directed);
  }

  getClosedNeighborhood(vertex: VertexId, radius = 1, directed = this.isDirected()): VertexId[] {
    if (!this.hasVertex(vertex)) return [];
    return [vertex, ...this.getNeighborhood(vertex, radius, directed)];
  }

  get_closed_neighborhood(vertex: VertexId, radius = 1, directed = this.isDirected()): VertexId[] {
    return this.getClosedNeighborhood(vertex, radius, directed);
  }

  getDistanceFrontier(vertex: VertexId, distance: number, directed = this.isDirected()): VertexId[] {
    if (!this.hasVertex(vertex) || distance < 0) return [];
    const distances = this.getDistanceMap(vertex, directed);
    return this.vertices.filter((candidate) => distances.get(candidate) === distance);
  }

  get_distance_frontier(vertex: VertexId, distance: number, directed = this.isDirected()): VertexId[] {
    return this.getDistanceFrontier(vertex, distance, directed);
  }

  getDegreeSequence(descending = true): number[] {
    const sequence = this.vertices.map((vertex) => this.getDegree(vertex));
    return sequence.sort((a, b) => (descending ? b - a : a - b));
  }

  get_degree_sequence(descending = true): number[] {
    return this.getDegreeSequence(descending);
  }

  getGraphDiameter(directed = this.isDirected()): number | undefined {
    const eccentricities = this.getCompleteEccentricities(directed);
    return eccentricities ? Math.max(0, ...eccentricities.values()) : undefined;
  }

  get_graph_diameter(directed = this.isDirected()): number | undefined {
    return this.getGraphDiameter(directed);
  }

  getGraphRadius(directed = this.isDirected()): number | undefined {
    const eccentricities = this.getCompleteEccentricities(directed);
    return eccentricities ? Math.min(...eccentricities.values()) : undefined;
  }

  get_graph_radius(directed = this.isDirected()): number | undefined {
    return this.getGraphRadius(directed);
  }

  getCenterVertices(directed = this.isDirected()): VertexId[] {
    const radius = this.getGraphRadius(directed);
    if (radius === undefined) return [];
    return this.vertices.filter((vertex) => this.getEccentricity(vertex, directed) === radius);
  }

  get_center_vertices(directed = this.isDirected()): VertexId[] {
    return this.getCenterVertices(directed);
  }

  getPeripheralVertices(directed = this.isDirected()): VertexId[] {
    const diameter = this.getGraphDiameter(directed);
    if (diameter === undefined) return [];
    return this.vertices.filter((vertex) => this.getEccentricity(vertex, directed) === diameter);
  }

  get_peripheral_vertices(directed = this.isDirected()): VertexId[] {
    return this.getPeripheralVertices(directed);
  }

  getEdgeDensity(directed = this.isDirected()): number {
    const count = this.vertices.length;
    if (count < 2) return 0;
    const possible = directed ? count * (count - 1) : count * (count - 1) / 2;
    return this.edges.length / possible;
  }

  get_edge_density(directed = this.isDirected()): number {
    return this.getEdgeDensity(directed);
  }

  isComplete(directed = this.isDirected()): boolean {
    return this.getMissingEdges(directed).length === 0;
  }

  is_complete(directed = this.isDirected()): boolean {
    return this.isComplete(directed);
  }

  getMissingEdges(directed = this.isDirected()): Edge[] {
    const missing: Edge[] = [];
    for (let i = 0; i < this.vertices.length; i += 1) {
      for (let j = 0; j < this.vertices.length; j += 1) {
        if (i === j || (!directed && j <= i)) continue;
        const start = this.vertices[i]!;
        const end = this.vertices[j]!;
        if (!this.hasEdgeBetween(start, end, directed)) missing.push([start, end] as const);
      }
    }
    return missing;
  }

  get_missing_edges(directed = this.isDirected()): Edge[] {
    return this.getMissingEdges(directed);
  }

  getComplementEdges(directed = this.isDirected()): Edge[] {
    return this.getMissingEdges(directed);
  }

  get_complement_edges(directed = this.isDirected()): Edge[] {
    return this.getComplementEdges(directed);
  }

  getComplementSnapshot(directed = this.isDirected()): GraphSubgraphSnapshot {
    const edges = this.getComplementEdges(directed);
    return {
      vertices: this.getVertexIds(),
      edges,
      directed,
      layout: this.getLayout(),
      vertexMetadata: this.getAllVertexMetadata(),
      edgeMetadata: edges.map(([start, end], index) => ({ start, end, index, directed }))
    };
  }

  get_complement_snapshot(directed = this.isDirected()): GraphSubgraphSnapshot {
    return this.getComplementSnapshot(directed);
  }

  getComplementGraph(directed = this.isDirected()): this {
    return this.graphFromSnapshot(this.getComplementSnapshot(directed));
  }

  get_complement_graph(directed = this.isDirected()): this {
    return this.getComplementGraph(directed);
  }

  isClique(vertices: readonly VertexId[], directed = this.isDirected()): boolean {
    const existing = vertices.filter((vertex) => this.hasVertex(vertex));
    if (existing.length !== vertices.length) return false;
    for (let i = 0; i < existing.length; i += 1) {
      for (let j = 0; j < existing.length; j += 1) {
        if (i === j || (!directed && j <= i)) continue;
        if (!this.hasEdgeBetween(existing[i]!, existing[j]!, directed)) return false;
      }
    }
    return true;
  }

  is_clique(vertices: readonly VertexId[], directed = this.isDirected()): boolean {
    return this.isClique(vertices, directed);
  }

  isIndependentSet(vertices: readonly VertexId[], directed = this.isDirected()): boolean {
    const existing = vertices.filter((vertex) => this.hasVertex(vertex));
    if (existing.length !== vertices.length) return false;
    for (let i = 0; i < existing.length; i += 1) {
      for (let j = 0; j < existing.length; j += 1) {
        if (i === j || (!directed && j <= i)) continue;
        if (this.hasEdgeBetween(existing[i]!, existing[j]!, directed)) return false;
      }
    }
    return true;
  }

  is_independent_set(vertices: readonly VertexId[], directed = this.isDirected()): boolean {
    return this.isIndependentSet(vertices, directed);
  }

  getSourceVertices(): VertexId[] {
    return this.vertices.filter((vertex) => this.getInDegree(vertex) === 0);
  }

  get_source_vertices(): VertexId[] {
    return this.getSourceVertices();
  }

  getSinkVertices(): VertexId[] {
    return this.vertices.filter((vertex) => this.getOutDegree(vertex) === 0);
  }

  get_sink_vertices(): VertexId[] {
    return this.getSinkVertices();
  }

  getTopologicalOrder(): VertexId[] | undefined {
    const inDegree = new Map(this.vertices.map((vertex) => [vertex, this.getInDegree(vertex)]));
    const queue = this.vertices.filter((vertex) => (inDegree.get(vertex) ?? 0) === 0);
    const order: VertexId[] = [];
    while (queue.length > 0) {
      const vertex = queue.shift()!;
      order.push(vertex);
      for (const neighbor of this.getOutgoingNeighbors(vertex)) {
        inDegree.set(neighbor, (inDegree.get(neighbor) ?? 0) - 1);
        if (inDegree.get(neighbor) === 0) queue.push(neighbor);
      }
    }
    return order.length === this.vertices.length ? order : undefined;
  }

  get_topological_order(): VertexId[] | undefined {
    return this.getTopologicalOrder();
  }

  getTopologicalLayers(): VertexId[][] | undefined {
    const inDegree = new Map(this.vertices.map((vertex) => [vertex, this.getInDegree(vertex)]));
    let layer = this.vertices.filter((vertex) => (inDegree.get(vertex) ?? 0) === 0);
    const layers: VertexId[][] = [];
    let visited = 0;
    while (layer.length > 0) {
      layers.push([...layer]);
      visited += layer.length;
      const next: VertexId[] = [];
      for (const vertex of layer) {
        for (const neighbor of this.getOutgoingNeighbors(vertex)) {
          inDegree.set(neighbor, (inDegree.get(neighbor) ?? 0) - 1);
          if (inDegree.get(neighbor) === 0) next.push(neighbor);
        }
      }
      layer = next;
    }
    return visited === this.vertices.length ? layers : undefined;
  }

  get_topological_layers(): VertexId[][] | undefined {
    return this.getTopologicalLayers();
  }

  getStronglyConnectedComponents(): VertexId[][] {
    const reverseAdjacency = new Map<VertexId, VertexId[]>(this.vertices.map((vertex) => [vertex, []]));
    for (const [start, end] of this.edges) {
      if (!reverseAdjacency.has(end)) reverseAdjacency.set(end, []);
      reverseAdjacency.get(end)?.push(start);
    }
    const visited = new Set<VertexId>();
    const order: VertexId[] = [];
    const visitForward = (vertex: VertexId): void => {
      visited.add(vertex);
      for (const neighbor of this.getOutgoingNeighbors(vertex)) if (!visited.has(neighbor)) visitForward(neighbor);
      order.push(vertex);
    };
    for (const vertex of this.vertices) if (!visited.has(vertex)) visitForward(vertex);

    const assigned = new Set<VertexId>();
    const components: VertexId[][] = [];
    const visitReverse = (vertex: VertexId, component: VertexId[]): void => {
      assigned.add(vertex);
      component.push(vertex);
      for (const neighbor of reverseAdjacency.get(vertex) ?? []) if (!assigned.has(neighbor)) visitReverse(neighbor, component);
    };
    for (const vertex of [...order].reverse()) {
      if (assigned.has(vertex)) continue;
      const component: VertexId[] = [];
      visitReverse(vertex, component);
      component.sort((a, b) => this.getVertexIndex(a) - this.getVertexIndex(b));
      components.push(component);
    }
    components.sort((a, b) => this.getVertexIndex(a[0]!) - this.getVertexIndex(b[0]!));
    return components;
  }

  get_strongly_connected_components(): VertexId[][] {
    return this.getStronglyConnectedComponents();
  }

  isStronglyConnected(): boolean {
    return this.vertices.length === 0 || this.getStronglyConnectedComponents().length === 1;
  }

  is_strongly_connected(): boolean {
    return this.isStronglyConnected();
  }

  getWeaklyConnectedComponents(): VertexId[][] {
    return this.getConnectedComponents();
  }

  get_weakly_connected_components(): VertexId[][] {
    return this.getWeaklyConnectedComponents();
  }

  isWeaklyConnected(): boolean {
    return this.isConnected();
  }

  is_weakly_connected(): boolean {
    return this.isWeaklyConnected();
  }

  getCondensationEdges(): Edge[] {
    const components = this.getStronglyConnectedComponents();
    const componentByVertex = new Map<VertexId, number>();
    components.forEach((component, index) => component.forEach((vertex) => componentByVertex.set(vertex, index)));
    const seen = new Set<string>();
    const edges: Edge[] = [];
    for (const [start, end] of this.edges) {
      const source = componentByVertex.get(start);
      const target = componentByVertex.get(end);
      if (source === undefined || target === undefined || source === target) continue;
      const key = edgeKey(source, target);
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push([source, target] as const);
    }
    return edges;
  }

  get_condensation_edges(): Edge[] {
    return this.getCondensationEdges();
  }

  getCondensationSnapshot(): GraphCondensationSnapshot {
    const components = this.getStronglyConnectedComponents();
    const componentIndexByVertex: Record<string, number> = {};
    components.forEach((component, index) => component.forEach((vertex) => (componentIndexByVertex[String(vertex)] = index)));
    return {
      components,
      edges: this.getCondensationEdges(),
      componentIndexByVertex,
      directed: true
    };
  }

  get_condensation_snapshot(): GraphCondensationSnapshot {
    return this.getCondensationSnapshot();
  }

  getBipartition(): [VertexId[], VertexId[]] | undefined {
    const color = this.getBipartiteColoring();
    if (!color) return undefined;
    const left: VertexId[] = [];
    const right: VertexId[] = [];
    for (const vertex of this.vertices) {
      const value = color.get(vertex);
      if (value === 0) left.push(vertex);
      else if (value === 1) right.push(vertex);
    }
    return [left, right];
  }

  get_bipartition(): [VertexId[], VertexId[]] | undefined {
    return this.getBipartition();
  }

  isBipartite(): boolean {
    return this.getBipartiteColoring() !== undefined;
  }

  is_bipartite(): boolean {
    return this.isBipartite();
  }

  getBipartiteColoring(): Map<VertexId, 0 | 1> | undefined {
    const color = new Map<VertexId, 0 | 1>();
    for (const root of this.vertices) {
      if (color.has(root)) continue;
      color.set(root, 0);
      const queue = [root];
      while (queue.length > 0) {
        const current = queue.shift()!;
        const nextColor = color.get(current) === 0 ? 1 : 0;
        for (const neighbor of this.getAdjacentVertices(current)) {
          const existing = color.get(neighbor);
          if (existing === undefined) {
            color.set(neighbor, nextColor);
            queue.push(neighbor);
          } else if (existing !== nextColor) {
            return undefined;
          }
        }
      }
    }
    return color;
  }

  get_bipartite_coloring(): Map<VertexId, 0 | 1> | undefined {
    return this.getBipartiteColoring();
  }

  getBipartiteColorObject(): Record<string, 0 | 1> | undefined {
    const coloring = this.getBipartiteColoring();
    return coloring ? Object.fromEntries([...coloring].map(([vertex, color]) => [String(vertex), color])) : undefined;
  }

  get_bipartite_color_object(): Record<string, 0 | 1> | undefined {
    return this.getBipartiteColorObject();
  }

  setVertexColor(vertex: VertexId, color: Color): this {
    this.getVertex(vertex)?.setColor(color);
    this.getLabel(vertex)?.setColor(color);
    return this;
  }

  set_vertex_color(vertex: VertexId, color: Color): this {
    return this.setVertexColor(vertex, color);
  }

  setVertexOpacity(vertex: VertexId, opacity: number): this {
    this.getVertex(vertex)?.setOpacity(opacity);
    this.getLabel(vertex)?.setOpacity(opacity);
    return this;
  }

  set_vertex_opacity(vertex: VertexId, opacity: number): this {
    return this.setVertexOpacity(vertex, opacity);
  }

  setEdgeColor(start: VertexId, end: VertexId, color: Color): this {
    this.getEdge(start, end)?.setColor(color);
    return this;
  }

  set_edge_color(start: VertexId, end: VertexId, color: Color): this {
    return this.setEdgeColor(start, end, color);
  }

  setVertexColors(vertices: readonly VertexId[], color: Color): this {
    for (const vertex of vertices) this.setVertexColor(vertex, color);
    return this;
  }

  set_vertex_colors(vertices: readonly VertexId[], color: Color): this {
    return this.setVertexColors(vertices, color);
  }

  setEdgeColors(edges: readonly Edge[], color: Color): this {
    for (const [start, end] of edges) this.setEdgeColor(start, end, color);
    return this;
  }

  set_edge_colors(edges: readonly Edge[], color: Color): this {
    return this.setEdgeColors(edges, color);
  }

  setPathColor(path: readonly VertexId[], color: Color, directed = this.isDirected()): this {
    this.setVertexColors(path, color);
    this.setEdgeColors(this.getPathEdges(path, directed), color);
    return this;
  }

  set_path_color(path: readonly VertexId[], color: Color, directed = this.isDirected()): this {
    return this.setPathColor(path, color, directed);
  }

  setEdgeOpacity(start: VertexId, end: VertexId, opacity: number): this {
    this.getEdge(start, end)?.setOpacity(opacity);
    return this;
  }

  set_edge_opacity(start: VertexId, end: VertexId, opacity: number): this {
    return this.setEdgeOpacity(start, end, opacity);
  }

  setVertexOpacities(vertices: readonly VertexId[], opacity: number): this {
    for (const vertex of vertices) this.setVertexOpacity(vertex, opacity);
    return this;
  }

  set_vertex_opacities(vertices: readonly VertexId[], opacity: number): this {
    return this.setVertexOpacities(vertices, opacity);
  }

  setEdgeOpacities(edges: readonly Edge[], opacity: number): this {
    for (const [start, end] of edges) this.setEdgeOpacity(start, end, opacity);
    return this;
  }

  set_edge_opacities(edges: readonly Edge[], opacity: number): this {
    return this.setEdgeOpacities(edges, opacity);
  }

  setPathOpacity(path: readonly VertexId[], opacity: number, directed = this.isDirected()): this {
    this.setVertexOpacities(path, opacity);
    this.setEdgeOpacities(this.getPathEdges(path, directed), opacity);
    return this;
  }

  set_path_opacity(path: readonly VertexId[], opacity: number, directed = this.isDirected()): this {
    return this.setPathOpacity(path, opacity, directed);
  }

  getNeighboringEdges(vertex: VertexId): Mobject[] {
    return this.edges
      .filter(([start, end]) => start === vertex || end === vertex)
      .map(([start, end]) => this.getEdge(start, end))
      .filter((edge): edge is Mobject => Boolean(edge));
  }

  get_neighboring_edges(vertex: VertexId): Mobject[] {
    return this.getNeighboringEdges(vertex);
  }

  updateEdges(): this {
    for (const [start, end] of this.edges) {
      const edge = this.getEdge(start, end) as Mobject & { putStartAndEndOn?: (start: Point3, end: Point3) => unknown };
      const startPoint = this.vertexMobjects.get(start)?.getCenter();
      const endPoint = this.vertexMobjects.get(end)?.getCenter();
      if (!edge?.putStartAndEndOn || !startPoint || !endPoint) continue;
      edge.putStartAndEndOn(startPoint, endPoint);
      this.positions[String(start)] = copyPoint(startPoint);
      this.positions[String(end)] = copyPoint(endPoint);
    }
    return this;
  }

  update_edges(): this {
    return this.updateEdges();
  }

  override copy(): this {
    const Constructor = this.constructor as new (vertices: readonly VertexId[], edges: readonly Edge[], options?: GraphOptions) => this;
    const clone = new Constructor([...this.vertices], this.edges.map(([start, end]) => [start, end]), this.options);
    clone.positions = this.getLayout();
    clone.clear();
    clone.vertexMobjects.clear();
    clone.edgeMobjects.length = 0;
    clone.labelMobjects.clear();
    clone.edgeMap.clear();

    this.edges.forEach(([start, end], index) => {
      const edge = this.edgeMobjects[index]?.copy();
      if (!edge) return;
      clone.edgeMobjects.push(edge);
      clone.edgeMap.set(edgeKey(start, end), edge);
      clone.add(edge);
    });
    for (const vertex of this.vertices) {
      const source = this.vertexMobjects.get(vertex);
      if (!source) continue;
      const copied = source.copy();
      clone.vertexMobjects.set(vertex, copied);
      if (this.labelMobjects.get(vertex) === source) clone.labelMobjects.set(vertex, copied);
      clone.add(copied);
    }
    clone.position = point(this.position);
    clone.scaleFactors = point(this.scaleFactors);
    clone.rotation = this.rotation;
    clone.opacity = this.opacity;
    clone.zIndex = this.zIndex;
    clone.color = this.color;
    return clone;
  }

  protected rebuild(): this {
    this.clear();
    this.vertexMobjects.clear();
    this.edgeMobjects.length = 0;
    this.labelMobjects.clear();
    this.edgeMap.clear();
    for (const [start, end] of this.edges) {
      const edge = this.createEdge(start, end);
      this.edgeMobjects.push(edge);
      this.edgeMap.set(edgeKey(start, end), edge);
      this.add(edge);
    }
    for (const vertex of this.vertices) {
      const mobject = this.createVertex(vertex);
      this.vertexMobjects.set(vertex, mobject);
      this.add(mobject);
    }
    return this;
  }

  protected createVertex(vertex: VertexId): Mobject {
    const position = this.positions[String(vertex)] ?? [0, 0, 0];
    const config = vertexConfigFor(this.options.vertexConfig ?? this.options.vertex_config, vertex);
    const labels = this.options.labels;
    if (labels && typeof labels === "object") {
      const configured = labels[String(vertex)];
      if (configured instanceof Mobject) {
        const label = configured.moveTo(position);
        this.labelMobjects.set(vertex, label);
        return label;
      }
      if (configured !== undefined) {
        const label = new Text(String(configured), textOptions(28, config.color)).moveTo(position);
        this.labelMobjects.set(vertex, label);
        return label;
      }
    }
    if (labels === true) {
      const label = new Text(String(vertex), textOptions(28, config.color)).moveTo(position);
      this.labelMobjects.set(vertex, label);
      return label;
    }
    const configuredVertex = config.vertexMobject ?? config.vertex_mobject;
    if (configuredVertex) return vertexMobjectFromConfig(configuredVertex, vertex).moveTo(position);
    const dot = new Dot(position, config.radius ?? this.options.vertexRadius ?? this.options.vertex_radius ?? 0.08, config.color ?? "#ffffff");
    if (config.color !== undefined) dot.setColor(config.color);
    return dot;
  }

  protected createEdge(start: VertexId, end: VertexId): Mobject {
    const config = edgeConfigFor(this.options.edgeConfig ?? this.options.edge_config, start, end);
    return new Line(this.positions[String(start)] ?? [0, 0, 0], this.positions[String(end)] ?? [0, 0, 0], { stroke: config.stroke, strokeWidth: config.strokeWidth ?? config.stroke_width ?? 2 });
  }

  private graphFromSnapshot(snapshot: GraphSubgraphSnapshot): this {
    const Constructor = this.constructor as new (vertices: readonly VertexId[], edges: readonly Edge[], options?: GraphOptions) => this;
    return new Constructor(snapshot.vertices, snapshot.edges, { ...this.options, layout: snapshot.layout });
  }

  private graphSnapshotFromParts(vertices: VertexId[], edges: Edge[], other?: GenericGraph): GraphSubgraphSnapshot {
    const layout = Object.fromEntries(
      vertices.map((vertex) => [String(vertex), this.getVertexPosition(vertex) ?? other?.getVertexPosition(vertex) ?? [0, 0, 0] as Point3])
    );
    return {
      vertices,
      edges,
      directed: this.isDirected(),
      layout,
      vertexMetadata: vertices.map((vertex) => this.getVertexMetadata(vertex) ?? other?.getVertexMetadata(vertex)).filter((metadata): metadata is GraphVertexMetadata => Boolean(metadata)),
      edgeMetadata: edges.map(([start, end], index) => {
        const metadata = this.getEdgeMetadata(start, end) ?? other?.getEdgeMetadata(start, end);
        return metadata ? { ...metadata, index, directed: this.isDirected() } : { start, end, index, directed: this.isDirected() };
      })
    };
  }

  private traversalNeighbors(vertex: VertexId, directed: boolean): VertexId[] {
    return directed ? this.getOutgoingNeighbors(vertex) : this.getAdjacentVertices(vertex);
  }

  private hasUndirectedCycle(): boolean {
    const seen = new Set<VertexId>();
    const visit = (vertex: VertexId, parent: VertexId | undefined): boolean => {
      seen.add(vertex);
      for (const neighbor of this.getAdjacentVertices(vertex)) {
        if (!seen.has(neighbor)) {
          if (visit(neighbor, vertex)) return true;
        } else if (neighbor !== parent) {
          return true;
        }
      }
      return false;
    };
    return this.vertices.some((vertex) => !seen.has(vertex) && visit(vertex, undefined));
  }

  private hasDirectedCycle(): boolean {
    const visiting = new Set<VertexId>();
    const visited = new Set<VertexId>();
    const visit = (vertex: VertexId): boolean => {
      if (visiting.has(vertex)) return true;
      if (visited.has(vertex)) return false;
      visiting.add(vertex);
      for (const neighbor of this.getOutgoingNeighbors(vertex)) if (visit(neighbor)) return true;
      visiting.delete(vertex);
      visited.add(vertex);
      return false;
    };
    return this.vertices.some((vertex) => visit(vertex));
  }

  private getCanonicalEdgeKeys(directed: boolean): string[] {
    return this.edges.map(([start, end]) => canonicalEdgeKey(start, end, directed)).sort();
  }

  private getDegreeProfile(directed: boolean): string[] {
    return this.vertices.map((vertex) => this.vertexDegreeProfile(vertex, directed)).sort();
  }

  private vertexDegreeProfile(vertex: VertexId, directed: boolean): string {
    return directed ? `${this.getInDegree(vertex)}:${this.getOutDegree(vertex)}` : String(this.getDegree(vertex));
  }

  private mappingPreservesEdges(other: GenericGraph, mapping: Map<VertexId, VertexId>, directed: boolean): boolean {
    return this.edges.every(([start, end]) => {
      const mappedStart = mapping.get(start);
      const mappedEnd = mapping.get(end);
      return mappedStart !== undefined && mappedEnd !== undefined && other.hasEdgeBetween(mappedStart, mappedEnd, directed);
    });
  }

  private partialMappingPreservesEdges(other: GenericGraph, mapping: Map<VertexId, VertexId>, directed: boolean): boolean {
    return this.edges.every(([start, end]) => {
      const mappedStart = mapping.get(start);
      const mappedEnd = mapping.get(end);
      return mappedStart === undefined || mappedEnd === undefined || other.hasEdgeBetween(mappedStart, mappedEnd, directed);
    });
  }

  private findEdgeBetween(start: VertexId, end: VertexId, directed: boolean): Edge | undefined {
    const edge = this.edges.find((candidate) => sameEdge(candidate, [start, end]));
    if (edge) return [edge[0], edge[1]] as const;
    if (directed) return undefined;
    const reverse = this.edges.find((candidate) => sameEdge(candidate, [end, start]));
    return reverse ? ([reverse[0], reverse[1]] as const) : undefined;
  }

  private hasEdgeBetween(start: VertexId, end: VertexId, directed: boolean): boolean {
    return directed ? this.hasEdge(start, end) : this.hasEdge(start, end) || this.hasEdge(end, start);
  }

  private getCompleteEccentricities(directed: boolean): Map<VertexId, number> | undefined {
    const eccentricities = new Map<VertexId, number>();
    for (const vertex of this.vertices) {
      const distances = this.getDistanceMap(vertex, directed);
      if (distances.size !== this.vertices.length) return undefined;
      eccentricities.set(vertex, Math.max(0, ...distances.values()));
    }
    return eccentricities;
  }
}

export class Graph extends GenericGraph {}

export class DiGraph extends GenericGraph {
  protected override createEdge(start: VertexId, end: VertexId): Mobject {
    const config = edgeConfigFor(this.options.edgeConfig ?? this.options.edge_config, start, end);
    const tip = config.tipConfig ?? config.tip_config ?? {};
    const options: ArrowOptions = {
      stroke: config.stroke,
      strokeWidth: config.strokeWidth ?? config.stroke_width ?? 2
    };
    const tipShape = tip.tipShape ?? tip.tip_shape;
    const tipLength = tip.tipLength ?? tip.tip_length;
    const tipWidth = tip.tipWidth ?? tip.tip_width;
    if (tipShape) options.tipShape = tipShape;
    if (tipLength !== undefined) options.tipLength = tipLength;
    if (tipWidth !== undefined) options.tipWidth = tipWidth;
    return new Arrow(this.positions[String(start)] ?? [0, 0, 0], this.positions[String(end)] ?? [0, 0, 0], options);
  }
}

function resolveLayout(vertices: readonly VertexId[], edges: readonly Edge[], layout: GraphLayout | undefined, options: GraphOptions): Record<string, Point3> {
  const settings = options.layoutConfig ?? options.layout_config ?? {};
  const raw =
    typeof layout === "function"
      ? copyLayout(layout(vertices, edges, options))
      : layout && typeof layout === "object"
      ? copyLayout(layout)
      : layout === "line"
        ? lineLayout(vertices)
        : layout === "grid"
          ? gridLayout(vertices)
          : layout === "random"
            ? randomLayout(vertices, options.seed ?? 1, options.radius)
            : layout === "tree"
              ? treeLayout(vertices, edges, options.rootVertex ?? options.root_vertex)
              : layout === "partite"
                ? partiteLayout(vertices, options.partitions)
                : layout === "spiral"
                  ? spiralLayout(vertices, numericSetting(settings, "equidistant", 0.45))
                  : layout === "shell"
                    ? shellLayout(vertices, options.partitions)
                    : layout === "spectral"
                      ? spectralLayout(vertices, edges)
                      : layout === "planar"
                        ? planarLayout(vertices, edges)
                        : layout === "spring" || layout === "kamada_kawai" || layout === undefined
                          ? springLayout(vertices, edges, options.seed ?? 1, numericSetting(settings, "iterations", layout === "kamada_kawai" ? 100 : 60))
                : circularLayout(vertices, options.radius);
  return scaleLayout(raw, options.layoutScale ?? options.layout_scale);
}

function circularLayout(vertices: readonly VertexId[], radius = Math.max(1.5, vertices.length / 3)): Record<string, Point3> {
  if (vertices.length === 0) return {};
  return Object.fromEntries(
    vertices.map((vertex, index) => {
      const angle = (index / vertices.length) * Math.PI * 2;
      return [String(vertex), [Math.cos(angle) * radius, Math.sin(angle) * radius, 0] as Point3];
    })
  );
}

function lineLayout(vertices: readonly VertexId[]): Record<string, Point3> {
  const offset = (vertices.length - 1) / 2;
  return Object.fromEntries(vertices.map((vertex, index) => [String(vertex), [index - offset, 0, 0] as Point3]));
}

function gridLayout(vertices: readonly VertexId[]): Record<string, Point3> {
  const cols = Math.max(1, Math.ceil(Math.sqrt(vertices.length)));
  return Object.fromEntries(
    vertices.map((vertex, index) => {
      const row = Math.floor(index / cols);
      const col = index % cols;
      return [String(vertex), [col - (cols - 1) / 2, -row, 0] as Point3];
    })
  );
}

function randomLayout(vertices: readonly VertexId[], seed: number, radius = Math.max(1.5, vertices.length / 3)): Record<string, Point3> {
  let state = seed >>> 0;
  const random = () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
  return Object.fromEntries(
    vertices.map((vertex) => {
      const angle = random() * Math.PI * 2;
      const distance = Math.sqrt(random()) * radius;
      return [String(vertex), [Math.cos(angle) * distance, Math.sin(angle) * distance, 0] as Point3];
    })
  );
}

function treeLayout(vertices: readonly VertexId[], edges: readonly Edge[], root: VertexId | undefined): Record<string, Point3> {
  if (vertices.length === 0) return {};
  const start = root !== undefined && vertices.includes(root) ? root : vertices[0]!;
  const adjacency = new Map<VertexId, VertexId[]>();
  for (const vertex of vertices) adjacency.set(vertex, []);
  for (const [a, b] of edges) {
    adjacency.get(a)?.push(b);
    adjacency.get(b)?.push(a);
  }
  const levels: VertexId[][] = [];
  const visited = new Set<VertexId>();
  let frontier: VertexId[] = [start];
  visited.add(start);
  while (frontier.length > 0) {
    levels.push(frontier);
    const next: VertexId[] = [];
    for (const vertex of frontier) {
      for (const neighbor of adjacency.get(vertex) ?? []) {
        if (visited.has(neighbor)) continue;
        visited.add(neighbor);
        next.push(neighbor);
      }
    }
    frontier = next;
  }
  const leftovers = vertices.filter((vertex) => !visited.has(vertex));
  if (leftovers.length > 0) levels.push(leftovers);
  return Object.fromEntries(
    levels.flatMap((level, depth) => {
      const offset = (level.length - 1) / 2;
      return level.map((vertex, index) => [String(vertex), [index - offset, -depth, 0] as Point3] as const);
    })
  );
}

function partiteLayout(vertices: readonly VertexId[], partitions: readonly (readonly VertexId[])[] | undefined): Record<string, Point3> {
  const groups = partitions?.length ? partitions : [vertices];
  const placed = new Set<VertexId>();
  const positions: Record<string, Point3> = {};
  const xOffset = (groups.length - 1) / 2;
  groups.forEach((group, column) => {
    const yOffset = (group.length - 1) / 2;
    group.forEach((vertex, row) => {
      placed.add(vertex);
      positions[String(vertex)] = [column - xOffset, yOffset - row, 0];
    });
  });
  const leftovers = vertices.filter((vertex) => !placed.has(vertex));
  leftovers.forEach((vertex, index) => {
    positions[String(vertex)] = [groups.length - xOffset, (leftovers.length - 1) / 2 - index, 0];
  });
  return positions;
}

function spiralLayout(vertices: readonly VertexId[], spacing: number): Record<string, Point3> {
  if (vertices.length === 0) return {};
  return Object.fromEntries(vertices.map((vertex, index) => {
    const radius = spacing * Math.sqrt(index);
    const angle = index * Math.PI * (3 - Math.sqrt(5));
    return [String(vertex), [Math.cos(angle) * radius, Math.sin(angle) * radius, 0] as Point3];
  }));
}

function shellLayout(vertices: readonly VertexId[], partitions: readonly (readonly VertexId[])[] | undefined): Record<string, Point3> {
  const shells = partitions?.length ? partitions : [vertices];
  const positions: Record<string, Point3> = {};
  shells.forEach((shell, shellIndex) => {
    const radius = shellIndex + 1;
    shell.forEach((vertex, index) => {
      const angle = shell.length <= 1 ? 0 : index / shell.length * Math.PI * 2;
      positions[String(vertex)] = [Math.cos(angle) * radius, Math.sin(angle) * radius, 0];
    });
  });
  return positions;
}

function spectralLayout(vertices: readonly VertexId[], edges: readonly Edge[]): Record<string, Point3> {
  if (vertices.length <= 2) return lineLayout(vertices);
  const degree = new Map(vertices.map((vertex) => [vertex, 0]));
  edges.forEach(([start, end]) => {
    degree.set(start, (degree.get(start) ?? 0) + 1);
    degree.set(end, (degree.get(end) ?? 0) + 1);
  });
  const ordered = [...vertices].sort((a, b) => (degree.get(b) ?? 0) - (degree.get(a) ?? 0) || String(a).localeCompare(String(b)));
  return circularLayout(ordered);
}

function planarLayout(vertices: readonly VertexId[], edges: readonly Edge[]): Record<string, Point3> {
  if (edges.length <= Math.max(0, vertices.length - 1)) return treeLayout(vertices, edges, vertices[0]);
  return gridLayout(vertices);
}

function springLayout(vertices: readonly VertexId[], edges: readonly Edge[], seed: number, iterations: number): Record<string, Point3> {
  const positions = randomLayout(vertices, seed, Math.max(1.5, Math.sqrt(vertices.length)));
  const area = Math.max(1, vertices.length);
  const ideal = Math.sqrt(area / Math.max(vertices.length, 1));
  for (let iteration = 0; iteration < Math.max(1, Math.floor(iterations)); iteration += 1) {
    const displacement = Object.fromEntries(vertices.map((vertex) => [String(vertex), [0, 0, 0] as [number, number, number]]));
    for (let i = 0; i < vertices.length; i += 1) {
      for (let j = i + 1; j < vertices.length; j += 1) {
        const a = String(vertices[i]!);
        const b = String(vertices[j]!);
        const delta = subtractPoints(positions[a]!, positions[b]!);
        const length = Math.max(Math.hypot(delta[0], delta[1]), 1e-4);
        const force = ideal * ideal / length;
        addForce(displacement[a]!, delta, force / length);
        addForce(displacement[b]!, delta, -force / length);
      }
    }
    for (const [start, end] of edges) {
      const a = String(start);
      const b = String(end);
      const delta = subtractPoints(positions[a]!, positions[b]!);
      const length = Math.max(Math.hypot(delta[0], delta[1]), 1e-4);
      const force = length * length / ideal;
      addForce(displacement[a]!, delta, -force / length);
      addForce(displacement[b]!, delta, force / length);
    }
    const temperature = Math.max(0.01, 0.2 * (1 - iteration / Math.max(iterations, 1)));
    for (const vertex of vertices) {
      const key = String(vertex);
      const delta = displacement[key]!;
      const length = Math.max(Math.hypot(delta[0], delta[1]), 1e-9);
      positions[key] = [positions[key]![0] + delta[0] / length * Math.min(length, temperature), positions[key]![1] + delta[1] / length * Math.min(length, temperature), 0];
    }
  }
  return positions;
}

function subtractPoints(a: Point3, b: Point3): Point3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function addForce(target: [number, number, number], direction: Point3, scale: number): void {
  target[0] += direction[0] * scale;
  target[1] += direction[1] * scale;
}

function numericSetting(settings: Record<string, unknown>, key: string, fallback: number): number {
  const value = settings[key];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function copyLayout(layout: Record<string, Point3>): Record<string, Point3> {
  return Object.fromEntries(Object.entries(layout).map(([vertex, position]) => [vertex, copyPoint(position)]));
}

function scaleLayout(layout: Record<string, Point3>, scale: number | Point3 | undefined): Record<string, Point3> {
  if (scale === undefined) return layout;
  const factor: Point3 = typeof scale === "number" ? [scale, scale, scale] : scale;
  return Object.fromEntries(Object.entries(layout).map(([vertex, position]) => [vertex, [position[0] * factor[0], position[1] * factor[1], position[2] * factor[2]] as Point3]));
}

function edgeKey(start: VertexId, end: VertexId): string {
  return `${String(start)}\u0000${String(end)}`;
}

function sameEdge(a: Edge, b: Edge): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

function mergeVertices(left: readonly VertexId[], right: readonly VertexId[]): VertexId[] {
  const vertices: VertexId[] = [];
  for (const vertex of [...left, ...right]) if (!vertices.includes(vertex)) vertices.push(vertex);
  return vertices;
}

function mergeEdges(left: readonly Edge[], right: readonly Edge[]): Edge[] {
  const edges: Edge[] = [];
  for (const [start, end] of [...left, ...right]) {
    if (!edges.some((edge) => sameEdge(edge, [start, end]))) edges.push([start, end] as const);
  }
  return edges;
}

function edgeVertices(edges: readonly Edge[]): VertexId[] {
  return edges.flatMap(([start, end]) => [start, end]);
}

function relabelResolver(mapping: GraphRelabelMapping): (vertex: VertexId) => VertexId {
  if (typeof mapping === "function") return mapping;
  if (mapping instanceof Map) return (vertex) => mapping.get(vertex) ?? vertex;
  return (vertex) => mapping[String(vertex)] ?? vertex;
}

function sameStringMultiset(left: readonly string[], right: readonly string[]): boolean {
  if (left.length !== right.length) return false;
  const sortedLeft = [...left].sort();
  const sortedRight = [...right].sort();
  return sortedLeft.every((value, index) => value === sortedRight[index]);
}

function canonicalEdgeKey(start: VertexId, end: VertexId, directed: boolean): string {
  if (directed) return edgeKey(start, end);
  const left = String(start);
  const right = String(end);
  return left <= right ? edgeKey(start, end) : edgeKey(end, start);
}

function reconstructPath(parents: Map<VertexId, VertexId | undefined>, start: VertexId, end: VertexId): VertexId[] {
  const path: VertexId[] = [];
  let current: VertexId | undefined = end;
  while (current !== undefined) {
    path.unshift(current);
    if (current === start) break;
    current = parents.get(current);
  }
  return path[0] === start ? path : [];
}

function emptyTraversal(start: VertexId, directed: boolean): GraphTraversalSnapshot {
  return { start, directed, order: [], treeEdges: [], parents: {}, depths: {} };
}

function vertexConfigFor(config: GraphOptions["vertexConfig"], vertex: VertexId): GraphVertexConfig {
  if (!config) return {};
  if ("radius" in config || "color" in config || "vertexMobject" in config || "vertex_mobject" in config) return config as GraphVertexConfig;
  return (config as Partial<Record<string, GraphVertexConfig>>)[String(vertex)] ?? {};
}

function edgeConfigFor(config: GraphOptions["edgeConfig"], start: VertexId, end: VertexId): GraphEdgeConfig {
  if (!config) return {};
  if ("stroke" in config || "strokeWidth" in config || "stroke_width" in config || "weight" in config || "edgeWeight" in config || "edge_weight" in config || "tipConfig" in config || "tip_config" in config) return config as GraphEdgeConfig;
  const keyed = config as Partial<Record<string, GraphEdgeConfig>>;
  return keyed[edgeKey(start, end)] ?? keyed[`${String(start)}-${String(end)}`] ?? keyed[`${String(start)},${String(end)}`] ?? keyed[`${String(start)}->${String(end)}`] ?? {};
}

function extractAddVerticesOptions(items: Array<VertexId | GraphAddVerticesOptions>): GraphAddVerticesOptions {
  const last = items.at(-1);
  if (isAddVerticesOptions(last)) return items.pop() as GraphAddVerticesOptions;
  return {};
}

function extractAddEdgesOptions(items: Array<Edge | GraphAddEdgesOptions>): GraphAddEdgesOptions {
  const last = items.at(-1);
  if (isAddEdgesOptions(last)) return items.pop() as GraphAddEdgesOptions;
  return {};
}

function isAddVerticesOptions(value: unknown): value is GraphAddVerticesOptions {
  return typeof value === "object" && value !== null && !Array.isArray(value) && ("positions" in value || "vertexConfig" in value || "vertex_config" in value || "labels" in value);
}

function isAddEdgesOptions(value: unknown): value is GraphAddEdgesOptions {
  return typeof value === "object" && value !== null && !Array.isArray(value) && ("edgeConfig" in value || "edge_config" in value);
}

function mergeGraphOptions(target: GraphOptions, source: GraphAddVerticesOptions | GraphAddEdgesOptions): void {
  if (isGraphAddVerticesOptions(source)) {
    const vertexConfig = source.vertexConfig ?? source.vertex_config;
    if (vertexConfig) target.vertexConfig = mergeVertexConfig(target.vertexConfig ?? target.vertex_config, vertexConfig);
    if (source.labels !== undefined) target.labels = mergeLabels(target.labels, source.labels);
  }
  const edgeConfig = isGraphAddEdgesOptions(source) ? source.edgeConfig ?? source.edge_config : undefined;
  if (edgeConfig) target.edgeConfig = mergeEdgeConfig(target.edgeConfig ?? target.edge_config, edgeConfig);
}

function isGraphAddVerticesOptions(source: GraphAddVerticesOptions | GraphAddEdgesOptions): source is GraphAddVerticesOptions {
  return "positions" in source || "vertexConfig" in source || "vertex_config" in source || "labels" in source;
}

function isGraphAddEdgesOptions(source: GraphAddVerticesOptions | GraphAddEdgesOptions): source is GraphAddEdgesOptions {
  return "edgeConfig" in source || "edge_config" in source;
}

function mergeVertexConfig(
  current: GraphVertexConfig | Partial<Record<string, GraphVertexConfig>> | undefined,
  next: GraphVertexConfig | Partial<Record<string, GraphVertexConfig>>
): GraphVertexConfig | Partial<Record<string, GraphVertexConfig>> {
  if (isVertexRecordConfig(current) && isVertexRecordConfig(next)) return { ...current, ...next };
  return next;
}

function mergeEdgeConfig(
  current: GraphEdgeConfig | Partial<Record<string, GraphEdgeConfig>> | undefined,
  next: GraphEdgeConfig | Partial<Record<string, GraphEdgeConfig>>
): GraphEdgeConfig | Partial<Record<string, GraphEdgeConfig>> {
  if (isEdgeRecordConfig(current) && isEdgeRecordConfig(next)) return { ...current, ...next };
  return next;
}

function isVertexRecordConfig(value: GraphVertexConfig | Partial<Record<string, GraphVertexConfig>> | undefined): value is Partial<Record<string, GraphVertexConfig>> {
  return typeof value === "object" && value !== null && !("radius" in value) && !("color" in value) && !("vertexMobject" in value) && !("vertex_mobject" in value);
}

function isEdgeRecordConfig(value: GraphEdgeConfig | Partial<Record<string, GraphEdgeConfig>> | undefined): value is Partial<Record<string, GraphEdgeConfig>> {
  return typeof value === "object" && value !== null && !("stroke" in value) && !("strokeWidth" in value) && !("stroke_width" in value);
}

function mergeLabels(current: GraphOptions["labels"], next: NonNullable<GraphAddVerticesOptions["labels"]>): NonNullable<GraphOptions["labels"]> {
  if (typeof current === "object" && current !== null && typeof next === "object" && next !== null) return { ...current, ...next };
  return next;
}

function vertexMobjectFromConfig(configured: Mobject | ((vertex: VertexId) => Mobject), vertex: VertexId): Mobject {
  const mobject = typeof configured === "function" ? configured(vertex) : configured.copy();
  return mobject;
}

function copyPoint(point: Point3): Point3 {
  return [cleanZero(point[0]), cleanZero(point[1]), cleanZero(point[2])];
}

function cleanZero(value: number): number {
  return Math.abs(value) <= 1e-12 ? 0 : value;
}

function textOptions(fontSize: number, color?: Color): { fontSize: number; color?: Color } {
  return color === undefined ? { fontSize } : { fontSize, color };
}

function removeWhere<T>(items: T[], predicate: (item: T) => boolean): void {
  for (let index = items.length - 1; index >= 0; index -= 1) {
    if (predicate(items[index]!)) items.splice(index, 1);
  }
}
