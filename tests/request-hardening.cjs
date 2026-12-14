// Evidence-derived regression. External requests and communications are blocked.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.YAKAR_PLAYWRIGHT_PATH||'playwright');
const root=path.resolve(__dirname,'..');
(async()=>{const browser=await chromium.launch({headless:true,args:['--no-sandbox'],executablePath:process.env.YAKAR_CHROMIUM_EXECUTABLE});const checks=[];
 try{const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});let allowLeave=true,dialogs=0;
  p.on('dialog',async d=>{dialogs++;if(allowLeave)await d.accept();else await d.dismiss();});
  await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!=='https://hardening.yakar.test')return r.abort();const file=path.resolve(root,u.pathname.slice(1)||'index.html');if(!file.startsWith(root+path.sep))return r.abort();return r.fulfill({path:file,contentType:file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':file.endsWith('.html')?'text/html':undefined});});
  await p.goto('https://hardening.yakar.test/');await p.locator('.cover-copy .btn').click();await p.locator('#route-help').check();await p.locator('#family').selectOption('Izaje y sujeción');await p.locator('#need').fill('LAB: datos que deben conservarse');await p.locator('#contact').fill('Persona ficticia');
  for(const phone of ['1','abc1','000000000','------','1234567890123456']){await p.locator('#phone').fill(phone);await p.locator('.submit-button').click();assert.equal(await p.locator('.local-review').isVisible(),false);assert.equal(await p.locator('#phone').getAttribute('aria-invalid'),'true');}checks.push('Cinco contactos inutilizables rechazados');
  await p.locator('#phone').fill('+51 999 123 456');await p.locator('.submit-button').click();assert.equal(await p.locator('.local-review').isVisible(),true);checks.push('Contacto con código de país y separadores aceptado');
  await p.locator('[data-back]').click();
  await p.locator('#quoteDeadlineTime').fill('18:00');
  await p.locator('.submit-button').click();
  assert.equal(await p.locator('#quoteDeadline').getAttribute('aria-invalid'),'true');
  await p.locator('#quoteDeadline').fill('2026-12-30');
  await p.locator('.submit-button').click();
  assert.match(await p.locator('#summary-local').inputValue(),/30\/12\/2026 a las 18:00 \(hora de Perú\)/);
  assert.match(new URL(await p.locator('[data-email]').getAttribute('href')).searchParams.get('subject'),/^Solicitud de cotización \| YAKAR \| Cierre 2026-12-30 18:00 PET \| YW-[A-F0-9]+$/);
  checks.push('Cierre con hora de Perú en resumen y asunto filtrable, con fecha obligatoria cuando se indica hora');
  assert.doesNotMatch(await p.locator('.local-review textarea').inputValue(),/Visita a la web/);await p.locator('[data-back]').click();await p.locator('details:has(#visit) summary').click();await p.locator('#visit').selectOption('return');await p.locator('.submit-button').click();assert.match(await p.locator('.local-review textarea').inputValue(),/Visita a la web \(declarada\): Ya había visitado la web/);checks.push('Retorno declarado opcional: omisión sin línea y respuesta conservada en resumen');

  await p.locator('[data-back]').click();allowLeave=false;await p.evaluate(()=>{const a=document.createElement('a');a.id='lab-leave';a.href='metodo.html';a.textContent='LAB: salir';document.body.append(a);});await p.locator('#lab-leave').click();assert.ok(dialogs>0);assert.equal(new URL(p.url()).pathname,'/');assert.equal(await p.locator('#need').inputValue(),'LAB: datos que deben conservarse');checks.push('Cancelar salida real del navegador conserva el borrador');
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('LAB denegado')}}}));await p.locator('[data-copy-draft]').click();assert.equal(await p.locator('[data-draft-copy]').isVisible(),true);assert.match(await p.locator('[data-draft-copy]').inputValue(),/datos que deben conservarse/);assert.match(await p.locator('[data-draft-copy]').inputValue(),/no acredita envío/);checks.push('Copia manual del borrador disponible ante permiso denegado');
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async v=>{window.__labCopy=v}}}));await p.locator('[data-copy-draft]').click();const prevented=await p.evaluate(()=>{const e=new Event('beforeunload',{cancelable:true});window.dispatchEvent(e);return e.defaultPrevented;});assert.equal(prevented,false);checks.push('Copia confirmada libera aviso; sin afirmar recepción');
  await p.locator('#need').fill('Nueva edición de laboratorio');assert.equal(await p.evaluate(()=>{const e=new Event('beforeunload',{cancelable:true});window.dispatchEvent(e);return e.defaultPrevented;}),true);checks.push('Una edición posterior vuelve a proteger el borrador');
  await p.locator('#neededBy').fill('2000-01-01');await p.locator('#neededBy').dispatchEvent('change');assert.match(await p.locator('#date-hint').innerText(),/ya pasó/);checks.push('Fecha histórica muestra aclaración');
  await p.locator('#need').fill('Detalle extenso áéíóú '.repeat(150));await p.locator('.submit-button').click();assert.equal(await p.locator('[data-long-summary]').isVisible(),true);const summary=await p.locator('#summary-local').inputValue();await p.locator('[data-copy]').click();assert.equal(await p.evaluate(()=>window.__labCopy),summary);assert.equal(new URL(await p.locator('[data-whatsapp]').getAttribute('href')).search,'');assert.equal(new URL(await p.locator('[data-email]').getAttribute('href')).searchParams.has('body'),false);checks.push('Resumen extenso orienta a copia y conserva el contenido completo sin usar enlaces largos');
  assert.deepEqual(await p.evaluate(()=>({local:Object.keys(localStorage),session:Object.keys(sessionStorage)})),{local:[],session:[]});checks.push('Sin almacenamiento persistente de datos personales');
  console.log(JSON.stringify({result:'PASS',checks}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
