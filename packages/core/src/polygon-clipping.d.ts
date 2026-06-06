declare module "polygon-clipping/dist/polygon-clipping.esm.js" {
  import type { MultiPolygon, Polygon } from "polygon-clipping";

  const polygonClipping: {
    union(geometry: Polygon | MultiPolygon, ...geometries: Array<Polygon | MultiPolygon>): MultiPolygon;
    intersection(geometry: Polygon | MultiPolygon, ...geometries: Array<Polygon | MultiPolygon>): MultiPolygon;
    xor(geometry: Polygon | MultiPolygon, ...geometries: Array<Polygon | MultiPolygon>): MultiPolygon;
    difference(geometry: Polygon | MultiPolygon, ...geometries: Array<Polygon | MultiPolygon>): MultiPolygon;
  };

  export default polygonClipping;
}
