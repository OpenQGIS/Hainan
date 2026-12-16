import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import sharp from 'sharp';

function localDataApiPlugin(): Plugin {
  const dataDir = path.resolve(process.cwd(), 'public', 'data');
  const poisFile = path.join(dataDir, 'pois.json');
  const imagesDir = path.join(dataDir, 'images');

  return {
    name: 'local-data-api',
    configureServer(server) {
      server.middlewares.use('/api/pois', (req, res, next) => {
        if (req.method !== 'POST') return next();

        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', () => {
          try {
            const parsed = JSON.parse(body);
            if (!parsed || !Array.isArray(parsed.pois)) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Invalid payload: pois array required' }));
              return;
            }
            fs.mkdirSync(dataDir, { recursive: true });
            const output = {
              title: parsed.title || '海南环岛图志',
              crs: parsed.crs === 'WGS-84' ? 'WGS-84' : 'GCJ-02',
              updatedAt: new Date().toISOString().slice(0, 10),
              pois: parsed.pois,
            };
            fs.writeFileSync(poisFile, JSON.stringify(output, null, 2) + '\n', 'utf-8');
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true, count: output.pois.length }));
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({ error: err instanceof Error ? err.message : 'Save failed' })
            );
          }
        });
      });

      server.middlewares.use('/api/upload-image', (req, res, next) => {
        if (req.method !== 'POST') return next();

        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', () => {
          try {
            const { filename, dataBase64, prefix } = JSON.parse(body) as {
              filename?: string;
              dataBase64?: string;
              prefix?: string;
            };
            if (!filename || !dataBase64) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'filename and dataBase64 are required' }));
              return;
            }

            const ext = path.extname(filename).toLowerCase() || '.jpg';
            const allowedExt = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg']);
            const safeExt = allowedExt.has(ext) ? ext : '.jpg';
            const safeBase =
              path
                .basename(filename, ext)
                .replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]+/g, '_')
                .replace(/^_+|_+$/g, '')
                .slice(0, 48) || 'photo';

            const safePrefix = prefix
              ? prefix.replace(/[^a-zA-Z0-9\u4e00-\u9fa5-]+/g, '').trim()
              : '';

            fs.mkdirSync(imagesDir, { recursive: true });

            // Avoid duplicating region prefix if filename already starts with it (e.g. "保亭七仙岭_1" or "保亭_七仙岭_1")
            let baseName = safeBase;
            if (safePrefix) {
              if (baseName.startsWith(`${safePrefix}_`)) {
                // already prefixed cleanly
              } else if (baseName.startsWith(safePrefix)) {
                baseName = `${safePrefix}_${baseName.slice(safePrefix.length).replace(/^_+/, '')}`;
              } else {
                baseName = `${safePrefix}_${baseName}`;
              }
            }

            let finalName = `${baseName}${safeExt}`;
            let counter = 2;
            while (fs.existsSync(path.join(imagesDir, finalName))) {
              finalName = `${baseName}_${counter}${safeExt}`;
              counter += 1;
            }

            const fullPath = path.join(imagesDir, finalName);
            const pureBase64 = dataBase64.replace(/^data:[^;]+;base64,/, '');
            const fileBuffer = Buffer.from(pureBase64, 'base64');
            fs.writeFileSync(fullPath, fileBuffer);

            // Auto-generate 320px WebP thumbnail asynchronously
            if (safeExt !== '.svg' && safeExt !== '.gif') {
              const thumbsDir = path.join(imagesDir, 'thumbs');
              fs.mkdirSync(thumbsDir, { recursive: true });
              const thumbPath = path.join(thumbsDir, `${finalName}.webp`);
              sharp(fileBuffer)
                .rotate()
                .resize({ width: 320, withoutEnlargement: true })
                .webp({ quality: 76 })
                .toFile(thumbPath)
                .catch(() => {
                  // Thumbnail failure should not block original upload
                });
            }

            const relUrl = `images/${finalName}`;

            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true, url: relUrl }));
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({ error: err instanceof Error ? err.message : 'Upload failed' })
            );
          }
        });
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), localDataApiPlugin()],
  server: {
    port: 5173,
    open: false,
  },
});
