/**
 * Makes expressions-dental-website.zip, ready for Hostinger → Add website → Web app → Upload.
 * Usage, from the project folder, after building the frontend: node scripts/hostinger/zip.mjs
 */
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
      'firebase-admin/firestore': ['getFirestore'],
    };
    onResolve({ filter: /^firebase-admin/ }, ({ path: id, namespace }) => {
      if (namespace === 'lazy') return { path: id, external: true };
      if (!names[id]) throw new Error(`Add ${id} to lazyFirebase in scripts/hostinger/zip.mjs`);
      return { path: id, namespace: 'lazy' };
    });
    onLoad({ filter: /.*/, namespace: 'lazy' }, ({ path: id }) => ({
      contents: names[id]
        .map((name) => `exports.${name} = (...args) => require('${id}').${name}(...args);`)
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

// Original photos are never used by the pages. Clinic photos no page uses are left out too:
// some of them show patients' faces.
const source = readdirSync(path.join(frontend, 'app'), { recursive: true })
  .filter((file) => /\.tsx?$/.test(file))
  .map((file) => readFileSync(path.join(frontend, 'app', file), 'utf8'))
  .join('\n');
const unused = (file) => {
  const photo = /^(photo-\d+)-\d+\./.exec(path.basename(file))?.[1];
  return photo && !new RegExp(`\\b${photo}\\b`).test(source);
};
cpSync(path.join(frontend, 'build/client'), path.join(stage, 'client'), {
  recursive: true,
  filter: (file) => !file.replaceAll('\\', '/').endsWith('/images/original') && !unused(file),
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
  optionalDependencies: {
    'firebase-admin': JSON.parse(readFileSync(path.join(frontend, 'package.json'), 'utf8'))
      .dependencies['firebase-admin'],
  },
};
writeFileSync(path.join(stage, 'package.json'), `${JSON.stringify(pkg, null, 2)}\n`);

const zip = path.join(root, 'expressions-dental-website.zip');
rmSync(zip, { force: true });
const tar = process.platform === 'win32' ? 'C:/Windows/System32/tar.exe' : 'bsdtar';
execFileSync(tar, ['-a', '-cf', zip, '-C', stage, ...readdirSync(stage)]);
