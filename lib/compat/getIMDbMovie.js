import axios from 'axios';
import * as cheerio from 'cheerio';

export async function getIMDbMovie(query) {
  let targetUrl = query;
  if (!/^https?:\/\//i.test(query)) {
    const { data } = await axios.get(
      `https://v3.sg.media-imdb.com/suggestion/x/${encodeURIComponent(query)}.json`,
      { timeout: 10000 }
    );
    const first = data?.d?.find((item) => item.id?.startsWith('tt'));
    if (!first) return null;
    targetUrl = `https://www.imdb.com/title/${first.id}/`;
  }

  const { data: html } = await axios.get(targetUrl, {
    timeout: 15000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });
  const $ = cheerio.load(html);
  const ldRaw = $('script[type="application/ld+json"]').first().html();
  let ld = {};
  try {
    ld = ldRaw ? JSON.parse(ldRaw) : {};
  } catch {
    ld = {};
  }

  return {
    title: ld.name || $('h1').first().text().trim(),
    year: ld.datePublished ? ld.datePublished.slice(0, 4) : '-',
    rating: ld.aggregateRating?.ratingValue || '-',
    ratingCount: ld.aggregateRating?.ratingCount ? String(ld.aggregateRating.ratingCount) : '',
    duration: ld.duration || '-',
    genre: Array.isArray(ld.genre) ? ld.genre : ld.genre ? [ld.genre] : [],
    country: '-',
    language: '-',
    director: Array.isArray(ld.director) ? ld.director.map((d) => d.name).filter(Boolean) : [],
    cast: Array.isArray(ld.actor) ? ld.actor.slice(0, 5).map((a) => a.name).filter(Boolean) : [],
    releaseDate: ld.datePublished || '-',
    budget: '-',
    boxOffice: '-',
    plot: ld.description || 'Sinopsis tidak tersedia',
    poster: ld.image || '',
  };
}
