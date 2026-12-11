import { FormEvent, useEffect, useState } from 'react';
import { CloudRain, MapPin, Search, Sun } from 'lucide-react';
import { Garment, WeatherData } from '../types/dressing';
import { isRainyWeatherCode, searchCityCoordinates, searchCitySuggestions } from '../services/weatherApi';
import { fetchCityPhoto } from '../services/wikimediaApi';

/**
 * Props (paramètres) reçus par la page Météo.
 */
interface WeatherPageProps {
  weather: WeatherData;
  wardrobe: Garment[];
  onChangeCity: (city: string, lat: number, lon: number) => void;
}

interface CitySuggestion {
  name: string;
  country?: string;
  latitude: number;
  longitude: number;
}

interface ExcludedGarment {
  garment: Garment;
  reason: string;
}

/**
 * Composant `WeatherPage` (déclaré avec une fonction classique `function`).
 * Affiche la météo actuelle, les prévisions sur plusieurs jours,
 * permet de changer de ville et liste les vêtements adaptés ou déconseillés.
 */
export function WeatherPage(props: WeatherPageProps) {
  const { weather, wardrobe, onChangeCity } = props;

  // --- 1. ÉTATS LOCAUX (useState) ---
  const [cityInput, setCityInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [cityPhotoUrl, setCityPhotoUrl] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<CitySuggestion[]>([]);

  // --- 2. EFFETS SECONDAIRES (useEffect) ---

  // Autocomplétion de la ville : attend 250ms après la saisie pour éviter trop d'appels API
  useEffect(
    function () {
      const trimmed = cityInput.trim();
      if (trimmed.length < 2) {
        setSuggestions([]);
        return;
      }

      const timer = setTimeout(async function () {
        const results = await searchCitySuggestions(trimmed);
        setSuggestions(results);
      }, 250);

      // Annule le minuteur précédent si l'utilisateur tape une nouvelle lettre avant 250ms
      return function () {
        clearTimeout(timer);
      };
    },
    [cityInput]
  );

  // Charge la photo de la ville affichée depuis Wikimedia
  useEffect(
    function () {
      let isActive = true;

      async function loadCityPhoto() {
        const url = await fetchCityPhoto(weather.city);
        if (isActive) {
          setCityPhotoUrl(url);
        }
      }

      loadCityPhoto();

      return function () {
        isActive = false;
      };
    },
    [weather.city]
  );

  // --- 3. ANALYSE MÉTÉO DU DRESSING ---
  const isRaining = isRainyWeatherCode(weather.weatherCode, weather.precipitation);
  const isCold = weather.temperature < 12;

  const excludedGarments: ExcludedGarment[] = [];
  const recommendedGarments: Garment[] = [];

  // On classe chaque vêtement : soit déconseillé avec une raison, soit recommandé
  for (const garment of wardrobe) {
    if (isRaining && garment.material === 'Daim') {
      excludedGarments.push({ garment: garment, reason: 'Daim exclu (pluie)' });
    } else if (isCold && garment.warmthLevel === 1 && garment.category !== 'Accessoires') {
      excludedGarments.push({ garment: garment, reason: 'Trop léger (< 12 °C)' });
    } else {
      recommendedGarments.push(garment);
    }
  }

  const topRecommendedGarments = recommendedGarments.slice(0, 6);

  const weatherCardBackground = cityPhotoUrl
    ? `linear-gradient(135deg, rgba(250, 247, 242, 0.88) 0%, rgba(239, 227, 206, 0.82) 100%), url(${cityPhotoUrl})`
    : 'linear-gradient(135deg, var(--ds-bg-surface) 0%, var(--ds-bg-elevated) 100%)';

  // --- 4. GESTIONNAIRES D'ÉVÉNEMENTS ---
  async function handleCitySearch(event: FormEvent) {
    event.preventDefault();
    if (!cityInput.trim()) {
      return;
    }

    setSearching(true);
    const coords = await searchCityCoordinates(cityInput.trim());
    if (coords) {
      onChangeCity(coords.name, coords.latitude, coords.longitude);
      setCityInput('');
    }
    setSearching(false);
  }

  // --- 5. RENDU VISUEL (JSX) ---
  return (
    <div>
      {/* En-tête + barre de recherche de ville */}
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          marginBottom: 24,
          flexWrap: 'wrap',
          gap: 12
        }}
      >
        <div>
          <p className="caption">PRÉVISIONS &amp; FILTRAGE DRESSING</p>
          <h1 className="h1">Météo — {weather.city}</h1>
        </div>

        <form onSubmit={handleCitySearch} style={{ display: 'flex', gap: 8, position: 'relative' }}>
          <div style={{ position: 'relative' }}>
            <input
              className="input-field"
              style={{ width: 240 }}
              placeholder="Changer de ville (ex. Nice)"
              value={cityInput}
              onChange={function (event) {
                setCityInput(event.target.value);
              }}
            />

            {/* Liste déroulante des suggestions de villes */}
            {suggestions.length > 0 && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  marginTop: 4,
                  background: '#FFFFFF',
                  border: '1px solid var(--ds-border-subtle)',
                  borderRadius: 10,
                  boxShadow: 'var(--ds-shadow-sm)',
                  zIndex: 30,
                  overflow: 'hidden'
                }}
              >
                {suggestions.map(function (suggestion, index) {
                  const isLast = index === suggestions.length - 1;
                  return (
                    <button
                      key={`${suggestion.name}-${index}`}
                      type="button"
                      onClick={function () {
                        onChangeCity(suggestion.name, suggestion.latitude, suggestion.longitude);
                        setCityInput('');
                        setSuggestions([]);
                      }}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '8px 12px',
                        border: 'none',
                        background: 'transparent',
                        cursor: 'pointer',
                        fontSize: 13.5,
                        borderBottom: isLast ? 'none' : '1px solid var(--ds-border-subtle)'
                      }}
                    >
                      <strong>{suggestion.name}</strong>
                      {suggestion.country && <span className="caption"> • {suggestion.country}</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button className="btn btn-primary" type="submit" disabled={searching}>
            <Search size={15} /> {searching ? '…' : 'Actualiser'}
          </button>
        </form>
      </header>

      {/* Carte météo principale avec photo de la ville en fond */}
      <section
        className="card"
        style={{
          position: 'relative',
          overflow: 'hidden',
          marginBottom: 24,
          backgroundImage: weatherCardBackground,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: 22
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <span className="badge" style={{ marginBottom: 8, background: 'rgba(255,255,255,0.85)' }}>
              <MapPin size={12} /> {weather.city}
            </span>
            <h2 className="h2">{weather.description}</h2>
            <p className="caption" style={{ marginTop: 4, color: 'var(--ds-text-primary)' }}>
              Précipitations actuelles : {weather.precipitation} mm • Humidité : {weather.humidity}%
            </p>

            {(isRaining || isCold) && (
              <p className="weather-alert" style={{ marginTop: 8 }}>
                ⚠️ Règles actives : {isRaining ? 'Exclusion du daim. ' : ''}
                {isCold ? 'Manteau et maille chaude recommandés (< 12 °C).' : ''}
              </p>
            )}
          </div>

          <div style={{ textAlign: 'right' }}>
            <div className="weather-temp">{weather.temperature}°C</div>
            <p className="caption" style={{ color: 'var(--ds-text-primary)' }}>
              Ressenti {weather.apparentTemperature}°C
            </p>
          </div>
        </div>

        {/* Prévisions des prochains jours */}
        <div style={{ borderTop: '1px solid rgba(59, 50, 44, 0.14)', paddingTop: 18 }}>
          <h3 className="h3" style={{ marginBottom: 12 }}>
            Prévisions des prochains jours
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 10 }}>
            {weather.dailyForecast.map(function (day) {
              const isRainDay = day.precipitationSum > 0.2;
              const formattedDay = new Date(day.date).toLocaleDateString('fr-FR', {
                weekday: 'short',
                day: 'numeric',
                month: 'short'
              });

              return (
                <div
                  key={day.date}
                  style={{
                    background: 'rgba(250, 247, 242, 0.88)',
                    backdropFilter: 'blur(4px)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 12,
                    padding: 10,
                    textAlign: 'center'
                  }}
                >
                  <div className="caption" style={{ marginBottom: 6 }}>
                    {formattedDay}
                  </div>
                  <div style={{ margin: '6px 0', color: isRainDay ? 'var(--accent-warm)' : 'var(--accent-primary)' }}>
                    {isRainDay ? (
                      <CloudRain size={20} style={{ margin: '0 auto' }} />
                    ) : (
                      <Sun size={20} style={{ margin: '0 auto' }} />
                    )}
                  </div>
                  <div style={{ fontWeight: 600 }}>
                    {day.tempMax}° / {day.tempMin}°
                  </div>
                  <div className="caption">{day.precipitationSum} mm</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Deux colonnes : pièces recommandées vs pièces déconseillées */}
      <div className="two-col-grid" style={{ alignItems: 'start' }}>
        <section className="card">
          <h3 className="h3" style={{ marginBottom: 10 }}>
            Pièces recommandées aujourd’hui ({recommendedGarments.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {topRecommendedGarments.map(function (garment) {
              return (
                <div
                  key={garment.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    background: 'var(--bg-primary)',
                    borderRadius: 10
                  }}
                >
                  <span style={{ fontSize: 14 }}>{garment.name}</span>
                  <span className="badge">{garment.waterproof ? 'Imperméable' : garment.material}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card">
          <h3 className="h3" style={{ marginBottom: 10 }}>
            Pièces déconseillées aujourd’hui ({excludedGarments.length})
          </h3>
          {excludedGarments.length === 0 ? (
            <p className="caption">Aucune pièce exclue par la météo actuelle.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {excludedGarments.map(function (entry) {
                return (
                  <div
                    key={entry.garment.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      background: 'var(--bg-primary)',
                      borderRadius: 10
                    }}
                  >
                    <span style={{ fontSize: 14 }}>{entry.garment.name}</span>
                    <span className="badge badge-warm">{entry.reason}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
