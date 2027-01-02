/*
 * YAKAR V3 — interacciones de la web pública.
 *
 * Este archivo:
 * - Controla el menú y los hitos del método.
 * - Prepara un resumen editable del requerimiento.
 * - Permite copiarlo o abrir correo y WhatsApp.
 *
 * No registra solicitudes en una base de datos.
 * No envía mensajes automáticamente.
 * No genera un código oficial de expediente.
 * Solo la revisión personal de Perspectiva usa almacenamiento local opcional.
 */

'use strict';

const YAKAR = Object.freeze({
  email: 'negocios.yakar@gmail.com',
  whatsapp: '51973669004'
});

const MILESTONES = [
  {
    title: 'Entendemos',
    description:
      'Precisamos el uso, el alcance y la fecha deseada. Puedes empezar con una idea o con una especificación.',
    result: 'Una necesidad definida contigo.'
  },
  {
    title: 'Proponemos',
    description:
      'Verificamos la fuente de suministro, la documentación y los riesgos. Si el alcance es viable, la propuesta precisa entregables, responsables, precio y plazo.',
    result: 'Una propuesta que puedes evaluar.'
  },
  {
    title: 'Acordamos',
    description:
      'Confirmamos por escrito el alcance, las condiciones y los responsables. Cuando corresponde, revisamos diseño, muestra o documentación técnica.',
    result: 'Un compromiso claro antes de confirmar el pedido.'
  },
  {
    title: 'Coordinamos',
    description:
      'Damos seguimiento a las acciones y los hitos acordados. Si surge un cambio, revisamos contigo sus efectos antes de continuar.',
    result: 'Avances y cambios con seguimiento.'
  },
  {
    title: 'Respondemos',
    description:
      'Revisamos la entrega o los resultados contra lo acordado, registramos la conformidad y coordinamos las observaciones pendientes.',
    result: 'Resultados revisados y observaciones con seguimiento.'
  }
];

const REQUEST_HINTS = {
  'Señalización y visibilidad': 'Para señales, cintas o placas, indica medidas y cantidad. Para pértigas, luces o cuñas, incluye el tipo de vehículo, cuántas unidades necesitas y los requisitos de la operación.',
  'Almacenamiento y logística': 'Indica el producto, material, medidas, capacidad, cantidad y destino. Para embalaje, añade ancho, largo o presentación.',
  'Uniformes y textil industrial': 'Indica la prenda, cantidades por talla, tela y personalización. Si hay una muestra de referencia, puedes compartirla al enviar.',
  'Suministros industriales': 'Indica marca, modelo o medida y cantidad. Para herramientas inalámbricas, aclara si necesitas el equipo solo o con batería y cargador.',
  'Equipamiento industrial': 'Para un grupo electrógeno, indica uso, potencia, voltaje, altitud y destino. Si desconoces la potencia, enumera qué necesitas alimentar.',
  'Limpieza e higiene institucional': 'Indica producto, presentación, cantidad y destino. Para detergente, comparte el uso y peso de la presentación; para papel toalla, formato y unidades.',
  'Izaje y sujeción': 'Indica el uso para cargas, capacidad requerida, longitud, dimensiones, referencia y cantidad. Puedes adjuntar la especificación al enviar.',
  'Varias líneas u otros productos': 'Comparte tu lista o describe los productos, cantidades y destino. Si ya tienes un archivo, adjúntalo en WhatsApp o correo al enviar.',
  'Por definir': 'Describe para qué necesitas el producto y qué condiciones debe cumplir.'
};

function prefersReducedMotion() {
  return window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;
}

function scrollToElement(element) {
  const top = (document.querySelector('.header')?.getBoundingClientRect().height || 0) + 12;
  const bounds = element.getBoundingClientRect();
  if (bounds.top < top || bounds.bottom > window.innerHeight - 12) {
    window.scrollTo({top: Math.max(0, window.scrollY + bounds.top - top), behavior: prefersReducedMotion() ? 'auto' : 'smooth'});
  }
}

/* Menú */

function initializeMenu() {
  const button = document.querySelector('.menu-button');
  const navigation = document.getElementById('main-nav');

  if (!button || !navigation) return;

  function setOpen(open) {
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute(
      'aria-label',
      open ? 'Cerrar menú' : 'Abrir menú'
    );

    navigation.classList.toggle('is-open', open);
  }

  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') === 'true';
    setOpen(!open);
  });

  navigation.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', event => {
      const wasOpen = button.getAttribute('aria-expanded') === 'true';
      setOpen(false);
      if (!wasOpen || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (!link.hash || link.hash === '#request-start') return;
      const destination = document.getElementById(link.hash.slice(1));
      if (destination) {
        if (!destination.hasAttribute('tabindex')) destination.tabIndex = -1;
        destination.focus({preventScroll:true});
      }
    });
  });

  document.addEventListener('keydown', event => {
    if (
      event.key === 'Escape' &&
      button.getAttribute('aria-expanded') === 'true'
    ) {
      setOpen(false);
      button.focus();
    }
  });

  window.matchMedia('(min-width: 901px)').addEventListener(
    'change',
    event => {
      if (event.matches) setOpen(false);
    }
  );
}

/* Método: cursor, teclado y toque */

function initializeRoadmap() {
  const buttons = [
    ...document.querySelectorAll('.roadmap-track button')
  ];

  const panel = document.getElementById('milestone-detail');
  const progress = document.querySelector('.route-lit');

  if (!panel || buttons.length !== MILESTONES.length) return;

  const title = panel.querySelector('span');
  const description = panel.querySelector('p');
  const result = panel.querySelector('strong');

  if (!title || !description || !result) return;

  const compact = window.matchMedia('(max-width: 760px)');
  const home = document.createComment(
    'Ubicación del detalle en escritorio'
  );

  panel.before(home);
  panel.setAttribute('role', 'region');

  let selected = 0;

  buttons.forEach((button, index) => {
    if (!button.id) {
      button.id = `milestone-button-${index + 1}`;
    }
  });

  function placePanel() {
    if (compact.matches) {
      buttons[selected].after(panel);
    } else {
      home.after(panel);
    }
  }

  function activate(index) {
    selected = index;
    const milestone = MILESTONES[index];

    buttons.forEach((button, position) => {
      const active = position === index;

      button.classList.toggle('active', active);
      button.setAttribute('aria-expanded', String(active));

      button.closest('li').classList.toggle(
        'is-reached',
        position < index
      );
    });

    title.textContent = `Hito 0${index + 1} / ${milestone.title}`;
    description.textContent = milestone.description;
    result.textContent = milestone.result;

    panel.setAttribute('aria-labelledby', buttons[index].id);
    placePanel();

    progress?.setAttribute(
      'stroke-dasharray',
      `${index * 250} 1000`
    );
  }

  buttons.forEach((button, index) => {
    button.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && !compact.matches) {
        activate(index);
      }
    });

    button.addEventListener('focus', () => activate(index));
    button.addEventListener('click', () => activate(index));

    button.addEventListener('keydown', event => {
      let next;

      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowDown':
          next = (index + 1) % buttons.length;
          break;

        case 'ArrowLeft':
        case 'ArrowUp':
          next = (index - 1 + buttons.length) % buttons.length;
          break;

        case 'Home':
          next = 0;
          break;

        case 'End':
          next = buttons.length - 1;
          break;

        default:
          return;
      }

      event.preventDefault();
      buttons[next].focus();
    });
  });

  compact.addEventListener('change', placePanel);
  activate(0);
}

/* Requerimiento: preparación local del resumen */

function initializeRequest() {
  const form = document.getElementById('request-form');
  const card = document.querySelector('.request-card');
  if (!form || !card) return;

  const family = form.elements.namedItem('family');
  const need = form.elements.namedItem('need');
  const hint = document.getElementById('need-hint');
  const step = document.getElementById('request-step');
  const intro = document.getElementById('request-form-intro');
  const helpRoute = document.getElementById('route-help');
  if (!family || !need || !hint || !helpRoute) return;
  const initialHint = hint.textContent.trim();
  const guide = document.getElementById('request-guide');
  const guideOptions = {
    'senalizacion-visibilidad': 'Señalización y visibilidad',
    'almacenamiento-logistica': 'Almacenamiento y logística',
    'otros-productos': 'Varias líneas u otros productos',
    'seguridad-industrial': 'Varias líneas u otros productos',
    'textil-industrial': 'Uniformes y textil industrial',
    'ferreteria-industrial': 'Suministros industriales',
    'equipamiento-industrial': 'Equipamiento industrial',
    'izaje-sujecion': 'Izaje y sujeción'
  };
  const guideKey = new URLSearchParams(location.search).get('linea');
  if (guide && Object.hasOwn(guideOptions, guideKey)) {
    const guideName = guideOptions[guideKey];
    const choice = form.elements.namedItem('guideLine');
    family.value = guideName;
    need.placeholder = guideName + ': describe tu necesidad';
    guide.querySelector('[data-guide-name]').textContent = guideName;
    choice.value = guideName;
    choice.disabled = false;
    choice.checked = true;
    guide.hidden = false;
  }
  let lastForm = '';
  // Reference for this page's consultation, created only after valid input.
  // It is not a receipt or the ID of an operation registered in YAKAR.
  let consultationReference = '';
  const quoteDeadline = form.elements.namedItem('quoteDeadline');
  const quoteDeadlineTime = form.elements.namedItem('quoteDeadlineTime');
  const discoveryLabels = Object.freeze({
    google: 'Búsqueda en Google', linkedin: 'LinkedIn', instagram: 'Instagram', facebook: 'Facebook',
    recommendation: 'Recomendación', existing: 'Ya conocía YAKAR', other: 'Otro medio'
  });
  function ensureConsultationReference() {
    if (consultationReference) return;
    try {
      const bytes = new Uint8Array(12);
      window.crypto.getRandomValues(bytes);
      consultationReference = 'YW-' + Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
    } catch {
      // Preparing or sharing a consultation must work without crypto support.
    }
  }

  // Fixed markup only. Visitor data is always written as text/value.
  const errors = document.createElement('div');
  errors.className = 'request-errors';
  errors.hidden = true;
  errors.tabIndex = -1;
  errors.setAttribute('role', 'region');
  errors.setAttribute('aria-labelledby', 'request-errors-title');
  errors.innerHTML = '<h4 id="request-errors-title">Revisa estos datos para continuar</h4><ul></ul>';
  form.prepend(errors);

  const review = document.createElement('section');
  review.className = 'local-review';
  review.hidden = true;
  review.innerHTML = `
    <h3 tabindex="-1">Revisa y comparte tu resumen</h3>
    <p class="notice"><strong>Resumen preparado; aún no enviado.</strong><br>Elige WhatsApp o correo y pulsa Enviar en esa aplicación.</p>
    <label for="summary-local">Puedes corregir el texto o copiarlo para revisarlo con tu equipo.</label>
    <textarea id="summary-local" class="summary-local" rows="10" spellcheck="true" aria-describedby="summary-hint"></textarea>
    <p class="field-hint" id="summary-hint">Si vuelves y cambias el formulario, se preparará un nuevo resumen. Copia aquí cualquier detalle que quieras conservar.</p>
    <p class="notice" data-long-summary hidden>Para conservar el texto completo, copia el resumen y pégalo al abrir WhatsApp o correo. Como es extenso, estas aplicaciones se abrirán sin el texto.</p>
    <div class="actions">
      <button type="button" class="btn" data-whatsapp disabled>Abrir WhatsApp para enviar</button>
      <button type="button" class="btn outline" data-email disabled>Abrir correo para enviar</button>
      <button type="button" class="btn outline" data-copy>Copiar resumen</button>
      <button type="button" class="btn text" data-back>Corregir formulario</button>
    </div>
    <p class="small" role="status" aria-live="polite" data-status></p>
    <div class="request-next">
      <h4>¿Qué sigue?</h4>
      <ol><li>Envía el resumen desde tu correo o WhatsApp. Allí puedes adjuntar fotos o fichas, si las tienes.</li><li>Al recibir tu consulta, revisaremos contigo los datos que falten y las condiciones para evaluar una propuesta.</li></ol>
      <p class="small">Conserva una copia antes de cerrar esta página.</p>
    </div>
    <details class="request-conditions"><summary>Antes de acordar una atención</summary><p class="small">Compartir el resumen no confirma precio, disponibilidad, plazo ni aceptación. Cada requerimiento está sujeto a evaluación. Para entidades públicas, este resumen no constituye una oferta presentada en una plataforma oficial.</p></details>
  `;
  card.append(review);

  const summary = review.querySelector('textarea');
  const heading = review.querySelector('h3');
  const status = review.querySelector('[data-status]');
  const copyButton = review.querySelector('[data-copy]');
  const emailLink = review.querySelector('[data-email]');
  const whatsappLink = review.querySelector('[data-whatsapp]');
  const backButton = review.querySelector('[data-back]');
  const longSummary = review.querySelector('[data-long-summary]');
  const actions = review.querySelector('.actions');
  const draftTools = document.createElement('div');
  draftTools.innerHTML = '<button type="button" class="btn outline" data-copy-draft>Copiar lo escrito</button><p class="field-hint" role="status" data-draft-status>Lo escrito no se guarda de forma permanente. Recargar o cerrar esta página puede borrar tu consulta. Usa «Copiar lo escrito» para conservarla.</p><textarea aria-label="Copia de lo escrito, aún no enviado" rows="6" readonly hidden data-draft-copy></textarea>';
  form.append(draftTools);
  const draftStatus = draftTools.querySelector('[data-draft-status]');
  const draftCopy = draftTools.querySelector('[data-draft-copy]');
  const signature = () => JSON.stringify([...new FormData(form).entries()]) + summary.value;
  let copiedSignature = signature();
  window.addEventListener('beforeunload', event => {
    const hasDraft = summary.value.trim() || [...new FormData(form).entries()].some(([name,value]) => name !== 'definition' && name !== 'family' && name !== 'guideLine' && String(value).trim());
    if (!hasDraft) return;
    if (signature() === copiedSignature) return;
    event.preventDefault();
    event.returnValue = '';
  });
  form.addEventListener('input', () => { draftCopy.hidden = true; });
  const limaDate = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Lima', year:'numeric', month:'2-digit', day:'2-digit'});
  ['neededBy', 'quoteDeadline'].forEach(name => {
    const dateField = form.elements.namedItem(name);
    const hintId = dateField?.getAttribute('aria-describedby')?.split(' ')[0];
    const dateHint = hintId && document.getElementById(hintId);
    if (!dateHint) return;
    const normalDateHint = dateHint.textContent;
    dateField.addEventListener('change', () => {
      const parts = Object.fromEntries(limaDate.formatToParts(new Date()).map(({type, value}) => [type, value]));
      const today = `${parts.year}-${parts.month}-${parts.day}`;
      dateHint.textContent = dateField.value && dateField.value < today
        ? 'La fecha indicada ya pasó. Revísala o aclara en tu consulta si es una referencia histórica.'
        : normalDateHint;
    });
  });
  draftTools.querySelector('[data-copy-draft]').addEventListener('click', async () => {
    const text = 'YAKAR — BORRADOR AÚN NO ENVIADO\n\n' + [...new FormData(form).entries()].filter(([,value]) => String(value).trim()).map(([name,value]) => {
      const field = form.elements.namedItem(name);
      return (field?.labels?.[0]?.textContent.trim() || name) + ': ' + String(value).trim();
    }).join('\n') + '\n\nEsta copia no acredita envío ni recepción.';
    const draftSignature = signature();
    try {
      await navigator.clipboard.writeText(text);
      copiedSignature = draftSignature;
      draftStatus.textContent = 'Copia preparada. Pégala en un lugar que controles para conservarla; todavía no se ha enviado.';
    } catch {
      draftCopy.value = text;
      draftCopy.hidden = false;
      draftCopy.focus();
      draftCopy.select();
      draftStatus.textContent = 'Seleccionamos el texto. Usa la opción Copiar de tu dispositivo y consérvalo antes de cerrar.';
    }
  });

  function showForm() {
    form.hidden = false;
    review.hidden = true;
    if (intro) intro.hidden = false;
    if (step) step.textContent = 'PASO 1 DE 2';
  }

  function updateHint() {
    const route = form.querySelector('input[name="definition"]:checked')?.value;
    const help = helpRoute.checked;
    hint.textContent = help
      ? (family.value && family.value !== 'Por definir' ? REQUEST_HINTS[family.value] : 'Si tienes una lista, foto o ficha, puedes adjuntarla al enviar por WhatsApp o correo.')
      : route ? 'Comparte las características y referencias que ya conoces. Puedes adjuntar la ficha en tu correo o WhatsApp al enviar.' : (REQUEST_HINTS[family.value] || initialHint);
    const question = document.getElementById('decision-question');
    if (question) question.textContent = help
      ? '¿Qué ocurre hoy y qué necesitas que cambie? Describe la situación con tus palabras; deja los detalles desconocidos como pendientes.'
      : (REQUEST_HINTS[family.value] || '¿Para qué necesitas el producto y qué debe cumplir? Puedes empezar sin una línea definida.');
    document.getElementById('route-hint').textContent = help
      ? 'Puedes dejar la línea de producto como «Por definir».'
      : 'Puedes cambiar de ruta sin borrar lo escrito.';
  }

  function updateShareLinks() {
    const value = summary.value.trim();
    const available = value.length > 0;
    copyButton.disabled = !available;
    [emailLink, whatsappLink].forEach(link => {
      link.disabled = !available;
      if (!available) delete link.dataset.destination;
    });
    const body = encodeURIComponent(value.replace(/\p{Surrogate}/gu, '\uFFFD'));
    const email = `mailto:${YAKAR.email}`;
    const chat = `https://wa.me/${YAKAR.whatsapp}`;
    const deadline = quoteDeadline.value;
    const time = quoteDeadlineTime.value;
    // Include the deadline only while the editable summary confirms it.
    const closingLines = value.split('\n').filter(line => line.startsWith('Fecha límite para recibir cotizaciones:'));
    const expected = 'Fecha límite para recibir cotizaciones: ' + deadline.split('-').reverse().join('/') +
      (time ? ` a las ${time} (hora de Perú)` : '');
    const closing = deadline && closingLines.length === 1 && closingLines[0] === expected
      ? ` | Cierre ${deadline}${time ? ' ' + time + ' PET' : ''}` : '';
    const reference = consultationReference ? ' | ' + consultationReference : '';
    const subject = encodeURIComponent('Solicitud de cotización | YAKAR' + closing + reference);
    const emailWithBody = `${email}?subject=${subject}&body=${body}`;
    const chatWithBody = `${chat}?text=${body}`;
    // Keep full links short for webviews and local clients with tighter URL limits.
    const needsPaste = Math.max(emailWithBody.length, chatWithBody.length) > 1800;
    longSummary.hidden = !needsPaste;
    copyButton.classList.toggle('outline', !needsPaste);
    whatsappLink.classList.toggle('outline', needsPaste);
    if (needsPaste && actions.firstElementChild !== copyButton) actions.prepend(copyButton);
    if (!needsPaste && actions.firstElementChild !== whatsappLink) emailLink.after(copyButton);
    emailLink.textContent = needsPaste ? 'Abrir correo' : 'Abrir correo para enviar';
    whatsappLink.textContent = needsPaste ? 'Abrir WhatsApp' : 'Abrir WhatsApp para enviar';
    if (available) {
      emailLink.dataset.destination = needsPaste ? `${email}?subject=${subject}` : emailWithBody;
      whatsappLink.dataset.destination = needsPaste ? chat : chatWithBody;
    } else {
      status.textContent = 'El resumen está vacío. Escribe tu consulta o vuelve al formulario.';
    }
  }

  function clearErrors() {
    errors.hidden = true;
    errors.querySelector('ul').replaceChildren();
    form.querySelectorAll('[aria-invalid]').forEach(field => field.removeAttribute('aria-invalid'));
    form.querySelectorAll('[data-field-error]').forEach(message => {
      const field = document.getElementById(message.dataset.fieldError);
      const ids = (field?.getAttribute('aria-describedby') || '').split(' ').filter(id => id && id !== message.id);
      if (field) {
        if (ids.length) field.setAttribute('aria-describedby', ids.join(' '));
        else field.removeAttribute('aria-describedby');
      }
      message.remove();
    });
  }

  function validate() {
    clearErrors();
    const issues = [];
    function issue(name, text) { issues.push({field: form.elements.namedItem(name), text}); }
    if (!form.querySelector('input[name="definition"]:checked')) issues.push({field: document.getElementById('route-defined'), text: 'Elige si tienes una especificación o necesitas ayuda para estructurarla.'});
    if (!family.value && helpRoute.checked) family.value = 'Por definir';
    if (!family.value) issue('family', 'Elige una línea de producto. Si aún no la conoces, selecciona Por definir.');
    if (!need.value.trim()) issue('need', 'Cuéntanos qué necesitas o qué resultado buscas.');
    if (!form.elements.namedItem('contact').value.trim()) issue('contact', 'Indica tu nombre para dirigirnos a ti.');
    const email = form.elements.namedItem('email');
    const phone = form.elements.namedItem('phone');
    email.value = email.value.trim();
    phone.value = phone.value.trim();
    if (!email.value && !phone.value) issue('email', 'Escribe un correo o un teléfono. Con uno de los dos basta.');
    if (email.value && !email.validity.valid) issue('email', 'Revisa el correo. Ejemplo: nombre@empresa.pe.');
    const digits = phone.value.replace(/\D/g, '');
    if (phone.value && (!/^\+?[0-9() .-]+$/.test(phone.value) || digits.length < 7 || digits.length > 15 || /^(\d)\1+$/.test(digits))) issue('phone', 'Revisa el teléfono: incluye entre 7 y 15 dígitos y, si corresponde, el código de país.');
    if (quoteDeadlineTime.value && !quoteDeadline.value) issue('quoteDeadline', 'Indica la fecha de cierre junto con la hora límite.');
    if (!issues.length) return true;
    for (const {field, text} of issues) {
      // Optional purchase details may be collapsed; reveal invalid fields.
      for (let parent = field.parentElement; parent; parent = parent.parentElement) {
        if (parent.tagName === 'DETAILS') parent.open = true;
      }
      field.setAttribute('aria-invalid', 'true');
      const message = document.createElement('small');
      message.id = `${field.id}-error`;
      message.dataset.fieldError = field.id;
      message.className = 'field-error';
      message.textContent = text;
      field.after(message);
      field.setAttribute('aria-describedby', [field.getAttribute('aria-describedby'), message.id].filter(Boolean).join(' '));
      const li = document.createElement('li');
      const link = document.createElement('a');
      link.href = '#' + field.id;
      link.textContent = text;
      link.addEventListener('click', event => {
        event.preventDefault();
        field.focus({preventScroll: true});
        scrollToElement(field);
      });
      li.append(link);
      errors.querySelector('ul').append(li);
    }
    errors.hidden = false;
    errors.focus({preventScroll: true});
    scrollToElement(errors);
    return false;
  }

  family.addEventListener('change', updateHint);
  form.querySelectorAll('input[name="definition"]').forEach(input => input.addEventListener('change', () => {
    if (helpRoute.checked && !family.value) family.value = 'Por definir';
    updateHint();
  }));
  document.querySelectorAll('a[href="#request-start"]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      showForm();
      if (link.dataset.requestRoute === 'help') {
        helpRoute.checked = true;
        if (!family.value) family.value = 'Por definir';
      }
      const value = link.dataset.requestFamily;
      if ([...family.options].some(option => option.value === value)) family.value = value;
      updateHint();
      if (link.dataset.requestRoute === 'help') {
        need.focus({preventScroll: true});
        scrollToElement(need);
      } else {
        const route = form.querySelector('input[name="definition"]:checked') || form.elements.namedItem('route-defined');
        route.focus({preventScroll: true});
        scrollToElement(route.labels[0]);
      }
    });
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!validate()) return;
    ensureConsultationReference();
    const data = new FormData(form);
    const signature = JSON.stringify([...data.entries()]);
    if (signature !== lastForm || !summary.value.trim()) {
      const value = name => String(data.get(name) || '').trim();
      function dateFor(name) {
        if (!value(name)) return '';
        const [year, month, day] = value(name).split('-');
        return `${day}/${month}/${year}`;
      }
      const closingTime = value('quoteDeadlineTime');
      const closing = dateFor('quoteDeadline');
      const fields = [
        ['Punto de partida', value('definition')],
        ['Cómo nos encontró (declarado)', discoveryLabels[value('discoverySource')] || ''],
        ['Referencia de campaña (compartida voluntariamente)', window.yakarCampaign?.selectedCode(location.search,value('campaignReference')) || ''],
        ['Tipo de requerimiento', value('family')],
        ['Contacto', value('contact')],
        ['Correo', value('email')],
        ['Teléfono', value('phone')],
        ['Empresa u organización', value('company')],
        ['Cantidad o alcance aproximado', value('quantity')],
        ['Referencia de compra', value('purchaseReference')],
        ['Fecha límite para recibir cotizaciones', closing && closingTime ? `${closing} a las ${closingTime} (hora de Perú)` : closing],
        ['Fecha requerida de entrega', dateFor('neededBy')],
        ['Ubicación o entrega', value('location')],
        ['Condiciones de recepción', value('deliveryConditions')],
        ['Resultado o criterio esperado', value('successCriteria')],
        ['Condición crítica', value('criticalConstraint')],
        ['Visita a la web (declarada)', ({first:'Primera visita',return:'Ya había visitado la web',unsure:'No lo recuerda'})[value('visit')] || '']
      ];
      summary.value = [
        'YAKAR — RESUMEN DE REQUERIMIENTO', '',
        ...(consultationReference ? ['Referencia de consulta web: ' + consultationReference, ''] : []),
        ...(value('guideLine') ? ['Guía consultada: ' + value('guideLine')] : []),
        ...fields.filter(([, text]) => text).map(([label, text]) => `${label}: ${text}`),
        '', 'NECESIDAD Y CONTEXTO', value('need'), '',
        'Disponibilidad, precio y plazo se confirman en la propuesta.'
      ].join('\n');
      window.yakarMeasure?.('summary_prepared');
      lastForm = signature;
    }
    updateShareLinks();
    form.hidden = true;
    if (intro) intro.hidden = true;
    review.hidden = false;
    status.textContent = '';
    if (step) step.textContent = 'PASO 2 DE 2';
    heading.focus({preventScroll: true});
    card.scrollIntoView({block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth'});
  });

  summary.addEventListener('input', () => { status.textContent = ''; updateShareLinks(); });
  [emailLink, whatsappLink].forEach(link => {
    link.addEventListener('click', event => {
      if (link.disabled || !link.dataset.destination || !summary.value.trim()) {
        event.preventDefault();
        status.textContent = 'Completa el resumen antes de compartirlo.';
        return;
      }
      if (link === emailLink) window.location.assign(link.dataset.destination);
      else window.open(link.dataset.destination, '_blank', 'noopener,noreferrer');
      window.yakarMeasure?.(link === emailLink ? 'email_opened' : 'whatsapp_opened');
      status.textContent = !longSummary.hidden
        ? 'Copia el resumen si aún no lo hiciste, pégalo en la aplicación y pulsa Enviar.'
        : link === emailLink
        ? 'Revisa el correo y pulsa Enviar en tu aplicación. Si no se abre o falta texto, copia el resumen y escríbenos a ' + YAKAR.email + '.'
        : 'Revisa el mensaje y pulsa Enviar en WhatsApp. Si no se abre o falta texto, copia el resumen y escríbenos al +51 973 669 004.';
    });
  });
  backButton.addEventListener('click', () => {
    showForm();
    need.focus({preventScroll: true});
    scrollToElement(need);
  });
  copyButton.addEventListener('click', async () => {
    if (!summary.value.trim()) return;
    const summarySignature = signature();
    try {
      if (!navigator.clipboard || !window.isSecureContext) throw new Error('Copia manual requerida');
      await navigator.clipboard.writeText(summary.value);
      copiedSignature = summarySignature;
      window.yakarMeasure?.('summary_copied');
      status.textContent = 'Resumen copiado. Pégalo en tu correo o WhatsApp y envíalo desde allí.';
    } catch {
      summary.focus();
      summary.select();
      status.textContent = 'El texto está seleccionado. Usa Ctrl+C / Cmd+C o la opción Copiar de tu dispositivo.';
    }
  });

  form.noValidate = true;
  updateHint();
  updateShareLinks();
  showForm();
}

/* Inicio */

document.addEventListener('DOMContentLoaded', () => {
  initializeMenu();
  initializeRoadmap();
  initializeRequest();
  initializeReturnReview();
});

/* Preferencia local y voluntaria; nunca se persisten datos del requerimiento. */
function initializeReturnReview() {
  const panel=document.querySelector('.return-review');
  const edition=document.querySelector('.perspective-edition time')?.getAttribute('datetime');
  if(!panel||!edition)return;
  const key='yakar.perspectiva.review.v1';
  const tasks=[...panel.querySelectorAll('[data-review-task]')];
  const remember=panel.querySelector('[data-review-remember]');
  const status=panel.querySelector('[data-review-progress]');
  const storage=panel.querySelector('[data-review-storage]');
  const editionStatus=panel.querySelector('[data-review-edition]');
  let saved=null;
  try {const raw=localStorage.getItem(key);if(raw&&raw.length<500){const v=JSON.parse(raw);if(v&&typeof v.edition==='string'&&/^20\d{2}-\d{2}-\d{2}$/.test(v.edition)&&Array.isArray(v.done)&&v.done.length===3&&v.done.every(x=>typeof x==='boolean'))saved=v;}}catch{/* Sin almacenamiento: la lista sigue disponible en esta página. */}
  if(saved){remember.checked=true;if(saved.edition===edition)tasks.forEach((t,i)=>{t.checked=saved.done[i];});}
  editionStatus.textContent=saved&&saved.edition!==edition?'Hay una edición distinta a tu última revisión. Esta lista comienza sin marcas para que revises el contenido actual.':saved?'Tu revisión guardada está lista para continuar.':'Una revisión breve para aplicar lo que leíste.';
  function render(){const n=tasks.filter(t=>t.checked).length;panel.querySelector('progress').value=n;status.textContent=n+' de 3 puntos marcados. '+(n===3?'Lista revisada. Confirma los detalles pendientes antes de solicitar una propuesta.':'Avanza a tu ritmo; marca únicamente lo que comprobaste.');}
  function persist(){if(!remember.checked)return;try{localStorage.setItem(key,JSON.stringify({edition,done:tasks.map(t=>t.checked)}));storage.textContent='Revisión guardada en este navegador.';}catch{storage.textContent='Este navegador no permitió guardar. Puedes usar la lista mientras esta página siga abierta.';}}
  tasks.forEach(t=>t.addEventListener('change',()=>{render();persist();}));
  remember.addEventListener('change',()=>{if(remember.checked)persist();else{try{localStorage.removeItem(key);storage.textContent='Recordatorio local desactivado. Las marcas actuales solo permanecen en esta página.';}catch{storage.textContent='No pudimos borrar el dato local. Puedes eliminarlo desde los datos de este sitio en tu navegador.';}}});
  panel.querySelector('[data-review-clear]').addEventListener('click',()=>{tasks.forEach(t=>{t.checked=false;});remember.checked=false;render();try{localStorage.removeItem(key);storage.textContent='Revisión borrada de este navegador.';}catch{storage.textContent='La lista se reinició, pero no pudimos borrar el dato local. Revisa los datos de este sitio en tu navegador.';}});
  render();panel.hidden=false;
}
