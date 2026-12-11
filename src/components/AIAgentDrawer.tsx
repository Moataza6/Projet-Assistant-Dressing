import { FormEvent, useState } from 'react';
import { Bot, Send, Sparkles, SlidersHorizontal, X, CheckCircle2 } from 'lucide-react';
import { AISkill, ChatMessage, Garment, UserProfile, WeatherData } from '../types/dressing';
import { buildSystemPromptFromSkills, callOpenRouterAgent, OPENROUTER_MODEL } from '../services/openRouterApi';

/**
 * Props (paramètres) reçus par le panneau latéral de l'Agent IA.
 */
interface AIAgentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  skills: AISkill[];
  onToggleSkill: (id: string) => void;
  profile: UserProfile;
  weather: WeatherData;
  wardrobe: Garment[];
}

/**
 * Questions rapides proposées à l'utilisateur dans l'onglet discussion.
 */
const QUICK_PROMPTS: string[] = [
  '3 idées de tenues pour aujourd’hui',
  'Quelles pièces vendre ?',
  'Préparer une valise de 4 jours'
];

/**
 * Composant `AIAgentDrawer` (déclaré avec une fonction classique `function`).
 * C'est le tiroir latéral qui permet de discuter avec l'Agent Styliste IA
 * et d'activer/désactiver ses règles métier (Skills).
 */
export function AIAgentDrawer(props: AIAgentDrawerProps) {
  // Déstructuration des props pour les utiliser directement par leur nom
  const { isOpen, onClose, skills, onToggleSkill, profile, weather, wardrobe } = props;

  // --- 1. ÉTATS LOCAUX (useState) ---
  // Onglet actif : 'chat' (discussion) ou 'skills' (liste des règles)
  const [tab, setTab] = useState<'chat' | 'skills'>('chat');
  // Texte saisi dans le champ de message
  const [input, setInput] = useState('');
  // Indique si l'Agent IA est en train de répondre
  const [loading, setLoading] = useState(false);

  // Comptage des skills actifs pour le message de bienvenue et l'onglet
  let enabledSkillsCount = 0;
  for (const skill of skills) {
    if (skill.enabled) {
      enabledSkillsCount = enabledSkillsCount + 1;
    }
  }

  const firstName = profile.name.split(' ')[0];

  // Liste des messages affichés dans la discussion (initialisée avec un message d'accueil)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm-welcome',
      role: 'assistant',
      timestamp: 'Maintenant',
      skillUsed: 'Styliste Météo Intelligent',
      content: `Bonjour ${firstName} ✨ Je suis votre Agent IA Styliste (${OPENROUTER_MODEL}). Je m'appuie sur ${enabledSkillsCount} skills actifs pour vous conseiller selon la météo de ${weather.city} (${weather.temperature}°C).`
    }
  ]);

  // Si le panneau est fermé (`isOpen === false`), on ne rend rien du tout (`null`).
  if (!isOpen) {
    return null;
  }

  // --- 2. FONCTIONS DE GESTION ---

  /**
   * Envoie une question à l'Agent IA (OpenRouter ou moteur local) et ajoute la réponse.
   */
  async function sendPrompt(promptText: string) {
    const trimmed = promptText.trim();
    // On ne fait rien si le message est vide ou si une requête est déjà en cours
    if (!trimmed || loading) {
      return;
    }

    const nowTime = new Date().toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });

    // Création du message de l'utilisateur
    const userMsg: ChatMessage = {
      id: `m-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: nowTime
    };

    // On ajoute le message utilisateur à la liste existante sans modifier le tableau d'origine
    setMessages(function (previousMessages) {
      return [...previousMessages, userMsg];
    });
    setInput('');
    setLoading(true);

    // Construction des instructions système à partir des skills actifs
    const systemPrompt = buildSystemPromptFromSkills(skills, profile, weather, wardrobe);

    // Appel asynchrone au service IA
    const response = await callOpenRouterAgent({
      apiKey: profile.openRouterApiKey,
      systemPrompt: systemPrompt,
      userText: trimmed
    });

    const answerTime = new Date().toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });

    const skillSourceLabel = response.usedRemoteApi
      ? `OpenRouter • ${OPENROUTER_MODEL}`
      : 'Moteur Skills Local';

    // Création du message de réponse de l'assistant
    const assistantMsg: ChatMessage = {
      id: `m-${Date.now() + 1}`,
      role: 'assistant',
      content: response.text,
      timestamp: answerTime,
      skillUsed: skillSourceLabel
    };

    setMessages(function (previousMessages) {
      return [...previousMessages, assistantMsg];
    });
    setLoading(false);
  }

  function handleSelectChatTab() {
    setTab('chat');
  }

  function handleSelectSkillsTab() {
    setTab('skills');
  }

  function handleFormSubmit(event: FormEvent) {
    // Empêche le rechargement complet de la page lors de l'envoi du formulaire
    event.preventDefault();
    sendPrompt(input);
  }

  // --- 3. RENDU VISUEL (JSX) ---
  return (
    <aside className="ai-drawer" aria-label="Agent IA Styliste">
      {/* En-tête du tiroir */}
      <div
        style={{
          padding: '20px 24px',
          borderBottom: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              background: 'var(--accent-primary)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Bot size={20} />
          </div>
          <div>
            <h3 className="h3">Agent Styliste IA</h3>
            <p className="caption">Votre conseiller mode personnalisé</p>
          </div>
        </div>

        <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Fermer">
          <X size={18} />
        </button>
      </div>

      {/* Barre d'onglets : Discussion ou Skills */}
      <div style={{ padding: '12px 24px', borderBottom: '1px solid var(--border-subtle)' }}>
        <div className="tabs">
          <button
            className={`tab-pill ${tab === 'chat' ? 'active' : ''}`}
            onClick={handleSelectChatTab}
          >
            <Sparkles size={14} style={{ marginRight: 6, verticalAlign: '-2px' }} />
            Discussion IA
          </button>
          <button
            className={`tab-pill ${tab === 'skills' ? 'active' : ''}`}
            onClick={handleSelectSkillsTab}
          >
            <SlidersHorizontal size={14} style={{ marginRight: 6, verticalAlign: '-2px' }} />
            Skills & Directives ({enabledSkillsCount})
          </button>
        </div>
      </div>

      {/* Contenu affiché selon l'onglet sélectionné */}
      {tab === 'chat' ? (
        <>
          {/* Zone de messages */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '16px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: 12
            }}
          >
            {messages.map(function (message) {
              const isUser = message.role === 'user';
              return (
                <div
                  key={message.id}
                  style={{
                    alignSelf: isUser ? 'flex-end' : 'flex-start',
                    maxWidth: '90%',
                    background: isUser ? 'var(--accent-primary)' : 'var(--bg-surface)',
                    color: isUser ? '#FFFFFF' : 'var(--text-primary)',
                    border: isUser ? 'none' : '1px solid var(--border-subtle)',
                    borderRadius: 14,
                    padding: '10px 14px',
                    fontSize: 13.5,
                    whiteSpace: 'pre-wrap'
                  }}
                >
                  {message.skillUsed && (
                    <div style={{ fontSize: 11, opacity: 0.75, marginBottom: 4, fontWeight: 600 }}>
                      {message.skillUsed}
                    </div>
                  )}
                  {message.content}
                </div>
              );
            })}

            {loading && (
              <div className="caption" style={{ fontStyle: 'italic' }}>
                L’agent consulte vos skills et votre dressing…
              </div>
            )}
          </div>

          {/* Boutons de suggestions rapides */}
          <div style={{ padding: '10px 24px 8px', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {QUICK_PROMPTS.map(function (promptText) {
              return (
                <button
                  key={promptText}
                  className="tab-pill"
                  style={{ fontSize: 11.5, padding: '4px 10px' }}
                  onClick={function () {
                    sendPrompt(promptText);
                  }}
                >
                  {promptText}
                </button>
              );
            })}
          </div>

          {/* Formulaire d'envoi de message */}
          <form
            onSubmit={handleFormSubmit}
            style={{
              padding: '12px 24px 20px',
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              gap: 8
            }}
          >
            <input
              className="input-field"
              placeholder="Demandez un conseil tenue, couleur, valise…"
              value={input}
              onChange={function (event) {
                setInput(event.target.value);
              }}
            />
            <button className="btn btn-primary" type="submit" disabled={loading || !input.trim()}>
              <Send size={16} />
            </button>
          </form>
        </>
      ) : (
        /* Onglet Skills : liste des directives activables/désactivables */
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '16px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: 14
          }}
        >
          <p className="caption">
            Les Skills sont les directives métier injectées dans le prompt système de l’Agent IA. Activez ou désactivez chaque skill selon vos besoins.
          </p>

          {skills.map(function (skill) {
            return (
              <div key={skill.id} className="card" style={{ padding: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <span className="badge" style={{ marginBottom: 6 }}>
                      {skill.category}
                    </span>
                    <h3 className="h3" style={{ fontSize: 15 }}>
                      {skill.name}
                    </h3>
                  </div>

                  <button
                    className={`btn btn-sm ${skill.enabled ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={function () {
                      onToggleSkill(skill.id);
                    }}
                  >
                    {skill.enabled ? (
                      <>
                        <CheckCircle2 size={14} /> Actif
                      </>
                    ) : (
                      'Inactif'
                    )}
                  </button>
                </div>

                <p className="caption" style={{ margin: '6px 0 10px' }}>
                  {skill.description}
                </p>

                <ul
                  style={{
                    paddingLeft: 16,
                    fontSize: 12.5,
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4
                  }}
                >
                  {skill.directives.map(function (directive, index) {
                    return <li key={index}>{directive}</li>;
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}
