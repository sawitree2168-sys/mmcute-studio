import assert from 'node:assert/strict';
import {makeInviteHandler} from '../api/invite-assistant.mjs';
const env={MMCUTE_ADMIN_INVITES_ENABLED:'true',MMCUTE_SUPABASE_URL:'https://example.supabase.co',MMCUTE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test',MMCUTE_SUPABASE_SECRET_KEY:'sb_secret_test',MMCUTE_ADMIN_INVITE_REDIRECT:'https://mmcute-studio.vercel.app/admin/activate'};
const res=()=>({setHeader(n,v){assert.equal(n,'Cache-Control');assert.equal(v,'no-store')},status(n){this.code=n;return this},json(b){this.body=b;return b}});
const request={method:'POST',headers:{'content-type':'application/json',authorization:'Bearer test-owner-token-123'},body:{email:'assistant@example.test'}};
let can=true,allow=true,sent=0,granted=0,failGrant=false;
const run=makeInviteHandler({env,request:async (url,options)=>{
 assert.equal(options.headers.Authorization,'Bearer test-owner-token-123');
 return Response.json(url.includes('mmcute_owners')?(can?[{user_id:'owner'}]:[]):allow);
},create:(url,key)=>{assert.equal(key,'sb_secret_test');return {
 auth:{admin:{inviteUserByEmail:async (email,{redirectTo})=>{sent++;assert.equal(email,'assistant@example.test');assert.equal(redirectTo,'https://mmcute-studio.vercel.app/admin/activate');return {data:{user:{id:'fake-assistant-id'}}}}}},
 from:key=>{assert.equal(key,'mmcute_editors');return {insert:async row=>{granted++;assert.deepEqual(row,{user_id:'fake-assistant-id',email:'assistant@example.test'});return {error:failGrant?{}:null}}}}
}}});
const check=async(req,expected)=>{const r=res();await run(req,r);assert.equal(r.code,expected);return r.body};
await check({...request,headers:{'content-type':'application/json'}},401);
await check({...request,body:{email:'not an email'}},400);
can=false;await check(request,403);assert.equal(sent,0);
can=true;allow=false;await check(request,429);assert.equal(sent,0);
allow=true;await check(request,201);assert.equal(sent,1);assert.equal(granted,1);
failGrant=true;assert.deepEqual(await check(request,502),{error:'invited_but_not_granted'});
console.log('Invitation handler: refuses invalid input and unauthorized actors, honors invite limit, sends only to validated email, and reports partial enrollment; mocked mail only');
