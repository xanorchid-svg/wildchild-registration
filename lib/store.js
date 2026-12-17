// JSON documents in a private Vercel Blob store (or a local folder when DATA_DIR is set, for tests).
// update() re-reads and retries if someone else saved at the same moment, so two teachers never overwrite each other.
import fsSync from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DIR = process.env.DATA_DIR;
const PREFIX = process.env.VERCEL_ENV === 'production' || DIR ? 'live/' : 'preview/';
class Conflict extends Error {}

// Larger files are sent compressed, and their version tag then arrives marked as weak (W/"...").
// Saving needs the plain tag, or every save after the first is refused.
export const strong = (t) => String(t || '').replace(/^W\//, '') || null;

async function readRaw(name) {
  if (DIR) {
    try { const s = fsSync.readFileSync(path.join(DIR, name), 'utf8'); return { data: JSON.parse(s), etag: crypto.createHash('md5').update(s).digest('hex') }; }
    catch (e) { if (e.code === 'ENOENT') return { data: null, etag: null }; throw e; }
  }
  const { get } = await import('@vercel/blob');
  const r = await get(PREFIX + name, { access: 'private', useCache: false });
  if (!r || !r.stream) return { data: null, etag: null };
  return { data: JSON.parse(await new Response(r.stream).text()), etag: strong(r.blob.etag) };
}

async function writeRaw(name, data, etag) {
  const s = JSON.stringify(data);
  if (DIR) {
    // Synchronous, so the check and the write can't be interleaved with another save.
    const f = path.join(DIR, name), cur = fsSync.existsSync(f) ? crypto.createHash('md5').update(fsSync.readFileSync(f, 'utf8')).digest('hex') : null;
    if (cur !== etag) throw new Conflict();
    fsSync.mkdirSync(path.dirname(f), { recursive: true }); fsSync.writeFileSync(f, s);
    return;
  }
  const { put } = await import('@vercel/blob');
  try {
    await put(PREFIX + name, s, { access: 'private', addRandomSuffix: false, contentType: 'application/json', ...(etag ? { ifMatch: etag, allowOverwrite: true } : { allowOverwrite: false }) });
  } catch (e) {
    // First write raced with another one, or the saved copy changed since we read it: read again and retry.
    if (/precondition|already exists|etag/i.test(`${e.name} ${e.constructor && e.constructor.name} ${e.message}`)) throw new Conflict();
    throw e;
  }
}

export const read = async (name, fallback) => { const { data } = await readRaw(name); return data ?? structuredClone(fallback); };

// fn changes the document in place and may return a value. Throwing inside fn cancels the save.
export async function update(name, fallback, fn) {
  for (let i = 0; i < 14; i++) {
    const { data, etag } = await readRaw(name);
    const doc = data ?? structuredClone(fallback);
    const out = await fn(doc);
    try { await writeRaw(name, doc, etag); return { doc, out }; }
    catch (e) { if (!(e instanceof Conflict)) throw e; await new Promise((r) => setTimeout(r, 40 + Math.random() * 160 * (i + 1))); }
  }
  throw new Error('busy');
}
