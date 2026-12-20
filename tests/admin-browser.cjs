const assert=require('node:assert/strict'), fs=require('node:fs');const {chromium}=require('playwright');const executablePath=process.env.CHROMIUM_EXECUTABLE;
(async()=>{const browser=await chromium.launch({executablePath,args:['--no-sandbox','--disable-dev-shm-usage']});const ctx=await browser.newContext({viewport:{width:Number(process.env.MM_WIDTH)||390,height:Number(process.env.MM_HEIGHT)||800}});const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
const items=[{slug:'a-001',code:'A_001',title:'ตัวอย่างสินค้า',category:'ภาษาไทย',extra_categories:[],price:15,pages:null,description:'',print:'',lam:'',note:'',images:['/images/catalog/a-001-1.webp'],archived:false,revision:1}];
const groups=[{key:'ภาษาไทย',label:'ภาษาไทย',sort_order:20,visible:true},{key:'ภาษาอังกฤษ',label:'ภาษาอังกฤษ',sort_order:30,visible:true}];
const banners=['home','search','contact'].map(page=>({page,image_path:null}));
const roster=[{user_id:'10000000-0000-4000-8000-000000000001',email:'editor@example.test'}];
let configured=false, role=false, owner=false, outage=false;
const origin='https://mm.local';
await ctx.route('**/*',async r=>{
 const u=new URL(r.request().url()),method=r.request().method(),body=r.request().postDataJSON?.bind(r.request());
 if(u.hostname==='mm.local'){
  const file=u.pathname.startsWith('/mmcute/')||u.pathname.startsWith('/images/')?'.'+u.pathname:'index.html';
  if(u.pathname==='/api/invite-assistant'){
   const entry={user_id:'10000000-0000-4000-8000-000000000002',email:body().email};roster.push(entry);return r.fulfill({json:{ok:true},status:201});
  }
  if(!fs.existsSync(file))return r.fulfill({status:404});
  if(configured&&u.pathname==='/mmcute/config.mjs')return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(file,'utf8').replace("projectUrl = ''","projectUrl = 'https://example.supabase.co'").replace("publishableKey = ''","publishableKey = 'sb_publishable_example_only'").replace('liveCatalog = false','liveCatalog = true').replace('assistantsEnabled = false','assistantsEnabled = true')});
  return r.fulfill({path:file,...(file.endsWith('.mjs')?{contentType:'text/javascript'}:{})});
 }
 if(u.hostname!=='example.supabase.co')return r.abort();
 const base={headers:{'access-control-allow-origin':'*','access-control-allow-methods':'*','access-control-allow-headers':'*'}};
 const reply=(json,status=200)=>r.fulfill({...base,status,json});
 if(method==='OPTIONS')return r.fulfill({...base,status:204});
 if(u.pathname==='/auth/v1/token'){
  owner=body().email==='editor@example.test';role=owner||body().email==='staff@example.test';
  const user={id:'10000000-0000-4000-8000-000000000001',email:body().email,aud:'authenticated',role:'authenticated'};
  return reply({access_token:'test-session-placeholder',refresh_token:'test-refresh-placeholder',expires_in:3600,token_type:'bearer',user});
 }
 if(u.pathname==='/auth/v1/logout')return r.fulfill({...base,status:204});
 if(u.pathname.endsWith('/mmcute_owners'))return reply(owner?[{user_id:'10000000-0000-4000-8000-000000000001'}]:[]);
 if(u.pathname.endsWith('/mmcute_editors')){
  if(method==='DELETE'){const i=roster.findIndex(x=>'eq.'+x.user_id===u.searchParams.get('user_id'));return reply(i>0?roster.splice(i,1):[])}
  return reply(u.searchParams.has('user_id')?(role?[{user_id:'10000000-0000-4000-8000-000000000001'}]:[]):roster);
 }
 if(u.pathname.endsWith('/mmcute_categories')){
  if(method==='GET')return reply([...groups].sort((a,b)=>a.sort_order-b.sort_order));
  if(method==='POST'){const entry=body();groups.push(entry);return reply([entry],201)}
  if(method==='PATCH'){const row=groups.find(x=>'eq.'+x.key===u.searchParams.get('key'));Object.assign(row,body());return reply([row])}
 }
 if(u.pathname.endsWith('/mmcute_banners')){
  if(method==='GET')return reply(banners);
  if(method==='PATCH'){const row=banners.find(x=>'eq.'+x.page===u.searchParams.get('page'));Object.assign(row,body());return reply([row])}
 }
 if(u.pathname.includes('/storage/v1/object/')){
  if(method==='POST')return reply({Key:'mmcute-product-images/'+u.pathname.split('/').at(-1)},201);
  return r.fulfill({...base,status:200,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jN5cAAAAASUVORK5CYII=','base64')});
 }
 if(u.pathname.endsWith('/mmcute_products')){
  if(outage)return reply({message:'test outage'},503);
  if(method==='GET')return reply(items.filter(x=>u.searchParams.has('archived')?!x.archived:true));
  if(method==='POST'){const row={...body(),revision:1,archived:false};items.push(row);return reply([row],201)}
  if(method==='PATCH'){const row=items.find(x=>'eq.'+x.slug===u.searchParams.get('slug')&&'eq.'+x.revision===u.searchParams.get('revision'));if(!row)return reply([]);Object.assign(row,body());row.revision++;return reply([row])}
 }
 return reply({message:'Unhandled test endpoint'},500);
});
await page.goto(origin+'/admin/products'); await page.getByText(/ยังไม่ได้เชื่อมบัญชี/).waitFor();await page.getByRole('link',{name:'ดูตัวอย่างแดชบอร์ด'}).click();await page.getByRole('heading',{name:'ภาพรวมหลังร้าน'}).waitFor();assert.equal(await page.locator('.mm-stat strong').allTextContents().then(x=>x.join('')), '————');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));if(process.env.MM_SHOT)await page.screenshot({path:process.env.MM_SHOT,fullPage:true});assert.equal(await page.locator('input').count(),0);
await page.goto(origin+'/products');await page.getByText('แสดง 63 จาก 63 รายการ').waitFor();
configured=true;
await page.goto(origin+'/admin/products');
async function login(email){await page.getByLabel('อีเมล').fill(email);await page.getByLabel('รหัสผ่าน').fill('local-test-only');await page.getByRole('button',{name:'เข้าสู่ระบบ'}).click()}
await login('ordinary@example.test');await page.getByText('บัญชีนี้ยังไม่ได้รับสิทธิ์ผู้ดูแลร้าน').waitFor();
await login('editor@example.test');await page.getByRole('heading',{name:'ภาพรวมหลังร้าน'}).waitFor();await page.waitForFunction(()=>document.querySelector('.mm-stat strong')?.textContent==='1');assert.equal(await page.locator('.mm-dash-product').count(),1);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.locator('#mm-products-tab').click();await page.getByText('แสดง 1 จาก 1 รายการ').waitFor();
await page.getByRole('button',{name:'วิธีใช้งาน',exact:true}).click();await page.getByRole('heading',{name:'วิธีใช้งานหลังร้าน'}).waitFor();await page.getByRole('button',{name:'ไปที่แบนเนอร์',exact:true}).click();await page.getByRole('heading',{name:'แก้แบนเนอร์',exact:true}).waitFor();await page.getByRole('button',{name:'วิธีใช้งาน',exact:true}).click();await page.getByRole('button',{name:'ไปที่หมวดสินค้า',exact:true}).click();await page.getByRole('heading',{name:'จัดหมวดสินค้า',exact:true}).waitFor();await page.getByRole('button',{name:'วิธีใช้งาน',exact:true}).click();await page.getByRole('button',{name:'ไปที่ผู้ช่วยร้าน',exact:true}).click();await page.getByRole('heading',{name:'ผู้ช่วยร้าน',exact:true}).waitFor();await page.getByRole('button',{name:'สินค้า',exact:true}).click();await page.getByRole('button',{name:'+ เพิ่มสินค้า'}).click();await page.getByLabel(/รหัสสินค้า/).fill('A_064');await page.getByLabel('ชื่อสินค้า').fill('สินค้าเพิ่มจากหลังร้าน');await page.getByRole('checkbox',{name:'ภาษาอังกฤษ',exact:true}).check();await page.getByLabel(/รูปที่มีอยู่/).fill('/images/catalog/a-001-1.webp');await page.getByRole('button',{name:'บันทึกสินค้า'}).click();await page.getByText('แสดง 2 จาก 2 รายการ').waitFor();
const card=page.locator('.mm-item').filter({hasText:'A_064'});
await card.getByRole('button',{name:'แก้ไข'}).click();await page.getByLabel('ชื่อสินค้า').fill('สินค้าแก้ไขแล้ว');await page.getByRole('button',{name:'บันทึกสินค้า'}).click();await card.getByText('สินค้าแก้ไขแล้ว').waitFor();
page.on('dialog',d=>d.accept());await card.getByRole('button',{name:'ลบออกจากหน้าร้าน'}).click();await card.getByText(/เก็บถาวร/).waitFor();
const shop=await page.context().newPage();await shop.goto(origin+'/products');await shop.getByText('แสดง 1 จาก 1 รายการ').waitFor();await shop.close();
await card.getByRole('button',{name:'กู้คืน'}).click();await card.getByRole('button',{name:'ลบออกจากหน้าร้าน'}).waitFor();
await page.getByRole('button',{name:'หมวดสินค้า',exact:true}).click();
const group=page.locator('form.mm-config-card').filter({has:page.getByRole('heading',{name:'ภาษาไทย',exact:true})});
await group.getByLabel('ชื่อหมวด').fill('สื่อภาษาไทย');await group.getByLabel(/แสดงบนเมนู/).uncheck();
await group.getByRole('button',{name:'บันทึกหมวด'}).click();
await page.getByText('บันทึกหมวดแล้ว').waitFor();
const newGroup=page.locator('form.mm-config-card').filter({has:page.getByRole('heading',{name:'หมวดใหม่'})});
await newGroup.getByLabel('ชื่อหมวด').fill('แบบฝึกอ่าน');await newGroup.getByLabel(/ลำดับ/).fill('1');
await newGroup.getByRole('button',{name:'เพิ่มหมวด'}).click();await page.getByText('เพิ่มหมวดแล้ว',{exact:true}).waitFor();
await page.getByRole('button',{name:'แบนเนอร์',exact:true}).click();
const home=page.locator('form.mm-config-card').filter({has:page.getByRole('heading',{name:'หน้าแรก',exact:true})});
await home.locator('input[type=file]').setInputFiles({name:'show.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jN5cAAAAASUVORK5CYII=','base64')});
await home.getByText('ตัวอย่างนี้ยังไม่เผยแพร่').waitFor();await home.getByRole('button',{name:'บันทึกแบนเนอร์'}).click();
await home.getByText('บันทึกแบนเนอร์แล้ว').waitFor();
const storefront=await ctx.newPage();
await storefront.goto(origin+'/');
await storefront.locator('.mm-custom-home').waitFor();
assert.match(await storefront.locator('.shopcats a').first().innerText(),/แบบฝึกอ่าน/);
assert.equal(await storefront.locator('.shopcats').getByText('สื่อภาษาไทย').count(),0);
await storefront.goto(origin+'/products?category='+encodeURIComponent('ภาษาอังกฤษ'));await storefront.getByText('แสดง 1 จาก 2 รายการ').waitFor();
await storefront.goto(origin+'/products?category='+encodeURIComponent('ภาษาไทย'));
assert.equal(await storefront.locator('#cat option:checked').innerText(),'สื่อภาษาไทย');
await storefront.getByText('แสดง 2 จาก 2 รายการ').waitFor();
await storefront.close();
await home.getByRole('button',{name:'ใช้ภาพเดิมของร้าน'}).click();await home.getByText('กลับไปใช้ภาพเดิมแล้ว').waitFor();
await page.getByRole('button',{name:'ผู้ช่วยร้าน',exact:true}).click();await page.getByText('ยังไม่มีผู้ช่วยร้าน').waitFor();
await page.getByLabel('อีเมลผู้ช่วย').fill('staff@example.test');await page.getByRole('button',{name:'ส่งลิงก์เชิญ'}).click();
await page.getByText('staff@example.test',{exact:true}).waitFor();await page.getByText(/ส่งคำเชิญแล้ว/).waitFor();
await page.getByRole('button',{name:'ถอนสิทธิ์'}).click();await page.getByText('ถอนสิทธิ์แล้ว',{exact:true}).waitFor();
await page.getByRole('button',{name:'ออกจากระบบ'}).click();await login('staff@example.test');await page.locator('#mm-products-tab').click();
await page.getByRole('button',{name:'+ เพิ่มสินค้า'}).waitFor();assert.equal(await page.getByRole('button',{name:'ผู้ช่วยร้าน',exact:true}).count(),0);
assert.equal(await page.getByRole('button',{name:'แบนเนอร์',exact:true}).count(),0);
assert.equal(banners[0].image_path,null);

await page.goto(origin+'/products');await page.getByText('แสดง 2 จาก 2 รายการ').waitFor();
outage=true;await page.reload();await page.getByText('โหลดแคตตาล็อกไม่สำเร็จ').waitFor();assert.equal(await page.locator('[data-product-code]').count(),0);
assert.deepEqual(errors,[]);await browser.close();console.log('Browser: safe unconfigured view, 63 snapshot items, permission denial, add/edit/archive/restore, catalog refresh, banner update/reset, category edits, multiple categories, built-in guide and error state passed against mock service');})().catch(e=>{console.error(e);process.exit(1)});
