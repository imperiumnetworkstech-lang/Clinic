import path from 'node:path';
import { createRequestHandler } from '@react-router/express';
import express from 'express';
import * as build from '../../frontend/build/server/index.js';

// Shows the reason in Hostinger's runtime logs if the site ever stops.
process.on('uncaughtException', (error) => {
  console.error('Website stopped:', error);
  process.exit(1);
});

/** The website's server on Hostinger. scripts/hostinger/zip.mjs bundles it into server.js. */
const here = __dirname; // the bundle is CommonJS

// Hostinger replaces the app's folder on every upload, so photos added in /admin are kept
// beside it, in the domain's own folder.
const [domainFolder, inside] = here.split(`${path.sep}hbuilds${path.sep}`);
if (inside) process.env.MEDIA_DIR ??= path.join(domainFolder, 'website-media');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);
app.use((_req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Strict-Transport-Security': 'max-age=31536000',
  });
  next();
});
const year = { immutable: true, maxAge: '1y', index: false };
app.use('/assets', express.static(path.join(here, 'client/assets'), year));
app.use('/images', express.static(path.join(here, 'client/images'), year));
app.use(express.static(path.join(here, 'client'), { maxAge: '1h', index: false }));
app.use(createRequestHandler({ build, mode: 'production' }));
app.listen(process.env.PORT || 3000);
