import type { BasemapId, CoordinateSystem } from '../types/poi';

export interface OverlayTileConfig {
  id: string;
  tiles: string[];
  maxzoom: number;
  opacity?: number;
}

export interface BasemapConfig {
  id: BasemapId;
  label: string;
  crs: CoordinateSystem;
  tiles: string[];
  overlays?: OverlayTileConfig[];
  attribution: string;
  maxzoom: number;
}

export const DEFAULT_VIEW = {
  center: [109.75, 19.15] as [number, number],
  zoom: 8.2,
  minZoom: 5,
  maxZoom: 18,
};

export const BASEMAPS: Record<BasemapId, BasemapConfig> = {
  'amap-standard': {
    id: 'amap-standard',
    label: '高德标准',
    crs: 'GCJ-02',
    tiles: [
      'https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
      'https://webrd02.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
      'https://webrd03.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
      'https://webrd04.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
    ],
    attribution: '© 高德地图',
    maxzoom: 18,
  },
  'amap-satellite': {
    id: 'amap-satellite',
    label: '高德卫星',
    crs: 'GCJ-02',
    tiles: [
      'https://webst01.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
      'https://webst02.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
      'https://webst03.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
      'https://webst04.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
    ],
    overlays: [
      {
        id: 'amap-labels',
        tiles: [
          'https://webst01.is.autonavi.com/appmaptile?style=8&x={x}&y={y}&z={z}',
          'https://webst02.is.autonavi.com/appmaptile?style=8&x={x}&y={y}&z={z}',
        ],
        maxzoom: 18,
        opacity: 1,
      },
    ],
    attribution: '© 高德卫星影像',
    maxzoom: 18,
  },
  'osm-standard': {
    id: 'osm-standard',
    label: 'OSM.de',
    crs: 'WGS-84',
    tiles: ['https://tile.openstreetmap.de/{z}/{x}/{y}.png'],
    overlays: [
      {
        id: 'esri-hillshade-multiply',
        tiles: [
          'hillshade-multiply://https://server.arcgisonline.com/arcgis/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}',
        ],
        maxzoom: 13,
        opacity: 0.85,
      },
    ],
    attribution: '© OpenStreetMap.de · Esri World Hillshade',
    maxzoom: 18,
  },
};
