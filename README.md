# 海南环岛图志 · POI 照片攻略地图

面向旅游攻略制作的轻量级 POI 点位 + 照片展示网页，纯静态数据驱动，同时支持一键导出 WGS-84 GPX 路点文件导入 AscendMap。

## 快速启动

```powershell
npm install
npm run dev
```

打开浏览器访问 `http://localhost:5173`。

## 如何整理并添加你的照片与 POI

1. **放入照片**：将下载好的照片放到 `public/data/images/`（建议使用小写英文/拼音+编号，如 `riyuewan-01.jpg`）。
2. **编辑数据**：打开 `public/data/pois.json`，按如下结构添加或修改点位：

```json
{
  "id": "wanning-riyuewan",
  "name": "日月湾椰林公路",
  "city": "万宁",
  "category": "photo_spot",
  "lng": 110.20512,
  "lat": 18.62845,
  "day": 1,
  "summary": "沿海 S 弯椰林与海边教堂机位。",
  "bestTime": "下午 16:30-18:00 逆光日落",
  "tags": ["公路大片", "冲浪"],
  "photos": [
    {
      "url": "images/riyuewan-01.jpg",
      "caption": "湾口 S 弯俯拍机位",
      "source": "小红书 @xxx"
    }
  ]
}
```

- `crs` 支持 `"GCJ-02"`（高德/腾讯拾取）或 `"WGS-84"`（Google Maps / OSM），地图切换底图时会自动完成坐标系转换。
- `category` 可选值：`scenic`（景点）、`beach`（海滩海湾）、`photo_spot`（出片机位）、`food`（美食）、`cafe`（咖啡茶饮）、`hotel`（住宿）、`other`（其他）。

## 常用脚本

- `npm run validate`：校验 `pois.json` 语法、ID 重复、经纬度合法性及本地图片是否存在。
- `npm run export:gpx`：将点位自动转为 WGS-84 坐标，导出至 `public/data/exports/hainan-pois.gpx`（可直接导入 AscendMap，每个点位附带网页锚点直达链接）。
- `npm run build`：构建静态产物到 `dist/`，可直接部署至 GitHub Pages / Vercel / Cloudflare Pages。
