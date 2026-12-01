import React, { useState } from 'react';
import { Check, ExternalLink, Music2, Pencil, Sparkles } from 'lucide-react';

function parseSpotifyEmbedUrl(rawUrl) {
  if (!rawUrl) return '';
  const trimmed = String(rawUrl).trim();
  const match = trimmed.match(
    /open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(playlist|track|album)\/([A-Za-z0-9]+)/i
  );
  if (!match) return '';
  const [, type, id] = match;
  return `https://open.spotify.com/embed/${type.toLowerCase()}/${id}?utm_source=generator&theme=0`;
}

export default function SpotifyPlaylistsBlock({
  config,
  spotifyData,
  onSaveSpotify,
  onNotify,
}) {
  const data = spotifyData || {};
  const [editingSlot, setEditingSlot] = useState(null); // 'shared' | 'her' | 'his'
  const [draftUrl, setDraftUrl] = useState('');

  const slots = [
    {
      key: 'shared',
      title: 'Наши песни',
      subtitle: 'Общий саундтрек ваших свиданий',
      badge: 'Вместе ♥',
    },
    {
      key: 'her',
      title: `Плейлист ${config.partner2Name || 'её'}`,
      subtitle: 'Её любимые треки в Spotify',
      badge: 'Её вайб',
    },
    {
      key: 'his',
      title: `Плейлист ${config.partner1Name || 'его'}`,
      subtitle: 'Его любимые треки в Spotify',
      badge: 'Его вайб',
    },
  ];

  const startEdit = (key) => {
    setEditingSlot(key);
    setDraftUrl(data[key] || '');
  };

  const handleSave = (e, key) => {
    e.preventDefault();
    const cleaned = draftUrl.trim();
    if (cleaned && !parseSpotifyEmbedUrl(cleaned)) {
      onNotify('Вставь ссылку из Spotify (open.spotify.com/playlist/... или track/...)');
      return;
    }
    onSaveSpotify({ ...data, [key]: cleaned });
    setEditingSlot(null);
    onNotify(cleaned ? 'Плейлист Spotify сохранён ♥' : 'Ссылка на плейлист очищена');
  };

  return (
    <div className="spotify-section">
      <div className="matches-header" style={{ marginTop: 36 }}>
        <div>
          <h2 className="section-heading" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Music2 size={24} color="#7a213b" />
            Наши песни · Spotify
          </h2>
          <p className="section-sub">
            Вставьте ссылки на ваши плейлисты Spotify — слушать и обновлять их можно прямо здесь.
          </p>
        </div>
      </div>

      <div className="spotify-grid">
        {slots.map((slot) => {
          const url = data[slot.key] || '';
          const embedUrl = parseSpotifyEmbedUrl(url);
          const isEditing = editingSlot === slot.key;

          return (
            <div className="panel-card spotify-card" key={slot.key}>
              <div className="spotify-card-head">
                <div>
                  <span className="meta-pill accent">{slot.badge}</span>
                  <h3 className="spotify-card-title">{slot.title}</h3>
                  <p className="spotify-card-sub">{slot.subtitle}</p>
                </div>
                {!isEditing && (
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => startEdit(slot.key)}
                    title="Изменить ссылку Spotify"
                  >
                    <Pencil size={14} />
                  </button>
                )}
              </div>

              {isEditing ? (
                <form className="spotify-edit-form" onSubmit={(e) => handleSave(e, slot.key)}>
                  <input
                    className="field-input"
                    type="url"
                    placeholder="https://open.spotify.com/playlist/..."
                    value={draftUrl}
                    onChange={(e) => setDraftUrl(e.target.value)}
                    autoFocus
                  />
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="submit" className="btn-primary" style={{ padding: '8px 14px', fontSize: 13 }}>
                      <Check size={14} />
                      Сохранить
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '8px 14px', fontSize: 13 }}
                      onClick={() => setEditingSlot(null)}
                    >
                      Отмена
                    </button>
                  </div>
                </form>
              ) : embedUrl ? (
                <div className="spotify-player-wrap">
                  <iframe
                    src={embedUrl}
                    width="100%"
                    height="152"
                    frameBorder="0"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    title={slot.title}
                    style={{ borderRadius: 16 }}
                  />
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mini-btn"
                    style={{ alignSelf: 'flex-start', textDecoration: 'none' }}
                  >
                    <ExternalLink size={13} />
                    Открыть в Spotify
                  </a>
                </div>
              ) : (
                <div className="spotify-empty">
                  <Sparkles size={18} color="#b44b6d" />
                  <span>Плейлист пока не добавлен</span>
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => startEdit(slot.key)}
                  >
                    + Добавить ссылку Spotify
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
