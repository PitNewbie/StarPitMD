import * as cheerio from 'cheerio';
import { sleep } from '../lib/helpers.js';

async function method_savetik(url) {
  const body = new URLSearchParams({ q: url, cursor: '0', page: '0', lang: 'id' }).toString();
  const res = await fetch('https://savetik.io/api/ajaxSearch', {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded; charset=UTF-8',
      'x-requested-with': 'XMLHttpRequest',
      'user-agent': 'Mozilla/5.0',
      origin: 'https://savetik.io',
      referer: 'https://savetik.io/id/download-tiktok-photos',
    },
    body,
  });

  const json = await res.json();
  const html = typeof json.data === 'string' ? json.data : '';
  if (!html) throw new Error('Gagal mengambil data TikTok.');

  const $ = cheerio.load(html);
  const mp4 =
    $('a:contains("Unduh MP4 [1]")').attr('href') ||
    $('a:contains("Unduh MP4 [2]")').attr('href') ||
    $('a:contains("Unduh MP4 HD")').attr('href') ||
    null;
  const mp3 = $('a:contains("Unduh MP3")').attr('href') || null;
  const images = [];
  $('.photo-list ul.download-box li').each((_, el) => {
    const img = $(el).find("a[title='Unduh Gambar']").attr('href');
    if (img) images.push(img);
  });

  if (!mp4 && images.length === 0) throw new Error('Media tidak ditemukan.');
  return {
    type: images.length > 0 ? 'slideshow' : 'video',
    urls: images.length > 0 ? images : [mp4],
    audio: mp3 ? [mp3] : null,
  };
}

export default async function on({ Exp, ev }) {
  const infos = Data.infos;

  ev.on(
    {
      cmd: ['tt', 'ttdl', 'tiktok'],
      listmenu: ['tt', 'ttdl'],
      tag: 'downloader',
      urls: { formats: ['tiktok', 'douyin'], msg: true },
      energy: 50,
    },
    async ({ urls, cht }) => {
      const _key = global.keys?.[cht.sender];
      const tikUrl = urls?.[0] || cht.q;
      if (!tikUrl) return cht.reply('Masukkan URL TikTok!\nContoh: *.tt https://vt.tiktok.com/xxx*');

      try {
        await cht.edit(infos.messages.wait, _key);
        const data = await method_savetik(tikUrl);
        await cht.edit(infos.messages.sending, _key);

        if (data.type === 'video') {
          await Exp.sendMessage(cht.id, { video: { url: data.urls[0] } }, { quoted: cht });
        } else {
          for (const imgUrl of data.urls) {
            await Exp.sendMessage(cht.id, { image: { url: imgUrl } }, { quoted: cht });
            await sleep(1000);
          }
        }
        if (data.audio?.[0]) {
          await Exp.sendMessage(cht.id, { audio: { url: data.audio[0] }, mimetype: 'audio/mpeg' }, { quoted: cht });
        }
      } catch (error) {
        await cht.reply(`Error TikTok: ${error.message}`);
      }
    }
  );
}
