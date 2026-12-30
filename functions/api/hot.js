export async function onRequest(){
  try{const r=await fetch('https://gj-two.vercel.app/api/hot'); if(r.ok) return new Response(await r.text(),{headers:{'Content-Type':'application/json'}});}catch{}
  return Response.json({ok:false,error:'热门榜单加载失败'});
}
