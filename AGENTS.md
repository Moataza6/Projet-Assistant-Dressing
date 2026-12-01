# AGENTS.md — Règles de développement du projet Dressing Numérique

Ce fichier définit les conventions d'architecture, de design et d'intégration API pour le projet **Dressing Numérique** (MOD-08).

## Stack & Règles générales
- **Framework** : React 19 + TypeScript + Vite
- **Client HTTP** : `axios` obligatoire pour tous les appels API externes, avec gestion `try / catch / finally`
- **Sécurité** : Aucune clé API ou secret en dur dans le code source (`.env` dans `.gitignore`, saisie utilisateur via `localStorage` pour OpenRouter)
- **Design System** : Tokens CSS dans `src/styles/design-system.css` et référence dans `docs/design-system/`

## Skills du projet
Consultez les instructions détaillées dans `.agent/skills/` :
- `dressing-design-system/SKILL.md` : Palette beige/taupe, typographies, contrastes WCAG et responsive 375px / 1280px+
- `api-axios-robustness/SKILL.md` : Standards d'appels Axios, états chargement/vide/erreur et documentation pour la soutenance
- `stylist-ai-directives/SKILL.md` : Règles métier de l'Agent Styliste IA (météo, daim/pluie, manteau < 12 °C, anti-doublon, valise)
