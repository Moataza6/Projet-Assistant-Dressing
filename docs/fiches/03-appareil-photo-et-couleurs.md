# Fiche 03 — Appareil Photo (WebRTC), Extraction Couleur & Essayage Virtuel

---

## 1. L'Appareil Photo en direct (`src/components/CameraModal.tsx`)
Pour fonctionner aussi bien sur **ordinateur (webcam)** que sur **mobile**, l'application utilise l'API native **WebRTC** du navigateur :

1. **Ouverture du flux vidéo** :
   ```ts
   navigator.mediaDevices.getUserMedia({ video: { facingMode }, audio: false })
   ```
   - `facingMode = 'user'` pour se prendre en photo (selfie).
   - `facingMode = 'environment'` pour photographier un vêtement ou une tenue.
   - Un bouton **Changer de caméra** permet de basculer entre les deux.
2. **Capture sur `<canvas>`** :
   - Lors du clic sur **Capturer la photo**, l'image courante de la balise `<video>` est dessinée sur un `<canvas>` puis exportée en JPEG Base64 (`canvas.toDataURL('image/jpeg', 0.9)`).
3. **Arrêt propre du matériel** :
   - `track.stop()` est appelé dans `stopStream()` dès la capture ou la fermeture de la modale pour couper la webcam immédiatement.

### Où la caméra est intégrée :
- **Mon Dressing → Ajouter un vêtement** (`GarmentModal.tsx`) : photographier une pièce.
- **Créateur & Essayage** (`OutfitCreatorPage.tsx`) : *Se prendre en photo* + *Prendre en photo une tenue*.
- **Profil** (`ProfilePage.tsx`) : enregistrer sa photo portrait pour les essayages.

---

## 2. Extraction automatique de couleur (`extractDominantHexFromImage`)
Dans `src/services/colorApi.ts`, dès qu'une photo est prise ou importée dans `GarmentModal.tsx` :
- L'image est dessinée dans un petit `<canvas>` de `24×24` pixels.
- On parcourt les pixels RGBA en ignorant les pixels transparents et le fond blanc quasi-pur (`r > 242 && g > 242 && b > 242`).
- On calcule la moyenne RGB pour obtenir automatiquement le **code hexadécimal dominant** (`#RRGGBB`) du vêtement.

---

## 3. Studio Créateur & Essayage Virtuel (`src/pages/OutfitCreatorPage.tsx`)
- Permet de cocher plusieurs vêtements du dressing pour composer un look et l'enregistrer dans `outfits`.
- Regroupe côte à côte la **photo portrait de l'utilisateur**, une éventuelle **photo de tenue capturée** et les **pièces sélectionnées**.
- Le bouton **Me voir avec cette tenue (IA)** envoie les images + les mensurations du profil à `callOpenRouterAgent(..., { requestImageOutput: true })` pour afficher le rendu visuel généré et les conseils stylistiques.
