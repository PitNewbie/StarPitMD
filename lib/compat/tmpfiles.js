import axios from 'axios';
import FormData from 'form-data';

export async function tmpFiles(buffer, filename = `upload_${Date.now()}.jpg`) {
  const form = new FormData();
  form.append('file', buffer, { filename });
  const res = await axios.post('https://tmpfiles.org/api/v1/upload', form, {
    headers: form.getHeaders(),
    timeout: 20000,
  });
  const url = res.data?.data?.url;
  if (!url) throw new Error('Gagal mengunggah ke tmpfiles');
  return url.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
}
