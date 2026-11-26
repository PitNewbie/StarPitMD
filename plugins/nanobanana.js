import fs from 'fs';
import { tmpdir } from 'os';
import { join, basename, extname } from 'path';
import axios from 'axios';
import FormData from 'form-data';
import { normalizeArgs, sleep } from '../lib/helpers.js';

function genserial() {
  let s = '';
  for (let i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16);
  return s;
}

async function upload(filename) {
  const form = new FormData();
  form.append('file_name', filename);
  const res = await axios.post('https://api.imgupscaler.ai/api/common/upload/upload-image', form, {
    headers: { ...form.getHeaders(), origin: 'https://imgupscaler.ai', referer: 'https://imgupscaler.ai/' },
    timeout: 15000,
  });
  return res.data.result;
}

async function uploadtoOSS(putUrl, filePath) {
  const file = fs.readFileSync(filePath);
  const type = extname(filePath) === '.png' ? 'image/png' : 'image/jpeg';
  const res = await axios.put(putUrl, file, {
    headers: { 'Content-Type': type, 'Content-Length': file.length },
    maxBodyLength: Infinity,
    timeout: 25000,
  });
  return res.status === 200;
}

async function createJob(imageUrl, prompt) {
  const form = new FormData();
  form.append('model_name', 'magiceraser_v4');
  form.append('original_image_url', imageUrl);
  form.append('prompt', prompt);
  form.append('ratio', 'match_input_image');
  form.append('output_format', 'jpg');

  const res = await axios.post('https://api.magiceraser.org/api/magiceraser/v2/image-editor/create-job', form, {
    headers: {
      ...form.getHeaders(),
      'product-code': 'magiceraser',
      'product-serial': genserial(),
      origin: 'https://imgupscaler.ai',
      referer: 'https://imgupscaler.ai/',
    },
    timeout: 20000,
  });
  return res.data.result.job_id;
}

async function cekjob(jobId) {
  const res = await axios.get(`https://api.magiceraser.org/api/magiceraser/v1/ai-remove/get-job/${jobId}`, {
    headers: { origin: 'https://imgupscaler.ai', referer: 'https://imgupscaler.ai/' },
    timeout: 15000,
  });
  return res.data;
}

async function magicEraser(imagePath, prompt) {
  const filename = basename(imagePath);
  const up = await upload(filename);
  await uploadtoOSS(up.url, imagePath);
  const cdn = 'https://cdn.imgupscaler.ai/' + up.object_name;
  const jobId = await createJob(cdn, prompt);

  let result;
  let attempts = 0;
  do {
    attempts++;
    await sleep(3000);
    result = await cekjob(jobId);
  } while (result?.code === 300006 && attempts < 20);

  const output = result?.result?.output_url?.[0];
  if (!output) throw new Error('Timeout atau gagal memproses gambar.');
  return output;
}

export default async function on({ Exp, ev }) {
  const infos = Data.infos;

  ev.on(
    {
      cmd: ['nano', 'nanobanana'],
      listmenu: ['nano'],
      tag: 'ai',
      premium: true,
      args: 'Masukkan teks edit dan gambar.\nContoh: .nano Jadikan seperti anime',
      media: { type: ['sticker', 'image'] },
    },
    async ({ cht, args, media }) => {
      const query = normalizeArgs(args);
      if (!query) return cht.reply('Masukkan teks edit.\nContoh: .nano Jadikan seperti anime');

      const tmpInput = join(tmpdir(), `nano_${Date.now()}.jpg`);
      try {
        await cht.reply(infos.messages.wait);
        fs.writeFileSync(tmpInput, media);
        const resultUrl = await magicEraser(tmpInput, query);
        await Exp.sendMessage(cht.id, { image: { url: resultUrl }, caption: '' }, { quoted: cht });
      } catch (error) {
        await cht.reply(`Gagal memproses nano: ${error.message}`);
      } finally {
        if (fs.existsSync(tmpInput)) fs.unlinkSync(tmpInput);
      }
    }
  );
}
