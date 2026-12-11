import { Heart, Trash2 } from 'lucide-react';
import { Garment, Outfit } from '../types/dressing';
import { outfitToGarments } from '../ai/skills';

/**
 * Props (paramètres) reçus par la page des Favoris.
 */
interface FavoritesPageProps {
  wardrobe: Garment[];
  outfits: Outfit[];
  onToggleGarmentFavorite: (id: string) => void;
  onToggleOutfitFavorite: (id: string) => void;
  onDeleteOutfit: (id: string) => void;
}

/**
 * Composant `FavoritesPage` (déclaré avec une fonction classique `function`).
 * Affiche les tenues préférées et les vêtements coups de cœur de l'utilisateur.
 */
export function FavoritesPage(props: FavoritesPageProps) {
  const { wardrobe, outfits, onToggleGarmentFavorite, onToggleOutfitFavorite, onDeleteOutfit } = props;

  // --- 1. FILTRAGE DES FAVORIS ---
  const favoriteGarments = wardrobe.filter(function (garment) {
    return garment.isFavorite;
  });

  const favoriteOutfits = outfits.filter(function (outfit) {
    return outfit.isFavorite;
  });

  // --- 2. RENDU VISUEL (JSX) ---
  return (
    <div>
      <header style={{ marginBottom: 24 }}>
        <p className="caption">COUPS DE CŒUR</p>
        <h1 className="h1">Mes Favoris</h1>
      </header>

      {/* Section 1 : Tenues favorites */}
      <section style={{ marginBottom: 32 }}>
        <h2 className="h2" style={{ marginBottom: 14 }}>
          Tenues préférées ({favoriteOutfits.length})
        </h2>

        {favoriteOutfits.length === 0 ? (
          <div className="card">
            <p className="caption">
              Aucune tenue favorite pour le moment. Enregistrez une tenue depuis l’Accueil ou le Créateur.
            </p>
          </div>
        ) : (
          <div className="two-col-grid">
            {favoriteOutfits.map(function (outfit) {
              const items = outfitToGarments(outfit, wardrobe);
              return (
                <article key={outfit.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <span className="badge">{outfit.occasion}</span>
                      <h3 className="h3" style={{ marginTop: 6 }}>
                        {outfit.name}
                      </h3>
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={function () {
                          onToggleOutfitFavorite(outfit.id);
                        }}
                        aria-label="Retirer des tenues favorites"
                      >
                        <Heart size={15} fill="var(--accent-warm)" color="var(--accent-warm)" />
                      </button>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={function () {
                          onDeleteOutfit(outfit.id);
                        }}
                        aria-label="Supprimer la tenue"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {outfit.weatherNote && <p className="caption">{outfit.weatherNote}</p>}

                  {/* Miniatures des vêtements composant la tenue */}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {items.map(function (garment) {
                      return (
                        <div key={garment.id} style={{ width: 64, textAlign: 'center' }}>
                          <img
                            src={garment.imageUrl}
                            alt={garment.name}
                            style={{
                              width: 64,
                              height: 80,
                              objectFit: 'cover',
                              borderRadius: 8,
                              border: '1px solid var(--border-subtle)'
                            }}
                          />
                          <div className="caption" style={{ fontSize: 10.5, marginTop: 2 }}>
                            {garment.name}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2 : Vêtements favoris */}
      <section>
        <h2 className="h2" style={{ marginBottom: 14 }}>
          Vêtements préférés ({favoriteGarments.length})
        </h2>

        {favoriteGarments.length === 0 ? (
          <div className="card">
            <p className="caption">
              Cliquez sur le cœur d’un vêtement dans « Mon Dressing » pour l’ajouter ici.
            </p>
          </div>
        ) : (
          <div className="wardrobe-grid">
            {favoriteGarments.map(function (garment) {
              return (
                <article key={garment.id} className="garment-card">
                  <div className="garment-image-wrapper">
                    <span className="color-swatch" style={{ backgroundColor: garment.colorHex }} />
                    <button
                      className="fav-btn active"
                      onClick={function () {
                        onToggleGarmentFavorite(garment.id);
                      }}
                      aria-label="Retirer des favoris"
                    >
                      <Heart size={15} fill="currentColor" />
                    </button>
                    <img src={garment.imageUrl} alt={garment.name} />
                  </div>
                  <h3 className="h3">{garment.name}</h3>
                  <p className="caption">
                    {garment.category} • {garment.material}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
