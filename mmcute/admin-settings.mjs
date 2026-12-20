import {bucket,categoryTable,bannerTable,bannerUrl} from './config.mjs';
const pages={home:'หน้าแรก',search:'หน้าค้นหาสินค้า',contact:'หน้าติดต่อร้าน'};
const fallback='/images/mmcute-hero.webp';
const formats={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
const make=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
const label=(caption,input)=>{const n=make('label');n.append(make('span',caption),input);return n};
const button=(text,type='button')=>{const b=make('button',text);b.type=type;return b};
const message=(el,text,bad=false)=>{el.textContent=text;el.classList.toggle('mm-error',bad);};
const errorMessage=e=>e?.code==='23505'?'มีชื่อหมวดนี้แล้วค่ะ':'บันทึกไม่สำเร็จ กรุณาลองใหม่';
async function guarded(form,work){
 if(form.dataset.saving)return;
 form.dataset.saving='true';
 const controls=[...form.elements].filter(e=>!e.disabled);
 controls.forEach(e=>e.disabled=true);
 try{await work()}finally{controls.forEach(e=>e.disabled=false);delete form.dataset.saving}
}
export async function readCategories(db){
 const all=[];
 for(let start=0;;start+=200){
  const {data,error}=await db.from(categoryTable).select('key,label,sort_order,visible').order('sort_order').order('key').range(start,start+199);
  if(error)throw error;
  all.push(...data);
  if(data.length<200)return all;
  if(start>=19800)throw Error('Too many categories');
 }
}
export async function mountSettings(root,db,tab){
 root.replaceChildren();
 const panel=make('section');panel.className='mm-config';root.append(panel);
 panel.append(make('h2',tab==='banners'?'แก้แบนเนอร์':'จัดหมวดสินค้า'));
 const status=make('p','กำลังโหลด…');status.role='status';panel.append(status);
 try{
  if(tab==='banners'){
   const {data,error}=await db.from(bannerTable).select('page,image_path');
   if(error)throw error;
   for(const [page,title] of Object.entries(pages))banner(panel,db,page,title,data.find(row=>row.page===page)?.image_path??null);
  }else{
   panel.append(make('p','ซ่อนหมวดได้โดยไม่ลบสินค้า สินค้าในหมวดที่ซ่อนยังค้นหาได้และลิงก์เดิมยังเปิดได้ค่ะ'));
   const list=make('div');
   const reload=async()=>{list.replaceChildren();for(const row of await readCategories(db))category(list,db,row,reload)};
   category(panel,db,null,reload);
   panel.append(list);await reload();
  }
  message(status,'');
 }catch{message(status,'โหลดการตั้งค่าไม่สำเร็จ กรุณาลองใหม่',true)}
}
function banner(parent,db,page,title,saved){
 const form=make('form');form.className='mm-config-card';
 const input=make('input');input.type='file';input.accept='image/jpeg,image/png,image/webp';input.required=false;
 const img=make('img');img.alt='ตัวอย่างแบนเนอร์ '+title;img.className='mm-banner-example '+page;img.src=bannerUrl(saved)||fallback;
 const save=button('บันทึกแบนเนอร์','submit');save.className='mm-primary';const reset=button('ใช้ภาพเดิมของร้าน');
 const status=make('p');status.role='status';let object='';
 const release=()=>{if(object)URL.revokeObjectURL(object);object=''};
 const show=()=>{release();img.src=bannerUrl(saved)||fallback};
 img.addEventListener('load',()=>{if(object&&img.src===object)release()});
 img.addEventListener('error',()=>{release();img.src=fallback;message(status,'เปิดตัวอย่างรูปไม่สำเร็จ',true)},{once:true});
 const validate=f=>f&&formats[f.type]&&f.size>0&&f.size<=5242880;
 input.onchange=()=>{release();const f=input.files[0];if(!f){show();return}if(!validate(f)){input.value='';show();return message(status,'ใช้ JPG, PNG หรือ WebP ไม่เกิน 5 MB',true)}object=URL.createObjectURL(f);img.src=object;message(status,'ตัวอย่างนี้ยังไม่เผยแพร่')};
 form.onsubmit=e=>{
  e.preventDefault();const file=input.files[0];if(!validate(file))return message(status,'กรุณาเลือกรูปแบนเนอร์ก่อนบันทึก',true);
  if(!confirm('เผยแพร่แบนเนอร์ใหม่ที่'+title+'ใช่ไหม?'))return;
  guarded(form,async()=>{
   message(status,'กำลังบันทึก…');
   try{
    const name=crypto.randomUUID()+'.'+formats[file.type];
    const uploaded=await db.storage.from(bucket).upload(name,file,{contentType:file.type,upsert:false});if(uploaded.error)throw uploaded.error;
    const r=await db.from(bannerTable).update({image_path:name}).eq('page',page).select('image_path').maybeSingle();if(r.error||!r.data)throw r.error??Error('Missing banner');
    saved=r.data.image_path;input.value='';show();message(status,'บันทึกแบนเนอร์แล้ว');
   }catch(e){message(status,errorMessage(e),true)}
  });
 };
 reset.onclick=()=>{
  if(!confirm('ใช้ภาพเดิมของร้านที่'+title+'ใช่ไหม?'))return;
  guarded(form,async()=>{
   try{const r=await db.from(bannerTable).update({image_path:null}).eq('page',page).select('page').maybeSingle();if(r.error||!r.data)throw r.error??Error('Missing banner');saved=null;input.value='';show();message(status,'กลับไปใช้ภาพเดิมแล้ว')}catch(e){message(status,errorMessage(e),true)}
  });
 };
 form.append(make('h3',title),img,label('เลือกรูป JPG, PNG หรือ WebP ไม่เกิน 5 MB',input),save,reset,status);parent.append(form);
}
function category(parent,db,row,reload){
 const form=make('form');form.className='mm-config-card';
 const name=make('input');name.required=true;name.maxLength=80;name.defaultValue=row?.label??'';
 const sort=make('input');sort.type='number';sort.min=1;sort.max=9999;sort.step=1;sort.required=true;sort.defaultValue=String(row?.sort_order??100);
 const visible=make('input');visible.type='checkbox';visible.defaultChecked=row?.visible??true;visible.className='mm-visibility';
 const submit=button(row?'บันทึกหมวด':'เพิ่มหมวด','submit');submit.className='mm-primary';
 const status=make('p');status.role='status';
 form.onsubmit=e=>{
   e.preventDefault();
   const payload={label:name.value.trim(),sort_order:Number(sort.value),visible:visible.checked};
   if(!payload.label)return message(status,'กรุณาใส่ชื่อหมวด',true);
   guarded(form,async()=>{
     try{
       const op=row?db.from(categoryTable).update(payload).eq('key',row.key):db.from(categoryTable).insert({...payload,key:'cat-'+crypto.randomUUID()});
       const r=await op.select('key').maybeSingle();
       if(r.error||!r.data)throw r.error??Error('Missing category');
       if(row){
         form.querySelector('h3').textContent=payload.label;message(status,'บันทึกหมวดแล้ว');
         // Reorder rows only after successful writes; keep status on the saved form.
         form.dataset.order=String(payload.sort_order);
         const cards=[...parent.children].sort((a,b)=>Number(a.dataset.order)-Number(b.dataset.order));parent.append(...cards);
       }else{form.reset();await reload();message(status,'เพิ่มหมวดแล้ว')}
     }catch(e){message(status,errorMessage(e),true)}
   });
 };
 if(row)form.dataset.order=String(row.sort_order);
 const fields=make('div');fields.className='mm-field-grid';fields.append(label('ชื่อหมวด',name),label('ลำดับ (เลขน้อยขึ้นก่อน)',sort));
 form.append(make('h3',row?row.label:'หมวดใหม่'),fields,label('แสดงบนเมนูหน้าร้าน',visible),submit,status);parent.append(form);
}
