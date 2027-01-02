/* R06 · Conversión comercial. Solo entorno de prueba; red externa bloqueada. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base='http://127.0.0.1:8080/yakar-web/';
const out=path.join(process.env.RUNNER_TEMP||require('node:os').tmpdir(),'yakar-r06');
const families=[
 ['linea-senalizacion','senalizacion-visibilidad','Señalización y visibilidad'],
 ['linea-uniformes','textil-industrial','Uniformes y textil industrial'],
 ['linea-herramientas','ferreteria-industrial','Suministros industriales'],
 ['linea-equipamiento','equipamiento-industrial','Equipamiento industrial'],
 ['linea-almacenamiento','almacenamiento-logistica','Almacenamiento y logística'],
 ['linea-izaje','izaje-sujecion','Izaje y sujeción']
];
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true});const evidence=[];
 try {
  for(const width of [320,390,768,1024,1440]){
   const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
   const external=[],errors=[],bad=[];
   await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8080/')?r.continue():(external.push(r.request().url()),r.abort()));
   const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)bad.push(r.url()+':'+r.status())});
   await page.goto(base,{waitUntil:'load'});
   assert.equal(await page.locator('.buyer-confidence,#buyer-confidence-title,.buyer-review-grid,.buyer-review-note').count(),0);
   assert.equal(await page.locator('.cover-copy .buyer-materials').count(),0);
   const action=page.locator('.cover-copy .actions a');
   assert.equal(await action.count(),2);
   assert.match(await action.first().innerText(),/Solicitar cotización/);
   assert.equal(await action.first().getAttribute('href'),'#request-start');
   assert.equal(await action.nth(1).getAttribute('href'),'#soluciones');
   assert.equal(await action.nth(1).innerText(),'Ver productos');
   assert((await action.first().boundingBox()).height>=44);
   assert((await action.nth(1).boundingBox()).height>=44);
   const order=await page.locator('main > section').evaluateAll(es=>es.map(e=>e.id).filter(Boolean));
   assert.deepEqual(order,['soluciones','requerimiento','metodo','perspectiva']);
   assert.equal(await page.locator('#brochure .buyer-materials a[href="comparar-ofertas.html"]').count(),1);
   assert.equal(await page.locator('#brochure .buyer-materials a[download]').count(),1);
   assert.equal(await page.locator('#brochure .r03-trust-check a[href="integridad.html"]').count(),1);
   assert.equal(await page.locator('#request-form-intro a[data-rfq-email]').count(),1);
   assert.equal(await page.locator('.cover-copy a[href^="mailto:"]').count(),1);
   assert.equal(await page.locator('.cover-copy a[href^="https://wa.me/"]').count(),1);
   assert.match(await page.locator('label[for="need"]').innerText(),/Qué productos deseas cotizar/);
   assert.match(await page.locator('#request-delivery-options summary').innerText(),/Empresa, cantidades, destino y fechas/);
   assert.equal(await page.locator('.r04-family-photo').count(),6);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
   await page.screenshot({path:path.join(out,width+'_portada.png')});
   await page.locator('#brochure').screenshot({path:path.join(out,width+'_comercial.png')});
   await action.first().click();
   assert.equal(new URL(page.url()).hash,'#request-start');
   await page.locator('#request-start').screenshot({path:path.join(out,width+'_cotizacion.png')});
   for(const [id,slug,family] of families){
    await page.goto(base);
    const quote=page.locator('#'+id+' a[data-request-family]');
    assert.match(await quote.innerText(),/^Cotizar /);
    await quote.click();
    assert.equal(await page.locator('#family').inputValue(),family,id+' CTA');
    await page.goto(base+slug+'.html');
    const primary=page.locator('main a.cta').first();
    assert.match(await primary.innerText(),/^Cotizar /);
    assert.ok((await primary.boundingBox()).height>=44);
    const direct=await primary.evaluate(e=>{const r=e.getBoundingClientRect();const h=document.querySelector('main h1').getBoundingClientRect();const q=document.querySelector('.guide-quick')?.getBoundingClientRect();return {afterTitle:r.y>=h.y+h.height-1,beforeChecklist:!q||r.y+r.height<=q.y+1}});
    assert(direct.afterTitle&&direct.beforeChecklist,slug+' quote order');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
    if(slug==='senalizacion-visibilidad')await page.screenshot({path:path.join(out,width+'_ficha.png')});
    await primary.click();
    // Defer scripts initialize the form after cross-document navigation. Require loaded document before asserting exact family.
    await page.waitForLoadState('load');
    assert.equal(new URL(page.url()).hash,'#request-start');
    assert.equal(await page.locator('#family').inputValue(),family,slug+' direct quote');
   }
   await page.locator('#route-help').check();
   await page.locator('#need').fill('PRUEBA LOCAL R06 NO ENVIAR');
   await page.locator('#contact').fill('Prueba local');
   await page.locator('#email').fill('prueba@example.invalid');
   await page.locator('#request-form button[type=submit]').click();
   await page.locator('#summary-local').waitFor({state:'visible'});
   assert.match(await page.locator('#summary-local').inputValue(),/PRUEBA LOCAL R06/);
   assert.match(await page.locator('.local-review .notice').first().innerText(),/aún no enviado/);
   assert.equal(await page.locator('#request-step').innerText(),'PASO 2 DE 2');
   assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);assert.deepEqual(external,[]);
   evidence.push({width,sections:order,cards:6,detailQuotes:6,summary:'local no enviado',external:0});
   console.log('PASS R06',width,'bloque retirado / 2 CTA portada / comparador secundario / cotización antes editorial / 6 CTA familia / 6 fichas preseleccionadas / resumen sin envío / red bloqueada');
   await ctx.close();
  }
  fs.writeFileSync(path.join(out,'commercial-results.json'),JSON.stringify(evidence,null,2));
  console.log('PASS R06: cinco anchos, 30 CTA catálogo, 30 CTA ficha y cinco resúmenes locales.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
