// 视频搜索：YouTube / B站公开搜索接口。抖音搜索需登录，暂不支持。
import { fetchText } from './util.js';

function stripTags(s) {
  return String(s || '').replace(/<[^>]+>/g, '');
}

let biliCookie = '';
async function biliSearch(keyword, page) {
  if (!biliCookie) {
    try {
      const { text } = await fetchText('https://api.bilibili.com/x/frontend/finger/spi', {
        headers: { Referer: 'https://www.bilibili.com/' },
      });
      const b3 = JSON.parse(text)?.data?.b_3;
      if (b3) biliCookie = `buvid3=${b3}`;
    } catch { /* ignore */ }
  }
  const { text } = await fetchText(
    `https://api.bilibili.com/x/web-interface/search/type?search_type=video&keyword=${encodeURIComponent(keyword)}&page=${page}`,
    { headers: { Referer: 'https://search.bilibili.com/', ...(biliCookie ? { Cookie: biliCookie } : {}) } },
  );
  const data = JSON.parse(text);
  if (data.code !== 0) throw new Error(data.message || 'B站搜索失败');
  return (data.data?.result || []).map((v) => ({
    platform: 'bilibili',
    platformLabel: '哔哩哔哩',
    title: stripTags(v.title),
    author: v.author || '',
    cover: v.pic ? (v.pic.startsWith('//') ? 'https:' + v.pic : v.pic) : '',
    duration: v.duration || '',
    views: v.play ? `${v.play} 播放` : '',
    url: `https://www.bilibili.com/video/${v.bvid}`,
  }));
}

function ytText(node) {
  if (!node) return '';
  if (node.simpleText) return node.simpleText;
  if (Array.isArray(node.runs)) return node.runs.map((r) => r.text).join('');
  return '';
}

async function ytSearch(keyword) {
  const res = await fetch('https://www.youtube.com/youtubei/v1/search?prettyPrint=false', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    },
    body: JSON.stringify({
      context: { client: { clientName: 'WEB', clientVersion: '2.20251222.01.00', hl: 'zh-CN', gl: 'US' } },
      query: keyword,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`YouTube 搜索失败 HTTP ${res.status}`);
  const data = await res.json();
  const out = [];
  const walk = (o, depth) => {
    if (!o || typeof o !== 'object' || depth > 14 || out.length >= 20) return;
    if (o.videoRenderer?.videoId) {
      const v = o.videoRenderer;
      const thumbs = v.thumbnail?.thumbnails || [];
      out.push({
        platform: 'youtube',
        platformLabel: 'YouTube',
        title: ytText(v.title),
        author: ytText(v.ownerText || v.longBylineText),
        cover: thumbs.length ? thumbs[thumbs.length - 1].url : '',
        duration: ytText(v.lengthText),
        views: ytText(v.viewCountText || v.shortViewCountText),
        url: `https://www.youtube.com/watch?v=${v.videoId}`,
      });
      return;
    }
    for (const val of Object.values(o)) walk(val, depth + 1);
  };
  walk(data, 0);
  return out;
}

export async function searchVideos(platform, keyword, page = 1) {
  const kw = String(keyword || '').trim().slice(0, 100);
  if (!kw) throw new Error('请输入搜索关键词');
  if (platform === 'bilibili') return biliSearch(kw, page);
  if (platform === 'youtube') return ytSearch(kw);
  const loginOnly = {
    douyin: '抖音',
    kuaishou: '快手',
    xiaohongshu: '小红书',
    tiktok: 'TikTok',
    weibo: '微博',
    x: 'X / Twitter',
  };
  if (loginOnly[platform]) {
    const urls={douyin:`https://www.douyin.com/search/${encodeURIComponent(kw)}`,kuaishou:`https://www.kuaishou.com/search/video?searchKey=${encodeURIComponent(kw)}`,xiaohongshu:`https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(kw)}`,tiktok:`https://www.tiktok.com/search?q=${encodeURIComponent(kw)}`,weibo:`https://s.weibo.com/weibo?q=${encodeURIComponent(kw)}`,x:`https://x.com/search?q=${encodeURIComponent(kw)}&f=video`};
    const settled=await Promise.allSettled([ytSearch(kw),biliSearch(kw,page)]);
    const agg=[]; for(const x of settled) if(x.status==='fulfilled') agg.push(...x.value);
    return [{platform,platformLabel:loginOnly[platform],title:`去${loginOnly[platform]}搜「${kw}」→ 找到视频复制链接粘贴回来下载`,author:'',cover:'',duration:'',views:'平台搜索需登录，点原视频跳转',url:urls[platform]},...agg.slice(0,10)];
  }
  // all
  const settled = await Promise.allSettled([ytSearch(kw), biliSearch(kw, page)]);
  const results = [];
  const errors = [];
  for (const s of settled) {
    if (s.status === 'fulfilled') results.push(...s.value);
    else errors.push(s.reason?.message || '搜索失败');
  }
  if (!results.length && errors.length) throw new Error(errors.join('；'));
  return results;
}
