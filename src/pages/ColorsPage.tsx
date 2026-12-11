import { ChangeEvent, useEffect, useState } from 'react';
import { Palette } from 'lucide-react';
import { ColorHarmonyItem, Garment } from '../types/dressing';
import { fetchColorScheme, HarmonyMode, hexDistance } from '../services/colorApi';

/**
 * Props (paramètres) reçus par la page Couleurs & Harmonies.
 */
interface ColorsPageProps {
  wardrobe: Garment[];
}

interface HarmonyModeOption {
  value: HarmonyMode;
  label: string;
}

interface UniqueColor {
  hex: string;
  name: string;
}

const MODES: HarmonyModeOption[] = [
  { value: 'analogic', label: 'Analogique' },
  { value: 'monochrome', label: 'Monochrome' },
  { value: 'complement', label: 'Complémentaire' },
  { value: 'triad', label: 'Triade' }
];

/**
 * Composant `ColorsPage` (déclaré avec une fonction classique `function`).
 * Permet de choisir une couleur de référence, de calculer une palette harmonisée
 * via TheColorAPI et de retrouver les vêtements assortis dans le dressing.
 */
export function ColorsPage(props: ColorsPageProps) {
  const { wardrobe } = props;

  // --- 1. ÉTATS LOCAUX (useState) ---
  const [baseHex, setBaseHex] = useState('#C8B39A');
  const [baseName, setBaseName] = useState('Sandy Beige');
  const [mode, setMode] = useState<HarmonyMode>('analogic');
  const [palette, setPalette] = useState<ColorHarmonyItem[]>([]);
  const [loading, setLoading] = useState(false);

  // --- 2. EFFET SECONDAIRE (useEffect) ---
  // Recharge la palette harmonisée dès que la couleur de base (`baseHex`) ou le mode (`mode`) change.
  useEffect(
    function () {
      let isActive = true;
      setLoading(true);

      async function loadColorScheme() {
        const result = await fetchColorScheme(baseHex, mode, 5);
        if (isActive) {
          setPalette(result);
          setLoading(false);
        }
      }

      loadColorScheme();

      return function () {
        isActive = false;
      };
    },
    [baseHex, mode]
  );

  // --- 3. PRÉPARATION DES DONNÉES ---

  // Regroupe les couleurs uniques du dressing (maximum 18) sans doublons de nom.
  const uniqueDressingColors: UniqueColor[] = [];
  const seenColorNames: string[] = [];

  for (const garment of wardrobe) {
    const normalizedName = garment.colorName.trim().toLowerCase();
    if (!seenColorNames.includes(normalizedName)) {
      seenColorNames.push(normalizedName);
      uniqueDressingColors.push({
        hex: garment.colorHex,
        name: garment.colorName
      });
    }
    if (uniqueDressingColors.length >= 18) {
      break;
    }
  }

  // Filtre les vêtements du dressing dont la couleur est proche d'au moins une couleur de la palette.
  const matchingGarments: Garment[] = [];
  for (const garment of wardrobe) {
    let matchesPalette = false;
    for (const paletteColor of palette) {
      if (hexDistance(garment.colorHex, paletteColor.hex) < 85) {
        matchesPalette = true;
        break;
      }
    }

    if (matchesPalette) {
      matchingGarments.push(garment);
    }
    if (matchingGarments.length >= 24) {
      break;
    }
  }

  // --- 4. GESTIONNAIRES D'ÉVÉNEMENTS ---
  function handleColorPickerChange(event: ChangeEvent<HTMLInputElement>) {
    setBaseHex(event.target.value.toUpperCase());
    setBaseName('Teinte personnalisée');
  }

  // --- 5. RENDU VISUEL (JSX) ---
  return (
    <div>
      <header style={{ marginBottom: 24 }}>
        <h1 className="h1">Palettes &amp; Couleurs du Dressing</h1>
      </header>

      {/* Carte de sélection de couleur et affichage de la palette */}
      <section className="card" style={{ marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <input
              type="color"
              value={baseHex}
              onChange={handleColorPickerChange}
              aria-label="Choisir une couleur de référence"
              style={{ width: 46, height: 46, border: 'none', background: 'transparent', cursor: 'pointer' }}
            />
            <div>
              <div style={{ fontWeight: 600, fontSize: 15 }}>Couleur sélectionnée : {baseName}</div>
              <p className="caption">Cliquez sur la pastille ou choisissez une teinte de votre dressing.</p>
            </div>
          </div>

          {/* Sélecteur du type d'harmonie */}
          <div className="tabs">
            {MODES.map(function (modeOption) {
              const isSelected = mode === modeOption.value;
              return (
                <button
                  key={modeOption.value}
                  className={`tab-pill ${isSelected ? 'active' : ''}`}
                  onClick={function () {
                    setMode(modeOption.value);
                  }}
                >
                  {modeOption.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Pastilles cliquables des couleurs présentes dans le dressing */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="caption" style={{ marginRight: 4 }}>
            <Palette size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            Couleurs du dressing :
          </span>

          {uniqueDressingColors.map(function (color) {
            const isActive = baseHex.toUpperCase() === color.hex.toUpperCase();
            return (
              <button
                key={color.name}
                type="button"
                onClick={function () {
                  setBaseHex(color.hex);
                  setBaseName(color.name);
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
                    backgroundColor: color.hex,
                    border: '1px solid rgba(0,0,0,0.18)',
                    flexShrink: 0
                  }}
                />
                {color.name}
              </button>
            );
          })}
        </div>

        {/* Palette harmonisée retournée par l'API */}
        {loading ? (
          <p className="caption">Calcul de l’harmonie des couleurs…</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
            {palette.map(function (color, index) {
              return (
                <div
                  key={index}
                  style={{ background: '#fff', border: '1px solid var(--border-subtle)', borderRadius: 12, overflow: 'hidden' }}
                >
                  <div style={{ height: 84, backgroundColor: color.hex }} />
                  <div style={{ padding: '10px 12px' }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{color.name}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Grille des vêtements assortis à la palette */}
      <section>
        <h2 className="h2" style={{ marginBottom: 14 }}>
          Pièces assorties à cette palette ({matchingGarments.length})
        </h2>
        <div className="wardrobe-grid">
          {matchingGarments.map(function (garment) {
            return (
              <article key={garment.id} className="garment-card">
                <div className="garment-image-wrapper">
                  <span
                    className="color-swatch"
                    style={{ backgroundColor: garment.colorHex }}
                    title={garment.colorName}
                  />
                  <img src={garment.imageUrl} alt={garment.name} />
                </div>
                <h3 className="h3">{garment.name}</h3>
                <p className="caption">{garment.colorName}</p>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
