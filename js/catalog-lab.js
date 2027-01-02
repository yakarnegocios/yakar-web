/* Progressive catalog navigation; no network calls, no inventory claims. */
(() => {
  'use strict';
  const terms = Object.freeze({
    'linea-senalizacion':'senalizacion visibilidad cinta lamina reflectiva retrorreflectiva pertiga luces estroboscopicas delineador conos flota tránsito tachones pinturas demarcacion cuñas',
    'linea-uniformes':'uniformes ropa trabajo textil prendas camisas polos pantalones bordado tallas',
    'linea-herramientas':'herramientas suministros industriales ferreteria fijaciones repuestos componentes consumibles mantenimiento',
    'linea-equipamiento':'equipamiento equipo industrial maquinaria equipos generador grupo electrogeno',
    'linea-almacenamiento':'almacenamiento almacen logistica anaqueles estantes estanterias racks contenedores cajas carros embalaje cinta pallet pallets',
    'linea-izaje':'izaje sujecion eslingas grilletes tecles accesorios elevacion gorila cadena cadenas ganchos'
  });
  const normalize = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const matches = (text, query) => normalize(query).split(/\s+/).filter(Boolean).every(word => normalize(text).includes(word));
  if (typeof module === 'object' && module.exports) { module.exports = {matches, normalize, terms}; return; }
  const root = document.getElementById('catalog-find');
  if (!root) return;
  const input = document.getElementById('catalog-query');
  const status = document.getElementById('catalog-status');
  const empty = document.getElementById('catalog-empty');
  const clear = document.getElementById('catalog-clear');
  const cards = Array.from(document.querySelectorAll('#productos article.solution-card-v5[id]'));
  const nav = document.querySelector('.cover-families');
  const complement = document.getElementById('lineas-complementarias');
  const secondary = complement ? Array.from(complement.querySelectorAll('.complement-grid li')) : [];
  const complementLink = nav && nav.querySelector('a[href="#lineas-complementarias"]');
  const grid = document.querySelector('#productos .solutions-grid-v5');
  if (!input || !status || !empty || !clear || !nav || !cards.length) return;
  function update() {
    const value = input.value.trim();
    let visible = 0;
    for (const card of cards) {
      const show = matches(card.textContent + ' ' + (terms[card.id] || ''),value);
      card.hidden = !show;
      if (show) visible++;
      const link = Array.from(nav.querySelectorAll('a')).find(a => a.hash === '#' + card.id);
      if (link) link.hidden = !show;
    }
    let additional = 0;
    for (const item of secondary) {
      const show = matches(item.textContent + ' ' + (item.dataset.complementTerms || ''), value);
      item.hidden = !show;
      if (show) additional++;
    }
    if (complement) complement.hidden = !!value && additional === 0;
    if (complementLink) complementLink.hidden = !!value && additional === 0;
    if (grid) grid.hidden = !!value && visible === 0;
    nav.hidden = !!value && visible + additional === 0;
    const navLabel = document.getElementById('portfolio-navigation');
    if (navLabel) navLabel.hidden = nav.hidden;
    status.textContent = value
      ? visible + ' de ' + cards.length + ' líneas principales · ' + additional + ' de ' + secondary.length + ' familias complementarias.'
      : 'Explora ' + cards.length + ' líneas principales y ' + secondary.length + ' familias complementarias.';
    empty.hidden = visible + additional !== 0;
  }
  input.addEventListener('input',update);
  clear.addEventListener('click',() => {input.value=''; update(); input.focus();});
  root.hidden=false;
  update();
})();
