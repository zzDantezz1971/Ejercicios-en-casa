import { beforeAll, describe, expect, it } from 'vitest';
import worker, { type Env, type KV } from '../worker/src/index';
import { codeFor } from '../src/services/accessCodes';
import { deviceHash, verifyToken } from '../src/services/activationToken';

const SECRET = 'clave-de-prueba-solo-para-los-tests';
let pub: JsonWebKey;
let env: Env;

function memoryKV(): KV {
  const m = new Map<string, string>();
  return {
    get: async (k) => m.get(k) ?? null,
    put: async (k, v) => void m.set(k, v),
    list: async (o) => ({ keys: [...m.keys()].filter((k) => k.startsWith(o?.prefix ?? '')).map((name) => ({ name })), list_complete: true }),
  };
}
const post = (path: string, body: unknown, auth?: string) =>
  worker.fetch(new Request(`https://x.dev${path}`, { method: 'POST', body: JSON.stringify(body), headers: auth ? { Authorization: `Bearer ${auth}` } : {} }), env);

beforeAll(async () => {
  const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
  pub = await crypto.subtle.exportKey('jwk', pair.publicKey);
  const priv = await crypto.subtle.exportKey('jwk', pair.privateKey);
  env = { CODIS: memoryKV(), ACCESS_CODE_SECRET: SECRET, ACTIVATION_JWK: JSON.stringify(priv), ADMIN_PASSWORD: 'contrasenya-llarga' };
});

describe('Servidor de activaciones', () => {
  it('activa un código en dos móviles como mucho', async () => {
    const code = (await codeFor(SECRET, 'Marta'))!;
    const [m1, m2, m3] = await Promise.all(['a', 'b', 'c'].map(deviceHash));
    const r1 = await post('/activate', { code, device: m1 });
    expect(r1.status).toBe(200);
    const j1 = (await r1.json()) as { name: string; token: string };
    expect(j1.name).toBe('MARTA');
    // la firma es de este móvil y no de otro
    expect((await verifyToken(pub, j1.token, m1))?.n).toBe('MARTA');
    expect(await verifyToken(pub, j1.token, m2)).toBeNull();
    // el mismo móvil otra vez (reinstalación): vale y no ocupa otra plaza
    expect((await post('/activate', { code, device: m1 })).status).toBe(200);
    expect((await post('/activate', { code, device: m2 })).status).toBe(200);
    const r3 = await post('/activate', { code, device: m3 });
    expect(r3.status).toBe(409);
    expect(((await r3.json()) as { error: string }).error).toBe('full');
  });

  it('rechaza códigos inventados y firmas cambiadas', async () => {
    const m = await deviceHash('z');
    expect((await post('/activate', { code: 'MARTA-AAAA-AAAA', device: m })).status).toBe(404);
    expect((await post('/activate', { code: 'x', device: 'no-es-un-movil' })).status).toBe(400);
    const code = (await codeFor(SECRET, 'Pere'))!;
    const { token } = (await (await post('/activate', { code, device: m })).json()) as { token: string };
    const [body, sig] = token.split('.');
    const fake = btoa(JSON.stringify({ n: 'ALTRE', d: m, t: 1 })).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
    expect(await verifyToken(pub, `${fake}.${sig}`, m)).toBeNull();
    expect(await verifyToken(pub, `${body}.${sig}`, m)).not.toBeNull();
  });

  it('administración: contraseña, liberar un móvil y anular', async () => {
    const code = (await codeFor(SECRET, 'Anna'))!;
    const [m1, m2, m3] = await Promise.all(['1', '2', '3'].map(deviceHash));
    await post('/activate', { code, device: m1 });
    await post('/activate', { code, device: m2 });
    expect((await post('/admin/api/free', { name: 'ANNA', device: m1 }, 'mala')).status).toBe(401);
    const list = await worker.fetch(new Request('https://x.dev/admin/api/codes', { headers: { Authorization: 'Bearer contrasenya-llarga' } }), env);
    const { codes } = (await list.json()) as { codes: Array<{ name: string; devices: unknown[] }> };
    expect(codes.find((c) => c.name === 'ANNA')?.devices).toHaveLength(2);
    // liberar: el móvil 1 deja de valer y entra el 3
    await post('/admin/api/free', { name: 'ANNA', device: m1 }, 'contrasenya-llarga');
    expect(((await (await post('/status', { name: 'ANNA', device: m1 })).json()) as { ok: boolean }).ok).toBe(false);
    expect((await post('/activate', { code, device: m3 })).status).toBe(200);
    // anular: ya no vale en ninguno
    await post('/admin/api/revoke', { name: 'ANNA', revoked: true }, 'contrasenya-llarga');
    expect(((await (await post('/status', { name: 'ANNA', device: m2 })).json()) as { ok: boolean }).ok).toBe(false);
    expect((await post('/activate', { code, device: m2 })).status).toBe(403);
  });

  it('la página de administración se sirve sin datos', async () => {
    const r = await worker.fetch(new Request('https://x.dev/admin'), env);
    expect(r.status).toBe(200);
    expect(await r.text()).toContain('Códigos de Kasa Fit');
  });
});
