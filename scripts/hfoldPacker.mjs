import fs from 'node:fs';
import path from 'node:path';
import { deflateRawSync } from 'node:zlib';

const HFOLD_HEADER_BYTES = 24;
const HFOLD_VERSION = 1;
const HFOLD_FLAG_DEFLATE_RAW = 0x0001;

const ASSET_SLICE_CANDIDATES = [
  { file: 'public/llms.txt', urlPath: '/llms.txt', mime: 'text/plain; charset=utf-8' },
  { file: 'public/site.webmanifest', urlPath: '/site.webmanifest', mime: 'application/manifest+json; charset=utf-8' },
  { file: 'public/i2f-brand-mark.png', urlPath: '/i2f-brand-mark.png', mime: 'image/png' },
  { file: 'public/i2flabs-logo-mark.png', urlPath: '/i2flabs-logo-mark.png', mime: 'image/png' },
  { file: 'public/partners/deepmind.svg', urlPath: '/partners/deepmind.svg', mime: 'image/svg+xml; charset=utf-8' },
  { file: 'public/partners/p1.png', urlPath: '/partners/p1.png', mime: 'image/png' },
  { file: 'public/partners/lachanso.png', urlPath: '/partners/lachanso.png', mime: 'image/png' },
  { file: 'public/favicon.svg', urlPath: '/favicon.svg', mime: 'image/svg+xml; charset=utf-8' },
  { file: 'public/favicon-16x16.png', urlPath: '/favicon-16x16.png', mime: 'image/png' },
  { file: 'public/favicon-32x32.png', urlPath: '/favicon-32x32.png', mime: 'image/png' },
  { file: 'public/favicon-48x48.png', urlPath: '/favicon-48x48.png', mime: 'image/png' },
  { file: 'public/favicon-96x96.png', urlPath: '/favicon-96x96.png', mime: 'image/png' },
  { file: 'public/favicon-192x192.png', urlPath: '/favicon-192x192.png', mime: 'image/png' },
];

export function fnv1a32(buf) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < buf.length; i += 1) {
    hash ^= buf[i];
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

function fnv1aHex(buf) {
  return fnv1a32(buf).toString(16).padStart(8, '0');
}

function collectLocaleSlices(projectRoot) {
  const locales = ['vi', 'en'];
  const slices = [];
  for (const lang of locales) {
    const filePath = path.resolve(projectRoot, `src/locales/${lang}.json`);
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      slices.push({
        id: `locale:${lang}`,
        rawBuf: Buffer.from(JSON.stringify(parsed), 'utf8'),
      });
    }
  }
  return slices;
}

function collectPublicAssetSlices(projectRoot) {
  const out = [];
  for (const item of ASSET_SLICE_CANDIDATES) {
    const abs = path.resolve(projectRoot, item.file);
    if (fs.existsSync(abs)) {
      out.push({
        id: `asset:${item.urlPath}`,
        rawBuf: fs.readFileSync(abs),
        mime: item.mime,
      });
    }
  }
  return out;
}

export function buildI2FLabsHfoldArchive(projectRoot, extraAssets = []) {
  const rawPayloads = [
    ...collectLocaleSlices(projectRoot),
    ...collectPublicAssetSlices(projectRoot),
    ...extraAssets,
  ];

  const prepared = rawPayloads.map(({ id, rawBuf, mime }) => {
    const compressedBuf = deflateRawSync(rawBuf, { level: 9 });
    return {
      id,
      mime,
      rawBytes: rawBuf.length,
      compressedBuf,
      hash: fnv1aHex(rawBuf),
    };
  });

  const totalRawBytes = prepared.reduce((acc, s) => acc + s.rawBytes, 0);

  let dirBuf = Buffer.alloc(0);
  let slices = [];
  let estimatedDirLen = 0;

  for (let pass = 0; pass < 5; pass += 1) {
    let cursor = HFOLD_HEADER_BYTES + estimatedDirLen;
    slices = prepared.map((item) => {
      const meta = {
        id: item.id,
        offset: cursor,
        compressedBytes: item.compressedBuf.length,
        rawBytes: item.rawBytes,
        hash: item.hash,
        ...(item.mime ? { mime: item.mime } : {}),
      };
      cursor += item.compressedBuf.length;
      return meta;
    });
    dirBuf = Buffer.from(JSON.stringify(slices), 'utf8');
    if (dirBuf.length === estimatedDirLen) break;
    estimatedDirLen = dirBuf.length;
  }

  const header = Buffer.alloc(HFOLD_HEADER_BYTES);
  header.write('HF1\0', 0, 'ascii');
  header.writeUInt16LE(HFOLD_VERSION, 4);
  header.writeUInt16LE(HFOLD_FLAG_DEFLATE_RAW, 6);
  header.writeUInt32LE(slices.length, 8);
  header.writeUInt32LE(HFOLD_HEADER_BYTES, 12);
  header.writeUInt32LE(dirBuf.length, 16);
  header.writeUInt32LE(totalRawBytes, 20);

  const body = Buffer.concat([header, dirBuf, ...prepared.map((s) => s.compressedBuf)]);
  const footer = Buffer.alloc(8);
  footer.writeUInt32LE(fnv1a32(body), 0);
  footer.write('1FH\0', 4, 'ascii');

  const buffer = Buffer.concat([body, footer]);
  return {
    buffer,
    slices,
    dirEnd: HFOLD_HEADER_BYTES + dirBuf.length,
    totalRawBytes,
  };
}

function serveHfoldWithRanges(archive, req, res) {
  const total = archive.length;
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.setHeader('X-HyperFold-Container', 'hfold-v1');

  if (req.method === 'HEAD') {
    res.setHeader('Content-Length', String(total));
    res.statusCode = 200;
    res.end();
    return;
  }

  const rangeHeader = req.headers.range;
  if (typeof rangeHeader === 'string' && rangeHeader.startsWith('bytes=')) {
    const [rawStart, rawEnd] = rangeHeader.slice(6).split('-');
    const start = rawStart ? Number.parseInt(rawStart, 10) : 0;
    const end = rawEnd ? Math.min(total - 1, Number.parseInt(rawEnd, 10)) : total - 1;
    if (Number.isFinite(start) && Number.isFinite(end) && start >= 0 && start <= end && start < total) {
      const slice = archive.subarray(start, end + 1);
      res.statusCode = 206;
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
      res.setHeader('Content-Length', String(slice.length));
      res.end(slice);
      return;
    }
    res.statusCode = 416;
    res.setHeader('Content-Range', `bytes */${total}`);
    res.end();
    return;
  }

  res.statusCode = 200;
  res.setHeader('Content-Length', String(total));
  res.end(archive);
}

function computeHfoldSourceHash(projectRoot) {
  const chunks = [];
  for (const slice of collectLocaleSlices(projectRoot)) {
    chunks.push(Buffer.from(slice.id, 'utf8'), slice.rawBuf);
  }
  for (const slice of collectPublicAssetSlices(projectRoot)) {
    chunks.push(Buffer.from(slice.id, 'utf8'), slice.rawBuf);
  }
  return fnv1aHex(Buffer.concat(chunks));
}

export function hfoldSitePackerPlugin(projectRoot) {
  let devArchive = null;
  const sourceHash = computeHfoldSourceHash(projectRoot);
  const hfoldFileName = `hfold-v3.${sourceHash}.hfold`;
  const hfoldUrl = `/${hfoldFileName}`;

  const getDevArchive = () => {
    if (!devArchive) {
      devArchive = buildI2FLabsHfoldArchive(projectRoot);
    }
    return devArchive;
  };

  return {
    name: 'i2flabs-hfold-site-packer',
    config() {
      return {
        define: {
          __HFOLD_URL__: JSON.stringify(hfoldUrl),
        },
      };
    },
    buildStart() {
      devArchive = buildI2FLabsHfoldArchive(projectRoot);
    },
    configureServer(server) {
      const localesDir = path.resolve(projectRoot, 'src/locales');
      server.watcher.on('change', (changedPath) => {
        if (path.resolve(changedPath).startsWith(localesDir)) {
          devArchive = null;
        }
      });
      server.middlewares.use(hfoldUrl, (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();
        serveHfoldWithRanges(getDevArchive().buffer, req, res);
      });
    },
    configurePreviewServer(server) {
      const distFile = path.resolve(projectRoot, 'dist', hfoldFileName);
      server.middlewares.use(hfoldUrl, (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();
        if (!fs.existsSync(distFile)) return next();
        serveHfoldWithRanges(fs.readFileSync(distFile), req, res);
      });
    },
    generateBundle(_options, bundle) {
      const chunkAssets = [];
      for (const item of Object.values(bundle)) {
        if (item.type === 'chunk' && !item.isEntry && item.fileName.endsWith('.js')) {
          chunkAssets.push({
            id: `asset:/${item.fileName}`,
            rawBuf: Buffer.from(item.code, 'utf8'),
            mime: 'application/javascript; charset=utf-8',
          });
        }
      }

      const built = buildI2FLabsHfoldArchive(projectRoot, chunkAssets);
      this.emitFile({
        type: 'asset',
        fileName: hfoldFileName,
        source: built.buffer,
      });

      const savedPct = ((1 - built.buffer.length / Math.max(1, built.totalRawBytes)) * 100).toFixed(1);
      console.log(
        `[HyperFold] Emitted dist/${hfoldFileName} (${(built.buffer.length / 1024).toFixed(1)} KB from ${(built.totalRawBytes / 1024).toFixed(1)} KB raw · -${savedPct}% · ${built.slices.length} slices incl. ${chunkAssets.length} lazy JS chunks)`
      );
    },
  };
}
