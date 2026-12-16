import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync } from 'node:zlib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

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

/**
 * Packs I2FLabs locales and static VFS assets into a single HTTP-Range seekable
 * HF1 binary container (`public/i2flabs.<hash>.hfold`).
 */
export function buildI2FLabsHfoldArchive(projectRoot) {
  const rawPayloads = [
    ...collectLocaleSlices(projectRoot),
    ...collectPublicAssetSlices(projectRoot),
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
  const contentHash = fnv1aHex(body);
  const footer = Buffer.alloc(8);
  footer.writeUInt32LE(fnv1a32(body), 0);
  footer.write('1FH\0', 4, 'ascii');

  const buffer = Buffer.concat([body, footer]);
  return {
    buffer,
    slices,
    dirBytes: dirBuf.length,
    dirEnd: HFOLD_HEADER_BYTES + dirBuf.length,
    totalRawBytes,
    contentHash,
  };
}

export function writeI2FLabsHfoldArchive(projectRoot = rootDir) {
  const result = buildI2FLabsHfoldArchive(projectRoot);
  const publicDir = path.resolve(projectRoot, 'public');
  fs.mkdirSync(publicDir, { recursive: true });

  for (const name of fs.readdirSync(publicDir)) {
    if (/^i2flabs(?:\.[a-f0-9]+)?\.hfold$/i.test(name)) {
      fs.rmSync(path.join(publicDir, name), { force: true });
    }
  }

  const fileName = `i2flabs.${result.contentHash}.hfold`;
  const publicOut = path.join(publicDir, fileName);
  fs.writeFileSync(publicOut, result.buffer);

  const manifestPath = path.resolve(projectRoot, 'src/data/hfoldManifest.ts');
  const manifestCode = `// Auto-generated by scripts/hfoldPacker.mjs — content-hashed immutable HyperFold container
export const HFOLD_HASH = '${result.contentHash}';
export const HFOLD_URL = '/${fileName}';
export const HFOLD_SLICE_COUNT = ${result.slices.length};
export const HFOLD_DIR_END = ${result.dirEnd};
export const HFOLD_BYTES = ${result.buffer.length};
`;
  fs.writeFileSync(manifestPath, manifestCode, 'utf8');

  return {
    ...result,
    fileName,
    outPath: publicOut,
    manifestPath,
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const hfold = writeI2FLabsHfoldArchive(rootDir);
  const ratio = ((1 - hfold.buffer.length / Math.max(1, hfold.totalRawBytes)) * 100).toFixed(1);
  console.log(
    `[HyperFold] Packed public/${hfold.fileName} (${(hfold.buffer.length / 1024).toFixed(1)} KB / ${hfold.slices.length} slices, dirEnd ${hfold.dirEnd} B, raw ${(hfold.totalRawBytes / 1024).toFixed(1)} KB, saved ${ratio}%)`
  );
}
