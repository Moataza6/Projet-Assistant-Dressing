# Fiche 02 — L'Agent IA & les Skills

Le projet distingue **deux niveaux de Skills** complémentaires :

---

## 1. Les Skills de développement du dépôt (`.agent/skills/` & `AGENTS.md`)
Exigés par le cahier des charges MOD-08, ils servent à cadrer l'assistant de code (Antigravity) pendant tout le développement :
- **`AGENTS.md`** : Règles globales du projet (React 19 + TypeScript + Vite, Axios obligatoire, zéro secret commité, Design System).
- **`.agent/skills/dressing-design-system/SKILL.md`** : Palette beige/taupe (`#FAF7F2`, `#F6F0E6`, `#9A8472`, `#3B322C`), polices (`Cormorant Garamond` + `Plus Jakarta Sans`), responsive `375px` et `1280px+`.
- **`.agent/skills/api-axios-robustness/SKILL.md`** : Règles Axios (`try / catch`), gestion des états de chargement/erreur/vide.
- **`.agent/skills/stylist-ai-directives/SKILL.md`** : Règles métier du styliste IA.

---

## 2. Les Skills métier dans l'application (`src/ai/skills.ts`)
Ce sont **5 modules de directives** activables/désactivables par l'utilisateur et injectés dynamiquement dans le `systemPrompt` de l'Agent IA :

1. **Styliste Météo Intelligent (`skill-weather-stylist`)** :
   - Génère 2 à 3 idées de tenues adaptées à la météo du jour (`generateWeatherOutfitSuggestions`).
   - Exclut automatiquement les pièces en **Daim** si `isRainyWeatherCode()` détecte de la pluie.
   - Impose un manteau / couche chaude (`warmthLevel >= 2`) sous `12 °C`.
2. **Harmonie Chromatique & Nuancier (`skill-color-harmony`)** :
   - Limite les tenues à 3 couleurs principales dans l'harmonie beige/taupe.
3. **Capsule Anti-Doublon & Revente (`skill-anti-duplicate-resale`)** :
   - Repère les pièces portées `<= 3` fois (`getUnusedGarmentsForResale`) et calcule le gain potentiel de revente.
   - Évite les achats en doublon avec le dressing existant.
4. **Planificateur Valises & Jours Fériés (`skill-travel-calendar`)** :
   - Construit une valise capsule (`buildSmartPackingList`) selon le nombre de jours, la météo locale et le style du séjour.
5. **Directives Essayage Virtuel IA (`skill-virtual-tryon`)** :
   - Guide l'IA sur les mensurations, la morphologie et la superposition des pièces.

---

## 3. L'Agent Styliste IA (`src/components/AIAgentDrawer.tsx`)
- Accessible depuis le bouton **Styliste IA** (sidebar ou bouton flottant en bas à droite).
- Contient 2 onglets :
  - **Discussion IA** : chat interactif avec suggestions rapides (*3 idées de tenues*, *Quelles pièces vendre ?*, *Valise de 4 jours*).
  - **Skills & Directives** : permet de voir les règles exactes et d'activer/désactiver chaque Skill en direct.
- **Construction du contexte** : `buildSystemPromptFromSkills()` assemble le profil, la météo actuelle, la liste complète des vêtements et les directives des Skills actifs avant d'interroger OpenRouter (ou le moteur local de secours).
