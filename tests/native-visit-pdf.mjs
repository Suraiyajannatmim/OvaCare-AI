import assert from 'node:assert/strict';
import http from 'node:http';
import {chromium} from 'playwright';
import {build} from '../mobile/node_modules/esbuild/lib/main.js';
const module=(await build({entryPoints:[new URL('../mobile/visit-pdf.mjs',import.meta.url).pathname],
 bundle:true,format:'esm',write:false,loader:{'.woff2':'dataurl'}})).outputFiles[0].text;
const server=http.createServer((req,res)=>{
 if(req.url==='/pdf.js'){res.writeHead(200,{'content-type':'application/javascript'}).end(module);return}
 res.writeHead(200,{'content-type':'text/html; charset=utf-8'}).end(
  '<!doctype html><meta charset="utf-8"><article><h1>Doctor Visit Summary · চিকিৎসকের জন্য সারাংশ</h1><section><h2>ফলাফল / Results</h2><p>হিমোগ্লোবিন 12 g/dL</p></section></article>');
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?
 {executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}: {})});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.goto('http://127.0.0.1:'+server.address().port);
 for(const count of [0,130]){
  const base64=await page.evaluate(async count=>{
   const {renderVisitPdf}=await import('/pdf.js');
   for(let index=0;index<count;index++){
    const element=document.createElement('p');element.textContent='নমুনা ফলাফল / Synthetic measurement '+index;
    document.querySelector('section').append(element);
   }
   return renderVisitPdf(document.querySelector('article'));
  }, count);
  const pdf=Buffer.from(base64,'base64').toString('latin1');
  assert.match(pdf,/^%PDF-/);
  assert.match(pdf,/startxref/);
  const geometry=pdf.match(/\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]/);
  assert.ok(geometry,'expected a PDF page size');
  assert.ok(Math.abs(Number(geometry[1])-595.28)<0.1 && Math.abs(Number(geometry[2])-841.89)<0.1,'expected A4 dimensions');
  assert.match(pdf,/\/Subtype \/Image/);
  const pages=(pdf.match(/\/Type\s*\/Page\b/g)||[]).length;
  assert.ok(count===0?pages===1:pages>1);
 }
 console.log('PASS: bilingual native PDF generation produces A4, including a multipage summary.');
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
