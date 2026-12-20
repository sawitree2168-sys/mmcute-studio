const iconPaths={
 home:'<path d="M3 11l9-8 9 8v9h-6v-6H9v6H3z"/>',
 box:'<path d="m3 7 9-4 9 4v10l-9 4-9-4V7Zm0 0 9 4 9-4m-9 4v10"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 image:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1.5"/><path d="m4 17 5-5 4 4 3-3 5 5"/>',
 people:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m2 4a4 4 0 0 1 3 4"/>',
 book:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6m-6 4h6m-6 4h4"/>',
 check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
 archive:'<rect x="4" y="6" width="16" height="3" rx="1"/><path d="M6 9v10h12V9m-8 4h4"/>'
};
const icon=kind=>'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+iconPaths[kind]+'</svg>';
const make=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
const stat=(label,value,type,tone)=>{
 const article=make('article');article.className='mm-stat '+tone;
 const symbol=make('span');symbol.className='mm-stat-icon';symbol.innerHTML=icon(type);
 const content=make('div');content.append(make('p',label),make('strong',String(value)));article.append(symbol,content);
 return article;
};
export const dashLinks=[
 ['dashboard','ภาพรวม','home'],['products','สินค้า','box'],['categories','หมวดสินค้า','grid'],['banners','แบนเนอร์','image'],['team','ผู้ช่วยร้าน','people'],['help','วิธีใช้งาน','book']
];
export function drawDashboard(root,{records=null,categories=null,owner=true,go=null}={}){
 const preview=!go;
 const loaded=Array.isArray(records)&&Array.isArray(categories);
 const num=(n)=>loaded?n:'—';
 const safeRecords=records??[],safeCategories=categories??[];
 const active=safeRecords.filter(row=>!row.archived);
 const archived=safeRecords.filter(row=>row.archived).length;
 root.replaceChildren();root.classList.add('mm-dashboard');
 const hero=make('section');hero.className='mm-dash-hero';
 const copy=make('div');
 const chip=make('span',preview?'ตัวอย่างหน้าจอ · ยังไม่เชื่อมข้อมูล':'แคตตาล็อก MMcute-studio');chip.className='mm-dash-chip';
 copy.append(chip,make(preview?'h1':'h2','ภาพรวมหลังร้าน'),make('p',preview?'ดูโครงหน้าจอก่อนเปิดบัญชีเจ้าของร้าน':(loaded?'ดูสินค้าและสถานะร้าน แล้วไปยังงานที่ต้องการได้ทันที':'กำลังเชื่อมข้อมูลแคตตาล็อก')));
 const art=make('div');art.className='mm-dash-art';art.setAttribute('aria-hidden','true');hero.append(copy,art);
 const statGrid=make('div');statGrid.className='mm-stat-grid';
 statGrid.append(stat('สินค้าทั้งหมด',num(safeRecords.length),'box','rose'),stat('แสดงหน้าร้าน',num(active.length),'check','mint'),stat('หมวดที่แสดง',num(safeCategories.filter(x=>x.visible).length),'grid','lilac'),stat('เก็บถาวร',num(archived),'archive','gold'));
 const columns=make('div');columns.className='mm-dash-columns';
 const chart=make('section');chart.className='mm-dash-card';
 chart.append(make('h3','สินค้าแยกตามหมวดหลัก'));
 const counts=safeCategories.map(c=>({name:c.label,n:active.filter(r=>r.category===c.key).length})).filter(c=>c.n>0).sort((a,b)=>b.n-a.n).slice(0,5);
 if(!counts.length){
   const empty=make('p',loaded?'ยังไม่มีสินค้าในหมวดที่จะแสดง':'ยังไม่เชื่อมข้อมูลสินค้า กราฟจะแสดงเมื่อมีข้อมูลจริง');empty.className='mm-dash-empty';chart.append(empty);
 }else{
   const max=Math.max(...counts.map(c=>c.n));
   for(const {name,n} of counts){
    const row=make('div');row.className='mm-chart-row';const label=make('div');label.className='mm-chart-label';label.append(make('span',name),make('strong',String(n)));
    const rail=make('div');rail.className='mm-chart-rail';rail.setAttribute('aria-hidden','true');const bar=make('div');bar.style.width=Math.round(n/max*100)+'%';rail.append(bar);row.append(label,rail);chart.append(row)
   }
 }
 const shortcuts=make('section');shortcuts.className='mm-dash-card';shortcuts.append(make('h3','ทางลัดหลังร้าน'));
 const grids=make('div');grids.className='mm-shortcuts';
 const allowed=dashLinks.filter(([key])=>key!=='dashboard'&&(owner||['products','help'].includes(key)));
 const status=make('p');status.setAttribute('role','status');status.className='mm-dash-tip';
 for(const [key,label,type] of allowed){
   const b=make('button');b.type='button';b.innerHTML=icon(type);b.append(make('span',label));
   b.onclick=()=>preview?status.textContent='เมนู'+label+'เปิดใช้ได้หลังจากเชื่อมบัญชีของร้าน':go(key);
   grids.append(b);
 }
 shortcuts.append(grids,status);columns.append(chart,shortcuts);
 const products=make('section');products.className='mm-dash-card mm-dash-products';products.append(make('h3','สินค้าในแคตตาล็อก'));
 if(!active.length){const t=make('p',loaded?'ยังไม่มีสินค้าที่แสดงบนหน้าร้าน':'ยังไม่เชื่อมข้อมูล จึงไม่แสดงรายการตัวอย่างแทนสินค้าจริง');t.className='mm-dash-empty';products.append(t)}
 for(const row of active.slice(0,4)){
   const item=make('div');item.className='mm-dash-product';item.append(make('strong',row.code),make('span',row.title));products.append(item)
 }
 root.append(hero,statGrid,columns,products);
}
