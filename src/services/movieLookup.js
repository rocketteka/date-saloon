// Free, keyless, CORS-enabled iTunes Search API for HD movie posters & online genre catalog

export const MOVIE_GENRES = [
  { id: 'all', label: 'Все жанры', query: 'популярные фильмы' },
  { id: 'romance', label: 'Романтика', query: 'романтика любовь' },
  { id: 'comedy', label: 'Комедия', query: 'комедия' },
  { id: 'scifi', label: 'Фантастика', query: 'фантастика космос' },
  { id: 'thriller', label: 'Триллер', query: 'триллер детектив' },
  { id: 'drama', label: 'Драма', query: 'драма' },
  { id: 'animation', label: 'Мультфильмы', query: 'мультфильм пиксар' },
];

function upgradePoster(url) {
  if (!url) return '';
  return String(url)
    .replace('100x100bb', '600x600bb')
    .replace('60x60bb', '600x600bb');
}

export async function fetchMoviePosterOnline(title) {
  if (!title || !title.trim()) return '';
  try {
    const q = encodeURIComponent(title.trim());
    const res = await fetch(
      `https://itunes.apple.com/search?term=${q}&media=movie&entity=movie&limit=3&country=ru&lang=ru_ru`
    );
    if (!res.ok) return '';
    const data = await res.json();
    const first = data?.results?.[0];
    return first?.artworkUrl100 ? upgradePoster(first.artworkUrl100) : '';
  } catch {
    return '';
  }
}

export async function fetchOnlineMoviesByGenre(genreId = 'romance', limit = 12) {
  const genreObj = MOVIE_GENRES.find((g) => g.id === genreId) || MOVIE_GENRES[1];
  try {
    const q = encodeURIComponent(genreObj.query);
    const res = await fetch(
      `https://itunes.apple.com/search?term=${q}&media=movie&entity=movie&limit=${limit}&country=ru&lang=ru_ru`
    );
    if (!res.ok) return [];
    const data = await res.json();
    const results = Array.isArray(data?.results) ? data.results : [];
    return results
      .filter((r) => r.trackName && r.artworkUrl100)
      .map((r) => ({
        id: `itunes_${r.trackId}`,
        title: r.trackName,
        genre: r.primaryGenreName || genreObj.label,
        genreId,
        year: r.releaseDate ? String(r.releaseDate).slice(0, 4) : '',
        note: (r.shortDescription || r.longDescription || '').slice(0, 150),
        posterUrl: upgradePoster(r.artworkUrl100),
        addedBy: 'online',
        watched: false,
      }));
  } catch {
    return [];
  }
}
