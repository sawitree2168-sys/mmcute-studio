import {configured,liveCatalog,projectUrl,publishableKey,table,categoryTable,bannerTable,bannerUrl,categories as fallbackCategories,safePhoto} from './config.mjs';
async function listSettings(tableName,select,order){
 if(!configured)throw Error('Missing shop configuration');
 const all=[];
 for(let offset=0;;offset+=200){
  const q=new URLSearchParams({select,order,offset:String(offset),limit:'200'});
  const r=await fetch(projectUrl+'/rest/v1/'+tableName+'?'+q,{headers:{apikey:publishableKey},cache:'no-store',signal:AbortSignal.timeout(8500)});
  if(!r.ok)throw Error('Settings unavailable');
  const rows=await r.json();if(!Array.isArray(rows))throw Error('Invalid settings');
  all.push(...rows);if(rows.length<200)return all;
  if(offset>=19800)throw Error('Too many settings');
 }
}
async function loadCatalog(categoryKeys){
 if(!configured)throw Error('Missing storefront database configuration');
 const all=[];
 for(let offset=0;;offset+=200){
   const query=new URLSearchParams({select:'slug,code,title,category,extra_categories,description,pages,price,print,lam,note,images',order:'code.asc',offset:String(offset),limit:'200',archived:'eq.false'});
   const response=await fetch(projectUrl+'/rest/v1/'+table+'?'+query,{headers:{apikey:publishableKey},cache:'no-store',signal:AbortSignal.timeout(8500)});
   if(!response.ok)throw Error('Catalog is unavailable');
   const page=await response.json();
   if(!Array.isArray(page)||page.some(x=>typeof x.title!=='string'||!categoryKeys.has(x.category)||!Array.isArray(x.extra_categories)||x.extra_categories.some(k=>!categoryKeys.has(k))||!/^([a-z]{1,5})-[0-9]{3,6}$/.test(x.slug)||!/^([A-Z]{1,5})_[0-9]{3,6}$/.test(x.code)||!Array.isArray(x.images)||!x.images.length||x.images.some(src=>!safePhoto(src))))throw Error('Catalog returned invalid data');
   all.push(...page);
   if(page.length<200)return all;
   if(offset>=19800)throw Error('Catalog exceeds safe response limit');
 }
}
if(location.pathname==='/admin'||location.pathname.startsWith('/admin/')){
 const {mountAdmin}=await import('./admin.mjs');
 await mountAdmin(document.querySelector('#app'));
}else{
 try{
// Public storefront snapshot from the approved product register; refresh explicitly after source changes.
const fallbackRows=fallbackCategories.map((key,i)=>({key,label:key,visible:true,sort_order:(i+1)*10}));
const categoryRows=liveCatalog?await listSettings(categoryTable,'key,label,visible,sort_order','sort_order.asc,key.asc'):fallbackRows;
const validCategories=new Map(categoryRows.filter(x=>typeof x?.key==='string'&&typeof x.label==='string').map(x=>[x.key,x]));
const categoryLabel=(key)=>validCategories.get(key)?.label??key;
const bannerRows=liveCatalog?await listSettings(bannerTable,'page,image_path','page.asc').catch(()=>[]):[];
const shopBanner=page=>bannerUrl(bannerRows.find(x=>x.page===page)?.image_path);
const catalog=liveCatalog?await loadCatalog(validCategories):[{"slug":"a-001","code":"A_001","title":"พยัญชนะไทยน้องพุ่มทิวลิป","category":"ภาษาไทย","description":"","pages":null,"price":35,"print":"160","lam":"300","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-001-1.webp"]},{"slug":"a-002","code":"A_002","title":"ข้อตกลง Smart Boy","category":"สื่อแต่งห้อง","description":"9 ข้อหลัก ไทย–อังกฤษ","pages":null,"price":20,"print":"100","lam":"200","note":"ส่งฟรีงานเคลือบ","images":["/images/catalog/a-002-1.webp"]},{"slug":"a-003","code":"A_003","title":"ป้าย 8 กลุ่มสาระ","category":"สื่อแต่งห้อง","description":"8 กลุ่มสาระ ธีมดอกไม้","pages":null,"price":19,"print":"80","lam":"159","note":"ส่งฟรีงานสำเร็จ","images":["/images/catalog/a-003-1.webp"]},{"slug":"a-004","code":"A_004","title":"English Vocabs 160","category":"ภาษาอังกฤษ","description":"160 คำศัพท์ 16 หมวด","pages":null,"price":35,"print":"80","lam":"160","note":"ส่งฟรีงานเคลือบ","images":["/images/catalog/a-004-1.webp"]},{"slug":"a-005","code":"A_005","title":"Week Cute Boy","category":"วันและเดือน","description":"ไทย–อังกฤษ","pages":null,"price":20,"print":"80","lam":"150","note":"ส่งฟรีงานเคลือบ","images":["/images/catalog/a-005-1.webp"]},{"slug":"a-006","code":"A_006","title":"Daily Routine","category":"ภาษาอังกฤษ","description":"20 คำศัพท์","pages":null,"price":35,"print":"280","lam":"600","note":"เคลือบติดตีนตุ๊กแก ส่งฟรี","images":["/images/catalog/a-006-1.webp"]},{"slug":"a-007","code":"A_007","title":"ภาพกลุ่ม LINE","category":"สื่อแจกฟรี","description":"","pages":null,"price":null,"print":"","lam":"","note":"สื่อฟรี; บริการ PNG มีค่าใช้จ่าย","images":["/images/catalog/a-007-1.webp"]},{"slug":"a-008","code":"A_008","title":"คำสุภาษิตไทย","category":"ภาษาไทย","description":"คำสุภาษิตไทย","pages":null,"price":40,"print":"150","lam":"290","note":"ส่งฟรีงานเคลือบ","images":["/images/catalog/a-008-1.webp"]},{"slug":"a-009","code":"A_009","title":"Color น้องยิ้ม","category":"สีและตัวเลข","description":"Color น้องยิ้ม","pages":null,"price":35,"print":"130","lam":"250","note":"ส่งฟรีงานเคลือบ","images":["/images/catalog/a-009-1.webp"]},{"slug":"a-010","code":"A_010","title":"คุมสมาธิ","category":"สื่อแต่งห้อง","description":"","pages":null,"price":30,"print":"100","lam":"200","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-010-1.webp","/images/catalog/a-010-2.webp","/images/catalog/a-010-3.webp"]},{"slug":"a-011","code":"A_011","title":"Number 0-10","category":"สีและตัวเลข","description":"","pages":null,"price":20,"print":"A5 60 / A4 120","lam":"A5 130 / A4 240","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-011-1.webp"]},{"slug":"a-012","code":"A_012","title":"ค่านิยม12ประการ","category":"สื่อแต่งห้อง","description":"","pages":null,"price":20,"print":"130","lam":"250","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-012-1.webp","/images/catalog/a-012-2.webp"]},{"slug":"a-013","code":"A_013","title":"บอร์ดต้อนรับ","category":"สื่อแต่งห้อง","description":"","pages":null,"price":30,"print":"80","lam":"160","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-013-1.webp"]},{"slug":"a-014","code":"A_014","title":"หมีติมมาตราตัวสะกด","category":"ภาษาไทย","description":"","pages":null,"price":35,"print":"","lam":"250","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-014-1.webp"]},{"slug":"a-015","code":"A_015","title":"Color Vocab","category":"สีและตัวเลข","description":"เรียนรู้สีพร้อมศัพท์ง่าย ๆ","pages":null,"price":35,"print":"130","lam":"250","note":"ส่งฟรีงานเคลือบ","images":["/images/catalog/a-015-1.webp"]},{"slug":"a-016","code":"A_016","title":"Alphabet ดอกไม้","category":"ภาษาอังกฤษ","description":"","pages":null,"price":25,"print":"100","lam":"200","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-016-1.webp"]},{"slug":"a-017","code":"A_017","title":"คุณลักษณะอันพึงประสงค์ แบบ1","category":"สื่อแต่งห้อง","description":"","pages":null,"price":15,"print":"90","lam":"180","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-017-1.webp"]},{"slug":"a-018","code":"A_018","title":"คุณลักษณะอันพึงประสงค์ แบบ2","category":"สื่อแต่งห้อง","description":"","pages":null,"price":15,"print":"90","lam":"180","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-018-1.webp"]},{"slug":"a-019","code":"A_019","title":"คำคมการเรียน3ภาษา","category":"สื่อแต่งห้อง","description":"","pages":null,"price":25,"print":"130","lam":"250","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-019-1.webp"]},{"slug":"a-020","code":"A_020","title":"Corn Phonics","category":"ภาษาอังกฤษ","description":"","pages":null,"price":35,"print":"","lam":"","note":"","images":["/images/catalog/a-020-1.webp"]},{"slug":"a-021","code":"A_021","title":"สวัสดีชุดไทย","category":"สื่อแต่งห้อง","description":"","pages":null,"price":20,"print":"20","lam":"50","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-021-1.webp"]},{"slug":"a-022","code":"A_022","title":"แผนเผชิญเหตุแผ่นดินไหว","category":"สื่อแต่งห้อง","description":"","pages":null,"price":59,"print":"A5 140 / A4 280","lam":"A5 290 / A4 550","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-022-1.webp"]},{"slug":"a-023","code":"A_023","title":"ป้ายโรงเรียน20ป้าย","category":"สื่อแต่งห้อง","description":"","pages":null,"price":25,"print":"100","lam":"200","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-023-1.webp"]},{"slug":"a-024","code":"A_024","title":"Earthquake","category":"สื่อแต่งห้อง","description":"","pages":null,"price":30,"print":"A5 100 / A4 200","lam":"A5 200 / A4 390","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-024-1.webp"]},{"slug":"a-025","code":"A_025","title":"ภัยพิบัติธรรมชาติ","category":"สื่อแต่งห้อง","description":"","pages":null,"price":30,"print":"A5 100 / A4 200","lam":"A5 200 / A4 390","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-025-1.webp"]},{"slug":"a-026","code":"A_026","title":"บอร์ดแผ่นดินไหวเน้นจีน","category":"ภาษาจีน","description":"","pages":null,"price":null,"print":"","lam":"","note":"","images":["/images/catalog/a-026-1.webp"]},{"slug":"a-027","code":"A_027","title":"คำคมการเรียนเน้นจีน","category":"ภาษาจีน","description":"","pages":null,"price":28,"print":"130","lam":"250","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-027-1.webp"]},{"slug":"a-028","code":"A_028","title":"ตัวเลขเน้นจีน","category":"ภาษาจีน","description":"","pages":null,"price":22,"print":"A5 60 / A4 120","lam":"A5 130 / A4 240","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-028-1.webp"]},{"slug":"a-029","code":"A_029","title":"วันทั้ง 7 ภาษาจีน","category":"ภาษาจีน","description":"","pages":null,"price":20,"print":"80","lam":"160","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-029-1.webp"]},{"slug":"a-030","code":"A_030","title":"เดือน 12 เดือน น้องปลา เน้นจีน","category":"ภาษาจีน","description":"","pages":null,"price":28,"print":"130","lam":"260","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-030-1.webp"]},{"slug":"a-031","code":"A_031","title":"บุคคลสำคัญด้านการศึกษา 2568","category":"สื่อแต่งห้อง","description":"","pages":null,"price":35,"print":"120","lam":"230","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-031-1.webp","/images/catalog/a-031-2.webp"]},{"slug":"a-032","code":"A_032","title":"ตารางกิจกรรมประจำวันอนุบาล","category":"สื่อแต่งห้อง","description":"","pages":null,"price":30,"print":"90","lam":"180","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-032-1.webp"]},{"slug":"a-033","code":"A_033","title":"หน้าที่เวรประจำวัน","category":"สื่อแต่งห้อง","description":"","pages":null,"price":19,"print":"60","lam":"120","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-033-1.webp"]},{"slug":"a-034","code":"A_034","title":"ภัยพิบัติทางธรรมชาติในประเทศไทย","category":"สื่อแต่งห้อง","description":"","pages":null,"price":35,"print":"130","lam":"250","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-034-1.webp"]},{"slug":"a-035","code":"A_035","title":"บัตรคำภาษาไทย อักษรนำ","category":"ภาษาไทย","description":"","pages":null,"price":35,"print":"A5 250 / A4 490","lam":"A5 500 / A4 999","note":"","images":["/images/catalog/a-035-1.webp"]},{"slug":"a-036","code":"A_036","title":"ตัวเลขนับจำนวน ธีมธรรมชาติ","category":"สีและตัวเลข","description":"","pages":null,"price":10,"print":"A5 60 / A4 120","lam":"A5 120 / A4 250","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-036-1.webp"]},{"slug":"a-037","code":"A_037","title":"อาหารหลัก 5 หมู่ V2","category":"สุขภาพและอนามัย","description":"","pages":null,"price":45,"print":"180","lam":"360","note":"","images":["/images/catalog/a-037-1.webp"]},{"slug":"a-038","code":"A_038","title":"ก–ฮ มินิมอล 44 ตัว","category":"ภาษาไทย","description":"","pages":null,"price":10,"print":"A5 120 / A4 230","lam":"A5 240 / A4 460","note":"ขนาด A5/A4","images":["/images/catalog/a-038-1.webp"]},{"slug":"a-039","code":"A_039","title":"บัตรคำสระเสียงสั้น–ยาว","category":"ภาษาไทย","description":"","pages":null,"price":39,"print":"A6 90 / A5 170 / A4 330","lam":"A6 200 / A5 350 / A4 600","note":"ขนาด A6/A5/A4","images":["/images/catalog/a-039-1.webp"]},{"slug":"a-040","code":"A_040","title":"พระมหากษัตริย์ไทย 10 รัชกาล","category":"สื่อแต่งห้อง","description":"","pages":null,"price":35,"print":"130","lam":"250","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-040-1.webp"]},{"slug":"a-041","code":"A_041","title":"ขอบบอร์ดสุด Cute 40 เซต","category":"สื่อแต่งห้อง","description":"","pages":null,"price":25,"print":"10 บาท/หน้า","lam":"","note":"","images":["/images/catalog/a-041-1.webp"]},{"slug":"a-042","code":"A_042","title":"พระมหากษัตริย์ไทย 10 รัชกาล ฉบับภาษาจีน","category":"ภาษาจีน","description":"","pages":null,"price":39,"print":"130","lam":"250","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-042-1.webp"]},{"slug":"a-043","code":"A_043","title":"Back to School สามภาษา","category":"สื่อแต่งห้อง","description":"","pages":null,"price":30,"print":"100","lam":"200","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-043-1.webp","/images/catalog/a-043-2.webp","/images/catalog/a-043-3.webp"]},{"slug":"a-044","code":"A_044","title":"บอร์ดผลงานนักเรียน","category":"สื่อแต่งห้อง","description":"","pages":null,"price":15,"print":"50","lam":"100","note":"","images":["/images/catalog/a-044-1.webp"]},{"slug":"a-045","code":"A_045","title":"ผลงานนักเรียนภาษาจีน","category":"ภาษาจีน","description":"","pages":null,"price":12,"print":"40","lam":"80","note":"","images":["/images/catalog/a-045-1.webp"]},{"slug":"a-046","code":"A_046","title":"คำพูดสุภาพภาษาจีน","category":"ภาษาจีน","description":"","pages":null,"price":30,"print":"130","lam":"260","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-046-1.webp"]},{"slug":"a-047","code":"A_047","title":"วันไหว้ครูV2","category":"สื่อแต่งห้อง","description":"","pages":null,"price":45,"print":"180","lam":"360","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-047-1.webp"]},{"slug":"a-048","code":"A_048","title":"ชาติศาสนาพระมหากษัตริย์","category":"สื่อแต่งห้อง","description":"","pages":null,"price":30,"print":"","lam":"100","note":"งานเคลือบร้อนสำเร็จส่งฟรี","images":["/images/catalog/a-048-1.webp"]},{"slug":"a-049","code":"A_049","title":"บอร์ดบุหรี่ไฟฟ้าภาษาจีน","category":"ภาษาจีน","description":"","pages":null,"price":33,"print":"140","lam":"280","note":"เคลือบตัดส่งฟรี; เพิ่มขอบบอร์ด 4 ด้าน: ปริ้นท์ +40 บาท / เคลือบตัด +80 บาท","images":["/images/catalog/a-049-1.webp"]},{"slug":"a-050","code":"A_050","title":"โรคฮิตประจำฤดูกาล","category":"สุขภาพและอนามัย","description":"","pages":null,"price":35,"print":"120","lam":"240","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-050-1.webp","/images/catalog/a-050-2.webp"]},{"slug":"a-051","code":"A_051","title":"ข้อตกลงห้องพยาบาล","category":"สุขภาพและอนามัย","description":"","pages":null,"price":30,"print":"100","lam":"200","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-051-1.webp"]},{"slug":"a-052","code":"A_052","title":"วันงดสูบบุหรี่โลก","category":"สุขภาพและอนามัย","description":"","pages":null,"price":35,"print":"150","lam":"300","note":"เคลือบตัดส่งฟรี; เพิ่มขอบบอร์ด 2 ด้าน: ปริ้นท์ +60 บาท / เคลือบตัด +120 บาท","images":["/images/catalog/a-052-1.webp"]},{"slug":"a-053","code":"A_053","title":"โตไปไม่โกง","category":"สื่อแต่งห้อง","description":"","pages":null,"price":39,"print":"150","lam":"300","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-053-1.webp"]},{"slug":"a-054","code":"A_054","title":"Greeting","category":"ภาษาอังกฤษ","description":"","pages":null,"price":25,"print":"A5 100 / A4 200","lam":"A5 200 / A4 390","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-054-1.webp"]},{"slug":"a-055","code":"A_055","title":"My Family","category":"ภาษาอังกฤษ","description":"","pages":null,"price":35,"print":"A5 120 / A4 240","lam":"A5 240 / A4 480","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-055-1.webp"]},{"slug":"a-056","code":"A_056","title":"Our Community","category":"ภาษาอังกฤษ","description":"","pages":null,"price":35,"print":"A5 120 / A4 240","lam":"A5 240 / A4 480","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-056-1.webp"]},{"slug":"a-057","code":"A_057","title":"COVID-19 V2","category":"สุขภาพและอนามัย","description":"","pages":null,"price":39,"print":"150","lam":"300","note":"เคลือบตัดส่งฟรี; เพิ่มขอบบอร์ด 4 ด้าน: ปริ้นท์ +40 บาท / เคลือบตัด +80 บาท","images":["/images/catalog/a-057-1.webp"]},{"slug":"a-058","code":"A_058","title":"ล้างมือ7ขั้นตอนV3","category":"สุขภาพและอนามัย","description":"","pages":null,"price":25,"print":"100","lam":"180","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-058-1.webp"]},{"slug":"a-059","code":"A_059","title":"ล้างมือ7ขั้นตอนภาษาจีน","category":"ภาษาจีน","description":"","pages":null,"price":25,"print":"100","lam":"180","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-059-1.webp"]},{"slug":"a-060","code":"A_060","title":"เซตศัพท์ ข้าว Rice","category":"สื่อแต่งห้อง","description":"32 คำศัพท์ 2 ภาษา อังกฤษ เน้นไทย","pages":32,"price":35,"print":"A5 160 / A4 320","lam":"A5 320 / A4 640","note":"ส่งฟรีงานเคลือบ","images":["/images/catalog/a-060-1.webp","/images/catalog/a-060-2.webp"]},{"slug":"a-061","code":"A_061","title":"กฮ Cute 3D กฮ20","category":"ภาษาไทย","description":"","pages":null,"price":29,"print":"A6 120 / A5 230 / A4 450","lam":"A6 360 / A5 450 / A4 800","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-061-1.webp"]},{"slug":"a-062","code":"A_062","title":"AZ Cute 3D AZ20","category":"ภาษาอังกฤษ","description":"","pages":null,"price":22,"print":"A6 100 / A5 160 / A4 270","lam":"A6 150 / A5 260 / A4 400","note":"งานเคลือบร้อนสำเร็จส่งฟรี","images":["/images/catalog/a-062-1.webp"]},{"slug":"a-063","code":"A_063","title":"คำถูกคำผิดเกี่ยวกับอาหาร","category":"ภาษาไทย","description":"","pages":null,"price":25,"print":"A5 100 / A4 200","lam":"A5 210 / A4 390","note":"ส่งฟรีเฉพาะงานเคลือบตัด","images":["/images/catalog/a-063-1.webp"]}];
const catalogBySlug=new Map(catalog.map(item=>[item.slug,item]));
const ps=catalog.map(i=>[i.slug,i.code,i.title,i.price,i.pages,i.category,i.extra_categories??[]]);
const safeText=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pdfPrice=i=>i.price==null?(i.note.startsWith('สื่อฟรี')?'สื่อฟรี':'สอบถามราคา'):i.price===0?'สื่อฟรี':'PDF '+i.price+' บาท';
const cats=[...validCategories.values()].filter(row=>row.visible).map(row=>row.key);const app=document.querySelector('#app'),path=location.pathname.replace(/\/$/,'')||'/';const notice='<p class="notice">แคตตาล็อกสินค้า · สนใจชิ้นไหน ติดต่อร้านเพื่อสอบถามหรือสั่งซื้อ</p>';/* Service logos are from Simple Icons. Add only the official storefront URLs once supplied. */
const storefrontChannels=[
 {name:'LINE',className:'line',subtitle:'สอบถามผ่านแชท LINE',url:'',hosts:['line.me','lin.ee'],path:'M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314'},
 {name:'Facebook',className:'facebook',subtitle:'ดูเพจหรือส่งข้อความถึงร้าน',url:'',hosts:['facebook.com','fb.com','m.me'],path:'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z'}
];
function officialStorefrontUrl(channel){
 if(!channel.url)return '';
 try{
  const u=new URL(channel.url);
  return u.protocol==='https:'&&!u.username&&!u.password&&channel.hosts.some(h=>u.hostname===h||u.hostname.endsWith('.'+h))?channel.url:'';
 }catch{return '';}
}
function storefrontBanner(kind,title,description){
 const contact=kind==='contact', id=contact?'contact-title':'catalog-title';
 const custom=shopBanner(kind);
 const view=contact?'426 105 432 505':'10 96 443 502';
 const icon=contact?'<path d="M18 9h28a8 8 0 0 1 8 8v15a8 8 0 0 1-8 8H31l-11 8v-8h-2a8 8 0 0 1-8-8V17a8 8 0 0 1 8-8Z"/><path d="m32 31-6-6c-4-4 2-9 6-4 4-5 10 0 6 4z" class="banner-heart"/>':'<circle cx="27" cy="25" r="12"/><path d="m36 34 12 12"/><path d="M24 25h6m-3-3v6"/>';
 return '<section class="catalog-hero page-illustrated page-'+kind+'" aria-labelledby="'+id+'"><div class="catalog-hero-copy"><span class="catalog-hero-tag">'+(contact?'คุยกับทางร้าน':'แคตตาล็อกสินค้า')+'</span><h1 id="'+id+'">'+title+'</h1><p>'+description+'</p></div>'+(custom?'<img class="mm-custom-banner" src="'+safeText(custom)+'" alt="">':'<div class="page-banner-scene" aria-hidden="true"><span class="page-banner-spark">✦</span><span class="page-banner-dot"></span><svg class="page-banner-portrait" viewBox="'+view+'" focusable="false"><image href="/images/mmcute-hero.webp" width="1774" height="887"/></svg><span class="page-banner-pin"><svg viewBox="0 0 64 54" focusable="false">'+icon+'</svg></span></div>')+'</section>';
}
function storefrontHero(title,description){
 return '<section class="catalog-hero contact-hero" aria-labelledby="contact-title"><div class="catalog-hero-copy"><span class="catalog-hero-tag">คุยกับทางร้าน</span><h1 id="contact-title">'+title+'</h1><p>'+description+'</p></div><svg class="catalog-hero-art" viewBox="0 0 858 887" aria-hidden="true" focusable="false"><image href="/images/mmcute-hero.webp" width="1774" height="887"/></svg></section>';
}
const chatSymbol='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11.5a7.75 7.75 0 0 1-7.75 7.75c-1.27 0-2.46-.3-3.51-.83l-4.49 1.4 1.18-4.38a7.75 7.75 0 1 1 14.57-3.94Z"/><path d="M9 11.6h.01m3.25 0h.01m3.25 0h.01" stroke-width="2.3"/></svg>';
function storefrontContact(){
 const channels=storefrontChannels.map(c=>({...c,href:officialStorefrontUrl(c)}));
 const selected=catalogBySlug.get(new URLSearchParams(location.search).get('product'));
 const channelCards=channels.map(c=>{
   const icon='<span class="channel-icon channel-icon-'+c.className+'" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="'+c.path+'"/></svg></span>';
   const detail='<div class="channel-text"><strong>'+c.name+'</strong>'+(c.href?'<small>'+c.subtitle+'</small>':'')+'</div>';
   return c.href?'<a class="channel-card" href="'+safeText(c.href)+'" target="_blank" rel="noopener noreferrer">'+icon+detail+'<span class="channel-arrow" aria-hidden="true">↗</span></a>':'<div class="channel-card channel-offline">'+icon+detail+'</div>';
 }).join('');
 const ref=selected?'<div class="card contact-reference"><div><span>สินค้าที่สนใจ</span><strong>'+safeText(selected.title)+'</strong><small>รหัส '+safeText(selected.code)+'</small></div><button type="button" class="contact-copy">คัดลอกรหัสสินค้า</button><p class="contact-copy-status" role="status"></p></div>':'';
 const summary=channels.some(c=>c.href)?'เลือกช่องทางที่สะดวก แล้วแจ้งรหัสสินค้าให้ทางร้าน':'กำลังเตรียมลิงก์สำหรับติดต่อร้าน';
 app.innerHTML=storefrontBanner('contact','ติดต่อร้านค้า','สอบถามสินค้าและสั่งซื้อกับร้านโดยตรง')+
 '<div class="contact-content">'+ref+
 '<section class="contact-channels" aria-labelledby="contact-channels-title"><h2 id="contact-channels-title">ช่องทางติดต่อ</h2><p>'+summary+'</p><div class="channel-grid">'+channelCards+'</div></section>'+
 '<section class="card contact-guide"><span class="contact-guide-icon" aria-hidden="true">'+chatSymbol+'</span><div><h2>สนใจสินค้าชิ้นไหน?</h2><p>แจ้งรหัสสินค้าและรูปแบบที่ต้องการ เช่น ไฟล์ PDF หรืองานพิมพ์ ให้ทางร้านยืนยันรายละเอียดและราคาค่ะ</p></div><a class="btn" href="/products">ดูสินค้าทั้งหมด</a></section></div>';
 if(selected){
   const b=app.querySelector('.contact-copy'),status=app.querySelector('.contact-copy-status');
   b.onclick=async ()=>{
     try{
       await navigator.clipboard.writeText(selected.code);
       status.textContent='คัดลอกรหัส '+selected.code+' แล้ว';
     }catch{
       status.textContent='รหัสสินค้าคือ '+selected.code+' สามารถเลือกข้อความนี้เพื่อคัดลอกได้';
     }
   };
 }
}
function storefrontOrderGuide(){
 app.innerHTML=storefrontHero('วิธีติดต่อสั่งซื้อ','เลือกสื่อจากแคตตาล็อก แล้วคุยกับทางร้าน')+
 '<div class="contact-content"><ol class="catalog-order-steps"><li class="card"><strong>เลือกสินค้า</strong><p>ดูรูป รายละเอียด และราคาที่ระบุในแคตตาล็อก</p></li><li class="card"><strong>แจ้งรหัสให้ร้าน</strong><p>บอกรหัสสินค้าและรูปแบบที่สนใจ เช่น PDF หรืองานพิมพ์</p></li><li class="card"><strong>คุยรายละเอียดกับร้าน</strong><p>ให้ร้านยืนยันตัวเลือก ราคา และวิธีรับสินค้าก่อนตกลงสั่งซื้อ</p></li></ol><a class="btn" href="/contact">ไปหน้าติดต่อร้าน</a></div>';
}
const cards=items=>'<div class="grid">'+items.map(p=>{
 const item=catalogBySlug.get(p[0]),title=safeText(item.title),href='/products/'+item.slug;
 return '<article class="card" data-product-code="'+item.code+'"><a class="pic product-card-photo" href="'+href+'" aria-label="ดูรูปและรายละเอียด '+title+'"><img src="'+safeText(item.images[0])+'" loading="lazy" decoding="async" alt="'+title+'"></a><small>'+item.code+'</small><h3>'+title+'</h3><p>'+pdfPrice(item)+'</p><a class="btn" href="'+href+'">ดูรายละเอียด</a></article>';
}).join('')+'</div>';
const categories=()=>'<div class="grid">'+cats.map(c=>'<a class="card" href="/products?category='+encodeURIComponent(c)+'">'+safeText(categoryLabel(c))+'</a>').join('')+'</div>';if(path==='/'){app.innerHTML=notice+'<section class="hero"><h1>เติมความสดใสให้ห้องเรียน</h1><p>ค้นหาสื่อการสอนและดูราคาได้ง่าย</p><a class="btn" href="/products">เลือกชมสินค้า</a></section><h2>หมวดหมู่สินค้า</h2>'+categories()+'<h2>สินค้าแนะนำ</h2>'+cards(ps.filter(p=>p[3]!==null).slice(0,8))+'<p class="all-products"><a class="btn" href="/products">ดูสินค้าทั้งหมด '+ps.length+' รายการ</a></p>' }else if(path==='/categories'){app.innerHTML=notice+'<h1>หมวดหมู่สินค้า</h1>'+categories()}else if(path==='/products'){app.innerHTML=notice+storefrontBanner('search','ค้นหาสินค้า','ค้นหาด้วยชื่อหรือรหัส หรือเลือกหมวดหมู่ที่สนใจ')+'<p id="result-count" role="status"></p><div class="filters"><input id="q" aria-label="ค้นหาสินค้า" placeholder="ค้นหาชื่อหรือรหัส"><select id="cat" aria-label="หมวดหมู่"><option value="">ทุกหมวดหมู่</option>'+cats.map(c=>'<option value="'+safeText(c)+'">'+safeText(categoryLabel(c))+'</option>').join('')+'</select></div><div id="results"></div>';const q=document.querySelector('#q'),cat=document.querySelector('#cat');const knownCategory=new URLSearchParams(location.search).get('category')||'';if(validCategories.has(knownCategory)&&!cats.includes(knownCategory))cat.add(new Option(categoryLabel(knownCategory),knownCategory));cat.value=knownCategory;function filter(){const items=ps.filter(p=>(p[1]+' '+p[2]).toLowerCase().includes(q.value.trim().toLowerCase().replace(/^(a)[\s-](\d{3})$/,'$1_$2'))&&(!cat.value||p[5]===cat.value||p[6].includes(cat.value)));document.querySelector('#result-count').textContent='แสดง '+items.length+' จาก '+ps.length+' รายการ';document.querySelector('#results').innerHTML=items.length?cards(items):'<p>ไม่พบสินค้าที่ค้นหา</p>'}q.oninput=cat.onchange=filter;filter()}else if(path.startsWith('/products/')){app.innerHTML=notice+(catalogBySlug.has(path.split('/')[2])?'':'<h1>ไม่พบสินค้า</h1><a class="btn" href="/products">กลับไปดูสินค้าทั้งหมด</a>')}else if(path==='/how-to-order'){storefrontOrderGuide()}else if(path==='/contact'){storefrontContact()}else if(path==='/admin'||path.startsWith('/admin/')){const pages=[['/admin','ภาพรวม'],['/admin/products','จัดการสินค้า'],['/admin/categories','จัดการหมวดหมู่'],['/admin/import','นำเข้าและตรวจข้อมูลซ้ำ'],['/admin/settings','ตั้งค่าเว็บไซต์'],['/admin/login','เข้าสู่ระบบ']];const menu='<nav class="adminnav">'+pages.map(p=>'<a href="'+p[0]+'">'+p[1]+'</a>').join('')+'</nav>';const warning='<p class="notice">ตัวอย่างหน้าหลังบ้านเท่านั้น — ยังไม่เชื่อมฐานข้อมูลหรือระบบยืนยันตัวตน ไม่สามารถบันทึกข้อมูลจริงได้</p>';let body='';if(path==='/admin'){const actions=[['＋','เพิ่มสินค้า','เตรียมลงสินค้าใหม่','/admin/products','#fbe0eb'],['▤','สินค้าของฉัน','ดูรายการและราคา','/admin/products','#e1effb'],['▣','หมวดหมู่','จัดระเบียบสินค้า','/admin/categories','#fff1c7'],['▦','QR รับเงิน','ข้อมูลช่องทางรับเงิน','/admin/settings#payment','#e0f1df'],['▧','ตกแต่งหน้าร้าน','โลโก้และแบนเนอร์','/admin/settings#appearance','#ece3f9'],['☏','ช่องทางติดต่อ','Messenger และ LINE','/admin/settings#contact','#fce8d9']];body='<section class="adminwelcome"><h1>สวัสดีค่ะ เจ้าของร้าน</h1><p>วันนี้ต้องการจัดการอะไรคะ?</p></section><div class="actiongrid">'+actions.map(a=>'<a class="actioncard" style="background:'+a[4]+'" href="'+a[3]+'"><span aria-hidden="true" class="actionicon">'+a[0]+'</span><strong>'+a[1]+'</strong><small>'+a[2]+'</small></a>').join('')+'</div><p><a class="btn" href="/">เปิดดูหน้าร้านของฉัน</a></p><h2>ภาพรวมข้อมูลตัวอย่าง</h2><div class="grid"><div class="card">สินค้า<h2>'+ps.length+'</h2></div><div class="card">หมวดหมู่<h2>'+cats.length+'</h2></div></div>'}else if(path==='/admin/products'){body='<h1>จัดการสินค้า</h1><p>ตัวอย่างรายการสำหรับแก้ไขชื่อ รหัส ราคา และสถานะเผยแพร่</p>'+ps.map(p=>'<div class="card adminitem"><strong>'+p[1]+' · '+p[2]+'</strong><span>PDF '+p[3]+' บาท</span><span>รอข้อมูลจริง</span></div>').join('')}else if(path==='/admin/categories'){body='<h1>จัดการหมวดหมู่</h1>'+cats.map(c=>'<div class="card adminitem"><strong>'+c+'</strong><span>สินค้าตัวอย่าง '+ps.filter(p=>p[5]===c).length+'</span></div>').join('')}else if(path==='/admin/import'){body='<h1>นำเข้าและตรวจข้อมูลซ้ำ</h1><div class="card"><h2>ขั้นตอนนำเข้าข้อมูล</h2><p>1. ตรวจไฟล์ต้นฉบับและรหัสสินค้า</p><p>2. จับคู่ชื่อและรหัสที่ซ้ำกัน</p><p>3. ตรวจราคา รูปแบบสินค้า และภาพที่ขาด</p><p>4. ให้เจ้าของร้านยืนยันก่อนเผยแพร่</p><p>ยังไม่เปิดรับไฟล์จริง</p></div>'}else if(path==='/admin/settings'){body='<h1>ตั้งค่าเว็บไซต์</h1><div class="card"><p>ชื่อร้าน: MMcute-studio</p><p>ชื่อภาษาไทย: สื่อน่ารักสดใสสไตล์เหม่ย</p><p id="appearance">โลโก้และแบนเนอร์: รอไฟล์ต้นฉบับ</p><p id="contact">Facebook / Messenger / LINE: รอยืนยันลิงก์</p><p id="payment">QR Code: รอภาพจริงจากเจ้าของร้าน</p><p>ชื่อบัญชีและธนาคาร: รอยืนยัน</p><p>ข้อความชำระเงิน: ยืนยันยอดก่อนโอนและส่งสลิปผ่านแชท</p></div>'}else if(path==='/admin/login'){body='<h1>เข้าสู่ระบบผู้ดูแล</h1><div class="card"><p>ระบบเข้าสู่ระบบยังไม่เปิดใช้งาน</p><p>จะเปิดเมื่อเชื่อมระบบยืนยันตัวตนที่ปลอดภัยแล้ว</p></div>'}else{body='<h1>ไม่พบหน้า</h1>'}app.classList.add('adminlayout');app.innerHTML='<aside class="adminside"><div class="adminbrand">MMcute-studio<small>ระบบจัดการร้านค้า</small></div><details class="adminmenu" open><summary>เมนูจัดการร้าน</summary>'+menu+'</details><a class="storelink" href="/">← กลับหน้าร้าน</a></aside><section class="admincontent">'+warning+body+'</section>';if(matchMedia('(max-width:900px)').matches)app.querySelector('.adminmenu').removeAttribute('open')}else{app.innerHTML='<h1>หน้านี้ยังไม่เปิดใช้งาน</h1><a href="/">กลับหน้าแรก</a>'}
;

const headEl=document.querySelector('header'),toggle=document.createElement('button');toggle.className='menutoggle';toggle.textContent='☰';toggle.setAttribute('aria-label','เมนู');toggle.setAttribute('aria-expanded','false');headEl.insertBefore(toggle,headEl.querySelector('nav'));toggle.onclick=()=>{const open=headEl.querySelector('nav').classList.toggle('open');toggle.setAttribute('aria-expanded',String(open))};
if(path.startsWith('/products/')){
  const item=catalogBySlug.get(path.split('/')[2]);
  if(item){
    const layout=document.createElement('div');
    layout.className='product-layout';
    const gallery=document.createElement('section');
    gallery.className='card gallery';
    gallery.setAttribute('aria-label','รูปสินค้า');
    gallery.innerHTML='<button type="button" class="gallery-open" aria-label="ขยายรูปสินค้า" aria-haspopup="dialog"><img class="gallery-main" alt=""><span>แตะเพื่อขยายรูป</span></button><div class="gallery-thumbs" aria-label="เลือกรูปสินค้า"></div><dialog class="product-lightbox" aria-label="ภาพสินค้าขยาย"><div class="zoom-toolbar"><button type="button" data-close>ปิด ✕</button></div><img class="zoom-image" alt=""><div class="gallery-controls"><button type="button" class="btn" data-prev>ก่อนหน้า</button><span aria-live="polite"></span><button type="button" class="btn" data-next>ถัดไป</button></div></dialog>';
    const open=gallery.querySelector('.gallery-open'),dialog=gallery.querySelector('dialog'),main=gallery.querySelector('.gallery-main'),zoom=dialog.querySelector('img');
    const thumbs=gallery.querySelector('.gallery-thumbs'), controls=dialog.querySelector('.gallery-controls');
    const photoButtons=item.images.map((src,n)=>{
      const b=document.createElement('button'),image=document.createElement('img');
      b.type='button'; b.setAttribute('aria-label','เลือกรูปที่ '+(n+1));image.src=src;image.alt='';image.loading='lazy';
      b.append(image);b.onclick=()=>show(n);thumbs.append(b);return b;
    });
    if(item.images.length===1){thumbs.hidden=true;controls.hidden=true;}
    let index=0;
    function show(n){
      index=(n+item.images.length)%item.images.length;
      const label=item.title+' · รูปที่ '+(index+1)+' จาก '+item.images.length;
      main.src=item.images[index];main.alt=label;
      if(dialog.open){zoom.src=main.src;zoom.alt=label;}
      controls.querySelector('span').textContent=(index+1)+' / '+item.images.length;
      photoButtons.forEach((button,i)=>{button.classList.toggle('selected',i===index);button.setAttribute('aria-pressed',String(i===index));});
    }
    open.onclick=()=>{dialog.showModal();show(index);};
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    dialog.querySelector('[data-prev]').onclick=()=>show(index-1);
    dialog.querySelector('[data-next]').onclick=()=>show(index+1);
    dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
    dialog.addEventListener('keydown',event=>{
      if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();show(index+(event.key==='ArrowLeft'?-1:1));}
    });
    let startX=0;
    zoom.addEventListener('touchstart',event=>{startX=event.changedTouches[0].clientX;},{passive:true});
    zoom.addEventListener('touchend',event=>{const dx=event.changedTouches[0].clientX-startX;if(Math.abs(dx)>50)show(index+(dx<0?1:-1));},{passive:true});
    dialog.addEventListener('close',()=>open.focus());
    show(0);
    const info=document.createElement('section');
    info.className='card product-options';
    const title=document.createElement('h1');title.textContent=item.title;
    const meta=document.createElement('small');meta.textContent='รหัส '+item.code+' · '+[item.category,...(item.extra_categories??[])].filter(k=>k===item.category||validCategories.get(k)?.visible).map(categoryLabel).join(' / ')+(item.pages?' · '+item.pages+' หน้า A4':'');
    const price=document.createElement('h2');price.textContent=pdfPrice(item);
    info.append(title,meta,price);
    if(item.description){const p=document.createElement('p');p.textContent=item.description;info.append(p);}
    const variants=document.createElement('dl');variants.className='product-variants';
    for(const [label,value] of [['ปริ้นท์ (บาท)',item.print],['เคลือบ (บาท)',item.lam],['จัดส่ง / หมายเหตุ',item.note]]){
      if(!value)continue;
      const key=document.createElement('dt'),val=document.createElement('dd');
      key.textContent=label;val.textContent=value;variants.append(key,val);
    }
    if(variants.children.length)info.append(variants);
    // Preserve the existing size/format calculator on the rice detail page.
    if(item.slug==='a-060'){
      const choices=[['ไฟล์ PDF',item.price],...['print','lam'].flatMap(mode=>
        [...item[mode].matchAll(/(A[456])\s+(\d+)/g)].map(m=>[(mode==='print'?'ปริ้นท์ ':'เคลือบตัด ')+m[1],Number(m[2])]))].filter(v=>v[1]!=null);
      const label=document.createElement('label');label.textContent='เลือกรูปแบบสินค้า';
      const select=document.createElement('select');
      for(const [name,amount] of choices){const o=document.createElement('option');o.value=String(amount);o.textContent=name;select.append(o);}
      const output=document.createElement('output');output.setAttribute('aria-live','polite');
      const refresh=()=>{output.textContent='ราคาตัวเลือก: '+select.value+' บาท';};
      select.onchange=refresh;refresh();label.append(select);info.append(label,output);
    }
    const hint=document.createElement('p');hint.className='product-price-hint';hint.textContent='สนใจสินค้านี้? สอบถามตัวเลือกและราคากับทางร้านได้เลย';
    const contact=document.createElement('a');contact.className='btn';contact.href='/contact?product='+encodeURIComponent(item.slug);contact.textContent='ติดต่อร้าน';
    info.append(hint,contact);layout.append(gallery,info);
    const noticeNode=app.querySelector('.notice');noticeNode.textContent='แคตตาล็อกสินค้า · สอบถามและสั่งซื้อกับทางร้านโดยตรง';
    app.replaceChildren(noticeNode,layout);
  }
}

;

if(!path.startsWith('/admin')){
const search=document.createElement('form');search.className='shopsearch';search.action='/products';search.innerHTML='<input name="q" aria-label="ค้นหาสินค้า" placeholder="ค้นหาสื่อ / รหัสสินค้า"><button aria-label="ค้นหา">ค้นหา</button>';headEl.insertBefore(search,headEl.querySelector('nav'));
const icons=['⌂','กขค','ABC','中文','▦','123','✚','☆','×','✦'],colors=['#ffe1ed','#fff0cb','#dcefff','#e8ddff','#ffe0eb','#fff1c5','#dff2df'];
function tiles(){const d=document.createElement('div');d.className='shopcats';cats.forEach((c,i)=>{const a=document.createElement('a');a.href='/products?category='+encodeURIComponent(c);const originalIndex=fallbackCategories.indexOf(c);a.style.background=colors[(originalIndex<0?i:originalIndex)%colors.length];const g=document.createElement('span');g.className='catglyph';g.dataset.icon=String(originalIndex);g.textContent=icons[originalIndex]||'✦';a.append(g,document.createTextNode(categoryLabel(c)));d.append(a)});return d}
if(path==='/'||path==='/categories'){const grid=[...app.querySelectorAll('.grid')].find(g=>g.querySelector('a.card'));if(grid)grid.replaceWith(tiles());if(path==='/categories'){const h=app.querySelector('h1');h.className='hero';h.textContent='หมวดหมู่สินค้า · เลือกดูสื่อตามประเภท'}app.querySelectorAll('h2').forEach(h=>h.classList.add('shopheading'))}
if(path==='/products'){const q=document.querySelector('#q');q.value=new URLSearchParams(location.search).get('q')||'';q.dispatchEvent(new Event('input'));const sort=document.createElement('select');sort.setAttribute('aria-label','เรียงราคา');sort.innerHTML='<option value="">เรียงตามรายการ</option><option value="asc">ราคาต่ำไปสูง</option><option value="desc">ราคาสูงไปต่ำ</option>';document.querySelector('.filters').append(sort);sort.onchange=()=>{const grid=document.querySelector('#results .grid');if(!grid)return;const nodes=[...grid.children];nodes.sort((a,b)=>{const pa=ps.find(p=>a.querySelector('a.btn')?.getAttribute('href')==='/products/'+p[0]),pb=ps.find(p=>b.querySelector('a.btn')?.getAttribute('href')==='/products/'+p[0]);if(!sort.value)return ps.indexOf(pa)-ps.indexOf(pb);if(pa?.[3]==null&&pb?.[3]==null)return 0;if(pa?.[3]==null)return 1;if(pb?.[3]==null)return -1;return (pa[3]-pb[3])*(sort.value==='asc'?1:-1)});grid.append(...nodes)};document.querySelector('#cat').addEventListener('change',()=>sort.onchange());q.addEventListener('input',()=>sort.onchange())}
if(path.startsWith('/products/')){const crumb=document.createElement('div');crumb.className='shopcrumb';crumb.innerHTML='<a href="/">หน้าแรก</a> › <a href="/products">สินค้า</a> › รายละเอียด';app.prepend(crumb)}
}

;

if(!path.startsWith('/admin')){
document.querySelectorAll('.shopcats .catglyph').forEach(icon=>{const i=Number(icon.dataset.icon);icon.setAttribute('aria-hidden','true');if(i<0){icon.classList.add('mm-new-cat-icon');return}icon.textContent='';icon.style.backgroundPosition=((i%5)*25)+'% '+(i<5?'0%':'100%')});
if(path==='/'){
const banner=document.createElement('section');banner.className='store-art-banner';
const image=document.createElement('img');const customHome=shopBanner('home');image.src=customHome||'/images/mmcute-hero.webp';image.alt=customHome?'แบนเนอร์ MMcute-studio':'MMcute-studio สื่อการสอนสุดน่ารัก เติมสีสันให้ห้องเรียน';if(customHome)image.classList.add('mm-custom-home');image.width=1774;image.height=887;image.setAttribute('fetchpriority','high');banner.append(image);
const intro=document.createElement('div');intro.className='home-banner-intro';
intro.innerHTML='<div><h1>สื่อการสอนจาก MMcute-studio</h1><p>เลือกดูสื่อพร้อมใช้ แล้วทักร้านเมื่อเจอแบบที่ชอบ</p></div><a href="/products" class="home-banner-button">ดูสินค้าทั้งหมด <span aria-hidden="true">→</span></a>';
banner.append(intro);
const previous=app.querySelector('.homefeature')||app.querySelector('.hero');
if(previous)previous.replaceWith(banner);else app.querySelector('.notice')?.after(banner);
app.querySelector('.homecontrols')?.remove();
}
}

;

if(!path.startsWith('/admin')){
  const tabs=[
    ['/', 'หน้าแรก', '<path class="nav-home-shape" d="M3 10.5 12 3l9 7.5h-2V21h-5v-6h-4v6H5V10.5Z"/>', path==='/'],
    ['/categories', 'หมวดหมู่', '<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>', path==='/categories'],
    ['/products', 'ค้นหา', '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.3 15.3 5.2 5.2"/>', path==='/products'||path.startsWith('/products/')],
    ['/contact', 'ติดต่อเรา', '<path d="M20 11.5a7.75 7.75 0 0 1-7.75 7.75c-1.27 0-2.46-.3-3.51-.83l-4.49 1.4 1.18-4.38a7.75 7.75 0 1 1 14.57-3.94Z"/><path d="M9 11.6h.01m3.25 0h.01m3.25 0h.01" stroke-width="2.3"/>', path==='/contact'||path==='/how-to-order']
  ];
  const mobileNav=document.createElement('nav');
  mobileNav.className='shopbottom';
  mobileNav.setAttribute('aria-label','เมนูด้านล่าง');
  mobileNav.innerHTML=tabs.map(([href,label,icon,active])=>
    '<a href="'+href+'"'+(active?' aria-current="page"':'')+'><span class="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false">'+icon+'</svg></span><span class="nav-label">'+label+'</span></a>'
  ).join('');
  document.body.append(mobileNav);
}

 }catch(error){
 const main=document.querySelector('#app');
 main.replaceChildren();
 const title=document.createElement('h1'),note=document.createElement('p'),retry=document.createElement('button');
 title.textContent='โหลดแคตตาล็อกไม่สำเร็จ';note.textContent='กรุณาลองอีกครั้ง';retry.textContent='ลองใหม่';
 retry.onclick=()=>location.reload();main.append(title,note,retry);
 }
}
