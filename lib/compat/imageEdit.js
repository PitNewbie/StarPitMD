import axios from 'axios';
import { tmpFiles } from './tmpfiles.js';

export async function imageEdit(buffer, prompt) {
  const url = await tmpFiles(buffer);
  const res = await axios.get(
    `https://api-faa.my.id/faa/editfoto?url=${encodeURIComponent(url)}&prompt=${encodeURIComponent(prompt)}`,
    { responseType: 'arraybuffer', timeout: 30000 }
  );
  return Buffer.from(res.data);
}
