import {build} from 'esbuild';
import {mkdir,copyFile,cp,rm} from 'node:fs/promises';
await rm('dist',{recursive:true,force:true});await mkdir('dist/assets',{recursive:true});
await Promise.all(['index.html','style.css'].map(file=>copyFile(file,'dist/'+file)));
await cp('images','dist/images',{recursive:true});
await build({entryPoints:['app.js'],bundle:true,format:'esm',outfile:'dist/assets/app.js',minify:true});
