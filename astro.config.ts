import { defineConfig } from 'astro/config';

// Vercel sets this to the production domain, custom domain included, so link previews always point somewhere real.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export default defineConfig({
  site: host ? `https://${host}` : 'http://localhost:4321',
});
