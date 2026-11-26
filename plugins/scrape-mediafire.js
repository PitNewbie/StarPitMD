import axios from 'axios';

async function mediafireScrape(url) {
  const response = await axios.get(url, {
    timeout: 30000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      Referer: 'https://www.mediafire.com/',
    },
  });

  const html = response.data;
  const nameMatch = html.match(/<div class="filename">([^<]+)<\/div>|<h1 class="filename">([^<]+)<\/h1>|<title>([^-]+) -/i);
  const fileName = (nameMatch?.[1] || nameMatch?.[2] || nameMatch?.[3] || 'file').trim();
  const sizeMatch = html.match(/<li>File size: <span>([^<]+)<\/span><\/li>|(\d+\.?\d*\s*[KMGT]?B)/i);
  const fileSize = (sizeMatch?.[1] || sizeMatch?.[2] || 'Unknown').trim();

  let downloadLink = html.match(/href="(https?:\/\/download\d+\.mediafire\.com[^"]+)"/i)?.[1] || null;
  if (!downloadLink) {
    const scrambled = html.match(/data-scrambled-url="([^"]+)"/i)?.[1];
    if (scrambled) downloadLink = Buffer.from(scrambled, 'base64').toString('utf-8');
  }

  const ext = fileName.match(/\.([a-zA-Z0-9]+)$/)?.[1]?.toLowerCase() || '';
  const mimeMap = {
    zip: 'application/zip',
    rar: 'application/x-rar-compressed',
    mp4: 'video/mp4',
    mp3: 'audio/mpeg',
    pdf: 'application/pdf',
    apk: 'application/vnd.android.package-archive',
  };

  return { fileName, fileSize, downloadLink, mimeType: mimeMap[ext] || 'application/octet-stream' };
}

export default async function on({ Exp, ev }) {
  const infos = Data.infos;

  ev.on(
    {
      cmd: ['mediafire', 'mediafiredl', 'mf'],
      listmenu: ['mediafire'],
      tag: 'downloader',
      urls: { formats: ['mediafire'], msg: true },
      energy: 75,
    },
    async ({ urls, cht }) => {
      const _key = global.keys?.[cht.sender];
      const url = urls?.[0] || cht.q;
      if (!url) return cht.reply('Masukkan URL MediaFire!\nContoh: *.mediafire https://www.mediafire.com/file/xxx*');

      try {
        await cht.edit(infos.messages.wait, _key);
        const data = await mediafireScrape(url);
        if (!data.downloadLink) throw new Error('Link download MediaFire tidak ditemukan.');

        const fileName = data.fileName.includes('.') ? data.fileName : `${data.fileName}.zip`;
        await Exp.sendMessage(
          cht.id,
          {
            document: { url: data.downloadLink },
            mimetype: data.mimeType,
            fileName,
            caption: `*${data.fileName}*\nSize: ${data.fileSize}\n_Downloaded via starpit.my.id_`,
          },
          { quoted: cht }
        );
      } catch (err) {
        await cht.reply(`Gagal mengunduh MediaFire: ${err.message}`);
      }
    }
  );
}
