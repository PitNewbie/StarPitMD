import axios from 'axios';
import FormData from 'form-data';
import { normalizeArgs, sleep } from '../lib/helpers.js';

const { tmpFiles } = await (fol[0] + 'tmpfiles.js').r();
const { GeminiImage } = await (fol[2] + 'gemini.js').r();

export default async function on({ Exp, ev }) {
  const infos = Data.infos;
  const { func } = Exp;

  const uploadToUguu = async (buffer, filename = 'upload.jpg') => {
    const form = new FormData();
    form.append('files[]', buffer, { filename });
    const response = await axios.post('https://uguu.se/upload.php', form, {
      headers: form.getHeaders(),
      timeout: 20000,
    });
    const uploadUrl = response.data?.files?.[0]?.url;
    if (!uploadUrl) throw new Error('Gagal mengunggah ke Uguu');
    return uploadUrl;
  };

  const makeAPIRequest = async (url, responseType = 'json') => {
    const config = responseType === 'buffer' ? { responseType: 'arraybuffer', timeout: 25000 } : { timeout: 25000 };
    const response = await axios.get(url, config);
    if (!response || response.status !== 200) {
      throw new Error(`API gagal (${response?.status || 'unknown'})`);
    }
    return responseType === 'buffer' ? Buffer.from(response.data) : response.data;
  };

  ev.on(
    {
      cmd: ['textimg', 'text2img'],
      listmenu: ['text2img'],
      tag: 'ai',
      args: 'Masukkan teks untuk dibuatkan gambar.\nContoh: .text2img kucing cyberpunk',
    },
    async ({ cht, args }) => {
      const query = normalizeArgs(args);
      if (!query) return cht.reply('Masukkan teks untuk dibuatkan gambar.\nContoh: .text2img kucing');

      try {
        await cht.reply(infos.messages.wait);
        const apikey = process.env.BETABOTZ_APIKEY || 'gara';
        const apiUrl = `https://api.betabotz.eu.org/api/maker/text2img?text=${encodeURIComponent(query)}&apikey=${apikey}`;
        const response = await fetch(apiUrl);
        if (!response.ok) throw new Error(`API status ${response.status}`);
        const buffer = Buffer.from(await response.arrayBuffer());
        await Exp.sendMessage(cht.id, {
          image: buffer,
          caption: `*Text to Image*\nPrompt: ${query}`,
        }, { quoted: cht });
      } catch (error) {
        cht.reply(`Gagal membuat gambar: ${error.message}`);
      }
    }
  );

  ev.on(
    {
      cmd: ['edit', 'imageedit'],
      listmenu: ['imageedit'],
      tag: 'ai',
      premium: true,
      args: 'Masukkan teks edit dan gambar.\nContoh: .imageedit Jadikan seperti anime',
      media: { type: ['image'], save: false },
    },
    async ({ cht, args, media }) => {
      const query = normalizeArgs(args);
      if (!query) return cht.reply('Masukkan teks edit.\nContoh: .imageedit Jadikan seperti anime');

      try {
        await cht.reply(infos.messages.wait);
        const url = await tmpFiles(await func.minimizeImage(media));
        const res = await fetch(
          `https://api-faa.my.id/faa/editfoto?url=${encodeURIComponent(url)}&prompt=${encodeURIComponent(query)}`
        );
        if (!res.ok) return cht.reply(`HTTP Error: ${res.status}`);

        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const data = await res.json();
          const imageUrl = data.result || data.url || data.image;
          if (!data.status || !imageUrl) return cht.reply(data?.message || 'API gagal memproses gambar.');
          await Exp.sendMessage(cht.id, { image: { url: imageUrl } }, { quoted: cht });
        } else if (contentType.startsWith('image/')) {
          const buffer = Buffer.from(await res.arrayBuffer());
          await Exp.sendMessage(cht.id, { image: buffer }, { quoted: cht });
        } else {
          cht.reply('API mengirim respon tidak dikenal.');
        }
      } catch (e) {
        cht.reply(`Error: ${e.message}`);
      }
    }
  );

  ev.on(
    {
      cmd: ['edit2', 'imageedit2'],
      listmenu: ['imageedit2'],
      tag: 'ai',
      args: 'Masukkan teks edit dan gambar.\nContoh: .imageedit2 Jadikan seperti anime',
      media: { type: ['image'] },
    },
    async ({ cht, args, media }) => {
      const query = normalizeArgs(args);
      if (!query) return cht.reply('Masukkan teks edit.\nContoh: .imageedit2 Jadikan seperti anime');
      try {
        await cht.reply(infos.messages.wait);
        const uploadedUrl = await uploadToUguu(media, `edit_${Date.now()}.jpg`);
        const apikey = process.env.BETABOTZ_APIKEY || 'gara';
        const { data } = await axios.post('https://api.betabotz.eu.org/api/maker/imgedit', {
          text: query,
          url: uploadedUrl,
          apikey,
        });
        if (!data?.result) throw new Error('Gagal menerima hasil edit gambar.');
        await Exp.sendMessage(cht.id, { image: { url: data.result } }, { quoted: cht });
      } catch (error) {
        cht.reply(`Gagal mengedit gambar: ${error.message}`);
      }
    }
  );

  // Fixed infinite loop (added tryng++) and deduplicated command conflicts with aiart.js
  ev.on(
    {
      cmd: ['toanime2', 'jadianime2', 'jadinyata', 'filters'],
      listmenu: ['toanime2', 'filters'],
      tag: 'art',
      energy: 50,
      media: { type: ['image'], save: false },
    },
    async ({ cht, media }) => {
      const _key = global.keys?.[cht.sender];
      let tryng = 0;
      let type = 'anime2d';

      if (cht.cmd === 'filters') {
        if (!cht.q) return cht.reply(infos.ai.filters);
        type = cht.q;
      } else if (cht.cmd === 'jadinyata') {
        type = 'anime2real';
      }

      let i = 0;
      await cht.edit(infos.messages.wait, _key, true);

      try {
        const minimized = await func.minimizeImage(media);
        const tph = await uploadToUguu(minimized, `anime2_${Date.now()}.jpg`);
        const ai = await fetch(
          `${api.xterm.url}/api/img2img/filters?action=${encodeURIComponent(type)}&url=${encodeURIComponent(tph)}&key=${encodeURIComponent(api.xterm.key)}`
        ).then((a) => a.json());

        if (!ai.status) return cht.reply(ai?.msg || 'API filter tidak tersedia.');

        while (tryng < 30) {
          tryng += 1;
          if (i >= Data.spinner.length) i = 0;
          const s = await fetch(`${api.xterm.url}/api/img2img/filters/batchProgress?id=${ai.id}`).then((a) => a.json());
          await cht.edit(`${Data.spinner[i++]} ${s?.progress || 'Memproses...'}`, _key, true);

          if (s.status == 3) {
            return Exp.sendMessage(cht.id, { image: { url: s.url } }, { quoted: cht });
          }
          if (s.status == 4) {
            return cht.reply(infos.ai.failTryImage);
          }
          await sleep(1200);
        }
        return cht.reply('Timeout memproses filter gambar.');
      } catch (e) {
        cht.reply(`Error: ${e.message}`);
      }
    }
  );

  ev.on(
    {
      cmd: ['animediff'],
      listmenu: ['animediff'],
      tag: 'ai',
      args: infos.ai.isPrompt,
      energy: 17,
    },
    async ({ cht }) => {
      const [text1, text2] = cht.q ? cht.q.split('|') : [];
      if (!text1) return cht.reply(infos.ai.isPrompt);
      await cht.edit(infos.messages.wait, global.keys?.[cht.sender]);
      await Exp.sendMessage(
        cht.id,
        {
          image: {
            url: `${api.xterm.url}/api/text2img/animediff?prompt=${encodeURIComponent(text1)}&key=${encodeURIComponent(api.xterm.key)}${text2 ? `&negative=${encodeURIComponent(text2)}` : ''}`,
          },
        },
        { quoted: cht }
      );
    }
  );

  ev.on(
    {
      cmd: ['dalle3'],
      listmenu: ['dalle3'],
      tag: 'art',
      args: infos.ai.isPrompt,
      energy: 17,
    },
    async ({ cht }) => {
      const [text1] = cht.q ? cht.q.split('|') : [];
      if (!text1) return cht.reply(infos.ai.isPrompt);
      await cht.edit(infos.messages.wait, global.keys?.[cht.sender]);
      await Exp.sendMessage(
        cht.id,
        {
          image: {
            url: `${api.xterm.url}/api/text2img/dalle3?prompt=${encodeURIComponent(text1)}&key=${encodeURIComponent(api.xterm.key)}`,
          },
        },
        { quoted: cht }
      );
    }
  );

  ev.on(
    {
      cmd: ['geminiimage', 'geminiimg'],
      listmenu: ['geminiimage'],
      tag: 'ai',
      energy: 20,
      args: infos.ai.isQuery,
      media: { type: ['image'] },
    },
    async ({ cht, media }) => {
      const res = await GeminiImage(await func.minimizeImage(media), cht.q);
      cht.reply(res);
    }
  );

  const bufferStyles = {
    tohitam: 'hitam',
    topixar: 'pixar',
    tocyberpunk: 'cyberpunk',
    todisney: 'disney',
    tovangogh: 'vangogh',
    topixelart: 'pixelart',
    tocomicbook: 'comicbook',
    tocartoon: 'cartoon',
  };

  Object.entries(bufferStyles).forEach(([cmdName, endpoint]) => {
    ev.on(
      {
        cmd: [cmdName],
        listmenu: [cmdName],
        tag: 'art',
        media: { type: ['image'] },
      },
      async ({ cht, media }) => {
        try {
          await cht.reply(infos.messages.wait);
          const uploadedUrl = await uploadToUguu(media, `${cmdName}_${Date.now()}.jpg`);
          const apikey = process.env.BETABOTZ_APIKEY || 'gara';
          const apiUrl = `https://api.betabotz.eu.org/api/maker/jadi${endpoint}?url=${encodeURIComponent(uploadedUrl)}&apikey=${apikey}`;
          const buffer = await makeAPIRequest(apiUrl, 'buffer');
          await Exp.sendMessage(cht.id, { image: buffer }, { quoted: cht });
        } catch (error) {
          cht.reply(`Gagal mengedit gambar ke ${endpoint}: ${error.message}`);
        }
      }
    );
  });

  ev.on(
    {
      cmd: ['togta'],
      listmenu: ['togta'],
      tag: 'art',
      media: { type: ['image'] },
    },
    async ({ cht, media }) => {
      try {
        await cht.reply(infos.messages.wait);
        const uploadedUrl = await uploadToUguu(media, `togta_${Date.now()}.jpg`);
        const apikey = process.env.BETABOTZ_APIKEY || 'gara';
        const response = await makeAPIRequest(
          `https://api.betabotz.eu.org/api/maker/jadigta?url=${encodeURIComponent(uploadedUrl)}&apikey=${apikey}`
        );
        const imageUrl = response?.result;
        if (!imageUrl || !/^https?:\/\//.test(imageUrl)) throw new Error('Gagal menerima URL gambar.');
        await Exp.sendMessage(cht.id, { image: { url: imageUrl } }, { quoted: cht });
      } catch (error) {
        cht.reply(`Gagal memproses gaya GTA: ${error.message}`);
      }
    }
  );

  ev.on(
    {
      cmd: ['to144p', 'burik', 'toburik'],
      listmenu: ['toburik'],
      tag: 'art',
      energy: 25,
      media: { type: ['image'] },
    },
    async ({ cht, media }) => {
      try {
        const sharp = (await import('sharp')).default;
        const output = await sharp(media).resize({ height: 144 }).jpeg({ quality: 30 }).toBuffer();
        await Exp.sendMessage(cht.id, { image: output }, { quoted: cht });
      } catch (e) {
        cht.reply(`Error: ${e.message}`);
      }
    }
  );
}
