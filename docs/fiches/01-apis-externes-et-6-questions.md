# Fiche 01 — Les APIs Externes & les 6 Questions Orales (MOD-08)

Toutes les requêtes réseau passent par **Axios** (`axios.get` / `axios.post`) dans `src/services/` avec gestion d'erreurs **`try / catch`** et données de repli (fallback) en cas de coupure réseau.

---

## 1. Open-Meteo (Météo & Géocodage)
- **Fichier** : `src/services/weatherApi.ts`
- **Question 1 — URL & Méthode HTTP** :
  - `axios.get('https://api.open-meteo.com/v1/forecast', ...)`
  - `axios.get('https://geocoding-api.open-meteo.com/v1/search', ...)` (pour convertir un nom de ville en latitude/longitude)
- **Question 2 — Paramètres envoyés** (`{ params: { ... } }`) :
  - `latitude`, `longitude`
  - `current`: `'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code'`
  - `daily`: `'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum'`
  - `timezone`: `'auto'`, `forecast_days`: `7`
- **Question 3 — Forme du JSON reçu** :
  - Objet JSON enveloppant : `{ current: { temperature_2m, apparent_temperature, relative_humidity_2m, precipitation, weather_code }, daily: { time: [...], temperature_2m_max: [...], ... } }`.
- **Question 4 — Chemin vers l'écran** :
  - `fetchWeather` transforme `res.data` en objet `WeatherData`, stocké dans le state `weather` (`useState`) de `src/App.tsx`, puis passé en props à `HomePage.tsx` et `WeatherPage.tsx`.
- **Question 5 — En cas d'échec** :
  - Le bloc `catch` renvoie un objet `WeatherData` par défaut avec la mention `(mode hors-ligne)` pour éviter tout crash.
- **Question 6 — Clé API / Secret** :
  - Aucune clé API requise (API publique ouverte).

---

## 2. The Color API (Palettes & Harmonies chromatiques)
- **Fichier** : `src/services/colorApi.ts`
- **URL & Méthode** : `axios.get('https://www.thecolorapi.com/scheme', { params: { hex, mode, count: 5 } })`
- **Paramètres** :
  - `hex` : code hexadécimal sans `#` (ex. `C8B39A`)
  - `mode` : `'analogic' | 'monochrome' | 'complement' | 'triad'`
  - `count` : `5`
- **Forme du JSON** : Objet `{ colors: [ { hex: { value: "#..." }, name: { value: "..." } }, ... ] }`.
- **Chemin vers l'écran** : `ColorsPage.tsx` stocke la liste dans `palette` via `useEffect` + `useState`, puis l'affiche avec `.map()` et la compare aux couleurs du dressing via `hexDistance()`.
- **Erreur / Secret** : `catch` renvoie la palette beige/taupe par défaut. Aucune clé requise.

---

## 3. Nager.Date (Jours fériés 2026)
- **Fichier** : `src/services/holidaysApi.ts`
- **URL & Méthode** : `axios.get('https://date.nager.at/api/v3/PublicHolidays/2026/FR')`
- **Forme du JSON** : Tableau direct `[ { date: "2026-05-01", localName: "Fête du Travail", name: "Labour Day" }, ... ]`.
- **Chemin vers l'écran** : Stocké dans `holidays` (`useState`) dans `App.tsx`, affiché dans `CalendarTravelPage.tsx`. La fonction `suggestOccasionForHoliday()` regarde le jour de la semaine (`getDay()`) pour proposer *"Week-end prolongé"* (lundi/jeudi/vendredi) ou *"Soirée / Fête"*.
- **Erreur / Secret** : `catch` renvoie `FALLBACK_HOLIDAYS_2026`. Aucune clé requise.

---

## 4. Fake Store API (Catalogue Shopping Anti-Doublon)
- **Fichier** : `src/services/storeApi.ts`
- **URL & Méthode** : `axios.get('https://fakestoreapi.com/products/category/' + encodeURIComponent(cat))` sur `women's clothing`, `men's clothing` et `jewelery`.
- **Forme du JSON** : Tableau direct `[ { id, title, price, description, category, image }, ... ]`.
- **Chemin vers l'écran** : `filterNonDuplicateRecommendations()` compare les produits au dressing existant pour éviter les doublons, puis les affiche dans `HomePage.tsx` et `StatsShoppingPage.tsx` (avec liens directs vers Zara, H&M, Bershka, Mango).
- **Erreur / Secret** : `catch` renvoie 2 articles de secours. Aucune clé requise.

---

## 5. OpenRouter API (Agent IA & Essayage Virtuel)
- **Fichier** : `src/services/openRouterApi.ts`
- **URL & Méthode** : `axios.post('https://openrouter.ai/api/v1/chat/completions', payload, { headers })`
- **Modèle** : `google/gemini-nano-banana-2.1` (avec `modalities: ['image', 'text']` pour l'essayage virtuel).
- **Forme du JSON** : `{ choices: [ { message: { content: "...", images: [ { image_url: { url: "..." } } ] } } ] }`.
- **Sécurité / Secret** : Aucune clé dans le code ni dans Git (`.gitignore` exclut `.env*`). Sans clé, `generateLocalFallbackResponse()` répond localement grâce aux Skills.
