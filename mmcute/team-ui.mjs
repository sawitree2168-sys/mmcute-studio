const print=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
const status=(node,text,failed=false)=>{node.textContent=text;node.classList.toggle('mm-error',failed)};
export async function mountTeam(root,db,me,invitesEnabled){
 root.innerHTML='<section class="mm-config"><h2>ผู้ช่วยร้าน</h2><p>ผู้ช่วยมีบัญชีของตัวเอง ลงและแก้สินค้าได้ แต่จัดการบัญชี แบนเนอร์ หรือหมวดของร้านไม่ได้</p><div id="mm-assist-invite"></div><p id="mm-assist-status" role="status" aria-live="polite"></p><div id="mm-assist-list"></div></section>';
 const formSlot=root.querySelector('#mm-assist-invite'),notice=root.querySelector('#mm-assist-status'),list=root.querySelector('#mm-assist-list');
 async function refresh(){
  const {data,error}=await db.from('mmcute_editors').select('user_id,email').order('email');
  if(error){status(notice,'โหลดรายชื่อไม่ได้ กรุณาลองใหม่',true);return false}
  list.replaceChildren();
  if(data.filter(x=>x.user_id!==me.id).length===0)list.append(print('p','ยังไม่มีผู้ช่วยร้าน'));
  for(const row of data.filter(x=>x.user_id!==me.id)){
   const card=print('div','');card.className='mm-config-card';card.append(print('strong',row.email||'บัญชีผู้ช่วย'));
   const b=print('button','ถอนสิทธิ์');b.type='button';
   b.onclick=async()=>{
    if(!confirm('ถอนสิทธิ์ของ '+(row.email||'ผู้ช่วยคนนี้')+' ใช่ไหม? การแก้ไขที่ทำไว้จะไม่หาย'))return;
    b.disabled=true;
    try{
     const result=await db.from('mmcute_editors').delete().eq('user_id',row.user_id).select('user_id').maybeSingle();
     if(result.error||!result.data){status(notice,'ถอนสิทธิ์ไม่สำเร็จ บัญชีเจ้าของร้านจะถอนจากหน้านี้ไม่ได้',true);return}
     if(await refresh())status(notice,'ถอนสิทธิ์แล้ว');
    }catch{status(notice,'ติดต่อระบบไม่ได้ กรุณาลองใหม่',true)}finally{b.disabled=false}
   };
   card.append(document.createElement('br'),b);list.append(card);
  }
  return true;
 }
 if(invitesEnabled){
  formSlot.innerHTML='<form class="mm-config-card"><label>อีเมลผู้ช่วย<input type="email" name="email" required maxlength="254" autocomplete="off"></label><button class="mm-primary">ส่งลิงก์เชิญ</button></form>';
  const form=formSlot.querySelector('form'),send=form.querySelector('button');
  form.onsubmit=async e=>{
   e.preventDefault();const email=form.elements.email.value.trim();
   if(!confirm('ส่งลิงก์ให้ '+email+' เพื่อตั้งรหัสผ่านและเข้าเป็นผู้ช่วยร้านใช่ไหม?'))return;
   send.disabled=true;
   try{
    const {data,error}=await db.auth.getSession();if(error||!data.session)throw Error('missing session');
    const r=await fetch('/api/invite-assistant',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+data.session.access_token},body:JSON.stringify({email})});
    if(r.ok){form.reset();if(await refresh())status(notice,'ส่งคำเชิญแล้ว ให้ผู้ช่วยเปิดอีเมลเพื่อตั้งรหัสผ่าน');return}
    const code=(await r.json()).error;
    status(notice,code==='invited_but_not_granted'?'ส่งอีเมลแล้ว แต่ยังเปิดสิทธิ์ไม่ได้ กรุณาแจ้งผู้ตั้งค่าระบบ':r.status===429?'วันนี้ส่งคำเชิญครบแล้ว':'ส่งคำเชิญไม่สำเร็จ กรุณาตรวจอีเมลหรือแจ้งผู้ตั้งค่าระบบ',true);
   }catch{status(notice,'ติดต่อระบบไม่ได้ กรุณาลองใหม่',true)}finally{send.disabled=false}
  };
 }else{formSlot.append(print('p','ยังไม่ได้เปิดการส่งคำเชิญทางอีเมล'))}
 await refresh();
}
export async function mountActivation(root,db){
 const params=new URLSearchParams(location.hash.slice(1));
 const access_token=params.get('access_token'),refresh_token=params.get('refresh_token');
 const valid=(params.get('type')==='invite'||params.get('type')==='recovery')&&access_token&&refresh_token;
 history.replaceState(null,'','/admin/activate');
 const unavailable=()=>{
  root.innerHTML='<section class="mm-panel"><h1>เปิดลิงก์ตั้งรหัสผ่านไม่ได้</h1><p>ลิงก์อาจหมดอายุหรือบัญชียังไม่มีสิทธิ์ กรุณาติดต่อเจ้าของร้าน</p><a href="/admin">กลับหน้าล็อกอิน</a></section>';
 };
 if(!valid)return unavailable();
 try{
  const {data,error}=await db.auth.setSession({access_token,refresh_token});
  if(error||!data.user)return unavailable();
  const allowed=await db.from('mmcute_editors').select('user_id').eq('user_id',data.user.id).maybeSingle();
  if(allowed.error||!allowed.data){await db.auth.signOut({scope:'local'});return unavailable()}
  root.innerHTML='<section class="mm-panel"><h1>ตั้งรหัสผ่านหลังร้าน</h1><p>ใช้อีเมลที่ได้รับคำเชิญเข้าสู่ระบบ รหัสนี้เก็บไว้กับตัวเองค่ะ</p><form><label>รหัสผ่านใหม่ อย่างน้อย 12 ตัวอักษร<input name="password" type="password" minlength="12" maxlength="72" autocomplete="new-password" required></label><label>ยืนยันรหัสผ่าน<input name="confirm" type="password" minlength="12" maxlength="72" autocomplete="new-password" required></label><button class="mm-primary">ตั้งรหัสผ่าน</button><p role="status" aria-live="polite"></p></form></section>';
  const f=root.querySelector('form'),p=f.querySelector('p'),b=f.querySelector('button');
  f.onsubmit=async e=>{
   e.preventDefault();const pass=f.elements.password.value;
   if(pass!==f.elements.confirm.value)return status(p,'รหัสผ่านทั้งสองช่องไม่ตรงกัน',true);
   if(new TextEncoder().encode(pass).length>72)return status(p,'รหัสผ่านยาวเกินไป ลองใช้รหัสที่สั้นลง',true);
   b.disabled=true;
   try{
    const r=await db.auth.updateUser({password:pass});
    if(r.error)return status(p,'ตั้งรหัสผ่านไม่สำเร็จ กรุณาลองเปลี่ยนรหัสใหม่',true);
    f.reset();await db.auth.signOut({scope:'local'});
    root.innerHTML='<section class="mm-panel"><h1>ตั้งรหัสผ่านแล้ว</h1><a href="/admin">ไปที่หน้าล็อกอินหลังร้าน</a></section>';
   }catch{status(p,'ติดต่อระบบไม่ได้ กรุณาลองใหม่',true)}finally{b.disabled=false}
  };
 }catch{unavailable()}
}
