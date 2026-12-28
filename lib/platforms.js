// 各平台解析逻辑。只处理公开链接，不带账号 Cookie，不绕登录墙/验证码。
// 解析失败时如实返回 error / notice，不编造直链。
import {
  UA_MOBILE,
  decodeHtmlEntities,
  dedupeByUrl,
  detectPlatform,
  fetchText,
  formatDuration,
  metaContent,
  resolveFinalUrl,
} from './util.js';

function baseResult(url) {
  const p = detectPlatform(url);
  return {
    ok: false,
    platform: p.id,
    platformLabel: p.label,
    sourceUrl: url,
    title: '',
    author: '',
    cover: '',
    duration: '',
    videos: [],
    images: [],
    music: null,
    notice: '',
    error: '',
  };
}

function firstUrl(list) {
  if (!Array.isArray(list)) return '';
  for (const u of list) if (typeof u === 'string' && /^https?:\/\//.test(u)) return u;
  return '';
}

/** 深度搜索对象里第一个满足条件的节点。 */
export function deepFind(obj, predicate, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 12) return null;
  if (predicate(obj)) return obj;
  for (const v of Object.values(obj)) {
    if (v && typeof v === 'object') {
      const hit = deepFind(v, predicate, depth + 1);
      if (hit) return hit;
    }
  }
  return null;
}

/* ---------------- 抖音 ---------------- */

/** 从 iesdouyin 分享页 HTML 里抽出作品对象（纯函数，便于单测）。 */
export function extractDouyinAweme(html) {
  const start = html.search(/window\._ROUTER_DATA\s*=\s*\{/);
  if (start >= 0) {
    try {
      const jsonStart = html.indexOf('{', start);
      const jsonEnd = html.indexOf('</script>', jsonStart);
      const raw = html.slice(jsonStart, jsonEnd).trim().replace(/;$/, '');
      const data = JSON.parse(raw);
      const aweme = deepFind(
        data,
        (o) => (o.video && (o.video.play_addr || o.video.bit_rate)) || (Array.isArray(o.images) && o.images.length && o.aweme_id),
      );
      if (aweme) return aweme;
    } catch {
      /* 落到下面的 RENDER_DATA */
    }
  }
  const m2 = html.match(/<script[^>]+id=["']RENDER_DATA["'][^>]*>([\s\S]*?)<\/script>/);
  if (m2) {
    try {
      const data = JSON.parse(decodeURIComponent(m2[1].trim()));
      return deepFind(data, (o) => o.video && (o.video.play_addr || o.video.bit_rate));
    } catch {
      return null;
    }
  }
  return null;
}

export function awemeToResult(result, aweme) {
  result.title = aweme.desc || aweme.title || '';
  result.author = aweme.author?.nickname || '';
  const video = aweme.video || {};
  result.cover = firstUrl(video.cover?.url_list) || firstUrl(video.origin_cover?.url_list) || firstUrl(aweme.images?.[0]?.url_list);
  if (video.duration) result.duration = formatDuration(video.duration / 1000);

  const videos = [];
  for (const br of video.bit_rate || []) {
    const u = firstUrl(br.play_addr?.url_list);
    if (!u) continue;
    const w = br.play_addr?.width || video.width || 0;
    const h = br.play_addr?.height || video.height || 0;
    videos.push({
      // playwm 是带水印地址，换成 play 即无水印源
      url: u.replace('/playwm/', '/play/').replace('playwm', 'play'),
      label: `${br.gear_name || (h ? `${h}P` : '视频')}${w && h ? ` ${w}×${h}` : ''}`,
      width: w,
      height: h,
    });
  }
  const main = firstUrl(video.play_addr?.url_list);
  if (main && !videos.length) {
    videos.push({
      url: main.replace('/playwm/', '/play/').replace('playwm', 'play'),
      label: video.height ? `${video.height}P 无水印` : '无水印视频',
      width: video.width || 0,
      height: video.height || 0,
    });
  }
  // 高清在前
  videos.sort((a, b) => (b.height || 0) - (a.height || 0));
  result.videos = dedupeByUrl(videos);

  if (Array.isArray(aweme.images)) {
    result.images = dedupeByUrl(
      aweme.images.map((img, i) => ({ url: firstUrl(img.url_list), label: `图片 ${i + 1}` })),
    );
  }
  const musicUrl = firstUrl(aweme.music?.play_url?.url_list);
  if (musicUrl) {
    result.music = { url: musicUrl, title: aweme.music?.title || '背景音乐', author: aweme.music?.author || '' };
  }
  result.ok = Boolean(result.videos.length || result.images.length);
  if (!result.ok) result.error = '解析到了作品信息，但没有可下载的视频/图片地址（可能已被删除或设为私密）';
  return result;
}

async function parseDouyin(url) {
  const result = baseResult(url);
  let finalUrl = url;
  try {
    finalUrl = await resolveFinalUrl(url);
  } catch {
    /* 短链展开失败时用原链接继续试 */
  }
  const idMatch =
    finalUrl.match(/\/(?:video|note)\/(\d{10,})/) ||
    finalUrl.match(/[?&](?:modal_id|aweme_id|item_id)=(\d{10,})/) ||
    url.match(/\/(?:video|note)\/(\d{10,})/);
  if (!idMatch) {
    result.error = '没能从链接里识别出抖音作品 ID，请粘贴完整的分享链接';
    return result;
  }
  const id = idMatch[1];
  const isNote = /\/note\//.test(finalUrl);
  const shareUrl = `https://www.iesdouyin.com/share/${isNote ? 'note' : 'video'}/${id}/`;
  const { text: html } = await fetchText(shareUrl, { headers: { 'User-Agent': UA_MOBILE } });
  const aweme = extractDouyinAweme(html);
  if (!aweme) {
    result.error = '抖音解析失败：作品可能已删除、设为私密，或平台临时风控，稍后再试';
    return result;
  }
  return awemeToResult(result, aweme);
}

/* ---------------- 哔哩哔哩 ---------------- */

export function extractBvid(text) {
  const m = String(text || '').match(/BV[0-9A-Za-z]{10}/);
  return m ? m[0] : '';
}

const BILI_QUALITY = { 127: '8K', 126: '杜比视界', 125: 'HDR', 120: '4K', 116: '1080P60', 112: '1080P+', 80: '1080P', 74: '720P60', 64: '720P', 32: '480P', 16: '360P' };

let biliCookie = '';
let biliCookieAt = 0;

async function biliBuvidCookie() {
  if (biliCookie && Date.now() - biliCookieAt < 3600_000) return biliCookie;
  try {
    const { text } = await fetchText('https://api.bilibili.com/x/frontend/finger/spi', {
      headers: { Referer: 'https://www.bilibili.com/' },
    });
    const b3 = JSON.parse(text)?.data?.b_3;
    if (b3) {
      biliCookie = `buvid3=${b3}`;
      biliCookieAt = Date.now();
    }
  } catch {
    /* 拿不到就裸请求 */
  }
  return biliCookie;
}

async function biliApi(path) {
  const cookie = await biliBuvidCookie();
  const { text } = await fetchText(`https://api.bilibili.com${path}`, {
    headers: {
      Referer: 'https://www.bilibili.com/',
      Origin: 'https://www.bilibili.com',
      Accept: 'application/json, text/plain, */*',
      ...(cookie ? { Cookie: cookie } : {}),
    },
  });
  try {
    return JSON.parse(text);
  } catch {
    return { code: -412, message: 'B站暂时拦截了服务器请求，请稍后再试' };
  }
}

async function parseBilibili(url) {
  const result = baseResult(url);
  let bvid = extractBvid(url);
  if (!bvid) {
    try {
      bvid = extractBvid(await resolveFinalUrl(url));
    } catch {
      /* ignore */
    }
  }
  if (!bvid) {
    result.error = '没能识别出 BV 号，请粘贴完整的 B站视频链接';
    return result;
  }
  const view = await biliApi(`/x/web-interface/view?bvid=${bvid}`);
  if (view.code !== 0 || !view.data) {
    result.error = `B站接口返回异常：${view.message || view.code}`;
    return result;
  }
  const data = view.data;
  result.title = data.title || '';
  result.author = data.owner?.name || '';
  result.cover = data.pic || '';
  result.duration = formatDuration(data.duration);

  let page = 1;
  try {
    page = Math.max(1, Number(new URL(url).searchParams.get('p')) || 1);
  } catch {
    /* ignore */
  }
  const pages = data.pages || [];
  const part = pages[Math.min(page, pages.length || 1) - 1] || { cid: data.cid };
  if (pages.length > 1) result.notice = `该视频共 ${pages.length} P，当前解析第 ${Math.min(page, pages.length)} P（链接加 ?p=N 可换分P）`;

  const videos = [];
  for (const qn of [80, 64, 32, 16]) {
    try {
      const play = await biliApi(`/x/player/playurl?bvid=${bvid}&cid=${part.cid}&qn=${qn}&fnval=1&fnver=0&fourk=1`);
      const durl = play.data?.durl?.[0];
      if (play.code === 0 && durl?.url) {
        const realQn = play.data.quality || qn;
        videos.push({
          url: durl.url,
          label: BILI_QUALITY[realQn] || `${realQn}`,
          size: durl.size || 0,
        });
      }
    } catch {
      /* 单个清晰度失败不影响其他 */
    }
  }
  result.videos = dedupeByUrl(videos);
  result.ok = result.videos.length > 0;
  if (!result.ok) result.error = 'B站没有返回可下载地址（可能是番剧/付费/地区限制内容）';
  else if (!result.notice) result.notice = 'B站直链有防盗链，请用本站下载按钮保存，不要直接复制直链到浏览器打开';
  return result;
}

/* ---------------- YouTube ---------------- */

export function extractYoutubeId(url) {
  try {
    const u = new URL(url);
    if (/youtu\.be$/.test(u.hostname)) return u.pathname.slice(1).split('/')[0];
    if (u.searchParams.get('v')) return u.searchParams.get('v');
    const m = u.pathname.match(/\/(?:shorts|embed|live)\/([\w-]{6,})/);
    return m ? m[1] : '';
  } catch {
    return '';
  }
}

const YT_CLIENTS = [
  {
    ua: 'com.google.android.youtube/20.10.38 (Linux; U; Android 15) gzip',
    client: {
      clientName: 'ANDROID',
      clientVersion: '20.10.38',
      androidSdkVersion: 35,
      osName: 'Android',
      osVersion: '15',
      hl: 'en',
      gl: 'US',
    },
  },
  {
    ua: 'com.google.android.apps.youtube.vr.oculus/1.62.20 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip',
    client: {
      clientName: 'ANDROID_VR',
      clientVersion: '1.62.20',
      deviceMake: 'Oculus',
      deviceModel: 'Quest 3',
      androidSdkVersion: 32,
      osName: 'Android',
      osVersion: '12L',
      hl: 'en',
      gl: 'US',
    },
  },
  {
    ua: 'com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 17_5_1 like Mac OS X;)',
    client: {
      clientName: 'IOS',
      clientVersion: '20.10.4',
      deviceMake: 'Apple',
      deviceModel: 'iPhone16,2',
      osName: 'iPhone',
      osVersion: '17.5.1.21F90',
      hl: 'en',
      gl: 'US',
    },
  },
  {
    ua: 'com.google.android.apps.youtube.vr.oculus/1.56.21 (Linux; U; Android 12L) gzip',
    client: {
      clientName: 'ANDROID_VR',
      clientVersion: '1.56.21',
      deviceMake: 'Oculus',
      deviceModel: 'Quest 2',
      androidSdkVersion: 32,
      osName: 'Android',
      osVersion: '12L',
      hl: 'en',
      gl: 'US',
    },
  },
  {
    ua: 'Mozilla/5.0 (ChromiumStylePlatform) Cobalt/Version',
    client: { clientName: 'TVHTML5_SIMPLY_EMBEDDED_PLAYER', clientVersion: '2.0', hl: 'en', gl: 'US' },
  },
  {
    ua: 'com.google.ios.youtubemusic/7.21.2 (iPhone16,2; U; CPU iOS 17_5_1 like Mac OS X;)',
    client: {
      clientName: 'IOS_MUSIC',
      clientVersion: '7.21.2',
      deviceMake: 'Apple',
      deviceModel: 'iPhone16,2',
      osName: 'iPhone',
      osVersion: '17.5.1.21F90',
      hl: 'en',
      gl: 'US',
    },
  },
  {
    ua: 'Mozilla/5.0 (SMART-TV; Linux; Tizen 6.5) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/4.0 Chrome/76.0.3809.146 TV Safari/537.36',
    client: { clientName: 'TVHTML5', clientVersion: '7.20240724.13.00', hl: 'en', gl: 'US' },
  },
];

let ytVisitor = '';
let ytVisitorAt = 0;
async function ytVisitorData() {
  if (ytVisitor && Date.now() - ytVisitorAt < 3600_000) return ytVisitor;
  try {
    const { text } = await fetchText('https://www.youtube.com/', {}, 10000);
    const m = text.match(/"visitorData":"([^"]+)"/);
    if (m) {
      ytVisitor = m[1];
      ytVisitorAt = Date.now();
    }
  } catch {
    /* 拿不到就不用 */
  }
  return ytVisitor;
}

async function ytPlayer(id, { ua, client }, visitorData) {
  const c = visitorData ? { ...client, visitorData } : client;
  const res = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': ua,
      ...(visitorData ? { 'X-Goog-Visitor-Id': visitorData } : {}),
    },
    body: JSON.stringify({
      context: { client: c, thirdParty: { embedUrl: 'https://www.youtube.com/' } },
      videoId: id,
      racyCheckOk: true,
      contentCheckOk: true,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function parseYoutube(url) {
  const result = baseResult(url);
  const id = extractYoutubeId(url);
  if (!id) {
    result.error = '没能识别出 YouTube 视频 ID，请粘贴完整链接';
    return result;
  }
  result.cover = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

  const visitorData = await ytVisitorData();
  let data = null;
  for (const c of YT_CLIENTS) {
    try {
      const d = await ytPlayer(id, c, visitorData);
      if (d?.playabilityStatus?.status === 'OK' && d.streamingData) {
        data = d;
        break;
      }
      if (d?.videoDetails || d?.playabilityStatus?.reason) data = d;
    } catch {
      /* 换下一个客户端 */
    }
  }

  if (data?.videoDetails) {
    result.title = data.videoDetails.title || '';
    result.author = data.videoDetails.author || '';
    result.duration = formatDuration(Number(data.videoDetails.lengthSeconds));
    const thumbs = data.videoDetails.thumbnail?.thumbnails || [];
    if (thumbs.length) result.cover = thumbs[thumbs.length - 1].url;
  }

  const sd = data?.streamingData;
  if (sd) {
    const videos = [];
    for (const f of sd.formats || []) {
      if (f.url) videos.push({ url: f.url, label: `${f.qualityLabel || '360p'} 有声音`, size: Number(f.contentLength) || 0 });
    }
    const audio = (sd.adaptiveFormats || []).find((f) => f.url && /^audio\/mp4/.test(f.mimeType || ''));
    const seenQ = new Set();
    for (const f of sd.adaptiveFormats || []) {
      if (!f.url || !/^video\//.test(f.mimeType || '')) continue;
      if (!/mp4/.test(f.mimeType) || /av01/.test(f.mimeType)) continue;
      const q = f.qualityLabel || `${f.height}p`;
      if (seenQ.has(q) || (f.height && f.height <= 360)) continue;
      seenQ.add(q);
      videos.push({
        url: f.url,
        audioUrl: audio?.url || '',
        label: `${q} 有声音`,
        size: (Number(f.contentLength) || 0) + (Number(audio?.contentLength) || 0),
      });
    }
    result.videos = videos;
    if (audio) result.music = { url: audio.url, title: result.title || '音频', author: result.author || '' };
  }

  result.ok = result.videos.length > 0;
  if (result.ok) {
    result.notice = '高清版点下载后会在浏览器里自动合并声音，稍等一下别关页面；直链几小时后过期，过期重新解析即可';
  } else {
    const reason = data?.playabilityStatus?.reason;
    result.error = reason ? `YouTube 无法解析：${reason}` : 'YouTube 暂时解析不出直链（可能需登录/年龄限制/地区限制），只能提供标题封面';
    if (result.title) result.ok = true;
  }
  return result;
}

/* ---------------- 通用解析（快手/小红书/TikTok/微博/X/其他） ---------------- */

/** 从页面 HTML 里用 og 标签 + 内嵌 JSON + 直链正则提取媒体（纯函数，便于单测）。 */
export function extractGenericMedia(html, pageUrl) {
  const out = { title: '', author: '', cover: '', videos: [], images: [], music: null };
  out.title = metaContent(html, ['og:title', 'twitter:title']) || (html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] || '').trim();
  out.cover = metaContent(html, ['og:image', 'twitter:image']);

  const ogVideo = metaContent(html, ['og:video:url', 'og:video', 'twitter:player:stream']);
  if (ogVideo && /^https?:\/\//.test(ogVideo)) out.videos.push({ url: ogVideo, label: '视频' });

  // TikTok 等站点的内嵌 JSON：找 playAddr / downloadAddr
  const jsonScripts = html.match(/<script[^>]+type=["']application\/json["'][^>]*>([\s\S]*?)<\/script>/gi) || [];
  for (const script of jsonScripts.slice(0, 6)) {
    const body = script.replace(/<script[^>]*>/i, '').replace(/<\/script>/i, '');
    try {
      const data = JSON.parse(body);
      const node = deepFind(data, (o) => o.playAddr || o.downloadAddr || o.play_addr);
      if (node) {
        const v = node.playAddr || node.downloadAddr || firstUrl(node.play_addr?.url_list);
        if (v) out.videos.push({ url: decodeHtmlEntities(v), label: '无水印视频' });
        if (!out.cover && node.cover) out.cover = typeof node.cover === 'string' ? node.cover : firstUrl(node.cover?.url_list);
        if (!out.title && node.desc) out.title = node.desc;
      }
      const musicNode = deepFind(data, (o) => o.playUrl && (o.title || o.authorName));
      if (musicNode?.playUrl) out.music = { url: decodeHtmlEntities(musicNode.playUrl), title: musicNode.title || '背景音乐', author: musicNode.authorName || '' };
    } catch {
      /* 不是合法 JSON 就跳过 */
    }
  }

  // 页面里直接出现的 mp4 / m3u8 直链
  const unescaped = decodeHtmlEntities(html);
  const mediaUrls = unescaped.match(/https?:\/\/[^\s"'<>\\]+?\.(?:mp4|m3u8)(?:\?[^\s"'<>\\]*)?/gi) || [];
  for (const u of mediaUrls.slice(0, 8)) {
    if (!out.videos.some((v) => v.url === u)) {
      out.videos.push({ url: u, label: u.includes('.m3u8') ? '视频流(m3u8)' : '视频' });
    }
  }
  // 常见字段名里的视频地址（快手 photoUrl、微博 stream_url 等）
  const fieldRe = /"(?:photoUrl|videoUrl|stream_url|playUrl|url)"\s*:\s*"(https?:[^"]+?\.(?:mp4|m3u8)[^"]*)"/gi;
  let fm;
  while ((fm = fieldRe.exec(unescaped)) && out.videos.length < 8) {
    const u = decodeHtmlEntities(fm[1]);
    if (!out.videos.some((v) => v.url === u)) out.videos.push({ url: u, label: '视频' });
  }

  // 图片：og 图 + 小红书等 CDN 图集
  if (out.cover) out.images.push({ url: out.cover, label: '封面图' });
  const imgUrls = unescaped.match(/https?:\/\/[^\s"'<>\\]+?\.(?:jpg|jpeg|png|webp)(?:\?[^\s"'<>\\]*)?/gi) || [];
  const cdnImgs = imgUrls.filter((u) => /(xhscdn|sns-webpic|kuaishou|gifshow|douyinpic|byteimg|sinaimg)/i.test(u));
  for (const u of [...new Set(cdnImgs)].slice(0, 18)) {
    if (!out.images.some((i) => i.url === u)) out.images.push({ url: u, label: `图片 ${out.images.length + 1}` });
  }
  out.videos = dedupeByUrl(out.videos);
  out.images = dedupeByUrl(out.images);
  void pageUrl;
  return out;
}

async function parseGeneric(url) {
  const result = baseResult(url);
  let finalUrl = url;
  try {
    finalUrl = await resolveFinalUrl(url);
  } catch {
    /* ignore */
  }
  const { text: html, res } = await fetchText(finalUrl, { headers: { 'User-Agent': UA_MOBILE } });
  if (!res.ok && !html) {
    result.error = `打开链接失败（HTTP ${res.status}），可能需要登录或已被删除`;
    return result;
  }
  const media = extractGenericMedia(html, finalUrl);
  Object.assign(result, media);
  result.ok = Boolean(result.videos.length || result.images.length);
  if (!result.ok) {
    result.error = `${result.platformLabel}解析失败：没提取到公开的视频/图片地址（可能需要登录、已删除或平台风控）`;
  } else if (result.platform === 'xiaohongshu' && !result.videos.length) {
    result.notice = '图文笔记已解析全部图片；若是视频笔记没出视频，多半是平台风控，稍后再试';
  }
  return result;
}

/* ---------------- 入口 ---------------- */

export async function parseLink(url) {
  const platform = detectPlatform(url).id;
  try {
    switch (platform) {
      case 'douyin':
        return await parseDouyin(url);
      case 'bilibili':
        return await parseBilibili(url);
      case 'youtube':
        return await parseYoutube(url);
      default:
        return await parseGeneric(url);
    }
  } catch (err) {
    const result = baseResult(url);
    result.error = `解析出错：${err?.name === 'AbortError' ? '请求超时，稍后再试' : err?.message || '未知错误'}`;
    return result;
  }
}
