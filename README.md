# Dressing Numérique — Assistant de Dressing Intelligent

Application web frontend orientée métier permettant d'organiser sa garde-robe, composer des tenues adaptées à la météo et aux couleurs, planifier ses valises et bénéficier d'un Agent Styliste IA guidé par des Skills.

## Stack technique
- **Piste** : React + TypeScript + Vite
- **Modules Node utilisés** : `react`, `react-dom`, `axios`, `lucide-react`, `vite`, `typescript`
- **Suivi de projet (Kanban)** : `<lien GitHub Projects / Trello à compléter>`

## Livrables présents dans ce dépôt (MOD-08)
1. Idée du projet (à rédiger à la main, sans IA) : `docs/presentation-idee.md`
2. Wireframes papier / maquette : `docs/wireframes/`
3. Design System (One-Page HTML + tokens CSS) : `docs/design-system/` et `src/styles/design-system.css`
4. Skills IA & règles : `.agent/skills/` et `AGENTS.md` (plus `src/ai/skills.ts` dans l'application)
5. Code source : `src/`

## Installation et lancement en local
```bash
npm install
npm run dev
```

Pour générer le build de production :
```bash
npm run build
```

## API externes utilisées et fonctionnement

### 1. Open-Meteo (Météo & Géocodage)
- **Endpoints interrogés** :
  - `https://api.open-meteo.com/v1/forecast`
  - `https://geocoding-api.open-meteo.com/v1/search`
- **Méthode et paramètres** : `GET` via `axios.get` avec `latitude`, `longitude`, `current`, `daily`, `timezone=auto`, `forecast_days=7`
- **Données exploitées** : `current.temperature_2m`, `current.apparent_temperature`, `current.relative_humidity_2m`, `current.precipitation`, `current.weather_code`, `daily`
- **Gestion des erreurs** : bloc `try / catch` avec bascule sur des données locales dans `src/services/weatherApi.ts`

### 2. The Color API (Palettes & Harmonies)
- **Endpoint interrogé** : `https://www.thecolorapi.com/scheme`
- **Méthode et paramètres** : `GET` via `axios.get` avec `hex`, `mode` (`analogic`, `monochrome`, `complement`, `triad`), `count=5`
- **Données exploitées** : `colors[].hex.value`, `colors[].name.value`
- **Gestion des erreurs** : bloc `try / catch` avec palette beige/taupe par défaut dans `src/services/colorApi.ts`

### 3. Nager.Date (Jours fériés 2026)
- **Endpoint interrogé** : `https://date.nager.at/api/v3/PublicHolidays/2026/FR`
- **Méthode** : `GET` via `axios.get`
- **Données exploitées** : `date`, `localName`, `name`
- **Gestion des erreurs** : bloc `try / catch` dans `src/services/holidaysApi.ts`

### 4. Fake Store API (Catalogue shopping anti-doublon)
- **Endpoint interrogé** : `https://fakestoreapi.com/products/category/{category}` (`women's clothing`, `men's clothing`, `jewelery`)
- **Méthode** : `GET` via `axios.get`
- **Données exploitées** : `id`, `title`, `price`, `description`, `category`, `image`
- **Gestion des erreurs** : bloc `try / catch` dans `src/services/storeApi.ts`

### 5. OpenRouter API (Agent IA Styliste & Essayage virtuel)
- **Endpoint interrogé** : `https://openrouter.ai/api/v1/chat/completions`
- **Modèle** : `google/gemini-nano-banana-2.1`
- **Méthode** : `POST` via `axios.post` (clé saisie par l'utilisateur dans la page Profil, stockée uniquement dans `localStorage`, jamais commitée)
- **Gestion des erreurs** : bloc `try / catch` avec moteur local basé sur les Skills dans `src/services/openRouterApi.ts`
