import type { PoiCategory } from '../types/poi';

export interface CategoryMeta {
  id: PoiCategory;
  label: string;
  color: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
}

export const CATEGORIES: Record<PoiCategory, CategoryMeta> = {
  scenic: {
    id: 'scenic',
    label: '景点',
    color: '#0f766e',
    bgClass: 'bg-teal-50',
    textClass: 'text-teal-800',
    borderClass: 'border-teal-200',
  },
  beach: {
    id: 'beach',
    label: '海滩海湾',
    color: '#0369a1',
    bgClass: 'bg-sky-50',
    textClass: 'text-sky-800',
    borderClass: 'border-sky-200',
  },
  photo_spot: {
    id: 'photo_spot',
    label: '出片机位',
    color: '#b45309',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-800',
    borderClass: 'border-amber-200',
  },
  food: {
    id: 'food',
    label: '美食',
    color: '#be123c',
    bgClass: 'bg-rose-50',
    textClass: 'text-rose-800',
    borderClass: 'border-rose-200',
  },
  cafe: {
    id: 'cafe',
    label: '咖啡茶饮',
    color: '#7c2d12',
    bgClass: 'bg-orange-50',
    textClass: 'text-orange-900',
    borderClass: 'border-orange-200',
  },
  hotel: {
    id: 'hotel',
    label: '住宿',
    color: '#4338ca',
    bgClass: 'bg-indigo-50',
    textClass: 'text-indigo-800',
    borderClass: 'border-indigo-200',
  },
  other: {
    id: 'other',
    label: '其他',
    color: '#57534e',
    bgClass: 'bg-stone-100',
    textClass: 'text-stone-700',
    borderClass: 'border-stone-200',
  },
};

export const CATEGORY_LIST: CategoryMeta[] = Object.values(CATEGORIES);

export function getCategoryMeta(category: string): CategoryMeta {
  return CATEGORIES[category as PoiCategory] ?? CATEGORIES.other;
}
