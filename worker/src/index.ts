/*
 * Servidor de activaciones de los códigos de acceso de Kasa Fit.
 *   POST /activate  { code, device }  → activa el código en este móvil (como mucho en MAX_DEVICES móviles)
 *   POST /status    { name, device }  → ¿sigue valiendo? (anulado o móvil liberado → no)
 *   GET  /admin                       → página para ver los códigos, liberar móviles y anular códigos
 *   /admin/api/*                      → lo que usa esa página (con la contraseña)
 * Datos (KV «CODIS»): clave «c:NOMBRE» → { devices: [{ d, at }], revoked? }. No se guarda nada más.
 * Secretos: ACCESS_CODE_SECRET (la de los códigos), ACTIVATION_JWK (clave privada de las firmas), ADMIN_PASSWORD.
 */
import { checkCode } from '../../src/services/accessCodes';
import { signToken } from '../../src/services/activationToken';
import { ADMIN_HTML } from './admin';

export const MAX_DEVICES = 2;

export interface KV {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
  list(o?: { prefix?: string; cursor?: string }): Promise<{ keys: Array<{ name: string }>; list_complete: boolean; cursor?: string }>;
}
export interface Env {
  CODIS: KV;
  ACCESS_CODE_SECRET: string;
  ACTIVATION_JWK: string;
  ADMIN_PASSWORD: string;
}
interface Entry { devices: Array<{ d: string; at: string }>; revoked?: boolean }

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization' };
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS } });

async function read(env: Env, name: string): Promise<Entry> {
  const raw = await env.CODIS.get(`c:${name}`);
  return raw ? (JSON.parse(raw) as Entry) : { devices: [] };
}
const write = (env: Env, name: string, e: Entry) => env.CODIS.put(`c:${name}`, JSON.stringify(e));
const validDevice = (d: unknown): d is string => typeof d === 'string' && /^[0-9a-f]{32}$/.test(d);

/** Compara la contraseña sin dar pistas por el tiempo que tarda. */
function samePassword(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

async function activate(req: Request, env: Env): Promise<Response> {
  const body = (await req.json().catch(() => null)) as { code?: unknown; device?: unknown } | null;
  if (!body || typeof body.code !== 'string' || !validDevice(body.device)) return json({ error: 'bad' }, 400);
  const name = await checkCode(env.ACCESS_CODE_SECRET, body.code);
  if (!name) return json({ error: 'invalid' }, 404);
  const e = await read(env, name);
  if (e.revoked) return json({ error: 'revoked' }, 403);
  if (!e.devices.some((x) => x.d === body.device)) {
    if (e.devices.length >= MAX_DEVICES) return json({ error: 'full', max: MAX_DEVICES }, 409);
    e.devices.push({ d: body.device, at: new Date().toISOString() });
    await write(env, name, e);
  }
  const token = await signToken(JSON.parse(env.ACTIVATION_JWK) as JsonWebKey, { n: name, d: body.device, t: Date.now() });
  return json({ ok: true, name, token });
}

async function status(req: Request, env: Env): Promise<Response> {
  const body = (await req.json().catch(() => null)) as { name?: unknown; device?: unknown } | null;
  if (!body || typeof body.name !== 'string' || !validDevice(body.device)) return json({ error: 'bad' }, 400);
  const e = await read(env, body.name);
  return json({ ok: !e.revoked && e.devices.some((x) => x.d === body.device), revoked: !!e.revoked });
}

async function admin(req: Request, env: Env, path: string): Promise<Response> {
  const auth = req.headers.get('Authorization')?.replace(/^Bearer /, '') ?? '';
  if (!samePassword(auth, env.ADMIN_PASSWORD)) return json({ error: 'auth' }, 401);
  if (path === '/admin/api/codes') {
    const out: Array<{ name: string } & Entry> = [];
    let cursor: string | undefined;
    do {
      const page = await env.CODIS.list({ prefix: 'c:', cursor });
      for (const k of page.keys) out.push({ name: k.name.slice(2), ...(await read(env, k.name.slice(2))) });
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
    out.sort((a, b) => a.name.localeCompare(b.name));
    return json({ codes: out, max: MAX_DEVICES });
  }
  const body = (await req.json().catch(() => null)) as { name?: unknown; device?: unknown; revoked?: unknown } | null;
  if (!body || typeof body.name !== 'string') return json({ error: 'bad' }, 400);
  const e = await read(env, body.name);
  if (path === '/admin/api/free') e.devices = e.devices.filter((x) => x.d !== body.device);
  else if (path === '/admin/api/revoke') e.revoked = body.revoked === true;
  else return json({ error: 'not-found' }, 404);
  await write(env, body.name, e);
  return json({ ok: true, entry: e });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const path = new URL(req.url).pathname.replace(/\/+$/, '') || '/';
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    try {
      if (req.method === 'POST' && path === '/activate') return await activate(req, env);
      if (req.method === 'POST' && path === '/status') return await status(req, env);
      if (req.method === 'GET' && path === '/admin') return new Response(ADMIN_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' } });
      if (path.startsWith('/admin/api/')) return await admin(req, env, path);
      return json({ error: 'not-found' }, 404);
    } catch {
      return json({ error: 'server' }, 500);
    }
  },
};
