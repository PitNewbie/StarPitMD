import axios from 'axios';
import sharp from 'sharp';
import { getConfig } from '../lib/store.js';
import { normalizeArgs, sleep } from '../lib/helpers.js';

const exif = await (fol[0] + 'exif.js').r();
const { writeExifImg } = exif;

const API_BASE = 'https://api.fstik.app';
const HEADERS = {
  'content-type': 'application/json',
  origin: 'https://webapp.fstik.app',
  referer: 'https://webapp.fstik.app/',
  'user-agent': 'NB Android/1.0.0',
};

async function getStickerSetByName(name) {
  const res = await axios.post(`${API_BASE}/getStickerSetByName`, { name, user_token: null }, { headers: HEADERS, timeout: 15000 });
  const set = res.data?.result;
  if (!set) return { success: false, result: { error: `Sticker set "${name}" tidak ditemukan.` } };
  return {
    success: true,
    result: {
      ...set,
      stickerCount: set.stickers?.length || 0,
      stickers: set.stickers?.map((s, i) => {
        const thumbId = s.thumb?.file_id ?? s.thumb?.fileid;
        return { index: i + 1, image_url: thumbId ? `${API_BASE}/file/${thumbId}/sticker.webp` : null };
      }),
    },
  };
}

async function searchStickerSet({ query = '', skip = 0, limit = 10, type = '', kind = 'regular' }) {
  const res = await axios.post(`${API_BASE}/searchStickerSet`, { query, skip, limit, type, kind, user_token: null }, { headers: HEADERS, timeout: 15000 });
  const sets = res.data?.result?.stickerSets;
  if (!sets?.length) return { success: false, result: { error: 'Sticker set tidak ditemukan.' } };
  return {
    success: true,
    result: sets.map((set) => ({
      ...set,
      stickerCount: set.stickers?.length || 0,
      stickers: set.stickers?.map((s, j) => {
        const thumbId = s.thumb?.file_id ?? s.thumb?.fileid;
        return { index: j + 1, image_url: thumbId ? `${API_BASE}/file/${thumbId}/sticker.webp` : null };
      }),
    })),
  };
}

export default async function on({ Exp, ev }) {
  const { func } = Exp;

  ev.on(
    {
      cmd: ['fstick', 'fstik'],
      listmenu: ['fstick'],
      tag: 'sticker',
      energy: 25,
      args: 'Masukkan nama atau link stiker Telegram!\nContoh:\n.fstick doraemon\n.fstick https://t.me/addstickers/memekocak',
    },
    async ({ args, cht }) => {
      try {
        const query = normalizeArgs(args);
        if (!query) return cht.reply('Masukkan nama atau link sticker Telegram!');

        let result;
        if (query.startsWith('https://t.me/addstickers/')) {
          const name = query.split('/addstickers/')[1]?.trim();
          result = await getStickerSetByName(name);
        } else {
          result = await searchStickerSet({ query });
        }

        if (!result.success) return cht.reply(result.result.error || 'Gagal mengambil data stiker.');

        const set = Array.isArray(result.result) ? result.result[0] : result.result;
        const caption = `*INFO STICKER SET*\n• Nama: ${set.title}\n• Jumlah: ${set.stickerCount}\n• Link: https://t.me/addstickers/${set.name}`;
        await cht.reply(caption);
        await sleep(1000);

        const packname = getConfig().packname || 'StarpitBot MD · starpit.my.id';
        const sample = (set.stickers || []).filter((s) => s.image_url).slice(0, 8);
        for (const s of sample) {
          try {
            const media = await func.getBuffer(s.image_url);
            const hasil = await writeExifImg(media, { packname });
            await Exp.sendMessage(cht.id, { sticker: { url: hasil } }, { quoted: cht });
            await sleep(800);
          } catch {
            // continue on single sticker failure
          }
        }
      } catch (e) {
        cht.reply(`Gagal mencari stiker: ${e.message}`);
      }
    }
  );

  ev.on(
    {
      cmd: ['stic'],
      tag: 'sticker',
      listmenu: ['stic paimon', 'stic random'],
      desc: 'Kirim stiker gambar (contoh: .stic paimon)',
      energy: 20,
      args: 'Contoh: .stic paimon',
    },
    async ({ cht, args }) => {
      try {
        const q = normalizeArgs(args) || cht.q;
        if (!q) return cht.reply('Masukkan nama stiker!\nContoh: *.stic paimon*');
        const cmd = q.toLowerCase().trim().replace(/\s+/g, '');
        const apikey = process.env.BETABOTZ_APIKEY || 'gara';
        const url = `https://api.betabotz.eu.org/api/sticker/${cmd}?apikey=${apikey}`;
        const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 15000 });
        const contentType = res.headers['content-type'] || '';
        if (!contentType.includes('image')) return cht.reply(`Format stiker "${cmd}" tidak didukung.`);

        const packname = getConfig().packname || 'StarpitBot MD · starpit.my.id';
        const resized = await sharp(res.data).resize(512, 512, { fit: 'cover' }).toBuffer();
        const sticker = await writeExifImg(resized, { packname });
        await Exp.sendMessage(cht.id, { sticker: { url: sticker } }, { quoted: cht });
      } catch (e) {
        cht.reply(`Gagal mengambil sticker "${cht.q}": ${e.message}`);
      }
    }
  );
}
