import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { Coffee, Heart, Sparkles, Wand2 } from 'lucide-react';
import { generateTamagotchiFromPrompt } from '../services/aiTamagotchi';

export const DEFAULT_TAMAGOTCHI = {
  p1: {
    species: 'fox',
    name: 'Фокси',
    bodyColor: '#FFDFC4',
    accentColor: '#E87A5D',
    accessory: 'scarf',
    mood: 'love',
    note: 'Думаю, куда бы нам сходить вечером ✨',
    stats: { mood: 88, love: 95, energy: 80 },
    prompt: 'рыжий лисёнок в уютном шарфике',
  },
  p2: {
    species: 'cat',
    name: 'Моти',
    bodyColor: '#FFF6F9',
    accentColor: '#F48FB1',
    accessory: 'bow',
    mood: 'happy',
    note: 'Готова к красивому свиданию и вкусному кофе ☕',
    stats: { mood: 92, love: 96, energy: 84 },
    prompt: 'белый пушистый котёнок с розовым бантиком',
  },
};

const MOODS = [
  { id: 'happy', label: 'Счастлив(а) ✨', bubble: 'Отличное настроение!' },
  { id: 'love', label: 'Скучаю ♥', bubble: 'Очень скучаю по тебе ♥' },
  { id: 'hungry', label: 'Хочу вкусняшку ☕', bubble: 'Кофе или десерт?' },
  { id: 'cozy', label: 'Уют и плед 🧸', bubble: 'Хочется тепла и уюта' },
  { id: 'tired', label: 'Нужны обнимашки 💤', bubble: 'Обними меня скорее…' },
  { id: 'excited', label: 'На драйве ⚡', bubble: 'Погнали гулять!' },
];

const PROMPT_EXAMPLES = [
  'белый котёнок в розовом берете',
  'розовый кролик с бантиком',
  'милый мишка в очках и шарфе',
  'корги в золотой короне',
  'облачко с нимбом в лавандовых тонах',
];

function TamagotchiAvatar({ pet }) {
  const { species = 'cat', bodyColor = '#FFF6F9', accentColor = '#F48FB1', accessory = 'none', mood = 'happy' } = pet;

  return (
    <svg viewBox="0 0 220 200" className={`tama-svg tama-mood-${mood}`} aria-label={pet.name}>
      {/* Soft ground shadow */}
      <ellipse cx="110" cy="176" rx="54" ry="11" fill="rgba(122, 33, 59, 0.14)" />

      {/* Ears / Species silhouette */}
      {species === 'cat' && (
        <g>
          <polygon points="62,76 54,32 92,56" fill={bodyColor} stroke="#3c1b24" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="65,68 60,42 84,58" fill={accentColor} opacity="0.65" />
          <polygon points="158,76 166,32 128,56" fill={bodyColor} stroke="#3c1b24" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="155,68 160,42 136,58" fill={accentColor} opacity="0.65" />
        </g>
      )}

      {species === 'bunny' && (
        <g>
          <ellipse cx="82" cy="40" rx="14" ry="34" transform="rotate(-10 82 40)" fill={bodyColor} stroke="#3c1b24" strokeWidth="3" />
          <ellipse cx="82" cy="42" rx="7" ry="22" transform="rotate(-10 82 42)" fill={accentColor} opacity="0.7" />
          <ellipse cx="138" cy="40" rx="14" ry="34" transform="rotate(10 138 40)" fill={bodyColor} stroke="#3c1b24" strokeWidth="3" />
          <ellipse cx="138" cy="42" rx="7" ry="22" transform="rotate(10 138 42)" fill={accentColor} opacity="0.7" />
        </g>
      )}

      {(species === 'bear' || species === 'panda') && (
        <g>
          <circle cx="66" cy="58" r="19" fill={species === 'panda' ? '#3c1b24' : bodyColor} stroke="#3c1b24" strokeWidth="3" />
          <circle cx="66" cy="58" r="10" fill={species === 'panda' ? '#5a3d46' : accentColor} opacity="0.6" />
          <circle cx="154" cy="58" r="19" fill={species === 'panda' ? '#3c1b24' : bodyColor} stroke="#3c1b24" strokeWidth="3" />
          <circle cx="154" cy="58" r="10" fill={species === 'panda' ? '#5a3d46' : accentColor} opacity="0.6" />
        </g>
      )}

      {species === 'dog' && (
        <g>
          <ellipse cx="56" cy="86" rx="15" ry="28" transform="rotate(18 56 86)" fill={accentColor} stroke="#3c1b24" strokeWidth="3" />
          <ellipse cx="164" cy="86" rx="15" ry="28" transform="rotate(-18 164 86)" fill={accentColor} stroke="#3c1b24" strokeWidth="3" />
        </g>
      )}

      {species === 'fox' && (
        <g>
          <polygon points="60,78 46,28 92,54" fill={bodyColor} stroke="#3c1b24" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="59,66 53,39 82,56" fill="#FFFFFF" opacity="0.85" />
          <polygon points="160,78 174,28 128,54" fill={bodyColor} stroke="#3c1b24" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="161,66 167,39 138,56" fill="#FFFFFF" opacity="0.85" />
        </g>
      )}

      {/* Main Chibi Body */}
      {species === 'cloud' ? (
        <path
          d="M62,148 C44,148 36,130 44,114 C40,94 56,74 78,76 C88,58 132,58 142,76 C164,74 180,94 176,114 C184,130 176,148 158,148 Z"
          fill={bodyColor}
          stroke="#3c1b24"
          strokeWidth="3"
        />
      ) : (
        <ellipse cx="110" cy="112" rx="60" ry="54" fill={bodyColor} stroke="#3c1b24" strokeWidth="3" />
      )}

      {/* Cute belly patch */}
      <ellipse cx="110" cy="134" rx="34" ry="22" fill="#FFFFFF" opacity="0.55" />

      {/* Panda eye patches */}
      {species === 'panda' && (
        <g>
          <ellipse cx="88" cy="102" rx="14" ry="11" transform="rotate(-12 88 102)" fill="#3c1b24" />
          <ellipse cx="132" cy="102" rx="14" ry="11" transform="rotate(12 132 102)" fill="#3c1b24" />
        </g>
      )}

      {/* Cheeks */}
      <ellipse cx="72" cy="116" rx="9" ry="5.5" fill={accentColor} opacity="0.55" />
      <ellipse cx="148" cy="116" rx="9" ry="5.5" fill={accentColor} opacity="0.55" />

      {/* Eyes by Mood */}
      {mood === 'love' ? (
        <g fill="#E03E73">
          <path d="M88 106 C82 100 78 96 82 92 C85 89 88 92 88 94 C88 92 91 89 94 92 C98 96 94 100 88 106 Z" />
          <path d="M132 106 C126 100 122 96 126 92 C129 89 132 92 132 94 C132 92 135 89 138 92 C142 96 138 100 132 106 Z" />
        </g>
      ) : mood === 'tired' ? (
        <g stroke={species === 'panda' ? '#FFF' : '#3c1b24'} strokeWidth="2.8" strokeLinecap="round" fill="none">
          <path d="M80 103 Q88 108 96 103" />
          <path d="M124 103 Q132 108 140 103" />
          <text x="160" y="64" fill="#7a213b" fontSize="14" fontWeight="700" stroke="none">Zzz</text>
        </g>
      ) : mood === 'cozy' ? (
        <g stroke={species === 'panda' ? '#FFF' : '#3c1b24'} strokeWidth="2.8" strokeLinecap="round" fill="none">
          <path d="M80 104 Q88 96 96 104" />
          <path d="M124 104 Q132 96 140 104" />
        </g>
      ) : (
        <g>
          <circle cx="88" cy="101" r="6.5" fill={species === 'panda' ? '#FFF' : '#2a1219'} />
          <circle cx="86" cy="99" r="2.2" fill="#FFFFFF" />
          <circle cx="132" cy="101" r="6.5" fill={species === 'panda' ? '#FFF' : '#2a1219'} />
          <circle cx="130" cy="99" r="2.2" fill="#FFFFFF" />
        </g>
      )}

      {/* Mouth */}
      {mood === 'hungry' ? (
        <ellipse cx="110" cy="116" rx="5.5" ry="6.5" fill="#d45d79" stroke="#3c1b24" strokeWidth="2" />
      ) : (
        <path d="M102 114 Q110 122 118 114" fill="none" stroke="#3c1b24" strokeWidth="2.6" strokeLinecap="round" />
      )}

      {/* Accessories */}
      {accessory === 'crown' && (
        <polygon
          points="88,58 94,38 110,50 126,38 132,58"
          fill="#FFC94A"
          stroke="#7a4c08"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
      {accessory === 'beret' && (
        <g>
          <ellipse cx="110" cy="58" rx="34" ry="13" fill="#C94A6A" stroke="#3c1b24" strokeWidth="2.4" />
          <line x1="110" y1="45" x2="112" y2="39" stroke="#3c1b24" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}
      {accessory === 'bow' && (
        <g transform="translate(136, 62) rotate(14)">
          <ellipse cx="-9" cy="0" rx="10" ry="6.5" fill="#E04B7A" stroke="#3c1b24" strokeWidth="2" />
          <ellipse cx="9" cy="0" rx="10" ry="6.5" fill="#E04B7A" stroke="#3c1b24" strokeWidth="2" />
          <circle cx="0" cy="0" r="4" fill="#FF9EB8" stroke="#3c1b24" strokeWidth="1.8" />
        </g>
      )}
      {accessory === 'glasses' && (
        <g fill="rgba(255,255,255,0.28)" stroke="#3c1b24" strokeWidth="2.4">
          <circle cx="88" cy="101" r="12" />
          <circle cx="132" cy="101" r="12" />
          <line x1="100" y1="101" x2="120" y2="101" />
        </g>
      )}
      {accessory === 'scarf' && (
        <g>
          <rect x="66" y="146" width="88" height="15" rx="7" fill="#D94E6E" stroke="#3c1b24" strokeWidth="2.2" />
          <rect x="128" y="156" width="16" height="22" rx="5" fill="#D94E6E" stroke="#3c1b24" strokeWidth="2.2" />
        </g>
      )}
      {accessory === 'halo' && (
        <ellipse cx="110" cy="36" rx="28" ry="8" fill="none" stroke="#F5B942" strokeWidth="3.5" />
      )}
      {accessory === 'headphones' && (
        <g>
          <path d="M52,102 A58,58 0 0,1 168,102" fill="none" stroke="#5c2135" strokeWidth="5" />
          <rect x="44" y="92" width="14" height="28" rx="7" fill="#E05A84" stroke="#3c1b24" strokeWidth="2.2" />
          <rect x="162" y="92" width="14" height="28" rx="7" fill="#E05A84" stroke="#3c1b24" strokeWidth="2.2" />
        </g>
      )}

      {/* Floating mood sparkle / heart */}
      {mood === 'love' && <text x="164" y="62" fontSize="18" fill="#E03E73">♥</text>}
      {mood === 'excited' && <text x="164" y="62" fontSize="18" fill="#F5A623">✦</text>}
      {mood === 'hungry' && <text x="162" y="62" fontSize="18">🍓</text>}
    </svg>
  );
}

export default function TamagotchiView({
  config,
  partnerRole,
  tamagotchi,
  onUpdateTamagotchi,
  onNotify,
}) {
  const myKey = partnerRole === 2 ? 'p2' : 'p1';
  const partnerKey = partnerRole === 2 ? 'p1' : 'p2';
  const myName = partnerRole === 2 ? config.partner2Name : config.partner1Name;
  const [viewingKey, setViewingKey] = useState(partnerKey);

  const historyList = Array.isArray(tamagotchi?.history) ? tamagotchi.history : [];

  const merged = {
    p1: { ...DEFAULT_TAMAGOTCHI.p1, ...(tamagotchi?.p1 || {}) },
    p2: { ...DEFAULT_TAMAGOTCHI.p2, ...(tamagotchi?.p2 || {}) },
    history: historyList,
  };

  const activePet = merged[viewingKey];
  const isViewingPartner = viewingKey === partnerKey;
  const ownerDisplayName = viewingKey === 'p1' ? config.partner1Name : config.partner2Name;

  const [promptInput, setPromptInput] = useState(activePet.prompt || '');
  const [noteInput, setNoteInput] = useState(activePet.note || '');
  const [generating, setGenerating] = useState(false);

  const switchView = (key) => {
    setViewingKey(key);
    setPromptInput(merged[key].prompt || '');
    setNoteInput(merged[key].note || '');
  };

  const patchPet = (targetKey, patch, historyEvent = null) => {
    const nextHistory = historyEvent
      ? [
          {
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            actorRole: partnerRole,
            actorName: myName,
            icon: historyEvent.icon || '✨',
            text: historyEvent.text,
            at: new Date().toISOString(),
          },
          ...historyList,
        ].slice(0, 25)
      : historyList;

    const next = {
      ...merged,
      [targetKey]: {
        ...merged[targetKey],
        ...patch,
      },
      history: nextHistory,
    };
    onUpdateTamagotchi(next);
  };

  const handleCareAction = (actionType) => {
    const curStats = activePet.stats || { mood: 80, love: 85, energy: 75 };
    const clamp = (n) => Math.min(100, Math.max(10, n));

    if (actionType === 'feed') {
      patchPet(
        viewingKey,
        {
          mood: 'happy',
          stats: {
            mood: clamp(curStats.mood + 8),
            love: clamp(curStats.love + 4),
            energy: clamp(curStats.energy + 14),
          },
        },
        {
          icon: '🍓',
          text: `${myName} покормил(а) ${activePet.name} (${ownerDisplayName})`,
        }
      );
      onNotify(`Покормили ${activePet.name} вкусняшкой 🍓`);
    } else if (actionType === 'hug') {
      patchPet(
        viewingKey,
        {
          mood: 'love',
          stats: {
            mood: clamp(curStats.mood + 10),
            love: clamp(curStats.love + 15),
            energy: clamp(curStats.energy + 5),
          },
        },
        {
          icon: '🤗',
          text: `${myName} обнял(а) ${activePet.name} (${ownerDisplayName})`,
        }
      );
      confetti({
        particleCount: 35,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#FF6B9A', '#7a213b', '#FFC04D'],
      });
      onNotify(`Отправлены тёплые обнимашки для ${ownerDisplayName} ♥`);
    } else if (actionType === 'date') {
      patchPet(
        viewingKey,
        {
          mood: 'excited',
          stats: {
            mood: clamp(curStats.mood + 12),
            love: clamp(curStats.love + 10),
            energy: clamp(curStats.energy + 8),
          },
        },
        {
          icon: '✨',
          text: `${myName} позвал(а) ${activePet.name} на свидание`,
        }
      );
      onNotify(`${activePet.name} уже собирается на свидание ✨`);
    }
  };

  const handleGeneratePrompt = async (e) => {
    e.preventDefault();
    if (!promptInput.trim() || generating) return;
    setGenerating(true);
    try {
      const generated = await generateTamagotchiFromPrompt(promptInput);
      if (generated) {
        patchPet(viewingKey, {
          species: generated.species,
          name: generated.name,
          bodyColor: generated.bodyColor,
          accentColor: generated.accentColor,
          accessory: generated.accessory,
          prompt: generated.prompt,
        });
        onNotify(`Персонаж «${generated.name}» сгенерирован!`);
      }
    } finally {
      setGenerating(false);
    }
  };

  const currentMoodMeta = MOODS.find((m) => m.id === activePet.mood) || MOODS[0];
  const stats = activePet.stats || { mood: 88, love: 92, energy: 80 };

  return (
    <div className="tama-grid">
      {/* Left: Tamagotchi Live Egg Device */}
      <section className="panel-card tama-device-panel">
        <div className="tama-switcher" role="tablist">
          <button
            type="button"
            className={`auth-switch-btn ${viewingKey === partnerKey ? 'active' : ''}`}
            onClick={() => switchView(partnerKey)}
          >
            Партнёр ({partnerKey === 'p1' ? config.partner1Name : config.partner2Name})
          </button>
          <button
            type="button"
            className={`auth-switch-btn ${viewingKey === myKey ? 'active' : ''}`}
            onClick={() => switchView(myKey)}
          >
            Мой тамагочи ({myKey === 'p1' ? config.partner1Name : config.partner2Name})
          </button>
        </div>

        <div className="tama-egg-shell">
          <div className="tama-screen">
            <div className="tama-screen-top">
              <span className="tama-pet-name">{activePet.name}</span>
              <span className="tama-owner-pill">{ownerDisplayName}</span>
            </div>

            <div className="tama-speech-bubble">
              {activePet.note || currentMoodMeta.bubble}
            </div>

            <div className="tama-stage">
              <TamagotchiAvatar pet={activePet} />
            </div>

            <div className="tama-mood-tag">{currentMoodMeta.label}</div>
          </div>

          <div className="tama-stats-bars">
            {[
              ['Настроение', stats.mood, '#FF6B9A'],
              ['Любовь', stats.love, '#7a213b'],
              ['Энергия', stats.energy, '#4FD1A5'],
            ].map(([label, val, color]) => (
              <div className="tama-stat-row" key={label}>
                <div className="tama-stat-head">
                  <span>{label}</span>
                  <strong>{val}%</strong>
                </div>
                <div className="tama-bar-track">
                  <div className="tama-bar-fill" style={{ width: `${val}%`, background: color }} />
                </div>
              </div>
            ))}
          </div>

          <div className="tama-care-actions">
            <button type="button" className="mini-btn" onClick={() => handleCareAction('feed')}>
              <Coffee size={14} />
              Покормить
            </button>
            <button type="button" className="mini-btn loved" onClick={() => handleCareAction('hug')}>
              <Heart size={14} fill="currentColor" />
              Обнять
            </button>
            <button type="button" className="mini-btn" onClick={() => handleCareAction('date')}>
              <Sparkles size={14} />
              На свидание
            </button>
          </div>
        </div>
      </section>

      {/* Right: Mood Control + Prompt Character Generator */}
      <section className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div>
          <div className="hero-kicker" style={{ marginBottom: 6 }}>
            <Heart size={14} /> Живое состояние · {ownerDisplayName}
          </div>
          <h2 className="section-heading" style={{ fontSize: 30 }}>
            {isViewingPartner ? `Как сейчас ${ownerDisplayName}` : 'Твоё состояние сейчас'}
          </h2>
          <p className="section-sub">
            Выбирай настроение и короткую заметку — партнёр сразу увидит это на своём экране.
          </p>

          <div className="chip-group" style={{ marginTop: 14 }}>
            {MOODS.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`filter-chip ${activePet.mood === m.id ? 'active' : ''}`}
                onClick={() => {
                  patchPet(
                    viewingKey,
                    { mood: m.id },
                    {
                      icon: m.emoji,
                      text: `${myName} изменил(а) настроение ${activePet.name} на «${m.label}»`,
                    }
                  );
                }}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="invite-join-row" style={{ borderTop: 'none', marginTop: 12 }}>
            <input
              className="field-input"
              placeholder="Статус для партнёра (например: Хочу горячий раф ☕)"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
            />
            <button
              type="button"
              className="mini-btn"
              onClick={() => {
                const nextNote = noteInput.trim();
                patchPet(
                  viewingKey,
                  { note: nextNote },
                  {
                    icon: '💌',
                    text: nextNote
                      ? `${myName} обновил(а) статус: «${nextNote.slice(0, 60)}»`
                      : `${myName} очистил(а) статус ${activePet.name}`,
                  }
                );
                onNotify('Статус тамагочи обновлён!');
              }}
            >
              Обновить
            </button>
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--border-hairline)', paddingTop: 18 }}>
          <div className="hero-kicker" style={{ marginBottom: 6 }}>
            <Wand2 size={14} /> Генератор персонажа по промпту
          </div>
          <p className="section-sub" style={{ marginBottom: 12 }}>
            Опиши, каким должен быть персонаж (вид, цвет, аксессуар) — ИИ соберёт его прямо сейчас.
          </p>

          <form onSubmit={handleGeneratePrompt}>
            <div className="field-group">
              <textarea
                className="field-textarea"
                rows={2}
                placeholder="Например: белый пушистый котёнок в розовом берете"
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
              />
            </div>

            <div className="chip-group" style={{ marginBottom: 14 }}>
              {PROMPT_EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  className="mini-btn"
                  style={{ fontSize: 11.5, padding: '5px 10px' }}
                  onClick={() => setPromptInput(ex)}
                >
                  {ex}
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="btn-primary"
              style={{ width: '100%', justifyContent: 'center' }}
              disabled={generating || !promptInput.trim()}
            >
              <Wand2 size={16} />
              {generating ? 'Генерируем персонажа...' : 'Сгенерировать персонажа по промпту'}
            </button>
          </form>
        </div>

        <div className="tama-history-block">
          <div className="tama-history-head">
            <strong>История действий</strong>
            <span>{historyList.length > 0 ? `${historyList.length} событий` : 'Пока пусто'}</span>
          </div>
          {historyList.length === 0 ? (
            <p className="section-sub" style={{ margin: 0, fontSize: 13 }}>
              Здесь появятся все обнимашки, вкусняшки, смены настроения и статусы.
            </p>
          ) : (
            <ul className="tama-history-list">
              {historyList.map((ev) => {
                const timeStr = ev.at
                  ? new Date(ev.at).toLocaleString('ru-RU', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '';
                return (
                  <li className="tama-history-item" key={ev.id}>
                    <span className="tama-history-icon">{ev.icon || '✨'}</span>
                    <div className="tama-history-body">
                      <span>{ev.text}</span>
                      {timeStr && <time>{timeStr}</time>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
