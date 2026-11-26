import axios from 'axios';

const SAMPLE_WORDS = [
  'teknologi', 'informasi', 'komputer', 'nusantara', 'indonesia',
  'matahari', 'kreativitas', 'petualangan', 'perpustakaan', 'pendidikan',
  'kemerdekaan', 'pemandangan', 'kesejahteraan', 'pengalaman', 'keberhasilan'
];

export async function sKata() {
  try {
    const res = await axios.get('https://api.betabotz.eu.org/api/game/sambungkata?apikey=gara', { timeout: 8000 });
    if (res.data?.result?.kata) return { kata: res.data.result.kata };
  } catch {
    // fallback to curated long words
  }
  const kata = SAMPLE_WORDS[Math.floor(Math.random() * SAMPLE_WORDS.length)];
  return { kata };
}

export async function cKata(word) {
  const clean = String(word || '').toLowerCase().trim();
  if (!clean || clean.length < 2) return { status: false };
  try {
    const res = await axios.get(`https://kbbi-api-amm.vercel.app/search?q=${encodeURIComponent(clean)}`, { timeout: 6000 });
    if (res.data?.status) return { status: true };
  } catch {
    // permissive fallback when external KBBI API is offline
  }
  return { status: /^[a-z]+$/i.test(clean) };
}
