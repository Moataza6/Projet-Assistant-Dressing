# Dressing Numérique — Assistant de Dressing Intelligent

Application web frontend orientée métier permettant d'organiser sa garde-robe (Dressing Femme & Homme), de composer des tenues adaptées à la météo et aux couleurs, d'essayer des looks sur un avatar entier (de la tête aux pieds) ou via sa caméra, de planifier ses valises et de bénéficier d'un Agent Styliste IA guidé par des Skills.

## Stack technique
- **Piste** : React 19 + TypeScript + Vite 6
- **Modules Node utilisés** : `react`, `react-dom`, `axios`, `lucide-react`, `vite`, `typescript`
- **Design System** : Tokens W3C (`--ds-*`) avec contrastes WCAG AA (`src/styles/design-system.css` & `docs/design-system/`)
- **Suivi de projet (Kanban)** : `<lien GitHub Projects / Trello à compléter>`

## Livrables présents dans ce dépôt (MOD-08)
1. **Idée du projet (rédigée à la main, sans IA)** : `docs/presentation-idee.md`
2. **Wireframes papier / maquette** : `docs/wireframes/`
3. **Design System (One-Page HTML + tokens W3C)** : `docs/design-system/` (`index.html`, `tokens.css`, `design-system.css`)
4. **Skills IA & règles** : `.agent/skills/` et `AGENTS.md` (plus `src/ai/skills.ts` dans l'application)
5. **Code source** : `src/` et médias dans `public/images/`

## Fonctionnalités principales
- **Accueil** : bandeau contextuel Lieu & Calendrier avec photo de la ville en arrière-plan, suivi d'une **carte unique « Suggestion du jour »** qui adapte automatiquement la tenue au calendrier (Lundi/Travail, Week-end, Jour férié, Vacances) et à la météo, plus un aperçu shopping sans doublon.
- **Mon Dressing (Femme / Homme / Tout — 273 pièces)** : collection complète incluant **253 pièces Zara** (`128` Femme, `125` Homme) issues de `public/images/images/demo-zara-200/` ainsi que des robes, pantalons, chaussures et accessoires ; défilement horizontal à la souris (molette + glisser-déposer + flèches) ou vue grille, ajout par **appareil photo WebRTC** (`CameraModal.tsx`) ou import avec extraction automatique de la couleur dominante, modification, suppression et détection des pièces peu portées à vendre.
- **Créateur & Essayage en pied** : cabine d'essayage avec avatars entiers (Femme / Homme) ou photo caméra, changement de tenues en direct (haut → bas) et simulation d'essayage virtuel IA.
- **Calendrier & Valises** : agenda des événements avec tenue associée, anticipation des jours fériés 2026 et générateur de valise capsule selon la météo de destination.
- **Météo** : carte unifiée avec photo de la ville en arrière-plan, autocomplétion des villes, prévisions sur 7 jours et filtrage automatique (exclusion du daim sous la pluie, alerte pièces trop légères sous `12 °C`).
- **Couleurs** : harmonies chromatiques (analogique, monochrome, complémentaire, triade) et correspondance avec les pièces du dressing.
- **Statistiques & Shopping** : répartition par usage et catégorie, estimation de revente et liens directs de recherche vers **Zara**, **H&M**, **Bershka** et **Mango**.
- **Agent Styliste IA** : tiroir latéral avec discussion et gestion des 5 Skills métier.

## Installation et lancement en local
```bash
npm install
npm run dev
```

Pour générer le build de production :
```bash
npm run build
```

### Configuration optionnelle OpenRouter (`.env`)
Créez un fichier `.env` à la racine (déjà ignoré par `.gitignore`) :
```env
VITE_OPENROUTER_API_KEY=votre_cle_openrouter
```
*(Sans clé, l'application fonctionne automatiquement avec son moteur local basé sur les Skills.)*

## APIs externes utilisées et fonctionnement (Axios)

### 1. Open-Meteo (Météo & Autocomplétion de villes)
- **Endpoints interrogés** :
  - `GET https://api.open-meteo.com/v1/forecast`
  - `GET https://geocoding-api.open-meteo.com/v1/search`
- **Paramètres** : `latitude`, `longitude`, `current`, `daily`, `timezone=auto`, `forecast_days=7` (et `name`, `count=5`, `language=fr` pour l'autocomplétion).
- **Données exploitées** : `current.temperature_2m`, `current.apparent_temperature`, `current.relative_humidity_2m`, `current.precipitation`, `current.weather_code`, `daily`.
- **Gestion des erreurs** : bloc `try / catch` avec données de repli dans `src/services/weatherApi.ts`.

### 2. Wikimedia REST & Commons API (Photos des villes)
- **Endpoints interrogés** :
  - `GET https://fr.wikipedia.org/api/rest_v1/page/summary/{ville}`
  - Repli : `GET https://commons.wikimedia.org/w/api.php`
- **Données exploitées** : `originalimage.source` ou `thumbnail.source` pour afficher la photo de la ville en arrière-plan de la carte Météo.
- **Gestion des erreurs** : bloc `try / catch` renvoyant `null` (fond dégradé par défaut) dans `src/services/wikimediaApi.ts`.

### 3. The Color API (Palettes & Harmonies)
- **Endpoint interrogé** : `GET https://www.thecolorapi.com/scheme`
- **Paramètres** : `hex`, `mode` (`analogic`, `monochrome`, `complement`, `triad`), `count=5`.
- **Données exploitées** : `colors[].hex.value`, `colors[].name.value`.
- **Gestion des erreurs** : bloc `try / catch` avec palette beige/taupe par défaut dans `src/services/colorApi.ts`.

### 4. Nager.Date (Jours fériés 2026)
- **Endpoint interrogé** : `GET https://date.nager.at/api/v3/PublicHolidays/2026/FR`
- **Données exploitées** : `date`, `localName`, `name`.
- **Gestion des erreurs** : bloc `try / catch` dans `src/services/holidaysApi.ts`.

### 5. Fake Store API (Catalogue shopping anti-doublon)
- **Endpoint interrogé** : `GET https://fakestoreapi.com/products/category/{category}` (`women's clothing`, `men's clothing`, `jewelery`)
- **Données exploitées** : `id`, `title`, `price`, `description`, `category`, `image`.
- **Gestion des erreurs** : bloc `try / catch` dans `src/services/storeApi.ts`.

### 6. OpenRouter API (Agent IA Styliste & Essayage virtuel)
- **Endpoint interrogé** : `POST https://openrouter.ai/api/v1/chat/completions`
- **Modèle** : `google/gemini-nano-banana-2.1` (multimodal texte + images, `modalities: ['image', 'text']`).
- **Sécurité** : clé lue depuis `import.meta.env.VITE_OPENROUTER_API_KEY` (`.env` dans `.gitignore`, jamais commitée).
- **Gestion des erreurs** : bloc `try / catch` avec moteur local basé sur les Skills dans `src/services/openRouterApi.ts`.

test2