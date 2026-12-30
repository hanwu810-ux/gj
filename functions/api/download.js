import { UA_DESKTOP, assertPublicUrl } from '../../lib/util.js';
function refererFor(h){if(/bilibili|bilivideo|hdslb|akamaized|upos/i.test(h))return'https://www.bilibili.com/';if(/douyin|byteimg|snssdk|ixigua/i.test(h))return'https://www.douyin.com/';if(/xiaohongshu|xhscdn/i.test(h))return'https://www.xiaohongshu.com/';if(/kuaishou|gifshow/i.test(h))return'https://www.kuaishou.com/';if(/weibo|sinaimg/i.test(h))return'https://weibo.com/';if(/tiktok/i.test(h))return'https://www.tiktok.com/';}
export async function onRequestGet(context){
 const u=new URL(context.request.url);let parsed;
 try{parsed=assertPublicUrl(u.searchParams.get('url')||'')}catch(e){return Response.json({ok:false,error:e.message},{status:400})}
 const up=await fetch(parsed.href,{headers:{'User-Agent':UA_DESKTOP,...(refererFor(parsed.hostname)?{Referer:refererFor(parsed.hostname)}:{})}});
 if(!up.ok||!up.body)return Response.json({ok:false,error:'源站返回 HTTP '+up.status},{status:502});
 const name=(u.searchParams.get('name')||'download.mp4').replace(/[\\/:*?"<>|\r\n]+/g,'_').slice(0,80);
 return new Response(up.body,{headers:{'Content-Type':up.headers.get('content-type')||'application/octet-stream','Content-Disposition':`attachment; filename*=UTF-8''${encodeURIComponent(name)}`,'Cache-Control':'no-store'}});
}
