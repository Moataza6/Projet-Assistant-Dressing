import React, { useState } from 'react';
import { CloudRain, MapPin, Search, Sun } from 'lucide-react';
import { Garment, WeatherData } from '../types/dressing';
import { isRainyWeatherCode, searchCityCoordinates } from '../services/weatherApi';

interface WeatherPageProps {
  weather: WeatherData;
  wardrobe: Garment[];
  onChangeCity: (city: string, lat: number, lon: number) => void;
}

export const WeatherPage: React.FC<WeatherPageProps> = ({ weather, wardrobe, onChangeCity }) => {
  const [cityInput, setCityInput] = useState('');
  const [searching, setSearching] = useState(false);

  const raining = isRainyWeatherCode(weather.weatherCode, weather.precipitation);
  const cold = weather.temperature < 12;

  const excludedGarments = wardrobe.filter((g) => raining && g.material === 'Daim');
  const recommendedGarments = wardrobe.filter(
    (g) => !(raining && g.material === 'Daim') && (!cold || g.warmthLevel >= 2 || g.category === 'Bas')
  );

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
        <form onSubmit={handleCitySearch} style={{ display: 'flex', gap: 8 }}>
          <input
            className="input-field"
            style={{ width: 220 }}
            placeholder="Changer de ville (ex. Nice)"
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
          />
          <button className="btn btn-primary" type="submit" disabled={searching}>
            <Search size={15} /> {searching ? '…' : 'Actualiser'}
          </button>
        </form>
      </header>

      <section className="weather-widget" style={{ marginBottom: 24 }}>
        <div>
          <span className="badge" style={{ marginBottom: 8 }}>
            <MapPin size={12} /> {weather.city} • Open-Meteo
          </span>
          <h2 className="h2">{weather.description}</h2>
          <p className="caption" style={{ marginTop: 4 }}>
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
          <p className="caption">Ressenti {weather.apparentTemperature}°C</p>
        </div>
      </section>

      {/* Prévisions sur plusieurs jours */}
      <section className="card" style={{ marginBottom: 24 }}>
        <h2 className="h2" style={{ marginBottom: 14 }}>Prévisions des prochains jours</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 12 }}>
          {weather.dailyForecast.map((d) => {
            const rainDay = d.precipitationSum > 0.2;
            return (
              <div key={d.date} style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 12, padding: 12, textAlign: 'center' }}>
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
      </section>

      {/* Pièces adaptées / exclues */}
      <div className="two-col-grid">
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
              {excludedGarments.map((g) => (
                <div key={g.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--bg-primary)', borderRadius: 10 }}>
                  <span style={{ fontSize: 14 }}>{g.name}</span>
                  <span className="badge badge-warm">Daim exclu (pluie)</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
