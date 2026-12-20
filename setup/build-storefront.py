from pathlib import Path
import json,re
p=Path('storefront-source.html')
source=p.read_text()
scripts=re.findall(r'<script>([\s\S]*?)</script>',source)
assert len(scripts)==6
first=scripts[0]
old=re.search(r'const catalog=(\[.*?\]);',first).group(1)
catalog=json.loads(old)
assert len(catalog)==63 and sum(len(r['images']) for r in catalog)==71
seed=json.dumps(catalog,ensure_ascii=False)
Path('setup/catalog-seed.sql').write_text("begin;\ninsert into public.mmcute_products (slug,code,title,category,description,pages,price,\"print\",lam,note,images)\nselect slug,code,title,category,description,pages,price,\"print\",lam,note,images from jsonb_populate_recordset(null::public.mmcute_products, $mmcute$"+seed+"$mmcute$::jsonb)\non conflict (slug) do nothing;\ncommit;\n")
first=first.replace('const catalog='+old+';', 'const catalog=liveCatalog?await loadCatalog():'+old+';')
first=first.replace("'+item.images[0]+'","'+safeText(item.images[0])+'")
retail='\n;\n'.join([first,*scripts[2:]])
preamble="""import {configured,liveCatalog,projectUrl,publishableKey,table,categories,safePhoto} from './config.mjs';
async function loadCatalog(){
 if(!configured)throw Error('Missing storefront database configuration');
 const all=[];
 for(let offset=0;;offset+=200){
   const query=new URLSearchParams({select:'slug,code,title,category,description,pages,price,print,lam,note,images',order:'code.asc',offset:String(offset),limit:'200',archived:'eq.false'});
   const response=await fetch(projectUrl+'/rest/v1/'+table+'?'+query,{headers:{apikey:publishableKey},cache:'no-store',signal:AbortSignal.timeout(8500)});
   if(!response.ok)throw Error('Catalog is unavailable');
   const page=await response.json();
   if(!Array.isArray(page)||page.some(x=>typeof x.title!=='string'||!categories.includes(x.category)||!/^([a-z]{1,5})-[0-9]{3,6}$/.test(x.slug)||!/^([A-Z]{1,5})_[0-9]{3,6}$/.test(x.code)||!Array.isArray(x.images)||!x.images.length||x.images.some(src=>!safePhoto(src))))throw Error('Catalog returned invalid data');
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
"""
post="""\n }catch(error){
 const main=document.querySelector('#app');
 main.replaceChildren();
 const title=document.createElement('h1'),note=document.createElement('p'),retry=document.createElement('button');
 title.textContent='โหลดแคตตาล็อกไม่สำเร็จ';note.textContent='กรุณาลองอีกครั้ง';retry.textContent='ลองใหม่';
 retry.onclick=()=>location.reload();main.append(title,note,retry);
 }
}
"""
# Strip the old demo-only admin route. All /admin routes are gated by the new module.
Path('mmcute/storefront.mjs').write_text(preamble+retail+post)
html=re.sub(r'<script>[\s\S]*?</script>','',source)
html=html.replace('</title>','</title><link rel="stylesheet" href="/mmcute/admin.css">',1)
html+='\n<script type="module" src="/mmcute/storefront.mjs"></script>\n'
Path('index.html').write_text(html)
