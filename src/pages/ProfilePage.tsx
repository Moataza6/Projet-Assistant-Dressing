import { ChangeEvent, FormEvent, useState } from 'react';
import { Camera, RotateCcw, Save, Upload, User } from 'lucide-react';
import { UserProfile } from '../types/dressing';
import { searchCityCoordinates } from '../services/weatherApi';
import { CameraModal } from '../components/CameraModal';

/**
 * Props (paramètres) reçus par la page de profil utilisateur.
 */
interface ProfilePageProps {
  profile: UserProfile;
  onSaveProfile: (p: UserProfile) => void;
  onResetAllData: () => void;
}

const STYLES: UserProfile['stylePreference'][] = ['Minimaliste', 'Chic', 'Streetwear', 'Classique'];

/**
 * Composant `ProfilePage` (déclaré avec une fonction classique `function`).
 * Permet de modifier les informations personnelles, les mensurations et la photo d'avatar.
 */
export function ProfilePage(props: ProfilePageProps) {
  const { profile, onSaveProfile, onResetAllData } = props;

  // --- 1. ÉTATS LOCAUX (useState) ---
  // Copie locale du profil pour pouvoir modifier les champs avant de cliquer sur "Enregistrer"
  const [form, setForm] = useState<UserProfile>(profile);
  // Affiche un message "Profil enregistré ✓" pendant 3 secondes après la sauvegarde
  const [savedNotice, setSavedNotice] = useState(false);
  // Contrôle l'ouverture de la modale caméra
  const [cameraOpen, setCameraOpen] = useState(false);

  // --- 2. FONCTIONS DE GESTION ---

  /**
   * Lit un fichier photo choisi par l'utilisateur et le met dans `form.userPhotoUrl`.
   */
  function handlePhotoFile(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (!files || files.length === 0) {
      return;
    }

    const reader = new FileReader();
    reader.onload = function () {
      const dataUrl = String(reader.result);
      setForm(function (previousForm) {
        return { ...previousForm, userPhotoUrl: dataUrl };
      });
    };
    reader.readAsDataURL(files[0]);
  }

  /**
   * Enregistre le profil : si la ville a changé, on cherche ses coordonnées GPS avant de sauvegarder.
   */
  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    let updatedProfile: UserProfile = { ...form };

    if (form.city !== profile.city) {
      const coords = await searchCityCoordinates(form.city);
      if (coords) {
        updatedProfile = {
          ...updatedProfile,
          city: coords.name,
          latitude: coords.latitude,
          longitude: coords.longitude
        };
      }
    }

    onSaveProfile(updatedProfile);
    setSavedNotice(true);
    setTimeout(function () {
      setSavedNotice(false);
    }, 3000);
  }

  function handleOpenCamera() {
    setCameraOpen(true);
  }

  function handleCloseCamera() {
    setCameraOpen(false);
  }

  function handleCameraCapture(dataUrl: string) {
    setForm(function (previousForm) {
      return { ...previousForm, userPhotoUrl: dataUrl };
    });
    setCameraOpen(false);
  }

  // --- 3. RENDU VISUEL (JSX) ---
  return (
    <div>
      <header style={{ marginBottom: 24 }}>
        <p className="caption">COMPTE &amp; PRÉFÉRENCES</p>
        <h1 className="h1">Mon Profil &amp; Configuration IA</h1>
      </header>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 820 }}>
        {/* Bloc 1 : Informations générales et style */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <User size={18} />
            <h2 className="h2">Informations &amp; Style</h2>
          </div>

          <div className="two-col-grid">
            <div className="form-group">
              <label className="form-label">Nom complet</label>
              <input
                className="input-field"
                value={form.name}
                onChange={function (event) {
                  setForm({ ...form, name: event.target.value });
                }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Ville par défaut</label>
              <input
                className="input-field"
                value={form.city}
                onChange={function (event) {
                  setForm({ ...form, city: event.target.value });
                }}
              />
            </div>
          </div>

          <div className="two-col-grid">
            <div className="form-group">
              <label className="form-label">Préférence stylistique</label>
              <select
                className="select-field"
                value={form.stylePreference}
                onChange={function (event) {
                  setForm({
                    ...form,
                    stylePreference: event.target.value as UserProfile['stylePreference']
                  });
                }}
              >
                {STYLES.map(function (styleName) {
                  return (
                    <option key={styleName} value={styleName}>
                      {styleName}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Morphologie</label>
              <input
                className="input-field"
                value={form.morphology}
                onChange={function (event) {
                  setForm({ ...form, morphology: event.target.value });
                }}
              />
            </div>
          </div>
        </section>

        {/* Bloc 2 : Mensurations */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 className="h2">Mensurations</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Taille (cm)</label>
              <input
                type="number"
                className="input-field"
                value={form.measurements.heightCm}
                onChange={function (event) {
                  setForm({
                    ...form,
                    measurements: { ...form.measurements, heightCm: Number(event.target.value) }
                  });
                }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Taille haut</label>
              <input
                className="input-field"
                value={form.measurements.topSize}
                onChange={function (event) {
                  setForm({
                    ...form,
                    measurements: { ...form.measurements, topSize: event.target.value }
                  });
                }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Taille bas</label>
              <input
                className="input-field"
                value={form.measurements.bottomSize}
                onChange={function (event) {
                  setForm({
                    ...form,
                    measurements: { ...form.measurements, bottomSize: event.target.value }
                  });
                }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Pointure</label>
              <input
                type="number"
                className="input-field"
                value={form.measurements.shoeSize}
                onChange={function (event) {
                  setForm({
                    ...form,
                    measurements: { ...form.measurements, shoeSize: Number(event.target.value) }
                  });
                }}
              />
            </div>
          </div>
        </section>

        {/* Bloc 3 : Photo pour l'essayage virtuel */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Camera size={18} />
            <h2 className="h2">Ma photo pour l’essayage virtuel</h2>
          </div>
          <p className="caption">
            Prenez-vous en photo avec votre appareil photo ou importez un portrait pour les simulations d’essayage.
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <div
              style={{
                width: 96,
                height: 120,
                borderRadius: 12,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                padding: 6
              }}
            >
              {form.userPhotoUrl ? (
                <img
                  src={form.userPhotoUrl}
                  alt="Portrait utilisateur"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <span className="caption">Aucune photo</span>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleOpenCamera}>
                  <Camera size={14} /> Prendre une photo (Caméra)
                </button>
                <label className="btn btn-secondary btn-sm">
                  <Upload size={14} /> Importer une photo
                  <input type="file" accept="image/*" hidden onChange={handlePhotoFile} />
                </label>
              </div>

              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="caption">Ou choisir un avatar :</span>
                <button
                  type="button"
                  className={`tab-pill ${form.userPhotoUrl === '/images/avatars/femme.jpg' ? 'active' : ''}`}
                  onClick={function () {
                    setForm({ ...form, userPhotoUrl: '/images/avatars/femme.jpg' });
                  }}
                >
                  Avatar Femme
                </button>
                <button
                  type="button"
                  className={`tab-pill ${form.userPhotoUrl === '/images/avatars/homme.jpg' ? 'active' : ''}`}
                  onClick={function () {
                    setForm({ ...form, userPhotoUrl: '/images/avatars/homme.jpg' });
                  }}
                >
                  Avatar Homme
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Boutons de réinitialisation et de sauvegarde */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <button type="button" className="btn btn-danger" onClick={onResetAllData}>
            <RotateCcw size={15} /> Réinitialiser les données de démo
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {savedNotice && <span className="badge badge-sage">Profil enregistré ✓</span>}
            <button type="submit" className="btn btn-primary">
              <Save size={16} /> Enregistrer le profil
            </button>
          </div>
        </div>
      </form>

      {/* Modale caméra affichée uniquement si `cameraOpen` est true */}
      {cameraOpen && (
        <CameraModal
          title="Prendre ma photo de profil"
          initialFacingMode="user"
          onCapture={handleCameraCapture}
          onClose={handleCloseCamera}
        />
      )}
    </div>
  );
}
