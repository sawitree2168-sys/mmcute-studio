async function compress(file){
 const bmp=await createImageBitmap(file);
 try{
  const fit=Math.min(1,1550/Math.max(bmp.width,bmp.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bmp.width*fit));canvas.height=Math.max(1,Math.round(bmp.height*fit));const c=canvas.getContext('2d');
  c.fillStyle='white';c.fillRect(0,0,canvas.width,canvas.height);c.drawImage(bmp,0,0,canvas.width,canvas.height);
  let data=canvas.toDataURL('image/jpeg',0.77);if(data.length>570000)data=canvas.toDataURL('image/jpeg',0.59);
  if(data.length>570000||!data.startsWith('data:image/jpeg;base64,'))throw Error('Image could not be compressed');
  return data;
 }finally{bmp.close()}
}
export function mountScan(button,form,db,notice){
 button.onclick=async()=>{
  const files=[...form.elements.files.files];
  if(!files.length){notice.textContent='เลือกรูปของสินค้าชิ้นเดียวกันก่อนสแกน';return}
  if(files.slice(0,3).some(f=>f.size===0||f.size>5242880||!['image/png','image/jpeg','image/webp'].includes(f.type))){notice.textContent='ใช้ไฟล์ JPG, PNG หรือ WebP ไม่เกิน 5 MB ต่อรูป';return}
  if(!confirm('ส่งรูปตัวอย่างไม่เกิน 3 รูปแรกให้ AI อ่านเพื่อเสนอฉบับร่างใช่ไหม?'))return;
  button.disabled=true;notice.textContent='กำลังอ่านรูป…';
  const cards=form.querySelector('#mm-scan-result');cards.replaceChildren();
  try{
   const {data,error}=await db.auth.getSession();
   if(error||!data.session)throw Error('Missing session');
   const images=await Promise.all(files.slice(0,3).map(compress));
   const res=await fetch('/api/scan-product',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+data.session.access_token},body:JSON.stringify({images})});
   const draft=await res.json();
   if(res.status===429){notice.textContent='สแกนครบโควตาวันนี้แล้ว ยังใส่ข้อมูลเองได้';return}
   if(!res.ok){notice.textContent='ยังสแกนไม่ได้ กรุณาลองใหม่หรือใส่ข้อมูลเอง';return}
   const names=[...form.elements.category.options];
   const line=document.createElement('p');
   line.textContent=[draft.title,draft.description,draft.category_keys.map(k=>names.find(o=>o.value===k)?.textContent).filter(Boolean).join(' / ')].filter(Boolean).join(' · ')||'ยังอ่านรายละเอียดจากรูปนี้ไม่ได้';
   cards.append(line);
   notice.textContent=draft.uncertain?'AI ไม่แน่ใจ กรุณาตรวจทุกรายการก่อนนำไปใช้':'ตรวจฉบับร่างก่อนนำไปใช้ ระบบยังไม่บันทึกหรือเผยแพร่';
   if(!draft.title&&!draft.description&&!draft.category_keys.length)return;
   const use=document.createElement('button');use.type='button';use.textContent='เติมข้อมูลจากฉบับร่าง';
   use.onclick=()=>{
    if(!form.elements.title.value.trim()&&draft.title)form.elements.title.value=draft.title;
    if(!form.elements.description.value.trim()&&draft.description)form.elements.description.value=draft.description;
    for(const chk of form.querySelectorAll('input[name=extra_categories]'))if(!chk.disabled&&draft.category_keys.includes(chk.value))chk.checked=true;
    notice.textContent='เติมเฉพาะช่องว่างและติ๊กหมวดเพิ่มเติมแล้ว กรุณาตรวจและกดบันทึกเอง';
    cards.replaceChildren();
   }
   cards.append(use);
  }catch{notice.textContent='อ่านรูปไม่สำเร็จ กรุณาลองใหม่หรือใส่ข้อมูลเอง'}
  finally{button.disabled=false}
 };
}
