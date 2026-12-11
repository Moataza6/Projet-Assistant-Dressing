import { useEffect, useState } from 'react';
import { Sparkles, ShoppingBag, Heart, ArrowRight, Calendar, MapPin } from 'lucide-react';
import {
  AppPage,
  CalendarEvent,
  Garment,
  HolidayItem,
  Outfit,
  StoreProduct,
  UserProfile,
  WeatherData
} from '../types/dressing';
import { DayContextMode, generateDailyOutfitSuggestion, getUnusedGarmentsForResale } from '../ai/skills';
import { fetchCityPhoto } from '../services/wikimediaApi';
import { buildBrandSearchLinks } from './StatsShoppingPage';

/**
 * Type simplifié pour un produit recommandé :
 * il reprend toutes les propriétés de `StoreProduct` (titre, prix, etc.)
 * et ajoute `gapReason` (la raison pour laquelle ce vêtement manque au dressing).
 */
interface RecommendedProduct extends StoreProduct {
  gapReason: string;
}

/**
 * Props (paramètres) reçus par le composant `HomePage` depuis son composant parent (`App.tsx`).
 * En TypeScript, une `interface` décrit la forme exacte des données attendues.
 */
interface HomePageProps {
  profile: UserProfile;
  weather: WeatherData;
  wardrobe: Garment[];
  outfits: Outfit[];
  events: CalendarEvent[];
  holidays: HolidayItem[];
  recommendations: RecommendedProduct[];
  onNavigate: (page: AppPage) => void;
  onSaveSuggestedOutfit: (
    title: string,
    garmentIds: string[],
    occasion: Outfit['occasion'],
    reason: string
  ) => void;
  onOpenAI: () => void;
}

/**
 * Structure d'un bouton de sélection du mode de journée.
 */
interface DayModeOption {
  id: DayContextMode;
  label: string;
}

/**
 * Liste des modes de journée affichés dans le sélecteur.
 * On la déclare en dehors du composant car elle ne change jamais.
 */
const DAY_MODES: DayModeOption[] = [
  { id: 'auto', label: 'Aujourd’hui' },
  { id: 'lundi', label: 'Lundi (Travail)' },
  { id: 'weekend', label: 'Week-end' },
  { id: 'ferie', label: 'Jour férié' },
  { id: 'vacances', label: 'Vacances' }
];

/**
 * Composant `HomePage` (déclaré avec une fonction classique `function`).
 * C'est la page d'accueil de l'application : elle affiche la météo,
 * la tenue conseillée pour la journée, un résumé du dressing et une idée shopping.
 */
export function HomePage(props: HomePageProps) {
  // On extrait chaque propriété de `props` pour les utiliser plus facilement dans le code.
  // Cela s'appelle la "déstructuration" en JavaScript.
  const {
    profile,
    weather,
    wardrobe,
    outfits,
    events,
    holidays,
    recommendations,
    onNavigate,
    onSaveSuggestedOutfit,
    onOpenAI
  } = props;

  // --- 1. ÉTATS LOCAUX (useState) ---
  // `useState` permet de stocker des données qui peuvent changer et déclencher
  // un ré-affichage du composant quand elles sont modifiées.

  // Mode de journée choisi par l'utilisateur (par défaut : 'auto').
  const [dayMode, setDayMode] = useState<DayContextMode>('auto');

  // URL de la photo de la ville récupérée depuis l'API Wikimedia (null au début).
  const [cityPhotoUrl, setCityPhotoUrl] = useState<string | null>(null);

  // --- 2. EFFET SECONDAIRE (useEffect) ---
  // `useEffect` exécute du code après l'affichage du composant.
  // Ici, on charge la photo de la ville à chaque fois que `weather.city` change.
  useEffect(
    function () {
      // Ce booléen évite de modifier l'état si l'utilisateur change de page
      // avant que la requête réseau ne soit terminée.
      let isActive = true;

      async function loadCityPhoto() {
        const url = await fetchCityPhoto(weather.city);
        if (isActive) {
          setCityPhotoUrl(url);
        }
      }

      loadCityPhoto();

      // Fonction de nettoyage : exécutée si le composant disparaît ou si `weather.city` change.
      return function () {
        isActive = false;
      };
    },
    [weather.city] // Tableau de dépendances : l'effet se relance uniquement si `weather.city` change.
  );

  // --- 3. CALCULS ET DONNÉES PRÉPARÉES POUR L'AFFICHAGE ---
  // On prépare les variables ici pour garder le code HTML/JSX le plus lisible possible.

  // Prénom de l'utilisateur : on découpe le nom complet sur l'espace et on prend le 1er mot.
  const firstName = profile.name.split(' ')[0];

  // Date du jour formatée en français (ex : "vendredi 11 décembre 2026").
  const formattedToday = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  // Date du jour au format ISO court "AAAA-MM-JJ" pour comparer facilement avec les dates du calendrier.
  const todayIso = new Date().toISOString().slice(0, 10);

  // On détermine la préférence de genre pour la suggestion de tenue.
  let genderPreference: 'Homme' | 'Femme' = 'Femme';
  if (profile.userPhotoUrl && profile.userPhotoUrl.includes('homme')) {
    genderPreference = 'Homme';
  }

  // Appel à la fonction métier qui génère la tenue recommandée du jour.
  const dailySuggestion = generateDailyOutfitSuggestion({
    wardrobe: wardrobe,
    weather: weather,
    events: events,
    holidays: holidays,
    genderPreference: genderPreference,
    mode: dayMode
  });

  // Recherche du prochain événement à venir (date >= aujourd'hui).
  const upcomingEvents = events.filter(function (event) {
    return event.date >= todayIso;
  });
  upcomingEvents.sort(function (a, b) {
    return a.date.localeCompare(b.date);
  });
  const nextEvent = upcomingEvents[0] || events[0];

  // Recherche du prochain jour férié à venir.
  const nextHoliday =
    holidays.find(function (holiday) {
      return holiday.date >= todayIso;
    }) || holidays[0];

  // Comptage des vêtements marqués comme favoris avec une boucle simple.
  let favoriteGarmentsCount = 0;
  for (const garment of wardrobe) {
    if (garment.isFavorite) {
      favoriteGarmentsCount = favoriteGarmentsCount + 1;
    }
  }

  // Calcul du potentiel de revente pour les vêtements peu portés.
  const unusedGarments = getUnusedGarmentsForResale(wardrobe);
  let totalResaleValue = 0;
  for (const garment of unusedGarments) {
    totalResaleValue = totalResaleValue + (garment.estimatedResalePrice || 0);
  }

  // On récupère les 3 premiers vêtements du dressing pour l'aperçu rapide.
  const featuredGarments = wardrobe.slice(0, 3);

  // On récupère la première recommandation shopping (s'il y en a une).
  const firstRecommendation = recommendations[0];
  const brandLinks = firstRecommendation ? buildBrandSearchLinks(firstRecommendation.title) : [];

  // Fond dégradé + photo de la ville pour le bandeau météo (si une photo a été trouvée).
  const bannerBackgroundImage = cityPhotoUrl
    ? `linear-gradient(135deg, rgba(250, 247, 242, 0.90) 0%, rgba(239, 227, 206, 0.84) 100%), url(${cityPhotoUrl})`
    : undefined;

  // --- 4. GESTIONNAIRES D'ÉVÉNEMENTS (fonctions classiques appelées au clic) ---

  function handleOpenVirtualTryOn() {
    onNavigate('createur');
  }

  function handleOpenCalendar() {
    onNavigate('calendrier');
  }

  function handleOpenWardrobe() {
    onNavigate('dressing');
  }

  function handleOpenStats() {
    onNavigate('statistiques');
  }

  function handleSaveTodayOutfit() {
    // On récupère uniquement les identifiants (id) des vêtements de la tenue suggérée.
    const garmentIds: string[] = [];
    for (const garment of dailySuggestion.garments) {
      garmentIds.push(garment.id);
    }

    onSaveSuggestedOutfit(
      dailySuggestion.title,
      garmentIds,
      dailySuggestion.occasion,
      dailySuggestion.reason
    );
  }

  // --- 5. RENDU VISUEL (JSX) ---
  // Le JSX ressemble à du HTML mais permet d'insérer des variables JavaScript entre accolades `{ ... }`.
  return (
    <div>
      {/* En-tête de la page : date, ville, message de bienvenue et boutons d'action */}
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          marginBottom: 'var(--space-lg)',
          flexWrap: 'wrap',
          gap: 16
        }}
      >
        <div>
          <p className="caption" style={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>
            {formattedToday} • {weather.city}
          </p>
          <h1 className="h1">Bonjour {firstName}, prête pour la journée ?</h1>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={handleOpenVirtualTryOn}>
            Essayage virtuel IA
          </button>
          <button className="btn btn-primary" onClick={onOpenAI}>
            <Sparkles size={16} /> Demander à l’Agent IA
          </button>
        </div>
      </header>

      {/* Section 1 : Bandeau Lieu & Calendrier + Carte de la tenue suggérée */}
      <section style={{ marginBottom: 'var(--space-xl)' }}>
        <div
          className="ai-bubble"
          style={{
            marginBottom: 'var(--space-lg)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            position: 'relative',
            overflow: 'hidden',
            borderRadius: 'var(--ds-radius-lg)',
            backgroundImage: bannerBackgroundImage,
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center', fontSize: 13.5 }}>
              <span>
                <MapPin size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                <strong>Lieu :</strong> {weather.city} ({weather.temperature}°C, {weather.description.toLowerCase()})
              </span>

              {/* Affichage conditionnel : on affiche le bloc seulement si `nextEvent` existe */}
              {nextEvent && (
                <span>
                  <Calendar size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                  <strong>Prochain événement :</strong> {nextEvent.title} (
                  {new Date(nextEvent.date).toLocaleDateString('fr-FR')} • {nextEvent.occasion})
                </span>
              )}

              {nextHoliday && (
                <span className="badge" style={{ background: 'rgba(255,255,255,0.85)' }}>
                  Prochain jour férié : {nextHoliday.localName} (
                  {new Date(nextHoliday.date).toLocaleDateString('fr-FR')})
                </span>
              )}
            </div>

            <button className="btn btn-ghost btn-sm" onClick={handleOpenCalendar}>
              Voir le calendrier <ArrowRight size={14} />
            </button>
          </div>

          <p style={{ color: 'var(--text-primary)', fontSize: 13.5 }}>
            Tenue adaptée automatiquement à votre journée à <strong>{weather.city}</strong> (daim exclu si pluie, couche chaude sous 12 °C).
          </p>
        </div>

        {/* Carte principale : Suggestion du jour selon la météo et le calendrier */}
        <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                <span className="badge badge-warm">{dailySuggestion.contextLabel}</span>
                <span className="badge badge-sage">
                  {weather.city} • {weather.temperature}°C
                </span>
              </div>
              <h2 className="h2">{dailySuggestion.title}</h2>
              <p className="caption" style={{ marginTop: 4 }}>
                {dailySuggestion.reason}
              </p>
            </div>

            {/* Boutons pour changer manuellement le contexte de la journée */}
            <div className="ds-segmented" aria-label="Contexte du jour">
              {DAY_MODES.map(function (mode) {
                const isSelected = dayMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    className={`ds-segmented-btn ${isSelected ? 'active' : ''}`}
                    onClick={function () {
                      setDayMode(mode.id);
                    }}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grille des vêtements qui composent la tenue du jour */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${Math.max(dailySuggestion.garments.length, 1)}, minmax(140px, 1fr))`,
              gap: 14
            }}
          >
            {dailySuggestion.garments.map(function (garment) {
              return (
                <div
                  key={garment.id}
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid var(--ds-border-subtle)',
                    borderRadius: 12,
                    padding: 10,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8
                  }}
                >
                  <div style={{ aspectRatio: '3 / 4', borderRadius: 8, overflow: 'hidden', background: '#FAF7F2' }}>
                    <img
                      src={garment.imageUrl}
                      alt={garment.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        background: garment.colorHex,
                        border: '1px solid #ccc',
                        flexShrink: 0
                      }}
                    />
                    <span style={{ fontWeight: 600, fontSize: 13 }}>{garment.name}</span>
                  </div>
                  <span className="caption">
                    {garment.category} • {garment.material}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Boutons d'action sous la tenue suggérée */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <button className="btn btn-primary btn-sm" onClick={handleSaveTodayOutfit}>
              <Heart size={14} /> Enregistrer la tenue du jour
            </button>
            <button className="btn btn-secondary btn-sm" onClick={handleOpenVirtualTryOn}>
              Essayer sur l’avatar entier →
            </button>
          </div>
        </article>
      </section>

      {/* Section 2 : Résumé chiffré du dressing (3 cartes) */}
      <section className="three-col-grid" style={{ marginBottom: 'var(--space-xl)' }}>
        <div className="card" style={{ padding: 18 }}>
          <p className="caption">Mon dressing</p>
          <div className="h1" style={{ fontSize: 28 }}>
            {wardrobe.length} pièces
          </div>
          <p className="caption">{outfits.length} tenues enregistrées</p>
        </div>

        <div className="card" style={{ padding: 18 }}>
          <p className="caption">Favoris</p>
          <div className="h1" style={{ fontSize: 28 }}>
            {favoriteGarmentsCount} coups de cœur
          </div>
          <p className="caption">Style {profile.stylePreference}</p>
        </div>

        <div className="card" style={{ padding: 18 }}>
          <p className="caption">Potentiel revente (peu portés)</p>
          <div className="h1" style={{ fontSize: 28 }}>
            {totalResaleValue} €
          </div>
          <p className="caption">{unusedGarments.length} pièces portées ≤ 3 fois</p>
        </div>
      </section>

      {/* Section 3 : Aperçu des pièces phares et recommandation shopping sans doublon */}
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-md)' }}>
          <h2 className="h2">Pièces phares &amp; Shopping sans doublon</h2>
          <button className="btn btn-ghost btn-sm" onClick={handleOpenWardrobe}>
            Voir tout le dressing <ArrowRight size={14} />
          </button>
        </div>

        <div className="wardrobe-grid">
          {/* On affiche les 3 premiers vêtements du dressing avec `.map()` */}
          {featuredGarments.map(function (garment) {
            return (
              <article key={garment.id} className="garment-card">
                <div className="garment-image-wrapper">
                  <span
                    className="color-swatch"
                    style={{ backgroundColor: garment.colorHex }}
                    title={garment.colorName}
                  />
                  <img src={garment.imageUrl} alt={garment.name} />
                </div>
                <h3 className="h3">{garment.name}</h3>
                <p className="caption">
                  {garment.category} • {garment.material}
                </p>
                <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {garment.waterproof && <span className="badge badge-sage">Imperméable</span>}
                  {garment.warmthLevel === 3 && <span className="badge">Chaud (&lt; 12°C)</span>}
                </div>
              </article>
            );
          })}

          {/* Carte de recommandation shopping affichée uniquement si une recommandation existe */}
          {firstRecommendation && (
            <article className="shopping-card">
              <div>
                <span
                  className="badge"
                  style={{ background: 'var(--accent-secondary)', color: '#fff', marginBottom: 10 }}
                >
                  <ShoppingBag size={12} /> Idée Shopping • Sans doublon
                </span>
                <h3 className="h3" style={{ fontSize: 14.5, lineHeight: 1.35, marginBottom: 8 }}>
                  {firstRecommendation.title}
                </h3>
                <p className="caption" style={{ marginBottom: 12 }}>
                  {firstRecommendation.gapReason}
                </p>
                <p style={{ fontWeight: 600, fontSize: 15, marginBottom: 12 }}>
                  {firstRecommendation.price.toFixed(2)} €
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {brandLinks.map(function (brand) {
                    return (
                      <a
                        key={brand.name}
                        href={brand.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="tab-pill"
                        style={{ fontSize: 11.5, padding: '3px 9px', textDecoration: 'none', fontWeight: 600 }}
                      >
                        {brand.name} ↗
                      </a>
                    );
                  })}
                </div>
                <button className="btn btn-secondary btn-sm" onClick={handleOpenStats}>
                  Voir le catalogue anti-doublon
                </button>
              </div>
            </article>
          )}
        </div>
      </section>
    </div>
  );
}
