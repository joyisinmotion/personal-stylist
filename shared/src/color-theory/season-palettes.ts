import type { PaletteColor, Season } from '../types/color-analysis';

/**
 * Hand-curated palettes per classic 4-season color theory. `recommended` is
 * the primary "best" set, `complementary` is a secondary/accent tier that
 * still works, `avoid` is the classic worst-offenders list for that season.
 */
export const SEASON_PALETTES: Record<
  Season,
  { recommended: PaletteColor[]; complementary: PaletteColor[]; avoid: PaletteColor[] }
> = {
  spring: {
    recommended: [
      { name: 'Coral', hex: '#FF7F50' },
      { name: 'Peach', hex: '#FFB07C' },
      { name: 'Golden Yellow', hex: '#F4C430' },
      { name: 'Warm Turquoise', hex: '#30D5C8' },
      { name: 'Grass Green', hex: '#7CB342' },
      { name: 'Warm Pink', hex: '#FF6F91' },
      { name: 'Camel', hex: '#C19A6B' },
      { name: 'Ivory', hex: '#FFFFF0' },
    ],
    complementary: [
      { name: 'Apricot', hex: '#FBCEB1' },
      { name: 'Light Aqua', hex: '#7FFFD4' },
      { name: 'Butter Yellow', hex: '#FFF275' },
      { name: 'Salmon', hex: '#FA8072' },
      { name: 'Warm Periwinkle', hex: '#8F9FDA' },
    ],
    avoid: [
      { name: 'Black', hex: '#000000' },
      { name: 'Charcoal Gray', hex: '#36454F' },
      { name: 'Burgundy', hex: '#800020' },
      { name: 'Icy Blue', hex: '#A9E2F3' },
      { name: 'Cool Fuchsia', hex: '#C71585' },
    ],
  },
  summer: {
    recommended: [
      { name: 'Powder Blue', hex: '#B0E0E6' },
      { name: 'Lavender', hex: '#B57EDC' },
      { name: 'Dusty Rose', hex: '#C08081' },
      { name: 'Soft Blue-Green', hex: '#66A5AD' },
      { name: 'Soft Navy', hex: '#34495E' },
      { name: 'Mauve', hex: '#B784A7' },
      { name: 'Rose Pink', hex: '#E8A0BF' },
      { name: 'Gray-Blue', hex: '#6C7B8B' },
    ],
    complementary: [
      { name: 'Periwinkle', hex: '#A3A3CC' },
      { name: 'Soft Plum', hex: '#8E6C88' },
      { name: 'Seafoam', hex: '#93E9BE' },
      { name: 'Cool Raspberry', hex: '#C94F7C' },
      { name: 'Silver Gray', hex: '#C0C0C0' },
    ],
    avoid: [
      { name: 'Orange', hex: '#FFA500' },
      { name: 'Warm Gold', hex: '#FFD700' },
      { name: 'Black', hex: '#000000' },
      { name: 'Tomato Red', hex: '#FF6347' },
      { name: 'Bright Warm Yellow', hex: '#FFEA00' },
    ],
  },
  autumn: {
    recommended: [
      { name: 'Rust', hex: '#B7410E' },
      { name: 'Olive', hex: '#708238' },
      { name: 'Mustard', hex: '#E1AD01' },
      { name: 'Terracotta', hex: '#E2725B' },
      { name: 'Warm Brown', hex: '#6F4E37' },
      { name: 'Forest Green', hex: '#228B22' },
      { name: 'Burnt Orange', hex: '#CC5500' },
      { name: 'Camel', hex: '#C19A6B' },
    ],
    complementary: [
      { name: 'Pumpkin', hex: '#FF7518' },
      { name: 'Moss Green', hex: '#8A9A5B' },
      { name: 'Golden Ochre', hex: '#CC7722' },
      { name: 'Brick Red', hex: '#B22222' },
      { name: 'Warm Taupe', hex: '#8B7D6B' },
    ],
    avoid: [
      { name: 'Icy Pink', hex: '#FFDDF4' },
      { name: 'Cool Blue', hex: '#4169E1' },
      { name: 'Black', hex: '#000000' },
      { name: 'Pure White', hex: '#FFFFFF' },
      { name: 'Fuchsia', hex: '#FF00FF' },
    ],
  },
  winter: {
    recommended: [
      { name: 'True Red', hex: '#C8102E' },
      { name: 'Black', hex: '#000000' },
      { name: 'Pure White', hex: '#FFFFFF' },
      { name: 'Royal Blue', hex: '#4169E1' },
      { name: 'Emerald', hex: '#009B77' },
      { name: 'Magenta', hex: '#FF00FF' },
      { name: 'Icy Blue', hex: '#A5D8FF' },
      { name: 'Fuchsia', hex: '#C71585' },
    ],
    complementary: [
      { name: 'Sapphire', hex: '#0F52BA' },
      { name: 'Hot Pink', hex: '#FF69B4' },
      { name: 'Charcoal', hex: '#36454F' },
      { name: 'Cobalt', hex: '#0047AB' },
      { name: 'Silver', hex: '#C0C0C0' },
    ],
    avoid: [
      { name: 'Orange', hex: '#FFA500' },
      { name: 'Mustard', hex: '#E1AD01' },
      { name: 'Warm Brown', hex: '#A0522D' },
      { name: 'Beige', hex: '#F5F5DC' },
      { name: 'Peach', hex: '#FFDAB9' },
    ],
  },
};
