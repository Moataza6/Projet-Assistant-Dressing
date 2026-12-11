import { ChangeEvent, FormEvent, useState } from 'react';
import { Camera, Check, Shuffle, Sparkles, Upload, Wand2 } from 'lucide-react';
import { AISkill, Garment, Occasion, Outfit, UserProfile, WeatherData } from '../types/dressing';
import { buildSystemPromptFromSkills, callOpenRouterAgent } from '../services/openRouterApi';
import { CameraModal } from '../components/CameraModal';

/**
 * Props (paramètres) reçus par la page de création de tenues et d'essayage virtuel.
 */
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
const GENDER_TABS: Array<'Femme' | 'Homme' | 'Tout'> = ['Femme', 'Homme', 'Tout'];

/**
 * Convertit une image (URL ou chemin local) en Data URL (texte base64)
 * afin de pouvoir l'envoyer à l'IA pour l'essayage virtuel.
 */
async function convertImageUrlToDataUrl(url: string): Promise<string | null> {
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    // On attend que l'image soit complètement chargée en mémoire
    await new Promise<void>(function (resolve, reject) {
      img.onload = function () {
        resolve();
      };
      img.onerror = function () {
        reject();
      };
      img.src = url;
    });

    // On redimensionne l'image à 768px max pour ne pas envoyer un fichier trop lourd
    const maxDim = 768;
    const largestSide = Math.max(img.width || maxDim, img.height || maxDim);
    const scale = Math.min(1, maxDim / largestSide);

    const canvas = document.createElement('canvas');
    canvas.width = Math.round((img.width || maxDim) * scale);
    canvas.height = Math.round((img.height || maxDim) * scale);

    const context = canvas.getContext('2d');
    if (!context) {
      return url.startsWith('data:image') ? url : null;
    }

    context.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.82);
  } catch {
    return url.startsWith('data:image') ? url : null;
  }
}

/**
 * Choisit un vêtement au hasard dans `garments` parmi les catégories demandées.
 */
function pickRandomGarment(
  garments: Garment[],
  allowedCategories: Garment['category'][]
): Garment | undefined {
  const pool: Garment[] = [];
  for (const garment of garments) {
    if (allowedCategories.includes(garment.category)) {
      pool.push(garment);
    }
  }

  if (pool.length === 0) {
    return undefined;
  }

  const randomIndex = Math.floor(Math.random() * pool.length);
  return pool[randomIndex];
}

/**
 * Composant `OutfitCreatorPage` (déclaré avec une fonction classique `function`).
 * Permet de composer une tenue pièce par pièce, de l'essayer sur un avatar entier
 * grâce à l'IA, et de l'enregistrer dans les tenues.
 */
export function OutfitCreatorPage(props: OutfitCreatorPageProps) {
  const { wardrobe, outfits, profile, weather, skills, onSaveOutfit, onUpdateProfilePhoto } = props;

  // Image de l'avatar par défaut selon la photo du profil utilisateur
  const defaultAvatar =
    profile.userPhotoUrl && profile.userPhotoUrl.includes('homme')
      ? '/images/avatars/homme-corps.jpg'
      : '/images/avatars/femme-corps.jpg';

  // --- 1. ÉTATS LOCAUX (useState) ---
  const [genderFilter, setGenderFilter] = useState<'Femme' | 'Homme' | 'Tout'>('Femme');
  const [selectedIds, setSelectedIds] = useState<string[]>(['g-1', 'g-2', 'g-3', 'g-9']);
  const [outfitName, setOutfitName] = useState('Look Automne-Hiver');
  const [occasion, setOccasion] = useState<Occasion>('Travail');
  const [extraOutfitPhoto, setExtraOutfitPhoto] = useState<string | null>(null);
  const [tryOnResult, setTryOnResult] = useState<string>('');
  const [tryOnImageUrl, setTryOnImageUrl] = useState<string | null>(null);
  const [tryOnLoading, setTryOnLoading] = useState(false);
  const [cameraMode, setCameraMode] = useState<'selfie' | 'outfit' | null>(null);
  const [fullBodyAvatar, setFullBodyAvatar] = useState<string>(defaultAvatar);

  // --- 2. FILTRAGE ET PRÉPARATION DES DONNÉES ---

  // Liste des vêtements visibles selon le filtre Femme / Homme / Tout
  const visibleWardrobe: Garment[] = [];
  for (const garment of wardrobe) {
    const garmentGender = garment.gender || 'Femme';
    if (genderFilter === 'Tout') {
      visibleWardrobe.push(garment);
    } else if (genderFilter === 'Femme' && (garmentGender === 'Femme' || garmentGender === 'Mixte')) {
      visibleWardrobe.push(garment);
    } else if (genderFilter === 'Homme' && (garmentGender === 'Homme' || garmentGender === 'Mixte')) {
      visibleWardrobe.push(garment);
    }
  }

  // Liste des objets `Garment` correspondant aux identifiants sélectionnés
  const selectedGarments: Garment[] = [];
  for (const garment of wardrobe) {
    if (selectedIds.includes(garment.id)) {
      selectedGarments.push(garment);
    }
  }

  // On répartit les vêtements sélectionnés dans les emplacements visuels (de haut en bas)
  const topOrCoat = selectedGarments.find(function (g) {
    return g.category === 'Manteaux' || g.category === 'Hauts';
  });

  const secondTop = selectedGarments.find(function (g) {
    const isTopOrCoat = g.category === 'Hauts' || g.category === 'Manteaux';
    const isDifferentFromFirst = topOrCoat ? g.id !== topOrCoat.id : true;
    return isTopOrCoat && isDifferentFromFirst;
  });

  const bottomOrDress = selectedGarments.find(function (g) {
    return g.category === 'Bas' || g.category === 'Robes & Ensembles';
  });

  const shoes = selectedGarments.find(function (g) {
    return g.category === 'Chaussures';
  });

  // Tableau des 4 emplacements à afficher à droite de l'avatar
  const outfitSlots = [
    { label: 'Manteau / Haut', item: topOrCoat },
    { label: 'Couche 2', item: secondTop },
    { label: 'Bas / Robe', item: bottomOrDress },
    { label: 'Chaussures', item: shoes }
  ];

  // --- 3. FONCTIONS DE GESTION ---

  /**
   * Ajoute ou retire un vêtement de la sélection.
   * Si on ajoute un vêtement, il remplace l'éventuel vêtement déjà choisi dans la même catégorie.
   */
  function toggleSelect(garment: Garment) {
    setSelectedIds(function (previousIds) {
      if (previousIds.includes(garment.id)) {
        return previousIds.filter(function (id) {
          return id !== garment.id;
        });
      }

      // On cherche les autres vêtements de la même catégorie pour les retirer
      const idsToKeep: string[] = [];
      for (const id of previousIds) {
        const existingGarment = wardrobe.find(function (item) {
          return item.id === id;
        });
        if (!existingGarment || existingGarment.category !== garment.category) {
          idsToKeep.push(id);
        }
      }

      idsToKeep.push(garment.id);
      return idsToKeep;
    });

    // On réinitialise l'image d'essayage IA quand la tenue change
    setTryOnImageUrl(null);
  }

  /**
   * Compose une tenue aléatoire à partir des vêtements visibles.
   */
  function handleRandomizeOutfit() {
    const pickedGarments = [
      pickRandomGarment(visibleWardrobe, ['Manteaux']),
      pickRandomGarment(visibleWardrobe, ['Hauts']),
      pickRandomGarment(visibleWardrobe, ['Bas', 'Robes & Ensembles']),
      pickRandomGarment(visibleWardrobe, ['Chaussures'])
    ];

    const nextIds: string[] = [];
    for (const item of pickedGarments) {
      if (item) {
        nextIds.push(item.id);
      }
    }

    if (nextIds.length > 0) {
      setSelectedIds(nextIds);
      setTryOnImageUrl(null);
    }
  }

  /**
   * Charge une photo importée depuis l'appareil comme nouvel avatar.
   */
  function handleUserPhotoFile(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (!files || files.length === 0) {
      return;
    }

    const reader = new FileReader();
    reader.onload = function () {
      const url = String(reader.result);
      setFullBodyAvatar(url);
      onUpdateProfilePhoto(url);
    };
    reader.readAsDataURL(files[0]);
  }

  /**
   * Enregistre la tenue actuelle dans la liste des tenues de l'utilisateur.
   */
  function handleSaveLook(event: FormEvent) {
    event.preventDefault();
    if (selectedIds.length === 0 || !outfitName.trim()) {
      return;
    }

    onSaveOutfit({
      id: `o-${Date.now()}`,
      name: outfitName.trim(),
      garmentIds: selectedIds,
      occasion: occasion,
      isFavorite: false,
      createdAt: new Date().toISOString().slice(0, 10),
      aiGenerated: false
    });
    setOutfitName('');
  }

  /**
   * Lance l'essayage virtuel IA : envoie la photo de l'avatar et des vêtements à OpenRouter.
   */
  async function handleRunVirtualTryOn() {
    if (selectedGarments.length === 0 && !extraOutfitPhoto) {
      return;
    }

    setTryOnLoading(true);
    setTryOnImageUrl(null);

    const systemPrompt = buildSystemPromptFromSkills(skills, profile, weather, wardrobe);

    // Description textuelle de chaque vêtement sélectionné
    const garmentDescriptions: string[] = [];
    for (const garment of selectedGarments) {
      garmentDescriptions.push(`${garment.name} (${garment.colorName}, ${garment.material})`);
    }
    const piecesList = garmentDescriptions.join(', ') || 'la tenue photographiée';

    const prompt = `Habille la personne entière (de la tête aux pieds) sur la première image avec exactement ces vêtements : ${piecesList}. Conserve son visage, sa posture debout de la tête aux pieds et le fond studio beige #FAF7F2. Donne ensuite un court avis stylistique en français.`;

    // Préparation des images à envoyer à l'IA
    const images: string[] = [];
    const avatarData = await convertImageUrlToDataUrl(fullBodyAvatar);
    if (avatarData) {
      images.push(avatarData);
    }
    if (extraOutfitPhoto && extraOutfitPhoto.startsWith('data:image')) {
      images.push(extraOutfitPhoto);
    }
    for (const garment of selectedGarments) {
      const garmentData = await convertImageUrlToDataUrl(garment.imageUrl);
      if (garmentData) {
        images.push(garmentData);
      }
    }

    const result = await callOpenRouterAgent({
      apiKey: profile.openRouterApiKey,
      systemPrompt: systemPrompt,
      userText: prompt,
      imageUrls: images,
      requestImageOutput: true
    });

    setTryOnResult(result.text);
    if (result.generatedImageUrl) {
      setTryOnImageUrl(result.generatedImageUrl);
    }
    setTryOnLoading(false);
  }

  function handleSelectFemaleAvatar() {
    setFullBodyAvatar('/images/avatars/femme-corps.jpg');
    setTryOnImageUrl(null);
  }

  function handleSelectMaleAvatar() {
    setFullBodyAvatar('/images/avatars/homme-corps.jpg');
    setTryOnImageUrl(null);
  }

  function handleCameraCapture(dataUrl: string) {
    if (cameraMode === 'selfie') {
      setFullBodyAvatar(dataUrl);
      onUpdateProfilePhoto(dataUrl);
      setTryOnImageUrl(null);
    } else {
      setExtraOutfitPhoto(dataUrl);
    }
    setCameraMode(null);
  }

  function handleCloseCamera() {
    setCameraMode(null);
  }

  // --- 4. RENDU VISUEL (JSX) ---
  return (
    <div>
      {/* En-tête : titre, filtre Femme/Homme/Tout et bouton aléatoire */}
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          marginBottom: 24,
          flexWrap: 'wrap',
          gap: 12
        }}
      >
        <div>
          <p className="caption">CABINE D’ESSAYAGE EN PIED</p>
          <h1 className="h1">Créateur de tenues &amp; Avatar entier</h1>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <div className="ds-segmented">
            {GENDER_TABS.map(function (tab) {
              const isSelected = genderFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  className={`ds-segmented-btn ${isSelected ? 'active' : ''}`}
                  onClick={function () {
                    setGenderFilter(tab);
                    if (tab === 'Homme') {
                      setFullBodyAvatar('/images/avatars/homme-corps.jpg');
                    }
                    if (tab === 'Femme') {
                      setFullBodyAvatar('/images/avatars/femme-corps.jpg');
                    }
                  }}
                >
                  {tab === 'Tout' ? 'Tout' : `Dressing ${tab}`}
                </button>
              );
            })}
          </div>

          <button type="button" className="btn btn-secondary btn-sm" onClick={handleRandomizeOutfit}>
            <Shuffle size={14} /> Changer de tenue
          </button>
        </div>
      </header>

      <div className="two-col-grid" style={{ alignItems: 'start', marginBottom: 32 }}>
        {/* Colonne gauche : grille de sélection des vêtements */}
        <section className="card">
          <h2 className="h2" style={{ marginBottom: 12 }}>
            1. Choisissez les vêtements ({selectedIds.length})
          </h2>
          <p className="caption" style={{ marginBottom: 12 }}>
            Cliquez sur une pièce pour habiller l’avatar en direct (elle remplace la pièce de même catégorie).
          </p>

          <div
            className="wardrobe-grid"
            style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))', gap: 12 }}
          >
            {visibleWardrobe.map(function (garment) {
              const isSelected = selectedIds.includes(garment.id);
              return (
                <button
                  type="button"
                  key={garment.id}
                  onClick={function () {
                    toggleSelect(garment);
                  }}
                  className={`garment-card ${isSelected ? 'selected' : ''}`}
                  style={{ textAlign: 'left', cursor: 'pointer' }}
                >
                  <div className="garment-image-wrapper" style={{ marginBottom: 8 }}>
                    <span className="color-swatch" style={{ backgroundColor: garment.colorHex }} />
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
                    <img src={garment.imageUrl} alt={garment.name} />
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{garment.name}</div>
                  <div className="caption">{garment.category}</div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Colonne droite : Cabine Avatar entier, enregistrement et looks sauvegardés */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <h2 className="h2">2. Avatar entier (tête aux pieds)</h2>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className={`tab-pill ${fullBodyAvatar.includes('femme-corps') ? 'active' : ''}`}
                  onClick={handleSelectFemaleAvatar}
                >
                  Avatar Femme
                </button>
                <button
                  type="button"
                  className={`tab-pill ${fullBodyAvatar.includes('homme-corps') ? 'active' : ''}`}
                  onClick={handleSelectMaleAvatar}
                >
                  Avatar Homme
                </button>
              </div>
            </div>

            {/* Boutons caméra / import photo */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={function () {
                  setCameraMode('selfie');
                }}
              >
                <Camera size={14} /> Prendre ma photo
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={function () {
                  setCameraMode('outfit');
                }}
              >
                <Camera size={14} /> Photo d’une tenue
              </button>
              <label className="btn btn-secondary btn-sm">
                <Upload size={14} /> Importer photo
                <input type="file" accept="image/*" hidden onChange={handleUserPhotoFile} />
              </label>
            </div>

            {/* Cabine d'essayage : silhouette à gauche + liste des pièces à droite */}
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
              {/* Image de l'avatar ou résultat généré par l'IA */}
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
                  src={tryOnImageUrl || fullBodyAvatar}
                  alt="Avatar complet de la tête aux pieds"
                  style={{ width: '100%', height: 380, objectFit: 'contain' }}
                />
                {tryOnImageUrl && (
                  <span className="badge badge-sage" style={{ position: 'absolute', top: 10, left: 10 }}>
                    Essayage IA appliqué
                  </span>
                )}
              </div>

              {/* Panneau des pièces portées de haut en bas */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  justifyContent: 'space-between',
                  minWidth: 0
                }}
              >
                <div className="caption" style={{ fontWeight: 600 }}>
                  Tenue sélectionnée (haut → bas)
                </div>

                {outfitSlots.map(function (slot) {
                  const item = slot.item;
                  return (
                    <div
                      key={slot.label}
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
                            <div className="caption" style={{ fontSize: 10.5 }}>
                              {slot.label}
                            </div>
                            <div style={{ fontWeight: 600, fontSize: 12, lineHeight: 1.3, wordBreak: 'break-word' }}>
                              {item.name}
                            </div>
                          </div>
                        </>
                      ) : (
                        <div className="caption" style={{ padding: '10px 4px' }}>
                          {slot.label} : non sélectionné
                        </div>
                      )}
                    </div>
                  );
                })}

                {extraOutfitPhoto && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: 8,
                      background: '#fff',
                      borderRadius: 10,
                      border: '1px solid var(--ds-action-primary)',
                      minWidth: 0
                    }}
                  >
                    <img
                      src={extraOutfitPhoto}
                      alt="Photo tenue"
                      style={{ width: 42, height: 52, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }}
                    />
                    <span className="caption">Photo tenue ajoutée</span>
                  </div>
                )}
              </div>
            </div>

            <button
              className="btn btn-primary"
              onClick={handleRunVirtualTryOn}
              disabled={tryOnLoading || (selectedGarments.length === 0 && !extraOutfitPhoto)}
            >
              <Wand2 size={16} />{' '}
              {tryOnLoading
                ? 'Habillage de l’avatar en cours (quelques secondes)…'
                : 'Habiller l’avatar avec cette tenue (IA)'}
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

          {/* Formulaire pour sauvegarder le look */}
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
                  onChange={function (event) {
                    setOutfitName(event.target.value);
                  }}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Occasion</label>
                <select
                  className="select-field"
                  value={occasion}
                  onChange={function (event) {
                    setOccasion(event.target.value as Occasion);
                  }}
                >
                  {OCCASIONS.map(function (occ) {
                    return (
                      <option key={occ} value={occ}>
                        {occ}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>
            <button className="btn btn-primary" type="submit" disabled={selectedIds.length === 0}>
              Enregistrer la tenue ({selectedIds.length} pièces)
            </button>
          </form>

          {/* Liste des tenues déjà enregistrées */}
          <div className="card">
            <h3 className="h3" style={{ marginBottom: 10 }}>
              Tenues enregistrées ({outfits.length})
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {outfits.map(function (outfit) {
                return (
                  <div
                    key={outfit.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 12px',
                      background: 'var(--bg-primary)',
                      borderRadius: 10,
                      border: '1px solid var(--border-subtle)'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{outfit.name}</div>
                      <div className="caption">
                        {outfit.occasion} • {outfit.garmentIds.length} pièces
                      </div>
                    </div>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={function () {
                        setSelectedIds(outfit.garmentIds);
                        setTryOnImageUrl(null);
                      }}
                    >
                      Essayer
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Modale caméra ouverte uniquement quand `cameraMode` vaut 'selfie' ou 'outfit' */}
      {cameraMode && (
        <CameraModal
          title={cameraMode === 'selfie' ? 'Se prendre en photo (tête aux pieds)' : 'Prendre en photo une tenue'}
          initialFacingMode={cameraMode === 'selfie' ? 'user' : 'environment'}
          onCapture={handleCameraCapture}
          onClose={handleCloseCamera}
        />
      )}
    </div>
  );
}
