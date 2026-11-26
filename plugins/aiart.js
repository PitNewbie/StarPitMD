import { normalizeArgs, sleep } from '../lib/helpers.js';

const { tmpFiles } = await (fol[0] + 'tmpfiles.js').r();

const faaEndpoints = {
  toanime: 'toanime',
  tobabi: 'tobabi',
  toblonde: 'toblonde',
  tobotak: 'tobotak',
  tobrewok: 'tobrewok',
  tochibi: 'tochibi',
  todpr: 'todpr',
  todubai: 'todubai',
  tofigur: 'tofigura',
  toghibli: 'toghibli',
  tohijab: 'tohijab',
  tojapanese: 'tojapanese',
  tojepang: 'tojepang',
  tokacamata: 'tokacamata',
  tokamboja: 'tokamboja',
  tolego: 'tolego',
  toliquor: 'toliquor',
  tomaid: 'tomaid',
  tomaya: 'tomaya',
  tomekah: 'tomekah',
  tomirror: 'tomirror',
  tomoai: 'tomoai',
  tomonyet: 'tomonyet',
  topacar: 'topacar',
  topeci: 'topeci',
  topiramida: 'topiramida',
  topolaroid: 'topolaroid',
  topunk: 'topunk',
  toputih: 'toputih',
  toreal: 'toreal',
  toroblox: 'toroblox',
  toroh: 'toroh',
  tosad: 'tosad',
  tosatan: 'tosatan',
  tosdmtinggi: 'tosdmtinggi',
  tosingapura: 'tosingapura',
  tostreetwear: 'tostreetwear',
  totato: 'totato',
  totrain: 'totrain',
  totua: 'totua',
  toturky: 'toturky',
  tounderground: 'tounderground',
  toviking: 'toviking',
  tovintage: 'tovintage',
  tozombie: 'tozombie',
};

export default async function on({ Exp, ev }) {
  const infos = Data.infos;

  for (const cmd of Object.keys(faaEndpoints)) {
    ev.on(
      {
        cmd: [cmd],
        listmenu: [cmd],
        tag: 'art',
        media: { type: ['image'], save: false },
        energy: 22,
      },
      async ({ cht, media }) => {
        const { id, sender } = cht;
        try {
          const _key = global.keys?.[sender];
          await cht.edit(infos.messages.wait, _key, true);

          const minimized = await Exp.func.minimizeImage(media);
          const url = await tmpFiles(minimized);
          await sleep(1200);

          const res = await fetch(
            `https://api-faa.my.id/faa/${faaEndpoints[cmd]}?url=${encodeURIComponent(url)}`
          );
          if (!res.ok) {
            return cht.reply(`HTTP Error: ${res.status} - ${res.statusText}`);
          }

          const contentType = res.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            const data = await res.json();
            if (!data.status) {
              return cht.reply(data?.message || 'API gagal memproses gambar.');
            }
            const imageUrl = data.result || data.url || data.image;
            if (!imageUrl) {
              return cht.reply('Respon API tidak menyertakan URL gambar.');
            }
            await Exp.sendMessage(id, { image: { url: imageUrl } }, { quoted: cht });
          } else if (contentType.startsWith('image/')) {
            const buffer = Buffer.from(await res.arrayBuffer());
            if (!buffer || buffer.length < 10) {
              return cht.reply('Gambar dari API kosong atau rusak.');
            }
            await Exp.sendMessage(id, { image: buffer }, { quoted: cht });
          } else {
            return cht.reply('API mengirim respon yang tidak dikenali.');
          }
        } catch (e) {
          console.error('FAA ERROR:', e);
          cht.reply(`Gagal memproses ${cmd}: ${e.message}`);
        }
      }
    );
  }
}
