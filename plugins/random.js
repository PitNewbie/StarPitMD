import axios from 'axios';
import { normalizeArgs, safeReadBuffer, sleep } from '../lib/helpers.js';

export default async function on({ Exp, ev }) {
  const infos = Data.infos;
  const apikey = process.env.BETABOTZ_APIKEY || 'gara';

  ev.on(
    {
      cmd: ['ppcp', 'propilcouple'],
      listmenu: ['ppcp'],
      tag: 'search',
      energy: 25,
    },
    async ({ cht }) => {
      try {
        await cht.edit(infos.messages.wait, global.keys?.[cht.sender]);
        const res = await fetch(`https://api.betabotz.eu.org/api/wallpaper/couplepp?apikey=${apikey}`);
        const data = await res.json();
        if (!data?.status || !data?.result) return cht.reply('API tidak merespon permintaan.');

        const { male, female } = data.result;
        await Exp.sendMessage(cht.id, { image: { url: male }, caption: 'Foto Profil Cowok' }, { quoted: cht });
        await sleep(1000);
        await Exp.sendMessage(cht.id, { image: { url: female }, caption: 'Foto Profil Cewek' }, { quoted: cht });
      } catch (e) {
        return cht.reply(`Error: ${e.message}`);
      }
    }
  );

  ev.on(
    {
      cmd: ['storyanime'],
      listmenu: ['storyanime'],
      tag: 'random',
      energy: 50,
      isGroup: true,
    },
    async ({ cht }) => {
      try {
        await Exp.sendMessage(cht.id, { text: '⏳ Mengambil video story anime...' }, { quoted: cht });
        const res = await fetch(`https://api.betabotz.eu.org/api/download/storyanime?apikey=${apikey}`);
        const json = await res.json();
        if (!json.status || !json.result?.url) {
          return cht.reply('Tidak berhasil mendapatkan video.');
        }
        await Exp.sendMessage(
          cht.id,
          { video: { url: json.result.url }, caption: '🎬 *Story Anime*' },
          { quoted: cht }
        );
      } catch (err) {
        cht.reply(`Gagal mengambil story anime: ${err.message}`);
      }
    }
  );

  const fetchImageCmd = async (cht, apiUrl, caption) => {
    try {
      await cht.reply(`Mengambil ${caption}...`);
      const res = await axios.get(apiUrl, { responseType: 'arraybuffer', timeout: 15000 });
      await Exp.sendMessage(cht.id, { image: Buffer.from(res.data), caption }, { quoted: cht });
    } catch {
      cht.reply(`Gagal mengambil ${caption}. Coba lagi nanti.`);
    }
  };

  ev.on({ cmd: ['meme'], listmenu: ['meme'], tag: 'random', energy: 20 }, ({ cht }) =>
    fetchImageCmd(cht, `https://api.betabotz.eu.org/api/wallpaper/meme?apikey=${apikey}`, 'Meme Random')
  );
  ev.on({ cmd: ['memeindo'], listmenu: ['memeindo'], tag: 'random', energy: 20 }, ({ cht }) =>
    fetchImageCmd(cht, `https://api.betabotz.eu.org/api/wallpaper/meme?apikey=${apikey}&category=indo`, 'Meme Indo')
  );
  ev.on({ cmd: ['darkjokes'], listmenu: ['darkjokes'], tag: 'random', energy: 20 }, ({ cht }) =>
    fetchImageCmd(cht, `https://api.betabotz.eu.org/api/wallpaper/darkjokes?apikey=${apikey}&category=indo`, 'Dark Jokes')
  );

  ev.on(
    {
      cmd: ['asupan'],
      listmenu: ['asupan'],
      tag: 'random',
      args: 'Contoh: .asupan douyin',
      energy: 10,
    },
    async ({ args, cht }) => {
      const validKategori = [
        'douyin', 'natajadeh', 'ukhty', 'rikagusriani', 'bocil', 'euni', 'santuy',
        'cecan', 'gheayubi', 'asupan', 'anony', 'hijaber',
      ];
      const kategori = normalizeArgs(args).split(/\s+/)[0]?.toLowerCase();
      if (!kategori || !validKategori.includes(kategori)) {
        return cht.reply(
          `Kategori tidak valid.\nGunakan salah satu:\n${validKategori.map((k) => `• ${k}`).join('\n')}`
        );
      }

      const videoUrl = `https://api.betabotz.eu.org/api/asupan/${kategori}?apikey=${apikey}`;
      const thumb = safeReadBuffer(fol[3] + 'bell.jpg');
      try {
        await cht.reply(`📥 Mengambil asupan *${kategori}*...`);
        await Exp.sendMessage(
          cht.id,
          {
            video: { url: videoUrl },
            caption: `🎥 *Asupan:* ${kategori}`,
            ...(thumb.length
              ? {
                  contextInfo: {
                    externalAdReply: {
                      title: `Asupan ${kategori}`,
                      body: 'Powered by starpit.my.id',
                      thumbnail: thumb,
                      mediaType: 1,
                      sourceUrl: videoUrl,
                    },
                  },
                }
              : {}),
          },
          { quoted: cht }
        );
      } catch {
        cht.reply('Gagal mengambil video. Coba lagi nanti.');
      }
    }
  );

  ev.on(
    {
      cmd: ['nagahari'],
      listmenu: ['nagahari'],
      tag: 'random',
      energy: 2,
      args: 'Contoh: .nagahari 14,05,2006',
    },
    async ({ args, cht }) => {
      const input = normalizeArgs(args);
      const [tanggal, bulan, tahun] = input.split(',').map((s) => s?.trim());
      if (!tanggal || !bulan || !tahun) {
        return cht.reply('Format salah! Contoh: *.nagahari 14,05,2006*');
      }
      try {
        const { data } = await axios.get(
          `https://api.betabotz.eu.org/api/primbon/nagahari?tanggal=${tanggal}&bulan=${bulan}&tahun=${tahun}&apikey=${apikey}`
        );
        if (!data?.status || !data.result?.status) {
          return cht.reply(`Data tidak ditemukan: ${data?.result?.message || ''}`);
        }
        const r = data.result.message;
        await cht.reply(
          `╭───〔 *RAHASIA NAGA HARI* 〕───╮\n📅 Tanggal: ${r.tgl_lahir}\n🧭 Arah Naga: ${r.arah_naga_hari}\n\n📝 ${r.catatan}`
        );
      } catch (err) {
        await cht.reply(`Terjadi kesalahan: ${err.message}`);
      }
    }
  );

  ev.on(
    {
      cmd: ['ramalanjodoh'],
      listmenu: ['ramalanjodoh'],
      tag: 'random',
      energy: 3,
      args: 'Contoh: .ramalanjodoh Andi,14,05,2004|Bunga,12,09,2005',
    },
    async ({ args, cht }) => {
      const input = normalizeArgs(args);
      if (!input.includes('|')) {
        return cht.reply('Contoh:\n*.ramalanjodoh Andi,14,05,2004|Bunga,12,09,2005*');
      }
      const [p1, p2] = input.split('|');
      const [nama1, tgl1, bln1, thn1] = p1.trim().split(',');
      const [nama2, tgl2, bln2, thn2] = p2.trim().split(',');
      if (!nama1 || !tgl1 || !bln1 || !thn1 || !nama2 || !tgl2 || !bln2 || !thn2) {
        return cht.reply('Format salah! Contoh: *.ramalanjodoh Andi,14,05,2004|Bunga,12,09,2005*');
      }
      try {
        const { data } = await axios.get(
          `https://api.betabotz.eu.org/api/primbon/ramalanjodoh?nama1=${encodeURIComponent(nama1)}&tanggal1=${tgl1}&bulan1=${bln1}&tahun1=${thn1}&nama2=${encodeURIComponent(nama2)}&tanggal2=${tgl2}&bulan2=${bln2}&tahun2=${thn2}&apikey=${apikey}`
        );
        if (!data?.status || !data.result?.status) return cht.reply('Data tidak ditemukan.');
        const r = data.result.message;
        await cht.reply(
          `*RAMALAN JODOH*\n\n• ${r.nama_anda.nama} (${r.nama_anda.tgl_lahir})\n• ${r.nama_pasangan.nama} (${r.nama_pasangan.tgl_lahir})\n\n📝 ${r.result}`
        );
      } catch (err) {
        await cht.reply(`Error: ${err.message}`);
      }
    }
  );

  ev.on(
    {
      cmd: ['asupantiktok'],
      listmenu: ['asupantiktok'],
      tag: 'random',
      energy: 10,
    },
    async ({ args, cht }) => {
      const usernames = ['natajadeh', 'aletaanovianda', 'cindyanastt', 'nadineabgail', 'nathasyaest'];
      const query = normalizeArgs(args).split(/\s+/)[0] || usernames[Math.floor(Math.random() * usernames.length)];
      try {
        await cht.reply(`📥 Mengambil video TikTok dari *@${query}*...`);
        const res = await axios.get(`https://api.betabotz.eu.org/api/asupan/tiktok?query=${encodeURIComponent(query)}&apikey=${apikey}`);
        const video = res.data?.result?.data?.[0];
        if (!video?.play) return cht.reply('Video tidak ditemukan untuk username tersebut.');
        const author = video.author || {};
        await Exp.sendMessage(
          cht.id,
          {
            video: { url: video.play },
            caption: `🎬 *TikTok*\n• Author: ${author.nickname || query}\n• Likes: ${video.digg_count}\n• Caption: ${video.title || '-'}`,
          },
          { quoted: cht }
        );
      } catch {
        cht.reply('Gagal mengambil video TikTok.');
      }
    }
  );

  ev.on(
    {
      cmd: ['arahrejeki'],
      listmenu: ['arahrejeki'],
      tag: 'random',
      args: 'Contoh: .arahrejeki 14,05,2006',
    },
    async ({ args, cht }) => {
      const text = normalizeArgs(args);
      const [tanggal, bulan, tahun] = text.split(',').map((s) => s?.trim());
      if (!tanggal || !bulan || !tahun) return cht.reply('Contoh: *.arahrejeki 14,05,2006*');
      try {
        const { data } = await axios.get(
          `https://api.betabotz.eu.org/api/primbon/arahrejeki?tanggal=${tanggal}&bulan=${bulan}&tahun=${tahun}&apikey=${apikey}`
        );
        const msg = data?.result?.message;
        if (!data?.status || !msg) return cht.reply('Data tidak ditemukan.');
        await cht.reply(
          `*ARAH REZEKI*\n📅 Hari Lahir: ${msg.hari_lahir}\n🗓️ Tanggal: ${msg.tgl_lahir}\n🧭 Arah: ${msg.arah_rejeki}\n\n📝 ${msg.catatan}`
        );
      } catch {
        cht.reply('Terjadi kesalahan saat mengambil data.');
      }
    }
  );

  ev.on(
    {
      cmd: ['artinama'],
      listmenu: ['artinama'],
      tag: 'random',
      args: 'Contoh: .artinama Budi',
    },
    async ({ args, cht }) => {
      const nama = normalizeArgs(args);
      if (!nama) return cht.reply('Masukkan nama!\nContoh: *.artinama Budi*');
      try {
        const { data } = await axios.get(
          `https://api.betabotz.eu.org/api/primbon/artinama?nama=${encodeURIComponent(nama)}&apikey=${apikey}`
        );
        if (!data?.status || !data?.result?.status) {
          return cht.reply(data?.result?.message || 'Nama tidak ditemukan.');
        }
        const msg = data.result.message;
        await cht.reply(`╭───〔 *ARTI NAMA* 〕───╮\n📛 Nama: *${msg.nama}*\n\n📖 *Arti:*\n${msg.arti}\n\n_Powered by starpit.my.id_`);
      } catch {
        cht.reply('Terjadi kesalahan saat menafsir nama.');
      }
    }
  );

  ev.on(
    {
      cmd: ['harisangar'],
      listmenu: ['harisangar'],
      tag: 'random',
      energy: 3,
      args: 'Contoh: .harisangar 14,05,2006',
    },
    async ({ args, cht }) => {
      const input = normalizeArgs(args);
      const [tanggal, bulan, tahun] = input.split(',').map((s) => s?.trim());
      if (!tanggal || !bulan || !tahun) return cht.reply('Contoh: *.harisangar 14,05,2006*');
      try {
        const { data } = await axios.get(
          `https://api.betabotz.eu.org/api/primbon/harisangar?tanggal=${tanggal}&bulan=${bulan}&tahun=${tahun}&apikey=${apikey}`
        );
        if (!data?.status || !data.result?.status) return cht.reply('Data tidak ditemukan.');
        const hasil = data.result.message;
        await cht.reply(
          `*HARI SANGAR*\n📅 Tanggal: ${hasil.tgl_lahir}\n📍 Hasil: ${hasil.result}\n\n📖 ${hasil.info}\n📝 ${hasil.catatan}`
        );
      } catch (err) {
        await cht.reply(`Gagal mengambil data hari sangar: ${err.message}`);
      }
    }
  );
}
