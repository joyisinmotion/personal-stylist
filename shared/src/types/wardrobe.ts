export type GarmentCategory =
  | 'top'
  | 'bottom'
  | 'dress'
  | 'outerwear'
  | 'shoes'
  | 'accessory'
  | 'other';

export interface WardrobeItem {
  id: string;
  category: GarmentCategory;
  label: string | null;
  imageUrl: string;
  dominantColorHex: string | null;
  sourceUrl: string | null;
  isArchived: boolean;
  createdAt: string;
}
