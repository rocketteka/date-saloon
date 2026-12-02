// Reliable CORS-free online movie poster & genre catalog lookup
// Uses Apple iTunes Search via JSONP (bypasses browser CORS blocks) + Wikipedia API fallback

export const MOVIE_GENRES = [
  { id: 'all', label: 'Все жанры', query: 'romance comedy drama' },
  { id: 'newyear', label: '🎄 Новогодние', query: 'christmas romance holiday' },
  { id: 'romance', label: 'Романтика', query: 'romance love' },
  { id: 'comedy', label: 'Комедия', query: 'romantic comedy' },
  { id: 'scifi', label: 'Фантастика', query: 'sci fi space' },
  { id: 'thriller', label: 'Триллер', query: 'mystery thriller' },
  { id: 'action', label: 'Боевики', query: 'action adventure blockbuster' },
  { id: 'horror', label: 'Ужасы', query: 'horror scary thriller' },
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

let jsonpSeq = 0;

function fetchFromItunesJsonp(term, limit = 3) {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve([]);
      return;
    }
    const cbName = `__asylaItunesCb_${Date.now()}_${++jsonpSeq}`;
    const script = document.createElement('script');
    let settled = false;

    const cleanup = () => {
      if (script.parentNode) script.parentNode.removeChild(script);
      try {
        delete window[cbName];
      } catch {
        window[cbName] = undefined;
      }
    };

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanup();
        resolve([]);
      }
    }, 6500);

    window[cbName] = (data) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      resolve(Array.isArray(data?.results) ? data.results : []);
    };

    script.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      resolve([]);
    };

    const q = encodeURIComponent(term.trim());
    script.src = `https://itunes.apple.com/search?term=${q}&media=movie&entity=movie&limit=${limit}&country=us&callback=${cbName}`;
    script.async = true;
    document.head.appendChild(script);
  });
}

async function fetchPosterFromWikipedia(title, lang = 'ru') {
  try {
    const q = encodeURIComponent(title.trim());
    const suffix = lang === 'ru' ? '%20фильм' : '%20film';
    const searchRes = await fetch(
      `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${q}${suffix}&format=json&origin=*&srlimit=2`
    );
    if (!searchRes.ok) return '';
    const searchData = await searchRes.json();
    const pageTitle = searchData?.query?.search?.[0]?.title;
    if (!pageTitle) return '';
    const summaryRes = await fetch(
      `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(pageTitle)}`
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

  const results = await fetchFromItunesJsonp(lookup, 3);
  const hit = results.find((r) => r.artworkUrl100);
  if (hit?.artworkUrl100) {
    return upgradePoster(hit.artworkUrl100);
  }

  if (enTitle) {
    const enWiki = await fetchPosterFromWikipedia(enTitle, 'en');
    if (enWiki) return enWiki;
  }

  return fetchPosterFromWikipedia(title || enTitle, 'ru');
}

export async function fetchOnlineMoviesByGenre(genreId = 'romance', limit = 12) {
  const genreObj = MOVIE_GENRES.find((g) => g.id === genreId) || MOVIE_GENRES[1];
  const results = await fetchFromItunesJsonp(genreObj.query, limit);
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
}
