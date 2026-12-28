// 本地单测：用 fixture 样本验证解析逻辑，不联网。
// 运行：npm test
import assert from 'node:assert/strict';
import test from 'node:test';
import { awemeToResult, extractBvid, extractDouyinAweme, extractGenericMedia, extractYoutubeId } from '../lib/platforms.js';
import { detectPlatform, extractUrls, isBlockedHost } from '../lib/util.js';

test('从抖音分享文案提取链接', () => {
  const text = '7.43 复制打开抖音，看看【某某的作品】https://v.douyin.com/iAbCdEf/ 好看！';
  assert.deepEqual(extractUrls(text), ['https://v.douyin.com/iAbCdEf/']);
});

test('批量文案提取多条链接并去重', () => {
  const text = 'https://www.bilibili.com/video/BV17x411w7KC\nhttps://v.douyin.com/xyz/ https://v.douyin.com/xyz/';
  assert.equal(extractUrls(text).length, 2);
});

test('平台识别', () => {
  assert.equal(detectPlatform('https://v.douyin.com/abc/').id, 'douyin');
  assert.equal(detectPlatform('https://b23.tv/abc').id, 'bilibili');
  assert.equal(detectPlatform('https://www.xiaohongshu.com/explore/123').id, 'xiaohongshu');
  assert.equal(detectPlatform('https://youtu.be/abc12345678').id, 'youtube');
  assert.equal(detectPlatform('https://example.com/x').id, 'generic');
});

test('BV 号与 YouTube ID 提取', () => {
  assert.equal(extractBvid('https://www.bilibili.com/video/BV17x411w7KC?p=2'), 'BV17x411w7KC');
  assert.equal(extractYoutubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYoutubeId('https://youtu.be/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
});

test('SSRF 防护拦截内网', () => {
  assert.equal(isBlockedHost('127.0.0.1'), true);
  assert.equal(isBlockedHost('192.168.1.1'), true);
  assert.equal(isBlockedHost('169.254.169.254'), true);
  assert.equal(isBlockedHost('localhost'), true);
  assert.equal(isBlockedHost('www.douyin.com'), false);
});

const douyinHtml = `<html><script>window._ROUTER_DATA = ${JSON.stringify({
  loaderData: {
    'video_(id)/page': {
      videoInfoRes: {
        item_list: [
          {
            aweme_id: '7300000000000000000',
            desc: '测试视频标题',
            author: { nickname: '测试作者' },
            video: {
              duration: 65400,
              width: 1080,
              height: 1920,
              cover: { url_list: ['https://p3.douyinpic.com/cover.jpg'] },
              play_addr: { url_list: ['https://aweme.snssdk.com/aweme/v1/playwm/?video_id=abc'] },
              bit_rate: [
                { gear_name: '1080p', play_addr: { width: 1080, height: 1920, url_list: ['https://aweme.snssdk.com/aweme/v1/playwm/?video_id=abc&ratio=1080p'] } },
                { gear_name: '720p', play_addr: { width: 720, height: 1280, url_list: ['https://aweme.snssdk.com/aweme/v1/playwm/?video_id=abc&ratio=720p'] } },
              ],
            },
            music: { title: '测试歌曲', author: '歌手', play_url: { url_list: ['https://sf3.douyinpic.com/music.mp3'] } },
          },
        ],
      },
    },
  },
})};</script></html>`;

test('抖音分享页解析：无水印地址 + 多清晰度 + 音乐', () => {
  const aweme = extractDouyinAweme(douyinHtml);
  assert.ok(aweme);
  const result = awemeToResult(
    { ok: false, platform: 'douyin', platformLabel: '抖音', sourceUrl: 'x', title: '', author: '', cover: '', duration: '', videos: [], images: [], music: null, notice: '', error: '' },
    aweme,
  );
  assert.equal(result.ok, true);
  assert.equal(result.title, '测试视频标题');
  assert.equal(result.author, '测试作者');
  assert.equal(result.videos.length, 2);
  assert.ok(result.videos[0].url.includes('/play/'));
  assert.ok(!result.videos[0].url.includes('playwm'));
  assert.equal(result.music.title, '测试歌曲');
});

test('抖音图文笔记解析图片集', () => {
  const aweme = {
    aweme_id: '1',
    desc: '图文',
    author: { nickname: 'a' },
    images: [{ url_list: ['https://p3.douyinpic.com/1.jpg'] }, { url_list: ['https://p3.douyinpic.com/2.jpg'] }],
    video: {},
  };
  const result = awemeToResult(
    { ok: false, platform: 'douyin', platformLabel: '抖音', sourceUrl: 'x', title: '', author: '', cover: '', duration: '', videos: [], images: [], music: null, notice: '', error: '' },
    aweme,
  );
  assert.equal(result.ok, true);
  assert.equal(result.images.length, 2);
});

test('通用解析：og 标签 + mp4 直链', () => {
  const html = `<html><head>
    <meta property="og:title" content="快手测试视频">
    <meta property="og:image" content="https://p2.a.kuaishou.com/cover.jpg">
    <meta property="og:video" content="https://v2.kwaicdn.com/video.mp4?token=1">
    </head><body><script>var x={"photoUrl":"https://v2.kwaicdn.com/other.mp4"}</script></body></html>`;
  const media = extractGenericMedia(html, 'https://www.kuaishou.com/short-video/123');
  assert.equal(media.title, '快手测试视频');
  assert.equal(media.cover, 'https://p2.a.kuaishou.com/cover.jpg');
  assert.ok(media.videos.some((v) => v.url.includes('video.mp4')));
});
