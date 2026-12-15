# Publicación de la web de YAKAR

## Ventana de producción

- Aplica a cualquier cambio de la web pública, incluidas ediciones de Perspectiva, correcciones, integraciones y reversiones ordinarias.
- Usa la zona horaria `America/Lima`. La ventana abre todos los días a las 01:00 y cierra a las 04:00. Coloca un aviso en la web mientras se realiza la intervención y retíralo después de verificar el servicio.
- Prepara, revisa y prueba cambios en una rama de trabajo. Inmediatamente antes de fusionar, actualizar la rama de publicación o activar cualquier despliegue público, ejecuta `bash scripts/verificar-ventana-publicacion.sh` y comprueba que queda tiempo para verificar el sitio antes del cierre. Si la comprobación falla o el tiempo es insuficiente, reprograma la publicación para la próxima ventana.
- Perspectiva YAKAR tiene su publicación semanal programada el domingo a las 02:00, hora de Lima, bajo esta misma política.
- Fuerza mayor: una intervención excepcional requiere autorización expresa de Gerencia para el incidente. Registra motivo, autorización, quién ejecutó, hora local y resultado de la verificación. La automatización ordinaria no aplica excepciones.
- Después de cada publicación, verifica la URL pública y el resultado del despliegue.

## Identidad documental YAKAR

- En cada documento propio, interno o externo, conserva el logo oficial sin deformarlo, los colores institucionales y la frase «Cumplir es parte del producto.». Cada página que pueda circular por separado debe identificar a Yakar Negocios E.I.R.L. En piezas comerciales incluye RUC 20612733261 y un canal de contacto.
- En formatos obligatorios de terceros conserva el original. Aplica la marca en la carta de acompañamiento si el formato impide personalizarlo. No modifiques documentos firmados ni versiones históricas.
- Revisa el resultado exportado, incluida la impresión. Identifica versión, responsable y estado en el registro interno. No atribuyas aprobación a Marketing o Gerencia sin evidencia. Conserva el editable y la copia emitida por separado.
- Para los PDF públicos ejecuta python tools/check-brand.py con PyMuPDF antes de publicar. Corrige cualquier fallo y revisa visualmente cada página. Si cambia el logo oficial, valida la imagen antes de renovar su huella de referencia.
