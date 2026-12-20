import {createClient} from '../mmcute/supabase.mjs';
const result=(res,status,data)=>{res.setHeader('Cache-Control','no-store');return res.status(status).json(data)};
const net=(url,options)=>fetch(url,{...options,signal:AbortSignal.timeout(6500)});
export function makeInviteHandler({create=createClient,request=net,env=process.env}={}){
 return async (req,res)=>{
  if(req.method!=='POST')return result(res,405,{error:'method'});
  const {MMCUTE_SUPABASE_URL:url,MMCUTE_SUPABASE_PUBLISHABLE_KEY:key,MMCUTE_SUPABASE_SECRET_KEY:secret,MMCUTE_ADMIN_INVITES_ENABLED:enabled,MMCUTE_ADMIN_INVITE_REDIRECT:redirectTo}=env;
  if(enabled!=='true'||!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url??'')||!key?.startsWith('sb_publishable_')||!secret?.startsWith('sb_secret_')||!/^https:\/\/mmcute-studio\.vercel\.app\/admin\/activate$/.test(redirectTo??''))return result(res,503,{error:'disabled'});
  const auth=req.headers.authorization;
  if(typeof auth!=='string'||!/^Bearer [A-Za-z0-9._-]{15,4096}$/.test(auth))return result(res,401,{error:'sign_in'});
  if(!req.headers['content-type']?.startsWith('application/json'))return result(res,415,{error:'type'});
  let email;
  try{email=(typeof req.body==='string'?JSON.parse(req.body):req.body)?.email?.trim().toLowerCase()}catch{return result(res,400,{error:'email'})}
  if(typeof email!=='string'||email.length>254||!/^[-\w.!#$%&'*+/=?^`{|}~]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(email))return result(res,400,{error:'email'});
  const headers={apikey:key,Authorization:auth};
  try{
   const owner=await request(url+'/rest/v1/mmcute_owners?select=user_id',{headers});
   if(!owner.ok)return result(res,403,{error:'owner_only'});
   const rows=await owner.json();
   if(!Array.isArray(rows)||rows.length!==1)return result(res,403,{error:'owner_only'});
   const quota=await request(url+'/rest/v1/rpc/mmcute_reserve_shop_invite',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:'{}'});
   if(!quota.ok)return result(res,503,{error:'try_again'});
   if(await quota.json()!==true)return result(res,429,{error:'day_limit'});
   const service=create(url,secret,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:net}});
   const invited=await service.auth.admin.inviteUserByEmail(email,{redirectTo});
   if(invited.error||!invited.data?.user?.id)return result(res,409,{error:'invite_not_created'});
   const granted=await service.from('mmcute_editors').insert({user_id:invited.data.user.id,email});
   if(granted.error)return result(res,502,{error:'invited_but_not_granted'});
   return result(res,201,{ok:true});
  }catch{return result(res,502,{error:'try_again'})}
 };
}
export default makeInviteHandler();
