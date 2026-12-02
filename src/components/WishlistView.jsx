import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { Check, ExternalLink, Gift, Plus, Sparkles, Trash2 } from 'lucide-react';

const PRIORITY_OPTIONS = [
  { id: 'must', label: 'Очень хочу ✨' },
  { id: 'nice', label: 'Приятный сюрприз 🎁' },
  { id: 'special', label: 'На особый повод 💫' },
];

export default function WishlistView({
  config,
  partnerRole,
  wishlistData,
  onSaveWishlist,
  onNotify,
}) {
  const items = Array.isArray(wishlistData?.items) ? wishlistData.items : [];
  const [title, setTitle] = useState('');
  const [link, setLink] = useState('');
  const [note, setNote] = useState('');
  const [priority, setPriority] = useState('must');
  const [owner, setOwner] = useState(partnerRole === 2 ? 'p2' : 'p1');

  const herWishes = items.filter((w) => w.owner === 'p2');
  const hisWishes = items.filter((w) => w.owner === 'p1');

  const handleAdd = (e) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    const cleanLink = link.trim();
    const safeLink =
      cleanLink && !/^https?:\/\//i.test(cleanLink) ? `https://${cleanLink}` : cleanLink;

    const created = {
      id: `w_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      title: cleanTitle,
      link: safeLink,
      note: note.trim(),
      priority,
      owner,
      fulfilled: false,
      createdAt: new Date().toISOString(),
    };

    onSaveWishlist({ items: [created, ...items] });
    setTitle('');
    setLink('');
    setNote('');
    onNotify(`Желание «${cleanTitle}» добавлено в Wish list ✨`);
  };

  const toggleFulfilled = (wishId) => {
    const target = items.find((w) => w.id === wishId);
    const nextItems = items.map((w) =>
      w.id === wishId ? { ...w, fulfilled: !w.fulfilled } : w
    );
    onSaveWishlist({ items: nextItems });
    if (target && !target.fulfilled) {
      confetti({
        particleCount: 60,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#7a213b', '#d45d79', '#f5b841', '#ffffff'],
      });
      onNotify(`Желание «${target.title}» исполнено! 🎁♥`);
    }
  };

  const handleDelete = (wishId) => {
    onSaveWishlist({ items: items.filter((w) => w.id !== wishId) });
  };

  const renderColumn = (colTitle, badgeText, list, isHer) => (
    <div className="panel-card movies-col-card">
      <div className="spotify-card-head" style={{ marginBottom: 14 }}>
        <div>
          <span
            className="meta-pill"
            style={{
              background: isHer
                ? 'linear-gradient(135deg, #d84b7a 0%, #f07ea5 100%)'
                : 'linear-gradient(135deg, #6b2433 0%, #9b3b52 100%)',
              color: '#fff',
              borderColor: 'transparent',
            }}
          >
            {badgeText}
          </span>
          <h3 className="movies-col-title" style={{ marginTop: 8, marginBottom: 0 }}>
            {colTitle}
          </h3>
        </div>
        <span className="meta-pill">{list.length}</span>
      </div>

      {list.length === 0 ? (
        <div className="spotify-empty">
          <Sparkles size={18} color="#b44b6d" />
          <span>Пока желаний нет — добавьте первое выше ✨</span>
        </div>
      ) : (
        <ul className="movies-list">
          {list.map((w) => {
            const prLabel =
              PRIORITY_OPTIONS.find((p) => p.id === w.priority)?.label || '';
            return (
              <li
                className={`movies-list-item wish-item ${w.fulfilled ? 'is-fulfilled' : ''}`}
                key={w.id}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <strong style={{ textDecoration: w.fulfilled ? 'line-through' : 'none' }}>
                      {w.title}
                    </strong>
                    {prLabel && (
                      <span className="meta-pill" style={{ fontSize: 10.5, padding: '2px 8px' }}>
                        {prLabel}
                      </span>
                    )}
                  </div>
                  {w.note && <span>{w.note}</span>}
                  {w.link && (
                    <a
                      href={w.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="wish-link"
                    >
                      <ExternalLink size={12} />
                      Открыть ссылку
                    </a>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
                  <button
                    type="button"
                    className={`mini-btn ${w.fulfilled ? 'loved' : ''}`}
                    onClick={() => toggleFulfilled(w.id)}
                    title={w.fulfilled ? 'Вернуть в активные' : 'Отметить как исполненное'}
                  >
                    <Check size={14} />
                    {w.fulfilled ? 'Исполнено' : 'Подарено'}
                  </button>
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => handleDelete(w.id)}
                    title="Удалить"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  return (
    <section className="movies-section">
      <div className="tama-header-row">
        <div>
          <h2 className="section-heading" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Gift size={24} color="#7a213b" />
            Wish list
          </h2>
          <p className="section-sub">
            Списки желаний, подарков и маленьких мечт друг для друга — со ссылками и заметками.
          </p>
        </div>
      </div>

      <form className="panel-card movies-add-form" onSubmit={handleAdd}>
        <div className="movies-add-row">
          <input
            className="field-input"
            placeholder="Чего хочется? (например, духи, книга, поездка...)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <input
            className="field-input"
            placeholder="Ссылка на товар (необязательно)"
            value={link}
            onChange={(e) => setLink(e.target.value)}
          />
          <select
            className="field-select"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
          >
            <option value="p2">Wish list: {config.partner2Name}</option>
            <option value="p1">Wish list: {config.partner1Name}</option>
          </select>
        </div>

        <div className="movies-add-row">
          <input
            className="field-input"
            placeholder="Размер, цвет или подсказка (необязательно)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <select
            className="field-select"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            {PRIORITY_OPTIONS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <button type="submit" className="btn-primary" style={{ justifyContent: 'center' }}>
            <Plus size={16} />
            Добавить в Wish list
          </button>
        </div>
      </form>

      <div className="movies-two-cols">
        {renderColumn(`Wish list ${config.partner2Name}`, `От ${config.partner2Name} ♥`, herWishes, true)}
        {renderColumn(`Wish list ${config.partner1Name}`, `От ${config.partner1Name} ✦`, hisWishes, false)}
      </div>
    </section>
  );
}
