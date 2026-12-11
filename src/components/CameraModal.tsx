import { MouseEvent, useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, X } from 'lucide-react';

/**
 * Props (paramètres) attendus par la fenêtre de capture photo.
 */
interface CameraModalProps {
  title: string;
  initialFacingMode?: 'user' | 'environment';
  onCapture: (dataUrl: string) => void;
  onClose: () => void;
}

/**
 * Composant `CameraModal` (déclaré avec une fonction classique `function`).
 * Ouvre la caméra du navigateur (webcam ou téléphone) pour prendre une photo
 * et la renvoyer sous forme d'image encodée (Data URL).
 */
export function CameraModal(props: CameraModalProps) {
  const { title, initialFacingMode = 'user', onCapture, onClose } = props;

  // --- 1. RÉFÉRENCES (useRef) ET ÉTATS (useState) ---
  // `useRef` permet de garder une référence directe vers un élément HTML (`<video>`)
  // ou un objet technique (`MediaStream`) sans déclencher de ré-affichage.
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Caméra active : 'user' (avant / selfie) ou 'environment' (arrière)
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>(initialFacingMode);
  // Message d'erreur éventuel si l'accès caméra échoue
  const [error, setError] = useState<string | null>(null);
  // Devient `true` dès que le flux vidéo est prêt à être capturé
  const [ready, setReady] = useState(false);

  /**
   * Coupe proprement toutes les pistes vidéo de la caméra en cours.
   */
  function stopStream() {
    if (streamRef.current) {
      const tracks = streamRef.current.getTracks();
      for (const track of tracks) {
        track.stop();
      }
      streamRef.current = null;
    }
  }

  // --- 2. EFFET SECONDAIRE : DÉMARRAGE DE LA CAMÉRA ---
  // Se relance à chaque changement de `facingMode` (caméra avant <-> arrière).
  useEffect(
    function () {
      let cancelled = false;
      setReady(false);
      setError(null);
      stopStream();

      // Vérifie si le navigateur autorise l'accès à la caméra
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError(
          "Votre navigateur ne supporte pas l'accès direct à la caméra (utilisez HTTPS ou localhost)."
        );
        return;
      }

      async function startCamera() {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: facingMode },
            audio: false
          });

          // Si la fenêtre a été fermée pendant le chargement, on coupe immédiatement la caméra
          if (cancelled) {
            for (const track of stream.getTracks()) {
              track.stop();
            }
            return;
          }

          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            // On lance la lecture vidéo (le .catch évite une erreur si la lecture est interrompue)
            videoRef.current.play().catch(function () {});
            setReady(true);
          }
        } catch {
          if (!cancelled) {
            setError(
              "Impossible d'accéder à l'appareil photo. Vérifiez les permissions de votre navigateur ou branchez une caméra."
            );
          }
        }
      }

      startCamera();

      // Fonction de nettoyage : éteint la caméra quand la fenêtre se ferme
      return function () {
        cancelled = true;
        stopStream();
      };
    },
    [facingMode]
  );

  // --- 3. GESTIONNAIRES D'ÉVÉNEMENTS ---

  /**
   * Prend une photo instantanée en dessinant l'image vidéo dans un `<canvas>` invisible.
   */
  function handleSnap() {
    const video = videoRef.current;
    if (!video || !ready) {
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 720;
    canvas.height = video.videoHeight || 960;

    const context = canvas.getContext('2d');
    if (!context) {
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    stopStream();
    onCapture(dataUrl);
  }

  /**
   * Inverse entre la caméra avant ('user') et la caméra arrière ('environment').
   */
  function handleSwitchCamera() {
    setFacingMode(function (currentMode) {
      if (currentMode === 'user') {
        return 'environment';
      }
      return 'user';
    });
  }

  /**
   * Empêche le clic à l'intérieur de la modale de fermer la fenêtre
   * (seul un clic sur le fond sombre ferme la modale).
   */
  function handleModalContentClick(event: MouseEvent) {
    event.stopPropagation();
  }

  // --- 4. RENDU VISUEL (JSX) ---
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: 520 }} onClick={handleModalContentClick}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 className="h2">{title}</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Fermer">
            <X size={18} />
          </button>
        </div>

        {/* Si erreur : affichage du message, sinon affichage du flux vidéo */}
        {error ? (
          <div className="ai-bubble" style={{ marginBottom: 16 }}>
            <p style={{ fontSize: 14 }}>{error}</p>
          </div>
        ) : (
          <div
            style={{
              position: 'relative',
              background: '#1E1916',
              borderRadius: 12,
              overflow: 'hidden',
              aspectRatio: '3 / 4',
              maxHeight: 420,
              margin: '0 auto 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                // Effet miroir uniquement pour la caméra frontale ('user')
                transform: facingMode === 'user' ? 'scaleX(-1)' : 'none'
              }}
            />
            {!ready && (
              <span style={{ position: 'absolute', color: '#FAF7F2', fontSize: 13 }}>
                Initialisation de la caméra…
              </span>
            )}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleSwitchCamera}>
            <RefreshCw size={14} /> Changer de caméra
          </button>

          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
              Annuler
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSnap}
              disabled={!ready || Boolean(error)}
            >
              <Camera size={16} /> Capturer la photo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
