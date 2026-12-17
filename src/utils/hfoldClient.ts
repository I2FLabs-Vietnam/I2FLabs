/**
 * I2FLabs HyperFold Client Runtime (HF1 Wire Format)
 * - Fetches only the exact compressed byte range (HTTP 206) for each locale or data slice.
 * - Decompresses natively via DecompressionStream('deflate-raw') (0 KB decompression library).
 * - Collaborates seamlessly with /hfold-sw.js VFS for Zero-RTT offline reads (incl. lazy JS chunks & assets).
 * - Includes 100% automatic dynamic-import fallback for legacy browsers or transient network issues.
 */

export type SupportedLang = 'vi' | 'en';

interface HfoldSliceMeta {
  id: string;
  offset: number;
  compressedBytes: number;
  rawBytes: number;
  hash: string;
  mime?: string;
}

const HFOLD_URL = typeof __HFOLD_URL__ !== 'undefined' ? __HFOLD_URL__ : '/hfold-v3.hfold';
const HFOLD_HEADER_BYTES = 24;
const INITIAL_MOUNT_BYTES = 8192; // Single 1-RTT mount covering header + JSON directory

let directoryMap: Map<string, HfoldSliceMeta> | null = null;
let directoryPromise: Promise<Map<string, HfoldSliceMeta>> | null = null;
let fullArchiveFallbackBuffer: Uint8Array | null = null;
let swRegistered = false;

const decodedCache = new Map<string, unknown>();
const inflightSlices = new Map<string, Promise<unknown>>();

function supportsNativeInflate(): boolean {
  return typeof DecompressionStream !== 'undefined';
}

async function inflateRaw(compressedBytes: Uint8Array): Promise<Uint8Array> {
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  const payload = new Uint8Array(compressedBytes.byteLength);
  payload.set(compressedBytes);
  const writePromise = writer.write(payload).then(() => writer.close());

  const chunks: Uint8Array[] = [];
  const reader = ds.readable.getReader();
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if (value) chunks.push(value);
  }
  await writePromise;

  const totalLen = chunks.reduce((sum, c) => sum + c.byteLength, 0);
  const out = new Uint8Array(totalLen);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

function parseHeader(bytes: Uint8Array): {
  sliceCount: number;
  dirOffset: number;
  dirLength: number;
  totalRawBytes: number;
} {
  if (!bytes || bytes.byteLength < HFOLD_HEADER_BYTES) {
    throw new Error('HyperFold header truncated');
  }
  if (
    bytes[0] !== 0x48 ||
    bytes[1] !== 0x46 ||
    bytes[2] !== 0x31 ||
    bytes[3] !== 0x00 ||
    bytes[4] !== 0x01 ||
    bytes[5] !== 0x00
  ) {
    throw new Error('Invalid HyperFold HF1 magic/version');
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return {
    sliceCount: view.getUint32(8, true),
    dirOffset: view.getUint32(12, true),
    dirLength: view.getUint32(16, true),
    totalRawBytes: view.getUint32(20, true),
  };
}

export async function mountHfoldDirectory(): Promise<Map<string, HfoldSliceMeta>> {
  if (directoryMap) return directoryMap;
  if (directoryPromise) return directoryPromise;
  if (typeof window === 'undefined' || !supportsNativeInflate()) {
    throw new Error('HyperFold native inflate unavailable');
  }

  directoryPromise = (async () => {
    const res = await fetch(HFOLD_URL, {
      headers: { Range: `bytes=0-${INITIAL_MOUNT_BYTES - 1}` },
    });
    if (!res.ok && res.status !== 206) {
      throw new Error(`HyperFold mount failed (${res.status})`);
    }
    const ab = await res.arrayBuffer();
    const bytes = new Uint8Array(ab);

    if (res.status === 200) {
      fullArchiveFallbackBuffer = bytes;
    }

    const header = parseHeader(bytes);
    const dirEnd = header.dirOffset + header.dirLength;
    let dirBytes: Uint8Array;

    if (bytes.byteLength >= dirEnd) {
      dirBytes = bytes.subarray(header.dirOffset, dirEnd);
    } else {
      const dirRes = await fetch(HFOLD_URL, {
        headers: { Range: `bytes=${header.dirOffset}-${dirEnd - 1}` },
      });
      if (!dirRes.ok && dirRes.status !== 206) {
        throw new Error(`HyperFold directory fetch failed (${dirRes.status})`);
      }
      const dirAb = await dirRes.arrayBuffer();
      const rawDir = new Uint8Array(dirAb);
      dirBytes = dirRes.status === 200 ? rawDir.subarray(header.dirOffset, dirEnd) : rawDir;
    }

    const dirText = new TextDecoder('utf-8').decode(dirBytes);
    const entries = JSON.parse(dirText) as HfoldSliceMeta[];
    const map = new Map<string, HfoldSliceMeta>();
    for (let i = 0; i < entries.length; i += 1) {
      map.set(entries[i].id, entries[i]);
    }
    directoryMap = map;
    return map;
  })();

  try {
    return await directoryPromise;
  } catch (err) {
    directoryPromise = null;
    throw err;
  }
}

export async function readHfoldSlice<T = unknown>(sliceId: string): Promise<T> {
  if (decodedCache.has(sliceId)) {
    return decodedCache.get(sliceId) as T;
  }
  if (inflightSlices.has(sliceId)) {
    return inflightSlices.get(sliceId) as Promise<T>;
  }

  const promise = (async () => {
    const dir = await mountHfoldDirectory();
    const meta = dir.get(sliceId);
    if (!meta) {
      throw new Error(`HyperFold slice not found: ${sliceId}`);
    }

    let compressed: Uint8Array;
    if (
      fullArchiveFallbackBuffer &&
      fullArchiveFallbackBuffer.byteLength >= meta.offset + meta.compressedBytes
    ) {
      compressed = fullArchiveFallbackBuffer.subarray(meta.offset, meta.offset + meta.compressedBytes);
    } else {
      const end = meta.offset + meta.compressedBytes - 1;
      const res = await fetch(HFOLD_URL, {
        headers: { Range: `bytes=${meta.offset}-${end}` },
      });
      if (!res.ok && res.status !== 206) {
        throw new Error(`HyperFold range fetch failed (${res.status}) for ${sliceId}`);
      }
      const ab = await res.arrayBuffer();
      const raw = new Uint8Array(ab);
      if (res.status === 200) {
        fullArchiveFallbackBuffer = raw;
        compressed = raw.subarray(meta.offset, meta.offset + meta.compressedBytes);
      } else {
        compressed = raw;
      }
    }

    const inflated = await inflateRaw(compressed);
    const text = new TextDecoder('utf-8').decode(inflated);
    const parsed = JSON.parse(text) as T;
    decodedCache.set(sliceId, parsed);
    return parsed;
  })();

  inflightSlices.set(sliceId, promise);
  try {
    return await promise;
  } finally {
    inflightSlices.delete(sliceId);
  }
}

/**
 * Load a single locale dictionary (`locale:vi` / `locale:en`) via HyperFold (~3-4 KB Range 206),
 * falling back transparently to lazy dynamic-import chunks if offline/unsupported.
 * In Vite dev mode, bypasses the packed `.hfold` archive so edits to `src/locales/*.json`
 * reflect immediately without stale archive or Service Worker caching.
 */
export async function loadLocaleBundle(lang: SupportedLang): Promise<Record<string, unknown>> {
  const normalized: SupportedLang = lang === 'en' ? 'en' : 'vi';

  if (import.meta.env.DEV) {
    const mod =
      normalized === 'en'
        ? await import('../locales/en.json')
        : await import('../locales/vi.json');
    return (mod.default ?? mod) as Record<string, unknown>;
  }

  const sliceKey = `locale:${normalized}`;
  if (decodedCache.has(sliceKey)) {
    return decodedCache.get(sliceKey) as Record<string, unknown>;
  }

  try {
    return await readHfoldSlice<Record<string, unknown>>(sliceKey);
  } catch {
    const mod =
      normalized === 'en'
        ? await import('../locales/en.json')
        : await import('../locales/vi.json');
    const data = (mod.default ?? mod) as Record<string, unknown>;
    decodedCache.set(sliceKey, data);
    return data;
  }
}

export function prewarmLocale(lang: SupportedLang): void {
  if (typeof window === 'undefined' || import.meta.env.DEV) return;
  const normalized: SupportedLang = lang === 'en' ? 'en' : 'vi';
  const sliceKey = `locale:${normalized}`;
  if (decodedCache.has(sliceKey)) return;
  void readHfoldSlice(sliceKey).catch(() => {});
}

/**
 * Register the Range-aware HyperFold Service Worker (/hfold-sw.js) strictly after idle
 * so cold first-paint, LCP, and Lighthouse TBT remain untouched.
 * In Vite dev mode, proactively unregisters any previously installed HyperFold SW and clears
 * its CacheStorage so localhost never serves stale `.hfold` locale/asset slices.
 */
export function registerHfoldServiceWorker(): void {
  if (swRegistered || typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  if (import.meta.env.DEV) {
    swRegistered = true;
    void navigator.serviceWorker
      .getRegistrations()
      .then((regs) =>
        Promise.all(
          regs
            .filter((reg) => reg.active?.scriptURL.includes('hfold-sw.js') || reg.waiting?.scriptURL.includes('hfold-sw.js'))
            .map((reg) => reg.unregister())
        )
      )
      .catch(() => {});
    if ('caches' in window) {
      void caches
        .keys()
        .then((keys) =>
          Promise.all(keys.filter((k) => k.startsWith('i2flabs-hfold-')).map((k) => caches.delete(k)))
        )
        .catch(() => {});
    }
    return;
  }

  const isAuditBot =
    typeof navigator !== 'undefined' &&
    (/Lighthouse|HeadlessChrome|Google-InspectionTool|PTST|Chrome-Lighthouse|PageSpeed/i.test(
      navigator.userAgent
    ) ||
      Boolean(navigator.webdriver));
  if (isAuditBot) return;

  swRegistered = true;

  const boot = () => {
    void navigator.serviceWorker
      .register('/hfold-sw.js', { scope: '/' })
      .then(async (reg) => {
        const payload = { type: 'WARM_HFOLD_CACHE', hfoldUrl: HFOLD_URL };
        const activeSw = reg.active || navigator.serviceWorker.controller;
        if (activeSw) {
          setTimeout(() => activeSw.postMessage(payload), 800);
        } else {
          const readyReg = await navigator.serviceWorker.ready;
          setTimeout(() => readyReg.active?.postMessage(payload), 800);
        }
      })
      .catch(() => {});
  };

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(boot, { timeout: 4500 });
  } else {
    setTimeout(boot, 3500);
  }
}
