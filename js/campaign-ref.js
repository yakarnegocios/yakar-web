/* YAKAR: optional public campaign reference, no network, cookies or storage. */
(function () {
  'use strict';
  const registry = Object.freeze({"y27_002":["facebook","yakar_2027_01"],"y27_004":["linkedin","yakar_2027_01"],"y27_005":["linkedin","yakar_2027_01"],"y27_006":["linkedin","yakar_2027_01"],"y27_007":["facebook","yakar_2027_01"],"y27_009":["linkedin","yakar_2027_01"],"y27_010":["facebook","yakar_2027_01"],"y27_011":["linkedin","yakar_2027_01"],"y27_013":["facebook","yakar_2027_01"],"y27_015":["linkedin","yakar_2027_01"],"y27_016":["facebook","yakar_2027_01"],"y27_017":["linkedin","yakar_2027_01"],"y27_018":["facebook","yakar_2027_01"],"y27_020":["linkedin","yakar_2027_01"],"y27_022":["linkedin","yakar_2027_01"],"y27_023":["facebook","yakar_2027_02"],"y27_025":["linkedin","yakar_2027_02"],"y27_026":["linkedin","yakar_2027_02"],"y27_027":["linkedin","yakar_2027_02"],"y27_028":["facebook","yakar_2027_02"],"y27_030":["linkedin","yakar_2027_02"],"y27_032":["linkedin","yakar_2027_02"],"y27_033":["facebook","yakar_2027_02"],"y27_035":["linkedin","yakar_2027_02"],"y27_036":["linkedin","yakar_2027_02"],"y27_037":["facebook","yakar_2027_02"],"y27_039":["linkedin","yakar_2027_02"],"y27_040":["facebook","yakar_2027_02"],"y27_041":["linkedin","yakar_2027_02"],"y27_042":["linkedin","yakar_2027_03"],"y27_044":["linkedin","yakar_2027_03"],"y27_045":["linkedin","yakar_2027_03"],"y27_047":["linkedin","yakar_2027_03"],"y27_048":["linkedin","yakar_2027_03"],"y27_049":["facebook","yakar_2027_03"],"y27_050":["perspectiva","yakar_2027_03"],"y27_052":["linkedin","yakar_2027_04"],"y27_054":["linkedin","yakar_2027_04"],"y27_055":["facebook","yakar_2027_04"],"y27_057":["facebook","yakar_2027_04"],"y27_058":["perspectiva","yakar_2027_04"],"y27_060":["linkedin","yakar_2027_05"],"y27_062":["facebook","yakar_2027_05"],"y27_064":["facebook","yakar_2027_05"],"y27_065":["linkedin","yakar_2027_05"],"y27_067":["linkedin","yakar_2027_05"],"y27_068":["perspectiva","yakar_2027_05"],"y27_069":["linkedin","yakar_2027_06"],"y27_071":["facebook","yakar_2027_06"],"y27_074":["linkedin","yakar_2027_06"],"y27_075":["linkedin","yakar_2027_06"],"y27_076":["perspectiva","yakar_2027_06"],"y27_079":["linkedin","yakar_2027_07"],"y27_081":["linkedin","yakar_2027_07"],"y27_082":["facebook","yakar_2027_07"],"y27_084":["facebook","yakar_2027_07"],"y27_085":["perspectiva","yakar_2027_07"],"y27_088":["linkedin","yakar_2027_08"],"y27_090":["facebook","yakar_2027_08"],"y27_091":["linkedin","yakar_2027_08"],"y27_093":["facebook","yakar_2027_08"],"y27_094":["perspectiva","yakar_2027_08"],"y27_097":["linkedin","yakar_2027_09"],"y27_099":["facebook","yakar_2027_09"],"y27_100":["linkedin","yakar_2027_09"],"y27_102":["facebook","yakar_2027_09"],"y27_103":["perspectiva","yakar_2027_09"],"y27_106":["linkedin","yakar_2027_10"],"y27_108":["linkedin","yakar_2027_10"],"y27_109":["facebook","yakar_2027_10"],"y27_111":["facebook","yakar_2027_10"],"y27_112":["perspectiva","yakar_2027_10"],"y27_115":["linkedin","yakar_2027_11"],"y27_117":["linkedin","yakar_2027_11"],"y27_118":["facebook","yakar_2027_11"],"y27_120":["facebook","yakar_2027_11"],"y27_121":["perspectiva","yakar_2027_11"],"y27_123":["linkedin","yakar_2027_12"],"y27_124":["facebook","yakar_2027_12"],"y27_127":["facebook","yakar_2027_12"],"y27_128":["linkedin","yakar_2027_12"],"y27_130":["perspectiva","yakar_2027_12"]});
  const PARAMS = ['utm_source','utm_medium','utm_campaign','utm_content'];
  function resolve(search) {
    const p = new URLSearchParams(search);
    if (PARAMS.some(key => p.getAll(key).length !== 1)) return null;
    const key = p.get('utm_content');
    if (!Object.hasOwn(registry,key)) return null;
    const [source,campaign] = registry[key];
    if (p.get('utm_source') !== source || p.get('utm_medium') !== 'organic_social' || p.get('utm_campaign') !== campaign) return null;
    return {utm_source:source,utm_medium:'organic_social',utm_campaign:campaign,utm_content:key,code:key.toUpperCase().replace('_','-')};
  }
  function formLink(href,current,campaign) {
    if (!campaign || !href) return null;
    let dest, here;
    try { here=new URL(current); dest=new URL(href,here); } catch { return null; }
    if (!['http:','https:'].includes(dest.protocol) || dest.origin!==here.origin ||
        !['/yakar-web/','/yakar-web/index.html'].includes(dest.pathname) ||
        dest.hash!=='#request-start') return null;
    // Only carry approved public campaign values and a recognized product guide.
    const line=dest.searchParams.get('linea');
    const allowed=['senalizacion-visibilidad','almacenamiento-logistica','otros-productos','seguridad-industrial','textil-industrial','ferreteria-industrial','equipamiento-industrial','izaje-sujecion'];
    dest.search='';
    if (allowed.includes(line)) dest.searchParams.set('linea',line);
    for (const k of PARAMS) dest.searchParams.set(k,campaign[k]);
    return dest.pathname+dest.search+dest.hash;
  }
  function selectedCode(search,value) {
    const c=resolve(search);return c && value===c.code ? c.code : '';
  }
  const api={resolve,formLink,selectedCode};
  if (typeof module==='object' && module.exports) module.exports=api;
  if (typeof window==='undefined') return;
  window.yakarCampaign=api;
  document.addEventListener('DOMContentLoaded',()=>{
    const c=resolve(location.search);
    if (!c) return;
    const field=document.getElementById('campaign-reference');
    if (field) {
      const box=field.querySelector('input');
      box.value=c.code; box.disabled=false; box.checked=false;
      field.querySelector('[data-campaign-code]').textContent=c.code;
      field.hidden=false;
    }
    for (const a of document.querySelectorAll('a[href]')) {
      // Keep hash-only navigation on the current document unchanged.
      const href=a.getAttribute('href');
      if (!href || href.startsWith('#')) continue;
      const next=formLink(href,location.href,c);
      if (next) a.setAttribute('href',next);
    }
  },{once:true});
})();
