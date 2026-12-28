# 下载工具（gj）

粘贴链接解析无水印视频 / 图片 / 封面 / 背景音乐的在线工具，部署域名：**gj.gcjc.me**

支持平台：抖音、哔哩哔哩、快手、小红书、TikTok、微博、X / Twitter（通用解析），YouTube 仅标题+封面（平台拦截服务器取直链，页面如实提示）。

## 功能

- 单条解析：粘贴整段分享文案自动提取链接
- 批量解析：一次最多 20 条
- 抖音：无水印视频多清晰度、图文笔记图片集、封面、背景音乐
- B站：BV 号 / 短链，720P/480P/360P 等清晰度（经本站代理下载绕防盗链）
- 快手 / 小红书 / TikTok / 微博等：og 标签 + 内嵌数据通用提取
- 解析历史（浏览器本地保存，不上传服务器）

## 合规说明

- 只解析**公开链接**，不带账号 Cookie，不绕登录墙 / 验证码
- 不存储任何视频、图片或用户数据；下载代理只转发不落盘
- 页面含版权声明：版权归原作者，仅供个人学习收藏

## 技术结构

```
index.html          前端单页（无构建步骤）
api/parse.js        Vercel Serverless：链接解析（POST {text} 或 {urls:[...]}）
api/download.js     Vercel Serverless：代理下载（补 Referer、强制保存）
lib/platforms.js    各平台解析逻辑
lib/util.js         链接提取 / 平台识别 / SSRF 防护
test/parse.test.js  本地单测（fixture 样本，不联网）
scripts/dev.js      本地开发服务器（模拟 Vercel）
vercel.json         函数时长与安全头配置
```

无第三方依赖，Node >= 18。

## 本地运行

```bash
npm test     # 跑单测
npm run dev  # http://localhost:3000
```

## 部署（GitHub + Vercel + Cloudflare）

1. GitHub 新建仓库 `gj`，把本项目推送上去：
   ```bash
   git remote add origin https://github.com/<你的账号>/gj.git
   git push -u origin main
   ```
2. Vercel 用 Gmail 登录 → Add New Project → Import GitHub 仓库 `gj` → Framework 选 Other，直接 Deploy（无需环境变量、无需构建命令）。
3. Vercel 项目 Settings → Domains → 添加 `gj.gcjc.me`，Vercel 会给出一条 CNAME 记录（指向 `cname.vercel-dns.com`）。
4. Cloudflare 登录（Gmail）→ 域名 `gcjc.me` → DNS → 添加记录：
   - 类型 `CNAME`，名称 `gj`，目标 `cname.vercel-dns.com`，代理状态选 **DNS only（灰色云）**（让 Vercel 签发证书；如需开橙色云，SSL 模式须设为 Full (strict)）。
5. 等 DNS 生效后访问 https://gj.gcjc.me 验证；之后每次 push 到 GitHub，Vercel 自动重新部署。

## 已知限制

- YouTube 直链被平台拦截，只能拿标题和封面
- 小红书 / TikTok 风控较严，偶尔解析失败，稍后再试
- 代理下载受 Vercel 函数时长/体积限制，超大文件建议用「直链打开」
- 平台规则变化可能导致解析失效，需更新 `lib/platforms.js`
