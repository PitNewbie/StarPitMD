import { normalizeArgs } from '../lib/helpers.js';

const readMore = String.fromCharCode(8206).repeat(4001);

export default async function on({ ev }) {
  const infos = Data.infos;

  ev.on(
    {
      cmd: ['readmore'],
      listmenu: ['readmore'],
      tag: 'tools',
      args: 'Gunakan format: text1|text2\nContoh: .readmore aku sayang|KAMU',
      energy: 0,
    },
    async ({ cht, args }) => {
      const raw = normalizeArgs(args);
      if (!raw || !raw.includes('|')) {
        return cht.reply('Gunakan format: *.readmore text1|text2*\nContoh: *.readmore aku sayang|KAMU*');
      }
      const pipeIndex = raw.indexOf('|');
      const left = raw.substring(0, pipeIndex).trim();
      const right = raw.substring(pipeIndex + 1).trim();
      await cht.reply(left + readMore + right);
    }
  );

  ev.on(
    {
      cmd: ['tiny', 'tinyurl'],
      listmenu: ['tinyurl'],
      tag: 'tools',
      args: 'Masukkan link yang ingin diperpendek!\nContoh: .tiny https://starpit.my.id',
      energy: 15,
    },
    async ({ cht, args }) => {
      try {
        let url = normalizeArgs(args) || cht.q?.trim() || '';
        if (!url) return cht.reply('Masukkan link!\nContoh: *.tiny https://starpit.my.id*');
        if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
        if (!url.includes('.')) return cht.reply('Link tidak valid!');

        await cht.edit(infos.messages.wait, global.keys?.[cht.sender]);
        const response = await fetch(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}`);
        const shortUrl = (await response.text()).trim();
        if (!shortUrl.startsWith('https://tinyurl.com')) {
          return cht.reply('Gagal memperpendek URL.');
        }
        await cht.reply(`🔗 *Shortlink:* ${shortUrl}`);
      } catch (e) {
        cht.reply(`Gagal: ${e.message}`);
      }
    }
  );
}
