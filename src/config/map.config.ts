import type { BasemapId, CoordinateSystem } from '../types/poi';

export interface BasemapConfig {
  id: BasemapId;
  label: string;
  crs: CoordinateSystem;
  tiles: string[];
  overlayTiles?: string[];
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
    overlayTiles: [
      'https://webst01.is.autonavi.com/appmaptile?style=8&x={x}&y={y}&z={z}',
      'https://webst02.is.autonavi.com/appmaptile?style=8&x={x}&y={y}&z={z}',
    ],
    attribution: '© 高德卫星影像',
    maxzoom: 18,
  },
  'osm-standard': {
    id: 'osm-standard',
    label: 'OSM 国际',
    crs: 'WGS-84',
    tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
    attribution: '© OpenStreetMap contributors',
    maxzoom: 18,
  },
};
