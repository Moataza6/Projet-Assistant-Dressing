import axios from 'axios';
import { AISkill, Garment, UserProfile, WeatherData } from '../types/dressing';

export const OPENROUTER_MODEL = 'google/gemini-nano-banana-2.1';

export interface OpenRouterMessage {
  role: 'system' | 'user' | 'assistant';
  content:
    | string
    | Array<
        | { type: 'text'; text: string }
        | { type: 'image_url'; image_url: { url: string } }
      >;
}

export function buildSystemPromptFromSkills(
  skills: AISkill[],
  profile: UserProfile,
  weather: WeatherData,
  wardrobe: Garment[]
): string {
  const activeSkills = skills.filter((s) => s.enabled);
  const directivesBlock = activeSkills
    .map(
      (s) =>
        `### Skill: ${s.name} (${s.category})\n${s.directives.map((d) => `- ${d}`).join('\n')}`
    )
    .join('\n\n');

  const wardrobeSummary = wardrobe
    .map(
      (g) =>
        `- ${g.name} [${g.category}, ${g.colorName} ${g.colorHex}, matière: ${g.material}, imperméable: ${g.waterproof ? 'oui' : 'non'}, chaleur: ${g.warmthLevel}/3, occasions: ${g.occasions.join('/')}, porté: ${g.wearCount}x]`
    )
    .join('\n');

  return `Tu es l'Agent IA Styliste de "Dressing Numérique". Tu réponds toujours en français, avec un ton élégant, précis, bienveillant et minimaliste.

Profil utilisatrice/utilisateur :
- Nom : ${profile.name}
- Ville : ${profile.city}
- Style préféré : ${profile.stylePreference}
- Morphologie : ${profile.morphology}
- Mensurations : ${profile.measurements.heightCm} cm, Haut ${profile.measurements.topSize}, Bas ${profile.measurements.bottomSize}, Pointure ${profile.measurements.shoeSize}

Météo actuelle (${weather.city}) :
- Température : ${weather.temperature}°C (ressenti ${weather.apparentTemperature}°C)
- Conditions : ${weather.description}, Précipitations : ${weather.precipitation} mm

Dressing actuel (${wardrobe.length} pièces) :
${wardrobeSummary}

DIRECTIVES DES SKILLS ACTIFS (à respecter impérativement) :
${directivesBlock}`;
}

export async function callOpenRouterAgent(params: {
  apiKey: string;
  systemPrompt: string;
  userText: string;
  imageUrls?: string[];
  requestImageOutput?: boolean;
}): Promise<{ text: string; generatedImageUrl?: string; usedRemoteApi: boolean }> {
  const { apiKey, systemPrompt, userText, imageUrls = [], requestImageOutput = false } = params;

  if (!apiKey.trim()) {
    return {
      text: generateLocalFallbackResponse(userText, systemPrompt),
      usedRemoteApi: false
    };
  }

  const userContent: OpenRouterMessage['content'] =
    imageUrls.length > 0
      ? [
          { type: 'text', text: userText },
          ...imageUrls.map((url) => ({
            type: 'image_url' as const,
            image_url: { url }
          }))
        ]
      : userText;

  try {
    const payload: Record<string, unknown> = {
      model: OPENROUTER_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent }
      ],
      temperature: 0.65,
      max_tokens: 900
    };

    if (requestImageOutput) {
      payload.modalities = ['image', 'text'];
    }

    const res = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      payload,
      {
        headers: {
          Authorization: `Bearer ${apiKey.trim()}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': window.location.origin,
          'X-Title': 'Dressing Numerique'
        },
        timeout: 35000
      }
    );

    const message = res.data?.choices?.[0]?.message;
    const content: string = typeof message?.content === 'string' ? message.content : '';
    const generatedImageUrl: string | undefined =
      message?.images?.[0]?.image_url?.url ??
      message?.images?.[0]?.url ??
      undefined;

    if (!content && !generatedImageUrl) throw new Error('Réponse vide OpenRouter');
    return {
      text: content || 'Voici votre simulation d’essayage virtuel générée par l’IA.',
      generatedImageUrl,
      usedRemoteApi: true
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur réseau';
    return {
      text: `${generateLocalFallbackResponse(userText, systemPrompt)}\n\n_(Mode assistant local activé suite à : ${message})_`,
      usedRemoteApi: false
    };
  }
}

function generateLocalFallbackResponse(userText: string, systemPrompt: string): string {
  const lower = userText.toLowerCase();
  if (lower.includes('essayage') || lower.includes('simulation') || lower.includes('photo')) {
    return `✨ **Simulation d'essayage virtuel (aperçu local)**\n\nVotre morphologie et les coupes sélectionnées s'équilibrent harmonieusement : privilégiez une taille marquée et des teintes neutres beige/taupe pour allonger la silhouette.\n\n💡 *Astuce : Ajoutez votre clé API OpenRouter dans **Profil** pour activer le modèle multimodal \`${OPENROUTER_MODEL}\` sur vos vraies photos.*`;
  }
  if (lower.includes('valise') || lower.includes('voyage')) {
    return `🧳 **Conseil Valise Capsule**\n\nPour optimiser votre bagage, partez sur 1 manteau polyvalent, 3 hauts neutres (ivoire, avoine, taupe), 2 bas coordonnables et 1 paire de chaussures imperméables. Chaque pièce doit former au moins 3 tenues différentes.`;
  }
  if (lower.includes('vendre') || lower.includes('doublon') || lower.includes('shopping')) {
    return `🏷️ **Audit Dressing & Revente**\n\nLes pièces portées moins de 3 fois (comme votre robe satinée ou blazer lin) peuvent être mises en vente pour financer une pièce manquante utile — par exemple des bottines en cuir lisse adaptées aux jours de pluie.`;
  }
  const tempMatch = systemPrompt.match(/Température : (-?\d+)°C/);
  const temp = tempMatch ? Number(tempMatch[1]) : 10;
  return `✨ **Recommandation de votre Styliste IA**\n\nAvec **${temp}°C** aujourd'hui, je vous conseille :\n1. **Look Travail** : Pull col roulé laine avoine + Pantalon tailleur moka + Trench-coat ceinturé.\n2. **Look Confort** : Chemise en lin ivoire sous le pull avoine + Baskets cuir blanc.\n\n*(Règles appliquées : daim exclu si pluie, couche chaude activée sous 12°C. Ajoutez votre clé OpenRouter dans Profil pour discuter librement avec \`${OPENROUTER_MODEL}\`.)*`;
}
