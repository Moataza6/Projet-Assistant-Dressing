import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bot,
  Calendar,
  CloudSun,
  Heart,
  Home,
  Palette,
  Shirt,
  Sparkles,
  User
} from 'lucide-react';
import {
  AISkill,
  AppPage,
  CalendarEvent,
  Garment,
  HolidayItem,
  Outfit,
  StoreProduct,
  UserProfile,
  WeatherData
} from './types/dressing';
import { INITIAL_EVENTS, INITIAL_GARMENTS, INITIAL_OUTFITS, INITIAL_PROFILE } from './data/initialData';
import { DEFAULT_AI_SKILLS } from './ai/skills';
import { fetchWeather } from './services/weatherApi';
import { fetchPublicHolidays } from './services/holidaysApi';
import { fetchStoreCatalog, filterNonDuplicateRecommendations } from './services/storeApi';
import { HomePage } from './pages/HomePage';
import { WardrobePage } from './pages/WardrobePage';
import { OutfitCreatorPage } from './pages/OutfitCreatorPage';
import { CalendarTravelPage } from './pages/CalendarTravelPage';
import { WeatherPage } from './pages/WeatherPage';
import { ColorsPage } from './pages/ColorsPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { StatsShoppingPage } from './pages/StatsShoppingPage';
import { ProfilePage } from './pages/ProfilePage';
import { AIAgentDrawer } from './components/AIAgentDrawer';

const STORAGE_KEY = 'dressing_numerique_state_v7';

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const App: React.FC = () => {
  const saved = useMemo(() => loadSavedState(), []);

  const [page, setPage] = useState<AppPage>('accueil');
  const [wardrobe, setWardrobe] = useState<Garment[]>(saved?.wardrobe ?? INITIAL_GARMENTS);
  const [outfits, setOutfits] = useState<Outfit[]>(saved?.outfits ?? INITIAL_OUTFITS);
  const [events, setEvents] = useState<CalendarEvent[]>(saved?.events ?? INITIAL_EVENTS);
  const [profile, setProfile] = useState<UserProfile>(saved?.profile ?? INITIAL_PROFILE);
  const [skills, setSkills] = useState<AISkill[]>(saved?.skills ?? DEFAULT_AI_SKILLS);

  const [weather, setWeather] = useState<WeatherData>({
    city: profile.city,
    temperature: 9,
    apparentTemperature: 7,
    humidity: 82,
    precipitation: 0.6,
    weatherCode: 61,
    description: 'Chargement météo…',
    dailyForecast: []
  });
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);
  const [storeProducts, setStoreProducts] = useState<StoreProduct[]>([]);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ wardrobe, outfits, events, profile, skills })
      );
    } catch {
      // ignore quota errors
    }
  }, [wardrobe, outfits, events, profile, skills]);

  useEffect(() => {
    fetchWeather(profile.city, profile.latitude, profile.longitude).then(setWeather);
  }, [profile.city, profile.latitude, profile.longitude]);

  useEffect(() => {
    fetchPublicHolidays(2026, 'FR').then(setHolidays);
    fetchStoreCatalog().then(setStoreProducts);
  }, []);

  const recommendations = useMemo(
    () => filterNonDuplicateRecommendations(storeProducts, wardrobe),
    [storeProducts, wardrobe]
  );

  const navItems: Array<{ id: AppPage; label: string; icon: React.ReactNode }> = [
    { id: 'accueil', label: 'Accueil', icon: <Home size={17} /> },
    { id: 'dressing', label: 'Mon Dressing', icon: <Shirt size={17} /> },
    { id: 'createur', label: 'Créateur & Essayage', icon: <Sparkles size={17} /> },
    { id: 'calendrier', label: 'Calendrier & Valises', icon: <Calendar size={17} /> },
    { id: 'meteo', label: 'Météo', icon: <CloudSun size={17} /> },
    { id: 'couleurs', label: 'Couleurs', icon: <Palette size={17} /> },
    { id: 'favoris', label: 'Favoris', icon: <Heart size={17} /> },
    { id: 'statistiques', label: 'Statistiques', icon: <BarChart3 size={17} /> },
    { id: 'profil', label: 'Profil', icon: <User size={17} /> }
  ];

  const handleToggleSkill = (id: string) => {
    setSkills((prev) => prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)));
  };

  const handleResetAll = () => {
    localStorage.removeItem(STORAGE_KEY);
    setWardrobe(INITIAL_GARMENTS);
    setOutfits(INITIAL_OUTFITS);
    setEvents(INITIAL_EVENTS);
    setProfile(INITIAL_PROFILE);
    setSkills(DEFAULT_AI_SKILLS);
    showToast('Données de démonstration réinitialisées');
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand" style={{ padding: '6px 14px 20px' }}>
          <h2 className="h2" style={{ letterSpacing: '-0.5px', lineHeight: 1.15 }}>
            Dressing
            <br />
            <span style={{ color: 'var(--accent-primary)' }}>Numérique</span>
          </h2>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'inherit', gap: 4 }}>
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${page === item.id ? 'active' : ''}`}
              onClick={() => setPage(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer" style={{ marginTop: 'auto', paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button
            type="button"
            onClick={() => setPage('profil')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 10px',
              borderRadius: 'var(--ds-radius-md)',
              border: '1px solid var(--ds-border-subtle)',
              background: 'var(--ds-bg-canvas)',
              cursor: 'pointer',
              textAlign: 'left',
              width: '100%'
            }}
          >
            <div className="ds-avatar">
              {profile.userPhotoUrl ? (
                <img src={profile.userPhotoUrl} alt={profile.name} />
              ) : (
                profile.name
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()
              )}
              <span className="ds-avatar-status" title="Profil actif" />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--ds-text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {profile.name}
              </div>
              <div className="caption">{profile.stylePreference} • {profile.city}</div>
            </div>
          </button>

          <button
            className="btn btn-primary"
            style={{ width: '100%' }}
            onClick={() => setAiDrawerOpen(true)}
          >
            <Bot size={16} /> Styliste IA
          </button>
        </div>
      </aside>

      <main className="main-content">
        {page === 'accueil' && (
          <HomePage
            profile={profile}
            weather={weather}
            wardrobe={wardrobe}
            outfits={outfits}
            events={events}
            holidays={holidays}
            recommendations={recommendations}
            onNavigate={setPage}
            onOpenAI={() => setAiDrawerOpen(true)}
            onSaveSuggestedOutfit={(title, garmentIds, occasion, reason) => {
              setOutfits((prev) => [
                {
                  id: `o-${Date.now()}`,
                  name: title,
                  garmentIds,
                  occasion,
                  isFavorite: true,
                  createdAt: new Date().toISOString().slice(0, 10),
                  weatherNote: reason,
                  aiGenerated: true
                },
                ...prev
              ]);
              showToast(`Tenue « ${title} » ajoutée aux favoris`);
            }}
          />
        )}

        {page === 'dressing' && (
          <WardrobePage
            wardrobe={wardrobe}
            onAdd={(g) => {
              setWardrobe((prev) => [g, ...prev]);
              showToast(`« ${g.name} » ajouté au dressing`);
            }}
            onUpdate={(g) => {
              setWardrobe((prev) => prev.map((x) => (x.id === g.id ? g : x)));
              showToast(`« ${g.name} » mis à jour`);
            }}
            onDelete={(id) => {
              setWardrobe((prev) => prev.filter((x) => x.id !== id));
              showToast('Pièce supprimée du dressing');
            }}
            onToggleFavorite={(id) =>
              setWardrobe((prev) =>
                prev.map((x) => (x.id === id ? { ...x, isFavorite: !x.isFavorite } : x))
              )
            }
            onIncrementWear={(id) =>
              setWardrobe((prev) =>
                prev.map((x) =>
                  x.id === id
                    ? { ...x, wearCount: x.wearCount + 1, lastWornDate: new Date().toISOString().slice(0, 10) }
                    : x
                )
              )
            }
          />
        )}

        {page === 'createur' && (
          <OutfitCreatorPage
            wardrobe={wardrobe}
            outfits={outfits}
            profile={profile}
            weather={weather}
            skills={skills}
            onSaveOutfit={(outfit) => {
              setOutfits((prev) => [outfit, ...prev]);
              showToast(`Tenue « ${outfit.name} » enregistrée`);
            }}
            onUpdateProfilePhoto={(userPhotoUrl) => {
              setProfile((prev) => ({ ...prev, userPhotoUrl }));
              showToast('Photo portrait mise à jour');
            }}
          />
        )}

        {page === 'calendrier' && (
          <CalendarTravelPage
            events={events}
            holidays={holidays}
            outfits={outfits}
            wardrobe={wardrobe}
            onAddEvent={(ev) => {
              setEvents((prev) => [...prev, ev]);
              showToast('Événement ajouté au calendrier');
            }}
            onDeleteEvent={(id) => setEvents((prev) => prev.filter((e) => e.id !== id))}
          />
        )}

        {page === 'meteo' && (
          <WeatherPage
            weather={weather}
            wardrobe={wardrobe}
            onChangeCity={(city, latitude, longitude) => {
              setProfile((prev) => ({ ...prev, city, latitude, longitude }));
              showToast(`Météo mise à jour pour ${city}`);
            }}
          />
        )}

        {page === 'couleurs' && <ColorsPage wardrobe={wardrobe} />}

        {page === 'favoris' && (
          <FavoritesPage
            wardrobe={wardrobe}
            outfits={outfits}
            onToggleGarmentFavorite={(id) =>
              setWardrobe((prev) =>
                prev.map((g) => (g.id === id ? { ...g, isFavorite: !g.isFavorite } : g))
              )
            }
            onToggleOutfitFavorite={(id) =>
              setOutfits((prev) =>
                prev.map((o) => (o.id === id ? { ...o, isFavorite: !o.isFavorite } : o))
              )
            }
            onDeleteOutfit={(id) => setOutfits((prev) => prev.filter((o) => o.id !== id))}
          />
        )}

        {page === 'statistiques' && (
          <StatsShoppingPage wardrobe={wardrobe} recommendations={recommendations} />
        )}

        {page === 'profil' && (
          <ProfilePage
            profile={profile}
            onSaveProfile={(p) => {
              setProfile(p);
              showToast('Profil sauvegardé');
            }}
            onResetAllData={handleResetAll}
          />
        )}
      </main>

      {!aiDrawerOpen && (
        <button
          className="btn btn-primary ai-fab"
          onClick={() => setAiDrawerOpen(true)}
        >
          <Bot size={18} /> Styliste IA
        </button>
      )}

      <AIAgentDrawer
        isOpen={aiDrawerOpen}
        onClose={() => setAiDrawerOpen(false)}
        skills={skills}
        onToggleSkill={handleToggleSkill}
        profile={profile}
        weather={weather}
        wardrobe={wardrobe}
      />

      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'var(--text-primary)',
            color: '#fff',
            padding: '10px 20px',
            borderRadius: 999,
            fontSize: 13.5,
            fontWeight: 500,
            boxShadow: 'var(--shadow-modal)',
            zIndex: 120
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
};

export default App;
