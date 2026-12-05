import { AISkill, CalendarEvent, Garment, HolidayItem, Occasion, Outfit, WeatherData } from '../types/dressing';
import { isRainyWeatherCode } from '../services/weatherApi';

export const DEFAULT_AI_SKILLS: AISkill[] = [
  {
    id: 'skill-weather-stylist',
    name: 'Styliste Météo Intelligent',
    description: 'Adapte les 2 à 3 tenues du jour selon Open-Meteo et protège les matières fragiles.',
    category: 'Météo',
    enabled: true,
    directives: [
      'Toujours proposer 2 ou 3 idées de tenues complètes adaptées à la température et aux précipitations.',
      'Si pluie détectée (précipitations > 0.2 mm ou code pluie), exclure strictement le daim et privilégier les pièces imperméables.',
      'Si température < 12 °C, inclure obligatoirement un manteau ou une couche chaude (niveau chaleur >= 2).'
    ]
  },
  {
    id: 'skill-color-harmony',
    name: 'Harmonie Chromatique & Nuancier',
    description: 'Exploite The Color API pour assortir les teintes du dressing sans faute de goût.',
    category: 'Couleurs',
    enabled: true,
    directives: [
      'Privilégier des palettes analogiques ou monochromes autour du nuancier beige, taupe, ivoire et moka.',
      'Limiter chaque tenue à 3 couleurs principales maximum pour conserver un style épuré.',
      'Associer la couleur dominante extraite d’une nouvelle photo aux pièces existantes du dressing.'
    ]
  },
  {
    id: 'skill-anti-duplicate-resale',
    name: 'Capsule Anti-Doublon & Revente',
    description: 'Évite les achats superflus via Fake Store API et identifie les pièces à vendre.',
    category: 'Shopping',
    enabled: true,
    directives: [
      'Ne recommander un achat que s’il comble un manque réel (ex. chaussures imperméables, accessoire manquant).',
      'Repérer les vêtements portés moins de 3 fois pour proposer leur mise en vente et estimer le gain.',
      'Calculer le nombre de nouveaux looks débloqués avant toute suggestion shopping.'
    ]
  },
  {
    id: 'skill-travel-calendar',
    name: 'Planificateur Valises & Jours Fériés',
    description: 'Prépare les valises selon la durée et anticipe les ponts 2026 via Nager.Date.',
    category: 'Voyage',
    enabled: true,
    directives: [
      'Adapter la liste de valise au nombre de jours, à la météo locale et à la règle des 3 combinaisons par haut.',
      'Détecter les jours fériés et ponts 2026 pour suggérer des tenues "Week-end prolongé" ou "Soirée/Fête".',
      'Associer chaque événement du calendrier à une tenue enregistrée.'
    ]
  },
  {
    id: 'skill-virtual-tryon',
    name: 'Directives Essayage Virtuel IA',
    description: 'Guide Nano Banana 2.1 pour simuler le rendu des vêtements sur la photo utilisateur.',
    category: 'Essayage IA',
    enabled: true,
    directives: [
      'Prendre en compte la morphologie, la taille et les préférences stylistiques du profil.',
      'Analyser la superposition des pièces (manteau + haut + bas + chaussures) et le tombé des matières.',
      'Fournir des conseils de retouche ou d’accessoirisation après la simulation.'
    ]
  }
];

/**
 * Moteur déterministe qui applique le Skill Météo pour proposer 2 à 3 tenues du jour.
 */
export function generateWeatherOutfitSuggestions(
  wardrobe: Garment[],
  weather: WeatherData
): Array<{
  title: string;
  occasion: Occasion;
  garments: Garment[];
  reason: string;
}> {
  const raining = isRainyWeatherCode(weather.weatherCode, weather.precipitation);
  const cold = weather.temperature < 12;

  const usable = wardrobe.filter((g) => !(raining && g.material === 'Daim'));

  const pickByCat = (cat: Garment['category'], occ?: Occasion, preferWaterproof = false) => {
    const candidates = usable.filter((g) => g.category === cat);
    const byOcc = occ ? candidates.filter((g) => g.occasions.includes(occ)) : candidates;
    const pool = byOcc.length > 0 ? byOcc : candidates;
    if (preferWaterproof) {
      const wp = pool.find((g) => g.waterproof);
      if (wp) return wp;
    }
    if (cold) {
      const warm = pool.find((g) => g.warmthLevel === 3);
      if (warm) return warm;
    }
    return pool[0];
  };

  const suggestions: Array<{
    title: string;
    occasion: Occasion;
    garments: Garment[];
    reason: string;
  }> = [];

  // Idée 1 : Travail
  const workItems = [
    cold || raining ? pickByCat('Manteaux', 'Travail', raining) : undefined,
    pickByCat('Hauts', 'Travail'),
    pickByCat('Bas', 'Travail'),
    pickByCat('Chaussures', 'Travail', raining)
  ].filter((x): x is Garment => Boolean(x));

  if (workItems.length >= 2) {
    suggestions.push({
      title: 'Silhouette Travail Épurée',
      occasion: 'Travail',
      garments: workItems,
      reason: raining
        ? 'Daim exclu pour cause de pluie, couche imperméable et teintes beige/moka.'
        : cold
        ? `Adapté aux ${weather.temperature}°C avec une maille chaude et manteau.`
        : 'Léger et structuré pour la journée.'
    });
  }

  // Idée 2 : Week-end
  const weekendItems = [
    cold ? pickByCat('Manteaux', 'Week-end', raining) : undefined,
    usable.find((g) => g.category === 'Hauts' && g.occasions.includes('Week-end') && g.id !== workItems[1]?.id) ??
      pickByCat('Hauts', 'Week-end'),
    pickByCat('Bas', 'Week-end'),
    pickByCat('Chaussures', 'Week-end', raining)
  ].filter((x): x is Garment => Boolean(x));

  if (weekendItems.length >= 2) {
    suggestions.push({
      title: 'Allure Week-end Décontractée',
      occasion: 'Week-end',
      garments: Array.from(new Map(weekendItems.map((i) => [i.id, i])).values()),
      reason: 'Confortable, superposable et facile à porter toute la journée.'
    });
  }

  // Idée 3 : Soirée
  const eveningDress = usable.find((g) => g.category === 'Robes & Ensembles' && g.occasions.includes('Soirée'));
  const eveningItems = [
    cold ? pickByCat('Manteaux', 'Soirée', raining) : undefined,
    eveningDress ?? pickByCat('Hauts', 'Soirée'),
    eveningDress ? undefined : pickByCat('Bas', 'Soirée'),
    pickByCat('Chaussures', 'Soirée', raining)
  ].filter((x): x is Garment => Boolean(x));

  if (eveningItems.length >= 2) {
    suggestions.push({
      title: 'Tenue Soirée & Dîner',
      occasion: 'Soirée',
      garments: Array.from(new Map(eveningItems.map((i) => [i.id, i])).values()),
      reason: 'Palette chaude et coupes fluides pour une sortie en soirée.'
    });
  }

  return suggestions;
}

export function getUnusedGarmentsForResale(wardrobe: Garment[]): Garment[] {
  return wardrobe.filter((g) => g.wearCount <= 3);
}

export function buildSmartPackingList(
  wardrobe: Garment[],
  days: number,
  avgTemp: number,
  hasRain: boolean,
  style: Occasion
): Garment[] {
  const filtered = wardrobe.filter((g) => !(hasRain && g.material === 'Daim'));
  const picked: Garment[] = [];
  const addUnique = (g?: Garment) => {
    if (g && !picked.some((p) => p.id === g.id)) picked.push(g);
  };

  // 1 manteau adapté
  if (avgTemp < 16 || hasRain) {
    addUnique(
      filtered.find((g) => g.category === 'Manteaux' && (hasRain ? g.waterproof : true)) ??
        filtered.find((g) => g.category === 'Manteaux')
    );
  }

  // Hauts selon le nombre de jours (max 4 pour capsule)
  const topsCount = Math.min(Math.max(2, Math.ceil(days / 2)), 4);
  filtered
    .filter((g) => g.category === 'Hauts' && (g.occasions.includes(style) || g.occasions.includes('Voyage')))
    .slice(0, topsCount)
    .forEach(addUnique);

  if (picked.filter((g) => g.category === 'Hauts').length < 2) {
    filtered.filter((g) => g.category === 'Hauts').slice(0, 2).forEach(addUnique);
  }

  // Bas (2 pièces)
  filtered.filter((g) => g.category === 'Bas').slice(0, 2).forEach(addUnique);

  // Robe si soirée/voyage
  if (style === 'Soirée' || days >= 3) {
    addUnique(filtered.find((g) => g.category === 'Robes & Ensembles'));
  }

  // Chaussures
  addUnique(filtered.find((g) => g.category === 'Chaussures' && (hasRain ? g.waterproof : true)));

  return picked;
}

export function outfitToGarments(outfit: Outfit, wardrobe: Garment[]): Garment[] {
  return outfit.garmentIds
    .map((id) => wardrobe.find((g) => g.id === id))
    .filter((g): g is Garment => Boolean(g));
}

export type DayContextMode = 'auto' | 'lundi' | 'weekend' | 'ferie' | 'vacances';

/**
 * Génère LA suggestion du jour unique selon le calendrier (semaine/travail, week-end,
 * jour férié, vacances) et la météo du lieu.
 */
export function generateDailyOutfitSuggestion(params: {
  wardrobe: Garment[];
  weather: WeatherData;
  events: CalendarEvent[];
  holidays: HolidayItem[];
  genderPreference?: 'Femme' | 'Homme';
  mode?: DayContextMode;
}): {
  contextLabel: string;
  title: string;
  occasion: Occasion;
  garments: Garment[];
  reason: string;
} {
  const { wardrobe, weather, events, holidays, genderPreference = 'Femme', mode = 'auto' } = params;
  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const dayOfWeek = now.getDay(); // 0 = Dim, 6 = Sam

  const todayHoliday = holidays.find((h) => h.date === todayIso);
  const todayEvent = events.find((e) => e.date === todayIso);

  let occasion: Occasion = 'Travail';
  let contextLabel = `${now.toLocaleDateString('fr-FR', { weekday: 'long' })} • Journée de travail`;
  let title = 'Tenue de Travail du Jour';

  if (mode === 'ferie' || (mode === 'auto' && todayHoliday)) {
    occasion = 'Soirée';
    contextLabel = `Jour férié • ${todayHoliday?.localName ?? 'Fête & Détente'}`;
    title = 'Tenue Jour Férié & Sortie';
  } else if (mode === 'vacances' || (mode === 'auto' && todayEvent?.occasion === 'Voyage')) {
    occasion = 'Voyage';
    contextLabel = `Vacances & Voyage • ${todayEvent?.title ?? 'Escapade'}`;
    title = 'Tenue Vacances & Confort';
  } else if (mode === 'weekend' || (mode === 'auto' && (dayOfWeek === 0 || dayOfWeek === 6))) {
    occasion = 'Week-end';
    contextLabel = `Week-end • ${now.toLocaleDateString('fr-FR', { weekday: 'long' })}`;
    title = 'Tenue Week-end Décontractée';
  } else if (mode === 'lundi') {
    occasion = 'Travail';
    contextLabel = 'Lundi • Journée de travail';
    title = 'Tenue de Travail (Lundi)';
  } else if (todayEvent) {
    occasion = todayEvent.occasion;
    contextLabel = `Événement • ${todayEvent.title}`;
    title = `Tenue pour ${todayEvent.title}`;
  }

  const raining = isRainyWeatherCode(weather.weatherCode, weather.precipitation);
  const cold = weather.temperature < 12;

  const usable = wardrobe.filter((g) => {
    if (raining && g.material === 'Daim') return false;
    const gGender = g.gender ?? 'Femme';
    return gGender === genderPreference || gGender === 'Mixte';
  });

  const pickByCat = (cat: Garment['category'], preferWaterproof = false) => {
    const candidates = usable.filter((g) => g.category === cat);
    const byOcc = candidates.filter((g) => g.occasions.includes(occasion));
    const pool = byOcc.length > 0 ? byOcc : candidates;
    if (preferWaterproof) {
      const wp = pool.find((g) => g.waterproof);
      if (wp) return wp;
    }
    if (cold) {
      const warm = pool.find((g) => g.warmthLevel === 3);
      if (warm) return warm;
    }
    return pool[0];
  };

  const dress =
    (occasion === 'Soirée' || occasion === 'Voyage') && genderPreference === 'Femme'
      ? usable.find((g) => g.category === 'Robes & Ensembles' && g.occasions.includes(occasion))
      : undefined;

  const garments = [
    cold || raining ? pickByCat('Manteaux', raining) : undefined,
    dress ?? pickByCat('Hauts'),
    dress ? undefined : pickByCat('Bas'),
    pickByCat('Chaussures', raining)
  ].filter((x): x is Garment => Boolean(x));

  const uniqueGarments = Array.from(new Map(garments.map((g) => [g.id, g])).values());

  const reasonParts = [
    `Adapté à ${weather.city} (${weather.temperature}°C, ${weather.description.toLowerCase()})`,
    raining ? 'daim exclu (pluie)' : null,
    cold ? 'manteau chaud inclus (< 12 °C)' : null
  ].filter(Boolean);

  return {
    contextLabel,
    title,
    occasion,
    garments: uniqueGarments,
    reason: reasonParts.join(' • ')
  };
}
