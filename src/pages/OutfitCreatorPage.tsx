import React, { useState } from 'react';
import { Camera, Check, Sparkles, Upload, Wand2 } from 'lucide-react';
import { AISkill, Garment, Occasion, Outfit, UserProfile, WeatherData } from '../types/dressing';
import { buildSystemPromptFromSkills, callOpenRouterAgent } from '../services/openRouterApi';
import { CameraModal } from '../components/CameraModal';

interface OutfitCreatorPageProps {
  wardrobe: Garment[];
  outfits: Outfit[];
  profile: UserProfile;
  weather: WeatherData;
  skills: AISkill[];
  onSaveOutfit: (outfit: Outfit) => void;
  onUpdateProfilePhoto: (photoUrl: string) => void;
}

const OCCASIONS: Occasion[] = ['Travail', 'Week-end', 'Sport', 'Soirée', 'Voyage'];

export const OutfitCreatorPage: React.FC<OutfitCreatorPageProps> = ({
  wardrobe,
  outfits,
  profile,
  weather,
  skills,
  onSaveOutfit,
  onUpdateProfilePhoto
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>(['g-1', 'g-2', 'g-3']);
  const [outfitName, setOutfitName] = useState('Look Automne-Hiver');
  const [occasion, setOccasion] = useState<Occasion>('Travail');
  const [extraOutfitPhoto, setExtraOutfitPhoto] = useState<string | null>(null);
  const [tryOnResult, setTryOnResult] = useState<string>('');
  const [tryOnImageUrl, setTryOnImageUrl] = useState<string | null>(null);
  const [tryOnLoading, setTryOnLoading] = useState(false);
  const [cameraMode, setCameraMode] = useState<'selfie' | 'outfit' | null>(null);

  const selectedGarments = wardrobe.filter((g) => selectedIds.includes(g.id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleUserPhotoFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onUpdateProfilePhoto(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleSaveLook = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0 || !outfitName.trim()) return;
    onSaveOutfit({
      id: `o-${Date.now()}`,
      name: outfitName.trim(),
      garmentIds: selectedIds,
      occasion,
      isFavorite: false,
      createdAt: new Date().toISOString().slice(0, 10),
      aiGenerated: false
    });
    setOutfitName('');
  };

  const runVirtualTryOn = async () => {
    if (selectedGarments.length === 0 && !extraOutfitPhoto) return;
    setTryOnLoading(true);
    setTryOnImageUrl(null);
    const systemPrompt = buildSystemPromptFromSkills(skills, profile, weather, wardrobe);
    const piecesList = selectedGarments.map((g) => `${g.name} (${g.colorName}, ${g.material})`).join(', ');
    const prompt = `Génère une image réaliste d'essayage virtuel montrant la personne sur la photo portant : ${piecesList || 'la tenue photographiée'}. Respecte sa morphologie (${profile.morphology}, ${profile.measurements.heightCm} cm) et donne ensuite une analyse stylistique en français.`;

    const images: string[] = [];
    if (profile.userPhotoUrl?.startsWith('data:image')) images.push(profile.userPhotoUrl);
    if (extraOutfitPhoto?.startsWith('data:image')) images.push(extraOutfitPhoto);
    selectedGarments.forEach((g) => {
      if (g.imageUrl.startsWith('data:image/jpeg') || g.imageUrl.startsWith('data:image/png')) {
        images.push(g.imageUrl);
      }
    });

    const { text, generatedImageUrl } = await callOpenRouterAgent({
      apiKey: profile.openRouterApiKey,
      systemPrompt,
      userText: prompt,
      imageUrls: images,
      requestImageOutput: true
    });

    setTryOnResult(text);
    if (generatedImageUrl) {
      setTryOnImageUrl(generatedImageUrl);
    }
    setTryOnLoading(false);
  };

  return (
    <div>
      <header style={{ marginBottom: 24 }}>
        <p className="caption">STUDIO DE COMPOSITION & SIMULATION</p>
        <h1 className="h1">Créateur de tenues & Essayage virtuel IA</h1>
      </header>

      <div className="two-col-grid" style={{ alignItems: 'start', marginBottom: 32 }}>
        {/* Colonne gauche : sélection des vêtements */}
        <section className="card">
          <h2 className="h2" style={{ marginBottom: 12 }}>1. Sélectionnez vos pièces ({selectedIds.length})</h2>
          <div className="wardrobe-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12 }}>
            {wardrobe.map((g) => {
              const isSelected = selectedIds.includes(g.id);
              return (
                <button
                  type="button"
                  key={g.id}
                  onClick={() => toggleSelect(g.id)}
                  className={`garment-card ${isSelected ? 'selected' : ''}`}
                  style={{ textAlign: 'left', cursor: 'pointer' }}
                >
                  <div className="garment-image-wrapper" style={{ marginBottom: 8 }}>
                    <span className="color-swatch" style={{ backgroundColor: g.colorHex }} />
                    {isSelected && (
                      <span
                        style={{
                          position: 'absolute',
                          top: 8,
                          right: 8,
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          background: 'var(--accent-primary)',
                          color: '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <Check size={14} />
                      </span>
                    )}
                    <img src={g.imageUrl} alt={g.name} />
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{g.name}</div>
                  <div className="caption">{g.category}</div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Colonne droite : Enregistrement + Essayage virtuel IA */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <form onSubmit={handleSaveLook} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 className="h2">2. Enregistrer le look</h2>
            <div className="two-col-grid">
              <div className="form-group">
                <label className="form-label">Nom de la tenue</label>
                <input
                  className="input-field"
                  required
                  placeholder="Ex. Tailoring minimaliste"
                  value={outfitName}
                  onChange={(e) => setOutfitName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Occasion</label>
                <select
                  className="select-field"
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value as Occasion)}
                >
                  {OCCASIONS.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
            </div>
            <button className="btn btn-primary" type="submit" disabled={selectedIds.length === 0}>
              Enregistrer la tenue ({selectedIds.length} pièces)
            </button>
          </form>

          {/* Studio Essayage Virtuel IA */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <h2 className="h2">3. Essayage Virtuel IA</h2>
            </div>
            <p className="caption">
              Prenez-vous en photo avec votre caméra et/ou photographiez une tenue pour vous voir en simulation IA.
            </p>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setCameraMode('selfie')}
              >
                <Camera size={14} /> Se prendre en photo (Caméra)
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setCameraMode('outfit')}
              >
                <Camera size={14} /> Prendre en photo une tenue
              </button>
              <label className="btn btn-secondary btn-sm">
                <Upload size={14} /> Importer ma photo
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => handleUserPhotoFile(e.target.files?.[0])}
                />
              </label>
            </div>

            {/* Canvas visuel combiné : portrait + tenue photographiée + pièces */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '140px 1fr',
                gap: 14,
                padding: 14,
                background: 'var(--bg-primary)',
                borderRadius: 12,
                border: '1px solid var(--border-subtle)',
                alignItems: 'center'
              }}
            >
              <div
                style={{
                  width: 140,
                  height: 180,
                  borderRadius: 10,
                  background: 'var(--bg-elevated)',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  padding: 8
                }}
              >
                {profile.userPhotoUrl ? (
                  <img src={profile.userPhotoUrl} alt="Portrait" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <span className="caption">Votre photo apparaîtra ici</span>
                )}
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {extraOutfitPhoto && (
                  <div style={{ width: 76, textAlign: 'center' }}>
                    <img
                      src={extraOutfitPhoto}
                      alt="Tenue capturée"
                      style={{ width: 76, height: 96, objectFit: 'cover', borderRadius: 8, border: '2px solid var(--accent-primary)' }}
                    />
                    <div className="caption" style={{ fontSize: 10.5, marginTop: 4 }}>Photo tenue</div>
                  </div>
                )}
                {selectedGarments.map((g) => (
                  <div key={g.id} style={{ width: 76, textAlign: 'center' }}>
                    <img
                      src={g.imageUrl}
                      alt={g.name}
                      style={{ width: 76, height: 96, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border-subtle)' }}
                    />
                    <div className="caption" style={{ fontSize: 10.5, marginTop: 4 }}>{g.category}</div>
                  </div>
                ))}
              </div>
            </div>

            <button
              className="btn btn-primary"
              onClick={runVirtualTryOn}
              disabled={tryOnLoading || (selectedGarments.length === 0 && !extraOutfitPhoto)}
            >
              <Wand2 size={16} /> {tryOnLoading ? 'Génération de l’essayage IA…' : 'Me voir avec cette tenue (IA)'}
            </button>

            {tryOnImageUrl && (
              <div className="card" style={{ padding: 12, textAlign: 'center' }}>
                <p className="caption" style={{ marginBottom: 8 }}>Rendu visuel généré par l’IA</p>
                <img
                  src={tryOnImageUrl}
                  alt="Simulation essayage virtuel IA"
                  style={{ maxWidth: '100%', maxHeight: 420, borderRadius: 12, border: '1px solid var(--border-subtle)' }}
                />
              </div>
            )}

            {tryOnResult && (
              <div className="ai-bubble" style={{ whiteSpace: 'pre-wrap', fontSize: 13.5 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, marginBottom: 6 }}>
                  <Sparkles size={14} /> Résultat de l’essayage virtuel
                </div>
                {tryOnResult}
              </div>
            )}
          </div>

          {/* Looks enregistrés */}
          <div className="card">
            <h3 className="h3" style={{ marginBottom: 10 }}>Tenues enregistrées ({outfits.length})</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {outfits.map((o) => (
                <div key={o.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'var(--bg-primary)', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{o.name}</div>
                    <div className="caption">{o.occasion} • {o.garmentIds.length} pièces</div>
                  </div>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => setSelectedIds(o.garmentIds)}
                  >
                    Charger
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {cameraMode && (
        <CameraModal
          title={cameraMode === 'selfie' ? 'Se prendre en photo' : 'Prendre en photo une tenue'}
          initialFacingMode={cameraMode === 'selfie' ? 'user' : 'environment'}
          onCapture={(dataUrl) => {
            if (cameraMode === 'selfie') {
              onUpdateProfilePhoto(dataUrl);
            } else {
              setExtraOutfitPhoto(dataUrl);
            }
            setCameraMode(null);
          }}
          onClose={() => setCameraMode(null)}
        />
      )}
    </div>
  );
};
