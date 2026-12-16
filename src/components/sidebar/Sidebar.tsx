import { useMemo } from 'react';
import { Camera, MapPin, PanelLeftClose, PencilLine, Search, X } from 'lucide-react';
import { CATEGORY_LIST, getCategoryMeta } from '../../config/categories.config';
import { filterPois, useMapStore } from '../../store/useMapStore';
import { SafeImage } from '../common/SafeImage';

export function Sidebar() {
  const title = useMapStore((s) => s.title);
  const crs = useMapStore((s) => s.crs);
  const pois = useMapStore((s) => s.pois);
  const searchQuery = useMapStore((s) => s.searchQuery);
  const selectedCity = useMapStore((s) => s.selectedCity);
  const selectedCategory = useMapStore((s) => s.selectedCategory);
  const activePoiId = useMapStore((s) => s.activePoiId);
  const sidebarOpen = useMapStore((s) => s.sidebarOpen);

  const setSearchQuery = useMapStore((s) => s.setSearchQuery);
  const setSelectedCity = useMapStore((s) => s.setSelectedCity);
  const setSelectedCategory = useMapStore((s) => s.setSelectedCategory);
  const setActivePoiId = useMapStore((s) => s.setActivePoiId);
  const setSidebarOpen = useMapStore((s) => s.setSidebarOpen);
  const setAppMode = useMapStore((s) => s.setAppMode);

  const cities = useMemo(() => {
    const set = new Set<string>();
    pois.forEach((p) => {
      if (p.city) set.add(p.city);
    });
    return Array.from(set);
  }, [pois]);

  const filteredPois = useMemo(
    () => filterPois(pois, searchQuery, selectedCity, selectedCategory),
    [pois, searchQuery, selectedCity, selectedCategory]
  );

  const totalPhotos = useMemo(
    () => pois.reduce((sum, p) => sum + p.photos.length, 0),
    [pois]
  );

  if (!sidebarOpen) return null;

  const handleSelectPoi = (id: string) => {
    setActivePoiId(id);
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className="fixed inset-0 z-30 bg-black/35 backdrop-blur-[1px] md:hidden"
        onClick={() => setSidebarOpen(false)}
      />

      <aside className="fixed inset-y-0 left-0 w-44 z-40 md:static md:w-80 md:z-20 shrink-0 h-full bg-white border-r border-stone-200/90 flex flex-col shadow-xl md:shadow-sm">
      {/* Header */}
      <div className="px-3 py-2.5 md:px-4 md:pt-4 md:pb-3 border-b border-stone-100 flex items-center md:items-start justify-between gap-1.5">
        <div className="min-w-0">
          <h1 className="text-sm md:text-base font-semibold tracking-tight text-stone-900 truncate">
            {title}
          </h1>
          <div className="hidden md:flex mt-1 items-center gap-2 text-[11px] text-stone-500">
            <span>{pois.length} 个点位</span>
            <span className="text-stone-300">·</span>
            <span>{totalPhotos} 张照片</span>
            <span className="text-stone-300">·</span>
            <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-stone-100 text-stone-600">
              {crs}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          title="收起列表"
          className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition shrink-0"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>
      </div>

      {/* Search & Filters (compact city pills on mobile, full filters on desktop) */}
      <div className="px-2.5 py-2 md:px-4 md:py-3 space-y-2 md:space-y-2.5 border-b border-stone-100 bg-stone-50/60">
        <div className="relative hidden md:block">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索景点、城市、标签或笔记..."
            className="w-full pl-8 pr-8 py-1.5 text-xs bg-white border border-stone-200 rounded-lg text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600/20"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* City pills */}
        {cities.length > 0 && (
          <div className="flex flex-wrap gap-1 md:gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCity('all')}
              className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition ${
                selectedCity === 'all'
                  ? 'bg-stone-900 text-white'
                  : 'bg-white text-stone-600 border border-stone-200 hover:border-stone-300'
              }`}
            >
              全部
            </button>
            {cities.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => setSelectedCity(city)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition ${
                  selectedCity === city
                    ? 'bg-stone-900 text-white'
                    : 'bg-white text-stone-600 border border-stone-200 hover:border-stone-300'
                }`}
              >
                {city}
              </button>
            ))}
          </div>
        )}

        {/* Category filter (desktop only to keep mobile ultra-clean) */}
        <div className="hidden md:flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-2 py-0.5 rounded-md text-[11px] transition ${
              selectedCategory === 'all'
                ? 'bg-teal-700 text-white font-medium'
                : 'text-stone-500 hover:bg-stone-200/70'
            }`}
          >
            全部分类
          </button>
          {CATEGORY_LIST.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-2 py-0.5 rounded-md text-[11px] transition ${
                selectedCategory === cat.id
                  ? 'bg-teal-700 text-white font-medium'
                  : 'text-stone-500 hover:bg-stone-200/70'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* POI Cards */}
      <div className="flex-1 overflow-y-auto p-2 md:p-3 space-y-2">
        {filteredPois.length === 0 ? (
          <div className="py-12 text-center text-xs text-stone-400">
            没有匹配的 POI 点位
          </div>
        ) : (
          filteredPois.map((poi) => {
            const isActive = poi.id === activePoiId;
            const cat = getCategoryMeta(poi.category);
            const cover = poi.photos[0]?.url || '';

            return (
              <button
                key={poi.id}
                type="button"
                onClick={() => handleSelectPoi(poi.id)}
                className={`w-full text-left block md:flex md:gap-3 p-0 md:p-2 rounded-xl border overflow-hidden transition-all ${
                  isActive
                    ? 'bg-teal-50/70 border-teal-600 ring-2 ring-teal-600/30 md:ring-0 md:border-teal-600/60 shadow-xs'
                    : 'bg-white border-stone-200/80 hover:border-stone-300 hover:bg-stone-50/60'
                }`}
              >
                <div className="relative w-full aspect-[4/3] md:w-20 md:h-20 md:aspect-auto shrink-0 md:rounded-lg overflow-hidden bg-stone-100">
                  <SafeImage
                    src={cover}
                    alt={poi.name}
                    preferThumb
                    className="w-full h-full object-cover"
                  />
                  {/* Mobile-only clean bottom title overlay */}
                  <div className="md:hidden absolute inset-x-0 bottom-0 px-2 py-1.5 bg-gradient-to-t from-black/75 via-black/35 to-transparent">
                    <div className="text-[11px] font-medium text-white truncate">
                      {poi.name}
                    </div>
                  </div>
                  <span className="absolute top-1.5 right-1.5 md:top-auto md:bottom-1 md:right-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-black/60 text-white text-[10px]">
                    <Camera className="w-2.5 h-2.5" />
                    {poi.photos.length}
                  </span>
                </div>

                {/* Desktop-only text metadata */}
                <div className="hidden md:flex min-w-0 flex-1 flex-col justify-between py-0.5">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-block px-1.5 py-0.2 rounded text-[10px] font-medium border ${cat.bgClass} ${cat.textClass} ${cat.borderClass}`}
                      >
                        {cat.label}
                      </span>
                      <span className="text-[11px] text-stone-400 truncate">{poi.city}</span>
                      {poi.day ? (
                        <span className="ml-auto text-[10px] font-mono text-stone-400">
                          D{poi.day}
                        </span>
                      ) : null}
                    </div>
                    <h2 className="mt-1 text-sm font-medium text-stone-900 truncate">
                      {poi.name}
                    </h2>
                  </div>

                  {poi.summary ? (
                    <p className="text-[11px] text-stone-500 line-clamp-2 leading-relaxed">
                      {poi.summary}
                    </p>
                  ) : (
                    <div className="flex items-center gap-1 text-[10px] text-stone-400 font-mono">
                      <MapPin className="w-3 h-3" />
                      {poi.lng.toFixed(4)}, {poi.lat.toFixed(4)}
                    </div>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Footer Actions */}
      <div className="p-2.5 md:p-3 border-t border-stone-100 bg-stone-50/70 flex items-center justify-between gap-2">
        {import.meta.env.DEV ? (
          <button
            type="button"
            onClick={() => setAppMode('editor')}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 md:px-3 md:py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-medium shadow-xs transition"
          >
            <PencilLine className="w-3.5 h-3.5" />
            <span className="md:hidden">编辑器</span>
            <span className="hidden md:inline">打开素材编辑器</span>
          </button>
        ) : (
          <span className="text-[11px] text-stone-400 truncate">海南环岛图志</span>
        )}
        <span className="text-[11px] font-mono text-stone-400 px-1 shrink-0">
          {filteredPois.length}/{pois.length}
        </span>
      </div>
    </aside>
    </>
  );
}
