import axios from 'axios';
import * as cheerio from 'cheerio';
import { normalizeArgs } from '../lib/helpers.js';

async function donghuaSearch(search) {
  const { data: html } = await axios.get('https://donghuafilm.com/', {
    params: { s: search },
    timeout: 15000,
  });
  const $ = cheerio.load(html);
  const result = [];

  $('article.bs').each((_, v) => {
    const $article = $(v);
    const $link = $article.find('a[itemprop="url"]');
    result.push({
      title: $link.attr('title') || '',
      url: $link.attr('href') || '',
      image:
        $article.find('img').attr('data-src') ||
        $article.find('img').attr('data-lazy-src') ||
        $article.find('img').attr('data-original') ||
        $article.find('img').attr('src') ||
        '',
      type: $article.find('.typez').text().trim() || '',
    });
  });

  return result;
}

async function donghuaDetail(url) {
  const { data: html } = await axios.get(url, { timeout: 15000 });
  const $ = cheerio.load(html);

  const getImageSrc = (selector) => {
    const $img = $(selector);
    return $img.attr('data-src') || $img.attr('src') || '';
  };

  const paragraphs = [];
  $('.bixbox.synp .entry-content p').each((_, el) => {
    const text = $(el).text().trim();
    if (text && text.length > 20) paragraphs.push(text);
  });

  const details = {
    title: $('.entry-title').text().trim(),
    synopsis: paragraphs.join('\n\n') || 'Tidak ada sinopsis tersedia.',
    coverImage: getImageSrc('.bigcover img'),
    thumbnail: getImageSrc('.thumb img'),
    status: $('span:contains("Status:")').next().text().trim(),
    network: $('span:contains("Network:") a').text().trim(),
    studio: $('span:contains("Studio:") a').text().trim(),
    duration: $('span:contains("Duration:")').text().replace('Duration:', '').trim(),
    country: $('span:contains("Country:") a').text().trim(),
    type: $('span:contains("Type:")').text().replace('Type:', '').trim(),
    fansub: $('span:contains("Fansub:")').text().replace('Fansub:', '').trim(),
    releasedDate: $('time[itemprop="datePublished"]').text().trim(),
    genres: [],
    episodes: [],
  };

  $('.genxed a').each((_, v) => details.genres.push($(v).text().trim()));
  $('.eplister li').each((_, v) => {
    details.episodes.push({
      number: $(v).find('.epl-num').text().trim(),
      title: $(v).find('.epl-title').text().trim(),
    });
  });

  return details;
}

export default async function on({ Exp, ev }) {
  ev.on(
    {
      cmd: ['donghua', 'infodonghua'],
      listmenu: ['donghua'],
      tag: 'anime',
      energy: 50,
      args: 'Contoh: .donghua soul land',
    },
    async ({ cht, args }) => {
      try {
        const text = normalizeArgs(args);
        if (!text) return cht.reply('Contoh: .donghua soul land');

        const results = await donghuaSearch(text);
        if (!results || results.length === 0) return cht.reply('Donghua tidak ditemukan.');

        const donghua = results[0];
        const details = await donghuaDetail(donghua.url);

        const caption = [
          `*${details.title}*`,
          '',
          `• *Status:* ${details.status || '-'}`,
          `• *Type:* ${details.type || '-'}`,
          `• *Genre:* ${details.genres.join(', ') || '-'}`,
          `• *Studio:* ${details.studio || '-'}`,
          `• *Network:* ${details.network || '-'}`,
          `• *Country:* ${details.country || '-'}`,
          `• *Durasi:* ${details.duration || '-'}`,
          `• *Episode:* ${details.episodes.length || '-'}`,
          `• *Fansub:* ${details.fansub || '-'}`,
          `• *Rilis:* ${details.releasedDate || '-'}`,
          '',
          '📖 *Sinopsis:*',
          details.synopsis,
          '',
          '_Sumber: donghuafilm.com · starpit.my.id_',
        ].join('\n');

        const imageUrls = [details.coverImage, details.thumbnail, donghua.image].filter(Boolean);
        for (const imageUrl of imageUrls) {
          try {
            const response = await axios.get(imageUrl, {
              responseType: 'arraybuffer',
              timeout: 15000,
              headers: { 'User-Agent': 'Mozilla/5.0' },
            });
            await Exp.sendMessage(cht.id, { image: Buffer.from(response.data), caption }, { quoted: cht });
            return;
          } catch {
            continue;
          }
        }

        await cht.reply(caption);
      } catch (e) {
        console.error('DONGHUA ERROR:', e);
        cht.reply(`Gagal mengambil data donghua: ${e.message}`);
      }
    }
  );
}
