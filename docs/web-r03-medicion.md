# Medición comercial R03 (uso interno)
- Propósito: observar intención comercial y fricciones, no atribuir ventas ni medir personas.
- Eventos añadidos: yakar_catalog_opened, yakar_quote_started, yakar_comparator_opened, yakar_supplier_info_opened. Todos son clics; los eventos ya existentes se conservan.
- No se activa la etiqueta previa aceptación. Parámetros fijos, ruta y referente saneados; no leer texto de formularios, búsquedas, enlaces con mensajes, nombres, correos ni teléfonos. Revocación mediante preferencia existente.
- Medir sesiones consentidas con inicio / sesiones consentidas con visita, con resumen / con inicio, con apertura de canal desde resumen / con resumen. Utilizar sesiones únicas del segmento y eventos ordenados temporalmente, no dividir clics brutos. Comparador, catálogo y proveedor son indicadores de intención separados.
- Canal abierto no demuestra consulta enviada o recibida; cotización real, pedido e ingresos requieren validación comercial independiente y datos autorizados. No inferir ventas de Analytics.
- No hay línea base R03 aún. Verificar que los eventos lleguen a GA4 y revisar configuración real de medición mejorada, evitando captura automática de enlaces o formularios con datos; no cambiar configuración externa sin autorización. Las pruebas usan un stub local, no datos reales.
- No se añaden servicios, suscripciones ni costos.
