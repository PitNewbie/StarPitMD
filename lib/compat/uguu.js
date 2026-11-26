import axios from 'axios';
import FormData from 'form-data';

export async function uguu(buffer, filename = `file_${Date.now()}.jpg`) {
  const form = new FormData();
  form.append('files[]', buffer, { filename });
  const res = await axios.post('https://uguu.se/upload.php', form, {
    headers: form.getHeaders(),
    timeout: 20000,
  });
  const file = res.data?.files?.[0];
  if (!file?.url) throw new Error('Gagal mengunggah ke uguu.se');
  return { url: file.url };
}
