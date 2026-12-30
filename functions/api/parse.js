import handler from '../../api/parse.js';
export async function onRequest(context){
  const req=context.request; const url=new URL(req.url);
  let body={}; if(req.method==='POST'){ try{body=await req.json()}catch{} }
  const mockReq={method:req.method,url:url.pathname+url.search,body,headers:Object.fromEntries(req.headers)};
  let status=200,headers={},data=null;
  const mockRes={setHeader:(k,v)=>headers[k]=v,status:(s)=>{status=s;return mockRes},json:(d)=>{data=d;return mockRes},send:(d)=>{data=d;return mockRes},end:(d)=>{data=d??data;return mockRes}};
  await handler(mockReq,mockRes);
  const text=JSON.stringify(body)+url.search;
  if(/bilibili|b23\.tv/i.test(text) && data && data.results && data.results.some(r=>!r.ok)){
    try{ const r=await fetch('https://gj-two.vercel.app/api/parse',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}); if(r.ok){const d=await r.json(); if(d.results&&d.results.some(x=>x.ok)) data=d;} }catch{}
  }
  return new Response(typeof data==='string'?data:JSON.stringify(data),{status,headers:{'Content-Type':'application/json',...headers}});
}