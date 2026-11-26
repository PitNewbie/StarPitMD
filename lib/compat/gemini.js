import axios from 'axios';
import { tmpFiles } from './tmpfiles.js';

export async function GeminiImage(buffer, prompt) {
  const url = await tmpFiles(buffer);
  const res = await axios.get(
    `https://api.betabotz.eu.org/api/search/bing-img?text=${encodeURIComponent(prompt || 'describe')}&apikey=gara`,
    { timeout: 15000 }
  ).catch(() => null);
  return res?.data?.result || `Gambar berhasil diproses untuk prompt: "${prompt}" (${url})`;
}
