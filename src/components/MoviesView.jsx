import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Check,
  Film,
  Heart,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  MOVIE_GENRES,
  fetchMoviePosterOnline,
  fetchOnlineMoviesByGenre,
} from '../services/movieLookup';
import { CURATED_MOVIES } from '../data/movies';

export default function MoviesView({
  config,
  partnerRole,
  moviesData,
  onSaveMovies,
  onNotify,
}) {
  const [subTab, setSubTab] = useState('swipe'); // swipe | lists | matches
  const [genreFilter, setGenreFilter] = useState('all');
  const [voterTurn, setVoterTurn] = useState(partnerRole === 2 ? 2 : 1);
  const [newTitle, setNewTitle] = useState('');
  const [newGenre, setNewGenre] = useState('');
  const [newNote, setNewNote] = useState('');
  const [addingFor, setAddingFor] = useState(partnerRole === 2 ? 'p2' : 'p1');
  const [addingMovie, setAddingMovie] = useState(false);

  const [onlineMovies, setOnlineMovies] = useState([]);
  const [loadingOnline, setLoadingOnline] = useState(false);
  const [posterCache, setPosterCache] = useState({});
  const fetchedIdsRef = useRef(new Set());

  const savedPosters = moviesData?.posters || {};
  const mergedPosters = useMemo(
    () => ({ ...savedPosters, ...posterCache }),
    [savedPosters, posterCache]
  );

  const [dragX, setDragX] = useState(0);
  const [dragStartX, setDragStartX] = useState(null);

  const personalItems = useMemo(() => {
    const saved = Array.isArray(moviesData?.items) ? moviesData.items : [];
    const seen = new Set();
    const merged = [];
    [...saved, ...CURATED_MOVIES].forEach((m) => {
      if (!m?.id || seen.has(m.id)) return;
      seen.add(m.id);
      merged.push(m);
    });
    return merged;
  }, [moviesData]);
  const votesP1 = moviesData?.votesP1 || {};
  const votesP2 = moviesData?.votesP2 || {};

  // Fetch online movies for selected genre
  useEffect(() => {
    let active = true;
    setLoadingOnline(true);
    fetchOnlineMoviesByGenre(genreFilter === 'all' ? 'romance' : genreFilter, 12)
      .then((list) => {
        if (active) setOnlineMovies(list);
      })
      .finally(() => {
        if (active) setLoadingOnline(false);
      });
    return () => {
      active = false;
    };
  }, [genreFilter]);

  // Auto-fetch online posters for movies missing one, then persist URLs to Firestore
  useEffect(() => {
    let cancelled = false;
    const queue = personalItems.filter(
      (m) => !m.posterUrl && !mergedPosters[m.id] && !fetchedIdsRef.current.has(m.id)
    );
    if (queue.length === 0) return undefined;

    const batchSize = subTab === 'lists' ? 12 : 6;
    const batch = queue.slice(0, batchSize);
    batch.forEach((m) => fetchedIdsRef.current.add(m.id));

    Promise.all(
      batch.map((m) =>
        fetchMoviePosterOnline(m.title, m.enTitle || '').then((url) => ({
          id: m.id,
          url,
        }))
      )
    ).then((results) => {
      if (cancelled) return;
      const updates = {};
      results.forEach(({ id, url }) => {
        if (url) updates[id] = url;
      });
      if (Object.keys(updates).length > 0) {
        setPosterCache((prev) => ({ ...prev, ...updates }));
        onSaveMovies({
          items: Array.isArray(moviesData?.items) ? moviesData.items : [],
          votesP1,
          votesP2,
          posters: { ...savedPosters, ...updates },
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [personalItems, mergedPosters, subTab]);

  const combinedCatalog = useMemo(() => {
    const seen = new Set();
    const result = [];
    const personalFiltered =
      genreFilter === 'all'
        ? personalItems
        : personalItems.filter((m) => m.genreId === genreFilter);

    [...personalFiltered, ...onlineMovies].forEach((m) => {
      const key = m.title.trim().toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      result.push({
        ...m,
        posterUrl: m.posterUrl || mergedPosters[m.id] || '',
      });
    });
    return result;
  }, [personalItems, onlineMovies, genreFilter, mergedPosters]);

  const allKnownMovies = useMemo(() => {
    const map = new Map();
    [...personalItems, ...onlineMovies].forEach((m) => {
      map.set(m.id, { ...m, posterUrl: m.posterUrl || mergedPosters[m.id] || '' });
    });
    return Array.from(map.values());
  }, [personalItems, onlineMovies, mergedPosters]);

  const activeVotes = voterTurn === 2 ? votesP2 : votesP1;
  const unvotedMovies = useMemo(
    () => combinedCatalog.filter((m) => !m.watched && !activeVotes[m.id]),
    [combinedCatalog, activeVotes]
  );

  // Prefetch HD posters for the top 4 unvoted cards in the deck
  useEffect(() => {
    let cancelled = false;
    const toFetch = unvotedMovies
      .slice(0, 4)
      .filter((m) => !m.posterUrl && !posterCache[m.id]);
    toFetch.forEach((m) => {
      fetchMoviePosterOnline(m.title, m.enTitle || '').then((url) => {
        if (!cancelled && url) {
          setPosterCache((prev) => ({ ...prev, [m.id]: url }));
        }
      });
    });
    return () => {
      cancelled = true;
    };
  }, [unvotedMovies, posterCache]);

  const movieMatches = useMemo(() => {
    const isYes = (v) => v === 'yes' || v === 'super';
    return allKnownMovies
      .filter((m) => isYes(votesP1[m.id]) && isYes(votesP2[m.id]))
      .sort((a, b) => {
        if (Boolean(a.watched) !== Boolean(b.watched)) return a.watched ? 1 : -1;
        const scoreA = (votesP1[a.id] === 'super' ? 2 : 1) + (votesP2[a.id] === 'super' ? 2 : 1);
        const scoreB = (votesP1[b.id] === 'super' ? 2 : 1) + (votesP2[b.id] === 'super' ? 2 : 1);
        return scoreB - scoreA;
      });
  }, [allKnownMovies, votesP1, votesP2]);

  const hisMovies = personalItems.filter((m) => m.addedBy === 'p1');
  const herMovies = personalItems.filter((m) => m.addedBy === 'p2');

  const persist = (next) => {
    onSaveMovies({
      items: Array.isArray(moviesData?.items) ? moviesData.items : [],
      votesP1,
      votesP2,
      posters: mergedPosters,
      ...next,
    });
  };

  const handleVote = (movie, choice) => {
    const isP2 = voterTurn === 2;
    const nextP1 = isP2 ? votesP1 : { ...votesP1, [movie.id]: choice };
    const nextP2 = isP2 ? { ...votesP2, [movie.id]: choice } : votesP2;

    // If voting yes/super on an online movie, persist it in items so matches always remember it
    let nextItems = personalItems;
    if (
      (choice === 'yes' || choice === 'super') &&
      !personalItems.some((i) => i.id === movie.id)
    ) {
      nextItems = [movie, ...personalItems];
    }

    persist({ items: nextItems, votesP1: nextP1, votesP2: nextP2 });

    const otherChoice = isP2 ? votesP1[movie.id] : votesP2[movie.id];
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
      onNotify(`Совпадение по фильму «${movie.title}»! 🎬♥`);
    }
  };

  const handleAddMovie = async (e) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title || addingMovie) return;
    setAddingMovie(true);
    try {
      const posterUrl = await fetchMoviePosterOnline(title);
      const created = {
        id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        title,
        genre: newGenre.trim() || 'Фильм на вечер',
        genreId: genreFilter !== 'all' ? genreFilter : 'drama',
        note: newNote.trim(),
        posterUrl,
        addedBy: addingFor,
        isUserAdded: true,
        watched: false,
      };
      const existingSaved = Array.isArray(moviesData?.items) ? moviesData.items : [];
      persist({
        items: [created, ...existingSaved],
        posters: posterUrl ? { ...mergedPosters, [created.id]: posterUrl } : mergedPosters,
      });
      setNewTitle('');
      setNewGenre('');
      setNewNote('');
      onNotify(`Фильм «${title}» добавлен${posterUrl ? ' с обложкой' : ''}!`);
    } finally {
      setAddingMovie(false);
    }
  };

  const handleDeleteMovie = (movieId) => {
    persist({ items: personalItems.filter((m) => m.id !== movieId) });
  };

  const toggleWatched = (movieId) => {
    const nextItems = personalItems.map((m) =>
      m.id === movieId ? { ...m, watched: !m.watched } : m
    );
    persist({ items: nextItems });
  };

  const handleResetVotes = () => {
    persist({ votesP1: {}, votesP2: {} });
    onNotify('Голоса за фильмы сброшены — можно свайпать заново!');
  };

  const currentCard = unvotedMovies[0];
  const swipeStamp = dragX > 45 ? 'like' : dragX < -45 ? 'nope' : '';

  const onPointerDown = (e) => setDragStartX(e.clientX);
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
    if (dragX > 80) handleVote(currentCard, 'yes');
    else if (dragX < -80) handleVote(currentCard, 'no');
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
            Онлайн-подборка по жанрам + ваши личные списки — свайпайте вдвоём, чтобы выбрать кино на вечер.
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
            Его и её ({hisMovies.length + herMovies.length})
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

      {/* Genre chips for online catalog */}
      {subTab === 'swipe' && (
        <div className="chip-group" style={{ justifyContent: 'center' }}>
          {MOVIE_GENRES.map((g) => (
            <button
              key={g.id}
              type="button"
              className={`filter-chip ${genreFilter === g.id ? 'active' : ''}`}
              onClick={() => setGenreFilter(g.id)}
            >
              {g.label}
            </button>
          ))}
        </div>
      )}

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

          {loadingOnline && !currentCard ? (
            <div className="panel-card" style={{ textAlign: 'center', padding: '48px 24px', maxWidth: 440, width: '100%' }}>
              <Loader2 size={28} color="#8b2846" className="spin" />
              <p className="section-sub" style={{ marginTop: 10 }}>Загружаем фильмы и обложки...</p>
            </div>
          ) : currentCard ? (
            <div className="movies-deck-stage">
              <div
                className="movie-cinema-card"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                style={{
                  transform: `translateX(${dragX}px) rotate(${dragX * 0.04}deg)`,
                  touchAction: 'pan-y',
                }}
              >
                <div className="movie-poster-frame">
                  {currentCard.posterUrl ? (
                    <img
                      src={currentCard.posterUrl}
                      alt={currentCard.title}
                      className="movie-poster-img"
                      draggable={false}
                    />
                  ) : (
                    <div className="movie-poster-fallback">
                      <Film size={44} color="#fff" />
                    </div>
                  )}

                  <div className="movie-poster-scrim" />

                  {swipeStamp === 'like' && (
                    <div className="movie-stamp like">СМОТРИМ ♥</div>
                  )}
                  {swipeStamp === 'nope' && (
                    <div className="movie-stamp nope">МИМО ✕</div>
                  )}

                  <div className="movie-poster-badges">
                    <span className="movie-glass-pill">
                      {currentCard.addedBy === 'p2'
                        ? `От ${config.partner2Name}`
                        : currentCard.addedBy === 'p1'
                          ? `От ${config.partner1Name}`
                          : 'Онлайн-подборка'}
                    </span>
                    {currentCard.year && (
                      <span className="movie-glass-pill">{currentCard.year}</span>
                    )}
                    <span className="movie-glass-pill">
                      Осталось {unvotedMovies.length}
                    </span>
                  </div>

                  <div className="movie-poster-info">
                    <span className="movie-genre-label">{currentCard.genre}</span>
                    <h3 className="movie-cinema-title">{currentCard.title}</h3>
                    {currentCard.note && (
                      <p className="movie-cinema-note">{currentCard.note}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="movies-vote-actions">
                <button
                  type="button"
                  className="movie-vote-btn nope"
                  onClick={() => handleVote(currentCard, 'no')}
                  title="Не сегодня"
                  aria-label="Не сегодня"
                >
                  <X size={26} strokeWidth={2.5} />
                </button>
                <button
                  type="button"
                  className="movie-vote-btn super"
                  onClick={() => handleVote(currentCard, 'super')}
                  title="Очень хочу посмотреть!"
                  aria-label="Очень хочу посмотреть"
                >
                  <Star size={24} fill="currentColor" />
                </button>
                <button
                  type="button"
                  className="movie-vote-btn like"
                  onClick={() => handleVote(currentCard, 'yes')}
                  title="Давай посмотрим"
                  aria-label="Давай посмотрим"
                >
                  <Heart size={26} fill="currentColor" />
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
                Выбери другой жанр выше, переключи голосование или посмотри общие совпадения.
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
                placeholder="Название фильма (обложка найдётся сама)"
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
              <button type="submit" className="btn-primary" disabled={addingMovie}>
                <Plus size={16} />
                {addingMovie ? 'Ищу обложку...' : 'Добавить фильм'}
              </button>
            </div>
          </form>

          <div className="movies-two-cols">
            {[
              { label: `Фильмы ${config.partner1Name}`, list: hisMovies },
              { label: `Фильмы ${config.partner2Name}`, list: herMovies },
            ].map((col) => (
              <div className="panel-card movies-col-card" key={col.label}>
                <h3 className="movies-col-title">{col.label}</h3>
                {col.list.length === 0 ? (
                  <p className="section-sub">Пока пусто — добавь первый фильм выше.</p>
                ) : (
                  <ul className="movies-list">
                    {col.list.map((m) => {
                      const thumb = m.posterUrl || mergedPosters[m.id] || '';
                      return (
                        <li className="movies-list-item" key={m.id}>
                          <div className="movies-list-left">
                            {thumb ? (
                              <img src={thumb} alt={m.title} className="movie-mini-thumb" />
                            ) : (
                              <div className="movie-mini-thumb fallback">
                                <Film size={16} color="#8b2846" />
                              </div>
                            )}
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <strong>{m.title}</strong>
                                {m.isUserAdded && (
                                  <span
                                    className="meta-pill"
                                    style={{
                                      fontSize: 10.5,
                                      padding: '2px 8px',
                                      background:
                                        m.addedBy === 'p2'
                                          ? 'linear-gradient(135deg, #d84b7a 0%, #f07ea5 100%)'
                                          : 'linear-gradient(135deg, #6b2433 0%, #9b3b52 100%)',
                                      color: '#fff',
                                      borderColor: 'transparent',
                                    }}
                                  >
                                    {m.addedBy === 'p2'
                                      ? `От ${config.partner2Name} ♥`
                                      : `От ${config.partner1Name} ✦`}
                                  </span>
                                )}
                              </div>
                              <span>{m.genre}{m.note ? ` · ${m.note}` : ''}</span>
                            </div>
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
                      );
                    })}
                  </ul>
                )}
              </div>
            ))}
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
                  {m.posterUrl && (
                    <img
                      src={m.posterUrl}
                      alt={m.title}
                      className="movie-match-poster"
                    />
                  )}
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
