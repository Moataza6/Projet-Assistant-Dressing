import React, { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, X } from 'lucide-react';

interface CameraModalProps {
  title: string;
  initialFacingMode?: 'user' | 'environment';
  onCapture: (dataUrl: string) => void;
  onClose: () => void;
}

export const CameraModal: React.FC<CameraModalProps> = ({
  title,
  initialFacingMode = 'user',
  onCapture,
  onClose
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>(initialFacingMode);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    setError(null);
    stopStream();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError("Votre navigateur ne supporte pas l'accès direct à la caméra (utilisez HTTPS ou localhost).");
      return;
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
          setReady(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError(
            "Impossible d'accéder à l'appareil photo. Vérifiez les permissions de votre navigateur ou branchez une caméra."
          );
        }
      });

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [facingMode]);

  const handleSnap = () => {
    const video = videoRef.current;
    if (!video || !ready) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 720;
    canvas.height = video.videoHeight || 960;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    stopStream();
    onCapture(dataUrl);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 className="h2">{title}</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Fermer">
            <X size={18} />
          </button>
        </div>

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
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setFacingMode((m) => (m === 'user' ? 'environment' : 'user'))}
          >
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
};
