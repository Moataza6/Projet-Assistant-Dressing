---
name: api-axios-robustness
description: Règles d'intégration des API externes avec Axios, gestion try/catch/finally et préparation aux 6 questions orales.
---

# Skill — Intégration API & Robustesse Réseau (Axios)

## Règles obligatoires
1. Utiliser `axios` (`axios.get`, `axios.post`) dans `src/services/` pour chaque API externe :
   - **Open-Meteo** (`GET https://api.open-meteo.com/v1/forecast` & `https://geocoding-api.open-meteo.com/v1/search`)
   - **The Color API** (`GET https://www.thecolorapi.com/scheme`)
   - **Nager.Date** (`GET https://date.nager.at/api/v3/PublicHolidays/2026/FR`)
   - **Fake Store API** (`GET https://fakestoreapi.com/products/category/...`)
   - **OpenRouter** (`POST https://openrouter.ai/api/v1/chat/completions`, modèle `google/gemini-nano-banana-2.1`)
2. Toujours encapsuler les appels réseau dans un bloc `try / catch / finally` :
   - Afficher un état de chargement pendant la requête.
   - Gérer proprement les réponses vides ou erreurs réseau sans crash ni erreur en console.
3. Ne jamais commiter de clé API ou secret dans Git.
