// GET /api/search?platform=youtube|bilibili|douyin|all&q=关键词&page=1
import { searchVideos } from '../lib/search.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: '只支持 GET' });
  const u = new URL(req.url, 'http://localhost');
  const platform = u.searchParams.get('platform') || 'all';
  const q = u.searchParams.get('q') || '';
  const page = Math.min(10, Math.max(1, Number(u.searchParams.get('page')) || 1));
  try {
    const results = await searchVideos(platform, q, page);
    return res.status(200).json({ ok: true, count: results.length, results });
  } catch (e) {
    return res.status(200).json({ ok: false, count: 0, results: [], error: e.message || '搜索失败' });
  }
}
