# Publicar Perspectiva YAKAR

## Estructura vigente
- Inicio: resúmenes, checklist local voluntario y calendario. Conservar su funcionamiento.
- Archivo público: `perspectiva/index.html`, canonical terminado en `/perspectiva/`.
- Ediciones: `perspectiva/AAAA-MM-DD.html`, con fecha editorial, contenido completo, fuentes y URL propia. No reemplazar el contenido histórico de otra fecha.
- Primera edición publicada con esta estructura: 2026-11-01. Conserva el contexto de esa fecha, sin presentarlo como alerta actual.
- Compartir: `js/perspectiva-share.js`, CSS compartido y enlaces directos. Compartir exclusivamente el enlace público de la edición; nunca `location.href`, datos del requerimiento o parámetros de consulta.

## Cada nueva edición
1. Leer el head remoto y preservar cambios ajenos. Verificar fuentes primarias y fecha; diferenciar contexto del criterio YAKAR.
2. Crear la nueva página fechada siguiendo la edición actual. Revisar title, descripción, H1, canonical propio, Open Graph y Article/BreadcrumbList JSON-LD. Usar fechas reales; no actualizar la fecha de artículos antiguos para aparentar novedades.
3. Conservar las ediciones anteriores. Enlazar la nueva desde el archivo y actualizar resúmenes, fecha y checklist del inicio. Asignar a los artículos los identificadores `suministros`, `servicios` y `proyectos` y enlazar cada tarjeta del inicio directamente a su artículo. Vincular cada artículo con una guía vigente de productos cuando sea pertinente. La oferta pública se limita a seguridad industrial, textil industrial, suministros y equipamiento bajo pedido. Los identificadores históricos son editoriales. Los textos públicos describen alcance, responsables, riesgos y conformidad en lenguaje claro, sin nombrar marcos o normas de gestión. Mantener las referencias desde las guías hacia las ediciones históricas cuando sigan siendo pertinentes.
4. Actualizar todos los destinos de compartir, incluidos `data-perspective-share` y los enlaces WhatsApp/LinkedIn. Comprobar los destinos codificados: solo la URL pública sin datos de personas.
5. Añadir la nueva ruta exacta a TITLES en `js/analytics-consent.js`. Esta lista protege la privacidad; no sustituir por rutas arbitrarias ni títulos extraídos de campos del visitante. Conservar el bloqueo previo al consentimiento.
6. Incorporar la URL canonical de la nueva edición al sitemap sin eliminar ediciones previas. Actualizar las versiones de recursos solo cuando cambien.
7. Verificar estructura, enlaces, accesibilidad, consentimiento y acciones de compartir. Publicar con lease sobre el head fresco; comprobar GitHub Pages antes de anunciar éxito.
8. Si falla el acceso, la evidencia o la publicación, conservar la edición vigente y comunicar el bloqueo real.

## Medición y límites
Analytics permite páginas vistas de las rutas expresamente autorizadas. No se añaden conversiones de ventas, recepciones de mensajes ni indicadores de compartir sin una instrumentación verificada. Abrir un destino de compartir no demuestra que el visitante haya publicado o enviado el enlace.

El archivo se consulta sin JavaScript. Copiar enlace necesita JavaScript y permiso del navegador; si falla el portapapeles, se ofrece un campo para copiar manualmente. WhatsApp y LinkedIn usan enlaces activados por el visitante y no publican automáticamente.

SEO: canonical e inclusión en sitemap son señales de descubrimiento y preferencia; no garantizan indexación ni posición. Mantener pendiente la confirmación de lectura del sitemap y la evaluación de velocidad móvil con mediciones reales.

## Por qué existe y cómo se usa

Perspectiva es la ventana informativa de YAKAR para quienes compran, operan o reciben productos para minería e industria en el Perú. Sirve para convertir una duda de compra en acciones que los equipos puedan comprobar antes de comprometer presupuesto, fecha o conformidad. Expresa el rumbo de YAKAR como proveedor que define el alcance, sustenta sus compromisos y responde ante cambios.

Cada edición toma una situación de abastecimiento y plantea tres decisiones. Cada decisión explica qué sucede, qué propone YAKAR, quién puede aplicarlo y qué evidencia permite comprobar el resultado. Citas y ejemplos se identifican por separado. Cualquier cifra ilustrativa se presenta como tal. La edición termina con una lista breve de revisión y una acción útil, como consultar una guía, comparar ofertas o preparar un requerimiento. Desde la portada se puede leer, aplicar o compartir la edición. El archivo conserva las referencias anteriores.

| Pregunta editorial | Criterio para dejar la edición lista |
| --- | --- |
| ¿Por qué importa hoy? | Precisar qué error, demora o costo puede evitar Compras, Operaciones o Almacén. |
| ¿Para qué sirve? | Indicar qué decisión puede tomar el lector y qué información necesita para tomarla. |
| ¿Cómo se usa? | Dar un paso aplicable, la persona responsable y una comprobación concreta. |
| ¿En qué se apoya? | Identificar la fuente primaria, delimitar su alcance y distinguir la recomendación de YAKAR. |
| ¿Encaja con el rumbo de YAKAR? | Centrar la solución en productos bajo pedido y en la claridad del alcance, la entrega y la recepción. Las condiciones comerciales dependen de cada cotización. |

## Cola editorial y publicación semanal

1. Preparar una edición por domingo con anticipación. Su rama es `editorial/perspectiva-AAAA-MM-DD` y su PR apunta a `main`. Mientras se revisan contenido y enlaces, mantener ese PR en borrador. Marcarlo listo cuando la edición esté revisada. El flujo toma la fecha de Lima y selecciona la revisión exacta de esa rama.
2. Mantener una reserva de ediciones siguientes. El flujo publica ediciones preparadas y revisadas. El criterio, la verificación de fuentes y la revisión de vigencia forman parte de la preparación editorial.
3. El flujo semanal en GitHub Actions comienza el domingo a las 02:00 de Lima. Comprueba la integración con `main`, el alcance de archivos, las referencias internas, Consentimiento y la marca de los PDF. Si falta la edición de la fecha, hay conflictos o una validación falla, el flujo registra el bloqueo y se conserva la edición vigente.
4. Con una candidata válida, el flujo comprueba la ventana, publica un aviso, verifica su presencia en la web, integra el PR, comprueba GitHub Pages y los archivos públicos, y retira el aviso. Cada escritura comprueba nuevamente la ventana y el head remoto. Ante un fallo previo al retiro, intenta recuperar la versión anterior dentro de la ventana, siempre que el head siga siendo de la intervención.
5. Para comprobar una edición por anticipado, ejecutar manualmente el flujo con `fecha_laboratorio` y dejar desmarcado `publicar`. Si se pierde una ventana, preparar la edición para su siguiente fecha real y revisar su vigencia antes de marcarla lista.

### Activación en GitHub

El flujo se activa al fusionar su configuración en la rama predeterminada. La publicación usa una GitHub App de YAKAR instalada solo en este repositorio, con permisos de escritura en **Contents** y lectura de **Pull requests** y **Deployments**. El identificador se guarda en la variable `YAKAR_PAGES_APP_ID` y la clave privada en el secreto `YAKAR_PAGES_APP_PRIVATE_KEY`. La App debe poder avanzar la rama de publicación según las reglas del repositorio. Conservamos GitHub Pages con su fuente existente. Esto permite que los avances de rama de la App activen Pages y evita depender de una sesión o un recordatorio de ChatGPT.

Comprobar primero el modo de laboratorio. En la primera ejecución pública, confirmar los tres despliegues en GitHub Actions y la URL final de la edición. El estado de cada ejecución y los motivos de bloqueo quedan en GitHub Actions.
