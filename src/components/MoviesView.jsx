import React, { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Check,
  Film,
  Heart,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';

const STARTER_MOVIES = [
  {
    id: 'm_lalaland',
    title: 'Ла-Ла Ленд',
    genre: 'Романтика · Мюзикл',
    year: '2016',
    note: 'Джаз, закаты Лос-Анджелеса и красивая история любви',
    addedBy: 'p2',
  },
  {
    id: 'm_interstellar',
    title: 'Интерстеллар',
    genre: 'Фантастика · Драма',
    year: '2014',
    note: 'Космос, музыка Ханса Циммера и мурашки',
    addedBy: 'p1',
  },
  {
    id: 'm_about_time',
    title: 'Бойфренд из будущего',
    genre: 'Ромком · Уютный',
    year: '2013',
    note: 'Тёплый фильм о том, как ценить каждый обычный день',
    addedBy: 'p2',
  },
  {
    id: 'm_knives_out',
    title: 'Достать ножи',
    genre: 'Детектив · Комедия',
    year: '2019',
    note: 'Уютный детектив с неожиданным финалом',
    addedBy: 'p1',
  },
  {
    id: 'm_pride',
    title: 'Гордость и предубеждение',
    genre: 'Классика · Романтика',
    year: '2005',
    note: 'Английские пейзажи, химия и эстетика',
    addedBy: 'p2',
  },
  {
    id: 'm_inception',
    title: 'Начало',
    genre: 'Триллер · Фантастика',
    year: '2010',
    note: 'Сны внутри снов и крутой сюжет',
    addedBy: 'p1',
  },
];

export default function MoviesView({
  config,
  partnerRole,
  moviesData,
  onSaveMovies,
  onNotify,
}) {
  const [subTab, setSubTab] = useState('swipe'); // swipe | lists | matches
  const [voterTurn, setVoterTurn] = useState(partnerRole === 2 ? 2 : 1);
  const [newTitle, setNewTitle] = useState('');
  const [newGenre, setNewGenre] = useState('');
  const [newNote, setNewNote] = useState('');
  const [addingFor, setAddingFor] = useState(partnerRole === 2 ? 'p2' : 'p1');
  const [dragX, setDragX] = useState(0);
  const [dragStartX, setDragStartX] = useState(null);

  const items = Array.isArray(moviesData?.items) && moviesData.items.length > 0
    ? moviesData.items
    : STARTER_MOVIES;
  const votesP1 = moviesData?.votesP1 || {};
  const votesP2 = moviesData?.votesP2 || {};

  const activeVotes = voterTurn === 2 ? votesP2 : votesP1;
  const unvotedMovies = useMemo(
    () => items.filter((m) => !m.watched && !activeVotes[m.id]),
    [items, activeVotes]
  );

  const movieMatches = useMemo(() => {
    const isYes = (v) => v === 'yes' || v === 'super';
    return items
      .filter((m) => isYes(votesP1[m.id]) && isYes(votesP2[m.id]))
      .sort((a, b) => {
        if (Boolean(a.watched) !== Boolean(b.watched)) return a.watched ? 1 : -1;
        const scoreA = (votesP1[a.id] === 'super' ? 2 : 1) + (votesP2[a.id] === 'super' ? 2 : 1);
        const scoreB = (votesP1[b.id] === 'super' ? 2 : 1) + (votesP2[b.id] === 'super' ? 2 : 1);
        return scoreB - scoreA;
      });
  }, [items, votesP1, votesP2]);

  const hisMovies = items.filter((m) => m.addedBy === 'p1');
  const herMovies = items.filter((m) => m.addedBy === 'p2');

  const persist = (next) => {
    onSaveMovies({
      items,
      votesP1,
      votesP2,
      ...next,
    });
  };

  const handleVote = (movieId, choice) => {
    const isP2 = voterTurn === 2;
    const nextP1 = isP2 ? votesP1 : { ...votesP1, [movieId]: choice };
    const nextP2 = isP2 ? { ...votesP2, [movieId]: choice } : votesP2;

    persist({ votesP1: nextP1, votesP2: nextP2 });

    const otherChoice = isP2 ? votesP1[movieId] : votesP2[movieId];
    if (
      (choice === 'yes' || choice === 'super') &&
      (otherChoice === 'yes' || otherChoice === 'super')
    ) {
      confetti({
        particleCount: 65,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#7a213b', '#d45d79', '#f5b841'],
      });
      onNotify('Совпадение по фильму! Идеальный выбор на вечер 🎬♥');
    }
  };

  const handleAddMovie = (e) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    const created = {
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      title,
      genre: newGenre.trim() || 'Фильм на вечер',
      note: newNote.trim(),
      addedBy: addingFor,
      watched: false,
    };
    persist({ items: [created, ...items] });
    setNewTitle('');
    setNewGenre('');
    setNewNote('');
    onNotify(`Фильм «${title}» добавлен!`);
  };

  const handleDeleteMovie = (movieId) => {
    const nextItems = items.filter((m) => m.id !== movieId);
    persist({ items: nextItems });
  };

  const toggleWatched = (movieId) => {
    const nextItems = items.map((m) =>
      m.id === movieId ? { ...m, watched: !m.watched } : m
    );
    persist({ items: nextItems });
  };

  const handleResetVotes = () => {
    persist({ votesP1: {}, votesP2: {} });
    onNotify('Голоса за фильмы сброшены — можно свайпать заново!');
  };

  const currentCard = unvotedMovies[0];

  const onPointerDown = (e) => {
    setDragStartX(e.clientX);
  };
  const onPointerMove = (e) => {
    if (dragStartX === null) return;
    setDragX(e.clientX - dragStartX);
  };
  const onPointerUp = () => {
    if (dragStartX === null || !currentCard) {
      setDragStartX(null);
      setDragX(0);
      return;
    }
    if (dragX > 80) {
      handleVote(currentCard.id, 'yes');
    } else if (dragX < -80) {
      handleVote(currentCard.id, 'no');
    }
    setDragStartX(null);
    setDragX(0);
  };

  return (
    <section className="movies-section">
      <div className="tama-header-row">
        <div>
          <h2 className="section-heading" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Film size={24} color="#7a213b" />
            Наши фильмы
          </h2>
          <p className="section-sub">
            Добавляйте свои любимые фильмы и свайпайте вдвоём, чтобы выбрать кино на вечер.
          </p>
        </div>

        <div className="tama-switcher" role="tablist">
          <button
            type="button"
            className={`tama-switch-btn ${subTab === 'swipe' ? 'active' : ''}`}
            onClick={() => setSubTab('swipe')}
          >
            Свайпать
          </button>
          <button
            type="button"
            className={`tama-switch-btn ${subTab === 'lists' ? 'active' : ''}`}
            onClick={() => setSubTab('lists')}
          >
            Его и её фильмы ({items.length})
          </button>
          <button
            type="button"
            className={`tama-switch-btn ${subTab === 'matches' ? 'active' : ''}`}
            onClick={() => setSubTab('matches')}
          >
            Совпадения {movieMatches.length > 0 ? `(${movieMatches.length})` : ''}
          </button>
        </div>
      </div>

      {/* SUBTAB 1: SWIPE */}
      {subTab === 'swipe' && (
        <div className="movies-swipe-wrap">
          <div className="movies-turn-bar">
            <span>Сейчас голосует:</span>
            <div className="tama-switcher">
              <button
                type="button"
                className={`tama-switch-btn ${voterTurn === 1 ? 'active' : ''}`}
                onClick={() => setVoterTurn(1)}
              >
                {config.partner1Name}
              </button>
              <button
                type="button"
                className={`tama-switch-btn ${voterTurn === 2 ? 'active' : ''}`}
                onClick={() => setVoterTurn(2)}
              >
                {config.partner2Name}
              </button>
            </div>
          </div>

          {currentCard ? (
            <div className="movies-deck-stage">
              <div
                className="panel-card movie-swipe-card"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                style={{
                  transform: `translateX(${dragX}px) rotate(${dragX * 0.04}deg)`,
                  touchAction: 'pan-y',
                }}
              >
                <div className="movie-card-top">
                  <span className="meta-pill accent">
                    {currentCard.addedBy === 'p2'
                      ? `От ${config.partner2Name}`
                      : `От ${config.partner1Name}`}
                  </span>
                  <span className="meta-pill">{currentCard.genre}</span>
                  {currentCard.year && <span className="meta-pill">{currentCard.year}</span>}
                </div>

                <div className="movie-poster-placeholder">
                  <Film size={44} color="#8b2846" />
                  <span>Осталось {unvotedMovies.length}</span>
                </div>

                <h3 className="movie-swipe-title">{currentCard.title}</h3>
                {currentCard.note && <p className="movie-swipe-note">{currentCard.note}</p>}
              </div>

              <div className="movies-vote-actions">
                <button
                  type="button"
                  className="vote-circle nope"
                  onClick={() => handleVote(currentCard.id, 'no')}
                  title="Не сегодня"
                >
                  <X size={24} />
                </button>
                <button
                  type="button"
                  className="vote-circle super"
                  onClick={() => handleVote(currentCard.id, 'super')}
                  title="Очень хочу посмотреть!"
                >
                  <Star size={22} />
                </button>
                <button
                  type="button"
                  className="vote-circle like"
                  onClick={() => handleVote(currentCard.id, 'yes')}
                  title="Давай посмотрим"
                >
                  <Heart size={24} />
                </button>
              </div>
            </div>
          ) : (
            <div className="panel-card" style={{ textAlign: 'center', padding: '42px 24px', maxWidth: 480, width: '100%' }}>
              <Sparkles size={32} color="#c86d5b" style={{ marginBottom: 10 }} />
              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 28, margin: '0 0 8px' }}>
                {voterTurn === 1 ? config.partner1Name : config.partner2Name}, все фильмы оценены!
              </h3>
              <p className="section-sub" style={{ marginBottom: 18 }}>
                Переключи голосование на второго партнёра или посмотри общие совпадения.
              </p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setSubTab('matches')}
                >
                  Смотреть совпадения ({movieMatches.length})
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleResetVotes}
                >
                  <RotateCcw size={15} />
                  Сбросить голоса
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 2: HIS & HER LISTS */}
      {subTab === 'lists' && (
        <div className="movies-lists-wrap">
          <form className="panel-card movies-add-form" onSubmit={handleAddMovie}>
            <div className="movies-add-row">
              <input
                className="field-input"
                placeholder="Название фильма (например, Дневник памяти)"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
              />
              <input
                className="field-input"
                placeholder="Жанр (Романтика, Триллер...)"
                value={newGenre}
                onChange={(e) => setNewGenre(e.target.value)}
              />
              <select
                className="field-select"
                value={addingFor}
                onChange={(e) => setAddingFor(e.target.value)}
              >
                <option value="p1">В список: {config.partner1Name}</option>
                <option value="p2">В список: {config.partner2Name}</option>
              </select>
            </div>
            <div className="movies-add-row-2">
              <input
                className="field-input"
                placeholder="Почему стоит посмотреть (необязательно)"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
              />
              <button type="submit" className="btn-primary">
                <Plus size={16} />
                Добавить фильм
              </button>
            </div>
          </form>

          <div className="movies-two-cols">
            <div className="panel-card movies-col-card">
              <h3 className="movies-col-title">Фильмы {config.partner1Name}</h3>
              {hisMovies.length === 0 ? (
                <p className="section-sub">Пока пусто — добавь первый фильм выше.</p>
              ) : (
                <ul className="movies-list">
                  {hisMovies.map((m) => (
                    <li className="movies-list-item" key={m.id}>
                      <div>
                        <strong>{m.title}</strong>
                        <span>{m.genre}{m.note ? ` · ${m.note}` : ''}</span>
                      </div>
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() => handleDeleteMovie(m.id)}
                        title="Удалить фильм"
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="panel-card movies-col-card">
              <h3 className="movies-col-title">Фильмы {config.partner2Name}</h3>
              {herMovies.length === 0 ? (
                <p className="section-sub">Пока пусто — добавь первый фильм выше.</p>
              ) : (
                <ul className="movies-list">
                  {herMovies.map((m) => (
                    <li className="movies-list-item" key={m.id}>
                      <div>
                        <strong>{m.title}</strong>
                        <span>{m.genre}{m.note ? ` · ${m.note}` : ''}</span>
                      </div>
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() => handleDeleteMovie(m.id)}
                        title="Удалить фильм"
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: MATCHES */}
      {subTab === 'matches' && (
        <div>
          {movieMatches.length === 0 ? (
            <div className="panel-card" style={{ textAlign: 'center', padding: '44px 24px' }}>
              <Heart size={34} color="#c86d5b" style={{ marginBottom: 10 }} />
              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 28, margin: '0 0 8px' }}>
                Пока нет совпадений по фильмам
              </h3>
              <p className="section-sub" style={{ maxWidth: 420, margin: '0 auto 18px' }}>
                Проголосуйте оба во вкладке «Свайпать» — здесь появятся фильмы, которые выбрали и {config.partner1Name}, и {config.partner2Name}.
              </p>
              <button type="button" className="btn-primary" onClick={() => setSubTab('swipe')}>
                Перейти к свайпам
              </button>
            </div>
          ) : (
            <div className="catalog-grid">
              {movieMatches.map((m) => (
                <article
                  className={`panel-card movie-match-card ${m.watched ? 'is-completed' : ''}`}
                  key={m.id}
                >
                  <div className="card-meta-row">
                    <span className="match-badge">
                      <Heart size={13} fill="currentColor" /> Оба хотят посмотреть
                    </span>
                    <span className="meta-pill">{m.genre}</span>
                  </div>
                  <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 24, margin: '10px 0 6px' }}>
                    {m.title}
                  </h3>
                  {m.note && <p className="card-desc" style={{ marginBottom: 14 }}>{m.note}</p>}
                  <button
                    type="button"
                    className={m.watched ? 'mini-btn' : 'btn-primary'}
                    style={{ fontSize: 13, padding: '8px 14px' }}
                    onClick={() => toggleWatched(m.id)}
                  >
                    <Check size={14} />
                    {m.watched ? 'Посмотрели ✓ (вернуть)' : 'Отметить как просмотренный'}
                  </button>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
