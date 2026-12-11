import { BarChart3, ExternalLink, ShoppingBag, Tag } from 'lucide-react';
import { Garment, GarmentCategory, Occasion, StoreProduct } from '../types/dressing';
import { getUnusedGarmentsForResale } from '../ai/skills';

const PARTNER_BOUTIQUES = [
  { name: 'Zara', url: 'https://www.zara.com/fr/' },
  { name: 'H&M', url: 'https://www2.hm.com/fr_fr/index.html' },
  { name: 'Bershka', url: 'https://www.bershka.com/fr/' },
  { name: 'Mango', url: 'https://shop.mango.com/fr' }
];

/**
 * Génère les liens de recherche directe sur les sites des marques partenaires
 * à partir des 3 premiers mots du titre d'un produit.
 */
export function buildBrandSearchLinks(title: string) {
  const cleanedTitle = title.replace(/3\u2011en\u20111/g, '').replace(/d’/g, '').trim();
  const firstWords = cleanedTitle.split(/\s+/).slice(0, 3).join(' ');
  const query = encodeURIComponent(firstWords);

  return [
    { name: 'Zara', url: `https://www.zara.com/fr/fr/search?searchTerm=${query}` },
    { name: 'H&M', url: `https://www2.hm.com/fr_fr/search-results.html?q=${query}` },
    { name: 'Bershka', url: `https://www.bershka.com/fr/q/${query}` },
    { name: 'Mango', url: `https://shop.mango.com/fr/search?kw=${query}` }
  ];
}

interface RecommendedProduct extends StoreProduct {
  gapReason: string;
}

/**
 * Props (paramètres) reçus par la page Statistiques & Shopping.
 */
interface StatsShoppingPageProps {
  wardrobe: Garment[];
  recommendations: RecommendedProduct[];
}

const OCCASIONS: Occasion[] = ['Travail', 'Week-end', 'Sport', 'Soirée', 'Voyage'];

/**
 * Composant `StatsShoppingPage` (déclaré avec une fonction classique `function`).
 * Affiche la répartition du dressing, les pièces à revendre et le catalogue anti-doublon.
 */
export function StatsShoppingPage(props: StatsShoppingPageProps) {
  const { wardrobe, recommendations } = props;

  // On évite la division par zéro si le dressing est vide
  const totalGarments = wardrobe.length || 1;

  // --- 1. CALCULS STATISTIQUES ---
  const unusedGarments = getUnusedGarmentsForResale(wardrobe);

  // Calcul du gain potentiel à la revente avec une boucle simple
  let totalResaleValue = 0;
  for (const garment of unusedGarments) {
    totalResaleValue = totalResaleValue + (garment.estimatedResalePrice || 0);
  }

  // Statistiques par occasion
  const statsByOccasion: Array<{ occ: Occasion; count: number; pct: number }> = [];
  for (const occ of OCCASIONS) {
    let count = 0;
    for (const garment of wardrobe) {
      if (garment.occasions.includes(occ)) {
        count = count + 1;
      }
    }
    statsByOccasion.push({
      occ: occ,
      count: count,
      pct: Math.round((count / totalGarments) * 100)
    });
  }

  // Liste des catégories uniques présentes dans le dressing
  const uniqueCategories: GarmentCategory[] = [];
  for (const garment of wardrobe) {
    if (!uniqueCategories.includes(garment.category)) {
      uniqueCategories.push(garment.category);
    }
  }

  // Statistiques par catégorie
  const statsByCategory: Array<{ cat: GarmentCategory; count: number; pct: number }> = [];
  for (const cat of uniqueCategories) {
    let count = 0;
    for (const garment of wardrobe) {
      if (garment.category === cat) {
        count = count + 1;
      }
    }
    statsByCategory.push({
      cat: cat,
      count: count,
      pct: Math.round((count / totalGarments) * 100)
    });
  }

  // --- 2. RENDU VISUEL (JSX) ---
  return (
    <div>
      <header style={{ marginBottom: 24 }}>
        <p className="caption">ANALYSE &amp; ÉCONOMIES</p>
        <h1 className="h1">Statistiques, Revente &amp; Shopping Anti-Doublon</h1>
      </header>

      {/* Deux graphiques en barres : par occasion et par catégorie */}
      <div className="two-col-grid" style={{ marginBottom: 32 }}>
        <section className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <BarChart3 size={18} />
            <h2 className="h2">Répartition par usage</h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {statsByOccasion.map(function (item) {
              return (
                <div key={item.occ}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600 }}>{item.occ}</span>
                    <span className="caption">
                      {item.count} pièces ({item.pct}%)
                    </span>
                  </div>
                  <div className="progress-bar-track">
                    <div className="progress-bar-fill" style={{ width: `${item.pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card">
          <h2 className="h2" style={{ marginBottom: 16 }}>
            Répartition par catégorie ({wardrobe.length} pièces)
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {statsByCategory.map(function (item) {
              return (
                <div key={item.cat}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600 }}>{item.cat}</span>
                    <span className="caption">
                      {item.count} pièces ({item.pct}%)
                    </span>
                  </div>
                  <div className="progress-bar-track">
                    <div
                      className="progress-bar-fill"
                      style={{ width: `${item.pct}%`, background: 'var(--accent-secondary)' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Section Revente : vêtements peu portés */}
      <section className="card" style={{ marginBottom: 32 }}>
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Tag size={18} />
            <h2 className="h2">Pièces peu utilisées à vendre ({unusedGarments.length})</h2>
          </div>
          <span className="badge badge-sage">Gain estimé : {totalResaleValue} €</span>
        </div>

        {unusedGarments.length === 0 ? (
          <p className="caption">Toutes vos pièces sont régulièrement portées !</p>
        ) : (
          <div className="three-col-grid">
            {unusedGarments.map(function (garment) {
              const price = garment.estimatedResalePrice !== undefined ? garment.estimatedResalePrice : 40;
              return (
                <div
                  key={garment.id}
                  style={{
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 12,
                    padding: 12,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{garment.name}</div>
                    <div className="caption">
                      Porté {garment.wearCount}× • {garment.brand || garment.material}
                    </div>
                  </div>
                  <span className="badge badge-warm">~{price} €</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section Shopping anti-doublon */}
      <section>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
            flexWrap: 'wrap',
            gap: 12
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShoppingBag size={18} />
            <h2 className="h2">Shopping intelligent sans doublon</h2>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="caption">Explorer les boutiques :</span>
            {PARTNER_BOUTIQUES.map(function (boutique) {
              return (
                <a
                  key={boutique.name}
                  href={boutique.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  {boutique.name} <ExternalLink size={12} />
                </a>
              );
            })}
          </div>
        </div>

        <div className="wardrobe-grid">
          {recommendations.map(function (product) {
            const brandLinks = buildBrandSearchLinks(product.title);
            return (
              <article key={product.id} className="shopping-card">
                <div>
                  {product.image && (
                    <div className="garment-image-wrapper" style={{ aspectRatio: '1 / 1', padding: 12 }}>
                      <img src={product.image} alt={product.title} style={{ objectFit: 'contain' }} />
                    </div>
                  )}
                  <span className="badge" style={{ marginBottom: 8 }}>
                    {product.category}
                  </span>
                  <h3 className="h3" style={{ fontSize: 14, lineHeight: 1.35, marginBottom: 6 }}>
                    {product.title}
                  </h3>
                  <p className="caption" style={{ marginBottom: 10 }}>
                    {product.gapReason}
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{product.price.toFixed(2)} €</strong>
                    <span className="badge badge-sage">Zéro doublon</span>
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {brandLinks.map(function (brand) {
                      return (
                        <a
                          key={brand.name}
                          href={brand.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tab-pill"
                          style={{ fontSize: 11.5, padding: '4px 10px', textDecoration: 'none', fontWeight: 600 }}
                        >
                          {brand.name} ↗
                        </a>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
