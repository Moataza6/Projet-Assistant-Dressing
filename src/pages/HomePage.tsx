import React from 'react';
import { Sparkles, CloudRain, Sun, ShoppingBag, Heart, ArrowRight } from 'lucide-react';
import { AppPage, Garment, Outfit, StoreProduct, UserProfile, WeatherData } from '../types/dressing';
import { generateWeatherOutfitSuggestions, getUnusedGarmentsForResale } from '../ai/skills';
import { isRainyWeatherCode } from '../services/weatherApi';

interface HomePageProps {
  profile: UserProfile;
  weather: WeatherData;
  wardrobe: Garment[];
  outfits: Outfit[];
  recommendations: Array<StoreProduct & { gapReason: string }>;
  onNavigate: (page: AppPage) => void;
  onSaveSuggestedOutfit: (title: string, garmentIds: string[], occasion: Outfit['occasion'], reason: string) => void;
  onOpenAI: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  profile,
  weather,
  wardrobe,
  outfits,
  recommendations,
  onNavigate,
  onSaveSuggestedOutfit,
  onOpenAI
}) => {
  const suggestions = generateWeatherOutfitSuggestions(wardrobe, weather);
  const raining = isRainyWeatherCode(weather.weatherCode, weather.precipitation);
  const cold = weather.temperature < 12;
  const unused = getUnusedGarmentsForResale(wardrobe);
  const firstReco = recommendations[0];

  return (
    <div>
      {/* En-tête */}
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          marginBottom: 'var(--space-xl)',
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

      {/* Résumé rapide du dressing */}
      <section className="three-col-grid" style={{ marginBottom: 'var(--space-lg)' }}>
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

      {/* Widget Météo Open-Meteo */}
      <section className="weather-widget" style={{ marginBottom: 'var(--space-xl)' }}>
        <div>
          <span className="badge" style={{ marginBottom: 8 }}>
            {raining ? <CloudRain size={13} /> : <Sun size={13} />} Météo en direct • Open-Meteo
          </span>
          <h3 className="h3">{weather.description}</h3>
          {(raining || cold) && (
            <p className="weather-alert" style={{ marginTop: 6 }}>
              ⚠️ {raining ? 'Pluie prévue : le daim a été exclu automatiquement. ' : ''}
              {cold ? 'Température < 12 °C : manteau chaud recommandé.' : ''}
            </p>
          )}
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="weather-temp">{weather.temperature}°C</div>
          <p className="caption">
            Ressenti {weather.apparentTemperature}°C • Humidité {weather.humidity}%
          </p>
        </div>
      </section>

      {/* Bulle Agent IA */}
      <section style={{ marginBottom: 'var(--space-xl)' }}>
        <h2 className="h2" style={{ marginBottom: 'var(--space-md)' }}>
          Suggestions de votre Styliste IA
        </h2>
        <div className="ai-bubble" style={{ marginBottom: 'var(--space-lg)' }}>
          <p style={{ marginBottom: 6 }}>
            <strong>✨ {suggestions.length} idées de tenues adaptées à {weather.city} ({weather.temperature}°C) :</strong>
          </p>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            Les tenues ci-dessous respectent vos directives IA : harmonie beige/taupe, exclusion du daim en cas d’averse et couche thermique sous 12 °C.
          </p>
        </div>

        <div className="three-col-grid">
          {suggestions.map((s, idx) => (
            <article key={idx} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <span className="badge" style={{ marginBottom: 8 }}>{s.occasion}</span>
                <h3 className="h3" style={{ marginBottom: 6 }}>{s.title}</h3>
                <p className="caption" style={{ marginBottom: 12 }}>{s.reason}</p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {s.garments.map((g) => (
                    <div key={g.id} style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#fff', padding: '4px 8px', borderRadius: 999, border: '1px solid var(--border-subtle)', fontSize: 12 }}>
                      <span style={{ width: 10, height: 10, borderRadius: '50%', background: g.colorHex, border: '1px solid #ccc' }} />
                      {g.name}
                    </div>
                  ))}
                </div>
              </div>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  onSaveSuggestedOutfit(
                    s.title,
                    s.garments.map((g) => g.id),
                    s.occasion,
                    s.reason
                  )
                }
              >
                <Heart size={14} /> Enregistrer cette tenue
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Aperçu pièces + Recommandation Fake Store sans doublon */}
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-md)' }}>
          <h2 className="h2">Pièces phares & Shopping sans doublon</h2>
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
                <h3 className="h3" style={{ marginBottom: 8 }}>{firstReco.title}</h3>
                <p className="caption" style={{ marginBottom: 12 }}>{firstReco.gapReason}</p>
                <p style={{ fontWeight: 600, fontSize: 15, marginBottom: 12 }}>{firstReco.price.toFixed(2)} €</p>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('statistiques')}>
                Voir le catalogue anti-doublon
              </button>
            </article>
          )}
        </div>
      </section>
    </div>
  );
};
