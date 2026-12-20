import assert from 'node:assert/strict';
import handler from '../api/scan-product.mjs';
const env={MMCUTE_SCAN_ENABLED:'true',MMCUTE_SUPABASE_URL:'https://example.supabase.co',MMCUTE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_testing',MMCUTE_OPENAI_API_KEY:'test-only',MMCUTE_VISION_MODEL:'test-model'};
Object.assign(process.env,env);
function response(){return {code:0,body:null,setHeader(){},status(n){this.code=n;return this},json(x){this.body=x;return x}}}
const request={method:'POST',headers:{'content-type':'application/json',authorization:'Bearer test-token-long-enough'},body:{images:['data:image/jpeg;base64,/9j/AAAA']}};
let role=true, quota=true, hits=0;
globalThis.fetch=async (url,options)=>{
 if(url.endsWith('/auth/v1/user'))return Response.json({id:'10000000-0000-4000-8000-000000000001'});
 if(url.includes('/mmcute_editors?'))return Response.json(role?[{user_id:'test-editor'}]:[]);
 if(url.includes('/mmcute_categories?'))return Response.json([{key:'ภาษาไทย',label:'ภาษาไทย'},{key:'สื่อแต่งห้อง',label:'สื่อแต่งห้อง'}]);
 if(url.includes('/rpc/'))return Response.json(quota);
 hits++;
 assert.match(url,/^https:\/\/api\.openai\.com/);const body=JSON.parse(options.body);
 assert.equal(body.store,false);
 assert.equal(body.input[0].content.filter(x=>x.type==='input_image').length,1);
 return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify({title:'บัตรคำ',description:'ชุดบัตรคำภาษาไทย',category_keys:['ภาษาไทย','สื่อแต่งห้อง','x','ภาษาไทย'],uncertain:false,price:999})}]}]});
};
let r=response();delete process.env.MMCUTE_SCAN_ENABLED;await handler(request,r);assert.equal(r.code,503);Object.assign(process.env,env);
r=response();await handler({...request,headers:{'content-type':'application/json'}},r);assert.equal(r.code,401);
r=response();await handler({...request,body:{images:['https://untrusted.test/image.jpeg']}},r);assert.equal(r.code,400);
r=response();role=false;await handler(request,r);assert.equal(r.code,403);assert.equal(hits,0);role=true;
r=response();quota=false;await handler(request,r);assert.equal(r.code,429);assert.equal(hits,0);quota=true;
r=response();await handler(request,r);assert.equal(r.code,200);
assert.deepEqual(r.body,{title:'บัตรคำ',description:'ชุดบัตรคำภาษาไทย',category_keys:['ภาษาไทย','สื่อแต่งห้อง'],uncertain:false});
console.log('Scan endpoint checks disabled state, authenticated editor, safe image input, budget and multiple validated category suggestions; no real API calls');
