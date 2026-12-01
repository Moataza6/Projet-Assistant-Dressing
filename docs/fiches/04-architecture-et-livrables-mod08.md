# Fiche 04 — Architecture Technique, Design System & Livrables MOD-08

---

## 1. Stack & Structure du Projet
- **Framework** : React 19 + TypeScript + Vite 6
- **Icônes** : `lucide-react`
- **Client HTTP** : `axios`
- **Persistance locale** : `localStorage` sous la clé `dressing_numerique_state_v2` (sauvegarde automatique du dressing, des tenues, des événements calendrier, du profil et des skills).

### Arborescence principale
- `src/App.tsx` : Navigation latérale, état global, persistance `localStorage`, appels initiaux API et notifications toast.
- `src/types/dressing.ts` : Interfaces TypeScript strictes (`Garment`, `Outfit`, `CalendarEvent`, `UserProfile`, `WeatherData`, `AISkill`, etc.).
- `src/data/initialData.ts` : Garde-robe capsule initiale avec **10 photos studio réalistes** stockées dans `public/images/garments/*.jpg`.
- `src/services/` : 5 services API (`weatherApi.ts`, `colorApi.ts`, `holidaysApi.ts`, `storeApi.ts`, `openRouterApi.ts`).
- `src/ai/skills.ts` : Définition des 5 Skills + moteurs déterministes (suggestions météo, revente, valise).
- `src/pages/` : 9 vues complètes (`HomePage`, `WardrobePage`, `OutfitCreatorPage`, `CalendarTravelPage`, `WeatherPage`, `ColorsPage`, `FavoritesPage`, `StatsShoppingPage`, `ProfilePage`).

---

## 2. Design System (`src/styles/design-system.css` & `docs/design-system/`)
- **Palette** : Nuancier beige/taupe épuré (*Ivory Whisper* `#FAF7F2`, *Soft Linen* `#F6F0E6`, *Vanilla Cream* `#EFE3CE`, *Warm Taupe* `#9A8472`, *Terracotta Douce* `#C98A70`, *Moka Profond* `#3B322C`).
- **Typographies** : `Cormorant Garamond` pour les titres éditoriaux + `Plus Jakarta Sans` pour l'interface.
- **Responsive** : Breakpoints `@media (max-width: 960px)` et `@media (max-width: 768px)` (grille 2 colonnes sur mobile `375px`, sidebar transformée en barre de navigation horizontale).

---

## 3. Checklist des 5 Livrables GitHub (MOD-08)
1. `docs/presentation-idee.md` — **À rédiger à la main par vous-même SANS IA** (gabarit prêt).
2. `docs/wireframes/` — Photos de vos wireframes papier (mobile + desktop) / lien Figma.
3. `docs/design-system/` — `index.html` + `design-system.css` (One-Page Design System).
4. `.agent/skills/` & `AGENTS.md` — Skills et règles du projet.
5. `package.json`, `src/`, `README.md`, `.gitignore` — Code complet avec `axios` et zéro secret commité.
