import React, { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, LayoutGrid, Pencil, Plus, Search, SlidersHorizontal, Tag, Trash2 } from 'lucide-react';
import { Garment, GarmentCategory } from '../types/dressing';
import { GarmentModal } from '../components/GarmentModal';
import { getUnusedGarmentsForResale } from '../ai/skills';

interface WardrobePageProps {
  wardrobe: Garment[];
  onAdd: (g: Garment) => void;
  onUpdate: (g: Garment) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onIncrementWear: (id: string) => void;
}

const FILTERS: Array<'Tout' | GarmentCategory | 'À vendre'> = [
  'Tout',
  'Hauts',
  'Bas',
  'Manteaux',
  'Chaussures',
  'Robes & Ensembles',
  'Accessoires',
  'À vendre'
];

export const WardrobePage: React.FC<WardrobePageProps> = ({
  wardrobe,
  onAdd,
  onUpdate,
  onDelete,
  onToggleFavorite,
  onIncrementWear
}) => {
  const [genderTab, setGenderTab] = useState<'Femme' | 'Homme' | 'Tout'>('Femme');
  const [viewMode, setViewMode] = useState<'carousel' | 'grid'>('carousel');
  const [activeFilter, setActiveFilter] = useState<'Tout' | GarmentCategory | 'À vendre'>('Tout');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Garment | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef<{ isDown: boolean; startX: number; scrollLeft: number }>({
    isDown: false,
    startX: 0,
    scrollLeft: 0
  });

  const unusedIds = useMemo(() => new Set(getUnusedGarmentsForResale(wardrobe).map((g) => g.id)), [wardrobe]);

  const filtered = useMemo(() => {
    return wardrobe.filter((g) => {
      const gGender = g.gender ?? 'Femme';
      if (genderTab === 'Femme' && gGender !== 'Femme' && gGender !== 'Mixte') return false;
      if (genderTab === 'Homme' && gGender !== 'Homme' && gGender !== 'Mixte') return false;
      if (activeFilter === 'À vendre' && !unusedIds.has(g.id)) return false;
      if (activeFilter !== 'Tout' && activeFilter !== 'À vendre' && g.category !== activeFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          g.name.toLowerCase().includes(q) ||
          g.material.toLowerCase().includes(q) ||
          g.colorName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [wardrobe, genderTab, activeFilter, search, unusedIds]);

  const scrollCarousel = (direction: 'left' | 'right') => {
    if (!carouselRef.current) return;
    const offset = direction === 'left' ? -540 : 540;
    carouselRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const handleWheelScroll = (e: React.WheelEvent<HTMLDivElement>) => {
    if (viewMode !== 'carousel' || !carouselRef.current) return;
    const el = carouselRef.current;
    if (el.scrollWidth <= el.clientWidth) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (viewMode !== 'carousel' || !carouselRef.current) return;
    dragState.current = {
      isDown: true,
      startX: e.pageX - carouselRef.current.offsetLeft,
      scrollLeft: carouselRef.current.scrollLeft
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragState.current.isDown || !carouselRef.current) return;
    e.preventDefault();
    const x = e.pageX - carouselRef.current.offsetLeft;
    const walk = (x - dragState.current.startX) * 1.3;
    carouselRef.current.scrollLeft = dragState.current.scrollLeft - walk;
  };

  const stopDragging = () => {
    dragState.current.isDown = false;
  };

  return (
    <div>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <p className="caption">GESTION DU GARDE-ROBE</p>
          <h1 className="h1">
            {genderTab === 'Femme'
              ? `Dressing Femme (${filtered.length})`
              : genderTab === 'Homme'
              ? `Dressing Homme (${filtered.length})`
              : `Mon Dressing (${filtered.length} pièces)`}
          </h1>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="ds-segmented" role="tablist" aria-label="Choix du dressing">
            {(['Femme', 'Homme', 'Tout'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                className={`ds-segmented-btn ${genderTab === tab ? 'active' : ''}`}
                onClick={() => setGenderTab(tab)}
              >
                {tab === 'Tout' ? 'Tout voir' : `Dressing ${tab}`}
              </button>
            ))}
          </div>

          <button
            className="btn btn-primary"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            <Plus size={16} /> Ajouter un vêtement
          </button>
        </div>
      </header>

      {/* Alerte Revente */}
      {unusedIds.size > 0 && (
        <div className="ai-bubble" style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <strong>🏷️ Suggestion Revente :</strong> {unusedIds.size} pièce(s) n’ont presque pas été portées (≤ 3 fois). Mettez-les en vente pour alléger votre dressing.
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => setActiveFilter('À vendre')}>
            Voir les pièces à vendre
          </button>
        </div>
      )}

      {/* Filtres, Recherche & Mode Carrousel/Grille */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <div className="tabs">
          {FILTERS.map((f) => (
            <button
              key={f}
              className={`tab-pill ${activeFilter === f ? 'active' : ''}`}
              onClick={() => setActiveFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', minWidth: 210 }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: 13, color: 'var(--text-secondary)' }} />
            <input
              className="input-field"
              style={{ paddingLeft: 36 }}
              placeholder="Rechercher matière, couleur…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="ds-segmented" aria-label="Mode d'affichage">
            <button
              type="button"
              className={`ds-segmented-btn ${viewMode === 'carousel' ? 'active' : ''}`}
              onClick={() => setViewMode('carousel')}
              title="Faire défiler"
            >
              <SlidersHorizontal size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              Défiler
            </button>
            <button
              type="button"
              className={`ds-segmented-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
              title="Vue grille"
            >
              <LayoutGrid size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              Grille
            </button>
          </div>
        </div>
      </div>

      {/* Contrôles de défilement si mode Carrousel */}
      {viewMode === 'carousel' && filtered.length > 0 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span className="caption">Faites défiler horizontalement ou utilisez les flèches pour parcourir vos vêtements</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="ds-icon-button"
              onClick={() => scrollCarousel('left')}
              aria-label="Défiler à gauche"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="ds-icon-button"
              onClick={() => scrollCarousel('right')}
              aria-label="Défiler à droite"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}

      {/* Liste des vêtements (Carrousel défilant ou Grille) */}
      {filtered.length === 0 ? (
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
          {filtered.map((g) => (
            <article key={g.id} className="garment-card">
              <div className="garment-image-wrapper">
                <span className="color-swatch" style={{ backgroundColor: g.colorHex }} title={g.colorName} />
                <button
                  className={`fav-btn ${g.isFavorite ? 'active' : ''}`}
                  onClick={() => onToggleFavorite(g.id)}
                  aria-label="Favori"
                >
                  <Heart size={15} fill={g.isFavorite ? 'currentColor' : 'none'} />
                </button>
                <img src={g.imageUrl} alt={g.name} />
              </div>

              <h3 className="h3">{g.name}</h3>
              <p className="caption">
                {g.gender ?? 'Femme'} • {g.category} • {g.material} • Porté {g.wearCount}×
              </p>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '8px 0 12px' }}>
                {g.waterproof && <span className="badge badge-sage">Imperméable</span>}
                {g.material === 'Daim' && <span className="badge badge-warm">Sensible pluie</span>}
                {unusedIds.has(g.id) && (
                  <span className="badge badge-warm">
                    <Tag size={11} /> Revente ~{g.estimatedResalePrice ?? 40}€
                  </span>
                )}
              </div>

              <div style={{ marginTop: 'auto', display: 'flex', gap: 6 }}>
                <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => onIncrementWear(g.id)}>
                  +1 porté
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setEditing(g);
                    setModalOpen(true);
                  }}
                  aria-label="Modifier"
                >
                  <Pencil size={14} />
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => onDelete(g.id)}
                  aria-label="Supprimer"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {modalOpen && (
        <GarmentModal
          initial={editing}
          onClose={() => setModalOpen(false)}
          onSave={(saved) => {
            if (editing) onUpdate(saved);
            else onAdd(saved);
            setModalOpen(false);
          }}
        />
      )}
    </div>
  );
};
