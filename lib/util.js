// 通用工具：链接提取、平台识别、带超时的抓取、SSRF 防护。
// 只解析公开链接：不带任何账号 Cookie，不绕登录墙 / 验证码。

export const UA_DESKTOP =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
export const UA_MOBILE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

/** 从分享文案里提取全部链接（抖音/小红书分享口令里常混着文字）。 */
export function extractUrls(text) {
  if (!text) return [];
  const matches = String(text).match(/https?:\/\/[^\s"'<>，。；、）】]+/gi) || [];
  const urls = [];
  for (const raw of matches) {
    const cleaned = raw.replace(/[.,;!?]+$/, '');
    try {
      const u = new URL(cleaned);
      if (!urls.includes(u.href)) urls.push(u.href);
    } catch {
      /* 忽略无效链接 */
    }
  }
  return urls;
}

const PLATFORM_RULES = [
  ['douyin', /(^|\.)(douyin\.com|iesdouyin\.com)$/i, '抖音'],
  ['bilibili', /(^|\.)(bilibili\.com|b23\.tv)$/i, '哔哩哔哩'],
  ['kuaishou', /(^|\.)(kuaishou\.com|gifshow\.com|chenzhongtech\.com)$/i, '快手'],
  ['xiaohongshu', /(^|\.)(xiaohongshu\.com|xhslink\.com)$/i, '小红书'],
  ['tiktok', /(^|\.)tiktok\.com$/i, 'TikTok'],
  ['weibo', /(^|\.)(weibo\.com|weibo\.cn)$/i, '微博'],
  ['youtube', /(^|\.)(youtube\.com|youtu\.be)$/i, 'YouTube'],
  ['x', /(^|\.)(x\.com|twitter\.com)$/i, 'X / Twitter'],
];

export function detectPlatform(url) {
  let host = '';
  try {
    host = new URL(url).hostname;
  } catch {
    return { id: 'generic', label: '通用链接' };
  }
  for (const [id, re, label] of PLATFORM_RULES) {
    if (re.test(host)) return { id, label };
  }
  return { id: 'generic', label: '通用链接' };
}

/** 阻止解析/代理内网地址，避免 SSRF。 */
export function isBlockedHost(hostname) {
  const h = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!h || h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (h === '::1' || h.startsWith('fe80:') || h.startsWith('fc') || h.startsWith('fd')) return true;
  const m = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true; // 云元数据
  }
  return false;
}

export function assertPublicUrl(url) {
  const u = new URL(url);
  if (!['http:', 'https:'].includes(u.protocol)) throw new Error('只支持 http/https 链接');
  if (isBlockedHost(u.hostname)) throw new Error('该地址不允许解析');
  return u;
}

export async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  assertPublicUrl(url);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, {
      redirect: 'follow',
      ...options,
      signal: ctrl.signal,
      headers: { 'User-Agent': UA_DESKTOP, 'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8', ...(options.headers || {}) },
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchText(url, options = {}, timeoutMs = 15000) {
  const res = await fetchWithTimeout(url, options, timeoutMs);
  const text = await res.text();
  return { res, text, finalUrl: res.url || url };
}

/** 只跟随跳转拿到最终地址（短链展开），不下载正文。 */
export async function resolveFinalUrl(url) {
  const res = await fetchWithTimeout(url, { headers: { 'User-Agent': UA_MOBILE } }, 12000);
  try {
    await res.body?.cancel();
  } catch {
    /* ignore */
  }
  return res.url || url;
}

export function decodeHtmlEntities(s) {
  return String(s || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\\u002F/gi, '/')
    .replace(/\\\//g, '/');
}

export function metaContent(html, keys) {
  for (const key of keys) {
    const re = new RegExp(
      `<meta[^>]+(?:property|name)=["']${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*content=["']([^"']*)["']`,
      'i',
    );
    const m = html.match(re);
    if (m) return decodeHtmlEntities(m[1]);
    const re2 = new RegExp(
      `<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`,
      'i',
    );
    const m2 = html.match(re2);
    if (m2) return decodeHtmlEntities(m2[1]);
  }
  return '';
}

export function formatDuration(seconds) {
  const s = Math.round(Number(seconds) || 0);
  if (!s) return '';
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m ? `${m}分${String(r).padStart(2, '0')}秒` : `${r}秒`;
}

export function dedupeByUrl(items) {
  const seen = new Set();
  return items.filter((it) => {
    if (!it || !it.url || seen.has(it.url)) return false;
    seen.add(it.url);
    return true;
  });
}
