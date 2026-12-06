import React, { useEffect, useMemo, useState } from 'react';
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
  const [baseName, setBaseName] = useState('Sandy Beige');
  const [mode, setMode] = useState<HarmonyMode>('analogic');
  const [palette, setPalette] = useState<ColorHarmonyItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Regroupe les couleurs uniques du dressing pour un affichage clair et épuré
  const uniqueDressingColors = useMemo(() => {
    const map = new Map<string, { hex: string; name: string }>();
    for (const g of wardrobe) {
      const key = g.colorName.trim().toLowerCase();
      if (!map.has(key)) {
        map.set(key, { hex: g.colorHex, name: g.colorName });
      }
    }
    return Array.from(map.values()).slice(0, 18);
  }, [wardrobe]);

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

  const matchingGarments = useMemo(() => {
    return wardrobe
      .filter((g) => palette.some((p) => hexDistance(g.colorHex, p.hex) < 85))
      .slice(0, 24);
  }, [wardrobe, palette]);

  return (
    <div>
      <header style={{ marginBottom: 24 }}>
        <h1 className="h1">Palettes &amp; Couleurs du Dressing</h1>
      </header>

      <section className="card" style={{ marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <input
              type="color"
              value={baseHex}
              onChange={(e) => {
                setBaseHex(e.target.value.toUpperCase());
                setBaseName('Teinte personnalisée');
              }}
              aria-label="Choisir une couleur de référence"
              style={{ width: 46, height: 46, border: 'none', background: 'transparent', cursor: 'pointer' }}
            />
            <div>
              <div style={{ fontWeight: 600, fontSize: 15 }}>Couleur sélectionnée : {baseName}</div>
              <p className="caption">Cliquez sur la pastille ou choisissez une teinte de votre dressing.</p>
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

        {/* Teintes uniques du dressing avec leur nom */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="caption" style={{ marginRight: 4 }}>
            <Palette size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            Couleurs du dressing :
          </span>
          {uniqueDressingColors.map((c) => {
            const isActive = baseHex.toUpperCase() === c.hex.toUpperCase();
            return (
              <button
                key={c.name}
                type="button"
                onClick={() => {
                  setBaseHex(c.hex);
                  setBaseName(c.name);
                }}
                className={`tab-pill ${isActive ? 'active' : ''}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 11px',
                  fontSize: 12
                }}
              >
                <span
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    backgroundColor: c.hex,
                    border: '1px solid rgba(0,0,0,0.18)',
                    flexShrink: 0
                  }}
                />
                {c.name}
              </button>
            );
          })}
        </div>

        {/* Palette harmonisée (noms uniquement, sans codes hex) */}
        {loading ? (
          <p className="caption">Calcul de l’harmonie des couleurs…</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
            {palette.map((c, idx) => (
              <div key={idx} style={{ background: '#fff', border: '1px solid var(--border-subtle)', borderRadius: 12, overflow: 'hidden' }}>
                <div style={{ height: 84, backgroundColor: c.hex }} />
                <div style={{ padding: '10px 12px' }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{c.name}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="h2" style={{ marginBottom: 14 }}>
          Pièces assorties à cette palette ({matchingGarments.length})
        </h2>
        <div className="wardrobe-grid">
          {matchingGarments.map((g) => (
            <article key={g.id} className="garment-card">
              <div className="garment-image-wrapper">
                <span className="color-swatch" style={{ backgroundColor: g.colorHex }} title={g.colorName} />
                <img src={g.imageUrl} alt={g.name} />
              </div>
              <h3 className="h3">{g.name}</h3>
              <p className="caption">{g.colorName}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
