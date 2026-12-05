import React, { useState } from 'react';
import { Camera, RotateCcw, Save, Upload, User } from 'lucide-react';
import { UserProfile } from '../types/dressing';
import { searchCityCoordinates } from '../services/weatherApi';
import { CameraModal } from '../components/CameraModal';

interface ProfilePageProps {
  profile: UserProfile;
  onSaveProfile: (p: UserProfile) => void;
  onResetAllData: () => void;
}

const STYLES: UserProfile['stylePreference'][] = ['Minimaliste', 'Chic', 'Streetwear', 'Classique'];

export const ProfilePage: React.FC<ProfilePageProps> = ({
  profile,
  onSaveProfile,
  onResetAllData
}) => {
  const [form, setForm] = useState<UserProfile>(profile);
  const [savedNotice, setSavedNotice] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);

  const handlePhotoFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((prev) => ({ ...prev, userPhotoUrl: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let updated = { ...form };
    if (form.city !== profile.city) {
      const coords = await searchCityCoordinates(form.city);
      if (coords) {
        updated = {
          ...updated,
          city: coords.name,
          latitude: coords.latitude,
          longitude: coords.longitude
        };
      }
    }
    onSaveProfile(updated);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div>
      <header style={{ marginBottom: 24 }}>
        <p className="caption">COMPTE & PRÉFÉRENCES</p>
        <h1 className="h1">Mon Profil & Configuration IA</h1>
      </header>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 820 }}>
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <User size={18} />
            <h2 className="h2">Informations & Style</h2>
          </div>

          <div className="two-col-grid">
            <div className="form-group">
              <label className="form-label">Nom complet</label>
              <input
                className="input-field"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Ville par défaut</label>
              <input
                className="input-field"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
          </div>

          <div className="two-col-grid">
            <div className="form-group">
              <label className="form-label">Préférence stylistique</label>
              <select
                className="select-field"
                value={form.stylePreference}
                onChange={(e) =>
                  setForm({ ...form, stylePreference: e.target.value as UserProfile['stylePreference'] })
                }
              >
                {STYLES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Morphologie</label>
              <input
                className="input-field"
                value={form.morphology}
                onChange={(e) => setForm({ ...form, morphology: e.target.value })}
              />
            </div>
          </div>
        </section>

        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 className="h2">Mensurations</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Taille (cm)</label>
              <input
                type="number"
                className="input-field"
                value={form.measurements.heightCm}
                onChange={(e) =>
                  setForm({
                    ...form,
                    measurements: { ...form.measurements, heightCm: Number(e.target.value) }
                  })
                }
              />
            </div>
            <div className="form-group">
              <label className="form-label">Taille haut</label>
              <input
                className="input-field"
                value={form.measurements.topSize}
                onChange={(e) =>
                  setForm({
                    ...form,
                    measurements: { ...form.measurements, topSize: e.target.value }
                  })
                }
              />
            </div>
            <div className="form-group">
              <label className="form-label">Taille bas</label>
              <input
                className="input-field"
                value={form.measurements.bottomSize}
                onChange={(e) =>
                  setForm({
                    ...form,
                    measurements: { ...form.measurements, bottomSize: e.target.value }
                  })
                }
              />
            </div>
            <div className="form-group">
              <label className="form-label">Pointure</label>
              <input
                type="number"
                className="input-field"
                value={form.measurements.shoeSize}
                onChange={(e) =>
                  setForm({
                    ...form,
                    measurements: { ...form.measurements, shoeSize: Number(e.target.value) }
                  })
                }
              />
            </div>
          </div>
        </section>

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
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setCameraOpen(true)}
                >
                  <Camera size={14} /> Prendre une photo (Caméra)
                </button>
                <label className="btn btn-secondary btn-sm">
                  <Upload size={14} /> Importer une photo
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => handlePhotoFile(e.target.files?.[0])}
                  />
                </label>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="caption">Ou choisir un avatar :</span>
                <button
                  type="button"
                  className={`tab-pill ${form.userPhotoUrl === '/images/avatars/femme.jpg' ? 'active' : ''}`}
                  onClick={() => setForm((prev) => ({ ...prev, userPhotoUrl: '/images/avatars/femme.jpg' }))}
                >
                  Avatar Femme
                </button>
                <button
                  type="button"
                  className={`tab-pill ${form.userPhotoUrl === '/images/avatars/homme.jpg' ? 'active' : ''}`}
                  onClick={() => setForm((prev) => ({ ...prev, userPhotoUrl: '/images/avatars/homme.jpg' }))}
                >
                  Avatar Homme
                </button>
              </div>
            </div>
          </div>
        </section>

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

      {cameraOpen && (
        <CameraModal
          title="Prendre ma photo de profil"
          initialFacingMode="user"
          onCapture={(dataUrl) => {
            setForm((prev) => ({ ...prev, userPhotoUrl: dataUrl }));
            setCameraOpen(false);
          }}
          onClose={() => setCameraOpen(false)}
        />
      )}
    </div>
  );
};
