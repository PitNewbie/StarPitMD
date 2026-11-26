import { normalizeArgs, safeReadBuffer } from '../lib/helpers.js';

const templateMap = {
  ytgoldbutton: { name: 'YouTube Gold Button', endpoint: 'ytgoldbutton' },
  ytsilverbutton: { name: 'YouTube Silver Button', endpoint: 'ytsilverbutton' },
  iggoldbutton: { name: 'Instagram Gold Button', endpoint: 'iggoldbutton' },
  igsilverbutton: { name: 'Instagram Silver Button', endpoint: 'igsilverbutton' },
  fbgoldbutton: { name: 'Facebook Gold Button', endpoint: 'fbgoldbutton' },
  fbsilverbutton: { name: 'Facebook Silver Button', endpoint: 'fbsilverbutton' },
  twtgoldbutton: { name: 'Twitter Gold Button', endpoint: 'twtgoldbutton' },
  twtsilverbutton: { name: 'Twitter Silver Button', endpoint: 'twtsilverbutton' },
  glasses: { name: 'Glasses', endpoint: 'glasses' },
  blackpink: { name: 'Blackpink', endpoint: 'blackpink' },
  blackpink2: { name: 'Blackpink 2', endpoint: 'blackpink2' },
  coverpubg: { name: 'Coverpubg', endpoint: 'coverpubg' },
  greenbrush: { name: 'Green Brush', endpoint: 'greenbrush' },
  eraser: { name: 'Eraser', endpoint: 'eraser' },
  dragonfire: { name: 'Dragon Fire', endpoint: 'dragonfire' },
  incandescent: { name: 'Incandescent', endpoint: 'incandescent' },
  typography2: { name: 'Typography 2', endpoint: 'typography2' },
  letters: { name: 'Letters', endpoint: 'letters' },
  cloth: { name: 'Cloth', endpoint: 'cloth' },
  grafitti: { name: 'Grafitti', endpoint: 'grafitti' },
  blueneon: { name: 'Blue Neon', endpoint: 'blueneon' },
  nightstars: { name: 'Night Stars', endpoint: 'nightstars' },
  cloud: { name: 'Cloud', endpoint: 'cloud' },
  papercut: { name: 'Papercut', endpoint: 'papercut' },
  horor: { name: 'Horor', endpoint: 'horor' },
  sunlight: { name: 'Sunlight', endpoint: 'sunlight' },
  galaxy: { name: 'Galaxy', endpoint: 'galaxy' },
  television: { name: 'Television', endpoint: 'televisi' },
  typography: { name: 'Typography', endpoint: 'typography' },
  pigcute: { name: 'Pig Cute', endpoint: 'pig' },
};

export default async function on({ Exp, ev }) {
  Object.entries(templateMap).forEach(([cmdName, { name, endpoint }]) => {
    ev.on(
      {
        cmd: [cmdName],
        listmenu: [cmdName],
        tag: 'ephoto',
        energy: 15,
      },
      async ({ cht, args }) => {
        const textInput = normalizeArgs(args);
        if (!textInput) {
          return cht.reply(`Masukkan teks setelah perintah!\nContoh: *.${cmdName} StarpitBot*`);
        }

        const apikey = process.env.BETABOTZ_APIKEY || 'gara';
        const url = `https://api.betabotz.eu.org/api/ephoto/${endpoint}?text=${encodeURIComponent(textInput)}&apikey=${apikey}`;
        const thumb = safeReadBuffer(fol[3] + 'bell.jpg');

        try {
          await cht.reply(`Memproses *${name}* untuk teks: ${textInput}...`);
          await Exp.sendMessage(
            cht.id,
            {
              image: { url },
              caption: `*${name}*\nTeks: ${textInput}`,
              ...(thumb.length
                ? {
                    contextInfo: {
                      externalAdReply: {
                        title: `Template: ${name}`,
                        body: 'Powered by starpit.my.id',
                        thumbnail: thumb,
                        mediaType: 1,
                        sourceUrl: url,
                      },
                    },
                  }
                : {}),
            },
            { quoted: cht }
          );
        } catch (e) {
          console.error(`Gagal menampilkan ${name}:`, e);
          cht.reply(`Gagal membuat gambar *${name}*. Coba lagi nanti.`);
        }
      }
    );
  });

  ev.on(
    {
      cmd: ['duotext', 'logoduo'],
      listmenu: ['duotext'],
      tag: 'ephoto',
      energy: 20,
    },
    async ({ args, cht }) => {
      const raw = normalizeArgs(args);
      if (!raw.includes('|')) {
        return cht.reply('Contoh penggunaan: *.duotext Teks1|Teks2*');
      }
      const [text1, text2] = raw.split('|').map((a) => a.trim());
      if (!text1 || !text2) {
        return cht.reply('Kedua teks tidak boleh kosong!\nContoh: *.duotext Starpit|Bot*');
      }

      try {
        const apiUrl = `https://apikey.sazxofficial.web.id/api/imagecreator/pornhub?text1=${encodeURIComponent(text1)}&text2=${encodeURIComponent(text2)}`;
        const res = await fetch(apiUrl);
        const json = await res.json();
        if (!json.status || !json.result) return cht.reply('Gagal mengambil gambar dari API.');

        await Exp.sendMessage(
          cht.id,
          {
            image: { url: json.result },
            caption: `✅ *Duo Logo Maker*\n• Text 1: ${text1}\n• Text 2: ${text2}`,
          },
          { quoted: cht }
        );
      } catch {
        cht.reply('Terjadi kesalahan saat memproses permintaan.');
      }
    }
  );
}
