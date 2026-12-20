import {build} from 'esbuild';
import {mkdir,copyFile,cp,rm} from 'node:fs/promises';
await rm('dist',{recursive:true,force:true});await mkdir('dist/assets',{recursive:true});
await Promise.all(['index.html','style.css'].map(file=>copyFile(file,'dist/'+file)));
await cp('images','dist/images',{recursive:true});
// Free on-device Thai/English text reading for the product form, served from our own site.
await mkdir('dist/assets/ocr/lang',{recursive:true});
await Promise.all([['node_modules/tesseract.js/dist/tesseract.min.js','tesseract.min.js'],['node_modules/tesseract.js/dist/worker.min.js','worker.min.js'],['node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js','tesseract-core-lstm.wasm.js'],['node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js','tesseract-core-simd-lstm.wasm.js'],['node_modules/@tesseract.js-data/tha/4.0.0/tha.traineddata.gz','lang/tha.traineddata.gz'],['node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz','lang/eng.traineddata.gz']].map(([from,to])=>copyFile(from,'dist/assets/ocr/'+to)));
await build({entryPoints:['app.js'],bundle:true,format:'esm',outfile:'dist/assets/app.js',minify:true});
