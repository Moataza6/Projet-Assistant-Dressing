import { FormEvent, useState } from 'react';
import { Calendar as CalendarIcon, Luggage, Plus, Sparkles, Trash2 } from 'lucide-react';
import { CalendarEvent, Garment, HolidayItem, Occasion, Outfit } from '../types/dressing';
import { suggestOccasionForHoliday } from '../services/holidaysApi';
import { buildSmartPackingList } from '../ai/skills';
import { fetchWeather, isRainyWeatherCode, searchCityCoordinates } from '../services/weatherApi';

/**
 * Props (paramètres) reçus par la page Calendrier & Valises.
 */
interface CalendarTravelPageProps {
  events: CalendarEvent[];
  holidays: HolidayItem[];
  outfits: Outfit[];
  wardrobe: Garment[];
  onAddEvent: (ev: CalendarEvent) => void;
  onDeleteEvent: (id: string) => void;
}

/**
 * Structure du résultat généré par le planificateur de valise.
 */
interface PackingResult {
  cityLabel: string;
  avgTemp: number;
  hasRain: boolean;
  items: Garment[];
}

const OCCASIONS: Occasion[] = ['Travail', 'Week-end', 'Sport', 'Soirée', 'Voyage'];

/**
 * Composant `CalendarTravelPage` (déclaré avec une fonction classique `function`).
 * Permet de gérer les événements de l'agenda, de générer une valise adaptée à la météo
 * et de consulter les jours fériés 2026.
 */
export function CalendarTravelPage(props: CalendarTravelPageProps) {
  const { events, holidays, outfits, wardrobe, onAddEvent, onDeleteEvent } = props;

  // --- 1. ÉTATS DU FORMULAIRE D'ÉVÉNEMENT ---
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2026-12-10');
  const [occasion, setOccasion] = useState<Occasion>('Soirée');
  const [outfitId, setOutfitId] = useState<string>(outfits[0] ? outfits[0].id : '');

  // --- 2. ÉTATS DU PLANIFICATEUR DE VALISE ---
  const [destCity, setDestCity] = useState('Lyon');
  const [days, setDays] = useState(4);
  const [tripStyle, setTripStyle] = useState<Occasion>('Voyage');
  const [packingResult, setPackingResult] = useState<PackingResult | null>(null);
  const [packingLoading, setPackingLoading] = useState(false);

  // --- 3. FONCTIONS DE GESTION ---

  /**
   * Ajoute un nouvel événement au calendrier.
   */
  function handleAddEvent(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) {
      return;
    }

    onAddEvent({
      id: `ev-${Date.now()}`,
      title: title.trim(),
      date: date,
      occasion: occasion,
      outfitId: outfitId || undefined
    });
    setTitle('');
  }

  /**
   * Recherche la météo de la destination puis génère une valise capsule intelligente.
   */
  async function handlePlanTrip(event: FormEvent) {
    event.preventDefault();
    setPackingLoading(true);

    const coords = await searchCityCoordinates(destCity);
    const cityName = coords ? coords.name : destCity;
    const latitude = coords ? coords.latitude : 45.76;
    const longitude = coords ? coords.longitude : 4.83;

    const weather = await fetchWeather(cityName, latitude, longitude);
    const hasRain = isRainyWeatherCode(weather.weatherCode, weather.precipitation);
    const items = buildSmartPackingList(wardrobe, days, weather.temperature, hasRain, tripStyle);

    setPackingResult({
      cityLabel: weather.city,
      avgTemp: weather.temperature,
      hasRain: hasRain,
      items: items
    });
    setPackingLoading(false);
  }

  // On affiche les 9 premiers jours fériés pour garder la grille compacte
  const displayedHolidays = holidays.slice(0, 9);

  // --- 4. RENDU VISUEL (JSX) ---
  return (
    <div>
      <header style={{ marginBottom: 24 }}>
        <p className="caption">AGENDA &amp; ORGANISATION</p>
        <h1 className="h1">Calendrier, Jours fériés 2026 &amp; Valises</h1>
      </header>

      <div className="two-col-grid" style={{ alignItems: 'start', marginBottom: 32 }}>
        {/* Colonne 1 : Événements utilisateur */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CalendarIcon size={18} />
            <h2 className="h2">Mes événements &amp; tenues prévues</h2>
          </div>

          <form onSubmit={handleAddEvent} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input
              className="input-field"
              placeholder="Ex. Mariage, Réunion annuelle…"
              value={title}
              onChange={function (event) {
                setTitle(event.target.value);
              }}
              required
            />

            <div className="three-col-grid">
              <input
                type="date"
                className="input-field"
                value={date}
                onChange={function (event) {
                  setDate(event.target.value);
                }}
              />

              <select
                className="select-field"
                value={occasion}
                onChange={function (event) {
                  setOccasion(event.target.value as Occasion);
                }}
              >
                {OCCASIONS.map(function (occ) {
                  return (
                    <option key={occ} value={occ}>
                      {occ}
                    </option>
                  );
                })}
              </select>

              <select
                className="select-field"
                value={outfitId}
                onChange={function (event) {
                  setOutfitId(event.target.value);
                }}
              >
                <option value="">Tenue à choisir</option>
                {outfits.map(function (outfit) {
                  return (
                    <option key={outfit.id} value={outfit.id}>
                      {outfit.name}
                    </option>
                  );
                })}
              </select>
            </div>

            <button className="btn btn-primary btn-sm" type="submit">
              <Plus size={14} /> Ajouter au calendrier
            </button>
          </form>

          {/* Liste des événements enregistrés */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {events.map(function (ev) {
              const linkedOutfit = outfits.find(function (o) {
                return o.id === ev.outfitId;
              });
              const formattedDate = new Date(ev.date).toLocaleDateString('fr-FR');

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
                      {formattedDate} • {ev.occasion}
                      {linkedOutfit ? ` • Tenue : ${linkedOutfit.name}` : ''}
                    </div>
                  </div>

                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={function () {
                      onDeleteEvent(ev.id);
                    }}
                    aria-label="Supprimer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Colonne 2 : Planificateur de valises */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Luggage size={18} />
            <h2 className="h2">Planificateur de valise intelligent</h2>
          </div>
          <p className="caption">
            Calcule automatiquement les pièces à emporter selon le nombre de jours et la météo locale.
          </p>

          <form onSubmit={handlePlanTrip} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="three-col-grid">
              <div className="form-group">
                <label className="form-label">Destination</label>
                <input
                  className="input-field"
                  value={destCity}
                  onChange={function (event) {
                    setDestCity(event.target.value);
                  }}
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
                  onChange={function (event) {
                    setDays(Number(event.target.value));
                  }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Style du séjour</label>
                <select
                  className="select-field"
                  value={tripStyle}
                  onChange={function (event) {
                    setTripStyle(event.target.value as Occasion);
                  }}
                >
                  {OCCASIONS.map(function (occ) {
                    return (
                      <option key={occ} value={occ}>
                        {occ}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <button className="btn btn-primary" type="submit" disabled={packingLoading}>
              <Sparkles size={15} /> {packingLoading ? 'Analyse météo…' : 'Générer ma valise capsule'}
            </button>
          </form>

          {/* Résultat de la valise générée */}
          {packingResult && (
            <div className="ai-bubble" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <strong>
                  Valise pour {packingResult.cityLabel} ({days} jours)
                </strong>
                <p className="caption">
                  Météo locale : {packingResult.avgTemp}°C •{' '}
                  {packingResult.hasRain ? 'Pluie prévue (daim exclu)' : 'Temps sec'}
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {packingResult.items.map(function (garment) {
                  return (
                    <div
                      key={garment.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 13.5,
                        background: '#fff',
                        padding: '6px 10px',
                        borderRadius: 8
                      }}
                    >
                      <span>✓ {garment.name}</span>
                      <span className="caption">{garment.category}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Section bas de page : Jours fériés & ponts 2026 */}
      <section className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
            flexWrap: 'wrap',
            gap: 8
          }}
        >
          <div>
            <h2 className="h2">Jours fériés &amp; Ponts 2026 (API Nager.Date)</h2>
            <p className="caption">
              Anticipe les week-ends prolongés et soirées festives pour préparer vos tenues.
            </p>
          </div>
          <span className="badge">France • 2026</span>
        </div>

        <div className="three-col-grid">
          {displayedHolidays.map(function (holiday) {
            const suggestion = suggestOccasionForHoliday(holiday);
            const formattedHolidayDate = new Date(holiday.date).toLocaleDateString('fr-FR');
            return (
              <div
                key={holiday.date}
                style={{
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 12,
                  padding: 12
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span className="badge">{suggestion.label}</span>
                  <span className="caption">{formattedHolidayDate}</span>
                </div>
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{holiday.localName}</div>
                <p className="caption">{suggestion.reason}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
