import axios from 'axios';
import FormData from 'form-data';

export default async function on({ Exp, ev }) {
  ev.on(
    {
      cmd: ['hd', 'remini', 'enhance'],
      listmenu: ['hd'],
      tag: 'tools',
      energy: 25,
      media: { type: ['image'] },
    },
    async ({ cht, media }) => {
      const _key = global.keys?.[cht.sender];
      try {
        await cht.edit('⏳ Memproses peningkatan kualitas gambar (HD)...', _key);
        const form = new FormData();
        form.append('method', '1');
        form.append('is_pro_version', 'false');
        form.append('is_enhancing_more', 'false');
        form.append('max_image_size', 'high');
        form.append('file', media, `img_${Date.now()}.jpg`);

        const { data } = await axios.post('https://ihancer.com/api/enhance', form, {
          headers: {
            ...form.getHeaders(),
            'accept-encoding': 'gzip',
            host: 'ihancer.com',
            'user-agent': 'Dart/3.5 (dart:io)',
          },
          responseType: 'arraybuffer',
          timeout: 30000,
        });

        await Exp.sendMessage(
          cht.id,
          { image: Buffer.from(data), caption: '✅ Gambar berhasil ditingkatkan (HD)' },
          { quoted: cht }
        );
      } catch (err) {
        cht.reply(`Gagal memproses HD: ${err.message}`);
      }
    }
  );
}
