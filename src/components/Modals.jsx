import React, { useState } from 'react';
import { Check, Copy, Download, ImagePlus, Link2, LogOut, Mail, Sparkles, UserPlus, Wand2, X } from 'lucide-react';
import { CATEGORIES } from '../data/dates';
import { suggestDateDetailsWithAI } from '../services/aiDateHelper';
import { compressImageFile, extractYouTubeId, getYouTubeThumbnail, isInstagramUrl } from '../utils/mediaLinks';

export function DateTicketModal({ dateItem, config, onClose, onNotify }) {
  const [when, setWhen] = useState('В эту пятницу, 19:30');
  const [place, setPlace] = useState('Напишу точный адрес за час до встречи');
  const [note, setNote] = useState(dateItem.dressCode || 'Бери только хорошее настроение');

  const copyTelegramText = async () => {
    const text = [
      `✨ Приглашение на свидание: ${dateItem.title}`,
      `Для: ${config.partner2Name} (от ${config.partner1Name})`,
      `🗓 Когда: ${when}`,
      `📍 Где: ${place}`,
      `💫 Заметка: ${note}`,
      '',
      dateItem.secretTouch ? `Маленький штрих: ${dateItem.secretTouch}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(text);
      onNotify('Текст приглашения скопирован для отправки!');
    } catch {
      onNotify('Не удалось скопировать автоматически — выдели текст вручную.');
    }
  };

  const downloadTicketPng = () => {
    const W = 1080;
    const padOuter = 32;
    const padBorder = 48;
    const contentX = 92;
    const contentW = W - contentX * 2; // 896px
    const colGap = 44;
    const colW = (contentW - colGap) / 2; // 426px
    const col2X = contentX + colW + colGap;

    const wrapLines = (ctx, text, maxWidth) => {
      const raw = String(text || '').trim();
      if (!raw) return ['—'];
      const paragraphs = raw.split(/\r?\n/);
      const lines = [];
      paragraphs.forEach((para) => {
        const words = para.split(/\s+/).filter(Boolean);
        if (words.length === 0) {
          lines.push('');
          return;
        }
        let current = '';
        words.forEach((word) => {
          const test = current ? `${current} ${word}` : word;
          if (ctx.measureText(test).width <= maxWidth) {
            current = test;
          } else {
            if (current) lines.push(current);
            // Break overly long single word if needed
            if (ctx.measureText(word).width > maxWidth) {
              let chunk = '';
              for (const ch of word) {
                if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
                  lines.push(chunk);
                  chunk = ch;
                } else {
                  chunk += ch;
                }
              }
              current = chunk;
            } else {
              current = word;
            }
          }
        });
        if (current) lines.push(current);
      });
      return lines;
    };

    const drawRoundedRect = (ctx, x, y, w, h, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    // Pass 1: measure wrapped lines to compute exact height
    const measureCanvas = document.createElement('canvas');
    const mCtx = measureCanvas.getContext('2d');

    mCtx.font = '600 54px Georgia, serif';
    const titleLines = wrapLines(mCtx, dateItem.title, contentW);

    mCtx.font = '400 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    const subtitleLines = dateItem.subtitle ? wrapLines(mCtx, dateItem.subtitle, contentW) : [];

    mCtx.font = '600 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    const whenLines = wrapLines(mCtx, when, colW);
    const placeLines = wrapLines(mCtx, place, colW);
    const noteLines = wrapLines(mCtx, note, contentW);

    const topHeaderY = 112;
    const titleStartY = topHeaderY + 72;
    const titleLineH = 64;
    const subtitleStartY = titleStartY + (titleLines.length - 1) * titleLineH + 46;
    const subtitleLineH = 34;
    const dividerY = subtitleLines.length > 0
      ? subtitleStartY + (subtitleLines.length - 1) * subtitleLineH + 38
      : titleStartY + (titleLines.length - 1) * titleLineH + 44;

    const detailsLabelY = dividerY + 46;
    const detailsTextY = detailsLabelY + 36;
    const detailLineH = 36;
    const twoColRows = Math.max(whenLines.length, placeLines.length);

    const noteLabelY = detailsTextY + (twoColRows - 1) * detailLineH + 54;
    const noteTextY = noteLabelY + 36;
    const bottomContentY = noteTextY + (noteLines.length - 1) * detailLineH;

    const H = Math.max(600, bottomContentY + 96);

    // Pass 2: render full ticket PNG
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Outer soft cream-rose background
    ctx.fillStyle = '#FDF6F8';
    ctx.fillRect(0, 0, W, H);

    // Inner blush gradient card
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#FFFDFB');
    grad.addColorStop(1, '#FCECF2');
    ctx.fillStyle = grad;
    drawRoundedRect(ctx, padOuter, padOuter, W - padOuter * 2, H - padOuter * 2, 32);
    ctx.fill();

    // Dashed editorial border
    ctx.strokeStyle = 'rgba(122, 33, 59, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 8]);
    drawRoundedRect(ctx, padBorder, padBorder, W - padBorder * 2, H - padBorder * 2, 24);
    ctx.stroke();
    ctx.setLineDash([]);

    // Top header row (matches preview)
    ctx.fillStyle = '#C86D5B';
    ctx.font = '700 20px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('INVITATION · ASYLA', contentX, topHeaderY);

    ctx.textAlign = 'right';
    ctx.fillText(
      `${config.partner1Name} ♥ ${config.partner2Name}`.toUpperCase(),
      W - contentX,
      topHeaderY
    );
    ctx.textAlign = 'left';

    // Title
    ctx.fillStyle = '#251519';
    ctx.font = '600 54px Georgia, serif';
    titleLines.forEach((ln, idx) => {
      ctx.fillText(ln, contentX, titleStartY + idx * titleLineH);
    });

    // Subtitle
    if (subtitleLines.length > 0) {
      ctx.fillStyle = '#685559';
      ctx.font = '400 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      subtitleLines.forEach((ln, idx) => {
        ctx.fillText(ln, contentX, subtitleStartY + idx * subtitleLineH);
      });
    }

    // Divider
    ctx.strokeStyle = 'rgba(37, 21, 25, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(contentX, dividerY);
    ctx.lineTo(W - contentX, dividerY);
    ctx.stroke();

    // Details labels
    ctx.fillStyle = '#988689';
    ctx.font = '700 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('КОГДА', contentX, detailsLabelY);
    ctx.fillText('ГДЕ', col2X, detailsLabelY);

    // Details values (wrapped)
    ctx.fillStyle = '#251519';
    ctx.font = '600 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    whenLines.forEach((ln, idx) => {
      ctx.fillText(ln, contentX, detailsTextY + idx * detailLineH);
    });
    placeLines.forEach((ln, idx) => {
      ctx.fillText(ln, col2X, detailsTextY + idx * detailLineH);
    });

    // Dress-code / Note
    ctx.fillStyle = '#988689';
    ctx.font = '700 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('ДРЕСС-КОД / ЗАМЕТКА', contentX, noteLabelY);

    ctx.fillStyle = '#251519';
    ctx.font = '600 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    noteLines.forEach((ln, idx) => {
      ctx.fillText(ln, contentX, noteTextY + idx * detailLineH);
    });

    const link = document.createElement('a');
    link.download = `date-ticket-${dateItem.id}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    onNotify('Билет-открытка сохранён в PNG!');
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>Билет на свидание</h3>
          <button type="button" className="icon-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="ticket-card">
          <div className="ticket-top">
            <span>Invitation · Asyla</span>
            <span>{config.partner1Name} ♥ {config.partner2Name}</span>
          </div>
          <h4 className="ticket-title">{dateItem.title}</h4>
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-secondary)' }}>
            {dateItem.subtitle}
          </p>
          <div className="ticket-grid">
            <div>
              <span>Когда</span>
              <strong>{when}</strong>
            </div>
            <div>
              <span>Где</span>
              <strong>{place}</strong>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <span>Дресс-код / заметка</span>
              <strong>{note}</strong>
            </div>
          </div>
        </div>

        <div className="field-group">
          <label>Дата и время</label>
          <input className="field-input" value={when} onChange={(e) => setWhen(e.target.value)} />
        </div>
        <div className="field-group">
          <label>Локация</label>
          <input className="field-input" value={place} onChange={(e) => setPlace(e.target.value)} />
        </div>
        <div className="field-group">
          <label>Маленькая подсказка (дресс-код или настроение)</label>
          <input className="field-input" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
          <button type="button" className="btn-primary" onClick={downloadTicketPng}>
            <Download size={16} />
            Скачать билет (PNG)
          </button>
          <button type="button" className="btn-secondary" onClick={copyTelegramText}>
            <Copy size={16} />
            Скопировать текст
          </button>
        </div>
      </div>
    </div>
  );
}

export function CoupleSettingsModal({
  config,
  accountEmail,
  activeCoupleId,
  partnerRole,
  linkedPartnerEmail,
  firebaseActive,
  onSave,
  onJoinByInviteCode,
  onReplayOnboarding,
  onLogout,
  onNotify,
  onClose,
}) {
  const [p1, setP1] = useState(config.partner1Name);
  const [p2, setP2] = useState(config.partner2Name);
  const [city, setCity] = useState(config.city || '');
  const [bonus, setBonus] = useState(config.secretBonus);
  const [msg, setMsg] = useState(config.secretMessage);
  const [inviteInput, setInviteInput] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');

  const inviteUrl = activeCoupleId
    ? `${window.location.origin}${window.location.pathname}#invite=${activeCoupleId}`
    : '';

  const copyText = async (text, successMsg) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify?.(successMsg);
    } catch {
      onNotify?.('Не удалось скопировать — выдели и скопируй вручную.');
    }
  };

  const handleJoinSubmit = async () => {
    if (!inviteInput.trim() || joining || !onJoinByInviteCode) return;
    setJoining(true);
    setJoinError('');
    try {
      await onJoinByInviteCode(inviteInput.trim());
      setInviteInput('');
    } catch (err) {
      setJoinError(err?.message || 'Не удалось привязаться по коду.');
    } finally {
      setJoining(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      partner1Name: p1.trim() || 'Я',
      partner2Name: p2.trim() || 'Ты',
      city: city.trim(),
      secretBonus: bonus.trim() || config.secretBonus,
      secretMessage: msg.trim() || config.secretMessage,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>Аккаунт и настройки</h3>
          <button type="button" className="icon-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {accountEmail && (
          <div className="status-box" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <Mail size={16} color="#7a213b" />
              <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {accountEmail}
              </span>
            </div>
            <button type="button" className="mini-btn" onClick={onLogout}>
              <LogOut size={13} />
              Выйти
            </button>
          </div>
        )}

        <div className="status-box" style={{ marginBottom: 14, fontSize: 12.5 }}>
          {firebaseActive
            ? '● Облачная база Firebase подключена — аккаунт, свидания и голоса синхронизируются в реальном времени.'
            : '○ Локальный режим: вставь ключи проекта в src/lib/firebaseConfig.js (или GitHub Secrets), чтобы включить облачную базу Firebase.'}
        </div>

        {firebaseActive && activeCoupleId && (
          <div className="invite-panel">
            <div className="invite-panel-head">
              <div>
                <strong>Приглашение для девушки (общий каталог)</strong>
                <p>
                  Отправь ссылку или Invite Code — она войдёт через свой Gmail, увидит ваши общие свидания и сможет добавлять свои идеи.
                </p>
              </div>
            </div>

            <div className="invite-code-row">
              <div className="invite-code-box">
                <span>Invite Code</span>
                <code>{activeCoupleId}</code>
              </div>
              <button
                type="button"
                className="mini-btn"
                onClick={() => copyText(activeCoupleId, 'Invite Code скопирован!')}
              >
                <Copy size={13} />
                Код
              </button>
              <button
                type="button"
                className="btn-primary"
                style={{ padding: '8px 14px', fontSize: 12.5 }}
                onClick={() => copyText(inviteUrl, 'Ссылка-приглашение скопирована! Отправь её девушке ♥')}
              >
                <Link2 size={14} />
                Скопировать ссылку
              </button>
            </div>

            <div className="invite-status-line">
              {linkedPartnerEmail ? (
                <span className="invite-linked-ok">
                  <Check size={14} />
                  {partnerRole === 2
                    ? `Ты привязана к аккаунту: ${linkedPartnerEmail}`
                    : `Девушка привязана: ${linkedPartnerEmail}`}
                </span>
              ) : (
                <span style={{ color: 'var(--ink-muted)' }}>
                  Пока никто не привязался — отправь ссылку выше.
                </span>
              )}
            </div>

            <div className="invite-join-row">
              <input
                className="field-input"
                style={{ padding: '8px 12px', fontSize: 13 }}
                placeholder="Ввести Invite Code партнёра..."
                value={inviteInput}
                onChange={(e) => {
                  setInviteInput(e.target.value);
                  if (joinError) setJoinError('');
                }}
              />
              <button
                type="button"
                className="mini-btn"
                disabled={joining || !inviteInput.trim()}
                onClick={handleJoinSubmit}
              >
                <UserPlus size={13} />
                {joining ? 'Привязка...' : 'Привязаться'}
              </button>
            </div>
            {joinError && <div className="form-error-pill" style={{ marginTop: 8 }}>{joinError}</div>}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="field-group">
              <label>Твоё имя (Партнёр 1)</label>
              <input className="field-input" value={p1} onChange={(e) => setP1(e.target.value)} />
            </div>
            <div className="field-group">
              <label>Имя девушки (Партнёр 2)</label>
              <input className="field-input" value={p2} onChange={(e) => setP2(e.target.value)} />
            </div>
          </div>

          <div className="field-group">
            <label>Город / любимый район</label>
            <input
              className="field-input"
              placeholder="Например: Алматы · Центр"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label>Заголовок секретного купона (под фольгой)</label>
            <input className="field-input" value={bonus} onChange={(e) => setBonus(e.target.value)} />
          </div>
          <div className="field-group">
            <label>Текст личного послания в скретч-открытке</label>
            <textarea className="field-textarea" value={msg} onChange={(e) => setMsg(e.target.value)} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
              Сохранить настройки
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ width: '100%', justifyContent: 'center' }}
              onClick={() => {
                onClose();
                onReplayOnboarding();
              }}
            >
              <Sparkles size={15} />
              Пройти онбординг-обзор заново
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AddDateModal({ city = '', initialDate = null, onAdd, onSaveEdit, onClose }) {
  const isEditing = Boolean(initialDate);
  const initialImg = initialDate?.imageUrl || '';
  const initialSrc = initialDate?.sourceUrl || '';
  const initialLinkField = initialSrc || (isInstagramUrl(initialImg) ? initialImg : (!initialImg.startsWith('data:') ? initialImg : ''));

  const [title, setTitle] = useState(initialDate?.title || '');
  const [subtitle, setSubtitle] = useState(initialDate?.subtitle || '');
  const [category, setCategory] = useState(initialDate?.category || 'romantic');
  const [budget, setBudget] = useState(initialDate?.budget || 2);
  const [duration, setDuration] = useState(initialDate?.duration || '2 ч');
  const [setting, setSetting] = useState(initialDate?.setting || 'out');
  const [description, setDescription] = useState(initialDate?.description || '');
  const [secretTouch, setSecretTouch] = useState(initialDate?.secretTouch || '');
  const [uploadedPhoto, setUploadedPhoto] = useState(
    initialImg.startsWith('data:') ? initialImg : ''
  );
  const [mediaLink, setMediaLink] = useState(initialLinkField);
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiHint, setAiHint] = useState('');

  const handlePhotoFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setUploading(true);
    try {
      const compressed = await compressImageFile(file);
      setUploadedPhoto(compressed);
    } catch (err) {
      setUploadError(err?.message || 'Не удалось загрузить фото.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAiFill = async () => {
    if (!title.trim() || aiLoading) return;
    setAiLoading(true);
    setAiHint('');
    try {
      const suggestion = await suggestDateDetailsWithAI(title, city);
      if (suggestion) {
        if (suggestion.subtitle) setSubtitle(suggestion.subtitle);
        if (suggestion.category) setCategory(suggestion.category);
        if (suggestion.budget) setBudget(suggestion.budget);
        if (suggestion.setting) setSetting(suggestion.setting);
        if (suggestion.duration) setDuration(suggestion.duration);
        if (suggestion.description) setDescription(suggestion.description);
        if (suggestion.secretTouch) setSecretTouch(suggestion.secretTouch);
        setAiHint(
          suggestion.source === 'gemini'
            ? 'Поля заполнены с помощью Gemini AI — можешь подправить детали.'
            : 'ИИ подобрал атмосферу и штрих — можешь подправить любые поля.'
        );
      }
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    const cleanLink = mediaLink.trim();
    let finalImageUrl = uploadedPhoto || '';
    let finalSourceUrl = '';

    if (cleanLink) {
      if (isInstagramUrl(cleanLink)) {
        finalSourceUrl = cleanLink;
      } else if (extractYouTubeId(cleanLink)) {
        finalSourceUrl = cleanLink;
        if (!finalImageUrl) finalImageUrl = getYouTubeThumbnail(cleanLink);
      } else if (!finalImageUrl) {
        finalImageUrl = cleanLink;
      } else {
        finalSourceUrl = cleanLink;
      }
    }

    const payload = {
      title: title.trim(),
      subtitle: subtitle.trim() || 'Ваша особенная идея для двоих',
      category,
      budget: Number(budget),
      duration: duration.trim() || 'Вечер',
      setting,
      energy: initialDate?.energy || 'chill',
      bestTime: initialDate?.bestTime || 'Любое удобное время',
      dressCode: initialDate?.dressCode || 'На ваш вкус',
      description:
        description.trim() ||
        'Своя авторская идея свидания, добавленная специально в вашу личную подборку.',
      secretTouch: secretTouch.trim(),
      imageUrl: finalImageUrl,
      sourceUrl: finalSourceUrl,
    };

    if (isEditing && onSaveEdit) {
      onSaveEdit({
        ...initialDate,
        ...payload,
      });
    } else {
      onAdd({
        id: `custom-${Date.now()}`,
        ...payload,
        artTheme: 'custom-spark',
        isCustom: true,
      });
    }
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{isEditing ? 'Редактировать идею' : 'Добавить свою идею'}</h3>
          <button type="button" className="icon-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="field-group">
            <label>Название свидания *</label>
            <input
              required
              className="field-input"
              placeholder="Например: Катание на коньках"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (aiHint) setAiHint('');
              }}
            />

            {title.trim().length >= 3 && (
              <div className="ai-suggest-bar">
                <button
                  type="button"
                  className="ai-suggest-btn"
                  disabled={aiLoading}
                  onClick={handleAiFill}
                >
                  <Wand2 size={14} />
                  {aiLoading
                    ? 'ИИ подбирает идею...'
                    : `Заполнить остальное с ИИ для «${title.trim().slice(0, 26)}${title.trim().length > 26 ? '…' : ''}»`}
                </button>
              </div>
            )}

            {aiHint && <div className="ai-hint-text">{aiHint}</div>}
          </div>
          <div className="field-group">
            <label>Короткий слоган</label>
            <input
              className="field-input"
              placeholder="Блики на воде, ветер и любимый кофе"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="field-group">
              <label>Категория</label>
              <select className="field-select" value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label>Бюджет</label>
              <select className="field-select" value={budget} onChange={(e) => setBudget(e.target.value)}>
                <option value={1}>Лёгкий · Недорого</option>
                <option value={2}>Средний</option>
                <option value={3}>Особый повод</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="field-group">
              <label>Формат</label>
              <select className="field-select" value={setting} onChange={(e) => setSetting(e.target.value)}>
                <option value="out">Куда-то пойти</option>
                <option value="in">Остаться дома</option>
              </select>
            </div>
            <div className="field-group">
              <label>Длительность</label>
              <input className="field-input" value={duration} onChange={(e) => setDuration(e.target.value)} />
            </div>
          </div>
          <div className="field-group">
            <label>Описание</label>
            <textarea
              className="field-textarea"
              placeholder="Что будете делать и какая атмосфера?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="field-group">
            <label>Маленький штрих (необязательно)</label>
            <input
              className="field-input"
              placeholder="Секретная деталь, которая сделает вечер особенным"
              value={secretTouch}
              onChange={(e) => setSecretTouch(e.target.value)}
            />
          </div>
          <div className="field-group">
            <label>Фото / скриншот места (с телефона или ПК)</label>
            {uploadedPhoto ? (
              <div className="upload-preview-box">
                <img src={uploadedPhoto} alt="Превью места" />
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() => setUploadedPhoto('')}
                >
                  <X size={13} />
                  Убрать фото
                </button>
              </div>
            ) : (
              <label className="upload-drop-btn">
                <ImagePlus size={16} />
                <span>{uploading ? 'Сжимаем фото...' : 'Загрузить фото или скриншот из Reels'}</span>
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handlePhotoFile}
                />
              </label>
            )}
            {uploadError && <div className="form-error-pill" style={{ marginTop: 6 }}>{uploadError}</div>}
          </div>

          <div className="field-group">
            <label>Ссылка на Instagram Reels, YouTube или картинку (необязательно)</label>
            <input
              className="field-input"
              placeholder="https://www.instagram.com/reel/... или https://..."
              value={mediaLink}
              onChange={(e) => setMediaLink(e.target.value)}
            />
            {isInstagramUrl(mediaLink) && (
              <div className="ai-hint-text" style={{ color: 'var(--accent-burgundy)' }}>
                Instagram распознан: на карточке появится кнопка «Открыть в Instagram ↗». Чтобы была и обложка — загрузи скриншот выше.
              </div>
            )}
            {!isInstagramUrl(mediaLink) && extractYouTubeId(mediaLink) && (
              <div className="ai-hint-text">
                YouTube распознан: обложка подтянется автоматически + добавится кнопка перехода!
              </div>
            )}
          </div>
          <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
            {isEditing ? 'Сохранить изменения' : 'Добавить в нашу подборку'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function QuickQuizModal({ onApply, onClose }) {
  const [setting, setSetting] = useState('any');
  const [energy, setEnergy] = useState('any');
  const [budget, setBudget] = useState('any');

  const apply = () => {
    onApply({ setting, energy, budget });
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>Подбор за 10 секунд</h3>
          <button type="button" className="icon-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="field-group">
          <label>1. Хотим выйти из дома или остаться в уюте?</label>
          <div className="chip-group">
            {[
              ['any', 'Не важно'],
              ['out', 'Куда-то пойти'],
              ['in', 'Дома вдвоём'],
            ].map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                className={`filter-chip ${setting === val ? 'active' : ''}`}
                onClick={() => setSetting(val)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="field-group">
          <label>2. Какой уровень энергии сегодня?</label>
          <div className="chip-group">
            {[
              ['any', 'Любой'],
              ['chill', 'Спокойно и расслабленно'],
              ['active', 'Активно и с драйвом'],
            ].map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                className={`filter-chip ${energy === val ? 'active' : ''}`}
                onClick={() => setEnergy(val)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="field-group">
          <label>3. Комфортный бюджет</label>
          <div className="chip-group">
            {[
              ['any', 'Любой'],
              ['1', 'До минимума'],
              ['2', 'Средний'],
              ['3', 'Особый вечер'],
            ].map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                className={`filter-chip ${budget === val ? 'active' : ''}`}
                onClick={() => setBudget(val)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="btn-primary"
          style={{ width: '100%', justifyContent: 'center', marginTop: 12 }}
          onClick={apply}
        >
          <Sparkles size={16} />
          Собрать колоду под это настроение
        </button>
      </div>
    </div>
  );
}
