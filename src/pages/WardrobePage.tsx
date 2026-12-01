import React, { useMemo, useState } from 'react';
import { Heart, Pencil, Plus, Search, Tag, Trash2 } from 'lucide-react';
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
  const [activeFilter, setActiveFilter] = useState<'Tout' | GarmentCategory | 'À vendre'>('Tout');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Garment | null>(null);

  const unusedIds = useMemo(() => new Set(getUnusedGarmentsForResale(wardrobe).map((g) => g.id)), [wardrobe]);

  const filtered = useMemo(() => {
    return wardrobe.filter((g) => {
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
  }, [wardrobe, activeFilter, search, unusedIds]);

  return (
    <div>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <p className="caption">GESTION DU GARDE-ROBE</p>
          <h1 className="h1">Mon Dressing ({wardrobe.length} pièces)</h1>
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
      </header>

      {/* Alerte Revente */}
      {unusedIds.size > 0 && (
        <div className="ai-bubble" style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <strong>🏷️ Suggestion Revente IA :</strong> {unusedIds.size} pièce(s) n’ont presque pas été portées (≤ 3 fois). Mettez-les en vente pour alléger votre dressing.
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => setActiveFilter('À vendre')}>
            Voir les pièces à vendre
          </button>
        </div>
      )}

      {/* Filtres & Recherche */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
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
        <div style={{ position: 'relative', minWidth: 240 }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: 13, color: 'var(--text-secondary)' }} />
          <input
            className="input-field"
            style={{ paddingLeft: 36 }}
            placeholder="Rechercher matière, couleur…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Grille */}
      <div className="wardrobe-grid">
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
              {g.category} • {g.material} • Porté {g.wearCount}×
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
