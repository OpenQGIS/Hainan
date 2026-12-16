import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Compass,
  ImagePlus,
  Link2,
  MapPin,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { CATEGORY_LIST } from '../../config/categories.config';
import { BASEMAPS } from '../../config/map.config';
import { useMapStore } from '../../store/useMapStore';
import { toMapCoord } from '../../utils/coord';
import { formatHeading, normalizeHeading } from '../../utils/heading';
import { savePoiDataset, uploadPoiImage } from '../../utils/dataLoader';
import { SafeImage } from '../common/SafeImage';
import { LocationPickerMap } from './LocationPickerMap';
import type { PoiCategory, PoiItem, PoiPhoto } from '../../types/poi';

function createEmptyPoi(): PoiItem {
  const suffix = Date.now().toString(36).slice(-4);
  return {
    id: `poi-${suffix}`,
    name: '未命名新点位',
    city: '文昌',
    category: 'photo_spot',
    lng: 110.75,
    lat: 19.62,
    summary: '',
    bestTime: '',
    tags: [],
    photos: [],
  };
}

export function PoiEditor() {
  const title = useMapStore((s) => s.title);
  const crs = useMapStore((s) => s.crs);
  const pois = useMapStore((s) => s.pois);
  const activePoiId = useMapStore((s) => s.activePoiId);
  const basemap = useMapStore((s) => s.basemap);
  const setPois = useMapStore((s) => s.setPois);
  const setActivePoiId = useMapStore((s) => s.setActivePoiId);
  const setBasemap = useMapStore((s) => s.setBasemap);
  const setAppMode = useMapStore((s) => s.setAppMode);

  // Active working CRS follows the selected basemap: AMap -> GCJ-02, OSM -> WGS-84
  const activeCrs = BASEMAPS[basemap].crs;

  const [selectedId, setSelectedId] = useState<string>(
    () => activePoiId || pois[0]?.id || ''
  );
  const [draft, setDraft] = useState<PoiItem>(() => {
    const found = pois.find((p) => p.id === (activePoiId || pois[0]?.id));
    return found ? structuredClone(found) : createEmptyPoi();
  });

  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [tagsInput, setTagsInput] = useState(() => (draft.tags || []).join('、'));
  const [coordPaste, setCoordPaste] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [externalUrl, setExternalUrl] = useState('');
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectPoi = (poi: PoiItem) => {
    setSelectedId(poi.id);
    setDraft(structuredClone(poi));
    setActivePhotoIdx(0);
    setTagsInput((poi.tags || []).join('、'));
    setCoordPaste('');
    setShowUrlInput(false);
    setStatusMsg(null);
  };

  useEffect(() => {
    if (!selectedId && pois.length > 0) {
      selectPoi(pois[0]);
    }
  }, [pois, selectedId]);

  const currentPhoto = draft.photos[activePhotoIdx] ?? draft.photos[0] ?? null;
  const safePhotoIdx =
    draft.photos.length === 0 ? 0 : Math.min(activePhotoIdx, draft.photos.length - 1);

  const showStatus = (type: 'ok' | 'err', text: string) => {
    setStatusMsg({ type, text });
    if (type === 'ok') {
      setTimeout(() => {
        setStatusMsg((prev) => (prev?.text === text ? null : prev));
      }, 2600);
    }
  };

  const persistAll = async (nextPois: PoiItem[], msg = '已保存到 pois.json') => {
    setSaving(true);
    try {
      await savePoiDataset({ title, crs, pois: nextPois });
      setPois(nextPois);
      showStatus('ok', msg);
    } catch (err) {
      showStatus('err', err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCurrent = async () => {
    const cleanedName = draft.name.trim();
    if (!cleanedName) {
      showStatus('err', '请填写标题名称');
      return;
    }
    if (!Number.isFinite(draft.lng) || !Number.isFinite(draft.lat)) {
      showStatus('err', '请填写有效的经纬度');
      return;
    }

    const parsedTags = tagsInput
      .split(/[,，、\s]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    const updatedPoi: PoiItem = {
      ...draft,
      id: draft.id.trim() || `poi-${Date.now().toString(36)}`,
      name: cleanedName,
      city: draft.city.trim() || '海南',
      summary: draft.summary?.trim() || undefined,
      bestTime: draft.bestTime?.trim() || undefined,
      tags: parsedTags.length ? parsedTags : undefined,
      day: draft.day ? Number(draft.day) : undefined,
      heading:
        typeof draft.heading === 'number' && Number.isFinite(draft.heading)
          ? normalizeHeading(draft.heading)
          : undefined,
    };

    const exists = pois.some((p) => p.id === selectedId);
    const nextPois = exists
      ? pois.map((p) => (p.id === selectedId ? updatedPoi : p))
      : [...pois, updatedPoi];

    setSelectedId(updatedPoi.id);
    setDraft(updatedPoi);
    setActivePoiId(updatedPoi.id);
    await persistAll(nextPois);
  };

  const handleCreateNew = () => {
    const fresh = createEmptyPoi();
    setSelectedId(fresh.id);
    setDraft(fresh);
    setActivePhotoIdx(0);
    setTagsInput('');
    setCoordPaste('');
    setShowUrlInput(false);
    setStatusMsg(null);
  };

  const handleDeleteCurrent = async () => {
    if (!pois.some((p) => p.id === selectedId)) {
      if (pois[0]) selectPoi(pois[0]);
      return;
    }
    const nextPois = pois.filter((p) => p.id !== selectedId);
    await persistAll(nextPois, '已删除该点位');
    if (nextPois.length > 0) {
      selectPoi(nextPois[0]);
      setActivePoiId(nextPois[0].id);
    } else {
      handleCreateNew();
      setActivePoiId(null);
    }
  };

  const handleFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (list.length === 0) return;

    setUploading(true);
    try {
      const regionPrefix = draft.city.trim() || '海南';
      const uploaded: PoiPhoto[] = [];
      for (const file of list) {
        const url = await uploadPoiImage(file, regionPrefix);
        uploaded.push({ url, caption: '', source: '' });
      }
      setDraft((prev) => {
        const nextPhotos = [...prev.photos, ...uploaded];
        setActivePhotoIdx(nextPhotos.length - 1);
        return { ...prev, photos: nextPhotos };
      });
      showStatus('ok', `已导入 ${uploaded.length} 张图片，点右上角「保存」生效`);
    } catch (err) {
      showStatus('err', err instanceof Error ? err.message : '图片导入失败');
    } finally {
      setUploading(false);
    }
  };

  const handleAddExternalUrl = () => {
    const url = externalUrl.trim();
    if (!url) return;
    setDraft((prev) => {
      const nextPhotos = [...prev.photos, { url, caption: '', source: '' }];
      setActivePhotoIdx(nextPhotos.length - 1);
      return { ...prev, photos: nextPhotos };
    });
    setExternalUrl('');
    setShowUrlInput(false);
  };

  const updatePhoto = (index: number, patch: Partial<PoiPhoto>) => {
    setDraft((prev) => ({
      ...prev,
      photos: prev.photos.map((p, i) => (i === index ? { ...p, ...patch } : p)),
    }));
  };

  const removePhoto = (index: number) => {
    setDraft((prev) => {
      const nextPhotos = prev.photos.filter((_, i) => i !== index);
      setActivePhotoIdx((cur) => Math.max(0, Math.min(cur, nextPhotos.length - 1)));
      return { ...prev, photos: nextPhotos };
    });
  };

  const setAsCover = (index: number) => {
    if (index === 0) return;
    setDraft((prev) => {
      const next = [...prev.photos];
      const [picked] = next.splice(index, 1);
      next.unshift(picked);
      return { ...prev, photos: next };
    });
    setActivePhotoIdx(0);
  };

  const [displayLng, displayLat] =
    Number.isFinite(draft.lng) && Number.isFinite(draft.lat)
      ? toMapCoord(draft.lng, draft.lat, crs, activeCrs)
      : [draft.lng, draft.lat];

  const updateFromActiveCrs = (nextLng: number, nextLat: number) => {
    if (!Number.isFinite(nextLng) || !Number.isFinite(nextLat)) return;
    const [storedLng, storedLat] = toMapCoord(nextLng, nextLat, activeCrs, crs);
    setDraft((prev) => ({
      ...prev,
      lng: Number(storedLng.toFixed(6)),
      lat: Number(storedLat.toFixed(6)),
    }));
  };

  const handleParseCoordPaste = (val: string) => {
    setCoordPaste(val);
    const nums = val.match(/-?\d+(?:\.\d+)?/g);
    if (nums && nums.length >= 2) {
      let a = Number(nums[0]);
      let b = Number(nums[1]);
      if (a < 60 && b > 60) [a, b] = [b, a];
      if (Number.isFinite(a) && Number.isFinite(b)) {
        updateFromActiveCrs(a, b);
      }
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-stone-100 overflow-hidden">
      {/* Slim Top Toolbar */}
      <header className="h-12 shrink-0 px-3.5 bg-white border-b border-stone-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setAppMode('map')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-100 transition shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            返回地图
          </button>
          <div className="h-4 w-px bg-stone-200 shrink-0" />
          <span className="text-sm font-semibold text-stone-900 truncate">
            {draft.name || '未命名点位'}
          </span>
          <span className="hidden sm:inline text-[11px] font-mono text-stone-400">
            {draft.id}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {statusMsg && (
            <span
              className={`text-xs px-2.5 py-1 rounded-md border ${
                statusMsg.type === 'ok'
                  ? 'bg-teal-50 text-teal-800 border-teal-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              {statusMsg.text}
            </span>
          )}

          <button
            type="button"
            onClick={handleDeleteCurrent}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-stone-500 hover:text-rose-700 hover:bg-rose-50 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            删除
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveCurrent}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs font-medium shadow-xs transition"
          >
            {saving ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            {saving ? '保存中...' : '保存'}
          </button>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Column 1: Compact POI Explorer */}
        <aside className="w-48 shrink-0 bg-stone-50 border-r border-stone-200 flex flex-col">
          <div className="px-3 py-2.5 border-b border-stone-200/80 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-stone-500">
              点位 ({pois.length})
            </span>
            <button
              type="button"
              onClick={handleCreateNew}
              className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md bg-stone-900 text-white text-[11px] font-medium hover:bg-stone-700 transition"
            >
              <Plus className="w-3 h-3" />
              新建
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
            {pois.map((p) => {
              const isSelected = p.id === selectedId;
              const cover = p.photos[0]?.url || '';
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectPoi(p)}
                  className={`w-full text-left p-1.5 rounded-lg transition flex items-center gap-2 ${
                    isSelected
                      ? 'bg-white text-teal-800 font-medium shadow-xs ring-1 ring-teal-600/35'
                      : 'text-stone-700 hover:bg-white/75'
                  }`}
                >
                  <div className="w-8 h-8 rounded-md overflow-hidden bg-stone-200 shrink-0">
                    {cover ? (
                      <SafeImage
                        src={cover}
                        alt={p.name}
                        preferThumb
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stone-400">
                        <ImagePlus className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs truncate">{p.name}</div>
                    <div className="text-[10px] text-stone-400 truncate">
                      {p.city} · {p.photos.length}图
                    </div>
                  </div>
                </button>
              );
            })}
            {!pois.some((p) => p.id === selectedId) && (
              <div className="px-2.5 py-2 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 text-xs font-medium truncate">
                * {draft.name || '未命名新点位'}
              </div>
            )}
          </div>
        </aside>

        {/* Column 2 (Left): Immersive Photo Preview + Bottom Filmstrip */}
        <section
          className="flex-1 min-w-[360px] flex flex-col bg-stone-950 border-r border-stone-200 min-h-0"
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingFile(true);
          }}
          onDragLeave={() => setIsDraggingFile(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingFile(false);
            if (e.dataTransfer.files?.length) {
              void handleFiles(e.dataTransfer.files);
            }
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                void handleFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />

          {/* Big Hero Photo Stage */}
          <div className="relative flex-1 min-h-0 flex items-center justify-center p-4 overflow-hidden">
            {isDraggingFile && (
              <div className="absolute inset-3 z-20 rounded-xl border-2 border-dashed border-teal-400 bg-teal-950/80 backdrop-blur-xs flex flex-col items-center justify-center text-teal-200">
                <Upload className="w-7 h-7 mb-2" />
                <span className="text-sm font-medium">松开鼠标即可导入照片</span>
              </div>
            )}

            {currentPhoto ? (
              <>
                <SafeImage
                  src={currentPhoto.url}
                  alt={currentPhoto.caption || draft.name}
                  className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                />

                {/* Subtle top-left badge */}
                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                  {safePhotoIdx === 0 ? (
                    <span className="px-2 py-0.5 rounded-md bg-teal-600/90 text-white text-[11px] font-medium backdrop-blur-xs">
                      封面图
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAsCover(safePhotoIdx)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/60 hover:bg-amber-600 text-white text-[11px] backdrop-blur-xs transition"
                    >
                      <Star className="w-3 h-3" />
                      设为封面
                    </button>
                  )}
                  <span className="px-2 py-0.5 rounded-md bg-black/55 text-stone-300 text-[11px] font-mono backdrop-blur-xs">
                    {safePhotoIdx + 1} / {draft.photos.length}
                  </span>
                </div>

                {/* Subtle top-right delete */}
                <button
                  type="button"
                  onClick={() => removePhoto(safePhotoIdx)}
                  title="移除当前照片"
                  className="absolute top-3 right-3 p-1.5 rounded-lg bg-black/55 hover:bg-rose-600 text-stone-200 hover:text-white backdrop-blur-xs transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center px-8 py-10 rounded-2xl border border-dashed border-stone-700 text-stone-400 hover:text-stone-200 hover:border-teal-500 transition"
              >
                <Upload className="w-7 h-7 mb-2 text-teal-400" />
                <span className="text-sm font-medium">
                  {uploading ? '正在保存图片...' : '拖拽照片到这里，或点击选择'}
                </span>
                <span className="mt-1 text-xs text-stone-500">
                  自动按「{draft.city.trim() || '区域'}_文件名」存入 public/data/images/
                </span>
              </button>
            )}
          </div>

          {/* Inline Caption & Source Bar for Active Photo */}
          {currentPhoto && (
            <div className="shrink-0 px-3.5 py-2 bg-stone-900 border-t border-stone-800 grid grid-cols-12 gap-2">
              <input
                type="text"
                value={currentPhoto.caption || ''}
                onChange={(e) => updatePhoto(safePhotoIdx, { caption: e.target.value })}
                placeholder="当前照片说明 / 机位描述..."
                className="col-span-8 px-2.5 py-1.5 text-xs bg-stone-950/90 border border-stone-700/80 rounded-lg text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-teal-500"
              />
              <input
                type="text"
                value={currentPhoto.source || ''}
                onChange={(e) => updatePhoto(safePhotoIdx, { source: e.target.value })}
                placeholder="来源出处（可选）"
                className="col-span-4 px-2.5 py-1.5 text-xs bg-stone-950/90 border border-stone-700/80 rounded-lg text-stone-300 placeholder:text-stone-500 focus:outline-none focus:border-teal-500"
              />
            </div>
          )}

          {/* Optional External URL Bar */}
          {showUrlInput && (
            <div className="shrink-0 px-3.5 py-2 bg-stone-900 border-t border-stone-800 flex gap-2">
              <input
                type="text"
                autoFocus
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddExternalUrl();
                  }
                }}
                placeholder="粘贴图片 https:// URL 或相对路径，回车添加"
                className="flex-1 px-2.5 py-1 text-xs bg-stone-950 border border-stone-700 rounded-md text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-teal-500"
              />
              <button
                type="button"
                onClick={handleAddExternalUrl}
                className="px-3 py-1 rounded-md bg-teal-700 hover:bg-teal-600 text-white text-xs font-medium"
              >
                添加
              </button>
            </div>
          )}

          {/* Bottom Filmstrip */}
          <div className="h-20 shrink-0 px-3.5 py-2 bg-stone-900/95 border-t border-stone-800 flex items-center gap-2 overflow-x-auto">
            {draft.photos.map((photo, idx) => (
              <button
                key={`${photo.url}-${idx}`}
                type="button"
                onClick={() => setActivePhotoIdx(idx)}
                className={`relative h-14 w-20 shrink-0 rounded-lg overflow-hidden transition ${
                  idx === safePhotoIdx
                    ? 'ring-2 ring-teal-400 opacity-100'
                    : 'ring-1 ring-stone-700 opacity-65 hover:opacity-100'
                }`}
              >
                <SafeImage
                  src={photo.url}
                  alt={photo.caption || draft.name}
                  preferThumb
                  className="w-full h-full object-cover"
                />
                {idx === 0 && (
                  <span className="absolute bottom-0.5 left-0.5 px-1 rounded bg-teal-700/90 text-[9px] text-white">
                    封面
                  </span>
                )}
              </button>
            ))}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="添加本地照片"
              className="h-14 w-20 shrink-0 rounded-lg border border-dashed border-stone-700 hover:border-teal-500 text-stone-400 hover:text-teal-300 flex flex-col items-center justify-center gap-0.5 text-[10px] transition"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? '上传中' : '添加照片'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowUrlInput((v) => !v)}
              title="通过图片链接添加"
              className={`h-14 px-3 shrink-0 rounded-lg border text-[10px] flex flex-col items-center justify-center gap-0.5 transition ${
                showUrlInput
                  ? 'border-teal-500 bg-teal-950/60 text-teal-300'
                  : 'border-stone-700/80 text-stone-400 hover:text-stone-200 hover:border-stone-600'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>外链</span>
            </button>
          </div>
        </section>

        {/* Column 3 (Right): Compact Title/Summary Top + Full Map Bottom */}
        <section className="w-[440px] xl:w-[490px] shrink-0 bg-white flex flex-col min-h-0">
          {/* Top: Compact Title & Summary */}
          <div className="shrink-0 p-4 border-b border-stone-200 space-y-2.5">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="输入地点标题..."
                className="flex-1 min-w-0 px-2.5 py-1.5 text-base font-semibold text-stone-900 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:bg-white focus:border-teal-600"
              />
              <input
                type="text"
                value={draft.city}
                onChange={(e) => setDraft((prev) => ({ ...prev, city: e.target.value }))}
                placeholder="城市"
                className="w-20 px-2 py-1.5 text-xs text-center bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:bg-white focus:border-teal-600"
              />
              <select
                value={draft.category}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, category: e.target.value as PoiCategory }))
                }
                className="w-24 px-2 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:bg-white focus:border-teal-600"
              >
                {CATEGORY_LIST.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <textarea
              rows={3}
              value={draft.summary || ''}
              onChange={(e) => setDraft((prev) => ({ ...prev, summary: e.target.value }))}
              placeholder="地点简介 / 机位亮点 / 避坑备注..."
              className="w-full px-2.5 py-2 text-xs text-stone-800 bg-stone-50 border border-stone-200 rounded-lg leading-relaxed focus:outline-none focus:bg-white focus:border-teal-600 resize-none"
            />

            <div className="grid grid-cols-12 gap-2">
              <input
                type="text"
                value={draft.bestTime || ''}
                onChange={(e) => setDraft((prev) => ({ ...prev, bestTime: e.target.value }))}
                placeholder="最佳拍摄/游玩时间"
                className="col-span-6 px-2.5 py-1.5 text-[11px] bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:bg-white focus:border-teal-600"
              />
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="标签（顿号分隔）"
                className="col-span-4 px-2.5 py-1.5 text-[11px] bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:bg-white focus:border-teal-600"
              />
              <input
                type="number"
                min={1}
                max={30}
                value={draft.day ?? ''}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    day: e.target.value ? Number(e.target.value) : undefined,
                  }))
                }
                placeholder="Day"
                title="建议行程第几天"
                className="col-span-2 px-2 py-1.5 text-[11px] text-center font-mono bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:bg-white focus:border-teal-600"
              />
            </div>
          </div>

          {/* Bottom: Full-Height Interactive Map Picker */}
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="shrink-0 px-3.5 py-2 bg-stone-50 border-b border-stone-200 flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-teal-700 shrink-0" />
              <span
                title="高德底图使用 GCJ-02，OSM 底图使用 WGS-84"
                className="px-1.5 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 text-[10px] font-mono shrink-0"
              >
                {activeCrs}
              </span>
              <input
                type="number"
                step="0.000001"
                value={Number.isFinite(displayLng) ? Number(displayLng.toFixed(6)) : ''}
                onChange={(e) => updateFromActiveCrs(Number(e.target.value), displayLat)}
                title={`经度 (${activeCrs})`}
                className="w-24 px-2 py-1 text-[11px] font-mono bg-white border border-stone-200 rounded focus:outline-none focus:border-teal-600"
              />
              <input
                type="number"
                step="0.000001"
                value={Number.isFinite(displayLat) ? Number(displayLat.toFixed(6)) : ''}
                onChange={(e) => updateFromActiveCrs(displayLng, Number(e.target.value))}
                title={`纬度 (${activeCrs})`}
                className="w-24 px-2 py-1 text-[11px] font-mono bg-white border border-stone-200 rounded focus:outline-none focus:border-teal-600"
              />
              <input
                type="text"
                value={coordPaste}
                onChange={(e) => handleParseCoordPaste(e.target.value)}
                placeholder={`粘贴 ${activeCrs} 坐标`}
                className="flex-1 min-w-0 px-2 py-1 text-[11px] font-mono bg-white border border-stone-200 rounded focus:outline-none focus:border-teal-600"
              />
            </div>

            {/* Heading / View Direction Bar */}
            <div className="shrink-0 px-3.5 py-1.5 bg-white border-b border-stone-200 flex items-center gap-2 text-[11px]">
              <Compass className="w-3.5 h-3.5 text-teal-700 shrink-0" />
              <span className="text-stone-500 shrink-0">朝向</span>
              <input
                type="range"
                min={0}
                max={359}
                value={typeof draft.heading === 'number' ? draft.heading : 0}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, heading: Number(e.target.value) }))
                }
                className="flex-1 accent-teal-700 h-1.5 cursor-pointer"
              />
              <input
                type="number"
                min={0}
                max={359}
                placeholder="无"
                value={typeof draft.heading === 'number' ? draft.heading : ''}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    heading: e.target.value === '' ? undefined : normalizeHeading(Number(e.target.value)),
                  }))
                }
                className="w-14 px-1.5 py-0.5 text-[11px] text-center font-mono bg-stone-50 border border-stone-200 rounded focus:outline-none focus:bg-white focus:border-teal-600"
              />
              <span className="w-16 text-[11px] text-stone-500 truncate">
                {typeof draft.heading === 'number' ? formatHeading(draft.heading) : '未设置'}
              </span>
              {typeof draft.heading === 'number' && (
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, heading: undefined }))}
                  className="text-[10px] text-stone-400 hover:text-rose-600 shrink-0"
                >
                  清除
                </button>
              )}
            </div>

            <LocationPickerMap
              lng={draft.lng}
              lat={draft.lat}
              heading={draft.heading}
              crs={crs}
              basemap={basemap}
              onBasemapChange={setBasemap}
              onChange={(nextLng, nextLat) =>
                setDraft((prev) => ({ ...prev, lng: nextLng, lat: nextLat }))
              }
              className="flex-1 min-h-[220px]"
            />
          </div>
        </section>
      </div>
    </div>
  );
}
