import axios from 'axios';
import * as translate from '@vitalets/google-translate-api';
import { normalizeArgs } from '../lib/helpers.js';

const { getPhoneSpecs } = await (fol[2] + 'getPhoneSpecs.js').r();
const { getIMDbMovie } = await (fol[2] + 'getIMDbMovie.js').r();
const { getRAWGGame } = await (fol[2] + 'getRAWGGame.js').r();

export default async function on({ Exp, ev }) {
  ev.on(
    {
      cmd: ['cekfilm', 'film', 'movie', 'imdb'],
      listmenu: ['cekfilm'],
      tag: 'search',
      energy: 50,
      args: 'Contoh: .cekfilm Avengers Endgame',
    },
    async ({ cht, args }) => {
      try {
        const text = normalizeArgs(args);
        if (!text) return cht.reply('Contoh: *.cekfilm Avengers Endgame*');
        const movie = await getIMDbMovie(text);
        if (!movie?.title) return cht.reply('Film tidak ditemukan.');

        let translatedPlot = movie.plot || 'Sinopsis tidak tersedia';
        try {
          const translated = await translate.translate(translatedPlot, { to: 'id' });
          translatedPlot = translated.text;
        } catch {
          // fallback
        }

        const caption = [
          `🎬 *${movie.title}* (${movie.year || '-'})`,
          `• Rating: ${movie.rating || '-'}/10`,
          `• Genre: ${movie.genre?.join(', ') || '-'}`,
          `• Sutradara: ${movie.director?.join(', ') || '-'}`,
          `• Pemeran: ${movie.cast?.join(', ') || '-'}`,
          '',
          `📖 *Sinopsis:*\n${translatedPlot}`,
          '',
          '_Data IMDb · starpit.my.id_',
        ].join('\n');

        if (movie.poster?.startsWith('http')) {
          try {
            const res = await axios.get(movie.poster, { responseType: 'arraybuffer', timeout: 10000 });
            return Exp.sendMessage(cht.id, { image: Buffer.from(res.data), caption }, { quoted: cht });
          } catch {
            // fallback text
          }
        }
        await cht.reply(caption);
      } catch (e) {
        cht.reply(`Gagal mengambil data film: ${e.message}`);
      }
    }
  );

  ev.on(
    {
      cmd: ['cekgame', 'game', 'infogame'],
      listmenu: ['cekgame'],
      tag: 'search',
      energy: 50,
      args: 'Contoh: .cekgame God of War',
    },
    async ({ cht, args }) => {
      try {
        const text = normalizeArgs(args);
        if (!text) return cht.reply('Contoh: *.cekgame God of War*');
        const game = await getRAWGGame(text);
        if (!game?.title) return cht.reply('Game tidak ditemukan.');

        const caption = [
          `🎮 *${game.title}*`,
          `• Rating: ${game.metascore}`,
          `• Rilis: ${game.releaseDate}`,
          `• Genre: ${game.genre.join(', ') || '-'}`,
          '',
          `📖 *Tentang:*\n${game.translatedAbout}`,
        ].join('\n');

        if (game.image?.startsWith('http')) {
          try {
            const res = await axios.get(game.image, { responseType: 'arraybuffer', timeout: 10000 });
            return Exp.sendMessage(cht.id, { image: Buffer.from(res.data), caption }, { quoted: cht });
          } catch {
            // fallback
          }
        }
        await cht.reply(caption);
      } catch (e) {
        cht.reply(`Gagal mengambil data game: ${e.message}`);
      }
    }
  );

  ev.on(
    {
      cmd: ['cekhp', 'hp', 'phone'],
      listmenu: ['cekhp'],
      tag: 'search',
      energy: 50,
      args: 'Contoh: .cekhp Xiaomi Redmi Note 14',
    },
    async ({ cht, args }) => {
      try {
        const text = normalizeArgs(args);
        if (!text) return cht.reply('Contoh: *.cekhp Xiaomi Redmi Note 14*');
        const specs = await getPhoneSpecs(text);
        if (!specs?.name) return cht.reply('HP tidak ditemukan.');

        const caption = [
          `📱 *${specs.name}*`,
          `• Status: ${specs.status}`,
          `• Layar: ${specs.displaySize} | ${specs.resolution}`,
          `• Chipset: ${specs.chipset}`,
          `• OS: ${specs.os}`,
          `• Memori: ${specs.internal}`,
          `• Kamera Utama: ${specs.mainCamera}`,
          `• Kamera Depan: ${specs.selfieCamera}`,
          '',
          '_Data GSMArena · starpit.my.id_',
        ].join('\n');

        if (specs.image?.startsWith('http')) {
          try {
            const res = await axios.get(specs.image, { responseType: 'arraybuffer', timeout: 10000 });
            return Exp.sendMessage(cht.id, { image: Buffer.from(res.data), caption }, { quoted: cht });
          } catch {
            // fallback
          }
        }
        await cht.reply(caption);
      } catch (e) {
        cht.reply(`Gagal mengambil data HP: ${e.message}`);
      }
    }
  );

  ev.on(
    {
      cmd: ['char', 'karakter'],
      listmenu: ['char'],
      tag: 'anime',
      energy: 10,
      args: 'Contoh: .char Mei Misaki',
    },
    async ({ cht, args }) => {
      try {
        const text = normalizeArgs(args);
        if (!text) return cht.reply('Contoh: *.char Mei Misaki*');
        const res = await fetch(`https://api.jikan.moe/v4/characters?q=${encodeURIComponent(text)}&limit=1`);
        const json = await res.json();
        const char = json.data?.[0];
        if (!char) return cht.reply('Karakter tidak ditemukan.');

        let about = char.about?.split('\n')[0] || 'Deskripsi tidak tersedia';
        try {
          const t = await translate.translate(about, { to: 'id' });
          about = t.text;
        } catch {
          // fallback
        }

        const caption = [
          `✨ *${char.name}* (${char.name_kanji || '-'})`,
          `• Favorit: ${char.favorites || 0}`,
          `• Deskripsi: ${about}`,
        ].join('\n');

        const imgUrl = char.images?.jpg?.image_url;
        if (imgUrl) {
          await Exp.sendMessage(cht.id, { image: { url: imgUrl }, caption }, { quoted: cht });
        } else {
          await cht.reply(caption);
        }
      } catch (e) {
        cht.reply(`Gagal mengambil karakter: ${e.message}`);
      }
    }
  );

  ev.on(
    {
      cmd: ['anime', 'infoanime'],
      listmenu: ['anime', 'infoanime'],
      tag: 'anime',
      energy: 50,
      args: 'Contoh: .anime Frieren',
    },
    async ({ cht, args }) => {
      try {
        const text = normalizeArgs(args);
        if (!text) return cht.reply('Contoh: *.anime Frieren*');

        const gqlQuery = `
        query ($search: String) {
          Media(search: $search, type: ANIME) {
            title { romaji english native }
            description(asHtml: false)
            episodes duration status season seasonYear genres averageScore popularity
            studios { nodes { name } }
            coverImage { extraLarge large }
          }
        }`;
        const { data } = await axios.post(
          'https://graphql.anilist.co',
          { query: gqlQuery, variables: { search: text } },
          { headers: { 'Content-Type': 'application/json' }, timeout: 15000 }
        );

        const anime = data?.data?.Media;
        if (!anime) return cht.reply('Anime tidak ditemukan.');

        let desc = (anime.description || '').replace(/<[^>]*>?/gm, '') || 'Tidak ada deskripsi.';
        try {
          const t = await translate.translate(desc, { to: 'id' });
          desc = t.text;
        } catch {
          // fallback
        }

        const caption = [
          `🎌 *${anime.title.romaji || anime.title.english || anime.title.native}*`,
          `• Skor: ${anime.averageScore ? `${anime.averageScore}%` : '-'}`,
          `• Episode: ${anime.episodes || '-'} | Status: ${anime.status || '-'}`,
          `• Genre: ${anime.genres?.join(', ') || '-'}`,
          `• Studio: ${anime.studios?.nodes?.map((s) => s.name).join(', ') || '-'}`,
          '',
          `📖 *Sinopsis:*\n${desc}`,
        ].join('\n');

        const imgUrl = anime.coverImage?.extraLarge || anime.coverImage?.large;
        if (imgUrl) {
          const res = await axios.get(imgUrl, { responseType: 'arraybuffer', timeout: 15000 });
          return Exp.sendMessage(cht.id, { image: Buffer.from(res.data), caption }, { quoted: cht });
        }
        await cht.reply(caption);
      } catch (e) {
        cht.reply(`Gagal mengambil data anime: ${e.message}`);
      }
    }
  );
}
