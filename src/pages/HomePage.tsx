import React, { useEffect, useState } from 'react';
import { Sparkles, ShoppingBag, Heart, ArrowRight, Calendar, MapPin } from 'lucide-react';
import { AppPage, CalendarEvent, Garment, HolidayItem, Outfit, StoreProduct, UserProfile, WeatherData } from '../types/dressing';
import { DayContextMode, generateDailyOutfitSuggestion, getUnusedGarmentsForResale } from '../ai/skills';
import { fetchCityPhoto } from '../services/wikimediaApi';
import { buildBrandSearchLinks } from './StatsShoppingPage';

interface HomePageProps {
  profile: UserProfile;
  weather: WeatherData;
  wardrobe: Garment[];
  outfits: Outfit[];
  events: CalendarEvent[];
  holidays: HolidayItem[];
  recommendations: Array<StoreProduct & { gapReason: string }>;
  onNavigate: (page: AppPage) => void;
  onSaveSuggestedOutfit: (title: string, garmentIds: string[], occasion: Outfit['occasion'], reason: string) => void;
  onOpenAI: () => void;
}

const DAY_MODES: Array<{ id: DayContextMode; label: string }> = [
  { id: 'auto', label: 'Aujourd’hui' },
  { id: 'lundi', label: 'Lundi (Travail)' },
  { id: 'weekend', label: 'Week-end' },
  { id: 'ferie', label: 'Jour férié' },
  { id: 'vacances', label: 'Vacances' }
];

export const HomePage: React.FC<HomePageProps> = ({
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
}) => {
  const [dayMode, setDayMode] = useState<DayContextMode>('auto');
  const [cityPhotoUrl, setCityPhotoUrl] = useState<string | null>(null);

  const genderPreference = profile.userPhotoUrl?.includes('homme') ? 'Homme' : 'Femme';
  const dailySuggestion = generateDailyOutfitSuggestion({
    wardrobe,
    weather,
    events,
    holidays,
    genderPreference,
    mode: dayMode
  });

  const unused = getUnusedGarmentsForResale(wardrobe);
  const firstReco = recommendations[0];

  const todayIso = new Date().toISOString().slice(0, 10);
  const nextEvent =
    events
      .filter((e) => e.date >= todayIso)
      .sort((a, b) => a.date.localeCompare(b.date))[0] ?? events[0];
  const nextHoliday = holidays.find((h) => h.date >= todayIso) ?? holidays[0];

  useEffect(() => {
    let active = true;
    fetchCityPhoto(weather.city).then((url) => {
      if (active) setCityPhotoUrl(url);
    });
    return () => {
      active = false;
    };
  }, [weather.city]);

  return (
    <div>
      {/* En-tête */}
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
            {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} • {weather.city}
          </p>
          <h1 className="h1">Bonjour {profile.name.split(' ')[0]}, prête pour la journée ?</h1>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={() => onNavigate('createur')}>
            Essayage virtuel IA
          </button>
          <button className="btn btn-primary" onClick={onOpenAI}>
            <Sparkles size={16} /> Demander à l’Agent IA
          </button>
        </div>
      </header>

      {/* 1. Bandeau Lieu & Calendrier avec photo de la ville en fond */}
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
            backgroundImage: cityPhotoUrl
              ? `linear-gradient(135deg, rgba(250, 247, 242, 0.90) 0%, rgba(239, 227, 206, 0.84) 100%), url(${cityPhotoUrl})`
              : undefined,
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
              {nextEvent && (
                <span>
                  <Calendar size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                  <strong>Prochain événement :</strong> {nextEvent.title} ({new Date(nextEvent.date).toLocaleDateString('fr-FR')} • {nextEvent.occasion})
                </span>
              )}
              {nextHoliday && (
                <span className="badge" style={{ background: 'rgba(255,255,255,0.85)' }}>
                  Prochain jour férié : {nextHoliday.localName} ({new Date(nextHoliday.date).toLocaleDateString('fr-FR')})
                </span>
              )}
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('calendrier')}>
              Voir le calendrier <ArrowRight size={14} />
            </button>
          </div>
          <p style={{ color: 'var(--text-primary)', fontSize: 13.5 }}>
            Tenue adaptée automatiquement à votre journée à <strong>{weather.city}</strong> (daim exclu si pluie, couche chaude sous 12 °C).
          </p>
        </div>

        {/* CARD UNIQUE : SUGGESTION DU JOUR SELON LE CALENDRIER */}
        <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                <span className="badge badge-warm">{dailySuggestion.contextLabel}</span>
                <span className="badge badge-sage">{weather.city} • {weather.temperature}°C</span>
              </div>
              <h2 className="h2">{dailySuggestion.title}</h2>
              <p className="caption" style={{ marginTop: 4 }}>{dailySuggestion.reason}</p>
            </div>

            <div className="ds-segmented" aria-label="Contexte du jour">
              {DAY_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`ds-segmented-btn ${dayMode === m.id ? 'active' : ''}`}
                  onClick={() => setDayMode(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${Math.max(dailySuggestion.garments.length, 1)}, minmax(140px, 1fr))`,
              gap: 14
            }}
          >
            {dailySuggestion.garments.map((g) => (
              <div
                key={g.id}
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
                  <img src={g.imageUrl} alt={g.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: g.colorHex,
                      border: '1px solid #ccc',
                      flexShrink: 0
                    }}
                  />
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{g.name}</span>
                </div>
                <span className="caption">{g.category} • {g.material}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <button
              className="btn btn-primary btn-sm"
              onClick={() =>
                onSaveSuggestedOutfit(
                  dailySuggestion.title,
                  dailySuggestion.garments.map((g) => g.id),
                  dailySuggestion.occasion,
                  dailySuggestion.reason
                )
              }
            >
              <Heart size={14} /> Enregistrer la tenue du jour
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('createur')}>
              Essayer sur l’avatar entier →
            </button>
          </div>
        </article>
      </section>

      {/* 2. Résumé rapide du dressing */}
      <section className="three-col-grid" style={{ marginBottom: 'var(--space-xl)' }}>
        <div className="card" style={{ padding: 18 }}>
          <p className="caption">Mon dressing</p>
          <div className="h1" style={{ fontSize: 28 }}>{wardrobe.length} pièces</div>
          <p className="caption">{outfits.length} tenues enregistrées</p>
        </div>
        <div className="card" style={{ padding: 18 }}>
          <p className="caption">Favoris</p>
          <div className="h1" style={{ fontSize: 28 }}>
            {wardrobe.filter((g) => g.isFavorite).length} coups de cœur
          </div>
          <p className="caption">Style {profile.stylePreference}</p>
        </div>
        <div className="card" style={{ padding: 18 }}>
          <p className="caption">Potentiel revente (peu portés)</p>
          <div className="h1" style={{ fontSize: 28 }}>
            {unused.reduce((acc, g) => acc + (g.estimatedResalePrice ?? 0), 0)} €
          </div>
          <p className="caption">{unused.length} pièces portées ≤ 3 fois</p>
        </div>
      </section>

      {/* 3. Aperçu pièces + Recommandation sans doublon */}
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-md)' }}>
          <h2 className="h2">Pièces phares &amp; Shopping sans doublon</h2>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => onNavigate('dressing')}
          >
            Voir tout le dressing <ArrowRight size={14} />
          </button>
        </div>

        <div className="wardrobe-grid">
          {wardrobe.slice(0, 3).map((g) => (
            <article key={g.id} className="garment-card">
              <div className="garment-image-wrapper">
                <span className="color-swatch" style={{ backgroundColor: g.colorHex }} title={g.colorName} />
                <img src={g.imageUrl} alt={g.name} />
              </div>
              <h3 className="h3">{g.name}</h3>
              <p className="caption">{g.category} • {g.material}</p>
              <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {g.waterproof && <span className="badge badge-sage">Imperméable</span>}
                {g.warmthLevel === 3 && <span className="badge">Chaud (&lt; 12°C)</span>}
              </div>
            </article>
          ))}

          {firstReco && (
            <article className="shopping-card">
              <div>
                <span className="badge" style={{ background: 'var(--accent-secondary)', color: '#fff', marginBottom: 10 }}>
                  <ShoppingBag size={12} /> Idée Shopping • Sans doublon
                </span>
                <h3 className="h3" style={{ fontSize: 14.5, lineHeight: 1.35, marginBottom: 8 }}>{firstReco.title}</h3>
                <p className="caption" style={{ marginBottom: 12 }}>{firstReco.gapReason}</p>
                <p style={{ fontWeight: 600, fontSize: 15, marginBottom: 12 }}>{firstReco.price.toFixed(2)} €</p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {buildBrandSearchLinks(firstReco.title).map((brand) => (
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
                  ))}
                </div>
                <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('statistiques')}>
                  Voir le catalogue anti-doublon
                </button>
              </div>
            </article>
          )}
        </div>
      </section>
    </div>
  );
};
