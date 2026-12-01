import React, { useState } from 'react';
import { Bot, Send, Sparkles, SlidersHorizontal, X, CheckCircle2 } from 'lucide-react';
import { AISkill, ChatMessage, Garment, UserProfile, WeatherData } from '../types/dressing';
import { buildSystemPromptFromSkills, callOpenRouterAgent, OPENROUTER_MODEL } from '../services/openRouterApi';

interface AIAgentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  skills: AISkill[];
  onToggleSkill: (id: string) => void;
  profile: UserProfile;
  weather: WeatherData;
  wardrobe: Garment[];
}

export const AIAgentDrawer: React.FC<AIAgentDrawerProps> = ({
  isOpen,
  onClose,
  skills,
  onToggleSkill,
  profile,
  weather,
  wardrobe
}) => {
  const [tab, setTab] = useState<'chat' | 'skills'>('chat');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm-welcome',
      role: 'assistant',
      timestamp: 'Maintenant',
      skillUsed: 'Styliste Météo Intelligent',
      content: `Bonjour ${profile.name.split(' ')[0]} ✨ Je suis votre Agent IA Styliste (${OPENROUTER_MODEL}). Je m'appuie sur ${skills.filter((s) => s.enabled).length} skills actifs pour vous conseiller selon la météo de ${weather.city} (${weather.temperature}°C).`
    }
  ]);

  if (!isOpen) return null;

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `m-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    const systemPrompt = buildSystemPromptFromSkills(skills, profile, weather, wardrobe);
    const { text, usedRemoteApi } = await callOpenRouterAgent({
      apiKey: profile.openRouterApiKey,
      systemPrompt,
      userText: trimmed
    });

    const assistantMsg: ChatMessage = {
      id: `m-${Date.now() + 1}`,
      role: 'assistant',
      content: text,
      timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      skillUsed: usedRemoteApi ? `OpenRouter • ${OPENROUTER_MODEL}` : 'Moteur Skills Local'
    };

    setMessages((prev) => [...prev, assistantMsg]);
    setLoading(false);
  };

  return (
    <aside className="ai-drawer" aria-label="Agent IA Styliste">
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
            <p className="caption">
              Votre conseiller mode personnalisé
            </p>
          </div>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Fermer">
          <X size={18} />
        </button>
      </div>

      <div style={{ padding: '12px 24px', borderBottom: '1px solid var(--border-subtle)' }}>
        <div className="tabs">
          <button
            className={`tab-pill ${tab === 'chat' ? 'active' : ''}`}
            onClick={() => setTab('chat')}
          >
            <Sparkles size={14} style={{ marginRight: 6, verticalAlign: '-2px' }} />
            Discussion IA
          </button>
          <button
            className={`tab-pill ${tab === 'skills' ? 'active' : ''}`}
            onClick={() => setTab('skills')}
          >
            <SlidersHorizontal size={14} style={{ marginRight: 6, verticalAlign: '-2px' }} />
            Skills & Directives ({skills.filter((s) => s.enabled).length})
          </button>
        </div>
      </div>

      {tab === 'chat' ? (
        <>
          <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {messages.map((m) => (
              <div
                key={m.id}
                style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '90%',
                  background: m.role === 'user' ? 'var(--accent-primary)' : 'var(--bg-surface)',
                  color: m.role === 'user' ? '#FFFFFF' : 'var(--text-primary)',
                  border: m.role === 'user' ? 'none' : '1px solid var(--border-subtle)',
                  borderRadius: 14,
                  padding: '10px 14px',
                  fontSize: 13.5,
                  whiteSpace: 'pre-wrap'
                }}
              >
                {m.skillUsed && (
                  <div style={{ fontSize: 11, opacity: 0.75, marginBottom: 4, fontWeight: 600 }}>
                    {m.skillUsed}
                  </div>
                )}
                {m.content}
              </div>
            ))}
            {loading && (
              <div className="caption" style={{ fontStyle: 'italic' }}>
                L’agent consulte vos skills et votre dressing…
              </div>
            )}
          </div>

          <div style={{ padding: '10px 24px 8px', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[
              '3 idées de tenues pour aujourd’hui',
              'Quelles pièces vendre ?',
              'Préparer une valise de 4 jours'
            ].map((q) => (
              <button
                key={q}
                className="tab-pill"
                style={{ fontSize: 11.5, padding: '4px 10px' }}
                onClick={() => sendPrompt(q)}
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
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
              onChange={(e) => setInput(e.target.value)}
            />
            <button className="btn btn-primary" type="submit" disabled={loading || !input.trim()}>
              <Send size={16} />
            </button>
          </form>
        </>
      ) : (
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p className="caption">
            Les Skills sont les directives métier injectées dans le prompt système de l’Agent IA. Activez ou désactivez chaque skill selon vos besoins.
          </p>
          {skills.map((skill) => (
            <div key={skill.id} className="card" style={{ padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div>
                  <span className="badge" style={{ marginBottom: 6 }}>{skill.category}</span>
                  <h3 className="h3" style={{ fontSize: 15 }}>{skill.name}</h3>
                </div>
                <button
                  className={`btn btn-sm ${skill.enabled ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => onToggleSkill(skill.id)}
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
              <p className="caption" style={{ margin: '6px 0 10px' }}>{skill.description}</p>
              <ul style={{ paddingLeft: 16, fontSize: 12.5, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                {skill.directives.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
};
