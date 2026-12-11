import { ChangeEvent, FormEvent, MouseEvent, useState } from 'react';
import { Camera, Upload, X } from 'lucide-react';
import { Garment, GarmentCategory, MaterialType, Occasion, Season } from '../types/dressing';
import { extractDominantHexFromImage } from '../services/colorApi';
import { makeGarmentIllustration } from '../data/initialData';
import { CameraModal } from './CameraModal';

/**
 * Props (paramètres) attendus par la fenêtre d'ajout/modification d'un vêtement.
 */
interface GarmentModalProps {
  /** Si `initial` est fourni, on est en mode modification ; sinon, en mode création. */
  initial?: Garment | null;
  onClose: () => void;
  onSave: (garment: Garment) => void;
}

// Listes constantes pour remplir les menus déroulants et boutons du formulaire
const CATEGORIES: GarmentCategory[] = [
  'Hauts',
  'Bas',
  'Manteaux',
  'Chaussures',
  'Robes & Ensembles',
  'Accessoires'
];

const MATERIALS: MaterialType[] = [
  'Coton',
  'Laine',
  'Cachemire',
  'Lin',
  'Daim',
  'Cuir lisse',
  'Soie',
  'Denim',
  'Synthétique technique'
];

const OCCASIONS: Occasion[] = ['Travail', 'Week-end', 'Sport', 'Soirée', 'Voyage'];
const SEASONS: Season[] = ['Toutes saisons', 'Printemps', 'Été', 'Automne', 'Hiver'];

/**
 * Correspondance entre une catégorie de vêtement et la forme SVG générée par défaut
 * si l'utilisateur n'importe pas de photo.
 */
const CATEGORY_SHAPE_MAP: Record<GarmentCategory, 'coat' | 'top' | 'pants' | 'shoes' | 'dress' | 'bag'> = {
  Manteaux: 'coat',
  Hauts: 'top',
  Bas: 'pants',
  Chaussures: 'shoes',
  'Robes & Ensembles': 'dress',
  Accessoires: 'bag'
};

/**
 * Composant `GarmentModal` (déclaré avec une fonction classique `function`).
 * Affiche un formulaire complet dans une fenêtre modale pour ajouter ou modifier un vêtement.
 */
export function GarmentModal(props: GarmentModalProps) {
  const { initial, onClose, onSave } = props;

  // --- 1. ÉTATS DU FORMULAIRE (useState) ---
  // Chaque champ du formulaire possède son propre état, initialisé avec `initial` si on modifie un vêtement.
  const [name, setName] = useState(initial ? initial.name : '');
  const [category, setCategory] = useState<GarmentCategory>(initial ? initial.category : 'Hauts');
  const [gender, setGender] = useState<'Femme' | 'Homme' | 'Mixte'>(
    initial && initial.gender ? initial.gender : 'Femme'
  );
  const [colorHex, setColorHex] = useState(initial ? initial.colorHex : '#C8B39A');
  const [colorName, setColorName] = useState(initial ? initial.colorName : 'Sandy Beige');
  const [material, setMaterial] = useState<MaterialType>(initial ? initial.material : 'Coton');
  const [occasions, setOccasions] = useState<Occasion[]>(initial ? initial.occasions : ['Travail']);
  const [season, setSeason] = useState<Season>(initial ? initial.season : 'Toutes saisons');
  const [waterproof, setWaterproof] = useState(initial ? initial.waterproof : false);
  const [warmthLevel, setWarmthLevel] = useState<1 | 2 | 3>(initial ? initial.warmthLevel : 2);
  const [imageUrl, setImageUrl] = useState(initial ? initial.imageUrl : '');
  const [estimatedResalePrice, setEstimatedResalePrice] = useState(
    initial && initial.estimatedResalePrice !== undefined ? initial.estimatedResalePrice : 45
  );
  const [brand, setBrand] = useState(initial && initial.brand ? initial.brand : '');

  // Contrôle l'ouverture de la sous-fenêtre caméra
  const [cameraOpen, setCameraOpen] = useState(false);

  // --- 2. FONCTIONS DE GESTION ---

  /**
   * Enregistre l'image choisie et extrait automatiquement sa couleur dominante.
   */
  async function applyPhotoDataUrl(dataUrl: string) {
    setImageUrl(dataUrl);
    const dominantColor = await extractDominantHexFromImage(dataUrl);
    setColorHex(dominantColor);
    setColorName(`Teinte extraite (${dominantColor})`);
  }

  /**
   * Lit un fichier image sélectionné depuis l'ordinateur/téléphone avec `FileReader`.
   */
  function handleImageFileChange(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (!files || files.length === 0) {
      return;
    }

    const file = files[0];
    const reader = new FileReader();
    reader.onload = async function () {
      await applyPhotoDataUrl(String(reader.result));
    };
    reader.readAsDataURL(file);
  }

  /**
   * Ajoute ou retire une occasion de la liste sélectionnée (en gardant toujours au moins 1 occasion).
   */
  function toggleOccasion(occasionToToggle: Occasion) {
    setOccasions(function (previousOccasions) {
      const alreadySelected = previousOccasions.includes(occasionToToggle);
      if (alreadySelected) {
        // On refuse de tout décocher : il faut garder au moins 1 occasion
        if (previousOccasions.length <= 1) {
          return previousOccasions;
        }
        return previousOccasions.filter(function (item) {
          return item !== occasionToToggle;
        });
      }
      return [...previousOccasions, occasionToToggle];
    });
  }

  /**
   * Valide le formulaire et renvoie le vêtement complet au composant parent.
   */
  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      return;
    }

    const finalImage =
      imageUrl || makeGarmentIllustration(name.trim(), colorHex, CATEGORY_SHAPE_MAP[category]);

    const savedGarment: Garment = {
      id: initial ? initial.id : `g-${Date.now()}`,
      name: name.trim(),
      category: category,
      gender: gender,
      colorHex: colorHex,
      colorName: colorName.trim() || colorHex,
      material: material,
      occasions: occasions,
      season: season,
      waterproof: waterproof,
      warmthLevel: warmthLevel,
      imageUrl: finalImage,
      isFavorite: initial ? initial.isFavorite : false,
      wearCount: initial ? initial.wearCount : 0,
      lastWornDate: initial ? initial.lastWornDate : undefined,
      estimatedResalePrice: Number(estimatedResalePrice) || 0,
      brand: brand.trim() || undefined
    };

    onSave(savedGarment);
  }

  function handleModalContentClick(event: MouseEvent) {
    event.stopPropagation();
  }

  function handleOpenCamera() {
    setCameraOpen(true);
  }

  function handleCloseCamera() {
    setCameraOpen(false);
  }

  async function handleCameraCapture(dataUrl: string) {
    setCameraOpen(false);
    await applyPhotoDataUrl(dataUrl);
  }

  // --- 3. RENDU VISUEL (JSX) ---
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={handleModalContentClick}>
        {/* En-tête de la modale */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 className="h2">{initial ? 'Modifier la pièce' : 'Ajouter un vêtement'}</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Fermer">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Zone photo : aperçu + boutons caméra / import fichier */}
          <div className="card" style={{ padding: 14, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
            <div
              style={{
                width: 82,
                height: 102,
                borderRadius: 10,
                background: '#fff',
                border: '1px solid var(--border-subtle)',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              {imageUrl ? (
                <img src={imageUrl} alt="Aperçu" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span className="caption">Aperçu</span>
              )}
            </div>

            <div style={{ flex: 1, minWidth: 200 }}>
              <p className="form-label" style={{ marginBottom: 6 }}>
                Photo du vêtement (extraction couleur auto)
              </p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleOpenCamera}>
                  <Camera size={14} /> Prendre en photo (Caméra)
                </button>
                <label className="btn btn-secondary btn-sm">
                  <Upload size={14} /> Importer une image
                  <input type="file" accept="image/*" hidden onChange={handleImageFileChange} />
                </label>
              </div>
            </div>
          </div>

          {/* Ligne 1 : Dressing, Nom, Marque */}
          <div className="three-col-grid">
            <div className="form-group">
              <label className="form-label">Dressing</label>
              <select
                className="select-field"
                value={gender}
                onChange={function (event) {
                  setGender(event.target.value as 'Femme' | 'Homme' | 'Mixte');
                }}
              >
                <option value="Femme">Dressing Femme</option>
                <option value="Homme">Dressing Homme</option>
                <option value="Mixte">Mixte</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Nom de la pièce *</label>
              <input
                className="input-field"
                required
                placeholder="Ex. Trench-coat ceinturé"
                value={name}
                onChange={function (event) {
                  setName(event.target.value);
                }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Marque</label>
              <input
                className="input-field"
                placeholder="Ex. Sézane, COS…"
                value={brand}
                onChange={function (event) {
                  setBrand(event.target.value);
                }}
              />
            </div>
          </div>

          {/* Ligne 2 : Catégorie, Matière, Saison */}
          <div className="three-col-grid">
            <div className="form-group">
              <label className="form-label">Catégorie</label>
              <select
                className="select-field"
                value={category}
                onChange={function (event) {
                  setCategory(event.target.value as GarmentCategory);
                }}
              >
                {CATEGORIES.map(function (cat) {
                  return (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Matière</label>
              <select
                className="select-field"
                value={material}
                onChange={function (event) {
                  setMaterial(event.target.value as MaterialType);
                }}
              >
                {MATERIALS.map(function (mat) {
                  return (
                    <option key={mat} value={mat}>
                      {mat}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Saison</label>
              <select
                className="select-field"
                value={season}
                onChange={function (event) {
                  setSeason(event.target.value as Season);
                }}
              >
                {SEASONS.map(function (s) {
                  return (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {/* Ligne 3 : Couleur, Chaleur, Valeur revente */}
          <div className="three-col-grid">
            <div className="form-group">
              <label className="form-label">Couleur dominante</label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input
                  type="color"
                  value={colorHex}
                  onChange={function (event) {
                    setColorHex(event.target.value.toUpperCase());
                  }}
                  style={{ width: 42, height: 42, border: 'none', background: 'transparent', cursor: 'pointer' }}
                />
                <input
                  className="input-field"
                  value={colorName}
                  onChange={function (event) {
                    setColorName(event.target.value);
                  }}
                  placeholder="Nom de teinte"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Chaleur</label>
              <select
                className="select-field"
                value={warmthLevel}
                onChange={function (event) {
                  setWarmthLevel(Number(event.target.value) as 1 | 2 | 3);
                }}
              >
                <option value={1}>1 — Léger (été / intérieur)</option>
                <option value={2}>2 — Mi-saison</option>
                <option value={3}>3 — Chaud (&lt; 12 °C)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Valeur revente (€)</label>
              <input
                type="number"
                min={0}
                className="input-field"
                value={estimatedResalePrice}
                onChange={function (event) {
                  setEstimatedResalePrice(Number(event.target.value));
                }}
              />
            </div>
          </div>

          {/* Sélection multiple des occasions */}
          <div className="form-group">
            <label className="form-label">Occasions</label>
            <div className="tabs">
              {OCCASIONS.map(function (occasion) {
                const isSelected = occasions.includes(occasion);
                return (
                  <button
                    type="button"
                    key={occasion}
                    className={`tab-pill ${isSelected ? 'active' : ''}`}
                    onClick={function () {
                      toggleOccasion(occasion);
                    }}
                  >
                    {occasion}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Case à cocher : Imperméable */}
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 14 }}>
            <input
              type="checkbox"
              checked={waterproof}
              onChange={function (event) {
                setWaterproof(event.target.checked);
              }}
            />
            Pièce imperméable (recommandée les jours de pluie)
          </label>

          {/* Boutons Annuler / Enregistrer */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Annuler
            </button>
            <button type="submit" className="btn btn-primary">
              {initial ? 'Enregistrer les modifications' : 'Ajouter au dressing'}
            </button>
          </div>
        </form>
      </div>

      {/* Modale caméra affichée uniquement si `cameraOpen` est true */}
      {cameraOpen && (
        <CameraModal
          title="Prendre le vêtement en photo"
          initialFacingMode="environment"
          onCapture={handleCameraCapture}
          onClose={handleCloseCamera}
        />
      )}
    </div>
  );
}
