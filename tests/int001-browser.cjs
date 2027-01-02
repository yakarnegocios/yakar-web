// Ejecutar con Playwright y Chromium instalados. Solo laboratorio localhost.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const base='http://127.0.0.1:8080/yakar-web/';
const output=path.resolve(process.env.RUNNER_TEMP||require('node:os').tmpdir(),'yakar-int001-navegador');fs.mkdirSync(output,{recursive:true});
(async()=>{
const browser=await chromium.launch({headless:true});
const routes=['','almacenamiento-logistica.html','textil-industrial.html','ferreteria-industrial.html','equipamiento-industrial.html','senalizacion-visibilidad.html','izaje-sujecion.html','comparar-ofertas.html','metodo.html','integridad.html','privacidad.html','reclamaciones.html','perspectiva/','perspectiva/2026-11-01.html','perspectiva/2026-11-08.html','perspectiva/2026-11-15.html','perspectiva/2026-12-15.html'];
const results=[];
const consentSource=fs.readFileSync(path.join(__dirname,'../js/analytics-consent.js'),'utf8');
const style=consentSource.match(/style\.textContent\s*=\s*`([\s\S]*?)`;/)?.[1];
const markup=consentSource.match(/banner\.innerHTML\s*=\s*'([^']+)';/)?.[1];
assert(style&&markup,'fixture drift: source markup not matched');

for(const width of [320,390,768,1024,1440]){
 const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
 // block any external traffic including analytics/contact links
 await context.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8080/')?r.continue():r.abort());
 const page=await context.newPage();
 for(const route of routes){
  await page.goto(base+route,{waitUntil:'domcontentloaded'});
  const state=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,h1:document.querySelectorAll('h1').length}));
  assert(state.scroll<=state.width+1,JSON.stringify({width,route,state}));
  assert.equal(state.h1,1);
  await page.screenshot({path:path.join(output,width+'_'+(route||'inicio').replaceAll('/','_')+'.png'),fullPage:true});
  results.push({width,route:route||'inicio',...state}); console.log('OK',width,route||'inicio');
 }
 await page.goto(base);
 // Reproducir exclusivamente el DOM/CSS del aviso: sin GA, sin cookies, sin datos.
 const consent=await page.evaluate(({style,markup})=>{
  const main=document.querySelector('main');
  if(document.querySelector('.yakar-measurement'))throw Error('Unexpected real banner');
  const before=main.getBoundingClientRect().top;
  const sheet=document.createElement('style');sheet.textContent=style;document.head.append(sheet);
  const banner=document.createElement('section');banner.className='yakar-measurement';banner.setAttribute('aria-labelledby','measurement-title');banner.innerHTML=markup;main.before(banner);
  const primary=document.querySelector('.cover-copy .actions .btn').getBoundingClientRect();
  const rect=banner.getBoundingClientRect();
  const intersects=rect.left<primary.right&&rect.right>primary.left&&rect.top<primary.bottom&&rect.bottom>primary.top;
  const after=main.getBoundingClientRect().top;
  const position=getComputedStyle(banner).position;
  const overflow=document.documentElement.scrollWidth>document.documentElement.clientWidth+1;
  return {before,after,position,intersects,overflow};
 },{style,markup});
 if(width>=901){
   assert.equal(consent.position,'fixed');assert(Math.abs(consent.before-consent.after)<=1);
   assert.equal(consent.intersects,false);
 }
 assert.equal(consent.overflow,false);
 await page.locator('.yakar-measurement [data-reject]').focus();
 assert.equal(await page.locator('.yakar-measurement [data-reject]').evaluate(e=>e===document.activeElement),true);
 await page.locator('.yakar-measurement').screenshot({path:path.join(output,width+'_consent_fixture.png')});
 await page.locator('.yakar-measurement').evaluate(b=>b.hidden=true);
 assert.equal(await page.locator('.yakar-measurement').isVisible(),false);
 results.push({width,route:'fixture-consent',...consent});
 await page.locator('#catalog-query').fill('uniformes');
 await page.locator('#linea-uniformes').waitFor({state:'visible'});
 assert.equal(await page.locator('#linea-izaje').isVisible(),false);
 await page.locator('#catalog-query').fill('impresoras');
 assert.equal(await page.locator('#lineas-complementarias').isVisible(),true);
 assert.equal(await page.locator('.complement-grid li:visible').count(),1);
 assert.equal(await page.locator('#catalog-empty').isVisible(),false);
 await page.locator('#catalog-query').fill('zzzzqqq');
 assert.equal(await page.locator('#catalog-empty').isVisible(),true);
 await page.locator('#catalog-clear').click();
 assert.equal(await page.locator('#linea-izaje').isVisible(),true);
 await page.locator('#lineas-complementarias').screenshot({path:path.join(output,width+'_complementarias.png')});
 await page.locator('#lineas-complementarias a[data-request-family]').click();
 assert.equal(await page.locator('#family').inputValue(),'Varias líneas u otros productos');
 await context.close();
}
fs.writeFileSync(path.join(output,'resultados.json'),JSON.stringify(results,null,2));
console.log('PASS: 85 rutas/anchos, 5 consentimientos fixture, 5 recorridos catálogo'); await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
