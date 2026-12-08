# Despliegue en Railway

Adaptación del 6 de diciembre de 2026. La web se compila como servidor Node autónomo (`@astrojs/node`, modo `standalone`) y Railway la ejecuta con `npm start`. Sustituye al destino Vercel descrito en documentos anteriores; las referencias históricas a Vercel de la auditoría y de las guías A01–A41 se conservan como registro.

Lo verificado es local: compilación, pruebas y un arranque del servidor compilado simulando las cabeceras del proxy. No se ha creado ningún servicio ni desplegado nada en Railway.

## Qué cambia en el repositorio

| Pieza | Antes | Ahora |
| --- | --- | --- |
| Adaptador | `@astrojs/vercel` | `@astrojs/node` en modo `standalone` ([astro.config.mjs](../astro.config.mjs)) |
| Arranque | `npm start` lanzaba el modo desarrollo | `npm start` ejecuta [scripts/start-production.mjs](../scripts/start-production.mjs): servidor compilado en `0.0.0.0` y el `PORT` que asigne Railway. En local se sigue usando `npm run dev` |
| Origen de la petición | Lo resolvía Vercel | `security.allowedDomains` solo acepta `akrasia.studio`, `www.akrasia.studio` y el dominio provisional de Railway (`RAILWAY_PUBLIC_DOMAIN`) como host reenviado |
| IP del visitante | `x-vercel-forwarded-for` | `X-Real-IP`, y solo cuando el proceso corre en Railway (`RAILWAY_ENVIRONMENT_ID` y `RAILWAY_SERVICE_ID`). Se aplica a las cuotas del chat, a las reservas y al límite de intentos de acceso al panel |
| Variables en ejecución | `import.meta.env` completo | [src/lib/server-env.ts](../src/lib/server-env.ts) combina el entorno compilado con `process.env` |
| Limpieza de datos | Sin programador | [.github/workflows/retention.yml](../.github/workflows/retention.yml), diario, inactivo hasta configurar su secreto |
| Dependencias | Astro 7.3.5 | Astro 7.4.14: corrige dos avisos de seguridad, uno de ellos del endpoint de imágenes del adaptador Node en sistemas de archivos que distinguen mayúsculas, como el de Railway. `npm audit` queda en cero |

### Variables privadas en producción

La compilación de producción de Astro solo conserva en `import.meta.env`, usado como objeto completo, las claves privadas citadas literalmente en cada archivo. El chat, las reservas, el historial del visitante, la limpieza y `/api/health` pasaban ese objeto a sus lectores de configuración, que habrían recibido un entorno sin `CHAT_ORIGIN`, `CHAT_SESSION_SECRET` ni las claves de Supabase, y habrían respondido 503 en cualquier alojamiento. Las pruebas no lo detectaban porque no ejecutan el servidor compilado; en modo desarrollo el objeto sí está completo. `serverEnv()` lo corrige leyendo además el entorno del proceso.

Las referencias directas (`import.meta.env.SUPABASE_URL` y similares) se siguen resolviendo al compilar. Por eso las variables deben existir en el servicio de Railway **antes** de la compilación; Railway las expone en ese paso y recompila al cambiarlas.

## Pasos en Railway

1. Crear un proyecto y un servicio desde el repositorio de GitHub, rama `master`. Railpack detecta Node 24 por `engines.node` y `.nvmrc`, compila con `npm run build` y arranca con `npm start`; no hace falta archivo de configuración de Railway (el formato `railway.json` está retirado para servicios nuevos).
2. Definir en el servicio todas las variables de [.env.example](../.env.example) antes del primer despliegue. `PORT`, `HOST` y las `RAILWAY_*` no se definen a mano.
3. Elegir una región europea para el servicio.
4. Configurar como comprobación de salud la ruta `/robots.txt` (estática, sin dependencias externas). `/api/health` exige sesión administrativa y no sirve para esto.
5. Generar el dominio provisional `*.up.railway.app` y validar ahí antes de tocar el DNS. Para probar el chat y el panel en ese dominio, `SITE_URL`, `DASHBOARD_ORIGIN` y `CHAT_ORIGIN` deben apuntar temporalmente a él y volver a `https://akrasia.studio` al terminar.
6. Añadir los dominios `akrasia.studio` y `www.akrasia.studio`. Railway entrega para cada uno un registro CNAME y un TXT de verificación; ambos son obligatorios.

## DNS

Railway pide un CNAME también para el dominio raíz, lo que exige un DNS con «CNAME flattening» o registros ALIAS. La documentación de Railway cita a Hostinger entre los proveedores que no lo admiten y recomienda delegar los nameservers en Cloudflare. El dominio puede seguir registrado en Hostinger; solo cambia quién sirve el DNS.

Con Cloudflare delante, Railway indica usar el modo SSL/TLS «Full» (no «Full (Strict)»). Si se activa el proxy de Cloudflare, comprobar en real qué IP llega en `X-Real-IP`: si fuera la de Cloudflare, las cuotas por IP agruparían a todos los visitantes y habría que dejar esos registros en «solo DNS».

Los registros de correo (MX del buzón `info@` y SPF/DKIM de Resend) se crean en el mismo proveedor de DNS.

## Tareas programadas

Ambas viven en GitHub Actions y comparten la variable de repositorio `AKRASIA_APP_URL` (`https://akrasia.studio`, sin barra final):

- Avisos y recordatorios: secreto `INTEGRATION_WORKER_SECRET`, cada 5 minutos.
- Limpieza de datos caducados: secreto `RETENTION_CRON_SECRET`, una vez al día. Cada ejecución procesa un lote (`RETENTION_BATCH_SIZE`); puede lanzarse a mano desde Actions si hay acumulación.

Los secretos deben coincidir con las variables del servicio. Sin ellos, los flujos terminan con un aviso y no llaman a la web.

## Pendiente de validar en real

- Que `X-Real-IP` contiene la IP del visitante y que el proxy descarta el valor enviado por el cliente. La documentación de Railway describe la cabecera pero no detalla la sobrescritura.
- Cookies del panel (`__Host-`), redirecciones y cabeceras `no-store` en el dominio definitivo.
- Binarios Linux de Sharp y memoria del servicio bajo carga.
- Streaming del chat y su corte al desconectar. Ya no hay límite de 60 segundos de función; el plazo efectivo es `CHAT_PROVIDER_TIMEOUT_MS`.
- Los estáticos se sirven desde el propio proceso, en una sola región y sin CDN.
