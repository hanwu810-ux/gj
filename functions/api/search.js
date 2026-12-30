import handler from '../../api/search.js';
export async function onRequest(context){
  const req=context.request; const url=new URL(req.url);
  let body={}; if(req.method==='POST'){ try{body=await req.json()}catch{} }
  const mockReq={method:req.method,url:url.pathname+url.search,body,headers:Object.fromEntries(req.headers)};
  let status=200,headers={},data=null;
  const mockRes={setHeader:(k,v)=>headers[k]=v,status:(s)=>{status=s;return mockRes},json:(d)=>{data=d;return mockRes},send:(d)=>{data=d;return mockRes},end:(d)=>{data=d??data;return mockRes}};
  await handler(mockReq,mockRes);
  return new Response(typeof data==='string'?data:JSON.stringify(data),{status,headers:{'Content-Type':'application/json',...headers}});
}
