import { createCanvas, loadImage } from 'canvas';
import moment from 'moment-timezone';

export default function on({ ev, Exp }) {
  ev.on(
    {
      cmd: ['iosstyle'],
      tag: 'tools',
      listmenu: ['iosstyle'],
      energy: 45,
      media: { type: ['image'] },
    },
    async ({ cht, media }) => {
      try {
        const templateURL = 'https://files.catbox.moe/4j4xaj.jpg';
        const template = await loadImage(templateURL);
        const image = await loadImage(media);

        const canvas = createCanvas(template.width, template.height);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(template, 0, 0);

        const bubbleX = 36;
        const bubbleY = 363;
        const bubbleW = 616;
        const bubbleH = 860;
        const radius = 21;

        const imgRatio = image.width / image.height;
        const bubbleRatio = bubbleW / bubbleH;
        const drawH = imgRatio > bubbleRatio ? bubbleH : bubbleW / imgRatio;
        const drawW = imgRatio > bubbleRatio ? drawH * imgRatio : bubbleW;
        const offsetX = bubbleX - (drawW - bubbleW) / 2;
        const offsetY = bubbleY - (drawH - bubbleH) / 2;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(bubbleX + radius, bubbleY);
        ctx.lineTo(bubbleX + bubbleW - radius, bubbleY);
        ctx.quadraticCurveTo(bubbleX + bubbleW, bubbleY, bubbleX + bubbleW, bubbleY + radius);
        ctx.lineTo(bubbleX + bubbleW, bubbleY + bubbleH - radius);
        ctx.quadraticCurveTo(bubbleX + bubbleW, bubbleY + bubbleH, bubbleX + bubbleW - radius, bubbleY + bubbleH);
        ctx.lineTo(bubbleX + radius, bubbleY + bubbleH);
        ctx.quadraticCurveTo(bubbleX, bubbleY + bubbleH, bubbleX, bubbleY + bubbleH - radius);
        ctx.lineTo(bubbleX, bubbleY + radius);
        ctx.quadraticCurveTo(bubbleX, bubbleY, bubbleX + radius, bubbleY);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(image, offsetX, offsetY, drawW, drawH);
        ctx.restore();

        const tsNum = Number(cht.msgTimestamp);
        const timestamp = !isNaN(tsNum) && tsNum > 0 ? tsNum * 1000 : Date.now();
        const waktu = moment(timestamp).tz('Asia/Jakarta').format('HH.mm');

        ctx.font = '25px sans-serif';
        ctx.fillStyle = 'white';
        ctx.textAlign = 'right';
        ctx.shadowColor = 'rgba(0,0,0,0.4)';
        ctx.shadowBlur = 3;
        ctx.fillText(waktu, bubbleX + bubbleW - 20, bubbleY + bubbleH - 30);

        await Exp.sendMessage(
          cht.id,
          { image: canvas.toBuffer(), caption: '✅ Gaya iOS telah diterapkan.' },
          { quoted: cht }
        );
      } catch (err) {
        console.error('[IOSSTYLE ERROR]', err);
        cht.reply(`Gagal membuat gaya iOS: ${err.message}`);
      }
    }
  );
}
