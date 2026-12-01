import { CalendarEvent, Garment, Outfit, UserProfile } from '../types/dressing';

/**
 * Génère une vignette SVG propre et élégante aux couleurs du vêtement
 * pour garantir un rendu soigné même hors-ligne.
 */
export function makeGarmentIllustration(label: string, colorHex: string, iconShape: 'coat' | 'top' | 'pants' | 'shoes' | 'dress' | 'bag'): string {
  const shapes: Record<typeof iconShape, string> = {
    coat: `<path d="M72 42 L95 34 L120 44 L145 34 L168 42 L182 95 L160 102 L152 68 L152 215 L88 215 L88 68 L80 102 L58 95 Z" fill="${colorHex}" stroke="#3B322C" stroke-width="2.5" stroke-linejoin="round"/><line x1="120" y1="44" x2="120" y2="215" stroke="#3B322C" stroke-width="1.8" stroke-dasharray="4 4"/>`,
    top: `<path d="M70 48 L96 36 C106 46 134 46 144 36 L170 48 L192 94 L164 106 L154 78 L154 205 L86 205 L86 78 L76 106 L48 94 Z" fill="${colorHex}" stroke="#3B322C" stroke-width="2.5" stroke-linejoin="round"/>`,
    pants: `<path d="M84 40 L156 40 L166 216 L132 216 L120 110 L108 216 L74 216 Z" fill="${colorHex}" stroke="#3B322C" stroke-width="2.5" stroke-linejoin="round"/>`,
    shoes: `<path d="M55 150 L95 140 L125 162 L185 170 C193 172 195 186 185 188 L55 188 Z" fill="${colorHex}" stroke="#3B322C" stroke-width="2.5" stroke-linejoin="round"/>`,
    dress: `<path d="M92 38 L148 38 L144 92 L176 212 L64 212 L96 92 Z" fill="${colorHex}" stroke="#3B322C" stroke-width="2.5" stroke-linejoin="round"/>`,
    bag: `<path d="M74 92 L166 92 L174 202 L66 202 Z" fill="${colorHex}" stroke="#3B322C" stroke-width="2.5" stroke-linejoin="round"/><path d="M94 92 C94 56 146 56 146 92" fill="none" stroke="#3B322C" stroke-width="2.5"/>`
  };

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 280">
    <rect width="240" height="280" fill="#FAF7F2"/>
    <circle cx="120" cy="130" r="88" fill="#EFE3CE" opacity="0.55"/>
    ${shapes[iconShape]}
    <text x="120" y="256" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="11" fill="#7A6E65">${label.replace(/&/g, '&amp;')}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const INITIAL_GARMENTS: Garment[] = [
  {
    id: 'g-1',
    name: 'Trench-coat ceinturé',
    category: 'Manteaux',
    colorHex: '#C8B39A',
    colorName: 'Sandy Beige',
    material: 'Coton',
    occasions: ['Travail', 'Voyage'],
    season: 'Toutes saisons',
    waterproof: true,
    warmthLevel: 2,
    imageUrl: '/images/garments/trench-coat.jpg',
    isFavorite: true,
    wearCount: 24,
    lastWornDate: '2026-11-28',
    estimatedResalePrice: 110,
    brand: 'Sézane'
  },
  {
    id: 'g-2',
    name: 'Pull col roulé laine avoine',
    category: 'Hauts',
    colorHex: '#E0D1B8',
    colorName: 'Oatmeal',
    material: 'Laine',
    occasions: ['Travail', 'Week-end'],
    season: 'Hiver',
    waterproof: false,
    warmthLevel: 3,
    imageUrl: '/images/garments/pull-laine.jpg',
    isFavorite: true,
    wearCount: 18,
    lastWornDate: '2026-11-29',
    estimatedResalePrice: 55,
    brand: 'COS'
  },
  {
    id: 'g-3',
    name: 'Pantalon tailleur large moka',
    category: 'Bas',
    colorHex: '#6E5A4F',
    colorName: 'Moka',
    material: 'Laine',
    occasions: ['Travail', 'Soirée'],
    season: 'Automne',
    waterproof: false,
    warmthLevel: 2,
    imageUrl: '/images/garments/pantalon-moka.jpg',
    isFavorite: true,
    wearCount: 21,
    lastWornDate: '2026-11-27',
    estimatedResalePrice: 65,
    brand: 'Massimo Dutti'
  },
  {
    id: 'g-4',
    name: 'Manteau laine double-face taupe',
    category: 'Manteaux',
    colorHex: '#9A8472',
    colorName: 'Warm Taupe',
    material: 'Laine',
    occasions: ['Travail', 'Soirée'],
    season: 'Hiver',
    waterproof: false,
    warmthLevel: 3,
    imageUrl: '/images/garments/manteau-taupe.jpg',
    isFavorite: false,
    wearCount: 15,
    lastWornDate: '2026-11-25',
    estimatedResalePrice: 145,
    brand: 'Maje'
  },
  {
    id: 'g-5',
    name: 'Bottines en daim camel',
    category: 'Chaussures',
    colorHex: '#B68F6B',
    colorName: 'Camel',
    material: 'Daim',
    occasions: ['Week-end', 'Travail'],
    season: 'Automne',
    waterproof: false,
    warmthLevel: 2,
    imageUrl: '/images/garments/bottines-daim.jpg',
    isFavorite: false,
    wearCount: 9,
    lastWornDate: '2026-11-10',
    estimatedResalePrice: 80,
    brand: 'Jonak'
  },
  {
    id: 'g-6',
    name: 'Chemise en lin ivoire',
    category: 'Hauts',
    colorHex: '#FAF7F2',
    colorName: 'Ivory Whisper',
    material: 'Lin',
    occasions: ['Travail', 'Voyage', 'Week-end'],
    season: 'Printemps',
    waterproof: false,
    warmthLevel: 1,
    imageUrl: '/images/garments/chemise-lin.jpg',
    isFavorite: true,
    wearCount: 28,
    lastWornDate: '2026-10-12',
    estimatedResalePrice: 40,
    brand: 'Uniqlo'
  },
  {
    id: 'g-7',
    name: 'Robe midi satinée terracotta',
    category: 'Robes & Ensembles',
    colorHex: '#C98A70',
    colorName: 'Terracotta Douce',
    material: 'Soie',
    occasions: ['Soirée'],
    season: 'Toutes saisons',
    waterproof: false,
    warmthLevel: 1,
    imageUrl: '/images/garments/robe-terracotta.jpg',
    isFavorite: false,
    wearCount: 1,
    lastWornDate: '2026-06-14',
    estimatedResalePrice: 95,
    brand: 'Ba&sh'
  },
  {
    id: 'g-8',
    name: 'Legging & brassière technique',
    category: 'Bas',
    colorHex: '#4A433E',
    colorName: 'Terre Sombre',
    material: 'Synthétique technique',
    occasions: ['Sport'],
    season: 'Toutes saisons',
    waterproof: false,
    warmthLevel: 1,
    imageUrl: '/images/garments/tenue-sport.jpg',
    isFavorite: false,
    wearCount: 12,
    lastWornDate: '2026-11-30',
    estimatedResalePrice: 35,
    brand: 'Lululemon'
  },
  {
    id: 'g-9',
    name: 'Baskets minimalistes cuir blanc',
    category: 'Chaussures',
    colorHex: '#F3EFEA',
    colorName: 'Blanc Cassé',
    material: 'Cuir lisse',
    occasions: ['Week-end', 'Voyage', 'Sport'],
    season: 'Toutes saisons',
    waterproof: true,
    warmthLevel: 2,
    imageUrl: '/images/garments/baskets-cuir.jpg',
    isFavorite: true,
    wearCount: 34,
    lastWornDate: '2026-11-30',
    estimatedResalePrice: 60,
    brand: 'Veja'
  },
  {
    id: 'g-10',
    name: 'Veste blazer lin beige',
    category: 'Hauts',
    colorHex: '#D8C8B4',
    colorName: 'Beige Sable',
    material: 'Lin',
    occasions: ['Travail', 'Soirée'],
    season: 'Printemps',
    waterproof: false,
    warmthLevel: 2,
    imageUrl: '/images/garments/blazer-lin.jpg',
    isFavorite: false,
    wearCount: 2,
    lastWornDate: '2026-05-20',
    estimatedResalePrice: 85,
    brand: 'Arket'
  }
];

export const INITIAL_OUTFITS: Outfit[] = [
  {
    id: 'o-1',
    name: 'Tailoring d’hiver pluvieux',
    garmentIds: ['g-1', 'g-2', 'g-3', 'g-9'],
    occasion: 'Travail',
    isFavorite: true,
    createdAt: '2026-11-28',
    weatherNote: 'Idéal sous 12°C avec averses (daim exclu)',
    aiGenerated: true
  },
  {
    id: 'o-2',
    name: 'Élégance minimaliste taupe',
    garmentIds: ['g-4', 'g-2', 'g-3'],
    occasion: 'Travail',
    isFavorite: false,
    createdAt: '2026-11-20',
    weatherNote: 'Temps froid et sec',
    aiGenerated: false
  }
];

export const INITIAL_EVENTS: CalendarEvent[] = [
  {
    id: 'ev-1',
    title: 'Présentation client — Bureau',
    date: '2026-12-02',
    occasion: 'Travail',
    outfitId: 'o-1',
    notes: 'Tenue sobre et imperméable recommandée'
  },
  {
    id: 'ev-2',
    title: 'Dîner d’anniversaire',
    date: '2026-12-05',
    occasion: 'Soirée',
    notes: 'Penser à une tenue chic'
  }
];

export const INITIAL_PROFILE: UserProfile = {
  name: 'Camille Laurent',
  city: 'Paris',
  latitude: 48.85,
  longitude: 2.35,
  stylePreference: 'Minimaliste',
  morphology: 'Silhouette en H — Équilibrée',
  measurements: {
    heightCm: 168,
    topSize: 'S / 36',
    bottomSize: '38',
    shoeSize: 39
  },
  openRouterApiKey: ''
};
