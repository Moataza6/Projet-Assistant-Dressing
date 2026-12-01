import React from 'react';
import { Heart, Trash2 } from 'lucide-react';
import { Garment, Outfit } from '../types/dressing';
import { outfitToGarments } from '../ai/skills';

interface FavoritesPageProps {
  wardrobe: Garment[];
  outfits: Outfit[];
  onToggleGarmentFavorite: (id: string) => void;
  onToggleOutfitFavorite: (id: string) => void;
  onDeleteOutfit: (id: string) => void;
}

export const FavoritesPage: React.FC<FavoritesPageProps> = ({
  wardrobe,
  outfits,
  onToggleGarmentFavorite,
  onToggleOutfitFavorite,
  onDeleteOutfit
}) => {
  const favGarments = wardrobe.filter((g) => g.isFavorite);
  const favOutfits = outfits.filter((o) => o.isFavorite);

  return (
    <div>
      <header style={{ marginBottom: 24 }}>
        <p className="caption">COUPS DE CŒUR</p>
        <h1 className="h1">Mes Favoris</h1>
      </header>

      <section style={{ marginBottom: 32 }}>
        <h2 className="h2" style={{ marginBottom: 14 }}>Tenues préférées ({favOutfits.length})</h2>
        {favOutfits.length === 0 ? (
          <div className="card">
            <p className="caption">Aucune tenue favorite pour le moment. Enregistrez une tenue depuis l’Accueil ou le Créateur.</p>
          </div>
        ) : (
          <div className="two-col-grid">
            {favOutfits.map((o) => {
              const items = outfitToGarments(o, wardrobe);
              return (
                <article key={o.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <span className="badge">{o.occasion}</span>
                      <h3 className="h3" style={{ marginTop: 6 }}>{o.name}</h3>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => onToggleOutfitFavorite(o.id)}>
                        <Heart size={15} fill="var(--accent-warm)" color="var(--accent-warm)" />
                      </button>
                      <button className="btn btn-ghost btn-sm" onClick={() => onDeleteOutfit(o.id)}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  {o.weatherNote && <p className="caption">{o.weatherNote}</p>}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {items.map((g) => (
                      <div key={g.id} style={{ width: 64, textAlign: 'center' }}>
                        <img
                          src={g.imageUrl}
                          alt={g.name}
                          style={{ width: 64, height: 80, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border-subtle)' }}
                        />
                        <div className="caption" style={{ fontSize: 10.5, marginTop: 2 }}>{g.name}</div>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h2 className="h2" style={{ marginBottom: 14 }}>Vêtements préférés ({favGarments.length})</h2>
        {favGarments.length === 0 ? (
          <div className="card">
            <p className="caption">Cliquez sur le cœur d’un vêtement dans « Mon Dressing » pour l’ajouter ici.</p>
          </div>
        ) : (
          <div className="wardrobe-grid">
            {favGarments.map((g) => (
              <article key={g.id} className="garment-card">
                <div className="garment-image-wrapper">
                  <span className="color-swatch" style={{ backgroundColor: g.colorHex }} />
                  <button
                    className="fav-btn active"
                    onClick={() => onToggleGarmentFavorite(g.id)}
                    aria-label="Retirer des favoris"
                  >
                    <Heart size={15} fill="currentColor" />
                  </button>
                  <img src={g.imageUrl} alt={g.name} />
                </div>
                <h3 className="h3">{g.name}</h3>
                <p className="caption">{g.category} • {g.material}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
