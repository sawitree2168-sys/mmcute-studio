import {drawDashboard,dashLinks} from './dashboard.mjs';
import {mountTeam,mountActivation} from './team-ui.mjs';
import {mountSettings,readCategories} from './admin-settings.mjs';
import {createClient} from './supabase.mjs';
import {projectUrl,publishableKey,configured,bucket,table,safePhoto,scanEnabled,assistantsEnabled} from './config.mjs';
const types={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'};
const maxBytes=5*1024*1024;
export async function mountAdmin(root) {
 if(!configured){
   if(location.pathname.replace(/\/$/,'')==='/admin/dashboard-preview'){
     const frame=document.createElement('section');frame.className='mm-panel mm-demo-frame';
     const heading=textNode('h1','MMcute-studio');heading.className='mm-demo-brand';
     const note=textNode('p','โหมดตัวอย่างสำหรับเจ้าของร้าน');note.className='mm-demo-notice';
     const layout=document.createElement('div');layout.className='mm-admin-layout';
     const nav=document.createElement('nav');nav.className='mm-admin-tabs';nav.setAttribute('aria-label','เมนูตัวอย่างหลังร้าน');
     const panel=document.createElement('div');panel.className='mm-admin-body';
     for(const [key,label] of dashLinks){
       const b=btn(label,()=>{if(key==='dashboard'){drawDashboard(panel);return}const task=panel.querySelector('.mm-dash-tip');if(task){task.textContent='เมนู'+label+'เปิดใช้งานได้หลังเชื่อมบัญชีร้าน';task.scrollIntoView({block:'nearest'});}});
       if(key==='dashboard')b.className='mm-primary';
       const marker=document.createElement('span');marker.className='mm-tab-dot '+key;marker.setAttribute('aria-hidden','true');b.prepend(marker);nav.append(b);
     }
     frame.append(heading,note,layout);layout.append(nav,panel);root.replaceChildren(frame);drawDashboard(panel);return;
   }
   root.innerHTML='<div class="mm-login"><section class="mm-welcome"><h1>หลังร้าน MMcute-studio</h1><p>จัดการสื่อการสอนของร้านในที่เดียว</p><img src="/images/mmcute-hero.webp" alt="" width="1774" height="887"></section><section class="mm-panel"><h2>รอเชื่อมบัญชีเจ้าของร้าน</h2><p>ยังไม่ได้เชื่อมบัญชีเจ้าของร้าน จึงยังไม่เปิดให้เข้าสู่ระบบหรือแก้ข้อมูลค่ะ</p><a href="/admin/dashboard-preview" class="mm-preview-link">ดูตัวอย่างแดชบอร์ด</a><br><a href="/">กลับหน้าร้าน</a></section></div>';
   return;
 }
 const db=createClient(projectUrl,publishableKey,{auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:false}});
 if(location.pathname.replace(/\/$/,'')==='/admin/activate')return mountActivation(root,db);
 let shopOwner=false,session=null, records=[], current=null, busy=false, categoryRows=[], dashboardLoaded=false;
 const el=(id)=>root.querySelector('#'+id);
 function say(text,failed=false){const n=el('mm-status');if(n){n.textContent=text;n.classList.toggle('mm-error',failed)}}
 function btn(text,handler){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=handler;return b}
 function textNode(tag,text){const n=document.createElement(tag);n.textContent=text;return n}
 function showHelp(panel,go){
   const section=document.createElement('section');section.className='mm-config';
   section.append(textNode('h2','วิธีใช้งานหลังร้าน'),textNode('p','เลือกงานที่ต้องการ อ่านขั้นตอน แล้วกดปุ่มเพื่อไปทำได้เลยค่ะ'));
   const topics=[
     ['ลงหรือแก้สินค้า',['กดเพิ่มสินค้า หรือค้นหาชื่อและรหัสแล้วกดแก้ไข','ใส่ข้อมูล ตรวจราคา และเลือกรูป รูปแรกใช้เป็นรูปปก','กดบันทึกสินค้า แล้วตรวจหน้าร้าน'],'ไปที่สินค้า','products'],
     ['ติ๊กหลายหมวด',['เปิดสินค้าที่ต้องการแก้ แล้วเลือกหมวดหลัก 1 หมวด','ติ๊กหมวดเพิ่มเติม เช่น ภาษาอังกฤษ และสื่อแต่งห้อง','กดบันทึกครั้งเดียว สินค้าจะอยู่ในทุกหมวดที่เลือก'],'ไปเลือกหมวดของสินค้า','products'],
     ['ซ่อนสินค้าแล้วกู้คืน',['ค้นหาสินค้าในเมนูสินค้า','กดลบออกจากหน้าร้าน สินค้าจะไม่แสดงให้ลูกค้าเห็น','ถ้าต้องการนำกลับ ให้กดกู้คืนที่รายการเดิม'],'ไปจัดการสินค้า','products']
   ];
   if(shopOwner)topics.splice(2,0,
     ['เปลี่ยนแบนเนอร์',['เลือกหน้าแรก หน้าค้นหา หรือหน้าติดต่อ','เลือกรูปแล้วดูตัวอย่างก่อน','กดบันทึกแบนเนอร์ หรือกดใช้ภาพเดิมของร้านเพื่อย้อนกลับ'],'ไปที่แบนเนอร์','banners'],
     ['จัดหมวดสินค้า',['เพิ่มหมวดใหม่ หรือแก้ชื่อหมวดเดิม','ใส่เลขลำดับ เลขน้อยขึ้นก่อน','ถ้าเอาติ๊กแสดงบนเมนูออก ลูกค้ายังค้นสินค้าในหมวดนั้นได้'],'ไปที่หมวดสินค้า','categories'],
     ['เชิญผู้ช่วยร้าน',['กรอกอีเมลผู้ช่วย แล้วกดส่งลิงก์เชิญ','ผู้ช่วยเปิดอีเมลเพื่อตั้งรหัสผ่านของตัวเอง','หากไม่ให้ดูแลต่อ กดถอนสิทธิ์ในเมนูผู้ช่วยร้าน'],'ไปที่ผู้ช่วยร้าน','team']
   );
   for(const [title,steps,caption,key] of topics){
     const card=document.createElement('article'),list=document.createElement('ol');card.className='mm-config-card mm-guide-card';
     for(const step of steps)list.append(textNode('li',step));
     const next=btn(caption,async()=>{await go(key);const start=el('mm-'+({products:'products',banners:'banners',categories:'cats',team:'team'}[key])+'-tab');start?.focus();root.querySelector('.mm-admin-tabs')?.scrollIntoView({block:'start'});});
     next.className='mm-guide-go';card.append(textNode('h3',title),list,next);section.append(card);
   }
   panel.append(section);
 }
 function showLogin(message=''){
   shopOwner=false;session=null;records=[];current=null;dashboardLoaded=false;
   root.innerHTML='<div class="mm-login"><section class="mm-welcome"><h1>หลังร้าน MMcute-studio</h1><p>จัดการสื่อการสอนของร้านในที่เดียว</p><img src="/images/mmcute-hero.webp" alt="" width="1774" height="887"></section><section class="mm-panel"><h2>เข้าสู่ระบบผู้ดูแล</h2><p>สำหรับบัญชีที่เจ้าของร้านให้สิทธิ์เท่านั้น</p><form id="mm-login"><label>อีเมล<input name="email" type="email" required autocomplete="username" maxlength="254"></label><label>รหัสผ่าน<input name="password" type="password" required autocomplete="current-password"></label><button class="mm-primary">เข้าสู่ระบบ</button><p id="mm-status" role="status" aria-live="polite"></p></form></section></div>';
   if(message)say(message,true);
   const form=el('mm-login');
   form.onsubmit=async e=>{
     e.preventDefault();const submit=form.querySelector('button');
     submit.disabled=true;say('กำลังตรวจสอบบัญชี…');
     try{
       const {data,error}=await db.auth.signInWithPassword({email:form.email.value.trim(),password:form.password.value});
       form.password.value='';
       if(error||!data.user) return say('เข้าสู่ระบบไม่สำเร็จ กรุณาตรวจอีเมลและรหัสผ่าน',true);
       const check=await db.from('mmcute_editors').select('user_id').eq('user_id',data.user.id).maybeSingle();
       if(check.error||!check.data){await db.auth.signOut({scope:'local'});return showLogin('บัญชีนี้ยังไม่ได้รับสิทธิ์ผู้ดูแลร้าน')}
       const role=await db.from('mmcute_owners').select('user_id').eq('user_id',data.user.id).maybeSingle();
       shopOwner=!role.error&&!!role.data;session=data.user;await showPanel();
     }catch{say('ติดต่อระบบไม่ได้ กรุณาลองอีกครั้ง',true)}finally{submit.disabled=false}
   };
 }
 async function showPanel(){
   root.innerHTML='<section class="mm-panel"><div class="mm-bar"><div><h1>หลังร้าน MMcute-studio</h1><p>จัดการสินค้า แบนเนอร์ และหมวดในที่เดียว</p></div><button id="mm-logout" type="button">ออกจากระบบ</button></div><div class="mm-admin-layout"><nav class="mm-admin-tabs" aria-label="เมนูหลังร้าน"><button id="mm-dashboard-tab" class="mm-primary" type="button">ภาพรวม</button><button id="mm-products-tab" type="button">สินค้า</button><button id="mm-banners-tab" type="button">แบนเนอร์</button><button id="mm-cats-tab" type="button">หมวดสินค้า</button><button id="mm-team-tab" type="button">ผู้ช่วยร้าน</button><button id="mm-help-tab" type="button">วิธีใช้งาน</button></nav><div class="mm-admin-body"><div id="mm-settings" hidden></div><div class="mm-bar mm-actions"><label>ค้นหาชื่อหรือรหัส<input id="mm-search" type="search" placeholder="ชื่อหรือรหัสสินค้า"></label><button id="mm-new" class="mm-primary" type="button">+ เพิ่มสินค้า</button></div><p id="mm-status" role="status" aria-live="polite"></p><div id="mm-list"></div></div></div></section><dialog id="mm-edit" class="mm-modal"></dialog>';
   el('mm-logout').onclick=async()=>{if(busy)return;await db.auth.signOut({scope:'local'});showLogin()};
   const switchTo=async tab=>{
     if(busy||(!shopOwner&&['team','banners','categories'].includes(tab)))return;
     const panel=el('mm-settings'), main=tab==='products';
     panel.hidden=main;el('mm-list').hidden=!main;root.querySelector('.mm-actions').hidden=!main;el('mm-status').hidden=!main;
     for(const [id,key] of [['mm-dashboard-tab','dashboard'],['mm-products-tab','products'],['mm-banners-tab','banners'],['mm-cats-tab','categories'],['mm-help-tab','help'],['mm-team-tab','team']]){
       const control=el(id);control.classList.toggle('mm-primary',key===tab);control.setAttribute('aria-pressed',String(key===tab));
     }
     if(main)await refresh();else {
       const stage=document.createElement('div');
       panel.replaceChildren(stage);
       if(tab==='dashboard'){
         drawDashboard(stage,{records:dashboardLoaded?records:null,categories:dashboardLoaded?categoryRows:null,owner:shopOwner,go:switchTo});
         if(await refresh()){
           if(panel.contains(stage)&&!panel.hidden)drawDashboard(stage,{records,categories:categoryRows,owner:shopOwner,go:switchTo});
         }else if(panel.contains(stage)&&!panel.hidden){
           const note=textNode('p','โหลดข้อมูลล่าสุดไม่สำเร็จ กรุณาลองเปิดภาพรวมอีกครั้ง');note.setAttribute('role','status');stage.prepend(note);
         }
       }else if(tab==='help')showHelp(stage,switchTo);else if(tab==='team')await mountTeam(stage,db,session,assistantsEnabled);else await mountSettings(stage,db,tab);
     }
   };
   el('mm-products-tab').onclick=()=>switchTo('products');
   el('mm-dashboard-tab').onclick=()=>switchTo('dashboard');
   for(const [key,label,type] of dashLinks){
      const suffix=key==='categories'?'cats':key,button=el('mm-'+suffix+'-tab');
      if(button){const embellish=document.createElement('span');embellish.className='mm-tab-dot '+key;embellish.setAttribute('aria-hidden','true');button.prepend(embellish)}
   }
   el('mm-banners-tab').onclick=()=>switchTo('banners');
   el('mm-cats-tab').onclick=()=>switchTo('categories');
   el('mm-help-tab').onclick=()=>switchTo('help');
   el('mm-team-tab').onclick=()=>switchTo('team');
   if(!shopOwner)for(const id of ['mm-banners-tab','mm-cats-tab','mm-team-tab'])el(id).hidden=true;
   el('mm-new').onclick=()=>editor(null);
   el('mm-search').oninput=draw;
   await switchTo('dashboard');
 }
 async function refresh(){
   say('กำลังโหลดสินค้า…');
   const next=[];
   try{
     for(let start=0;;start+=200){
       const result=await db.from(table).select('*').order('code').range(start,start+199);
       if(result.error)throw result.error;
       next.push(...result.data);
       if(result.data.length<200)break;
       if(start>=19800)throw Error('Catalog exceeds safe response limit');
     }
     categoryRows=await readCategories(db);records=next;dashboardLoaded=true;draw();say('');
     return true;
   }catch{say('โหลดสินค้าไม่สำเร็จ กรุณาลองเข้าสู่ระบบใหม่',true);return false}
 }
 function draw(){
   const q=el('mm-search').value.trim().toLowerCase(), list=el('mm-list');
   list.replaceChildren();
   const data=records.filter(x=>x.title.toLowerCase().includes(q)||x.code.toLowerCase().includes(q.replace(/-/g,'_')));
   list.append(textNode('p','แสดง '+data.length+' จาก '+records.length+' รายการ'));
   for(const row of data){
     const card=document.createElement('article');card.className='mm-item';
     if(safePhoto(row.images?.[0])){
       const img=document.createElement('img');img.src=row.images[0];img.alt='';img.loading='lazy';card.append(img);
     }
     const details=document.createElement('div');
     details.append(textNode('strong',row.title),textNode('small',row.code+' · '+(row.archived?'เก็บถาวร':(categoryRows.find(c=>c.key===row.category)?.label??row.category))));
     const actions=document.createElement('div');actions.className='mm-row-buttons';
     actions.append(btn('แก้ไข',()=>editor(row)),btn(row.archived?'กู้คืน':'ลบออกจากหน้าร้าน',()=>archive(row)));
     card.append(details,actions);list.append(card);
   }
 }
 async function archive(row){
   if(!session||busy)return;
   const verb=row.archived?'กู้คืน':'ลบออกจากหน้าร้าน';
   if(!confirm(verb+' «'+row.title+'» ใช่ไหม?'))return;
   busy=true;
   try{
     const {data,error}=await db.from(table).update({archived:!row.archived}).eq('slug',row.slug).eq('revision',row.revision).select('slug').maybeSingle();
     if(error||!data){await refresh();return say('แก้รายการไม่ได้ อาจถูกแก้ไขจากอีกเครื่อง กรุณาลองใหม่',true)}
     if(await refresh())say(verb+'แล้ว');
   }catch{say('บันทึกไม่สำเร็จ กรุณาลองใหม่',true)}finally{busy=false}
 }
 function editor(row){
   if(busy||!session)return;
   current=row;
   const d=el('mm-edit');
   d.innerHTML='<form id="mm-editor"><h2 id="mm-edit-title"></h2><label>รหัสสินค้า <small>เช่น A_064</small><input name="code" required pattern="[A-Z]{1,5}_[0-9]{3,6}" maxlength="12" placeholder="A_064"></label><label>ชื่อสินค้า<input name="title" maxlength="200" required></label><label>หมวดหลัก<select name="category"></select></label><fieldset id="mm-extra-cats" class="mm-extra-cats"><legend>หมวดเพิ่มเติม (เลือกได้หลายหมวด)</legend></fieldset><label>คำอธิบาย<textarea name="description" maxlength="3000" rows="3"></textarea></label><div class="mm-field-grid"><label>ราคา PDF (บาท)<input name="price" type="number" min="0" max="1000000" step="1"></label><label>จำนวนหน้า<input name="pages" type="number" min="1" max="10000" step="1"></label><label>ราคางานพิมพ์<input name="print" maxlength="200"></label><label>ราคางานเคลือบ<input name="lam" maxlength="200"></label></div><label>หมายเหตุ<textarea name="note" maxlength="1000" rows="2"></textarea></label><label>รูปที่มีอยู่ <small>ลบหรือสลับลำดับได้ในช่องนี้ หนึ่งรูปต่อบรรทัด</small><textarea name="photos" rows="3" maxlength="4000"></textarea></label><label>อัปโหลดรูป (JPG, PNG, WebP ไม่เกิน 5 MB ต่อรูป)<input name="files" type="file" accept="image/png,image/jpeg,image/webp" multiple></label><p id="mm-edit-status" role="status" aria-live="polite"></p><div class="mm-row-buttons"><button type="button" id="mm-cancel">ยกเลิก</button><button class="mm-primary" id="mm-save">บันทึกสินค้า</button></div></form>';
   d.setAttribute('aria-labelledby','mm-edit-title');
   el('mm-edit-title').textContent=row?'แก้ไขสินค้า':'เพิ่มสินค้า';
   const form=el('mm-editor');
   for(const cat of categoryRows){const o=textNode('option',cat.label+(cat.visible?'':' (ซ่อนจากเมนู)'));o.value=cat.key;form.elements.category.append(o)}
   if(row){
     for(const name of ['code','title','category','description','pages','price','print','lam','note'])form.elements[name].value=row[name]??'';
     form.elements.code.readOnly=true;form.elements.photos.value=row.images.join('\n');
   }
   const extra=el('mm-extra-cats');
   for(const cat of categoryRows){
     const lab=textNode('label',cat.label+(cat.visible?'':' (ซ่อนจากเมนู)')),chk=document.createElement('input');
     chk.type='checkbox';chk.name='extra_categories';chk.value=cat.key;chk.checked=(row?.extra_categories??[]).includes(cat.key);lab.prepend(chk);extra.append(lab);
   }
   const syncCategories=()=>{for(const chk of extra.querySelectorAll('input')){chk.disabled=chk.value===form.elements.category.value;if(chk.disabled)chk.checked=false}};
   form.elements.category.onchange=syncCategories;syncCategories();
   el('mm-cancel').onclick=()=>{if(!busy)d.close()};
   d.oncancel=e=>{if(busy)e.preventDefault()};
   form.onsubmit=save;
   if(scanEnabled){
     const scan=textNode('button','สแกนรูปเพื่อช่วยกรอก');scan.type='button';scan.disabled=true;
     const notice=textNode('p','เลือกไฟล์รูปของสินค้าชิ้นเดียวกันเพื่อสแกน');notice.role='status';
     const result=textNode('div','');result.id='mm-scan-result';
     const buttons=el('mm-edit-status');buttons.before(scan,notice,result);
     import('./scan-ui.mjs').then(({mountScan})=>{mountScan(scan,form,db,notice);scan.disabled=false},()=>{notice.textContent='ยังเปิดตัวช่วยสแกนไม่ได้'});
   }
   d.showModal();
 }
 async function save(e){
   e.preventDefault();if(busy||!session)return;
   const form=e.currentTarget,v=(k)=>form.elements[k].value.trim();
   const m=el('mm-edit-status'), images=v('photos').split(/\r?\n/).map(x=>x.trim()).filter(Boolean), files=[...form.elements.files.files];
   const fail=text=>{m.textContent=text;m.classList.add('mm-error')};
   const code=v('code'),title=v('title');
   if(!/^[A-Z]{1,5}_[0-9]{3,6}$/.test(code)||!title)return fail('กรุณาตรวจชื่อและรหัสสินค้า');
   if(images.some(x=>!safePhoto(x)))return fail('มีลิงก์รูปที่ไม่อยู่ในพื้นที่รูปของร้าน');
   if(images.length+files.length<1||images.length+files.length>12)return fail('ใส่รูปอย่างน้อย 1 รูป และไม่เกิน 12 รูป');
   if(files.some(f=>!types[f.type]||f.size===0||f.size>maxBytes))return fail('ตรวจประเภทไฟล์และขนาดรูปก่อนบันทึก');
   const slug=code.toLowerCase().replace('_','-');
   if(!current&&records.some(x=>x.slug===slug))return fail('มีรหัสนี้อยู่แล้ว กรุณาใช้รหัสอื่น');
   const extra_categories=[...form.querySelectorAll('input[name=extra_categories]:checked')].map(x=>x.value);
   if(extra_categories.length>20)return fail('เลือกหมวดเพิ่มเติมได้ไม่เกิน 20 หมวด');
   const payload={slug,code,title,category:v('category'),extra_categories,description:v('description'),price:v('price')===''?null:Number(v('price')),pages:v('pages')===''?null:Number(v('pages')),print:v('print'),lam:v('lam'),note:v('note'),images};
   busy=true;el('mm-save').disabled=el('mm-cancel').disabled=true;
   m.classList.remove('mm-error');m.textContent='กำลังบันทึก…';
   try{
     for(const [i,file] of files.entries()){
       const name=crypto.randomUUID()+'.'+types[file.type];
       const put=await db.storage.from(bucket).upload(name,file,{contentType:file.type,upsert:false});
       if(put.error)throw put.error;
       images.push(db.storage.from(bucket).getPublicUrl(name).data.publicUrl);
       // Keep uploaded URLs if the product write fails so a retry does not upload duplicate files.
       form.elements.photos.value=images.join('\n');
       const pending=new DataTransfer();
       files.slice(i+1).forEach(x=>pending.items.add(x));
       form.elements.files.files=pending.files;
     }
     if(files.length)form.elements.files.value='';
     const write=current?db.from(table).update(payload).eq('slug',current.slug).eq('revision',current.revision):db.from(table).insert(payload);
     const {data,error}=await write.select('slug').maybeSingle();
     if(error)throw error;
     if(!data){await refresh();return fail('มีคนแก้รายการนี้ก่อน กรุณาเปิดฟอร์มใหม่เพื่อโหลดข้อมูลล่าสุด');}
     el('mm-edit').close();
     if(await refresh())say('บันทึกสินค้าแล้ว');
   }catch(error){
     fail(error?.code==='23505'?'รหัสสินค้านี้มีอยู่แล้ว':'บันทึกไม่สำเร็จ กรุณาตรวจสิทธิ์และลองใหม่');
   }finally{busy=false;el('mm-save').disabled=el('mm-cancel').disabled=false}
 }
 showLogin();
}
