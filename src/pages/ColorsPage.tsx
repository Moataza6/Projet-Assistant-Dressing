import React, { useEffect, useState } from 'react';
import { Palette } from 'lucide-react';
import { ColorHarmonyItem, Garment } from '../types/dressing';
import { fetchColorScheme, HarmonyMode, hexDistance } from '../services/colorApi';

interface ColorsPageProps {
  wardrobe: Garment[];
}

const MODES: Array<{ value: HarmonyMode; label: string }> = [
  { value: 'analogic', label: 'Analogique' },
  { value: 'monochrome', label: 'Monochrome' },
  { value: 'complement', label: 'Complémentaire' },
  { value: 'triad', label: 'Triade' }
];

export const ColorsPage: React.FC<ColorsPageProps> = ({ wardrobe }) => {
  const [baseHex, setBaseHex] = useState('#C8B39A');
  const [mode, setMode] = useState<HarmonyMode>('analogic');
  const [palette, setPalette] = useState<ColorHarmonyItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchColorScheme(baseHex, mode, 5).then((res) => {
      if (active) {
        setPalette(res);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [baseHex, mode]);

  const matchingGarments = wardrobe.filter((g) =>
    palette.some((p) => hexDistance(g.colorHex, p.hex) < 85)
  );

  return (
    <div>
      <header style={{ marginBottom: 24 }}>
        <p className="caption">HARMONIE CHROMATIQUE • THE COLOR API</p>
        <h1 className="h1">Palettes & Couleurs du Dressing</h1>
      </header>

      <section className="card" style={{ marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <input
              type="color"
              value={baseHex}
              onChange={(e) => setBaseHex(e.target.value.toUpperCase())}
              style={{ width: 48, height: 48, border: 'none', background: 'transparent', cursor: 'pointer' }}
            />
            <div>
              <div style={{ fontWeight: 600 }}>Couleur de référence : {baseHex}</div>
              <p className="caption">Cliquez pour tester une teinte ou sélectionnez un vêtement ci-dessous.</p>
            </div>
          </div>

          <div className="tabs">
            {MODES.map((m) => (
              <button
                key={m.value}
                className={`tab-pill ${mode === m.value ? 'active' : ''}`}
                onClick={() => setMode(m.value)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Nuancier rapide depuis le dressing */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="caption" style={{ marginRight: 4 }}>
            <Palette size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            Couleurs de votre dressing :
          </span>
          {wardrobe.map((g) => (
            <button
              key={g.id}
              onClick={() => setBaseHex(g.colorHex)}
              title={`${g.name} (${g.colorHex})`}
              style={{
                width: 26,
                height: 26,
                borderRadius: '50%',
                backgroundColor: g.colorHex,
                border: baseHex === g.colorHex ? '2.5px solid var(--text-primary)' : '2px solid #fff',
                boxShadow: '0 2px 5px rgba(0,0,0,0.12)',
                cursor: 'pointer'
              }}
            />
          ))}
        </div>

        {/* Palette générée */}
        {loading ? (
          <p className="caption">Calcul de l’harmonie via The Color API…</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
            {palette.map((c, idx) => (
              <div key={idx} style={{ background: '#fff', border: '1px solid var(--border-subtle)', borderRadius: 12, overflow: 'hidden' }}>
                <div style={{ height: 84, backgroundColor: c.hex }} />
                <div style={{ padding: 10 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{c.name}</div>
                  <div className="caption">{c.hex}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="h2" style={{ marginBottom: 14 }}>
          Pièces de votre dressing assorties à cette palette ({matchingGarments.length})
        </h2>
        <div className="wardrobe-grid">
          {matchingGarments.map((g) => (
            <article key={g.id} className="garment-card">
              <div className="garment-image-wrapper">
                <span className="color-swatch" style={{ backgroundColor: g.colorHex }} />
                <img src={g.imageUrl} alt={g.name} />
              </div>
              <h3 className="h3">{g.name}</h3>
              <p className="caption">{g.colorName} ({g.colorHex})</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
