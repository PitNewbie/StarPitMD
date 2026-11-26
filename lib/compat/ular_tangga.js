import Jimp from 'jimp';

export async function drawBoard(boardUrl, p1, p2, p3, p4, stabilX = 20, stabilY = 20) {
  const image = await Jimp.read(boardUrl);
  const w = image.bitmap.width;
  const h = image.bitmap.height;
  const cellW = w / 10;
  const cellH = h / 10;

  const players = [
    { pos: p1, color: 0xff3b30ff },
    { pos: p2, color: 0xffcc00ff },
    { pos: p3, color: 0x34c759ff },
    { pos: p4, color: 0x007affff },
  ];

  players.forEach((p, idx) => {
    if (!p.pos || p.pos < 1 || p.pos > 100) return;
    const zeroBased = p.pos - 1;
    const rowFromBottom = Math.floor(zeroBased / 10);
    const colInRow = zeroBased % 10;
    const col = rowFromBottom % 2 === 0 ? colInRow : 9 - colInRow;
    const row = 9 - rowFromBottom;

    const cx = Math.floor(col * cellW + cellW / 2 + (idx - 1.5) * 8);
    const cy = Math.floor(row * cellH + cellH / 2 + (idx % 2 === 0 ? -4 : 4));

    for (let dx = -10; dx <= 10; dx++) {
      for (let dy = -10; dy <= 10; dy++) {
        if (dx * dx + dy * dy <= 100) {
          const px = Math.min(w - 1, Math.max(0, cx + dx));
          const py = Math.min(h - 1, Math.max(0, cy + dy));
          image.setPixelColor(dx * dx + dy * dy >= 75 ? 0xffffffff : p.color, px, py);
        }
      }
    }
  });

  return image.getBufferAsync(Jimp.MIME_JPEG);
}
