/* R07-DOC: four actual local PDF downloads per viewport, no external traffic. */
const {chromium}=require('playwright'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const base='http://127.0.0.1:8080/yakar-web/';
const out=path.join(process.env.RUNNER_TEMP||require('node:os').tmpdir(),'yakar-r07-doc');
fs.mkdirSync(out,{recursive:true});
const files=[
 ['yakar-brochure-movil.pdf','Descargar brochure móvil'],
 ['yakar-brochure-a4.pdf','Descargar brochure A4'],
 ['yakar-catalogo-comercial.pdf','Descargar catálogo comercial'],
 ['yakar-carta-presentacion.pdf','Descargar carta de presentación']
];
const widths=[320,390,768,1024,1440], results=[];
const digest=buffer=>crypto.createHash('sha256').update(buffer).digest('hex');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  for(const width of widths){
   const context=await browser.newContext({viewport:{width,height:900},acceptDownloads:true,reducedMotion:'reduce'});
   const errors=[],bad=[],external=[];
   await context.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8080/')?r.continue():(external.push(r.request().url()),r.abort()));
   const page=await context.newPage();
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.status()>=400)bad.push(r.url()+':'+r.status())});
   await page.goto(base,{waitUntil:'load'});
   const section=page.locator('#brochure');
   assert.equal(await section.locator('h3').innerText(),'Documentos comerciales de YAKAR');
   assert.equal(await section.locator('ul li a[download]').count(),4);
   assert.match(await section.innerText(),/PDF · Una página para correo o impresión/);
   assert.match(await section.innerText(),/Cuatro páginas/);
   assert.match(await section.innerText(),/Presentación institucional para Compras/);
   assert.equal(await page.locator('a[href="#brochure"]').first().innerText(),'Documentos');
   assert.equal(await section.locator('[data-brochure-format]').count(),2);
   assert.equal(await section.locator('[data-brochure-format="mobile"]').count(),1);
   assert.equal(await section.locator('[data-brochure-format="a4"]').count(),1);
   await section.scrollIntoViewIfNeeded();
   const links=section.locator('ul li a');
   const boxes=await links.evaluateAll(xs=>xs.map(x=>{const r=x.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}));
   for(const b of boxes){assert(b.w>44&&b.h>=44);assert(b.x>=-1&&b.x+b.w<=width+1);}
   for(let i=0;i<boxes.length;i++)for(let j=0;j<i;j++){const a=boxes[i],b=boxes[j];assert(!(a.x<b.x+b.w-1&&b.x<a.x+a.w-1&&a.y<b.y+b.h-1&&b.y<a.y+a.h-1),'overlap');}
   await section.screenshot({path:path.join(out,width+'_documentos.png')});
   const downloads=[];
   for(const [file,label] of files){
    const href='documentos/'+file, link=section.locator('a[href="'+href+'"]');
    assert.equal(await link.count(),1);assert.match(await link.innerText(),new RegExp(label));
    const expected=fs.readFileSync(path.join(__dirname,'..',href));
    assert.equal(expected.subarray(0,5).toString(),'%PDF-');
    const response=await context.request.get(base+href);
    assert.equal(response.status(),200);assert.match(response.headers()['content-type'],/application\/pdf/i);
    assert.equal(digest(await response.body()),digest(expected));
    const downloadEvent=page.waitForEvent('download');await link.click();const d=await downloadEvent;
    assert.equal(d.suggestedFilename(),file);assert.equal(await d.failure(),null);
    assert.equal(digest(fs.readFileSync(await d.path())),digest(expected));
    downloads.push({name:file,bytes:expected.length,sha256:digest(expected),http:200,download:true});
   }
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),true);
   assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);assert.deepEqual(external,[]);
   console.log('PASS R07-DOC',width,'4 descargas reales locales; MIME, hash, nombre, enlace, sin red externa ni desbordamiento');
   results.push({width,downloads,external:0});
   await context.close();
  }
  fs.writeFileSync(path.join(out,'resultados.json'),JSON.stringify(results,null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
