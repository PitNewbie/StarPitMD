import { normalizeArgs } from '../lib/helpers.js';

export default async function on({ Exp, ev }) {
  ev.on(
    {
      cmd: ['spotify'],
      listmenu: ['spotify'],
      tag: 'downloader',
      args: 'Masukkan judul lagu atau link Spotify!',
      energy: 50,
    },
    async ({ cht, args, urls }) => {
      const _key = global.keys?.[cht.sender];
      const q = urls?.[0] || normalizeArgs(args);
      if (!q) return cht.reply('Masukkan judul lagu atau link Spotify!');

      const apikey = process.env.BETABOTZ_APIKEY || 'gara';
      try {
        await cht.edit('⏳ Mencari lagu di Spotify...', _key);
        let spotifyUrl = null;
        if (q.includes('open.spotify.com')) {
          spotifyUrl = q;
        } else {
          const search = await fetch(
            `https://api.betabotz.eu.org/api/search/spotify?apikey=${apikey}&query=${encodeURIComponent(q)}`
          ).then((a) => a.json());
          if (!search.result?.data?.length) return cht.edit('Lagu tidak ditemukan!', _key);
          spotifyUrl = search.result.data[0].url;
        }

        await cht.edit('⏳ Mengunduh audio Spotify...', _key);
        const download = await fetch(
          `https://api.betabotz.eu.org/api/download/spotify?url=${encodeURIComponent(spotifyUrl)}&apikey=${apikey}`
        ).then((res) => res.json());

        const result = download.result?.data;
        const audioUrl = typeof result?.url === 'string' ? result.url : result?.preview;
        if (!download.status || !audioUrl) return cht.edit('Audio tidak tersedia untuk lagu ini.', _key);

        await Exp.sendMessage(
          cht.id,
          {
            audio: { url: audioUrl },
            mimetype: 'audio/mpeg',
            fileName: `${result.title || 'spotify'}.mp3`,
            contextInfo: {
              externalAdReply: {
                title: result.title || 'Spotify Audio',
                body: `${result.artist?.name || 'Spotify'} · starpit.my.id`,
                thumbnailUrl: result.thumbnail,
                sourceUrl: spotifyUrl,
                renderLargerThumbnail: true,
                mediaType: 1,
              },
            },
          },
          { quoted: cht }
        );
      } catch (e) {
        await cht.edit(`Error: ${e.message}`, _key);
      }
    }
  );
}
