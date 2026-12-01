import React from 'react';
import { BarChart3, ExternalLink, ShoppingBag, Tag } from 'lucide-react';
import { Garment, Occasion, StoreProduct } from '../types/dressing';
import { getUnusedGarmentsForResale } from '../ai/skills';

const PARTNER_BOUTIQUES = [
  { name: 'Zara', url: 'https://www.zara.com/fr/' },
  { name: 'H&M', url: 'https://www2.hm.com/fr_fr/index.html' },
  { name: 'Bershka', url: 'https://www.bershka.com/fr/' },
  { name: 'Mango', url: 'https://shop.mango.com/fr' }
];

interface StatsShoppingPageProps {
  wardrobe: Garment[];
  recommendations: Array<StoreProduct & { gapReason: string }>;
}

const OCCASIONS: Occasion[] = ['Travail', 'Week-end', 'Sport', 'Soirée', 'Voyage'];

export const StatsShoppingPage: React.FC<StatsShoppingPageProps> = ({ wardrobe, recommendations }) => {
  const total = wardrobe.length || 1;
  const unused = getUnusedGarmentsForResale(wardrobe);
  const totalResaleValue = unused.reduce((acc, g) => acc + (g.estimatedResalePrice ?? 0), 0);

  const byOccasion = OCCASIONS.map((occ) => {
    const count = wardrobe.filter((g) => g.occasions.includes(occ)).length;
    return { occ, count, pct: Math.round((count / total) * 100) };
  });

  const categories = Array.from(new Set(wardrobe.map((g) => g.category)));
  const byCategory = categories.map((cat) => {
    const count = wardrobe.filter((g) => g.category === cat).length;
    return { cat, count, pct: Math.round((count / total) * 100) };
  });

  return (
    <div>
      <header style={{ marginBottom: 24 }}>
        <p className="caption">ANALYSE & ÉCONOMIES</p>
        <h1 className="h1">Statistiques, Revente & Shopping Anti-Doublon</h1>
      </header>

      <div className="two-col-grid" style={{ marginBottom: 32 }}>
        {/* Répartition par occasion */}
        <section className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <BarChart3 size={18} />
            <h2 className="h2">Répartition par usage</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {byOccasion.map((item) => (
              <div key={item.occ}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600 }}>{item.occ}</span>
                  <span className="caption">{item.count} pièces ({item.pct}%)</span>
                </div>
                <div className="progress-bar-track">
                  <div className="progress-bar-fill" style={{ width: `${item.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Répartition par catégorie */}
        <section className="card">
          <h2 className="h2" style={{ marginBottom: 16 }}>Répartition par catégorie ({wardrobe.length} pièces)</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {byCategory.map((item) => (
              <div key={item.cat}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600 }}>{item.cat}</span>
                  <span className="caption">{item.count} pièces ({item.pct}%)</span>
                </div>
                <div className="progress-bar-track">
                  <div className="progress-bar-fill" style={{ width: `${item.pct}%`, background: 'var(--accent-secondary)' }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Pièces à vendre */}
      <section className="card" style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Tag size={18} />
            <h2 className="h2">Pièces peu utilisées à vendre ({unused.length})</h2>
          </div>
          <span className="badge badge-sage">Gain estimé : {totalResaleValue} €</span>
        </div>
        {unused.length === 0 ? (
          <p className="caption">Toutes vos pièces sont régulièrement portées !</p>
        ) : (
          <div className="three-col-grid">
            {unused.map((g) => (
              <div key={g.id} style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 12, padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{g.name}</div>
                  <div className="caption">Porté {g.wearCount}× • {g.brand ?? g.material}</div>
                </div>
                <span className="badge badge-warm">~{g.estimatedResalePrice ?? 40} €</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recommandations shopping sans doublon */}
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShoppingBag size={18} />
            <h2 className="h2">Shopping intelligent sans doublon</h2>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="caption">Explorer les boutiques :</span>
            {PARTNER_BOUTIQUES.map((b) => (
              <a
                key={b.name}
                href={b.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                {b.name} <ExternalLink size={12} />
              </a>
            ))}
          </div>
        </div>
        <div className="wardrobe-grid">
          {recommendations.map((p) => (
            <article key={p.id} className="shopping-card">
              <div>
                {p.image && (
                  <div className="garment-image-wrapper" style={{ aspectRatio: '1 / 1', padding: 12 }}>
                    <img src={p.image} alt={p.title} style={{ objectFit: 'contain' }} />
                  </div>
                )}
                <span className="badge" style={{ marginBottom: 8 }}>{p.category}</span>
                <h3 className="h3" style={{ fontSize: 14.5, marginBottom: 6 }}>{p.title}</h3>
                <p className="caption" style={{ marginBottom: 10 }}>{p.gapReason}</p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{p.price.toFixed(2)} €</strong>
                  <span className="badge badge-sage">Zéro doublon</span>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <a
                    href={`https://www.zara.com/fr/fr/search?searchTerm=${encodeURIComponent(p.title.split(' ').slice(0, 3).join(' '))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tab-pill"
                    style={{ fontSize: 11.5, padding: '3px 10px', textDecoration: 'none' }}
                  >
                    Zara ↗
                  </a>
                  <a
                    href={`https://www2.hm.com/fr_fr/search-results.html?q=${encodeURIComponent(p.title.split(' ').slice(0, 3).join(' '))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tab-pill"
                    style={{ fontSize: 11.5, padding: '3px 10px', textDecoration: 'none' }}
                  >
                    H&amp;M ↗
                  </a>
                  <a
                    href={`https://www.bershka.com/fr/q/${encodeURIComponent(p.title.split(' ').slice(0, 3).join(' '))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tab-pill"
                    style={{ fontSize: 11.5, padding: '3px 10px', textDecoration: 'none' }}
                  >
                    Bershka ↗
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
