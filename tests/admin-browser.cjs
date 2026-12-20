const assert=require('node:assert/strict'), fs=require('node:fs');const {chromium}=require('playwright');const executablePath=process.env.CHROMIUM_EXECUTABLE;
(async()=>{const browser=await chromium.launch({executablePath,args:['--no-sandbox','--disable-dev-shm-usage']});const ctx=await browser.newContext({viewport:{width:390,height:800}});const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
const items=[{slug:'a-001',code:'A_001',title:'ตัวอย่างสินค้า',category:'ภาษาไทย',price:15,pages:null,description:'',print:'',lam:'',note:'',images:['/images/catalog/a-001-1.webp'],archived:false,revision:1}];
let configured=false, role=false, outage=false;
const origin='http://mm.local';
await ctx.route('**/*',async r=>{
 const u=new URL(r.request().url()),method=r.request().method(),body=r.request().postDataJSON?.bind(r.request());
 if(u.hostname==='mm.local'){
  const file=u.pathname.startsWith('/mmcute/')||u.pathname.startsWith('/images/')?'.'+u.pathname:'index.html';
  if(!fs.existsSync(file))return r.fulfill({status:404});
  if(configured&&u.pathname==='/mmcute/config.mjs')return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(file,'utf8').replace("projectUrl = ''","projectUrl = 'https://example.supabase.co'").replace("publishableKey = ''","publishableKey = 'sb_publishable_example_only'").replace('liveCatalog = false','liveCatalog = true')});
  return r.fulfill({path:file,...(file.endsWith('.mjs')?{contentType:'text/javascript'}:{})});
 }
 if(u.hostname!=='example.supabase.co')return r.abort();
 const base={headers:{'access-control-allow-origin':'*','access-control-allow-methods':'*','access-control-allow-headers':'*'}};
 const reply=(json,status=200)=>r.fulfill({...base,status,json});
 if(method==='OPTIONS')return r.fulfill({...base,status:204});
 if(u.pathname==='/auth/v1/token'){
  role=body().email==='editor@example.test';
  const user={id:'10000000-0000-4000-8000-000000000001',email:body().email,aud:'authenticated',role:'authenticated'};
  return reply({access_token:'test-session-placeholder',refresh_token:'test-refresh-placeholder',expires_in:3600,token_type:'bearer',user});
 }
 if(u.pathname==='/auth/v1/logout')return r.fulfill({...base,status:204});
 if(u.pathname.endsWith('/mmcute_editors'))return reply(role?[{user_id:'10000000-0000-4000-8000-000000000001'}]:[]);
 if(u.pathname.endsWith('/mmcute_products')){
  if(outage)return reply({message:'test outage'},503);
  if(method==='GET')return reply(items.filter(x=>u.searchParams.has('archived')?!x.archived:true));
  if(method==='POST'){const row={...body(),revision:1,archived:false};items.push(row);return reply([row],201)}
  if(method==='PATCH'){const row=items.find(x=>'eq.'+x.slug===u.searchParams.get('slug')&&'eq.'+x.revision===u.searchParams.get('revision'));if(!row)return reply([]);Object.assign(row,body());row.revision++;return reply([row])}
 }
 return reply({message:'Unhandled test endpoint'},500);
});
await page.goto(origin+'/admin/products'); await page.getByText(/ยังไม่ได้เชื่อมบัญชี/).waitFor();assert.equal(await page.locator('input').count(),0);
await page.goto(origin+'/products');await page.getByText('แสดง 63 จาก 63 รายการ').waitFor();
configured=true;
await page.goto(origin+'/admin/products');
async function login(email){await page.getByLabel('อีเมล').fill(email);await page.getByLabel('รหัสผ่าน').fill('local-test-only');await page.getByRole('button',{name:'เข้าสู่ระบบ'}).click()}
await login('ordinary@example.test');await page.getByText('บัญชีนี้ยังไม่ได้รับสิทธิ์ผู้ดูแลร้าน').waitFor();
await login('editor@example.test');await page.getByText('แสดง 1 จาก 1 รายการ').waitFor();
await page.getByRole('button',{name:'+ เพิ่มสินค้า'}).click();await page.getByLabel(/รหัสสินค้า/).fill('A_064');await page.getByLabel('ชื่อสินค้า').fill('สินค้าเพิ่มจากหลังร้าน');await page.getByLabel(/รูปที่มีอยู่/).fill('/images/catalog/a-001-1.webp');await page.getByRole('button',{name:'บันทึกสินค้า'}).click();await page.getByText('แสดง 2 จาก 2 รายการ').waitFor();
const card=page.locator('.mm-item').filter({hasText:'A_064'});
await card.getByRole('button',{name:'แก้ไข'}).click();await page.getByLabel('ชื่อสินค้า').fill('สินค้าแก้ไขแล้ว');await page.getByRole('button',{name:'บันทึกสินค้า'}).click();await card.getByText('สินค้าแก้ไขแล้ว').waitFor();
page.on('dialog',d=>d.accept());await card.getByRole('button',{name:'ลบออกจากหน้าร้าน'}).click();await card.getByText(/เก็บถาวร/).waitFor();
const shop=await page.context().newPage();await shop.goto(origin+'/products');await shop.getByText('แสดง 1 จาก 1 รายการ').waitFor();await shop.close();
await card.getByRole('button',{name:'กู้คืน'}).click();await card.getByRole('button',{name:'ลบออกจากหน้าร้าน'}).waitFor();
await page.goto(origin+'/products');await page.getByText('แสดง 2 จาก 2 รายการ').waitFor();
outage=true;await page.reload();await page.getByText('โหลดแคตตาล็อกไม่สำเร็จ').waitFor();assert.equal(await page.locator('[data-product-code]').count(),0);
assert.deepEqual(errors,[]);await browser.close();console.log('Browser: safe unconfigured view, 63 snapshot items, permission denial, add/edit/archive/restore, catalog refresh and error state passed against mock service');})().catch(e=>{console.error(e);process.exit(1)});
