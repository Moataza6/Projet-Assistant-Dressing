import React, { useMemo, useState } from 'react';
import { Camera, Check, Shuffle, Sparkles, Upload, Wand2 } from 'lucide-react';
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
  const [genderFilter, setGenderFilter] = useState<'Femme' | 'Homme' | 'Tout'>('Femme');
  const [selectedIds, setSelectedIds] = useState<string[]>(['g-1', 'g-2', 'g-3', 'g-9']);
  const [outfitName, setOutfitName] = useState('Look Automne-Hiver');
  const [occasion, setOccasion] = useState<Occasion>('Travail');
  const [extraOutfitPhoto, setExtraOutfitPhoto] = useState<string | null>(null);
  const [tryOnResult, setTryOnResult] = useState<string>('');
  const [tryOnImageUrl, setTryOnImageUrl] = useState<string | null>(null);
  const [tryOnLoading, setTryOnLoading] = useState(false);
  const [cameraMode, setCameraMode] = useState<'selfie' | 'outfit' | null>(null);
  const [fullBodyAvatar, setFullBodyAvatar] = useState<string>(
    profile.userPhotoUrl?.includes('homme')
      ? '/images/avatars/homme-corps.jpg'
      : '/images/avatars/femme-corps.jpg'
  );

  const visibleWardrobe = useMemo(() => {
    return wardrobe.filter((g) => {
      const gGender = g.gender ?? 'Femme';
      if (genderFilter === 'Femme') return gGender === 'Femme' || gGender === 'Mixte';
      if (genderFilter === 'Homme') return gGender === 'Homme' || gGender === 'Mixte';
      return true;
    });
  }, [wardrobe, genderFilter]);

  const selectedGarments = wardrobe.filter((g) => selectedIds.includes(g.id));

  // Emplacements visuels sur la silhouette (haut/manteau, bas/robe, chaussures)
  const topOrCoat = selectedGarments.find((g) => g.category === 'Manteaux' || g.category === 'Hauts');
  const secondTop = selectedGarments.find(
    (g) => (g.category === 'Hauts' || g.category === 'Manteaux') && g.id !== topOrCoat?.id
  );
  const bottomOrDress = selectedGarments.find(
    (g) => g.category === 'Bas' || g.category === 'Robes & Ensembles'
  );
  const shoes = selectedGarments.find((g) => g.category === 'Chaussures');

  const toggleSelect = (garment: Garment) => {
    setSelectedIds((prev) => {
      if (prev.includes(garment.id)) {
        return prev.filter((x) => x !== garment.id);
      }
      // Remplace automatiquement la pièce de même catégorie (sauf Hauts+Manteaux cumulables)
      const sameCatIds = wardrobe
        .filter((g) => g.category === garment.category && g.id !== garment.id)
        .map((g) => g.id);
      return [...prev.filter((id) => !sameCatIds.includes(id)), garment.id];
    });
    setTryOnImageUrl(null);
  };

  const randomizeOutfit = () => {
    const pick = (cats: Garment['category'][]) => {
      const pool = visibleWardrobe.filter((g) => cats.includes(g.category));
      return pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : undefined;
    };
    const next = [
      pick(['Manteaux']),
      pick(['Hauts']),
      pick(['Bas', 'Robes & Ensembles']),
      pick(['Chaussures'])
    ]
      .filter((x): x is Garment => Boolean(x))
      .map((x) => x.id);
    if (next.length > 0) {
      setSelectedIds(next);
      setTryOnImageUrl(null);
    }
  };

  const handleUserPhotoFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result);
      setFullBodyAvatar(url);
      onUpdateProfilePhoto(url);
    };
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

  const urlToDataUrl = async (url: string): Promise<string | null> => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject();
        img.src = url;
      });
      const maxDim = 768;
      const scale = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round((img.width || maxDim) * scale);
      canvas.height = Math.round((img.height || maxDim) * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) return url.startsWith('data:image') ? url : null;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.82);
    } catch {
      return url.startsWith('data:image') ? url : null;
    }
  };

  const runVirtualTryOn = async () => {
    if (selectedGarments.length === 0 && !extraOutfitPhoto) return;
    setTryOnLoading(true);
    setTryOnImageUrl(null);
    const systemPrompt = buildSystemPromptFromSkills(skills, profile, weather, wardrobe);
    const piecesList = selectedGarments.map((g) => `${g.name} (${g.colorName}, ${g.material})`).join(', ');
    const prompt = `Habille la personne entière (de la tête aux pieds) sur la première image avec exactement ces vêtements : ${piecesList || 'la tenue photographiée'}. Conserve son visage, sa posture debout de la tête aux pieds et le fond studio beige #FAF7F2. Donne ensuite un court avis stylistique en français.`;

    const images: string[] = [];
    const avatarData = await urlToDataUrl(fullBodyAvatar);
    if (avatarData) images.push(avatarData);
    if (extraOutfitPhoto?.startsWith('data:image')) images.push(extraOutfitPhoto);
    for (const g of selectedGarments) {
      const gData = await urlToDataUrl(g.imageUrl);
      if (gData) images.push(gData);
    }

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
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <p className="caption">CABINE D’ESSAYAGE EN PIED</p>
          <h1 className="h1">Créateur de tenues & Avatar entier</h1>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <div className="ds-segmented">
            {(['Femme', 'Homme', 'Tout'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                className={`ds-segmented-btn ${genderFilter === tab ? 'active' : ''}`}
                onClick={() => {
                  setGenderFilter(tab);
                  if (tab === 'Homme') setFullBodyAvatar('/images/avatars/homme-corps.jpg');
                  if (tab === 'Femme') setFullBodyAvatar('/images/avatars/femme-corps.jpg');
                }}
              >
                {tab === 'Tout' ? 'Tout' : `Dressing ${tab}`}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={randomizeOutfit}>
            <Shuffle size={14} /> Changer de tenue
          </button>
        </div>
      </header>

      <div className="two-col-grid" style={{ alignItems: 'start', marginBottom: 32 }}>
        {/* Colonne gauche : sélection des vêtements */}
        <section className="card">
          <h2 className="h2" style={{ marginBottom: 12 }}>1. Choisissez les vêtements ({selectedIds.length})</h2>
          <p className="caption" style={{ marginBottom: 12 }}>
            Cliquez sur une pièce pour habiller l’avatar en direct (elle remplace la pièce de même catégorie).
          </p>
          <div className="wardrobe-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))', gap: 12 }}>
            {visibleWardrobe.map((g) => {
              const isSelected = selectedIds.includes(g.id);
              return (
                <button
                  type="button"
                  key={g.id}
                  onClick={() => toggleSelect(g)}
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

        {/* Colonne droite : Cabine Avatar entier de la tête aux pieds */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <h2 className="h2">2. Avatar entier (tête aux pieds)</h2>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className={`tab-pill ${fullBodyAvatar.includes('femme-corps') ? 'active' : ''}`}
                  onClick={() => {
                    setFullBodyAvatar('/images/avatars/femme-corps.jpg');
                    setTryOnImageUrl(null);
                  }}
                >
                  Avatar Femme
                </button>
                <button
                  type="button"
                  className={`tab-pill ${fullBodyAvatar.includes('homme-corps') ? 'active' : ''}`}
                  onClick={() => {
                    setFullBodyAvatar('/images/avatars/homme-corps.jpg');
                    setTryOnImageUrl(null);
                  }}
                >
                  Avatar Homme
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCameraMode('selfie')}>
                <Camera size={14} /> Prendre ma photo
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCameraMode('outfit')}>
                <Camera size={14} /> Photo d’une tenue
              </button>
              <label className="btn btn-secondary btn-sm">
                <Upload size={14} /> Importer photo
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => handleUserPhotoFile(e.target.files?.[0])}
                />
              </label>
            </div>

            {/* Cabine d'essayage : Avatar entier + Panneau des pièces portées de haut en bas */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1.05fr) minmax(0, 1fr)',
                gap: 12,
                padding: 12,
                background: 'var(--ds-bg-canvas)',
                borderRadius: 14,
                border: '1px solid var(--ds-border-subtle)',
                alignItems: 'stretch',
                overflow: 'hidden'
              }}
            >
              {/* Silhouette tête aux pieds (ou résultat IA généré) */}
              <div
                style={{
                  position: 'relative',
                  background: '#FAF7F2',
                  borderRadius: 12,
                  border: '1px solid var(--ds-border-subtle)',
                  overflow: 'hidden',
                  minHeight: 380,
                  minWidth: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <img
                  src={tryOnImageUrl ?? fullBodyAvatar}
                  alt="Avatar complet de la tête aux pieds"
                  style={{ width: '100%', height: 380, objectFit: 'contain' }}
                />
                {tryOnImageUrl && (
                  <span
                    className="badge badge-sage"
                    style={{ position: 'absolute', top: 10, left: 10 }}
                  >
                    Essayage IA appliqué
                  </span>
                )}
              </div>

              {/* Tenue superposée de haut en bas */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'space-between', minWidth: 0 }}>
                <div className="caption" style={{ fontWeight: 600 }}>Tenue sélectionnée (haut → bas)</div>

                {[
                  { label: 'Manteau / Haut', item: topOrCoat },
                  { label: 'Couche 2', item: secondTop },
                  { label: 'Bas / Robe', item: bottomOrDress },
                  { label: 'Chaussures', item: shoes }
                ].map(({ label, item }) => (
                  <div
                    key={label}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: 8,
                      background: '#FFFFFF',
                      borderRadius: 10,
                      border: '1px solid var(--ds-border-subtle)',
                      minWidth: 0,
                      width: '100%',
                      overflow: 'hidden'
                    }}
                  >
                    {item ? (
                      <>
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          style={{ width: 42, height: 52, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }}
                        />
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div className="caption" style={{ fontSize: 10.5 }}>{label}</div>
                          <div style={{ fontWeight: 600, fontSize: 12, lineHeight: 1.3, wordBreak: 'break-word' }}>
                            {item.name}
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="caption" style={{ padding: '10px 4px' }}>{label} : non sélectionné</div>
                    )}
                  </div>
                ))}

                {extraOutfitPhoto && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 8, background: '#fff', borderRadius: 10, border: '1px solid var(--ds-action-primary)', minWidth: 0 }}>
                    <img src={extraOutfitPhoto} alt="Photo tenue" style={{ width: 42, height: 52, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }} />
                    <span className="caption">Photo tenue ajoutée</span>
                  </div>
                )}
              </div>
            </div>

            <button
              className="btn btn-primary"
              onClick={runVirtualTryOn}
              disabled={tryOnLoading || (selectedGarments.length === 0 && !extraOutfitPhoto)}
            >
              <Wand2 size={16} /> {tryOnLoading ? 'Habillage de l’avatar en cours (quelques secondes)…' : 'Habiller l’avatar avec cette tenue (IA)'}
            </button>

            {tryOnResult && (
              <div className="ai-bubble" style={{ whiteSpace: 'pre-wrap', fontSize: 13.5 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, marginBottom: 6 }}>
                  <Sparkles size={14} /> Avis styliste sur cette tenue
                </div>
                {tryOnResult}
              </div>
            )}
          </div>

          {/* Enregistrer le look */}
          <form onSubmit={handleSaveLook} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 className="h2">3. Enregistrer cette tenue</h2>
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
                    onClick={() => {
                      setSelectedIds(o.garmentIds);
                      setTryOnImageUrl(null);
                    }}
                  >
                    Essayer
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {cameraMode && (
        <CameraModal
          title={cameraMode === 'selfie' ? 'Se prendre en photo (tête aux pieds)' : 'Prendre en photo une tenue'}
          initialFacingMode={cameraMode === 'selfie' ? 'user' : 'environment'}
          onCapture={(dataUrl) => {
            if (cameraMode === 'selfie') {
              setFullBodyAvatar(dataUrl);
              onUpdateProfilePhoto(dataUrl);
              setTryOnImageUrl(null);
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
