import { fetchText } from '../lib/util.js';

export default async function handler(req, res) {
  try {
    const { text } = await fetchText('https://api.bilibili.com/x/web-interface/popular?ps=12&pn=1', {
      headers: { Referer: 'https://www.bilibili.com/' },
    });
    const data = JSON.parse(text);
    const list = (data?.data?.list || []).map((v) => ({
      title: v.title,
      author: v.owner?.name || '',
      cover: v.pic,
      duration: v.duration ? `${Math.floor(v.duration / 60)}:${String(v.duration % 60).padStart(2, '0')}` : '',
      views: v.stat?.view ? `${v.stat.view} 播放` : '',
      url: `https://www.bilibili.com/video/${v.bvid}`,
    }));
    res.setHeader('Cache-Control', 's-maxage=1800');
    res.status(200).json({ ok: true, results: list });
  } catch (e) {
    res.status(502).json({ ok: false, error: '热门榜单加载失败' });
  }
}
