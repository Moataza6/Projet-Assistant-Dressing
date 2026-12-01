---
name: stylist-ai-directives
description: Directives métier de l'Agent Styliste IA pour les tenues météo, couleurs, valises, shopping anti-doublon et essayage virtuel.
---

# Skill — Directives Métier de l'Agent Styliste IA

## Règles à appliquer systématiquement
1. **Météo (Open-Meteo)** :
   - Proposer 2 à 3 idées de tenues adaptées à la température et aux précipitations.
   - Si pluie (`precipitation > 0.2` ou code pluie), exclure le daim et privilégier les pièces imperméables.
   - Si `temperature < 12 °C`, recommander obligatoirement un manteau ou une maille chaude.
2. **Couleurs (The Color API)** :
   - Extraire la couleur dominante des vêtements uploadés et proposer des harmonies (analogique, monochrome, complémentaire, triade) assorties au dressing.
3. **Anti-doublon & Revente (Fake Store API)** :
   - Ne recommander que des pièces manquantes sans doublon.
   - Identifier les pièces portées `<= 3` fois pour proposer leur mise en vente.
4. **Calendrier & Valises (Nager.Date)** :
   - Anticiper les jours fériés et ponts 2026 (*Week-end prolongé*, *Soirée / Fête*).
   - Dimensionner la valise selon le nombre de jours et la météo de destination.
5. **Essayage Virtuel (OpenRouter Nano Banana 2.1)** :
   - Analyser la photo utilisateur + les vêtements sélectionnés selon la morphologie et les mensurations du profil.
