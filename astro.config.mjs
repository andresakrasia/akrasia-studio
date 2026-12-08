import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import node from '@astrojs/node';

// Railway termina TLS en su proxy y reenvía por HTTP. Solo estos hosts pueden
// fijar el origen de la petición (X-Forwarded-Host/Proto); cualquier otro se ignora.
// RAILWAY_PUBLIC_DOMAIN lo aporta Railway en la compilación y permite validar el
// despliegue en su dominio provisional antes de apuntar el DNS.
const railwayDomain = /^[a-z0-9.-]+\.up\.railway\.app$/.test(process.env.RAILWAY_PUBLIC_DOMAIN || '')
  ? process.env.RAILWAY_PUBLIC_DOMAIN : null;
const allowedDomains = ['akrasia.studio', 'www.akrasia.studio', ...(railwayDomain ? [railwayDomain] : [])]
  .map(hostname => ({ hostname, protocol: 'https' }));

export default defineConfig({
  site: 'https://akrasia.studio',
  integrations: [react()],
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  security: { allowedDomains },
});
