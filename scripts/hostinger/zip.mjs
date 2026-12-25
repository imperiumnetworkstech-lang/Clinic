/**
 * Makes expressions-dental-website.zip, ready for Hostinger → Add website → Web app → Upload.
 * Usage, from the project folder, after building the frontend: node scripts/hostinger/zip.mjs
 */
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const frontend = path.join(root, 'frontend');
const stage = path.join(root, 'release/website-hostinger');
const fromFrontend = createRequire(path.join(frontend, 'package.json'));
const { build } = createRequire(fromFrontend.resolve('vite'))('esbuild');
const fromServe = createRequire(fromFrontend.resolve('@react-router/serve/package.json'));

rmSync(stage, { recursive: true, force: true });
mkdirSync(stage, { recursive: true });

// Firebase is loaded only once it is set up, so the public pages never depend on it.
const lazyFirebase = {
  name: 'lazy-firebase',
  setup({ onResolve, onLoad }) {
    const names = {
      'firebase-admin/app': ['cert', 'getApps', 'initializeApp'],
      'firebase-admin/auth': ['getAuth'],
      'firebase-admin/firestore': ['initializeFirestore'],
    };
    onResolve({ filter: /^firebase-admin/ }, ({ path: id, namespace }) => {
      if (namespace === 'lazy') return { path: './firebase.js', external: true };
      if (!names[id]) throw new Error(`Add ${id} to lazyFirebase in scripts/hostinger/zip.mjs`);
      return { path: id, namespace: 'lazy' };
    });
    onLoad({ filter: /.*/, namespace: 'lazy' }, ({ path: id }) => ({
      contents: names[id]
        .map(
          (name) =>
            `exports.${name} = (...args) => require('firebase-admin/bundled').${name}(...args);`,
        )
        .join('\n'),
    }));
  },
};

// One plain CommonJS file: Hostinger's launcher loads the entry file with require(), which
// cannot read ES modules on older Node versions.
await build({
  entryPoints: [path.join(import.meta.dirname, 'server.js')],
  outfile: path.join(stage, 'server.js'),
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node18',
  plugins: [lazyFirebase],
  alias: {
    '@react-router/express': fromServe.resolve('@react-router/express'),
    express: fromServe.resolve('express'),
  },
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'warning',
});

cpSync(path.join(frontend, 'build/client'), path.join(stage, 'client'), { recursive: true });

// Firebase goes in the zip too: Hostinger doesn't reliably install it.
await build({
  stdin: {
    contents: ['app', 'auth', 'firestore']
      .map((part) => `export * from 'firebase-admin/${part}';`)
      .join('\n'),
    resolveDir: frontend,
  },
  outfile: path.join(stage, 'firebase.js'),
  bundle: true,
  minify: true,
  keepNames: true,
  platform: 'node',
  format: 'cjs',
  target: 'node18',
  logLevel: 'warning',
});

const pkg = {
  name: 'expressions-dental-website',
  version: '1.0.0',
  private: true,
  main: 'server.js',
  engines: { node: '>=18' },
  scripts: { start: 'node server.js' },
  // Express is already bundled; listing it lets Hostinger recognise the kind of app.
  dependencies: { express: fromServe('express/package.json').version },
};
writeFileSync(path.join(stage, 'package.json'), `${JSON.stringify(pkg, null, 2)}\n`);

const zip = path.join(root, 'expressions-dental-website.zip');
rmSync(zip, { force: true });
const tar = process.platform === 'win32' ? 'C:/Windows/System32/tar.exe' : 'bsdtar';
execFileSync(tar, ['-a', '-cf', zip, '-C', stage, ...readdirSync(stage)]);
