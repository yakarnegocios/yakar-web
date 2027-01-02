const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const out=path.join(process.env.RUNNER_TEMP||require('node:os').tmpdir(),'yakar-r04');
const names=['senalizacion','uniformes-r07','herramientas','equipamiento','almacenamiento','izaje-r07'];
const ids=['linea-senalizacion','linea-uniformes','linea-herramientas','linea-equipamiento','linea-almacenamiento','linea-izaje'];
const maxFile=65536,maxTotal=350000;
fs.mkdirSync(out,{recursive:true});
(async()=>{
  let total=0;
  for(const name of names) {
    const b=fs.readFileSync(path.join(root,'assets/r04',name+'.webp'));
    assert.equal(b.subarray(0,4).toString(),'RIFF');
    assert.equal(b.subarray(8,12).toString(),'WEBP');
    assert.ok(b.length<=maxFile,name+': '+b.length); total+=b.length;
  }
  assert.ok(total<=maxTotal,'R04 total '+total);
  console.log('PASS R04 ASSETS',names.length,'WebP; bytes='+total);
  const browser=await chromium.launch({headless:true});
  try {
    for(const width of [320,390,768,1024,1440]){
      const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',hasTouch:width<900,isMobile:width<600});
      const external=[],errs=[],bad=[];
      await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8080/')?r.continue():(external.push(r.request().url()),r.abort()));
      const p=await ctx.newPage();
      p.on('pageerror',e=>errs.push(e.message));
      p.on('response',r=>{if(r.status()>=400)bad.push(r.url()+':'+r.status())});
      await p.goto('http://127.0.0.1:8080/yakar-web/');
      assert.equal(await p.locator('.r04-family-photo').count(),6);
      assert.match(await p.locator('#r03-photo-note').innerText(),/generadas con IA.*No acreditan stock/);
      for(let i=0;i<names.length;i++){
        const card=p.locator('#'+ids[i]),fig=card.locator('figure'),im=fig.locator('img'),cap=fig.locator('figcaption');
        await fig.scrollIntoViewIfNeeded();await im.evaluate(x=>x.decode());
        const m=await im.evaluate(x=>({w:x.naturalWidth,h:x.naturalHeight,src:x.getAttribute('src'),alt:x.alt,loading:x.loading,fit:getComputedStyle(x).objectFit}));
        assert.equal(m.src,'assets/r04/'+names[i]+'.webp');
        assert.equal(m.w,800);assert.equal(m.h,600);assert.equal(m.loading,'lazy');
        assert.ok(m.alt.length>=25);assert.equal(m.fit,'cover');
        assert.match(await cap.innerText(),/Imagen referencial generada con IA/);
        const box=await im.boundingBox(),c=await cap.boundingBox(),cb=await card.boundingBox();
        assert.ok(Math.abs(box.width/box.height-4/3)<0.025,'aspect ratio '+width+' '+names[i]);
        assert.ok(box.x>=cb.x-1 && box.x+box.width<=cb.x+cb.width+1);
        assert.ok(box.height>100 && c.y>=box.y+box.height-1,'caption overlap');
        await fig.screenshot({path:path.join(out,width+'_'+names[i]+'.png')});
      }
      const sign=await p.locator('#linea-senalizacion').innerText();
      for(const term of ['letreros','pinturas especiales','tachones','conos'])assert.ok(sign.toLowerCase().includes(term));
      const query=p.locator('#catalog-query');
      for(const term of ['tachones','pinturas especiales','letreros']){
        await query.fill(term);
        assert.equal(await p.locator('#linea-senalizacion').isVisible(),true,term);
        assert.equal(await p.locator('#linea-uniformes').isVisible(),false,term);
      }
      await p.locator('#catalog-clear').click();
      assert.equal(await p.locator('#linea-uniformes').isVisible(),true);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
      assert.deepEqual(errs,[]);assert.deepEqual(bad,[]);assert.deepEqual(external,[]);
      console.log('PASS R04',width,'6 imágenes decodificadas / 4:3 / alt / IA declarada / sin recorte incompatible ni desbordamiento / texto y búsqueda señalización');
      await ctx.close();
    }
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
