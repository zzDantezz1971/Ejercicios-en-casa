/*
 * Activaciones de los códigos de acceso (servidor en Cloudflare, carpeta worker/).
 * Al activar un código, el servidor devuelve una «firma»: el nombre del código y el móvil (un identificador cifrado),
 * firmados con su clave privada (ECDSA P-256). La app guarda la firma y la comprueba con la clave pública, que va
 * dentro de la app (no es secreta). Así Prémium funciona sin conexión y la clave de los códigos no está en la app.
 */

export interface TokenData {
  /** Nombre del código (MARTA). */
  n: string;
  /** Móvil: identificador cifrado. */
  d: string;
  /** Fecha de la activación (ms). */
  t: number;
}

const ALG = { name: 'ECDSA', namedCurve: 'P-256' } as const;
const SIG = { name: 'ECDSA', hash: 'SHA-256' } as const;

function b64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64url(s: string): Uint8Array {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/** Servidor: firma una activación con la clave privada (JWK). */
export async function signToken(privateJwk: JsonWebKey, data: TokenData): Promise<string> {
  const key = await crypto.subtle.importKey('jwk', privateJwk, ALG, false, ['sign']);
  const body = b64url(new TextEncoder().encode(JSON.stringify(data)));
  const sig = new Uint8Array(await crypto.subtle.sign(SIG, key, new TextEncoder().encode(body)));
  return `${body}.${b64url(sig)}`;
}

/** App: comprueba una firma con la clave pública (JWK). Devuelve los datos si es buena y es de este móvil. */
export async function verifyToken(publicJwk: JsonWebKey, token: string, device: string): Promise<TokenData | null> {
  try {
    const [body, sig] = token.split('.');
    if (!body || !sig) return null;
    const key = await crypto.subtle.importKey('jwk', publicJwk, ALG, false, ['verify']);
    const ok = await crypto.subtle.verify(SIG, key, unb64url(sig) as BufferSource, new TextEncoder().encode(body));
    if (!ok) return null;
    const data = JSON.parse(new TextDecoder().decode(unb64url(body))) as TokenData;
    return data && typeof data.n === 'string' && data.d === device ? data : null;
  } catch {
    return null;
  }
}

/** Identificador cifrado del móvil (no se puede saber de qué móvil es). */
export async function deviceHash(raw: string): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`kasafit:${raw}`)));
  return Array.from(h.slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
}
