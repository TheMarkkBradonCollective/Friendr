export interface FurnitureCatalogItem {
  id: string;
  name: string;
  category: 'Seating' | 'Tables' | 'Lighting' | 'Decor' | 'Studio';
  width: number;
  depth: number;
  yuanziPrice: number;
  tongbaoPrice: number;
  accentHex: string;
  description: string;
}

export const FURNITURE_CATALOG: FurnitureCatalogItem[] = [
  {
    id: 'boucle-sofa',
    name: 'Bouclé Lounge Sofa',
    category: 'Seating',
    width: 2.6,
    depth: 1.2,
    yuanziPrice: 320,
    tongbaoPrice: 0,
    accentHex: '#F28FB1',
    description: 'Curved ivory bouclé sofa with blush accent cushion.',
  },
  {
    id: 'accent-chair',
    name: 'Sculpted Accent Chair',
    category: 'Seating',
    width: 1.1,
    depth: 1.1,
    yuanziPrice: 140,
    tongbaoPrice: 0,
    accentHex: '#9D7CF4',
    description: 'Low-profile velvet armchair on brushed metal legs.',
  },
  {
    id: 'glass-coffee-table',
    name: 'Architectural Glass Table',
    category: 'Tables',
    width: 1.8,
    depth: 1.1,
    yuanziPrice: 180,
    tongbaoPrice: 0,
    accentHex: '#7ED0F5',
    description: 'Beveled smoked-glass coffee table on travertine plinths.',
  },
  {
    id: 'vanity-mirror',
    name: 'Arched Studio Mirror',
    category: 'Decor',
    width: 1.2,
    depth: 0.5,
    yuanziPrice: 0,
    tongbaoPrice: 45,
    accentHex: '#F28FB1',
    description: 'Full-length brushed brass arch mirror for outfit checks.',
  },
  {
    id: 'floor-lamp',
    name: 'Orbital Floor Lamp',
    category: 'Lighting',
    width: 0.8,
    depth: 0.8,
    yuanziPrice: 110,
    tongbaoPrice: 0,
    accentHex: '#F9F8F5',
    description: 'Tall matte-steel stem with warm diffused opal globe.',
  },
  {
    id: 'monstera-planter',
    name: 'Ceramic Planter',
    category: 'Decor',
    width: 1.0,
    depth: 1.0,
    yuanziPrice: 95,
    tongbaoPrice: 0,
    accentHex: '#4FA872',
    description: 'Fluted white stoneware pot with layered architectural foliage.',
  },
  {
    id: 'woven-rug',
    name: 'Friendr Woven Rug',
    category: 'Decor',
    width: 3.4,
    depth: 2.4,
    yuanziPrice: 150,
    tongbaoPrice: 0,
    accentHex: '#9D7CF4',
    description: 'Soft low-pile gallery rug grounding conversation areas.',
  },
  {
    id: 'audio-console',
    name: 'Loft Audio Deck',
    category: 'Studio',
    width: 2.0,
    depth: 0.9,
    yuanziPrice: 0,
    tongbaoPrice: 90,
    accentHex: '#7ED0F5',
    description: 'Minimal white turntable & twin monitor console.',
  },
];

export const FURNITURE_BY_ID: Record<string, FurnitureCatalogItem> = FURNITURE_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, FurnitureCatalogItem>,
);
