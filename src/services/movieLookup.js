// Reliable keyless CORS-enabled movie poster & genre catalog lookup
// Uses Apple iTunes US movie catalog (full global HD posters) + Wikipedia REST API fallback

export const MOVIE_GENRES = [
  { id: 'all', label: 'Все жанры', query: 'romance comedy drama' },
  { id: 'newyear', label: '🎄 Новогодние', query: 'christmas romance holiday' },
  { id: 'romance', label: 'Романтика', query: 'romance love' },
  { id: 'comedy', label: 'Комедия', query: 'romantic comedy' },
  { id: 'scifi', label: 'Фантастика', query: 'sci fi space' },
  { id: 'thriller', label: 'Триллер', query: 'mystery thriller' },
  { id: 'drama', label: 'Драма', query: 'oscar drama' },
  { id: 'animation', label: 'Мультфильмы', query: 'pixar disney animation' },
];

const GENRE_RU_MAP = {
  Romance: 'Романтика',
  Comedy: 'Комедия',
  Drama: 'Драма',
  'Sci-Fi & Fantasy': 'Фантастика',
  Thriller: 'Триллер',
  'Action & Adventure': 'Приключения',
  'Kids & Family': 'Мультфильмы',
  Animation: 'Мультфильмы',
  Horror: 'Ужасы',
  Mystery: 'Детектив',
};

function upgradePoster(url) {
  if (!url) return '';
  return String(url)
    .replace('100x100bb', '600x900bb')
    .replace('60x60bb', '600x900bb');
}

async function fetchFromItunes(term, limit = 3) {
  const q = encodeURIComponent(term.trim());
  const res = await fetch(
    `https://itunes.apple.com/search?term=${q}&media=movie&entity=movie&limit=${limit}&country=us`
  );
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data?.results) ? data.results : [];
}

async function fetchPosterFromWikipedia(title) {
  try {
    const q = encodeURIComponent(title.trim());
    const searchRes = await fetch(
      `https://ru.wikipedia.org/w/api.php?action=query&list=search&srsearch=${q}%20фильм&format=json&origin=*&srlimit=2`
    );
    if (!searchRes.ok) return '';
    const searchData = await searchRes.json();
    const pageTitle = searchData?.query?.search?.[0]?.title;
    if (!pageTitle) return '';
    const summaryRes = await fetch(
      `https://ru.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(pageTitle)}`
    );
    if (!summaryRes.ok) return '';
    const summary = await summaryRes.json();
    return summary?.originalimage?.source || summary?.thumbnail?.source || '';
  } catch {
    return '';
  }
}

export async function fetchMoviePosterOnline(title, enTitle = '') {
  const lookup = (enTitle || title || '').trim();
  if (!lookup) return '';

  try {
    const results = await fetchFromItunes(lookup, 3);
    const hit = results.find((r) => r.artworkUrl100);
    if (hit?.artworkUrl100) {
      return upgradePoster(hit.artworkUrl100);
    }
  } catch {
    // fall through to Wikipedia
  }

  return fetchPosterFromWikipedia(title || enTitle);
}

export async function fetchOnlineMoviesByGenre(genreId = 'romance', limit = 12) {
  const genreObj = MOVIE_GENRES.find((g) => g.id === genreId) || MOVIE_GENRES[1];
  try {
    const results = await fetchFromItunes(genreObj.query, limit);
    return results
      .filter((r) => r.trackName && r.artworkUrl100)
      .map((r) => ({
        id: `itunes_${r.trackId}`,
        title: r.trackName,
        genre: GENRE_RU_MAP[r.primaryGenreName] || r.primaryGenreName || genreObj.label,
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
