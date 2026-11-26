import axios from 'axios';
import * as cheerio from 'cheerio';

export async function getPhoneSpecs(query) {
  const searchUrl = `https://www.gsmarena.com/res.php3?sSearch=${encodeURIComponent(query)}`;
  const { data: searchHtml } = await axios.get(searchUrl, {
    timeout: 15000,
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
  });
  const $s = cheerio.load(searchHtml);
  const firstHref = $s('.makers ul li a').first().attr('href');
  if (!firstHref) return null;

  const detailUrl = `https://www.gsmarena.com/${firstHref}`;
  const { data: detailHtml } = await axios.get(detailUrl, {
    timeout: 15000,
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
  });
  const $ = cheerio.load(detailHtml);
  const getSpec = (label) => $(`td[data-spec="${label}"]`).text().trim() || '-';

  return {
    name: $('h1.specs-phone-name-title').text().trim(),
    image: $('.specs-photo-main img').attr('src') || '',
    technology: getSpec('nettech'),
    bands2g: getSpec('net2g'),
    bands3g: getSpec('net3g'),
    bands4g: getSpec('net4g'),
    speed: getSpec('speed'),
    announced: getSpec('year'),
    status: getSpec('status'),
    dimensions: getSpec('dimensions'),
    weight: getSpec('weight'),
    build: getSpec('build'),
    sim: getSpec('sim'),
    displayType: getSpec('displaytype'),
    displaySize: getSpec('displaysize'),
    resolution: getSpec('displayresolution'),
    protection: getSpec('displayprotection'),
    os: getSpec('os'),
    chipset: getSpec('chipset'),
    cpu: getSpec('cpu'),
    gpu: getSpec('gpu'),
    cardSlot: getSpec('memoryslot'),
    internal: getSpec('internalmemory'),
    mainCamera: getSpec('cam1modules'),
    selfieCamera: getSpec('cam2modules'),
  };
}
