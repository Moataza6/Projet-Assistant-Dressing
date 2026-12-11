import { MouseEvent, useRef, useState, WheelEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  LayoutGrid,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Tag,
  Trash2
} from 'lucide-react';
import { Garment, GarmentCategory } from '../types/dressing';
import { GarmentModal } from '../components/GarmentModal';
import { getUnusedGarmentsForResale } from '../ai/skills';

/**
 * Props (paramètres) reçus par la page Mon Dressing.
 */
interface WardrobePageProps {
  wardrobe: Garment[];
  onAdd: (g: Garment) => void;
  onUpdate: (g: Garment) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onIncrementWear: (id: string) => void;
}

type FilterOption = 'Tout' | GarmentCategory | 'À vendre';

const FILTERS: FilterOption[] = [
  'Tout',
  'Hauts',
  'Bas',
  'Manteaux',
  'Chaussures',
  'Robes & Ensembles',
  'Accessoires',
  'À vendre'
];

const GENDER_TABS: Array<'Femme' | 'Homme' | 'Tout'> = ['Femme', 'Homme', 'Tout'];

/**
 * Composant `WardrobePage` (déclaré avec une fonction classique `function`).
 * Affiche le dressing complet avec filtres par genre, catégorie, recherche,
 * mode carrousel ou grille, et fenêtre d'ajout/modification.
 */
export function WardrobePage(props: WardrobePageProps) {
  const { wardrobe, onAdd, onUpdate, onDelete, onToggleFavorite, onIncrementWear } = props;

  // --- 1. ÉTATS LOCAUX (useState) ---
  const [genderTab, setGenderTab] = useState<'Femme' | 'Homme' | 'Tout'>('Femme');
  const [viewMode, setViewMode] = useState<'carousel' | 'grid'>('carousel');
  const [activeFilter, setActiveFilter] = useState<FilterOption>('Tout');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Garment | null>(null);

  // Référence vers le conteneur du carrousel pour le faire défiler avec les flèches ou la souris
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef<{ isDown: boolean; startX: number; scrollLeft: number }>({
    isDown: false,
    startX: 0,
    scrollLeft: 0
  });

  // --- 2. FILTRAGE DES VÊTEMENTS ---

  // Liste des identifiants des vêtements peu portés (proposés à la revente)
  const unusedGarments = getUnusedGarmentsForResale(wardrobe);
  const unusedIds: string[] = [];
  for (const garment of unusedGarments) {
    unusedIds.push(garment.id);
  }

  // Filtrage étape par étape selon le genre, la catégorie/revente et le texte recherché
  const filteredGarments = wardrobe.filter(function (garment) {
    const garmentGender = garment.gender || 'Femme';

    if (genderTab === 'Femme' && garmentGender !== 'Femme' && garmentGender !== 'Mixte') {
      return false;
    }
    if (genderTab === 'Homme' && garmentGender !== 'Homme' && garmentGender !== 'Mixte') {
      return false;
    }
    if (activeFilter === 'À vendre' && !unusedIds.includes(garment.id)) {
      return false;
    }
    if (activeFilter !== 'Tout' && activeFilter !== 'À vendre' && garment.category !== activeFilter) {
      return false;
    }

    if (search.trim()) {
      const query = search.toLowerCase();
      const matchName = garment.name.toLowerCase().includes(query);
      const matchMaterial = garment.material.toLowerCase().includes(query);
      const matchColor = garment.colorName.toLowerCase().includes(query);
      return matchName || matchMaterial || matchColor;
    }

    return true;
  });

  // Titre dynamique selon l'onglet Femme / Homme / Tout
  let pageTitle = `Mon Dressing (${filteredGarments.length} pièces)`;
  if (genderTab === 'Femme') {
    pageTitle = `Dressing Femme (${filteredGarments.length})`;
  } else if (genderTab === 'Homme') {
    pageTitle = `Dressing Homme (${filteredGarments.length})`;
  }

  // --- 3. GESTION DU CARROUSEL ET DE LA MODALE ---

  function scrollCarousel(direction: 'left' | 'right') {
    if (!carouselRef.current) {
      return;
    }
    const offset = direction === 'left' ? -540 : 540;
    carouselRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  }

  function handleWheelScroll(event: WheelEvent<HTMLDivElement>) {
    if (viewMode !== 'carousel' || !carouselRef.current) {
      return;
    }
    const element = carouselRef.current;
    if (element.scrollWidth <= element.clientWidth) {
      return;
    }
    if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
      event.preventDefault();
      element.scrollLeft = element.scrollLeft + event.deltaY;
    }
  }

  function handleMouseDown(event: MouseEvent<HTMLDivElement>) {
    if (viewMode !== 'carousel' || !carouselRef.current) {
      return;
    }
    dragState.current = {
      isDown: true,
      startX: event.pageX - carouselRef.current.offsetLeft,
      scrollLeft: carouselRef.current.scrollLeft
    };
  }

  function handleMouseMove(event: MouseEvent<HTMLDivElement>) {
    if (!dragState.current.isDown || !carouselRef.current) {
      return;
    }
    event.preventDefault();
    const x = event.pageX - carouselRef.current.offsetLeft;
    const walk = (x - dragState.current.startX) * 1.3;
    carouselRef.current.scrollLeft = dragState.current.scrollLeft - walk;
  }

  function stopDragging() {
    dragState.current.isDown = false;
  }

  function handleOpenNewGarmentModal() {
    setEditing(null);
    setModalOpen(true);
  }

  function handleCloseModal() {
    setModalOpen(false);
  }

  function handleSaveGarment(savedGarment: Garment) {
    if (editing) {
      onUpdate(savedGarment);
    } else {
      onAdd(savedGarment);
    }
    setModalOpen(false);
  }

  // --- 4. RENDU VISUEL (JSX) ---
  return (
    <div>
      {/* En-tête : titre, choix Femme/Homme/Tout et bouton Ajouter */}
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 20,
          flexWrap: 'wrap',
          gap: 12
        }}
      >
        <div>
          <p className="caption">GESTION DU GARDE-ROBE</p>
          <h1 className="h1">{pageTitle}</h1>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="ds-segmented" role="tablist" aria-label="Choix du dressing">
            {GENDER_TABS.map(function (tab) {
              const isSelected = genderTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  className={`ds-segmented-btn ${isSelected ? 'active' : ''}`}
                  onClick={function () {
                    setGenderTab(tab);
                  }}
                >
                  {tab === 'Tout' ? 'Tout voir' : `Dressing ${tab}`}
                </button>
              );
            })}
          </div>

          <button className="btn btn-primary" onClick={handleOpenNewGarmentModal}>
            <Plus size={16} /> Ajouter un vêtement
          </button>
        </div>
      </header>

      {/* Bandeau d'alerte Revente si des vêtements sont peu portés */}
      {unusedIds.length > 0 && (
        <div
          className="ai-bubble"
          style={{
            marginBottom: 20,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12
          }}
        >
          <div>
            <strong>🏷️ Suggestion Revente :</strong> {unusedIds.length} pièce(s) n’ont presque pas été portées (≤ 3 fois). Mettez-les en vente pour alléger votre dressing.
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={function () {
              setActiveFilter('À vendre');
            }}
          >
            Voir les pièces à vendre
          </button>
        </div>
      )}

      {/* Barre de filtres, champ de recherche et choix Carrousel / Grille */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          marginBottom: 20,
          flexWrap: 'wrap'
        }}
      >
        <div className="tabs">
          {FILTERS.map(function (filter) {
            const isSelected = activeFilter === filter;
            return (
              <button
                key={filter}
                className={`tab-pill ${isSelected ? 'active' : ''}`}
                onClick={function () {
                  setActiveFilter(filter);
                }}
              >
                {filter}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', minWidth: 210 }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: 13, color: 'var(--text-secondary)' }} />
            <input
              className="input-field"
              style={{ paddingLeft: 36 }}
              placeholder="Rechercher matière, couleur…"
              value={search}
              onChange={function (event) {
                setSearch(event.target.value);
              }}
            />
          </div>

          <div className="ds-segmented" aria-label="Mode d'affichage">
            <button
              type="button"
              className={`ds-segmented-btn ${viewMode === 'carousel' ? 'active' : ''}`}
              onClick={function () {
                setViewMode('carousel');
              }}
              title="Faire défiler"
            >
              <SlidersHorizontal size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              Défiler
            </button>
            <button
              type="button"
              className={`ds-segmented-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={function () {
                setViewMode('grid');
              }}
              title="Vue grille"
            >
              <LayoutGrid size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              Grille
            </button>
          </div>
        </div>
      </div>

      {/* Flèches de navigation en mode Carrousel */}
      {viewMode === 'carousel' && filteredGarments.length > 0 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span className="caption">
            Faites défiler horizontalement ou utilisez les flèches pour parcourir vos vêtements
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="ds-icon-button"
              onClick={function () {
                scrollCarousel('left');
              }}
              aria-label="Défiler à gauche"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="ds-icon-button"
              onClick={function () {
                scrollCarousel('right');
              }}
              aria-label="Défiler à droite"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}

      {/* Liste des vêtements (ou message si aucun résultat) */}
      {filteredGarments.length === 0 ? (
        <div className="card">
          <p className="caption">Aucune pièce ne correspond à ces critères dans ce dressing.</p>
        </div>
      ) : (
        <div
          ref={carouselRef}
          className={viewMode === 'carousel' ? 'wardrobe-carousel' : 'wardrobe-grid'}
          onWheel={handleWheelScroll}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={stopDragging}
          onMouseLeave={stopDragging}
          style={viewMode === 'carousel' ? { cursor: 'grab', userSelect: 'none' } : undefined}
        >
          {filteredGarments.map(function (garment) {
            const isUnused = unusedIds.includes(garment.id);
            const resalePrice =
              garment.estimatedResalePrice !== undefined ? garment.estimatedResalePrice : 40;

            return (
              <article key={garment.id} className="garment-card">
                <div className="garment-image-wrapper">
                  <span
                    className="color-swatch"
                    style={{ backgroundColor: garment.colorHex }}
                    title={garment.colorName}
                  />
                  <button
                    className={`fav-btn ${garment.isFavorite ? 'active' : ''}`}
                    onClick={function () {
                      onToggleFavorite(garment.id);
                    }}
                    aria-label="Favori"
                  >
                    <Heart size={15} fill={garment.isFavorite ? 'currentColor' : 'none'} />
                  </button>
                  <img src={garment.imageUrl} alt={garment.name} />
                </div>

                <h3 className="h3">{garment.name}</h3>
                <p className="caption">
                  {garment.gender || 'Femme'} • {garment.category} • {garment.material} • Porté {garment.wearCount}×
                </p>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '8px 0 12px' }}>
                  {garment.waterproof && <span className="badge badge-sage">Imperméable</span>}
                  {garment.material === 'Daim' && <span className="badge badge-warm">Sensible pluie</span>}
                  {isUnused && (
                    <span className="badge badge-warm">
                      <Tag size={11} /> Revente ~{resalePrice}€
                    </span>
                  )}
                </div>

                <div style={{ marginTop: 'auto', display: 'flex', gap: 6 }}>
                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ flex: 1 }}
                    onClick={function () {
                      onIncrementWear(garment.id);
                    }}
                  >
                    +1 porté
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={function () {
                      setEditing(garment);
                      setModalOpen(true);
                    }}
                    aria-label="Modifier"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={function () {
                      onDelete(garment.id);
                    }}
                    aria-label="Supprimer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modale d'ajout / édition d'un vêtement */}
      {modalOpen && (
        <GarmentModal initial={editing} onClose={handleCloseModal} onSave={handleSaveGarment} />
      )}
    </div>
  );
}
