import tls from 'node:tls';
import { reactRouter } from '@react-router/dev/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

/**
 * Trusts the certificates this computer trusts, as browsers do. Antivirus that inspects secure
 * traffic signs it with its own certificate, and Node refuses that by default, so the local website
 * could not reach Firebase. Certificates are still checked, and only `dev` uses this.
 */
function trustThisComputer() {
  const trusted = [...tls.getCACertificates('default'), ...tls.getCACertificates('system')];
  tls.setDefaultCACertificates([...new Set(trusted)]);
}

export default defineConfig(({ command }) => {
  if (command === 'serve') trustThisComputer();
  return {
    plugins: [tailwindcss(), reactRouter()],
    // The E2E suite uses its own dependency cache so it never fights a running `pnpm dev`.
    ...(process.env.VITE_CACHE_DIR ? { cacheDir: process.env.VITE_CACHE_DIR } : {}),
    // Pre-bundle UI dependencies up front: if Vite discovers one mid-session it re-bundles,
    // and pages can end up with two copies of React ("Invalid hook call").
    optimizeDeps: {
      include: [
        // The workspace package itself is served from its build output so changes show up at
        // once; only its dependency is pre-bundled.
        '@edc/shared > zod',
        '@radix-ui/react-accordion',
        '@radix-ui/react-dialog',
        '@radix-ui/react-navigation-menu',
        'class-variance-authority',
        'clsx',
        'tailwind-merge',
        'lucide-react',
      ],
    },
    server: {
      port: 5173,
    },
  };
});
