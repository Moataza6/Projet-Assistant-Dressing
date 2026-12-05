export type GarmentCategory =
  | 'Hauts'
  | 'Bas'
  | 'Manteaux'
  | 'Chaussures'
  | 'Robes & Ensembles'
  | 'Accessoires';

export type Occasion = 'Travail' | 'Week-end' | 'Sport' | 'Soirée' | 'Voyage';

export type Season = 'Printemps' | 'Été' | 'Automne' | 'Hiver' | 'Toutes saisons';

export type MaterialType =
  | 'Coton'
  | 'Laine'
  | 'Cachemire'
  | 'Lin'
  | 'Daim'
  | 'Cuir lisse'
  | 'Soie'
  | 'Denim'
  | 'Synthétique technique';

export interface Garment {
  id: string;
  name: string;
  category: GarmentCategory;
  gender?: 'Femme' | 'Homme' | 'Mixte';
  colorHex: string;
  colorName: string;
  material: MaterialType;
  occasions: Occasion[];
  season: Season;
  waterproof: boolean;
  warmthLevel: 1 | 2 | 3; // 1: léger, 2: mi-saison, 3: chaud (<12°C)
  imageUrl: string;
  isFavorite: boolean;
  wearCount: number;
  lastWornDate?: string;
  estimatedResalePrice?: number;
  brand?: string;
}

export interface Outfit {
  id: string;
  name: string;
  garmentIds: string[];
  occasion: Occasion;
  isFavorite: boolean;
  createdAt: string;
  weatherNote?: string;
  aiGenerated?: boolean;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  occasion: Occasion;
  outfitId?: string;
  notes?: string;
  isHoliday?: boolean;
}

export interface TripPlan {
  id: string;
  destination: string;
  startDate: string;
  days: number;
  style: Occasion;
  weatherSummary?: string;
  avgTemp?: number;
  hasRain?: boolean;
  packedGarmentIds: string[];
  aiChecklist?: string;
}

export interface UserProfile {
  name: string;
  city: string;
  latitude: number;
  longitude: number;
  stylePreference: 'Minimaliste' | 'Chic' | 'Streetwear' | 'Classique';
  morphology: string;
  measurements: {
    heightCm: number;
    topSize: string;
    bottomSize: string;
    shoeSize: number;
  };
  userPhotoUrl?: string;
  openRouterApiKey: string;
}

export interface WeatherData {
  city: string;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  precipitation: number;
  weatherCode: number;
  description: string;
  dailyForecast: Array<{
    date: string;
    tempMax: number;
    tempMin: number;
    precipitationSum: number;
    weatherCode: number;
  }>;
}

export interface ColorHarmonyItem {
  hex: string;
  name: string;
}

export interface HolidayItem {
  date: string;
  localName: string;
  name: string;
}

export interface StoreProduct {
  id: number;
  title: string;
  price: number;
  description: string;
  category: string;
  image: string;
  rating?: { rate: number; count: number };
}

export interface AISkill {
  id: string;
  name: string;
  description: string;
  category: 'Météo' | 'Couleurs' | 'Shopping' | 'Voyage' | 'Essayage IA';
  enabled: boolean;
  directives: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  skillUsed?: string;
  imageUrl?: string;
}

export type AppPage =
  | 'accueil'
  | 'dressing'
  | 'createur'
  | 'calendrier'
  | 'meteo'
  | 'couleurs'
  | 'favoris'
  | 'statistiques'
  | 'profil';
