import type { Point3 } from "./vector.js";

export type StrokeLineCap = "butt" | "round" | "square";
export type StrokeLineJoin = "miter" | "round" | "bevel";

export interface RenderClipRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type RenderCommand =
  | {
      type: "path";
      id: string;
      points: Point3[];
      holes?: Point3[][];
      closed: boolean;
      fill: string | null;
      stroke: string | null;
      strokeWidth: number;
      strokeLineCap?: StrokeLineCap | undefined;
      strokeLineJoin?: StrokeLineJoin | undefined;
      strokeDashArray?: number[] | undefined;
      opacity: number;
      zIndex: number;
      fixedOrientation?: boolean;
      fixedInFrame?: boolean;
      clipRect?: RenderClipRect;
    }
  | {
      type: "text";
      id: string;
      text: string;
      position: Point3;
      color: string;
      fontSize: number;
      fontFamily?: string;
      fontWeight?: string | number;
      fontStyle?: string;
      lineHeight?: number;
      align?: "left" | "center" | "right" | "justify";
      wordWrap?: boolean;
      wordWrapWidth?: number;
      breakWords?: boolean;
      rotation?: number;
      width?: number;
      height?: number;
      anchor?: readonly [number, number];
      opacity: number;
      zIndex: number;
      fixedOrientation?: boolean;
      fixedInFrame?: boolean;
      clipRect?: RenderClipRect;
    }
  | {
      type: "image";
      id: string;
      src: string;
      position: Point3;
      width: number;
      height: number;
      rotation: number;
      opacity: number;
      zIndex: number;
      smoothing: boolean;
      resamplingAlgorithm?: string;
      imageMode?: string;
      invert?: boolean;
      pixelWidth?: number;
      pixelHeight?: number;
      pixelData?: number[];
      fixedOrientation?: boolean;
      fixedInFrame?: boolean;
      clipRect?: RenderClipRect;
    }
  | {
      type: "surface";
      id: string;
      vertices: Point3[];
      indices: number[];
      fill: string;
      vertexColors?: string[];
      faceColors?: string[];
      opacity: number;
      wireframe: boolean;
      material?: SurfaceMaterial;
      castShadow?: boolean;
      receiveShadow?: boolean;
      zIndex: number;
      fixedOrientation?: boolean;
      fixedInFrame?: boolean;
      clipRect?: RenderClipRect;
    }
  | {
      type: "points";
      id: string;
      points: Point3[];
      colors: string[];
      alphas: number[];
      pointSize: number;
      opacity: number;
      zIndex: number;
      fixedOrientation?: boolean;
      fixedInFrame?: boolean;
      clipRect?: RenderClipRect;
    };

export interface SurfaceMaterial {
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  specular?: string;
  specularIntensity?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  reflectivity?: number;
  ior?: number;
  transmission?: number;
  shade?: boolean;
}

export interface ThreeDLight {
  type: "ambient" | "directional" | "point";
  color: string;
  intensity: number;
  position?: Point3;
  distance?: number;
  decay?: number;
}

export interface RenderFrame {
  width: number;
  height: number;
  background: string;
  commands: RenderCommand[];
  time: number;
  threeDCamera?: {
    phi: number;
    theta: number;
    gamma: number;
    zoom: number;
    focalDistance: number;
    frameCenter?: Point3;
  };
  threeDLights?: ThreeDLight[];
}
