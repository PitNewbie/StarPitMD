import { normalizeArgs, safeReadBuffer } from '../lib/helpers.js';

const validCategories = [
  'cosplay', 'aesthetic', 'cyberspace', 'mountain', 'programing', 'gaming',
  'teknologi', 'katakata', 'pubg', 'hacker', 'wallhp', 'wallhp2',
  'mobil', 'motor', 'boneka-chucky', 'anjing', 'kucing', 'cogan', 'cogan2',
  'cecan', 'cecan2', 'kartun', 'kpop', 'justina',
];

const listmenu = validCategories.map((c) => `image ${c}`);
const cmdname = ['image', ...validCategories.map((c) => `image${c.replace(/[^a-z0-9]/gi, '').toLowerCase()}`)];

export default async function on({ Exp, ev }) {
  ev.on(
    {
      cmd: cmdname,
      listmenu,
      tag: 'image',
      args: 'Contoh: .image cosplay',
      energy: 25,
    },
    async ({ cht, args }) => {
      let input = normalizeArgs(args).toLowerCase();
      if (!input && cht.cmd?.startsWith('image') && cht.cmd.length > 5) {
        input = cht.cmd.slice(5).toLowerCase();
      }

      const matched = validCategories.find(
        (c) => c.replace(/[^a-z0-9]/gi, '') === input.replace(/[^a-z0-9]/gi, '')
      );

      if (!input || !matched) {
        return cht.reply(
          `Kategori *${input || 'kosong'}* tidak tersedia!\n\nGunakan salah satu dari:\n${validCategories
            .map((c) => `• ${c}`)
            .join('\n')}`
        );
      }

      const apikey = process.env.BETABOTZ_APIKEY || 'gara';
      const url = `https://api.betabotz.eu.org/api/wallpaper/${matched}?apikey=${apikey}`;
      const thumb = safeReadBuffer(fol[3] + 'bell.jpg');

      try {
        await cht.reply(`Mengambil gambar *${matched}*...`);
        await Exp.sendMessage(
          cht.id,
          {
            image: { url },
            caption: `*Image: ${matched}*`,
            ...(thumb.length
              ? {
                  contextInfo: {
                    externalAdReply: {
                      title: `Image: ${matched}`,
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
        console.error(`Gagal mengambil image kategori ${matched}:`, e);
        cht.reply(`Gagal mengambil gambar *${matched}*. Coba lagi nanti.`);
      }
    }
  );
}
