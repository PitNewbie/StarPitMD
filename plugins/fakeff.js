import fs from 'fs';
import { createCanvas, loadImage, registerFont } from 'canvas';

const fontPath = './toolkit/yuuki/TeutonNormal.otf';
let fontLoaded = false;
if (fs.existsSync(fontPath)) {
  try {
    registerFont(fontPath, { family: 'TeutonNormal' });
    fontLoaded = true;
  } catch {
    fontLoaded = false;
  }
}

export default async function on({ Exp, ev }) {
  ev.on(
    {
      cmd: ['lobbyff', 'lobyff', 'lobbyffmax', 'lobyffmax', 'fakeff', 'fakeffmax'],
      listmenu: ['fakeff', 'fakeffmax'],
      tag: 'maker',
      args: 'Contoh: .fakeff StarpitPro|5\natau: .fakeff StarpitPro',
    },
    async ({ cht }) => {
      const q = cht.q?.trim();
      if (!q) {
        return cht.reply(
          'Format salah!\n\nContoh:\n• *.fakeff NamaKamu|3* (pilih background #3)\n• *.fakeff NamaKamu* (acak otomatis)'
        );
      }

      const [nicknameRaw, nomorRaw] = q.split('|');
      const nickname = nicknameRaw?.trim();
      if (!nickname) return cht.reply('Nama tidak boleh kosong!\nContoh: *.fakeff NamaKamu|3*');

      const backgrounds = [
        'https://c.termai.cc/i139/c3AE.png', 'https://c.termai.cc/i190/1Bl.png',
        'https://c.termai.cc/i127/BGpc9R.png', 'https://c.termai.cc/i111/PiZ7.png',
        'https://c.termai.cc/i139/r9kbes.png', 'https://c.termai.cc/i102/Sg6Y.png',
        'https://c.termai.cc/i101/08JOs0.png', 'https://c.termai.cc/i166/AYfQRT.png',
        'https://c.termai.cc/i120/pJoap1K.png', 'https://c.termai.cc/i176/6ZBF.png',
        'https://c.termai.cc/i104/IMs.png', 'https://c.termai.cc/i102/LKC.png',
        'https://c.termai.cc/i152/UQsC.png', 'https://c.termai.cc/i164/owW1J.png',
        'https://c.termai.cc/i180/bPl01wI.png', 'https://c.termai.cc/i187/qEz.png',
        'https://c.termai.cc/i169/iYMybl.png', 'https://c.termai.cc/i149/8n6.png',
        'https://c.termai.cc/i193/vp6.png', 'https://c.termai.cc/i106/9RvfDi.png',
        'https://c.termai.cc/i144/cOYfeO.png', 'https://c.termai.cc/i164/09Fl.png',
        'https://c.termai.cc/i170/6Vp6Qja.png', 'https://c.termai.cc/i177/nMwo.png',
        'https://c.termai.cc/i149/cvx1wmH.png', 'https://c.termai.cc/i173/n9YxdU.png',
        'https://c.termai.cc/i113/8wiCPNx.png', 'https://c.termai.cc/i155/yBerT.png',
        'https://c.termai.cc/i136/pHN5eK.png', 'https://c.termai.cc/i144/DXA.png',
      ];

      const max = backgrounds.length;
      let index = 0;

      if (typeof nomorRaw === 'undefined' || nomorRaw.trim().toLowerCase() === 'rand' || nomorRaw.trim().toLowerCase() === 'random') {
        index = Math.floor(Math.random() * max);
      } else {
        const nomor = parseInt(nomorRaw.trim(), 10);
        if (isNaN(nomor) || nomor < 1 || nomor > max) {
          return cht.reply(`Nomor background tidak valid (1-${max}).\nContoh: *.fakeff ${nickname}|3*`);
        }
        index = nomor - 1;
      }

      try {
        await cht.reply('Membuat Fake Free Fire Lobby...');
        const bg = await loadImage(backgrounds[index]);
        const canvas = createCanvas(bg.width, bg.height);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);
        ctx.font = fontLoaded ? 'bold 50px "TeutonNormal"' : 'bold 50px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffb300';
        ctx.fillText(nickname, 582, canvas.height - 378);
        ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.lineWidth = 2;
        ctx.strokeText(nickname, 582, canvas.height - 378);

        await Exp.sendMessage(
          cht.id,
          {
            image: canvas.toBuffer(),
            caption: `✅ *Fake Free Fire Lobby*\n• Nama: ${nickname}\n• Background: #${index + 1}/${max}`,
          },
          { quoted: cht }
        );
      } catch (err) {
        console.error('[LOBBYFF ERROR]', err);
        cht.reply(`Gagal membuat Lobby FF: ${err.message}`);
      }
    }
  );
}
