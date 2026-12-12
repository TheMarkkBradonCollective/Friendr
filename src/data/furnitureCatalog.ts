export type FurnitureCategory =
  | 'Seating'
  | 'Tables'
  | 'Lighting'
  | 'Decor'
  | 'Studio'
  | 'Bedroom'
  | 'Kitchen'
  | 'Retail'
  | 'Lobby'
  | 'Outdoor';

export const FURNITURE_CATEGORIES: FurnitureCategory[] = [
  'Seating',
  'Tables',
  'Lighting',
  'Decor',
  'Studio',
  'Bedroom',
  'Kitchen',
  'Retail',
  'Lobby',
  'Outdoor',
];

export type FurnitureMaterialStyle =
  | 'boucle'
  | 'velvet'
  | 'wood'
  | 'marble'
  | 'glass'
  | 'metal'
  | 'terrazzo'
  | 'rattan'
  | 'ceramic'
  | 'leather';

export type FurnitureArchetype =
  // Seating
  | 'sofa'
  | 'sectional'
  | 'armchair'
  | 'club-chair'
  | 'dining-chair'
  | 'bar-stool'
  | 'bench'
  | 'daybed'
  | 'ottoman'
  // Tables
  | 'coffee-table'
  | 'dining-table'
  | 'bistro-table'
  | 'console-table'
  | 'desk'
  | 'side-table'
  // Lighting
  | 'floor-lamp'
  | 'arc-lamp'
  | 'table-lamp'
  | 'lantern-column'
  | 'neon-totem'
  // Decor
  | 'mirror'
  | 'rug'
  | 'planter-tree'
  | 'planter-bush'
  | 'sculpture'
  | 'screen-divider'
  | 'bookshelf'
  // Studio
  | 'audio-deck'
  | 'piano'
  | 'creator-desk'
  | 'camera-rig'
  | 'art-easel'
  | 'arcade-cabinet'
  // Bedroom
  | 'platform-bed'
  | 'canopy-bed'
  | 'dresser'
  | 'wardrobe-rack'
  | 'vanity-table'
  // Kitchen
  | 'espresso-bar'
  | 'pastry-case'
  | 'bar-counter'
  | 'bar-cart'
  | 'wine-cooler'
  // Retail
  | 'clothing-rack'
  | 'display-vitrine'
  | 'checkout-counter'
  | 'mannequin-podium'
  | 'product-shelf'
  // Lobby
  | 'concierge-desk'
  | 'directory-kiosk'
  | 'fountain'
  | 'stanchion-set'
  | 'luggage-cart'
  // Outdoor
  | 'pergola'
  | 'fire-pit'
  | 'umbrella-table'
  | 'hedge-planter'
  | 'telescope';

export interface FurnitureCatalogItem {
  id: string;
  name: string;
  category: FurnitureCategory;
  subCategory: string;
  collection: string;
  archetype: FurnitureArchetype;
  variant: number;
  width: number;
  depth: number;
  height: number;
  yuanziPrice: number;
  tongbaoPrice: number;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  metalHex: string;
  materialStyle: FurnitureMaterialStyle;
  description: string;
  tags: string[];
  consumable?: boolean;
  consumeVerb?: string;
  hungerBoost?: number;
  thirstBoost?: number;
  intoxBoost?: number;
}

export const GUEST_STARTER_INVENTORY: string[] = ['glass-of-water', 'club-sandwich'];

interface PaletteSpec {
  key: string;
  collection: string;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  metalHex: string;
  materialStyle: FurnitureMaterialStyle;
  priceMult: number;
  premium?: boolean;
  tag: string;
}

const PALETTES: PaletteSpec[] = [
  {
    key: 'ivory',
    collection: 'Promenade Ivory',
    primaryHex: '#F4F1EA',
    secondaryHex: '#D8C7B2',
    accentHex: '#E89AB4',
    metalHex: '#C5A879',
    materialStyle: 'boucle',
    priceMult: 1.0,
    tag: 'ivory',
  },
  {
    key: 'walnut',
    collection: 'Atelier Walnut',
    primaryHex: '#6D4C38',
    secondaryHex: '#E6DDD0',
    accentHex: '#C78A5B',
    metalHex: '#2E3138',
    materialStyle: 'wood',
    priceMult: 1.15,
    tag: 'walnut',
  },
  {
    key: 'obsidian',
    collection: 'Obsidian Brass',
    primaryHex: '#23262E',
    secondaryHex: '#3B3F4A',
    accentHex: '#D4AF6A',
    metalHex: '#CFA65E',
    materialStyle: 'metal',
    priceMult: 1.35,
    premium: true,
    tag: 'obsidian',
  },
  {
    key: 'travertine',
    collection: 'Travertine Stone',
    primaryHex: '#E7DFD1',
    secondaryHex: '#C9BEA9',
    accentHex: '#8E7B68',
    metalHex: '#6D655C',
    materialStyle: 'marble',
    priceMult: 1.25,
    tag: 'stone',
  },
  {
    key: 'oak',
    collection: 'Kyoto White Oak',
    primaryHex: '#D3B68F',
    secondaryHex: '#F3EFE6',
    accentHex: '#7A9A7E',
    metalHex: '#4A4640',
    materialStyle: 'wood',
    priceMult: 1.05,
    tag: 'oak',
  },
  {
    key: 'sage',
    collection: 'Botanical Sage',
    primaryHex: '#7E9683',
    secondaryHex: '#ECE8DF',
    accentHex: '#4F7D5D',
    metalHex: '#B69D74',
    materialStyle: 'velvet',
    priceMult: 1.1,
    tag: 'sage',
  },
  {
    key: 'chrome',
    collection: 'Gallery Chrome',
    primaryHex: '#E5E8EE',
    secondaryHex: '#B6C0CE',
    accentHex: '#6AB8E6',
    metalHex: '#C9D1DC',
    materialStyle: 'glass',
    priceMult: 1.2,
    tag: 'chrome',
  },
  {
    key: 'terracotta',
    collection: 'Terracotta Clay',
    primaryHex: '#C57B5E',
    secondaryHex: '#EFE6DA',
    accentHex: '#9A543B',
    metalHex: '#3A3532',
    materialStyle: 'ceramic',
    priceMult: 1.1,
    tag: 'terracotta',
  },
  {
    key: 'midnight',
    collection: 'Midnight Velvet',
    primaryHex: '#2E3B57',
    secondaryHex: '#465678',
    accentHex: '#9D7CF4',
    metalHex: '#D1B37A',
    materialStyle: 'velvet',
    priceMult: 1.3,
    premium: true,
    tag: 'velvet',
  },
  {
    key: 'blush',
    collection: 'Champagne Blush',
    primaryHex: '#E8C9C9',
    secondaryHex: '#F7F1ED',
    accentHex: '#E489A8',
    metalHex: '#D8B78C',
    materialStyle: 'boucle',
    priceMult: 1.15,
    tag: 'blush',
  },
  {
    key: 'terrazzo',
    collection: 'Milan Terrazzo',
    primaryHex: '#DDD8CE',
    secondaryHex: '#A79E92',
    accentHex: '#D9856C',
    metalHex: '#2E323A',
    materialStyle: 'terrazzo',
    priceMult: 1.2,
    tag: 'terrazzo',
  },
  {
    key: 'espresso',
    collection: 'Saddle Leather',
    primaryHex: '#7A4E34',
    secondaryHex: '#4F3526',
    accentHex: '#D5A971',
    metalHex: '#24262C',
    materialStyle: 'leather',
    priceMult: 1.25,
    tag: 'leather',
  },
];

interface AssetBlueprint {
  slug: string;
  baseName: string;
  category: FurnitureCategory;
  subCategory: string;
  archetype: FurnitureArchetype;
  width: number;
  depth: number;
  height: number;
  baseYuanzi: number;
  baseTongbao?: number;
  description: string;
  tags: string[];
  paletteIndices: number[];
}

// Preserve all original catalog IDs + starter handheld consumables
const ORIGINAL_ITEMS: FurnitureCatalogItem[] = [
  {
    id: 'glass-of-water',
    name: 'Glass of Water',
    category: 'Kitchen',
    subCategory: 'Refreshments',
    collection: 'Promenade Cafe',
    archetype: 'pastry-case',
    variant: 0,
    width: 0.25,
    depth: 0.25,
    height: 0.3,
    yuanziPrice: 15,
    tongbaoPrice: 0,
    primaryHex: '#E0F4FF',
    secondaryHex: '#FFFFFF',
    accentHex: '#7ED0F5',
    metalHex: '#CBD5E1',
    materialStyle: 'glass',
    description: 'Chilled spring water in a clean architectural tumbler. +20 Thirst, 0 Intox.',
    tags: ['water', 'drink', 'refreshment', 'consumable'],
    consumable: true,
    consumeVerb: 'Drank',
    thirstBoost: 20,
    intoxBoost: 0,
  },
  {
    id: 'club-sandwich',
    name: 'Sandwich',
    category: 'Kitchen',
    subCategory: 'Refreshments',
    collection: 'Promenade Cafe',
    archetype: 'pastry-case',
    variant: 1,
    width: 0.35,
    depth: 0.3,
    height: 0.2,
    yuanziPrice: 25,
    tongbaoPrice: 0,
    primaryHex: '#E8C48E',
    secondaryHex: '#84B86E',
    accentHex: '#E8A85A',
    metalHex: '#D8C7B2',
    materialStyle: 'ceramic',
    description: 'Freshly toasted promenade cafe sandwich with crisp greens. +35 Hunger.',
    tags: ['sandwich', 'food', 'snack', 'consumable'],
    consumable: true,
    consumeVerb: 'Ate',
    hungerBoost: 35,
  },
  {
    id: 'craft-beer',
    name: 'Craft Beer',
    category: 'Kitchen',
    subCategory: 'Refreshments',
    collection: 'Promenade Lounge',
    archetype: 'pastry-case',
    variant: 2,
    width: 0.25,
    depth: 0.25,
    height: 0.34,
    yuanziPrice: 35,
    tongbaoPrice: 0,
    primaryHex: '#E8B84B',
    secondaryHex: '#FFF6DC',
    accentHex: '#D9932B',
    metalHex: '#CBD5E1',
    materialStyle: 'glass',
    description: 'Chilled golden lounge draft beer. +10 Intox.',
    tags: ['beer', 'drink', 'alcohol', 'bar', 'consumable'],
    consumable: true,
    consumeVerb: 'Drank',
    intoxBoost: 10,
  },
  {
    id: 'promenade-spirit',
    name: 'Promenade Spirit',
    category: 'Kitchen',
    subCategory: 'Refreshments',
    collection: 'Promenade Lounge',
    archetype: 'pastry-case',
    variant: 3,
    width: 0.24,
    depth: 0.24,
    height: 0.28,
    yuanziPrice: 55,
    tongbaoPrice: 0,
    primaryHex: '#D67C5E',
    secondaryHex: '#F9E8D9',
    accentHex: '#C65B7C',
    metalHex: '#D4AF6A',
    materialStyle: 'glass',
    description: 'Top-shelf architectural cocktail pour. +20 Intox.',
    tags: ['spirit', 'cocktail', 'alcohol', 'bar', 'consumable'],
    consumable: true,
    consumeVerb: 'Drank',
    intoxBoost: 20,
  },
  {
    id: 'boucle-sofa',
    name: 'Bouclé Lounge Sofa',
    category: 'Seating',
    subCategory: 'Sofas',
    collection: 'Promenade Ivory',
    archetype: 'sofa',
    variant: 0,
    width: 2.6,
    depth: 1.2,
    height: 0.92,
    yuanziPrice: 320,
    tongbaoPrice: 0,
    primaryHex: '#F6F4EE',
    secondaryHex: '#C9A882',
    accentHex: '#F28FB1',
    metalHex: '#262B34',
    materialStyle: 'boucle',
    description: 'Curved ivory bouclé sofa with blush accent cushion.',
    tags: ['sofa', 'boucle', 'living', 'lounge', 'seating'],
  },
  {
    id: 'accent-chair',
    name: 'Sculpted Accent Chair',
    category: 'Seating',
    subCategory: 'Armchairs',
    collection: 'Midnight Velvet',
    archetype: 'armchair',
    variant: 0,
    width: 1.1,
    depth: 1.1,
    height: 0.9,
    yuanziPrice: 140,
    tongbaoPrice: 0,
    primaryHex: '#9D7CF4',
    secondaryHex: '#F4F1EA',
    accentHex: '#9D7CF4',
    metalHex: '#262B34',
    materialStyle: 'velvet',
    description: 'Low-profile velvet armchair on brushed metal legs.',
    tags: ['chair', 'armchair', 'velvet', 'accent', 'seating'],
  },
  {
    id: 'glass-coffee-table',
    name: 'Architectural Glass Table',
    category: 'Tables',
    subCategory: 'Coffee Tables',
    collection: 'Gallery Chrome',
    archetype: 'coffee-table',
    variant: 0,
    width: 1.8,
    depth: 1.1,
    height: 0.44,
    yuanziPrice: 180,
    tongbaoPrice: 0,
    primaryHex: '#F6F4EE',
    secondaryHex: '#DCECF5',
    accentHex: '#7ED0F5',
    metalHex: '#C9D1DC',
    materialStyle: 'glass',
    description: 'Beveled smoked-glass coffee table on travertine plinths.',
    tags: ['table', 'coffee', 'glass', 'travertine'],
  },
  {
    id: 'vanity-mirror',
    name: 'Arched Studio Mirror',
    category: 'Decor',
    subCategory: 'Mirrors',
    collection: 'Champagne Blush',
    archetype: 'mirror',
    variant: 0,
    width: 1.2,
    depth: 0.5,
    height: 1.95,
    yuanziPrice: 0,
    tongbaoPrice: 45,
    primaryHex: '#262B34',
    secondaryHex: '#C9A882',
    accentHex: '#F28FB1',
    metalHex: '#CFA65E',
    materialStyle: 'metal',
    description: 'Full-length brushed brass arch mirror for outfit checks.',
    tags: ['mirror', 'arch', 'studio', 'dressing'],
  },
  {
    id: 'floor-lamp',
    name: 'Orbital Floor Lamp',
    category: 'Lighting',
    subCategory: 'Floor Lamps',
    collection: 'Promenade Ivory',
    archetype: 'floor-lamp',
    variant: 0,
    width: 0.8,
    depth: 0.8,
    height: 2.05,
    yuanziPrice: 110,
    tongbaoPrice: 0,
    primaryHex: '#F9F8F5',
    secondaryHex: '#262B34',
    accentHex: '#FFE8C2',
    metalHex: '#262B34',
    materialStyle: 'metal',
    description: 'Tall matte-steel stem with warm diffused opal globe.',
    tags: ['lamp', 'floor', 'globe', 'lighting'],
  },
  {
    id: 'monstera-planter',
    name: 'Ceramic Planter',
    category: 'Decor',
    subCategory: 'Planters',
    collection: 'Botanical Sage',
    archetype: 'planter-bush',
    variant: 0,
    width: 1.0,
    depth: 1.0,
    height: 1.25,
    yuanziPrice: 95,
    tongbaoPrice: 0,
    primaryHex: '#F6F4EE',
    secondaryHex: '#3F8C5C',
    accentHex: '#4FA872',
    metalHex: '#262B34',
    materialStyle: 'ceramic',
    description: 'Fluted white stoneware pot with layered architectural foliage.',
    tags: ['plant', 'monstera', 'planter', 'greenery', 'botanical'],
  },
  {
    id: 'woven-rug',
    name: 'Friendr Woven Rug',
    category: 'Decor',
    subCategory: 'Rugs',
    collection: 'Promenade Ivory',
    archetype: 'rug',
    variant: 0,
    width: 3.4,
    depth: 2.4,
    height: 0.04,
    yuanziPrice: 150,
    tongbaoPrice: 0,
    primaryHex: '#F6F4EE',
    secondaryHex: '#E6DDD0',
    accentHex: '#9D7CF4',
    metalHex: '#C5A879',
    materialStyle: 'boucle',
    description: 'Soft low-pile gallery rug grounding conversation areas.',
    tags: ['rug', 'carpet', 'woven', 'floor'],
  },
  {
    id: 'audio-console',
    name: 'Loft Audio Deck',
    category: 'Studio',
    subCategory: 'Audio',
    collection: 'Gallery Chrome',
    archetype: 'audio-deck',
    variant: 0,
    width: 2.0,
    depth: 0.9,
    height: 1.2,
    yuanziPrice: 0,
    tongbaoPrice: 90,
    primaryHex: '#F6F4EE',
    secondaryHex: '#262B34',
    accentHex: '#7ED0F5',
    metalHex: '#C9D1DC',
    materialStyle: 'metal',
    description: 'Minimal white turntable & twin monitor console.',
    tags: ['audio', 'dj', 'turntable', 'music', 'studio'],
  },
];

// Curated blueprints generating exactly 492 additional unique assets -> 500 total!
// Category totals (including 8 originals):
// Seating: 2 + 58 = 60
// Tables: 1 + 54 = 55
// Lighting: 1 + 49 = 50
// Decor: 3 + 57 = 60
// Studio: 1 + 49 = 50
// Bedroom: 0 + 45 = 45
// Kitchen: 0 + 45 = 45
// Retail: 0 + 45 = 45
// Lobby: 0 + 45 = 45
// Outdoor: 0 + 45 = 45
// Grand Total = 500
const BLUEPRINTS: AssetBlueprint[] = [
  // ==================== SEATING (58 generated + 2 original = 60) ====================
  {
    slug: 'cloud-sofa',
    baseName: 'Cloud Three-Seat Sofa',
    category: 'Seating',
    subCategory: 'Sofas',
    archetype: 'sofa',
    width: 2.8,
    depth: 1.15,
    height: 0.88,
    baseYuanzi: 340,
    description: 'Deep-cushioned architectural sofa tailored for lofts and lounges.',
    tags: ['sofa', 'couch', 'lounge', 'seating'],
    paletteIndices: [1, 2, 3, 5, 8, 9, 11],
  },
  {
    slug: 'corner-sectional',
    baseName: 'L-Shaped Modular Sectional',
    category: 'Seating',
    subCategory: 'Sectionals',
    archetype: 'sectional',
    width: 3.1,
    depth: 2.2,
    height: 0.88,
    baseYuanzi: 480,
    description: 'Generous corner sectional anchoring open concourse lounges.',
    tags: ['sectional', 'sofa', 'corner', 'lounge'],
    paletteIndices: [0, 1, 2, 4, 5, 8, 9],
  },
  {
    slug: 'sculpt-armchair',
    baseName: 'Curved Gallery Armchair',
    category: 'Seating',
    subCategory: 'Armchairs',
    archetype: 'armchair',
    width: 1.15,
    depth: 1.05,
    height: 0.86,
    baseYuanzi: 165,
    description: 'Wrap-around lounge armchair with softly sculpted backrest.',
    tags: ['armchair', 'chair', 'accent', 'lounge'],
    paletteIndices: [0, 1, 3, 5, 7, 9, 11],
  },
  {
    slug: 'club-lounge-chair',
    baseName: 'Mid-Century Club Chair',
    category: 'Seating',
    subCategory: 'Club Chairs',
    archetype: 'club-chair',
    width: 1.05,
    depth: 1.0,
    height: 0.84,
    baseYuanzi: 185,
    description: 'Box-framed club chair with bolstered cushions and angled feet.',
    tags: ['club chair', 'chair', 'reading', 'leather'],
    paletteIndices: [0, 1, 2, 4, 6, 8, 11],
  },
  {
    slug: 'atelier-dining-chair',
    baseName: 'Cantilever Dining Chair',
    category: 'Seating',
    subCategory: 'Dining Chairs',
    archetype: 'dining-chair',
    width: 0.68,
    depth: 0.68,
    height: 0.88,
    baseYuanzi: 95,
    description: 'Slim-profile dining and cafe chair with contoured lumbar support.',
    tags: ['dining', 'chair', 'cafe', 'bistro'],
    paletteIndices: [0, 1, 2, 4, 5, 6, 7],
  },
  {
    slug: 'promenade-bar-stool',
    baseName: 'Counter Bar Stool',
    category: 'Seating',
    subCategory: 'Bar Stools',
    archetype: 'bar-stool',
    width: 0.62,
    depth: 0.62,
    height: 1.02,
    baseYuanzi: 105,
    description: 'Elevated bar stool with wraparound footrest and upholstered pad.',
    tags: ['stool', 'bar', 'counter', 'cafe'],
    paletteIndices: [0, 1, 2, 4, 6, 11],
  },
  {
    slug: 'gallery-bench',
    baseName: 'Architectural Gallery Bench',
    category: 'Seating',
    subCategory: 'Benches',
    archetype: 'bench',
    width: 2.3,
    depth: 0.82,
    height: 0.56,
    baseYuanzi: 210,
    description: 'Museum-grade lobby bench designed for wide concourses and wings.',
    tags: ['bench', 'lobby', 'gallery', 'hall'],
    paletteIndices: [0, 1, 2, 3, 4, 5, 10],
  },
  {
    slug: 'atelier-daybed',
    baseName: 'Bolstered Studio Daybed',
    category: 'Seating',
    subCategory: 'Daybeds',
    archetype: 'daybed',
    width: 2.15,
    depth: 1.0,
    height: 0.64,
    baseYuanzi: 290,
    description: 'Minimalist architectural daybed with cylindrical bolster pillows.',
    tags: ['daybed', 'chaise', 'lounger', 'sofa'],
    paletteIndices: [0, 1, 3, 5, 8],
  },
  {
    slug: 'sculpted-ottoman',
    baseName: 'Pleated Lounge Ottoman',
    category: 'Seating',
    subCategory: 'Ottomans',
    archetype: 'ottoman',
    width: 0.92,
    depth: 0.92,
    height: 0.46,
    baseYuanzi: 90,
    description: 'Plush cylindrical pouf and modular ottoman for casual seating.',
    tags: ['ottoman', 'pouf', 'footstool', 'seating'],
    paletteIndices: [0, 2, 5, 7, 9],
  },

  // ==================== TABLES (54 generated + 1 original = 55) ====================
  {
    slug: 'plinth-coffee-table',
    baseName: 'Monolith Coffee Table',
    category: 'Tables',
    subCategory: 'Coffee Tables',
    archetype: 'coffee-table',
    width: 1.9,
    depth: 1.05,
    height: 0.42,
    baseYuanzi: 210,
    description: 'Low architectural coffee table balancing bold sculptural legs.',
    tags: ['coffee table', 'table', 'lounge', 'living'],
    paletteIndices: [0, 1, 2, 3, 4, 7, 10, 11],
  },
  {
    slug: 'banquet-dining-table',
    baseName: 'Promenade Dining Table',
    category: 'Tables',
    subCategory: 'Dining Tables',
    archetype: 'dining-table',
    width: 2.6,
    depth: 1.25,
    height: 0.78,
    baseYuanzi: 320,
    description: 'Full-scale architectural dining table seating six guests comfortably.',
    tags: ['dining table', 'table', 'banquet', 'meeting'],
    paletteIndices: [0, 1, 2, 3, 4, 6, 10, 11, 5],
  },
  {
    slug: 'cafe-bistro-table',
    baseName: 'Pedestal Bistro Table',
    category: 'Tables',
    subCategory: 'Bistro Tables',
    archetype: 'bistro-table',
    width: 1.05,
    depth: 1.05,
    height: 0.76,
    baseYuanzi: 145,
    description: 'Round pedestal cafe table suited for shops, patios, and lounges.',
    tags: ['bistro', 'cafe', 'round table', 'table'],
    paletteIndices: [0, 1, 2, 3, 4, 6, 7, 9, 10],
  },
  {
    slug: 'entry-console-table',
    baseName: 'Gallery Console Table',
    category: 'Tables',
    subCategory: 'Consoles',
    archetype: 'console-table',
    width: 2.0,
    depth: 0.56,
    height: 0.84,
    baseYuanzi: 205,
    description: 'Slender hallway console for displaying art objects and lamps.',
    tags: ['console', 'hallway', 'credence', 'table'],
    paletteIndices: [0, 1, 2, 3, 4, 6, 7, 10, 11],
  },
  {
    slug: 'architect-desk',
    baseName: 'Executive Studio Desk',
    category: 'Tables',
    subCategory: 'Desks',
    archetype: 'desk',
    width: 2.05,
    depth: 0.95,
    height: 0.78,
    baseYuanzi: 275,
    description: 'Precision writing and drafting desk with integrated storage return.',
    tags: ['desk', 'office', 'workspace', 'study'],
    paletteIndices: [0, 1, 2, 3, 4, 6, 8, 10, 11],
  },
  {
    slug: 'sculptural-side-table',
    baseName: 'Pedestal Side Table',
    category: 'Tables',
    subCategory: 'Side Tables',
    archetype: 'side-table',
    width: 0.68,
    depth: 0.68,
    height: 0.56,
    baseYuanzi: 110,
    description: 'Compact sculptural accent table for beside sofas and beds.',
    tags: ['side table', 'end table', 'nightstand', 'plinth'],
    paletteIndices: [0, 1, 2, 3, 4, 5, 6, 7, 9, 10],
  },

  // ==================== LIGHTING (49 generated + 1 original = 50) ====================
  {
    slug: 'atelier-floor-lamp',
    baseName: 'Linear Floor Lamp',
    category: 'Lighting',
    subCategory: 'Floor Lamps',
    archetype: 'floor-lamp',
    width: 0.75,
    depth: 0.75,
    height: 2.05,
    baseYuanzi: 135,
    description: 'Standing architectural luminaire casting warm ambient illumination.',
    tags: ['floor lamp', 'lamp', 'lighting', 'standing'],
    paletteIndices: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  },
  {
    slug: 'cantilever-arc-lamp',
    baseName: 'Cantilever Arc Floor Lamp',
    category: 'Lighting',
    subCategory: 'Arc Lamps',
    archetype: 'arc-lamp',
    width: 1.5,
    depth: 0.9,
    height: 2.35,
    baseYuanzi: 215,
    description: 'Sweeping arched floor lamp anchored by a honed stone counterweight.',
    tags: ['arc lamp', 'floor lamp', 'lighting', 'overhang'],
    paletteIndices: [0, 1, 2, 3, 4, 6, 7, 8, 9, 10],
  },
  {
    slug: 'alabaster-table-lamp',
    baseName: 'Sculpted Table Lamp',
    category: 'Lighting',
    subCategory: 'Table Lamps',
    archetype: 'table-lamp',
    width: 0.58,
    depth: 0.58,
    height: 0.82,
    baseYuanzi: 95,
    description: 'Warm dome and pleated shade table lamp for soft room accents.',
    tags: ['table lamp', 'lamp', 'desk lamp', 'lighting'],
    paletteIndices: [0, 1, 2, 3, 4, 5, 6, 7, 9, 10],
  },
  {
    slug: 'paper-lantern-column',
    baseName: 'Architectural Lantern Column',
    category: 'Lighting',
    subCategory: 'Lanterns',
    archetype: 'lantern-column',
    width: 0.68,
    depth: 0.68,
    height: 1.85,
    baseYuanzi: 165,
    description: 'Diffused ribbed light column inspired by Kyoto gallery lanterns.',
    tags: ['lantern', 'column', 'glow', 'lighting'],
    paletteIndices: [0, 1, 3, 4, 5, 6, 7, 9, 10, 11],
  },
  {
    slug: 'gallery-neon-totem',
    baseName: 'Luminous Light Totem',
    category: 'Lighting',
    subCategory: 'Accent Lights',
    archetype: 'neon-totem',
    width: 0.66,
    depth: 0.66,
    height: 2.1,
    baseYuanzi: 195,
    description: 'Vertical architectural light bar mounted in a chamfered metal frame.',
    tags: ['totem', 'light bar', 'accent', 'lighting'],
    paletteIndices: [0, 2, 3, 5, 6, 7, 8, 9, 10],
  },

  // ==================== DECOR (57 generated + 3 original = 60) ====================
  {
    slug: 'gallery-mirror',
    baseName: 'Full-Length Floor Mirror',
    category: 'Decor',
    subCategory: 'Mirrors',
    archetype: 'mirror',
    width: 1.15,
    depth: 0.48,
    height: 2.05,
    baseYuanzi: 165,
    description: 'Architectural standing mirror with beveled reflective glass.',
    tags: ['mirror', 'decor', 'dressing', 'studio'],
    paletteIndices: [0, 1, 2, 3, 4, 6, 7, 10],
  },
  {
    slug: 'atelier-area-rug',
    baseName: 'Textured Gallery Rug',
    category: 'Decor',
    subCategory: 'Rugs',
    archetype: 'rug',
    width: 3.6,
    depth: 2.5,
    height: 0.04,
    baseYuanzi: 160,
    description: 'Architectural flat-weave rug framing seating clusters.',
    tags: ['rug', 'carpet', 'textile', 'decor'],
    paletteIndices: [1, 2, 3, 4, 5, 6, 7, 8, 9],
  },
  {
    slug: 'atrium-tree-planter',
    baseName: 'Indoor Atrium Tree',
    category: 'Decor',
    subCategory: 'Trees',
    archetype: 'planter-tree',
    width: 1.35,
    depth: 1.35,
    height: 2.65,
    baseYuanzi: 225,
    description: 'Tall architectural olive or ficus tree in a cast stone vessel.',
    tags: ['tree', 'plant', 'olive', 'ficus', 'botanical'],
    paletteIndices: [0, 1, 2, 3, 4, 5, 7, 10, 11],
  },
  {
    slug: 'botanical-planter',
    baseName: 'Sculpted Botanical Planter',
    category: 'Decor',
    subCategory: 'Planters',
    archetype: 'planter-bush',
    width: 1.05,
    depth: 1.05,
    height: 1.32,
    baseYuanzi: 115,
    description: 'Lush architectural foliage arranged in a bespoke ceramic vessel.',
    tags: ['planter', 'plant', 'foliage', 'greenery'],
    paletteIndices: [0, 1, 2, 3, 4, 6, 7, 10],
  },
  {
    slug: 'plinth-sculpture',
    baseName: 'Abstract Plinth Sculpture',
    category: 'Decor',
    subCategory: 'Art & Sculptures',
    archetype: 'sculpture',
    width: 0.9,
    depth: 0.9,
    height: 1.75,
    baseYuanzi: 240,
    description: 'Modernist gallery sculpture elevated on an architectural pedestal.',
    tags: ['sculpture', 'art', 'statue', 'gallery'],
    paletteIndices: [0, 1, 2, 3, 4, 6, 7, 8],
  },
  {
    slug: 'slatted-screen-divider',
    baseName: 'Folding Room Divider',
    category: 'Decor',
    subCategory: 'Screens',
    archetype: 'screen-divider',
    width: 2.25,
    depth: 0.45,
    height: 2.05,
    baseYuanzi: 195,
    description: 'Three-panel slatted architectural screen creating intimate zones.',
    tags: ['divider', 'screen', 'partition', 'privacy'],
    paletteIndices: [0, 1, 2, 3, 4, 5, 7],
  },
  {
    slug: 'architectural-bookshelf',
    baseName: 'Open Library Bookshelf',
    category: 'Decor',
    subCategory: 'Shelving',
    archetype: 'bookshelf',
    width: 1.85,
    depth: 0.52,
    height: 2.25,
    baseYuanzi: 255,
    description: 'Multi-tier architectural shelving styled with art monographs.',
    tags: ['bookshelf', 'library', 'shelving', 'storage'],
    paletteIndices: [0, 1, 2, 3, 4, 6, 10, 11],
  },

  // ==================== STUDIO (49 generated + 1 original = 50) ====================
  {
    slug: 'pro-dj-deck',
    baseName: 'Modular DJ & Vinyl Console',
    category: 'Studio',
    subCategory: 'Audio',
    archetype: 'audio-deck',
    width: 2.15,
    depth: 0.92,
    height: 1.24,
    baseYuanzi: 310,
    description: 'Dual-platter listening deck with studio reference monitors.',
    tags: ['dj', 'vinyl', 'audio', 'music', 'studio'],
    paletteIndices: [0, 1, 2, 4, 6, 8, 10, 11],
  },
  {
    slug: 'concert-piano',
    baseName: 'Architectural Studio Piano',
    category: 'Studio',
    subCategory: 'Instruments',
    archetype: 'piano',
    width: 2.0,
    depth: 1.45,
    height: 1.28,
    baseYuanzi: 520,
    description: 'Concert upright and baby-grand silhouette piano with matching bench.',
    tags: ['piano', 'music', 'instrument', 'concert'],
    paletteIndices: [0, 1, 2, 3, 4, 6, 8, 9],
  },
  {
    slug: 'creator-workstation',
    baseName: 'Dual-Display Creator Rig',
    category: 'Studio',
    subCategory: 'Production',
    archetype: 'creator-desk',
    width: 2.2,
    depth: 0.98,
    height: 1.38,
    baseYuanzi: 360,
    description: 'Editing and streaming desk outfitted with ultrawide screens and mic arm.',
    tags: ['creator', 'streaming', 'computer', 'desk', 'studio'],
    paletteIndices: [0, 1, 2, 4, 5, 6, 8, 10, 11],
  },
  {
    slug: 'cinema-camera-rig',
    baseName: 'Studio Camera & Softbox',
    category: 'Studio',
    subCategory: 'Photography',
    archetype: 'camera-rig',
    width: 1.1,
    depth: 1.1,
    height: 1.95,
    baseYuanzi: 245,
    description: 'Tripod-mounted cinema camera paired with a diffused key light.',
    tags: ['camera', 'photo', 'film', 'softbox', 'studio'],
    paletteIndices: [0, 1, 2, 3, 6, 7, 8, 10],
  },
  {
    slug: 'painter-easel',
    baseName: 'Gallery Painter Easel',
    category: 'Studio',
    subCategory: 'Fine Art',
    archetype: 'art-easel',
    width: 1.05,
    depth: 0.92,
    height: 1.95,
    baseYuanzi: 175,
    description: 'A-frame hardwood studio easel holding a stretched gallery canvas.',
    tags: ['easel', 'painting', 'art', 'canvas', 'studio'],
    paletteIndices: [0, 1, 3, 4, 5, 7, 9, 11],
  },
  {
    slug: 'retro-arcade-unit',
    baseName: 'Bespoke Arcade Cabinet',
    category: 'Studio',
    subCategory: 'Gaming',
    archetype: 'arcade-cabinet',
    width: 0.95,
    depth: 0.92,
    height: 1.98,
    baseYuanzi: 295,
    description: 'Custom-finished arcade machine with luminous marquee and joystick deck.',
    tags: ['arcade', 'game', 'retro', 'lounge'],
    paletteIndices: [0, 2, 5, 6, 7, 8, 9, 10],
  },

  // ==================== BEDROOM (45 generated) ====================
  {
    slug: 'platform-loft-bed',
    baseName: 'Low Platform Loft Bed',
    category: 'Bedroom',
    subCategory: 'Beds',
    archetype: 'platform-bed',
    width: 2.35,
    depth: 2.55,
    height: 1.15,
    baseYuanzi: 420,
    description: 'Architectural floating platform bed with tailored headboard and linens.',
    tags: ['bed', 'bedroom', 'platform', 'loft'],
    paletteIndices: [0, 1, 2, 3, 4, 5, 8, 9, 11],
  },
  {
    slug: 'canopy-suite-bed',
    baseName: 'Four-Poster Canopy Bed',
    category: 'Bedroom',
    subCategory: 'Canopy Beds',
    archetype: 'canopy-bed',
    width: 2.4,
    depth: 2.6,
    height: 2.45,
    baseYuanzi: 540,
    description: 'Slender four-poster architectural bed framing serene loft suites.',
    tags: ['canopy', 'bed', 'bedroom', 'suite'],
    paletteIndices: [0, 1, 2, 3, 4, 5, 8, 9, 11],
  },
  {
    slug: 'fluted-dresser',
    baseName: 'Six-Drawer Credenza Dresser',
    category: 'Bedroom',
    subCategory: 'Dressers',
    archetype: 'dresser',
    width: 1.95,
    depth: 0.65,
    height: 0.94,
    baseYuanzi: 255,
    description: 'Wide low dresser with recessed brass pulls and honed top slab.',
    tags: ['dresser', 'chest', 'drawers', 'bedroom'],
    paletteIndices: [0, 1, 2, 3, 4, 5, 7, 10, 11],
  },
  {
    slug: 'open-wardrobe-rack',
    baseName: 'Boutique Wardrobe Armoire',
    category: 'Bedroom',
    subCategory: 'Wardrobes',
    archetype: 'wardrobe-rack',
    width: 1.75,
    depth: 0.68,
    height: 2.25,
    baseYuanzi: 270,
    description: 'Open architectural closet rack with hanging rail and shoe shelves.',
    tags: ['wardrobe', 'closet', 'clothes', 'bedroom'],
    paletteIndices: [0, 1, 2, 3, 4, 6, 8, 9, 11],
  },
  {
    slug: 'dressing-vanity',
    baseName: 'Illuminated Dressing Vanity',
    category: 'Bedroom',
    subCategory: 'Vanities',
    archetype: 'vanity-table',
    width: 1.55,
    depth: 0.68,
    height: 1.58,
    baseYuanzi: 240,
    description: 'Dressing table crowned by an illuminated halo mirror and drawers.',
    tags: ['vanity', 'makeup', 'mirror', 'bedroom'],
    paletteIndices: [0, 1, 2, 3, 4, 6, 8, 9, 10],
  },

  // ==================== KITCHEN (45 generated) ====================
  {
    slug: 'barista-espresso-bar',
    baseName: 'Barista Espresso Station',
    category: 'Kitchen',
    subCategory: 'Coffee Bars',
    archetype: 'espresso-bar',
    width: 2.2,
    depth: 0.92,
    height: 1.48,
    baseYuanzi: 365,
    description: 'Commercial twin-group espresso counter with cup warmer and mill.',
    tags: ['espresso', 'coffee', 'cafe', 'kitchen'],
    paletteIndices: [0, 1, 2, 3, 4, 5, 6, 7, 11],
  },
  {
    slug: 'patisserie-case',
    baseName: 'Glass Patisserie Display',
    category: 'Kitchen',
    subCategory: 'Cafe Cases',
    archetype: 'pastry-case',
    width: 2.1,
    depth: 0.95,
    height: 1.38,
    baseYuanzi: 330,
    description: 'Chilled glass bakery counter showcasing tiered pastries and tarts.',
    tags: ['pastry', 'bakery', 'cafe', 'display'],
    paletteIndices: [0, 1, 2, 3, 4, 6, 7, 9, 10],
  },
  {
    slug: 'stone-bar-counter',
    baseName: 'Architectural Bar Island',
    category: 'Kitchen',
    subCategory: 'Bars & Islands',
    archetype: 'bar-counter',
    width: 2.8,
    depth: 1.02,
    height: 1.08,
    baseYuanzi: 390,
    description: 'Fluted hospitality bar counter with cantilevered stone overhang.',
    tags: ['bar', 'island', 'counter', 'kitchen'],
    paletteIndices: [0, 1, 2, 3, 4, 5, 8, 10, 11],
  },
  {
    slug: 'rolling-bar-cart',
    baseName: 'Two-Tier Serving Bar Cart',
    category: 'Kitchen',
    subCategory: 'Bar Carts',
    archetype: 'bar-cart',
    width: 1.15,
    depth: 0.62,
    height: 0.92,
    baseYuanzi: 160,
    description: 'Mobile brass-and-glass beverage cart styled with decanters.',
    tags: ['bar cart', 'trolley', 'drinks', 'kitchen'],
    paletteIndices: [0, 1, 2, 3, 4, 6, 8, 9, 10],
  },
  {
    slug: 'cellar-wine-cooler',
    baseName: 'Architectural Wine & Tea Cabinet',
    category: 'Kitchen',
    subCategory: 'Beverage',
    archetype: 'wine-cooler',
    width: 1.25,
    depth: 0.72,
    height: 1.95,
    baseYuanzi: 295,
    description: 'Glass-front climate cabinet with illuminated bottle and tea tiers.',
    tags: ['wine', 'fridge', 'tea', 'cabinet', 'kitchen'],
    paletteIndices: [0, 1, 2, 3, 4, 5, 6, 8, 11],
  },

  // ==================== RETAIL (45 generated) ====================
  {
    slug: 'boutique-clothing-rack',
    baseName: 'Boutique Garment Rail',
    category: 'Retail',
    subCategory: 'Apparel Racks',
    archetype: 'clothing-rack',
    width: 2.0,
    depth: 0.72,
    height: 1.78,
    baseYuanzi: 215,
    description: 'Minimalist flagship clothing rail hung with curated silhouettes.',
    tags: ['clothing', 'rack', 'apparel', 'retail', 'shop'],
    paletteIndices: [0, 1, 2, 3, 4, 6, 8, 9, 11],
  },
  {
    slug: 'museum-display-vitrine',
    baseName: 'Glass Jewelry & Object Vitrine',
    category: 'Retail',
    subCategory: 'Vitrines',
    archetype: 'display-vitrine',
    width: 1.45,
    depth: 0.85,
    height: 1.45,
    baseYuanzi: 285,
    description: 'Illuminated museum-grade glass display case on a sculpted plinth.',
    tags: ['vitrine', 'display', 'jewelry', 'watches', 'retail'],
    paletteIndices: [0, 1, 2, 3, 4, 6, 8, 9, 10],
  },
  {
    slug: 'flagship-checkout-counter',
    baseName: 'Boutique POS Checkout Desk',
    category: 'Retail',
    subCategory: 'Counters',
    archetype: 'checkout-counter',
    width: 2.35,
    depth: 0.92,
    height: 1.12,
    baseYuanzi: 340,
    description: 'Clean retail point-of-sale counter with sleek terminal and bag well.',
    tags: ['checkout', 'register', 'counter', 'shop', 'retail'],
    paletteIndices: [0, 1, 2, 3, 4, 5, 6, 10, 11],
  },
  {
    slug: 'fashion-mannequin-podium',
    baseName: 'Atelier Mannequin Podium',
    category: 'Retail',
    subCategory: 'Displays',
    archetype: 'mannequin-podium',
    width: 1.05,
    depth: 1.05,
    height: 2.05,
    baseYuanzi: 230,
    description: 'Tailored dress form showcased atop a chamfered gallery riser.',
    tags: ['mannequin', 'fashion', 'podium', 'boutique'],
    paletteIndices: [0, 1, 2, 3, 4, 5, 8, 9, 10],
  },
  {
    slug: 'tiered-product-shelf',
    baseName: 'Flagship Merchandising Tower',
    category: 'Retail',
    subCategory: 'Merchandising',
    archetype: 'product-shelf',
    width: 1.85,
    depth: 0.66,
    height: 2.15,
    baseYuanzi: 265,
    description: 'Architectural retail display unit for fragrances, ceramics, and sneakers.',
    tags: ['shelf', 'merchandising', 'retail', 'shop'],
    paletteIndices: [0, 1, 2, 3, 4, 5, 6, 7, 10],
  },

  // ==================== LOBBY (45 generated) ====================
  {
    slug: 'grand-concierge-desk',
    baseName: 'Grand Concierge Desk',
    category: 'Lobby',
    subCategory: 'Reception',
    archetype: 'concierge-desk',
    width: 3.4,
    depth: 1.2,
    height: 1.18,
    baseYuanzi: 490,
    description: 'Statement reception desk sculpted for building lobbies and wings.',
    tags: ['concierge', 'reception', 'lobby', 'desk'],
    paletteIndices: [0, 1, 2, 3, 4, 5, 6, 8, 10],
  },
  {
    slug: 'digital-directory-kiosk',
    baseName: 'Interactive Directory Kiosk',
    category: 'Lobby',
    subCategory: 'Wayfinding',
    archetype: 'directory-kiosk',
    width: 1.05,
    depth: 0.62,
    height: 2.18,
    baseYuanzi: 260,
    description: 'Floor-standing architectural monolith displaying live building directory.',
    tags: ['kiosk', 'directory', 'signage', 'wayfinding', 'lobby'],
    paletteIndices: [0, 1, 2, 3, 4, 6, 8, 10, 11],
  },
  {
    slug: 'stone-atrium-fountain',
    baseName: 'Reflective Atrium Water Basin',
    category: 'Lobby',
    subCategory: 'Water Features',
    archetype: 'fountain',
    width: 2.4,
    depth: 2.4,
    height: 1.25,
    baseYuanzi: 540,
    description: 'Tiered architectural stone water feature centering grand concourses.',
    tags: ['fountain', 'water', 'atrium', 'lobby'],
    paletteIndices: [0, 2, 3, 4, 5, 6, 7, 8, 10],
  },
  {
    slug: 'velvet-stanchion-set',
    baseName: 'Brass Stanchion & Velvet Rope',
    category: 'Lobby',
    subCategory: 'Queue & VIP',
    archetype: 'stanchion-set',
    width: 2.2,
    depth: 0.45,
    height: 1.05,
    baseYuanzi: 130,
    description: 'Pair of weighted architectural stanchions linked by a draped rope.',
    tags: ['stanchion', 'vip', 'rope', 'lobby', 'event'],
    paletteIndices: [0, 2, 3, 5, 6, 7, 8, 9, 11],
  },
  {
    slug: 'bellhop-luggage-cart',
    baseName: 'Arch Brass Luggage Trolley',
    category: 'Lobby',
    subCategory: 'Hospitality',
    archetype: 'luggage-cart',
    width: 1.35,
    depth: 0.85,
    height: 1.92,
    baseYuanzi: 210,
    description: 'Signature hotel-grade bellhop trolley loaded with travel trunks.',
    tags: ['luggage', 'trolley', 'bellhop', 'hotel', 'lobby'],
    paletteIndices: [0, 1, 2, 3, 4, 6, 8, 9, 11],
  },

  // ==================== OUTDOOR (45 generated) ====================
  {
    slug: 'rooftop-pergola',
    baseName: 'Slatted Rooftop Pergola',
    category: 'Outdoor',
    subCategory: 'Pavilions',
    archetype: 'pergola',
    width: 3.8,
    depth: 3.2,
    height: 2.85,
    baseYuanzi: 580,
    description: 'Open-air architectural louver pavilion shading rooftop seating.',
    tags: ['pergola', 'pavilion', 'rooftop', 'terrace', 'outdoor'],
    paletteIndices: [0, 1, 2, 3, 4, 5, 7, 10, 11],
  },
  {
    slug: 'terrace-fire-pit',
    baseName: 'Architectural Fire-Pit Table',
    category: 'Outdoor',
    subCategory: 'Fire Features',
    archetype: 'fire-pit',
    width: 1.95,
    depth: 1.35,
    height: 0.56,
    baseYuanzi: 360,
    description: 'Low honed concrete hearth table glowing with warm embers.',
    tags: ['fire pit', 'hearth', 'rooftop', 'terrace', 'outdoor'],
    paletteIndices: [0, 1, 2, 3, 4, 6, 7, 10, 11],
  },
  {
    slug: 'parasol-cafe-set',
    baseName: 'Terrace Parasol & Bistro Set',
    category: 'Outdoor',
    subCategory: 'Patio Tables',
    archetype: 'umbrella-table',
    width: 2.35,
    depth: 2.35,
    height: 2.68,
    baseYuanzi: 310,
    description: 'Sun umbrella sheltering a stone terrace table for skyline views.',
    tags: ['umbrella', 'parasol', 'patio', 'rooftop', 'outdoor'],
    paletteIndices: [0, 1, 2, 3, 4, 5, 7, 8, 9],
  },
  {
    slug: 'architectural-hedge-planter',
    baseName: 'Boxwood Privacy Hedge Trough',
    category: 'Outdoor',
    subCategory: 'Landscape',
    archetype: 'hedge-planter',
    width: 2.4,
    depth: 0.72,
    height: 1.38,
    baseYuanzi: 185,
    description: 'Linear cast-stone trough planted with clipped sculptural boxwood.',
    tags: ['hedge', 'boxwood', 'planter', 'privacy', 'outdoor'],
    paletteIndices: [0, 1, 2, 3, 4, 5, 7, 10, 11],
  },
  {
    slug: 'skyline-telescope',
    baseName: 'Observatory Skyline Telescope',
    category: 'Outdoor',
    subCategory: 'Observatory',
    archetype: 'telescope',
    width: 0.95,
    depth: 0.95,
    height: 1.72,
    baseYuanzi: 275,
    description: 'Swivel brass and anodized deck binocular viewer for rooftop panoramas.',
    tags: ['telescope', 'observatory', 'rooftop', 'skyline', 'outdoor'],
    paletteIndices: [0, 1, 2, 3, 4, 6, 8, 9, 10],
  },
];

function buildGeneratedCatalog(): FurnitureCatalogItem[] {
  const generated: FurnitureCatalogItem[] = [];
  let runningIndex = 0;

  for (const bp of BLUEPRINTS) {
    bp.paletteIndices.forEach((pIdx, vIdx) => {
      const pal = PALETTES[pIdx];
      const id = `${bp.slug}-${pal.key}`;
      const sizeScale = 0.94 + ((vIdx % 4) * 0.045); // subtle real dimension variation across editions
      const width = Number((bp.width * sizeScale).toFixed(2));
      const depth = Number((bp.depth * (0.96 + ((vIdx % 3) * 0.035))).toFixed(2));
      const height = Number((bp.height * (0.97 + ((vIdx % 3) * 0.03))).toFixed(2));

      const useTongbao = Boolean(pal.premium && runningIndex % 3 === 0);
      const yuanziPrice = useTongbao
        ? 0
        : Math.round((bp.baseYuanzi * pal.priceMult) / 5) * 5;
      const tongbaoPrice = useTongbao
        ? Math.max(20, Math.round((bp.baseYuanzi * pal.priceMult * 0.16) / 5) * 5)
        : 0;

      generated.push({
        id,
        name: `${pal.collection} ${bp.baseName}`,
        category: bp.category,
        subCategory: bp.subCategory,
        collection: pal.collection,
        archetype: bp.archetype,
        variant: vIdx % 6,
        width,
        depth,
        height,
        yuanziPrice,
        tongbaoPrice,
        primaryHex: pal.primaryHex,
        secondaryHex: pal.secondaryHex,
        accentHex: pal.accentHex,
        metalHex: pal.metalHex,
        materialStyle: pal.materialStyle,
        description: `${bp.description} Finished in ${pal.collection}.`,
        tags: [...bp.tags, pal.tag, bp.subCategory.toLowerCase()],
      });
      runningIndex++;
    });
  }

  return [...ORIGINAL_ITEMS, ...generated];
}

export const FURNITURE_CATALOG: FurnitureCatalogItem[] = buildGeneratedCatalog();

export const FURNITURE_BY_ID: Record<string, FurnitureCatalogItem> = FURNITURE_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, FurnitureCatalogItem>,
);
