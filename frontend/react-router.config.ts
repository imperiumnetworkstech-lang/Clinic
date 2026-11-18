import type { Config } from '@react-router/dev/config';
import { vercelPreset } from '@vercel/react-router/vite';

export default {
  // Public pages are server-rendered on every request (CDN-cached), per BUILD_PLAN decision D1.
  ssr: true,
  future: { v8_trailingSlashAwareDataRequests: true },
  // Vercel sets VERCEL during its builds; elsewhere (e.g. a Node host) build a plain Node server.
  presets: process.env.VERCEL ? [vercelPreset()] : [],
} satisfies Config;
