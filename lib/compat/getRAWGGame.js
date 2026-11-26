import axios from 'axios';
import * as translate from '@vitalets/google-translate-api';

export async function getRAWGGame(query) {
  const res = await axios.get(
    `https://api.betabotz.eu.org/api/search/rawg?text=${encodeURIComponent(query)}&apikey=gara`,
    { timeout: 15000 }
  ).catch(() => null);

  const g = res?.data?.result?.[0] || res?.data?.result;
  if (!g) return null;

  let translatedAbout = g.description || g.about || 'Informasi game tidak tersedia.';
  try {
    const t = await translate.translate(translatedAbout, { to: 'id' });
    translatedAbout = t.text;
  } catch {
    // keep original description if translate fails
  }

  return {
    title: g.name || g.title || query,
    platform: Array.isArray(g.platforms) ? g.platforms : [],
    metascore: g.metacritic || g.rating || '-',
    genre: Array.isArray(g.genres) ? g.genres : [],
    releaseDate: g.released || '-',
    ageRating: g.esrb_rating || '-',
    developer: Array.isArray(g.developers) ? g.developers : [],
    publisher: Array.isArray(g.publishers) ? g.publishers : [],
    tags: Array.isArray(g.tags) ? g.tags.slice(0, 8) : [],
    translatedAbout,
    image: g.background_image || g.image || '',
  };
}
