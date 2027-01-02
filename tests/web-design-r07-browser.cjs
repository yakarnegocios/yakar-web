/* R07 candidate: catalog positioning + legacy reachability, isolated localhost */
const {chromium}=require('playwright'), assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base='http://127.0.0.1:8080/yakar-web/';
const out=path.join(process.env.RUNNER_TEMP||require('node:os').tmpdir(),'yakar-r07');
fs.mkdirSync(out,{recursive:true});
const widths=[320,390,768,1024,1440];
const forbidden=/\bEPP\b|equipos de protecci[oó]n personal|seguridad y protecci[oó]n/i;
(async()=>{
 const browser=await chromium.launch({headless:true});
 const results=[];
 try{
 for(const width of widths){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
  const errors=[],bad=[],external=[];
  await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8080/')?r.continue():(external.push(r.request().url()),r.abort()));
  const page=await ctx.newPage();
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)bad.push(r.url()+':'+r.status())});
  await page.goto(base,{waitUntil:'load'});
  assert.equal(await page.locator('.solution-card-v5').count(),6);
  assert.equal(await page.locator('#linea-seguridad').count(),0);
  assert.doesNotMatch(await page.locator('body').innerText(),forbidden);
  assert.doesNotMatch(await page.locator('#family').innerText(),forbidden);
  assert.doesNotMatch(await page.locator('meta[name=description]').getAttribute('content'),forbidden);
  assert.match(await page.locator('#linea-almacenamiento').innerText(),/Estanterías.*embalaje/s);
  assert.match(await page.locator('#linea-izaje').innerText(),/Eslingas, grilletes, tecles, cadenas y accesorios/i);
  assert.match(await page.locator('#linea-izaje figcaption').innerText(),/Imagen referencial generada con IA/);
  assert.match(await page.locator('#linea-uniformes').innerText(),/Uniformes corporativos/);
  assert.equal(await page.locator('#family option').filter({hasText:'Limpieza e higiene institucional'}).count(),1);
  const q=page.locator('#catalog-query');
  const tests=[['estanterías','#linea-almacenamiento'],['embalaje','#linea-almacenamiento'],['grilletes','#linea-izaje'],['abrasivos','#linea-herramientas'],['compresores','#linea-equipamiento'],['uniformes','#linea-uniformes'],['tachones','#linea-senalizacion'],['pinturas especiales','#linea-senalizacion'],['detergentes','#lineas-complementarias'],['papel toalla','#lineas-complementarias']];
  for(const [term,target] of tests){await q.fill(term);assert(await page.locator(target).isVisible(),term);}
  await q.fill('EPP');assert.equal(await page.locator('.solution-card-v5:visible').count(),0);assert(await page.locator('#catalog-empty').isVisible());
  assert.equal(await page.locator('#lineas-complementarias').isVisible(),false);
  await page.locator('#catalog-empty a').click();
  assert.equal(await page.locator('#family').inputValue(),'Varias líneas u otros productos');
  await page.goto(base,{waitUntil:'load'});
  for(const [id,slug,family] of [
  ['linea-almacenamiento','almacenamiento-logistica','Almacenamiento y logística'],
  ['linea-izaje','izaje-sujecion','Izaje y sujeción']]){
   await page.locator('#'+id).scrollIntoViewIfNeeded();await page.locator('#'+id+' img').evaluate(x=>x.decode());
   await page.locator('#'+id).screenshot({path:path.join(out,width+'_'+id+'.png')});
   await page.locator('#'+id+' a[data-request-family]').click();
   assert.equal(await page.locator('#family').inputValue(),family);
   await page.goto(base+slug+'.html',{waitUntil:'load'});
   assert.doesNotMatch(await page.locator('body').innerText(),forbidden);
   await page.screenshot({path:path.join(out,width+'_'+slug+'.png'),fullPage:true});
   await page.locator('main a.cta').first().click();await page.waitForLoadState('load');
   assert.equal(await page.locator('#family').inputValue(),family);
   await page.goto(base,{waitUntil:'load'});
  }
  await page.locator('#lineas-complementarias').screenshot({path:path.join(out,width+'_complementos.png')});
  await page.goto(base+'seguridad-industrial.html',{waitUntil:'load'});
  assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex,follow');
  assert.doesNotMatch(await page.locator('body').innerText(),forbidden);
  assert.equal(await page.locator('h1').innerText(),'Otros requerimientos');
  await page.locator('main a.cta').click();await page.waitForLoadState('load');
  assert.equal(await page.locator('#family').inputValue(),'Varias líneas u otros productos');
  await page.goto(base+'?linea=seguridad-industrial#request-start',{waitUntil:'load'});
  assert.equal(await page.locator('#family').inputValue(),'Varias líneas u otros productos');
  await page.locator('#family').selectOption('Limpieza e higiene institucional');
  assert.match(await page.locator('#need-hint').innerText(),/detergente/i);
  await page.locator('#route-defined').check();await page.locator('#need').fill('PRUEBA LOCAL R07: detergente NO ENVIAR');await page.locator('#contact').fill('Prueba local');await page.locator('#email').fill('prueba@example.invalid');await page.locator('#request-form button[type=submit]').click();
  await page.locator('#summary-local').waitFor({state:'visible'});
  assert.match(await page.locator('#summary-local').inputValue(),/PRUEBA LOCAL R07/);
  assert.match(await page.locator('.local-review .notice').first().innerText(),/aún no enviado/);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
  assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);assert.deepEqual(external,[]);
  results.push({width,cards:6,searches:tests.length,legacy:'noindex, generic quote',epp:'no result',izaje:'accesorios bajo pedido',quote:'local no enviado',external:0});console.log('PASS R07',width,'6 familias / 10 búsquedas / EPP no oferta / izaje / almacenamiento+izaje CTA / legado / higiene / resumen local / cero red externa');
  await ctx.close();
 }
 fs.writeFileSync(path.join(out,'r07-results.json'),JSON.stringify(results,null,2));
 }finally {await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
