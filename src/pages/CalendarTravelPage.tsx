import React, { useState } from 'react';
import { Calendar as CalendarIcon, Luggage, Plus, Sparkles, Trash2 } from 'lucide-react';
import { CalendarEvent, Garment, HolidayItem, Occasion, Outfit } from '../types/dressing';
import { suggestOccasionForHoliday } from '../services/holidaysApi';
import { buildSmartPackingList } from '../ai/skills';
import { fetchWeather, isRainyWeatherCode, searchCityCoordinates } from '../services/weatherApi';

interface CalendarTravelPageProps {
  events: CalendarEvent[];
  holidays: HolidayItem[];
  outfits: Outfit[];
  wardrobe: Garment[];
  onAddEvent: (ev: CalendarEvent) => void;
  onDeleteEvent: (id: string) => void;
}

const OCCASIONS: Occasion[] = ['Travail', 'Week-end', 'Sport', 'Soirée', 'Voyage'];

export const CalendarTravelPage: React.FC<CalendarTravelPageProps> = ({
  events,
  holidays,
  outfits,
  wardrobe,
  onAddEvent,
  onDeleteEvent
}) => {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2026-12-10');
  const [occasion, setOccasion] = useState<Occasion>('Soirée');
  const [outfitId, setOutfitId] = useState<string>(outfits[0]?.id ?? '');

  // Planificateur de valises
  const [destCity, setDestCity] = useState('Lyon');
  const [days, setDays] = useState(4);
  const [tripStyle, setTripStyle] = useState<Occasion>('Voyage');
  const [packingResult, setPackingResult] = useState<{
    cityLabel: string;
    avgTemp: number;
    hasRain: boolean;
    items: Garment[];
  } | null>(null);
  const [packingLoading, setPackingLoading] = useState(false);

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddEvent({
      id: `ev-${Date.now()}`,
      title: title.trim(),
      date,
      occasion,
      outfitId: outfitId || undefined
    });
    setTitle('');
  };

  const handlePlanTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    setPackingLoading(true);
    const coords = await searchCityCoordinates(destCity);
    const weather = await fetchWeather(
      coords?.name ?? destCity,
      coords?.latitude ?? 45.76,
      coords?.longitude ?? 4.83
    );
    const hasRain = isRainyWeatherCode(weather.weatherCode, weather.precipitation);
    const items = buildSmartPackingList(wardrobe, days, weather.temperature, hasRain, tripStyle);
    setPackingResult({
      cityLabel: weather.city,
      avgTemp: weather.temperature,
      hasRain,
      items
    });
    setPackingLoading(false);
  };

  return (
    <div>
      <header style={{ marginBottom: 24 }}>
        <p className="caption">AGENDA & ORGANISATION</p>
        <h1 className="h1">Calendrier, Jours fériés 2026 & Valises</h1>
      </header>

      <div className="two-col-grid" style={{ alignItems: 'start', marginBottom: 32 }}>
        {/* Événements utilisateur */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CalendarIcon size={18} />
            <h2 className="h2">Mes événements & tenues prévues</h2>
          </div>

          <form onSubmit={handleAddEvent} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input
              className="input-field"
              placeholder="Ex. Mariage, Réunion annuelle…"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <div className="three-col-grid">
              <input
                type="date"
                className="input-field"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
              <select
                className="select-field"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value as Occasion)}
              >
                {OCCASIONS.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
              <select
                className="select-field"
                value={outfitId}
                onChange={(e) => setOutfitId(e.target.value)}
              >
                <option value="">Tenue à choisir</option>
                {outfits.map((o) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            </div>
            <button className="btn btn-primary btn-sm" type="submit">
              <Plus size={14} /> Ajouter au calendrier
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {events.map((ev) => {
              const outfit = outfits.find((o) => o.id === ev.outfitId);
              return (
                <div
                  key={ev.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 12px',
                    background: 'var(--bg-primary)',
                    borderRadius: 10,
                    border: '1px solid var(--border-subtle)'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{ev.title}</div>
                    <div className="caption">
                      {new Date(ev.date).toLocaleDateString('fr-FR')} • {ev.occasion}
                      {outfit ? ` • Tenue : ${outfit.name}` : ''}
                    </div>
                  </div>
                  <button className="btn btn-ghost btn-sm" onClick={() => onDeleteEvent(ev.id)} aria-label="Supprimer">
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Planificateur de Valises */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Luggage size={18} />
            <h2 className="h2">Planificateur de valise intelligent</h2>
          </div>
          <p className="caption">
            Calcule automatiquement les pièces à emporter selon le nombre de jours et la météo locale (Open-Meteo).
          </p>

          <form onSubmit={handlePlanTrip} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="three-col-grid">
              <div className="form-group">
                <label className="form-label">Destination</label>
                <input
                  className="input-field"
                  value={destCity}
                  onChange={(e) => setDestCity(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Nb de jours</label>
                <input
                  type="number"
                  min={1}
                  max={21}
                  className="input-field"
                  value={days}
                  onChange={(e) => setDays(Number(e.target.value))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Style du séjour</label>
                <select
                  className="select-field"
                  value={tripStyle}
                  onChange={(e) => setTripStyle(e.target.value as Occasion)}
                >
                  {OCCASIONS.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
            </div>
            <button className="btn btn-primary" type="submit" disabled={packingLoading}>
              <Sparkles size={15} /> {packingLoading ? 'Analyse météo…' : 'Générer ma valise capsule'}
            </button>
          </form>

          {packingResult && (
            <div className="ai-bubble" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <strong>Valise pour {packingResult.cityLabel} ({days} jours)</strong>
                <p className="caption">
                  Météo locale : {packingResult.avgTemp}°C • {packingResult.hasRain ? 'Pluie prévue (daim exclu)' : 'Temps sec'}
                </p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {packingResult.items.map((g) => (
                  <div key={g.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, background: '#fff', padding: '6px 10px', borderRadius: 8 }}>
                    <span>✓ {g.name}</span>
                    <span className="caption">{g.category}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Jours fériés & ponts Nager.Date 2026 */}
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h2 className="h2">Jours fériés & Ponts 2026 (API Nager.Date)</h2>
            <p className="caption">Anticipe les week-ends prolongés et soirées festives pour préparer vos tenues.</p>
          </div>
          <span className="badge">France • 2026</span>
        </div>

        <div className="three-col-grid">
          {holidays.slice(0, 9).map((h) => {
            const sug = suggestOccasionForHoliday(h);
            return (
              <div key={h.date} style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 12, padding: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span className="badge">{sug.label}</span>
                  <span className="caption">{new Date(h.date).toLocaleDateString('fr-FR')}</span>
                </div>
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{h.localName}</div>
                <p className="caption">{sug.reason}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
