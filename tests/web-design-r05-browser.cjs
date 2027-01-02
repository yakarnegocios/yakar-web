/* R05 typographic QA · isolated localhost; external network always blocked. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base='http://127.0.0.1:8080/yakar-web/';
const out=path.join(process.env.RUNNER_TEMP||require('node:os').tmpdir(),'yakar-r05');
const routes=['','senalizacion-visibilidad.html','textil-industrial.html','ferreteria-industrial.html','equipamiento-industrial.html','almacenamiento-logistica.html','izaje-sujecion.html','comparar-ofertas.html','metodo.html','integridad.html','privacidad.html','reclamaciones.html','perspectiva/','perspectiva/2026-11-01.html','perspectiva/2026-11-08.html','perspectiva/2026-11-15.html','perspectiva/2026-12-15.html'];
const widths=[320,390,768,1024,1440];
fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch({headless:true});const evidence=[];
  try{
    for(const width of widths){
      const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
      let external=[],blockedTurnstile=[],bad=[],errors=[];
      await context.route('**/*',r=>{
        const u=r.request().url();
        if(u.startsWith('http://127.0.0.1:8080/'))return r.continue();
        // Reclamaciones already loads this challenge script in R04. Isolate it:
        // count the expected request, abort it, never solve or load the service.
        if(u==='https://challenges.cloudflare.com/turnstile/v0/api.js?onload=yakarTurnstileLoaded&render=explicit' &&
           r.request().frame().url()===base+'reclamaciones.html'){
          blockedTurnstile.push(u);return r.abort();
        }
        external.push(u);return r.abort();
      });
      const page=await context.newPage();
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',r=>{if(r.status()>=400)bad.push(r.url()+':'+r.status())});
      for(const route of routes){
        await page.goto(base+route,{waitUntil:'load'});
        const d=await page.evaluate(()=>{
          const visible=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'};
          const metrics=e=>{let s=getComputedStyle(e),r=e.getBoundingClientRect();return {text:(e.innerText||e.textContent||'').trim().slice(0,90),size:parseFloat(s.fontSize),family:s.fontFamily,weight:s.fontWeight,line:parseFloat(s.lineHeight),w:r.width,h:r.height}};
          const select=s=>[...document.querySelectorAll(s)].filter(visible).map(metrics);
          return {width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,h1:select('h1'),h2:select('main h2'),h3:select('main h3'),paragraphs:select('main p'),labels:select('main label,main legend'),fields:select('main input:not([type="radio"]):not([type="checkbox"]),main select,main textarea'),family:getComputedStyle(document.body).fontFamily,sections:select('#solutions-title,#method-title,#perspective-title,#request-title'),cards:select('.solution-card-v5 h3'),stylesheet:document.querySelectorAll('link[href*="web-r05.css"]').length};
        });
        const key=(route||'inicio').replaceAll('/','_');
        assert.equal(d.stylesheet,1,'R05 stylesheet '+key);
        assert.match(d.family,/^Arial/,'family '+key);
        assert.equal(d.h1.length,1,key);
        assert(d.scroll<=d.width+1,JSON.stringify({width,route,scroll:d.scroll,client:d.width}));
        assert(d.h1[0].size>=28&&d.h1[0].size<=52,key+': h1 scale');
        assert(d.h2.every(x=>x.size>=20&&x.size<=34),key+': h2 scale '+JSON.stringify(d.h2));
        assert(d.paragraphs.every(x=>x.size>=14&&x.size<=18),key+': paragraph scale '+JSON.stringify(d.paragraphs.filter(x=>x.size<14||x.size>18)));
        assert(d.labels.every(x=>x.size>=15),key+': label size');
        assert(d.fields.every(x=>x.size>=16),key+': field size');
        if(route===''){assert.equal(new Set(d.sections.map(x=>x.size)).size,1,'Equal section title scale');assert.equal(d.cards.length,6);assert.equal(new Set(d.cards.map(x=>x.size)).size,1,'Equal six family titles');}
        if(['','senalizacion-visibilidad.html','comparar-ofertas.html','reclamaciones.html','perspectiva/2026-12-15.html','metodo.html'].includes(route)){
          await page.screenshot({path:path.join(out,width+'_'+key+'.png')});
          if(route===''){
            await page.locator('#linea-senalizacion').scrollIntoViewIfNeeded();
            await page.locator('#linea-senalizacion').screenshot({path:path.join(out,width+'_tarjeta.png')});
            await page.locator('#request-start').scrollIntoViewIfNeeded();
            await page.screenshot({path:path.join(out,width+'_cotizacion.png')});
          }
        }
        evidence.push({width,route:route||'inicio',...d});
        console.log('PASS R05',width,key,'H1',d.h1[0].size,'H2',Array.from(new Set(d.h2.map(x=>x.size))).join('/'),'p',Array.from(new Set(d.paragraphs.map(x=>x.size))).join('/'));
      }
      assert.deepEqual(errors,[],'page errors');assert.deepEqual(bad,[],'HTTP errors');assert.deepEqual(external,[],'unexpected external requests');assert.equal(blockedTurnstile.length,1,'one expected blocked Turnstile request per width');console.log('ISOLATION',width,'Turnstile blocked; no real traffic');
      await context.close();
    }
    fs.writeFileSync(path.join(out,'typography-results.json'),JSON.stringify(evidence,null,2));
    console.log('PASS R05: 85 routes/widths, uniform type, notes, labels, fields, no overflow/network.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
