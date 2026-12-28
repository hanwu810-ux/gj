// POST /api/parse  { text: "分享文案或链接" } 或 { urls: [...] }
// GET  /api/parse?url=...
// 单次最多 20 条。只解析公开链接，不存任何用户数据。
import { parseLink } from '../lib/platforms.js';
import { assertPublicUrl, extractUrls } from '../lib/util.js';

const MAX_BATCH = 20;
const CONCURRENCY = 3;

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  let urls = [];
  try {
    if (req.method === 'GET') {
      const u = new URL(req.url, 'http://localhost');
      const q = u.searchParams.get('url') || u.searchParams.get('text') || '';
      urls = extractUrls(q);
    } else if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
      if (Array.isArray(body.urls)) urls = body.urls.flatMap((x) => extractUrls(String(x)));
      else urls = extractUrls(body.text || body.url || '');
    } else {
      return res.status(405).json({ ok: false, error: '只支持 GET / POST' });
    }
  } catch {
    return res.status(400).json({ ok: false, error: '请求格式不对' });
  }

  urls = [...new Set(urls)].slice(0, MAX_BATCH);
  if (!urls.length) {
    return res.status(400).json({ ok: false, error: '没找到链接，请粘贴完整的分享链接或文案' });
  }
  for (const u of urls) {
    try {
      assertPublicUrl(u);
    } catch (e) {
      return res.status(400).json({ ok: false, error: e.message });
    }
  }

  const results = await mapLimit(urls, CONCURRENCY, parseLink);
  return res.status(200).json({ ok: true, count: results.length, results });
}
