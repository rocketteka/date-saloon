import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Heart,
  RotateCcw,
  Share2,
  Sparkles,
  Star,
  Undo2,
  X,
} from 'lucide-react';
import DateArtwork from './DateArtwork';
import { BUDGET_SYMBOLS, CATEGORIES } from '../data/dates';

export default function SwipeDeck({
  dates,
  config,
  votesP1,
  votesP2,
  activeTurn,
  playMode,
  onChangeTurn,
  onVote,
  onUndo,
  onPassDevice,
  onResetSession,
  onCopyShareLink,
  onOpenMatches,
  onPickSingleDate,
}) {
  const [drag, setDrag] = useState({ x: 0, y: 0, isDragging: false });
  const [flyDir, setFlyDir] = useState(null);
  const startRef = useRef({ x: 0, y: 0, active: false });

  const currentVotes = activeTurn === 1 ? votesP1 : votesP2;
  const remaining = dates.filter((d) => !currentVotes[d.id]);
  const p1UnvotedCount = dates.filter((d) => !votesP1[d.id]).length;
  const p2UnvotedCount = dates.filter((d) => !votesP2[d.id]).length;
  const topCard = remaining[0];
  const nextCard = remaining[1];
  const currentName = activeTurn === 1 ? config.partner1Name : config.partner2Name;
  const otherName = activeTurn === 1 ? config.partner2Name : config.partner1Name;

  const p1Done = dates.length > 0 && dates.every((d) => Boolean(votesP1[d.id]));
  const p2Done = dates.length > 0 && dates.every((d) => Boolean(votesP2[d.id]));
  const showHandoff = playMode === 'same-device' && activeTurn === 1 && p1Done;
  const showLinkShareDone = playMode === 'link-share' && activeTurn === 1 && p1Done;
  const allFinished = activeTurn === 2 && p2Done;

  const triggerChoice = (choice) => {
    if (!topCard || flyDir) return;
    setFlyDir(choice);
    setTimeout(() => {
      onVote(activeTurn, topCard.id, choice);
      setFlyDir(null);
      setDrag({ x: 0, y: 0, isDragging: false });
    }, 220);
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (!topCard || showHandoff || allFinished) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        triggerChoice('yes');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        triggerChoice('no');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        triggerChoice('super');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handlePointerDown = (e) => {
    if (!topCard || flyDir) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startRef.current = { x: e.clientX, y: e.clientY, active: true };
    setDrag({ x: 0, y: 0, isDragging: true });
  };

  const handlePointerMove = (e) => {
    if (!startRef.current.active) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;
    setDrag({ x: dx, y: dy, isDragging: true });
  };

  const handlePointerUp = () => {
    if (!startRef.current.active) return;
    startRef.current.active = false;
    if (drag.x > 105) {
      triggerChoice('yes');
    } else if (drag.x < -105) {
      triggerChoice('no');
    } else if (drag.y < -100) {
      triggerChoice('super');
    } else {
      setDrag({ x: 0, y: 0, isDragging: false });
    }
  };

  const getTransform = () => {
    if (flyDir === 'yes') return 'translate(480px, 30px) rotate(18deg)';
    if (flyDir === 'no') return 'translate(-480px, 30px) rotate(-18deg)';
    if (flyDir === 'super') return 'translate(0px, -460px) scale(1.03)';
    const rotate = drag.x * 0.055;
    return `translate(${drag.x}px, ${drag.y}px) rotate(${rotate}deg)`;
  };

  const getCategoryLabel = (catId) =>
    CATEGORIES.find((c) => c.id === catId)?.label || 'Идея';

  const p1LikesCount = Object.values(votesP1).filter(
    (v) => v === 'yes' || v === 'super'
  ).length;
  const p2LikesCount = Object.values(votesP2).filter(
    (v) => v === 'yes' || v === 'super'
  ).length;

  const answeredCount = dates.length - remaining.length;

  return (
    <div className="swipe-layout">
      <div className="swipe-stage">
        {onChangeTurn && (
          <div className="movies-turn-bar" style={{ marginBottom: 14 }}>
            <span>Кто оценивает:</span>
            <div className="tama-switcher">
              <button
                type="button"
                className={`tama-switch-btn ${activeTurn === 1 ? 'active' : ''}`}
                onClick={() => onChangeTurn(1)}
              >
                {config.partner1Name}
                {p1UnvotedCount > 0 ? ` (${p1UnvotedCount})` : ''}
              </button>
              <button
                type="button"
                className={`tama-switch-btn ${activeTurn === 2 ? 'active' : ''}`}
                onClick={() => onChangeTurn(2)}
              >
                {config.partner2Name}
                {p2UnvotedCount > 0 ? ` (${p2UnvotedCount})` : ''}
              </button>
            </div>
          </div>
        )}

        {dates.length === 0 ? (
          <div className="handoff-card">
            <Sparkles size={32} color="#6b2433" />
            <h2>Под фильтры нет карточек</h2>
            <p>
              Попробуй выбрать «Все идеи» или сбросить фильтр бюджета, чтобы колода снова наполнилась.
            </p>
          </div>
        ) : showHandoff ? (
          <div className="handoff-card">
            <div className="avatar-dot" style={{ width: 54, height: 54, fontSize: 24 }}>
              ♥
            </div>
            <h2>{config.partner1Name} сделал(а) выбор!</h2>
            <p>
              Ответы бережно спрятаны, чтобы не подсказывать. Теперь передай экран{' '}
              (<strong>{config.partner2Name}</strong>) — или отправь ссылку, если вы сейчас не рядом.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', maxWidth: 290 }}>
              <button type="button" className="btn-primary" style={{ justifyContent: 'center' }} onClick={onPassDevice}>
                <Check size={17} />
                Передать экран ({config.partner2Name})
              </button>
              <button type="button" className="btn-secondary" style={{ justifyContent: 'center' }} onClick={onCopyShareLink}>
                <Share2 size={16} />
                Скопировать ссылку ({config.partner2Name})
              </button>
            </div>
          </div>
        ) : allFinished ? (
          <div className="handoff-card">
            <Sparkles size={36} color="#6b2433" />
            <h2>Голосование завершено!</h2>
            <p>
              Вы оба просмотрели всю подборку. Самое время посмотреть, где ваши желания совпали!
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button type="button" className="btn-primary" onClick={onOpenMatches}>
                <Heart size={16} />
                Смотреть совпадения
              </button>
              <button type="button" className="btn-secondary" onClick={onResetSession}>
                <RotateCcw size={16} />
                Начать заново
              </button>
            </div>
          </div>
        ) : showLinkShareDone ? (
          <div className="handoff-card">
            <div className="handoff-badge">
              <Check size={16} />
              Все {dates.length} идей оценены
            </div>
            <h3>Готово! Отправь ссылку для {otherName}</h3>
            <p>
              Ты уже отметил все текущие карточки. Скопируй персональную ссылку в мессенджер, чтобы {otherName} тоже проголосовала, или сбрось голоса, чтобы пройти заново.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button type="button" className="btn-primary" onClick={onCopyShareLink}>
                <Share2 size={16} />
                Скопировать ссылку для {otherName}
              </button>
              <button type="button" className="btn-secondary" onClick={onOpenMatches}>
                <Heart size={16} />
                Смотреть совпадения
              </button>
              <button type="button" className="btn-secondary" onClick={onResetSession}>
                <RotateCcw size={16} />
                Сбросить голоса
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="turn-banner">
              <div className="turn-user">
                <span className="avatar-dot">{currentName.slice(0, 1).toUpperCase()}</span>
                <span>Выбирает: {currentName}</span>
              </div>
              <div className="turn-progress">
                {Math.min(answeredCount + 1, dates.length)} из {dates.length}
              </div>
            </div>

            <div className="deck-container">
              {nextCard && (
                <div className="swipe-card under-card" key={nextCard.id}>
                  <DateArtwork
                    theme={nextCard.artTheme}
                    imageUrl={nextCard.imageUrl}
                    sourceUrl={nextCard.sourceUrl}
                  />
                  <div className="card-body">
                    <div className="card-meta-row">
                      <span className="meta-pill accent">{getCategoryLabel(nextCard.category)}</span>
                      <span className="meta-pill">{BUDGET_SYMBOLS[nextCard.budget]}</span>
                    </div>
                    <h3 className="card-title">{nextCard.title}</h3>
                  </div>
                </div>
              )}

              {topCard && (
                <div
                  key={topCard.id}
                  className="swipe-card active-card"
                  style={{
                    transform: getTransform(),
                    transition: drag.isDragging ? 'none' : 'transform 0.24s cubic-bezier(0.2, 0.8, 0.2, 1)',
                  }}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                >
                  {drag.x > 45 && <div className="stamp-badge stamp-yes">ХОЧУ ♥</div>}
                  {drag.x < -45 && <div className="stamp-badge stamp-no">ПАС</div>}
                  {drag.y < -50 && Math.abs(drag.x) < 70 && (
                    <div className="stamp-badge stamp-super">ОЧЕНЬ ★</div>
                  )}

                  <DateArtwork
                    theme={topCard.artTheme}
                    imageUrl={topCard.imageUrl}
                    sourceUrl={topCard.sourceUrl}
                  />
                  <div className="card-body">
                    <div className="card-meta-row">
                      {topCard.addedByName && (
                        <span
                          className="meta-pill"
                          style={{
                            background:
                              topCard.addedByRole === 2
                                ? 'linear-gradient(135deg, #d84b7a 0%, #f07ea5 100%)'
                                : 'linear-gradient(135deg, #6b2433 0%, #9b3b52 100%)',
                            color: '#fff',
                            borderColor: 'transparent',
                          }}
                        >
                          От {topCard.addedByName} {topCard.addedByRole === 2 ? '♥' : '✦'}
                        </span>
                      )}
                      <span className="meta-pill accent">{getCategoryLabel(topCard.category)}</span>
                      <span className="meta-pill">{BUDGET_SYMBOLS[topCard.budget]}</span>
                      <span className="meta-pill">{topCard.duration}</span>
                    </div>

                    <h3 className="card-title">{topCard.title}</h3>
                    <p className="card-subtitle">{topCard.subtitle}</p>
                    <p className="card-desc">{topCard.description}</p>

                    {topCard.secretTouch && (
                      <div className="card-secret-tip">
                        <strong>Маленький штрих:</strong> {topCard.secretTouch}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="swipe-controls">
              <button
                type="button"
                className="circle-btn pass"
                title="В другой раз (←)"
                onClick={() => triggerChoice('no')}
              >
                <X size={24} />
              </button>

              <button
                type="button"
                className="circle-btn super"
                title="Очень хочу! (↑)"
                onClick={() => triggerChoice('super')}
              >
                <Star size={22} fill="currentColor" />
              </button>

              <button
                type="button"
                className="circle-btn like"
                title="Да, пойдём! (→)"
                onClick={() => triggerChoice('yes')}
              >
                <Heart size={25} fill="currentColor" />
              </button>
            </div>

            <div className="keyboard-hint">
              Свайпай карточку или жми клавиши ← (пас), ↑ (очень хочу), → (да)
            </div>
          </>
        )}
      </div>

      <aside className="side-panel">
        <h3 className="side-title">Статус пары</h3>
        <div className="status-box">
          <div>
            <strong>{config.partner1Name}:</strong>{' '}
            {Object.keys(votesP1).length} отмечено ({p1LikesCount} нравится)
          </div>
          <div style={{ marginTop: 6 }}>
            <strong>{config.partner2Name}:</strong>{' '}
            {Object.keys(votesP2).length} отмечено ({p2LikesCount} нравится)
          </div>
        </div>

        <div className="status-box">
          <strong>Как выбрать дистанционно?</strong>
          <p style={{ margin: '6px 0 12px' }}>
            Отметь свои варианты и отправь персональную ссылку ({otherName}) — ваш выбор сразу совместится.
          </p>
          <button
            type="button"
            className="btn-secondary"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={onCopyShareLink}
          >
            <Copy size={15} />
            Скопировать ссылку-приглашение
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {answeredCount > 0 && !showHandoff && !allFinished && (
            <button type="button" className="mini-btn" style={{ justifyContent: 'center' }} onClick={onUndo}>
              <Undo2 size={14} />
              Отменить последний свайп
            </button>
          )}

          {activeTurn === 1 && Object.keys(votesP1).length > 0 && !showHandoff && (
            <button
              type="button"
              className="mini-btn"
              style={{ justifyContent: 'center' }}
              onClick={onPassDevice}
            >
              Передать ход ({config.partner2Name})
            </button>
          )}

          {topCard && !showHandoff && !allFinished && (
            <button
              type="button"
              className="mini-btn"
              style={{ justifyContent: 'center' }}
              onClick={() => onPickSingleDate(topCard)}
            >
              Оформить билет на эту идею
            </button>
          )}

          <button
            type="button"
            className="mini-btn"
            style={{ justifyContent: 'center' }}
            onClick={onResetSession}
          >
            <RotateCcw size={14} />
            Сбросить текущие голоса
          </button>
        </div>
      </aside>
    </div>
  );
}
