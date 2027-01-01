const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const out=path.join(process.env.RUNNER_TEMP||require('node:os').tmpdir(),'yakar-r03');
fs.mkdirSync(out,{recursive:true});
const base='http://127.0.0.1:8080/yakar-web/';
(async()=>{
  const browser=await chromium.launch({headless:true});
  try {
    for(const width of [320,390,768,1024,1440]){
      const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',hasTouch:width<900,isMobile:width<600});
      let external=[];await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8080/')?r.continue():(external.push(r.request().url()),r.abort()));
      const page=await ctx.newPage(),errors=[],failed=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.url()+':'+r.status())});
      await page.goto(base);
      const main=page.locator('main');
      const photos=page.locator('.r03-product-photo');
      assert.equal(await photos.count(),6);
      assert.match(await page.locator('#r03-photo-note').innerText(),/No acreditan stock/);
      const catalog=page.locator('.r03-catalog-link');
      assert.equal(await catalog.isVisible(),true);assert.ok((await catalog.boundingBox()).height>=44);
      await page.screenshot({path:path.join(out,width+'_inicio.png'),fullPage:false});
      await catalog.click();assert.equal(new URL(page.url()).hash,'#soluciones');
      for(let i=0;i<6;i++){
        const photo=photos.nth(i),im=photo.locator('img');
        await photo.scrollIntoViewIfNeeded();
        await im.evaluate(x=>x.decode());
        assert.ok(await im.evaluate(x=>x.naturalWidth>0&&x.naturalHeight>0));
        assert.ok(await im.getAttribute('alt'));
        assert.equal(await im.getAttribute('loading'),'lazy');
        assert.equal(await photo.locator('a[href^="https://commons.wikimedia.org/wiki/File:"]').count(),1);
        assert.match(await photo.innerText(),/Foto referencial/);
        assert.ok((await im.boundingBox()).width<=width);
        const card=photo.locator('..'),guide=card.locator('p:not(.solution-description-v5) > a'),quote=card.locator('a[data-request-family]');
        const g=await guide.boundingBox(),q=await quote.boundingBox();
        assert.ok(q.y>=g.y+g.height-1,'guide and CTA must not overlap: '+i);
      }
      await page.locator('#productos').scrollIntoViewIfNeeded();
      await page.locator('#productos').screenshot({path:path.join(out,width+'_catalogo.png'),style:'.commercial .header{position:static!important}'});
      const query=page.locator('#catalog-query');await query.fill('tecles');
      assert.equal(await page.locator('#linea-izaje').isVisible(),true);
      assert.equal(await page.locator('#linea-uniformes').isVisible(),false);
      await page.locator('#catalog-clear').click();
      assert.equal(await page.locator('#linea-uniformes').isVisible(),true);
      await page.locator('#linea-izaje a[data-request-family]').click();
      assert.equal(await page.locator('#family').inputValue(),'Izaje y sujeción');
      assert.equal(await page.locator('#request-start').isVisible(),true);
      await page.locator('.r03-trust-link').click();
      assert.equal(new URL(page.url()).hash,'#brochure');
      assert.match(await page.locator('#brochure').innerText(),/20612733261/);
      assert.equal(await page.locator('.r03-trust-check a[href="integridad.html"]').count(),1);
      await page.locator('#brochure').screenshot({path:path.join(out,width+'_confianza.png')});
      if(width<901){
        const menu=page.locator('.menu-button');await menu.click();
        assert.equal(await menu.getAttribute('aria-expanded'),'true');
        await page.locator('#main-nav a[href="#soluciones"]').click();
        assert.equal(await menu.getAttribute('aria-expanded'),'false');
        assert.equal(await page.evaluate(()=>document.activeElement.id),'soluciones');
        await menu.click();await page.keyboard.press('Escape');
        assert.equal(await menu.getAttribute('aria-expanded'),'false');
        assert.equal(await page.evaluate(()=>document.activeElement.classList.contains('menu-button')),true);
      }
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
      assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);assert.deepEqual(external,[]);
      console.log('PASS R03',width,'6 fotos / fuentes / búsqueda / CTA con familia / confianza / foco / sin desbordamiento / sin red externa');
      await ctx.close();
    }
    // Simulate the production host using local assets only; GA is a stub, never real.
    const ctx=await browser.newContext({viewport:{width:1440,height:900}});
    const attempted=[];
    await ctx.route('**/*',async r=>{
      const u=new URL(r.request().url());
      if(u.hostname==='yakarnegocios.github.io'){
        const local='http://127.0.0.1:8080'+u.pathname+u.search;
        const response=await r.fetch({url:local});return r.fulfill({response});
      }
      if(u.hostname==='www.googletagmanager.com'&&u.pathname==='/gtag/js'){
        attempted.push(u.origin+u.pathname);return r.fulfill({status:200,contentType:'application/javascript',body:'window.__gaStubLoaded=true;'});
      }
      attempted.push('unexpected:'+u.origin);return r.abort();
    });
    const p=await ctx.newPage();
    await p.goto('https://yakarnegocios.github.io/yakar-web/?private=PRUEBA_NO_ENVIAR#dato');
    const clicks=async()=>{for(const action of ['catalog_opened','quote_started','comparator_opened','supplier_info_opened']){
      const a=p.locator('a[data-measure-action="'+action+'"]').first();
      await a.evaluate(el=>el.addEventListener('click',e=>e.preventDefault(),{once:true}));
      await a.click();
    }};
    await p.locator('[data-reject]').click();await clicks();
    assert.equal(await p.evaluate(()=>!!window.dataLayer),false);assert.equal(attempted.length,0);
    await p.locator('.yakar-measurement-settings').click();await p.locator('[data-accept]').click();
    await p.waitForFunction(()=>window.__gaStubLoaded===true);
    await clicks();
    const logs=await p.evaluate(()=>window.dataLayer.map(x=>Array.from(x)));
    for(const ev of ['yakar_catalog_opened','yakar_quote_started','yakar_comparator_opened','yakar_supplier_info_opened']){
      assert.equal(logs.filter(x=>x[0]==='event'&&x[1]===ev).length,1,ev);
    }
    assert.ok(logs.filter(x=>x[0]==='event').every(x=>x[2].page_location==='https://yakarnegocios.github.io/yakar-web/'));
    assert.ok(!JSON.stringify(logs).includes('PRUEBA_NO_ENVIAR'));
    const before=logs.length;
    await p.evaluate(()=>window.yakarMeasure('PRUEBA_NO_ENVIAR'));
    assert.equal(await p.evaluate(()=>window.dataLayer.length),before);
    await p.locator('.yakar-measurement-settings').click();await p.locator('[data-reject]').click();
    await clicks();assert.equal(await p.evaluate(()=>window.dataLayer.length),before);
    assert.equal(await p.evaluate(()=>window['ga-disable-G-QJM564HFVY']),true);
    assert.deepEqual(attempted,['https://www.googletagmanager.com/gtag/js']);
    console.log('PASS R03 CONVERSION: rechazo previo, 4 eventos opt-in registrados localmente, URL saneada, acción arbitraria descartada, revocación sin eventos adicionales; GA stub, cero tráfico real');
    await ctx.close();
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
