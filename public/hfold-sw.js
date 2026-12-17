/* I2FLabs HyperFold Virtual FS Service Worker (v2)
 * - Serves HTTP 206 Range slices of /i2flabs.hfold directly from RAM/Cache Storage in <1ms (Zero-RTT + Offline).
 * - Serves folded lazy JS chunks (/assets/*.js) and static assets (llms.txt, icons, brand marks, partner logos)
 *   directly from RAM via DecompressionStream('deflate-raw').
 * - Never intercepts /api/*, OAuth callbacks, or HTML navigation routes.
 */
const HFOLD_CACHE = 'i2flabs-hfold-v3';
const HFOLD_HEADER_BYTES = 24;
const HFOLD_PATH_RE = /^\/hfold-v3(?:\.[a-f0-9]+)?\.hfold$/i;
const DEFAULT_HFOLD_URL = '';

let activeHfoldUrl = DEFAULT_HFOLD_URL;
let vfsBuffer = null;
let vfsAssetIndex = null;
let vfsLoadPromise = null;

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith('i2flabs-hfold-') && k !== HFOLD_CACHE)
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (!event.data || event.data.type !== 'WARM_HFOLD_CACHE') return;
  const targetUrl =
    typeof event.data.hfoldUrl === 'string' && HFOLD_PATH_RE.test(event.data.hfoldUrl)
      ? event.data.hfoldUrl
      : activeHfoldUrl;
  event.waitUntil(warmArchiveToVfs(targetUrl));
});

function parseAssetIndex(bytes) {
  if (!bytes || bytes.byteLength < HFOLD_HEADER_BYTES) return null;
  if (
    bytes[0] !== 0x48 ||
    bytes[1] !== 0x46 ||
    bytes[2] !== 0x31 ||
    bytes[3] !== 0x00 ||
    bytes[4] !== 0x01 ||
    bytes[5] !== 0x00
  ) {
    return null;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const dirOffset = view.getUint32(12, true);
  const dirLength = view.getUint32(16, true);
  if (dirOffset + dirLength > bytes.byteLength) return null;
  try {
    const dirText = new TextDecoder('utf-8').decode(bytes.subarray(dirOffset, dirOffset + dirLength));
    const entries = JSON.parse(dirText);
    const map = new Map();
    for (let i = 0; i < entries.length; i += 1) {
      const entry = entries[i];
      if (typeof entry.id === 'string' && entry.id.startsWith('asset:')) {
        map.set(entry.id.slice(6), entry);
      }
    }
    return map;
  } catch {
    return null;
  }
}

async function ensureVfsFromCache(requestPath) {
  if (vfsBuffer && requestPath && activeHfoldUrl === requestPath) {
    return vfsBuffer;
  }
  if (vfsBuffer && !requestPath && activeHfoldUrl) {
    return vfsBuffer;
  }
  if (vfsLoadPromise) return vfsLoadPromise;

  vfsLoadPromise = (async () => {
    try {
      const cache = await caches.open(HFOLD_CACHE);
      let cached = requestPath ? await cache.match(requestPath) : null;
      let resolvedUrl = requestPath;
      // Only scan cache keys when no explicit versioned archive URL was requested.
      // Never serve an older hashed archive in place of a newer versioned requestPath.
      if (!cached && !requestPath) {
        const keys = await cache.keys();
        for (const req of keys) {
          const p = new URL(req.url).pathname;
          if (HFOLD_PATH_RE.test(p)) {
            cached = await cache.match(req);
            resolvedUrl = p;
            if (cached) break;
          }
        }
      }
      if (!cached) return null;
      const ab = await cached.arrayBuffer();
      if (ab.byteLength < HFOLD_HEADER_BYTES) return null;
      const bytes = new Uint8Array(ab);
      vfsBuffer = bytes;
      activeHfoldUrl = resolvedUrl;
      vfsAssetIndex = parseAssetIndex(bytes);
      return vfsBuffer;
    } catch {
      return null;
    } finally {
      vfsLoadPromise = null;
    }
  })();

  return vfsLoadPromise;
}

async function warmArchiveToVfs(hfoldUrl) {
  if (!hfoldUrl) return;
  try {
    const cache = await caches.open(HFOLD_CACHE);
    const res = await fetch(hfoldUrl, { cache: 'no-cache' });
    if (res.ok && res.status === 200) {
      const clone = res.clone();
      await cache.put(hfoldUrl, clone);
      const keys = await cache.keys();
      await Promise.all(
        keys
          .filter((req) => new URL(req.url).pathname !== hfoldUrl)
          .map((req) => cache.delete(req))
      );

      const ab = await res.arrayBuffer();
      if (ab.byteLength >= HFOLD_HEADER_BYTES) {
        const bytes = new Uint8Array(ab);
        vfsBuffer = bytes;
        activeHfoldUrl = hfoldUrl;
        vfsAssetIndex = parseAssetIndex(bytes);
      }
    }
  } catch {
    await ensureVfsFromCache(hfoldUrl);
  }
}

async function inflateRawBytes(compressed) {
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  const reader = ds.readable.getReader();
  const writePromise = writer.write(compressed).then(() => writer.close());
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      total += value.byteLength;
    }
  }
  await writePromise;
  const out = new Uint8Array(total);
  let pos = 0;
  for (const chunk of chunks) {
    out.set(chunk, pos);
    pos += chunk.byteLength;
  }
  return out;
}

function buildRangeResponse(buf, rangeHeader, isHead) {
  const total = buf.byteLength;
  const baseHeaders = {
    'Content-Type': 'application/octet-stream',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=0, must-revalidate',
    'X-HyperFold-Source': 'sw-vfs-206',
  };

  if (typeof rangeHeader === 'string' && rangeHeader.startsWith('bytes=')) {
    const [rawStart, rawEnd] = rangeHeader.slice(6).split('-');
    const start = rawStart ? Number.parseInt(rawStart, 10) : 0;
    const end = rawEnd ? Math.min(total - 1, Number.parseInt(rawEnd, 10)) : total - 1;

    if (Number.isFinite(start) && Number.isFinite(end) && start >= 0 && start <= end && start < total) {
      const slice = buf.subarray(start, end + 1);
      return new Response(isHead ? null : slice, {
        status: 206,
        statusText: 'Partial Content',
        headers: {
          ...baseHeaders,
          'Content-Range': `bytes ${start}-${end}/${total}`,
          'Content-Length': String(slice.byteLength),
        },
      });
    }

    return new Response(null, {
      status: 416,
      headers: {
        ...baseHeaders,
        'Content-Range': `bytes */${total}`,
      },
    });
  }

  return new Response(isHead ? null : buf, {
    status: 200,
    headers: {
      ...baseHeaders,
      'Content-Length': String(total),
      'X-HyperFold-Source': 'sw-vfs-200',
    },
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' && req.method !== 'HEAD') return;
  if (req.mode === 'navigate') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  if (HFOLD_PATH_RE.test(url.pathname)) {
    event.respondWith(
      (async () => {
        const buf = await ensureVfsFromCache(url.pathname);
        if (buf) {
          return buildRangeResponse(buf, req.headers.get('range'), req.method === 'HEAD');
        }
        return fetch(req);
      })()
    );
    return;
  }

  if (
    req.method === 'GET' &&
    typeof DecompressionStream !== 'undefined' &&
    (url.pathname.startsWith('/assets/') || (vfsAssetIndex && vfsAssetIndex.has(url.pathname)))
  ) {
    event.respondWith(
      (async () => {
        if (!vfsBuffer || !vfsAssetIndex) {
          await ensureVfsFromCache(activeHfoldUrl);
        }
        if (vfsBuffer && vfsAssetIndex && vfsAssetIndex.has(url.pathname)) {
          const meta = vfsAssetIndex.get(url.pathname);
          if (meta && meta.offset + meta.compressedBytes <= vfsBuffer.byteLength) {
            try {
              const compressed = vfsBuffer.subarray(meta.offset, meta.offset + meta.compressedBytes);
              const raw = await inflateRawBytes(compressed);
              const isImmutableChunk = url.pathname.startsWith('/assets/');
              return new Response(raw, {
                status: 200,
                headers: {
                  'Content-Type': meta.mime || 'application/octet-stream',
                  'Content-Length': String(raw.byteLength),
                  'Cache-Control': isImmutableChunk
                    ? 'public, max-age=31536000, immutable'
                    : 'public, max-age=3600, stale-while-revalidate=86400',
                  'X-HyperFold-Source': 'sw-vfs-asset',
                },
              });
            } catch {
              return fetch(req);
            }
          }
        }
        return fetch(req);
      })()
    );
  }
});
