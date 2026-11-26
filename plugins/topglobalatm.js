import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { DATA_DIR } from '../lib/store.js';
import { getKasta, normalizeArgs } from '../lib/helpers.js';

const DB_PATH = path.join(DATA_DIR, 'panen.json');
const FREEDOM_THRESHOLD = BigInt('19999999998731810000');

function loadDB() {
  if (!fs.existsSync(DB_PATH)) fs.writeFileSync(DB_PATH, '{}');
  try {
    const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
    Object.values(db).forEach((u) => {
      u.uang = BigInt(u.uang || 0);
    });
    return db;
  } catch {
    return {};
  }
}

function formatSaldo(uang) {
  if (uang >= FREEDOM_THRESHOLD) return '∞ Infinity';
  const num = Number(uang);
  if (num >= 1e12) return `Rp ${(num / 1e12).toFixed(2)}T`;
  if (num >= 1e9) return `Rp ${(num / 1e9).toFixed(2)}B`;
  if (num >= 1e6) return `Rp ${(num / 1e6).toFixed(2)}M`;
  if (num >= 1e3) return `Rp ${(num / 1e3).toFixed(2)}K`;
  return `Rp ${num.toLocaleString('id-ID')}`;
}

export default async function on({ Exp, ev }) {
  const handler = async ({ cht, args }, isGlobal = false) => {
    const db = loadDB();
    const parsedLimit = parseInt(normalizeArgs(args), 10);
    const limit = Math.min(!isNaN(parsedLimit) && parsedLimit > 0 ? parsedLimit : 10, 30);
    const groupMembers =
      !isGlobal && cht.id?.endsWith('@g.us') && Array.isArray(Exp.groupMembers)
        ? Exp.groupMembers.map((m) => m.id)
        : null;

    const topUsers = Object.entries(db)
      .filter(([id]) => !groupMembers || groupMembers.includes(id))
      .map(([id, data]) => ({ id, uang: BigInt(data.uang || 0) }))
      .sort((a, b) => (a.uang > b.uang ? -1 : 1))
      .slice(0, limit);

    if (topUsers.length === 0) return cht.reply('Belum ada data saldo ATM.');

    const list = await Promise.all(
      topUsers.map(async (u, i) => {
        const name = (await Exp.func.getName(u.id)) || u.id.split('@')[0];
        const kasta = getKasta(u.uang);
        return {
          ranking: i + 1,
          nama: String(name).slice(0, 18),
          saldo: formatSaldo(u.uang),
          kasta: `${kasta.emoji} ${kasta.title}`,
        };
      })
    );

    const title = isGlobal ? 'TOP GLOBAL ATM' : 'TOP SALDO ATM';
    const textReply = [
      `╭───〔 *${title}* 〕───╮`,
      ...list.map((r) => `│ #${r.ranking} *${r.nama}* — ${r.saldo}\n│    ↳ ${r.kasta}`),
      `╰──────────────────────╯`,
      `_Powered by starpit.my.id_`,
    ].join('\n');

    try {
      const h = 160 + list.length * 56;
      const rowsSvg = list
        .map(
          (item, i) => `
          <rect x="30" y="${120 + i * 56}" width="740" height="46" rx="10" fill="#1e293b" stroke="#334155"/>
          <text x="55" y="${149 + i * 56}" fill="#34d399" font-family="sans-serif" font-size="18" font-weight="bold">#${item.ranking}</text>
          <text x="110" y="${149 + i * 56}" fill="#f8fafc" font-family="sans-serif" font-size="18">${item.nama.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>
          <text x="745" y="${149 + i * 56}" text-anchor="end" fill="#fbbf24" font-family="sans-serif" font-size="18" font-weight="bold">${item.saldo}</text>`
        )
        .join('');

      const svg = `<svg width="800" height="${h}" xmlns="http://www.w3.org/2000/svg">
        <rect width="800" height="${h}" fill="#0f172a"/>
        <text x="400" y="65" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="32" font-weight="bold">${title}</text>
        <text x="400" y="95" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="14">StarpitBot Economy · starpit.my.id</text>
        ${rowsSvg}
      </svg>`;

      const img = await sharp(Buffer.from(svg)).png().toBuffer();
      await Exp.sendMessage(cht.id, { image: img, caption: textReply }, { quoted: cht });
    } catch {
      await cht.reply(textReply);
    }
  };

  ev.on({ cmd: ['topatm', 'topuang', 'rangkingatm'], listmenu: ['topatm'], tag: 'rpg' }, (ctx) =>
    handler(ctx, false)
  );
  ev.on({ cmd: ['topglobalatm'], listmenu: ['topglobalatm'], tag: 'rpg' }, (ctx) => handler(ctx, true));
}
