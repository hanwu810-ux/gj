// 本地开发服务器：模拟 Vercel 静态托管 + /api 函数。运行：npm run dev（默认 3000 端口）
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import parseHandler from '../api/parse.js';
import downloadHandler from '../api/download.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT) || 3000;

function enhance(res) {
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (obj) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(obj));
    return res;
  };
  return res;
}

const server = createServer(async (req, res) => {
  enhance(res);
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/api/parse' || url.pathname === '/api/download') {
      if (req.method === 'POST') {
        const chunks = [];
        for await (const c of req) chunks.push(c);
        try {
          req.body = JSON.parse(Buffer.concat(chunks).toString() || '{}');
        } catch {
          req.body = {};
        }
      }
      return await (url.pathname === '/api/parse' ? parseHandler : downloadHandler)(req, res);
    }
    const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    if (file.includes('..')) return res.status(400).end('bad path');
    const content = await readFile(join(root, file));
    res.setHeader('Content-Type', file.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream');
    res.end(content);
  } catch {
    res.status(404).end('not found');
  }
});

server.listen(port, () => console.log(`本地预览：http://localhost:${port}`));
