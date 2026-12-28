// GET /api/download?url=<直链>&name=<文件名>
// 代理下载：解决跨域和 B站等防盗链（补 Referer），强制浏览器保存文件。
// 不落盘、不缓存、不记录。注意 Vercel 函数有响应体积/时长限制，超大文件请用直链。
import { Readable } from 'node:stream';
import { UA_DESKTOP, assertPublicUrl } from '../lib/util.js';

function refererFor(host) {
  if (/bilibili|bilivideo|hdslb|akamaized|upos/i.test(host)) return 'https://www.bilibili.com/';
  if (/douyin|byteimg|snssdk|ixigua/i.test(host)) return 'https://www.douyin.com/';
  if (/xiaohongshu|xhscdn/i.test(host)) return 'https://www.xiaohongshu.com/';
  if (/kuaishou|gifshow/i.test(host)) return 'https://www.kuaishou.com/';
  if (/weibo|sinaimg/i.test(host)) return 'https://weibo.com/';
  if (/tiktok/i.test(host)) return 'https://www.tiktok.com/';
  return undefined;
}

function safeFilename(name, fallbackExt) {
  const cleaned = String(name || 'download')
    .replace(/[\\/:*?"<>|\r\n]+/g, '_')
    .trim()
    .slice(0, 80);
  const base = cleaned || 'download';
  return /\.[a-z0-9]{2,5}$/i.test(base) ? base : `${base}.${fallbackExt}`;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: '只支持 GET' });
  const u = new URL(req.url, 'http://localhost');
  const target = u.searchParams.get('url') || '';
  let parsed;
  try {
    parsed = assertPublicUrl(target);
  } catch (e) {
    return res.status(400).json({ ok: false, error: e.message || '链接不合法' });
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 55000);
  try {
    const upstream = await fetch(parsed.href, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': UA_DESKTOP,
        ...(refererFor(parsed.hostname) ? { Referer: refererFor(parsed.hostname) } : {}),
      },
    });
    clearTimeout(timer);
    if (!upstream.ok || !upstream.body) {
      return res.status(502).json({ ok: false, error: `源站返回 HTTP ${upstream.status}，直链可能已过期，请重新解析` });
    }
    const type = upstream.headers.get('content-type') || 'application/octet-stream';
    const pathExt = (parsed.pathname.match(/\.(mp4|m4a|mp3|png|jpg|jpeg|webp)$/i) || [])[1];
    const ext = pathExt || (/video|mp4/i.test(type) ? 'mp4' : /audio|mpeg/i.test(type) ? 'mp3' : /png/i.test(type) ? 'png' : /webp/i.test(type) ? 'webp' : 'jpg');
    const filename = safeFilename(u.searchParams.get('name'), ext);
    res.setHeader('Content-Type', type);
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
    res.setHeader('Cache-Control', 'no-store');
    const len = upstream.headers.get('content-length');
    if (len) res.setHeader('Content-Length', len);
    Readable.fromWeb(upstream.body).pipe(res);
  } catch (err) {
    if (!res.headersSent) {
      res.status(502).json({ ok: false, error: err?.name === 'AbortError' ? '下载超时，请用直链或稍后再试' : '下载失败，请重新解析后再试' });
    } else {
      res.end();
    }
  } finally {
    clearTimeout(timer);
  }
}
