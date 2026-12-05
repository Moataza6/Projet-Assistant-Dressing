import React, { useState } from 'react';
import { Camera, Upload, X } from 'lucide-react';
import { Garment, GarmentCategory, MaterialType, Occasion, Season } from '../types/dressing';
import { extractDominantHexFromImage } from '../services/colorApi';
import { makeGarmentIllustration } from '../data/initialData';
import { CameraModal } from './CameraModal';

interface GarmentModalProps {
  initial?: Garment | null;
  onClose: () => void;
  onSave: (garment: Garment) => void;
}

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

export const GarmentModal: React.FC<GarmentModalProps> = ({ initial, onClose, onSave }) => {
  const [name, setName] = useState(initial?.name ?? '');
  const [category, setCategory] = useState<GarmentCategory>(initial?.category ?? 'Hauts');
  const [gender, setGender] = useState<'Femme' | 'Homme' | 'Mixte'>(initial?.gender ?? 'Femme');
  const [colorHex, setColorHex] = useState(initial?.colorHex ?? '#C8B39A');
  const [colorName, setColorName] = useState(initial?.colorName ?? 'Sandy Beige');
  const [material, setMaterial] = useState<MaterialType>(initial?.material ?? 'Coton');
  const [occasions, setOccasions] = useState<Occasion[]>(initial?.occasions ?? ['Travail']);
  const [season, setSeason] = useState<Season>(initial?.season ?? 'Toutes saisons');
  const [waterproof, setWaterproof] = useState(initial?.waterproof ?? false);
  const [warmthLevel, setWarmthLevel] = useState<1 | 2 | 3>(initial?.warmthLevel ?? 2);
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? '');
  const [estimatedResalePrice, setEstimatedResalePrice] = useState(
    initial?.estimatedResalePrice ?? 45
  );
  const [brand, setBrand] = useState(initial?.brand ?? '');
  const [cameraOpen, setCameraOpen] = useState(false);

  const applyPhotoDataUrl = async (dataUrl: string) => {
    setImageUrl(dataUrl);
    const dominant = await extractDominantHexFromImage(dataUrl);
    setColorHex(dominant);
    setColorName(`Teinte extraite (${dominant})`);
  };

  const handleImageFile = async (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      await applyPhotoDataUrl(String(reader.result));
    };
    reader.readAsDataURL(file);
  };

  const toggleOccasion = (occ: Occasion) => {
    setOccasions((prev) =>
      prev.includes(occ) ? (prev.length > 1 ? prev.filter((o) => o !== occ) : prev) : [...prev, occ]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const shapeMap: Record<GarmentCategory, 'coat' | 'top' | 'pants' | 'shoes' | 'dress' | 'bag'> = {
      Manteaux: 'coat',
      Hauts: 'top',
      Bas: 'pants',
      Chaussures: 'shoes',
      'Robes & Ensembles': 'dress',
      Accessoires: 'bag'
    };

    const finalImage = imageUrl || makeGarmentIllustration(name.trim(), colorHex, shapeMap[category]);

    onSave({
      id: initial?.id ?? `g-${Date.now()}`,
      name: name.trim(),
      category,
      gender,
      colorHex,
      colorName: colorName.trim() || colorHex,
      material,
      occasions,
      season,
      waterproof,
      warmthLevel,
      imageUrl: finalImage,
      isFavorite: initial?.isFavorite ?? false,
      wearCount: initial?.wearCount ?? 0,
      lastWornDate: initial?.lastWornDate,
      estimatedResalePrice: Number(estimatedResalePrice) || 0,
      brand: brand.trim() || undefined
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 className="h2">{initial ? 'Modifier la pièce' : 'Ajouter un vêtement'}</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Fermer">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Photo upload / caméra */}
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
              <p className="form-label" style={{ marginBottom: 6 }}>Photo du vêtement (extraction couleur auto)</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setCameraOpen(true)}
                >
                  <Camera size={14} /> Prendre en photo (Caméra)
                </button>
                <label className="btn btn-secondary btn-sm">
                  <Upload size={14} /> Importer une image
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => handleImageFile(e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="three-col-grid">
            <div className="form-group">
              <label className="form-label">Dressing</label>
              <select
                className="select-field"
                value={gender}
                onChange={(e) => setGender(e.target.value as 'Femme' | 'Homme' | 'Mixte')}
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
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Marque</label>
              <input
                className="input-field"
                placeholder="Ex. Sézane, COS…"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
              />
            </div>
          </div>

          <div className="three-col-grid">
            <div className="form-group">
              <label className="form-label">Catégorie</label>
              <select
                className="select-field"
                value={category}
                onChange={(e) => setCategory(e.target.value as GarmentCategory)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Matière</label>
              <select
                className="select-field"
                value={material}
                onChange={(e) => setMaterial(e.target.value as MaterialType)}
              >
                {MATERIALS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Saison</label>
              <select
                className="select-field"
                value={season}
                onChange={(e) => setSeason(e.target.value as Season)}
              >
                {SEASONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="three-col-grid">
            <div className="form-group">
              <label className="form-label">Couleur dominante</label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input
                  type="color"
                  value={colorHex}
                  onChange={(e) => setColorHex(e.target.value.toUpperCase())}
                  style={{ width: 42, height: 42, border: 'none', background: 'transparent', cursor: 'pointer' }}
                />
                <input
                  className="input-field"
                  value={colorName}
                  onChange={(e) => setColorName(e.target.value)}
                  placeholder="Nom de teinte"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Chaleur</label>
              <select
                className="select-field"
                value={warmthLevel}
                onChange={(e) => setWarmthLevel(Number(e.target.value) as 1 | 2 | 3)}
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
                onChange={(e) => setEstimatedResalePrice(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Occasions</label>
            <div className="tabs">
              {OCCASIONS.map((occ) => (
                <button
                  type="button"
                  key={occ}
                  className={`tab-pill ${occasions.includes(occ) ? 'active' : ''}`}
                  onClick={() => toggleOccasion(occ)}
                >
                  {occ}
                </button>
              ))}
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 14 }}>
            <input
              type="checkbox"
              checked={waterproof}
              onChange={(e) => setWaterproof(e.target.checked)}
            />
            Pièce imperméable (recommandée les jours de pluie)
          </label>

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

      {cameraOpen && (
        <CameraModal
          title="Prendre le vêtement en photo"
          initialFacingMode="environment"
          onCapture={async (dataUrl) => {
            setCameraOpen(false);
            await applyPhotoDataUrl(dataUrl);
          }}
          onClose={() => setCameraOpen(false)}
        />
      )}
    </div>
  );
};
