import { normalizeArgs, safeReadBuffer } from '../lib/helpers.js';

const validGenres = [
  'remaja', 'anak', 'misteri', 'cinta', 'budaya', 'romantis', 'galau', 'gokil',
  'inspiratif', 'kehidupan', 'sastra', 'jepang', 'korea', 'keluarga', 'persahabatan',
  'kristen', 'ramadhan', 'liburan', 'lingkungan', 'mengharukan', 'motivasi',
  'perjuangan', 'nasihat', 'pendidikan', 'petualangan',
];

const listmenu = validGenres.map((g) => `cerpen ${g}`);
const cmdname = ['cerpen', ...validGenres.map((g) => `cerpen${g.toLowerCase().replace(/\s+/g, '')}`)];

export default async function on({ ev }) {
  ev.on(
    {
      cmd: cmdname,
      listmenu,
      tag: 'cerpen',
      energy: 30,
    },
    async ({ cht, args }) => {
      let genreInput = normalizeArgs(args).toLowerCase();
      if (!genreInput && cht.cmd?.startsWith('cerpen') && cht.cmd.length > 6) {
        genreInput = cht.cmd.slice(6).toLowerCase();
      }

      const matchedGenre = validGenres.find((g) => g.toLowerCase() === genreInput);
      if (!matchedGenre) {
        return cht.reply(
          `Genre *${genreInput || 'kosong'}* tidak ditemukan.\n\nGunakan salah satu dari:\n${validGenres
            .map((g) => `• ${g}`)
            .join('\n')}`
        );
      }

      const name = `cerpen ${matchedGenre}`;
      const apikey = process.env.BETABOTZ_APIKEY || 'gara';
      const url = `https://api.betabotz.eu.org/api/story/cerpen?type=${encodeURIComponent(matchedGenre)}&apikey=${apikey}`;

      try {
        const res = await fetch(url);
        const json = await res.json();
        if (!json || !json.result) throw new Error('Data cerpen tidak ditemukan.');

        const { title, author, cerita } = json.result;
        const cap = [
          `╭───〔 *CERPEN ${matchedGenre.toUpperCase()}* 〕───╮`,
          `│ 📖 Judul   : ${title}`,
          `│ ✍️ Penulis : ${author}`,
          `╰──────────────────────────╯`,
          '',
          cerita,
          '',
          '_Powered by starpit.my.id_',
        ].join('\n');

        const thumb = safeReadBuffer(fol[3] + 'bell.jpg');
        await cht.reply(cap, thumb.length
          ? {
              contextInfo: {
                externalAdReply: {
                  title: `Cerpen: ${title}`,
                  body: 'Powered by starpit.my.id',
                  thumbnail: thumb,
                  mediaType: 1,
                  sourceUrl: url,
                },
              },
            }
          : {}
        );
      } catch (e) {
        console.error(`Gagal mengambil cerpen genre ${matchedGenre}:`, e);
        await cht.reply(`Gagal mengambil cerpen genre *${matchedGenre}*. Coba lagi nanti.`);
      }
    }
  );
}
