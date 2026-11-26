import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { DATA_DIR } from '../lib/store.js';
import { normalizeArgs } from '../lib/helpers.js';
import { checkLimit, useLimit, getLimitInfo } from '../lib/limit.js';

const dbPath = path.join(DATA_DIR, 'inq.json');

const API_KEYS = [
  process.env.INQUIRY_API_KEY || 'e0c8287afad1bc7b187b73b0019d0afeaedde9f0936669e1c18b14df7d8f6c19',
];

let keyIndex = 0;
function getNextKey() {
  const key = API_KEYS[keyIndex];
  keyIndex = (keyIndex + 1) % API_KEYS.length;
  return key;
}

function readDb() {
  try {
    if (!fs.existsSync(dbPath)) fs.writeFileSync(dbPath, '{}', 'utf-8');
    return JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
  } catch {
    return {};
  }
}

function writeDb(data) {
  try {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf-8');
  } catch {
    // ignore
  }
}

export default async function on({ ev }) {
  const infos = Data.infos;

  ev.on(
    {
      cmd: ['inquiry', 'inq'],
      listmenu: ['inquiry'],
      tag: 'tools',
      args: 'Masukkan link channel dan emoji react!\nContoh: .inquiry https://whatsapp.com/channel/xxx/123 😂,♥️',
      isGroup: true,
      energy: 10,
    },
    async ({ cht, args }) => {
      const _key = global.keys?.[cht.sender];
      try {
        const limitCheck = checkLimit(cht.sender);
        if (!limitCheck.allowed) return cht.reply(limitCheck.message);

        const raw = normalizeArgs(args);
        if (!raw) {
          return cht.reply('*Contoh:* .inquiry https://whatsapp.com/channel/xxx/123 😭,😍');
        }

        const [post_link, ...reactsArray] = raw.split(/\s+/);
        const reacts = reactsArray.join(' ').trim();
        const reactionList = reacts.split(',').map((r) => r.trim()).filter(Boolean);

        if (!post_link || !post_link.startsWith('http')) return cht.reply('Link channel tidak valid.');
        if (reactionList.length === 0) return cht.reply('Emoji react tidak boleh kosong.');

        const url = 'https://foreign-marna-sithaunarathnapromax-9a005c2e.koyeb.app/api/channel/react-to-post';
        await cht.edit(infos.messages.wait, _key);

        let success = false;
        let lastError = '';
        for (let i = 0; i < API_KEYS.length; i++) {
          const apiKey = getNextKey();
          try {
            await axios.post(
              url,
              { apiKey, post_link, reacts: reactionList },
              { headers: { Authorization: `Bearer ${apiKey}` }, timeout: 15000 }
            );
            success = true;
            break;
          } catch (err) {
            lastError = err.message;
          }
        }

        if (!success) throw new Error(lastError || 'Gagal mengirim reaksi');

        useLimit(cht.sender);
        const db = readDb();
        if (!Array.isArray(db.history)) db.history = [];
        db.history.push({ user: cht.sender, post_link, reacts: reactionList, timestamp: Date.now() });
        writeDb(db);

        const info = getLimitInfo(cht.sender);
        await cht.edit(
          `*Reaction Berhasil!*\n• React: ${reactionList.join(', ')}\n• Limit tersisa: ${info.remaining}/${info.max}`,
          _key
        );

        setTimeout(() => cht.delete(cht.key).catch(() => {}), 1000);
      } catch (err) {
        await cht.reply(`*Error:* ${err.message}`);
      }
    }
  );
}
