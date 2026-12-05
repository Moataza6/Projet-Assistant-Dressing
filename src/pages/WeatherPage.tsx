import React, { useEffect, useState } from 'react';
import { CloudRain, MapPin, Search, Sun } from 'lucide-react';
import { Garment, WeatherData } from '../types/dressing';
import { isRainyWeatherCode, searchCityCoordinates, searchCitySuggestions } from '../services/weatherApi';
import { fetchCityPhoto } from '../services/wikimediaApi';

interface WeatherPageProps {
  weather: WeatherData;
  wardrobe: Garment[];
  onChangeCity: (city: string, lat: number, lon: number) => void;
}

export const WeatherPage: React.FC<WeatherPageProps> = ({ weather, wardrobe, onChangeCity }) => {
  const [cityInput, setCityInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [cityPhotoUrl, setCityPhotoUrl] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<
    Array<{ name: string; country?: string; latitude: number; longitude: number }>
  >([]);

  useEffect(() => {
    const trimmed = cityInput.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      searchCitySuggestions(trimmed).then(setSuggestions);
    }, 250);
    return () => clearTimeout(timer);
  }, [cityInput]);

  useEffect(() => {
    let active = true;
    fetchCityPhoto(weather.city).then((url) => {
      if (active) setCityPhotoUrl(url);
    });
    return () => {
      active = false;
    };
  }, [weather.city]);

  const raining = isRainyWeatherCode(weather.weatherCode, weather.precipitation);
  const cold = weather.temperature < 12;

  const excludedGarments = wardrobe
    .map((g) => {
      if (raining && g.material === 'Daim') {
        return { garment: g, reason: 'Daim exclu (pluie)' };
      }
      if (cold && g.warmthLevel === 1 && g.category !== 'Accessoires') {
        return { garment: g, reason: 'Trop léger (< 12 °C)' };
      }
      return null;
    })
    .filter((x): x is { garment: Garment; reason: string } => Boolean(x));

  const excludedIds = new Set(excludedGarments.map((x) => x.garment.id));
  const recommendedGarments = wardrobe.filter((g) => !excludedIds.has(g.id));

  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cityInput.trim()) return;
    setSearching(true);
    const coords = await searchCityCoordinates(cityInput.trim());
    if (coords) {
      onChangeCity(coords.name, coords.latitude, coords.longitude);
      setCityInput('');
    }
    setSearching(false);
  };

  return (
    <div>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <p className="caption">PRÉVISIONS & FILTRAGE DRESSING</p>
          <h1 className="h1">Météo — {weather.city}</h1>
        </div>
        <form onSubmit={handleCitySearch} style={{ display: 'flex', gap: 8, position: 'relative' }}>
          <div style={{ position: 'relative' }}>
            <input
              className="input-field"
              style={{ width: 240 }}
              placeholder="Changer de ville (ex. Nice)"
              value={cityInput}
              onChange={(e) => setCityInput(e.target.value)}
            />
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
                {suggestions.map((s, idx) => (
                  <button
                    key={`${s.name}-${idx}`}
                    type="button"
                    onClick={() => {
                      onChangeCity(s.name, s.latitude, s.longitude);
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
                      borderBottom: idx < suggestions.length - 1 ? '1px solid var(--ds-border-subtle)' : 'none'
                    }}
                  >
                    <strong>{s.name}</strong>
                    {s.country && <span className="caption"> • {s.country}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button className="btn btn-primary" type="submit" disabled={searching}>
            <Search size={15} /> {searching ? '…' : 'Actualiser'}
          </button>
        </form>
      </header>

      {/* Carte unique Météo + Prévisions avec photo de la ville en arrière-plan (Wikimedia) */}
      <section
        className="card"
        style={{
          position: 'relative',
          overflow: 'hidden',
          marginBottom: 24,
          backgroundImage: cityPhotoUrl
            ? `linear-gradient(135deg, rgba(250, 247, 242, 0.88) 0%, rgba(239, 227, 206, 0.82) 100%), url(${cityPhotoUrl})`
            : 'linear-gradient(135deg, var(--ds-bg-surface) 0%, var(--ds-bg-elevated) 100%)',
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
            {(raining || cold) && (
              <p className="weather-alert" style={{ marginTop: 8 }}>
                ⚠️ Règles actives : {raining ? 'Exclusion du daim. ' : ''}
                {cold ? 'Manteau et maille chaude recommandés (< 12 °C).' : ''}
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

        <div style={{ borderTop: '1px solid rgba(59, 50, 44, 0.14)', paddingTop: 18 }}>
          <h3 className="h3" style={{ marginBottom: 12 }}>Prévisions des prochains jours</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 10 }}>
            {weather.dailyForecast.map((d) => {
              const rainDay = d.precipitationSum > 0.2;
              return (
                <div
                  key={d.date}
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
                    {new Date(d.date).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}
                  </div>
                  <div style={{ margin: '6px 0', color: rainDay ? 'var(--accent-warm)' : 'var(--accent-primary)' }}>
                    {rainDay ? <CloudRain size={20} style={{ margin: '0 auto' }} /> : <Sun size={20} style={{ margin: '0 auto' }} />}
                  </div>
                  <div style={{ fontWeight: 600 }}>{d.tempMax}° / {d.tempMin}°</div>
                  <div className="caption">{d.precipitationSum} mm</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pièces adaptées / exclues */}
      <div className="two-col-grid" style={{ alignItems: 'start' }}>
        <section className="card">
          <h3 className="h3" style={{ marginBottom: 10 }}>
            Pièces recommandées aujourd’hui ({recommendedGarments.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {recommendedGarments.slice(0, 6).map((g) => (
              <div key={g.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--bg-primary)', borderRadius: 10 }}>
                <span style={{ fontSize: 14 }}>{g.name}</span>
                <span className="badge">{g.waterproof ? 'Imperméable' : g.material}</span>
              </div>
            ))}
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
              {excludedGarments.map(({ garment, reason }) => (
                <div key={garment.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--bg-primary)', borderRadius: 10 }}>
                  <span style={{ fontSize: 14 }}>{garment.name}</span>
                  <span className="badge badge-warm">{reason}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
