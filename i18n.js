/* 净影 JINGYING 中英双语切换（零依赖）
   默认中文；选择存 localStorage('jy-lang')；切换即时生效不刷新，不动输入框内容。
   静态文案按文本节点精确匹配翻译；动态文案在各页脚本里用 window.JY.t(zh, en)。 */
(function () {
  var KEY = 'jy-lang';
  var lang = 'zh';
  try { if (localStorage.getItem(KEY) === 'en') lang = 'en'; } catch (e) {}

  var TITLES = {
    '净影 - 无水印视频解析下载 | 抖音/B站/YouTube视频下载': '净影 JINGYING - No-Watermark Video Downloader | Douyin / Bilibili / YouTube',
    '净影小店 - AI提示词包/短视频钩子文案/字幕翻译服务': '净影 JINGYING Shop - AI Prompt Pack / Video Hooks / Subtitle & Translation Services',
    'SRT字幕格式化工具 - 重新编号/时间偏移/去标签 | 净影': 'SRT Subtitle Formatter - Renumber / Time Shift / Strip Tags | 净影 JINGYING',
    'AI提示词生成器 - 文案/短视频脚本/办公提示词模板 | 净影': 'AI Prompt Generator - Copy / Short-Video Script / Office Prompt Templates | 净影 JINGYING',
    '抖音无水印视频下载 - 免费无水印解析 | 净影': 'Douyin No-Watermark Video Downloader - Free | 净影 JINGYING',
    'B站视频下载 - 免费无水印解析 | 净影': 'Bilibili Video Downloader - Free | 净影 JINGYING',
    'YouTube视频下载 - 免费无水印解析 | 净影': 'YouTube Video Downloader - Free | 净影 JINGYING',
    'TikTok无水印下载 - 免费无水印解析 | 净影': 'TikTok No-Watermark Downloader - Free | 净影 JINGYING',
    '快手无水印下载 - 免费无水印解析 | 净影': 'Kuaishou No-Watermark Downloader - Free | 净影 JINGYING',
    '小红书视频图片下载 - 免费无水印解析 | 净影': 'Xiaohongshu Video & Photo Downloader - Free | 净影 JINGYING',
    '微博视频下载 - 免费无水印解析 | 净影': 'Weibo Video Downloader - Free | 净影 JINGYING',
    'X视频下载 - 免费无水印解析 | 净影': 'X (Twitter) Video Downloader - Free | 净影 JINGYING'
  };

  /* 中文原文 -> 英文。键为页面上修剪空白后的完整文本节点/属性值。 */
  var MAP = {
    /* 导航与品牌 */
    'JINGYING · 工具与数字产品': 'JINGYING · Tools & Digital Products',
    '视频下载': 'Video Downloader',
    'SRT字幕工具': 'SRT Subtitle Tool',
    'SRT 字幕工具': 'SRT Subtitle Tool',
    '提示词生成器': 'Prompt Generator',
    '净影小店': 'JINGYING Shop',
    /* 平台名 */
    '抖音': 'Douyin', '哔哩哔哩': 'Bilibili', '快手': 'Kuaishou',
    '小红书': 'Xiaohongshu', '微博': 'Weibo',
    '抖音下载': 'Douyin Downloader',
    '哔哩哔哩 B站下载': 'Bilibili Downloader',
    'YouTube下载': 'YouTube Downloader',
    'TikTok下载': 'TikTok Downloader',
    '快手下载': 'Kuaishou Downloader',
    '小红书下载': 'Xiaohongshu Downloader',
    '微博下载': 'Weibo Downloader',
    'X / Twitter下载': 'X / Twitter Downloader',
    /* 首页 */
    '📢 粘贴分享链接即可解析无水印视频 / 图片，免费使用，无需登录': '📢 Paste a share link to download videos / photos without watermark. Free, no sign-up.',
    '复制链接 → 粘贴到下面 → 点解析 → 下载保存，就这么简单': 'Copy a link → paste it below → tap Parse → download. That simple.',
    '把分享链接或整段分享文案粘贴到这里…\n批量解析：一行一个链接，最多 20 条': 'Paste a share link or the whole share text here…\nBatch mode: one link per line, up to 20 links',
    '解析链接': 'Parse Link',
    '批量解析': 'Batch Parse',
    '粘贴': 'Paste',
    '清空': 'Clear',
    '使用方法：在抖音/B站等 App 里点「分享 → 复制链接」，回到这里粘贴后点「解析链接」。批量解析可一次粘贴多条（一行一条）。解析结果里的下载按钮会直接保存文件到你的设备。': 'How it works: in Douyin, Bilibili or another app, tap Share → Copy link, come back here, paste it and tap “Parse Link”. Batch mode accepts many links at once (one per line). Download buttons in the results save files straight to your device.',
    '全部': 'All',
    '搜索视频关键词，如：奔跑吧': 'Search videos, e.g. cute cats',
    '搜索视频': 'Search',
    '选平台搜视频，点「预览播放」先看，点「解析下载」拿下载链接（大小在下载按钮上）。抖音/快手/小红书/TikTok/微博/X 搜索会跳转平台并附相关视频，复制链接粘贴回来下载。': 'Pick a platform and search. Tap “Preview” to watch first, or “Parse & Download” to get download links (file sizes are shown on the buttons). Searching Douyin / Kuaishou / Xiaohongshu / TikTok / Weibo / X opens that platform plus related videos — copy a link and paste it back here to download.',
    '🔥 热门视频': '🔥 Trending Videos',
    '分享本站': 'Share This Site',
    '链接已复制': 'Link Copied',
    '加载中…': 'Loading…',
    '解析历史': 'Parse History',
    '清空历史': 'Clear History',
    '各平台下载指南': 'Download Guides by Platform',
    '常见问题': 'FAQ',
    '怎么下载视频？': 'How do I download a video?',
    '复制分享链接粘贴到输入框，点解析链接，再点下载按钮保存。': 'Copy the share link, paste it into the box, tap Parse Link, then tap a download button to save.',
    '解析失败怎么办？': 'What if parsing fails?',
    '确认链接公开可访问，换分享链接重试；私密、付费、已删除内容无法解析。': 'Make sure the link is publicly accessible and try the share link again. Private, paid or deleted content cannot be parsed.',
    '下载没声音怎么办？': 'What if the download has no sound?',
    '选择标注有声的清晰度；YouTube高清会自动合并音视频。': 'Pick a quality option marked as having audio. For YouTube HD, audio and video are merged automatically.',
    '怎么搜索视频？': 'How do I search for videos?',
    '选YouTube或B站平台输入关键词搜索，可预览后解析下载。': 'Choose YouTube or Bilibili, enter keywords, preview the results, then parse and download.',
    '净影仅提供公开链接的技术解析，不存储任何视频、图片或用户数据。': '净影 JINGYING only parses public links. We store no videos, photos or user data.',
    '视频/图片版权归原平台及作者所有，下载内容仅供个人学习收藏，请勿搬运、商用或二次分发。': 'Videos and photos belong to their platforms and creators. Downloads are for personal use only — no reposting, commercial use or redistribution.',
    /* 客服窗口 */
    '💬 联系客服': '💬 Support',
    '客服韩蕊狗子 🐶': 'Support · Hanrui Gouzi 🐶',
    '你好！下载遇到问题先点下面常见问题，解决不了直接联系我，我看到马上处理。': 'Hi! If downloading gives you trouble, try the common questions below first. Still stuck? Message me directly and I will sort it out.',
    '怎么下载？': 'How to download?',
    '解析失败': 'Parsing failed',
    '下载没声音': 'No sound',
    '怎么搜索？': 'How to search?',
    '把视频分享链接整段粘贴到上方输入框，点「解析链接」即可。抖音/B站/快手/小红书/TikTok/YouTube/微博/X都支持，私密或需登录的视频解析不了。': 'Paste the whole share text into the box above and tap “Parse Link”. Douyin, Bilibili, Kuaishou, Xiaohongshu, TikTok, YouTube, Weibo and X are supported. Private or login-only videos cannot be parsed.',
    '部分YouTube长视频会被平台机器人检查拦截，暂时下不了；普通视频正常。换个清晰度或稍后再试。': 'Some long YouTube videos are blocked by YouTube bot checks and cannot be downloaded for now; regular videos work fine. Try another quality or come back later.',
    '选1080P/720P有声音版，下载时会在浏览器里自动合并声音，稍等进度完成即可，不要关页面。': 'Choose the 1080P/720P version with audio. Sound is merged in your browser during download — wait for it to finish and keep the page open.',
    '在搜索区选平台输入关键词，YouTube和B站可直接搜；抖音等平台搜索需登录，请粘贴链接解析。': 'Pick a platform in the search area and enter keywords. YouTube and Bilibili can be searched directly; platforms like Douyin require login for search, so paste a link to parse instead.',
    'Telegram 联系客服': 'Chat on Telegram',
    '邮件联系': 'Email Us',
    /* 小店 */
    '别人还在找模板，你已经发出去三条了': 'While others hunt for templates, you have already posted three videos',
    '净影小店只卖我们自己每天在用的东西：提示词、钩子文案、字幕翻译。': 'The JINGYING Shop only sells what we use ourselves every day: prompts, hook copy, subtitles and translation.',
    '不刷销量、不编评价，适不适合你，咨询完再决定。': 'No fake sales, no made-up reviews. Ask first, then decide if it fits you.',
    '本站暂未开通在线支付：数字产品通过 Telegram 客服确认后交付，服务类可在 Fiverr 下单。': 'Online checkout is not available yet: digital products are delivered after confirmation via Telegram support, and services can be ordered on Fiverr.',
    '数字产品': 'Digital Product',
    '服务': 'Service',
    'AI 提示词实战包': 'AI Prompt Playbook',
    '写文案、做短视频脚本、查资料、办公交付四类场景的提示词模板，复制改几个词就能用。附使用说明，不用自己从零试错。': 'Prompt templates for four everyday jobs — copywriting, short-video scripts, research and office deliverables. Copy, tweak a few words, and use. Includes a usage guide, so no trial-and-error from scratch.',
    '/ 一次买断': '/ one-time',
    'Telegram 咨询购买': 'Buy via Telegram',
    '短视频钩子文案包': 'Short-Video Hook Copy Pack',
    '对立、反差、悬念、数字结果四种钩子开场模板，配标题与封面大字写法。视频没人点开，先改前三秒。': 'Opening-hook templates in four styles — contrast, conflict, suspense and numbers — plus title and cover-text formulas. If nobody clicks your video, fix the first three seconds.',
    '中英字幕制作': 'Chinese–English Subtitles',
    '视频字幕翻译与时间轴对齐，交付 SRT 文件。AI 辅助加人工精修，先发视频链接确认时长再报价。': 'Subtitle translation with timing alignment, delivered as an SRT file. AI-assisted and human-polished. Send your video link first so we can confirm the length and quote.',
    '/ 起 · Fiverr下单': '/ from · order on Fiverr',
    'Fiverr 下单': 'Order on Fiverr',
    '先咨询': 'Ask First',
    '中英翻译与本地化': 'Chinese–English Translation & Localization',
    '产品页、App 文案、网站内容中英互译，按中文阅读习惯本地化，不直译腔。先发原文确认字数再报价。': 'Product pages, app copy and website content, translated both ways and localized for natural reading — no stiff literal translation. Send the source text first for a word-count quote.',
    '购买前先看这三句': 'Three things to know before buying',
    '怎么交付？': 'How is it delivered?',
    '数字产品确认付款方式后通过 Telegram 发送文件；服务类在 Fiverr 平台内交付。': 'Digital products are sent as files via Telegram once payment is confirmed; services are delivered inside Fiverr.',
    '能退款吗？': 'Can I get a refund?',
    '数字文件发出后无法回收，不支持无理由退款；内容与描述不符可联系客服处理。服务类按 Fiverr 平台规则。': 'Digital files cannot be taken back once sent, so no-refund-for-no-reason. If the content does not match the description, contact support. Services follow Fiverr rules.',
    '先试用行吗？': 'Can I try before buying?',
    '本站': 'Our free',
    '和': 'and',
    '免费随便用，': 'are free to use, and so is',
    '也免费。': '.',
    '净影 gj.gcjc.me · 客服 Telegram': '净影 JINGYING · gj.gcjc.me · Support on Telegram',
    '数字产品为虚拟商品，请确认需求后再购买。': 'Digital products are virtual goods — please make sure you need them before buying.',
    /* SRT 工具 */
    'SRT 字幕格式化': 'SRT Subtitle Formatter',
    '字幕对不上、编号乱了、带一堆标签？粘贴进来一键修好。': 'Subtitles out of sync, numbering messed up, full of tags? Paste them here and fix in one click.',
    '纯浏览器处理，不上传你的文件。': 'Processed entirely in your browser — your file is never uploaded.',
    '把 SRT 字幕内容粘贴到这里…\n\n1\n00:00:01,000 --> 00:00:03,500\n第一句字幕': 'Paste your SRT subtitles here…\n\n1\n00:00:01,000 --> 00:00:03,500\nFirst subtitle line',
    '时间偏移（秒，正数延后）：': 'Time shift (seconds, positive = later):',
    '去除 HTML 标签': 'Strip HTML tags',
    '格式化': 'Format',
    '下载 SRT': 'Download SRT',
    '填入示例': 'Load Sample',
    '格式化会重新编号、统一时间格式（HH:MM:SS,mmm）、去掉多余空行。时间偏移适合字幕整体快了或慢了几秒的情况，偏移后小于 0 的时间会钳到 0。': 'Formatting renumbers cues, normalizes timestamps (HH:MM:SS,mmm) and removes extra blank lines. Time shift is for subtitles that run a few seconds early or late; times below 0 are clamped to 0.',
    '需要人工做字幕？看': 'Need subtitles done for you? See the',
    '净影小店字幕服务': 'JINGYING Shop subtitle service',
    '净影 gj.gcjc.me · 免费工具，数据只在你的浏览器里处理': '净影 JINGYING · gj.gcjc.me · Free tool — your data stays in your browser',
    /* 提示词工具 */
    'AI 提示词生成器': 'AI Prompt Generator',
    '提示词写不好，AI 再强也白搭。选场景、填主题，生成一条能直接用的。': 'A weak prompt wastes a strong AI. Pick a scenario, enter a topic, and get a prompt you can use right away.',
    '使用场景': 'Scenario',
    '短视频钩子文案': 'Short-video hook copy',
    '产品/带货文案': 'Product / sales copy',
    '查资料做调研': 'Research',
    '办公交付（文档/汇报）': 'Office deliverable (doc / report)',
    '主题 / 产品 / 任务': 'Topic / product / task',
    '如：免费视频下载工具': 'e.g. a free video downloader',
    '目标人群（可空）': 'Target audience (optional)',
    '如：经常存视频的普通用户': 'e.g. people who save videos often',
    '语气风格': 'Tone',
    '口语化、直接': 'Casual and direct',
    '专业、可信': 'Professional and credible',
    '幽默、有梗': 'Funny, with memes',
    '简洁、干练': 'Concise and crisp',
    '生成的提示词会出现在这里，复制到任意 AI 对话里使用': 'Your generated prompt appears here — copy it into any AI chat',
    '生成提示词': 'Generate Prompt',
    '复制': 'Copy',
    '生成结果是模板拼装，记得把里面的具体信息换成你的真实情况；不要让 AI 编造销量、评价和收益数字。': 'The result is assembled from a template — swap in your real details, and never let the AI invent sales figures, reviews or earnings.',
    '想要成套模板？看': 'Want a full template set? See the',
    '净影小店 AI 提示词实战包': 'JINGYING Shop AI Prompt Playbook',
    '净影 gj.gcjc.me · 免费工具，输入内容不上传': '净影 JINGYING · gj.gcjc.me · Free tool — nothing you type is uploaded',
    /* 平台页通用 */
    '使用步骤': 'How to Use',
    '回到本站粘贴链接点解析': 'Come back here, paste the link and tap Parse',
    '选择清晰度下载保存': 'Pick a quality and download',
    '去解析下载': 'Parse & Download Now',
    '免费吗？需要登录吗？': 'Is it free? Do I need an account?',
    '免费，无需登录，粘贴公开链接即可解析。': 'Free, no account needed. Just paste a public link.',
    '下载内容能商用吗？': 'Can I use downloads commercially?',
    '版权归原作者，仅供个人学习收藏，请勿搬运商用。': 'Copyright belongs to the original creator. Personal use only — no reposting or commercial use.',
    '其他平台': 'Other Platforms',
    '本站仅解析公开链接，不存储视频；版权归原作者，仅供个人学习收藏。': 'We only parse public links and store no videos. Copyright belongs to the original creators; personal use only.',
    /* 平台页专属 */
    '抖音无水印视频下载': 'Douyin No-Watermark Video Downloader',
    '在抖音点分享→复制链接，粘贴解析。支持无水印视频、封面、背景音乐；图集可下图片。限制：私密/已删除作品无法解析。': 'In Douyin, tap Share → Copy link, then paste it here. Supports no-watermark video, cover image and background music; photo posts download as images. Limit: private or deleted posts cannot be parsed.',
    '在抖音打开视频，点分享复制链接': 'Open the video in Douyin and tap Share → Copy link',
    '抖音视频怎么下载？': 'How do I download a Douyin video?',
    'B站视频下载': 'Bilibili Video Downloader',
    '复制B站视频链接或BV号链接粘贴解析，支持720P等清晰度有声MP4。限制：大会员专享/付费课程不绕过。': 'Copy a Bilibili video link (or BV link) and paste it here. Supports MP4 with sound at 720P and other qualities. Limit: premium-only and paid-course content is not bypassed.',
    '在哔哩哔哩 B站打开视频，点分享复制链接': 'Open the video on Bilibili and tap Share → Copy link',
    '哔哩哔哩 B站视频怎么下载？': 'How do I download a Bilibili video?',
    'YouTube视频下载': 'YouTube Video Downloader',
    '粘贴YouTube链接，支持1080P/720P有声合并下载。限制：部分视频因YouTube对机房IP做bot检查暂时下不了，如实提示。': 'Paste a YouTube link to download at 1080P/720P with audio merged in. Limit: some videos are temporarily blocked by YouTube bot checks on server IPs — we will tell you honestly when that happens.',
    '在YouTube打开视频，点分享复制链接': 'Open the video on YouTube and tap Share → Copy link',
    'YouTube视频怎么下载？': 'How do I download a YouTube video?',
    'TikTok无水印下载': 'TikTok No-Watermark Downloader',
    '复制TikTok分享链接粘贴解析无水印视频。限制：地区限制/私密视频无法解析。': 'Copy a TikTok share link and paste it here for a no-watermark video. Limit: region-locked or private videos cannot be parsed.',
    '在TikTok打开视频，点分享复制链接': 'Open the video in TikTok and tap Share → Copy link',
    'TikTok视频怎么下载？': 'How do I download a TikTok video?',
    '快手无水印下载': 'Kuaishou No-Watermark Downloader',
    '复制快手分享链接粘贴解析。限制：搜索需登录，可粘贴链接下载。': 'Copy a Kuaishou share link and paste it here. Limit: search requires login, but link downloads work.',
    '在快手打开视频，点分享复制链接': 'Open the video in Kuaishou and tap Share → Copy link',
    '快手视频怎么下载？': 'How do I download a Kuaishou video?',
    '小红书视频图片下载': 'Xiaohongshu Video & Photo Downloader',
    '复制小红书笔记链接，解析视频或图片。限制：需登录可见内容无法解析。': 'Copy a Xiaohongshu note link to parse its video or photos. Limit: login-only content cannot be parsed.',
    '在小红书打开视频，点分享复制链接': 'Open the post in Xiaohongshu and tap Share → Copy link',
    '小红书视频怎么下载？': 'How do I download a Xiaohongshu video?',
    '微博视频下载': 'Weibo Video Downloader',
    '复制微博链接粘贴解析视频。限制：访客拦截时请用分享链接。': 'Copy a Weibo link and paste it here to parse the video. Limit: if guest access is blocked, use the share link.',
    '在微博打开视频，点分享复制链接': 'Open the video on Weibo and tap Share → Copy link',
    '微博视频怎么下载？': 'How do I download a Weibo video?',
    'X视频下载': 'X (Twitter) Video Downloader',
    '复制X帖子链接解析视频。限制：受保护账号内容无法解析。': 'Copy an X post link to parse its video. Limit: protected-account content cannot be parsed.',
    '在X / Twitter打开视频，点分享复制链接': 'Open the video on X / Twitter and tap Share → Copy link',
    'X / Twitter视频怎么下载？': 'How do I download an X / Twitter video?'
  };

  var originals = new WeakMap(); /* text node -> {raw, zh} */
  var attrOriginals = new WeakMap(); /* element -> {attr: zh} */

  function translateTextNode(node) {
    var rec = originals.get(node);
    if (!rec) {
      var raw = node.nodeValue;
      var zh = raw.trim();
      if (!zh || !MAP[zh]) return;
      rec = { raw: raw, zh: zh };
      originals.set(node, rec);
    }
    if (lang === 'en') {
      var lead = rec.raw.match(/^\s*/)[0];
      var tail = rec.raw.match(/\s*$/)[0];
      node.nodeValue = lead + MAP[rec.zh] + tail;
    } else {
      node.nodeValue = rec.raw;
    }
  }

  function translateAttrs(el) {
    ['placeholder', 'title', 'alt', 'data-a'].forEach(function (attr) {
      if (!el.hasAttribute || !el.hasAttribute(attr)) return;
      var store = attrOriginals.get(el) || {};
      if (!(attr in store)) {
        var zh = el.getAttribute(attr).trim();
        if (!MAP[zh]) return;
        store[attr] = el.getAttribute(attr);
        attrOriginals.set(el, store);
      }
      el.setAttribute(attr, lang === 'en' ? MAP[store[attr].trim()] : store[attr]);
    });
  }

  function apply() {
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    var zhTitle = document.title;
    if (lang === 'en' && TITLES[zhTitle]) document.title = TITLES[zhTitle];
    if (lang === 'zh') {
      for (var k in TITLES) if (TITLES[k] === zhTitle) { document.title = k; break; }
    }
    if (!document.body) return;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode;
        if (!p || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE') return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(translateTextNode);
    document.body.querySelectorAll('[placeholder],[title],[alt],[data-a]').forEach(translateAttrs);
    var btn = document.getElementById('jyLangBtn');
    if (btn) {
      btn.textContent = lang === 'en' ? '中文' : 'EN';
      btn.setAttribute('aria-label', lang === 'en' ? '切换到中文' : 'Switch to English');
    }
  }

  function setLang(next) {
    lang = next === 'en' ? 'en' : 'zh';
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    apply();
    document.dispatchEvent(new CustomEvent('jy-lang', { detail: { lang: lang } }));
  }

  function injectButton() {
    if (document.getElementById('jyLangBtn')) return;
    var links = document.querySelector('.jy-links');
    if (!links) return;
    var btn = document.createElement('button');
    btn.id = 'jyLangBtn';
    btn.type = 'button';
    btn.className = 'jy-lang';
    btn.textContent = lang === 'en' ? '中文' : 'EN';
    btn.setAttribute('aria-label', lang === 'en' ? '切换到中文' : 'Switch to English');
    btn.onclick = function () { setLang(lang === 'en' ? 'zh' : 'en'); };
    links.appendChild(btn);
  }

  window.JY = {
    get lang() { return lang; },
    t: function (zh, en) { return lang === 'en' ? en : zh; },
    setLang: setLang
  };

  function init() { injectButton(); apply(); }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  /* 脚本若放在页面中部，后面的静态文案还没解析完，DOM 就绪后再补一遍 */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply);
  }
})();
