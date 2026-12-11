import { ReactNode, useEffect, useState } from 'react';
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

/**
 * Clé utilisée pour sauvegarder les données de l'utilisateur dans le navigateur (`localStorage`).
 */
const STORAGE_KEY = 'dressing_numerique_state_v7';

interface NavItem {
  id: AppPage;
  label: string;
  icon: ReactNode;
}

/**
 * Lit les données sauvegardées dans `localStorage` au démarrage de l'application.
 * Retourne `null` si rien n'est encore enregistré ou si les données sont invalides.
 */
function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Composant principal `App` (déclaré avec une fonction classique `function`).
 * Il contient l'état global de l'application (dressing, tenues, agenda, profil, météo)
 * et affiche le menu latéral ainsi que la page active.
 */
export function App() {
  // On charge les données sauvegardées une seule fois au démarrage
  const savedState = loadSavedState();

  // --- 1. ÉTATS GLOBAUX DE L'APPLICATION (useState) ---
  const [page, setPage] = useState<AppPage>('accueil');
  const [wardrobe, setWardrobe] = useState<Garment[]>(
    savedState && savedState.wardrobe ? savedState.wardrobe : INITIAL_GARMENTS
  );
  const [outfits, setOutfits] = useState<Outfit[]>(
    savedState && savedState.outfits ? savedState.outfits : INITIAL_OUTFITS
  );
  const [events, setEvents] = useState<CalendarEvent[]>(
    savedState && savedState.events ? savedState.events : INITIAL_EVENTS
  );
  const [profile, setProfile] = useState<UserProfile>(
    savedState && savedState.profile ? savedState.profile : INITIAL_PROFILE
  );
  const [skills, setSkills] = useState<AISkill[]>(
    savedState && savedState.skills ? savedState.skills : DEFAULT_AI_SKILLS
  );

  // Données chargées depuis les API externes (météo, jours fériés, boutique)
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

  // État d'ouverture du tiroir Agent IA et message temporaire (toast)
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  /**
   * Affiche une petite notification en bas de l'écran pendant 2,8 secondes.
   */
  function showToast(message: string) {
    setToast(message);
    setTimeout(function () {
      setToast(null);
    }, 2800);
  }

  // --- 2. EFFETS SECONDAIRES (useEffect) ---

  // Sauvegarde automatique dans `localStorage` dès qu'une donnée importante change
  useEffect(
    function () {
      try {
        const dataToSave = {
          wardrobe: wardrobe,
          outfits: outfits,
          events: events,
          profile: profile,
          skills: skills
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
      } catch {
        // On ignore l'erreur si le stockage du navigateur est plein
      }
    },
    [wardrobe, outfits, events, profile, skills]
  );

  // Met à jour la météo lorsque la ville ou les coordonnées du profil changent
  useEffect(
    function () {
      async function loadWeather() {
        const freshWeather = await fetchWeather(profile.city, profile.latitude, profile.longitude);
        setWeather(freshWeather);
      }
      loadWeather();
    },
    [profile.city, profile.latitude, profile.longitude]
  );

  // Charge les jours fériés 2026 et le catalogue boutique une seule fois au lancement (`[]`)
  useEffect(function () {
    async function loadInitialExternalData() {
      const holidayList = await fetchPublicHolidays(2026, 'FR');
      setHolidays(holidayList);

      const catalog = await fetchStoreCatalog();
      setStoreProducts(catalog);
    }
    loadInitialExternalData();
  }, []);

  // --- 3. DONNÉES PRÉPARÉES POUR L'AFFICHAGE ---

  // Produits recommandés qui ne font pas doublon avec le dressing actuel
  const recommendations = filterNonDuplicateRecommendations(storeProducts, wardrobe);

  // Éléments du menu de navigation latéral
  const navItems: NavItem[] = [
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

  // Initiales affichées si l'utilisateur n'a pas encore de photo de profil
  const nameWords = profile.name.split(' ');
  let userInitials = '';
  for (const word of nameWords) {
    if (word.length > 0) {
      userInitials = userInitials + word[0];
    }
  }
  userInitials = userInitials.slice(0, 2).toUpperCase();

  // --- 4. FONCTIONS DE GESTION DES DONNÉES ---

  function handleOpenAI() {
    setAiDrawerOpen(true);
  }

  function handleCloseAI() {
    setAiDrawerOpen(false);
  }

  function handleToggleSkill(skillId: string) {
    setSkills(function (previousSkills) {
      return previousSkills.map(function (skill) {
        if (skill.id === skillId) {
          return { ...skill, enabled: !skill.enabled };
        }
        return skill;
      });
    });
  }

  function handleResetAll() {
    localStorage.removeItem(STORAGE_KEY);
    setWardrobe(INITIAL_GARMENTS);
    setOutfits(INITIAL_OUTFITS);
    setEvents(INITIAL_EVENTS);
    setProfile(INITIAL_PROFILE);
    setSkills(DEFAULT_AI_SKILLS);
    showToast('Données de démonstration réinitialisées');
  }

  // Gestion des vêtements du dressing
  function handleAddGarment(newGarment: Garment) {
    setWardrobe(function (previousWardrobe) {
      return [newGarment, ...previousWardrobe];
    });
    showToast(`« ${newGarment.name} » ajouté au dressing`);
  }

  function handleUpdateGarment(updatedGarment: Garment) {
    setWardrobe(function (previousWardrobe) {
      return previousWardrobe.map(function (garment) {
        if (garment.id === updatedGarment.id) {
          return updatedGarment;
        }
        return garment;
      });
    });
    showToast(`« ${updatedGarment.name} » mis à jour`);
  }

  function handleDeleteGarment(garmentId: string) {
    setWardrobe(function (previousWardrobe) {
      return previousWardrobe.filter(function (garment) {
        return garment.id !== garmentId;
      });
    });
    showToast('Pièce supprimée du dressing');
  }

  function handleToggleGarmentFavorite(garmentId: string) {
    setWardrobe(function (previousWardrobe) {
      return previousWardrobe.map(function (garment) {
        if (garment.id === garmentId) {
          return { ...garment, isFavorite: !garment.isFavorite };
        }
        return garment;
      });
    });
  }

  function handleIncrementWear(garmentId: string) {
    const todayIso = new Date().toISOString().slice(0, 10);
    setWardrobe(function (previousWardrobe) {
      return previousWardrobe.map(function (garment) {
        if (garment.id === garmentId) {
          return {
            ...garment,
            wearCount: garment.wearCount + 1,
            lastWornDate: todayIso
          };
        }
        return garment;
      });
    });
  }

  // Gestion des tenues
  function handleSaveSuggestedOutfit(
    title: string,
    garmentIds: string[],
    occasion: Outfit['occasion'],
    reason: string
  ) {
    const newOutfit: Outfit = {
      id: `o-${Date.now()}`,
      name: title,
      garmentIds: garmentIds,
      occasion: occasion,
      isFavorite: true,
      createdAt: new Date().toISOString().slice(0, 10),
      weatherNote: reason,
      aiGenerated: true
    };

    setOutfits(function (previousOutfits) {
      return [newOutfit, ...previousOutfits];
    });
    showToast(`Tenue « ${title} » ajoutée aux favoris`);
  }

  function handleSaveOutfit(outfit: Outfit) {
    setOutfits(function (previousOutfits) {
      return [outfit, ...previousOutfits];
    });
    showToast(`Tenue « ${outfit.name} » enregistrée`);
  }

  function handleToggleOutfitFavorite(outfitId: string) {
    setOutfits(function (previousOutfits) {
      return previousOutfits.map(function (outfit) {
        if (outfit.id === outfitId) {
          return { ...outfit, isFavorite: !outfit.isFavorite };
        }
        return outfit;
      });
    });
  }

  function handleDeleteOutfit(outfitId: string) {
    setOutfits(function (previousOutfits) {
      return previousOutfits.filter(function (outfit) {
        return outfit.id !== outfitId;
      });
    });
  }

  // Gestion des événements du calendrier
  function handleAddEvent(newEvent: CalendarEvent) {
    setEvents(function (previousEvents) {
      return [...previousEvents, newEvent];
    });
    showToast('Événement ajouté au calendrier');
  }

  function handleDeleteEvent(eventId: string) {
    setEvents(function (previousEvents) {
      return previousEvents.filter(function (ev) {
        return ev.id !== eventId;
      });
    });
  }

  // Gestion du profil et de la ville météo
  function handleUpdateProfilePhoto(userPhotoUrl: string) {
    setProfile(function (previousProfile) {
      return { ...previousProfile, userPhotoUrl: userPhotoUrl };
    });
    showToast('Photo portrait mise à jour');
  }

  function handleChangeCity(city: string, latitude: number, longitude: number) {
    setProfile(function (previousProfile) {
      return { ...previousProfile, city: city, latitude: latitude, longitude: longitude };
    });
    showToast(`Météo mise à jour pour ${city}`);
  }

  function handleSaveProfile(updatedProfile: UserProfile) {
    setProfile(updatedProfile);
    showToast('Profil sauvegardé');
  }

  // --- 5. RENDU VISUEL (JSX) ---
  return (
    <div className="app-layout">
      {/* Barre latérale de navigation */}
      <aside className="sidebar">
        <div className="sidebar-brand" style={{ padding: '6px 14px 20px' }}>
          <h2 className="h2" style={{ letterSpacing: '-0.5px', lineHeight: 1.15 }}>
            Dressing
            <br />
            <span style={{ color: 'var(--accent-primary)' }}>Numérique</span>
          </h2>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'inherit', gap: 4 }}>
          {navItems.map(function (item) {
            const isActive = page === item.id;
            return (
              <button
                key={item.id}
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={function () {
                  setPage(item.id);
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Pied de barre latérale : accès rapide au profil et bouton Agent IA */}
        <div
          className="sidebar-footer"
          style={{ marginTop: 'auto', paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <button
            type="button"
            onClick={function () {
              setPage('profil');
            }}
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
                userInitials
              )}
              <span className="ds-avatar-status" title="Profil actif" />
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontWeight: 600,
                  fontSize: 13.5,
                  color: 'var(--ds-text-primary)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
              >
                {profile.name}
              </div>
              <div className="caption">
                {profile.stylePreference} • {profile.city}
              </div>
            </div>
          </button>

          <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleOpenAI}>
            <Bot size={16} /> Styliste IA
          </button>
        </div>
      </aside>

      {/* Contenu principal : affiche uniquement la page correspondant à `page` */}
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
            onOpenAI={handleOpenAI}
            onSaveSuggestedOutfit={handleSaveSuggestedOutfit}
          />
        )}

        {page === 'dressing' && (
          <WardrobePage
            wardrobe={wardrobe}
            onAdd={handleAddGarment}
            onUpdate={handleUpdateGarment}
            onDelete={handleDeleteGarment}
            onToggleFavorite={handleToggleGarmentFavorite}
            onIncrementWear={handleIncrementWear}
          />
        )}

        {page === 'createur' && (
          <OutfitCreatorPage
            wardrobe={wardrobe}
            outfits={outfits}
            profile={profile}
            weather={weather}
            skills={skills}
            onSaveOutfit={handleSaveOutfit}
            onUpdateProfilePhoto={handleUpdateProfilePhoto}
          />
        )}

        {page === 'calendrier' && (
          <CalendarTravelPage
            events={events}
            holidays={holidays}
            outfits={outfits}
            wardrobe={wardrobe}
            onAddEvent={handleAddEvent}
            onDeleteEvent={handleDeleteEvent}
          />
        )}

        {page === 'meteo' && (
          <WeatherPage weather={weather} wardrobe={wardrobe} onChangeCity={handleChangeCity} />
        )}

        {page === 'couleurs' && <ColorsPage wardrobe={wardrobe} />}

        {page === 'favoris' && (
          <FavoritesPage
            wardrobe={wardrobe}
            outfits={outfits}
            onToggleGarmentFavorite={handleToggleGarmentFavorite}
            onToggleOutfitFavorite={handleToggleOutfitFavorite}
            onDeleteOutfit={handleDeleteOutfit}
          />
        )}

        {page === 'statistiques' && (
          <StatsShoppingPage wardrobe={wardrobe} recommendations={recommendations} />
        )}

        {page === 'profil' && (
          <ProfilePage
            profile={profile}
            onSaveProfile={handleSaveProfile}
            onResetAllData={handleResetAll}
          />
        )}
      </main>

      {/* Bouton flottant pour ouvrir l'Agent IA (visible quand le tiroir est fermé) */}
      {!aiDrawerOpen && (
        <button className="btn btn-primary ai-fab" onClick={handleOpenAI}>
          <Bot size={18} /> Styliste IA
        </button>
      )}

      {/* Tiroir latéral de l'Agent Styliste IA */}
      <AIAgentDrawer
        isOpen={aiDrawerOpen}
        onClose={handleCloseAI}
        skills={skills}
        onToggleSkill={handleToggleSkill}
        profile={profile}
        weather={weather}
        wardrobe={wardrobe}
      />

      {/* Notification temporaire (toast) */}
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
}

export default App;
